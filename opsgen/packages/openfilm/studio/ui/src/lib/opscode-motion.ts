/**
 * OpsGen's pixel motion (opscode-design, pushed further). Every part of the editor answers in pixels, each in its own
 * way, all in the system's palette (ink cells, ember / red / peach sparks) and curves:
 *  - page wipe: switching Project / Edit / Audio / Color / Preview / Structure sweeps a band of pixels across the work
 *    area from the page button, dissolving behind it;
 *  - materialize: a panel marked `data-px-reveal` builds itself out of cells (random order, a few burn ember) when it
 *    appears;
 *  - stagger: children of `.oc-stagger` rise in (blur + 6px) one after another;
 *  - count-up: `.oc-count[data-to]` rolls its number up in steps (stepped, like an LED);
 *  - pixel rain on save: a burst of ember cells falls from an element (`pxRain`);
 *  - experiments (Project → Overview, kept per viewer): a pixel cursor trail and an ambient field.
 * Everything stops for `prefers-reduced-motion` and leaves the end state.
 */

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = ['#000', '#050101', '#0d0302', '#1a0604', '#2b0905'];
const HOT = ['#ff3b30', '#ff6a3d', '#ffb48a'];
const dark = () => document.documentElement.dataset.theme === 'dark';

function overlay(rect: { left: number; top: number; width: number; height: number }, z = 9000): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.ceil(rect.width * dpr); cv.height = Math.ceil(rect.height * dpr);
  Object.assign(cv.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, pointerEvents: 'none', zIndex: String(z), imageRendering: 'pixelated' });
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  document.body.appendChild(cv);
  return [cv, ctx];
}

/** A band of pixels sweeps across `rect` from x = `fromX`, dissolving behind it (the page wipe). */
export function pxWipe(rect: DOMRect | { left: number; top: number; width: number; height: number }, fromX: number): void {
  if (reduced() || rect.width < 40) return;
  const made = overlay(rect);
  if (!made) return;
  const [cv, ctx] = made;
  const cell = 10, W = rect.width, H = rect.height, ox = fromX - rect.left;
  const span = Math.max(ox, W - ox);
  const cells: { x: number; y: number; at: number; c: string; hot: boolean }[] = [];
  for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
    const d = Math.abs(x - ox) / span, r = Math.random();
    cells.push({ x, y, at: d * 320 + r * 90 + (y / H) * 40, c: dark() ? INK[(r * INK.length) | 0]! : (r > 0.5 ? '#000' : '#111'), hot: r > 0.965 });
  }
  const t0 = performance.now();
  const step = (now: number) => {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    let live = 0;
    for (const c of cells) {
      const k = (t - c.at) / 260;
      if (k < 0 || k >= 1) { if (k < 0) live++; continue; }
      live++;
      const a = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
      ctx.globalAlpha = a * (c.hot ? 1 : 0.92);
      ctx.fillStyle = c.hot ? HOT[(Math.random() * 3) | 0]! : c.c;
      const s = cell * (c.hot ? 0.7 : 1 - k * 0.5);
      ctx.fillRect(c.x + (cell - s) / 2, c.y + (cell - s) / 2, s, s);
    }
    if (live) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

/** The element builds itself out of cells: a cover of ink cells vanishing in random order, a few burning ember. */
export function pxReveal(el: HTMLElement): void {
  if (reduced()) return;
  const r = el.getBoundingClientRect();
  if (r.width < 24 || r.height < 24) return;
  const made = overlay(r, 8999);
  if (!made) return;
  const [cv, ctx] = made;
  const cell = r.width > 500 ? 12 : 8;
  const bg = getComputedStyle(el).backgroundColor && getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)' ? getComputedStyle(el).backgroundColor : (dark() ? '#121214' : '#fff');
  const cells: { x: number; y: number; at: number; hot: boolean }[] = [];
  for (let y = 0; y < r.height; y += cell) for (let x = 0; x < r.width; x += cell) {
    const rn = Math.random();
    cells.push({ x, y, at: rn * 340 + (y / r.height) * 80, hot: rn > 0.93 });
  }
  const t0 = performance.now();
  const step = (now: number) => {
    const t = now - t0;
    ctx.clearRect(0, 0, r.width, r.height);
    let live = 0;
    for (const c of cells) {
      const k = (t - c.at) / 140;
      if (k >= 1) continue;
      live++;
      ctx.globalAlpha = k < 0 ? 1 : 1 - k;
      ctx.fillStyle = c.hot && k > -0.4 ? HOT[1]! : bg;
      ctx.fillRect(c.x, c.y, cell, cell);
    }
    if (live) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

/** Ember cells fall from an element and fade (a save landing, a pack opened). */
export function pxRain(el: Element, count = 26): void {
  if (reduced()) return;
  const r = el.getBoundingClientRect();
  const box = { left: r.left - 20, top: r.top - 10, width: r.width + 40, height: r.height + 90 };
  const made = overlay(box);
  if (!made) return;
  const [cv, ctx] = made;
  const drops = Array.from({ length: count }, () => ({ x: 20 + Math.random() * r.width, y: 10 + Math.random() * r.height * 0.5, v: 0.6 + Math.random() * 1.4, c: HOT[(Math.random() * 3) | 0]!, s: 3 + ((Math.random() * 3) | 0) }));
  const t0 = performance.now();
  const step = (now: number) => {
    const t = now - t0;
    ctx.clearRect(0, 0, box.width, box.height);
    for (const d of drops) {
      ctx.globalAlpha = Math.max(0, 1 - t / 700);
      ctx.fillStyle = d.c;
      ctx.fillRect(Math.round(d.x), Math.round(d.y + d.v * t * 0.12 + (t * t) / 9000), d.s, d.s);
    }
    if (t < 700) requestAnimationFrame(step); else cv.remove();
  };
  requestAnimationFrame(step);
}

/** Numbers roll up in steps to their value. */
function countUp(el: HTMLElement & { _cnt?: string }): void {
  const to = Number(el.dataset.to);
  if (!Number.isFinite(to) || el._cnt === el.dataset.to) return;
  el._cnt = el.dataset.to;
  if (reduced() || to === 0) { el.textContent = String(to); return; }
  const steps = Math.min(14, Math.max(4, Math.round(Math.log2(to + 1) * 3))), t0 = performance.now(), dur = 520;
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / dur);
    el.textContent = String(Math.round(to * (Math.floor(k * steps) / steps)));
    if (k < 1) requestAnimationFrame(tick); else el.textContent = String(to);
  };
  requestAnimationFrame(tick);
}

