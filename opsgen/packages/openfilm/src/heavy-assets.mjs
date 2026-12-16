// @ts-check
/**
 * Assets for the heavy edit (src/heavy.mjs), planned from the script and made in parallel:
 *   1. Codex reads the script and names 27 glossy 3D objects that the lines talk about (three sheets of nine, each
 *      with the words that call for it) and 4 dark background plates for the story's places.
 *   2. The ChatGPT image bridge draws the three sheets on flat magenta and the plates, all at once
 *      (CODEX_IMAGE_MODEL, default gpt-6.1-terra).
 *   3. rig/cut_sheet.py cuts the sheets into transparent objects → assets/gen/heavy/objects/objects.json
 *      (each with its `words`, so the object appears when they are said).
 * Returns { objects, objDir, plates } for buildFormat({ heavy }).
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WIN = process.platform === 'win32';
const BRIDGE = () => process.env.OPSGEN_IMAGE_BRIDGE || join(homedir(), '.claude', 'skills', 'gpt-image-bridge', 'bin', 'gpt-image-2');
const PY = () => [join(homedir(), 'video-production-workbench', 'OpenMontage', '.venv', 'Scripts', 'python.exe'), join(homedir(), 'video-production-workbench', 'OpenMontage', '.venv', 'bin', 'python')].find((p) => existsSync(p)) ?? 'python';
const STYLE = 'Premium glossy 3D render, Apple-keynote / Blender quality, soft studio light with a warm ember-orange rim light, rich materials (glossy plastic, brushed metal, glass), crisp edges, slight soft contact shadow under each object only. Each object fully separated with generous space around it, no overlap, no text labels, no logos, no watermark. Flat pure magenta #FF00FF background everywhere (no gradient, no floor).';

/** one Codex answer as JSON @param {string} prompt */
function codexJson(prompt) {
  return new Promise((done, fail) => {
    const c = spawn('codex', ['exec', '--json', '--skip-git-repo-check', '-m', process.env.OPSGEN_CODEX_MODEL || 'gpt-6.1-terra', '-s', 'read-only', '-'], { shell: WIN, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '', last = '';
    c.stdout.on('data', (d) => { buf += d; let nl; while ((nl = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, nl); buf = buf.slice(nl + 1); try { const e = JSON.parse(line); if (e.type === 'item.completed' && e.item?.type === 'agent_message') last = e.item.text; } catch { /* not json */ } } });
    const timer = setTimeout(() => { c.kill(); fail(new Error('asset plan timed out')); }, 6 * 60_000);
    c.on('close', () => { clearTimeout(timer); try { done(JSON.parse(last.slice(last.indexOf('{'), last.lastIndexOf('}') + 1))); } catch { fail(new Error(`no plan: ${last.slice(-200)}`)); } });
    c.stdin.end(prompt);
  });
}

/** draw one picture through the bridge @param {string} prompt @param {string} out @param {string} size */
function draw(prompt, out, size) {
  return new Promise((done) => {
    const c = spawn('bash', [BRIDGE(), prompt, out.replace(/\\/g, '/'), '--size', size], { windowsHide: true, env: { ...process.env, CODEX_IMAGE_MODEL: process.env.CODEX_IMAGE_MODEL || 'gpt-6.1-terra' }, stdio: 'ignore' });
    c.on('close', () => done(existsSync(out)));
  });
}

/** @param {any} script @param {string} dir the project @param {(s: string) => void} say */
export async function heavyAssets(script, dir, say = () => {}) {
  const G = join(dir, 'assets', 'gen', 'heavy');
  mkdirSync(G, { recursive: true });
  const planFile = join(G, 'plan.json');
  let plan;
  if (existsSync(planFile)) plan = JSON.parse(readFileSync(planFile, 'utf8'));
  else {
    const lines = [script.hook?.line, ...(script.beats ?? []).map((/** @type {any} */ b) => b.say), script.cta].filter(Boolean).join('\n');
    say('  planning objects and backgrounds');
    plan = await codexJson(`You plan assets for a heavy motion-graphics reel. The voiceover (Hinglish):\n${lines}\n\nName 27 concrete physical objects or icons the viewer should SEE while these lines are said (things, not people; e.g. shopping cart, padlock, rupee coins, delivery truck), in three groups of 9, each with 2-5 lowercase trigger words (English and Hinglish) from the lines. Then 4 dark cinematic vertical background plates for the places in the story (no people in focus, very dark, ember-orange light accents, no text). Then 6 B-roll shots: photoreal cinematic vertical film stills of the real moments the lines describe (a person, a place, a hand on a phone...), Indian setting, one per turn or story beat. Reply with ONLY JSON: {"sheets":[[{"name":"cart","what":"a shopping cart","words":["cart","checkout"]},...9],[...9],[...9]],"plates":["...","...","...","..."],"broll":["...x6"]}. Names: one short lowercase word each, all different.`);
    writeFileSync(planFile, JSON.stringify(plan, null, 1));
  }
  const jobs = [];
  (plan.sheets ?? []).slice(0, 3).forEach((/** @type {any[]} */ sh, i) => {
    const f = join(G, `sheet${i + 1}.png`);
    if (existsSync(f)) return;
    jobs.push(() => draw(`A 3x3 grid of nine separate 3D objects: ${sh.map((o, k) => `${k + 1} ${o.what}`).join(', ')}. ${STYLE}`, f, '1536x1536'));
  });
  (plan.plates ?? []).slice(0, 4).forEach((/** @type {string} */ p, i) => {
    const f = join(G, `bg${i + 1}.png`);
    if (existsSync(f)) return;
    jobs.push(() => draw(`Vertical 9:16 background plate: ${p}. Very dark, cinematic, shallow depth of field, ember-orange light accents, no text, no logos.`, f, '1024x1536'));
  });
  mkdirSync(join(G, 'broll'), { recursive: true });
  (plan.broll ?? []).slice(0, 6).forEach((/** @type {string} */ p, i) => {
    const f = join(G, 'broll', `b${i + 1}.png`);
    if (existsSync(f)) return;
    jobs.push(() => draw(`${p}. Vertical 9:16 photoreal cinematic film still, shallow depth of field, moody warm practical lights against deep shadows, natural skin, 35mm look, no text, no logos, no watermark.`, f, '1024x1536'));
  });
  say(`  drawing ${jobs.length} pictures in parallel (ChatGPT)`);
  /* three at a time: more makes the Codex sandbox refuse ("runner handshake ... cancelled") */
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => { while (queue.length) await /** @type {() => Promise<boolean>} */ (queue.shift())(); }));
  const objDir = join(G, 'objects');
  (plan.sheets ?? []).slice(0, 3).forEach((/** @type {any[]} */ sh, i) => {
    const f = join(G, `sheet${i + 1}.png`);
    if (!existsSync(f)) return;
    try { execFileSync(PY(), [join(HERE, '..', 'rig', 'cut_sheet.py'), f, '--names', sh.map((o) => o.name).join(','), '--out', objDir], { stdio: 'ignore' }); } catch { say(`  sheet ${i + 1} could not be cut`); }
  });
  /** @type {Record<string, any>} */
  const objects = existsSync(join(objDir, 'objects.json')) ? JSON.parse(readFileSync(join(objDir, 'objects.json'), 'utf8')) : {};
  for (const sh of plan.sheets ?? []) for (const o of sh) if (objects[o.name]) objects[o.name].words = o.words ?? [];
  writeFileSync(join(objDir, 'objects.json'), JSON.stringify(objects, null, 1));
  const plates = [1, 2, 3, 4].map((n) => (existsSync(join(G, `bg${n}.mp4`)) ? `assets/gen/heavy/bg${n}.mp4` : existsSync(join(G, `bg${n}.png`)) ? `assets/gen/heavy/bg${n}.png` : null)).filter(Boolean);
  const broll = [1, 2, 3, 4, 5, 6].map((n) => (existsSync(join(G, 'broll', `b${n}.mp4`)) ? `assets/gen/heavy/broll/b${n}.mp4` : existsSync(join(G, 'broll', `b${n}.png`)) ? `assets/gen/heavy/broll/b${n}.png` : null)).filter(Boolean);
  return { objects, objDir: 'assets/gen/heavy/objects', plates: /** @type {string[]} */ (plates), broll: /** @type {string[]} */ (broll) };
}
