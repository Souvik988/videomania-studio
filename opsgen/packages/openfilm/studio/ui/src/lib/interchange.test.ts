import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeClips, toFcpxml, toOtio, toXmeml, type InterchangeInput } from './interchange.ts';
import { pausesOf } from './semantic.ts';

const input: InterchangeInput = {
  name: 'Kasol & co', fps: 25, width: 1080, height: 1920, root: 'C:\\films\\kasol',
  tracks: [
    { name: 'top', blocks: [{ id: 'title', kind: 'mg', src: 'scenes/title.html', startMs: 0, endMs: 1000 }] },
    { name: 'b-roll', blocks: [{ id: 'river', kind: 'video', src: 'assets/river.mp4', startMs: 1000, endMs: 3000, inMs: 4000 }] },
    { name: 'main', blocks: [{ id: 'a', kind: 'video', src: 'assets/a.mp4', startMs: 0, endMs: 2000 }, { id: 'b', kind: 'video', src: 'assets/a.mp4', startMs: 2000, endMs: 4000, inMs: 2000 }] },
    { name: 'music', blocks: [{ id: 'm', kind: 'music', src: 'assets/song.wav', startMs: 0, endMs: 4000 }] },
  ],
};

test('clips are placed in frames on lanes, pages are skipped', () => {
  const p = placeClips(input);
  assert.equal(p.skipped, 1);
  assert.equal(p.total, 100);
  const river = p.video.find((c) => c.id === 'river')!;
  assert.deepEqual([river.start, river.len, river.inF, river.lane], [25, 50, 100, 2]);
  assert.equal(p.video.find((c) => c.id === 'a')!.lane, 1);
  assert.equal(p.audio[0]!.lane, -1);
  assert.match(river.url, /^file:\/\/\/C:\/films\/kasol\/assets\/river\.mp4$/);
});

test('FCPXML 1.9, FCP7 XML and OTIO carry the same edit', () => {
  const fcp = toFcpxml(input);
  assert.match(fcp, /<fcpxml version="1.9">/);
  assert.match(fcp, /asset-clip ref="a\d" lane="2" name="river.mp4" offset="25\/25s" start="100\/25s" duration="50\/25s"/);
  assert.match(fcp, /Kasol &amp; co/);
  assert.equal((fcp.match(/<asset id=/g) ?? []).length, 3, 'one asset per file');
  const x = toXmeml(input);
  assert.match(x, /<xmeml version="5">/);
  assert.match(x, /<start>25<\/start><end>75<\/end><in>100<\/in><out>150<\/out>/);
  assert.equal((x.match(/<pathurl>/g) ?? []).length, 3, 'a file is written once, then referred to');
  const o = JSON.parse(toOtio(input));
  assert.equal(o.OTIO_SCHEMA, 'Timeline.1');
  const v2 = o.tracks.children.find((t: { name: string }) => t.name === 'V2');
  assert.equal(v2.children[0].OTIO_SCHEMA, 'Gap.1');
  assert.equal(v2.children[1].source_range.start_time.value, 100);
});

test('pauses between words become cuts, padded', () => {
  const w = (text: string, start: number, end: number) => ({ cue: 'c', text, start, end });
  assert.deepEqual(pausesOf([w('a', 0, 0.5), w('b', 0.7, 1), w('c', 2.5, 3)], 0.6), [{ startMs: 1080, endMs: 2420 }]);
});

import { keyframeLanes, stopsOf } from './keyframe-lanes.ts';
test('a clip\'s animations become keyframe lanes over its length', () => {
  assert.deepEqual(stopsOf('0% { scale: .8 } 45% { scale: 1.07 } to { scale: 1 }').map((s) => s.pct), [0, 45, 100]);
  const lanes = keyframeLanes('pop-in .23s ease-out both, pop-small .2s ease-out 1.17s', { 'pop-in': '0% {a:1} 100% {a:2}', 'pop-small': 'from {b:1} to {b:2}' }, 2);
  assert.equal(lanes.length, 2);
  assert.equal(lanes[1]!.delay, 1.17);
  assert.ok(Math.abs(lanes[1]!.stops[1]!.at - 0.685) < 1e-9);
  assert.deepEqual(keyframeLanes('spin 1s infinite', {}, 2), []);
});
