/**
 * Octo's drawing (components/Mascot), pure so it can be tested and rendered anywhere. Crisp flat vector after the
 * ChatGPT six-pose mock-up: a glossy red head that breathes (a soft squash and stretch), and EIGHT tapered tentacles
 * drawn as smooth curves that spread wide and curl into spirals at the tips. The arms act the editing out: one taps
 * the chin while thinking, two hold a film strip while another snips it, three haul clip blocks, two type on a laptop
 * that shows his edit, four go up when it's done, two cross on an error.
 * Left alone (`idle`) he isn't still: he cycles through little acts — smirking, side-eyeing, typing on the laptop,
 * a quick snip, a wave. Every change of pose or mood is a blend (arms ease over with a little overshoot, the head
 * squashes as he reacts), never a jump.
 * The face carries the personality (mascot/PERSONALITY.md): heavy half-lidded side-eye, a cocked brow and a lopsided
 * smirk, a sly squint while thinking, a smug grin with the tongue out when done, a flat unimpressed stare on error.
 *
 * He wears an artist's beret (charcoal, tilted, an ember pin), his head is a touch smaller than his reach, and his arms
 * ripple along their length like a real octopus's. Working on the laptop he leans in over it — we see the lid's back
 * and its glowing mark, his face lit by the screen, two arms typing behind it, a tongue-tip of concentration, a glance
 * up now and then. Interactive (components/Mascot): his eyes follow the pointer (`opts.look`), he smirks when hovered,
 * and a poke squashes him, eyes squeezed shut, beret jumping (`poke`).
 *
 *   octoSvg(mood, t, from?, opts?) → '<svg viewBox="0 0 64 64">…</svg>'
 *   t in ms; `from` = { mood, at } blends from that mood since `at`; opts.look = [x, y] in -1…1, where the pointer is.
 *   The same arguments always give the same frame.
 */
export type Mood = 'idle' | 'think' | 'cut' | 'drag' | 'type' | 'celebrate' | 'error' | 'smirk' | 'poke';
export const MOODS: readonly Mood[] = ['idle', 'think', 'cut', 'drag', 'type', 'celebrate', 'error', 'smirk', 'poke'];
/** What Octo is doing at a moment: a mood, or one of idle's little acts. */
type Act = Exclude<Mood, 'idle'> | 'rest' | 'glance' | 'wave';

const C = { line: '#1a0505', body: '#d62c20', dark: '#9c1a12', hi: '#ff9a7a', shine: '#ffd9c8', eye: '#ffffff', pupil: '#140404', mouth: '#4a0906',
  tongue: '#ff7a8a', spark: '#ffb33d', ember: '#ff6a3d', film: '#e9e4df', filmDark: '#2b2827', steel: '#eeeae6', clipA: '#7c5cff', clipB: '#3d8bff', clipC: '#2fbf71',
  shell: '#3a3634', shellHi: '#5a5552', screen: '#121214', beret: '#2a2525', beretDark: '#1c1818', beretHi: '#615a57', glow: '#ffe6d6' };

type P = [number, number];
const f = (n: number) => Math.round(n * 100) / 100;
const pt = (p: P) => `${f(p[0])} ${f(p[1])}`;
const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const PI = Math.PI;
const SEG = 30; /* every arm's centre line has SEG + 1 points, so any two poses blend point by point */

/** A spiral tentacle's centre line: from `root` heading `dir` (radians, SVG: 0 = right, π/2 = down), `len` long,
 *  turning ever faster towards the tip by `curl` radians in all (+ turns clockwise on screen). */
