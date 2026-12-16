/**
 * The Source monitor (invideo's, Premiere's): a media file from the Bin played on its own, before it is in the film.
 * Mark In (I) and Out (O), then Insert at the playhead (a new track on top, so nothing under it moves) — a real edit.
 * The picture comes from the film's own preview origin; the scrubber is a pixel strip; the panel builds in pixels.
 */
import * as React from 'react';
import { ArrowDownToLine, Pause, Play, X } from 'lucide-react';
import type { Op } from '@/api';

const tc = (s: number, fps = 25) => {
  const f = Math.floor((s % 1) * fps), t = Math.floor(s);
  return `${String(Math.floor(t / 3600)).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};
/** A project file's address on the preview origin, beside film.html. */
export function previewFileUrl(path: string): string | null {
  const frame = document.querySelector<HTMLIFrameElement>('iframe[src*="/film.html"]');
  if (!frame?.src) return null;
  try { return new URL(path.split('/').map(encodeURIComponent).join('/'), frame.src).href; } catch { return null; }
}

export function SourceMonitor({ path, name, kind, timeMs, edit, onClose, fps = 25 }: {
  path: string; name: string; kind: 'video' | 'image' | 'audio';
  timeMs: number; edit: (ops: Op[], label: string) => Promise<string | null>; onClose: () => void; fps?: number;
}) {
  const media = React.useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const [dur, setDur] = React.useState(kind === 'image' ? 5 : 0);
  const [t, setT] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [inS, setIn] = React.useState<number | null>(null);
  const [outS, setOut] = React.useState<number | null>(null);
  const [note, setNote] = React.useState<{ red: boolean; text: string } | null>(null);
  const url = previewFileUrl(path);
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'i' || e.key === 'I') { setIn(media.current?.currentTime ?? t); e.stopPropagation(); }
      if (e.key === 'o' || e.key === 'O') { setOut(media.current?.currentTime ?? t); e.stopPropagation(); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [t]);
  const a = inS ?? 0, b = outS ?? dur;
  const insert = async () => {
    const len = Math.max(1 / fps, b - a);
    const err = await edit([{ op: 'insert', clip: { src: path, time: kind === 'image' ? [len] : [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000] } as never, at: Math.round(timeMs) / 1000, track: { insert: 0 } }], 'Insert from source');
    setNote(err ? { red: true, text: err } : { red: false, text: `Inserted ${tc(len, fps)} at ${tc(timeMs / 1000, fps)}` });
  };
  const CELLS = 48;
  return (
    <div data-source-monitor="" data-px-reveal="" className="oc oc-panel absolute bottom-2 right-2 z-[7] flex w-[380px] flex-col overflow-hidden" style={{ boxShadow: 'var(--oc-shadow-overlay)' }}>
      <div className="oc-head"><span className="oc-title">Source</span><span className="oc-sub truncate">{name}</span>
        <button type="button" className="oc-ib ml-auto" aria-label="Close source" onClick={onClose}><X size={13} /></button></div>
      <div key={path} className="oc-scan relative aspect-video bg-black">
        {!url ? <div className="grid h-full place-items-center text-[12px] text-[var(--oc-muted)]">The film's preview is not open</div>
          : kind === 'image' ? <img src={url} alt="" className="h-full w-full object-contain" />
          : kind === 'audio' ? <div className="grid h-full place-items-center"><span className="oc-bars" style={{ height: 28 }}>{playing ? <><i /><i /><i /><i /></> : <><i style={{ animation: 'none', transform: 'scaleY(.3)' }} /><i style={{ animation: 'none', transform: 'scaleY(.3)' }} /></>}</span><audio ref={media} src={url} onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} /></div>
          : <video ref={media} src={url} className="h-full w-full object-contain" playsInline onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />}
      </div>
      <div className="px-2 pt-2">
        {/* the pixel scrubber: done cells ink, the marked range ember, the head blinking */}
        <div className="flex cursor-pointer gap-[2px]" role="slider" aria-label="Source position" aria-valuenow={Math.round(t)} aria-valuemax={Math.round(dur)}
          onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); const s = ((e.clientX - r.left) / r.width) * dur; if (media.current) media.current.currentTime = s; setT(s); }}>
          {Array.from({ length: CELLS }, (_, i) => {
            const at = ((i + 0.5) / CELLS) * (dur || 1), head = Math.floor((t / (dur || 1)) * CELLS) === i, inRange = (inS != null || outS != null) && at >= a && at <= b;
            return <i key={i} className="h-[10px] flex-1 rounded-[1.5px]" style={{ background: head ? 'var(--oc-ember)' : inRange ? 'rgba(255,106,61,.45)' : at <= t ? 'hsl(var(--oc-fg-hsl) / .55)' : 'hsl(var(--oc-fg-hsl) / .08)', animation: head ? 'oc-blink .8s steps(2) infinite' : undefined }} />;
          })}
        </div>
        <div className="mt-1 flex justify-between oc-mono text-[10.5px] text-[var(--oc-muted)]"><span>{tc(t, fps)}</span><span>In {inS != null ? tc(inS, fps) : '—'} · Out {outS != null ? tc(outS, fps) : '—'}</span><span>{tc(dur, fps)}</span></div>
      </div>
      {note ? <div className={`sig-box mx-2 mt-2 px-3 py-1.5 text-[12px] ${note.red ? 'red' : ''}`}><span className="sig-k">{note.red ? 'Not inserted' : 'Done'}</span> {note.text}</div> : null}
      <div className="flex items-center gap-1 p-2">
        {kind !== 'image' ? <button type="button" className="oc-ib" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { const m = media.current; if (m) { if (m.paused) void m.play(); else m.pause(); } }}>{playing ? <Pause size={13} /> : <Play size={13} />}</button> : null}
        <button type="button" className="oc-btn sm" onClick={() => setIn(media.current?.currentTime ?? t)} title="Mark In (I)">In <span className="oc-kbd">I</span></button>
        <button type="button" className="oc-btn sm" onClick={() => setOut(media.current?.currentTime ?? t)} title="Mark Out (O)">Out <span className="oc-kbd">O</span></button>
        <button type="button" className="oc-btn sm pri ml-auto" disabled={!url || (kind !== 'image' && b - a <= 0)} onClick={() => void insert()}><ArrowDownToLine size={13} /> Insert at playhead</button>
      </div>
    </div>
  );
}
