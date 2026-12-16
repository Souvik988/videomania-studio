/**
 * The crew's input: words, the mic (speech becomes words on this computer: POST /api/projects/<id>/dictate) and +
 * (a voice-over, footage, a reference video or pictures, put in the project's assets/inbox/<kind>/ and named in the
 * message so the crew knows what each file is for). It sends through the chat's own composer (bus.sendToAgent).
 */
import * as React from 'react';
import { Mic, Plus, Send, Square, X, AudioLines, Film as FilmIcon, Sparkles, Image as ImageIcon, Loader } from 'lucide-react';
import { sendToAgent } from '../../../chat/src/pixel/bus';

type Kind = 'voiceover' | 'footage' | 'reference' | 'picture';
const KINDS: Array<{ kind: Kind; label: string; hint: string; accept: string; icon: React.ReactNode }> = [
  { kind: 'voiceover', label: 'Voice-over', hint: 'the crew builds the film on it', accept: 'audio/*,video/*', icon: <AudioLines size={14} /> },
  { kind: 'footage', label: 'Footage', hint: 'clips to cut', accept: 'video/*', icon: <FilmIcon size={14} /> },
  { kind: 'reference', label: 'Reference video', hint: 'a style to learn and copy', accept: 'video/*', icon: <Sparkles size={14} /> },
  { kind: 'picture', label: 'Pictures', hint: 'logos, products, photos', accept: 'image/*', icon: <ImageIcon size={14} /> },
];
const SAY: Record<Kind, (paths: string[]) => string> = {
  voiceover: (p) => `Voice-over: ${p.join(', ')} (transcribe it and build the film on it).`,
  footage: (p) => `Footage to cut: ${p.join(', ')}.`,
  reference: (p) => `Reference video${p.length > 1 ? 's' : ''}: ${p.join(', ')} (learn the style with vm style learn, save it as a preset, build in it).`,
  picture: (p) => `Pictures to use: ${p.join(', ')}.`,
};

interface Pending { file: File; kind: Kind }

const safe = (name: string) => name.replace(/[^\w.\- ]+/g, '_').slice(-80);

