/**
 * Agent mode's chat (invideo's chat column, in the Opscode system), beside the film: Octo on top, the conversation,
 * a composer. Each message goes to the person's own Claude Code on this project (studio/server/chat.mjs), which edits
 * the film through `opsgen edit` ops; replies stream in word by word, tool steps show as small chips ("edit · move,
 * trim"), and Studio redraws the timeline as each edit lands. Octo's mood follows: thinking while it reads, cutting or
 * dragging while it edits, celebrating when done, drooping on an error. Stop ends a run; the conversation is kept in
 * the project (.film/chat.json) and resumes where it was.
 */
import * as React from 'react';
import { ArrowUp, Square, Wand2 } from 'lucide-react';
import { Mascot, type Mood } from './Mascot';
import { pxRain } from '@/lib/opscode-motion';

type Msg = { role: 'user' | 'agent'; text: string; tools?: string[]; error?: boolean; at: number; engine?: Engine };
type Engine = 'claude' | 'codex';
type Choice = Engine | 'auto';
const ENGINE_NAME: Record<Engine, string> = { claude: 'Claude Code', codex: 'ChatGPT' };
const CHOICE_KEY = 'opsgen.chat.engine';
const savedChoice = (): Choice => { try { const v = localStorage.getItem(CHOICE_KEY); return v === 'claude' || v === 'codex' ? v : 'auto'; } catch { return 'auto'; } };
const IDEAS = ['Make the intro more cinematic', 'Add a punch-in on the first word', 'Make the captions bolder', 'Shorten it to 8 seconds'];

/** Reads a text/event-stream response, calling `on` for every event. */
async function stream(res: Response, on: (e: { type: string; text?: string; error?: string | null; engine?: string }) => void) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
      const line = chunk.split('\n').find((l) => l.startsWith('data: '));
      if (line) { try { on(JSON.parse(line.slice(6))); } catch { /* skip */ } }
    }
  }
}

/** What the chat is for: a project's film (the default) or another agent on the same chat (the script writer). */
export type ChatMode = { endpoint: string; title: string; sub: string; ideas: readonly string[]; placeholder: string; footer?: React.ReactNode };

