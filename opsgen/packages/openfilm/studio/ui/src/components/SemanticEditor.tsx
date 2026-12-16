/**
 * Semantic editing (invideo's mode of the same name, in the Opscode system): the timeline becomes the film's
 * transcript, a document of words. A word is its time: a click goes there; a drag or shift-click picks a stretch;
 * Delete (or "Cut") takes that stretch out of the film, picture and sound with it (lib/transcript-cut, the same cut as
 * the captions inspector's); "Remove pauses" cuts every silence longer than you set. The word being said lights ember.
 */
import * as React from 'react';
import { Scissors, Wand2 } from 'lucide-react';
import { cutOfWords, type TranscriptWord } from '@/lib/transcript-cut';
import { pausesOf } from '@/lib/semantic';

export function SemanticEditor({ tracks, wordsOf, timeMs, onSeek, onCut }: {
  /** caption tracks: their file and name */
  tracks: readonly { src: string; label: string }[];
  wordsOf: (src: string) => TranscriptWord[];
  timeMs: number;
  onSeek: (ms: number) => void;
  onCut: (ranges: readonly { startMs: number; endMs: number }[]) => Promise<string | null>;
}) {
  const [src, setSrc] = React.useState(tracks[0]?.src ?? '');
  React.useEffect(() => { if (!tracks.some((t) => t.src === src)) setSrc(tracks[0]?.src ?? ''); }, [tracks, src]);
  const words = React.useMemo(() => (src ? wordsOf(src) : []), [src, wordsOf]);
  const [anchor, setAnchor] = React.useState<number | null>(null);
  const [picked, setPicked] = React.useState<Set<number>>(new Set());
  const [drag, setDrag] = React.useState(false);
  const [pause, setPause] = React.useState(0.6);
  const [busy, setBusy] = React.useState(false);
  const [note, setNote] = React.useState<{ red: boolean; text: string } | null>(null);
  const range = (a: number, b: number) => { const s = new Set<number>(); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) s.add(i); return s; };
  const t = timeMs / 1000;
  const cut = async (ranges: { startMs: number; endMs: number }[], what: string) => {
    if (!ranges.length) return;
    setBusy(true);
    const err = await onCut(ranges);
    setBusy(false);
    setPicked(new Set()); setAnchor(null);
    setNote(err ? { red: true, text: err } : { red: false, text: what });
  };
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && picked.size && !(e.target as HTMLElement | null)?.closest?.('input, textarea')) {
        e.preventDefault();
        void cut(cutOfWords(words, picked), `Cut ${picked.size} word${picked.size === 1 ? '' : 's'}`);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const pauses = pausesOf(words, pause);
  return (
    <div data-semantic-editor="" data-px-reveal="" className="oc absolute inset-0 z-[3] flex flex-col bg-[var(--oc-bg)]">
      <div className="oc-head gap-2">
        <span className="oc-title">Semantic Editor</span>
        {tracks.length > 1 ? (
          <div className="oc-seg">{tracks.map((tr) => <button key={tr.src} type="button" aria-pressed={src === tr.src} onClick={() => setSrc(tr.src)}>{tr.label}</button>)}</div>
        ) : <span className="oc-sub">{tracks[0]?.label ?? ''}</span>}
        <div className="ml-auto flex items-center gap-1.5">
          {busy ? <span className="oc-px" style={{ ['--c' as string]: '3px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span> : null}
          <span className="oc-sub">Pauses over</span>
          <input type="number" min={0.2} max={5} step={0.1} value={pause} onChange={(e) => setPause(Math.max(0.2, Number(e.target.value) || 0.6))} className="oc-input oc-mono" style={{ width: 62, height: 26 }} aria-label="Pause length in seconds" />
          <button type="button" className="oc-btn sm" disabled={!pauses.length || busy} onClick={() => void cut(pauses, `Removed ${pauses.length} pauses`)}><Wand2 size={13} /> Remove {pauses.length} pauses</button>
          <button type="button" className="oc-btn sm pri" disabled={!picked.size || busy} onClick={() => void cut(cutOfWords(words, picked), `Cut ${picked.size} words`)}><Scissors size={13} /> Cut {picked.size || ''}</button>
        </div>
      </div>
      {note ? <div className={`sig-box mx-3 mt-2 px-3 py-1.5 text-[12.5px] ${note.red ? 'red' : ''}`}><span className="sig-k">{note.red ? 'Not cut' : 'Done'}</span> {note.text}</div> : null}
      {!tracks.length ? (
        <div className="grid flex-1 place-items-center p-6"><div className="oc-empty max-w-[480px]"><b>No transcript yet</b>Add captions from the rail's Captions (they can be transcribed on this computer); the words show here to edit the film like a document.</div></div>
      ) : (
        <div className="min-h-0 flex-1 select-none overflow-y-auto px-6 py-4 text-[15px] leading-[30px]" onPointerUp={() => setDrag(false)} onPointerLeave={() => setDrag(false)}>
          {words.map((w, i) => {
            const now = t >= w.start && t < w.end;
            const gap = i > 0 ? w.start - words[i - 1]!.end : 0;
            return (
              <React.Fragment key={i}>
                {gap >= pause ? <span className="mx-1 inline-block rounded-[3px] px-1 align-middle oc-mono text-[10.5px] leading-4 text-[var(--oc-ember-text)]" style={{ background: 'rgba(255,106,61,.10)' }} title={`${gap.toFixed(1)}s pause`}>{gap.toFixed(1)}s</span> : null}
                <span
                  onPointerDown={(e) => { if (e.shiftKey && anchor != null) setPicked(range(anchor, i)); else { setAnchor(i); setPicked(new Set([i])); setDrag(true); onSeek(Math.round(w.start * 1000)); } }}
                  onPointerEnter={() => { if (drag && anchor != null) setPicked(range(anchor, i)); }}
                  className="cursor-text rounded-[3px] px-[2px] transition-colors duration-75"
                  style={{
                    background: picked.has(i) ? 'var(--oc-ink)' : undefined, color: picked.has(i) ? 'var(--oc-on-ink)' : undefined,
                    boxShadow: now ? 'inset 0 -2px 0 #ff6a3d' : undefined,
                  }}>{w.text}</span>{' '}
              </React.Fragment>
            );
          })}
        </div>
      )}
      <div className="flex items-center gap-2 border-t border-[var(--oc-border)] px-3 py-1 oc-mono text-[11px] text-[var(--oc-muted)]">
        <span>{words.length} words</span><span>·</span><span>{pauses.length} pauses over {pause}s</span><span className="ml-auto">drag or ⇧-click to pick · Delete cuts</span>
      </div>
    </div>
  );
}
