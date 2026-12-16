import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cardHtml, filmOf, moveOf, pausesOf, planBlueprint, snap, videoMd, vttOf } from './blueprint.mjs';
import { timeline } from '../../src/agent-edit.mjs';

const words = [
  { t0: 0.1, t1: 0.5, w: 'This' }, { t0: 0.55, t1: 0.9, w: 'is' }, { t0: 1.6, t1: 2.0, w: 'Kasol' },
  { t0: 2.05, t1: 2.6, w: 'valley' }, { t0: 3.4, t1: 3.9, w: 'at' }, { t0: 3.95, t1: 4.6, w: 'dawn' },
];
const recipe = {
  source: 'ref.mp4', duration: 10, format: { w: 1080, h: 1920 }, pace: { asl: 2.5 },
  beats: [{ rel: [0, 0.25], camera: 'zoom_in' }, { rel: [0.25, 0.5], camera: 'pan_left', transition_in: 'dissolve' }, { rel: [0.5, 0.75], camera: 'static' }, { rel: [0.75, 1], camera: 'handheld' }],
  fx: [{ rel: 0.5, fx: 'flash_white', why: 'white flash at 5s' }, { rel: 0.9, fx: 'lens_warp', why: 'odd' }],
  captions: { position: 'center', upper: true },
};

test('cuts land in pauses between words, never mid-word', () => {
  assert.deepEqual(pausesOf(words), [1.25, 3]);
  assert.equal(snap(1.2, [1.25, 3]), 1.25);
  assert.equal(snap(2.0, [1.25, 3]), 2.0, 'no pause near: kept');
  assert.equal(moveOf('zoom_in'), 'push-in');
  assert.equal(moveOf('pan_left'), 'pan-left');
  assert.equal(moveOf(undefined), 'static');
});

test('a reference recipe becomes a blueprint on the person\'s voice and clips', () => {
  const bp = planBlueprint({ recipe, refId: 'ref-1', words, voice: { path: 'assets/vo.wav', duration: 5 },
    assets: [{ path: 'assets/a.mp4', kind: 'video', duration: 3 }, { path: 'assets/b.jpg', kind: 'image' }], prompt: 'A dawn walk' });
  assert.equal(bp.length, 5);
  assert.equal(bp.scenes.length, 4);
  assert.equal(bp.scenes[1].t0, 1.25, 'snapped from 1.25 (rel .25 × 5)');
  assert.equal(bp.scenes[2].t0, 2.5, 'no pause within reach of 2.5: kept');
  assert.equal(bp.scenes[0].move, 'push-in');
  assert.equal(bp.scenes[1].transition, 'dissolve');
  assert.equal(bp.scenes[0].asset.path, 'assets/a.mp4');
  assert.equal(bp.scenes[2].asset.in, 1.25, 'a reused clip shows new picture');
  assert.equal(bp.scenes[1].text, 'Kasol valley');
  assert.equal(bp.fx.length, 2);
  assert.ok(bp.limitations.some((l) => /no OpsGen equivalent/.test(l)));
  assert.equal(bp.stage.w, 1080);
  assert.equal(bp.reference.rights.startsWith('analysis only'), true);
});

test('the blueprint is a film OpsGen reads, with captions, voice and only placeable effects', () => {
  const bp = planBlueprint({ recipe, refId: 'ref-1', words, voice: { path: 'assets/vo.wav', duration: 5 }, assets: [{ path: 'assets/a.mp4', kind: 'video', duration: 30 }] });
  const dir = mkdtempSync(join(tmpdir(), 'bp-'));
  writeFileSync(join(dir, 'film.html'), filmOf(bp, { title: 'Dawn', captions: 'captions/narration.vtt' }));
  const tl = timeline(dir, true);
  const clips = tl.tracks.flatMap((t) => t.clips);
  assert.equal(clips.filter((c) => /^scene-/.test(c.id)).length, 4);
  assert.equal(clips.filter((c) => /^fx-/.test(c.id)).length, 1, 'the lens warp is listed, not placed');
  assert.ok(clips.some((c) => c.id === 'voice'));
  const vtt = vttOf(words, 3, true);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:00\.100 --> 00:00:02\.000\nTHIS <00:00:00\.550>IS <00:00:01\.600>KASOL/);
  assert.match(videoMd(bp, recipe), /^---\nmade_mix: measured/);
  assert.match(cardHtml('<b>hi</b>', { w: 100, h: 100 }), /&lt;b&gt;hi/);
});

test('no reference and no clips: an even rhythm of title cards, said so', () => {
  const bp = planBlueprint({ recipe: null, words, voice: { path: 'assets/vo.wav', duration: 5 }, assets: [] });
  assert.equal(bp.scenes.length, 2);
  assert.equal(bp.scenes[0].asset, null);
  assert.equal(bp.limitations.length, 2);
  assert.match(filmOf(bp, { title: 't' }), /<iframe id="scene-1" src="cards\/scene-1\.html#t=0,/);
});

import { scrub } from './create.mjs';
test('job errors never carry the studio key', () => {
  assert.equal(scrub('failed: open http://127.0.0.1:4767/open?key=abc123&to=x then ?key=zzz'), 'failed: open then ?key=…');
});

test('a scene longer than every clip gets the longest, slowed, and says so', () => {
  const bp = planBlueprint({ recipe: null, words: [], voice: { path: 'vo.wav', duration: 6 }, seconds: null,
    assets: [{ path: 'a.mp4', kind: 'video', duration: 2 }, { path: 'b.mp4', kind: 'video', duration: 3.5 }] });
  for (const s of bp.scenes) {
    const span = (s.t1 - s.t0) * (s.asset.speed ?? 1);
    const d = s.asset.path === 'a.mp4' ? 2 : 3.5;
    assert.ok(s.asset.in + span <= d + 1e-6, `${s.asset.path} ${s.asset.in}+${span} within ${d}`);
  }
});

import { safeUrl } from './create.mjs';
test('reference links: https to a public site only (no SSRF into this machine)', () => {
  assert.equal(safeUrl('https://www.youtube.com/watch?v=abc'), 'https://www.youtube.com/watch?v=abc');
  for (const bad of ['http://example.com/v.mp4', 'https://localhost/x', 'https://127.0.0.1/x', 'https://192.168.1.4/x', 'https://10.0.0.2/x', 'https://172.20.1.1/x',
    'https://[::1]/x', 'https://169.254.169.254/latest', 'https://user:pw@example.com/x', 'file:///etc/passwd', 'https://intranet/x', 'https://2130706433/x', 'not a url']) {
    assert.throws(() => safeUrl(bad), undefined, bad);
  }
});

test('flash cues never overlap on their track (a regression the chat agent found)', () => {
  const r = { ...recipe, fx: [0.4, 0.405, 0.41, 0.6].map((rel) => ({ rel, fx: 'flash_white' })) };
  const bp = planBlueprint({ recipe: r, words, voice: { path: 'v.wav', duration: 10 }, assets: [{ path: 'a.mp4', kind: 'video', duration: 30 }] });
  for (let i = 1; i < bp.fx.length; i++) assert.ok(bp.fx[i].t - bp.fx[i - 1].t >= 0.083, `${bp.fx[i - 1].t} → ${bp.fx[i].t}`);
  assert.deepEqual(bp.fx.map((f) => f.t), [4, 4.1, 6], '4.05 is inside the 4.0 flash: dropped');
});
