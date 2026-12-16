// @ts-check
/**
 * `opsgen make`: one brand's whole video in one run, resumable stage by stage; `opsgen make batch`: many overnight.
 *
 *   opsgen make --brand <slug> --length <s> [--topic "<idea>"] [--engine codex|claude] [--images 2] [--yes] [--mascot souvik3d]
 *   opsgen make proceed --brand <slug> [--run <id>]    continue a run from where it stopped (after you approved)
 *   opsgen make status --brand <slug>                  where the newest run is
 *   opsgen make batch --brand <slug> --count 25 --length 105 [--engine codex]
 *        a slate of different topics and formats, then each made end to end without stopping; scripts, voices and
 *        pictures for the next reel are made while the last one renders (renders one at a time). It stops cleanly
 *        when the ElevenLabs characters run out. Finished films are copied to the brand's outbox.
 *
 * Stages: script (researched, the length, one hard stance, a motion-graphics scene per beat; Codex first by default,
 * the other engine when one runs out) → [approve] → voice (ElevenLabs, the person's cloned voice, word timings) →
 * project → pictures (ChatGPT image bridge) → film (src/reel.mjs: scenes, the mascot acting every line, captions,
 * sound design, music bed) → render (-14 LUFS) → outbox. State: <brand>/runs/<id>/state.json after every stage.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { currentBrand, ensureBrand, listBrands, scriptHome, targetLength } from '../../src/scriptwriter.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OPSGEN_BIN = resolve(HERE, '../../bin/opsgen.mjs');
const STAGES = /** @type {const} */ (['script', 'approve-script', 'voice', 'project', 'assets', 'film', 'render']);

/** An engine stopped because its plan ran out (not because the work failed): switch and go on. */
export const LIMIT = /usage limit|rate.?limit|quota|exhausted|out of credits|credit balance|too many requests|\b429\b|overloaded|hit your limit|limit reached|resets? at/i;

/** What the script writer is told about the pictures: one scene per beat, from the kit in src/scenes.mjs. */
export const SCENE_GUIDE = `Every beat (and the hook) gets "scene": the motion graphic shown while it is said. Types:
 {"type":"kinetic","words":["3-7 words","*accent*"],"pill":"LABEL"} · {"type":"stat","value":"40","suffix":"%","label":"...","source":"site name"}
 {"type":"laptop","title":"...","tags":["short callouts"]} (shows the brand's real website/dashboard screens) · {"type":"phone","title":"...","tags":[...]} (the real app)
 {"type":"list","title":"...","items":["3-5 short items"],"mark":"check"|"x"} · {"type":"versus","left":{"title":"Myth","text":"..."},"right":{"title":"Sach","text":"..."}}
 {"type":"search","query":"what people google","results":[{"title":"...","note":"..."}]} · {"type":"chat","title":"...","messages":[{"from":"them","text":"..."},{"from":"me","text":"..."}]}
 {"type":"quote","text":"the line, *accent*","by":"..."} · {"type":"image","title":"2-4 words","prompt":"a premium photoreal picture brief, vertical, no text"}
Rules: 2-3 "image" scenes (cinematic b-roll: they become real AI video shots; give each a "prompt" and a "motion": the camera move and action); at least 1 laptop or phone; at least 1 stat (only with a real source in "sources"); mix 6+ types; a long beat may have "scenes":[two]. Short on-screen words (Hinglish/English), *stars* mark the accent word. Also "ctaScene" for the CTA and "format" (the video's format).`;

/** @typedef {{ id: string, brand: string, length: number | null, topic: string, format?: string, look?: string, stage: string, done: string[], engine?: string,
 *   scriptDir?: string, voice?: { mp3: string, words: string, dur: number }, project?: { id: string, path: string },
 *   assets?: string[], clips?: (string | null)[], film?: string, out?: string, log: { at: string, what: string }[], waiting?: string, failed?: string }} Run */

