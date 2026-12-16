import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { libraryIndex, userRoot } from './library.mjs';

const categories = {
  effect: 'Effects', transition: 'Transitions', sound: 'Sound', music: 'Music',
  filter: 'Looks', text: 'Text', sticker: 'Stickers', template: 'Templates',
  'ae-effect': 'EffectCraft', node: 'WebGPU', recipe: 'Recipes', style: 'Styles', reference: 'References',
};
const safeText = (s) => typeof s === 'string' ? s : '';
const label = (s) => safeText(s?.en ?? s);
const fold = (s) => s.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase();
const empty = [];
let metadata = { file: '', stamp: '', items: empty };
let cached;

function readProductionIndex() {
  const file = join(userRoot(), 'preset-browser.json');
  try {
    const stat = statSync(file);
    const stamp = stat.mtimeMs + ':' + stat.size;
    if (metadata.file === file && metadata.stamp === stamp) return metadata.items;
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    if (parsed.version !== 1 || !Array.isArray(parsed.items)) return empty;
    metadata = { file, stamp, items: parsed.items };
    return metadata.items;
  } catch (error) {
    if (error.code === 'ENOENT') return empty;
    throw error;
  }
}

export function buildPresetIndex(native, production) {
  const index = new Map();
  const add = (row, tags) => {
    if (!row.id || !row.name || index.has(row.id)) return;
    index.set(row.id, { row, lookup: fold([row.name, row.id, categories[row.category], row.group,
      row.engine, row.detail, tags].join(' ')) });
  };
  const groups = new Map(Object.entries(native.groups || {}).flatMap(([cat, entries]) =>
    entries.map(g => [cat + '/' + g.id, label(g.name)])));
  for (const item of native.items) {
    if (!categories[item.cat] || !['page','look','fade','motion','textstyle','textmotion','group','sound'].includes(item.kind)) continue;
    const graphic = ['page', 'group', 'motion', 'textstyle', 'textmotion', 'fade'].includes(item.kind);
    add({ id: item.id, name: label(item.name), category: item.cat, scope: 'native',
      group: groups.get(item.cat + '/' + item.group) ?? '',
      detail: safeText(item.about), kind: item.kind,
      poster: item.sample ?? item.poster ?? (graphic ? item.id + '/poster.jpg' : undefined),
      media: item.kind === 'sound' ? item.id : (graphic && !item.still ? item.id + '/preview.mp4' : undefined) },
    Array.isArray(item.tags) ? item.tags.join(' ') : '');
  }
  for (const item of production) {
    const category = item.kind === 'grade' ? 'filter' : item.kind;
    if (!categories[category]) continue;
    add({ id: item.id, name: label(item.name), category, scope: item.kind === 'reference' ? 'reference' : 'engine',
      engine: safeText(item.engine), detail: safeText(item.summary).slice(0, 550), use: safeText(item.use) }, item.tags);
  }
  const order = new Map(Object.keys(categories).map((key, position) => [key, position]));
  return [...index.values()].sort((a, b) => order.get(a.row.category) - order.get(b.row.category));
}

export function searchPresetIndex(index, params) {
  const scope = params.get('scope') || 'native';
  const category = params.get('category') || '';
  const terms = fold((params.get('q') ?? '').trim().slice(0, 160)).split(/\s+/).filter(Boolean);
  const offset = Math.max(0, Number.parseInt(params.get('offset') || '0', 10) || 0);
  const limit = Math.max(1, Math.min(60, Number.parseInt(params.get('limit') || '36', 10) || 36));
  const inventory = { native: 0, engine: 0, reference: 0 };
  const counts = {};
  let total = 0;
  const items = [];
  for (const { row, lookup } of index) {
    inventory[row.scope]++;
    if (scope !== 'all' && row.scope !== scope || !terms.every(term => lookup.includes(term))) continue;
    counts[row.category] = (counts[row.category] || 0) + 1;
    if (category && row.category !== category) continue;
    if (total >= offset && items.length < limit) items.push(row);
    total++;
  }
  return { inventory, categories: Object.entries(categories).filter(([id]) => counts[id])
    .map(([id, name]) => ({ id, name, count: counts[id] })), items, total,
  next: offset + limit < total ? offset + limit : null };
}

export function presetPage(params) {
  const native = libraryIndex();
  const production = readProductionIndex();
  if (!cached || cached.native !== native || cached.production !== production)
    cached = { native, production, index: buildPresetIndex(native, production) };
  return searchPresetIndex(cached.index, params);
}

