import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPresetIndex, searchPresetIndex } from './preset-browser.mjs';

test('the browser counts and searches each catalog without treating references as timeline effects', () => {
  const native = { groups: { effect: [{ id: 'light', name: { en: 'Light & color' } }] }, items: [
    { id: 'effects/glow', cat: 'effect', kind: 'page', group: 'light', name: { en: 'Café glow' } },
    { id: 'effects/glow', cat: 'effect', kind: 'page', name: { en: 'Duplicate' } },
    { id: 'sounds/pop.wav', cat: 'sound', kind: 'sound', name: { en: 'Pop' } },
  ] };
  const index = buildPresetIndex(native, [
    { id: 'ae-effect:ec.glow', kind: 'ae-effect', name: 'Glow', engine: 'EffectCraft' },
    { id: 'pocket:400', kind: 'reference', name: 'Portrait glow' },
  ]);
  const page = (params) => searchPresetIndex(index, new URLSearchParams(params));
  assert.deepEqual(page({}).inventory, { native: 2, engine: 1, reference: 1 });
  assert.equal(page({ q: 'cafe light' }).items[0].id, 'effects/glow');
  assert.equal(page({ scope: 'engine', q: 'glow' }).items[0].engine, 'EffectCraft');
  assert.equal(page({ scope: 'reference', q: 'glow' }).items[0].scope, 'reference');
  assert.equal(page({ scope: 'all', category: 'sound' }).items[0].media, 'sounds/pop.wav');
  assert.equal(page({ limit: 1 }).next, 1);
  assert.equal(page({ limit: 1, offset: 1 }).next, null);
});

