// @ts-check
/**
 * The person's own mascot as the film's narrator (~/.opsgen/mascot/<name>/poses.json + one PNG a pose): every line
 * acted with the pose that says what the line says, a bounce on every spoken word, a quick pixel re-form between
 * poses. The result is one self-contained HTML clip (transparent, on top of the picture), timed with CSS only, so
 * Studio seeks and renders it frame-exact like any other clip.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const mascotHome = (/** @type {string} */ name = 'souvik') => join(process.env.OPSGEN_HOME || join(homedir(), '.opsgen'), 'mascot', name);

/** The acting table: what a line is about → the pose (first match wins). Hinglish and English. */
export const ACTING = /** @type {[RegExp, string][]} */ ([
  [/\b(galat|wrong|truth|reality|honestly|seedhi baat|main (bolta|kehta))\b/i, 'confident'],
  [/\b(solution|introducing|presenting|tarika|here'?s how|aapke liye)\b/i, 'present'],
  [/\b(shock|unbelievable|kya\?!|seriously|crazy|pagal|wow|sach mein)\b|!\?/i, 'surprised'],
  [/\b(myth|everyone (says|thinks)|sab (bolte|kehte)|log (bolte|kehte)|confus|pata nahi|why not|kyun nahi)\b/i, 'shrug'],
  [/\b(think|socho|soch|wonder|question|sawal|kya farak|difference|kaise)\b/i, 'think'],
  [/\b(build|built|banaya|bana(ta|ti|ke)|code|coding|ship|fix|deploy|likh(a|ta)|app|website)\b/i, 'sit_code'],
  [/\b(prompt|agent|ai|claude|codex|automat|type|typing)\b/i, 'holo_type'],
  [/\b(file|doc|report|data|research|proof|study|stat|%|percent)\b/i, 'hold_doc'],
  [/\b(this|yeh|ye|dekho|look|here|yahan|top|number one|first)\b/i, 'point'],
  [/\b(win|won|jeet|better|level up|growth|badh|double|10x|success)\b/i, 'cheer'],
  [/\b(you can|aap bhi|tum bhi|comment|follow|try|karo|batayiye|link)\b/i, 'thumbs'],
  [/\b(hi|hello|bye|no,? not|nahi nahi|stop)\b/i, 'wave'],
  [/\b(fast|speed|jaldi|run|race|chase|bhaag)\b/i, 'run'],
  [/\b(let'?s go|chalo|journey|travel|launch|fly|udd)\b/i, 'fly'],
]);

/** The pose for a line: the acting table, else talking. @param {string} text @param {Set<string>} have */
export function poseFor(text, have) {
  for (const [re, pose] of ACTING) if (re.test(text) && have.has(pose)) return pose;
  return have.has('talk') ? 'talk' : [...have][0];
}

/**
 * Acts over the film: one per scene, a long scene split so no pose holds longer than `hold` seconds (talk in between).
 * @param {{ t0: number, t1: number, text: string }[]} scenes @param {Set<string>} have
 */
export function actsOf(scenes, have, hold = 4.5) {
  /** @type {{ t0: number, t1: number, pose: string }[]} */
  const acts = [];
  /* lines with no clear act rotate through presenting poses, so he never stands the same way twice in a row */
  const ROTATE = ['talk', 'present', 'confident', 'point', 'talk', 'thumbs', 'think', 'present'].filter((p) => have.has(p));
  let k = 0;
  for (const s of scenes) {
    let pose = poseFor(s.text, have);
    if (pose === 'talk' && ROTATE.length) {
      const prev = acts[acts.length - 1]?.pose;
      pose = ROTATE[k++ % ROTATE.length];
      if (pose === prev) pose = ROTATE[k++ % ROTATE.length];
    }
    const len = s.t1 - s.t0;
    if (len <= hold || pose === 'talk') { acts.push({ t0: s.t0, t1: s.t1, pose }); continue; }
    acts.push({ t0: s.t0, t1: s.t0 + hold * 0.6, pose }, { t0: s.t0 + hold * 0.6, t1: s.t1, pose: 'talk' });
  }
  /* merge neighbours with the same pose: no re-form for nothing */
  return acts.reduce((out, a) => { const last = out[out.length - 1]; if (last && last.pose === a.pose) last.t1 = a.t1; else out.push({ ...a }); return out; }, /** @type {typeof acts} */ ([]));
}

const r3 = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const pct = (/** @type {number} */ t, /** @type {number} */ len) => `${Math.max(0, Math.min(100, (t / len) * 100)).toFixed(3)}%`;

/**
 * The mascot clip: copies the poses it uses into <filmDir>/assets/mascot/ and returns the page.
 * @param {{ scenes: { t0: number, t1: number, text: string }[], words: { t0: number, t1: number }[], length: number,
 *   stage: { w: number, h: number }, filmDir: string, name?: string, side?: 'left' | 'right', height?: number }} o
 */
export function mascotClip(o) {
  const home = mascotHome(o.name);
  const meta = JSON.parse(readFileSync(join(home, 'poses.json'), 'utf8'));
  const have = new Set(Object.keys(meta.poses ?? {}).filter((p) => existsSync(join(home, meta.poses[p].src))));
  if (!have.size) throw new Error(`no mascot poses in ${home}`);
  const acts = actsOf(o.scenes, have);
  const out = join(o.filmDir, 'assets', 'mascot');
  mkdirSync(out, { recursive: true });
  const used = [...new Set(acts.map((a) => a.pose))];
  for (const p of used) copyFileSync(join(home, meta.poses[p].src), join(out, meta.poses[p].src));
  const len = Math.max(0.1, o.length);
  const tallPx = Math.round(o.stage.h * (o.height ?? 0.34));
  const RE = 0.09; /* the pixel re-form between poses, seconds */
  /* one keyframe set per act: hidden, a quick re-form in, held, out */
  const kf = acts.map((a, i) => {
    const a0 = a.t0, a1 = Math.min(len, a.t1);
    const stops = [a0 > 0 ? `0%{opacity:0}` : `0%{opacity:1;transform:scale(1)}`];
    if (a0 > 0) stops.push(`${pct(a0, len)}{opacity:0;transform:scale(.92,1.06)}`);
    stops.push(`${pct(a0 + RE, len)}{opacity:1;transform:scale(1)}`, `${pct(a1, len)}{opacity:1;transform:scale(1)}`);
    if (a1 < len) stops.push(`${pct(a1 + 0.001, len)}{opacity:0}`, `100%{opacity:0}`);
    else stops.push(`100%{opacity:1}`);
    return `@keyframes act${i}{${stops.join('')}}`;
  }).join('\n');
  /* a bounce on every word: a small lift at the word's start, settled by its end */
  const bounce = ['0%{transform:translateY(0) scale(1)}'];
  for (const w of o.words) {
    if (w.t0 >= len) break;
    bounce.push(`${pct(w.t0, len)}{transform:translateY(0) scale(1)}`, `${pct(Math.min(w.t0 + 0.07, w.t1), len)}{transform:translateY(-1.6%) scale(1.012,.988)}`, `${pct(Math.min(w.t0 + 0.16, w.t1 + 0.05), len)}{transform:translateY(0) scale(1)}`);
  }
  bounce.push('100%{transform:translateY(0) scale(1)}');
  /* a slow breath under everything */
  const imgs = acts.map((a, i) => `<img src="../assets/mascot/${meta.poses[a.pose].src}" alt="${a.pose}" style="animation:act${i} ${r3(len)}s linear both">`).join('\n  ');
  const side = o.side === 'left' ? 'left:4%' : 'right:4%';
  return {
    acts, used,
    html: `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${o.stage.w}px;height:${o.stage.h}px;background:transparent;overflow:hidden}
#m{position:absolute;${side};bottom:17%;height:${tallPx}px;width:${tallPx}px;animation:bounce ${r3(len)}s linear both;transform-origin:50% 100%}
#m img{position:absolute;bottom:0;left:50%;translate:-50% 0;height:100%;width:auto;image-rendering:${meta.tall_px > 320 ? 'auto' : 'pixelated'};opacity:0;filter:drop-shadow(0 ${Math.round(tallPx / 40)}px ${Math.round(tallPx / 25)}px rgba(0,0,0,.55))}
@keyframes bounce{${bounce.join('')}}
${kf}
</style></head><body><div id="m">
  ${imgs}
</div><script>window.film={async frame(t){await Promise.all([...document.images].map(i=>i.decode?i.decode().catch(()=>{}):0));for(const a of document.getAnimations()){a.pause();a.currentTime=t*1000}}}</script></body></html>
`,
  };
}
