// @ts-check
/**
 * OpsGen Create: prompt + voiceover + reference video → an editable film, as a real job with real stages.
 *
 *   GET  references                      → { references }: demo references (the examples' posters, and the videos in
 *                                          the reference folders of ~/.opsgen/pipeline.json), with poster, length, tags
 *   GET  references/file?id&what=poster|video   their poster (made once with ffmpeg) or the video itself
 *   POST projects/<id>/create { prompt, voice?, reference?: { id } | { path }, assets?: [path], seconds? } → { job }
 *   GET  jobs/<id>                       → { job }: stages (state, detail, times), result or error
 *   POST jobs/<id>/cancel | jobs/<id>/retry
 *
 * Stages: validating → analysing reference (vm dissect, cached by the file's hash) → transcribing (faster-whisper,
 * local) → planning scenes (blueprint.mjs) → building timeline (film.html, captions, title cards, VIDEO.md,
 * blueprint.json, CONTEXT entries) → rendering preview (opsgen render) → QA (ffprobe streams and length, black
 * frames, silence) → ready. A stage is done only when its output is on disk. One job runs at a time (renders are
 * heavy); the state is kept in the project (.film/jobs/<id>.json), so a job a restart cut short reads as interrupted
 * and can be retried. Children run without a shell, with arguments as lists; every path is checked to be inside the
 * project or a reference folder.
 */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardHtml, filmOf, planBlueprint, videoMd, vttOf } from './blueprint.mjs';
import { HttpError, json, readJson } from './http.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OPSGEN_BIN = resolve(HERE, '../../bin/opsgen.mjs');
const VIDEO = /\.(mp4|mov|m4v|webm|mkv)$/i, IMAGE = /\.(png|jpe?g|webp)$/i, AUDIO = /\.(wav|mp3|m4a|aac|flac|ogg)$/i;

/* ───────── configuration ───────── */
/** @typedef {{ python: string | null, scripts: string | null, referenceDirs: string[], whisperModel: string, styles: string | null, styleVideos: string[] }} Pipeline */
/** @returns {Promise<Pipeline>} */
export async function pipelineConfig() {
  const home = process.env.OPSGEN_HOME ?? join(homedir(), '.opsgen');
  /** @type {Record<string, unknown>} */
  let c = {};
  try { c = JSON.parse(await readFile(join(home, 'pipeline.json'), 'utf8')); } catch { /* defaults */ }
  const str = (/** @type {unknown} */ v) => (typeof v === 'string' && v ? v : null);
  return {
    python: str(process.env.OPSGEN_VM_PYTHON) ?? str(c.python),
    scripts: str(process.env.OPSGEN_VM_SCRIPTS) ?? str(c.scripts),
    referenceDirs: (Array.isArray(c.referenceDirs) ? c.referenceDirs : []).filter((d) => typeof d === 'string').concat(join(home, 'references')),
    whisperModel: str(c.whisperModel) ?? 'small',
    /* the style presets the person taught vm (styles/index.json) and the folders their source reels are in */
    styles: str(c.styles),
    styleVideos: (Array.isArray(c.styleVideos) ? c.styleVideos : []).filter((d) => typeof d === 'string'),
  };
}

/** Keys and tokens never reach a job's error (a CLI may print Studio's address with its key). */
export const scrub = (/** @type {string} */ s) => s.replace(/https?:\/\/127\.0\.0\.1:\d+\/open\S*/g, '').replace(/([?&](?:key|token)=)[^&\s"']+/gi, '$1…').replace(/\s{2,}/g, ' ').trim();

/** Runs a program (no shell), resolves with its output; rejects with its last lines. A cancel kills it. */
function run(/** @type {string} */ cmd, /** @type {string[]} */ args, /** @type {{ cwd?: string, job?: Job, timeoutMs?: number }} */ o = {}) {
  return new Promise((done, fail) => {
    const p = spawn(cmd, args, { cwd: o.cwd, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; if (out.length > 1e6) out = out.slice(-5e5); });
    p.stderr.on('data', (d) => { err += d; if (err.length > 1e6) err = err.slice(-5e5); });
    if (o.job) o.job.kill = () => p.kill();
    const timer = o.timeoutMs ? setTimeout(() => p.kill(), o.timeoutMs) : null;
    p.on('error', (e) => { if (timer) clearTimeout(timer); fail(new Error(`${basename(cmd)}: ${e.message}`)); });
    p.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (o.job) o.job.kill = null;
      if (code === 0) done(out);
      else fail(new Error(scrub(`${basename(cmd)} ${args[0] ? basename(args[0]) : ''} failed (${code}): ${(err || out).trim().split('\n').slice(-4).join(' ').slice(0, 600)}`)));
    });
  });
}