/* ───────── experiments: kept per viewer ───────── */
export type Experiment = 'trail' | 'ambient' | 'wipe';
const EXP_KEY = 'opsgen.px-experiments.v1';
export function experiments(): Record<Experiment, boolean> {
  try { return { trail: false, ambient: false, wipe: true, ...JSON.parse(localStorage.getItem(EXP_KEY) ?? '{}') }; } catch { return { trail: false, ambient: false, wipe: true }; }
}
export function setExperiment(k: Experiment, on: boolean): void {
  try { localStorage.setItem(EXP_KEY, JSON.stringify({ ...experiments(), [k]: on })); } catch { /* a convenience */ }
  if (k === 'trail') trail(on);
  if (k === 'ambient') ambient(on);
}

let trailOff: (() => void) | null = null;
/** A short trail of pixels behind the pointer: ink, sparking ember when moving fast. */
function trail(on: boolean): void {
  trailOff?.(); trailOff = null;
  if (!on || reduced()) return;
  const made = overlay({ left: 0, top: 0, width: innerWidth, height: innerHeight }, 9500);
  if (!made) return;
  const [cv, ctx] = made;
  const pts: { x: number; y: number; t: number; hot: boolean }[] = [];
  let lx = 0, ly = 0, raf = 0;
  const move = (e: PointerEvent) => {
    const fast = Math.hypot(e.clientX - lx, e.clientY - ly) > 18;
    lx = e.clientX; ly = e.clientY;
    pts.push({ x: Math.round(e.clientX / 4) * 4, y: Math.round(e.clientY / 4) * 4, t: performance.now(), hot: fast && Math.random() > 0.5 });
    if (pts.length > 60) pts.shift();
  };
  const draw = (now: number) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pts) {
      const k = (now - p.t) / 420;
      if (k >= 1) continue;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = p.hot ? HOT[1]! : dark() ? '#e6e6e8' : '#000';
      ctx.fillRect(p.x, p.y + k * 6, 4, 4);
    }
    raf = requestAnimationFrame(draw);
  };
  addEventListener('pointermove', move, { passive: true });
  raf = requestAnimationFrame(draw);
  trailOff = () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); cv.remove(); };
}

let ambientOff: (() => void) | null = null;
/** A very faint field of pixels drifting up the window's edges, brighter while something plays. */
function ambient(on: boolean): void {
  ambientOff?.(); ambientOff = null;
  if (!on || reduced()) return;
  const made = overlay({ left: 0, top: 0, width: innerWidth, height: innerHeight }, 1);
  if (!made) return;
  const [cv, ctx] = made;
  const motes = Array.from({ length: 70 }, () => ({ x: Math.random() < 0.5 ? Math.random() * 60 : innerWidth - Math.random() * 60, y: Math.random() * innerHeight, v: 0.08 + Math.random() * 0.25 }));
  let raf = 0;
  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const m of motes) {
      m.y -= m.v; if (m.y < 0) m.y = innerHeight;
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = HOT[1]!;
      ctx.fillRect(Math.round(m.x / 4) * 4, Math.round(m.y / 4) * 4, 3, 3);
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  ambientOff = () => { cancelAnimationFrame(raf); cv.remove(); };
}

let started = false;
export function startOpscodeMotion(): void {
  if (started || typeof document === 'undefined') return;
  started = true;
  const seen = new WeakSet<Element>();
  const scan = () => {
    document.querySelectorAll<HTMLElement>('[data-px-reveal]').forEach((el) => { if (!seen.has(el)) { seen.add(el); requestAnimationFrame(() => pxReveal(el)); } });
    document.querySelectorAll<HTMLElement>('.oc-count[data-to]').forEach(countUp);
  };
  let queued = 0;
  new MutationObserver((recs) => {
    if (queued || recs.every((r) => (r.target as Element).closest?.('[data-mascot],[data-starfall],canvas'))) return;
    queued = window.setTimeout(() => { queued = 0; scan(); }, 80);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-to'] });
  scan();
  const ex = experiments();
  if (ex.trail) trail(true);
  if (ex.ambient) ambient(true);
}
