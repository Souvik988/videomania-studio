// `opsgen motion …` — the motion kit from the command line.
//   opsgen motion install <film-dir>      copy the kit into <film>/assets/js and load it from index.html (idempotent)
//   opsgen motion list [words…]           search the technique catalogue (status: engine / recipe / approx)
//   opsgen motion tips [category]         the expert playbook for a category (knowledge/expert-motion.md)
//   opsgen motion audio <file> [--fps 30] loudness, onsets, beats, bands, spectrum → <file>.env.json
//   opsgen motion stats                   how many techniques are engines, recipes, approximations
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CATALOGUE, searchCatalogue, COUNTS } from './catalogue.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNTIME = ['motion-kit.js', 'mk-type.js', 'mk-shape.js', 'mk-camera.js', 'mk-physics.js', 'mk-data.js', 'mk-ui.js', 'mk-vfx.js', 'mk-three.mjs'];
const IMPORTMAP = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.181.2/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/"}}</script>';

export function install(film) {
  const js = join(film, 'assets', 'js'); mkdirSync(js, { recursive: true });
  RUNTIME.forEach((f) => copyFileSync(join(HERE, f), join(js, f)));
  const idx = join(film, 'index.html'); const lines = [`copied ${RUNTIME.length} files to ${js}`];
  if (existsSync(idx)) {
    let h = readFileSync(idx, 'utf8');
    if (!h.includes('assets/js/motion-kit.js')) {
      const tags = RUNTIME.filter((f) => f.endsWith('.js')).map((f) => `    <script src="assets/js/${f}"></script>`).join('\n');
      const gsapTag = h.match(/<script[^>]+gsap[^>]*><\/script>/);
      h = gsapTag ? h.replace(gsapTag[0], `${gsapTag[0]}\n${tags}`) : h.replace('</head>', `${tags}\n  </head>`);
      lines.push('index.html now loads the kit (after GSAP)');
    }
    if (!h.includes('"importmap"')) { h = h.replace('<head>', `<head>\n    ${IMPORTMAP}`); lines.push('index.html has the Three.js import map'); }
    writeFileSync(idx, h);
  } else lines.push('no index.html yet: add the script tags yourself (see README.md)');
  return lines;
}

export async function motionCommand(args) {
  const [sub, ...rest] = args;
  if (!sub || sub === 'help') return { code: 0, lines: ['opsgen motion install <film> | list [words] | tips [category] | audio <file> | stats', `${CATALOGUE.length} techniques catalogued; read src/motion-kit/README.md`] };
  if (sub === 'install') { if (!rest[0]) return { code: 1, lines: ['usage: opsgen motion install <film-dir>'] }; return { code: 0, lines: install(rest[0]) }; }
  if (sub === 'list') { const hits = searchCatalogue(rest.join(' ')); return { code: 0, lines: hits.length ? hits.map((e) => `[${e.status}] ${e.cat} › ${e.name}: ${e.how}`) : ['no match'] }; }
  if (sub === 'stats') { const c = COUNTS(); return { code: 0, lines: [`${CATALOGUE.length} techniques: ${c.engine || 0} engine, ${c.recipe || 0} recipe, ${c.approx || 0} approximation`] }; }
  if (sub === 'tips') {
    const md = readFileSync(join(HERE, 'knowledge', 'expert-motion.md'), 'utf8');
    if (!rest[0]) return { code: 0, lines: md.split('\n') };
    const q = rest.join(' ').toLowerCase(), parts = md.split(/\n(?=## )/).filter((p) => p.toLowerCase().includes(q));
    return { code: 0, lines: parts.length ? parts.join('\n').split('\n') : ['no section matches; sections: ' + md.match(/^## .*/gm).join(' | ')] };
  }
  if (sub === 'audio') { const r = spawnSync(process.execPath, [join(HERE, 'audio-env.mjs'), ...rest], { encoding: 'utf8' }); return { code: r.status ?? 1, lines: (r.stdout + r.stderr).trim().split('\n') }; }
  return { code: 1, lines: [`unknown: opsgen motion ${sub}`] };
}
export const files = () => readdirSync(HERE);
