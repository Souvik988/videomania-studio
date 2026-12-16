import * as React from 'react';
import { AudioLines, Film, Layers3, Search, Sparkles, X } from 'lucide-react';
import { sendToAgent } from '../../../chat/src/pixel/bus';
import { libraryUrl } from './data';

const scopes = [['native', 'Timeline'], ['engine', 'Production'], ['reference', 'References']] as const;
type Scope = typeof scopes[number][0];

type Preset = {
  id: string; name: string; category: string; scope: Scope; kind?: string; group?: string;
  detail?: string; engine?: string; poster?: string; media?: string; use?: string;
};
type Results = {
  items: Preset[]; inventory: Record<Scope, number>; total: number; next: number | null;
  categories: Array<{ id: string; name: string; count: number }>;
};
const fmt = (n: number) => n.toLocaleString();

function Artwork({ item }: { item: Preset }) {
  const [broken, setBroken] = React.useState(false);
  return <div className="pb-art" data-category={item.category}>
    {item.poster && !broken
      ? <img src={libraryUrl(item.poster)} alt="" loading="lazy" onError={() => setBroken(true)} />
      : item.kind === 'sound' ? <AudioLines aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
  </div>;
}

function Preview({ item }: { item: Preset }) {
  const [playing, setPlaying] = React.useState(false);
  const [unavailable, setUnavailable] = React.useState(false);
  return <div className="pb-preview">
    {playing && item.media && !unavailable
      ? item.kind === 'sound'
        ? <audio controls autoPlay src={libraryUrl(item.media)} onError={() => setUnavailable(true)} />
        : <video controls autoPlay muted playsInline src={libraryUrl(item.media)} onError={() => setUnavailable(true)} />
      : <Artwork key={item.id} item={item} />}
    {item.media && !playing && <button className="pb-action" onClick={() => setPlaying(true)}>Play preview</button>}
    {unavailable && <p className="pb-hint">Preview media is unavailable.</p>}
  </div>;
}

export function PresetBrowser({ project, time, film, onClose, onApplied, initialQuery = '' }: {
  project: string; time: number; film: string; onClose: () => void; onApplied: () => void; initialQuery?: string;
}) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [scope, setScope] = React.useState<Scope>('native');
  const [query, setQuery] = React.useState(initialQuery);
  const [category, setCategory] = React.useState('');
  const [offset, setOffset] = React.useState(0);
  const [result, setResult] = React.useState<Results | null>(null);
  const [selected, setSelected] = React.useState<Preset | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [action, setAction] = React.useState(false);
  const [error, setError] = React.useState('');
  const [retry, setRetry] = React.useState(0);
  const [actionNote, setActionNote] = React.useState('');
  const sequence = React.useRef(0);
  React.useEffect(() => {
    dialog.current?.showModal();
  }, []);

  React.useEffect(() => {
    const request = ++sequence.current;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ scope, q: query, category, offset: String(offset) });
        const response = await fetch('/api/library/presets?' + params, { signal: controller.signal });
        if (!response.ok) throw new Error('The preset library could not load.');
        const next: Results = await response.json();
        if (sequence.current !== request || controller.signal.aborted) return;
        setResult(next);
        setSelected(current => next.items.find(item => item.id === current?.id) ?? next.items[0] ?? null);
      } catch {
        if (!controller.signal.aborted) setError('The preset library could not load.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query ? 150 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [scope, query, category, offset, retry]);

  function apply() {
    if (!selected || action || loading) return;
    setActionNote('');
    if (selected.scope !== 'native') {
      const instruction = selected.scope === 'reference' ? 'Study this reference and propose how to use it' :
        'Use this preset through its production engine. Preserve the current timeline edits';
      const sent = sendToAgent(instruction + ' for ' + film + ' near ' + time.toFixed(2) + ' seconds.\nPreset ID: ' +
        selected.id + '\nEngine: ' + (selected.engine || '') + '\nLook up its source and choose the compatible render path.');
      if (sent) onClose();
      else setActionNote('Open the project chat to send this preset to the crew.');
      return;
    }

    setAction(true);
    const timeout = window.setTimeout(() => {
      setAction(false);
      setActionNote('The timeline did not respond. Check Studio before applying again.');
    }, 15_000);
    window.dispatchEvent(new CustomEvent('opsgen:apply-preset', { detail: {
      project, id: selected.id, seconds: time,
      reply: (problem?: string) => {
        window.clearTimeout(timeout);
        setAction(false);
        if (problem) setActionNote(problem);
        else onApplied();
      },
    } }));
  }

  const range = result?.total ? fmt(offset + 1) + '–' + fmt(offset + result.items.length) + ' of ' + fmt(result.total) : '0 results';
  return <dialog ref={dialog} className="pb" aria-labelledby="preset-title" onCancel={e => { e.preventDefault(); if (!action) onClose(); }}>
    <header className="pb-top">
      <div><h2 id="preset-title"><Layers3 size={19} /> Effects &amp; presets</h2>
        {result && <p>{fmt(result.inventory.native + result.inventory.engine + result.inventory.reference)} indexed entries</p>}
      </div>
      <button className="pb-icon" type="button" aria-label="Close library" disabled={action} onClick={onClose}><X size={19} /></button>
    </header>
    <div className="pb-controls">
      <div className="pb-tabs" aria-label="Preset source">
        {scopes.map(([id, label]) => <button key={id} type="button" aria-pressed={id === scope}
          onClick={() => { setScope(id); setCategory(''); setOffset(0); setActionNote(''); }}>
          {label} {result && <span>{fmt(result.inventory[id])}</span>}
        </button>)}
      </div>
      <label className="pb-search"><Search size={17} /><input autoFocus aria-label="Search effects and presets"
        placeholder="Search by name, category or engine…" value={query} onChange={e => { setQuery(e.target.value); setOffset(0); }} /></label>
      <label className="pb-category"><span>Category</span><select value={category}
        onChange={e => { setCategory(e.target.value); setOffset(0); }}>
        <option value="">All categories</option>
        {category && !result?.categories.some(c => c.id === category) && <option value={category}>{category}</option>}
        {result?.categories.map(c => <option key={c.id} value={c.id}>{c.name} ({fmt(c.count)})</option>)}
      </select></label>
    </div>
    <div className="pb-body">
      <section className="pb-results" aria-label="Preset results" aria-busy={loading}>
        {error ? <p role="alert">{error} <button className="pb-action" onClick={() => setRetry(n => n + 1)}>Retry</button></p>
          : !result && loading ? <p role="status">Loading library…</p>
          : !result?.items.length ? <p>{scope === 'native' || query ? 'No matching presets.' : 'No entries in this section.'}</p>
          : <div className="pb-grid">{result.items.map(item => <button key={item.id} className="pb-card" type="button"
              aria-pressed={item.id === selected?.id}
              onClick={() => { setSelected(item); setActionNote(''); }}>
            <Artwork item={item} />
            <span>{item.name}</span>
            <small>{item.group || item.engine || item.category}</small>
          </button>)}</div>}
      </section>
      {selected && !error && <aside className="pb-details">
        <Preview key={selected.id} item={selected} />
        <p className="pb-hint">{selected.group || selected.engine || selected.category}</p>
        <h3>{selected.name}</h3>
        {selected.detail && <p>{selected.detail}</p>}
        {selected.scope === 'native' ? <p className="pb-hint">
          {selected.category === 'transition' ? 'Apply at the cut nearest the playhead.' : 'Apply at ' + time.toFixed(2) + ' s in Studio.'}
        </p> : <p className="pb-hint">{selected.scope === 'engine' ? 'Use with the crew to prepare and render this preset.' : 'Reference material for the crew.'}</p>}
        {selected.use && <details><summary>Usage</summary><code>{selected.use}</code></details>}
        <button className="pb-action pb-primary" type="button" disabled={loading || action} onClick={apply}>
          <Film size={15} /> {action ? 'Opening Studio…' : selected.scope === 'native' ? 'Apply in Studio' :
            selected.scope === 'engine' ? 'Use with crew' : 'Show to crew'}
        </button>
        {actionNote && <p role="status">{actionNote}</p>}
      </aside>}
    </div>
    <footer className="pb-foot">
      <p role="status">{loading ? 'Searching…' : range}</p>
      <button type="button" disabled={!offset || loading} onClick={() => setOffset(n => Math.max(0, n - 36))}>Previous</button>
      <button type="button" disabled={result?.next == null || loading} onClick={() => setOffset(result?.next ?? 0)}>Next</button>
    </footer>
  </dialog>;
}

