// OpsGen motion kit — living colour fields. One canvas drawn as a pure function of time (seek-safe) plus giant
// kinetic words. Each stretch of a film is a solid, contrast-safe colour field with a generative pattern that
// belongs to the story; inside a scene the field flips on a spoken word with a radial flood from a point, at a
// scene cut it flips hard (under the transition). Proven in whatsapp-orders v3/v4.
//
//   import { fieldsComposition, PALETTE, PATTERNS } from './fields.mjs';
//   writeFileSync('compositions/bg.html', fieldsComposition({
//     fields: [{ a: 0, g: 'black', p: 'none' }, { a: 5.9, g: 'navy', p: 'dots' }, { a: 11.25, g: 'ember', p: 'storm', from: [540, 1500] }, …],
//     words: [[9.88, 'MENU'], [12.2, 'WAHI\nWALA'], …],      // giant tone-on-tone words on the spoken word
//     cuts: [5.9, 8.9, …, 100.5], duration: 100.5 }));
// Rules: never colour-on-same-colour (UI green never on a green field); flip the field on a spoken word every few
// seconds; the pattern must SAY something about the line (chat storm for messages, wave for a voice note, coins for
// money, 3D dot floor for "the system", map for address, rings for calm/ping, burst for a reveal, strike for NO).
export const PALETTE = { black: '#08090b', navy: '#0b1533', cobalt: '#2a4bff', ember: '#ff5a1f', yellow: '#ffc82e', cream: '#f3eee4', red: '#d81f2a', graphite: '#111216' };
export const PATTERNS = ['none', 'dots', 'storm', 'wave', 'lines', 'plus', 'alarm', 'coins', 'grid52', 'rings', 'map', 'strike', 'burst'];

