// @ts-check
/**
 * The editing agent's hands beyond the timeline, as `opsgen` commands any agent can run (Claude Code or Codex, in
 * Studio's chat or a terminal): make a picture it needs, and find out what is working in a niche before it edits.
 *
 *   opsgen asset "<brief>" [--name x] [--size 1024x1536]   a picture made by ChatGPT (Codex's image tool), saved in
 *                                                         the project's assets/gen/; prints the path and the op to add it
 *   opsgen research "<topic>" [--on pinterest,instagram,…] [--limit 5]
 *                                                         what is trending on the topic, per platform (Firecrawl
 *                                                         search): research/<topic>.md, a few lines printed
 *   opsgen research --pains "<audience>"                  where the audience complains and asks (Reddit, Quora,
 *                                                         YouTube, the web) + the top threads in their own words → research/pains-<audience>.md
 *   opsgen research --read <url>                          one post's page (caption, description, comments) as
 *                                                         markdown in research/, to study how it was made
 *   opsgen research --key <firecrawl key>                 keep the key (~/.opsgen/keys.json, this user only)
 *
 * Token-light on purpose: each prints a few lines and writes the long part to a file the agent reads only if it needs
 * it. The picture is made with the model the person's ChatGPT sign-in allows (OPSGEN_IMAGE_MODEL, default
 * gpt-6.1-terra at high effort); the research uses the person's own Firecrawl key. Research reads public pages and
 * keeps their links: it downloads no one's video (a reference worth studying is the person's to save).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const HOME = () => process.env.OPSGEN_HOME || join(homedir(), '.opsgen');
const KEYS = () => join(HOME(), 'keys.json');
const slug = (/** @type {string} */ s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().split(/\s+/).slice(0, 6).join('-').slice(0, 48) || 'untitled';

/** The project around `from` (the folder with film.html), or null. */
export function projectAt(from = process.cwd()) {
  for (let at = resolve(from); ; at = resolve(at, '..')) {
    if (existsSync(join(at, 'film.html'))) return at;
    if (resolve(at, '..') === at) return null;
  }
}

/** `--name value` and positionals. @param {string[]} args @param {string[]} names */
export function parse(args, names) {
  /** @type {Record<string, string>} */
  const o = {};
  /** @type {string[]} */
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = /** @type {string} */ (args[i]);
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(a);
    if (m && names.includes(/** @type {string} */ (m[1]))) { o[/** @type {string} */ (m[1])] = m[2] ?? String(args[++i] ?? ''); continue; }
    if (m) throw new Error(`there is no --${m[1]}; it takes ${names.map((n) => `--${n}`).join(', ')}`);
    rest.push(a);
  }
  return { o, rest };
}

/* ── keys ── */
function readKeys() { try { return /** @type {Record<string, string>} */ (JSON.parse(readFileSync(KEYS(), 'utf8'))); } catch { return {}; } }
function saveKey(/** @type {string} */ name, /** @type {string} */ value) {
  mkdirSync(HOME(), { recursive: true });
  writeFileSync(KEYS(), JSON.stringify({ ...readKeys(), [name]: value }, null, 1));
  try { chmodSync(KEYS(), 0o600); } catch { /* Windows: the user's own profile folder */ }
}
/** The Firecrawl key: FIRECRAWL_API_KEY, else the one kept with `opsgen research --key`. */
export const firecrawlKey = () => process.env.FIRECRAWL_API_KEY || readKeys().firecrawl || '';

/* ── research ── */
/** Where trends are looked for, each as a search restricted to the platform's pages of posts. */
export const PLATFORMS = /** @type {const} */ ({
  instagram: 'site:instagram.com', tiktok: 'site:tiktok.com', pinterest: 'site:pinterest.com/pin', youtube: 'site:youtube.com/shorts',
  reddit: 'site:reddit.com', facebook: 'site:facebook.com',
});

/**
 * The searches for a topic: the platform's posts and the topic, nothing more (a word like "trending" narrows a search
 * to pages that say it: Instagram then found nothing). Reddit is where people talk about such videos; Facebook's are reels.
 * @param {string} topic @param {string[]} on
 */
export function researchQueries(topic, on) {
  const extra = { reddit: ' video', facebook: ' reel' };
  return on.map((p) => ({ platform: p, query: `${PLATFORMS[/** @type {keyof typeof PLATFORMS} */ (p)]} ${topic}${extra[/** @type {'reddit'} */ (p)] ?? ''}` }));
}

/* the words a platform puts on every page, which say nothing of the post */
const BOILERPLATE = /^(enjoy the videos and music you love|discover (videos|more) |log in to |sign up |watch the latest videos)/i;

