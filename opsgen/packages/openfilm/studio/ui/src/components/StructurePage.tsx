/**
 * The Structure page (invideo's: "the story's shape: shots boxed in their scenes, with the people, places and looks in
 * them wired in"), in the Opscode system. Every track's shots, cut into scenes where a gap of a second or more opens;
 * a strip of the cast, places, looks and things on top. Who and what is in a shot is said once per source file (every
 * shot cut from it shares it) and kept in the project's context (`.film/context.json` → CONTEXT.md, so the agent knows
 * who is where). Picking a tag lights the shots it is in; a click on a shot goes there.
 */
import * as React from 'react';
import { MapPin, Palette, Plus, Shapes, User, X } from 'lucide-react';
import { api } from '@/api';
import type { TimelineBlock, TimelineTrack } from '@/lib/timeline-layout';

type Kind = 'person' | 'place' | 'look' | 'thing';
type Tag = { kind: Kind; name: string };
const KINDS: { id: Kind; label: string; icon: React.ReactNode }[] = [
  { id: 'person', label: 'Person', icon: <User size={11} /> }, { id: 'place', label: 'Place', icon: <MapPin size={11} /> },
  { id: 'look', label: 'Look', icon: <Palette size={11} /> }, { id: 'thing', label: 'Thing', icon: <Shapes size={11} /> },
];
const ICON = Object.fromEntries(KINDS.map((k) => [k.id, k.icon])) as Record<Kind, React.ReactNode>;
const tc = (ms: number) => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
const key = (t: Tag) => `${t.kind}:${t.name.toLowerCase()}`;

/** Shots in one track, cut into scenes where a gap of a second or more opens between them. */
export function scenesOf<B extends Pick<TimelineBlock, 'startMs' | 'endMs'>>(blocks: readonly B[], gapMs = 1000): B[][] {
  const sorted = [...blocks].sort((a, b) => a.startMs - b.startMs);
  const scenes: B[][] = [];
  for (const b of sorted) {
    const last = scenes.at(-1);
    if (last && b.startMs - last.at(-1)!.endMs < gapMs) last.push(b); else scenes.push([b]);
  }
  return scenes;
}

function Tagger({ onAdd, onClose }: { onAdd: (t: Tag) => void; onClose: () => void }) {
  const [kind, setKind] = React.useState<Kind>('person');
  const [name, setName] = React.useState('');
  return (
    <div data-px-reveal="" className="oc-panel absolute left-0 top-full z-20 mt-1 w-[240px] p-2" style={{ boxShadow: 'var(--oc-shadow-overlay)' }} onClick={(e) => e.stopPropagation()}>
      <div className="oc-seg mb-2 w-full">{KINDS.map((k) => <button key={k.id} type="button" className="flex-1" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}</div>
      <div className="flex gap-1.5">
        <input autoFocus className="oc-input" placeholder={kind === 'person' ? 'Who' : kind === 'place' ? 'Where' : kind === 'look' ? 'Which look' : 'What'} value={name}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) { onAdd({ kind, name: name.trim() }); setName(''); } if (e.key === 'Escape') onClose(); }} />
        <button type="button" className="oc-btn sm pri" disabled={!name.trim()} onClick={() => { onAdd({ kind, name: name.trim() }); setName(''); }}>Add</button>
      </div>
      <div className="oc-sub mt-1.5">Goes on every shot cut from this file.</div>
    </div>
  );
}

