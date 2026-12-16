/**
 * OpsGen's first screen: say what to make, attach a voiceover, footage, pictures, a script, pick (or drag in) a
 * reference video, and go. Agent mode starts a real production job (studio/server/create.mjs: analyse the reference,
 * transcribe, plan, build film.html, render, QA) and opens the project with its progress; Editor mode creates the
 * project with the files and opens the editor. Both are the same project afterwards.
 * In the Opscode system: ink primary, pixel loaders, the needs-you red only for real errors.
 */
import * as React from 'react';
import { Bot, PenLine, FileText, Film, FolderOpen, Image as ImageIcon, Link2, Music, Paperclip, Pause, Play, Scissors, Send, X } from 'lucide-react';
import { api, type Project, type Reference } from '@/api';
import { pxRain } from '@/lib/opscode-motion';
import { Mascot } from './Mascot';
import { Starfall } from './Starfall';
import { AgentChat, type ChatMode } from './AgentChat';
import { BrandChips, LengthBar, RunCard, type Brand } from './BrandStudio';

type Kind = 'video' | 'audio' | 'image' | 'text';
type Att = { key: string; file: File; kind: Kind; role: 'voice' | 'asset' | 'reference' | 'script'; progress: number; error?: string };
const kindOf = (f: File): Kind | null => (/^video\//.test(f.type) || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name) ? 'video'
  : /^audio\//.test(f.type) || /\.(wav|mp3|m4a|aac|flac|ogg)$/i.test(f.name) ? 'audio'
  : /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif)$/i.test(f.name) ? 'image'
  : /\.(txt|md|srt|vtt)$/i.test(f.name) ? 'text' : null);
const MAX = 2 * 1024 ** 3;
const REF_DRAG = 'application/x-opsgen-reference';
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const mb = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(0.1, b / 1e6).toFixed(1)} MB`);

function upload(projectId: string, file: File, to: string, onProgress: (p: number) => void): Promise<string> {
  return new Promise((done, fail) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/projects/${encodeURIComponent(projectId)}/files?path=${encodeURIComponent(to)}`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.min(0.99, e.loaded / e.total)); };
    xhr.onload = () => { let body: { path?: string; error?: string } = {}; try { body = JSON.parse(xhr.responseText); } catch { /* none */ }
      if (xhr.status >= 200 && xhr.status < 300) { onProgress(1); done(body.path ?? to); } else fail(new Error(body.error ?? `upload failed (${xhr.status})`)); };
    xhr.onerror = () => fail(new Error('upload failed: the connection dropped'));
    xhr.send(file);
  });
}

const EXAMPLES = [
  'A 30-second cinematic reel from my voiceover, cut to the rhythm of the reference',
  'A 9:16 travel recap of Kasol with bold captions and whip transitions',
  'A 15-second product teaser: hard cuts, punch-ins on every beat, editorial titles',
  'An explainer from my script with kinetic type and a calm grade',
];
const QUICK = ['Travel reel from my clips', 'Talking-head with bold captions', 'Product teaser, fast cuts', 'Explainer from a script'];

/** Types the examples out and back, one after another, while `on`. */
function useTypewriter(lines: readonly string[], on: boolean) {
  const [s, setS] = React.useState({ i: 0, n: 0, back: false });
  React.useEffect(() => {
    if (!on) return;
    const line = lines[s.i % lines.length]!;
    const wait = s.back ? 14 : s.n >= line.length ? 2200 : 34 + Math.random() * 40;
    const t = setTimeout(() => setS((q) => (q.back ? (q.n <= 0 ? { i: q.i + 1, n: 0, back: false } : { ...q, n: q.n - 2 })
      : q.n >= line.length ? { ...q, back: true } : { ...q, n: q.n + 1 })), wait);
    return () => clearTimeout(t);
  }, [s, on, lines]);
  const line = lines[s.i % lines.length]!;
  return { text: line.slice(0, Math.max(0, s.n)), full: line };
}

