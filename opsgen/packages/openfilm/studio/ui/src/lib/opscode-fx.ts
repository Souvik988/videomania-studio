/**
 * The Opscode system's pixels (skill opscode-design, motion.md + signals.md §13), for all of Studio:
 *  - the notch pixel wave: on hover (soft) and press (strong) a compact control fills with black / dark-red cells that
 *    fade out from the pointer while a few burn red, ember and peach;
 *  - the signal field: every `.sig-box` (ember; `.red` for errors / needs you) carries a slow pixel field behind its
 *    content, sweeping left to right, invisible on the left 38% so its text stays readable.
 * Both skip disabled controls and `prefers-reduced-motion` (the field draws one still frame).
 */

const HOVER = '.oc-btn, .oc-tab, .oc-ib, .oc-seg button, [data-edit-page], [data-studio-left-rail] button, .oc-tools .oc-ib';
const PRESS = `${HOVER}, .oc-row, .oc-pick`;
const PAL = ['#000', '#050101', '#0d0302', '#1a0604', '#2b0905'];
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type Canv = HTMLCanvasElement & { _raf?: number };

export function pxBurst(el: HTMLElement, x: number, y: number, strong: boolean, startedAt = performance.now(), glint = false): void {
  if (reduced() || (el as HTMLButtonElement).disabled || el.hasAttribute('disabled')) return;
  const r = el.getBoundingClientRect();
  if (r.width < 12 || r.height < 12) return;
  el.classList.add('pxh');
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  let cv = el.querySelector(':scope > canvas.pxfx') as Canv | null;
  if (!cv) { cv = document.createElement('canvas') as Canv; cv.className = 'pxfx'; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv); }
  cancelAnimationFrame(cv._raf ?? 0);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = Math.ceil(r.width), H = Math.ceil(r.height), cell = H > 56 ? 6 : 4;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ox = Math.max(0, Math.min(W, x - r.left)), oy = Math.max(0, Math.min(H, y - r.top));
  const SPREAD = glint ? 1000 : strong ? 170 : 230, JIT = glint ? 160 : strong ? 70 : 100, FADE = glint ? 420 : strong ? 190 : 230, HOT = glint ? 0.2 : strong ? 0.3 : 0.11;
  const max = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) || 1;
  const cells: { x: number; y: number; at: number; base: string; hot: string | null }[] = [];
  for (let cy = 0; cy < H; cy += cell) for (let cx = 0; cx < W; cx += cell) {
    const d = Math.hypot(cx + cell / 2 - ox, cy + cell / 2 - oy) / max, rn = Math.random();
    cells.push({ x: cx, y: cy, at: d * SPREAD + rn * JIT, base: PAL[(Math.random() * PAL.length) | 0]!,
      hot: rn > 1 - HOT ? (rn > 1 - HOT * 0.3 ? '#ffb48a' : rn > 1 - HOT * 0.6 ? '#ff6a3d' : '#ff3b30') : null });
  }
  const canvas = cv;
  const step = (now: number) => {
    const t = now - startedAt;
    let live = 0;
    g.clearRect(0, 0, W, H);
    for (const c of cells) {
      const k = (t - c.at) / FADE;
      if (k >= 1) continue;
      live++;
      if (glint) {
        if (k < 0) continue;
        g.globalAlpha = Math.sin(Math.PI * k) * (c.hot ? 1 : 0.5);
        g.fillStyle = c.hot ? (c.hot === '#ff3b30' ? '#ff6a3d' : c.hot) : '#ff3b30';
        g.fillRect(c.x, c.y, cell - 1, cell - 1);
        continue;
      }
      if (k < 0) { g.globalAlpha = 1; g.fillStyle = c.base; g.fillRect(c.x, c.y, cell, cell); continue; }
      g.globalAlpha = 1 - k;
      g.fillStyle = c.hot && k < 0.6 ? c.hot : c.base;
      g.fillRect(c.x + k * 1.2, c.y + k * 1.2, cell - k * 2.4, cell - k * 2.4);
    }
    g.globalAlpha = 1;
    if (live) canvas._raf = requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  };
  canvas._raf = requestAnimationFrame(step);
}

