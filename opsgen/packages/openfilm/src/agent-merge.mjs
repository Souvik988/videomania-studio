// @ts-check
/**
 * A generator's new film merged over the person's, with nobody watching (Studio need not be open): a pipeline that made
 * film.html (Video Mania's line) makes it again after a stage and hands the new one here with the one it made last
 * time. What only the generator changed is taken; what only the person changed stays; where both changed one thing,
 * the person's stands and is named; a locked clip (`data-locked`) or a clip on a locked track is the person's whole,
 * whatever the generator says. The same three-way merge Studio uses on an agent's write (studio/server/person-merge.mjs).
 *
 *   opsgen merge <base.html> <new.html> [--film <dir>] [--dry] [--keep <file>]...   (--keep: also put back by undo)
 *
 * base: the film the generator wrote last time (what the person started from); new: what it would write now.
 * Captions and other text files are merged by lines the same way (mergeText). Every write is undoable (agent-undo.mjs).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { filmHtml, readFilmFile, FILM_FILE } from './film-doc.mjs';
import { merge3, mergeLines } from '../studio/server/person-merge.mjs';
import { remember } from './agent-undo.mjs';

/** a clip the person locked, or one on a locked track */
export const lockedIds = (/** @type {any} */ film) => new Set(film.tracks.flatMap((tr) => tr.clips
  .filter((c) => tr.locked || (c.attrs && c.attrs['data-locked'] != null && c.attrs['data-locked'] !== 'false'))
  .map((c) => c.id)));

function read(text, what) {
  const { doc, problems } = readFilmFile(text);
  if (!doc) throw new Error(`${what} has problems:\n  ${problems.join('\n  ')}`);
  return doc;
}

/**
 * @param {string} baseText @param {string} oursText @param {string} theirsText
 * @returns {{ text: string, kept: string[], locked: string[] }}
 */
export function mergeFilmText(baseText, oursText, theirsText) {
  const base = read(baseText, 'the last generated film'), ours = read(oursText, FILM_FILE), theirs = read(theirsText, 'the new film');
  const { value, kept } = merge3(base, ours, theirs);
  /* a locked clip is the person's whole: as it is in ours (or gone, when the person deleted it) */
  const locked = lockedIds(ours);
  if (locked.size) {
    const mine = new Map(ours.tracks.flatMap((tr) => tr.clips.map((c) => [c.id, c])));
    for (const tr of value.tracks) tr.clips = tr.clips.map((c) => (locked.has(c.id) ? structuredClone(mine.get(c.id)) : c));
    const present = new Set(value.tracks.flatMap((tr) => tr.clips.map((c) => c.id)));
    for (const [ti, tr] of ours.tracks.entries()) {
      for (const c of tr.clips) {
        if (!locked.has(c.id) || present.has(c.id)) continue;
        const into = value.tracks[Math.min(ti, value.tracks.length - 1)] ?? (value.tracks.push({ clips: [] }), value.tracks[0]);
        into.clips.push(structuredClone(c));
        into.clips.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
      }
    }
  }
  /* caption tracks hold no clips, so the clip merge does not carry them: ours stand where they are; one the generator
     added since base is added; one the person removed stays removed */
  const capSrc = (/** @type {any} */ tr) => tr.captions?.src;
  const inBase = new Set(base.tracks.map(capSrc).filter(Boolean));
  const have = new Set(value.tracks.map(capSrc).filter(Boolean));
  for (const [ti, tr] of ours.tracks.entries()) {
    if (tr.captions && !have.has(tr.captions.src)) { value.tracks.splice(Math.min(ti, value.tracks.length), 0, structuredClone(tr)); have.add(tr.captions.src); }
  }
  for (const [ti, tr] of theirs.tracks.entries()) {
    if (tr.captions && !have.has(tr.captions.src) && !inBase.has(tr.captions.src)) { value.tracks.splice(Math.min(ti, value.tracks.length), 0, structuredClone(tr)); have.add(tr.captions.src); }
  }
  const text = filmHtml(value, oursText);
  const check = readFilmFile(text);
  if (!check.doc) throw new Error(`the merged film would not read: ${check.problems.join('; ')}: nothing was written`);
  return { text, kept, locked: [...locked] };
}

/** a text file (a caption track) merged by lines: the person's lines stand where both changed them */
export function mergeText(/** @type {string} */ base, /** @type {string} */ ours, /** @type {string} */ theirs) {
  return mergeLines(base, ours, theirs, 'ours') ?? ours;
}

/** CLI: opsgen merge <base.html> <new.html> [--film <dir>] [--dry] */
export function mergeCommand(argv, filmDir) {
  const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
  const has = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };
  try {
    const dir = filmDir(flag('--film'));
    const dry = has('--dry');
    /* files the caller writes with this merge (its record of the base): kept with it, so an undo puts them back too */
    const also = [];
    for (let f = flag('--keep'); f; f = flag('--keep')) also.push(f);
    const textFile = flag('--file');
    if (textFile) {
      /* a text file of the film (a caption track) merged by lines: opsgen merge <base> <new> --file captions/x.vtt */
      const [b, n] = argv;
      if (!b || !n) throw new Error('usage: opsgen merge <base> <new> --file <the film\'s file> [--film <dir>]');
      const target = join(dir, textFile);
      const ours = readFileSync(target, 'utf8');
      const merged = mergeText(readFileSync(b, 'utf8'), ours, readFileSync(n, 'utf8'));
      if (!dry && merged !== ours) { remember(dir, `merge ${textFile}`, [target, ...also]); writeFileSync(target, merged); }
      return { code: 0, lines: [merged === ours ? `${textFile}: nothing new to merge` : `${dry ? '(dry) ' : ''}${textFile}: merged by lines, the person's lines kept`] };
    }
    const [basePath, newPath] = argv;
    if (!basePath || !newPath) throw new Error('usage: opsgen merge <base.html> <new.html> [--film <dir>] [--dry]');
    const path = join(dir, FILM_FILE);
    const ours = readFileSync(path, 'utf8');
    const { text, kept, locked } = mergeFilmText(readFileSync(basePath, 'utf8'), ours, readFileSync(newPath, 'utf8'));
    if (!dry && text !== ours) { remember(dir, 'merge', [path, ...also]); writeFileSync(path, text); }
    const lines = [text === ours ? 'nothing new to merge' : `${dry ? '(dry) ' : ''}merged the new film over the person's`];
    if (kept.length) lines.push(`the person's changes kept: ${kept.map((k) => k.split('\0').filter(Boolean).join(' ')).join(', ')}`);
    if (locked.length) lines.push(`locked, kept as they are: ${locked.join(' ')}`);
    return { code: 0, lines };
  } catch (e) {
    return { code: 1, lines: [`opsgen merge: ${e instanceof Error ? e.message : e}`] };
  }
}