function spiral(root: P, dir: number, len: number, curl: number, n = SEG, wave?: { t: number; ph: number; a: number }): P[] {
  const out: P[] = [root];
  let [x, y] = root;
  const ds = len / n;
  for (let i = 1; i <= n; i++) {
    const s = i / n;
    const h = dir + curl * s ** 3 + (wave ? wave.a * Math.sin(wave.t / 640 - s * 3.6 + wave.ph) * s : 0);
    x += Math.cos(h) * ds; y += Math.sin(h) * ds;
    out.push([x, y]);
  }
  return out;
}
/** A centre line that reaches `tip` along a cubic through `c1`, `c2`, then curls a little past it. */
function reach(root: P, c1: P, c2: P, tip: P, curl: number): P[] {
  const n = SEG - 8, out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, u = 1 - s;
    out.push([u * u * u * root[0] + 3 * u * u * s * c1[0] + 3 * u * s * s * c2[0] + s * s * s * tip[0], u * u * u * root[1] + 3 * u * u * s * c1[1] + 3 * u * s * s * c2[1] + s * s * s * tip[1]]);
  }
  const a = out[n - 1]!;
  return [...out, ...spiral(tip, Math.atan2(tip[1] - a[1], tip[0] - a[0]), 5, curl, 8).slice(1)];
}
/** A smooth closed curve through points (quadratic segments through the midpoints). */
function smooth(ps: P[]): string {
  let d = `M${pt(mix(ps[0]!, ps[1]!, 0.5))}`;
  for (let i = 1; i <= ps.length; i++) d += ` Q${pt(ps[i % ps.length]!)} ${pt(mix(ps[i % ps.length]!, ps[(i + 1) % ps.length]!, 0.5))}`;
  return `${d} Z`;
}
/** The tentacle's outline: the centre line widened from `w0` at the root to a fine, rounded tip; suckers on the curl. */
function tentacle(line: P[], w0: number, front: boolean): string {
  const Lf: P[] = [], Rt: P[] = [];
  const n = line.length - 1;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n, i + 1)]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const w = (w0 * (1 - 0.8 * (i / n) ** 0.85)) / 2;
    Lf.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]); Rt.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]);
  });
  const tip = line[n]!, prev = line[n - 1]!, dd = Math.hypot(tip[0] - prev[0], tip[1] - prev[1]) || 1;
  const cap: P = [tip[0] + ((tip[0] - prev[0]) / dd) * w0 * 0.12, tip[1] + ((tip[1] - prev[1]) / dd) * w0 * 0.12];
  const ring = [...Lf, cap, ...Rt.reverse()];
  const suckers = [0.62, 0.72, 0.81].map((s) => { const p = line[Math.round(s * n)]!; return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(w0 * 0.12 * (1.15 - s))}" fill="${C.hi}" opacity=".55"/>`; }).join('');
  return `<g data-arm="" ${front ? 'data-front=""' : ''}><path d="${smooth(ring)}" fill="${C.body}" stroke="${C.line}" stroke-width="1.5" stroke-linejoin="round"/>${suckers}</g>`;
}

/** Where the arms leave the head, left to right, and how each lies at rest: direction, length, curl. */
const ROOTS: P[] = [[21.5, 39], [23.5, 41], [26.2, 42.3], [29.6, 43], [34.4, 43], [37.8, 42.3], [40.5, 41], [42.5, 39]];
const REST: [number, number, number][] = [
  [PI - 0.06, 27, 4.2], [PI - 0.55, 25, 3.8], [PI / 2 + 0.5, 22, 3.4], [PI / 2 + 0.14, 20, 3.1],
  [PI / 2 - 0.14, 20, -3.1], [PI / 2 - 0.5, 22, -3.4], [0.55, 25, -3.8], [0.06, 27, -4.2],
];

/* idle's little acts, in a 26-second loop */
const IDLE: [number, Act][] = [[0, 'rest'], [2600, 'smirk'], [6200, 'type'], [11600, 'glance'], [13600, 'rest'], [15200, 'wave'], [17600, 'smirk'], [20400, 'cut'], [23000, 'rest']];
const LOOP = 26000;
function idleAct(t: number): { act: Act; prev: Act; at: number } {
  const u = ((t % LOOP) + LOOP) % LOOP;
  let i = IDLE.length - 1;
  while (i > 0 && IDLE[i]![0] > u) i--;
  return { act: IDLE[i]![1], prev: IDLE[(i + IDLE.length - 1) % IDLE.length]![1], at: t - (u - IDLE[i]![0]) };
}

type Scene = { lines: P[][]; front: boolean[]; under: string[]; over: string[]; act: Act; bob: number };

