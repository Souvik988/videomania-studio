// @ts-check
/**
 * Coded motion effects for reels, built on the OpsGen Rig (3D layers under the reel's camera), and the director
 * that picks one per line from what the line means. From the user's effect list (Downloads/11-free-video-effects)
 * and ultra-skills' named effects:
 *
 *   orbit       a 3D phone flies up the frame and turns while its feed scrolls at blur speed, a label riding on top
 *   vertigo     a corridor of cards on walls, floor and ceiling; the centre card holds its size while the camera
 *               dollies back (a real dolly zoom on the reel's camera)
 *   zoomthru    the camera crashes into the centre tile of a lit grid and bursts through it (a transition)
 *   headlines   a wall tilted back in 3D, four columns of headline cards scrolling in opposite directions
 *   paper       a cream paper sheet slaps onto the dark stage; the words press onto it one at a time, with the voice
 *   chart       bars grow from the baseline in a staggered wave, height and colour building, a second wave follows
 *   rings       a phone playing a live app flow, rings breathing out behind it, labels popping in at the sides
 *   framebreak  a framed poster cracks into a 5x5 grid of tiles that spin away from the centre
 *   pullback    tight on one row of a dark board of cards, the camera cranes back until the whole board fills
 *   board       a departure board: rows of split-flap letters flip to the words of a list
 *   slider      before / after: a divider slides across two panels (a versus line)
 *   lock        a lock screen; notifications drop in one by one (messages, alerts)
 *   slam        the key words slam in one by one, the frame shaking on each
 *   typewriter  a terminal window types the line with a blinking cursor, a click on each keystroke
 *
 * Every effect reads its words from the line (onScreen, scene data, the spoken words) and its icons from the reel's
 * generated objects matched by their trigger words, so nothing on screen is unrelated to what is being said.
 */
import { appScreen, device, flowFor } from './mockups.mjs';

