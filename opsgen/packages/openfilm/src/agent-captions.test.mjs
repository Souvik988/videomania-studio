import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cueNodes, cuePlain, readVtt, rewordCue } from './captions.mjs';
import { edit, timeline } from './agent-edit.mjs';

const times = (text) => cueNodes(text).flatMap(function walk(n) { return n.type === 'text' ? (n.text.trim() ? [n.t] : []) : n.children.flatMap(walk); });

test('a word-by-word cue reworded keeps its build: same times for as many words, its span kept', () => {
  const built = '<c.w>Most</c> <00:00:00.220><c.w>edits</c> <00:00:00.560><c.w>die</c>';
  const same = rewordCue(built, 'Most clips die', 0, 0.92);
  assert.equal(cuePlain(same), 'Most clips die');
  assert.deepEqual(times(same), [null, 0.22, 0.56]);
  assert.equal((same.match(/<c\.w>/g) ?? []).length, 3, 'each word in its <c.w> span (the pop animation)');
  const more = rewordCue(built, 'Nearly all edits die', 0, 0.92);
  const t = times(more);
  assert.equal(t.length, 4);
  assert.equal(t[0], null, 'the first word unstamped, as before');
  assert.ok(t.slice(1).every((x, i, a) => x > 0 && x < 0.92 && (i === 0 || x > a[i - 1])), 'spread in order inside the cue');
  assert.equal(rewordCue('plain words', 'other words', 0, 1), 'other words', 'a cue with no times stays plain');
});

function project() {
  const dir = mkdtempSync(join(tmpdir(), 'opsgen-cue-'));
  mkdirSync(join(dir, 'captions'));
  writeFileSync(join(dir, 'captions', 'build.vtt'), [
    'WEBVTT', '', 'STYLE', '::cue(c.w) { animation: pop 0.4s both; }', '',
    'cap-001', '00:00:00.000 --> 00:00:00.920 line:50% position:50% align:center size:84%',
    '<c.w>Most</c> <00:00:00.220><c.w>edits</c> <00:00:00.560><c.w>die</c>', '',
    'cap-002', '00:00:01.000 --> 00:00:02.000 line:50% position:50% align:center size:84%',
    '<c.w>in</c> <00:00:01.500><c.w>time</c>', '',
  ].join('\n'));
  writeFileSync(join(dir, 'film.html'), `<!doctype html>
<html><head><meta name="viewport" content="width=1080, height=1920"></head><body>
<section>
  <track kind="captions" src="captions/build.vtt" srclang="en" label="Word builds">
</section>
<section>
  <iframe id="counter-01" src="components/counter-01.html#t=0,1.6" at="3"></iframe>
</section>
</body></html>
`);
  return dir;
}

test('opsgen edit cue: drag (place), reword, retime and move a caption, the word build kept; tl lists the cues', () => {
  const dir = project();
  edit(dir, [
    { op: 'cue', id: 'cap-001', line: 30, position: 40 },
    { op: 'cue', id: 'cap-001', text: 'Most clips die' },
    { op: 'cue', id: 'cap-002', start: 1.2, end: 2.4 },
  ]);
  const vtt = readVtt(readFileSync(join(dir, 'captions', 'build.vtt'), 'utf8'));
  const [a, b] = vtt.cues;
  assert.match(a.settings, /line:30%/);
  assert.match(a.settings, /position:40%/);
  assert.equal(cuePlain(a.text), 'Most clips die');
  assert.deepEqual(times(a.text), [null, 0.22, 0.56]);
  assert.equal(b.start, 1.2);
  assert.equal(b.end, 2.4);
  assert.deepEqual(times(b.text), [null, 1.8], 'its words keep their place in the cue (1.5 of 1→2 is 1.8 of 1.2→2.4)');
  assert.equal(vtt.styles.length, 1, 'the look is untouched');
  assert.match(timeline(dir), /cap-001\[0→0\.92 "Most clips die"\]/);
  assert.throws(() => edit(dir, { op: 'cue', id: 'cap-002', by: -1.5 }), /overlap cap-001/);
  assert.throws(() => edit(dir, { op: 'cue', id: 'nope', text: 'x' }), /no cue "nope"/);
});

test('a locked caption track refuses an agent edit; prop sets a component prop as a Studio override', () => {
  const dir = project();
  edit(dir, { op: 'track', lock: 0 });
  assert.throws(() => edit(dir, { op: 'cue', id: 'cap-001', text: 'x' }), /locked/);
  edit(dir, { op: 'prop', id: 'counter-01', at: '#counter', style: { '--to': '30' } });
  edit(dir, { op: 'prop', id: 'counter-01', at: '#unit', text: 'CLIPS' });
  const html = readFileSync(join(dir, 'film.html'), 'utf8');
  const raw = /overrides='([^']*)'/.exec(html)?.[1];
  assert.ok(raw, html);
  const list = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  assert.deepEqual(list, [{ at: '#counter', style: { '--to': '30' } }, { at: '#unit', text: 'CLIPS' }]);
});
