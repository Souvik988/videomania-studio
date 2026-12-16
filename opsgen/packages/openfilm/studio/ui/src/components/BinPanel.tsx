/**
 * The Bin (invideo's bottom-left bin, in the Opscode system): Media · Timelines · Edit Index · Markers · Effects ·
 * Transitions · Fonts · LUTs, a search, grid / list and a count. Media and the library's effects, transitions and looks
 * drag onto the timeline exactly as the library drawer's do (lib/resource-drag); Edit Index and Markers go to the
 * place on a click; fonts show in their own face.
 */
import * as React from 'react';
import { Film, Grid2x2, Image as ImageIcon, List, Music, Search, Sparkles, X } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { dragPicture, setResourceDragData, type ResourceKind } from '@/lib/resource-drag';
import { libraryDragItem, libraryUrl, nameOf, posterUrl, useLibraryIndex, type LibraryItem } from '@/lib/library';
import { useInstalledFonts } from '@/lib/use-fonts';
import type { Marker } from '@/lib/markers';
import type { MediaListing } from '@/lib/workspace-resources';
import type { TimelineBlock, TimelineTrack } from '@/lib/timeline-layout';

export type BinTab = 'media' | 'timelines' | 'index' | 'markers' | 'effects' | 'transitions' | 'fonts' | 'luts';
const TABS: { id: BinTab; label: string }[] = [
  { id: 'media', label: 'Media' }, { id: 'timelines', label: 'Timelines' }, { id: 'index', label: 'Edit Index' },
  { id: 'markers', label: 'Markers' }, { id: 'effects', label: 'Effects' }, { id: 'transitions', label: 'Transitions' },
  { id: 'fonts', label: 'Fonts' }, { id: 'luts', label: 'LUTs' },
];
const tc = (ms: number) => {
  const f = Math.floor((ms % 1000) / 40), s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};
const KIND: Record<string, ResourceKind> = { video: 'video', image: 'image', audio: 'audio', page: 'mg' };

function libDrag(item: LibraryItem, name: string) {
  const drag = libraryDragItem(item, name);
  return drag ? (e: React.DragEvent) => { setResourceDragData(e.dataTransfer, drag); dragPicture(e); e.dataTransfer.effectAllowed = 'copyMove'; } : undefined;
}

