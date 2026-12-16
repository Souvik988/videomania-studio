// End-to-end: reference + voiceover + footage → job → film.html → render → QA, through Studio's API.
import { readFileSync, createReadStream, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, basename } from 'node:path';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4767';
const KEY = readFileSync(join(homedir(), '.opsgen', 'key'), 'utf8').trim();
const H = { 'x-studio-key': KEY };
const api = async (path, init = {}) => {
  const r = await fetch(`${BASE}/api/${path}`, { ...init, headers: { ...H, ...(init.json ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) }, body: init.json ? JSON.stringify(init.json) : init.body, duplex: 'half' });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { j = t; }
  if (!r.ok) throw new Error(`${path} ${r.status}: ${t.slice(0, 300)}`);
  return j;
};
const W = join(homedir(), 'video-production-workbench', 'OpenMontage', 'projects');
const voice = join(W, 'first-second', 'openfilm', 'assets', 'voice.wav');
const clips = ['bg_river', 'bg_bridge', 'girl', 'duo', 'gurudwara'].map((n) => join(W, 'kasol-wedding-match', 'openfilm', 'assets', 'seg', `${n}.mp4`));

const t0 = Date.now();
const refs = (await api('references')).references;
const ref = refs.find((r) => r.name === 'clip10_fx_reel_9x16.mp4');
console.log('references:', refs.length, 'picked', ref?.name, ref?.duration, 's');
const { project } = await api('projects', { method: 'POST', json: { name: `create-e2e-${Date.now().toString(36)}` } });
console.log('project', project.id, project.path);
const up = async (file, to) => {
  await api(`projects/${project.id}/files?path=${encodeURIComponent(to)}`, { method: 'PUT', body: createReadStream(file), headers: { 'content-type': 'application/octet-stream', 'content-length': String(statSync(file).size) } });
  return to;
};
const vo = await up(voice, 'assets/voice.wav');
const assets = [];
for (const c of clips) assets.push(await up(c, `assets/${basename(c)}`));
console.log('uploaded', 1 + assets.length, 'files');
/* a bad path is refused up front */
try { await api(`projects/${project.id}/create`, { method: 'POST', json: { prompt: 'x', voice: '../../etc/passwd' } }); console.log('SECURITY FAIL: traversal accepted'); }
catch (e) { console.log('traversal refused:', String(e.message).slice(0, 90)); }
const { job } = await api(`projects/${project.id}/create`, { method: 'POST', json: {
  prompt: 'A short Kasol travel reel in the editing style of the reference: same rhythm, camera moves and flashes, captions on my voice.',
  voice: vo, assets, reference: { id: ref.id } } });
console.log('job', job.id);
let last = '';
for (;;) {
  await new Promise((r) => setTimeout(r, 3000));
  const { job: j } = await api(`jobs/${job.id}`);
  const line = j.stages.map((s) => `${s.id}:${s.state}`).join(' ');
  if (line !== last) { console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, line); last = line; }
  if (['done', 'failed', 'cancelled'].includes(j.state)) {
    console.log('STATE', j.state, j.error ?? '');
    for (const s of j.stages) console.log(` - ${s.label}: ${s.state}${s.detail ? ` — ${s.detail}` : ''}${s.ended && s.started ? ` (${((s.ended - s.started) / 1000).toFixed(1)}s)` : ''}`);
    console.log('RESULT', JSON.stringify(j.result));
    console.log('PROJECT_PATH', project.path);
    break;
  }
}
