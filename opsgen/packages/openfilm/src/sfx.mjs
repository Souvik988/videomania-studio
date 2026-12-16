// @ts-check
/**
 * The sound-effects library: four sources the user gave plus their own kit, in one index, and typed cues → real sounds.
 *
 *   sources (best first): the user's Drive pack (Epidemic Sound + curated, ~/video-production-workbench/sfx-sources/drive),
 *   the Video Mania kit (~/.opsgen/user-library/videomania/sfx), Openverse CC0/PD recordings (sfx-sources/openverse),
 *   earshot renders (sfx-sources/earshot-out: sounds made by code from public-domain recordings). The real-sfx skill
 *   (sfx-sources/real-sfx, also in ~/.claude/skills) mixes and critiques a finished render with the same library.
 *
 *   opsgen sfx index            build ~/.opsgen/sfx/index.json (category, duration, source tier)
 *   opsgen sfx list [type]      what is in a category
 *   opsgen sfx pick <type>      one file for a cue type
 *
 * Cue types: whoosh wipe hit drop riser pop click key tick chime camera glitch swipe paper cash error stamp braam scratch.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, extname, join } from 'node:path';

const HOME = () => process.env.OPSGEN_HOME || join(homedir(), '.opsgen');
const SRC = () => process.env.OPSGEN_SFX_SOURCES || join(homedir(), 'video-production-workbench', 'sfx-sources');
const indexFile = () => join(HOME(), 'sfx', 'index.json');

/** where each source lives and how much it is preferred (lower = first) */
const sources = () => [
  { name: 'drive', dir: join(SRC(), 'drive'), tier: 0 },
  { name: 'kit', dir: join(HOME(), 'user-library', 'videomania', 'sfx'), tier: 1 },
  { name: 'openverse', dir: join(SRC(), 'openverse'), tier: 2 },
  { name: 'earshot', dir: join(SRC(), 'earshot-out'), tier: 3 },
];

/** file name → category (first match wins) */
const RULES = /** @type {[RegExp, string][]} */ ([
  [/typing|typewrit|keyboard|relentless|\bkey(_\d)?\b|digital text/i, 'key'],
  [/braam|ominous|horror|scary|dark/i, 'braam'],
  [/riser|suckback|build ?up|swell|faller/i, 'riser'],
  [/sub.?drop|808|bass.?drop|sub_hit|rumble|downer/i, 'drop'],
  [/glitch|digital|corrupt|interference|static|scramble|signal|night vision|power.?(up|down)|scan/i, 'glitch'],
  [/camera|shutter|flash/i, 'camera'],
  [/notification|notify|message|alert|chirp|ding|chime|shine|shimmer|sting-bright|success/i, 'chime'],
  [/clock|tick|counter|gear|mechanical/i, 'tick'],
  [/click|select|button|tap/i, 'click'],
  [/\bpop|pops|bubble/i, 'pop'],
  [/swipe|scroll/i, 'swipe'],
  [/paper|tear/i, 'paper'],
  [/cash|coin|register/i, 'cash'],
  [/stamp|thump|thud|hollow/i, 'stamp'],
  [/error|buzz/i, 'error'],
  [/scratch|tape.?stop/i, 'scratch'],
  [/impact|hit|boom|slam|drum|stinger|sting|metal|thunder|guillotine|stomp|short, deep/i, 'hit'],
  [/whoosh|woosh|swoosh|swish|fly ?through|transition|move-|wind|zoom|spin|swipe/i, 'whoosh'],
]);
/** Openverse folders are already sorted by the search that filled them */
const FOLDER = { whoosh: 'whoosh', swoosh: 'whoosh', riser: 'riser', impact: 'hit', boom: 'hit', sub_drop: 'drop', pop: 'pop', click: 'click', button: 'click', key: 'key', notification: 'chime', ding: 'chime', cash: 'cash', coin: 'cash', camera: 'camera', glitch: 'glitch', swipe: 'swipe', paper: 'paper', tick: 'tick', success: 'chime', error: 'error', scratch: 'scratch', stamp: 'stamp' };
const AUDIO = /\.(wav|mp3|ogg|flac|m4a)$/i;

