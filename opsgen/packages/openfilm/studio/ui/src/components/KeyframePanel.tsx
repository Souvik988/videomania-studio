/**
 * The Keyframe tab (invideo's Inspector → Keyframe): the picked clip's animations drawn as lanes over its length, each
 * keyframe a pixel diamond at its time (the clip's CSS `animation`, its @keyframes from the film). A click on a
 * diamond goes there. Read here; motion is set in Properties → Motion or by the agent (`opsgen edit kf`).
 */
import { X } from 'lucide-react';
import { declarations } from '../../../../src/film-doc.mjs';
import { keyframeLanes, type KfLane } from '@/lib/keyframe-lanes';
import type { TimelineBlock } from '@/lib/timeline-layout';

export function KeyframePanel({ block, style, keyframes, timeMs, onSeek, onClose }: {
  block: TimelineBlock | null; style: string; keyframes: Record<string, string>;
  timeMs: number; onSeek: (ms: number) => void; onClose: () => void;
}) {
  const anim = declarations(style).filter(([k]) => k === 'animation').map(([, v]) => v).join(', ');
  const lenS = block ? (block.endMs - block.startMs) / 1000 : 0;
  const lanes: KfLane[] = block ? keyframeLanes(anim, keyframes, lenS) : [];
  const head = block && lenS ? (timeMs - block.startMs) / 1000 / lenS : -1;
  return (
    <div data-keyframe-panel="" data-px-reveal="" className="oc oc-panel absolute bottom-2 left-1/2 z-[7] w-[min(640px,90%)] -translate-x-1/2 overflow-hidden" style={{ boxShadow: 'var(--oc-shadow-overlay)' }}>
      <div className="oc-head"><span className="oc-title">Keyframe</span><span className="oc-sub truncate">{block ? block.title || block.kind : 'Select a clip to see its keyframes'}</span>
        <button type="button" className="oc-ib ml-auto" aria-label="Close keyframes" onClick={onClose}><X size={13} /></button></div>
      <div className="oc-stagger p-2">
        {!block ? <div className="oc-empty"><b>Select a clip to edit its keyframes</b>Its animations show here as lanes.</div>
          : !lanes.length ? <div className="oc-empty"><b>No keyframes on this clip</b>Add motion in Properties → Motion, or ask the agent (<span className="oc-mono">opsgen edit kf</span>).</div>
          : lanes.map((l) => (
            <div key={l.name} className="mb-1.5 grid grid-cols-[130px_1fr] items-center gap-2">
              <div className="min-w-0"><div className="truncate oc-mono text-[11.5px]">{l.name}</div><div className="oc-mono text-[10.5px] text-[var(--oc-subtle)]">{l.dur}s{l.delay ? ` +${l.delay}s` : ''}{l.loop ? ' · loop' : ''}</div></div>
              <div className="relative h-6 rounded-[6px] bg-[var(--oc-secondary)]">
                <div className="oc-grow absolute inset-y-[10px] rounded-[1px] bg-[hsl(var(--oc-fg-hsl)/.25)]" style={{ left: `${l.from * 100}%`, width: `${Math.max(0.5, (l.to - l.from) * 100)}%` }} />
                {l.stops.map((s, i) => (
                  <button key={i} type="button" title={`${Math.round(s.pct)}% · ${(s.at * lenS).toFixed(2)}s · ${s.props}`} onClick={() => onSeek(block.startMs + s.at * lenS * 1000)}
                    className="absolute top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px] transition-transform hover:scale-150"
                    style={{ left: `${s.at * 100}%`, background: Math.abs(s.at - head) < 0.02 ? '#ff6a3d' : 'var(--oc-fg)' }} />
                ))}
                {head >= 0 && head <= 1 ? <div className="absolute inset-y-0 w-[2px] bg-[#ff6a3d]" style={{ left: `${head * 100}%` }} /> : null}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
