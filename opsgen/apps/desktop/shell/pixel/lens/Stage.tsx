/**
 * The crew stage: nobody is on it until the person gives the crew a job. Then the Director walks on and plans, and the
 * others come on in production order (Editor, Sound, Colorist, QA Critic) as the agent's commands reach their jobs,
 * each handed a packet by the one before. Who works glows and bobs; who is done gets a tick; QA's tick is the stamp.
 */
import * as React from 'react';
import type { Crew } from '../../../chat/src/pixel/crew-model';
import type { LineEvent } from './data';
import director from '../sprites/director.png';
import editor from '../sprites/editor.png';
import sound from '../sprites/sound.png';
import colorist from '../sprites/colorist.png';
import qa from '../sprites/qa.png';

export const PIPELINE = [
  { role: 'director', label: 'PLAN', name: 'DIRECTOR', img: director, doing: 'planning the film' },
  { role: 'designer', label: 'ART', name: 'DESIGNER', img: colorist, doing: 'animating scenes' },
  { role: 'editor', label: 'CUT', name: 'EDITOR', img: editor, doing: 'cutting to the words' },
  { role: 'sound', label: 'AUDIO', name: 'SOUND', img: sound, doing: 'hits, music, mix' },
  { role: 'colorist', label: 'GRADE', name: 'COLORIST', img: colorist, doing: 'looks and effects' },
  { role: 'qa', label: 'QA', name: 'QA CRITIC', img: qa, doing: 'checking the rules' },
] as const;

type Role = (typeof PIPELINE)[number]['role'];
type State = 'working' | 'done' | 'wait' | 'fail';

/** Who is on stage, in production order: the Director first whenever the crew has a job. */
export function stageOf(crew: Crew, hasJob: boolean): Array<{ role: Role; state: State; task: string }> {
  const on = PIPELINE.filter((p) => crew.desks[p.role].status !== 'idle').map((p) => p.role as Role);
  if (hasJob && !on.includes('director')) on.unshift('director');
  const anyWorking = on.some((r) => crew.desks[r].status === 'working');
  return on.map((r) => {
    const d = crew.desks[r];
    let state: State = d.status === 'idle' ? 'done' : d.status;
    /* the Director plans until another crew member picks the work up */
    if (r === 'director' && d.status === 'idle') state = crew.running && !anyWorking && on.length === 1 ? 'working' : 'done';
    return { role: r, state, task: d.task };
  });
}

const LINE = ['hear', 'scout', 'plan', 'build', 'fx', 'sound', 'qa', 'deliver'];

/** The crew as the production line says (vm run's events), over what the chat's commands suggest. */
export function withLine(crew: Crew, line: LineEvent[]): Crew {
  if (!line.length) return crew;
  const desks = structuredClone(crew.desks);
  for (const e of line) {
    const d = desks[e.role as keyof typeof desks];
    if (!d) continue;
    d.status = e.status === 'start' ? (Date.now() - Date.parse(e.ts) < 2 * 3600_000 ? 'working' : 'wait') : e.status;
    d.task = e.status === 'wait' ? 'waiting for you' : e.status === 'fail' ? `stopped: ${e.stage}` : e.stage;
  }
  const last = line.at(-1)!;
  /* a start older than two hours is a line that stopped without saying so: not "working" */
  const fresh = Date.now() - Date.parse(last.ts) < 2 * 3600_000;
  return { ...crew, desks, running: crew.running || (last.status === 'start' && fresh) };
}

function LineStrip({ line }: { line: LineEvent[] }) {
  const state = (s: string) => [...line].reverse().find((e) => e.stage === s)?.status;
  return (
    <ol className="st-line" aria-label="production line">
      {LINE.map((s) => {
        const v = state(s);
        return <li key={s} className={`st-line__step st-line__step--${v ?? 'todo'}`} title={[...line].reverse().find((e) => e.stage === s)?.detail || s}>{s}<span className="sr-only"> {v ?? 'pending'}</span></li>;
      })}
    </ol>
  );
}

export function Stage({ crew: chatCrew, hasJob, line = [] }: { crew: Crew; hasJob: boolean; line?: LineEvent[] }) {
  const crew = withLine(chatCrew, line);
  const cast = stageOf(crew, hasJob || line.length > 0);
  const active = cast.findIndex((c) => c.state === 'working');
  const allDone = (!line.length || line.at(-1)?.stage === 'deliver' && line.at(-1)?.status === 'done') && cast.length > 0 && !crew.running && cast.every((c) => c.state === 'done');
  if (!cast.length) {
    return (
      <div className="st st--empty" aria-live="polite">
        <div className="st-curtain" aria-hidden="true" />
        <p className="st-empty__title">THE CREW IS OFF STAGE</p>
        <p className="st-empty__hint">Give them a job: type it, say it with the mic, or add a voice-over with +</p>
      </div>
    );
  }
  return (
    <div className={`st${allDone ? ' st--wrapped' : ''}`} aria-live="polite">
      {line.length ? <LineStrip line={line} /> : null}
      <div className="st-floor" aria-hidden="true" />
      {cast.map((c, i) => {
        const p = PIPELINE.find((x) => x.role === c.role)!;
        return (
          <div key={c.role} className={`st-member st-member--${c.state}${i === active ? ' st-member--active' : ''}`} style={{ ['--i' as string]: i }}>
            <div className="st-bubble"><span>{p.label}</span><i className={`st-mark st-mark--${c.state}`} /></div>
            {i === active ? <div className="st-spot" aria-hidden="true" /> : null}
            <img className={'st-sprite st-sprite--' + c.role} src={p.img} alt={p.name.toLowerCase()} draggable={false} />
            <div className="st-plate">{p.name}</div>
            <div className="st-task">{c.state === 'working' ? (c.task || p.doing) : c.state === 'wait' ? 'waiting' : c.state === 'fail' ? 'stopped' : 'done'}</div>
            {c.role === 'qa' && allDone ? <div className="st-stamp">APPROVED</div> : null}
          </div>
        );
      })}
      {active > 0 ? <div key={`packet-${cast[active]!.role}`} className="st-packet" style={{ ['--from' as string]: active - 1, ['--to' as string]: active, ['--n' as string]: cast.length }} aria-hidden="true" /> : null}
    </div>
  );
}
