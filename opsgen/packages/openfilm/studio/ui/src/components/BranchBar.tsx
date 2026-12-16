/**
 * invideo's branch and version pickers (top left of the editor), in the Opscode system, on OpsGen's own history (a
 * git history per project: lib/project-history). `⑂ main` opens "Switch branches/tags": the branch (OpsGen keeps one,
 * `main`), Tags (the versions the person named) and Checkpoints (every version: save one now, restore one, or branch
 * one off into a project of its own). The version badge (`1.12`) counts the versions; a live dot says it is saved.
 */
import * as React from 'react';
import { Check, GitBranch, Tag, X } from 'lucide-react';
import type { ProjectHistory } from './use-project-history';
import type { Version } from '@/lib/project-history';
import { pxRain } from '@/lib/opscode-motion';

const when = (at: number) => {
  const d = new Date(at), now = Date.now();
  if (now - at < 60_000) return 'just now';
  if (now - at < 3_600_000) return `${Math.round((now - at) / 60_000)} min ago`;
  if (now - at < 86_400_000) return `${Math.round((now - at) / 3_600_000)} h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};
const KIND: Record<string, string> = { named: 'Tag', saved: 'Checkpoint', auto: 'Auto', agent: 'Agent', 'before-restore': 'Before restore', restore: 'Restore', upgrade: 'Upgrade', parked: 'Parked' };

export function BranchBar({ history }: { history: ProjectHistory }) {
  const [open, setOpen] = React.useState(false);
  const [tab, setTab] = React.useState<'branches' | 'tags' | 'checkpoints'>('checkpoints');
  const [q, setQ] = React.useState('');
  const [name, setName] = React.useState('');
  const [confirm, setConfirm] = React.useState<string | null>(null);
  const [note, setNote] = React.useState<{ red: boolean; text: string } | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  const versions: Version[] = history.state?.versions ?? [];
  const dirty = history.state?.status && (history.state.status as { dirty?: boolean }).dirty;
  React.useEffect(() => {
    if (!open) return;
    void history.refresh();
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away, true); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const shown = versions.filter((v) => (tab === 'tags' ? v.kind === 'named' : true) && (!q || `${v.name} ${KIND[v.kind]}`.toLowerCase().includes(q.toLowerCase())));
  const save = async () => {
    const ok = await history.save(name.trim() || 'Checkpoint');
    setNote(ok ? { red: false, text: `Saved “${name.trim() || 'Checkpoint'}”` } : { red: true, text: 'Could not save the checkpoint' });
    if (ok) { setName(''); if (ref.current) pxRain(ref.current); }
  };
  const restore = async (v: Version) => {
    if (confirm !== v.commit) { setConfirm(v.commit); return; }
    setConfirm(null);
    const r = await history.checkout(v.commit);
    setNote(r.ok ? { red: false, text: 'Restored. The version before it was kept.' } : { red: true, text: 'Could not restore that version' });
  };
  const branch = async (v: Version) => {
    const r = await history.copy(v.commit, `${v.name || 'Branch'} (branch)`);
    setNote(r.ok ? { red: false, text: 'Branched off into a new project' } : { red: true, text: 'Could not branch that version' });
  };
  return (
    <div ref={ref} className="oc relative flex items-center gap-1" data-branch-bar="">
      <button type="button" className="oc-btn sm ghost" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} title="Switch branches/tags">
        <GitBranch size={13} /> main
      </button>
      <span className="oc-tag oc-mono" title={`${versions.length} versions`}>1.{versions.length}</span>
      <span className={`oc-dot ${history.busy ? 'live' : dirty ? '' : 'ok'}`} title={history.busy ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved'} />
      {open ? (
        <div role="dialog" aria-label="Switch branches/tags" data-px-reveal="" className="oc-panel absolute left-0 top-[34px] z-[80] w-[360px] p-2" style={{ boxShadow: 'var(--oc-shadow-overlay)' }}>
          <div className="mb-2 flex items-center justify-between px-1"><span className="text-[13px] font-semibold">Switch branches/tags</span>
            <button type="button" className="oc-ib" aria-label="Close" onClick={() => setOpen(false)}><X size={13} /></button></div>
          <input className="oc-input mb-2" placeholder="Find a branch, tag or checkpoint" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="oc-tabs mb-2">
            {(['branches', 'tags', 'checkpoints'] as const).map((t) => <button key={t} type="button" className="oc-tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t === 'branches' ? 'Branches' : t === 'tags' ? 'Tags' : 'Checkpoints'}<span className="n">{t === 'branches' ? 1 : t === 'tags' ? versions.filter((v) => v.kind === 'named').length : versions.length}</span></button>)}
          </div>
          {note ? <div className={`sig-box mb-2 px-3 py-2 text-[12.5px] ${note.red ? 'red' : ''}`}><span className="sig-k">{note.red ? 'Failed' : 'Done'}</span><div>{note.text}</div></div> : null}
          {tab === 'branches' ? (
            <div className="oc-row" aria-selected><Check size={13} /><span className="oc-mono">main</span><span className="oc-tag ml-auto">default</span></div>
          ) : (
            <>
              {tab === 'checkpoints' ? (
                <div className="mb-2 flex gap-1.5">
                  <input className="oc-input" placeholder="Name this checkpoint" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void save(); }} />
                  <button type="button" className="oc-btn sm pri" onClick={() => void save()} disabled={Boolean(history.busy)}>Save</button>
                </div>
              ) : null}
              <div key={tab} className="oc-stagger max-h-[320px] overflow-y-auto">
                {shown.length ? shown.map((v, i) => (
                  <div key={v.commit} className="oc-row group">
                    {v.kind === 'named' ? <Tag size={13} /> : <span className="oc-dot" style={{ borderRadius: 2 }} />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">{v.name || KIND[v.kind]}{i === 0 ? <span className="oc-tag ml-1.5">current</span> : null}</div>
                      <div className="oc-mono text-[11px] text-[var(--oc-muted)]">{v.commit.slice(0, 7)} · {KIND[v.kind]} · {when(v.at)}</div>
                    </div>
                    {i > 0 ? <button type="button" className="oc-btn sm" onClick={() => void restore(v)}>{confirm === v.commit ? 'Confirm' : 'Restore'}</button> : null}
                    <button type="button" className="oc-btn sm ghost" title="Branch this version off into a project of its own" onClick={() => void branch(v)}>Branch</button>
                  </div>
                )) : <div className="oc-empty"><b>{tab === 'tags' ? 'No tags yet' : 'No checkpoints yet'}</b>{tab === 'tags' ? 'Name a checkpoint to tag it.' : 'Save one above; OpsGen also saves on its own.'}</div>}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
