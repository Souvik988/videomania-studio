// @ts-check
/**
 * The browser's Agent chat (Studio's own; the desktop app has its ACP chat): the person's own coding agent, unmodified,
 * signed in with its own account (Studio never sees a token), run headless in the project's folder. Two engines, one
 * chat: **Claude Code** (`claude`, the person's Claude sign-in) or **Codex** (`codex`, the person's ChatGPT sign-in), so
 * OpsGen edits with whichever the person has; "auto" takes Claude Code when it is installed, else Codex.
 *
 *   GET  projects/<id>/chat               → { messages, session, engine, engines: { claude, codex }, running }
 *   POST projects/<id>/chat { message, engine? } → text/event-stream: { type: 'text' | 'tool' | 'done' | 'error' | 'end', … }
 *   POST projects/<id>/chat/stop          → the run in progress ends
 *
 * The same agent either way: the same instructions (SYSTEM), the same hands — the `opsgen` command only (`tl` reads the
 * timeline, `edit` changes it through ops, `undo`, `look`, `get` takes media from the library, `asset` makes a picture
 * with ChatGPT, `research` finds what is trending in a niche) and reading files — and the same answer in the chat. It
 * edits film.html through compact ops, never by rewriting it, so every change is a step of the film's history and the
 * person's locked clips stay. The conversation resumes (Claude `--resume`, Codex `exec resume`) so context is not sent
 * again; changing engine starts a new conversation. One run per project at a time; a closed page stops it.
 *
 * Lean on tokens. Claude Code (measured: a one-line reply ~40k input tokens → ~16k): only the four tools it needs
 * (`--tools`), none of the person's MCP servers, skills, user plugins or hooks, low effort, at most 12 steps. Codex
 * (~52k → ~26k): the person's config.toml left out (`--ignore-user-config`: its pinned model is refused for ChatGPT
 * accounts and its skills fill the context), apps, browser, computer use, plugins and memories off; the image tool on.
 * Both: the film's timeline (`opsgen tl`, a few lines) rides along with each message, so the agent does not spend a
 * whole step — the whole context sent again — just to read it.
 *
 * Codex gets its hands as MCP tools (opsgen-mcp.mjs), not a shell: on Windows its sandbox refuses to start any process
 * from a headless run, and the tools are exactly what Claude Code's `Bash(opsgen:*)` allows; its shell stays read-only.
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError, json, readJson } from './http.mjs';
import { scrub } from './create.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OPSGEN_BIN = resolve(HERE, '../../bin/opsgen.mjs');
const WIN = process.platform === 'win32';

/** @typedef {'claude' | 'codex'} Engine */
export const ENGINES = /** @type {const} */ (['claude', 'codex']);
export const ENGINE_NAMES = { claude: 'Claude Code', codex: 'ChatGPT (Codex)' };

/** The person's Claude Code: OPSGEN_CLAUDE, else the npm global install, else `claude` on PATH. */
export function claudePath() {
  if (process.env.OPSGEN_CLAUDE) return process.env.OPSGEN_CLAUDE;
  const npm = join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', WIN ? 'claude.exe' : 'claude');
  return existsSync(npm) ? npm : 'claude';
}

/** The person's Codex: OPSGEN_CODEX, else `codex` on PATH. */
export const codexPath = () => process.env.OPSGEN_CODEX || 'codex';
/** Codex's own script (the npm install), run with Node: no shell between, so its arguments arrive as written. */
export function codexScript() {
  const js = join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  return !process.env.OPSGEN_CODEX && existsSync(js) ? js : null;
}
const MCP_SERVER = resolve(HERE, 'opsgen-mcp.mjs');

/** A folder with an `opsgen` command (this Studio's CLI), put first on the agent's PATH. */
export async function shimDir() {
  const dir = join(tmpdir(), 'opsgen-chat-bin');
  await mkdir(dir, { recursive: true });
  const node = process.execPath;
  if (WIN) await writeFile(join(dir, 'opsgen.cmd'), `@echo off\r\n"${node}" "${OPSGEN_BIN}" %*\r\n`);
  await writeFile(join(dir, 'opsgen'), `#!/bin/sh\nexec "${node.replace(/\\/g, '/')}" "${OPSGEN_BIN.replace(/\\/g, '/')}" "$@"\n`, { mode: 0o755 });
  return dir;
}

