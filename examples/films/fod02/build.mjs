// plan + words + scenes/*.js → compositions/*.html + index.html
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { D, VOICE, scenes, key } from './plan.mjs';
const W = JSON.parse(readFileSync('vo/words.json', 'utf8')).words;
const strip = (w) => w.replace('P-O-S', 'POS').replace('Q-R', 'QR').replace(/^"|"$/g, '').replace(/\.\.\.$|[.,]$/, '').replace(/"$/, '');
// ---------------------------------------------------------------- caption phrases: break on punctuation or 4 words, never across a cut
const ph = []; let cur = null; const sc = (t) => [...scenes].reverse().find((s) => s[1] <= t + 0.12);
const segs = []; let seg = null;
for (const w of W) { const s = sc(w.s); if (!seg || seg.s !== s) segs.push((seg = { s, w: [] })); seg.w.push(w); if (/[.?,!]"?$/.test(w.w)) seg = null; }
for (let i = segs.length - 1; i > 0; i--) { const p = segs[i - 1], q = segs[i]; if (p.s === q.s && p.s[0] !== 's26' && p.w.length + q.w.length <= 4 && Math.min(p.w.length, q.w.length) === 1 && !/[?]/.test(p.w.at(-1).w) && q.w[0].s - p.w.at(-1).e < 0.3) { p.w.push(...q.w); segs.splice(i, 1); } } // a lone word joins its neighbour
for (const { s, w } of segs) { // even groups: never one word left alone
  const max = s[3] === 'pixel' ? 3 : 4, n = Math.ceil(w.length / max); let k = 0;
  for (let g = 0; g < n; g++) { const m = Math.round(((g + 1) * w.length) / n); cur = { sc: s[0], st: s[3], y: s[4], end: s[2], w: w.slice(k, m).map((q) => [strip(q.w), q.s, q.e, key.test(q.w) ? 1 : 0]) }; k = m; if (!ph.length || ph.at(-1).sc !== cur.sc) cur.w[0][0] = cur.w[0][0].replace(/^./, (x) => x.toUpperCase()); ph.push(cur); }
}
ph.forEach((p, i) => {
  p.a = +(p.w[0][1] - 0.06).toFixed(3);
  p.b = +Math.min(ph[i + 1] ? ph[i + 1].w[0][1] - 0.06 : 999, p.w.at(-1)[2] + 0.4, p.end - 0.02).toFixed(3);
});
// ---------------------------------------------------------------- word times per scene, local seconds; duplicates become word2, word3
const times = {};
scenes.forEach(([id, a, b]) => {
  const o = (times[id] = {}), n = {};
  W.filter((w) => sc(w.s)[0] === id).forEach((w) => { const k = strip(w.w).toLowerCase().replace(/[^a-z]/g, ''); n[k] = (n[k] || 0) + 1; o[k + (n[k] > 1 ? n[k] : '')] = +(w.s - a).toFixed(3); });
});
writeFileSync('assets/js/g3-data.js', `window.G3DATA=${JSON.stringify({ D, scenes: scenes.map(([id, a, b, st, y, tr]) => ({ id, a, b, st, y, tr })), ph, times })};`);
// ---------------------------------------------------------------- scenes/*.js → compositions/*.html
scenes.forEach(([id, a, b]) => {
  const f = `scenes/${id}.js`; if (!existsSync(f)) return;
  const src = readFileSync(f, 'utf8'); const m = src.match(/^\/\/! (.*)$/m); const meta = Object.fromEntries((m ? m[1] : 'canvas=gl,ui').split(' ').map((x) => x.split('=')));
  const ids = (meta.canvas || 'gl,ui').split(',').filter(Boolean); const extra = existsSync(`scenes/${id}.frag.html`) ? readFileSync(`scenes/${id}.frag.html`, 'utf8') : ''; const css = existsSync(`scenes/${id}.css`) ? readFileSync(`scenes/${id}.css`, 'utf8') : '';
  writeFileSync(`compositions/${id}.html`, `<template>
  <!-- ${id} · ${a.toFixed(2)}–${b.toFixed(2)} -->
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: ${meta.bg || '#000'}; font-family: Inter, sans-serif; }
    ${ids.map((x) => `#${id}-${x}`).join(', ')} { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
${ids.map((x) => `    <canvas id="${id}-${x}" width="1080" height="1920"></canvas>`).join('\n')}
${extra}
  </div>
  <script>
${src.replace(/\n$/, '')}
  </script>
</template>
`);
});
const js = ['motion-kit.js', 'mk-type.js', 'mk-shape.js', 'mk-camera.js', 'mk-physics.js', 'mk-data.js', 'mk-ui.js', 'mk-vfx.js', 'r01-app.js', 'r01-fx.js', 'u01-app.js', 'u01-fx.js', 'u02-app.js', 'u02-fx.js', 'u03-fx.js', 'u05-fx.js', 'grc-fx.js', 'grc-app.js', 'three.bundle.js', 'font-poppins.js', 'g3-data.js', 'g3-core.js', 'g3-ink.js', 'g3-cast.js', 'f2-core.js', 'f2-kit.js', 'f2-kit2.js', 'f2-kit3.js', 'f2-cast.js', 'f2-ui.js', 'f2-draw.js', 'f2-boot.js'];
const host = (id, a, d, track, z) => `      <div id="${id}" style="z-index:${z}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${a}" data-duration="${d}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
const list = scenes.filter((s) => existsSync(`compositions/${s[0]}.html`) && (!only || only.includes(s[0])));
const miss = scenes.filter((s) => !existsSync(`compositions/${s[0]}.html`)).map((s) => s[0]); if (miss.length) console.log('missing', miss.join(' '));
const bed = existsSync('assets/music/bed.mp3') ? `      <audio id="bed" class="clip" src="assets/music/bed.mp3" data-start="0" data-duration="${D}" data-track-index="11" data-volume="1"></audio>` : '';
writeFileSync('index.html', `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
${js.filter((f) => existsSync('assets/js/' + f)).map((f) => `    <script src="assets/js/${f}"></script>`).join('\n')}
    <style>
      @font-face { font-family: 'JB Mono'; src: url('assets/fonts/JetBrainsMono-Bold.ttf'); font-weight: 700; }
      @font-face { font-family: 'Poppins ExtraBold'; src: url('assets/fonts/Poppins-ExtraBold.ttf'); font-weight: 900; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { width: 100%; height: 100%; position: relative; font-family: Inter, sans-serif; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
${list.map((s) => host(s[0], s[1], +(s[2] - s[1]).toFixed(3), 1, 2)).join('\n')}
${existsSync('compositions/fx.html') ? host('fx', 0, D, 4, 15) : ''}
${existsSync('compositions/caps.html') ? host('caps', 0, D, 3, 30) : ''}
      <audio id="voice" class="clip" src="assets/audio/voice.mp3" data-start="0" data-duration="${VOICE}" data-track-index="10" data-volume="1"></audio>
${bed}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
console.log('built', list.length, 'scenes,', ph.length, 'caption phrases');