const runsDir = () => join(scriptHome(), 'runs');
const now = () => new Date().toISOString();
/** @param {Run} r */
const save = (r) => { mkdirSync(join(runsDir(), r.id), { recursive: true }); writeFileSync(join(runsDir(), r.id, 'state.json'), JSON.stringify(r, null, 1)); };
/** @param {Run} r @param {string} what */
const note = (r, what) => { r.log.push({ at: now(), what }); save(r); };
/** @param {string | undefined} id */
function loadRun(id) {
  if (id) { const f = join(runsDir(), id, 'state.json'); return existsSync(f) ? /** @type {Run} */ (JSON.parse(readFileSync(f, 'utf8'))) : null; }
  if (!existsSync(runsDir())) return null;
  const all = readdirSync(runsDir()).map((d) => join(runsDir(), d, 'state.json')).filter((f) => existsSync(f));
  const f = all.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  return f ? /** @type {Run} */ (JSON.parse(readFileSync(f, 'utf8'))) : null;
}
/** Where finished films go: OPSGEN_OUTBOX, else ~/.opsgen/brands/<b>/outbox. */
const outbox = () => process.env.OPSGEN_OUTBOX || join(scriptHome(), 'outbox');

/** The script stage, on one engine and then the other when the first runs out. @param {string} brief @param {string | undefined} first @param {(s: string) => void} say */
export async function writeWithFailover(brief, first, say, write = /** @type {(b: string, e: string, s: (x: string) => void) => Promise<{ engine: string, text: string, error?: string }>} */ (async (b, e, s) => (await import('./script.mjs')).writeScript(b, e, s))) {
  const order = first === 'claude' ? ['claude', 'codex'] : ['codex', 'claude'];
  let last = '';
  for (const [i, engine] of order.entries()) {
    const b = i === 0 ? brief : `${brief}\n\n(Hand-off: the previous engine stopped mid-work (${last.slice(0, 160)}). Look in scripts/ and research/ for what it already did today, reuse it, and finish.)`;
    try {
      const r = await write(b, engine, say);
      if (r.error && LIMIT.test(r.error) && i === 0) { last = r.error; say(`${engine} ran out (${r.error.slice(0, 80)}): switching`); continue; }
      return r;
    } catch (e) {
      last = /** @type {Error} */ (e).message;
      if (i === 0 && (LIMIT.test(last) || /no agent|not signed in|not installed/i.test(last))) { say(`${engine} stopped (${last.slice(0, 80)}): switching`); continue; }
      throw e;
    }
  }
  throw new Error(`both engines stopped: ${last}`);
}

/** Run opsgen as a child, its stderr to `say`. @param {string[]} args @param {string} cwd @param {(s: string) => void} say */
const opsgen = (args, cwd, say) => new Promise((done) => {
  const c = spawn(process.execPath, [OPSGEN_BIN, ...args], { cwd, env: { ...process.env, OPSGEN_NO_UPDATE_CHECK: '1' }, windowsHide: true });
  let out = '';
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { out += d; for (const l of String(d).split('\n')) if (l.trim()) say(`  ${l.trim()}`); });
  c.on('close', (code) => done({ code: code ?? 1, out }));
});

