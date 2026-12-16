import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { edit, timeline, agentCommand } from './agent-edit.mjs';

/* a film of stills and one real 4 s video, so lengths are known without a browser */
function film() {
  const dir = mkdtempSync(join(tmpdir(), 'opsgen-edit-'));
  mkdirSync(join(dir, 'assets'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=s=160x90:d=4:r=10', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', join(dir, 'assets', 'v.mp4')]);
  writeFileSync(join(dir, 'film.html'), `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1920, height=1080">
</head>
<body>
<section>
  <video id="a" src="assets/v.mp4" at="0" muted></video>
  <video id="b" src="assets/v.mp4#t=0,2" at="5" muted></video>
</section>
<section>
  <img id="logo" src="assets/logo.png#t=0,3" at="1">
</section>
</body>
</html>
`);
  return dir;
}
const text = (dir) => readFileSync(join(dir, 'film.html'), 'utf8');
const tl = (dir) => timeline(dir, true);
const clip = (dir, id) => tl(dir).tracks.flatMap((t) => t.clips).find((c) => c.id === id);

test('tl reads the whole film in one small object, with each clip\'s time', () => {
  const dir = film();
  const t = tl(dir);
  assert.equal(t.stage, '1920x1080');
  assert.equal(t.tracks.length, 2);
  assert.deepEqual([clip(dir, 'a').at, clip(dir, 'a').end], [0, 4]);
  assert.deepEqual([clip(dir, 'b').at, clip(dir, 'b').end], [5, 7]);
  assert.ok(timeline(dir).split('\n').length <= 4, 'one line per track');
});

test('move, trim, set and fade change only what they name', () => {
  const dir = film();
  edit(dir, [{ op: 'move', id: 'b', at: 4.5 }, { op: 'trim', id: 'a', in: 1, out: 3 }, { op: 'set', id: 'a', volume: 0.5 }, { op: 'fade', id: 'b', in: 0.2, out: 0.3 }]);
  assert.equal(clip(dir, 'a').vol, 0.5);
  assert.equal(clip(dir, 'b').at, 4.5);
  assert.deepEqual([clip(dir, 'a').in, clip(dir, 'a').out], [1, 3]);
  assert.deepEqual(clip(dir, 'b').fade, [0.2, 0.3]);
  assert.match(text(dir), /<video id="a" src="assets\/v\.mp4#t=1,3"/);
});

test('split makes two clips that together play the same source', () => {
  const dir = film();
  edit(dir, { op: 'split', id: 'a', t: 1.5 });
  assert.deepEqual([clip(dir, 'a').out, clip(dir, 'a-b').in, clip(dir, 'a-b').at, clip(dir, 'a-b').out], [1.5, 1.5, 1.5, 4]);
  assert.throws(() => edit(dir, { op: 'split', id: 'a', t: 9 }), /not inside/);
});

test('ramp turns one clip into pieces at different speeds and shifts what follows on its track', () => {
  const dir = film();
  edit(dir, { op: 'ramp', id: 'a', speeds: [[1, 0.5], [2, 1]] });
  assert.equal(clip(dir, 'a').speed, 0.5);
  assert.equal(clip(dir, 'a-r1').at, 1);
  assert.equal(clip(dir, 'a').out, 0.5);
  assert.equal(clip(dir, 'a-r1').in, 0.5);
  assert.equal(clip(dir, 'a-r1').end, 3);
});

test('delete can ripple the gap closed', () => {
  const dir = film();
  edit(dir, { op: 'delete', id: 'a', ripple: true });
  assert.equal(clip(dir, 'b').at, 1);
  assert.equal(clip(dir, 'a'), undefined);
});

test('kf writes the keyframes and the animation on the clip', () => {
  const dir = film();
  edit(dir, { op: 'kf', id: 'logo', frames: { '0%': 'scale: 1', '100%': 'scale: 1.2' } });
  assert.match(text(dir), /@keyframes kf-logo/);
  assert.match(text(dir), /animation: kf-logo 3s/);
});

test('an edit that would overlap clips on one track is refused and nothing is written', () => {
  const dir = film();
  const before = text(dir);
  assert.throws(() => edit(dir, [{ op: 'move', id: 'b', at: 1 }]), /overlap/);
  assert.equal(text(dir), before);
});

test('a dry run writes nothing, and a batch is all or nothing', () => {
  const dir = film();
  const before = text(dir);
  edit(dir, { op: 'move', id: 'b', at: 6 }, { dry: true });
  assert.equal(text(dir), before);
  assert.throws(() => edit(dir, [{ op: 'move', id: 'b', at: 6 }, { op: 'delete', id: 'nope' }]), /no clip "nope"/);
  assert.equal(text(dir), before);
});