/** The film's length as the prompt says it ("30-second", "1 min", "15s"), else the reference's, else null. */
export function lengthOf(prompt: string, ref?: Reference | null): number | null {
  const m = /(\d+(?:\.\d+)?)\s*-?\s*(s|sec|secs|seconds?|m|min|mins|minutes?)\b/i.exec(prompt);
  if (m) return Number(m[1]) * (/^m/i.test(m[2]!) ? 60 : 1);
  return ref?.duration ? Math.round(ref.duration) : null;
}
const tc = (s: number) => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function Gallery({ title, note, list, tagsOf, picked, onPick }: { title: string; note: string; list: Reference[]; tagsOf: (r: Reference) => string[]; picked: string | null; onPick: (id: string) => void }) {
  const [tag, setTag] = React.useState<string | null>(null);
  const tags = [...new Set(list.flatMap(tagsOf))];
  const shown = list.filter((r) => !tag || tagsOf(r).includes(tag));
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-2">
        <h2 className="text-[17px] font-medium">{title}</h2>
        <span className="oc-mono text-[11px] text-[var(--oc-muted)]">{list.length}</span>
        <span className="oc-sub">{note}</span>
      </div>
      {tags.length > 1 ? (
        <div className="oc-tabs mb-3">
          <button type="button" className="oc-tab" aria-selected={!tag} onClick={() => setTag(null)}>All<span className="n">{list.length}</span></button>
          {tags.map((t) => <button key={t} type="button" className="oc-tab capitalize" aria-selected={tag === t} onClick={() => setTag(t)}>{t}<span className="n">{list.filter((r) => tagsOf(r).includes(t)).length}</span></button>)}
        </div>
      ) : null}
      <div className="oc-stagger grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">{shown.map((r) => <RefCard key={r.id} r={r} picked={picked === r.id} onPick={() => onPick(r.id)} />)}</div>
    </section>
  );
}

function RefCard({ r, picked, onPick }: { r: Reference; picked: boolean; onPick: () => void }) {
  const vid = React.useRef<HTMLVideoElement>(null);
  const [play, setPlay] = React.useState(false);
  return (
    <div role="button" tabIndex={0} aria-pressed={picked} data-reference={r.id} draggable
      onDragStart={(e) => { e.dataTransfer.setData(REF_DRAG, r.id); e.dataTransfer.effectAllowed = 'copy'; }}
      onClick={onPick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } }}
      onMouseEnter={() => { setPlay(true); void vid.current?.play().catch(() => {}); }}
      onMouseLeave={() => { setPlay(false); vid.current?.pause(); }}
      className={`oc-pick group relative cursor-pointer overflow-hidden rounded-[10px] border transition-colors ${picked ? 'sig-box' : 'border-[var(--oc-border)] hover:bg-[var(--oc-accent)]'}`}>
      <div className="relative bg-black" style={{ aspectRatio: r.w && r.h ? `${r.w} / ${r.h}` : '9 / 16', maxHeight: 260 }}>
        <img src={r.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        {play ? <video ref={vid} src={r.video} muted playsInline loop preload="none" autoPlay className="absolute inset-0 h-full w-full object-cover" /> : null}
        <span className="oc-mono absolute bottom-1.5 right-1.5 rounded-[4px] bg-black/70 px-1.5 text-[10.5px] text-white">{fmt(r.duration)}</span>
        <span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-[6px] bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100">{play ? <Pause size={12} /> : <Play size={12} />}</span>
      </div>
      <div className="px-2 py-1.5">
        <div className="truncate text-[12.5px] font-medium">{r.kind === 'style' ? <span className="oc-mono mr-1 text-[10.5px] text-[var(--oc-ember-text)]">{r.style}</span> : null}{r.title}</div>
        <div className="flex flex-wrap gap-1 pt-0.5">{r.tags.slice(0, 2).map((t) => <span key={t} className="oc-tag" style={{ height: 18, fontSize: 10.5 }}>{t}</span>)}</div>
      </div>
    </div>
  );
}

