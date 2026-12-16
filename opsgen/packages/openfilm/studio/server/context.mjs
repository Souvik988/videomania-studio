// @ts-check
/**
 * A project's knowledge for its agents (invideo's Context + Briefs, OpsGen's own): `.film/context.json`, beside
 * film.html, changing nothing in the film. Kept with a readable copy, `.film/CONTEXT.md`, which the editing agent
 * (Claude Code through `opsgen` / `vm`) reads before it edits: what the project is, the house rules (tone, pacing,
 * audience, format), review agents, world building, inspiration, visual language & brand, a knowledge bank (notes
 * and file paths), and the briefs (a scene, an episode: what to make, so an agent picks up where it left off).
 *
 *   GET context               → { context }
 *   PUT context { context }   → { context }: the whole of it, as kept
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { writeAtomic } from './atomic.mjs';
import { HttpError, json, readJson } from './http.mjs';
import { TOOL_DIR } from './projects.mjs';

export const CONTEXT_FILE = `${TOOL_DIR}/context.json`;
export const CONTEXT_MD = `${TOOL_DIR}/CONTEXT.md`;
const LISTS = ['review', 'world', 'inspiration', 'brand', 'knowledge'];
const STATUS = ['todo', 'doing', 'done'];
const TAG_KINDS = ['person', 'place', 'look', 'thing'];

/** Who and what is in each source file (the Structure page): `{ 'assets/a.mp4': [{ kind: 'person', name: 'Asha' }] }`. @param {unknown} raw @returns {Record<string, Tag[]>} */
function tagsOf(raw) {
  /** @type {Record<string, Tag[]>} */
  const out = {};
  if (!isRecord(raw)) return out;
  for (const [src, list] of Object.entries(raw).slice(0, 500)) {
    if (!src || src.length > 300 || !Array.isArray(list)) continue;
    const kept = list.flatMap((t) => (isRecord(t) && TAG_KINDS.includes(String(t.kind)) && typeof t.name === 'string' && t.name.trim()
      ? [{ kind: String(t.kind), name: t.name.trim().slice(0, 60) }] : [])).slice(0, 20);
    if (kept.length) out[src] = kept;
  }
  return out;
}
const TEXT_MAX = 8000;

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** @param {unknown} v @param {number} [max] */
const str = (v, max = TEXT_MAX) => (typeof v === 'string' ? v.slice(0, max) : '');

/**
 * @typedef {{ id: string, title: string, body: string }} Entry
 * @typedef {{ id: string, title: string, body: string, status: string }} Brief
 * @typedef {{ kind: string, name: string }} Tag
 * @typedef {{ about: string, rules: string, followAgents: boolean, review: Entry[], world: Entry[], inspiration: Entry[],
 *   brand: Entry[], knowledge: Entry[], briefs: Brief[], tags: Record<string, Tag[]> }} Context
 */

/** @param {unknown} raw @returns {Entry[]} */
const entries = (raw) => (Array.isArray(raw) ? raw : []).flatMap((e) => (isRecord(e) && typeof e.id === 'string' && e.id
  ? [{ id: e.id.slice(0, 64), title: str(e.title, 160), body: str(e.body) }] : [])).slice(0, 200);

/** The context as kept: anything else is left out. @param {unknown} raw @returns {Context} */
export function parseContext(raw) {
  const d = isRecord(raw) ? raw : {};
  /** @type {Record<string, Entry[]>} */
  const lists = {};
  for (const k of LISTS) lists[k] = entries(d[k]);
  return {
    about: str(d.about), rules: str(d.rules), followAgents: d.followAgents !== false,
    review: lists.review ?? [], world: lists.world ?? [], inspiration: lists.inspiration ?? [], brand: lists.brand ?? [], knowledge: lists.knowledge ?? [],
    briefs: (Array.isArray(d.briefs) ? d.briefs : []).flatMap((b) => (isRecord(b) && typeof b.id === 'string' && b.id
      ? [{ id: b.id.slice(0, 64), title: str(b.title, 160), body: str(b.body), status: STATUS.includes(String(b.status)) ? String(b.status) : 'todo' }] : [])).slice(0, 200),
    tags: tagsOf(d.tags),
  };
}

/** What the agent reads. @param {Context} c */
export function contextMarkdown(c) {
  const sec = (/** @type {string} */ title, /** @type {Entry[]} */ list) => (list.length
    ? `## ${title}\n\n${list.map((e) => `- **${e.title || 'Untitled'}**${e.body ? `: ${e.body.replace(/\n+/g, ' ')}` : ''}`).join('\n')}\n\n` : '');
  return `# Project context\n\nWritten in OpsGen Studio (Project → Context / Briefs). Read before editing; the person's words win over these.\n\n`
    + (c.about ? `## About this project\n\n${c.about}\n\n` : '')
    + (c.rules ? `## Rules (tone, pacing, audience, format)\n\n${c.rules}\n\n` : '')
    + sec('Review agents', c.review) + sec('World building', c.world) + sec('Inspiration', c.inspiration)
    + sec('Visual language & brand guidelines', c.brand) + sec('Knowledge bank', c.knowledge)
    + (Object.keys(c.tags).length ? `## Cast, places and looks (by source file)\n\n${Object.entries(c.tags).map(([src, l]) => `- \`${src}\`: ${l.map((t) => `${t.kind} ${t.name}`).join(', ')}`).join('\n')}\n\n` : '')
    + (c.briefs.length ? `## Briefs\n\n${c.briefs.map((b, i) => `${i + 1}. [${b.status}] **${b.title || 'Untitled'}**${b.body ? `\n   ${b.body.replace(/\n+/g, '\n   ')}` : ''}`).join('\n')}\n` : '');
}

/** @param {string} root @returns {Promise<Context>} */
export async function readContext(root) {
  try { return parseContext(JSON.parse(await readFile(join(root, CONTEXT_FILE), 'utf8'))); } catch { return parseContext({}); }
}

/** @param {string} root @param {unknown} raw @returns {Promise<Context>} */
export async function writeContext(root, raw) {
  if (!isRecord(raw)) throw new HttpError(400, 'context: { about, rules, review, world, inspiration, brand, knowledge, briefs }');
  const kept = parseContext(raw);
  await mkdir(dirname(join(root, CONTEXT_FILE)), { recursive: true });
  await writeAtomic(join(root, CONTEXT_FILE), `${JSON.stringify(kept, null, 2)}\n`);
  await writeAtomic(join(root, CONTEXT_MD), contextMarkdown(kept));
  return kept;
}

/**
 * `context` of a project. True when it was this route.
 * @param {import('./http.mjs').Req} req @param {import('./http.mjs').Res} res @param {string} root @param {string} rest
 */
export async function contextRoute(req, res, root, rest) {
  if (rest !== 'context') return false;
  if (req.method === 'GET') { json(res, 200, { context: await readContext(root) }); return true; }
  if (req.method === 'PUT') {
    const body = await readJson(req);
    if (!isRecord(body)) throw new HttpError(400, 'which context? { context }');
    json(res, 200, { context: await writeContext(root, body.context) });
    return true;
  }
  return false;
}