export const SYSTEM = `You are OpsGen's editing agent, in the chat beside the person's timeline in OpsGen Studio (a browser).
The project folder is your working directory; film.html is the film; Studio shows every change live.
- Each message comes with the film as it is now (<film>, from \`opsgen tl\`): use it, do not read it again unless you changed it. \`opsgen tl\` reads it (a few lines per track). Change it ONLY with \`opsgen edit '<ops json>'\` (ops: add move trim len set delete dup split ramp freeze kf fade ripple track cue prop lock slip roll slide grade; \`opsgen edit\` with no ops prints how). Undo with \`opsgen undo\`. Never write film.html yourself.
- Ops name the clip by \`id\` (as \`opsgen tl\` shows it), times in seconds, all in one JSON list, e.g.
  \`opsgen edit '[{"op":"fade","id":"scene-1","in":0.4},{"op":"len","id":"fx-4","dur":0.05}]'\`
  add {src, at, track?, len?, id?} · move {id, at | by, track?} · trim {id, in, out} (source seconds) · len {id, dur} · fade {id, in?, out?} ·
  set {id, volume?, speed?, style?, class?} · kf {id, frames: {"0%": "scale: 1", "100%": "scale: 1.2"}, dur?, ease?, delay?} ·
  grade {id, exposure?, contrast?, saturation?, temperature?, hue?} · delete {id, ripple?} · dup {id, at, track?} · split {id, at}.
  An edit is refused whole when the film would be invalid (e.g. two clips overlapping on a track): fix that in the same list.
- Your other hands, before you make something up: \`opsgen get <music-search|sfx-search|transition|effect|filter|sticker|text|template> --prompt "<words>"\` searches OpsGen's library of ready-made media and motion (free, already fine for the film), then \`--take <id>\` brings one into the project; \`opsgen asset "<brief>"\` has ChatGPT make a picture the film needs (subject, setting, light, style; ~1–3 min each, so only when the library has nothing fitting); \`opsgen research "<topic>"\` finds what is trending on the topic (Instagram, TikTok, Pinterest, YouTube, Reddit, Facebook) into research/<topic>.md — use it when the person's niche or a style is new to you, then read that file; \`opsgen research --read <link>\` reads one top post (caption, comments) to see how it was made.
- Before a big change read blueprint/blueprint.json (the scene plan: times, reference beats, limitations), blueprint/VIDEO.md and .film/CONTEXT.md (the person's rules and briefs) if they exist.
- Keep locked clips and anything the person said to keep. Change only what was asked, then say what you changed in one or two short lines, with times (e.g. "Scene 3 (3.2–7.1s) now pushes in faster").
- Batch related ops in one edit. Do not render unless asked; \`opsgen look <t>\` checks a moment if you must see it.
- Reply in the person's language, briefly, about the film, not about commands.`;

/** The film's timeline as `opsgen tl` prints it (a few lines per track), or '' when it cannot be read. @param {string} cwd */
export function timelineOf(cwd) {
  return new Promise((done) => {
    execFile(process.execPath, [OPSGEN_BIN, 'tl'], { cwd, timeout: 8000, windowsHide: true, maxBuffer: 1 << 20 }, (err, out) => done(err ? '' : String(out).trim().slice(0, 6000)));
  });
}

/** Claude Code's lean flags (see the top of this file). */
export function chatArgs(/** @type {string | null} */ session, /** @type {{ system?: string, write?: boolean, turns?: number, effort?: string }} */ o = {}) {
  /* `write`: the script writer keeps its script.json in its own workspace (Write/Edit there; still no other shell) */
  const tools = ['Bash', 'Read', 'Glob', 'Grep', ...(o.write ? ['Write', 'Edit'] : [])];
  return ['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', 'dontAsk',
    '--tools', ...tools, '--allowedTools', 'Bash(opsgen:*)', ...tools.slice(1),
    '--strict-mcp-config', '--disable-slash-commands', '--setting-sources', 'project,local',
    '--effort', o.effort || process.env.OPSGEN_CHAT_EFFORT || 'low', '--max-turns', String(o.turns || Number(process.env.OPSGEN_CHAT_TURNS) || 12),
    '--append-system-prompt', o.system ?? SYSTEM, ...(session ? ['--resume', session] : [])];
}

/** What Codex leaves off for the chat: none of it edits a film, all of it costs context. */
export const CODEX_OFF = ['apps', 'browser_use', 'browser_use_external', 'computer_use', 'memories', 'plugins', 'remote_plugin', 'skill_mcp_dependency_install', 'skill_search'];

/** What Codex is told on top of SYSTEM: its `opsgen` commands are tools. */
export const CODEX_NOTE = 'Your `opsgen` commands are the MCP tools of the server "opsgen" (tl, edit {ops}, undo, look {at}, get {kind, prompt, take}, asset {brief}, research {topic}): call them; do not run them in a shell.';

