import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crewOf, roleOf, type CrewItem } from './crew-model.ts';

const act = (id: string, detail: string, pending = false): CrewItem => ({ id, kind: 'act', detail, pending });

test('a command goes to the crew member whose job it is', () => {
  assert.equal(roleOf('vm_montage reel-mix-50'), 'editor');
  assert.equal(roleOf('vm edit \'[{"op":"move"}]\''), 'editor');
  assert.equal(roleOf('vm fx apply'), 'colorist');
  assert.equal(roleOf('vm grade in.mp4 --lut kodak'), 'colorist');
  assert.equal(roleOf('sound_mix.py'), 'sound');
  assert.equal(roleOf('vm plan --brief x'), 'director');
  assert.equal(roleOf('vm check reel'), 'qa');
  assert.equal(roleOf('something unknown'), 'editor');
  assert.equal(roleOf("Get-Content 'C:/x/film.html'"), 'director');
  assert.equal(roleOf("rg -n 'hook' film.html"), 'director');
  assert.equal(roleOf('openfilm look 0'), 'qa');
  assert.equal(roleOf('opsgen skill edit'), 'director');
});

test('a running step makes its desk work, finished steps make it done, the rest stay idle', () => {
  const c = crewOf([act('1', 'vm plan --brief x'), act('2', 'vm_montage reel', true), act('3', 'vm fx apply')]);
  assert.equal(c.desks.director.status, 'done');
  assert.equal(c.desks.editor.status, 'working');
  assert.equal(c.desks.colorist.status, 'done');
  assert.equal(c.desks.sound.status, 'idle');
  assert.equal(c.desks.qa.status, 'idle');
  assert.equal(c.running, true);
  assert.equal(c.driving, 'agent');
});

test('with nothing running the human has the move, once the agent has said its closing words', () => {
  const c = crewOf([act('1', 'vm tl reel'), { id: 't', kind: 'text', pending: false, text: 'done' }]);
  assert.equal(c.running, false);
  assert.equal(c.driving, 'you');
  assert.equal(c.desks.you.status, 'working');
});

test('the plan is the latest plan, receipts are the last four commands, tokens add up', () => {
  const items: CrewItem[] = [
    { id: 'p1', kind: 'plan', pending: false, plan: [{ content: 'a', status: 'completed' }] },
    ...[1, 2, 3, 4, 5].map((n) => act(`a${n}`, `vm tl ${n}`)),
    { id: 'p2', kind: 'plan', pending: false, plan: [{ content: 'a', status: 'completed' }, { content: 'b', status: 'pending' }] },
    { id: 't', kind: 'text', pending: false, text: 'x'.repeat(400) },
  ];
  const c = crewOf(items);
  assert.equal(c.plan.length, 2);
  assert.equal(c.receipts.length, 4);
  assert.equal(c.receipts[0]!.cmd, 'vm tl 2');
  assert.ok(c.tokens > 400 / 4);
});

test('an empty conversation is an idle floor', () => {
  const c = crewOf([]);
  assert.ok(Object.entries(c.desks).filter(([k]) => k !== 'you').every(([, d]) => d.status === 'idle'));
  assert.equal(c.tokens, 0);
});
