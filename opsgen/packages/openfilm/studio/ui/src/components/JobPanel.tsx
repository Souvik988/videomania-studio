/**
 * The production in progress (studio/server/create.mjs), over the editor: every real stage with its state, what it
 * produced and how long it took; cancel while it runs, retry when it failed or a restart cut it short; when done, the
 * rendered preview and its QA, and the film itself is already the timeline underneath (edit it right away).
 * No percentages: a stage is done when its output exists.
 */
import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronUp, RotateCcw, Square, X } from 'lucide-react';
import { api, type Job } from '@/api';
import { previewFileUrl } from './SourceMonitor';
import { pxRain } from '@/lib/opscode-motion';

const secs = (a?: number, b?: number) => (a && b ? `${((b - a) / 1000).toFixed(1)}s` : '');

export function JobPanel({ projectId }: { projectId: string }) {
  const [job, setJob] = React.useState<Job | null>(null);
  const [hidden, setHidden] = React.useState<string | null>(null);
  const [folded, setFolded] = React.useState(false);
  /* a finished job folds to one line by itself (open it to see the stages and the preview) */
  const foldedFor = React.useRef<string | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  const was = React.useRef<string | null>(null);
  React.useEffect(() => {
    let live = true, timer = 0;
    const tick = async () => {
      try {
        const list = await api.jobs(projectId);
        const latest = list[0] ?? null;
        if (!live) return;
        /* only a job of the last day, or one still going */
        setJob(latest && (Date.now() - latest.created < 86_400_000 || ['queued', 'running'].includes(latest.state)) ? latest : null);
        const going = latest && ['queued', 'running'].includes(latest.state);
        timer = window.setTimeout(tick, going ? 1500 : 8000);
      } catch { if (live) timer = window.setTimeout(tick, 8000); }
    };
    void tick();
    return () => { live = false; clearTimeout(timer); };
  }, [projectId]);
  React.useEffect(() => {
    if (job && was.current && was.current !== 'done' && job.state === 'done' && ref.current) pxRain(ref.current, 34);
    was.current = job?.state ?? null;
  }, [job?.state]);
  React.useEffect(() => {
    if (job && job.state === 'done' && foldedFor.current !== job.id) { foldedFor.current = job.id; setFolded(true); }
  }, [job?.id, job?.state]);
  if (!job || hidden === job.id) return null;
  const running = job.state === 'running' || job.state === 'queued';
  const failed = job.state === 'failed' || job.state === 'interrupted';
  const render = job.result?.render ? previewFileUrl(job.result.render) : null;
  const issues = job.result?.qa?.issues ?? [];
  /* over everything, at the window's corner (a parent may transform, which would move a fixed element) */
  return createPortal(
    <div ref={ref} data-job-panel="" data-px-reveal="" className={`oc fixed bottom-4 right-4 z-[60] w-[340px] overflow-hidden ${failed ? 'sig-box red' : running ? 'sig-box' : 'oc-panel'}`} style={{ boxShadow: 'var(--oc-shadow-overlay)' }} role="status" aria-live="polite">
      <div className="flex items-center gap-2 px-3 py-2">
        {running ? <span className="oc-px" style={{ ['--c' as string]: '3px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span> : failed ? <span className="oc-dot bad" /> : <span className="oc-dot ok" />}
        <div className="min-w-0 flex-1">
          <div className="sig-k" style={{ color: running ? undefined : failed ? undefined : 'var(--oc-success)' }}>{running ? 'Agent is producing' : failed ? (job.state === 'interrupted' ? 'Interrupted' : 'Needs you') : job.state === 'cancelled' ? 'Cancelled' : 'Ready for review'}</div>
          <div className="truncate text-[12.5px] font-medium">{job.input.prompt?.split('\n')[0] || 'Production'}</div>
        </div>
        <button type="button" className="oc-ib" aria-label={folded ? 'Show stages' : 'Hide stages'} onClick={() => setFolded(!folded)}>{folded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</button>
        {!running ? <button type="button" className="oc-ib" aria-label="Close" onClick={() => setHidden(job.id)}><X size={13} /></button> : null}
      </div>
      {!folded ? (
        <>
          <ol className="oc-stagger flex flex-col gap-0.5 px-3 pb-2">
            {job.stages.map((s) => (
              <li key={s.id} className="flex items-start gap-2 text-[12px]" style={{ opacity: s.state === 'pending' || s.state === 'skipped' ? 0.5 : 1 }}>
                <span className="mt-[3px] grid h-3.5 w-3.5 flex-none place-items-center">
                  {s.state === 'running' ? <span className="oc-px" style={{ ['--c' as string]: '2px', gap: 1 }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
                    : s.state === 'done' ? <Check size={12} style={{ color: 'var(--oc-success)' }} /> : s.state === 'failed' ? <span className="oc-dot bad" style={{ width: 8, height: 8, borderRadius: 2 }} /> : <span className="oc-dot" style={{ width: 5, height: 5 }} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex gap-2"><span className={s.state === 'running' ? 'font-semibold' : ''}>{s.label}{s.state === 'skipped' ? ' · skipped' : ''}</span><span className="oc-mono ml-auto text-[10.5px] text-[var(--oc-subtle)]">{secs(s.started, s.ended)}</span></div>
                  {s.detail ? <div className={`oc-mono break-words text-[10.5px] ${s.state === 'failed' ? 'text-[var(--oc-red-text)]' : 'text-[var(--oc-muted)]'}`}>{s.detail.slice(0, 240)}</div> : null}
                </div>
              </li>
            ))}
          </ol>
          {render && job.state === 'done' ? (
            <div className="px-3 pb-2">
              <video src={render} controls playsInline className="max-h-[220px] w-full rounded-[8px] bg-black" />
              <div className="oc-mono mt-1 text-[10.5px] text-[var(--oc-muted)]">{job.result?.qa ? `${job.result.qa.w}×${job.result.qa.h} · ${job.result.qa.duration.toFixed(1)}s · ${issues.length ? `${issues.length} QA issues: ${issues.join('; ')}` : 'QA clean'}` : ''}</div>
            </div>
          ) : null}
          <div className="flex items-center gap-1.5 border-t border-[var(--oc-border)] px-3 py-2">
            {running ? <button type="button" className="oc-btn sm" onClick={() => void api.cancelJob(job.id).then(setJob, () => {})}><Square size={11} /> Cancel</button> : null}
            {failed || job.state === 'cancelled' ? <button type="button" className="oc-btn sm pri" onClick={() => void (job.state === 'interrupted'
              ? api.create(projectId, { prompt: job.input.prompt ?? '', voice: job.input.voice ?? null, reference: (job.input.reference as never) ?? null, assets: job.input.assets ?? [] })
              : api.retryJob(job.id)).then(setJob, () => {})}><RotateCcw size={12} /> Retry</button> : null}
            <span className="oc-sub ml-auto">{job.state === 'done' ? 'The timeline below is the film: edit away.' : running ? 'Real stages, no estimates' : ''}</span>
          </div>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