/** The pose of an act at time t: every arm's centre line and the props. */
function scene(act: Act, t: number): Scene {
  const still = act === 'error';
  const bob = act === 'celebrate' ? -Math.abs(Math.sin(t / 170)) * 3 : still ? 0.8 : act === 'type' ? 2 + Math.sin(t / 700) * 0.35 : act === 'poke' ? 1.6 : Math.sin(t / 560) * 0.8;
  const sway = (i: number, k = 1) => Math.sin(t / 470 + i * 0.95) * k;
  const under: string[] = [], over: string[] = [];
  const R = (i: number): P => [ROOTS[i]![0], ROOTS[i]![1] + bob];
  const posed: (P[] | null)[] = Array(8).fill(null);
  const front = Array(8).fill(false) as boolean[];
  const pose = (i: number, line: P[], inFront = true) => { posed[i] = line; front[i] = inFront; };

  if (act === 'think') {
    const tap = Math.abs(Math.sin(t / 160)) * 1.4;
    pose(3, reach(R(3), [R(3)[0] - 7, R(3)[1] + 8], [20, 48 + bob], [28.6, 41.4 + bob - tap], -3.2));
    const k = Math.floor(t / 260) % 3;
    ([[50, 8, 1.5], [55, 4.5, 2], [60, 9, 1.3]] as const).forEach(([x, y, r], i) => over.push(`<rect x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" transform="rotate(45 ${x} ${y})" fill="${i === k ? C.spark : C.ember}" opacity="${i === k ? 1 : 0.5}"/>`));
  }
  if (act === 'cut') {
    const snip = Math.sin(t / 110) > 0, roll = (t / 50) % 6, Y = 50.5;
    under.push(`<g data-prop="film"><rect x="6" y="${Y}" width="52" height="9" rx="1" fill="${C.filmDark}" stroke="${C.line}" stroke-width="1.2"/>`
      + Array.from({ length: 9 }, (_, k) => { const x = f(7 + ((k * 6 - roll + 54) % 54)); return x < 55.5 ? `<rect x="${x}" y="${Y + 1.2}" width="2.4" height="1.5" rx=".3" fill="${C.film}"/><rect x="${x}" y="${Y + 6.3}" width="2.4" height="1.5" rx=".3" fill="${C.film}"/>` : ''; }).join('')
      + `<rect x="12" y="${Y + 3}" width="13" height="3" fill="${C.ember}"/><rect x="27" y="${Y + 3}" width="13" height="3" fill="${C.spark}"/><rect x="42" y="${Y + 3}" width="13" height="3" fill="${C.tongue}"/>`
      + `<path d="M26 ${Y - 1} v11" stroke="${C.eye}" stroke-width=".8" stroke-dasharray="1.2 1"/></g>`);
    pose(1, reach(R(1), [12, 44 + bob], [8, 50], [8.5, 55], 3));
    pose(6, reach(R(6), [52, 44 + bob], [57, 50], [55.5, 55], -3));
    pose(0, reach(R(0), [10, 34 + bob], [12, 42], [20.5, 45.5], 2.4));
    const S: P = [26, 49.5], a = snip ? 0.36 : 0.1;
    const blade = (s: number) => { const e: P = [S[0] + Math.cos(-0.5 * PI + 0.9 + s * a) * 9, S[1] + Math.sin(-0.5 * PI + 0.9 + s * a) * 9], e2 = mix(S, e, -0.1);
      return `<path d="M${pt(e2)} L${pt(e)}" stroke="${C.line}" stroke-width="3.2" stroke-linecap="round"/><path d="M${pt(e2)} L${pt(e)}" stroke="${C.steel}" stroke-width="1.5" stroke-linecap="round"/>`; };
    const ring = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="${C.line}" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="${C.ember}" stroke-width="1.2"/>`;
    over.push(`<g data-prop="scissors" transform="rotate(${snip ? -8 : 0} ${S[0]} ${S[1]})">${blade(1)}${blade(-1)}${ring(20.5, 44.5)}${ring(23.5, 42.8)}<circle cx="${S[0]}" cy="${S[1]}" r=".9" fill="${C.line}"/></g>`
      + (snip ? `<path d="M31 46 l2.5 -1.5 M32 49 h3 M31 52 l2.5 1.5" stroke="${C.spark}" stroke-width="1.1" stroke-linecap="round"/>` : ''));
  }
  if (act === 'drag') {
    const slide = Math.sin(t / 380) * 2.2;
    ([[C.clipA, 6], [C.clipB, 24.5], [C.clipC, 43]] as const).forEach(([c, x]) => under.push(`<g data-prop="clip"><rect x="${f(x + slide)}" y="50" width="15" height="9" rx="1.6" fill="${c}" stroke="${C.line}" stroke-width="1.3"/>`
      + `<path d="M${f(x + slide + 6)} 52.3 l4 2.2 -4 2.2 Z" fill="${C.eye}"/></g>`));
    under.push(`<path d="M${f(4 + slide)} 61.5 H${f(60 + slide)}" stroke="${C.ember}" stroke-width="1" stroke-dasharray="1.5 1.5" opacity=".7"/>`);
    pose(1, reach(R(1), [16, 46 + bob], [11 + slide, 47], [12 + slide, 51.5], 2.6));
    pose(3, reach(R(3), [27, 47 + bob], [30 + slide, 47], [31.5 + slide, 51.5], -2.6));
    pose(6, reach(R(6), [48, 46 + bob], [51 + slide, 47], [50 + slide, 51.5], -2.6));
  }
  if (act === 'type') {
    /* the laptop on the ground at his right, at an angle: the keyboard between him and the screen, the lid standing
       on its far edge with its back (and glowing mark) to us; two arms type on the keys, keystrokes spark */
    const tap = (i: number) => Math.max(0, Math.sin(t / 86 + i * 2.2));
    const kb = (u: number, v: number): P => [28 + u * 19 + v * 6.5, 53.5 - u * 3.4 + v * 5.4]; /* u: towards the lid, v: towards us */
    const lid = (v: number, h: number): P => { const b = kb(1.04, v); return [b[0] + h * 0.28, b[1] - h]; };
    const quad = (ps: P[]) => `M${ps.map(pt).join(' L')} Z`;
    const keys: string[] = [];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
      const a = kb(0.06 + k * 0.15, 0.1 + r * 0.21), hit = (r === 1 && k === 2 ? tap(0) : r === 2 && k === 4 ? tap(1) : 0) * 0.6;
      keys.push(`<path d="${quad([a, kb(0.06 + k * 0.15 + 0.12, 0.1 + r * 0.21), kb(0.06 + k * 0.15 + 0.12, 0.1 + r * 0.21 + 0.16), kb(0.06 + k * 0.15, 0.1 + r * 0.21 + 0.16)].map(([x, y]) => [x, y + hit] as P))}" fill="${hit > 0.2 ? C.ember : C.shell}"/>`);
    }
    const c = lid(0.5, 8);
    under.push(`<g data-prop="laptop"><path d="${quad([kb(-0.04, -0.06), kb(1.04, -0.06), kb(1.04, 1.06), kb(-0.04, 1.06)])}" fill="${C.shellHi}" stroke="${C.line}" stroke-width="1.4" stroke-linejoin="round"/>`
      + keys.join('')
      + `<path d="${quad([lid(-0.06, 0), lid(1.06, 0), lid(1.06, 16), lid(-0.06, 16)])}" fill="${C.shell}" stroke="${C.line}" stroke-width="1.5" stroke-linejoin="round"/>`
      + `<path d="M${pt(lid(-0.02, 15))} L${pt(lid(1.02, 15))}" stroke="${C.shellHi}" stroke-width=".9" stroke-linecap="round"/>`
      + `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="3.4" fill="${C.ember}" opacity="${f(0.1 + Math.sin(t / 600) * 0.04)}"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="1.8" fill="none" stroke="${C.ember}" stroke-width="1"/></g>`);
    const k1 = kb(0.38, 0.4), k2 = kb(0.68, 0.6);
    pose(3, reach(R(3), [28, 50 + bob], [k1[0] - 4, k1[1] + 1], [k1[0], k1[1] - tap(0) * 2], 2.2));
    pose(5, reach(R(5), [40, 47 + bob], [k2[0] - 3, k2[1] - 3], [k2[0], k2[1] - tap(1) * 2], 2.2));
    for (let k = 0; k < 4; k++) {
      const ph = (t / 95 + k * 6.3) % 11, at = kb(0.25 + k * 0.17, 0.3);
      if (ph < 4) over.push(`<rect x="${f(at[0])}" y="${f(at[1] - 3 - ph * 1.5)}" width="1.3" height="1.3" fill="${[C.spark, C.clipB, C.ember, C.clipC][k]}" opacity="${f(1 - ph / 4)}"/>`);
    }
  }
  if (act === 'celebrate') {
    const up = (i: number, c1: P, tip: P, curl: number) => pose(i, reach(R(i), [c1[0], c1[1] + bob], [tip[0] + sway(i, 2), tip[1] + 4 + bob], [tip[0] + sway(i, 2.4), tip[1] + bob + sway(i + 2, 1.4)], curl), false);
    up(0, [8, 34], [5, 16], -3.4); up(1, [12, 36], [12, 8], -3); up(6, [52, 36], [52, 8], 3); up(7, [56, 34], [59, 16], 3.4);
    for (let k = 0; k < 10; k++) {
      const x = (k * 6.7 + t / 38) % 64, y = (k * 11.3 + t / 21) % 64;
      over.push(`<rect x="${f(x)}" y="${f(y)}" width="2.2" height="2.2" fill="${k % 3 ? C.spark : C.ember}" transform="rotate(${f((t / 5 + k * 40) % 360)} ${f(x + 1.1)} ${f(y + 1.1)})"/>`);
    }
  }
  if (still) {
    pose(2, reach(R(2), [22, 52 + bob], [38, 54 + bob], [47, 45 + bob], -3.4));
    pose(5, reach(R(5), [42, 52 + bob], [26, 54 + bob], [17, 45 + bob], 3.4));
    over.push(`<path d="M53 5 v6 M53 14 v.4" stroke="${C.ember}" stroke-width="2.2" stroke-linecap="round"/>`);
  }
  if (act === 'poke') ([[6, 8, 9, 5], [58, 8, 55, 5], [4, 22, 1, 22], [60, 22, 63, 22]] as const).forEach(([x1, y1, x2, y2]) => over.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${C.spark}" stroke-width="1.6" stroke-linecap="round"/>`));
  if (act === 'wave') pose(7, reach(R(7), [54, 36 + bob], [60, 28], [57 + Math.sin(t / 120) * 2.4, 20], 3.4), false);
  if (act === 'smirk' && Math.floor(t / 700) % 2) over.push(`<path d="M52 9 l1.3 2.8 2.8 1.3 -2.8 1.3 -1.3 2.8 -1.3 -2.8 -2.8 -1.3 2.8 -1.3 Z" fill="${C.spark}"/>`);

  const lines = posed.map((line, i) => {
    if (line) return line;
    const [dir, len, curl] = REST[i]!;
    const droop = still ? (dir > PI / 2 ? -0.25 : dir < PI / 2 ? 0.25 : 0) : 0;
    /* a poke throws the arms out wide and straightens them */
    const d = act === 'poke' ? PI / 2 + (dir - PI / 2) * 1.4 : dir;
    return spiral(R(i), d + sway(i, 0.06) + droop, len * (still ? 0.92 : act === 'poke' ? 1.06 : 1), curl * (act === 'poke' ? 0.55 : 1 + sway(i + 4, 0.08)),
      SEG, { t, ph: i * 1.3, a: still ? 0.06 : act === 'poke' ? 0.05 : 0.3 });
  });
  return { lines, front, under, over, act, bob };
}

