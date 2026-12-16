// @ts-check
/**
 * OpsGen's script engine, the parts that are code (docs/claude-editor/script-engine/ARCHITECTURE.md): where scripts,
 * the person's brand and the topic ledger live; the critic's measurable checks; the script's file format. The writing
 * itself is the agent's (Claude Code or Codex in script mode, with scriptwriter/RULES.md as its rulebook): it calls
 * these to stay new (the ledger) and to grade and fix its drafts (the critic).
 *
 *   ~/.opsgen/script/brand.md      who the person is, what they sell, to whom, in what voice and language
 *   ~/.opsgen/script/ledger.json   every topic, angle and hook used (with the date), and what it did
 *   <project or ~/.opsgen/script>/scripts/<date>-<slug>/script.json + script.md
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KNOWLEDGE = resolve(dirname(fileURLToPath(import.meta.url)), '../scriptwriter');
const opsgenHome = () => process.env.OPSGEN_HOME || join(homedir(), '.opsgen');
/** A brand's folder name: lowercase letters, digits and dashes. */
export const brandSlug = (/** @type {unknown} */ name) => String(name ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
/** The brand this process writes for (OPSGEN_BRAND, inherited by the agent's own `opsgen script …` calls), or '' (the personal workspace). */
export const currentBrand = () => brandSlug(process.env.OPSGEN_BRAND ?? '');
/** Where every brand workspace lives: ~/.opsgen/brands/<slug>/. */
export const brandsHome = () => join(opsgenHome(), 'brands');
/** The script workspace: the current brand's folder, else the personal one (~/.opsgen/script). */
export const scriptHome = () => (currentBrand() ? join(brandsHome(), currentBrand()) : join(opsgenHome(), 'script'));
/** The target length in seconds this process writes for (OPSGEN_LENGTH, 15–600), or null. */
export const targetLength = () => { const n = Number(process.env.OPSGEN_LENGTH); return process.env.OPSGEN_LENGTH && Number.isFinite(n) && n >= 15 && n <= 600 ? Math.round(n) : null; };

/** @typedef {{ slug: string, name: string, url?: string, about?: string, product?: string, voice?: string, privacy?: 'public' | 'ask' | 'private' }} BrandProfile */
/** Every brand workspace, with its profile. @returns {BrandProfile[]} */
export function listBrands() {
  const root = brandsHome();
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((d) => existsSync(join(root, d, 'profile.json'))).map((d) => {
    try { return { slug: d, ...JSON.parse(readFileSync(join(root, d, 'profile.json'), 'utf8')) }; } catch { return { slug: d, name: d }; }
  }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
/** Make (or update) a brand workspace: profile.json, a brand.md to edit, the folders. @param {Partial<BrandProfile> & { name: string, brandMd?: string }} p */
export function ensureBrand(p) {
  const slug = brandSlug(p.slug || p.name);
  if (!slug) throw new Error('a brand needs a name');
  const dir = join(brandsHome(), slug);
  for (const d of ['research', 'scripts', 'assets', 'runs', '.film']) mkdirSync(join(dir, d), { recursive: true });
  const pf = join(dir, 'profile.json');
  let was = {};
  try { was = JSON.parse(readFileSync(pf, 'utf8')); } catch { /* new */ }
  const { brandMd, slug: _s, ...rest } = p;
  const profile = /** @type {BrandProfile} */ ({ privacy: 'ask', ...was, ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v != null && v !== '')) });
  writeFileSync(pf, JSON.stringify(profile, null, 1));
  const bm = join(dir, 'brand.md');
  if (!existsSync(bm)) {
    const site = profile.url ? `\n\nWebsite: ${profile.url} (read it with \`opsgen research --read ${profile.url}\` and fill this file in)\n` : '';
    writeFileSync(bm, brandMd ?? readFileSync(join(KNOWLEDGE, 'brand.template.md'), 'utf8').replace(/^# .*$/m, `# Brand: ${profile.name} (edit me: ${bm})`) + site);
  }
  return { slug, dir, profile };
}
export const brandFile = () => join(scriptHome(), 'brand.md');
export const ledgerFile = () => join(scriptHome(), 'ledger.json');

/** The brand, as the person wrote it; a first one (to edit) when there is none. */
export function readBrand() {
  if (!existsSync(brandFile())) {
    mkdirSync(scriptHome(), { recursive: true });
    writeFileSync(brandFile(), readFileSync(join(KNOWLEDGE, 'brand.template.md'), 'utf8'));
  }
  return readFileSync(brandFile(), 'utf8');
}

/* ── the ledger: never the same topic twice (not within a cool-down), every angle and hook remembered ── */
/** @typedef {{ id: string, at: string, topic: string, angle?: string, side?: string, hook?: string, hookType?: string, dir?: string, views?: number, notes?: string }} Entry */
/** @returns {{ entries: Entry[] }} */
export function readLedger() {
  try { const d = JSON.parse(readFileSync(ledgerFile(), 'utf8')); return { entries: Array.isArray(d.entries) ? d.entries : [] }; } catch { return { entries: [] }; }
}
function writeLedger(/** @type {{ entries: Entry[] }} */ l) { mkdirSync(scriptHome(), { recursive: true }); writeFileSync(ledgerFile(), JSON.stringify(l, null, 1)); }

const STOP = new Set('a an the of to in on for and or but is are was be it this that with my your you i we our how why what when who not no do does did vs ka ki ke ko se hai hain ye yeh wo woh aur ya par me mein kya kyu kyun kaise'.split(' '));
/** The words a topic is about (lowercase, no small words, singular-ish). */
export const topicWords = (/** @type {string} */ s) => new Set(String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1')));
/** How alike two topics are, 0…1 (shared words over all words). */
export function likeness(/** @type {string} */ a, /** @type {string} */ b) {
  const x = topicWords(a), y = topicWords(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

/**
 * Whether a topic is new enough: nothing in the ledger within `days` alike past `bar`. The closest entry says why not.
 * @param {string} topic @param {{ days?: number, bar?: number, now?: number }} [o]
 */
export function isFresh(topic, { days = 120, bar = 0.5, now = Date.now() } = {}) {
  let close = null, best = 0;
  for (const e of readLedger().entries) {
    if (now - Date.parse(e.at) > days * 864e5) continue;
    const k = Math.max(likeness(topic, e.topic), e.angle ? likeness(topic, `${e.topic} ${e.angle}`) : 0);
    if (k > best) { best = k; close = e; }
  }
  return { fresh: best < bar, likeness: Math.round(best * 100) / 100, closest: close };
}

/** Put a script in the ledger. @param {Omit<Entry, 'id' | 'at'> & { at?: string }} e */
export function remember(e) {
  const l = readLedger();
  const entry = { id: `s${Date.now().toString(36)}`, at: e.at ?? new Date().toISOString(), ...e };
  l.entries.push(entry);
  writeLedger(l);
  return entry;
}

/** Note how a script did (views, what people said): the next ideas lean on what worked. */
export function noteResult(/** @type {string} */ id, /** @type {{ views?: number, notes?: string }} */ r) {
  const l = readLedger();
  const e = l.entries.find((x) => x.id === id || x.dir?.endsWith(id));
  if (!e) return null;
  Object.assign(e, r);
  writeLedger(l);
  return e;
}

/* ── the critic's measurable half ── */
/** @typedef {{ t?: number, say: string, onScreen?: string, visual?: string, purpose?: string }} Beat */
/** @typedef {{ topic?: string, angle?: string, side?: string, language?: string, hook?: { line: string, type?: string }, beats: Beat[], cta?: string, sources?: string[], targetSec?: number, stance?: string, style?: string, format?: string, performance?: string }} Script */

const SLOP = () => /** @type {{ phrases: string[], openers: string[], promo: string[], hindi: string[], hedges: string[] }} */ (JSON.parse(readFileSync(join(KNOWLEDGE, 'slop.json'), 'utf8')));
const words = (/** @type {string} */ s) => String(s).trim().split(/\s+/).filter(Boolean);
const sentences = (/** @type {string} */ s) => String(s).split(/(?<=[.!?।])\s+|\n+/).map((x) => x.trim()).filter(Boolean);

/**
 * What can be measured in a script, and what to fix: each issue names the line. Score 0–100 (the agent revises below
 * `bar`, 80). Words per second: short-form speech runs ~2.6 (English) / ~2.8 (Hinglish).
 * With a target length (o.target, the script's targetSec, or OPSGEN_LENGTH) the script must land within ±10% of it;
 * past 75 s it must also re-hook every ~25 s, take one hard stance and list its sources.
 * @param {Script} s @param {{ maxSec?: number, bar?: number, target?: number | null }} [o]
 */
export function check(s, { maxSec: max, bar = 80, target } = {}) {
  const goal = target ?? (Number(s.targetSec) > 0 ? Number(s.targetSec) : null) ?? targetLength();
  const maxSec = max ?? (goal ? Math.round(goal * 1.1) : 75);
  const minSec = goal ? Math.round(goal * 0.9) : 0;
  /** @type {{ level: 'fix' | 'warn', where: string, what: string }[]} */
  const issues = [];
  const slop = SLOP();
  const beats = Array.isArray(s.beats) ? s.beats : [];
  const said = beats.map((b) => String(b.say ?? '')).join(' ');
  const all = `${s.hook?.line ?? ''} ${said}`.trim();
  const n = words(all).length;
  const hinglish = /hinglish|hindi/i.test(String(s.language ?? ''));
  const wps = hinglish ? 2.8 : 2.6;
  const sec = Math.round((n / wps) * 10) / 10;
  const low = (/** @type {string} */ x) => x.toLowerCase();

  /* the hook: said in the first two seconds, no greeting, no throat-clearing */
  const hook = String(s.hook?.line ?? beats[0]?.say ?? '').trim();
  if (!hook) issues.push({ level: 'fix', where: 'hook', what: 'no hook line' });
  else {
    const hw = words(hook).length;
    if (hw > 16) issues.push({ level: 'fix', where: 'hook', what: `${hw} words: a hook is said in ~2 s (≤ 14 words)` });
    for (const o of slop.openers) if (low(hook).startsWith(o)) issues.push({ level: 'fix', where: 'hook', what: `opens with "${o}": start on the tension, not a greeting or a setup` });
  }
  /* AI and ad phrases, anywhere */
  for (const p of slop.phrases) {
    const at = beats.findIndex((b) => low(String(b.say ?? '')).includes(p));
    if (at >= 0 || low(hook).includes(p)) issues.push({ level: 'fix', where: at >= 0 ? `beat ${at + 1}` : 'hook', what: `"${p}" sounds written by a machine or an ad: say it the way you'd say it to a friend` });
  }
  /* hedges: say it with certainty or don't say it */
  const hedged = (slop.hedges ?? []).filter((h) => new RegExp(`\\b${h.replace(/[^a-z ]/gi, '')}\\b`, 'i').test(all));
  if (hedged.length) issues.push({ level: 'warn', where: 'body', what: `hedges (${hedged.join(', ')}): say it with certainty, or cut it` });
  /* promotion: one CTA, at the end, not a pitch */
  const promoHits = slop.promo.filter((p) => low(said).includes(p));
  if (promoHits.length > 1) issues.push({ level: 'fix', where: 'body', what: `sounds like an ad (${promoHits.slice(0, 3).join(', ')}): give value; one line of CTA at the end` });
  const early = beats.slice(0, Math.max(1, Math.floor(beats.length * 0.7))).map((b) => low(String(b.say ?? ''))).join(' ');
  if (slop.promo.some((p) => early.includes(p))) issues.push({ level: 'warn', where: 'body', what: 'a sales line before the payoff: move it to the end' });
  /* rhythm: short lines, some variety, nothing a speaker runs out of breath on */
  const sl = sentences(all).map((x) => words(x).length);
  const long = sl.filter((x) => x > 24).length;
  if (long) issues.push({ level: 'fix', where: 'body', what: `${long} sentence(s) over 24 words: split them (spoken, not written)` });
  if (sl.length >= 5) {
    const mean = sl.reduce((a, b) => a + b, 0) / sl.length;
    const sd = Math.sqrt(sl.reduce((a, b) => a + (b - mean) ** 2, 0) / sl.length);
    if (sd < 2.2) issues.push({ level: 'warn', where: 'body', what: 'every sentence is the same length: mix short punches with longer lines' });
  }
  /* pace: a turn (but / lekin / here's the catch) or a new beat at least every ~10 s */
  const turns = beats.filter((b) => /rehook|turn|twist|reveal|payoff/i.test(String(b.purpose ?? '')) || /\b(but|however|except|lekin|par|magar|here'?s the (thing|catch|twist))\b/i.test(String(b.say ?? ''))).length;
  if (sec > 20 && turns < Math.floor(sec / 12)) issues.push({ level: 'warn', where: 'body', what: `${turns} turn(s) in ~${sec} s: add a rehook (a "but", a reveal, a new question) every ~10 s` });
  if (sec > maxSec) issues.push({ level: 'fix', where: 'length', what: `~${sec} s spoken: cut to ≤ ${maxSec} s` });
  if (minSec && sec < minSec) issues.push({ level: 'fix', where: 'length', what: `~${sec} s spoken: the target is ${goal} s, write to ≥ ${minSec} s (more proof, a story, a second turn; no filler)` });
  if (goal && goal > 75) {
    const rehooks = beats.filter((b) => /rehook|turn|twist|reveal/i.test(String(b.purpose ?? ''))).length;
    const need = Math.floor(goal / 25);
    if (rehooks < need) issues.push({ level: 'fix', where: 'body', what: `${rehooks} rehook/turn beat(s) for a ${goal} s script: mark at least ${need} (one every ~25 s) with purpose "rehook" or "turn"` });
    if (!String(s.stance ?? s.side ?? '').trim()) issues.push({ level: 'fix', where: 'angle', what: 'no stance: a long script needs one hard, contrarian claim argued all the way ("stance")' });
    if (!(s.sources?.length)) issues.push({ level: 'fix', where: 'claims', what: 'no sources: a long script is researched; list the links you used' });
  }
  /* flow (RULES 4b): short spoken units, chained, with punches, a callback and a performance */
  if (sl.length >= 6) {
    const mean = sl.reduce((x, y) => x + y, 0) / sl.length;
    if (mean > 12) issues.push({ level: 'fix', where: 'rhythm', what: `sentences average ${mean.toFixed(1)} words: speak in units of 2–9 words (split at every comma that is a breath)` });
    const punches = sl.filter((x) => x <= 5).length / sl.length;
    if (punches < 0.2) issues.push({ level: 'warn', where: 'rhythm', what: `only ${Math.round(punches * 100)}% punch lines (≤ 5 words): land the turns and reveals in 2–5 words` });
    const firsts = sentences(all).map((x) => low(words(x)[0] ?? ''));
    let same = 0; for (let i = 1; i < firsts.length; i++) if (firsts[i] && firsts[i] === firsts[i - 1] && !/^(no|na|not|nahi)$/.test(firsts[i])) same++;
    if (same >= 2) issues.push({ level: 'warn', where: 'rhythm', what: `${same} pairs of lines start with the same word: chain them (but / so / and then / lekin / isliye)` });
    const chained = sentences(all).filter((x) => /^(but|so|and then|then|that'?s why|here'?s|lekin|par|isliye|toh|aur phir|phir|matlab|because|kyunki|wait|now|ab)\b/i.test(x.trim())).length;
    if (chained < Math.max(2, Math.floor(sl.length / 6))) issues.push({ level: 'warn', where: 'flow', what: `${chained} chained line(s): join lines with but / so / and then / that's why so each one answers the last` });
  }
  if (sec > 20) {
    const hk = new Set(words(low(hook)).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => w.length > 3));
    const tail = words(low(`${beats.at(-1)?.say ?? ''} ${s.cta ?? ''}`)).map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''));
    if (hk.size && !tail.some((w) => hk.has(w))) issues.push({ level: 'warn', where: 'flow', what: 'no callback: let the last line pick up a word or picture from the hook so the reel loops' });
  }
  {
    const perf = String(s.performance ?? '');
    const tags = perf.match(/\[[^\]]{2,30}\]/g) ?? [];
    if (!perf.trim()) issues.push({ level: 'fix', where: 'performance', what: 'no "performance": write the spoken text with v3 audio tags ([curious], [sarcastic], [short pause]…) so the voice acts it' });
    else {
      if (tags.length < Math.max(3, Math.floor(sec / 12))) issues.push({ level: 'warn', where: 'performance', what: `${tags.length} audio tag(s) for ~${sec} s: one per 1–3 lines, a new emotion at every turn` });
      if (new Set(tags.map((t) => t.toLowerCase())).size < 3) issues.push({ level: 'warn', where: 'performance', what: 'one emotion all the way: change it at every turn (curious → sarcastic → serious → confident → warm)' });
      const pw = words(perf.replace(/\[[^\]]*\]/g, ' ')).length;
      const nn = n + words(String(s.cta ?? '')).length;
      if (nn && Math.abs(pw - nn) / nn > 0.15) issues.push({ level: 'fix', where: 'performance', what: `performance has ${pw} words, the script ${nn}: it must be the same words, only tagged` });
    }
  }
  if (beats.length && beats.every((b) => !b.onScreen)) issues.push({ level: 'warn', where: 'visuals', what: 'no on-screen text: give the key beats a few words on screen' });
  /* claims: a number needs a source */
  if (/\d+\s?(%|percent|x\b|lakh|crore|k\b|million)/i.test(all) && !(s.sources?.length)) issues.push({ level: 'fix', where: 'claims', what: 'numbers without a source: add the research link that backs them, or drop the number' });
  /* language: Hinglish is a mix, not English with one Hindi word */
  if (hinglish) {
    const hw = words(low(all)).filter((w) => slop.hindi.includes(w.replace(/[^\p{L}]/gu, ''))).length;
    const ratio = n ? hw / n : 0;
    if (ratio < 0.12) issues.push({ level: 'warn', where: 'language', what: `reads as English (${Math.round(ratio * 100)}% Hindi words): speak Hinglish the way people do` });
  }
  if (!s.side && !s.angle && !s.stance) issues.push({ level: 'warn', where: 'angle', what: 'no side taken: say what you believe and why' });
  const score = Math.max(0, 100 - issues.reduce((a, i) => a + (i.level === 'fix' ? 12 : 5), 0));
  return { score, pass: score >= bar, seconds: sec, words: n, issues };
}

/** A script as Markdown: the teleprompter, with what is on screen and the sources. @param {Script} s */
export function scriptMd(s) {
  const lines = [`# ${s.topic ?? 'Script'}`, '', `**Angle:** ${s.angle ?? '—'}  ·  **Side:** ${s.side ?? '—'}  ·  **Language:** ${s.language ?? 'en'}${s.targetSec ? `  ·  **Target:** ${s.targetSec} s` : ''}`, '',
    ...(s.stance ? [`**Stance:** ${s.stance}`, ''] : []), ...(s.style ? [`**Style:** ${s.style}`, ''] : []),
    `> **Hook (${s.hook?.type ?? 'hook'}):** ${s.hook?.line ?? ''}`, ''];
  (s.beats ?? []).forEach((b, i) => {
    lines.push(`**${i + 1}.** ${b.say}`);
    if (b.onScreen) lines.push(`   _on screen:_ ${b.onScreen}`);
    if (b.visual) lines.push(`   _visual:_ ${b.visual}`);
    lines.push('');
  });
  if (s.cta) lines.push(`**CTA:** ${s.cta}`, '');
  if (s.sources?.length) lines.push('**Sources:**', ...s.sources.map((u) => `- ${u}`), '');
  return lines.join('\n');
}

/** Where a new script goes: <root>/scripts/<yyyy-mm-dd>-<slug>/. */
export function scriptDir(/** @type {string} */ root, /** @type {string} */ topic, now = new Date()) {
  const slug = String(topic).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().split(/\s+/).slice(0, 7).join('-') || 'script';
  return join(root, 'scripts', `${now.toISOString().slice(0, 10)}-${slug}`);
}

/* ── script mode: what the agent is told, and the `opsgen script` command ── */
const read = (/** @type {string} */ f) => readFileSync(join(KNOWLEDGE, f), 'utf8');

/** How a script is made, step by step, with the agent's hands (both engines: shell `opsgen …` or the opsgen tools). */
export const WORKFLOW = `## How you work (script mode)
You are OpsGen's script writer. Your folder is the person's script workspace: research/ (what you found), scripts/
(what you wrote), brand.md (who they are). Hands: \`opsgen research --pains "<audience>"\` (their problems in their own
words), \`opsgen research "<topic>"\` (what is working on six platforms now), \`opsgen research --read <link>\` (one post or
page), \`opsgen script fresh "<topic>"\` (is it new against everything written before), \`opsgen script check <file>\` (the
critic), \`opsgen script save <file>\` (keep it: teleprompter + ledger). RULEBOOK.md (in the rules folder) has depth on any rule.
For a new script, unless the person asked for something narrower:
1. Research first: pains of the audience in brand.md (reuse a research/ file under 7 days old), then trends on the
   topic area. Read what you saved. Note 3–5 pains in their exact words and 2–3 things working now.
2. Ideas: write 8–10 candidate ideas (topic + angle + the side you take), each with a shock score (0–100) and the pain
   it hits. Drop any that \`opsgen script fresh\` says is not fresh. Pick the strongest; say why in one line.
3. Hooks: 8 options from different archetypes; grade on the four S's + contrast; keep one (and its on-screen text and
   first visual).
4. Write the script as JSON at scripts/<yyyy-mm-dd>-<slug>/script.json:
   {"topic","angle","side","audience","emotion","language":"hinglish"|"en","hook":{"line","type","onScreen","visual"},
    "beats":[{"say","onScreen","visual","purpose":"lock-in|context|turn|reveal|rehook|payoff|cta"}],"cta","sources":[links],
    "performance":"the same words with v3 audio tags: [curious] Wait… [short pause] [sarcastic] …"}
   Every claim or number has its link in "sources". Write in short spoken units chained by but/so/and then (RULES 4b),
   and the performance so the voice acts it. {{LENGTH}}
5. \`opsgen script check\` it; fix every "fix" line; re-check until it scores ≥ 80 (at most 3 rounds).
6. \`opsgen script save\` it. Then reply with: the idea and why it wins (1–2 lines), the script as it will be spoken,
   the score, and the 3 runner-up hooks. Briefly; in the person's language.
When the person only wants to talk (ideas, a hook, feedback on their own script), do just that, with the same rules.`;

/** Everything the script agent is told before the person's first word: the rules, the person's brand, the workflow. */
export function scriptSystem() {
  const goal = targetLength();
  const long = goal && goal > 75 ? ` Long form: ALWAYS research first (step 1 is not optional), take ONE hard contrarian stance and argue it to the end ("stance": the claim in one line), a rehook or turn beat every ~25 s, a story or a proof in every third beat. Also research the motion-graphics style trending in this niche now (\`opsgen research "<niche> motion graphics edit style"\`) and put a one-line style brief in "style".` : '';
  const length = goal ? `Target length: ${goal} s spoken (±10%; about ${Math.round(goal * 2.6)} words); put "targetSec": ${goal} in the JSON.${long}` : '30–75 s spoken.';
  const brand = currentBrand();
  return `${read('RULES.md')}\n\n---\n\n# The ${brand ? `brand "${brand}"` : 'person'} (brand.md)\n\n${readBrand()}\n\n---\n\n${WORKFLOW.replace('{{LENGTH}}', length)}\n\nRules folder: ${KNOWLEDGE}`;
}

/** `opsgen script <fresh|check|save|ledger|brand|rules>` (write, daily and video run an agent: see studio). @param {string[]} args */
export function scriptCommand(args) {
  const [sub, ...rest] = args;
  const text = rest.filter((a) => !a.startsWith('--')).join(' ').trim();
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const load = (/** @type {string} */ f) => { try { return /** @type {Script} */ (JSON.parse(readFileSync(resolve(f), 'utf8'))); } catch (e) { throw new Error(`${f}: not a script (${/** @type {Error} */ (e).message})`); } };
  if (sub === 'fresh') {
    if (!text) return { code: 2, lines: ['opsgen script fresh "<topic and angle>"'] };
    const f = isFresh(text);
    return { code: 0, lines: [f.fresh ? `fresh (closest: ${f.likeness}${f.closest ? `, "${f.closest.topic}" on ${f.closest.at.slice(0, 10)}` : ''})` : `NOT fresh: ${f.likeness} like "${f.closest?.topic}" (${f.closest?.at.slice(0, 10)}): take another topic or a clearly different angle`] };
  }
  if (sub === 'check') {
    if (!text) return { code: 2, lines: ['opsgen script check <script.json>'] };
    const r = check(load(text));
    return { code: r.pass ? 0 : 1, lines: [`score ${r.score}/100 · ~${r.seconds} s · ${r.words} words · ${r.pass ? 'passes' : 'revise'}`, ...r.issues.map((i) => `  ${i.level} · ${i.where}: ${i.what}`)] };
  }
  if (sub === 'save') {
    if (!text) return { code: 2, lines: ['opsgen script save <script.json>'] };
    const file = resolve(text), s = load(file), r = check(s);
    writeFileSync(join(dirname(file), 'script.md'), `${scriptMd(s)}\n---\nscore ${r.score}/100 · ~${r.seconds} s\n`);
    const e = remember({ topic: String(s.topic ?? ''), angle: s.angle, side: s.side, hook: s.hook?.line, hookType: s.hook?.type, dir: dirname(file) });
    return { code: 0, lines: [`saved ${e.id}: ${join(dirname(file), 'script.md')} (score ${r.score}, ~${r.seconds} s)`] };
  }
  if (sub === 'ledger') {
    const id = opt('note');
    if (id) { const e = noteResult(id, { ...(opt('views') ? { views: Number(opt('views')) } : {}), ...(opt('notes') ? { notes: opt('notes') } : {}) }); return e ? { code: 0, lines: [`noted ${e.id}`] } : { code: 1, lines: [`no script ${id}`] }; }
    const all = readLedger().entries.slice(-20).reverse();
    return { code: 0, lines: all.length ? all.map((e) => `${e.id} ${e.at.slice(0, 10)} ${e.topic}${e.side ? ` — ${e.side}` : ''}${e.views != null ? ` · ${e.views} views` : ''}`) : ['no scripts yet'] };
  }
  if (sub === 'brand') { readBrand(); return { code: 0, lines: [`brand: ${brandFile()} (edit it: who you are, who you talk to, your voice, your sides)`] }; }
  if (sub === 'brands') {
    const add = opt('add');
    if (add) { const b = ensureBrand({ name: add, url: opt('url'), about: opt('about') }); return { code: 0, lines: [`brand ${b.slug}: ${b.dir} (edit brand.md)`] }; }
    const all = listBrands();
    return { code: 0, lines: all.length ? all.map((b) => `${b.slug}\t${b.name}${b.url ? `\t${b.url}` : ''}`) : ['no brands yet: opsgen script brands --add "<name>" [--url <site>]'] };
  }
  if (sub === 'rules') return { code: 0, lines: [join(KNOWLEDGE, 'RULES.md'), join(KNOWLEDGE, 'RULEBOOK.md')] };
  return { code: 2, lines: ['opsgen script fresh|check|save|ledger|brand|brands|rules · write "<brief>" · daily · video <dir>  (any: --brand <slug> --length <seconds>)'] };
}
