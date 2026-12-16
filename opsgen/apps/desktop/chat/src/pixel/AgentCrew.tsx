'use client';

import * as React from 'react';
import type { LocalTranscriptStore } from '@/lib/local-agent-run';
import { crewOf, JOBS, type Crew, type CrewItem } from './crew-model';
import { ROLES, spritePixels, SPRITE_SIZE, type Role } from './sprites';
import { publishLiveStore, publishPrompt } from './bus';

const TOKEN_LIMIT = 200_000;
const OPEN_KEY = 'opsgen.crew.open';

/** One character at a desk, drawn from its pixels on a canvas (crisp, any scale). */
export function PixelSprite({ role, scale = 4 }: { role: Role; scale?: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, SPRITE_SIZE * scale, SPRITE_SIZE * scale);
    for (const [x, y, color] of spritePixels(role)) { ctx.fillStyle = color; ctx.fillRect(x * scale, y * scale, scale, scale); }
  }, [role, scale]);
  return <canvas ref={ref} className="px-sprite" width={SPRITE_SIZE * scale} height={SPRITE_SIZE * scale} aria-hidden="true" />;
}

const BUBBLE = { idle: '·', working: '', done: 'OK', wait: 'WAIT', fail: 'STOP' } as const;

function Desk({ role, crew }: { role: Role; crew: Crew }) {
  const d = crew.desks[role];
  const j = JOBS[role];
  return (
    <div className={`px-desk px-desk--${d.status}`} title={`${j.name}: ${j.job}`}>
      <div className="px-bubble">{d.status === 'working' ? <span className="px-dots" /> : BUBBLE[d.status]}</div>
      <PixelSprite role={role} />
      <div className="px-plate">{j.name}</div>
      <div className="px-job">{j.job}</div>
      <div className="px-task">{d.task || (d.status === 'idle' ? 'idle' : '')}</div>
      <div className="px-tok">{role === 'you' ? crew.driving === 'you' ? 'take over any time' : 'watching' : `~${d.tokens} tok`}</div>
    </div>
  );
}

/** The crew floor above the conversation: who is working on what, the plan, the token cost and the last commands. */
/**
 * The crew's live turn, handed to the Agent Lens workspace (shell/pixel/lens), which is where the crew is shown. The chat
 * column itself shows nothing extra: one crew, one "who is driving" switch.
 */
export function AgentCrew({ store, prompt }: { store: LocalTranscriptStore; prompt?: string }) {
  React.useEffect(() => { publishLiveStore(store); }, [store]);
  React.useEffect(() => { publishPrompt(prompt); }, [prompt]);
  return null;
}