/** The face for an act. */
function face(act: Act, t: number, bob: number, pointer?: readonly [number, number] | null): string {
  const y = (n: number) => f(n + bob);
  const out: string[] = [];
  const blink = act !== 'error' && act !== 'think' && act !== 'celebrate' && act !== 'poke' && (t % 4200) < 140;
  const up = act === 'type' && (t % 5200) > 4100; /* a glance up from the laptop */
  const own: [number, number] = act === 'cut' ? [-1.2, 1.4] : act === 'drag' ? [0.4, 1.6] : act === 'type' ? (up ? [-1.2, 0.2] : [1.7, 1.9]) : act === 'think' ? [1.4, -0.6] : act === 'glance' ? [-1.6, 0.6] : [1.5, 0.8];
  /* the pointer wins over where he'd look, unless his hands are busy */
  const look: [number, number] = pointer && !['cut', 'drag', 'type', 'think'].includes(act) ? [pointer[0] * 1.7, 0.5 + pointer[1] * 1.2] : own;
  const EY = 25.5;
  type Eye = 'open' | 'lid' | 'heavy' | 'squint' | 'happy' | 'wink' | 'closed' | 'flat' | 'squeeze';
  const eye = (cx: number, kind: Eye) => {
    if (kind === 'closed') { out.push(`<path d="M${cx - 4} ${y(EY + 1.4)} Q${cx} ${y(EY + 3)} ${cx + 4} ${y(EY + 1.4)}" fill="none" stroke="${C.line}" stroke-width="1.9" stroke-linecap="round"/>`); return; }
    if (kind === 'happy') { out.push(`<path d="M${cx - 4} ${y(EY + 1.8)} Q${cx} ${y(EY - 3.2)} ${cx + 4} ${y(EY + 1.8)}" fill="none" stroke="${C.line}" stroke-width="2.3" stroke-linecap="round"/>`); return; }
    if (kind === 'squeeze') { const s = cx < 32 ? 1 : -1; out.push(`<path d="M${cx - 3.4 * s} ${y(EY - 2.2)} L${cx + 2.8 * s} ${y(EY + 0.6)} L${cx - 3.4 * s} ${y(EY + 3.4)}" fill="none" stroke="${C.line}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`); return; }
    if (kind === 'wink') { out.push(`<path d="M${cx - 4} ${y(EY - 0.4)} L${cx + 3} ${y(EY + 1)} L${cx - 3.4} ${y(EY + 2.6)}" fill="none" stroke="${C.line}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`); return; }
    const rx = 4.6, ry = kind === 'squint' ? 2.4 : 4.4, cy = EY + (kind === 'squint' ? 1.2 : 0);
    out.push(`<ellipse cx="${cx}" cy="${y(cy)}" rx="${rx}" ry="${ry}" fill="${C.eye}" stroke="${C.line}" stroke-width="1.5"/>`);
    const px = cx + look[0], py = cy + Math.min(look[1] + (kind === 'heavy' || kind === 'flat' ? 0.8 : 0), ry - 2);
    out.push(`<circle cx="${f(px)}" cy="${y(py)}" r="${kind === 'squint' ? 1.6 : 2.3}" fill="${C.pupil}"/>`);
    if (kind !== 'squint') out.push(`<circle cx="${f(px + 0.8)}" cy="${y(py - 0.9)}" r=".7" fill="${C.eye}"/>`);
    const edge = kind === 'lid' ? cy - 1.6 : kind === 'heavy' ? cy - 0.3 : kind === 'flat' ? cy + 0.3 : kind === 'squint' ? cy - 0.6 : null;
    if (edge !== null) {
      const tilt = kind === 'squint' ? (cx < 32 ? 0.6 : -0.6) : 0;
      out.push(`<path d="M${cx - rx - 0.9} ${y(cy - ry - 1.2)} H${cx + rx + 0.9} V${y(edge - tilt)} L${cx - rx - 0.9} ${y(edge + tilt)} Z" fill="${C.body}"/>`
        + `<path d="M${cx - rx - 0.4} ${y(edge + tilt)} L${cx + rx + 0.4} ${y(edge - tilt)}" stroke="${C.line}" stroke-width="2.1" stroke-linecap="round"/>`);
    }
  };
  const EL = 25, ER = 39;
  if (blink) { eye(EL, 'closed'); eye(ER, 'closed'); }
  else if (act === 'poke') { eye(EL, 'squeeze'); eye(ER, 'squeeze'); }
  else if (act === 'celebrate') { eye(EL, Math.floor(t / 900) % 3 === 2 ? 'happy' : 'wink'); eye(ER, 'happy'); }
  else if (act === 'think') { eye(EL, 'squint'); eye(ER, 'squint'); }
  else if (act === 'error') { eye(EL, 'flat'); eye(ER, 'flat'); }
  else if (act === 'smirk' || (act === 'type' && up)) { eye(EL, 'heavy'); eye(ER, 'lid'); }
  else if (act === 'type') { eye(EL, 'heavy'); eye(ER, 'heavy'); }
  else if (act === 'cut' || act === 'drag') { eye(EL, 'lid'); eye(ER, 'heavy'); }
  else if (act === 'glance' || act === 'wave') { eye(EL, 'open'); eye(ER, 'open'); }
  else { eye(EL, 'lid'); eye(ER, 'lid'); }
  const brow = (x1: number, y1: number, x2: number, y2: number, q = 0) => out.push(`<path d="M${x1} ${y(y1)} Q${(x1 + x2) / 2} ${y((y1 + y2) / 2 - q)} ${x2} ${y(y2)}" fill="none" stroke="${C.line}" stroke-width="2.2" stroke-linecap="round"/>`);
  if (act === 'smirk' || (act === 'type' && up)) { brow(20.5, 19.4, 28.5, 19.2, 0.4); brow(35, 17, 43, 15, 1.2); }
  else if (act === 'type') { brow(21, 19.4, 28.5, 20.4, 0.4); brow(35.5, 20.4, 43, 19.4, 0.4); }
  else if (act === 'poke') { brow(21, 17.2, 28, 15.6, -0.6); brow(36, 15.6, 43, 17.2, -0.6); }
  else if (act === 'cut' || act === 'drag') { brow(20.5, 17, 28.5, 17.6, 1); brow(35, 19.4, 43, 19.6); }
  else if (act === 'error') { brow(20.5, 19.6, 29, 20.2); brow(35, 20.2, 43.5, 19.6); }
  else if (act === 'think') { brow(20.5, 19.2, 28.5, 20.6); brow(35, 17.2, 43, 15.6, 0.8); }
  else if (act === 'celebrate') { brow(21, 17, 28, 16.2, 0.8); brow(36, 16.2, 43, 17, 0.8); }
  else if (act === 'glance' || act === 'wave') { brow(21, 17.6, 28.5, 17.4, 0.6); brow(35.5, 17.4, 43, 17.6, 0.6); }
  const M = 34.5;
  if (act === 'celebrate') out.push(`<path d="M25 ${y(M - 0.8)} Q32 ${y(M + 0.4)} 39 ${y(M - 1.4)} Q37.5 ${y(M + 5)} 32 ${y(M + 4.8)} Q26.5 ${y(M + 4.4)} 25 ${y(M - 0.8)} Z" fill="${C.mouth}" stroke="${C.line}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M30.6 ${y(M + 2.6)} Q34.4 ${y(M + 1.6)} 35.4 ${y(M + 4.6)} Q35 ${y(M + 7.6)} 32 ${y(M + 7)} Q30 ${y(M + 5.6)} 30.6 ${y(M + 2.6)} Z" fill="${C.tongue}" stroke="${C.line}" stroke-width="1.1"/>`);
  else if (act === 'poke') out.push(`<ellipse cx="32" cy="${y(M + 1.4)}" rx="2" ry="2.5" fill="${C.mouth}" stroke="${C.line}" stroke-width="1.3"/>`);
  else if (act === 'type' && !up) out.push(`<path d="M28.5 ${y(M + 1.2)} Q32 ${y(M + 2.2)} 35.5 ${y(M + 0.6)}" fill="none" stroke="${C.line}" stroke-width="1.9" stroke-linecap="round"/>`
    + ((t % 3000) < 1700 ? `<path d="M34.2 ${y(M + 1)} q1.6 .4 1.5 2 q-1.3 .5 -2 -1.1 Z" fill="${C.tongue}" stroke="${C.line}" stroke-width=".9" stroke-linejoin="round"/>` : ''));
  else if (act === 'error') out.push(`<path d="M28 ${y(M + 1)} Q32 ${y(M + 0.4)} 36 ${y(M + 1.2)}" fill="none" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/>`);
  else if (act === 'think') out.push(`<path d="M30 ${y(M + 1.2)} Q32.5 ${y(M + 0.2)} 35 ${y(M + 0.8)}" fill="none" stroke="${C.line}" stroke-width="1.9" stroke-linecap="round"/>`);
  else if (act === 'glance' || act === 'wave') out.push(`<path d="M28.5 ${y(M + 0.2)} Q32 ${y(M + 3)} 35.5 ${y(M + 0.2)}" fill="none" stroke="${C.line}" stroke-width="1.9" stroke-linecap="round"/>`);
  else out.push(`<path d="M27.5 ${y(M + 1.6)} Q32 ${y(M + 2.8)} 36.5 ${y(M - 0.8)}" fill="none" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/><path d="M36 ${y(M - 1.9)} q1.3 .5 1.3 2" fill="none" stroke="${C.line}" stroke-width="1.4" stroke-linecap="round"/>`);
  return out.join('');
}