/** Media facts with ffprobe. */
export async function probe(/** @type {string} */ file) {
  const out = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', file], { timeoutMs: 60_000 });
  const j = JSON.parse(out);
  const v = (j.streams ?? []).find((s) => s.codec_type === 'video');
  return { duration: Number(j.format?.duration) || 0, video: Boolean(v), audio: (j.streams ?? []).some((s) => s.codec_type === 'audio'), w: v?.width ?? 0, h: v?.height ?? 0 };
}

/**
 * A reference link the analysis may fetch: https only, a public host (no localhost, no private or link-local
 * address, no credentials in it), so a link cannot reach into this computer's network. The video is fetched by the
 * analysis (yt-dlp) only where the site allows it; only its anatomy is kept.
 */
export function safeUrl(/** @type {unknown} */ raw) {
  let u;
  try { u = new URL(String(raw)); } catch { throw new HttpError(400, 'the reference link is not a URL'); }
  if (u.protocol !== 'https:') throw new HttpError(400, 'reference links must be https');
  if (u.username || u.password) throw new HttpError(400, 'no credentials in a reference link');
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.') && !h.includes(':')
    || /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(h)
    || /^(::1?|f[cd][0-9a-f]{2}:|fe80:)/.test(h) || /^\d+$/.test(h)) throw new HttpError(400, 'reference links must point to a public site');
  return u.href;
}

/* ───────── references ───────── */
const refId = (/** @type {string} */ path) => createHash('sha1').update(path).digest('hex').slice(0, 16);
const TAGS = /** @type {[RegExp, string][]} */ ([[/wedding|vlog|reel|walk|cafe|travel/i, 'social'], [/vox|editorial|bill|news|doc/i, 'documentary'], [/promo|ad|product|green/i, 'product advertising'],
  [/type|text|title|kinetic/i, 'kinetic typography'], [/voxel|3d|kit|motion|moves/i, 'motion graphics'], [/film|cinema|director|vista|boss/i, 'cinematic'], [/story|hook|first/i, 'storytelling']]);

/**
 * The references: the person's own films (one per project folder: its newest render, so v1/v2 and the 16:9 / 9:16
 * copies of one film show once) and their learned style presets (styles/index.json of the vm skill), each shown with
 * its source reel when that reel is on this computer.
 * @returns {Promise<{ id: string, title: string, path: string, size: number, mtime: number, tags: string[], kind: 'film' | 'style', style?: string, family?: string }[]>}
 */
export async function listReferences() {
  const cfg = await pipelineConfig();
  /** @type {Map<string, { id: string, title: string, path: string, size: number, mtime: number, tags: string[], kind: 'film' }>} */
  const films = new Map();
  const walk = async (/** @type {string} */ root, /** @type {string} */ dir, /** @type {number} */ depth) => {
    let names = [];
    try { names = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const d of names) {
      const p = join(dir, d.name);
      if (d.isDirectory() && depth < 2 && !d.name.startsWith('.') && !/^(previous|old|_)/i.test(d.name)) await walk(root, p, depth + 1);
      else if (d.isFile() && VIDEO.test(d.name)) {
        const s = await stat(p);
        if (s.size < 1e4) continue;
        /* one per project folder (the first folder under the reference folder), the newest */
        const group = relative(root, p).split(sep)[0] ?? d.name;
        const prev = films.get(group);
        if (prev && prev.mtime >= s.mtimeMs) continue;
        const title = (group.includes('.') ? d.name.replace(/\.[^.]+$/, '') : group).replace(/[_-]+/g, ' ');
        films.set(group, { id: refId(p), title, path: p, size: s.size, mtime: s.mtimeMs, kind: 'film', tags: [...new Set(TAGS.filter(([re]) => re.test(p)).map(([, t]) => t))] });
      }
    }
  };
  for (const d of cfg.referenceDirs) await walk(d, d, 0);
  /** @type {{ id: string, title: string, path: string, size: number, mtime: number, tags: string[], kind: 'style', style: string, family: string }[]} */
  const styles = [];
  if (cfg.styles) {
    let index = [];
    try { index = JSON.parse(await readFile(join(cfg.styles, 'index.json'), 'utf8')); } catch { /* none */ }
    for (const st of Array.isArray(index) ? index : []) {
      let source = null;
      try { source = JSON.parse(await readFile(join(cfg.styles, st.id, 'style.json'), 'utf8')).source ?? null; } catch { /* no file */ }
      if (typeof source !== 'string') continue;
      for (const dir of cfg.styleVideos) {
        const p = join(dir, basename(source));
        if (!existsSync(p)) continue;
        const s = await stat(p);
        const fam = String(st.family ?? 'style').replace(/-/g, ' ');
        styles.push({ id: refId(p), title: String(st.name ?? st.id).split('\n')[0].slice(0, 60), path: p, size: s.size, mtime: s.mtimeMs, kind: 'style', style: String(st.id), family: fam, tags: [fam] });
        break;
      }
    }
  }
  return [...styles, ...[...films.values()].sort((a, b) => b.mtime - a.mtime)].slice(0, 120);
}