/** Results of a Firecrawl search, whichever shape the API answers in (v2 `data.web`, v1 `data`). @param {any} body */
export function searchResults(body) {
  const list = Array.isArray(body?.data) ? body.data : Array.isArray(body?.data?.web) ? body.data.web : [];
  return list.map((/** @type {any} */ r) => {
    const about = String(r.description ?? r.snippet ?? r.metadata?.description ?? '').trim();
    return { url: String(r.url ?? ''), title: String(r.title ?? r.metadata?.title ?? '').trim(), about: BOILERPLATE.test(about) ? '' : about };
  }).filter((/** @type {{ url: string }} */ r) => /^https?:\/\//.test(r.url));
}

/** The research file: per platform, what came up, with its link. */
export function researchMd(/** @type {string} */ topic, /** @type {{ platform: string, results: { url: string, title: string, about: string }[], error?: string }[]} */ found) {
  const lines = [`# Research: ${topic}`, '', `Searched ${new Date().toISOString().slice(0, 10)} with Firecrawl. Public posts only, links kept; nothing downloaded.`, '',
    'Read these for: the hook in the first second, length and pace, text on screen, the sound, the transitions, what the comments ask for.', ''];
  for (const f of found) {
    lines.push(`## ${f.platform}`);
    if (f.error) lines.push(`(not searched: ${f.error})`);
    else if (!f.results.length) lines.push('(nothing found)');
    for (const r of f.results) lines.push(`- [${r.title || r.url}](${r.url})${r.about ? ` — ${r.about.replace(/\s+/g, ' ').slice(0, 220)}` : ''}`);
    lines.push('');
  }
  return lines.join('\n');
}

/** The searches for an audience's pains: where people complain, ask and compare notes. @param {string} audience */
export function painQueries(audience) {
  return [
    { platform: 'reddit', query: `site:reddit.com ${audience} problem struggling advice` },
    { platform: 'quora', query: `site:quora.com ${audience} problem` },
    { platform: 'youtube', query: `site:youtube.com ${audience} mistakes` },
    { platform: 'web', query: `${audience} biggest problems challenges` },
  ];
}

/** One page as markdown (Firecrawl scrape), or '' when it cannot be read. @param {string} url @param {string} key */
async function pageText(url, key) {
  const base = (process.env.OPSGEN_FIRECRAWL_URL || 'https://api.firecrawl.dev').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/v2/scrape`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }), signal: AbortSignal.timeout(90_000) });
    const body = await res.json().catch(() => null);
    return res.ok ? String(body?.data?.markdown ?? '').trim() : '';
  } catch { return ''; }
}

/** `opsgen research --pains "<audience>"`. @param {string} audience @param {string} key @param {number} limit */
async function pains(audience, key, limit) {
  const base = (process.env.OPSGEN_FIRECRAWL_URL || 'https://api.firecrawl.dev').replace(/\/+$/, '');
  const found = await Promise.all(painQueries(audience).map(async ({ platform, query }) => {
    try {
      const res = await fetch(`${base}/v2/search`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ query, limit }), signal: AbortSignal.timeout(45_000) });
      const body = await res.json().catch(() => null);
      if (!res.ok) return { platform, results: [], error: `${res.status} ${String(body?.error ?? '').slice(0, 120)}`.trim() };
      return { platform, results: searchResults(body).slice(0, limit) };
    } catch (e) { return { platform, results: [], error: /** @type {Error} */ (e).message }; }
  }));
  /* the top threads read whole, the pains in the audience's own words: Quora and the web (Firecrawl does not read
     Reddit, and Reddit refuses automated reading without its own sign-in; its titles and snippets stay above) */
  const threads = [...(found.find((f) => f.platform === 'quora')?.results ?? []).slice(0, 2), ...(found.find((f) => f.platform === 'web')?.results ?? []).slice(0, 1)];
  const read = await Promise.all(threads.map(async (t) => ({ ...t, text: (await pageText(t.url, key)).slice(0, 6000) })));
  const lines = [researchMd(`pains of ${audience}`, found).replace(/Read these for:.*\n/, 'Read these for: what they complain about, what they already tried, the words they use, what they are afraid of.\n'),
    '## In their own words (top threads)', ''];
  for (const r of read) if (r.text) lines.push(`### [${r.title || r.url}](${r.url})`, '', r.text, '');
  const root = projectAt() ?? process.cwd();
  mkdirSync(join(root, 'research'), { recursive: true });
  const name = `pains-${slug(audience)}.md`;
  writeFileSync(join(root, 'research', name), lines.join('\n'));
  const n = found.reduce((a, f) => a + f.results.length, 0);
  return { code: n ? 0 : 1, lines: [`${n} places where ${audience} talk about their problems, ${read.filter((r) => r.text).length} threads read whole → research/${name}`,
    ...found.filter((f) => f.error).map((f) => `  ${f.platform}: ${f.error}`)] };
}

/** `opsgen research …`. @param {string[]} args @returns {Promise<{ code: number, lines: string[] }>} */
export async function research(args) {
  const { o, rest } = parse(args, ['on', 'limit', 'key', 'read', 'pains']);
  if (o.key) { saveKey('firecrawl', o.key.trim()); return { code: 0, lines: ['the Firecrawl key is kept (~/.opsgen/keys.json); `opsgen research "<topic>"` uses it'] }; }
  const topic = rest.join(' ').trim();
  if (!topic && !o.read && !o.pains) return { code: 2, lines: ['opsgen research "<topic>" [--on instagram,tiktok,pinterest,youtube,reddit,facebook] [--limit 5] | opsgen research --read <url>'] };
  const key = firecrawlKey();
  if (!key) return { code: 1, lines: ['no Firecrawl key yet: run `opsgen research --key <your key>` once (or set FIRECRAWL_API_KEY)'] };
  if (o.read) return readPost(o.read, key);
  if (o.pains) return pains(o.pains, key, Math.max(1, Math.min(10, Number(o.limit) || 6)));
  const on = (o.on ? o.on.split(',') : Object.keys(PLATFORMS)).map((s) => s.trim().toLowerCase()).filter((s) => s in PLATFORMS);
  if (!on.length) return { code: 2, lines: [`--on takes ${Object.keys(PLATFORMS).join(', ')}`] };
  const limit = Math.max(1, Math.min(10, Number(o.limit) || 5));
  const base = (process.env.OPSGEN_FIRECRAWL_URL || 'https://api.firecrawl.dev').replace(/\/+$/, '');
  const found = await Promise.all(researchQueries(topic, on).map(async ({ platform, query }) => {
    try {
      const res = await fetch(`${base}/v2/search`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ query, limit }), signal: AbortSignal.timeout(45_000) });
      const body = await res.json().catch(() => null);
      if (!res.ok) return { platform, results: [], error: `${res.status} ${String(body?.error ?? body?.message ?? '').slice(0, 120)}`.trim() };
      return { platform, results: searchResults(body).slice(0, limit) };
    } catch (e) { return { platform, results: [], error: /** @type {Error} */ (e).message }; }
  }));
  const root = projectAt() ?? process.cwd();
  mkdirSync(join(root, 'research'), { recursive: true });
  const file = join(root, 'research', `${slug(topic)}.md`);
  writeFileSync(file, researchMd(topic, found));
  const n = found.reduce((a, f) => a + f.results.length, 0);
  return { code: n ? 0 : 1, lines: [`${n} posts on "${topic}" from ${found.filter((f) => f.results.length).map((f) => `${f.platform} ${f.results.length}`).join(', ') || 'nowhere'} → research/${slug(topic)}.md`,
    ...found.filter((f) => f.error).map((f) => `  ${f.platform}: ${f.error}`)] };
}

