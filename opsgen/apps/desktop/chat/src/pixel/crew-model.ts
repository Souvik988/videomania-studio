/**
 * What the crew floor shows, worked out from the conversation the agent is already having (no new channel): each step
 * the agent takes names a file or a command, and the command says which crew member's job it is. Pure, so it is tested.
 * Tokens are an estimate (a quarter of the characters in the step, plus a small cost per call), marked `~` in the UI.
 */
import { ROLES, type Role } from './sprites.ts';

export interface CrewItem {
  id: string;
  kind: 'text' | 'act' | 'notice' | 'thought' | 'plan';
  detail?: string;
  query?: string;
  text?: string;
  plan?: Array<{ content: string; status: 'pending' | 'in_progress' | 'completed' }>;
  pending: boolean;
}

export type Status = 'idle' | 'working' | 'done' | 'wait' | 'fail';

export interface DeskState { status: Status; task: string; tokens: number }
export interface Receipt { id: string; cmd: string; ok: boolean; tokens: number }
export interface Crew {
  desks: Record<Role, DeskState>;
  plan: NonNullable<CrewItem['plan']>;
  receipts: Receipt[];
  tokens: number;
  running: boolean;
  driving: 'agent' | 'you';
}

/** The crew's jobs, one plain line each (what a first-time viewer should read). */
export const JOBS: Record<Role, { name: string; job: string }> = {
  director: { name: 'DIRECTOR', job: 'plans the film from the voice' },
  designer: { name: 'DESIGNER', job: 'builds artwork and animates scenes' },
  editor: { name: 'EDITOR', job: 'cuts clips to the words' },
  sound: { name: 'SOUND', job: 'hook hits, music, mix' },
  colorist: { name: 'COLORIST', job: 'looks, grade, effects' },
  qa: { name: 'QA CRITIC', job: 'checks hook, flashes, loudness' },
  you: { name: 'YOU', job: 'the human: your call, any time' },
};

const RULES: Array<[Role, RegExp]> = [
  ['qa', /\b(check|qa|score|critic|lufs|loudness|verify|validate|lint|test|look\b)/i],
  ['sound', /(sound|audio|music|sfx|mix\b|hook[-_ ]?sound|ducking|voice)/i],
  ['designer', /(scene|world|comp$|bridge|artwork|image)/i],
  ['colorist', /(grade|lut\b|color|colour|\bfx\b|vm_fx|effect|filter|glitch|look)/i],
  ['director', /(plan|hear|research|brief|recipe|brain|storyboard|script|idea|presets?|guide|readme|\.md$|style|skill|get-content|^cat$|^rg$|^grep$|^ls$|^dir$|^find$|^read|select-string|get-childitem|search)/i],
  ['editor', /(edit|\btl\b|timeline|montage|trim|split|cut|media|openfilm|opsgen|export|reframe|broll|move|clip|shot|render)/i],
];

/** The command's own word (`vm fx apply` -> `fx`, `vm_montage reel-mix` -> `vm_montage`): the film's name must not decide it. */
export function verbOf(text: string): string {
  const words = text.trim().replace(/^["'`$>\s]+/, '').split(/\s+/);
  const wrapper = /^(vm|opsgen|openfilm|python3?|node|bash|npx|uv|py|pwsh|powershell|cmd)(\.exe|\.py)?$/i;
  let i = 0;
  while (i < words.length - 1 && (wrapper.test(words[i]!) || words[i]!.startsWith('-'))) i++;
  return (words[i] ?? '').toLowerCase();
}

export function roleOf(text: string): Role {
  const verb = verbOf(text);
  for (const [role, re] of RULES) if (re.test(verb)) return role;
  return 'editor';
}

const estimate = (...parts: Array<string | undefined>) => 30 + Math.ceil(parts.reduce((n, p) => n + (p?.length ?? 0), 0) / 4);
const short = (s: string, n = 26) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function crewOf(items: CrewItem[]): Crew {
  const desks = Object.fromEntries(ROLES.map((r) => [r, { status: 'idle', task: '', tokens: 0 }])) as Record<Role, DeskState>;
  const receipts: Receipt[] = [];
  let tokens = 0;
  let plan: Crew['plan'] = [];
  for (const item of items) {
    if (item.kind === 'plan' && item.plan) {
      plan = item.plan;
      desks.director.status = desks.director.status === 'working' ? 'working' : 'done';
      desks.director.task ||= 'plan ready';
      continue;
    }
    if (item.kind === 'text') { tokens += estimate(item.text); continue; }
    if (item.kind !== 'act') continue;
    const said = item.detail ?? item.query ?? '';
    const t = estimate(said, item.text);
    tokens += t;
    if (!said) continue;
    const role = roleOf(said);
    const d = desks[role];
    d.tokens += t;
    d.task = short(said);
    if (item.pending) d.status = 'working'; else if (d.status !== 'working') d.status = 'done';
    receipts.push({ id: item.id, cmd: said, ok: !item.pending, tokens: t });
  }
  // a pending act may be followed by finished ones for the same role: the latest pending one wins
  for (const item of items) if (item.kind === 'act' && item.pending && (item.detail ?? item.query)) desks[roleOf((item.detail ?? item.query)!)].status = 'working';
  const running = items.some((i) => i.pending);
  /* the agent drives from the first step until its closing words */
  const mid = items.length > 0 && items[items.length - 1]!.kind !== 'text';
  const agent = running || mid;
  desks.you.status = agent ? 'idle' : 'working';
  desks.you.task = agent ? 'watching' : 'your move';
  return { desks, plan, receipts: receipts.slice(-4), tokens, running, driving: agent ? 'agent' : 'you' };
}
