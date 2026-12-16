/**
 * The Agent Lens workspace: OpsGen's editor for agents first and people second (mockup F2, design/opsgen-ui).
 * Left: the agent (crew, activity, checklist, token budget, command line). Top: the program, the timeline as the agent
 * reads it, the project, the effects, script/assets/references/brain. Bottom: the timeline. Every panel is a view of a
 * command's state (`opsgen tl`, `vm presets search`, ...): the agent never needs this screen, the person watches it.
 * EDIT BY HAND opens Studio's classic editor and chat for the rare hand edit; a button brings the crew back.
 */
import * as React from 'react';
import { ChevronDown, ChevronRight, Folder, Search, MousePointer2, Scissors, Hand, Film as FilmIcon, AudioLines, LayoutGrid, List, Play, Pause, SkipBack, SkipForward, Rewind, FastForward, Lock, Eye, Terminal } from 'lucide-react';
import { lastPrompt, liveItems, sendToAgent } from '../../../chat/src/pixel/bus';
import { crewOf, type Crew } from '../../../chat/src/pixel/crew-model';
import { setSkin } from '../../../chat/src/pixel/skin';
import { useBrain, useFiles, useFilm, useLens, useLibrary, useProjectId, useWave, libraryUrl, mediaUrl, nameOf, rulerLabel, timecode, tokensOf, type Research, type DirectedScene, type LineEvent, type Tl, type TlClip } from './data';
import director from '../sprites/director.png';
import editor from '../sprites/editor.png';
import sound from '../sprites/sound.png';
import colorist from '../sprites/colorist.png';
import qa from '../sprites/qa.png';
import runner from '../sprites/runner.png';
import { Stage } from './Stage';
import { PresetBrowser } from './PresetBrowser';
import './presets.css';
import { ProjectsPopover } from 'opsgen/studio-ui/components/ProjectsLibrary.tsx';
import { host } from '../../bridge';
import { Composer } from './Composer';

const CREW = [
  { role: 'director', label: 'PLAN', name: 'DIRECTOR', img: director },
  { role: 'editor', label: 'CUT', name: 'EDITOR', img: editor },
  { role: 'sound', label: 'AUDIO', name: 'SOUND', img: sound },
  { role: 'colorist', label: 'GRADE', name: 'COLORIST', img: colorist },
  { role: 'qa', label: 'QA', name: 'QA CRITIC', img: qa },
] as const;