const r3 = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const K = (/** @type {[number, any, any?][]} */ ...ks) => ({ k: ks.map(([t, v, e]) => ({ t: r3(t), v, ...(e ? { e } : {}) })) });
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
const rnd = (/** @type {number} */ i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clean = (/** @type {string} */ s) => String(s ?? '').replace(/\*/g, '').trim();
const words = (/** @type {string} */ s) => clean(s).split(/\s+/).filter(Boolean);

/** the reel's camera: replace its keys inside [a, b] (a dolly zoom, a crash zoom, a crane) */
function camWindow(R, a, b, keys) {
  const cam = R.layers.find((/** @type {any} */ l) => l.type === 'camera');
  if (!cam) return;
  for (const p of ['position', 'zoom']) {
    const want = keys[p]; if (!want) continue;
    const cur = cam.props[p];
    const base = cur && cur.k ? cur.k : [{ t: 0, v: cur ?? (p === 'zoom' ? 1900 : [540, 960, -1900]) }];
    const before = [...base].filter((k) => k.t <= a).pop() ?? base[0];
    const after = base.find((k) => k.t >= b) ?? base[base.length - 1];
    const keep = base.filter((k) => k.t < a - 0.02 || k.t > b + 0.02);
    const add = want.map(([t, v, e]) => ({ t: r3(t), v, ...(e ? { e } : {}) }));
    add.push({ t: r3(b + 0.02), v: after.v, hold: false });
    if (!keep.some((k) => Math.abs(k.t - (a - 0.02)) < 0.01)) keep.push({ t: r3(a - 0.02), v: before.v });
    cam.props[p] = { k: [...keep, ...add].sort((x, y) => x.t - y.t).filter((x, i, arr) => !i || x.t > arr[i - 1].t + 0.005) };
  }
}

/** an icon (a generated object) for some text, or null */
function iconFor(text, ctx, k = 0) {
  const objs = ctx.objects ?? {}, names = Object.keys(objs);
  if (!names.length) return null;
  const low = text.toLowerCase();
  const hit = names.filter((n) => (objs[n].words ?? [n]).some((/** @type {string} */ w) => w && low.includes(String(w).toLowerCase())) || low.includes(n));
  const n = hit.length ? hit[k % hit.length] : null;
  return n ? `../${ctx.objDir}/${objs[n].src}` : null;
}
const iconImg = (/** @type {string | null} */ src, /** @type {number} */ s) => (src ? `<img src="${esc(src)}" style="width:${s}px;height:${s}px;object-fit:contain;filter:drop-shadow(0 10px 16px rgba(0,0,0,.5))">` : '');

/* ---------------------------------------------------------------- the effects */
export const EFFECTS = {
  orbit(R, a, b, ctx) {
    const th = R.th, D = b - a;
    const tiles = Array.from({ length: 18 }, (_, i) => `<div style="height:${150 + (i % 3) * 40}px;border-radius:18px;margin:0 0 14px;background:linear-gradient(135deg,${i % 4 ? '#1d1d24' : th.accent + '55'},#121216);border:1px solid #2a2a31;display:flex;align-items:center;gap:14px;padding:0 18px">${iconImg(iconFor(ctx.lines[i % ctx.lines.length] ?? '', ctx, i), 70)}<div style="flex:1"><div style="height:16px;width:${50 + (i * 13) % 40}%;border-radius:8px;background:#ffffff33"></div><div style="height:12px;width:${30 + (i * 17) % 40}%;border-radius:6px;background:#ffffff1a;margin-top:10px"></div></div></div>`).join('');
    const screen = `<style>@keyframes ofeed{from{transform:translateY(0);filter:blur(5px)}60%{filter:blur(3px)}to{transform:translateY(-1900px);filter:blur(1px)}}</style><div style="width:100%;height:100%;background:#0e0e12;overflow:hidden;padding:60px 18px 0"><div style="animation:ofeed ${D.toFixed(2)}s cubic-bezier(.3,0,.2,1) both">${tiles}${tiles}</div></div>`;
    const dv = device(screen, { accent: th.accent });
    const ph = R.add({ id: R.id('orbit'), name: 'orbit phone', type: 'html', html: dv.html, size: [dv.w, dv.h], anim: true, threeD: true, start: a, end: b,
      props: { anchor: [dv.w / 2, dv.h / 2], position: K([a, [540, 2700, 300], 'expoOut'], [a + 0.9, [540, 980, 0], 'easy'], [b, [540, 940, -80]]), rotation: K([a, [30, -40, 14], 'expoOut'], [a + 1, [6, 16, -3], 'easy'], [b, [4, -14, 2]]), scale: [92, 92, 92] } });
    R.add({ id: R.id('lbl'), name: 'orbit label', type: 'html', parent: ph, threeD: true, start: a, end: b, size: [520, 84],
      html: `<div style="display:inline-block;padding:18px 30px;border-radius:999px;background:${th.accent};color:#160806;font:900 36px '${th.sans}';white-space:nowrap;box-shadow:0 16px 40px rgba(0,0,0,.5)">${esc(ctx.label)}</div>`,
      props: { anchor: [260, 42], position: K([a + 0.6, [dv.w / 2, -30, -40], 'backOut'], [a + 1.0, [dv.w / 2, -60, -40]]), scale: K([a + 0.6, [0, 0, 100], 'backOut'], [a + 1.0, [100, 100, 100]]) } });
    R.cue(a, 'whoosh', { len: 0.7 }); R.cue(a + 0.75, 'pop', { g: 0.6 });
  },

  vertigo(R, a, b, ctx) {
    const th = R.th, L = 8;
    const card = (/** @type {number} */ i) => `<div style="width:300px;height:200px;border-radius:16px;background:linear-gradient(160deg,#1b1b21,#101014);border:1.5px solid ${i % 5 ? '#2c2c33' : th.accent + '99'};display:grid;place-items:center">${iconImg(iconFor(ctx.lines[i % ctx.lines.length] ?? '', ctx, i), 90)}</div>`;
    const walls = [[0, 1, 90, 0], [0, -1, -90, 0], [1, 0, 0, -90], [-1, 0, 0, 90]];
    walls.forEach(([sx, sy, rx, ry], wi) => {
      for (let k = 0; k < L; k++) {
        R.add({ id: R.id('vw'), name: 'corridor card', type: 'html', html: card(wi * 9 + k), size: [300, 200], threeD: true, start: a, end: b,
          props: { anchor: [150, 100], position: [540 + sx * 520, 960 + sy * 560, 200 + k * 380], rotation: [rx, ry, 0], opacity: K([a, 0], [a + 0.25, 100]) } });
      }
    });
    R.add({ id: R.id('vg'), name: 'vanishing glow', type: 'html', threeD: true, start: a, end: b, size: [700, 700], blend: 'screen', html: `<div style="width:700px;height:700px;border-radius:50%;background:radial-gradient(closest-side,${th.accent}aa,transparent)"></div>`, props: { anchor: [350, 350], position: [540, 960, 3400] } });
    R.add({ id: R.id('vc'), name: 'centre card', type: 'html', threeD: true, start: a, end: b, size: [520, 340],
      html: `<div style="width:520px;height:340px;border-radius:24px;background:#17171c;border:2px solid ${th.accent};box-shadow:0 0 80px ${th.accent}55;display:grid;place-items:center;text-align:center;padding:24px;font:900 54px '${th.display}';color:#fff;letter-spacing:-.02em">${esc(ctx.label)}</div>`,
      props: { anchor: [260, 170], position: [540, 900, 600], scale: K([a, [70, 70, 100], 'backOut'], [a + 0.4, [100, 100, 100]]) } });
    /* dolly zoom: the camera backs off while the lens tightens, so the centre card (z 600) keeps its size */
    const d0 = 2500, d1 = 1300;
    camWindow(R, a, b, { position: [[a, [540, 960, 600 - d1]], [b, [540, 960, 600 - d0], 'easy']], zoom: [[a, 1900 * d1 / 2500], [b, 1900 * d0 / 2500, 'easy']] });
    R.cue(a, 'riser', { len: Math.min(2.5, b - a), g: 0.5 });
  },

  zoomthru(R, a, b, ctx) {
    const th = R.th;
    const t = a; // the crash happens at the start, the next line lands behind it
    for (let i = 0; i < 9; i++) {
      const cx = 540 + ((i % 3) - 1) * 330, cy = 960 + (Math.floor(i / 3) - 1) * 330;
      R.add({ id: R.id('zt'), name: 'grid tile', type: 'html', threeD: true, start: t - 0.35, end: t + 0.3, size: [300, 300],
        html: `<div style="width:300px;height:300px;border-radius:22px;background:${i === 4 ? th.accent : '#18181d'};border:1.5px solid #333;box-shadow:0 0 50px ${th.accent}33;display:grid;place-items:center">${iconImg(iconFor(ctx.lines[i % ctx.lines.length] ?? '', ctx, i), 130)}</div>`,
        props: { anchor: [150, 150], position: [cx, cy, 0], opacity: K([t - 0.35, 0], [t - 0.25, 100]) } });
    }
    camWindow(R, t - 0.3, t + 0.25, { position: [[t - 0.3, [540, 960, -1900], 'expoIn'], [t + 0.05, [540, 960, -60]], [t + 0.06, [540, 960, -2600], 'expoOut'], [t + 0.25, [540, 960, -1900]]] });
    R.add({ id: R.id('zf'), name: 'through flash', type: 'solid', color: '#fff3e6', size: [1080, 1920], start: t + 0.03, end: t + 0.16, props: { position: [0, 0], opacity: K([t + 0.03, 85], [t + 0.16, 0]) } });
    R.cue(t - 0.3, 'whoosh', { len: 0.4 }); R.cue(t + 0.04, 'hit', { g: 0.6 });
    EFFECTS.slam(R, a + 0.15, b, ctx);
  },

  headlines(R, a, b, ctx) {
    const th = R.th;
    const lines = [...ctx.lines, ...ctx.lines].filter(Boolean).slice(0, 16);
    const wall = R.add({ id: R.id('hw'), name: 'headline wall', type: 'null', threeD: true, start: a, end: b,
      props: { position: [540, 900, 500], rotation: K([a, [48, -22, 6], 'expoOut'], [a + 0.8, [38, -16, 4], 'easy'], [b, [34, -12, 3]]) } });
    for (let c = 0; c < 4; c++) {
      const col = R.add({ id: R.id('hc'), name: 'headline column', type: 'null', threeD: true, parent: wall, start: a, end: b,
        props: { position: K([a, [(c - 1.5) * 390, c % 2 ? -600 : 600, 0], 'linear'], [b, [(c - 1.5) * 390, c % 2 ? 600 : -600, 0]]) } });
      for (let r = 0; r < 7; r++) {
        const txt = lines[(c * 7 + r) % lines.length];
        const ic = iconFor(txt, ctx, r);
        R.add({ id: R.id('hl'), name: 'headline card', type: 'html', threeD: true, parent: col, start: a, end: b, size: [360, 250],
          html: `<div style="width:360px;height:250px;border-radius:18px;background:${(c + r) % 3 ? '#16161b' : '#f3eee6'};color:${(c + r) % 3 ? '#f4f1ea' : '#151515'};border:1px solid #2c2c33;padding:22px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between"><div style="font:600 15px '${th.mono}';opacity:.6">${['TRENDING', 'BREAKING', 'OPINION', 'REPORT'][(c + r) % 4]} · ${R.o.brand}</div><div style="display:flex;gap:12px;align-items:flex-end"><div style="font:800 30px '${th.sans}';line-height:1.08;flex:1">${esc(clean(txt).split(/\s+/).slice(0, 7).join(' '))}</div>${iconImg(ic, 64)}</div></div>`,
          props: { anchor: [180, 125], position: [0, (r - 3) * 280, 0] } });
      }
    }
    R.cue(a, 'whoosh', { len: 0.6 });
  },

  paper(R, a, b, ctx) {
    const th = R.th;
    const said = ctx.spoken.filter((w) => w.t0 >= a && w.t0 < b).map((w) => w.w).join(' ') || ctx.label;
    const PH = Math.min(1000, 260 + Math.ceil(said.length / 17) * 82);
    const sheet = R.add({ id: R.id('ps'), name: 'paper sheet', type: 'html', start: a, end: b, size: [880, PH],
      html: `<div style="width:880px;height:${PH}px;background:#f2ead9;border-radius:6px;box-shadow:0 40px 80px rgba(0,0,0,.6);position:relative;overflow:hidden"><div style="position:absolute;inset:0;background-image:radial-gradient(rgba(60,40,20,.07) 1px,transparent 1px);background-size:5px 5px"></div><div style="position:absolute;left:56px;top:46px;font:500 20px '${th.mono}';color:#7a6a55">${esc(R.o.brand.toUpperCase())} · NOTE</div><div style="position:absolute;left:56px;right:56px;top:84px;height:3px;background:#1d1a16"></div></div>`,
      props: { anchor: [440, PH / 2], position: K([a, [540, 700, 0], 'backOut'], [a + 0.35, [540, 640]]), rotation: K([a, -9, 'backOut'], [a + 0.4, -2]), scale: K([a, [118, 118], 'expoOut'], [a + 0.3, [100, 100]]) } });
    const ws = ctx.spoken.filter((w) => w.t0 >= a && w.t0 < b);
    const times = ws.map((w) => r3(Math.max(0, w.t0 - a - 0.25)));
    R.add({ id: R.id('pw'), name: 'pressed words', type: 'text', parent: sheet, start: a + 0.25, end: b, text: ws.map((w) => w.w).join(' ') || ctx.label, size: [760, 0],
      mark: { words: ctx.marks, style: { color: th.accent, fontFamily: `'${th.serif}'`, fontStyle: 'italic', fontWeight: '400' } },
      style: { fontFamily: `'${th.sans}'`, fontSize: '74px', fontWeight: '800', color: '#1d1a16', lineHeight: '1.08', letterSpacing: '-0.02em' },
      animator: { by: 'word', times: times.length ? times : undefined, start: 0, stagger: 0.12, from: { scale: 1.6, opacity: 0, blur: 3 }, dur: 0.16, e: 'expoOut' },
      props: { position: [60, 140] } });
    R.cue(a, 'paper', { g: 0.9 }); R.cue(a + 0.12, 'stamp', { g: 0.7 });
  },

  chart(R, a, b, ctx) {
    const th = R.th;
    const panel = R.add({ id: R.id('cp'), name: 'chart panel', type: 'html', threeD: true, start: a, end: b, size: [920, 820],
      html: `<div style="width:920px;height:820px;border-radius:28px;background:#121216;border:1.5px solid #2a2a30;box-shadow:0 40px 90px rgba(0,0,0,.6)"><div style="position:absolute;left:40px;right:40px;bottom:120px;height:2px;background:#33333a"></div></div>`,
      props: { anchor: [460, 410], position: [540, 760, 0], rotation: K([a, [24, -18, 0], 'expoOut'], [a + 0.8, [8, -6, 0], 'easy'], [b, [4, 6, 0]]), opacity: K([a, 0], [a + 0.2, 100]) } });
    const N = 16;
    for (let i = 0; i < N; i++) {
      const hgt = 120 + (i / (N - 1)) * 380 + rnd(i) * 60;
      const t0 = a + 0.3 + i * 0.05;
      R.add({ id: R.id('cb'), name: 'bar', type: 'html', threeD: true, parent: panel, start: a, end: b, size: [40, 500],
        html: `<div style="width:40px;height:500px;border-radius:10px 10px 4px 4px;background:linear-gradient(0deg,${i > 11 ? th.accent : '#3a3a44'},${i > 11 ? th.accent2 : '#565662'});box-shadow:${i > 11 ? `0 0 30px ${th.accent}88` : 'none'}"></div>`,
        props: { anchor: [20, 500], position: [70 + i * 50, 700, -2], scale: K([t0, [100, 0, 100], 'backOut'], [t0 + 0.5, [100, hgt / 5, 100], 'easy'], [t0 + 0.5 + (b - a) * 0.35, [100, Math.min(100, hgt / 4.2), 100]]), blur: K([t0, 6], [t0 + 0.4, 0]) } });
    }
    const n = Number(String(ctx.scene?.value ?? '').replace(/[^0-9.]/g, '')) || null;
    R.add({ id: R.id('cn'), name: 'chart number', type: 'text', threeD: true, parent: panel, start: a, end: b, text: '0', size: [840, 0],
      ...(n ? { count: { from: 0, to: n, start: 0.3, dur: Math.min(1.6, (b - a) * 0.6), prefix: ctx.scene?.prefix ?? '', suffix: ctx.scene?.suffix ?? '' } } : {}),
      ...(n ? {} : { text: ctx.label }),
      style: { fontFamily: `'${th.display}'`, fontSize: n ? '150px' : '72px', fontWeight: '900', color: '#fff', letterSpacing: '-0.04em', textAlign: 'left' },
      props: { position: [50, 40, -4] } });
    R.add({ id: R.id('cl'), name: 'chart label', type: 'html', threeD: true, parent: panel, start: a, end: b, size: [820, 60],
      html: `<div style="font:600 30px '${th.sans}';color:#c9c4bc">${esc(clean(ctx.scene?.label ?? ctx.label))}${ctx.scene?.source ? `<span style="font:500 18px '${th.mono}';color:#77757a"> · ${esc(ctx.scene.source)}</span>` : ''}</div>`, props: { position: [50, 735, -4] } });
    R.cue(a + 0.3, 'tick', { len: Math.min(1.6, (b - a) * 0.6) }); R.cue(a + 0.3 + Math.min(1.6, (b - a) * 0.6), 'hit', { g: 0.6 });
  },

  rings(R, a, b, ctx) {
    const th = R.th, D = b - a;
    for (let i = 0; i < 4; i++) {
      R.add({ id: R.id('rg'), name: 'ring', type: 'html', threeD: true, start: a, end: b, size: [700, 700],
        html: `<div style="width:700px;height:700px;border-radius:50%;border:3px solid ${th.accent}66;box-shadow:0 0 40px ${th.accent}33 inset"></div>`,
        props: { anchor: [350, 350], position: [540, 900, 120], scale: { k: [{ t: a + i * 0.45, v: [40, 40, 100], e: 'easyOut' }, { t: a + i * 0.45 + 1.8, v: [190, 190, 100] }], loop: 'cycle' }, opacity: { k: [{ t: a + i * 0.45, v: 90 }, { t: a + i * 0.45 + 1.8, v: 0 }], loop: 'cycle' } } });
    }
    const flow = flowFor(`${ctx.say} ${ctx.label}`);
    const dv = device(appScreen(/** @type {any} */ (flow), { accent: th.accent, brand: R.o.brand, products: ctx.products, dur: D, lines: ctx.chat }), { accent: th.accent });
    R.add({ id: R.id('rp'), name: 'phone (live)', type: 'html', html: dv.html, size: [dv.w, dv.h], anim: true, threeD: true, start: a, end: b,
      props: { anchor: [dv.w / 2, dv.h / 2], position: K([a, [540, 1100, 200], 'expoOut'], [a + 0.6, [540, 880, 0]]), rotation: K([a, [0, 30, 0], 'expoOut'], [a + 0.8, [0, -8, 0], 'easy'], [b, [0, 8, 0]]), scale: [86, 86, 86] } });
    const labels = (ctx.tags.length ? ctx.tags : words(ctx.label).slice(0, 3)).slice(0, 4);
    labels.forEach((tg, i) => {
      const t = a + 0.7 + i * Math.max(0.35, (D - 1.2) / labels.length);
      R.add({ id: R.id('rl'), name: 'side label', type: 'html', threeD: true, start: t, end: b, size: [400, 80],
        html: `<div style="display:inline-flex;gap:12px;align-items:center;padding:14px 24px;border-radius:999px;background:#17171c;border:1.5px solid ${th.accent};color:#fff;font:800 30px '${th.sans}';white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,.5)">${iconImg(iconFor(tg, ctx), 40)}${esc(tg)}</div>`,
        props: { anchor: [200, 40], position: K([t, [i % 2 ? 640 : 440, 520 + i * 200, -150], 'backOut'], [t + 0.4, [i % 2 ? 790 : 290, 520 + i * 200, -150]]), scale: K([t, [40, 40, 100], 'backOut'], [t + 0.4, [100, 100, 100]]), opacity: K([t, 0], [t + 0.12, 100]) } });
      R.cue(t, 'pop', { g: 0.5 });
    });
    R.cue(a, 'swipe', { g: 0.6 });
  },

  framebreak(R, a, b, ctx) {
    const th = R.th, W = 700, H = 900, N = 5, mid = a + Math.min(1.2, (b - a) * 0.45);
    const ic = iconFor(`${ctx.say} ${ctx.label}`, ctx);
    const poster = `background:#f3eee6;width:${W}px;height:${H}px;position:relative;overflow:hidden;font-family:'${th.sans}'`;
    const inner = `<div style="position:absolute;left:40px;top:34px;font:600 18px '${th.mono}';color:#555">${esc(R.o.brand.toUpperCase())} · POSTER</div><div style="position:absolute;left:0;right:0;top:120px;text-align:center;font:900 92px '${th.display}';color:${th.accent};letter-spacing:-.03em;line-height:.95;padding:0 30px">${esc(ctx.label)}</div>${ic ? `<img src="${esc(ic)}" style="position:absolute;left:50%;bottom:90px;width:380px;height:380px;margin-left:-190px;object-fit:contain">` : ''}`;
    R.add({ id: R.id('fp'), name: 'poster', type: 'html', threeD: true, start: a, end: mid, size: [W, H], html: `<div style="${poster};border:14px solid #151515">${inner}</div>`,
      props: { anchor: [W / 2, H / 2], position: [540, 880, 0], rotation: K([a, [0, 0, -4], 'backOut'], [a + 0.4, [0, 0, -1]]), scale: K([a, [85, 85, 100], 'backOut'], [a + 0.4, [100, 100, 100]], [mid - 0.1, [100, 100, 100], 'easyIn'], [mid, [104, 104, 100]]) } });
    for (let i = 0; i < N * N; i++) {
      const cx = i % N, cy = Math.floor(i / N), tw = W / N, tH = H / N;
      const ox = (cx - (N - 1) / 2) * tw, oy = (cy - (N - 1) / 2) * tH;
      const ang = Math.atan2(oy, ox), dist = 260 + rnd(i) * 320;
      R.add({ id: R.id('ft'), name: 'poster tile', type: 'html', threeD: true, start: mid, end: b, size: [tw, tH],
        html: `<div style="width:${tw}px;height:${tH}px;overflow:hidden;position:relative"><div style="${poster};position:absolute;left:${-cx * tw}px;top:${-cy * tH}px">${inner}</div></div>`,
        props: { anchor: [tw / 2, tH / 2], position: K([mid, [540 + ox, 880 + oy, 0], 'expoOut'], [b, [540 + ox + Math.cos(ang) * dist, 880 + oy + Math.sin(ang) * dist, -600 + rnd(i + 3) * 400]]),
          rotation: K([mid, [0, 0, 0], 'expoOut'], [b, [rnd(i) * 300 - 150, rnd(i + 1) * 300 - 150, rnd(i + 2) * 200 - 100]]), opacity: K([b - 0.3, 100], [b, 0]) } });
    }
    R.add({ id: R.id('ff'), name: 'crack flash', type: 'solid', color: '#ffffff', size: [1080, 1920], start: mid, end: mid + 0.12, props: { position: [0, 0], opacity: K([mid, 70], [mid + 0.12, 0]) } });
    R.cue(a, 'paper', { g: 0.6 }); R.cue(mid, 'glitch', { g: 0.8 });
    if (b - mid > 0.6) EFFECTS.slam(R, mid + 0.1, b, ctx);
  },

  pullback(R, a, b, ctx) {
    const th = R.th, C = 6, ROWS = 9;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < C; c++) {
      const i = r * C + c, txt = ctx.lines[i % ctx.lines.length] ?? '';
      const hot = r === 4 && c === 2;
      R.add({ id: R.id('pb'), name: 'board card', type: 'html', threeD: true, start: a, end: b, size: [300, 220],
        html: `<div style="width:300px;height:220px;border-radius:16px;background:${hot ? th.accent : '#17171c'};color:${hot ? '#160806' : '#e9e4dc'};border:1px solid #2a2a30;padding:18px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between">${iconImg(iconFor(txt, ctx, i), 70)}<div style="font:700 20px '${th.sans}';line-height:1.1">${esc(clean(txt).split(/\s+/).slice(0, 4).join(' '))}</div></div>`,
        props: { anchor: [150, 110], position: [540 + (c - (C - 1) / 2) * 330, 960 + (r - 4) * 250, 0], opacity: K([a + Math.abs(r - 4) * 0.08, 0], [a + Math.abs(r - 4) * 0.08 + 0.25, 100]) } });
    }
    camWindow(R, a, b, { position: [[a, [540 + 0 * 330, 960, -700], 'expo'], [Math.min(b, a + 1.6), [540, 960, -4300], 'easy'], [b, [540, 960, -4500]]] });
    R.cue(a, 'whoosh', { len: 0.8 });
  },

  board(R, a, b, ctx) {
    const th = R.th;
    const items = (ctx.scene?.items?.length ? ctx.scene.items : words(ctx.label)).slice(0, 5).map((x) => clean(x).toUpperCase().slice(0, 18));
    R.add({ id: R.id('bb'), name: 'departure board', type: 'html', threeD: true, start: a, end: b, size: [980, 160 + items.length * 130],
      html: `<div style="width:980px;height:${160 + items.length * 130}px;border-radius:22px;background:#0b0b0d;border:2px solid #26262c;box-shadow:0 40px 90px rgba(0,0,0,.6);padding:30px;box-sizing:border-box"><div style="font:800 34px '${th.mono}';color:${th.accent};letter-spacing:.12em">${esc(clean(ctx.scene?.title ?? ctx.label).toUpperCase().slice(0, 26))}</div></div>`,
      props: { anchor: [490, 0], position: [540, 420, 0], rotation: K([a, [-30, 0, 0], 'expoOut'], [a + 0.6, [-6, 0, 0], 'easy'], [b, [-3, 0, 0]]), opacity: K([a, 0], [a + 0.2, 100]) } });
    items.forEach((it, r) => {
      const t0 = a + 0.4 + r * Math.max(0.35, (b - a - 1) / items.length);
      [...it.padEnd(16, ' ')].forEach((ch, k) => {
        const tk = t0 + k * 0.035;
        R.add({ id: R.id('bf'), name: 'flap', type: 'html', threeD: true, start: a, end: b, size: [54, 96],
          html: `<div style="width:54px;height:96px;border-radius:6px;background:linear-gradient(#1f1f25 49%,#0d0d10 50%,#1a1a20 51%);color:#f4f1ea;display:grid;place-items:center;font:800 56px '${th.mono}'">${ch === ' ' ? '' : esc(ch)}</div>`,
          props: { anchor: [27, 48], position: [100 + k * 60, 590 + r * 130, -2], rotation: K([tk, [-90, 0, 0], 'backOut'], [tk + 0.25, [0, 0, 0]]), opacity: K([tk, 0], [tk + 0.05, 100]) } });
      });
      R.cue(t0, 'tick', { len: 0.6, g: 0.7 });
    });
  },

  slider(R, a, b, ctx) {
    const th = R.th, W = 900, H = 900;
    const L = ctx.scene?.left ?? { title: 'BEFORE', text: '' }, Rr = ctx.scene?.right ?? { title: 'AFTER', text: ctx.label };
    const panel = (/** @type {any} */ s, /** @type {boolean} */ good) => `<div style="width:${W}px;height:${H}px;border-radius:26px;background:${good ? '#14130f' : '#101012'};border:2px solid ${good ? th.accent : '#3a2020'};padding:50px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between">
      <div style="font:800 30px '${th.mono}';letter-spacing:.14em;color:${good ? th.accent : '#ff4a3d'}">${esc(clean(s.title).toUpperCase())}</div>
      <div style="display:grid;place-items:center">${iconImg(iconFor(`${s.title} ${s.text}`, ctx, good ? 1 : 0), 260)}</div>
      <div style="font:800 56px '${th.sans}';color:#fff;line-height:1.08;letter-spacing:-.02em">${esc(clean(s.text))}</div></div>`;
    const mid = a + Math.min(1.4, (b - a) * 0.45);
    R.add({ id: R.id('sb'), name: 'before', type: 'html', start: a, end: b, size: [W, H], html: panel(L, false), props: { anchor: [W / 2, H / 2], position: [540, 760], scale: K([a, [92, 92], 'backOut'], [a + 0.4, [100, 100]]), opacity: K([a, 0], [a + 0.15, 100]) } });
    R.add({ id: R.id('sa'), name: 'after (wipe)', type: 'html', start: a, end: b, size: [W, H],
      html: `<style>@keyframes swipe1{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0 0 0 0)}}</style><div style="animation:swipe1 .7s cubic-bezier(.7,0,.2,1) ${(mid - a).toFixed(2)}s both">${panel(Rr, true)}</div>`, anim: true,
      props: { anchor: [W / 2, H / 2], position: [540, 760] } });
    R.add({ id: R.id('sd'), name: 'divider', type: 'html', start: mid, end: mid + 0.75, size: [12, H + 60], html: `<div style="width:12px;height:${H + 60}px;border-radius:6px;background:#fff;box-shadow:0 0 30px ${th.accent}"></div>`,
      props: { anchor: [6, (H + 60) / 2], position: K([mid, [540 + W / 2, 760], 'expo'], [mid + 0.7, [540 - W / 2, 760]]) } });
    R.cue(mid, 'swipe', { g: 0.8 }); R.cue(mid + 0.7, 'hit', { g: 0.5 });
  },

  lock(R, a, b, ctx) {
    const th = R.th;
    const msgs = (ctx.chat.length ? ctx.chat : [ctx.label, ...ctx.tags]).filter(Boolean).slice(0, 4);
    const screen = `<div style="width:100%;height:100%;background:radial-gradient(120% 80% at 50% 0%,#2a1a14,#0b0b0d);color:#fff;font-family:Inter,sans-serif;text-align:center;padding-top:120px"><div style="font:300 120px Inter,sans-serif;letter-spacing:-.03em">9:41</div><div style="font:500 26px Inter,sans-serif;opacity:.7">Saturday, 29 November</div></div>`;
    const dv = device(screen, { accent: th.accent });
    R.add({ id: R.id('lk'), name: 'lock screen', type: 'html', threeD: true, start: a, end: b, size: [dv.w, dv.h], html: dv.html,
      props: { anchor: [dv.w / 2, dv.h / 2], position: [540, 860, 0], rotation: K([a, [0, -24, 0], 'expoOut'], [a + 0.7, [0, 6, 0], 'easy'], [b, [0, -4, 0]]), scale: K([a, [70, 70, 100], 'expoOut'], [a + 0.5, [90, 90, 100]]) } });
    msgs.forEach((m, i) => {
      const t = a + 0.5 + i * Math.max(0.4, (b - a - 0.9) / msgs.length);
      R.add({ id: R.id('ln'), name: 'notification', type: 'html', threeD: true, start: t, end: b, size: [400, 110],
        html: `<div style="width:400px;height:110px;border-radius:24px;background:rgba(40,40,46,.92);backdrop-filter:blur(10px);display:flex;gap:16px;align-items:center;padding:0 18px;box-sizing:border-box;box-shadow:0 16px 40px rgba(0,0,0,.5)"><div style="width:62px;height:62px;border-radius:16px;background:${th.accent};display:grid;place-items:center">${iconImg(iconFor(m, ctx, i), 46)}</div><div style="flex:1;text-align:left"><div style="font:700 19px Inter,sans-serif;color:#fff">${esc(R.o.brand)}</div><div style="font:500 20px Inter,sans-serif;color:#d7d3cc;line-height:1.2">${esc(clean(m).slice(0, 48))}</div></div></div>`,
        props: { anchor: [200, 55], position: K([t, [540, 560 + i * 125, -60], 'backOut'], [t + 0.35, [540, 600 + i * 125, -60]]), opacity: K([t, 0], [t + 0.12, 100]), scale: K([t, [90, 90, 100], 'backOut'], [t + 0.35, [100, 100, 100]]) } });
      R.cue(t, 'chime', { g: 0.55 });
    });
  },

  slam(R, a, b, ctx) {
    const th = R.th;
    const ws = words(ctx.label).slice(0, 4);
    const step = Math.min(0.45, (b - a - 0.4) / Math.max(1, ws.length));
    ws.forEach((w, i) => {
      const t = a + 0.1 + i * step;
      const big = ws.length <= 2 ? 190 : 150;
      R.add({ id: R.id('sl'), name: 'slam word', type: 'text', start: t, end: b, text: w.toUpperCase(), size: [1000, 0],
        style: { fontFamily: `'${th.display}'`, fontSize: `${big}px`, fontWeight: '900', color: ctx.marks.includes(w.toLowerCase().replace(/[^\p{L}\p{N}₹%]/gu, '')) || i === ws.length - 1 ? th.accent : '#ffffff', letterSpacing: '-0.04em', lineHeight: '0.9', textAlign: 'center', textShadow: '0 20px 50px rgba(0,0,0,.6)' },
        props: { anchor: [500, 0], position: K([t, [540, 420 + i * (big * 0.92)], 'expoOut'], [t + 0.25, [540, 420 + i * (big * 0.92)]]), scale: K([t, [260, 260], 'expoOut'], [t + 0.16, [100, 100]]), blur: K([t, 18], [t + 0.12, 0]), opacity: K([t, 0], [t + 0.05, 100]) } });
      R.cue(t + 0.1, 'hit', { g: 0.45 });
    });
  },

  typewriter(R, a, b, ctx) {
    const th = R.th;
    const line = clean(ctx.label.length > 8 ? ctx.label : ctx.say).slice(0, 60);
    R.add({ id: R.id('tw'), name: 'terminal', type: 'html', threeD: true, start: a, end: b, size: [940, 520],
      html: `<div style="width:940px;height:520px;border-radius:22px;background:#0c0c0f;border:1.5px solid #2e2e35;box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 60px ${th.accent}22"><div style="height:56px;display:flex;align-items:center;gap:10px;padding:0 22px;border-bottom:1px solid #222"><i style="width:14px;height:14px;border-radius:50%;background:#ff5f57"></i><i style="width:14px;height:14px;border-radius:50%;background:#febc2e"></i><i style="width:14px;height:14px;border-radius:50%;background:#28c840"></i><span style="margin-left:14px;font:500 20px '${th.mono}';color:#77757a">${esc(R.o.brand.toLowerCase())} — zsh</span></div></div>`,
      props: { anchor: [470, 260], position: [540, 760, 0], rotation: K([a, [20, -14, 0], 'expoOut'], [a + 0.7, [4, -3, 0], 'easy'], [b, [2, 4, 0]]), opacity: K([a, 0], [a + 0.2, 100]) } });
    R.add({ id: R.id('tt'), name: 'typed line', type: 'text', threeD: true, start: a, end: b, text: `> ${line}`, size: [860, 0], typeOn: { start: 0.35, cps: Math.max(14, line.length / Math.max(0.8, b - a - 0.8)) },
      style: { fontFamily: `'${th.mono}'`, fontSize: '42px', color: '#f4f1ea', lineHeight: '1.3', whiteSpace: 'pre-wrap' }, props: { position: [125, 590, -2] } });
    R.cue(a + 0.35, 'key', { len: Math.min(2.4, line.length / Math.max(14, line.length / Math.max(0.8, b - a - 0.8))), n: line.length });
  },
};

