/**
 * The Project page (invideo's project workspace, in the Opscode system): a left list — Overview, Context, Briefs,
 * Store, Edits, Exports — and one section at a time on the right.
 *  - Context: what the agents read (studio/server/context.mjs → .film/CONTEXT.md): about, rules, review agents,
 *    world building, inspiration, visual language & brand, knowledge bank.
 *  - Briefs: a scene, an episode — what to make, with a status, so an agent picks up where it left off.
 *  - Store: OpsGen's library as packs (a kit, a LUT pack, a transitions pack…): a preview, what is inside, tags, and
 *    "Open in Bin" to drag them in.
 * Saves as you type (debounced), one PUT of the whole context.
 */
import * as React from 'react';
import { BookOpen, Boxes, Clapperboard, FileText, LayoutGrid, Music, Plus, Store, Trash2, Upload, X } from 'lucide-react';
import { api } from '@/api';
import { useLanguage } from '@/i18n';
import { nameOf, posterUrl, libraryUrl, previewUrl, useLibraryIndex, type LibraryCategory, type LibraryItem } from '@/lib/library';
import type { TimelineTrack } from '@/lib/timeline-layout';
import type { BinTab } from './BinPanel';
import { placeClips, toFcpxml, toOtio, toXmeml, type InterchangeInput } from '@/lib/interchange';
import { experiments, pxRain, setExperiment, type Experiment } from '@/lib/opscode-motion';

type Entry = { id: string; title: string; body: string };
type Brief = Entry & { status: 'todo' | 'doing' | 'done' };
type Ctx = { about: string; rules: string; followAgents: boolean; review: Entry[]; world: Entry[]; inspiration: Entry[]; brand: Entry[]; knowledge: Entry[]; briefs: Brief[] };
type ListKey = 'review' | 'world' | 'inspiration' | 'brand' | 'knowledge';
const EMPTY: Ctx = { about: '', rules: '', followAgents: true, review: [], world: [], inspiration: [], brand: [], knowledge: [], briefs: [] };
const LISTS: { key: ListKey; title: string; hint: string }[] = [
  { key: 'review', title: 'Review Agents', hint: 'Who checks the cut and what they look for (a critic, a brand reviewer…).' },
  { key: 'world', title: 'World Building', hint: 'People, places, recurring things the film keeps coming back to.' },
  { key: 'inspiration', title: 'Inspiration', hint: 'Reference films and reels, and what to take from each.' },
  { key: 'brand', title: 'Visual language & Brand guidelines', hint: 'Looks, type, colours, logo use, what never to do.' },
  { key: 'knowledge', title: 'Knowledge bank', hint: 'Facts, scripts, notes; paths of documents in the project.' },
];
type Section = 'overview' | 'context' | 'briefs' | 'store' | 'edits' | 'exports';
const NAV: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutGrid size={14} /> }, { id: 'context', label: 'Context', icon: <BookOpen size={14} /> },
  { id: 'briefs', label: 'Briefs', icon: <FileText size={14} /> }, { id: 'store', label: 'Store', icon: <Store size={14} /> },
  { id: 'edits', label: 'Edits', icon: <Clapperboard size={14} /> }, { id: 'exports', label: 'Exports', icon: <Upload size={14} /> },
];
const uid = () => Math.random().toString(36).slice(2, 10);