async function referenceById(/** @type {string} */ id) {
  const r = (await listReferences()).find((x) => x.id === id);
  if (!r) throw new HttpError(404, 'no such reference');
  return r;
}

const cacheDir = () => join(process.env.OPSGEN_HOME ?? join(homedir(), '.opsgen'), 'cache', 'references');

/**
 * `references…` routes. True when it was one. `send` streams a file (the server's sendMedia, with ranges).
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {string[]} parts @param {URL} url
 * @param {(req: import('./http.mjs').Req, res: import('./http.mjs').Res, file: string) => unknown} send
 */
export async function referencesRoute(req, res, parts, url, send) {
  if (parts[0] !== 'references' || req.method !== 'GET') return false;
  if (parts.length === 1) {
    const list = await listReferences();
    const withLen = await Promise.all(list.map(async (r) => {
      const meta = join(cacheDir(), `${r.id}.json`);
      try { return { ...r, ...JSON.parse(await readFile(meta, 'utf8')) }; } catch { /* first time */ }
      try { const p = await probe(r.path); const m = { duration: Math.round(p.duration * 10) / 10, w: p.w, h: p.h }; await mkdir(cacheDir(), { recursive: true }); await writeFile(meta, JSON.stringify(m)); return { ...r, ...m }; } catch { return { ...r, duration: 0, w: 0, h: 0 }; }
    }));
    json(res, 200, { references: withLen.map(({ path, ...r }) => ({ ...r, name: basename(path), poster: `/api/references/file?id=${r.id}&what=poster`, video: `/api/references/file?id=${r.id}&what=video` })) });
    return true;
  }
  if (parts[1] === 'file') {
    const r = await referenceById(String(url.searchParams.get('id') ?? ''));
    if (url.searchParams.get('what') === 'poster') {
      const jpg = join(cacheDir(), `${r.id}.jpg`);
      if (!existsSync(jpg)) {
        await mkdir(cacheDir(), { recursive: true });
        await run('ffmpeg', ['-v', 'error', '-y', '-ss', '1', '-i', r.path, '-frames:v', '1', '-vf', 'scale=480:-2', jpg], { timeoutMs: 60_000 })
          .catch(() => run('ffmpeg', ['-v', 'error', '-y', '-i', r.path, '-frames:v', '1', '-vf', 'scale=480:-2', jpg], { timeoutMs: 60_000 }));
      }
      await send(req, res, jpg);
      return true;
    }
    await send(req, res, r.path);
    return true;
  }
  return false;
}

/* ───────── jobs ───────── */
const STAGES = /** @type {const} */ ([
  ['validating', 'Validating'], ['reference', 'Analysing reference'], ['transcribing', 'Transcribing audio'], ['planning', 'Planning scenes'],
  ['building', 'Building timeline'], ['rendering', 'Rendering preview'], ['qa', 'Running QA'], ['ready', 'Ready for review'],
]);
/**
 * @typedef {{ id: string, state: 'pending' | 'running' | 'done' | 'skipped' | 'failed', label: string, detail?: string, started?: number, ended?: number }} Stage
 * @typedef {{ id: string, project: string, root: string, input: Record<string, unknown>, state: 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'interrupted',
 *   stages: Stage[], error?: string, result?: Record<string, unknown>, created: number, kill?: (() => void) | null, cancelled?: boolean }} Job
 */