/**
 * The director: one effect per line, from what the line is (its scene type, its purpose, its words), never the
 * same effect twice in a row, none more than three times a reel.
 * @param {{ kind: string, say: string, onScreen?: string }} g @param {any} sc @param {number} i @param {Map<string, number>} used @param {string | null} prev
 */
export function directEffect(g, sc, i, used, prev) {
  const t = `${g.say} ${g.onScreen ?? ''}`.toLowerCase();
  const want = [];
  if (i === 0) want.push('orbit', 'slam');
  if (sc?.type === 'stat' || /\d+\s?%|lakh|crore|₹\s?\d|\d{3,}/.test(t)) want.push('chart');
  if (sc?.type === 'versus' && sc.left && sc.right) want.push('slider');
  if (sc?.type === 'list' && (sc.items ?? []).length >= 2) want.push('board');
  if (sc?.type === 'phone' || sc?.type === 'laptop' || /app|website|phone|screen|checkout|cart|order/.test(t)) want.push('rings');
  if (sc?.type === 'chat' && (sc.messages ?? []).length) want.push('lock');
  if (/everyone|sab|log (bolte|kehte)|people|trend|news|viral/.test(t)) want.push('headlines');
  if (/shock|surprise|galat|wrong|truth|sach|band karo|stop/.test(t) || /turn|reveal/.test(g.kind)) want.push('framebreak', 'vertigo');
  if (/big picture|overall|poora|whole|system|journey|path/.test(t) || g.kind === 'payoff') want.push('pullback');
  if (sc?.type === 'quote' || g.kind === 'story' || /socho|imagine|maan lo/.test(t)) want.push('paper');
  if (g.kind === 'cta' || /comment|follow|try|karo/.test(t)) want.push('typewriter');
  if (sc?.type === 'search') want.push('typewriter');
  want.push('slam', 'zoomthru', 'paper', 'headlines', 'pullback', 'vertigo');
  const pick = want.find((e) => e !== prev && (used.get(e) ?? 0) < 3) ?? 'slam';
  used.set(pick, (used.get(pick) ?? 0) + 1);
  return pick;
}