const TOKEN_LIMIT = 200_000;
const SCREENSHOT_TOKENS = 1600;
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`);

/* ───────────────────────────── shared bits ───────────────────────────── */

function Panel({ title, right, className = '', children, foot }: { title: React.ReactNode; right?: React.ReactNode; className?: string; children: React.ReactNode; foot?: string }) {
  return (
    <section className={`lw-panel ${className}`}>
      <header className="lw-panel__head"><span className="lw-panel__title">{title}</span>{right}</header>
      <div className="lw-panel__body">{children}</div>
      {foot ? <footer className="lw-panel__foot"><code>{foot}</code></footer> : null}
    </section>
  );
}

const Box = ({ state }: { state: 'done' | 'doing' | 'todo' }) => <span className={`lw-box lw-box--${state}`} aria-hidden="true" />;

/* ───────────────────────────── the agent column ───────────────────────────── */

function AgentColumn({ crew, film, reply, projectId, hasJob, line }: { crew: Crew; film: string; reply: string; projectId: string | null; hasJob: boolean; line: LineEvent[] }) {
  const last = React.useSyncExternalStore(lastPrompt.subscribe, lastPrompt.get, lastPrompt.get);
  const step = line.at(-1);
  const status = step?.status === 'fail' ? 'STOPPED' : step?.status === 'wait' ? 'WAITING' :
    step?.status === 'start' ? (Date.now() - Date.parse(step.ts) < 2 * 3600_000 ? 'WORKING' : 'INTERRUPTED') :
    crew.running ? 'WORKING' : step?.stage === 'deliver' ? 'DELIVERED' : step || hasJob ? 'READY' : 'IDLE';
  const acts = crew.receipts;
  const shotLoop = Math.max(1, acts.length) * SCREENSHOT_TOKENS + crew.tokens;
  const cmdLoop = Math.max(1, crew.tokens);
  const cmdCells = Math.max(1, Math.round((cmdLoop / shotLoop) * 30));
  const done = crew.plan.filter((p) => p.status === 'completed').length;
  return (
    <aside className="lw-agent">
      <header className="lw-agent__head">
        <span className="lw-agent__title">&gt; OPSGEN CREW</span>
        <span className={`lw-status lw-status--${status === 'WORKING' ? 'on' : status === 'DELIVERED' ? 'done' : 'idle'}`}>{status}</span>
      </header>
      <Stage crew={crew} hasJob={hasJob} line={line} />
      {step && <details key={step.stage + step.status} className="lw-step" open={step.status === 'wait' || step.status === 'fail'}>
        <summary>{step.stage} · {line.filter(s => s.status === 'done').length}/8 complete</summary>
        <p>{step.detail || step.role + ' is working on this stage.'}</p>
      </details>}
      {status === 'WORKING' ? <div className="lw-runway" aria-hidden="true"><img src={runner} alt="" draggable={false} /><span className="lw-cable" /></div> : null}

      <div className="lw-convo">
        {last ? <div className="lw-prompt"><span className="lw-who lw-who--you">YOU</span>{last}</div> : null}
        {reply || crew.running ? (
          <div className={`lw-reply${crew.running ? ' lw-reply--working' : ''}`} aria-live="polite">
            <span className="lw-who">CREW</span><span className="lw-reply__text">{reply || 'on it'}</span>
          </div>
        ) : null}
      </div>

      {crew.plan.length ? (
        <>
          <h3 className="lw-h"><span>Plan</span><em>{done}/{crew.plan.length}</em></h3>
          <ul className="lw-checklist">
            {crew.plan.map((p, i) => (
              <li key={i}><Box state={p.status === 'completed' ? 'done' : p.status === 'in_progress' ? 'doing' : 'todo'} /><span>{p.content}</span></li>
            ))}
          </ul>
        </>
      ) : null}

      {acts.length ? (
        <>
          <h3 className="lw-h lw-h--dot"><span>Commands</span><em>no clicks, no screenshots</em></h3>
          <div className="lw-activity">
            {acts.map((r) => <div key={r.id} className={r.ok ? '' : 'lw-running'}><span>&gt; {r.cmd}</span><b>{k(r.tokens)}</b></div>)}
          </div>
          <div className="lw-compare">
            <div className="lw-compare__row"><span>this way</span><span>{k(cmdLoop)} tok</span></div>
            <div className="lw-bar lw-bar--good">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < cmdCells ? 'on' : ''} />)}</div>
            <div className="lw-compare__row"><span>with screenshots</span><span>{k(shotLoop)} tok</span></div>
            <div className="lw-bar lw-bar--bad">{Array.from({ length: 30 }, (_, i) => <i key={i} />)}</div>
          </div>
        </>
      ) : null}

      <div className="lw-spacer" />
      <Composer projectId={projectId} film={film} />
    </aside>
  );
}

/* ───────────────────────────── program ───────────────────────────── */

function Program({ id, name, aspect, fxFile, t, setT, playing, setPlaying, length, videoRef }: {
  id: string; name: string; aspect: string; fxFile: string | null; t: number; setT: (n: number) => void; playing: boolean; setPlaying: (b: boolean) => void; length: number; videoRef: React.RefObject<HTMLVideoElement | null>;
}) {
  const [frameT, setFrameT] = React.useState(0);
  React.useEffect(() => { if (!fxFile) { const h = setTimeout(() => setFrameT(t), playing ? 250 : 60); return () => clearTimeout(h); } }, [t, playing, fxFile]);
  const step = (d: number) => setT(Math.min(length, Math.max(0, t + d)));
  return (
    <Panel className="lw-program" title={<><FilmIcon size={13} /> PROGRAM: {name.toUpperCase()}</>} right={<span className="lw-chip">{aspect} <ChevronDown size={11} /></span>} foot="vm program">
      <div className="lw-screen">
        {fxFile ? (
          <video ref={videoRef} src={fxFile} playsInline preload="auto" onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onEnded={() => setPlaying(false)} />
        ) : (
          <img src={mediaUrl(id, 'film.html', 'frame', `&ms=${Math.round(frameT * 1000)}&w=360`)} alt="program frame" />
        )}
      </div>
      <div className="lw-transport">
        <div className="lw-transport__time"><b>{timecode(t)}</b><span>[ ]</span><span>{timecode(length)}</span></div>
        <input className="lw-scrub" type="range" min={0} max={length || 1} step={0.01} value={t} onChange={(e) => setT(Number(e.target.value))} aria-label="scrub" />
        <div className="lw-transport__btns">
          <button type="button" onClick={() => setT(0)} aria-label="to start"><SkipBack size={13} /></button>
          <button type="button" onClick={() => step(-1)} aria-label="back one second"><Rewind size={13} /></button>
          <button type="button" className="lw-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'pause' : 'play'}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
          <button type="button" onClick={() => step(1)} aria-label="forward one second"><FastForward size={13} /></button>
          <button type="button" onClick={() => setT(length)} aria-label="to end"><SkipForward size={13} /></button>
        </div>
      </div>
    </Panel>
  );
}

/* ───────────────────────────── the lens ───────────────────────────── */

function Lens({ text, crew, filmName }: { text: string; crew: Crew; filmName: string }) {
  const lines = text ? text.split(String.fromCharCode(10)) : [];
  return (
    <Panel className="lw-lens" title="AGENT LENS · THE CUT AS THE CREW READS IT" foot="opsgen tl">
      <div className="lw-tl">
        <div className="lw-tl__cmd">$ opsgen tl {filmName}</div>
        {lines.map((l, i) => <div key={`${i}-${l.slice(0, 12)}`} className="lw-tl__row"><span>{l}</span><span>{tokensOf(l)} tok</span></div>)}
        <div className="lw-synced"><i className="lw-spin" /> live: same state as the CLI</div>
      </div>
      <h3 className="lw-h"><span>Command receipts</span></h3>
      <div className="lw-receipts">
        {crew.receipts.length ? crew.receipts.slice(-3).map((r) => (
          <div key={r.id} className="lw-receipt">
            <Box state={r.ok ? 'done' : 'doing'} />
            <div><code>$ {r.cmd}</code><span className={r.ok ? 'lw-ok' : 'lw-wait'}>{r.ok ? 'ok' : 'running'}</span> <span>{r.tokens} tok</span></div>
            <button type="button" disabled={!r.ok} onClick={() => sendToAgent(`Undo this command, exactly and only it: ${r.cmd}`)}>Undo</button>
          </div>
        )) : <div className="lw-faint">the crew's commands appear here as they run</div>}
      </div>
    </Panel>
  );
}

/* ───────────────────────────── project, effects, dock ───────────────────────────── */

const FOLDER_NAMES: Array<[RegExp, string]> = [[/reels|footage|clips|broll/i, 'Reels'], [/sfx|sound/i, 'SFX'], [/voice|vo/i, 'Voice'], [/music|song/i, 'Music'], [/./, 'Assets']];

function ProjectPanel({ id, files }: { id: string; files: Array<{ path: string; kind: string }> }) {
  const bins = new Map<string, number>();
  for (const f of files) {
    const base = f.path.split('/').pop() ?? '';
    const where = f.path.includes('/') ? f.path.split('/').slice(-2, -1)[0]! : base;
    const name = /voice|vo\./i.test(base) ? 'Voice' : /music/i.test(base) ? 'Music' : (FOLDER_NAMES.find(([rx]) => rx.test(where))?.[1] ?? 'Assets');
    bins.set(name, (bins.get(name) ?? 0) + 1);
  }
  const videos = files.filter((f) => f.kind === 'video' && !/film(_fx)?\.mp4$/.test(f.path)).slice(0, 24);
  return (
    <Panel className="lw-project" title={<><Folder size={12} /> PROJECT</>} foot="vm tl">
      <label className="lw-search"><Search size={12} /><input aria-label="search the project" /></label>
      <ul className="lw-tree">
        {['Reels', 'SFX', 'Voice', 'Music', 'Assets'].filter((b) => bins.has(b)).map((b) => <li key={b} className="lw-bin"><Folder size={12} className="lw-folder" />{b} ({bins.get(b)})</li>)}
      </ul>
      <div className="lw-thumbs">
        {videos.map((v) => (
          <figure key={v.path}><img src={mediaUrl(id, v.path, 'poster')} alt={v.path} loading="lazy" /><figcaption><FilmIcon size={10} /> {v.path.split('/').pop()!.slice(0, 14)}</figcaption></figure>
        ))}
      </div>
    </Panel>
  );
}

function EffectsPanel({ lib, onBrowse }: { lib: ReturnType<typeof useLibrary>; onBrowse: (q: string) => void }) {
  const [query, setQuery] = React.useState('');
  const count = (cat: string) => lib?.items.filter(item => item.cat === cat).length;
  return <Panel className="lw-effects" title={<><LayoutGrid size={12} /> EFFECTS</>}>
    <form className="lw-library-launch" onSubmit={e => { e.preventDefault(); onBrowse(query); }}>
      <label className="lw-search"><Search size={12} /><input value={query} onChange={e => setQuery(e.target.value)}
        placeholder="Search…" aria-label="Search effects" /></label>
      <button type="submit">Browse library</button>
    </form>
    <dl className="lw-library-counts">
      {([['effect', 'Effects'], ['transition', 'Transitions'], ['filter', 'Looks'], ['sound', 'Sounds'], ['template', 'Templates']] as const)
        .map(([cat, name]) => <div key={cat}><dt>{name}</dt><dd>{count(cat)?.toLocaleString() ?? '…'}</dd></div>)}
    </dl>
  </Panel>;
}

function Dock({ id, folder, files, lib, filmName, research, scenes, seek }: { id: string; folder: string; files: Array<{ path: string; kind: string }>; lib: ReturnType<typeof useLibrary>; filmName: string; research?: Research; scenes: DirectedScene[]; seek: (t: number) => void }) {
  const [tab, setTab] = React.useState<'scenes' | 'script' | 'assets' | 'references' | 'brain'>('references');
  const brain = useBrain();
  const [script, setScript] = React.useState<Array<{ start: number; end: number; text: string }>>([]);
  React.useEffect(() => { fetch(`${folder}script.json`).then((r) => (r.ok ? r.json() : null)).then((b) => setScript(b?.lines ?? [])).catch(() => setScript([])); }, [folder]);
  const refs = (lib?.items ?? []).filter((i) => i.id.startsWith('videomania/styles/'));
  return (
    <section className="lw-panel lw-dock">
      <header className="lw-dock__tabs" role="tablist">
        {(['scenes', 'script', 'assets', 'references', 'brain'] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t.toUpperCase()}</button>)}
      </header>
      <div className="lw-dock__sub">
        <span><Folder size={12} className="lw-folder" /> {tab === 'references' ? `References (${refs.length})` : tab === 'scenes' ? `Scenes (${scenes.length})` : tab === 'script' ? `Script (${script.length})` : tab === 'assets' ? `Assets (${files.length})` : `Brain (${brain?.lessons.length ?? 0})`}</span>
        <span className="lw-dock__icons"><List size={13} /><LayoutGrid size={13} /></span>
      </div>
      <div className="lw-panel__body">
        {tab === 'references' ? (
          <>
          {research && <section className="lw-research"><strong>{research.niche || 'Reference research'}</strong><p>{research.reason}</p>
            {research.references.filter(r => r.url.startsWith('https://')).map(r => <a key={r.url} href={r.url} target="_blank" rel="noreferrer">{r.platform} · {r.family}{typeof r.views === 'number' ? ' · ' + r.views.toLocaleString() + ' views' : ''}</a>)}</section>}
          <div className="lw-refs">
            {refs.map((r) => (
              <button key={r.id} type="button" className="lw-ref" title={`${nameOf(r.name)}: build ${filmName} in this style`}
                onClick={() => sendToAgent(`Build this film in style ${r.style ?? r.id}: run vm style brief ${r.style ?? r.id} ${filmName}, then build my voice-over in it.`)}>
                <img src={libraryUrl(`${r.id}/poster.jpg`)} alt={nameOf(r.name)} loading="lazy" />
                <span>{r.badge ?? r.style}</span>
              </button>
            ))}
          </div>
        </>
        ) : tab === 'scenes' ? (
          <ol className="lw-script">{scenes.length ? scenes.map(s => <li key={s.id}><button className="lw-scene" onClick={() => seek(s.start)}>
            <b>{s.start.toFixed(1)}s · {s.camera}</b> {s.line}</button></li>) : <li>Directed scenes appear after the voiceover plan. Footage cuts appear on the timeline.</li>}</ol>
        ) : tab === 'script' ? (
          <ol className="lw-script">{script.length ? script.map((l, i) => <li key={i}><b>{l.start.toFixed(1)}s</b> {l.text}</li>) : <li className="lw-faint">No script yet: ask the crew to transcribe the voice (vm hear).</li>}</ol>
        ) : tab === 'assets' ? (
          <ul className="lw-assets">{files.map((f) => <li key={f.path}>{f.kind === 'audio' ? <AudioLines size={11} /> : <FilmIcon size={11} />} {f.path}</li>)}</ul>
        ) : (
          <ol className="lw-brain">{(brain?.lessons ?? []).map((l) => <li key={l.id}><b>{l.title}</b><span>{l.line}</span></li>)}</ol>
        )}
      </div>
      <footer className="lw-panel__foot"><code>{tab === 'brain' ? 'vm brain ask' : tab === 'references' ? 'vm style brief' : 'vm tl'}</code></footer>
    </section>
  );
}

/* ───────────────────────────── the timeline ───────────────────────────── */

function Wave({ id, clip, width }: { id: string; clip: TlClip; width: number }) {
  const w = useWave(id, clip.src);
  if (!w || !w.peaks.length || width < 4) return null;
  const from = clip.in ?? 0;
  const to = clip.out ?? w.duration;
  const n = Math.max(2, Math.floor(width / 2));
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * i) / (n - 1);
    const p = w.peaks[Math.min(w.peaks.length - 1, Math.floor((t / w.duration) * w.peaks.length))] ?? 0;
    pts.push(`${(i * width) / (n - 1)},${12 - p * 11}`);
  }
  for (let i = n - 1; i >= 0; i--) {
    const t = from + ((to - from) * i) / (n - 1);
    const p = w.peaks[Math.min(w.peaks.length - 1, Math.floor((t / w.duration) * w.peaks.length))] ?? 0;
    pts.push(`${(i * width) / (n - 1)},${12 + p * 11}`);
  }
  return <svg className="lw-wave" viewBox={`0 0 ${width} 24`} preserveAspectRatio="none"><polygon points={pts.join(' ')} /></svg>;
}

function Timeline({ id, tl, t, setT, filmName, aspect }: { id: string; tl: Tl | null; t: number; setT: (n: number) => void; filmName: string; aspect: string }) {
  const lane = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(900);
  React.useEffect(() => {
    const el = lane.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const length = Math.max(1, tl?.length ?? 1);
  const pps = width / length;
  const tracks = tl?.tracks ?? [];
  const isAudio = (tr: (typeof tracks)[number]) => tr.clips[0] && (tr.clips[0].kind === 'audio' || tr.clips[0].kind === 'sound');
  const vids = tracks.filter((tr) => !isAudio(tr));
  let a = 0;
  const labelOf = (tr: (typeof tracks)[number]) => (isAudio(tr) ? `A${++a}` : `V${vids.length - vids.indexOf(tr)}`);
  const step = length > 40 ? 5 : length > 15 ? 2.5 : 1;
  const ticks = Array.from({ length: Math.floor(length / step) + 1 }, (_, i) => i * step);
  const seek = (e: React.MouseEvent) => { const r = lane.current!.getBoundingClientRect(); setT(Math.max(0, Math.min(length, (e.clientX - r.left) / pps))); };
  return (
    <div className="lw-timeline-wrap lw-timeline-wrap--solo">
      <section className="lw-panel lw-timeline">
        <div className="lw-tl-top">
          <div className="lw-tools"><button type="button" className="on" aria-label="select"><MousePointer2 size={14} /></button><button type="button" aria-label="razor"><Scissors size={14} /></button><button type="button" aria-label="hand"><Hand size={14} /></button></div>
          <div className="lw-tc">{timecode(t)}</div>
          <span className="lw-seq">{filmName} <i>|</i> {length.toFixed(1)}s <i>|</i> {aspect}</span>
        </div>
        <div className="lw-tracks">
          <div className="lw-ruler-row">
            <div className="lw-head-spacer" />
            <div className="lw-ruler" onMouseDown={seek}>
              {ticks.map((s) => <span key={s} className="lw-tick" style={{ left: s * pps }}>{rulerLabel(s)}</span>)}
              {Array.from({ length: Math.floor(length) + 1 }, (_, s) => <i key={s} className="lw-minor" style={{ left: s * pps }} />)}
            </div>
          </div>
          {tracks.map((tr) => {
            const label = labelOf(tr);
            const audio = isAudio(tr);
            return (
              <div key={tr.track} className={`lw-track ${audio ? 'lw-track--a' : 'lw-track--v'}`}>
                <div className="lw-track__head">
                  {audio ? <AudioLines size={14} /> : <LayoutGrid size={14} />}<b>{label}</b>
                  <Lock size={12} className={tr.locked ? 'on' : ''} /><Eye size={12} className={tr.hidden ? '' : 'on'} />
                  <span className={`lw-ms ${tr.muted ? 'on' : ''}`}>M</span><span className="lw-ms">S</span>
                </div>
                <div className="lw-lane" ref={tr === tracks[0] ? lane : undefined} onMouseDown={seek}>
                  {tr.clips.map((c) => {
                    const left = c.at * pps;
                    const w = Math.max(3, (c.end - c.at) * pps);
                    const fx = c.kind === 'page' || c.id.startsWith('fx-') || c.id.startsWith('style-');
                    return (
                      <div key={c.id} className={`lw-clip lw-clip--${audio ? 'audio' : fx ? 'fx' : 'video'}${c.off ? ' off' : ''}`} style={{ left, width: w }} title={`${c.id} ${c.at.toFixed(2)}→${c.end.toFixed(2)}s`}>
                        <span className="lw-clip__badge">{fx || audio ? 'fx' : <FilmIcon size={11} />}</span>
                        <span className="lw-clip__name">{c.src.split('/').pop()}</span>
                        {audio ? <Wave id={id} clip={c} width={w} /> : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="lw-playhead" style={{ left: `calc(var(--lw-head) + ${t * pps}px)` }}><span>{timecode(t)}</span></div>
        </div>
        <footer className="lw-panel__foot"><code>vm edit</code></footer>
      </section>
    </div>
  );
}

/* ───────────────────────────── the workspace ───────────────────────────── */

export function Workspace() {
  const id = useProjectId();
  const [projectsOpen, setProjectsOpen] = React.useState(false);
  const [presetQuery, setPresetQuery] = React.useState<string | null>(null);
  const film = useFilm(id);
  const lens = useLens(id);
  const files = useFiles(id) ?? [];
  const lib = useLibrary();
  const items = React.useSyncExternalStore(liveItems.subscribe, liveItems.get, liveItems.get);
  const crew = React.useMemo(() => crewOf(items), [items]);
  /* the crew's latest words to the person (its last text in this turn), as plain text */
  const reply = React.useMemo(() => {
    const last = [...items].reverse().find((i) => i.kind === 'text' && i.text);
    return (last?.text ?? '').replace(/[`*_#>]/g, '').replace(/\s+/g, ' ').trim();
  }, [items]);
  /* Studio's classic editor, for the rare hand edit: from the menu, with a way back */
  /* the clean editor (viewer, timeline, left rail) is the default (user, 2026-11-21); the crew view is one menu item away */
  const [studio, setStudioState] = React.useState(() => { try { return localStorage.getItem('opsgen.view.v2') !== 'lens'; } catch { return true; } });
  const setStudio = (on: boolean) => { setStudioState(on); try { localStorage.setItem('opsgen.view.v2', on ? 'studio' : 'lens'); localStorage.removeItem('opsgen.driving'); } catch { /* per run */ } };
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); setStudio(!studio); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [studio]);
  const hasJob = crew.running || items.length > 0;
  const [t, setTState] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const length = lens?.tl.length ?? 0;
  const fx = files.find((f) => /(^|\/)film_fx\.mp4$/.test(f.path)) ?? files.find((f) => /(^|\/)film\.mp4$/.test(f.path));
  const fxFile = fx && film ? `${film.folder}${fx.path}` : null;
  const setT = (n: number) => { setTState(n); if (videoRef.current && Math.abs(videoRef.current.currentTime - n) > 0.08) videoRef.current.currentTime = n; };

  React.useEffect(() => {
    const v = videoRef.current;
    if (v) { if (playing) void v.play().catch(() => setPlaying(false)); else v.pause(); return; }
    if (!playing) return;
    let raf = 0; let last = performance.now();
    const tick = (now: number) => { setTState((x) => { const n = x + (now - last) / 1000; if (n >= length) { setPlaying(false); return length; } return n; }); last = now; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, fxFile, length]);

  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (studio || (e.target as HTMLElement)?.closest('dialog,button,a,select,summary,input,textarea,[contenteditable="true"]')) return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [studio]);

  if (!id) return null;
  if (studio) return null;   /* the clean editor: nothing floats over it; Ctrl+Shift+L opens the crew view */
  const name = (film?.name ?? 'film').replace(/\s+/g, '-').toLowerCase();
  const aspect = film ? (film.stage.h > film.stage.w * 1.4 ? '9:16' : film.stage.w > film.stage.h * 1.4 ? '16:9' : '1:1') : '9:16';
  return (
    <div className="lw" data-lw>
      {projectsOpen && <ProjectsPopover open currentProjectId={id}
        onClose={() => setProjectsOpen(false)} onCurrentRemoved={() => { location.assign('/'); }}
        onOpen={next => { setProjectsOpen(false); host.tabs?.open(next); }} />}
      {presetQuery !== null && <PresetBrowser project={id} time={t} film={name} initialQuery={presetQuery}
        onClose={() => setPresetQuery(null)} onApplied={() => { setPresetQuery(null); setStudio(true); }} />}
      <header className="lw-titlebar">
        <span className="lw-logo"><span className="lw-logo__ship" aria-hidden="true" />OpsGen</span>
        <span className="lw-sep">|</span><span className="lw-mode">AGENT LENS</span><span className="lw-sep">|</span>
        <span className="lw-tagline">{film?.name}</span>
        <nav className="lw-menu">
          <button type="button" onClick={() => setProjectsOpen(true)}>PROJECTS</button>
          <button type="button" onClick={() => { setPlaying(false); setPresetQuery(''); }}>EFFECTS</button>
          <button type="button" onClick={() => sendToAgent(`Export the current editable timeline for ${name} with vm openfilm render. Preserve its aspect ratio and my edits.`)}>EXPORT</button>
          <button type="button" title="Studio's classic editor, for editing by hand" onClick={() => setStudio(true)}>EDIT BY HAND</button>
          <button type="button" title="pixel or classic colours" onClick={() => setSkin('classic')}>CLASSIC LOOK</button>
        </nav>
      </header>
      <div className="lw-body">
        <AgentColumn crew={crew} film={name} reply={reply} projectId={id} hasJob={hasJob} line={lens?.line ?? []} />
        <main className="lw-main">
          <div className="lw-top">
            {id ? <Program id={id} name={name} aspect={aspect} fxFile={fxFile} t={t} setT={setT} playing={playing} setPlaying={setPlaying} length={length} videoRef={videoRef} /> : <section className="lw-panel" />}
            {id ? <Lens text={lens?.text ?? ''} crew={crew} filmName={name} /> : null}
            {id ? <ProjectPanel id={id} files={files} /> : null}
            <EffectsPanel lib={lib} onBrowse={q => { setPlaying(false); setPresetQuery(q); }} />
            {id && film ? <Dock id={id} folder={film.folder} files={files} lib={lib} filmName={name} research={lens?.research} scenes={lens?.scenes ?? []} seek={setT} /> : <section className="lw-panel" />}
          </div>
          {id ? <Timeline id={id} tl={lens?.tl ?? null} t={t} setT={setT} filmName={name} aspect={aspect} /> : null}
        </main>
      </div>
    </div>
  );
}