/* ───────── packs: the library as a store ───────── */
const PACK_KIND: Partial<Record<LibraryCategory, { name: string; shelf: string; bin?: BinTab }>> = {
  template: { name: 'Kit', shelf: 'Kits' }, text: { name: 'Titles & Captions Pack', shelf: 'Titles and captions that keep people watching' },
  transition: { name: 'Transitions Pack', shelf: 'Transitions', bin: 'transitions' }, effect: { name: 'Effects Pack', shelf: 'Effects', bin: 'effects' },
  filter: { name: 'LUT Pack', shelf: 'Colour grading LUTs', bin: 'luts' }, sticker: { name: 'Elements Pack', shelf: 'Elements and stickers' },
  sound: { name: 'Sounds Pack', shelf: 'Sound design' },
};
export type Pack = { id: string; cat: LibraryCategory; group: string; title: string; items: LibraryItem[]; tags: string[] };
export function packsOf(items: readonly LibraryItem[]): Pack[] {
  const by = new Map<string, Pack>();
  for (const i of items) {
    const kind = PACK_KIND[i.cat];
    if (!kind) continue;
    const id = `${i.cat}/${i.group}`;
    const g = i.group.replace(/[-_]/g, ' ');
    const p = by.get(id) ?? { id, cat: i.cat, group: i.group, title: `${g.charAt(0).toUpperCase()}${g.slice(1)} ${kind.name}`, items: [], tags: [] };
    p.items.push(i);
    for (const tg of i.tags ?? []) if (!p.tags.includes(tg) && p.tags.length < 10) p.tags.push(tg);
    by.set(id, p);
  }
  const order: LibraryCategory[] = ['template', 'text', 'filter', 'transition', 'effect', 'sticker', 'sound'];
  return [...by.values()].filter((p) => p.items.length >= 2)
    .sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || b.items.length - a.items.length);
}
/** The top packs: the biggest of each kind in turn, so no one kind fills the list. */
export function topPacks(packs: readonly Pack[], n = 10): Pack[] {
  const byCat = new Map<LibraryCategory, Pack[]>();
  for (const p of packs) byCat.set(p.cat, [...(byCat.get(p.cat) ?? []), p]);
  const out: Pack[] = [];
  for (let round = 0; out.length < n && round < 20; round++) for (const list of byCat.values()) if (list[round] && out.length < n) out.push(list[round]!);
  return out;
}
const pic = (i: LibraryItem) => (i.filter && i.sample ? { src: libraryUrl(i.sample), filter: i.filter } : { src: posterUrl(i) });

