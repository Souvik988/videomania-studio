// @ts-check
/**
 * The script writer (docs/claude-editor/script-engine/ARCHITECTURE.md): Studio's chat agent in script mode — the same
 * engines (Claude Code or ChatGPT through Codex, the person's own sign-in), told scriptwriter/RULES.md, the person's
 * brand.md and the workflow (src/scriptwriter.mjs), working in the person's script workspace (~/.opsgen/script).
 *
 *   GET|POST /api/script/chat, POST /api/script/chat/stop   the chat (as a project's chat, over the workspace)
 *   opsgen script write "<brief>" [--engine claude|codex]    one researched script, headless
 *   opsgen script daily [--engine …]                          today's script: the topic chosen fresh by the agent
 *   opsgen script video <scripts/dir>                         the script handed to OpsGen Create (a new project)
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_NAMES, chatArgs, chatRoute, claudePath, codexArgs, codexPath, codexScript, enginesHere, pickEngine, readEvent, shimDir } from './chat.mjs';
import { brandSlug, brandsHome, ensureBrand, listBrands, scriptHome, scriptSystem } from '../../src/scriptwriter.mjs';
import { HttpError, json, readJson } from './http.mjs';

const WIN = process.platform === 'win32';
const HERE = dirname(fileURLToPath(import.meta.url));

/** What Codex is told about its hands in script mode. */
export const SCRIPT_CODEX_NOTE = 'Your hands are the MCP tools of the server "opsgen": research {pains: "<audience>"} (their problems in their words), research {topic} (what works now), research {read: link}, get, asset, script_fresh {topic}, script_check {script}, script_save {script}. Pass the script as a JSON object to script_check and script_save (you cannot write files). Never run opsgen in a shell.';

/** The chat agent's options in script mode. */
const scriptOptions = () => ({ system: scriptSystem(), codexNote: SCRIPT_CODEX_NOTE, write: true, turns: 40, effort: process.env.OPSGEN_SCRIPT_EFFORT || 'medium', film: false });

/** The workspace as the chat's "project". */
function workspace() {
  const path = scriptHome();
  for (const d of ['research', 'scripts', '.film']) mkdirSync(join(path, d), { recursive: true });
  return { id: '__script', path };
}

/**
 * `/api/script/…`. True when it was this route.
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {string[]} parts
 */
