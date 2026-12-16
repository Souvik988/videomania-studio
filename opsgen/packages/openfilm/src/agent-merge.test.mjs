import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mergeFilmText, mergeText } from './agent-merge.mjs';
import { agentCommand, edit } from './agent-edit.mjs';

const film = (clips) => `<!doctype html>
<html><head><meta name="viewport" content="width=1080, height=1920"></head><body>
<section>
  ${clips.pictures}
</section>
<section>
  ${clips.sounds}
</section>
</body></html>
`;
const base = film({
  pictures: '<iframe id="counter-01" src="c.html#t=0,1.6" at="7.12"></iframe>',
  sounds: '<audio id="music" src="music.wav" at="0" volume="0.5"></audio>',
});

test('a generator re-export over the person\'s film: its sound change taken, the person\'s picture change kept', () => {
  const ours = base.replace('at="7.12"', 'at="6.5" overrides=\'[{"at":"#counter","style":{"--to":"30"}}]\'');
  const theirs = base.replace('volume="0.5"', 'volume="0.8"');
  const { text, kept } = mergeFilmText(base, ours, theirs);
  assert.match(text, /id="counter-01"[^>]*at="6.5"/, 'the person moved the counter: it stays');
  assert.match(text, /--to/, 'and its prop');
  assert.match(text, /id="music"[^>]*volume="0.8"/, 'the new mix is taken');
  assert.deepEqual(kept.map((k) => k.split(String.fromCharCode(0))[1]), ['counter-01', 'counter-01'], 'the person units that stood are named');
});

test('where both changed one thing the person\'s stands and is named; a locked clip is kept whole', () => {
  const ours = base.replace('at="7.12"', 'at="6.5" data-locked="true"').replace('volume="0.5"', 'volume="0.3"');
  const theirs = base.replace('at="7.12"', 'at="9"').replace('src="c.html', 'src="c2.html').replace('volume="0.5"', 'volume="0.8"');
  const { text, kept, locked } = mergeFilmText(base, ours, theirs);
  assert.match(text, /id="counter-01" src="c.html#t=0,1.6" at="6.5"/, 'locked: neither the new place nor the new src');
  assert.match(text, /volume="0.3"/, 'both changed the volume: the person\'s');
  assert.ok(kept.some((k) => k.includes('music')), kept.join());
  assert.deepEqual(locked, ['counter-01']);
});

test('a caption track merged by lines: the generator\'s new style taken, the person\'s reworded cue kept', () => {
  const b = 'WEBVTT\n\nSTYLE\n::cue { color: #fff; }\n\ncap-001\n00:00:00.000 --> 00:00:01.000\nMost edits die\n';
  const o = b.replace('Most edits die', 'Most clips die');
  const t = b.replace('#fff', '#ff0');
  const m = mergeText(b, o, t);
  assert.match(m, /Most clips die/);
  assert.match(m, /#ff0/);
});

test('opsgen edit refuses a locked clip; undo and redo put the agent\'s edits back and again', () => {
  const dir = mkdtempSync(join(tmpdir(), 'opsgen-lock-'));
  writeFileSync(join(dir, 'film.html'), base);
  edit(dir, { op: 'move', id: 'counter-01', at: 5 });
  edit(dir, { op: 'lock', id: 'counter-01' });
  assert.throws(() => edit(dir, { op: 'move', id: 'counter-01', at: 2 }), /locked/);
  const lockedText = readFileSync(join(dir, 'film.html'), 'utf8');
  assert.match(lockedText, /data-locked="true"/);
  assert.match(agentCommand('undo', ['--film', dir]).lines[0], /undid edit lock counter-01/);
  assert.doesNotMatch(readFileSync(join(dir, 'film.html'), 'utf8'), /data-locked/);
  assert.match(agentCommand('undo', ['--film', dir]).lines[0], /undid edit move counter-01/);
  assert.match(readFileSync(join(dir, 'film.html'), 'utf8'), /at="7.12"/);
  agentCommand('redo', ['--film', dir]);
  agentCommand('redo', ['--film', dir]);
  assert.equal(readFileSync(join(dir, 'film.html'), 'utf8'), lockedText, 'redone: both edits back');
  assert.match(agentCommand('redo', ['--film', dir]).lines[0], /nothing to redo/);
});

test('a caption track (no clips) survives the merge', () => {
  const withCaps = (f) => f.replace('<section>', `<section>
  <track kind="captions" src="captions/build.vtt" srclang="en" label="Word builds">
</section>
<section>`);
  const b = withCaps(base);
  const { text } = mergeFilmText(b, b.replace('at="7.12"', 'at="6"'), b.replace('volume="0.5"', 'volume="0.8"'));
  assert.match(text, /<track kind="captions" src="captions\/build.vtt"/);
  assert.match(text, /at="6"/);
  assert.match(text, /volume="0.8"/);
});

test('opsgen merge --file merges a caption track by lines and is undoable', async () => {
  const { mergeCommand } = await import('./agent-merge.mjs');
  const { filmDir } = await import('./agent-edit.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'opsgen-text-'));
  writeFileSync(join(dir, 'film.html'), base);
  const b = 'WEBVTT\n\ncap-001\n00:00:00.000 --> 00:00:01.000\nMost edits die\n\ncap-002\n00:00:01.000 --> 00:00:02.000\nin the first\n';
  writeFileSync(join(dir, 'base.vtt'), b);
  writeFileSync(join(dir, 'new.vtt'), b.replace('in the first', 'in the opening'));
  writeFileSync(join(dir, 'cap.vtt'), b.replace('Most edits die', 'Most clips die'));
  const out = mergeCommand(['base.vtt', 'new.vtt', '--file', 'cap.vtt', '--film', dir].map((x) => (x.endsWith('.vtt') && x !== 'cap.vtt' ? join(dir, x) : x)), filmDir);
  assert.equal(out.code, 0, out.lines.join());
  const got = readFileSync(join(dir, 'cap.vtt'), 'utf8');
  assert.match(got, /Most clips die/);
  assert.match(got, /in the opening/);
  agentCommand('undo', ['--film', dir]);
  assert.match(readFileSync(join(dir, 'cap.vtt'), 'utf8'), /in the first/);
});