/** the loudest sample in dB (volumedetect) */
const peakOf = (/** @type {string} */ f) => { const o = spawnSync('ffmpeg', ['-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }); return Number(/max_volume: (-?[0-9.]+)/.exec(String(o.stderr ?? ''))?.[1] ?? 0); };
const lenOf = (/** @type {string} */ f) => { try { return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()) || 0; } catch { return 0; } };

/** Scan every source and write the index. */
export function buildIndex() {
  /** @type {{ file: string, type: string, dur: number, src: string, tier: number }[]} */
  const items = [];
  const walk = (/** @type {string} */ d, /** @type {(f: string) => void} */ f) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p, f); else if (AUDIO.test(n)) f(p); } };
  for (const s of sources()) {
    if (!existsSync(s.dir)) continue;
    walk(s.dir, (p) => {
      const folder = basename(join(p, '..'));
      let type = s.name === 'openverse' ? /** @type {any} */ (FOLDER)[folder] : null;
      if (!type) type = RULES.find(([re]) => re.test(basename(p)))?.[1] ?? null;
      if (!type) return;
      const dur = lenOf(p);
      const peak = peakOf(p);
      if (peak < -24) return; // too quiet to be heard under a voice
      if (!dur || dur < 0.08 || dur > (type === 'key' || type === 'tick' ? 40 : type === 'riser' || type === 'braam' ? 9 : 4.5)) return; // whole tracks and long beds are not cues
      items.push({ file: p, type, dur: Math.round(dur * 100) / 100, src: s.name, tier: s.tier });
    });
  }
  mkdirSync(join(HOME(), 'sfx'), { recursive: true });
  writeFileSync(indexFile(), JSON.stringify({ built: new Date().toISOString(), items }, null, 1));
  return items;
}

/** @returns {{ file: string, type: string, dur: number, src: string, tier: number }[]} */
export function index() {
  if (!existsSync(indexFile())) return buildIndex();
  try { return JSON.parse(readFileSync(indexFile(), 'utf8')).items; } catch { return buildIndex(); }
}

const ALIAS = { wipe: 'whoosh', thump: 'stamp', success: 'chime', glass: 'chime', bell: 'chime', impact: 'hit', boom: 'hit', sub_drop: 'drop', type: 'key', typing: 'key', shutter: 'camera', ding: 'chime', notify: 'chime' };
/** loudness of each type under a voice, as a film clip volume (0..1); g scales it */
const LEVEL = { hit: 0.55, drop: 0.5, braam: 0.45, whoosh: 0.34, riser: 0.3, pop: 0.3, click: 0.36, key: 0.26, tick: 0.22, chime: 0.3, camera: 0.38, glitch: 0.32, swipe: 0.3, paper: 0.32, cash: 0.36, stamp: 0.42, error: 0.32, scratch: 0.4 };

/**
 * One file per cue: the best tier first, never the same file twice in a row for a type, a length that fits.
 * @param {string} type @param {{ len?: number, n?: number }} [want] @param {Map<string, number>} [used]
 */
export function pick(type, want = {}, used = new Map()) {
  const t = /** @type {any} */ (ALIAS)[type] ?? type;
  let pool = index().filter((i) => i.type === t);
  if (!pool.length) return null;
  /* without a wanted length, a short sound: a whoosh is under a second, a hit under two (long wind and impact beds tire the ear) */
  const L = want.len ?? /** @type {any} */ ({ whoosh: 0.7, pop: 0.4, click: 0.3, tick: 0.5, hit: 1.4, drop: 2.2, chime: 1.4, cash: 1.4, camera: 0.6, glitch: 0.8, swipe: 0.5, paper: 0.8, stamp: 0.8, error: 0.8 })[t];
  if (L) { const fit = pool.filter((i) => i.dur >= L * 0.4 && i.dur <= L * 2.2 + 0.3); if (fit.length) pool = fit; }
  pool.sort((a, b) => (used.get(a.file) ?? 0) - (used.get(b.file) ?? 0) || a.tier - b.tier || a.file.localeCompare(b.file));
  const k = (used.get(`#${t}`) ?? 0);
  const first = pool.filter((i) => (used.get(i.file) ?? 0) === (used.get(pool[0].file) ?? 0));
  const choice = first[k % first.length];
  used.set(choice.file, (used.get(choice.file) ?? 0) + 1); used.set(`#${t}`, k + 1);
  return { ...choice, type: t, level: /** @type {any} */ (LEVEL)[t] ?? 0.3 };
}

