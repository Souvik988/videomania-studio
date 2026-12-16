import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, isFresh, likeness, readBrand, remember, scriptCommand, scriptDir, scriptMd, scriptSystem } from './scriptwriter.mjs';

const home = mkdtempSync(join(tmpdir(), 'script-home-'));
process.env.OPSGEN_HOME = home;

/** A good Hinglish script: hook first, a side, turns, sources for its numbers, one CTA at the end. */
const good = () => ({
  topic: 'Kirana stores and the visiting-card website', angle: 'a website that only shows your address sells nothing', side: 'most shop websites are digital visiting cards',
  language: 'hinglish', hook: { line: 'Aapki dukaan ki website ek bhi order kyun nahi laati?', type: 'contrarian' },
  beats: [
    { say: 'Kyunki woh website nahi, digital visiting card hai.', onScreen: 'DIGITAL VISITING CARD', purpose: 'lock-in' },
    { say: 'Address hai, photo hai, phone number hai. Bas.', purpose: 'context' },
    { say: 'Lekin customer ko address nahi chahiye. Use chahiye ki aaj kya fresh hai, kitne ka hai, aur ghar kab tak aayega.', purpose: 'turn' },
    { say: 'Ek Pune ke store ne sirf ek cheez badli: roz ka "aaj ka fresh" page.', onScreen: 'AAJ KA FRESH', purpose: 'reveal' },
    { say: 'Teen mahine mein 40% orders wahin se aane lage.', onScreen: '40% ORDERS', purpose: 'payoff' },
    { say: 'Toh sawaal ye nahi ki website hai ya nahi. Sawaal ye hai ki woh roz kuch bechti hai ya nahi.', purpose: 'payoff' },
  ],
  cta: 'Aapki website visiting card hai ya dukaan? Requirement batayiye, seedha bataunga.',
  sources: ['https://example.com/pune-store-case'],
});

test('a good script passes the critic', () => {
  const r = check(good());
  assert.ok(r.pass, JSON.stringify(r.issues));
  assert.ok(r.seconds > 10 && r.seconds < 75);
});

test('the critic catches greetings, slop, a pitch, hedges, unsourced numbers and a missing side', () => {
  const s = good();
  s.hook.line = 'Hello doston, aaj ki video mein hum baat karenge ki kaise aap apne business ko next level pe le ja sakte ho';
  s.beats[1].say = 'This is a game-changer that will unlock your growth, maybe.';
  s.beats[2].say = 'Abhi call karo, limited offer hai, discount bhi milega.';
  s.sources = [];
  delete s.side; delete s.angle;
  const r = check(s);
  const said = r.issues.map((i) => `${i.where}: ${i.what}`).join('\n');
  assert.ok(!r.pass);
  assert.match(said, /hook: \d+ words/);
  assert.match(said, /opens with "hello/);
  assert.match(said, /"game-changer"/);
  assert.match(said, /sounds like an ad/);
  assert.match(said, /hedges \(maybe\)/);
  assert.match(said, /numbers without a source/);
  assert.match(said, /no side taken/);
});

test('English with one Hindi word is not Hinglish', () => {
  const s = good();
  s.hook.line = 'Why does your shop website bring zero orders?';
  s.beats = s.beats.map((b) => ({ ...b, say: 'Your website is a digital visiting card and it sells nothing at all, yaar.' }));
  assert.match(check(s).issues.map((i) => i.what).join(' '), /reads as English/);
});

test('the ledger keeps a topic from coming back inside the cool-down, and a different one through', () => {
  assert.ok(likeness('website for kirana stores', 'kirana store websites') > 0.5);
  assert.ok(isFresh('why your kirana store website gets no orders').fresh);
  remember({ topic: 'Kirana store website gets no orders', angle: 'visiting card' });
  const again = isFresh('kirana store website no orders');
  assert.equal(again.fresh, false);
  assert.match(String(again.closest?.topic), /Kirana/);
  assert.ok(isFresh('instagram followers are vanity for restaurants').fresh);
  assert.ok(isFresh('kirana store website no orders', { now: Date.now() + 200 * 864e5 }).fresh, 'after the cool-down it may come back');
});

test('save writes the teleprompter beside the JSON and remembers it; check grades a file', () => {
  const dir = scriptDir(home, 'Restaurants and followers');
  assert.match(dir.replace(/\\/g, '/'), /scripts\/\d{4}-\d{2}-\d{2}-restaurants-and-followers$/);
  const f = join(home, 'one.json');
  writeFileSync(f, JSON.stringify({ ...good(), topic: 'Restaurant followers are vanity' }));
  assert.equal(scriptCommand(['check', f]).code, 0);
  const saved = scriptCommand(['save', f]);
  assert.equal(saved.code, 0, saved.lines.join('\n'));
  const md = readFileSync(join(home, 'script.md'), 'utf8');
  assert.match(md, /> \*\*Hook \(contrarian\):\*\* Aapki dukaan/);
  assert.match(md, /_on screen:_ DIGITAL VISITING CARD/);
  assert.match(scriptCommand(['ledger']).lines.join('\n'), /Restaurant followers are vanity/);
  assert.match(scriptCommand(['fresh', 'restaurant followers vanity']).lines[0], /^NOT fresh/);
  assert.match(scriptMd(good()), /\*\*CTA:\*\* Aapki website/);
});

test('the agent is told the rules, the brand and the workflow', () => {
  const brand = readBrand();
  assert.ok(existsSync(join(home, 'script', 'brand.md')), 'a first brand to edit');
  assert.match(brand, /Hinglish/);
  const sys = scriptSystem();
  assert.match(sys, /# Script rules/);
  assert.match(sys, /# The person \(brand\.md\)/);
  assert.match(sys, /opsgen script check/);
  assert.match(sys, /Take a side/);
});
