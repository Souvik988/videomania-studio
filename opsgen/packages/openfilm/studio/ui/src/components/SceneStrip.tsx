/**
 * Agent mode's scene strip: the film as a row of scenes (the picture track's clips), each a frame, its number and
 * length — no timeline to learn. A click goes there; "Ask" puts "In scene N (a–b s): " in the chat so the person
 * can say what to change in it. The scene under the playhead glows ember.
 */
import { MessageSquarePlus } from 'lucide-react';
import type { TimelineBlock, TimelineTrack } from '@/lib/timeline-layout';

/** The scenes: the clips of the track with the most picture clips (a generated film's "picture" track). */
export function scenesOfTracks(tracks: readonly TimelineTrack[]): TimelineBlock[] {
  let best: TimelineBlock[] = [];
  for (const tr of tracks) {
    const pics = tr.blocks.filter((b) => (b.kind === 'video' || b.kind === 'mg') && b.endMs - b.startMs > 150);
    if (pics.length > best.length) best = pics;
  }
  return [...best].sort((a, b) => a.startMs - b.startMs).slice(0, 60);
}

const s1 = (ms: number) => (ms / 1000).toFixed(1);

export function SceneStrip({ projectId, tracks, timeMs, onSeek, onAsk }: {
  projectId: string; tracks: readonly TimelineTrack[]; timeMs: number; onSeek: (ms: number) => void; onAsk: (text: string) => void;
}) {
  const scenes = scenesOfTracks(tracks);
  if (!scenes.length) return null;
  const frame = (b: TimelineBlock) => (b.kind === 'video' && b.src && !/\.html?$/i.test(b.src)
    ? `/api/projects/${encodeURIComponent(projectId)}/media?what=frame&path=${encodeURIComponent(b.src)}&ms=${Math.round((b.inMs ?? 0) + 200)}&w=160` : null);
  return (
    <div data-scene-strip="" className="oc oc-stagger flex gap-2 overflow-x-auto px-2 py-2" role="list" aria-label="Scenes">
      {scenes.map((b, i) => {
        const on = timeMs >= b.startMs && timeMs < b.endMs, f = frame(b);
        return (
          <div key={b.id} role="listitem" className={`oc-pick group relative w-[112px] flex-none cursor-pointer overflow-hidden rounded-[10px] border ${on ? 'sig-box' : 'border-[var(--oc-border)] bg-[var(--oc-card)]'}`}
            onClick={() => onSeek(b.startMs + 1)}>
            <div className="relative h-[62px] bg-black">
              {f ? <img src={f} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[10.5px] text-[var(--oc-muted)]">{b.title || b.kind}</div>}
              <span className="oc-mono absolute left-1 top-1 rounded-[4px] bg-black/70 px-1 text-[10px] text-white">{i + 1}</span>
            </div>
            <div className="flex items-center justify-between px-1.5 py-1">
              <span className="oc-mono text-[10.5px] text-[var(--oc-muted)]">{s1(b.endMs - b.startMs)}s</span>
              <button type="button" className="oc-ib" style={{ width: 22, height: 22 }} aria-label={`Ask about scene ${i + 1}`} title="Ask Octo about this scene"
                onClick={(e) => { e.stopPropagation(); onSeek(b.startMs + 1); onAsk(`In scene ${i + 1} (${s1(b.startMs)}–${s1(b.endMs)}s): `); }}>
                <MessageSquarePlus size={12} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
