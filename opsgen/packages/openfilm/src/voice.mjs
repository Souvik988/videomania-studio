// @ts-check
/**
 * The person's own voice through ElevenLabs (their key, in ~/.opsgen/providers.json or ELEVENLABS_API_KEY):
 *
 *   opsgen voice quota                         characters used / left this month, can it clone
 *   opsgen voice clone <audio…> [--name N]     an instant voice clone from the person's recordings → ~/.opsgen/voice.json
 *   opsgen voice say <script dir|script.json>  the script spoken in that voice → voice.mp3 + words.json beside it
 *        [--voice <id>] [--model <id>] [--dry]  --dry: only the character count against what is left
 *
 * Only ever clone a voice from recordings the person gave for that purpose (their own voice).
 */
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

const API = process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io';
const home = () => process.env.OPSGEN_HOME || join(homedir(), '.opsgen');
export const voiceFile = () => join(home(), 'voice.json');
export const DEFAULT_MODEL = process.env.OPSGEN_TTS_MODEL || 'eleven_v3';

/**
 * How the voice performs. v3 reads [audio tags] in the text ([excited], [sarcastic], [whispers], [laughs], [sighs],
 * [curious], [serious], [short pause]…) and its stability is a mode: 0 creative (most emotion), 0.5 natural, 1 robust.
 * v2 has no tags, so its settings lean expressive instead.
 */
export const DELIVERY = {
  v3: { creative: { stability: 0.0, similarity_boost: 0.8 }, natural: { stability: 0.5, similarity_boost: 0.8 }, robust: { stability: 1.0, similarity_boost: 0.8 } },
  v2: { stability: 0.32, similarity_boost: 0.85, style: 0.55, use_speaker_boost: true },
};

/** Text without [audio tags] (what the captions show). @param {string} t */
export const untagged = (t) => String(t).replace(/\[[^\]]{1,40}\]\s*/g, '').replace(/\s{2,}/g, ' ').trim();

/** The ElevenLabs key: the environment's, else the one kept in providers.json. Never printed. */
export function elevenKey() {
  const env = process.env.ELEVENLABS_API_KEY?.trim();
  if (env) return env;
  try { const k = JSON.parse(readFileSync(join(home(), 'providers.json'), 'utf8'))?.keys?.elevenlabs; if (k) return String(k); } catch { /* none */ }
  throw new Error('no ElevenLabs key: run `npx @elevenlabs/cli onboard init` or paste the key in Studio → Providers');
}

/** The saved voice ({ id, name, at }), or null. */
export function savedVoice() { try { return JSON.parse(readFileSync(voiceFile(), 'utf8')); } catch { return null; } }

/** @param {string} path @param {RequestInit} [init] */
async function call(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { 'xi-api-key': elevenKey(), ...(init.headers ?? {}) } });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    let msg = body; try { const j = JSON.parse(body); msg = j.detail?.message ?? j.detail?.status ?? JSON.stringify(j.detail ?? j); } catch { /* text */ }
    throw new Error(`ElevenLabs ${res.status}: ${String(msg).slice(0, 300)}`);
  }
  return res;
}

/** Characters used and left this month. */
export async function quota() {
  const s = await (await call('/v1/user/subscription')).json();
  return { tier: s.tier, used: s.character_count, limit: s.character_limit, left: s.character_limit - s.character_count, clone: !!s.can_use_instant_voice_cloning, resets: s.next_character_count_reset_unix ? new Date(s.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : null };
}

/** An instant clone from the person's recordings. @param {string[]} files @param {string} name */
export async function clone(files, name) {
  const form = new FormData();
  form.append('name', name);
  form.append('description', 'The person\'s own voice, cloned by OpsGen from their recordings');
  form.append('remove_background_noise', 'true');
  for (const f of files) {
    const p = resolve(f);
    if (!existsSync(p)) throw new Error(`${f}: no such file`);
    if (statSync(p).size > 11e6) throw new Error(`${f}: over 11 MB, trim it`);
    form.append('files', new Blob([readFileSync(p)]), basename(p));
  }
  const j = await (await call('/v1/voices/add', { method: 'POST', body: form })).json();
  const v = { id: j.voice_id, name, at: new Date().toISOString(), from: files.map((f) => basename(f)) };
  writeFileSync(voiceFile(), JSON.stringify(v, null, 1));
  return v;
}

/** The words a script says, in order: the "tts" field when the writer gave one (e.g. Devanagari), else hook + beats + CTA. @param {any} s */
export function spokenText(s, tagged = true) {
  if (tagged && typeof s.performance === 'string' && s.performance.trim()) return s.performance.trim();
  if (typeof s.tts === 'string' && s.tts.trim()) return s.tts.trim();
  return [s.hook?.line, ...(s.beats ?? []).map((/** @type {any} */ b) => b.say), s.cta].filter((x) => x && String(x).trim()).map((x) => String(x).trim()).join('\n');
}

/** Words with times from ElevenLabs' character alignment. @param {any} a */
export function wordsFrom(a) {
  const ch = a?.characters ?? [], st = a?.character_start_times_seconds ?? [], en = a?.character_end_times_seconds ?? [];
  /** @type {{ w: string, s: number, e: number }[]} */
  const out = [];
  let cur = '', s0 = 0, e0 = 0;
  for (let i = 0; i < ch.length; i++) {
    if (/\s/.test(ch[i])) { if (cur) out.push({ w: cur, s: s0, e: e0 }); cur = ''; continue; }
    if (!cur) s0 = st[i] ?? e0;
    cur += ch[i]; e0 = en[i] ?? s0;
  }
  if (cur) out.push({ w: cur, s: s0, e: e0 });
  /* v3 audio tags ride in the alignment: drop them (and what is left of a split tag) from the caption words */
  let inTag = false;
  const clean = [];
  for (const w of out) {
    let t = w.w;
    if (inTag) { const k = t.indexOf(']'); if (k < 0) continue; t = t.slice(k + 1); inTag = false; }
    t = t.replace(/\[[^\]]*\]/g, '');
    const open = t.indexOf('[');
    if (open >= 0) { inTag = true; t = t.slice(0, open); }
    if (t.trim()) clean.push({ ...w, w: t.trim() });
  }
  return clean.map((w) => ({ w: w.w, s: Math.round(w.s * 1000) / 1000, e: Math.round(w.e * 1000) / 1000 }));
}

