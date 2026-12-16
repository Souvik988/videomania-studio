/**
 * Octo, OpsGen's mascot: a crisp red octopus in an artist's beret who edits, drawn as flat vector (lib/octo.ts) so he
 * stays sharp at any size, with eight arms that act the job out. Moods follow the agent: `idle` (cycles through
 * smirks, side-eyes, the laptop, a snip, a wave), `think`, `cut`, `drag`, `type`, `celebrate`, `error`; every change
 * blends over with a bounce instead of jumping.
 * Interactive: his eyes follow the pointer, he smirks when hovered, a poke (click) squashes him — eyes squeezed shut,
 * beret hopping — then he smirks at you; poke him three times quickly and he gives you the flat unimpressed stare.
 * Smooth (every display frame, capped at 60 fps) yet light: it draws only while on screen and the tab is visible.
 * Reduced motion: one still frame, no reactions.
 */
import * as React from 'react';

import { octoSvg, type Mood } from '@/lib/octo';
export type { Mood };

export function Mascot({ mood = 'idle', size = 72, title = 'Octo' }: { mood?: Mood; size?: number; title?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const base = React.useRef(mood);
  base.current = mood;
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.innerHTML = octoSvg(base.current, 0); return; }
    let raf = 0, last = -1e9, seen = true, hover = false;
    let look: [number, number] | null = null;
    let cur: Mood = base.current, from: { mood: Mood; at: number } | null = null;
    const pokes: number[] = [];
    /* what he does now: a poke's reaction, else a smirk while hovered (when idle), else the agent's mood */
    const want = (now: number): Mood => {
      const p = pokes[pokes.length - 1] ?? -1e9;
      if (pokes.filter((x) => now - x < 1600).length >= 3 && now - p < 2600) return 'error';
      if (now - p < 520) return 'poke';
      if (now - p < 2200) return 'smirk';
      return hover && base.current === 'idle' ? 'smirk' : base.current;
    };
    const draw = (now: number) => {
      raf = 0;
      if (!seen || document.hidden) return;
      if (now - last > 15) {
        last = now;
        const m = want(now);
        if (m !== cur) { from = { mood: cur, at: now }; cur = m; }
        el.innerHTML = octoSvg(cur, now, from, { look });
      }
      raf = requestAnimationFrame(draw);
    };
    const wake = () => { if (!document.hidden && seen && !raf) raf = requestAnimationFrame(draw); };
    const io = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); wake(); });
    io.observe(el);
    /* the pointer: where he looks (within ~320px of him), whether he is hovered */
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
      look = d > 900 ? null : [dx / Math.max(d, 160), dy / Math.max(d, 160)];
      hover = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const leave = () => { look = null; hover = false; };
    const poke = () => { const now = performance.now(); pokes.push(now); if (pokes.length > 6) pokes.shift(); wake(); };
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', poke);
    document.addEventListener('visibilitychange', wake);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', poke); document.removeEventListener('visibilitychange', wake);
    };
  }, []);
  return <div ref={ref} role="img" aria-label={`${title}, ${mood}`} title="Poke Octo" data-mascot={mood} className="[&>svg]:block [&>svg]:h-full [&>svg]:w-full"
    style={{ width: size, height: size, flex: 'none', contain: 'strict', pointerEvents: 'auto', cursor: 'pointer', touchAction: 'manipulation' }} />;
}
