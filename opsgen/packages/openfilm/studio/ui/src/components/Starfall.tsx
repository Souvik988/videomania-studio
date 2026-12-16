/**
 * The editor's living background (Create home, Agent mode): pixel stars falling at a slant with short trails that
 * flee from the pointer, tiny film frames drifting by, ember comets streaking across with long pixel tails and bursting
 * into rings of cells, and a ring of pixels wherever the person presses. It speeds up and burns hotter while the agent works (`busy`), and rests when it does not.
 * Opscode palette (ember / red / peach on graphite), ~30 fps, paused when the tab is hidden; reduced motion: none.
 */
import * as React from 'react';

type Star = { x: number; y: number; v: number; s: number; c: string; tw: number };
type Frame = { x: number; y: number; v: number; w: number };

export function Starfall({ busy = false }: { busy?: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const busyRef = React.useRef(busy);
  busyRef.current = busy;
  React.useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let W = 0, H = 0, raf = 0, last = 0, cometAt = performance.now() + 1500, ox = 0, oy = 0;
    /* the pointer: stars flee from it; a press sends a ring of pixels out */
    let mx = -9999, my = -9999;
    type Comet = { x: number; y: number; vx: number; vy: number; tail: { x: number; y: number }[]; life: number };
    type Ring = { x: number; y: number; r: number; life: number; c: string };
    const comets: Comet[] = [], rings: Ring[] = [];
    const dark = () => document.documentElement.dataset.theme !== 'light';
    const pal = ['#ff6a3d', '#ff3b30', '#ffb48a', '#ff8a5c'];
    let stars: Star[] = [], frames: Frame[] = [];
    const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
    const lay = () => {
      const r = cv.parentElement!.getBoundingClientRect();
      W = Math.max(1, Math.floor(r.width)); H = Math.max(1, Math.floor(r.height));
      cv.width = W; cv.height = H; ox = r.left; oy = r.top;
      const n = Math.round((W * H) / 4200);
      stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.3 + Math.random() * 1.2, s: Math.random() > 0.8 ? 3 : Math.random() > 0.5 ? 2 : 1, c: pal[(Math.random() * pal.length) | 0]!, tw: Math.random() * 6 }));
      frames = Array.from({ length: Math.max(4, Math.round(W / 170)) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.15 + Math.random() * 0.3, w: 14 + ((Math.random() * 3) | 0) * 4 }));
    };
    lay();
    const ro = new ResizeObserver(lay);
    ro.observe(cv.parentElement!);
    const move = (e: PointerEvent) => { mx = e.clientX - ox; my = e.clientY - oy; };
    const press = (e: PointerEvent) => { if (rings.length < 8) rings.push({ x: e.clientX - ox, y: e.clientY - oy, r: 2, life: 1, c: '#ff6a3d' }); };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', press, { passive: true });
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || now - last < 33) return;
      last = now;
      const hot = busyRef.current ? 2.4 : 1, d = dark();
      ctx.clearRect(0, 0, W, H);
      /* stars: a slanted fall with a 3-cell trail, twinkling in steps */
      for (const s of stars) {
        s.y += s.v * hot; s.x -= s.v * 0.35 * hot;
        /* they flee the pointer */
        const dx = s.x - mx, dy = s.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 14400 && d2 > 1) { const f = (1 - Math.sqrt(d2) / 120) * 3.2; s.x += (dx / Math.sqrt(d2)) * f; s.y += (dy / Math.sqrt(d2)) * f; }
        if (s.y > H + 6 || s.x < -6) { s.y = -6; s.x = Math.random() * (W + 80); }
        const on = Math.floor(now / 160 + s.tw) % 7 !== 0;
        for (let k = 0; k < 3; k++) {
          ctx.globalAlpha = (on ? 0.9 : 0.4) * (1 - k / 3) * (d ? 1 : 0.6) * (busyRef.current ? 1 : 0.8);
          ctx.fillStyle = s.c;
          ctx.fillRect(Math.round(s.x + k * s.v * 1.4), Math.round(s.y - k * s.v * 4), s.s, s.s);
        }
      }
      /* film frames drifting: a hollow rectangle with sprocket pixels */
      ctx.globalAlpha = d ? 0.24 : 0.12;
      ctx.fillStyle = d ? '#ffffff' : '#000000';
      for (const f of frames) {
        f.x += f.v * hot; if (f.x > W + 40) { f.x = -40; f.y = Math.random() * H; }
        const x = Math.round(f.x), y = Math.round(f.y), w = f.w, h = Math.round(w * 0.7);
        ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w, y, 1, h + 1);
        for (let i = 2; i < w - 1; i += 4) { ctx.fillRect(x + i, y + 2, 2, 1); ctx.fillRect(x + i, y + h - 2, 2, 1); }
      }
      /* comets: every few seconds (often while busy) an ember comet streaks across with a long pixel tail and bursts
         into a ring of cells where it ends */
      if (now > cometAt && comets.length < 3) {
        const fromLeft = Math.random() > 0.5, sp = 7 + Math.random() * 5;
        comets.push({ x: fromLeft ? -20 : W + 20, y: Math.random() * H * 0.5, vx: (fromLeft ? 1 : -1) * sp, vy: sp * (0.35 + Math.random() * 0.3), tail: [], life: 0.5 + Math.random() * 0.45 });
        cometAt = now + (busyRef.current ? 700 : 2600) + Math.random() * 2400;
      }
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i]!;
        c.x += c.vx * hot * 0.8; c.y += c.vy * hot * 0.8;
        c.tail.unshift({ x: c.x, y: c.y }); if (c.tail.length > 26) c.tail.pop();
        c.tail.forEach((t, k) => {
          ctx.globalAlpha = (1 - k / 26) * 0.9; ctx.fillStyle = k < 3 ? '#fff4ee' : k < 9 ? '#ffb48a' : k < 17 ? '#ff6a3d' : '#ff3b30';
          const sz = k < 3 ? 4 : k < 12 ? 3 : 2; ctx.fillRect(Math.round(t.x / 2) * 2, Math.round(t.y / 2) * 2, sz, sz);
          if (k % 5 === 2 && Math.random() > 0.6 && sparks.length < 120) sparks.push({ x: t.x, y: t.y, vx: (Math.random() - 0.5) * 1.5, vy: Math.random() * 1.2, life: 0.7 });
        });
        /* it burns out at a share of the screen and bursts */
        const travelled = Math.abs(c.x - (c.vx > 0 ? -20 : W + 20)) / W;
        if (travelled > c.life || c.y > H) { rings.push({ x: c.x, y: c.y, r: 2, life: 1, c: '#ffb48a' }); for (let k = 0; k < 18 && sparks.length < 140; k++) { const a = (k / 18) * Math.PI * 2; sparks.push({ x: c.x, y: c.y, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, life: 1 }); } comets.splice(i, 1); }
      }
      /* rings of pixels spreading out (a comet's end, or a press) */
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i]!;
        g.r += 4.5; g.life -= 0.035;
        if (g.life <= 0) { rings.splice(i, 1); continue; }
        const n = Math.max(12, Math.round(g.r / 3));
        ctx.globalAlpha = g.life * 0.8; ctx.fillStyle = g.c;
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; ctx.fillRect(Math.round((g.x + Math.cos(a) * g.r) / 3) * 3, Math.round((g.y + Math.sin(a) * g.r) / 3) * 3, 3, 3); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]!;
        p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 0.04;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = p.life; ctx.fillStyle = p.life > 0.6 ? '#ffb48a' : '#ff3b30';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerdown', press); };
  }, []);
  return <canvas ref={ref} aria-hidden data-starfall="" className="pointer-events-none absolute inset-0 z-[-1]" style={{ imageRendering: 'pixelated' }} />;
}
