import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { MOODS, octoSvg } from './octo.ts';

test('every mood draws Octo with eight arms, moves over time, and differs from the others', () => {
  const firsts = MOODS.map((m) => octoSvg(m, 0));
  assert.equal(new Set(firsts).size, MOODS.length, 'each mood has its own frame');
  for (const m of MOODS) {
    const a = octoSvg(m, 0), b = octoSvg(m, 700);
    assert.equal((a.match(/data-arm=""/g) ?? []).length, 8, `${m}: eight arms`);
    assert.match(a, /data-head=""/);
    assert.doesNotMatch(a, /NaN|undefined/, `${m}: every number is a number`);
    if (m !== 'error') assert.notEqual(a, b, `${m} animates`);
  }
  assert.match(octoSvg('cut', 0), /data-prop="scissors"/);
  assert.match(octoSvg('drag', 0), /data-prop="clip"/);
  assert.match(octoSvg('type', 0), /data-prop="laptop"/);
  assert.match(octoSvg('idle', 0), /data-beret=""/);
  assert.notEqual(octoSvg('idle', 1000, null, { look: [-1, 0] }), octoSvg('idle', 1000, null, { look: [1, 0] }), 'the eyes follow the pointer');
  assert.equal(octoSvg('idle', 1234), octoSvg('idle', 1234), 'the same moment draws the same frame');
});

test('a pose sheet for the eye (OCTO_SHEET=path.html)', () => {
  const out = process.env.OCTO_SHEET;
  if (!out) return;
  const cells = [...MOODS.filter((m) => m !== 'idle').flatMap((m) => [300, 900, 2600, 6000].map((t) => `<figure>${octoSvg(m, t)}<figcaption>${m} · ${t}</figcaption></figure>`)),
    ...[1000, 4000, 6300, 8000, 12000, 16000, 21000, 24000].map((t) => `<figure>${octoSvg('idle', t)}<figcaption>idle · ${t}</figcaption></figure>`),
    ...[60, 140, 240, 400].map((d) => `<figure>${octoSvg('celebrate', 5000 + d, { mood: 'think', at: 5000 })}<figcaption>think→celebrate +${d}</figcaption></figure>`),
    ...([[-1, -0.6], [1, 0.8]] as const).map((l) => `<figure>${octoSvg('idle', 1000, null, { look: l })}<figcaption>looks at pointer ${l}</figcaption></figure>`)];
  writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>body{background:#0d0d0f;color:#888;font:12px monospace;display:grid;grid-template-columns:repeat(4,200px);gap:16px;padding:20px}figure{margin:0}svg{width:200px;height:200px;background:#141416;border-radius:10px}</style>${cells.join('')}`);
});