/** @type {Map<string, Job>} */
const jobs = new Map();
/** @type {Job[]} */
const queue = [];
let busy = false;

const view = (/** @type {Job} */ j) => { const { kill, root, ...rest } = j; void kill; void root; return rest; };
async function save(/** @type {Job} */ j) {
  const dir = join(j.root, '.film', 'jobs');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${j.id}.json`), JSON.stringify(view(j), null, 1));
}

/** A path the person gave, inside the project (no `..`, no absolute paths). */
function inProject(/** @type {string} */ root, /** @type {unknown} */ rel) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0')) throw new HttpError(400, 'a project file path, like assets/voice.wav');
  const abs = resolve(root, rel);
  if (!abs.startsWith(resolve(root) + sep)) throw new HttpError(400, `${rel}: not inside the project`);
  return { abs, rel: relative(root, abs).split(sep).join('/') };
}

async function step(/** @type {Job} */ j, /** @type {string} */ id, /** @type {() => Promise<string | void>} */ work, skip = false) {
  if (j.cancelled) throw new Error('cancelled');
  const s = j.stages.find((x) => x.id === id);
  if (!s) return;
  if (skip) { s.state = 'skipped'; await save(j); return; }
  s.state = 'running'; s.started = Date.now(); await save(j);
  try { const d = await work(); s.state = 'done'; if (d) s.detail = d; }
  catch (e) { s.state = 'failed'; s.detail = e instanceof Error ? e.message : String(e); throw e; }
  finally { s.ended = Date.now(); await save(j); }
}

/** The whole production, stage by stage. */
async function produce(/** @type {Job} */ j) {
  const cfg = await pipelineConfig();
  const root = j.root, inp = /** @type {Record<string, any>} */ (j.input);
  /** @type {{ abs: string, rel: string, probe: Awaited<ReturnType<typeof probe>> } | null} */
  let voice = null, ref = null;
  /** @type {{ path: string, kind: 'video' | 'image' | 'audio', duration?: number }[]} */
  const assets = [];
  let refSource = null;
  /** @type {string | null} */
  let refUrl = null;
  await step(j, 'validating', async () => {
    if (inp.voice) { const p = inProject(root, inp.voice); const m = await probe(p.abs); if (!m.audio) throw new Error(`${p.rel} has no sound`); voice = { ...p, probe: m }; }
    for (const a of (Array.isArray(inp.assets) ? inp.assets : []).slice(0, 60)) {
      const p = inProject(root, a), m = await probe(p.abs).catch(() => null);
      if (!m) throw new Error(`${p.rel} could not be read (missing or not media)`);
      assets.push({ path: p.rel, kind: VIDEO.test(p.rel) && m.video ? 'video' : IMAGE.test(p.rel) ? 'image' : AUDIO.test(p.rel) && m.audio ? 'audio' : 'video', duration: m.duration });
    }
    if (inp.reference?.id) { const r = await referenceById(String(inp.reference.id)); ref = { abs: r.path, rel: r.name ?? basename(r.path), probe: await probe(r.path) }; refSource = basename(r.path); }
    else if (inp.reference?.url) { refUrl = safeUrl(inp.reference.url); refSource = refUrl; }
    else if (inp.reference?.path) { const p = inProject(root, inp.reference.path); ref = { ...p, probe: await probe(p.abs) }; refSource = p.rel; }
    if (ref && !ref.probe.video) throw new Error('the reference has no picture');
    if (!voice && !inp.prompt) throw new Error('say what to make, or give a voiceover');
    return `${voice ? 'voice ' : ''}${assets.length} assets${ref ? ' · reference' : ''}`;
  });
  /** @type {any} */
  let recipe = null, refKey = null;
  await step(j, 'reference', async () => {
    if (!cfg.python || !cfg.scripts) throw new Error('the analysis engine is not set up: ~/.opsgen/pipeline.json needs python and scripts (vm)');
    const hash = createHash('sha1');
    if (refUrl) hash.update(refUrl); else { const st = await stat(ref.abs); hash.update(`${ref.abs}|${st.size}|${st.mtimeMs}`); }
    refKey = `ref-${hash.digest('hex').slice(0, 12)}`;
    /* the same file (path, size, time) analysed before: its recipe as it is */
    let file = await findRecipe(refKey);
    const cached = Boolean(file);
    if (!file) {
      const out = await run(cfg.python, [join(cfg.scripts, 'vm_dissect.py'), refUrl ?? ref.abs, '--id', refKey, '--max-seconds', '120'], { job: j, timeoutMs: 20 * 60_000 });
      const folder = (() => { try { return JSON.parse(out.trim().split('\n').pop() ?? '{}').folder; } catch { return null; } })();
      file = folder ? join(folder, 'recipe.json') : await findRecipe(refKey);
    }
    if (!file) throw new Error('the analysis wrote no recipe');
    recipe = JSON.parse(await readFile(file, 'utf8'));
    await mkdir(join(root, 'blueprint'), { recursive: true });
    await copyFile(file, join(root, 'blueprint', 'reference-recipe.json'));
    for (const f of ['dissection.json', 'why.md', 'sheet.jpg']) { const s = join(dirname(file), f); if (existsSync(s)) await copyFile(s, join(root, 'blueprint', `reference-${f}`)); }
    return `${recipe.beats?.length ?? 0} beats · ${recipe.fx?.length ?? 0} effects · ${recipe.captions ? 'captions' : 'no captions'}${cached ? ' · cached' : ''}`;
  }, !ref && !refUrl);
  /** @type {{ t0: number, t1: number, w: string }[]} */
  let words = [];
  await step(j, 'transcribing', async () => {
    const out = join(root, 'blueprint', 'words.json');
    /* the voice came with its own word timings (ElevenLabs): no transcription needed */
    if (inp.words) {
      const given = JSON.parse(await readFile(inProject(root, inp.words).abs, 'utf8'));
      words = (given.words ?? []).map((/** @type {any} */ w) => ({ w: String(w.w), t0: Number(w.t0 ?? w.s), t1: Number(w.t1 ?? w.e) })).filter((/** @type {any} */ w) => w.w && Number.isFinite(w.t0) && Number.isFinite(w.t1));
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, JSON.stringify({ words }, null, 1));
      return `${words.length} words (from the voice)`;
    }
    if (!cfg.python || !cfg.scripts) throw new Error('the transcriber is not set up (~/.opsgen/pipeline.json)');
    await mkdir(dirname(out), { recursive: true });
    await run(cfg.python, [join(cfg.scripts, 'vm_words.py'), voice.abs, out, '--model', cfg.whisperModel], { job: j, timeoutMs: 30 * 60_000 });
    words = JSON.parse(await readFile(out, 'utf8')).words;
    return `${words.length} words`;
  }, !voice);
  /** @type {ReturnType<typeof planBlueprint>} */
  let bp;
  await step(j, 'planning', async () => {
    const seconds = Number(inp.seconds) || Number(/(\d{1,3})(?:\s*|-)(?:s\b|sec|second)/i.exec(String(inp.prompt ?? ''))?.[1]) || null;
    bp = planBlueprint({ recipe, refId: refKey, refSource, words, voice: voice ? { path: voice.rel, duration: voice.probe.duration } : null, assets, prompt: String(inp.prompt ?? ''),
      seconds, stage: inp.stage === '9:16' ? { w: 1080, h: 1920 } : inp.stage === '16:9' ? { w: 1920, h: 1080 } : recipe?.format ?? (assets.find((a) => a.kind === 'video') ? undefined : { w: 1080, h: 1920 }) });
    await writeFile(join(root, 'blueprint', 'blueprint.json'), JSON.stringify(bp, null, 1));
    return `${bp.scenes.length} scenes · ${bp.length}s${bp.limitations.length ? ` · ${bp.limitations.length} limits` : ''}`;
  });
  await step(j, 'building', async () => {
    await mkdir(join(root, 'captions'), { recursive: true });
    const caps = words.length ? 'captions/narration.vtt' : null;
    if (caps) await writeFile(join(root, caps), vttOf(words, Number(bp.captions.style?.words_per_card) > 0 ? Math.max(1, Math.round(Number(bp.captions.style.words_per_card))) : 3, Boolean(bp.captions.style?.upper)));
    if (bp.scenes.some((s) => !s.asset)) {
      await mkdir(join(root, 'cards'), { recursive: true });
      for (const s of bp.scenes.filter((x) => !x.asset)) await writeFile(join(root, 'cards', `scene-${s.i + 1}.html`), cardHtml(s.text || String(inp.prompt ?? '').slice(0, 80), bp.stage));
    }
    if (bp.fx.length) { await mkdir(join(root, 'assets'), { recursive: true }); await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=white:s=${bp.stage.w}x${bp.stage.h}`, '-frames:v', '1', join(root, 'assets', 'white.png')]); }
    /* the person's mascot narrates: one transparent clip over the picture, acting each scene's words */
    let mascot = null;
    if (inp.mascot) {
      const { mascotClip } = await import('../../src/mascot.mjs');
      const m = mascotClip({ scenes: bp.scenes, words, length: bp.length, stage: bp.stage, filmDir: root, name: String(inp.mascot), side: inp.mascotSide === 'left' ? 'left' : 'right' });
      await mkdir(join(root, 'cards'), { recursive: true });
      await writeFile(join(root, 'cards', 'mascot.html'), m.html);
      await writeFile(join(root, 'blueprint', 'mascot.json'), JSON.stringify({ acts: m.acts, poses: m.used }, null, 1));
      mascot = 'cards/mascot.html';
    }
    await writeFile(join(root, 'film.html'), filmOf(bp, { title: basename(root), captions: caps, mascot }));
    await writeFile(join(root, 'blueprint', 'VIDEO.md'), videoMd(bp, recipe));
    return `film.html · ${bp.scenes.length} scenes${caps ? ' · captions' : ''}`;
  });
  let render = null;
  await step(j, 'rendering', async () => {
    const before = new Set((await readdir(root)).filter((f) => f.endsWith('.mp4')));
    await run(process.execPath, [OPSGEN_BIN, 'render'], { cwd: root, job: j, timeoutMs: 45 * 60_000 });
    const after = (await readdir(root)).filter((f) => f.endsWith('.mp4'));
    const made = after.filter((f) => !before.has(f));
    const pick = made[0] ?? (await Promise.all(after.map(async (f) => ({ f, t: (await stat(join(root, f))).mtimeMs })))).sort((a, b) => b.t - a.t)[0]?.f;
    if (!pick) throw new Error('the render finished without an MP4');
    render = pick;
    return pick;
  }, inp.render === false);
  await step(j, 'qa', async () => {
    const file = join(root, render);
    const m = await probe(file);
    /** @type {string[]} */
    const issues = [];
    if (!m.video) issues.push('no picture stream');
    if (bp.audio.voice && !m.audio) issues.push('no sound stream');
    if (Math.abs(m.duration - bp.length) > 0.6) issues.push(`length ${m.duration.toFixed(2)}s, planned ${bp.length}s`);
    const black = await run('ffmpeg', ['-v', 'info', '-i', file, '-vf', 'blackdetect=d=0.5:pix_th=0.08', '-an', '-f', 'null', '-'], { timeoutMs: 10 * 60_000 }).catch((e) => String(e));
    const blacks = (black.match(/black_start/g) ?? []).length;
    if (blacks) issues.push(`${blacks} black stretch${blacks > 1 ? 'es' : ''} over 0.5s`);
    const qa = { file: render, duration: m.duration, w: m.w, h: m.h, audio: m.audio, issues };
    await writeFile(join(root, 'blueprint', 'qa.json'), JSON.stringify(qa, null, 1));
    j.result = { ...(j.result ?? {}), qa };
    return issues.length ? `${issues.length} issue${issues.length > 1 ? 's' : ''}: ${issues.join('; ')}` : `${m.w}×${m.h} · ${m.duration.toFixed(1)}s · clean`;
  }, !render);
  await step(j, 'ready', async () => { j.result = { ...(j.result ?? {}), film: 'film.html', blueprint: 'blueprint/blueprint.json', videoMd: 'blueprint/VIDEO.md', render }; });
}