export function Composer({ projectId, film }: { projectId: string | null; film: string }) {
  const [text, setText] = React.useState('');
  const [files, setFiles] = React.useState<Pending[]>([]);
  const [menu, setMenu] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [busy, setBusy] = React.useState<string | null>(null);
  const [rec, setRec] = React.useState<{ start: number; level: number } | null>(null);
  const picker = React.useRef<HTMLInputElement>(null);
  const kindRef = React.useRef<Kind>('voiceover');
  const recorder = React.useRef<MediaRecorder | null>(null);
  const area = React.useRef<HTMLTextAreaElement>(null);
  const [, tick] = React.useState(0);

  React.useEffect(() => {
    const el = area.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(120, el.scrollHeight)}px`; }
  }, [text]);
  React.useEffect(() => { if (!rec) return; const t = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(t); }, [rec]);

  const choose = (kind: Kind) => { kindRef.current = kind; setMenu(false); picker.current!.accept = KINDS.find((k) => k.kind === kind)!.accept; picker.current!.click(); };

  const upload = async (f: Pending): Promise<string> => {
    const path = `assets/inbox/${f.kind}/${safe(f.file.name)}`;
    const r = await fetch(`/api/projects/${projectId}/files?path=${encodeURIComponent(path)}`, { method: 'PUT', body: f.file });
    if (!r.ok) throw new Error(`${f.file.name}: ${r.status}`);
    const body = await r.json().catch(() => ({}));
    return (body.path as string) ?? path;
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy || (!text.trim() && !files.length)) return;
    setNotice('');
    try {
      const lines: string[] = [];
      if (files.length) {
        if (!projectId) throw new Error('open a project first');
        setBusy(`adding ${files.length} file${files.length > 1 ? 's' : ''}`);
        const by = new Map<Kind, string[]>();
        for (const f of files) by.set(f.kind, [...(by.get(f.kind) ?? []), await upload(f)]);
        for (const [k, p] of by) lines.push(SAY[k](p));
      }
      const words = text.trim() || (files.some((f) => f.kind === 'voiceover') ? `Make the film ${film} from this voice-over.` : 'Use these in the film.');
      if (sendToAgent([words, ...lines].join('\n'))) { setText(''); setFiles([]); }
      else setNotice('Open a project to send this brief.');
    } catch (err) {
      setNotice(`Could not add: ${(err as Error).message}`);
    } finally { setBusy(null); }
  };

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser(); an.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const r = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      const chunks: Blob[] = [];
      r.ondataavailable = (ev) => chunks.push(ev.data);
      let raf = 0;
      const meter = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setRec((s) => (s ? { ...s, level: m / 128 } : s)); raf = requestAnimationFrame(meter); };
      r.onstop = async () => {
        cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); setRec(null);
        const blob = new Blob(chunks, { type: 'audio/webm' });
        if (!projectId) return;
        setBusy('turning your voice into words');
        const res = await fetch(`/api/projects/${projectId}/dictate`, { method: 'POST', body: blob }).catch(() => null);
        if (res?.ok) {
          const { text: said } = await res.json();
          setText((t) => `${t ? `${t} ` : ''}${said ?? ''}`.trim());
          setBusy(null);
          area.current?.focus();
        } else {
          /* no dictation here: the recording itself goes to the crew as a voice note */
          setFiles((f) => [...f, { file: new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' }), kind: 'voiceover' }]);
          setBusy(null); setNotice('Your recording is attached as a voice note.');
        }
      };
      recorder.current = r;
      r.start();
      setRec({ start: performance.now(), level: 0 });
      meter();
    } catch (err) {
      setNotice(`Microphone unavailable: ${(err as Error).message}`);
    }
  };
  const stopMic = () => recorder.current?.state === 'recording' && recorder.current.stop();

  const secs = rec ? Math.floor((performance.now() - rec.start) / 1000) : 0;
  return (
    <form className="cp" onSubmit={send} onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); const list = [...e.dataTransfer.files]; setFiles((f) => [...f, ...list.map((file) => ({ file, kind: (file.type.startsWith('audio') ? 'voiceover' : file.type.startsWith('image') ? 'picture' : 'footage') as Kind }))]); }}>
      {!text && !files.length && !rec && <div className="cp-start" aria-label="Start an edit">
        <button type="button" onClick={() => choose('voiceover')}>Voiceover film</button>
        <button type="button" onClick={() => choose('footage')}>Cut footage</button>
        <button type="button" onClick={() => { setText('Build a layered 3D scene of '); area.current?.focus(); }}>3D scene</button>
      </div>}
      {notice && <div className="cp-busy" role="status">{notice}</div>}
      {files.length ? (
        <ul className="cp-files">
          {files.map((f, i) => (
            <li key={`${f.file.name}-${i}`}>
              <select value={f.kind} aria-label={`what ${f.file.name} is`} onChange={(e) => setFiles((all) => all.map((x, j) => (j === i ? { ...x, kind: e.target.value as Kind } : x)))}>
                {KINDS.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}
              </select>
              <span title={f.file.name}>{f.file.name}</span>
              <button type="button" aria-label={`remove ${f.file.name}`} onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}><X size={12} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      {busy ? <div className="cp-busy">{busy.startsWith('could') || busy.startsWith('the mic') || busy.startsWith('dictation') ? busy : <><Loader size={12} className="cp-spin" /> {busy}…</>}</div> : null}
      <div className="cp-row">
        <div className="cp-plus">
          <button type="button" className="cp-btn" aria-label="add a voice-over, footage, a reference or pictures" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Plus size={16} /></button>
          {menu ? (
            <div className="cp-menu" role="menu">
              {KINDS.map((k) => (
                <button key={k.kind} type="button" role="menuitem" onClick={() => choose(k.kind)}>{k.icon}<b>{k.label}</b><span>{k.hint}</span></button>
              ))}
            </div>
          ) : null}
          <input ref={picker} type="file" multiple hidden onChange={(e) => { const list = [...(e.target.files ?? [])]; setFiles((f) => [...f, ...list.map((file) => ({ file, kind: kindRef.current }))]); e.target.value = ''; }} />
        </div>
        {rec ? (
          <div className="cp-rec" aria-live="polite">
            <span className="cp-rec__dot" />
            <span>listening {secs}s</span>
            <span className="cp-rec__bars">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ height: `${Math.max(2, Math.min(18, rec.level * 22 * (0.4 + Math.abs(Math.sin(i * 1.7 + secs)))))}px` }} />)}</span>
          </div>
        ) : (
          <textarea ref={area} rows={1} value={text} placeholder="Tell the crew what to make…" aria-label="Message to the crew"
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
        )}
        <button type="button" className={`cp-btn cp-mic${rec ? ' on' : ''}`} aria-label={rec ? 'stop and turn into words' : 'speak'} onClick={rec ? stopMic : startMic}>{rec ? <Square size={14} /> : <Mic size={16} />}</button>
        <button type="submit" className="cp-btn cp-send" aria-label="send to the crew" disabled={!!busy || !!rec || (!text.trim() && !files.length)}><Send size={15} /></button>
      </div>
    </form>
  );
}
