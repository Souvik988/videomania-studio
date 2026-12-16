import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TOOLS, answer } from './opsgen-mcp.mjs';

test('the opsgen tools speak MCP: initialize, list, call; a notification gets no answer, an unknown method an error', async () => {
  const init = await answer({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } });
  assert.deepEqual(init?.result?.serverInfo?.name, 'opsgen');
  assert.equal(await answer({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  const list = await answer({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.deepEqual(list?.result?.tools.map((t) => t.name), ['tl', 'edit', 'undo', 'look', 'get', 'asset', 'research', 'script_fresh', 'script_check', 'script_save']);
  assert.equal((await answer({ jsonrpc: '2.0', id: 3, method: 'nope' }))?.error?.code, -32601);
});

test('each tool is one opsgen command with its arguments as written', async () => {
  const args = (name, a) => TOOLS.find((t) => t.name === name).args(a);
  assert.deepEqual(args('edit', { ops: [{ op: 'fade', id: 'a', in: 0.3 }] }), ['edit', '[{"op":"fade","id":"a","in":0.3}]']);
  assert.deepEqual(args('get', { kind: 'transition', prompt: 'glitch', limit: 3 }), ['get', 'transition', '--prompt', 'glitch', '--limit', '3']);
  assert.deepEqual(args('asset', { brief: 'a cafe', size: '1024x1536' }), ['asset', 'a cafe', '--size', '1024x1536']);
  assert.deepEqual(args('research', { topic: 'gym reels', on: 'instagram' }), ['research', 'gym reels', '--on', 'instagram']);
  /* a real call: the timeline of a project, from its folder */
  const root = mkdtempSync(join(tmpdir(), 'mcp-tl-'));
  writeFileSync(join(root, 'film.html'), '<!doctype html><html><body><film-stage w="1080" h="1920"></film-stage></body></html>');
  const cwd = process.cwd();
  try {
    process.chdir(root);
    const out = await answer({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'tl', arguments: {} } });
    assert.equal(out?.result?.content?.[0]?.type, 'text');
    assert.ok(out?.result?.content?.[0]?.text.length > 0);
  } finally { process.chdir(cwd); }
});
