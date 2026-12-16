/**
 * The Color page's scopes (invideo's Scopes panel, in the Opscode system): Waveform (luma), RGB Parade and a
 * Vectorscope, of the frame under the playhead. The frame is the server's own still of the topmost picture there
 * (`/media?what=frame`, same origin, so its pixels can be read); while playing it refreshes about twice a second.
 * It reads the source picture, before the clip's grade.
 */
import * as React from 'react';
import type { TimelineBlock, TimelineTrack } from '@/lib/timeline-layout';

type Mode = 'waveform' | 'parade' | 'vector';
const W = 320, H = 150;

/** The picture under the playhead: the first track (top) whose video or image clip covers it. */
export function pictureAt(tracks: readonly TimelineTrack[], ms: number): TimelineBlock | null {
  const under = tracks.filter((tr) => !tr.hidden).flatMap((tr) => tr.blocks.filter((x) => x.kind === 'video' && x.src && !x.off && ms >= x.startMs && ms < x.endMs));
  /* footage first: an overlay still (grain, paper, a flash) on top is not what is graded */
  return under.find((b) => /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(b.src!)) ?? under[0] ?? null;
}

function draw(ctx: CanvasRenderingContext2D, data: ImageData, mode: Mode, dark: boolean) {
  const { width: w, height: h, data: px } = data;
  ctx.clearRect(0, 0, W, H);
  /* graticule: hairlines at 0, 25, 50, 75, 100 */
  ctx.fillStyle = dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)';
  if (mode === 'vector') {
    ctx.beginPath(); ctx.arc(W / 2, H / 2, H / 2 - 6, 0, Math.PI * 2); ctx.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; ctx.stroke();
    ctx.fillRect(W / 2, 6, 1, H - 12); ctx.fillRect(W / 2 - H / 2 + 6, H / 2, H - 12, 1);
  } else for (const q of [0, 0.25, 0.5, 0.75, 1]) ctx.fillRect(0, Math.round(4 + (H - 8) * (1 - q)), W, 1);
  const img = ctx.getImageData(0, 0, W, H);
  const out = img.data;
  const plot = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    const X = Math.round(x), Y = Math.round(y);
    if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    const i = (Y * W + X) * 4;
    out[i] = Math.min(255, out[i]! + r * a); out[i + 1] = Math.min(255, out[i + 1]! + g * a); out[i + 2] = Math.min(255, out[i + 2]! + b * a); out[i + 3] = Math.min(255, out[i + 3]! + 255 * a);
  };
  const ink = dark ? [235, 235, 238] : [20, 22, 26];
  const step = Math.max(1, Math.floor((w * h) / 22000));
  for (let p = 0; p < w * h; p += step) {
    const x = p % w, i = p * 4, r = px[i]!, g = px[i + 1]!, b = px[i + 2]!;
    const y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (mode === 'waveform') plot((x / w) * W, 4 + (H - 8) * (1 - y), ink[0]!, ink[1]!, ink[2]!, 0.18);
    else if (mode === 'parade') {
      const third = W / 3, X = (x / w) * third;
      plot(X, 4 + (H - 8) * (1 - r / 255), 255, 70, 60, 0.22);
      plot(third + X, 4 + (H - 8) * (1 - g / 255), 60, 200, 110, 0.22);
      plot(2 * third + X, 4 + (H - 8) * (1 - b / 255), 80, 130, 255, 0.22);
    } else {
      const cb = -0.1146 * r - 0.3854 * g + 0.5 * b, cr = 0.5 * r - 0.4542 * g - 0.0458 * b;
      plot(W / 2 + (cb / 128) * (H / 2 - 6), H / 2 - (cr / 128) * (H / 2 - 6), ink[0]!, ink[1]!, ink[2]!, 0.25);
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function ColorScopes({ projectId, tracks, timeMs, playing }: {
  projectId: string; tracks: readonly TimelineTrack[]; timeMs: number; playing: boolean;
}) {
  const [mode, setMode] = React.useState<Mode>('waveform');
  const [busy, setBusy] = React.useState(false);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const frame = React.useRef<ImageData | null>(null);
  const block = pictureAt(tracks, timeMs);
  /* while playing, ask for a new frame at most twice a second */
  const ms = playing ? Math.floor(timeMs / 500) * 500 : Math.round(timeMs);
  const src = block?.src
    ? `/api/projects/${encodeURIComponent(projectId)}/media?what=frame&path=${encodeURIComponent(block.src)}&ms=${Math.max(0, Math.round((block.inMs ?? 0) + (ms - block.startMs) * (block.speed ?? 1)))}&w=320`
    : null;
  const paint = React.useCallback(() => {
    const c = canvas.current, f = frame.current;
    const ctx = c?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    if (!f) { ctx.clearRect(0, 0, W, H); return; }
    draw(ctx, f, mode, document.documentElement.dataset.theme === 'dark');
  }, [mode]);
  React.useEffect(() => {
    if (!src) { frame.current = null; paint(); return; }
    let live = true;
    const t = setTimeout(() => {
      setBusy(true);
      const img = new Image();
      img.onload = () => {
        if (!live) return;
        const off = document.createElement('canvas');
        off.width = img.naturalWidth; off.height = img.naturalHeight;
        const o = off.getContext('2d', { willReadFrequently: true });
        if (o) { o.drawImage(img, 0, 0); frame.current = o.getImageData(0, 0, off.width, off.height); }
        setBusy(false); paint();
      };
      img.onerror = () => { if (live) { setBusy(false); frame.current = null; paint(); } };
      img.src = src;
    }, playing ? 0 : 120);
    return () => { live = false; clearTimeout(t); };
  }, [src, playing, paint]);
  React.useEffect(paint, [paint]);
  return (
    <div data-color-scopes="" data-px-reveal="" className="oc oc-panel absolute bottom-2 left-2 z-[6] w-[338px] overflow-hidden">
      <div className="oc-head">
        <span className="oc-title">Scopes</span>
        {busy ? <span className="oc-px" style={{ ['--c' as string]: '3px' }} aria-label="Reading the frame">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span> : null}
        <div className="oc-seg ml-auto">
          {(['waveform', 'parade', 'vector'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'waveform' ? 'Waveform' : m === 'parade' ? 'Parade' : 'Vector'}</button>
          ))}
        </div>
      </div>
      <div key={src ?? 'none'} className="oc-scan relative p-2" data-busy={busy}>
        <canvas ref={canvas} width={W} height={H} className="block h-[150px] w-[320px]" style={{ imageRendering: 'pixelated' }} />
        {!block ? <div className="absolute inset-2 grid place-items-center text-[12px] text-[var(--oc-muted)]">No picture under the playhead</div> : null}
        <div className="mt-1 flex justify-between oc-mono text-[10.5px] text-[var(--oc-subtle)]"><span>{block?.title ?? '—'}</span><span>source frame</span></div>
      </div>
    </div>
  );
}