/** Eased progress with a little overshoot, so a reaction lands with a bounce. */
const backOut = (k: number) => { const c = 1.6, u = k - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const BLEND = 420;

/** One frame of Octo at time t (ms) in a mood, as an SVG document; `from` blends over from an earlier mood. */
export function octoSvg(mood: Mood, t: number, from?: { mood: Mood; at: number } | null, opts?: { look?: readonly [number, number] | null }): string {
  const actOf = (m: Mood, at: number) => (m === 'idle' ? idleAct(at) : { act: m as Act, prev: m as Act, at: -Infinity });
  const now = actOf(mood, t);
  /* blend from the earlier mood when it changed lately, else from idle's previous act */
  const outer = from && from.mood !== mood && t - from.at < BLEND ? from : null;
  const srcAct = outer ? actOf(outer.mood, t).act : now.act !== now.prev && t - now.at < BLEND ? now.prev : null;
  const k = outer ? (t - outer.at) / BLEND : srcAct ? (t - now.at) / BLEND : 1;
  const B = scene(now.act, t);
  const A = srcAct && srcAct !== now.act ? scene(srcAct, t) : null;
  const e = A ? backOut(Math.min(1, Math.max(0, k))) : 1;
  const bob = A ? A.bob + (B.bob - A.bob) * e : B.bob;
  const lines = A ? B.lines.map((l, i) => l.map((p, j) => mix(A.lines[i]![j] ?? p, p, e))) : B.lines;
  const front = B.front.map((v, i) => (A && e < 0.5 ? A.front[i]! : v));
  const fade = (s: string[], o: number) => (o >= 0.99 ? s.join('') : o <= 0.01 ? '' : `<g opacity="${f(o)}">${s.join('')}</g>`);
  const kin = A ? Math.min(1, Math.max(0, k * 1.6)) : 1, kout = A ? 1 - Math.min(1, Math.max(0, k * 2.2)) : 0;
  const arms = lines.map((l, i) => tentacle(l, i === 0 || i === 7 ? 6.6 : front[i] ? 7.2 : 7, front[i]!));
  const back = arms.filter((_, i) => !front[i]).join(''), fore = arms.filter((_, i) => front[i]).join('');
  /* the head breathes, and squashes as he reacts */
  const reactK = A ? Math.sin(PI * Math.min(1, k)) : 0;
  const breathe = Math.sin(t / 900) * 0.012;
  const sx = 1 + breathe + reactK * 0.05, sy = 1 - breathe - reactK * 0.07;
  const y = (n: number) => f(n + bob);
  const head = `<path data-head="" d="M12.5 ${y(27)} C12.5 ${y(12)} 21 ${y(4)} 32 ${y(4)} C43 ${y(4)} 51.5 ${y(12)} 51.5 ${y(27)} C51.5 ${y(36)} 46 ${y(42.5)} 38 ${y(43.4)} L26 ${y(43.4)} C18 ${y(42.5)} 12.5 ${y(36)} 12.5 ${y(27)} Z" fill="${C.body}" stroke="${C.line}" stroke-width="2.2" stroke-linejoin="round"/>`
    + `<path d="M15.5 ${y(33.5)} C18.5 ${y(39.6)} 24 ${y(41.6)} 32 ${y(41.6)} C40 ${y(41.6)} 45.5 ${y(39.6)} 48.5 ${y(33.5)} C45 ${y(37.6)} 39.5 ${y(39)} 32 ${y(39)} C24.5 ${y(39)} 19 ${y(37.6)} 15.5 ${y(33.5)} Z" fill="${C.dark}"/>`
    + `<path d="M17 ${y(19)} C18 ${y(12.5)} 23 ${y(8.4)} 28.5 ${y(8)} C24.5 ${y(10.2)} 20.6 ${y(14)} 19.6 ${y(19.6)} Z" fill="${C.hi}"/><circle cx="31.6" cy="${y(8)}" r="1.15" fill="${C.shine}"/>`;
  const act = A && e < 0.45 ? A.act : B.act;
  const faceSvg = face(act, t, bob, opts?.look);
  /* the beret: tilted, an ember pin; it hops on a poke and lags a jump */
  const lift = act === 'poke' ? 5.5 : act === 'celebrate' ? Math.abs(Math.sin(t / 170 - 0.6)) * 1.8 : 0;
  const tilt = act === 'poke' ? -24 : -9 + Math.sin(t / 900) * 1.2;
  const beret = `<g data-beret="" transform="translate(0 ${f(-lift)}) rotate(${f(tilt)} 34 ${y(6)})">`
    + `<path d="M18.6 ${y(8.8)} C18 ${y(3.6)} 25 ${y(-0.6)} 33.5 ${y(-0.6)} C43.5 ${y(-0.6)} 50.4 ${y(3.4)} 49.6 ${y(7.6)} C49 ${y(10.4)} 44 ${y(11.2)} 34 ${y(10.8)} C25.5 ${y(10.6)} 19 ${y(11)} 18.6 ${y(8.8)} Z" fill="${C.beret}" stroke="${C.line}" stroke-width="1.9" stroke-linejoin="round"/>`
    + `<path d="M20.6 ${y(9)} C26 ${y(10.3)} 42 ${y(10.4)} 48 ${y(8.2)} C46.5 ${y(10.6)} 41 ${y(11.2)} 34 ${y(11)} C27 ${y(10.9)} 21.6 ${y(11)} 20.6 ${y(9)} Z" fill="${C.beretDark}"/>`
    + `<path d="M23.5 ${y(3.4)} C27 ${y(1.2)} 31 ${y(0.6)} 36 ${y(0.8)}" fill="none" stroke="${C.beretHi}" stroke-width="1.3" stroke-linecap="round"/>`
    + `<path d="M33.6 ${y(-0.4)} q.3 -2.4 2.2 -3" fill="none" stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"/><path d="M33.6 ${y(-0.4)} q.3 -2.4 2.2 -3" fill="none" stroke="${C.beret}" stroke-width="1.2" stroke-linecap="round"/>`
    + `<circle cx="44.6" cy="${y(6.6)}" r="1.25" fill="${C.ember}" stroke="${C.line}" stroke-width=".7"/></g>`;
  const glow = act === 'type' ? `<ellipse cx="44.5" cy="${y(34.5)}" rx="5" ry="3.4" fill="#b9b0ff" opacity="${f(0.16 + Math.sin(t / 300) * 0.03)}"/>` : '';
  const HS = 0.66; /* the head: small against the reach of his arms */
  const body = `<g transform="translate(32 ${y(43)}) scale(${f(sx * HS * 1000) / 1000} ${f(sy * HS * 1000) / 1000}) translate(-32 ${f(-(43 + bob))})">${head}${faceSvg}${glow}${beret}</g>`;
  const under = (A ? fade(A.under, kout) : '') + fade(B.under, kin), over = (A ? fade(A.over, kout) : '') + fade(B.over, kin);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" data-mood="${mood}" data-act="${B.act}"><g transform="translate(3.2 -2.6) scale(0.9)">${back}${body}${under}${fore}${over}</g></svg>`;
}