export function CreateHome({ onOpen, onProjects }: { onOpen: (projectId: string, job?: string) => void; onProjects: () => void }) {
  const [mode, setMode] = React.useState<'agent' | 'editor' | 'script'>('agent');
  const [prompt, setPrompt] = React.useState('');
  const [atts, setAtts] = React.useState<Att[]>([]);
  const [refs, setRefs] = React.useState<Reference[] | null>(null);
  const [refErr, setRefErr] = React.useState<string | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [link, setLink] = React.useState('');
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [over, setOver] = React.useState(false);
  const [recent, setRecent] = React.useState<Project[]>([]);
  const [brands, setBrands] = React.useState<Brand[]>([]);
  const [brand, setBrand] = React.useState<string | null>(() => { try { return localStorage.getItem('opsgen.brand.v1'); } catch { return null; } });
  const [length, setLength] = React.useState<number>(() => { try { return Number(localStorage.getItem('opsgen.length.v1')) || 60; } catch { return 60; } });
  React.useEffect(() => { try { localStorage.setItem('opsgen.length.v1', String(length)); if (brand) localStorage.setItem('opsgen.brand.v1', brand); else localStorage.removeItem('opsgen.brand.v1'); } catch { /* not kept */ } }, [length, brand]);
  React.useEffect(() => { fetch('/api/script/brands').then((r) => r.json()).then((j) => setBrands(j.brands ?? []), () => {}); }, []);
  const [runKick, setRunKick] = React.useState(0);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    api.references().then(setRefs, (e) => { setRefs([]); setRefErr(e instanceof Error ? e.message : String(e)); });
    api.projects().then((p) => setRecent(p.filter((x) => !x.missing).slice(0, 6)), () => {});
  }, []);
  const add = (files: FileList | File[]) => {
    const next: Att[] = [];
    for (const f of Array.from(files)) {
      const kind = kindOf(f);
      if (!kind) { setError(`${f.name}: not a video, sound, picture or text file`); continue; }
      if (f.size > MAX) { setError(`${f.name}: over 2 GB`); continue; }
      const hasVoice = [...atts, ...next].some((a) => a.role === 'voice');
      next.push({ key: `${f.name}-${f.size}-${f.lastModified}`, file: f, kind, role: kind === 'audio' && !hasVoice ? 'voice' : kind === 'text' ? 'script' : 'asset', progress: 0 });
    }
    setAtts((a) => [...a, ...next.filter((n) => !a.some((x) => x.key === n.key))]);
  };
  const ref = refs?.find((r) => r.id === picked) ?? null;
  const styles = (refs ?? []).filter((r) => r.kind === 'style');
  const films = (refs ?? []).filter((r) => r.kind !== 'style');
  const pick = (id: string) => { setPicked(picked === id ? null : id); setLink(''); };
  const typer = useTypewriter(EXAMPLES, !prompt && !focus);
  const secs = lengthOf(prompt, ref) ?? length;
  const aspect = /16\s*[:x]\s*9|landscape|youtube/i.test(prompt) ? '16:9' : /1\s*[:x]\s*1|square/i.test(prompt) ? '1:1' : ref && ref.w > ref.h ? '16:9' : '9:16';
  const mood = busy ? (busy.startsWith('Uploading') ? 'drag' : 'cut') : error ? 'error' : prompt ? (prompt.length > 40 ? 'cut' : 'think') : 'idle';
  const canGo = !busy && (prompt.trim().length > 0 || atts.some((a) => a.role === 'voice') || (mode === 'agent' && Boolean(brand)));

  const go = async () => {
    setError(null);
    if (!canGo) { setError('Say what to make, or attach a voiceover.'); return; }
    /* a brand picked, no files: the whole run for that brand (research → script → your voice → pictures → film) */
    if (mode === 'agent' && brand && !atts.length) {
      setBusy('Starting the run');
      const r = await fetch('/api/script/make', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ brand, length, topic: prompt.trim() || undefined }) });
      setBusy(null);
      if (!r.ok) { setError((await r.json().catch(() => ({}))).error ?? 'could not start the run'); return; }
      setRunKick((k) => k + 1);
      return;
    }
    try {
      setBusy('Creating the project');
      const script = atts.find((a) => a.role === 'script');
      const scriptText = script ? (await script.file.text()).slice(0, 4000) : '';
      const name = (prompt.trim() || ref?.title || 'New film').replace(/[^\w\s-]+/g, ' ').trim().split(/\s+/).slice(0, 6).join(' ') || 'New film';
      const project = await api.newProject(name);
      const paths: Record<string, string> = {};
      for (const a of atts) {
        setBusy(`Uploading ${a.file.name}`);
        const to = `assets/${a.role === 'voice' ? 'voice' : 'media'}/${a.file.name.replace(/[^\w.\- ]+/g, '_')}`;
        // eslint-disable-next-line no-await-in-loop
        paths[a.key] = await upload(project.id, a.file, to, (p) => setAtts((list) => list.map((x) => (x.key === a.key ? { ...x, progress: p } : x))))
          .catch((e) => { setAtts((list) => list.map((x) => (x.key === a.key ? { ...x, error: String(e.message ?? e) } : x))); throw e; });
      }
      if (boxRef.current) pxRain(boxRef.current, 30);
      /* the project opens in the mode it was made in */
      try { localStorage.setItem('opsgen.mode.v1', mode); } catch { /* not kept */ }
      if (mode === 'editor') { onOpen(project.id); return; }
      setBusy('Starting the production');
      const voice = atts.find((a) => a.role === 'voice');
      const refFile = atts.find((a) => a.role === 'reference');
      const job = await api.create(project.id, {
        prompt: [prompt.trim(), scriptText && `Script:\n${scriptText}`].filter(Boolean).join('\n\n'),
        voice: voice ? paths[voice.key] : null,
        reference: refFile ? { path: paths[refFile.key]! } : ref ? { id: ref.id } : link.trim() ? { url: link.trim() } : null,
        assets: atts.filter((a) => a.role === 'asset' && (a.kind === 'video' || a.kind === 'image' || a.kind === 'audio')).map((a) => paths[a.key]!),
        seconds: voice ? null : secs,
      });
      onOpen(project.id, job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(null);
    }
  };

  const icon = (k: Kind) => (k === 'video' ? <Film size={13} /> : k === 'audio' ? <Music size={13} /> : k === 'image' ? <ImageIcon size={13} /> : <FileText size={13} />);
  return (
    <div data-create-home="" className="oc relative isolate h-full overflow-y-auto bg-[var(--oc-sidebar)]">
      <div className="pointer-events-none fixed inset-0 -z-10"><Starfall busy={Boolean(busy)} /></div>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--oc-border)] bg-[var(--oc-sidebar)] px-5 py-2.5">
        <span className="text-[13.5px] font-semibold tracking-[-0.01em]">OpsGen</span>
        <div className="oc-seg" role="tablist" aria-label="Mode">
          <button type="button" role="tab" aria-pressed={mode === 'agent'} onClick={() => setMode('agent')}><Bot size={12} className="mr-1 inline" />Agent</button>
          <button type="button" role="tab" aria-pressed={mode === 'editor'} onClick={() => setMode('editor')}><Scissors size={12} className="mr-1 inline" />Editor</button>
          <button type="button" role="tab" aria-pressed={mode === 'script'} onClick={() => setMode('script')}><PenLine size={12} className="mr-1 inline" />Script</button>
        </div>
        <button type="button" className="oc-btn sm ghost ml-auto" onClick={onProjects}><FolderOpen size={13} /> Projects</button>
      </header>
      {mode === 'script' ? <ScriptDesk onOpen={onOpen} /> : null}
      <main className="oc-stagger mx-auto flex max-w-[980px] flex-col gap-6 px-5 pb-16 pt-12" hidden={mode === 'script'}>
        {mode === 'agent' && brands.length ? <BrandChips brands={brands} picked={brand} onPick={setBrand} onAdded={(b) => { setBrands((l) => [...l.filter((x) => x.slug !== b.slug), b]); setBrand(b.slug); }} /> : null}
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em]">{mode === 'agent' ? 'What are we making?' : 'Start an edit'}</h1>
          <p className="oc-sub mt-1">{mode === 'agent' ? 'Describe it, attach your voiceover and footage, and pick a reference to follow. Everything it makes stays editable.' : 'Bring your files in and open the timeline. The agent can join any time.'}</p>
        </div>
        <div ref={boxRef} data-px-reveal="" className={`oc-forge mt-14 p-3 ${over || busy ? 'hot' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const id = e.dataTransfer.getData(REF_DRAG); if (id) setPicked(id); else if (e.dataTransfer.files.length) add(e.dataTransfer.files); }}>
          <i className="vf tl"><i /><i /></i><i className="vf tr"><i /><i /></i><i className="vf bl"><i /><i /></i><i className="vf br"><i /><i /></i>
          <div className="oc-peek"><Mascot mood={mood} size={104} /></div>
          <div className="oc-rec" aria-hidden="true">
            <span className="dot" /><span>{busy ? 'Rolling' : 'Rec'}</span>
            {prompt || busy ? <span className="lvl"><i /><i /><i /><i /></span> : null}
            <span>TC {secs ? tc(secs) : '--:--:--'}</span><span>{aspect}</span>
            <span>{mode}</span>{ref ? <span className="truncate text-[var(--oc-ember-text)]">↳ {ref.kind === 'style' ? ref.style : 'ref'}</span> : null}
          </div>
          <div className="relative">
            {!prompt ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 px-[17px] py-2 text-[15px] leading-[24px] text-[var(--oc-subtle)]">{focus ? 'Describe the film… (Tab for the example)' : <>{typer.text}<span className="oc-caret" /></>}</div> : null}
            <textarea className="oc-textarea relative min-h-[112px] border-0 px-4 text-[15px] leading-[24px]" style={{ backgroundColor: 'transparent' }} value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Describe the video"
              onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void go(); if (e.key === 'Tab' && !prompt) { e.preventDefault(); setPrompt(typer.full); } }} />
          </div>
          {(atts.length || ref) ? (
            <div className="flex flex-wrap gap-1.5 px-1 pb-2">
              {ref ? <span className="oc-tag emb" style={{ height: 26 }}><Film size={12} /> {ref.kind === 'style' ? 'Style' : 'Reference'}: {ref.title}<button type="button" aria-label="Remove reference" onClick={() => setPicked(null)}><X size={11} /></button></span> : null}
              {atts.map((a) => (
                <span key={a.key} className={`oc-tag ${a.error ? 'bad' : ''}`} style={{ height: 26 }} title={a.error ?? `${a.file.name} · ${mb(a.file.size)}`}>
                  {icon(a.kind)}<span className="max-w-[160px] truncate">{a.file.name}</span>
                  {a.kind === 'audio' || a.kind === 'video' ? (
                    <select aria-label={`${a.file.name} is`} className="bg-transparent text-[11px] outline-none" value={a.role}
                      onChange={(e) => setAtts((l) => l.map((x) => (x.key === a.key ? { ...x, role: e.target.value as Att['role'] } : e.target.value === 'voice' && x.role === 'voice' ? { ...x, role: 'asset' } : x)))}>
                      {a.kind === 'audio' ? <option value="voice">voiceover</option> : null}
                      <option value="asset">{a.kind === 'audio' ? 'music' : 'footage'}</option>
                      {a.kind === 'video' ? <option value="reference">reference</option> : null}
                    </select>
                  ) : <span className="text-[11px] opacity-70">{a.role === 'script' ? 'script' : 'picture'}</span>}
                  {a.progress > 0 && a.progress < 1 ? <span className="oc-mono text-[10.5px]">{Math.round(a.progress * 100)}%</span> : null}
                  {!busy ? <button type="button" aria-label={`Remove ${a.file.name}`} onClick={() => setAtts((l) => l.filter((x) => x.key !== a.key))}><X size={11} /></button> : null}
                </span>
              ))}
            </div>
          ) : null}
          {linkOpen ? (
            <div className="flex gap-1.5 px-1 pb-2">
              <input className="oc-input" placeholder="https:// link to a reference video you may use" value={link} onChange={(e) => { setLink(e.target.value); setPicked(null); }} aria-label="Reference link" />
              <button type="button" className="oc-ib" aria-label="Close link" onClick={() => { setLinkOpen(false); setLink(''); }}><X size={13} /></button>
            </div>
          ) : null}
          {mode === 'agent' ? <LengthBar value={length} onChange={setLength} /> : null}
          <div className="flex items-center gap-1.5 border-t border-[var(--oc-border)] px-1 pt-2">
            <input ref={fileRef} type="file" multiple hidden accept="video/*,audio/*,image/*,.txt,.md,.srt,.vtt" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
            <button type="button" className="oc-btn sm" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}><Paperclip size={13} /> Attach</button>
            <button type="button" className="oc-btn sm ghost" onClick={() => setLinkOpen(true)} disabled={Boolean(busy)}><Link2 size={13} /> Reference link</button>
            <span className="oc-sub ml-1 hidden sm:inline">Drop files or a reference here · Ctrl+Enter</span>
            <div className="ml-auto flex items-center gap-2">
              {busy ? <span className="flex items-center gap-2 text-[12px] text-[var(--oc-muted)]"><span className="oc-px" style={{ ['--c' as string]: '3px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>{busy}</span> : null}
              <button type="button" className="oc-btn pri" disabled={!canGo} onClick={() => void go()} aria-label={mode === 'agent' ? 'Create video' : 'Open in editor'}>
                <Send size={13} /> {mode === 'agent' ? (brand && !atts.length ? `Make for ${brands.find((b) => b.slug === brand)?.name ?? brand}` : 'Create') : 'Open editor'}
              </button>
            </div>
          </div>
          {error ? <div className="sig-box red mx-1 mt-2 px-3 py-2 text-[12.5px]" role="alert"><span className="sig-k">Not started</span><div>{error}</div></div> : null}
        </div>

        {mode === 'agent' && brand ? <RunCard key={`${brand}-${runKick}`} brand={brand} length={length} /> : null}

        <div className="-mt-3 flex flex-wrap justify-center gap-1.5">{QUICK.map((q) => <button key={q} type="button" className="oc-chip" onClick={() => setPrompt(q)}><span className="sq" />{q}</button>)}</div>

        {recent.length ? (
          <section>
            <div className="oc-section">Continue</div>
            <div className="flex flex-wrap gap-1.5">{recent.map((p) => <button key={p.id} type="button" className="oc-btn sm" onClick={() => onOpen(p.id)}>{p.name}</button>)}</div>
          </section>
        ) : null}

        {refs === null ? <div className="grid place-items-center py-10"><span className="oc-px" style={{ ['--c' as string]: '9px' }}>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span></div>
          : !refs.length ? <div className="oc-empty"><b>No reference videos yet</b>{refErr ?? 'Put videos in a reference folder (~/.opsgen/pipeline.json → referenceDirs, or ~/.opsgen/references) and they show here.'}</div>
          : <>
            {styles.length ? <Gallery title="Styles" note="Presets from your saved reels: pick one and the film follows its motion, transitions and type." list={styles} tagsOf={(r) => (r.family ? [r.family] : r.tags)} picked={picked} onPick={pick} /> : null}
            {films.length ? <Gallery title="Your films" note="Click or drag one into the box: its rhythm, camera moves, transitions and captions are followed." list={films} tagsOf={(r) => r.tags} picked={picked} onPick={pick} /> : null}
          </>}
      </main>
    </div>
  );
}

/**
 * Script mode: the script writer's chat (studio/server/script.mjs) over the person's script workspace — researched,
 * in their voice, graded by the critic — and "Make video" to hand the newest script to Create.
 */
function ScriptDesk({ onOpen }: { onOpen: (projectId: string, job?: string) => void }) {
  const [making, setMaking] = React.useState<string | null>(null);
  const makeVideo = async () => {
    try {
      setMaking('Reading the newest script');
      const latest = await fetch('/api/script/latest').then((r) => r.json());
      if (!latest.script) { setMaking('No script yet: ask for one first'); return; }
      setMaking('Creating the project');
      const project = await api.newProject(String(latest.script.topic ?? 'Script').slice(0, 60));
      const job = await api.create(project.id, { prompt: latest.prompt, voice: null, reference: null, assets: [] });
      onOpen(project.id, job.id);
    } catch (e) { setMaking(e instanceof Error ? e.message : String(e)); }
  };
  const mode: ChatMode = {
    endpoint: '/api/script/chat',
    title: 'Your script writer',
    sub: 'Researches your audience and what works now, picks a fresh topic, takes a side, writes it in your voice, and grades it before you see it.',
    ideas: ["Write today's script", 'Give me 10 fresh ideas for my audience', 'Research what my customers complain about', 'Make this hook sharper: '],
    placeholder: 'Ask for a script, ideas, a hook, or paste a draft to fix…',
    footer: (
      <div className="flex items-center gap-2">
        <button type="button" className="oc-btn sm pri" disabled={Boolean(making && !/^No |:/.test(making))} onClick={() => void makeVideo()}><Film size={13} /> Make video from the newest script</button>
        {making ? <span className="oc-sub">{making}</span> : <span className="oc-sub">Your brand profile: ~/.opsgen/script/brand.md</span>}
      </div>
    ),
  };
  return (
    <div data-script-desk="" className="mx-auto flex h-[calc(100%-49px)] max-w-[860px] flex-col px-5 pb-6 pt-6">
      <div className="oc-panel min-h-0 flex-1 overflow-hidden" style={{ borderRadius: 14 }}>
        <AgentChat projectId="__script" mode={mode} />
      </div>
    </div>
  );
}
