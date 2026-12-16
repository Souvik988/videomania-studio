// @ts-check
/**
 * Higgsfield through the person's ChatGPT/Codex sign-in: the Codex CLI's Higgsfield **app** (codex_apps/higgsfield),
 * where the free unlimited trial applies (the higgsfield MCP server is refused it). Codex only *submits* (after a
 * 0-credit estimate; anything billed is refused before it is sent) and answers the job id; the waiting is done with
 * the `higgsfield` CLI (same account, no model tokens), because free jobs can queue for a long time.
 *
 *   opsgen hf shot "<picture brief>" [--motion "<camera / action>"] [--seconds 5] [--out <dir>] [--name shot] [--wait 20]
 */
import { execFile, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const WIN = process.platform === 'win32';
const RULE = 'Never spend credits: call the matching estimate_* first with the same params and use_unlim true; if it is not 0 credits, stop and reply {"error":"not free"}. Then generate by sending the quote ref the estimate returned. Do NOT wait for the job and do NOT call jobs_wait.';

/** @param {string} brief */
export const imagePrompt = (brief) => `@Higgsfield Use ONLY the Higgsfield app. ${RULE}
Image: model gpt_image_2_6, aspect_ratio 9:16, resolution 2k, quality medium, use_unlim true. Prompt: ${JSON.stringify(brief)}
Reply with ONLY one line of JSON: {"job":"<job id>"} or {"error":"<verbatim>"}.`;

/** @param {string} imageJob @param {string} imageUrl @param {string} motion @param {number} seconds */
export const videoPrompt = (imageJob, imageUrl, motion, seconds) => `@Higgsfield Use ONLY the Higgsfield app. ${RULE}
Video: model ${process.env.OPSGEN_HF_VIDEO_MODEL || 'seedance_2_0'}, mode ${/2_0/.test(process.env.OPSGEN_HF_VIDEO_MODEL || 'seedance_2_0') ? 'std' : 'omni_reference'}, start image = the finished image job ${imageJob} (${imageUrl}), aspect_ratio 9:16, resolution 720p, duration ${seconds}, generate_audio false, use_unlim true. Prompt: ${JSON.stringify(motion)}
Reply with ONLY one line of JSON: {"job":"<job id>"} or {"error":"<verbatim>"}.`;

/** The Codex command line for the Higgsfield app, never the MCP server. */
export function codexHfArgs() {
  return ['exec', '--json', '--skip-git-repo-check', '-m', process.env.OPSGEN_CODEX_MODEL || 'gpt-6.1-terra', '-s', 'read-only',
    '-c', 'approval_policy=never', '-c', 'mcp_servers.higgsfield.enabled=false', '-c', 'apps._default.default_tools_approval_mode="approve"', '-'];
}

/** Run Codex once; the JSON object in its last message. @param {string} prompt @param {(s: string) => void} say */
function codexJson(prompt, say) {
  return new Promise((done, fail) => {
    const c = spawn('codex', codexHfArgs(), { env: process.env, windowsHide: true, shell: WIN, stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '', last = '';
    const timer = setTimeout(() => { c.kill(); fail(new Error('Higgsfield submit via Codex timed out (8 min)')); }, 8 * 60_000);
    c.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
        try {
          const e = JSON.parse(line);
          if (e.type === 'item.completed' && e.item?.type === 'agent_message') last = e.item.text;
          if (e.type === 'item.started' && e.item?.type === 'mcp_tool_call') say(`  · ${e.item.tool}`);
        } catch { /* not an event */ }
      }
    });
    c.on('error', (e) => { clearTimeout(timer); fail(e); });
    c.on('close', () => {
      clearTimeout(timer);
      try { done(JSON.parse(last.match(/\{[\s\S]*?\}/)?.[0] ?? '{}')); } catch { done({ error: last.slice(-200) || 'no answer' }); }
    });
    c.stdin.end(prompt);
  });
}