export async function scriptRoute(req, res, parts) {
  if (parts[0] !== 'script') return false;
  const rest = parts.slice(1).join('/');
  /* the newest script, for "Make video": its JSON and the Create prompt made from it */
  if (rest === 'latest' && req.method === 'GET') {
    const dir = newestScript();
    if (!dir) { json(res, 200, { script: null }); return true; }
    const script = JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8'));
    json(res, 200, { dir, script, prompt: createPrompt(script), md: existsSync(join(dir, 'script.md')) ? readFileSync(join(dir, 'script.md'), 'utf8') : '' });
    return true;
  }
  /* brand workspaces: list, add (name + website) */
  if (rest === 'brands' && req.method === 'GET') { json(res, 200, { brands: listBrands() }); return true; }
  if (rest === 'brands' && req.method === 'POST') {
    const b = /** @type {any} */ (await readJson(req));
    const url = typeof b?.url === 'string' && /^https?:\/\/[^\s]{3,300}$/.test(b.url) ? b.url : undefined;
    const made = ensureBrand({ name: String(b?.name ?? '').slice(0, 60), url, about: typeof b?.about === 'string' ? b.about.slice(0, 300) : undefined });
    json(res, 200, { brand: { ...made.profile, slug: made.slug } });
    return true;
  }
  /* a whole run for a brand (make.mjs), in the background; its state is read back from the brand's runs/ */
  if (rest === 'make' && req.method === 'POST') {
    const b = /** @type {any} */ (await readJson(req));
    const brand = brandSlug(b?.brand);
    if (!brand || !listBrands().some((x) => x.slug === brand)) throw new HttpError(400, 'pick a brand');
    const length = Math.max(15, Math.min(600, Math.round(Number(b?.length) || 60)));
    const args = [resolve(HERE, '../../bin/opsgen.mjs'), 'make', ...(b?.proceed ? ['proceed'] : []), '--brand', brand, '--length', String(length),
      ...(typeof b?.topic === 'string' && b.topic.trim() ? ['--topic', b.topic.trim().slice(0, 400)] : []),
      ...(typeof b?.look === 'string' && /^[a-z0-9-]{3,30}$/.test(b.look) ? ['--look', b.look] : [])];
    const child = spawn(process.execPath, args, { cwd: scriptHome(), env: { ...process.env, OPSGEN_NO_UPDATE_CHECK: '1' }, detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
    json(res, 200, { started: true, brand, length });
    return true;
  }
  /* the reel's motion as an After-Effects-style rig, opened in the rig editor (src/rig.mjs) on a local port */
  if (rest === 'rig/open' && req.method === 'POST') {
    const b = /** @type {any} */ (await readJson(req));
    const file = typeof b?.path === 'string' ? resolve(b.path) : '';
    if (!/\.rig\.json$/.test(file) || !existsSync(file)) throw new HttpError(400, 'no rig at that path');
    const { rigEdit } = await import('../../src/rig.mjs');
    const port = 4790 + (Math.abs([...file].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 200);
    let url;
    try { url = rigEdit(file, port).url; } catch { url = `http://127.0.0.1:${port}/`; }
    json(res, 200, { url });
    return true;
  }
  if (rest.startsWith('make/status') && req.method === 'GET') {
    const brand = brandSlug(new URL(req.url ?? '', 'http://x').searchParams.get('brand'));
    const dir = join(brandsHome(), brand, 'runs');
    const runs = brand && existsSync(dir) ? readdirSync(dir).map((d) => join(dir, d, 'state.json')).filter((f) => existsSync(f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs) : [];
    json(res, 200, { run: runs[0] ? JSON.parse(readFileSync(runs[0], 'utf8')) : null });
    return true;
  }
  return chatRoute(req, res, workspace(), rest, scriptOptions());
}

/** Run the script writer once, headless: the brief in, its last answer out. @param {string} brief @param {unknown} asked @param {(s: string) => void} say */
export async function writeScript(brief, asked, say = () => {}) {
  const engine = pickEngine(asked, await enginesHere());
  if (!engine) throw new Error('no agent on this computer: install Claude Code (`claude auth login`) or Codex (`codex login`)');
  const ws = workspace(), o = scriptOptions();
  const bin = await shimDir();
  const env = { ...process.env, PATH: `${bin}${WIN ? ';' : ':'}${process.env.PATH ?? ''}`, OPSGEN_NO_UPDATE_CHECK: '1' };
  delete env.ANTHROPIC_API_KEY; delete env.OPENAI_API_KEY;
  for (const k of Object.keys(env)) if (/^(CLAUDE_CODE_|CLAUDE_PID$|CLAUDE_EFFORT$|CLAUDECODE$|CODEX_)/.test(k)) delete env[k];
  const prompt = engine === 'codex' ? `${o.system}\n- ${o.codexNote}\n\n---\n\n${brief}` : brief;
  say(`script writer: ${ENGINE_NAMES[engine]} in ${ws.path}`);
  const js = engine === 'codex' ? codexScript() : null;
  const child = engine === 'claude'
    ? spawn(claudePath(), chatArgs(null, o), { cwd: ws.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
    : js ? spawn(process.execPath, [js, ...codexArgs(null)], { cwd: ws.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
      : spawn(codexPath(), codexArgs(null), { cwd: ws.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], shell: WIN });
  return new Promise((done, fail) => {
    let buf = '', text = '', error = '', streamed = false;
    child.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        const got = readEvent(engine, ev);
        if (got.tool) say(`  · ${got.tool}`);
        if (got.text && (got.delta || !got.done || !streamed)) { if (got.delta) streamed = true; text += (!got.delta && text ? '\n\n' : '') + got.text; }
        if (got.done?.error) error = got.done.error;
      }
    });
    let err = '';
    child.stderr.on('data', (d) => { err += d; if (err.length > 2e4) err = err.slice(-1e4); });
    child.on('error', (e) => fail(e));
    child.on('close', (code) => (code && !text ? fail(new Error(error || err.trim().split('\n').slice(-3).join(' ') || `stopped (${code})`)) : done({ engine, text, error })));
    child.stdin.end(prompt);
  });
}

/** The newest script folder in the workspace (after a run), or null. */
function newestScript() {
  const dir = join(scriptHome(), 'scripts');
  if (!existsSync(dir)) return null;
  const all = readdirSync(dir).map((n) => join(dir, n)).filter((p) => existsSync(join(p, 'script.json')));
  return all.sort((a, b) => statSync(join(b, 'script.json')).mtimeMs - statSync(join(a, 'script.json')).mtimeMs)[0] ?? null;
}

/** A script as OpsGen Create's prompt: what to make, beat by beat, with the words on screen and the visuals. @param {any} s */
export function createPrompt(s) {
  const beats = (s.beats ?? []).map((/** @type {any} */ b, /** @type {number} */ i) => `${i + 1}. "${b.say}"${b.onScreen ? ` · on screen: ${b.onScreen}` : ''}${b.visual ? ` · visual: ${b.visual}` : ''}`).join('\n');
  return `A ${s.language === 'en' ? 'English' : 'Hinglish'} 9:16 short from this script (${s.topic}). Keep every spoken line; follow the on-screen text and visuals.\n`
    + `Hook: "${s.hook?.line}"${s.hook?.onScreen ? ` · on screen: ${s.hook.onScreen}` : ''}${s.hook?.visual ? ` · visual: ${s.hook.visual}` : ''}\n${beats}${s.cta ? `\nCTA: "${s.cta}"` : ''}`;
}

/** `opsgen script write|daily|video …`. @param {string[]} args @param {(s: string) => void} say */
export async function scriptRun(args, say = () => {}) {
  const [sub, ...rest] = args;
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const words = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1]?.startsWith('--'))).join(' ').trim();
  if (sub === 'write' || sub === 'daily') {
    const brief = sub === 'daily'
      ? `Today's script. Choose the topic yourself: research the audience's pains and what is working now, pick the freshest strong idea, and write it end to end. ${words}`.trim()
      : words;
    if (!brief) return { code: 2, lines: ['opsgen script write "<what you want: a topic, a niche, an idea, or a draft to fix>" [--engine claude|codex]'] };
    const r = await writeScript(brief, opt('engine'), say);
    const dir = newestScript();
    return { code: r.error ? 1 : 0, lines: [r.text.trim(), '', dir ? `script: ${join(dir, 'script.md')}` : '(no script saved)', ...(r.error ? [`error: ${r.error}`] : [])] };
  }
  if (sub === 'video') {
    const dir = words ? resolve(words) : newestScript();
    if (!dir || !existsSync(join(dir, 'script.json'))) return { code: 2, lines: ['opsgen script video <scripts/<date>-<slug> folder> (or none: the newest)'] };
    const s = JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8'));
    const { ensureStudio } = await import('../client.mjs');
    const studio = await ensureStudio(say);
    const call = async (/** @type {string} */ path, /** @type {unknown} */ body) => {
      const res = await fetch(`${studio.origin}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-studio-key': studio.key }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? `${path}: ${res.status}`);
      return j;
    };
    const { project } = await call('projects', { name: String(s.topic ?? 'Script').slice(0, 60) });
    const job = await call(`projects/${encodeURIComponent(project.id)}/create`, { prompt: createPrompt(s), voice: null, reference: null, assets: [] });
    return { code: 0, lines: [`project "${project.name}" → Create job ${job.id ?? job.job?.id ?? ''} started; record the voiceover from ${join(dir, 'script.md')} and drop it in the project to replace the read-through`] };
  }
  if (sub === 'schedule') {
    /* one script a day, written while the person sleeps: a Windows scheduled task (or a cron line elsewhere), only on
       this explicit command; `--off` removes it */
    const at = opt('at') ?? '07:30';
    if (!/^\d{2}:\d{2}$/.test(at)) return { code: 2, lines: ['opsgen script schedule --at HH:MM [--engine claude|codex] | --off'] };
    const node = process.execPath, bin = resolve(HERE, '../../bin/opsgen.mjs');
    const cmd = `"${node}" "${bin}" script daily${opt('engine') ? ` --engine ${opt('engine')}` : ''}`;
    if (!WIN) return { code: 0, lines: [`add this line with \`crontab -e\`: ${at.slice(3)} ${at.slice(0, 2)} * * * ${cmd} >> ~/.opsgen/script/daily.log 2>&1`] };
    const task = 'OpsGen daily script';
    const args = rest.includes('--off') ? ['/Delete', '/F', '/TN', task] : ['/Create', '/F', '/SC', 'DAILY', '/ST', at, '/TN', task, '/TR', cmd];
    const code = await new Promise((done) => spawn('schtasks', args, { stdio: 'ignore', windowsHide: true }).on('close', (c) => done(c ?? 1)));
    return { code: code ? 1 : 0, lines: [code ? `schtasks failed (${code})` : rest.includes('--off') ? 'the daily script is off' : `a fresh script every day at ${at} → ${join(scriptHome(), 'scripts')}`] };
  }
  return { code: 2, lines: ['opsgen script write "<brief>" | daily | video [dir] | schedule --at HH:MM'] };
}