/** Studio, for the project registry and the render. */
async function studioCall() {
  const { ensureStudio } = await import('../client.mjs');
  const studio = await ensureStudio(() => {});
  return async (/** @type {string} */ path, /** @type {unknown} */ body = undefined) => {
    const res = await fetch(`${studio.origin}/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-studio-key': studio.key }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error ?? `${path}: ${res.status}`);
    return j;
  };
}

/**
 * Run a run's stages, from where it is, up to (not including) `until`.
 * @param {Run} r @param {{ yes: boolean, engine?: string, images: number, mascot: string, until?: string }} o @param {(s: string) => void} say
 */
export async function runStages(r, o, say) {
  if (r.length) process.env.OPSGEN_LENGTH = String(r.length);
  process.env.OPSGEN_CHAT_EFFORT ||= 'medium';
  const scriptJson = () => JSON.parse(readFileSync(join(/** @type {string} */ (r.scriptDir), 'script.json'), 'utf8'));
  for (const stage of STAGES) {
    if (r.done.includes(stage)) continue;
    if (o.until === stage) return { code: 0, lines: [`${r.id}: ready for ${stage}`] };
    r.stage = stage; save(r);
    say(`── ${r.id} · ${stage}`);
    if (stage === 'script') {
      const before = new Set(existsSync(join(scriptHome(), 'scripts')) ? readdirSync(join(scriptHome(), 'scripts')) : []);
      const brief = r.topic
        ? `Write the script on: ${r.topic}.${r.format ? ` Format: ${r.format}.` : ''}`
        : 'Today\'s script for this brand. If brand.md or research/ shows something new the brand shipped or learned, make it about that; otherwise market the brand\'s product: research what its audience struggles with right now and take the hardest defensible contrarian side.';
      const lookNote = r.look ? ` The video is made in the "${r.look}" look (${/** @type {any} */ (LOOK_NOTES)[r.look] ?? ''}).` : '';
      const w = await writeWithFailover(`${brief}${lookNote} Research first, every time (people's real problems in this niche, what is trending). Take ONE hard stance and argue it to the end: relatable, a little controversial, never preachy. Hinglish, the way people talk. The hook is a pattern-interrupt said in under 2 s (a blunt claim, a callout, a number that stings), never a greeting. Speak with conviction: no disclaimers or hedges ("ye example hai", "ye sample hai", "shayad", "ho sakta hai"); keep every claim true by choosing claims you can back, not by apologising. Give a concrete story or picture in every third beat (a shop, a customer, a rupee amount). End on a line people want to comment on. Write it in short spoken units chained by but / so / and then (RULES 4b), with a callback to the hook at the end, and write "performance": the same words with ElevenLabs v3 audio tags ([curious], [sarcastic], [serious], [excited], [whispers], [laughs], [short pause]...) so the voice ACTS it: a new emotion at every turn, a pause before every reveal.\n\n${SCENE_GUIDE}`, o.engine, say);
      r.engine = w.engine;
      const made = (existsSync(join(scriptHome(), 'scripts')) ? readdirSync(join(scriptHome(), 'scripts')) : []).filter((d) => !before.has(d) && existsSync(join(scriptHome(), 'scripts', d, 'script.json')));
      if (!made.length) { r.failed = 'the writer saved no script'; note(r, r.failed); return { code: 1, lines: [w.text.trim().slice(-800), '', 'no script was saved'] }; }
      r.scriptDir = join(scriptHome(), 'scripts', made.sort().pop() ?? '');
      note(r, `script by ${w.engine}: ${r.scriptDir}`);
    }
    if (stage === 'approve-script' && !o.yes) {
      r.waiting = 'approve the script'; save(r);
      return { code: 0, lines: [readFileSync(join(/** @type {string} */ (r.scriptDir), 'script.md'), 'utf8'), '', `waiting for you: approve the script. Then: opsgen make proceed --brand ${r.brand} --run ${r.id}`] };
    }
    if (stage === 'voice') {
      const { say: speak } = await import('../../src/voice.mjs');
      const v = await speak(/** @type {string} */ (r.scriptDir));
      if ('dry' in v) throw new Error('unexpected dry run');
      r.voice = { mp3: join(v.dir, 'voice.mp3'), words: join(v.dir, 'words.json'), dur: v.dur };
      note(r, `voice: ${v.dur} s, ${v.chars} characters (${v.left} left this month)`);
    }
    if (stage === 'project') {
      const s = scriptJson();
      const call = await studioCall();
      const j = await call('projects', { name: `${r.brand} ${String(s.topic ?? 'video').replace(/[^\w\s-]+/g, ' ').trim().slice(0, 48)}` });
      r.project = { id: j.project.id, path: j.project.path };
      mkdirSync(join(r.project.path, 'assets', 'vo'), { recursive: true });
      const v = /** @type {NonNullable<Run['voice']>} */ (r.voice);
      copyFileSync(v.mp3, join(r.project.path, 'assets', 'vo', 'voice.mp3'));
      copyFileSync(v.words, join(r.project.path, 'assets', 'vo', 'words.json'));
      copyFileSync(join(/** @type {string} */ (r.scriptDir), 'script.json'), join(r.project.path, 'script.json'));
      note(r, `project ${r.project.path}`);
    }
    if (stage === 'assets') {
      const s = scriptJson();
      const all = [s.hook, ...(s.beats ?? [])].flatMap((b) => (Array.isArray(b?.scenes) ? b.scenes : b?.scene ? [b.scene] : [])).filter((x) => x?.type === 'image');
      const want = all.slice(0, Math.max(0, Math.min(8, /** @type {any} */ (LOOK_IMAGES)[r.look ?? ''] ?? o.images)));
      r.assets = r.assets ?? [];
      r.clips = r.clips ?? [];
      const mode = process.env.OPSGEN_ASSETS ?? 'auto';
      const viaHf = mode === 'higgsfield' || (mode === 'auto' && Date.now() < Date.parse(process.env.OPSGEN_HF_FREE_UNTIL ?? '2026-12-01T06:04:00Z'));
      /* Higgsfield jobs are submitted up front, so they queue together; each is then waited for in turn */
      /** @type {Record<number, string>} */
      const jobs = {};
      if (viaHf) {
        const { submitImage } = await import('../../src/higgsfield.mjs');
        for (const [i, sc] of want.entries()) {
          if (r.assets.length > i) continue;
          try { jobs[i] = await submitImage(`${sc.prompt ?? sc.title}. Photoreal, cinematic light, rich colour, crisp detail, vertical 9:16. No text, no logos, no watermark. Keep the lower third calm.`, say); say(`  Higgsfield picture ${i + 1} queued`); }
          catch (e) { note(r, `Higgsfield submit ${i + 1}: ${/** @type {Error} */ (e).message.slice(0, 120)}`); }
        }
      }
      for (const [i, sc] of want.entries()) {
        if (r.assets.length > i) continue;
        if (viaHf && jobs[i]) {
          try {
            const { hfShot } = await import('../../src/higgsfield.mjs');
            say(`  Higgsfield shot ${i + 1}/${want.length}`);
            const brief = `${sc.prompt ?? sc.title}. Photoreal, cinematic light, rich colour, crisp detail, vertical 9:16. No text, no logos, no watermark. Keep the lower third calm.`;
            const got = await hfShot({ brief, imageJob: jobs[i], wait: Number(process.env.OPSGEN_HF_WAIT ?? 8), motion: sc.motion ?? 'slow cinematic push-in, subtle natural movement, light shifting, no cuts', seconds: 5, dir: join(/** @type {any} */ (r.project).path, 'assets', 'gen'), name: `scene-${i + 1}` }, say);
            r.assets.push(`assets/gen/scene-${i + 1}.png`);
            r.clips.push(got.video ? `assets/gen/scene-${i + 1}.mp4` : null);
            save(r);
            continue;
          } catch (e) { note(r, `Higgsfield shot ${i + 1} failed (${/** @type {Error} */ (e).message.slice(0, 120)}); using the ChatGPT image bridge`); }
        }
        const brief = `${sc.prompt ?? sc.title}. Vertical 9:16 frame for a premium Indian short-form video, cinematic light, rich colour, crisp detail, photoreal. No text, no logos, no watermark. Leave the lower third calm.`;
        say(`  picture ${i + 1}/${want.length}`);
        const got = /** @type {{ code: number, out: string }} */ (await opsgen(['asset', brief, '--name', `scene-${i + 1}`, '--size', '1024x1536'], /** @type {any} */ (r.project).path, say));
        const rel = got.out.match(/assets\/gen\/[\w.-]+\.png/)?.[0];
        if (got.code || !rel) { note(r, `picture ${i + 1} failed; that scene becomes kinetic type`); break; }
        r.assets.push(rel); r.clips.push(null); save(r);
      }
      note(r, `${r.assets.length} pictures`);
    }
    if (stage === 'film') {
      const p = /** @type {NonNullable<Run['project']>} */ (r.project);
      const { buildReel, bring } = await import('../../src/reel.mjs');
      const screensDir = join(scriptHome(), 'assets', 'screens');
      const screens = existsSync(screensDir) ? bring(p.path, readdirSync(screensDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).map((f) => join(screensDir, f)), 'assets/screens') : [];
      const w = JSON.parse(readFileSync(join(p.path, 'assets', 'vo', 'words.json'), 'utf8'));
      if (r.look && r.look !== 'classic') {
        const { buildFormatFilm } = await import('../../src/formats.mjs');
        const { segmentsOf, timeSegments } = await import('../../src/reel.mjs');
        const words = w.words.map((/** @type {any} */ x) => ({ w: String(x.w), t0: Number(x.t0 ?? x.s), t1: Number(x.t1 ?? x.e) }));
        const length = w.dur ?? r.voice?.dur ?? 60;
        const segs = timeSegments(segmentsOf(scriptJson()), words, length);
        /* the heavy layer: 27 objects and 4 plates planned from the script, drawn in parallel, cut out (src/heavy-assets.mjs) */
        let heavy;
        if (process.env.OPSGEN_HEAVY !== '0') {
          try { const { heavyAssets } = await import('../../src/heavy-assets.mjs'); heavy = await heavyAssets(scriptJson(), p.path, say); note(r, `heavy assets: ${Object.keys(heavy.objects).length} objects, ${heavy.plates.length} plates`); }
          catch (e) { note(r, `heavy assets skipped: ${/** @type {Error} */ (e).message.slice(0, 160)}`); }
        }
        const b = await buildFormatFilm({ dir: p.path, format: r.look, segs, words, length, brand: r.brand.replace(/^\w/, (c) => c.toUpperCase()), mascot: o.mascot, pictures: r.assets ?? [], clips: r.clips ?? [], screens, voice: 'assets/vo/voice.mp3', title: r.topic || undefined, seed: r.id.charCodeAt(r.id.length - 1), heavy });
        note(r, `film (${b.format}): ${b.layers} rig layers, ${b.sfx} real sounds, music: ${b.music.join(' + ') || 'none'}`);
      } else {
        const b = buildReel({ dir: p.path, script: scriptJson(), words: w.words, voice: 'assets/vo/voice.mp3', length: w.dur ?? r.voice?.dur ?? 60, mascot: o.mascot, pictures: r.assets ?? [], clips: r.clips ?? [], screens, title: r.topic || undefined });
        note(r, `film: ${b.shots} scenes over ${b.segments} beats, ${b.sfx} sounds, palette ${b.palette}`);
      }
    }
    if (stage === 'render') {
      const p = /** @type {NonNullable<Run['project']>} */ (r.project);
      const got = /** @type {{ code: number, out: string }} */ (await opsgen(['render', '--loudness=-14'], p.path, say));
      const mp4 = join(p.path, `${basename(p.path)}.mp4`);
      if (got.code || !existsSync(mp4)) { r.failed = `render failed: ${got.out.trim().split('\n').slice(-2).join(' ')}`; note(r, r.failed); return { code: 1, lines: [r.failed] }; }
      mkdirSync(outbox(), { recursive: true });
      const slug = basename(/** @type {string} */ (r.scriptDir));
      r.out = join(outbox(), `${slug}.mp4`);
      copyFileSync(mp4, r.out);
      r.film = mp4;
      note(r, `rendered → ${r.out}`);
    }
    r.done.push(stage); save(r);
  }
  r.stage = 'done'; save(r);
  return { code: 0, lines: [`done: ${r.out ?? r.film}`, `project: ${r.project?.path}`] };
}

/** `opsgen make …`. @param {string[]} args @param {(s: string) => void} say */
export async function makeRun(args, say = () => {}) {
  const sub = ['proceed', 'status', 'batch'].includes(args[0]) ? args[0] : 'new';
  const rest = sub === 'new' ? args : args.slice(1);
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const brand = currentBrand();
  if (!brand) return { code: 2, lines: [`opsgen make --brand <${listBrands().map((b) => b.slug).join('|') || 'slug'}> --length <seconds> [--topic "…"] [--yes]  ·  make batch --brand … --count 25 --length 105`] };
  if (!listBrands().some((b) => b.slug === brand)) ensureBrand({ name: brand });
  const o = { yes: rest.includes('--yes') || sub === 'batch', engine: opt('engine') ?? process.env.OPSGEN_ENGINE ?? 'codex', images: Number(opt('images') ?? 3), mascot: opt('mascot') ?? 'souvik3d' };

  if (sub === 'status') {
    const r = loadRun(opt('run'));
    return { code: 0, lines: r ? [`${r.id}: ${r.failed ? `failed: ${r.failed}` : r.waiting ? `waiting: ${r.waiting}` : `at ${r.stage}`} · done ${r.done.join(', ') || 'nothing'}`, ...r.log.slice(-6).map((l) => `  ${l.at.slice(11, 19)} ${l.what}`)] : ['no runs yet'] };
  }
  if (sub === 'proceed') {
    const r = loadRun(opt('run'));
    if (!r) return { code: 2, lines: ['no run to continue: opsgen make --brand … first'] };
    if (r.waiting) { note(r, `approved: ${r.waiting}`); r.done.push(r.stage); delete r.waiting; }
    delete r.failed;
    return runStages(r, { ...o, yes: true }, say);
  }
  if (sub === 'batch') return batch(brand, Number(opt('count') ?? 20), targetLength() ?? 105, o, say);
  const id = `${now().slice(0, 10)}-${Date.now().toString(36).slice(-5)}`;
  /** @type {Run} */
  const r = { id, brand, length: targetLength(), topic: opt('topic') ?? '', look: nextLook(opt('look')), stage: 'script', done: [], log: [] };
  note(r, `new run: ${brand}${r.length ? `, ${r.length} s` : ''}${r.topic ? `, "${r.topic}"` : ''}`);
  return runStages(r, o, say);
}

/** The looks (src/formats.mjs), from the reference reels: what the writer is told about each, and how many pictures it needs. */
export const LOOK_NOTES = {
  'presenter-ui': 'the 3D mascot presents next to UI cards: prices, chats, code, counters; caption card top left',
  'print-myths': 'cream paper and black sections, "myth 1/3" structure, illustrated UI props with hard shadows: write it as myths busted one by one',
  'neon-hud': 'a neon HUD: big uppercase lines, panels that unlock one by one: write it as steps or tools unlocked 01, 02, 03',
  'ember-grid': 'an ember grid with a 4-chapter stepper: write it in 4 clear chapters, each with a number or a tool',
  'poster-room': 'editorial posters swapping per line: every beat has a strong 1-2 word on-screen headline and an "image" scene',
  'kinetic-3d': 'big 3D words flying past a camera: short punchy lines, one bold on-screen phrase per beat',
  'cinematic': 'full-screen AI film shots per beat with small captions: give almost every beat an "image" scene with a vivid prompt and motion, like a short film or a skit',
};
export const LOOK_IMAGES = { 'presenter-ui': 2, 'print-myths': 2, 'neon-hud': 1, 'ember-grid': 2, 'poster-room': 5, 'kinetic-3d': 3, 'cinematic': 7 };
/** The next look for a brand: the one used longest ago (a ledger in the brand folder). @param {string | undefined} want */
export function nextLook(want) {
  const names = Object.keys(LOOK_NOTES);
  if (want && (names.includes(want) || want === 'classic')) return want;
  const f = join(scriptHome(), 'looks.json');
  /** @type {string[]} */
  let used = []; try { used = JSON.parse(readFileSync(f, 'utf8')); } catch { /* first */ }
  const pick = names.sort((a, b) => (used.lastIndexOf(a) - used.lastIndexOf(b)))[0];
  writeFileSync(f, JSON.stringify([...used, pick].slice(-50)));
  return pick;
}

/** The formats a batch mixes, so no two reels in a row look alike. */
export const FORMATS = ['myth vs truth breakdown (versus scenes)', 'story of a real shop owner (chat + phone)', 'hot take rant with stats', 'listicle: 5 mistakes (list scenes)', 'laptop tour of what a good website does (laptop scenes)', 'Google search reality check (search scenes)', 'case study: the Bakalo grocery app (phone scenes)', 'money math: what a missing website costs (stat scenes)', 'customer complaints read out (chat scenes)', 'before vs after (versus + laptop)'];

/**
 * Overnight: a slate of different topics, then each reel end to end. Scripts/voice/pictures of the next reel are made
 * while the previous renders. @param {string} brand @param {number} count @param {number} length
 * @param {{ yes: boolean, engine?: string, images: number, mascot: string }} o @param {(s: string) => void} say
 */
async function batch(brand, count, length, o, say) {
  const { quota } = await import('../../src/voice.mjs');
  const q = await quota();
  const per = Math.round(length * 9); /* measured: ~6.7 billed characters a second of Hinglish speech, with margin */
  const fits = Math.floor(q.left / per);
  if (fits < count) say(`ElevenLabs: ${q.left} characters left ≈ ${fits} reels of ${length} s (asked ${count}); making ${Math.max(0, fits)}`);
  const n = Math.max(0, Math.min(count, fits));
  if (!n) return { code: 1, lines: ['no ElevenLabs characters left for a reel this month'] };
  /* the slate: different topics, angles and formats (kept, so a restarted batch goes on with the same slate) */
  const slateFile = join(scriptHome(), 'runs', `slate-${now().slice(0, 10)}.json`);
  /** @type {{ topic: string, stance?: string, format?: string, run?: string }[]} */
  let slate = existsSync(slateFile) ? JSON.parse(readFileSync(slateFile, 'utf8')) : [];
  if (slate.length < n) {
    say('── slate');
    const w = await writeWithFailover(`Plan a slate of ${n + 3} DIFFERENT short-video ideas for this brand (do not write scripts yet, do not save a script). Research the niche first: the audience's real problems in their words and what is trending now. Each idea: a sharp topic, ONE hard contrarian stance (relatable, a little controversial, impactful), and a format from this list, using every format at least once: ${FORMATS.join(' | ')}. No two ideas alike; check each with script_fresh / opsgen script fresh. Reply with ONLY a JSON array: [{"topic":"...","stance":"...","format":"..."}].`, o.engine, say);
    const m = w.text.match(/\[[\s\S]*\]/);
    try { slate = JSON.parse(m?.[0] ?? '[]').filter((x) => x?.topic); } catch { slate = []; }
    if (!slate.length) return { code: 1, lines: ['the slate came back empty', w.text.slice(-600)] };
    mkdirSync(dirname(slateFile), { recursive: true });
    writeFileSync(slateFile, JSON.stringify(slate, null, 1));
  }
  /* producer: script → voice → project → pictures → film (built); consumer: render, one at a time */
  /** @type {Run[]} */
  const ready = [];
  let producing = true, made = 0, failed = 0;
  const lines = [];
  const consumer = (async () => {
    for (;;) {
      const r = ready.shift();
      if (!r) { if (!producing) return; await new Promise((ok) => setTimeout(ok, 5000)); continue; }
      try { const got = await runStages(r, o, say); if (got.code) failed++; else { made++; lines.push(`✓ ${r.out}`); } } catch (e) { failed++; note(r, `render error: ${/** @type {Error} */ (e).message}`); }
    }
  })();
  let started = 0;
  for (const item of slate) {
    if (started >= n) break;
    let r = item.run ? loadRun(item.run) : null;
    if (r?.stage === 'done') { started++; continue; }
    if (!r) {
      r = { id: `${now().slice(0, 10)}-${Date.now().toString(36).slice(-5)}`, brand, length, topic: `${item.topic} — stance: ${item.stance ?? ''}`, format: item.format, look: nextLook(undefined), stage: 'script', done: [], log: [] };
      item.run = r.id; writeFileSync(slateFile, JSON.stringify(slate, null, 1));
      note(r, `batch: "${item.topic}" (${item.format ?? 'any format'})`);
    }
    started++;
    /* keep at most 2 built reels waiting for the renderer: no point racing ahead of it */
    while (ready.length >= 2) await new Promise((ok) => setTimeout(ok, 10000));
    try {
      const got = await runStages(r, { ...o, until: 'render' }, say);
      if (got.code) { failed++; continue; }
      ready.push(r);
    } catch (e) {
      failed++; r.failed = /** @type {Error} */ (e).message; note(r, `failed: ${r.failed}`);
      if (/characters; .* left this month/.test(r.failed)) break;
    }
  }
  producing = false;
  await consumer;
  return { code: made ? 0 : 1, lines: [`batch: ${made} reels made, ${failed} failed · outbox ${outbox()}`, ...lines] };
}