/** The slow ember (or red) pixel field behind a signal box's content. */
export function mountSignalField(el: HTMLElement & { _sig?: boolean }): void {
  if (el._sig) return;
  el._sig = true;
  const cv = document.createElement('canvas');
  cv.className = 'sigfx';
  cv.setAttribute('aria-hidden', 'true');
  el.appendChild(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const P = 7, C = 5, red = el.classList.contains('red');
  const pal = red ? ['#ff3b30', '#ff5a3c', '#ff8a80'] : ['#ff6a3d', '#ff8a5c', '#ffb48a'];
  let W = 0, H = 0, last = 0;
  const t0 = performance.now() - rnd(el.className.length) * 4000;
  const lay = () => { const d = Math.min(2, devicePixelRatio || 1); W = el.clientWidth; H = el.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const draw = (now: number) => {
    const dark = document.documentElement.dataset.theme === 'dark', t = reduced() ? 1800 : now - t0;
    ctx.clearRect(0, 0, W, H);
    const cols = Math.ceil(W / P), rows = Math.ceil(H / P), sweep = ((t % 5200) / 5200) * (cols + 30) - 15, tick = Math.floor(t / 260);
    for (let c = 0; c < cols; c++) {
      const fx = c / Math.max(1, cols - 1), mask = fx < 0.38 ? 0 : Math.min(1, (fx - 0.38) / 0.42);
      if (!mask) continue;
      for (let r = 0; r < rows; r++) {
        const n = rnd(c * 31 + r * 17);
        if (n < 0.42) continue;
        const band = Math.max(0, 1 - Math.abs(c - sweep + r * 0.6) / 7), tw = rnd(c * 7 + r * 13 + tick * 3.1) > 0.965 ? 0.55 : 0;
        const a = mask * ((dark ? 0.16 : 0.1) * n + band * (dark ? 0.75 : 0.5) + tw * (dark ? 0.8 : 0.5));
        if (a < 0.03) continue;
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillStyle = band > 0.6 ? pal[2]! : band > 0.25 || tw ? pal[1]! : pal[0]!;
        ctx.fillRect(c * P + 1, r * P + 1, C, C);
      }
    }
    ctx.globalAlpha = 1;
  };
  let seen = true, raf = 0;
  const loop = (now: number) => {
    raf = 0;
    if (!el.isConnected || !seen || document.hidden) return;
    if (now - last > 33) { draw(now); last = now; }
    if (!reduced()) raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(el);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && seen && !raf && el.isConnected) raf = requestAnimationFrame(loop); });
  lay(); draw(performance.now()); raf = requestAnimationFrame(loop);
  new ResizeObserver(() => { if (el.isConnected) { lay(); draw(performance.now()); } }).observe(el);
}

/** Parts of the page that redraw themselves many times a second: DOM watchers ignore them. */
export const QUIET = '[data-mascot],[data-starfall],canvas';

let started = false;
/** Starts both for the whole document; safe to call more than once. */
export function startOpscodeFx(): void {
  if (started || typeof document === 'undefined') return;
  started = true;
  const lastHover = new WeakMap<Element, number>();
  document.addEventListener('pointerover', (e) => {
    const el = (e.target as Element | null)?.closest?.(HOVER) as HTMLElement | null;
    if (!el || el.contains(e.relatedTarget as Node | null)) return;
    const now = performance.now();
    if (now - (lastHover.get(el) ?? 0) < 250) return;
    lastHover.set(el, now);
    pxBurst(el, e.clientX, e.clientY, false);
  });
  document.addEventListener('pointerdown', (e) => {
    const el = (e.target as Element | null)?.closest?.(PRESS) as HTMLElement | null;
    if (!el || e.button) return;
    pxBurst(el, e.clientX, e.clientY, true);
  });
  /* one scan per burst of changes, never per change; animations that redraw themselves (Octo, canvases) are skipped */
  let queued = 0;
  const mountAll = () => { queued = 0; document.querySelectorAll<HTMLElement>('.sig-box').forEach(mountSignalField); };
  new MutationObserver((recs) => {
    if (queued || recs.every((r) => (r.target as Element).closest?.(QUIET))) return;
    queued = window.setTimeout(mountAll, 120);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  mountAll();
}
