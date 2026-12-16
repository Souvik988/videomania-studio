import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { D, VOICE, scenes, key } from './plan.mjs';
const W = JSON.parse(readFileSync('vo/words.json', 'utf8')).words;
// caption phrases: break on punctuation or 4 words, never across a scene cut
const ph = []; let cur = null; const sc = (t) => [...scenes].reverse().find((s) => s[1] <= t + 0.12);
for (const w of W) { const s = sc(w.s); if (!cur || cur.sc !== s[0] || cur.w.length >= (cur.st === 'pixel' ? 3 : 4) || /[.?,!]$/.test(cur.w.at(-1)[0])) { cur = { sc: s[0], st: s[3], y: s[4], end: s[2], w: [] }; ph.push(cur); } cur.w.push([w.w.replace(/\.\.\.$|[.,]$/, ''), w.s, w.e, key.test(w.w) ? 1 : 0]); if (/\.$/.test(w.w)) cur.brk = 1; if (/[.?,!]$/.test(w.w)) cur.w.at(-1).stop = 1; if (/\.$/.test(w.w)) cur = null; }
ph.forEach((p, i) => { p.a = +(p.w[0][1] - 0.06).toFixed(3); p.b = +Math.min(ph[i + 1] ? ph[i + 1].w[0][1] - 0.06 : p.w.at(-1)[2] + 0.5, p.w.at(-1)[2] + 0.45, p.end - 0.02).toFixed(3); });
writeFileSync('assets/js/g3-data.js', `window.G3DATA=${JSON.stringify({ D, scenes: scenes.map(([id, a, b, st, y, tr]) => ({ id, a, b, st, y, tr })), ph })};`);
const js = ['motion-kit.js', 'mk-type.js', 'mk-shape.js', 'mk-camera.js', 'mk-physics.js', 'mk-data.js', 'mk-ui.js', 'mk-vfx.js', 'r01-app.js', 'r01-fx.js', 'u01-app.js', 'u01-fx.js', 'u02-app.js', 'u02-fx.js', 'u03-fx.js', 'u05-fx.js', 'grc-fx.js', 'grc-app.js', 'three.bundle.js', 'font-poppins.js', 'g3-data.js', 'g3-core.js', 'g3-ink.js', 'g3-cast.js', 'g3-ui.js', 'g3-boot.js'];
const host = (id, a, d, track, z) => `      <div id="${id}" style="z-index:${z}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${a}" data-duration="${d}" data-track-index="${track}" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`;
const only = process.argv[2] ? process.argv[2].split(',') : null;
const list = scenes.filter((s) => existsSync(`compositions/${s[0]}.html`) && (!only || only.includes(s[0]))); scenes.forEach((s) => { if (!existsSync(`compositions/${s[0]}.html`)) console.log('missing', s[0]); });
const bed = existsSync('assets/music/bed.mp3') ? `      <audio id="bed" class="clip" src="assets/music/bed.mp3" data-start="0" data-duration="${D}" data-track-index="11" data-volume="1"></audio>` : '';
writeFileSync('index.html', `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
${js.map((f) => `    <script src="assets/js/${f}"></script>`).join('\n')}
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
${host('fx', 0, D, 4, 15)}
${host('caps', 0, D, 3, 30)}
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
