/**
 * The brand side of Create: one workspace per brand (its own brand.md, topic ledger, research, runs), the length of
 * the next video on a glowing drag bar (30 s – 5 min, snapping to the usual lengths), and the brand's newest run
 * with its stage and the "approve" step (studio/server/make.mjs through /api/script/make).
 */
import * as React from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';

export type Brand = { slug: string; name: string; url?: string; about?: string };
type Run = { id: string; stage: string; done: string[]; waiting?: string; scriptDir?: string; film?: string; look?: string; project?: { id: string; path: string }; length?: number | null; log: { at: string; what: string }[] };

const MIN = 30, MAX = 300;
const SNAPS = [30, 60, 80, 120, 240, 300];
export const fmtLen = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

const CSS = `
.lb{position:relative;user-select:none;touch-action:none;padding:10px 2px 18px}
.lb-track{position:relative;height:10px;border-radius:999px;background:color-mix(in oklab,var(--oc-border) 80%,transparent);cursor:pointer;overflow:visible}
.lb-fill{position:absolute;inset:0 auto 0 0;border-radius:999px;background:linear-gradient(90deg,#ff6a3d,#ff3b30 55%,#ffb48a);box-shadow:0 0 14px 1px rgba(255,90,50,.55),0 0 34px 2px rgba(255,59,48,.25);overflow:hidden}
.lb-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 0%,rgba(255,255,255,.55) 45%,transparent 60%);background-size:220% 100%;animation:lb-sheen 2.4s linear infinite;mix-blend-mode:overlay}
@keyframes lb-sheen{from{background-position:120% 0}to{background-position:-120% 0}}
.lb-knob{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(255,90,50,.35),0 0 22px 4px rgba(255,80,40,.6);transition:transform .12s}
.lb.drag .lb-knob,.lb-knob:hover{transform:scale(1.15)}
.lb-snap{position:absolute;top:22px;translate:-50% 0;font:500 10.5px/1 var(--oc-mono,ui-monospace,monospace);color:var(--oc-muted);background:none;border:0;padding:2px 3px;cursor:pointer}
.lb-snap.on{color:var(--oc-ember-text,#ff6a3d)}
.lb-snap::before{content:"";position:absolute;left:50%;top:-9px;width:1px;height:5px;background:currentColor;opacity:.6}
.lb-val{font:600 13px/1 var(--oc-mono,ui-monospace,monospace);min-width:44px;text-align:right}
.bs-chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;border:1px solid var(--oc-border);background:transparent;font-size:12.5px;cursor:pointer;transition:background .15s,box-shadow .15s}
.bs-chip[aria-pressed=true]{background:color-mix(in oklab,#ff3b30 14%,transparent);border-color:rgba(255,80,40,.6);box-shadow:0 0 16px rgba(255,70,40,.25)}
.bs-chip .dot{width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#ff6a3d,#ff3b30)}
`;

/** The length bar: drag, click, arrow keys; snaps within 6 s of 30 s / 60 s / 80 s / 2 / 4 / 5 min. */
export function LengthBar({ value, onChange }: { value: number; onChange: (s: number) => void }) {
  const track = React.useRef<HTMLDivElement>(null);
  const [drag, setDrag] = React.useState(false);
  const at = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    let s = Math.round(MIN + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (MAX - MIN));
    const near = SNAPS.find((k) => Math.abs(k - s) <= 6);
    if (near) s = near; else s = Math.round(s / 5) * 5;
    onChange(s);
  };
  const pct = ((value - MIN) / (MAX - MIN)) * 100;
  return (
    <div className="flex items-center gap-3 px-1" data-length-bar="">
      <style>{CSS}</style>
      <span className="oc-sub shrink-0">Length</span>
      <div className={`lb flex-1 ${drag ? 'drag' : ''}`}>
        <div ref={track} className="lb-track" role="slider" tabIndex={0} aria-label="Video length" aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={value} aria-valuetext={fmtLen(value)}
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setDrag(true); at(e.clientX); }}
          onPointerMove={(e) => { if (drag) at(e.clientX); }} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
          onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(MAX, value + 5)); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(MIN, value - 5)); }}>
          <div className="lb-fill" style={{ width: `${pct}%` }} />
          <div className="lb-knob" style={{ left: `${pct}%` }} />
        </div>
        {SNAPS.map((k) => <button key={k} type="button" className={`lb-snap ${k === value ? 'on' : ''}`} style={{ left: `${((k - MIN) / (MAX - MIN)) * 100}%` }} onClick={() => onChange(k)}>{fmtLen(k)}</button>)}
      </div>
      <span className="lb-val">{fmtLen(value)}</span>
    </div>
  );
}