export function fieldsComposition({ fields, words: wordList = [], cuts = [], duration, palette = PALETTE, seed: wseed = 7 }) {
  const C = palette, W = fields, WORDS = wordList, CUTS = [...cuts, duration];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const mix = (h, k) => { const t = lum(h) > 0.55 ? 0 : 255; return '#' + hex(h).map((v) => Math.round(v + (t - v) * k).toString(16).padStart(2, '0')).join(''); };
  const groundAt = (t) => C[[...W].reverse().find((w) => w.a <= t + 1e-6).g];
  
  let seed = wseed; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let words = '', wjs = '';
  WORDS.forEach(([t, txt], i) => {
    const next = WORDS[i + 1]?.[0] ?? duration, cut = CUTS.find((c) => c > t + 0.05);
    const flip = W.map((w) => w.a).find((a) => a > t + 0.05) ?? duration;
    const end = Math.min(next, t + 2.4, cut - 0.06, flip - 0.02);
    const g = groundAt(t + 0.3), col = mix(g, lum(g) > 0.55 ? 0.1 : 0.13);
    const lines = txt.split('\n'), long = Math.max(...lines.map((l) => l.length));
    const size = Math.round(Math.min(600, 1050 / (long * 0.64)));
    const y = Math.round(960 - (lines.length * size * 0.86) / 2 + (rnd() - 0.5) * 360), rot = ((rnd() - 0.5) * 10).toFixed(1);
    words += `      <div id="gw${i}" class="gw" data-layout-ignore style="top:${y}px;font-size:${size}px;color:${col};rotate:${rot}deg">${lines.join('<br>')}</div>\n`;
    const dir = i % 2 ? 1 : -1;
    wjs += `      tl.fromTo('#gw${i}', { opacity: 0, scale: 1.45, x: ${dir * 120}, filter: 'blur(14px)' }, { opacity: 1, scale: 1, x: 0, filter: 'blur(0px)', duration: 0.22, ease: 'expo.out' }, ${t});\n`;
    wjs += `      tl.to('#gw${i}', { x: ${-dir * 70}, duration: ${(end - t - 0.24).toFixed(2)}, ease: 'none' }, ${(t + 0.22).toFixed(2)});\n`;
    wjs += `      tl.to('#gw${i}', { opacity: 0, scale: 0.86, filter: 'blur(10px)', duration: 0.14, ease: 'power2.in' }, ${(end - 0.14).toFixed(2)});\n`;
  });
  
  const worlds = JSON.stringify(W.map((w) => ({ ...w, g: C[w.g], tone: mix(C[w.g], lum(C[w.g]) > 0.55 ? 0.12 : 0.2), hi: mix(C[w.g], lum(C[w.g]) > 0.55 ? 0.22 : 0.4) })));
  
  const T = `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; background: #08090b; }
    #bg-cv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .gw { position: absolute; left: -40px; right: -40px; text-align: center; font-family: Inter, sans-serif; font-weight: 900; letter-spacing: -.055em; line-height: .86; opacity: 0; white-space: nowrap; }
  </style>
  <div id="root" data-composition-id="bg" data-width="1080" data-height="1920">
    <canvas id="bg-cv" width="1080" height="1920"></canvas>
${words}  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      const W = ${worlds};
      const cv = document.querySelector('#bg-cv'), x = cv.getContext('2d');
      let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const P = Array.from({ length: 160 }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1, z: r(), a: r(), b: r(), c: r() }));
      const miss = Array.from({ length: 52 }, () => r() < 0.3);
      const fract = (v) => v - Math.floor(v);
      const rr = (cx, cy, w, h, rad) => { x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, rad); };
      const draw = {
        none() {},
        dots(w, t, lt) { // a 3D dot plane (floor + ceiling) flowing toward the camera, rippling
          x.fillStyle = w.hi;
          for (let zi = 0; zi < 26; zi++) {
            const z = 1 + zi - fract(lt * 1.6);
            for (let xi = -9; xi <= 9; xi++) for (const side of [1, -1]) {
              const wave = Math.sin(xi * 0.55 + z * 0.7 - lt * 3.2) * 0.35;
              const sx = 540 + (xi * 0.9 * 900) / z, sy = 960 + (side * (2.6 + wave) * 900) / z;
              if (sx < -20 || sx > 1100 || sy < -20 || sy > 1940) continue;
              x.globalAlpha = Math.min(1, 3 / z); x.beginPath(); x.arc(sx, sy, Math.max(2, 44 / z), 0, 7); x.fill();
            }
          }
          x.globalAlpha = 1;
        },
        storm(w, t, lt) { // chat bubbles rushing at the camera
          for (const p of P) {
            const z = 0.12 + fract(p.z - lt * (0.32 + p.c * 0.2)) * 1.2;
            const sx = 540 + (p.x * 620) / z, sy = 960 + (p.y * 1000) / z, sz = (34 + p.a * 30) / z;
            if (sx < -sz || sx > 1080 + sz || sy < -sz || sy > 1920 + sz) continue;
            x.globalAlpha = Math.min(1, (1.3 - z) * 1.1) * 0.85; x.fillStyle = p.b > 0.5 ? w.hi : w.tone;
            rr(sx, sy, sz * 1.5, sz, sz * 0.45); x.fill();
            x.beginPath(); x.moveTo(sx - sz * 0.55, sy + sz * 0.3); x.lineTo(sx - sz * 0.75, sy + sz * 0.75); x.lineTo(sx - sz * 0.2, sy + sz * 0.45); x.fill();
          }
          x.globalAlpha = 1;
        },
        wave(w, t, lt) { // a voice note: the field itself is the waveform
          const n = 30, bw = 1080 / n;
          x.fillStyle = w.tone;
          for (let i = 0; i < n; i++) {
            const h = 120 + Math.abs(Math.sin(i * 0.9 + lt * 7) * Math.sin(i * 0.37 - lt * 3.1)) * 1300;
            rr(i * bw + bw / 2, 1180, bw * 0.62, h, bw * 0.31); x.fill();
          }
        },
        lines(w, t, lt) { // scroll: speed lines racing up
          x.fillStyle = w.tone;
          for (const p of P.slice(0, 70)) {
            const len = 140 + p.a * 520, y = 2400 - fract(p.z + lt * (0.9 + p.c * 1.4)) * 3000;
            rr(40 + p.b * 1000, y, 10 + p.c * 16, len, 12); x.fill();
          }
        },
        plus(w, t, lt) { // calculator: a grid of + and = pulsing
          x.strokeStyle = w.hi; x.lineCap = 'round';
          for (let gy = 0; gy < 13; gy++) for (let gx = 0; gx < 7; gx++) {
            const cx = 75 + gx * 155, cy = 100 + gy * 160 - fract(lt * 0.4) * 160, k = 0.5 + 0.5 * Math.sin(gx + gy - lt * 6);
            x.globalAlpha = 0.25 + k * 0.6; x.lineWidth = 8; const s2 = 22 + k * 10;
            x.beginPath();
            if ((gx + gy) % 3) { x.moveTo(cx - s2, cy); x.lineTo(cx + s2, cy); x.moveTo(cx, cy - s2); x.lineTo(cx, cy + s2); }
            else { x.moveTo(cx - s2, cy - 9); x.lineTo(cx + s2, cy - 9); x.moveTo(cx - s2, cy + 9); x.lineTo(cx + s2, cy + 9); }
            x.stroke();
          }
          x.globalAlpha = 1;
        },
        alarm(w, t, lt) { // the missed order: red alarm rings from the middle, on the beat
          x.lineWidth = 26;
          for (let k = 0; k < 6; k++) {
            const f = fract(lt * 1.0 + k / 6), rad = 60 + f * 1500;
            x.globalAlpha = (1 - f) * 0.55; x.strokeStyle = '#ff2d2d'; x.beginPath(); x.arc(540, 1000, rad, 0, 7); x.stroke();
          }
          x.globalAlpha = 1;
        },
        coins(w, t, lt) { // money falling out of the frame
          for (const p of P.slice(0, 60)) {
            const d = 0.4 + p.c * 0.9, y = -200 + fract(p.z + lt * (0.18 + p.c * 0.25)) * 2400, sx = 540 + p.x * 620;
            const rad = 70 * d, sq = Math.abs(Math.cos(lt * (2 + p.a * 3) + p.b * 6));
            x.globalAlpha = 0.35 + d * 0.45; x.fillStyle = w.hi;
            x.beginPath(); x.ellipse(sx, y, rad * Math.max(0.12, sq), rad, p.a, 0, 7); x.fill();
            x.strokeStyle = w.g; x.lineWidth = 6 * d; x.beginPath(); x.ellipse(sx, y, rad * 0.66 * Math.max(0.1, sq), rad * 0.66, p.a, 0, 7); x.stroke();
          }
          x.globalAlpha = 1;
        },
        grid52(w, t, lt) { // the year as 52 tiles on a tilted plane; a ripple crosses it, missed weeks light red
          for (let i = 51; i >= 0; i--) {
            const col = i % 4, row = Math.floor(i / 4), z = 1.1 + row * 0.42 - lt * 0.1;
            if (z < 0.35) continue;
            const X = (col - 1.5) * 1.15, Y = 1.9 - Math.sin(row * 0.6 - lt * 4) * 0.25;
            const sx = 540 + (X * 330) / z, sy = 760 + (Y * 330) / z, sz = 300 / z;
            const lit = lt > 0.25 + row * 0.18;
            x.globalAlpha = Math.min(1, 1.6 / z) * 0.9;
            x.fillStyle = lit && miss[i] ? '#ff2d2d' : w.hi;
            rr(sx, sy, sz, sz * 0.82, sz * 0.14); x.fill();
          }
          x.globalAlpha = 1;
        },
        rings(w, t, lt) { // calm rings breathing out of the centre
          x.lineWidth = 14; x.strokeStyle = w.tone;
          for (let k = 0; k < 7; k++) { const f = fract(lt * 0.35 + k / 7); x.globalAlpha = 1 - f; x.beginPath(); x.arc(540, 960, 80 + f * 1300, 0, 7); x.stroke(); }
          x.globalAlpha = 1;
        },
        map(w, t, lt) { // a street map drifting, pins pulsing
          x.save(); x.translate(-lt * 40, -lt * 25); x.strokeStyle = w.tone; x.lineCap = 'round';
          for (let i = 0; i < 9; i++) { x.lineWidth = i % 3 ? 18 : 40; x.beginPath(); x.moveTo(-200, 120 + i * 230); x.lineTo(1400, 220 + i * 230 - i * 40); x.stroke(); }
          for (let i = 0; i < 6; i++) { x.lineWidth = i % 2 ? 16 : 34; x.beginPath(); x.moveTo(80 + i * 210, -200); x.lineTo(160 + i * 200, 2200); x.stroke(); }
          x.restore();
          for (let i = 0; i < 4; i++) {
            const f = fract(lt * 0.8 + i * 0.25), px = [220, 820, 380, 900][i], py = [520, 760, 1380, 1650][i];
            x.globalAlpha = 1 - f; x.strokeStyle = '#ff5a1f'; x.lineWidth = 8; x.beginPath(); x.arc(px, py, 20 + f * 120, 0, 7); x.stroke();
            x.globalAlpha = 1; x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(px, py, 16, 0, 7); x.fill();
          }
        },
        strike(w, t, lt) { // NA: hazard stripes sliding
          x.save(); x.translate(540, 960); x.rotate(-0.5); x.fillStyle = w.tone;
          for (let i = -14; i < 14; i++) x.fillRect(i * 160 + fract(lt * 0.8) * 160, -1600, 70, 3200);
          x.restore();
        },
        burst(w, t, lt) { // the reveal: rays turning + one ring burst on "Shotlin"
          x.save(); x.translate(540, 960); x.rotate(lt * 0.12); x.fillStyle = w.tone; x.globalAlpha = 0.5;
          for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(2400, -120); x.lineTo(2400, 120); x.fill(); }
          x.restore(); x.globalAlpha = 1;
          const f = Math.min(1, Math.max(0, (lt - 0.2) / 0.9));
          if (f > 0 && f < 1) { x.globalAlpha = 1 - f; x.strokeStyle = '#ff5a1f'; x.lineWidth = 60 * (1 - f) + 6; x.beginPath(); x.arc(540, 960, 40 + f * 1400, 0, 7); x.stroke(); x.globalAlpha = 1; }
        },
      };
      const paint = (i, t) => { const w = W[i]; x.fillStyle = w.g; x.fillRect(0, 0, 1080, 1920); draw[w.p](w, t, t - w.a); };
      const ease = (k) => 1 - Math.pow(1 - k, 3);
      function frame(t) {
        let i = W.length - 1; while (i > 0 && W[i].a > t) i--;
        const w = W[i], k = (t - w.a) / 0.38;
        if (w.from && i > 0 && k < 1) {
          paint(i - 1, t);
          x.save(); x.beginPath(); x.arc(w.from[0], w.from[1], Math.max(1, ease(k) * 2300), 0, 7); x.clip(); paint(i, t); x.restore();
        } else paint(i, t);
      }
      const clock = { t: 0 };
      tl.fromTo(clock, { t: 0 }, { t: ${duration}, duration: ${duration}, ease: 'none', onUpdate: () => frame(clock.t) }, 0);
${wjs}      frame(0);
      window.__timelines['bg'] = tl;
    })();
  </script>
</template>
`;
  return T;
}