function Mosaic({ items }: { items: LibraryItem[] }) {
  if (items[0]?.cat === 'sound' || items[0]?.cat === 'music') return <div className="grid h-full w-full place-items-center text-[var(--oc-muted)]"><Music size={18} /></div>;
  return (
    <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-px bg-[var(--oc-border)]">
      {items.slice(0, 4).map((i) => { const p = pic(i); return <img key={i.id} alt="" loading="lazy" src={p.src} style={{ filter: p.filter, width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />; })}
    </div>
  );
}

function StoreSection({ onOpenBin, onOpenLibrary }: { onOpenBin: (tab: BinTab, q: string) => void; onOpenLibrary: (cat: string) => void }) {
  const lang = useLanguage();
  const index = useLibraryIndex();
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState<Pack | null>(null);
  const packs = packsOf(index?.items ?? []).filter((p) => !q || `${p.title} ${p.tags.join(' ')} ${p.items.map((i) => nameOf(i.name, lang)).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  const shelves = new Map<string, Pack[]>();
  for (const p of packs) { const s = PACK_KIND[p.cat]!.shelf; shelves.set(s, [...(shelves.get(s) ?? []), p]); }
  if (!index) return <div className="grid place-items-center py-16"><span className="oc-px" style={{ ['--c' as string]: '9px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span></div>;
  return (
    <div>
      <div className="oc-title-xl">Store</div>
      <div className="oc-sub mb-4">Kits, LUTs, transitions, effects and elements from OpsGen's library, gathered into packs. All free, all local.</div>
      <input className="oc-input mb-5 max-w-[640px]" style={{ height: 38, borderRadius: 10, fontSize: 14 }} placeholder="Search packs" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="oc-section">Top packs right now</div>
      <div className="oc-stagger mb-6 grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-5 gap-y-1">
        {topPacks(packs).map((p, n) => (
          <button key={p.id} type="button" className="oc-row text-left" onClick={() => setOpen(p)}>
            <span className="oc-mono w-5 text-[12px] text-[var(--oc-subtle)]">{n + 1}</span>
            <div className="oc-tile" style={{ width: 38, height: 38, borderRadius: 10 }}><Mosaic items={p.items} /></div>
            <div className="min-w-0"><div className="truncate text-[14px]">{p.title}</div><div className="truncate text-[12.5px] text-[var(--oc-muted)]">Free · {p.items.length} inside</div></div>
          </button>
        ))}
      </div>
      {[...shelves].map(([shelf, list]) => (
        <section key={shelf} className="mb-6">
          <h2 className="mb-2 text-[17px] font-medium">{shelf}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {list.slice(0, 12).map((p) => (
              <button key={p.id} type="button" className="oc-pick oc-card overflow-hidden text-left transition-colors hover:bg-[var(--oc-accent)]" onClick={() => setOpen(p)}>
                <div className="aspect-video"><Mosaic items={p.items} /></div>
                <div className="px-2.5 py-2"><div className="truncate text-[13px] font-medium">{p.title}</div>
                  <div className="flex items-center gap-1.5 text-[12px] text-[var(--oc-muted)]"><span className="oc-tag">Free</span><span className="oc-tag">Pack</span><span className="oc-mono ml-auto">{p.items.length}</span></div></div>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-6" onClick={() => setOpen(null)}>
          <div data-px-reveal="" className="oc oc-panel grid w-[min(920px,100%)] grid-cols-[1.4fr_1fr] gap-4 p-4" style={{ boxShadow: 'var(--oc-shadow-overlay)' }} onClick={(e) => e.stopPropagation()}>
            <div className="overflow-hidden rounded-[10px] bg-[var(--oc-secondary)]">
              {open.items[0] && !open.items[0].filter && !open.items[0].still && open.items[0].kind === 'page'
                ? <video src={previewUrl(open.items[0])} autoPlay muted loop playsInline className="aspect-video w-full object-cover" />
                : <div className="aspect-video"><Mosaic items={open.items} /></div>}
            </div>
            <div className="flex min-w-0 flex-col">
              <div className="flex items-start"><span className="oc-tag"><Boxes size={11} /> Pack</span>
                <button type="button" className="oc-ib ml-auto" aria-label="Close" onClick={() => setOpen(null)}><X size={14} /></button></div>
              <div className="mt-2 text-[20px] font-semibold tracking-[-0.02em]">{open.title}</div>
              <div className="oc-sub mb-3">by OpsGen</div>
              <p className="mb-3 text-[13px] leading-5 text-[var(--oc-muted)]">Inside: {open.items.length} {PACK_KIND[open.cat]!.name === 'Kit' ? 'designs' : 'pieces'} ({open.items.slice(0, 12).map((i) => nameOf(i.name, lang)).join(', ')}{open.items.length > 12 ? ', …' : ''}).</p>
              <div className="mb-1 text-[15px] font-semibold">Free</div>
              <button type="button" className="oc-btn pri mb-3 justify-center" onClick={() => { const k = PACK_KIND[open.cat]!; if (k.bin) onOpenBin(k.bin, open.group); else onOpenLibrary(open.cat); setOpen(null); }}>
                {PACK_KIND[open.cat]!.bin ? 'Open in Bin' : 'Open in library'}
              </button>
              <div className="flex flex-wrap gap-1">{open.tags.map((tg) => <span key={tg} className="oc-tag">{tg}</span>)}</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function EntryList({ list, onChange, hint }: { list: Entry[]; onChange: (next: Entry[]) => void; hint: string }) {
  return (
    <div className="flex flex-col gap-2">
      {list.map((e) => (
        <div key={e.id} className="oc-card p-2.5">
          <div className="flex gap-2">
            <input className="oc-input font-medium" placeholder="Title" value={e.title} onChange={(ev) => onChange(list.map((x) => (x.id === e.id ? { ...x, title: ev.target.value } : x)))} />
            <button type="button" className="oc-ib" aria-label="Remove" onClick={() => onChange(list.filter((x) => x.id !== e.id))}><Trash2 size={13} /></button>
          </div>
          <textarea className="oc-textarea mt-2" style={{ minHeight: 60 }} placeholder={hint} value={e.body} onChange={(ev) => onChange(list.map((x) => (x.id === e.id ? { ...x, body: ev.target.value } : x)))} />
        </div>
      ))}
      <button type="button" className="oc-btn sm ghost self-start" onClick={() => onChange([...list, { id: uid(), title: '', body: '' }])}><Plus size={13} /> Add your own</button>
    </div>
  );
}

export function ProjectPage({ projectId, projectTitle, tracks, versions, onEdit, onExport, onOpenBin, onOpenLibrary, interchange }: {
  projectId: string; projectTitle: string; tracks: readonly TimelineTrack[]; versions: number;
  onEdit: () => void; onExport: () => void; onOpenBin: (tab: BinTab, q: string) => void; onOpenLibrary: (cat: string) => void;
  /** what an editable-project export is made from */
  interchange: () => InterchangeInput;
}) {
  const [section, setSection] = React.useState<Section>('overview');
  const [ctx, setCtx] = React.useState<Ctx | null>(null);
  const [state, setState] = React.useState<'saved' | 'saving' | 'failed'>('saved');
  const timer = React.useRef<number>(0);
  const savedRef = React.useRef<HTMLDivElement>(null);
  const [exp, setExp] = React.useState(experiments);
  React.useEffect(() => {
    let live = true;
    api.context(projectId).then((c) => { if (live) setCtx({ ...EMPTY, ...(c as Ctx) }); }, () => { if (live) setCtx({ ...EMPTY }); });
    return () => { live = false; };
  }, [projectId]);
  const change = (next: Ctx) => {
    setCtx(next); setState('saving');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { api.putContext(projectId, next).then(() => { setState('saved'); if (savedRef.current) pxRain(savedRef.current, 10); }, () => setState('failed')); }, 500);
  };
  const clips = tracks.reduce((n, t) => n + t.blocks.length, 0);
  const filled = ctx ? [ctx.about, ctx.rules].filter(Boolean).length + LISTS.filter((l) => ctx[l.key].length).length : 0;
  return (
    <div data-project-page="" className="oc absolute inset-0 z-[8] flex overflow-hidden bg-[var(--oc-sidebar)]">
      <aside className="flex w-[220px] flex-none flex-col gap-0.5 p-2">
        <div className="px-2 pb-3 pt-1"><div className="truncate text-[13.5px] font-semibold tracking-[-0.01em]"># {projectTitle}</div><div className="oc-sub">OpsGen project</div></div>
        {NAV.map((n) => (
          <button key={n.id} type="button" className="oc-row text-left" aria-selected={section === n.id} onClick={() => setSection(n.id)}>{n.icon}<span>{n.label}</span>
            {n.id === 'briefs' && ctx?.briefs.length ? <span className="meta">{ctx.briefs.length}</span> : null}</button>
        ))}
        <div ref={savedRef} className="mt-auto px-2 pb-1 text-[11.5px] text-[var(--oc-subtle)]">
          {state === 'saving' ? 'Saving…' : state === 'failed' ? <span className="text-[var(--oc-red-text)]">Not saved</span> : 'Saved to .film/context.json'}
        </div>
      </aside>
      <main data-px-reveal="" className="oc-panel my-2 mr-2 min-w-0 flex-1 overflow-y-auto">
        <div key={section} className="oc-stagger mx-auto flex max-w-[860px] flex-col gap-5 px-7 pb-12 pt-7">
          {!ctx ? <div className="grid place-items-center py-16"><span className="oc-px" style={{ ['--c' as string]: '9px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span></div>
          : section === 'overview' ? (
            <>
              <div className="oc-card p-5">
                <div className="oc-sub">OpsGen · {versions} versions</div>
                <div className="mt-1 text-[28px] font-semibold tracking-[-0.02em]">{projectTitle}</div>
                <div className="mt-6 flex gap-8">
                  {[['Briefs', ctx.briefs.length], ['Context', filled], ['Tracks', tracks.length], ['Clips', clips]].map(([k, v]) => (
                    <div key={k as string}><div className="oc-sub">{k}</div><div className="oc-mono oc-count text-[22px] font-semibold" data-to={String(v)}>0</div></div>
                  ))}
                </div>
              </div>
              <div className={`sig-box ${filled ? '' : 'red'} p-4`}>
                <div className="sig-k">{filled ? 'Agents follow this project' : 'Needs you'}</div>
                <div className="text-[14px] font-semibold">{filled ? `${filled} context sections and ${ctx.briefs.length} briefs are read before every agent edit` : 'Tell the agents what this project is'}</div>
                <div className="oc-sub mt-1 max-w-[60%]">{filled ? 'Kept in .film/CONTEXT.md beside film.html.' : 'Add About and Rules in Context; the editing agent reads them before it cuts.'}</div>
                {!filled ? <button type="button" className="oc-btn sm pri mt-3" onClick={() => setSection('context')}>Open Context</button> : null}
              </div>
              <div className="oc-card p-4">
                <div className="text-[13px] font-semibold">Pixel experiments</div><div className="oc-sub mb-2">Kept on this computer. Reduced motion turns them all off.</div>
                {([['wipe', 'Page wipe', 'Pages sweep in as a band of pixels'], ['trail', 'Pixel cursor trail', 'Ink pixels follow the pointer, sparking ember when fast'], ['ambient', 'Ambient field', 'Faint ember pixels drift up the window edges']] as [Experiment, string, string][]).map(([k, label, help]) => (
                  <div key={k} className="flex items-center gap-4 border-t border-[var(--oc-border)] py-2.5 first-of-type:border-0">
                    <div className="flex-1"><div className="text-[13px] font-medium">{label}</div><div className="oc-sub">{help}</div></div>
                    <button type="button" role="switch" aria-checked={exp[k]} aria-label={label} onClick={() => { setExperiment(k, !exp[k]); setExp(experiments()); }}
                      className="relative h-5 w-[34px] flex-none rounded-full transition-colors" style={{ background: exp[k] ? 'var(--oc-success)' : 'var(--oc-input)' }}>
                      <span className="absolute top-0.5 h-4 w-4 rounded-full bg-[var(--oc-bg)] shadow" style={{ left: 2, transform: `translateX(${exp[k] ? 14 : 0}px)` }} /></button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {([['Briefs', 'briefs', `${ctx.briefs.length} briefs`], ['Context', 'context', `${filled} sections`], ['Edits', 'edits', 'Main Timeline']] as const).map(([t, s, sub]) => (
                  <button key={s} type="button" className="oc-pick oc-card p-3 text-left hover:bg-[var(--oc-accent)]" onClick={() => setSection(s)}>
                    <div className="text-[13px] font-semibold">{t}</div><div className="oc-sub">{sub}</div><div className="mt-6 text-[12px] text-[var(--oc-muted)]">View all {t.toLowerCase()} →</div>
                  </button>
                ))}
              </div>
            </>
          ) : section === 'context' ? (
            <>
              <div><div className="oc-title-xl">About this project</div><div className="oc-sub">What you are making, who for, and the goal. The agents read this first.</div></div>
              <textarea className="oc-textarea" placeholder="An ad campaign, a video for your channel, a film or the season of a series…" value={ctx.about} onChange={(e) => change({ ...ctx, about: e.target.value })} />
              <div className="oc-card flex items-center gap-4 px-4 py-3"><div className="flex-1"><div className="text-[13px] font-medium">Follow agents</div><div className="oc-sub">Show where an agent is working while it edits.</div></div>
                <button type="button" role="switch" aria-checked={ctx.followAgents} onClick={() => change({ ...ctx, followAgents: !ctx.followAgents })}
                  className="relative h-5 w-[34px] rounded-full transition-colors" style={{ background: ctx.followAgents ? 'var(--oc-success)' : 'var(--oc-input)' }}>
                  <span className="absolute top-0.5 h-4 w-4 rounded-full bg-[var(--oc-bg)] shadow transition-transform" style={{ left: 2, transform: `translateX(${ctx.followAgents ? 14 : 0}px)` }} /></button></div>
              <div><div className="text-[17px] font-medium">Rules</div><div className="oc-sub">Default tone, pacing, audience, format, or any rule to follow. A prompt can always override.</div></div>
              <textarea className="oc-textarea" placeholder="Fast cuts on the beat. 9:16. Warm film look. No stock music." value={ctx.rules} onChange={(e) => change({ ...ctx, rules: e.target.value })} />
              {LISTS.map((l) => (
                <section key={l.key}><div className="mb-2 text-[17px] font-medium">{l.title}</div>
                  <EntryList list={ctx[l.key]} hint={l.hint} onChange={(next) => change({ ...ctx, [l.key]: next })} /></section>
              ))}
            </>
          ) : section === 'briefs' ? (
            <>
              <div><div className="oc-title-xl">Briefs</div><div className="oc-sub">Break the project into briefs — a scene, an episode — each saying what to make, so the agent can pick up right where it left off.</div></div>
              {ctx.briefs.map((b, n) => (
                <div key={b.id} className={b.status === 'doing' ? 'sig-box p-3' : 'oc-card p-3'}>
                  <div className="flex items-center gap-2">
                    <span className="oc-mono text-[12px] text-[var(--oc-subtle)]">{n + 1}</span>
                    <input className="oc-input font-medium" placeholder="Brief title" value={b.title} onChange={(e) => change({ ...ctx, briefs: ctx.briefs.map((x) => (x.id === b.id ? { ...x, title: e.target.value } : x)) })} />
                    <div className="oc-seg flex-none">
                      {(['todo', 'doing', 'done'] as const).map((s) => <button key={s} type="button" aria-pressed={b.status === s} onClick={() => change({ ...ctx, briefs: ctx.briefs.map((x) => (x.id === b.id ? { ...x, status: s } : x)) })}>{s === 'todo' ? 'To do' : s === 'doing' ? 'Doing' : 'Done'}</button>)}
                    </div>
                    <button type="button" className="oc-ib" aria-label="Remove brief" onClick={() => change({ ...ctx, briefs: ctx.briefs.filter((x) => x.id !== b.id) })}><Trash2 size={13} /></button>
                  </div>
                  <textarea className="oc-textarea mt-2" style={{ minHeight: 70 }} placeholder="What to make: shots, length, look, sound, the beat it lands on…" value={b.body} onChange={(e) => change({ ...ctx, briefs: ctx.briefs.map((x) => (x.id === b.id ? { ...x, body: e.target.value } : x)) })} />
                </div>
              ))}
              <button type="button" className="oc-btn sm self-start" onClick={() => change({ ...ctx, briefs: [...ctx.briefs, { id: uid(), title: '', body: '', status: 'todo' }] })}><Plus size={13} /> New brief</button>
            </>
          ) : section === 'store' ? (
            <StoreSection onOpenBin={onOpenBin} onOpenLibrary={onOpenLibrary} />
          ) : section === 'edits' ? (
            <>
              <div className="oc-title-xl">Edits</div>
              <button type="button" className="oc-pick oc-card flex items-center gap-3 p-3 text-left hover:bg-[var(--oc-accent)]" onClick={onEdit}>
                <div className="oc-tile" style={{ width: 38, height: 38 }}><Clapperboard size={16} /></div>
                <div className="flex-1"><div className="text-[14px]"># 1 Main Timeline</div><div className="oc-sub">film.html · {tracks.length} tracks · {clips} clips · version 1.{versions}</div></div>
                <span className="oc-tag">OpsGen Editor</span>
              </button>
            </>
          ) : (
            <>
              <div className="oc-title-xl">Exports</div>
              <div className="oc-card flex items-center gap-4 p-4"><div className="flex-1"><div className="text-[13px] font-medium">Video</div><div className="oc-sub">MP4, audio only, a still frame, subtitles, at -14 LUFS. Renders land beside film.html.</div></div>
                <button type="button" className="oc-btn sm pri" onClick={onExport}><Upload size={13} /> Export</button></div>
              <div><div className="text-[17px] font-medium">Editable project</div><div className="oc-sub">Open this edit in another editor: media clips with their places and in points. Pages, looks and effects stay in OpsGen.</div></div>
              {(() => {
                const inp = interchange();
                const p = placeClips(inp);
                const save = (text: string, ext: string, type: string, e: React.MouseEvent) => {
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(new Blob([text], { type }));
                  a.download = `${inp.name.replace(/[^\w.-]+/g, '_') || 'film'}.${ext}`;
                  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
                  pxRain(e.currentTarget, 18);
                };
                return (
                  <div className="oc-card">
                    {([['Final Cut Pro', 'FCPXML 1.9', 'fcpxml', 'application/xml', toFcpxml], ['Premiere Pro', 'FCP7 XML · imports natively', 'xml', 'application/xml', toXmeml], ['DaVinci Resolve', 'OpenTimelineIO · portable editorial interchange', 'otio', 'application/json', toOtio]] as const).map(([app, fmt, ext, type, make]) => (
                      <div key={ext} className="flex items-center gap-4 border-t border-[var(--oc-border)] px-4 py-3 first:border-0">
                        <div className="flex-1"><div className="text-[13px] font-medium">{app}</div><div className="oc-sub">{fmt}</div></div>
                        <button type="button" className="oc-btn sm" onClick={(e) => save(make(inp), ext, type, e)}>Export .{ext}</button>
                      </div>
                    ))}
                    <div className="border-t border-[var(--oc-border)] px-4 py-2 oc-mono text-[11px] text-[var(--oc-muted)]">{p.video.length} video · {p.audio.length} sound clips · {p.skipped} kept in OpsGen · {inp.fps} fps · {inp.width}×{inp.height}</div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