async function findRecipe(/** @type {string} */ key) {
  const base = process.env.VM_WORKBENCH ?? join(homedir(), 'video-production-workbench');
  const f = join(base, 'dissections', key, 'recipe.json');
  return existsSync(f) ? f : null;
}

async function pump() {
  if (busy) return;
  const j = queue.shift();
  if (!j) return;
  busy = true;
  j.state = 'running'; await save(j);
  try { await produce(j); j.state = 'done'; }
  catch (e) { j.state = j.cancelled ? 'cancelled' : 'failed'; j.error = e instanceof Error ? e.message : String(e); }
  finally { busy = false; await save(j).catch(() => {}); void pump(); }
}

function newJob(/** @type {{ id: string, path: string }} */ project, /** @type {Record<string, unknown>} */ input) {
  /** @type {Job} */
  const j = { id: `job-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, project: project.id, root: project.path, input, state: 'queued',
    stages: STAGES.map(([id, label]) => ({ id, label, state: 'pending' })), created: Date.now() };
  jobs.set(j.id, j); queue.push(j);
  return j;
}

/**
 * `create` of a project. True when it was this route.
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {{ id: string, path: string }} project @param {string} rest
 */
export async function createRoute(req, res, project, rest) {
  if (rest === 'jobs' && req.method === 'GET') {
    /* this project's jobs, the ones on disk too (a restart cut short: interrupted) */
    const dir = join(project.path, '.film', 'jobs');
    /** @type {unknown[]} */
    const list = [];
    for (const f of (await readdir(dir).catch(() => [])).filter((x) => x.endsWith('.json'))) {
      const live = jobs.get(f.slice(0, -5));
      if (live) { list.push(view(live)); continue; }
      try { const d = JSON.parse(await readFile(join(dir, f), 'utf8')); if (d.state === 'running' || d.state === 'queued') d.state = 'interrupted'; list.push(d); } catch { /* skip */ }
    }
    json(res, 200, { jobs: list.sort((a, b) => /** @type {any} */ (b).created - /** @type {any} */ (a).created) });
    return true;
  }
  if (rest !== 'create' || req.method !== 'POST') return false;
  const body = await readJson(req);
  if (!body || typeof body !== 'object') throw new HttpError(400, '{ prompt, voice?, reference?, assets? }');
  const b = /** @type {Record<string, unknown>} */ (body);
  const input = { prompt: typeof b.prompt === 'string' ? b.prompt.slice(0, 4000) : '', voice: b.voice ?? null, reference: b.reference ?? null,
    assets: Array.isArray(b.assets) ? b.assets : [], seconds: b.seconds ?? null, render: b.render !== false,
    words: typeof b.words === 'string' ? b.words : null, mascot: typeof b.mascot === 'string' && /^[a-z0-9-]{1,40}$/.test(b.mascot) ? b.mascot : null,
    mascotSide: b.mascotSide === 'left' ? 'left' : 'right', stage: b.stage === '16:9' ? '16:9' : b.stage === '9:16' ? '9:16' : null };
  if (input.words) inProject(project.path, input.words);
  /* checked now, so a bad path is a 400 here and not a failed job later */
  if (input.voice) inProject(project.path, input.voice);
  if (input.reference && typeof input.reference === 'object' && 'url' in input.reference) safeUrl(/** @type {any} */ (input.reference).url);
  for (const a of input.assets) inProject(project.path, a);
  const j = newJob(project, input);
  await save(j);
  void pump();
  json(res, 202, { job: view(j) });
  return true;
}

/**
 * `jobs/<id>[/cancel|/retry]`. True when it was one.
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {string[]} parts
 */
export async function jobsRoute(req, res, parts) {
  if (parts[0] !== 'jobs' || parts.length < 2) return false;
  const j = jobs.get(parts[1]);
  if (!j) throw new HttpError(404, 'no such job (it may have ended before a restart: read the project\'s jobs)');
  if (parts.length === 2 && req.method === 'GET') { json(res, 200, { job: view(j) }); return true; }
  if (parts[2] === 'cancel' && req.method === 'POST') {
    j.cancelled = true; j.kill?.();
    const i = queue.indexOf(j); if (i >= 0) { queue.splice(i, 1); j.state = 'cancelled'; await save(j); }
    json(res, 200, { job: view(j) }); return true;
  }
  if (parts[2] === 'retry' && req.method === 'POST') {
    if (j.state === 'running' || j.state === 'queued') throw new HttpError(409, 'still running');
    const again = newJob({ id: j.project, path: j.root }, j.input);
    await save(again); void pump();
    json(res, 202, { job: view(again) }); return true;
  }
  return false;
}

/** Test hook: the stages a job goes through. */
export const STAGE_IDS = STAGES.map(([id]) => id);