export function BinPanel({ tab, onTab, onClose, listing, tracks, markers, onSeek, onSelect, totalMs, projectId, query = '', onSource }: {
  tab: BinTab; onTab: (tab: BinTab) => void; onClose: () => void;
  listing: MediaListing | null; tracks: readonly TimelineTrack[]; markers: readonly Marker[];
  onSeek: (ms: number) => void; onSelect: (block: TimelineBlock) => void; totalMs: number; projectId: string;
  /** a search to open with (the Store's "Open in Bin" names the pack's group) */
  query?: string;
  /** a media file opened in the Source monitor (double-click) */
  onSource?: (file: { path: string; name: string; kind: 'video' | 'image' | 'audio' }) => void;
}) {
  const lang = useLanguage();
  const index = useLibraryIndex();
  const fonts = useInstalledFonts();
  const [q, setQ] = React.useState(query);
  React.useEffect(() => setQ(query), [query]);
  const [view, setView] = React.useState<'grid' | 'list'>('grid');
  const [picked, setPicked] = React.useState<string | null>(null);
  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());

  const cat = tab === 'effects' ? 'effect' : tab === 'transitions' ? 'transition' : tab === 'luts' ? 'filter' : null;
  const libItems = cat ? (index?.items ?? []).filter((i) => i.cat === cat && match(`${nameOf(i.name, lang)} ${i.group} ${(i.tags ?? []).join(' ')}`)) : [];
  const groups = new Map<string, LibraryItem[]>();
  for (const i of libItems) groups.set(i.group, [...(groups.get(i.group) ?? []), i]);
  const media = (listing?.files ?? []).filter((f) => KIND[f.kind] && match(f.name));
  const blocks = tracks.flatMap((tr) => tr.blocks.map((b) => ({ b, tr }))).filter(({ b }) => b.endMs > b.startMs && match(b.title || b.kind)).sort((a, b) => a.b.startMs - b.b.startMs);
  const fontList = (fonts ?? []).filter((f) => match(f.family)).slice(0, 600);
  const count = tab === 'media' ? `${media.length} items` : tab === 'index' ? `${blocks.length} clips` : tab === 'markers' ? `${markers.length} markers`
    : tab === 'fonts' ? `${fonts?.length ?? 0} fonts` : tab === 'timelines' ? '1 timeline' : `${libItems.length} ${tab === 'luts' ? 'LUTs' : tab}`;

  const tile = (key: string, title: string, pic: React.ReactNode, drag?: (e: React.DragEvent) => void, sub?: string, open?: () => void) => view === 'grid' ? (
    <div key={key} className="oc-pick min-w-0 cursor-grab rounded-[8px] p-1 hover:bg-[var(--oc-accent)]" draggable={Boolean(drag)} onDragStart={drag} onDoubleClick={open}
      aria-selected={picked === key} onClick={() => setPicked(key)} title={title}>
      <div className="oc-thumb">{pic}</div>
      <div className="oc-cap">{title}</div>
      {sub ? <div className="oc-mono truncate text-[10.5px] text-[var(--oc-subtle)]">{sub}</div> : null}
    </div>
  ) : (
    <div key={key} className="oc-row cursor-grab" draggable={Boolean(drag)} onDragStart={drag} onDoubleClick={open} aria-selected={picked === key} onClick={() => setPicked(key)}>
      <div className="oc-tile">{pic}</div><span className="truncate">{title}</span>{sub ? <span className="meta">{sub}</span> : null}
    </div>
  );
  const poster = (i: LibraryItem) => i.filter && i.sample
    ? <img alt="" loading="lazy" src={libraryUrl(i.sample)} style={{ filter: i.filter }} />
    : <img alt="" loading="lazy" src={posterUrl(i)} onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />;

  return (
    <div data-bin-panel="" data-px-reveal="" className="oc oc-panel flex h-full min-h-0 flex-col overflow-hidden">
      <div className="oc-head gap-1 px-1.5">
        <div className="oc-tabs flex-1" role="tablist">
          {TABS.map((t) => <button key={t.id} type="button" role="tab" className="oc-tab" aria-selected={tab === t.id} onClick={() => { onTab(t.id); setPicked(null); }}>{t.label}</button>)}
        </div>
        <button type="button" className="oc-ib" aria-label="Close bin" onClick={onClose}><X size={14} /></button>
      </div>
      <div className="flex items-center gap-2 px-2 py-2">
        <div className="relative flex-1">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--oc-subtle)]" />
          <input className="oc-input pl-8" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Search ${tab}`} />
        </div>
      </div>
      <div key={tab} className="oc-stagger min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {tab === 'media' ? (
          media.length ? <div className={view === 'grid' ? 'oc-grid' : 'flex flex-col'} style={{ ['--min' as string]: '120px' }}>
            {media.map((f) => tile(f.path, f.name,
              f.kind === 'audio' ? <div className="grid h-full w-full place-items-center text-[var(--oc-muted)]"><Music size={16} /></div>
                : f.kind === 'image' || f.kind === 'video' ? <img alt="" loading="lazy" src={`/api/projects/${encodeURIComponent(projectId)}/media?what=poster&path=${encodeURIComponent(f.path)}`} />
                : <div className="grid h-full w-full place-items-center text-[var(--oc-muted)]"><ImageIcon size={16} /></div>,
              (e) => { setResourceDragData(e.dataTransfer, { path: f.path, name: f.name, kind: KIND[f.kind]!, dir: f.dir, size: f.size, mtimeMs: f.mtimeMs, ...(f.durationMs ? { durationMs: f.durationMs } : {}) }); e.dataTransfer.effectAllowed = 'copyMove'; },
              f.durationMs ? tc(f.durationMs) : f.kind,
              onSource && (f.kind === 'video' || f.kind === 'image' || f.kind === 'audio') ? () => onSource({ path: f.path, name: f.name, kind: f.kind as 'video' | 'image' | 'audio' }) : undefined))}
          </div> : <div className="oc-empty"><b>No media yet</b>Import clips from the rail's Media, or drop files on the timeline.</div>
        ) : tab === 'timelines' ? (
          <div className="oc-row" aria-selected><Film size={14} /><span>Main Timeline</span><span className="meta">{tc(totalMs)}</span></div>
        ) : tab === 'index' ? (
          blocks.length ? <div className="flex flex-col">
            <div className="grid grid-cols-[34px_1fr_60px_88px_88px] gap-2 px-2 pb-1 text-[11.5px] text-[var(--oc-muted)]"><span>#</span><span>Clip</span><span>Track</span><span>In</span><span>Out</span></div>
            {blocks.map(({ b, tr }, n) => (
              <button key={b.id} type="button" className="oc-row grid grid-cols-[34px_1fr_60px_88px_88px] gap-2 text-left" onClick={() => { onSeek(b.startMs); onSelect(b); }}>
                <span className="oc-mono text-[11px] text-[var(--oc-subtle)]">{n + 1}</span><span className="truncate">{b.title || b.kind}</span>
                <span className="oc-mono text-[11px] text-[var(--oc-muted)]">{tr.badge ?? tr.name ?? ''}</span>
                <span className="oc-mono text-[11px]">{tc(b.startMs)}</span><span className="oc-mono text-[11px]">{tc(b.endMs)}</span>
              </button>
            ))}
          </div> : <div className="oc-empty"><b>No clips on this timeline</b>Clips you place show up here in order.</div>
        ) : tab === 'markers' ? (
          markers.length ? <div className="flex flex-col">{markers.filter((m) => match(m.name ?? '')).map((m) => (
            <button key={m.id} type="button" className="oc-row text-left" onClick={() => onSeek(m.t * 1000)}>
              <span className="oc-dot" style={{ borderRadius: 2, background: 'var(--oc-fg)' }} /><span className="truncate">{m.name || 'Marker'}</span>
              <span className="meta">{m.clip ? 'on clip · ' : ''}{tc(m.t * 1000)}</span>
            </button>))}</div>
            : <div className="oc-empty"><b>No markers yet</b>Press <span className="oc-kbd">M</span> to add a marker at the playhead.</div>
        ) : tab === 'fonts' ? (
          fonts === null ? <div className="grid place-items-center py-10"><span className="oc-px" style={{ ['--c' as string]: '6px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span></div>
            : <div className={view === 'grid' ? 'oc-grid' : 'flex flex-col'} style={{ ['--min' as string]: '140px' }}>
              {fontList.map((f) => tile(f.family, f.family, <div className="grid h-full w-full place-items-center text-[20px] text-[var(--oc-fg)]" style={{ fontFamily: `"${f.family}"` }}>Sample</div>))}
            </div>
        ) : (
          libItems.length ? [...groups].map(([g, items]) => (
            <section key={g} className="mb-3">
              <div className="oc-section mt-1 capitalize">{g.replace(/[-_]/g, ' ')}</div>
              <div className={view === 'grid' ? 'oc-grid' : 'flex flex-col'} style={{ ['--min' as string]: '128px' }}>
                {items.map((i) => tile(i.id, nameOf(i.name, lang), poster(i), libDrag(i, nameOf(i.name, lang)), i.by ? `by ${i.by}` : undefined))}
              </div>
            </section>
          )) : index === null ? <div className="grid place-items-center py-10"><span className="oc-px" style={{ ['--c' as string]: '6px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span></div>
            : <div className="oc-empty"><b>Nothing here</b>{q ? 'No match for the search.' : 'The library has none of these yet.'}</div>
        )}
      </div>
      <div className="flex items-center gap-1 border-t border-[var(--oc-border)] px-2 py-1.5">
        <button type="button" className="oc-ib" aria-pressed={view === 'grid'} aria-label="Grid" onClick={() => setView('grid')}><Grid2x2 size={13} /></button>
        <button type="button" className="oc-ib" aria-pressed={view === 'list'} aria-label="List" onClick={() => setView('list')}><List size={13} /></button>
        <span className="oc-mono ml-1 text-[11px] text-[var(--oc-muted)]">{count}</span>
        {cat ? <span className="ml-auto flex items-center gap-1 text-[11.5px] text-[var(--oc-subtle)]"><Sparkles size={12} /> drag onto the timeline</span> : null}
      </div>
    </div>
  );
}