export function StructurePage({ projectId, tracks, totalMs, timeMs, onSeek, onSelect }: {
  projectId: string; tracks: readonly TimelineTrack[]; totalMs: number; timeMs: number;
  onSeek: (ms: number) => void; onSelect?: (block: TimelineBlock) => void;
}) {
  const [ctx, setCtx] = React.useState<Record<string, unknown> | null>(null);
  const [focus, setFocus] = React.useState<string | null>(null);
  const [tagging, setTagging] = React.useState<string | null>(null);
  React.useEffect(() => {
    let live = true;
    api.context(projectId).then((c) => { if (live) setCtx((c ?? {}) as Record<string, unknown>); }, () => { if (live) setCtx({}); });
    return () => { live = false; };
  }, [projectId]);
  React.useEffect(() => {
    if (!tagging) return;
    const away = () => setTagging(null);
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, [tagging]);
  const tags = ((ctx?.tags ?? {}) as Record<string, Tag[]>);
  const save = (next: Record<string, Tag[]>) => {
    const c = { ...(ctx ?? {}), tags: next };
    setCtx(c);
    void api.putContext(projectId, c).catch(() => {});
  };
  const addTag = (src: string, t: Tag) => { const list = tags[src] ?? []; if (!list.some((x) => key(x) === key(t))) save({ ...tags, [src]: [...list, t] }); };
  const dropTag = (src: string, t: Tag) => { const list = (tags[src] ?? []).filter((x) => key(x) !== key(t)); const next = { ...tags }; if (list.length) next[src] = list; else delete next[src]; save(next); };

  const rows = tracks.map((tr) => ({ tr, blocks: tr.blocks.filter((b) => b.endMs > b.startMs) })).filter((r) => r.blocks.length);
  const shots = rows.reduce((n, r) => n + r.blocks.length, 0);
  /* the cast strip: every tag, how many shots it is in */
  const cast = new Map<string, { tag: Tag; shots: number }>();
  for (const { blocks } of rows) for (const b of blocks) for (const t of (b.src ? tags[b.src] : undefined) ?? []) {
    const k = key(t); cast.set(k, { tag: t, shots: (cast.get(k)?.shots ?? 0) + 1 });
  }
  const untagged = new Set(rows.flatMap((r) => r.blocks.filter((b) => b.src && b.kind === 'video' && !tags[b.src]).map((b) => b.src!))).size;

  return (
    <div data-structure-page="" data-px-reveal="" className="oc absolute inset-0 z-[5] flex flex-col overflow-hidden bg-[var(--oc-bg)]">
      <header className="oc-head h-auto flex-wrap gap-2 py-2">
        <span className="oc-title">Structure</span>
        <span className="oc-sub"><span className="oc-count oc-mono" data-to={String(rows.length)}>0</span> tracks · <span className="oc-count oc-mono" data-to={String(shots)}>0</span> shots · runtime <span className="oc-mono">{tc(totalMs)}</span></span>
        {untagged ? <span className="oc-tag emb ml-auto">{untagged} sources untagged</span> : null}
      </header>
      {cast.size ? (
        <div className="oc-stagger flex flex-wrap gap-1.5 border-b border-[var(--oc-border)] px-3 py-2">
          {[...cast.values()].sort((a, b) => b.shots - a.shots).map(({ tag, shots: n }) => {
            const k = key(tag);
            return (
              <button key={k} type="button" className="oc-tab" aria-pressed={focus === k} onClick={() => setFocus(focus === k ? null : k)} title={`${n} shots`}>
                <span className="inline-flex items-center gap-1">{ICON[tag.kind]}{tag.name}<span className="n">{n}</span></span>
              </button>
            );
          })}
        </div>
      ) : null}
      {!rows.length ? (
        <div className="grid flex-1 place-items-center p-6"><div className="oc-empty max-w-[460px]"><b>Nothing to break down yet.</b>The story's shape: shots boxed in their scenes, with the people, places and looks in them. It fills in as clips are placed.</div></div>
      ) : (
        <div className="oc-stagger min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {rows.map(({ tr, blocks }) => (
            <section key={tr.lane} aria-label={tr.name ?? tr.lane}>
              <div className="oc-section">{[tr.badge, tr.name].filter(Boolean).join(' ')} · {tr.kind}{tr.muted ? ' · muted' : ''}{tr.hidden ? ' · hidden' : ''}</div>
              <div className="flex flex-wrap gap-2">
                {scenesOf(blocks).map((scene, si) => (
                  <div key={si} className="rounded-[10px] border border-[var(--oc-border)] p-1.5">
                    <div className="mb-1 px-0.5 oc-mono text-[10.5px] text-[var(--oc-subtle)]">Scene {si + 1} · {tc(scene[0]!.startMs)}–{tc(scene.at(-1)!.endMs)}</div>
                    <div className="flex flex-wrap gap-1">
                      {scene.map((b) => {
                        const on = timeMs >= b.startMs && timeMs < b.endMs;
                        const its = (b.src ? tags[b.src] : undefined) ?? [];
                        const lit = focus ? its.some((t) => key(t) === focus) : false;
                        return (
                          <div key={b.id} role="button" tabIndex={0} data-structure-shot={b.id}
                            onClick={() => { onSeek(b.startMs); onSelect?.(b); }}
                            onKeyDown={(e) => { if (e.key === 'Enter') { onSeek(b.startMs); onSelect?.(b); } }}
                            className={`oc-pick relative flex w-[150px] cursor-pointer flex-col items-start rounded-[8px] border px-2 py-1.5 text-left transition-[opacity,background-color] hover:bg-[var(--oc-accent)] ${lit ? 'sig-box' : ''}`}
                            style={{ borderColor: lit ? undefined : on ? 'var(--oc-ember)' : 'var(--oc-border)', opacity: focus && !lit ? 0.35 : 1 }}>
                            <span className="w-full truncate text-[12px] font-medium">{b.title || b.kind}</span>
                            <span className="oc-mono text-[10.5px] text-[var(--oc-muted)]">{tc(b.startMs)} · {((b.endMs - b.startMs) / 1000).toFixed(1)}s</span>
                            {b.src && b.kind === 'video' ? (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {its.map((t) => (
                                  <span key={key(t)} className="oc-tag group/t" title={`${t.kind}: ${t.name}`}>{ICON[t.kind]}{t.name}
                                    <button type="button" className="hidden group-hover/t:inline" aria-label={`Remove ${t.name}`} onClick={(e) => { e.stopPropagation(); dropTag(b.src!, t); }}><X size={10} /></button></span>
                                ))}
                                <button type="button" className="oc-tag" aria-label="Tag who or what is in it" onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => { e.stopPropagation(); setTagging(tagging === b.id ? null : b.id); }}><Plus size={10} /></button>
                              </div>
                            ) : null}
                            {tagging === b.id && b.src ? <div onPointerDown={(e) => e.stopPropagation()}><Tagger onAdd={(t) => addTag(b.src!, t)} onClose={() => setTagging(null)} /></div> : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
