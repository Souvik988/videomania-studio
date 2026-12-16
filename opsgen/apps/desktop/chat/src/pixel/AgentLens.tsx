'use client';

import * as React from 'react';
import { applySkin, currentSkin, setSkin } from './skin';

const SCREENSHOT_TOKENS = 1600; // a 1568 x 882 picture, at width x height / 750

const projectId = () => /\/projects\/([^/?#]+)/.exec(location.pathname)?.[1] ?? null;
const tokensOf = (s: string) => Math.ceil(s.length / 4);

/**
 * The Agent Lens: the timeline exactly as the agent reads it (`opsgen tl`), with what each line costs in tokens. It is
 * the same text the commands return, so the person sees what the agent sees and the agent never needs the picture.
 */
export function AgentLens() {
  const [view, setView] = React.useState<'human' | 'agent'>(() => { try { return localStorage.getItem('opsgen.lens') === 'agent' ? 'agent' : 'human'; } catch { return 'human'; } });
  const [text, setText] = React.useState<string>('');
  const [error, setError] = React.useState<string | null>(null);
  const [skin, setSkinState] = React.useState(currentSkin());
  const choose = (v: 'human' | 'agent') => { setView(v); try { localStorage.setItem('opsgen.lens', v); } catch { /* per run */ } };

  React.useEffect(() => {
    if (view !== 'agent') return;
    let stop = false;
    const read = async () => {
      const id = projectId();
      if (!id) { setText(''); return; }
      try {
        const r = await fetch(`/api/projects/${id}/lens`, { cache: 'no-store' });
        if (!r.ok) throw new Error(String(r.status));
        const body = (await r.json()) as { text: string };
        if (!stop) { setText(body.text); setError(null); }
      } catch (e) { if (!stop) setError((e as Error).message); }
    };
    void read();
    const timer = setInterval(read, 2000);
    return () => { stop = true; clearInterval(timer); };
  }, [view]);

  const lines = text ? text.split('\n') : [];
  const total = tokensOf(text);
  const flip = () => { const n = skin === 'pixel' ? 'classic' : 'pixel'; setSkin(n); setSkinState(n); applySkin(n); };
  return (
    <>
      <div className="px-lens-launch px-switch" role="group" aria-label="view">
        <span role="button" tabIndex={0} className={view === 'human' ? 'on' : ''} onClick={() => choose('human')}>Human view</span>
        <span role="button" tabIndex={0} className={view === 'agent' ? 'on' : ''} onClick={() => choose('agent')}>Agent view</span>
        <span role="button" tabIndex={0} title="pixel / classic look" onClick={flip}>{skin === 'pixel' ? 'Pixel' : 'Classic'}</span>
      </div>
      {view === 'agent' ? (
        <section className="px-lens" aria-label="Agent lens">
          <header className="px-crew__head">
            <span className="px-title">Agent lens</span>
            <span className="px-sub">SAME STATE AS CLI</span>
          </header>
          <div className="px-lens__body">
            <div>$ opsgen tl</div>
            {error ? <div className="t">no timeline yet ({error})</div> : null}
            {lines.map((l, i) => <div key={i} className="row"><span className="l">{l}</span><span className="t">{tokensOf(l)} tok</span></div>)}
          </div>
          <div className="px-foot">
            <span>this read: <span className="px-lens__tok">~{total} tok</span> · a screenshot: ~{SCREENSHOT_TOKENS} tok</span>
            <span>no clicks, no screenshots</span>
          </div>
        </section>
      ) : null}
    </>
  );
}
