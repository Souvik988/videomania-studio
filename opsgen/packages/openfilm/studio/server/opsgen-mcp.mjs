// @ts-check
/**
 * The `opsgen` command as MCP tools (stdio, newline-delimited JSON-RPC): how an agent that cannot run shell commands
 * from Studio's chat edits the film. Codex's sandbox on Windows refuses to start any process from a headless run, so
 * Studio's chat gives Codex these tools instead of a shell (chat.mjs): the same hands Claude Code has through
 * `Bash(opsgen:*)` — and only those. Each tool runs one `opsgen` command in the project (the current folder) and
 * returns its few lines.
 *
 *   node studio/server/opsgen-mcp.mjs        (run by the agent, in the project's folder)
 */
import { execFile } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scriptDir } from '../../src/scriptwriter.mjs';

const OPSGEN_BIN = resolve(dirname(fileURLToPath(import.meta.url)), '../../bin/opsgen.mjs');
const KINDS = ['music-search', 'sfx-search', 'transition', 'effect', 'filter', 'sticker', 'text', 'template'];

/** @typedef {{ name: string, description: string, inputSchema: object, args: (a: any) => string[] }} Tool */
/** @type {Tool[]} */
export const TOOLS = [
  { name: 'tl', description: 'The film\'s timeline in a few lines: every track, every clip\'s id and time.', inputSchema: { type: 'object', properties: {} }, args: () => ['tl'] },
  { name: 'edit', description: 'Change the film with a JSON list of ops (add move trim len set delete dup split ramp freeze kf fade ripple track cue prop lock slip roll slide grade), all applied or none. Clips are named by id as tl shows them; times in seconds.',
    inputSchema: { type: 'object', properties: { ops: { type: 'array', items: { type: 'object' }, description: 'e.g. [{"op":"fade","id":"scene-1","in":0.4}]' } }, required: ['ops'] },
    args: (a) => ['edit', JSON.stringify(a.ops ?? [])] },
  { name: 'undo', description: 'Put back the last agent edit.', inputSchema: { type: 'object', properties: {} }, args: () => ['undo'] },
  { name: 'look', description: 'Check the film and draw it at a moment or span (a contact sheet with its sound and loudness).',
    inputSchema: { type: 'object', properties: { at: { type: 'string', description: 'seconds, or a-b' } } }, args: (a) => ['look', ...(a.at ? [String(a.at)] : [])] },
  { name: 'get', description: `Ready-made media and motion from OpsGen's library (free, offline): search a kind with words, then take one by id into the project. Kinds: ${KINDS.join(', ')}.`,
    inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: KINDS }, prompt: { type: 'string' }, take: { type: 'string', description: 'an id from a search' }, limit: { type: 'number' } }, required: ['kind'] },
    args: (a) => ['get', String(a.kind), ...(a.prompt ? ['--prompt', String(a.prompt)] : []), ...(a.take ? ['--take', String(a.take)] : []), ...(a.limit ? ['--limit', String(a.limit)] : [])] },
  { name: 'asset', description: 'Have ChatGPT make a picture the film needs (subject, setting, light, style), saved in assets/gen/. Takes 1–3 minutes: use the library first.',
    inputSchema: { type: 'object', properties: { brief: { type: 'string' }, name: { type: 'string' }, size: { type: 'string', description: 'WIDTHxHEIGHT, e.g. 1024x1536' } }, required: ['brief'] },
    args: (a) => ['asset', String(a.brief), ...(a.name ? ['--name', String(a.name)] : []), ...(a.size ? ['--size', String(a.size)] : [])] },
  { name: 'research', description: 'What is trending on a topic (Instagram, TikTok, Pinterest, YouTube, Reddit, Facebook), into research/<topic>.md: read that file after. With read: one post\'s page (caption, comments) into research/, to study how it was made.',
    inputSchema: { type: 'object', properties: { topic: { type: 'string' }, on: { type: 'string', description: 'platforms, comma separated' }, limit: { type: 'number' }, read: { type: 'string', description: 'a post\'s link, instead of a topic' }, pains: { type: 'string', description: 'an audience: where they complain and ask, in their own words' } } },
    args: (a) => (a.pains ? ['research', '--pains', String(a.pains)] : a.read ?['research', '--read', String(a.read)] : ['research', String(a.topic ?? ''), ...(a.on ? ['--on', String(a.on)] : []), ...(a.limit ? ['--limit', String(a.limit)] : [])]) },
];

/* the script writer's tools: a script goes in as JSON (Codex's sandbox may not write files), comes out as a file */
const scriptFile = (/** @type {any} */ s) => { const dir = scriptDir(process.cwd(), String(s?.topic ?? 'script')); mkdirSync(dir, { recursive: true }); const f = join(dir, 'script.json'); writeFileSync(f, JSON.stringify(s, null, 1)); return f; };
TOOLS.push(
  { name: 'script_fresh', description: 'Is a topic (and angle) new against every script written before? Use before choosing an idea.', inputSchema: { type: 'object', properties: { topic: { type: 'string' } }, required: ['topic'] }, args: (a) => ['script', 'fresh', String(a.topic)] },
  { name: 'script_check', description: 'The critic: score a script (JSON as in the workflow) and list exactly what to fix.', inputSchema: { type: 'object', properties: { script: { type: 'object' } }, required: ['script'] }, args: (a) => ['script', 'check', scriptFile(a.script)] },
  { name: 'script_save', description: 'Keep a finished script: script.json + script.md (teleprompter) in scripts/<date>-<topic>/, and the ledger.', inputSchema: { type: 'object', properties: { script: { type: 'object' } }, required: ['script'] }, args: (a) => ['script', 'save', scriptFile(a.script)] },
);

/** Run one tool: `opsgen <args>` in the current folder. @param {string} name @param {any} input */
export function callTool(name, input) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return Promise.resolve({ content: [{ type: 'text', text: `no tool ${name}` }], isError: true });
  return new Promise((done) => {
    execFile(process.execPath, [OPSGEN_BIN, ...tool.args(input ?? {})], { cwd: process.cwd(), timeout: 15 * 60_000, maxBuffer: 4 << 20, windowsHide: true, env: { ...process.env, OPSGEN_NO_UPDATE_CHECK: '1' } },
      (err, out, errOut) => {
        const text = `${String(out).trim()}${String(errOut).trim() ? `\n${String(errOut).trim()}` : ''}`.trim() || (err ? String(err.message) : 'done');
        done({ content: [{ type: 'text', text: text.slice(0, 20_000) }], isError: Boolean(err) });
      });
  });
}

/** The answer to one JSON-RPC message, or null for a notification. @param {any} msg */
export async function answer(msg) {
  const reply = (/** @type {unknown} */ result) => ({ jsonrpc: '2.0', id: msg.id, result });
  if (msg.id === undefined || msg.id === null) return null;
  if (msg.method === 'initialize') return reply({ protocolVersion: msg.params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'opsgen', version: '1' } });
  if (msg.method === 'ping') return reply({});
  if (msg.method === 'tools/list') return reply({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
  if (msg.method === 'tools/call') return reply(await callTool(msg.params?.name, msg.params?.arguments));
  return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `no method ${msg.method}` } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lines = createInterface({ input: process.stdin });
  lines.on('line', async (line) => {
    if (!line.trim()) return;
    let msg; try { msg = JSON.parse(line); } catch { return; }
    const out = await answer(msg);
    if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
  });
}
