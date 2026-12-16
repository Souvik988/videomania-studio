import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const r = createRequire('C:/Users/MSI/video-production-workbench/opscode/package.json'); const es = r('esbuild');
const V = 'C:/Users/MSI/video-production-workbench/research/motionmaxxing/runtime/hero3d/vendor';
const alias = { name: 'a', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: V + '/three.module.js' })); b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: V + '/addons/' + a.path.slice(13) })); b.onResolve({ filter: /opentype\.module\.js$/ }, () => ({ path: V + '/opentype.module.js' })); } };
await es.build({ entryPoints: ['tools/three-entry.mjs'], bundle: true, format: 'iife', globalName: 'THREE', outfile: 'assets/js/three.bundle.js', minify: true, plugins: [alias] });
// TTF -> typeface json (only the glyphs the film uses)
await es.build({ stdin: { contents: "export { TTFLoader } from 'three/addons/loaders/TTFLoader.js'", resolveDir: '.' }, bundle: true, format: 'esm', platform: 'node', banner: { js: "import{createRequire as _c}from'node:module';const require=_c(import.meta.url);" }, outfile: 'tools/ttf.mjs', plugins: [alias] });
const { TTFLoader } = await import('./ttf.mjs');
const P = 'C:/Users/MSI/video-production-workbench/style-pack-3d/3D-Styles-Pack/ink-story-shorts/tools/fonts/Poppins-Bold.ttf', PX = 'C:/Users/MSI/video-production-workbench/style-pack-3d/3D-Styles-Pack/ink-story-shorts/skills-reel/renderer/public/fonts/Poppins-ExtraBold.ttf';
const j = new TTFLoader().parse(readFileSync(PX).buffer.slice(0)); const keep = {}; for (const c of ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789₹,.!?+-/%&@#:x×=') if (j.glyphs[c]) keep[c] = j.glyphs[c]; else console.log('no glyph', c);
j.glyphs = keep; writeFileSync('assets/js/font-poppins.js', 'window.POPPINS=' + JSON.stringify(j) + ';');
