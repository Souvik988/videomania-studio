/**
 * A clip's CSS animations as keyframe lanes over its length (components/KeyframePanel): each animation's name,
 * duration, delay, whether it loops, and its keyframe stops placed as a share (0–1) of the clip. Pure.
 */
export type KfStop = { pct: number; at: number; props: string };
export type KfLane = { name: string; dur: number; delay: number; loop: boolean; from: number; to: number; stops: KfStop[] };

const secs = (w: string) => { const m = /^(-?\d*\.?\d+)(ms|s)$/.exec(w); return m ? Number(m[1]) / (m[2] === 'ms' ? 1000 : 1) : null; };

/** Splits at top-level commas (not inside brackets: a cubic-bezier's). */
const split = (s: string) => { const out: string[] = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur); return out.map((x) => x.trim()).filter(Boolean); };

/** The stops of a @keyframes body: `from {…} 45% {…} to {…}` → [{ pct, props }]. */
export function stopsOf(body: string): { pct: number; props: string }[] {
  const out: { pct: number; props: string }[] = [];
  for (const m of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const sel of m[1]!.split(',')) {
      const k = sel.trim();
      const pct = k === 'from' ? 0 : k === 'to' ? 100 : /^\d*\.?\d+%$/.test(k) ? Number(k.slice(0, -1)) : NaN;
      if (Number.isFinite(pct)) out.push({ pct, props: m[2]!.trim().replace(/\s+/g, ' ') });
    }
  }
  return out.sort((a, b) => a.pct - b.pct);
}

export function keyframeLanes(animation: string, keyframes: Record<string, string>, clipS: number): KfLane[] {
  if (!animation || !clipS) return [];
  return split(animation).flatMap((part) => {
    const words = part.split(/\s+/);
    const name = words.find((w) => keyframes[w] != null);
    if (!name) return [];
    const times = words.map(secs).filter((n): n is number => n != null);
    const dur = times[0] ?? 0, delay = times[1] ?? 0;
    if (dur <= 0) return [];
    const loop = words.includes('infinite') || words.some((w) => /^\d+(\.\d+)?$/.test(w) && Number(w) > 1);
    const from = Math.max(0, Math.min(1, delay / clipS)), to = Math.max(0, Math.min(1, (delay + dur) / clipS));
    const stops = stopsOf(keyframes[name]!).map((s) => ({ ...s, at: Math.max(0, Math.min(1, (delay + (s.pct / 100) * dur) / clipS)) }));
    return [{ name, dur: Math.round(dur * 1000) / 1000, delay: Math.round(delay * 1000) / 1000, loop, from, to, stops }];
  });
}