export function AgentChat({ projectId, onBusy, seed, onClose, mode }: { projectId: string; onBusy?: (busy: boolean) => void; mode?: ChatMode;
  /** text put in the composer from outside (the scene strip's Ask), with a counter so the same text can come twice */
  seed?: { text: string; n: number } | null; onClose?: () => void }) {
  const base = mode?.endpoint ?? `/api/projects/${encodeURIComponent(projectId)}/chat`;
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [draft, setDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [mood, setMood] = React.useState<Mood>('idle');
  /* which agent answers: the person's choice (Auto: Claude Code when it is here, else ChatGPT through Codex) */
  const [choice, setChoiceState] = React.useState<Choice>(savedChoice);
  const [here, setHere] = React.useState<Record<Engine, boolean>>({ claude: true, codex: false });
  const [answering, setAnswering] = React.useState<Engine | null>(null);
  const setChoice = (c: Choice) => { setChoiceState(c); try { localStorage.setItem(CHOICE_KEY, c); } catch { /* not kept */ } };
  const list = React.useRef<HTMLDivElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    fetch(base).then((r) => r.json()).then((d) => {
      setMsgs(d.messages ?? []);
      if (d.engines) setHere(d.engines);
      if (d.engine === 'claude' || d.engine === 'codex') setAnswering(d.engine);
    }, () => {});
  }, [base]);
  React.useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs]);
  React.useEffect(() => { onBusy?.(busy); }, [busy, onBusy]);
  const input = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => { if (seed?.text) { setDraft(seed.text); requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(seed.text.length, seed.text.length); }); } }, [seed?.n]);
  React.useEffect(() => {
    if (mood !== 'celebrate' && mood !== 'error') return;
    const t = setTimeout(() => setMood('idle'), 2600);
    return () => clearTimeout(t);
  }, [mood]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setDraft('');
    setBusy(true); setMood('think');
    setMsgs((m) => [...m, { role: 'user', text: message, at: Date.now() }, { role: 'agent', text: '', tools: [], at: Date.now() }]);
    const patch = (f: (last: Msg) => Msg) => setMsgs((m) => [...m.slice(0, -1), f(m[m.length - 1]!)]);
    try {
      const res = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message, engine: choice }) });
      if (!res.ok || !res.body) { const b = await res.json().catch(() => ({})); throw new Error(b.error ?? `the agent did not answer (${res.status})`); }
      let failed = false;
      await stream(res, (e) => {
        if (e.type === 'engine' && (e.engine === 'claude' || e.engine === 'codex')) { const en = e.engine; setAnswering(en); patch((l) => ({ ...l, engine: en })); }
        if (e.type === 'text' && e.text) { patch((l) => ({ ...l, text: l.text + e.text })); setMood((m) => (m === 'think' ? 'think' : m)); }
        if (e.type === 'tool' && e.text) { patch((l) => ({ ...l, tools: [...(l.tools ?? []), e.text!] })); setMood(/edit|move|trim|split|cut|ripple/.test(e.text) ? (/move|slide|track/.test(e.text) ? 'drag' : 'cut') : /^(tl|read|look|glob|grep)/.test(e.text) ? 'type' : 'think'); }
        if (e.type === 'error' || (e.type === 'done' && e.error)) { failed = true; patch((l) => ({ ...l, text: l.text || String(e.text ?? e.error), error: true })); }
      });
      setMood(failed ? 'error' : 'celebrate');
      if (!failed && box.current) pxRain(box.current, 24);
    } catch (e) {
      patch((l) => ({ ...l, text: e instanceof Error ? e.message : String(e), error: true }));
      setMood('error');
    } finally { setBusy(false); }
  };

  return (
    <aside data-agent-chat="" data-px-reveal="" className="oc flex h-full min-h-0 flex-col bg-[var(--oc-bg)]">
      <div className="flex items-center gap-3 border-b border-[var(--oc-border)] px-3 py-2">
        <Mascot mood={mood} size={48} />
        {onClose ? <button type="button" className="oc-ib order-last ml-auto" aria-label="Close chat" onClick={onClose}>×</button> : null}
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold">Octo</div>
          <div className="oc-sub flex items-center gap-1.5">{busy ? <><span className="oc-bars" style={{ height: 9 }}><i /><i /><i /></span>{mood === 'cut' ? 'cutting' : mood === 'drag' ? 'moving clips' : 'thinking'}{answering ? ` · ${ENGINE_NAME[answering]}` : ''}</> : `${mode ? 'your script writer' : 'your editing agent'} · ${answering ? ENGINE_NAME[answering] : choice === 'auto' ? 'Auto' : ENGINE_NAME[choice]}`}</div>
          <div className="oc-seg mt-1" role="radiogroup" aria-label="Agent" style={{ height: 22 }}>
            {(['auto', 'claude', 'codex'] as const).map((c) => {
              const off = c !== 'auto' && !here[c];
              return <button key={c} type="button" role="radio" aria-checked={choice === c} aria-pressed={choice === c} disabled={busy || off}
                title={off ? `${ENGINE_NAME[c as Engine]} is not set up on this computer` : c === 'auto' ? 'Claude Code when it is here, else ChatGPT' : `Edit with ${ENGINE_NAME[c as Engine]}`}
                onClick={() => setChoice(c)} style={{ fontSize: 10.5, padding: '0 7px', opacity: off ? 0.4 : 1 }}>{c === 'auto' ? 'Auto' : ENGINE_NAME[c as Engine]}</button>;
            })}
          </div>
        </div>
      </div>
      <div ref={list} className="oc-stagger min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {!msgs.length ? (
          <div className="pt-6 text-center">
            <div className="text-[14px] font-medium">{mode?.title ?? 'Tell Octo what to change'}</div>
            <div className="oc-sub mt-1">{mode?.sub ?? 'Edits land on the timeline as you watch. Locked clips stay put.'}</div>
            <div className="mt-4 flex flex-col items-stretch gap-1.5">{(mode?.ideas ?? IDEAS).map((i) => <button key={i} type="button" className="oc-btn sm justify-start" onClick={() => void send(i)}><Wand2 size={12} /> {i}</button>)}</div>
          </div>
        ) : msgs.map((m, i) => m.role === 'user' ? (
          <div key={i} className="ml-8 rounded-[12px] bg-[var(--oc-secondary)] px-3 py-2 text-[13.5px] leading-[21px]">{m.text}</div>
        ) : (
          <div key={i} className={m.error ? 'sig-box red px-3 py-2' : ''}>
            {m.tools?.length ? <div className="mb-1 flex flex-wrap gap-1">{m.tools.map((t, k) => <span key={k} className="oc-tag oc-mono" style={{ height: 19, fontSize: 10.5 }}>{t}</span>)}</div> : null}
            <div className="whitespace-pre-wrap text-[13.5px] leading-[21px]">{m.text || (busy && i === msgs.length - 1 ? <span className="oc-px" style={{ ['--c' as string]: '4px' }}>{Array.from({ length: 9 }, (_, k) => <i key={k} />)}</span> : '')}</div>
          </div>
        ))}
      </div>
      <div ref={box} className="m-2 rounded-[14px] border border-[var(--oc-input)] bg-[var(--oc-card)] p-2" style={{ boxShadow: 'var(--oc-shadow-frame)' }}>
        <textarea ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} aria-label="Message the agent" placeholder={mode?.placeholder ?? 'Ask for a change…'}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(draft); } }}
          className="w-full resize-none bg-transparent px-1 text-[14px] leading-[22px] outline-none placeholder:text-[var(--oc-subtle)]" />
        <div className="flex items-center justify-between">
          <span className="oc-sub px-1">Enter to send</span>
          {busy ? <button type="button" className="oc-ib" aria-label="Stop" onClick={() => void fetch(`${base}/stop`, { method: 'POST' })}><Square size={13} /></button>
            : <button type="button" aria-label="Send" disabled={!draft.trim()} onClick={() => void send(draft)} className="grid h-8 w-8 place-items-center rounded-full text-white transition-transform active:scale-95 disabled:opacity-40" style={{ background: 'linear-gradient(135deg,#ff6a3d,#ff3b30)' }}><ArrowUp size={15} /></button>}
        </div>
      </div>
      {mode?.footer ? <div className="border-t border-[var(--oc-border)] px-2 py-2">{mode.footer}</div> : null}
    </aside>
  );
}