/** `opsgen research --read <url>`: one post's page as markdown in research/. @param {string} url @param {string} key */
async function readPost(url, key) {
  if (!/^https?:\/\//.test(url)) return { code: 2, lines: ['--read takes a link (https://…)'] };
  const base = (process.env.OPSGEN_FIRECRAWL_URL || 'https://api.firecrawl.dev').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/v2/scrape`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }), signal: AbortSignal.timeout(90_000) });
    const body = await res.json().catch(() => null);
    const md = String(body?.data?.markdown ?? '').trim();
    if (!res.ok || !md) return { code: 1, lines: [`could not read ${url}: ${res.status} ${String(body?.error ?? 'no text on the page').slice(0, 160)}`] };
    const root = projectAt() ?? process.cwd();
    mkdirSync(join(root, 'research'), { recursive: true });
    const name = `read-${slug(String(body?.data?.metadata?.title ?? '') || url.replace(/^https?:\/\/(www\.)?/, ''))}.md`;
    writeFileSync(join(root, 'research', name), `# ${body?.data?.metadata?.title ?? url}\n\n${url}\n\n${md.slice(0, 40_000)}\n`);
    return { code: 0, lines: [`${md.length} characters from ${url} → research/${name}`] };
  } catch (e) { return { code: 1, lines: [`could not read ${url}: ${/** @type {Error} */ (e).message}`] }; }
}

