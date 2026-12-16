// OpsGen motion kit — transitions. No plain cuts: every scene change is a move that floods the frame in the NEXT
// field's colour, flips the background underneath while covered, and clears into the new scene. A carrier dot
// (one colour per act, e.g. WhatsApp green → brand ember after the reveal) starts most of them, so the eye always
// follows one object across the cut. Proven in whatsapp-orders v4.
//
//   import { transitionsComposition } from './transitions.mjs';
//   writeFileSync('compositions/fx.html', transitionsComposition({ cuts: [
//     { at: 5.9, type: 'iris', x: 540, y: 960, to: '#0b1533', dot: '#25d366' },
//     { at: 8.9, type: 'slice', y: 960, to: '#2a4bff', dot: '#25d366' }, … ] }));
//   index.html: <div id="fx" data-composition-id="fx" data-composition-src="compositions/fx.html" data-start="0"
//               data-duration="<film>" data-track-index="4" data-width="1080" data-height="1920" style="z-index:15">
//
// types: iris (dot → circle flood → collapses back into the dot), goo (metaball ink), slice (dot → light line →
// halves close → part), swipe (rotated slab, dir ±1), tiles (calendar tiles from a grid point), bars (falling
// bars), radial (clock sweep), shatter (glass shards fly off the new colour), glitch (RGB-split slices),
// fold (two panels fold shut like a book and open), zoomword (crash through a giant word's counter).
// Timing per cut: cover in the ~0.32 s before `at`, reveal in the ~0.4 s after. Keep scene entrances after +0.1 s.

const W = 1080, H = 1920;
const ig = 'data-layout-ignore';