/** Codex's lean flags: the message comes on stdin (`-`); a conversation goes on with `resume <id>`. */
export function codexArgs(/** @type {string | null} */ session) {
  const lit = (/** @type {string} */ s) => `'${s.replace(/'/g, '')}'`; /* a TOML literal string: backslashes stay */
  return ['exec', '--json', '--skip-git-repo-check', '--ignore-user-config',
    '-m', process.env.OPSGEN_CODEX_MODEL || 'gpt-6.1-terra', '-c', `model_reasoning_effort=${process.env.OPSGEN_CHAT_EFFORT || 'low'}`,
    /* its hands are the opsgen tools; its own shell may read, never write, and never stops to ask */
    '-s', 'read-only', '-c', 'approval_policy=never',
    '-c', `mcp_servers.opsgen.command=${lit(process.execPath)}`, '-c', `mcp_servers.opsgen.args=[${lit(MCP_SERVER)}]`,
    '-c', 'mcp_servers.opsgen.tool_timeout_sec=900', '-c', 'mcp_servers.opsgen.default_tools_approval_mode="approve"',
    /* the brand workspace and target length reach its tools too (Codex starts MCP servers with their own env) */
    ...(['OPSGEN_BRAND', 'OPSGEN_LENGTH', 'OPSGEN_HOME'].some((k) => process.env[k]) ? ['-c', `mcp_servers.opsgen.env={${['OPSGEN_BRAND', 'OPSGEN_LENGTH', 'OPSGEN_HOME'].filter((k) => process.env[k]).map((k) => `${k}=${lit(String(process.env[k]))}`).join(',')}}`] : []),
    ...CODEX_OFF.flatMap((f) => ['--disable', f]),
    ...(session ? ['resume', session] : []), '-'];
}

/** @type {{ at: number, found: Record<Engine, boolean> } | null} */
let seen = null;
/** Which engines this computer has (looked up at most once a minute). */
export async function enginesHere() {
  if (seen && Date.now() - seen.at < 60_000) return seen.found;
  const ran = (/** @type {string} */ cmd, /** @type {string[]} */ args) => new Promise((done) => {
    execFile(cmd, args, { timeout: 10_000, windowsHide: true, shell: WIN }, (err, out, errOut) => done(err ? null : `${out}${errOut}`));
  });
  const claude = claudePath();
  const [hasClaude, codex] = await Promise.all([
    claude !== 'claude' ? Promise.resolve(existsSync(claude)) : ran('claude', ['--version']).then(Boolean),
    ran(codexPath(), ['login', 'status']),
  ]);
  seen = { at: Date.now(), found: { claude: Boolean(hasClaude), codex: Boolean(codex && /logged in/i.test(String(codex))) } };
  return seen.found;
}

/** The engine a message runs on: the one asked for when it is here, else Claude Code, else Codex. @returns {Engine | null} */
export function pickEngine(/** @type {unknown} */ asked, /** @type {Record<Engine, boolean>} */ here) {
  if ((asked === 'claude' || asked === 'codex') && here[asked]) return asked;
  return here.claude ? 'claude' : here.codex ? 'codex' : null;
}

/** @type {Map<string, import('node:child_process').ChildProcess>} */
const running = new Map();

/** What went wrong, said so the person can fix it. @param {string} raw @param {Engine} [engine] */
export function explain(raw, engine = 'claude') {
  const s = scrub(raw);
  if (engine === 'codex') {
    if (/not logged in|login|401|unauthorized/i.test(s)) return 'Codex is not signed in on this computer. Run `codex login` once in a terminal (with your ChatGPT account), then send again.';
    if (/model_not_found|not supported when using codex/i.test(s)) return `ChatGPT refused the model (${process.env.OPSGEN_CODEX_MODEL || 'gpt-6.1-terra'}); set OPSGEN_CODEX_MODEL to one your plan allows. ${s.slice(0, 200)}`;
    if (/rate limit|usage limit|429/i.test(s)) return `ChatGPT is at its usage limit: ${s}`;
    return s;
  }
  if (/not logged in|\/login|authentication|401/i.test(s)) return 'Claude Code is not signed in on this computer. Run `claude auth login` once in a terminal, then send again.';
  if (/rate limit|usage limit|429/i.test(s)) return `Claude Code is at its usage limit: ${s}`;
  return s;
}

