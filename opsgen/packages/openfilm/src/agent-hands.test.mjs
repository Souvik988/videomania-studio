import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLATFORMS, asset, assetCommand, generatedDir, parse, research, researchMd, researchQueries, searchResults } from './agent-hands.mjs';

test('options are parsed, and one it does not take is refused by name', () => {
  assert.deepEqual(parse(['calm', 'beach', '--name', 'hero', '--size=1024x1536'], ['name', 'size']), { o: { name: 'hero', size: '1024x1536' }, rest: ['calm', 'beach'] });
  assert.throws(() => parse(['x', '--colour', 'red'], ['name']), /there is no --colour; it takes --name/);
});

test('research searches each platform\'s posts, and reads either shape of answer', () => {
  const q = researchQueries('gym motivation', ['instagram', 'reddit']);
  assert.deepEqual(q.map((x) => x.platform), ['instagram', 'reddit']);
  assert.equal(q[0].query, `${PLATFORMS.instagram} gym motivation`, 'no extra words that narrow the search');
  assert.equal(q[1].query, `${PLATFORMS.reddit} gym motivation video`);
  assert.equal(searchResults({ data: [{ url: 'https://youtube.com/shorts/a', title: 'A', description: 'Enjoy the videos and music you love, upload original content' }] })[0].about, '', 'a platform\'s own tagline is not a description');
  const v2 = { data: { web: [{ url: 'https://www.instagram.com/reel/a', title: 'A', description: 'hook' }, { url: 'not a link' }] } };
  const v1 = { data: [{ url: 'https://reddit.com/r/x', metadata: { title: 'B', description: 'post' } }] };
  assert.deepEqual(searchResults(v2), [{ url: 'https://www.instagram.com/reel/a', title: 'A', about: 'hook' }]);
  assert.deepEqual(searchResults(v1), [{ url: 'https://reddit.com/r/x', title: 'B', about: 'post' }]);
  assert.deepEqual(searchResults(null), []);
  const md = researchMd('gym', [{ platform: 'instagram', results: searchResults(v2) }, { platform: 'tiktok', results: [], error: '402 no credits' }]);
  assert.match(md, /## instagram\n- \[A\]\(https:\/\/www\.instagram\.com\/reel\/a\) — hook/);
  assert.match(md, /not searched: 402 no credits/);
  assert.match(md, /nothing downloaded/);
});

test('research without a key says how to give one; with one it writes research/<topic>.md and prints a few lines', async () => {
  const home = mkdtempSync(join(tmpdir(), 'hands-home-'));
  const project = mkdtempSync(join(tmpdir(), 'hands-project-'));
  writeFileSync(join(project, 'film.html'), '<!doctype html>');
  const saved = { home: process.env.OPSGEN_HOME, key: process.env.FIRECRAWL_API_KEY, url: process.env.OPSGEN_FIRECRAWL_URL, cwd: process.cwd() };
  /** @type {any[]} */
  const asked = [];
  const service = createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      asked.push({ auth: req.headers.authorization, ...JSON.parse(body) });
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(req.url.endsWith('/scrape') ? { success: true, data: { markdown: '# Glow up edit\n\nCaption: fast cuts on every beat', metadata: { title: 'Glow up edit' } } }
        : { success: true, data: { web: [{ url: 'https://www.pinterest.com/pin/1', title: 'Glow up edit', description: 'fast cuts' }] } }));
    });
  });
  await new Promise((done) => service.listen(0, '127.0.0.1', () => done(undefined)));
  try {
    process.env.OPSGEN_HOME = home;
    delete process.env.FIRECRAWL_API_KEY;
    process.env.OPSGEN_FIRECRAWL_URL = `http://127.0.0.1:${/** @type {any} */ (service.address()).port}`;
    process.chdir(project);
    const none = await research(['glow up']);
    assert.equal(none.code, 1);
    assert.match(none.lines[0], /opsgen research --key/);
    assert.equal((await research(['--key', 'fc-test'])).code, 0);
    assert.equal(JSON.parse(readFileSync(join(home, 'keys.json'), 'utf8')).firecrawl, 'fc-test');
    const done = await research(['glow', 'up', '--on', 'pinterest,reddit', '--limit', '3']);
    assert.equal(done.code, 0, done.lines.join('\n'));
    assert.match(done.lines[0], /^2 posts on "glow up" from pinterest 1, reddit 1 → research\/glow-up\.md$/);
    assert.deepEqual(asked.map((a) => [a.auth, a.limit]), [['Bearer fc-test', 3], ['Bearer fc-test', 3]]);
    assert.match(readFileSync(join(project, 'research', 'glow-up.md'), 'utf8'), /\[Glow up edit\]\(https:\/\/www\.pinterest\.com\/pin\/1\)/);
    const read = await research(['--read', 'https://www.pinterest.com/pin/1']);
    assert.equal(read.code, 0, read.lines.join('\n'));
    assert.match(read.lines[0], /→ research\/read-.+\.md$/);
    assert.equal(asked.at(-1).url, 'https://www.pinterest.com/pin/1');
  } finally {
    process.chdir(saved.cwd);
    service.close();
    for (const [k, v] of [['OPSGEN_HOME', saved.home], ['FIRECRAWL_API_KEY', saved.key], ['OPSGEN_FIRECRAWL_URL', saved.url]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

test('an asset is made by Codex\'s image tool with the model the ChatGPT sign-in allows, outside a project it is refused', async () => {
  const c = assetCommand('a neon supermarket at night', { size: '1024x1536' });
  assert.ok(c.cmd === process.execPath || c.cmd === 'codex', 'Codex, run with Node when its script is found');
  assert.equal(c.shell, c.cmd === 'codex' && process.platform === 'win32', 'no shell between when it can be helped');
  assert.deepEqual(c.args.slice(c.args.indexOf('-m'), c.args.indexOf('-m') + 2), ['-m', process.env.OPSGEN_IMAGE_MODEL || 'gpt-6.1-terra']);
  assert.ok(c.args.includes('--ignore-user-config') && c.args.includes('--json') && c.args.includes('read-only'), 'it writes nothing: the picture is taken from Codex\'s own folder');
  assert.match(generatedDir('t1').replace(/\\/g, '/'), /generated_images\/t1$/);
  assert.match(c.prompt, /image_generation tool/);
  assert.match(c.prompt, /Size 1024x1536/);
  assert.match(c.prompt, /neon supermarket/);
  const cwd = process.cwd();
  try {
    process.chdir(mkdtempSync(join(tmpdir(), 'hands-none-')));
    assert.equal((await asset(['a picture'])).code, 2);
    assert.equal((await asset(['x', '--size', 'big'])).code, 2);
    assert.equal((await asset([])).code, 2);
  } finally { process.chdir(cwd); }
});