/** A job's state through the higgsfield CLI. @param {string} id @returns {Promise<{ status: string, url: string | null }>} */
export function jobState(id) {
  return new Promise((done) => {
    execFile('higgsfield', ['generate', 'get', id, '--json'], { timeout: 60_000, windowsHide: true, shell: WIN, maxBuffer: 8 << 20 }, (err, out) => {
      if (err) { done({ status: 'unknown', url: null }); return; }
      try { const j = JSON.parse(String(out)); const x = Array.isArray(j) ? j[0] : j; done({ status: String(x.status ?? 'unknown'), url: x.result_url ?? x.results?.[0]?.url ?? null }); } catch { done({ status: 'unknown', url: null }); }
    });
  });
}

/** Wait for a job (polling every 20 s) up to `minutes`. @param {string} id @param {number} minutes @param {(s: string) => void} say */
export async function waitJob(id, minutes, say) {
  const end = Date.now() + minutes * 60_000;
  let last = '';
  for (;;) {
    const s = await jobState(id);
    if (s.status !== last) { say(`  job ${id.slice(0, 8)}: ${s.status}`); last = s.status; }
    if (s.status === 'completed' && s.url) return s.url;
    if (/fail|nsfw|cancel|error|reject/i.test(s.status)) throw new Error(`job ${s.status}`);
    if (Date.now() > end) throw new Error(`job still ${s.status} after ${minutes} min`);
    await new Promise((ok) => setTimeout(ok, 20_000));
  }
}

/** Download a generated file. @param {string} url @param {string} out */
async function fetchTo(url, out) {
  if (!/^https:\/\//.test(url)) throw new Error(`not a file address: ${url.slice(0, 80)}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  return out;
}

/** Submit a still now; returns its job id (free only). @param {string} brief @param {(s: string) => void} say */
export async function submitImage(brief, say = () => {}) {
  const j = /** @type {any} */ (await codexJson(imagePrompt(brief), say));
  if (!j.job) throw new Error(`Higgsfield: ${j.error ?? 'no job id'}`);
  return String(j.job);
}

/**
 * A still and (optionally) its motion clip, free only. `image` may be a job submitted earlier.
 * @param {{ brief: string, motion?: string | null, seconds?: number, dir: string, name: string, wait?: number, imageJob?: string }} o @param {(s: string) => void} say
 */
export async function hfShot(o, say = () => {}) {
  mkdirSync(o.dir, { recursive: true });
  const wait = o.wait ?? 20;
  const imageJob = o.imageJob ?? await submitImage(o.brief, say);
  const imageUrl = await waitJob(imageJob, wait, say);
  const image = await fetchTo(imageUrl, join(o.dir, `${o.name}.png`));
  /** @type {string | null} */
  let video = null;
  if (o.motion) {
    try {
      const v = /** @type {any} */ (await codexJson(videoPrompt(imageJob, imageUrl, o.motion, o.seconds ?? 5), say));
      if (!v.job) throw new Error(v.error ?? 'no job id');
      const url = await waitJob(String(v.job), wait, say);
      video = await fetchTo(url, join(o.dir, `${o.name}.mp4`));
    } catch (e) { say(`  motion clip skipped: ${/** @type {Error} */ (e).message}`); }
  }
  return { image, video, imageJob };
}

/** `opsgen hf shot …`. @param {string[]} args */
export async function hfCommand(args) {
  const [sub, ...rest] = args;
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const brief = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--'))).join(' ').trim();
  if (sub === 'job' && brief) { const s = await jobState(brief); return { code: 0, lines: [`${s.status}${s.url ? ` ${s.url}` : ''}`] }; }
  if (sub !== 'shot' || !brief) return { code: 2, lines: ['opsgen hf shot "<picture brief>" [--motion "<camera / action>"] [--seconds 5] [--out <dir>] [--name shot] [--wait 20] [--image-job <id>] · opsgen hf job <id>'] };
  const r = await hfShot({ brief, motion: opt('motion') ?? null, seconds: Number(opt('seconds') ?? 5), dir: resolve(opt('out') ?? '.'), name: opt('name') ?? 'shot', wait: Number(opt('wait') ?? 20), imageJob: opt('image-job') }, (l) => console.error(l));
  return { code: 0, lines: [r.image, ...(r.video ? [r.video] : [])] };
}