/** The brand chips, with + to add one from a name and a website. */
export function BrandChips({ brands, picked, onPick, onAdded }: { brands: Brand[]; picked: string | null; onPick: (slug: string | null) => void; onAdded: (b: Brand) => void }) {
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState('');
  const [url, setUrl] = React.useState('');
  const [err, setErr] = React.useState<string | null>(null);
  const add = async () => {
    setErr(null);
    const r = await fetch('/api/script/brands', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, url: url || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? 'could not add it'); return; }
    onAdded(j.brand); setAdding(false); setName(''); setUrl('');
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5" data-brand-chips="">
      <style>{CSS}</style>
      {brands.map((b) => (
        <button key={b.slug} type="button" className="bs-chip" aria-pressed={picked === b.slug} title={b.about ?? b.url ?? ''} onClick={() => onPick(picked === b.slug ? null : b.slug)}>
          <span className="dot" />{b.name}
        </button>
      ))}
      {adding ? (
        <span className="flex items-center gap-1.5">
          <input className="oc-input" style={{ height: 30, width: 130 }} placeholder="Company" value={name} onChange={(e) => setName(e.target.value)} aria-label="Brand name" />
          <input className="oc-input" style={{ height: 30, width: 190 }} placeholder="https://website (optional)" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Brand website" />
          <button type="button" className="oc-ib" aria-label="Add brand" disabled={!name.trim()} onClick={() => void add()}><Check size={13} /></button>
          <button type="button" className="oc-ib" aria-label="Cancel" onClick={() => setAdding(false)}><X size={13} /></button>
          {err ? <span className="text-[12px] text-[var(--oc-red-text,#ff3b30)]">{err}</span> : null}
        </span>
      ) : <button type="button" className="bs-chip" onClick={() => setAdding(true)} aria-label="New brand"><Plus size={12} /> Brand</button>}
    </div>
  );
}

const STEPS: [string, string][] = [['script', 'Research + script'], ['approve-script', 'You approve'], ['voice', 'Your voice'], ['project', 'Project'], ['assets', 'Pictures'], ['film', 'Film + render']];

/** The brand's newest run: where it is, what it waits for. Polls while it is moving. */
export function RunCard({ brand, length, onOpenFilm }: { brand: string; length: number; onOpenFilm?: (path: string) => void }) {
  const [run, setRun] = React.useState<Run | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const load = React.useCallback(() => fetch(`/api/script/make/status?brand=${encodeURIComponent(brand)}`).then((r) => r.json()).then((j) => setRun(j.run), () => {}), [brand]);
  React.useEffect(() => { void load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);
  const start = async (proceed: boolean, topic?: string) => {
    setErr(null);
    const r = await fetch('/api/script/make', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ brand, length, proceed, topic }) });
    if (!r.ok) setErr((await r.json().catch(() => ({}))).error ?? 'could not start');
    setTimeout(load, 800);
  };
  const moving = run && run.stage !== 'done' && !run.waiting;
  return (
    <div className="oc-panel px-4 py-3" style={{ borderRadius: 12 }} data-run-card="">
      <div className="flex items-center gap-2">
        <Sparkles size={14} className="text-[var(--oc-ember-text)]" />
        <b className="text-[13.5px]">{run ? `Run ${run.id}` : 'No run yet for this brand'}</b>
        {run?.length ? <span className="oc-mono text-[11px] text-[var(--oc-muted)]">{fmtLen(run.length)}</span> : null}
        <div className="ml-auto flex gap-1.5">
          {run?.waiting ? <button type="button" className="oc-btn sm pri" onClick={() => void start(true)}><Check size={13} /> Approve &amp; continue</button> : null}
          {!moving ? <button type="button" className="oc-btn sm" onClick={() => void start(false)}>New {fmtLen(length)} video</button> : null}
        </div>
      </div>
      {run ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {STEPS.map(([id, label]) => {
            const done = run.done.includes(id), now = run.stage === id;
            return <span key={id} className={`oc-tag ${now && run.waiting ? 'emb' : ''}`} style={{ height: 22, opacity: done || now ? 1 : 0.45 }}>{done ? '✓ ' : now ? '● ' : ''}{label}</span>;
          })}
        </div>
      ) : null}
      {run?.waiting ? <div className="oc-sub mt-2">Waiting for you: {run.waiting}{run.scriptDir ? ` · ${run.scriptDir}\\script.md` : ''}</div> : null}
      {run?.log.length ? <div className="oc-mono mt-2 text-[11px] text-[var(--oc-muted)]">{run.log[run.log.length - 1]!.what}</div> : null}
      {run?.film && onOpenFilm ? <button type="button" className="oc-btn sm mt-2" onClick={() => onOpenFilm(run.film!)}>Open the film</button> : null}
      {run?.project?.path && run?.look && run.look !== 'classic' ? (
        <button type="button" className="oc-btn sm mt-2 ml-2" title="Open the reel's motion in the rig editor: nulls, parenting, 3D camera, keyframes, motion paths"
          onClick={() => void fetch('/api/script/rig/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: `${run.project!.path}/cards/reel.rig.json` }) })
            .then((r) => r.json()).then((j) => { if (j.url) window.open(j.url, '_blank'); else setErr(j.error ?? 'could not open the rig'); }, () => setErr('could not open the rig'))}>Edit motion (rig) · {run.look}</button>
      ) : null}
      {err ? <div className="mt-2 text-[12px] text-[var(--oc-red-text,#ff3b30)]">{err}</div> : null}
    </div>
  );
}
