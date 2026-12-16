// @ts-check
/**
 * Undo and redo for the edits agents and pipelines make on the command line (`opsgen edit`, `opsgen merge`): before
 * each, the files it will write are kept as they were (film.html, caption tracks), in `.film/agent-undo.json`, the
 * newest 50. Studio keeps its own undo for the person's edits and a version history (studio/server/history.mjs);
 * this is the agent's, so "undo what the AI just did" needs no Studio and never touches the person's edits made after.
 *
 *   opsgen undo [--film <dir>]    put back the files as they were before the last agent edit
 *   opsgen redo [--film <dir>]    do it again
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const MAX = 50;
const fileOf = (/** @type {string} */ dir) => join(dir, '.film', 'agent-undo.json');

/** @returns {{ undo: { label: string, files: Record<string, string | null> }[], redo: { label: string, files: Record<string, string | null> }[] }} */
function load(dir) {
  try { return JSON.parse(readFileSync(fileOf(dir), 'utf8')); } catch { return { undo: [], redo: [] }; }
}
function save(dir, st) {
  mkdirSync(join(dir, '.film'), { recursive: true });
  writeFileSync(fileOf(dir), JSON.stringify(st));
}
const snap = (dir, files) => Object.fromEntries(files.map((f) => {
  const rel = relative(dir, resolve(dir, f)).split(sep).join('/');
  return [rel, existsSync(join(dir, rel)) ? readFileSync(join(dir, rel), 'utf8') : null];
}));

/** keep `files` as they are now, before an edit labelled `label` writes them */
export function remember(/** @type {string} */ dir, /** @type {string} */ label, /** @type {string[]} */ files) {
  const st = load(dir);
  st.undo.push({ label, files: snap(dir, files) });
  if (st.undo.length > MAX) st.undo.splice(0, st.undo.length - MAX);
  st.redo = [];
  save(dir, st);
}

function step(dir, from, to, verb) {
  const st = load(dir);
  const e = st[from].pop();
  if (!e) return `nothing to ${verb}`;
  st[to].push({ label: e.label, files: snap(dir, Object.keys(e.files)) });
  for (const [rel, text] of Object.entries(e.files)) if (text != null) writeFileSync(join(dir, rel), text);
  save(dir, st);
  return `${verb === 'undo' ? 'undid' : 'redid'} ${e.label} (${Object.keys(e.files).join(', ')})`;
}
export const undo = (/** @type {string} */ dir) => step(dir, 'undo', 'redo', 'undo');
export const redo = (/** @type {string} */ dir) => step(dir, 'redo', 'undo', 'redo');