/** The script spoken in the voice: voice.mp3 + words.json beside the script. @param {string} target @param {{ voice?: string, model?: string, dry?: boolean, mode?: 'creative' | 'natural' | 'robust' }} o */
export async function say(target, o = {}) {
  const file = target.endsWith('.json') ? resolve(target) : join(resolve(target), 'script.json');
  const s = JSON.parse(readFileSync(file, 'utf8'));
  const text = spokenText(s);
  const q = await quota();
  const need = text.length;
  if (o.dry) return { dry: true, chars: need, left: q.left, dir: dirname(file) };
  if (need > q.left) throw new Error(`the script needs ${need} characters; ${q.left} are left this month (resets ${q.resets})`);
  const voice = o.voice ?? savedVoice()?.id;
  if (!voice) throw new Error('no voice yet: opsgen voice clone <your recording> --name "<name>" (or --voice <id>)');
  const model = o.model ?? DEFAULT_MODEL;
  const v3 = /v3/.test(model);
  const settings = v3 ? DELIVERY.v3[o.mode ?? /** @type {any} */ (process.env.OPSGEN_TTS_MODE) ?? 'creative'] ?? DELIVERY.v3.creative : DELIVERY.v2;
  const j = await (await call(`/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: v3 ? text : untagged(text), model_id: model, voice_settings: settings }),
  })).json();
  if (typeof j.audio_base64 !== 'string') throw new Error('ElevenLabs answered without audio');
  const dir = dirname(file);
  const bytes = Buffer.from(j.audio_base64, 'base64');
  writeFileSync(join(dir, 'voice.raw.mp3'), bytes);
  polish(join(dir, 'voice.raw.mp3'), join(dir, 'voice.mp3'));
  const words = wordsFrom(j.alignment ?? j.normalized_alignment);
  const dur = Math.round((bytes.length * 8 / 128000) * 100) / 100;
  writeFileSync(join(dir, 'words.json'), JSON.stringify({ voice, model, dur, words }, null, 1));
  return { dir, chars: need, left: q.left - need, dur, words: words.length, voice, model };
}

/**
 * A broadcast voice chain, the way a reel editor treats a VO: rumble out, mud down, presence and air up, de-ess,
 * gentle compression, a limiter. Same timing as the raw take (no time effects), so words.json still lines up.
 * @param {string} src @param {string} out
 */
export function polish(src, out) {
  const chain = 'highpass=f=75,equalizer=f=250:t=q:w=1.1:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=2.5,equalizer=f=9500:t=q:w=0.9:g=1.8,'
    + 'deesser=i=0.35,acompressor=threshold=0.09:ratio=3.2:attack=6:release=120:makeup=1.6,alimiter=limit=0.93';
  try { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', chain, '-ar', '44100', '-b:a', '192k', out], { stdio: 'ignore' }); }
  catch { copyFileSync(src, out); }
}

/** `opsgen voice …`. @param {string[]} args */
export async function voiceCommand(args) {
  const [sub, ...rest] = args;
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const plain = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--') && rest[i - 1] !== '--dry'));
  if (sub === 'quota') {
    const q = await quota();
    const v = savedVoice();
    return { code: 0, lines: [`ElevenLabs ${q.tier}: ${q.used.toLocaleString()} / ${q.limit.toLocaleString()} characters used, ${q.left.toLocaleString()} left (resets ${q.resets}) · cloning ${q.clone ? 'allowed' : 'not on this plan'}`, v ? `voice: ${v.name} (${v.id})` : 'voice: none yet (opsgen voice clone <recording>)'] };
  }
  if (sub === 'clone') {
    if (!plain.length) return { code: 2, lines: ['opsgen voice clone <your recording(s): 1–3 min of clean speech> [--name "<name>"]'] };
    const v = await clone(plain, opt('name') ?? 'My voice');
    return { code: 0, lines: [`cloned "${v.name}": ${v.id} (saved in ${voiceFile()})`] };
  }
  if (sub === 'say') {
    if (!plain[0]) return { code: 2, lines: ['opsgen voice say <script folder | script.json> [--voice <id>] [--model <id>] [--mode creative|natural|robust] [--dry]'] };
    const r = await say(plain[0], { voice: opt('voice'), model: opt('model'), dry: rest.includes('--dry'), mode: /** @type {any} */ (opt('mode')) });
    if ('dry' in r) return { code: 0, lines: [`${r.chars} characters; ${r.left} left this month`] };
    return { code: 0, lines: [`voice.mp3 (${r.dur} s, ${r.words} words) + words.json in ${r.dir} · ${r.chars} characters used, ${r.left} left`] };
  }
  return { code: 2, lines: ['opsgen voice quota | clone <audio…> [--name N] | say <script> [--voice id] [--model id] [--dry]'] };
}