/**
 * Typed cues → audio clips for a film: files copied into <dir>/assets/sfx, each clip `{ src, at, len, volume }`.
 * Cues closer than 0.12 s keep the louder one; at most ~1.6 cues a second.
 * @param {{ t: number, type: string, g?: number, len?: number, n?: number }[]} cues @param {string} dir
 */
export function sfxClips(cues, dir) {
  mkdirSync(join(dir, 'assets', 'sfx'), { recursive: true });
  const used = new Map();
  /** @type {{ from: number, src: string, at: number, len: number, volume: number, type: string }[]} */
  const out = [];
  const sorted = [...cues].sort((a, b) => a.t - b.t);
  let last = -9;
  for (const c of sorted) {
    if (c.t - last < 0.12 && !/hit|drop|riser/.test(c.type)) continue;
    const f = pick(c.type, { len: c.len, n: c.n }, used);
    if (!f) continue;
    const name = `${f.type}-${basename(f.file).replace(/[^\w.-]+/g, '_').slice(-60)}`;
    const to = join(dir, 'assets', 'sfx', name);
    if (!existsSync(to)) copyFileSync(f.file, to);
    const len = Math.min(f.dur - 0.01, c.len ? Math.max(c.len, 0.3) + (f.type === 'whoosh' ? 0.3 : 0.1) : f.dur);
    if (len < 0.05) continue;
    /* a riser or a reverse whoosh builds to its end: play its end, landing on the cue */
    const tail = f.type === 'riser' || /reverse|suckback/i.test(f.file);
    const from = tail ? Math.max(0, Math.floor((f.dur - len - 0.02) * 1000) / 1000) : 0;
    out.push({ from, src: `assets/sfx/${name}`, at: Math.max(0, Math.round((f.type === 'riser' ? c.t : c.t - 0.02) * 1000) / 1000), len: Math.floor(len * 1000) / 1000, volume: Math.round(Math.min(1, f.level * (c.g ?? 1)) * 100) / 100, type: f.type });
    last = c.t;
  }
  return out;
}

/** `opsgen sfx …`. @param {string[]} args */
export async function sfxCommand(args) {
  const [sub, type] = args;
  if (sub === 'index') {
    const items = buildIndex();
    const by = items.reduce((m, i) => { m[i.type] = (m[i.type] ?? 0) + 1; return m; }, /** @type {Record<string, number>} */ ({}));
    const src = items.reduce((m, i) => { m[i.src] = (m[i.src] ?? 0) + 1; return m; }, /** @type {Record<string, number>} */ ({}));
    return { code: 0, lines: [`${items.length} sounds indexed → ${indexFile()}`, `by type: ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`, `by source: ${Object.entries(src).map(([k, v]) => `${k} ${v}`).join(', ')}`] };
  }
  if (sub === 'list') return { code: 0, lines: index().filter((i) => !type || i.type === type).map((i) => `${i.type}\t${i.dur}s\t${i.src}\t${basename(i.file)}`) };
  if (sub === 'pick' && type) { const p = pick(type); return { code: p ? 0 : 1, lines: [p ? p.file : `nothing for "${type}"`] }; }
  return { code: 2, lines: ['opsgen sfx index | list [type] | pick <type>'] };
}
void extname;