/* ── assets ── */
/** Codex's own script (the npm install), run with Node: no shell between, so the brief arrives exactly as written. */
export function codexScript() {
  const js = join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  return !process.env.OPSGEN_CODEX && existsSync(js) ? js : null;
}

/**
 * The Codex command that makes one picture. Codex keeps what its image tool makes in
 * ~/.codex/generated_images/<conversation>/, so it needs no shell and may not write anything (on Windows its sandbox
 * refuses to start processes from a headless run anyway): the picture is taken from there, by the conversation's id.
 */
export function assetCommand(/** @type {string} */ brief, /** @type {{ size?: string }} */ o = {}) {
  const model = process.env.OPSGEN_IMAGE_MODEL || 'gpt-6.1-terra';
  const effort = process.env.OPSGEN_IMAGE_EFFORT || 'high';
  const prompt = `Use your image_generation tool (not code, not a placeholder) to make ONE image. ${o.size ? `Size ${o.size}. ` : ''}`
    + `It is an asset for a premium social video: crisp, art-directed, no watermark, no text unless the brief asks for it. Do not try to save or move it.\n\nBrief: ${brief}`;
  const js = codexScript();
  const args = ['exec', '--json', '--skip-git-repo-check', '--ignore-user-config', '-m', model, '-c', `model_reasoning_effort=${effort}`, '-s', 'read-only', '-'];
  return js ? { cmd: process.execPath, args: [js, ...args], prompt, shell: false } : { cmd: process.env.OPSGEN_CODEX || 'codex', args, prompt, shell: process.platform === 'win32' };
}

/** Where Codex keeps a conversation's pictures. */
export const generatedDir = (/** @type {string} */ thread) => join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'generated_images', thread);

/** `opsgen asset …`. @param {string[]} args @returns {Promise<{ code: number, lines: string[] }>} */
export async function asset(args) {
  const { o, rest } = parse(args, ['name', 'size']);
  const brief = rest.join(' ').trim();
  if (!brief) return { code: 2, lines: ['opsgen asset "<what the picture shows: subject, setting, light, style>" [--name hero] [--size 1024x1536]'] };
  if (o.size && !/^\d{3,4}x\d{3,4}$/.test(o.size)) return { code: 2, lines: ['--size is WIDTHxHEIGHT, e.g. 1024x1536'] };
  const root = projectAt();
  if (!root) return { code: 2, lines: ['opsgen asset: run it in a project (a folder with film.html)'] };
  const { cmd, args: a, prompt, shell } = assetCommand(brief, o);
  const ran = await new Promise((done) => {
    const p = spawn(cmd, a, { cwd: tmpdir(), stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, shell });
    let out = '', thread = '', said = '';
    p.stdout.on('data', (d) => {
      out += d;
      let nl;
      while ((nl = out.indexOf('\n')) >= 0) {
        const line = out.slice(0, nl); out = out.slice(nl + 1);
        try {
          const ev = JSON.parse(line);
          if (ev.type === 'thread.started') thread = String(ev.thread_id ?? '');
          if (ev.type === 'turn.failed' || ev.type === 'error') said = String(ev.error?.message ?? ev.message ?? '').slice(0, 300);
        } catch { /* not an event */ }
      }
    });
    p.stderr.on('data', () => {});
    p.on('error', () => done({ code: -1, thread, said }));
    p.on('close', (c) => done({ code: c ?? 1, thread, said }));
    p.stdin.end(prompt);
    setTimeout(() => p.kill(), 10 * 60_000).unref();
  });
  if (ran.code === -1) return { code: 1, lines: ['opsgen asset: Codex is not installed (npm install -g @openai/codex, then `codex login` with ChatGPT)'] };
  const dir = ran.thread ? generatedDir(ran.thread) : '';
  const png = dir && existsSync(dir) ? readdirSync(dir).filter((f) => /\.png$/i.test(f)).sort().pop() : undefined;
  if (!png) return { code: 1, lines: [`opsgen asset: no picture came back${ran.said ? `: ${ran.said}` : ` (codex exit ${ran.code})`}. Is Codex signed in with ChatGPT (\`codex login status\`)?`] };
  mkdirSync(join(root, 'assets', 'gen'), { recursive: true });
  const name = slug(o.name || brief);
  let out = join(root, 'assets', 'gen', `${name}.png`);
  for (let n = 2; existsSync(out); n++) out = join(root, 'assets', 'gen', `${name}-${n}.png`);
  copyFileSync(join(dir, png), out);
  const rel = `assets/gen/${out.split(/[\\/]/).pop()}`;
  return { code: 0, lines: [rel, `add it: opsgen edit '[{"op":"add","src":"${rel}","at":<seconds>,"len":<seconds>,"track":"new-top"}]'`] };
}