test('add puts a clip on the first free track of its kind, or a new track', () => {
  const dir = film();
  edit(dir, { op: 'add', src: 'assets/v.mp4', at: 7.5, len: 1, id: 'c' });
  assert.equal(tl(dir).tracks.findIndex((t) => t.clips.some((c) => c.id === 'c')), 0);
  edit(dir, { op: 'add', src: 'assets/v.mp4', at: 0.5, len: 1, id: 'd' });
  assert.equal(tl(dir).tracks.length, 3);
});

test('the CLI entry answers with a code and lines', () => {
  const dir = film();
  const ok = agentCommand('tl', ['--film', dir]);
  assert.equal(ok.code, 0);
  assert.match(ok.lines[0], /^stage 1920x1080/);
  const bad = agentCommand('edit', ['{"op":"move","id":"zzz","at":1}', '--film', dir]);
  assert.equal(bad.code, 1);
  assert.match(bad.lines[0], /no clip "zzz"/);
});

test('a sound property on a picture is refused by the format\'s own parser, with nothing written', () => {
  const dir = film();
  const before = text(dir);
  assert.throws(() => edit(dir, { op: 'set', id: 'logo', volume: 0.5 }), /a still has no sound/);
  assert.equal(text(dir), before);
});

test('a clip dropped from a style preset says so in tl (data-style), so the agent knows which style was picked', () => {
  const dir = film();
  writeFileSync(join(dir, 'film.html'), text(dir).replace('<img id="logo"', '<img id="style-rf-07" data-style="rf-07"'));
  assert.equal(clip(dir, 'style-rf-07').style, 'rf-07');
  assert.match(timeline(dir), /style-rf-07\[[^\]]*style=rf-07\]/);
});

test('slip, roll and slide: the pro trims keep the film whole', () => {
  const dir = film();
  edit(dir, [{ op: 'trim', id: 'a', in: 0.5, out: 2.5 }, { op: 'move', id: 'b', at: 2 }, { op: 'trim', id: 'b', in: 1, out: 3 }]);
  edit(dir, { op: 'slip', id: 'a', by: 0.5 });
  assert.equal(clip(dir, 'a').in, 1); assert.equal(clip(dir, 'a').at, 0); assert.equal(clip(dir, 'a').end, 2);
  assert.throws(() => edit(dir, { op: 'slip', id: 'a', by: 5 }), /to spare/);
  edit(dir, { op: 'roll', id: 'a', by: 0.4 });            // the cut a|b moves to 2.4: a longer, b starts later in its source
  assert.equal(clip(dir, 'a').end, 2.4); assert.equal(clip(dir, 'b').at, 2.4); assert.equal(clip(dir, 'b').in, 1.4); assert.equal(clip(dir, 'b').end, 4);
  edit(dir, { op: 'slide', id: 'b', by: -0.2 });          // b moves earlier: a ends earlier, b's content unchanged
  assert.equal(clip(dir, 'a').end, 2.2); assert.equal(clip(dir, 'b').at, 2.2); assert.equal(clip(dir, 'b').in, 1.4);
});

test('grade writes numbers and the CSS filter they draw, and can be reset', () => {
  const dir = film();
  edit(dir, { op: 'grade', id: 'a', exposure: 0.5, contrast: 1.2, saturation: 0.8, temperature: 0.4 });
  const html = text(dir);
  assert.match(html, /filter: brightness\(1\.414\) contrast\(1\.2\) sepia\(0\.14\) saturate\(0\.8\)/);
  assert.match(html, /data-grade=/);
  edit(dir, { op: 'grade', id: 'a', saturation: 1.1 });
  assert.match(text(dir), /saturate\(1\.1\)/);
  assert.match(text(dir), /contrast\(1\.2\)/, 'earlier values kept');
  edit(dir, { op: 'grade', id: 'a', reset: true });
  assert.doesNotMatch(text(dir), /filter:|data-grade/);
});

test('an edit that leaves overlaps names every one of them, so one edit can fix them all', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join: pj } = await import('node:path');
  const { edit: run } = await import('./agent-edit.mjs');
  const dir = mkdtempSync(pj(tmpdir(), 'ov-'));
  writeFileSync(pj(dir, 'film.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=100, height=100"></head><body>
<section><img id="a" src="w.png#t=0,1" at="0"><img id="b" src="w.png#t=0,1" at="0.5"><img id="c" src="w.png#t=0,1" at="3"><img id="d" src="w.png#t=0,1" at="3.5"></section>
</body></html>\n`);
  writeFileSync(pj(dir, 'w.png'), '');
  assert.throws(() => run(dir, [{ op: 'move', id: 'c', by: 0 }]), /a overlaps b by 0\.5s; T0: c overlaps d by 0\.5s/);
  assert.doesNotThrow(() => run(dir, [{ op: 'len', id: 'a', dur: 0.5 }, { op: 'len', id: 'c', dur: 0.5 }]));
});
