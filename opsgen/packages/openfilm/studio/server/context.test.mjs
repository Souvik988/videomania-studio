import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CONTEXT_MD, parseContext, readContext, writeContext } from './context.mjs';

test('context and briefs are kept clean, with a markdown copy for the agent', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ctx-'));
  assert.deepEqual((await readContext(root)).briefs, []);
  const kept = await writeContext(root, {
    about: 'A wedding reel for Instagram', rules: 'Fast cuts on the beat; 9:16', junk: 1,
    brand: [{ id: 'b1', title: 'Warm film look', body: 'grain, gold highlights' }, { nope: true }],
    briefs: [{ id: 'x', title: 'Hook', body: 'first second: flash pop-in', status: 'doing' }, { id: 'y', title: 'Outro', status: 'weird' }],
  });
  assert.equal(kept.brand.length, 1);
  assert.equal(kept.briefs[1].status, 'todo');
  assert.equal('junk' in kept, false);
  const md = readFileSync(join(root, CONTEXT_MD), 'utf8');
  assert.match(md, /A wedding reel/);
  assert.match(md, /\[doing\] \*\*Hook\*\*/);
  assert.deepEqual(await readContext(root), kept);
  assert.equal(parseContext(null).followAgents, true);
});

test('tags say who and what is in each source, kept clean and written for the agent', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ctx-'));
  const kept = await writeContext(root, { tags: { 'assets/a.mp4': [{ kind: 'person', name: ' Asha ' }, { kind: 'alien', name: 'x' }], '': [{ kind: 'place', name: 'Kasol' }] } });
  assert.deepEqual(kept.tags, { 'assets/a.mp4': [{ kind: 'person', name: 'Asha' }] });
  assert.match(readFileSync(join(root, CONTEXT_MD), 'utf8'), /`assets\/a\.mp4`: person Asha/);
});
