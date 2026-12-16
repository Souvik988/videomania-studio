import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODEX_OFF, SYSTEM, codexArgs, explain, pickEngine, readEvent, toolLine } from './chat.mjs';

test('tool steps read as short chips', () => {
  assert.equal(toolLine('Bash', { command: `opsgen edit '[{"op":"move","clip":"a"},{"op":"trim"},{"op":"move"}]'` }), 'edit · move, trim');
  assert.equal(toolLine('Bash', { command: 'opsgen tl' }), 'tl');
  assert.equal(toolLine('Read', { file_path: 'C:/p/blueprint/blueprint.json' }), 'read blueprint/blueprint.json');
});

test('the agent edits through ops, never by rewriting film.html', () => {
  assert.match(SYSTEM, /Change it ONLY with `opsgen edit/);
  assert.match(SYSTEM, /Never write film\.html yourself/);
  assert.match(SYSTEM, /locked clips/);
});

test('a sign-in failure says how to fix it', () => {
  assert.match(explain('Not logged in · Please run /login'), /claude auth login/);
  assert.equal(explain('boom'), 'boom');
});

test('the chat runs lean: four tools, no MCP servers, skills or user plugins, a turn cap, and resumes', async () => {
  const { chatArgs } = await import('./chat.mjs');
  const a = chatArgs(null), r = chatArgs('abc');
  const after = (k) => a.slice(a.indexOf(k) + 1, a.indexOf(k) + 5);
  assert.deepEqual(after('--tools'), ['Bash', 'Read', 'Glob', 'Grep']);
  for (const k of ['--strict-mcp-config', '--disable-slash-commands', '--max-turns', '--effort']) assert.ok(a.includes(k), k);
  assert.equal(a[a.indexOf('--setting-sources') + 1], 'project,local');
  assert.ok(!a.includes('--resume'));
  assert.equal(r[r.indexOf('--resume') + 1], 'abc');
});

test('the chat runs on Claude Code or Codex: the one asked for when it is here, else Claude Code, else Codex', () => {
  assert.equal(pickEngine('codex', { claude: true, codex: true }), 'codex');
  assert.equal(pickEngine('codex', { claude: true, codex: false }), 'claude');
  assert.equal(pickEngine('auto', { claude: false, codex: true }), 'codex');
  assert.equal(pickEngine(undefined, { claude: true, codex: true }), 'claude');
  assert.equal(pickEngine('claude', { claude: false, codex: false }), null);
});

test('Codex runs lean, on the model a ChatGPT sign-in allows, may reach the network, and resumes a conversation', () => {
  const a = codexArgs(null), r = codexArgs('thread-1');
  assert.equal(a[0], 'exec');
  assert.ok(a.includes('--json') && a.includes('--ignore-user-config'));
  assert.equal(a[a.indexOf('-m') + 1], process.env.OPSGEN_CODEX_MODEL || 'gpt-6.1-terra');
  assert.ok(a.includes('read-only') && a.includes('approval_policy=never'), 'its shell only reads; it never stops to ask');
  assert.ok(a.some((x) => x.startsWith('mcp_servers.opsgen.args=')), 'its hands are the opsgen tools');
  assert.ok(a.includes('mcp_servers.opsgen.default_tools_approval_mode="approve"'), 'they run without a prompt no one would answer');
  for (const f of CODEX_OFF) assert.ok(a.join(' ').includes(`--disable ${f}`), f);
  assert.ok(!a.join(' ').includes('--disable image_generation'), 'it can still make pictures');
  assert.equal(a.at(-1), '-');
  assert.deepEqual(r.slice(-3), ['resume', 'thread-1', '-']);
});

test('both engines\' output reads as the same chat events', () => {
  assert.deepEqual(readEvent('codex', { type: 'thread.started', thread_id: 't1' }), { session: 't1' });
  assert.deepEqual(readEvent('codex', { type: 'item.started', item: { type: 'command_execution', command: `opsgen edit '[{"op":"fade"}]'` } }), { tool: 'edit · fade' });
  assert.deepEqual(readEvent('codex', { type: 'item.completed', item: { type: 'agent_message', text: 'Scene 1 fades in.' } }), { text: 'Scene 1 fades in.' });
  assert.deepEqual(readEvent('codex', { type: 'item.completed', item: { type: 'error', message: 'a config warning' } }), {}, 'a warning is not an answer');
  assert.equal(readEvent('codex', { type: 'turn.completed', usage: {} }).done?.error, null);
  assert.match(String(readEvent('codex', { type: 'turn.failed', error: { message: 'model_not_found' } }).done?.error), /refused the model/);
  assert.deepEqual(readEvent('claude', { type: 'stream_event', session_id: 's', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hi' } } }), { session: 's', text: 'Hi', delta: true });
  assert.deepEqual(readEvent('claude', { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'opsgen tl' } }] } }), { tool: 'tl' });
  assert.match(explain('Not logged in', 'codex'), /codex login/);
  assert.match(SYSTEM, /opsgen asset/);
  assert.match(SYSTEM, /opsgen research/);
});
