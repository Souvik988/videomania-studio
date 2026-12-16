#!/usr/bin/env node
// gpt-image: MCP server (stdio, no dependencies). Draws images with ChatGPT's image model through the Codex CLI.
// Needs: npm i -g @openai/codex  and  codex login  (a ChatGPT subscription; no API key).
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline';
const MODEL = process.env.GPT_BRIDGE_MODEL || 'gpt-6.1-sol', EFFORT = process.env.GPT_BRIDGE_EFFORT || 'medium', WIN = process.platform === 'win32', jobs = new Map(); let seq = 0, running = 0; const queue = [], MAX = +(process.env.GPT_BRIDGE_PARALLEL || 4);
const q = (a) => (WIN && /[\s&()^]/.test(a) ? `"${a}"` : a);
const codex = (args, stdin, cwd) => new Promise((res) => { let log = ''; const c = spawn('codex', args.map(q), { shell: WIN, cwd, windowsHide: true }); const add = (d) => { log = (log + d).slice(-6000); }; c.stdout.on('data', add); c.stderr.on('data', add); c.on('error', (e) => res({ code: 127, log: String(e.message) })); c.on('close', (code) => res({ code, log })); c.stdin.on('error', () => {}); c.stdin.end(stdin || ''); });
async function run(j) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gpt-image-'));
  try {
    const refs = j.refs.map((r, i) => { const d = path.join(dir, `ref_${i}${path.extname(r).toLowerCase() || '.png'}`); fs.copyFileSync(r, d); return d; });
    const text = `Use your image_generation tool to create ONE image.${refs.length ? ' The attached images are references: follow them for likeness, character design and style as the prompt says.' : ''}\n\nPROMPT: ${j.prompt}${j.size ? `\nSIZE: ${j.size}` : ''}\n\nRequirements:\n- You MUST call the image_generation tool. Do NOT write a script or fabricate a PNG any other way.\n- Save the result as out.png in your current working directory (relative path out.png).\n- Reply with only the file name.`;
    const r = await codex(['exec', ...refs.flatMap((x) => ['-i', x]), '-m', MODEL, '-c', `model_reasoning_effort=${EFFORT}`, '--skip-git-repo-check', '-s', 'workspace-write', '-C', dir, '-'], text, dir);
    let f = path.join(dir, 'out.png'); if (!fs.existsSync(f)) { const o = fs.readdirSync(dir).filter((x) => x.endsWith('.png') && !x.startsWith('ref_')); f = o.length ? path.join(dir, o[0]) : ''; }
    if (!f) throw new Error(`codex made no image (exit ${r.code}). ${r.log.slice(-900)}`);
    fs.mkdirSync(path.dirname(j.out), { recursive: true }); fs.copyFileSync(f, j.out); j.state = 'done';
  } catch (e) { j.state = 'failed'; j.error = e.message; } finally { j.end = Date.now(); fs.rm(dir, { recursive: true, force: true }, () => {}); running--; pump(); j.wake.forEach((w) => w()); }
}
const pump = () => { while (running < MAX && queue.length) { running++; const j = queue.shift(); j.state = 'running'; run(j); } };
const show = (j) => ({ job_id: j.id, state: j.state, output: j.out, seconds: Math.round(((j.end || Date.now()) - j.t) / 1000), ...(j.error ? { error: j.error } : {}) });
const wait = (j, s) => (['done', 'failed'].includes(j.state) ? null : new Promise((r) => { j.wake.push(r); setTimeout(r, Math.min(50, Math.max(0, s)) * 1000); }));
const TOOLS = [
  { name: 'generate_image', description: 'Start ONE image with ChatGPT through the Codex CLI. Returns a job_id at once (an image takes 1-6 minutes). Start several, then call image_status. Use refs to keep the same character, mockup or style.', inputSchema: { type: 'object', properties: { prompt: { type: 'string' }, output: { type: 'string', description: 'where to save the .png (absolute, or relative to the project)' }, refs: { type: 'array', items: { type: 'string' }, description: 'reference image paths' }, size: { type: 'string', description: 'for example 1024x1536' } }, required: ['prompt', 'output'] } },
  { name: 'image_status', description: 'State of one job, or of all jobs when job_id is left out. Waits up to wait_seconds (max 50).', inputSchema: { type: 'object', properties: { job_id: { type: 'string' }, wait_seconds: { type: 'number' } } } },
  { name: 'check_bridge', description: 'Is the Codex CLI installed and logged in?', inputSchema: { type: 'object', properties: {} } }];
async function call(n, a = {}) {
  if (n === 'generate_image') { if (!a.prompt || !/\.png$/i.test(a.output || '')) throw new Error('prompt and an output ending in .png are required'); const refs = (a.refs || []).map((r) => path.resolve(r)); for (const r of refs) if (!/\.(png|jpe?g|webp)$/i.test(r) || !fs.existsSync(r)) throw new Error(`not an image file: ${r}`); const j = { id: `img${++seq}`, prompt: a.prompt, out: path.resolve(a.output), refs, size: a.size, state: 'queued', t: Date.now(), wake: [] }; jobs.set(j.id, j); queue.push(j); pump(); return show(j); }
  if (n === 'image_status') { if (!a.job_id) return [...jobs.values()].map(show); const j = jobs.get(a.job_id); if (!j) throw new Error('unknown job_id'); await wait(j, a.wait_seconds || 0); return show(j); }
  if (n === 'check_bridge') { const v = await codex(['--version']), l = await codex(['login', 'status']); return { codex: v.log.trim(), login: l.log.trim(), ready: v.code === 0 && l.code === 0, model: MODEL, help: 'npm i -g @openai/codex, then codex login (on a server: codex login --device-auth)' }; }
  throw new Error(`unknown tool ${n}`);
}
const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let m; try { m = JSON.parse(line); } catch { return; } if (m.id === undefined) return;
  if (m.method === 'initialize') return send({ id: m.id, result: { protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'gpt-image', version: '1.0.0' } } });
  if (m.method === 'ping') return send({ id: m.id, result: {} });
  if (m.method === 'tools/list') return send({ id: m.id, result: { tools: TOOLS } });
  if (m.method === 'tools/call') { try { send({ id: m.id, result: { content: [{ type: 'text', text: JSON.stringify(await call(m.params.name, m.params.arguments), null, 1) }] } }); } catch (e) { send({ id: m.id, result: { isError: true, content: [{ type: 'text', text: e.message }] } }); } return; }
  send({ id: m.id, error: { code: -32601, message: 'method not found' } });
});