const chatFile = (/** @type {string} */ root) => join(root, '.film', 'chat.json');
async function readChat(/** @type {string} */ root) {
  try {
    const d = JSON.parse(await readFile(chatFile(root), 'utf8'));
    return { messages: Array.isArray(d.messages) ? d.messages : [], session: typeof d.session === 'string' ? d.session : null, engine: d.engine === 'codex' ? /** @type {Engine} */ ('codex') : /** @type {Engine} */ ('claude') };
  } catch { return { messages: [], session: null, engine: /** @type {Engine} */ ('claude') }; }
}
async function writeChat(/** @type {string} */ root, /** @type {{ messages: unknown[], session: string | null, engine: Engine }} */ c) {
  await mkdir(dirname(chatFile(root)), { recursive: true });
  await writeFile(chatFile(root), JSON.stringify({ messages: c.messages.slice(-200), session: c.session, engine: c.engine }, null, 1));
}

/** A tool call in a few words for the chat: `opsgen edit [{"op":"move"…` → `edit · move, trim`. @param {string} name @param {any} input */
export function toolLine(name, input) {
  if (name === 'Bash') {
    const cmd = String(input?.command ?? '');
    const m = /opsgen\s+(\w+)/.exec(cmd);
    if (m?.[1] === 'edit') { const ops = [...cmd.matchAll(/"op"\s*:\s*"(\w+)"/g)].map((x) => x[1]); return `edit · ${[...new Set(ops)].join(', ') || 'ops'}`; }
    return m ? m[1] : cmd.slice(0, 60);
  }
  if (name === 'Read') return `read ${String(input?.file_path ?? '').split(/[\\/]/).slice(-2).join('/')}`;
  return name.toLowerCase();
}

/**
 * One line of an engine's output, as the chat's events: text said, a tool step, the end of the turn.
 * @param {Engine} engine @param {any} ev
 * @returns {{ session?: string, text?: string, delta?: boolean, tool?: string, done?: { turns: number | null, ms: number | null, error: string | null } }}
 */
export function readEvent(engine, ev) {
  /** @type {ReturnType<typeof readEvent>} */
  const out = {};
  if (engine === 'claude') {
    if (ev.session_id) out.session = ev.session_id;
    if (ev.type === 'stream_event' && ev.event?.type === 'content_block_delta' && ev.event.delta?.type === 'text_delta') { out.text = ev.event.delta.text; out.delta = true; }
    else if (ev.type === 'assistant') { const t = (ev.message?.content ?? []).find((/** @type {any} */ c) => c.type === 'tool_use'); if (t) out.tool = toolLine(t.name, t.input); }
    else if (ev.type === 'result') {
      if (typeof ev.result === 'string') out.text = ev.result;
      out.done = { turns: ev.num_turns ?? null, ms: ev.duration_ms ?? null, error: ev.is_error ? explain(String(ev.result ?? 'failed'), 'claude') : null };
    }
    return out;
  }
  if (ev.type === 'thread.started' && ev.thread_id) out.session = ev.thread_id;
  else if (ev.type === 'item.started' && ev.item?.type === 'command_execution') out.tool = toolLine('Bash', { command: ev.item.command });
  else if (ev.type === 'item.started' && ev.item?.type === 'mcp_tool_call') {
    const a = typeof ev.item.arguments === 'string' ? (() => { try { return JSON.parse(ev.item.arguments); } catch { return {}; } })() : (ev.item.arguments ?? {});
    out.tool = ev.item.tool === 'edit' ? `edit · ${[...new Set((Array.isArray(a.ops) ? a.ops : []).map((/** @type {any} */ o) => o?.op).filter(Boolean))].join(', ') || 'ops'}` : String(ev.item.tool ?? 'tool');
  }
  else if (ev.type === 'item.completed' && ev.item?.type === 'agent_message' && ev.item.text) out.text = String(ev.item.text);
  else if (ev.type === 'turn.completed') out.done = { turns: null, ms: null, error: null };
  else if (ev.type === 'turn.failed') out.done = { turns: null, ms: null, error: explain(String(ev.error?.message ?? 'failed'), 'codex') };
  return out;
}

/**
 * `chat` of a project. True when it was this route.
 * `o`: another agent on the same chat (the script writer): its instructions, whether it may write files in its folder,
 * how many steps, and whether the film's timeline rides along.
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {{ id: string, path: string }} project @param {string} rest
 * @param {{ system?: string, codexNote?: string, write?: boolean, turns?: number, effort?: string, film?: boolean }} [o]
 */