export function transitionsComposition({ cuts, width = W, height = H, id = 'fx' }) {
  let html = '', js = '';
  const dotEl = (i, cx, cy, col) => `<div id="${id}${i}-d" ${ig} class="fx-dot" style="left:${cx - 34}px;top:${cy - 34}px;background:${col};box-shadow:0 0 50px 14px ${col}88"></div>`;
  cuts.forEach((c, i) => {
    const b = c.at, to = c.to, dc = c.dot || '#ffffff', k = `${id}${i}`;
    const c0 = (b - 0.32).toFixed(3), c1 = (b + 0.04).toFixed(3);
    const T = c.type;
    if (T === 'iris') {
      const cx = c.x ?? width / 2, cy = c.y ?? height / 2;
      html += `<div id="${k}-c" ${ig} class="fx-iris" style="left:${cx - 2300}px;top:${cy - 2300}px;background:${dc}"></div>${dotEl(i, cx, cy, dc)}\n`;
      js += `tl.fromTo('#${k}-d', { scale: 0 }, { scale: 1, duration: 0.14, ease: 'back.out(3)' }, ${(b - 0.5).toFixed(3)});
tl.to('#${k}-d', { scale: 1.5, duration: 0.18, ease: 'power2.in' }, ${(b - 0.36).toFixed(3)});
tl.fromTo('#${k}-c', { scale: 0, backgroundColor: '${dc}' }, { scale: 1, backgroundColor: '${to}', duration: 0.34, ease: 'power3.in' }, ${c0});
tl.to('#${k}-d', { scale: 0, duration: 0.01 }, ${(b - 0.05).toFixed(3)});
tl.to('#${k}-c', { scale: 0.012, backgroundColor: '${dc}', duration: 0.38, ease: 'power3.out' }, ${c1});
tl.to('#${k}-c', { scale: 0, duration: 0.14, ease: 'back.in(3)' }, ${(b + 0.5).toFixed(3)});\n`;
    } else if (T === 'goo') {
      const pts = [[160, 300], [900, 380], [540, 960], [200, 1500], [880, 1620], [540, 1900], [540, 40]];
      html += `<svg id="${k}" ${ig} class="fx-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><filter id="${k}-f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 36 -16"/></filter></defs><g filter="url(#${k}-f)" fill="${to}">${pts.map(([x, y], n) => `<circle id="${k}-b${n}" cx="${x}" cy="${y}" r="0"/>`).join('')}</g><circle id="${k}-d" cx="${width / 2}" cy="${height / 2}" r="0" fill="${dc}"/></svg>\n`;
      js += `tl.fromTo('#${k}-d', { attr: { r: 0 } }, { attr: { r: 40 }, duration: 0.14, ease: 'back.out(3)' }, ${(b - 0.48).toFixed(3)});\n`;
      pts.forEach((_, n) => { js += `tl.fromTo('#${k}-b${n}', { attr: { r: 0 } }, { attr: { r: 820 }, duration: 0.3, ease: 'power2.in' }, ${(b - 0.34 + n * 0.012).toFixed(3)});\ntl.fromTo('#${k}-b${n}', { attr: { r: 820 } }, { attr: { r: 0 }, duration: 0.36, ease: 'power2.inOut', immediateRender: false }, ${(+c1 + (6 - n) * 0.025).toFixed(3)});\n`; });
      js += `tl.to('#${k}-d', { attr: { r: 0 }, duration: 0.01 }, ${(b - 0.1).toFixed(3)});\n`;
    } else if (T === 'slice') {
      const y = c.y ?? height / 2;
      html += `<div id="${k}-t" ${ig} class="fx-half" style="top:0;height:${y}px;background:${to};transform-origin:50% 100%"></div><div id="${k}-u" ${ig} class="fx-half" style="top:${y}px;height:${height - y}px;background:${to};transform-origin:50% 0%"></div><div id="${k}-l" ${ig} class="fx-line" style="top:${y - 5}px;background:${dc};box-shadow:0 0 40px 8px ${dc}"></div>${dotEl(i, width / 2, y, dc)}\n`;
      js += `tl.fromTo('#${k}-d', { scale: 0 }, { scale: 1, duration: 0.12, ease: 'back.out(3)' }, ${(b - 0.52).toFixed(3)});
tl.fromTo('#${k}-l', { scaleX: 0 }, { scaleX: 1, duration: 0.16, ease: 'expo.out' }, ${(b - 0.4).toFixed(3)});
tl.to('#${k}-d', { scale: 0, duration: 0.1 }, ${(b - 0.38).toFixed(3)});
tl.fromTo(['#${k}-t', '#${k}-u'], { scaleY: 0 }, { scaleY: 1, duration: 0.24, ease: 'power3.in' }, ${(b - 0.25).toFixed(3)});
tl.to('#${k}-l', { scaleY: 0, duration: 0.1 }, ${(b - 0.02).toFixed(3)});
tl.to('#${k}-t', { y: ${-y}, duration: 0.4, ease: 'power3.inOut' }, ${c1});
tl.to('#${k}-u', { y: ${height - y}, duration: 0.4, ease: 'power3.inOut' }, ${c1});\n`;
    } else if (T === 'swipe') {
      const d = c.dir || 1;
      html += `<div id="${k}" ${ig} class="fx-sw" style="background:${to}"><i style="background:${dc}"></i></div>\n`;
      js += `tl.fromTo('#${k}', { x: ${-d * 3400}, rotation: ${d * 18} }, { x: 0, rotation: ${d * 18}, duration: 0.34, ease: 'power3.in' }, ${c0});
tl.fromTo('#${k}', { x: 0 }, { x: ${d * 3400}, duration: 0.42, ease: 'power3.out', immediateRender: false }, ${c1});\n`;
    } else if (T === 'tiles') {
      const [r0, q0] = c.from || [0, 0];
      let tiles = '';
      for (let r = 0; r < 10; r++) for (let q = 0; q < 6; q++) tiles += `<div ${ig} class="${k}-t fx-tile" style="left:${q * 180}px;top:${r * 192}px;background:${to}"></div>`;
      html += `<div id="${k}" ${ig}>${tiles}</div>\n`;
      js += `tl.fromTo('.${k}-t', { scale: 0, rotation: 90 }, { scale: 1.02, rotation: 0, duration: 0.2, ease: 'power2.out', stagger: { grid: [10, 6], from: [${r0}, ${q0}], amount: 0.16 } }, ${c0});
tl.fromTo('.${k}-t', { scale: 1.02, rotation: 0 }, { scale: 0, rotation: -90, duration: 0.2, ease: 'power2.in', immediateRender: false, stagger: { grid: [10, 6], from: [${9 - r0}, ${5 - q0}], amount: 0.2 } }, ${c1});\n`;
    } else if (T === 'bars') {
      let bars = '';
      for (let n = 0; n < 7; n++) bars += `<div ${ig} class="${k}-k fx-bar" style="left:${Math.floor((n * width) / 7)}px;background:${to}"></div>`;
      html += `<div id="${k}" ${ig}>${bars}</div>\n`;
      js += `tl.fromTo('.${k}-k', { y: 0 }, { y: ${height}, duration: 0.22, ease: 'power3.in', stagger: 0.016 }, ${c0});
tl.fromTo('.${k}-k', { y: ${height} }, { y: ${height * 2}, duration: 0.3, ease: 'power3.inOut', stagger: 0.022, immediateRender: false }, ${c1});\n`;
    } else if (T === 'radial') {
      // a clock-hand sweep: a conic mask grows 0 → 360°, then the cover leaves the same way round
      html += `<div id="${k}" ${ig} class="fx-full" style="background:${to};-webkit-mask-image:conic-gradient(from 0deg at ${c.x ?? width / 2}px ${c.y ?? height / 2}px, #000 var(--a), transparent var(--a));mask-image:conic-gradient(from 0deg at ${c.x ?? width / 2}px ${c.y ?? height / 2}px, #000 var(--a), transparent var(--a));--a:0deg"></div><div id="${k}-h" ${ig} class="fx-hand" style="left:${(c.x ?? width / 2) - 4}px;top:${(c.y ?? height / 2) - 2400}px;background:${dc};box-shadow:0 0 30px 6px ${dc}"></div>\n`;
      js += `tl.fromTo('#${k}', { '--a': '0deg' }, { '--a': '360deg', duration: 0.34, ease: 'power2.in' }, ${c0});
tl.fromTo('#${k}-h', { rotation: 0, opacity: 1 }, { rotation: 360, duration: 0.34, ease: 'power2.in', immediateRender: false }, ${c0});
tl.to('#${k}-h', { opacity: 0, duration: 0.05 }, ${(b - 0.01).toFixed(3)});
tl.fromTo('#${k}', { '--a': '360deg', rotation: 0 }, { '--a': '0deg', duration: 0.4, ease: 'power2.out', immediateRender: false }, ${c1});\n`;
    } else if (T === 'shatter') {
      // the new colour arrives as a pane; at the reveal it shatters into shards that fly at the camera
      const R = rngOf(i + 7), shards = [];
      const cols = 4, rows = 7, cw = width / cols, rh = height / rows;
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const x0 = q * cw, y0 = r * rh, jx = (R() - 0.5) * cw * 0.5, jy = (R() - 0.5) * rh * 0.5;
        const mx = x0 + cw / 2 + jx, my = y0 + rh / 2 + jy;
        [[x0, y0, x0 + cw, y0, mx, my], [x0 + cw, y0, x0 + cw, y0 + rh, mx, my], [x0 + cw, y0 + rh, x0, y0 + rh, mx, my], [x0, y0 + rh, x0, y0, mx, my]].forEach((tri) => shards.push({ tri, mx, my, r: R() }));
      }
      html += `<div id="${k}-p" ${ig} class="fx-full" style="background:${to};opacity:0"></div><svg id="${k}" ${ig} class="fx-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shards.map((s, n) => `<polygon id="${k}-s${n}" points="${s.tri.map((v) => v.toFixed(1)).join(' ')}" fill="${to}" stroke="${to}" stroke-width="1" style="opacity:0;transform-origin:${s.mx.toFixed(0)}px ${s.my.toFixed(0)}px"/>`).join('')}</svg>\n`;
      js += `tl.fromTo('#${k}-p', { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power3.in' }, ${c0});
tl.to('#${k}-p', { opacity: 0, duration: 0.01 }, ${c1});
tl.fromTo('#${k} polygon', { opacity: 0 }, { opacity: 1, duration: 0.01, immediateRender: false }, ${c1});\n`;
      shards.forEach((s, n) => { const dx = (s.mx - width / 2) * (0.6 + s.r), dy = (s.my - height / 2) * (0.5 + s.r) + 300; js += `tl.fromTo('#${k}-s${n}', { x: 0, y: 0, rotation: 0, scale: 1 }, { transformOrigin: '50% 50%', x: ${dx.toFixed(0)}, y: ${dy.toFixed(0)}, rotation: ${((s.r - 0.5) * 540).toFixed(0)}, scale: ${(0.3 + s.r).toFixed(2)}, opacity: 0, duration: 0.55, ease: 'power2.in', immediateRender: false }, ${(+c1 + s.r * 0.08).toFixed(3)});\n`; });
    } else if (T === 'glitch') {
      // RGB-split slices: horizontal strips jump sideways in cyan/red offsets, lock into a solid, then tear away
      let strips = '';
      for (let n = 0; n < 12; n++) strips += `<div ${ig} class="${k}-g fx-strip" style="top:${n * 160}px;background:${to};box-shadow:-14px 0 0 #00e5ff, 14px 0 0 #ff2d55"></div>`;
      html += `<div id="${k}" ${ig}>${strips}</div>\n`;
      js += `tl.fromTo('.${k}-g', { x: (n) => (n % 2 ? 1 : -1) * 1200 }, { x: 0, duration: 0.26, ease: 'steps(5)', stagger: { each: 0.008, from: 'random' } }, ${c0});
tl.fromTo('.${k}-g', { x: 0 }, { x: (n) => (n % 2 ? -1 : 1) * 1300, duration: 0.3, ease: 'steps(6)', stagger: { each: 0.01, from: 'random' }, immediateRender: false }, ${c1});\n`;
    } else if (T === 'fold') {
      // two panels fold shut toward the spine like a book closing, then open the other way
      html += `<div id="${k}" ${ig} class="fx-full" style="perspective:1600px"><div id="${k}-l" ${ig} class="fx-leaf" style="left:0;background:${to};transform-origin:100% 50%"></div><div id="${k}-r" ${ig} class="fx-leaf" style="left:${width / 2}px;background:${to};transform-origin:0% 50%"></div></div>\n`;
      js += `tl.fromTo('#${k}-l', { rotationY: 89, opacity: 1, filter: 'brightness(.6)' }, { rotationY: 0, opacity: 1, filter: 'brightness(1)', duration: 0.32, ease: 'power3.in', immediateRender: false }, ${c0});
tl.fromTo('#${k}-r', { rotationY: -89, opacity: 1, filter: 'brightness(.6)' }, { rotationY: 0, opacity: 1, filter: 'brightness(1)', duration: 0.32, ease: 'power3.in', immediateRender: false }, ${c0});
tl.fromTo('#${k}-l', { rotationY: 0 }, { rotationY: -89, duration: 0.4, ease: 'power3.out', immediateRender: false }, ${c1});
tl.fromTo('#${k}-r', { rotationY: 0 }, { rotationY: 89, duration: 0.4, ease: 'power3.out', immediateRender: false }, ${c1});
tl.to(['#${k}-l', '#${k}-r'], { opacity: 0, duration: 0.01 }, ${(b + 0.45).toFixed(3)});
`;
    } else if (T === 'zoomword') {
      // a giant word slams in, the camera crashes through it (scale ×40 on a letter's counter) into the new field
      const word = c.word || 'NOW';
      html += `<div id="${k}-bg" ${ig} class="fx-full" style="background:${to};opacity:0"></div><div id="${k}" ${ig} class="fx-word" style="color:${c.ink || to};transform-origin:${c.ox || '50% 52%'}">${word}</div>\n`;
      js += `tl.fromTo('#${k}', { opacity: 0, scale: 2.2, filter: 'blur(16px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.16, ease: 'power4.out' }, ${(b - 0.42).toFixed(3)});
tl.to('#${k}', { scale: 45, duration: 0.3, ease: 'power3.in' }, ${(b - 0.24).toFixed(3)});
tl.fromTo('#${k}-bg', { opacity: 0 }, { opacity: 1, duration: 0.06 }, ${(b - 0.04).toFixed(3)});
tl.to('#${k}', { opacity: 0, duration: 0.01 }, ${b.toFixed(3)});
tl.fromTo('#${k}-bg', { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.1, duration: 0.3, ease: 'power2.out', immediateRender: false }, ${c1});\n`;
    } else throw new Error(`unknown transition type ${T}`);
  });
  return `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
    .fx-dot { position: absolute; width: 68px; height: 68px; border-radius: 50%; transform: scale(0); }
    .fx-iris { position: absolute; width: 4600px; height: 4600px; border-radius: 50%; transform: scale(0); }
    .fx-svg { position: absolute; left: 0; top: 0; }
    .fx-half { position: absolute; left: 0; width: ${width}px; transform: scaleY(0); }
    .fx-line { position: absolute; left: 0; width: ${width}px; height: 10px; transform: scaleX(0); }
    .fx-sw { position: absolute; left: -1060px; top: -640px; width: 3200px; height: 3200px; transform: translateX(-3400px); }
    .fx-sw i { position: absolute; right: -60px; top: 0; bottom: 0; width: 40px; display: block; }
    .fx-tile { position: absolute; width: 182px; height: 194px; transform: scale(0); }
    .fx-bar { position: absolute; top: -${height}px; width: ${Math.ceil(width / 7) + 2}px; height: ${height}px; }
    .fx-full { position: absolute; inset: 0; }
    .fx-hand { position: absolute; width: 8px; height: 2400px; transform-origin: 50% 100%; opacity: 0; }
    .fx-strip { position: absolute; left: -20px; width: ${width + 40}px; height: 162px; transform: translateX(-2000px); }
    .fx-leaf { position: absolute; top: 0; width: ${width / 2 + 1}px; height: ${height}px; opacity: 0; }
    .fx-word { position: absolute; left: 0; right: 0; top: ${height / 2 - 260}px; text-align: center; font: 900 520px Inter, sans-serif; letter-spacing: -.06em; line-height: 1; opacity: 0; }
  </style>
  <div id="root" ${ig} data-composition-id="${id}" data-width="${width}" data-height="${height}">
${html}  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
${js}      window.__timelines['${id}'] = tl;
    })();
  </script>
</template>
`;
}

function rngOf(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
export const TRANSITION_TYPES = ['iris', 'goo', 'slice', 'swipe', 'tiles', 'bars', 'radial', 'shatter', 'glitch', 'fold', 'zoomword'];