export async function chatRoute(req, res, project, rest, o = {}) {
  if (rest === 'chat' && req.method === 'GET') { json(res, 200, { ...(await readChat(project.path)), engines: await enginesHere(), running: running.has(project.id) }); return true; }
  if (rest === 'chat/stop' && req.method === 'POST') { running.get(project.id)?.kill(); json(res, 200, { stopped: true }); return true; }
  if (rest !== 'chat' || req.method !== 'POST') return false;
  const body = /** @type {{ message?: unknown, engine?: unknown }} */ (await readJson(req) ?? {});
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 8000) : '';
  if (!message) throw new HttpError(400, 'say something');
  if (running.has(project.id)) throw new HttpError(409, 'the agent is still answering');
  const engine = pickEngine(body.engine, await enginesHere());
  if (!engine) throw new HttpError(424, 'No agent on this computer: install Claude Code (`npm i -g @anthropic-ai/claude-code`, then `claude auth login`) or Codex (`npm i -g @openai/codex`, then `codex login` with ChatGPT).');
  const chat = await readChat(project.path);
  /* a conversation goes on only with the engine that had it */
  const session = chat.engine === engine ? chat.session : null;
  const tl = o.film === false ? '' : await timelineOf(project.path);
  const said = tl ? `${message}\n\n<film now, from \`opsgen tl\`>\n${tl}\n</film>` : message;
  /* Codex has no system-prompt flag: the instructions open the conversation (a resumed one has them) */
  const prompt = engine === 'codex' && !session ? `${o.system ?? SYSTEM}\n- ${o.codexNote ?? CODEX_NOTE}\n\n---\n\n${said}` : said;
  const bin = await shimDir();
  const env = { ...process.env, PATH: `${bin}${WIN ? ';' : ':'}${process.env.PATH ?? ''}` };
  delete env.ANTHROPIC_API_KEY; /* the person's own sign-in, never a key from Studio's environment */
  delete env.OPENAI_API_KEY;
  /* nor the variables of an agent Studio itself may run under (it is not that agent's child) */
  for (const k of Object.keys(env)) if (/^(CLAUDE_CODE_|CLAUDE_PID$|CLAUDE_EFFORT$|CLAUDECODE$|CODEX_)/.test(k)) delete env[k];
  const child = engine === 'claude'
    ? spawn(claudePath(), chatArgs(session, o), { cwd: project.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
    : (() => { const js = codexScript(); return js
      ? spawn(process.execPath, [js, ...codexArgs(session)], { cwd: project.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
      : spawn(codexPath(), codexArgs(session), { cwd: project.path, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], shell: WIN }); })();
  running.set(project.id, child);
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' });
  const send = (/** @type {Record<string, unknown>} */ e) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(e)}\n\n`); };
  send({ type: 'engine', engine, name: ENGINE_NAMES[engine] });
  const userMsg = { role: 'user', text: message, at: Date.now() };
  /** @type {{ role: string, text: string, tools: string[], at: number, engine: Engine }} */
  const reply = { role: 'agent', text: '', tools: [], at: Date.now(), engine };
  let buf = '', err = '', next = session, afterTool = false, streamed = false;
  child.stdout.on('data', (d) => {
    buf += d;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
      if (!line) continue;
      let ev; try { ev = JSON.parse(line); } catch { continue; }
      const got = readEvent(engine, ev);
      if (got.session) next = got.session;
      if (got.tool) { reply.tools.push(got.tool); afterTool = true; send({ type: 'tool', text: got.tool }); }
      /* Claude streams its words (deltas) and then repeats them whole in its result: the whole only when nothing came */
      if (got.text && (got.delta || !got.done || !streamed)) {
        const piece = (afterTool || (!got.delta && reply.text) ? (reply.text ? '\n\n' : '') : '') + got.text;
        afterTool = false;
        if (got.delta) streamed = true;
        reply.text += piece; send({ type: 'text', text: piece });
      }
      if (got.done) send({ type: 'done', ...got.done });
    }
  });
  child.stderr.on('data', (d) => { err += d; if (err.length > 2e4) err = err.slice(-1e4); });
  child.on('error', (e) => { send({ type: 'error', text: `${ENGINE_NAMES[engine]} could not start (${e.message}). ${engine === 'claude' ? 'Install it and sign in with `claude auth login`.' : 'Install it and sign in with `codex login`.'}` }); });
  child.on('close', async (code) => {
    running.delete(project.id);
    if (code && !reply.text) send({ type: 'error', text: explain(err.trim().split('\n').slice(-3).join(' ') || `${ENGINE_NAMES[engine]} stopped (${code})`, engine) });
    await writeChat(project.path, { messages: [...chat.messages, userMsg, ...(reply.text || reply.tools.length ? [reply] : [])], session: next, engine }).catch(() => {});
    send({ type: 'end' });
    res.end();
  });
  res.on('close', () => { if (!res.writableEnded && running.get(project.id) === child) child.kill(); });
  child.stdin.end(prompt);
  return true;
}
