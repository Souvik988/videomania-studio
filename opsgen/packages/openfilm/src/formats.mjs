// @ts-check
/**
 * Reel formats: the looks of the reference reels the user chose (refs/shotlin-formats), each built as ONE OpsGen Rig
 * document for the whole reel (src/rig.mjs, rig/rig.js): persistent chrome, word-timed captions, the mascot as a
 * rigged sprite (a controller null → body, breathing, bob, punch on emphasis, a pose per line), and every scene as a
 * small hierarchy (a card null → its parts, each with its own keyframes), transitions in the format's grammar, and a
 * typed sound cue for every move (whoosh, pop, key, tick, hit, wipe, riser, chime…) for the SFX pass.
 *
 *   presenter-ui   dark, 3D mascot presenter large at the bottom right, caption card top left with a serif-italic accent,
 *                  UI props in the middle, ember vertical wipes (ref: the Brud Code promo)
 *   print-myths    cream paper / black sections, mono header and part counter, big left captions with a red italic
 *                  accent, illustrated props with hard offset shadows (ref: "one folder, every reel")
 *   neon-hud       green-black HUD, lime neon, big uppercase title, panels that unlock, scanlines (ref: "fix the SFX")
 *   ember-grid     brown-black grid, a chapter stepper, tilted 3D cards, a caption with the spoken word on an ember
 *                  chip (ref: "20 free repos")
 *   poster-room    a framed paper poster in a dark room, posters swapping per line: cut-out picture, barcode,
 *                  script + heavy type (ref: "client can't believe Claude edited this")
 *   kinetic-3d     a camera flying through big 3D words and pictures in depth (the rig's camera, depth of field)
 *   cinematic      full-bleed AI shots (Higgsfield / ChatGPT pictures, Seedance clips) with a slow 3D camera,
 *                  small captions and glass step cards (ref: the 3D animated skits)
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as childProcess from 'node:child_process';
const require_cp = () => childProcess;
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { rigPage } from './rig.mjs';
import { actsOf, mascotHome } from './mascot.mjs';
import { heavy, broll } from './heavy.mjs';
import { appScreen, device, flowFor } from './mockups.mjs';
import { EFFECTS, directEffect } from './effects.mjs';

const r3 = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
const fontsHome = () => join(process.env.OPSGEN_HOME || join(homedir(), '.opsgen'), 'fonts');

/* ---------------- fonts ---------------- */
const FONT_FILES = {
  'Inter': ['InterVariable.woff2', 'normal', '100 900'], 'Instrument Serif': ['InstrumentSerif-Italic.ttf', 'italic', '400'],
  'JetBrains Mono': ['JetBrainsMono-Regular.ttf', 'normal', '400'], 'JetBrains Mono B': ['JetBrainsMono-Bold.ttf', 'normal', '700'],
  'Archivo': ['Archivo.ttf', 'normal', '100 900'], 'Anton': ['Anton-Regular.ttf', 'normal', '400'], 'Barlow Condensed': ['BarlowCondensed-ExtraBold.woff2', 'normal', '800'],
  'Geist': ['Geist-Variable.woff2', 'normal', '100 900'], 'Geist Mono': ['GeistMono-Medium.woff2', 'normal', '500'], 'Playfair': ['PlayfairDisplay-Italic-latin.woff2', 'italic', '400 900'],
  'Montserrat': ['Montserrat-Black.ttf', 'normal', '900'], 'Pixelify Sans': ['PixelifySans.ttf', 'normal', '400 700'], 'Noto Sans Devanagari': ['NotoSansDevanagari-VF.ttf', 'normal', '100 900'], 'Caveat': ['Caveat-700-latin.woff2', 'normal', '700'],
};
function fontCss(dir) {
  mkdirSync(join(dir, 'assets', 'fonts'), { recursive: true });
  return Object.entries(FONT_FILES).map(([fam, [file, style, weight]]) => {
    const src = join(fontsHome(), file);
    if (existsSync(src) && !existsSync(join(dir, 'assets', 'fonts', file))) copyFileSync(src, join(dir, 'assets', 'fonts', file));
    const name = fam === 'JetBrains Mono B' ? 'JetBrains Mono' : fam;
    return `@font-face{font-family:'${name}';src:url('../assets/fonts/${file}');font-style:${style};font-weight:${weight};font-display:block}`;
  }).join('');
}

/* ---------------- themes ---------------- */
/** @typedef {{ name: string, bg: string, ink: string, sub: string, accent: string, accent2: string, card: string, cardInk: string, border: string, radius: number, shadow: string,
 *  sans: string, serif: string, mono: string, display: string, caption: string, transition: string, mascot: { x: number, y: number, h: number } | null, zone: [number, number, number, number],
 *  three?: boolean, bgAlt?: string, inkAlt?: string }} Theme */
/** @type {Record<string, Theme>} */
export const THEMES = {
  'presenter-ui': { name: 'presenter-ui', bg: '#0a0a0c', ink: '#f4f1ea', sub: '#8e8a84', accent: '#ff6a2b', accent2: '#ffb27a', card: '#141418', cardInk: '#f4f1ea', border: '1.5px solid #2b2b31', radius: 26, shadow: '0 34px 90px rgba(0,0,0,.6)',
    sans: 'Geist', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Geist', caption: 'card-tl', transition: 'wipe', mascot: { x: 790, y: 1935, h: 860 }, zone: [60, 330, 1020, 1030] },
  'print-myths': { name: 'print-myths', bg: '#efe9df', bgAlt: '#121212', ink: '#151515', inkAlt: '#f3eee6', sub: '#6d6a64', accent: '#e8352b', accent2: '#151515', card: '#fbf8f2', cardInk: '#151515', border: '3px solid #151515', radius: 16, shadow: '12px 12px 0 #151515',
    sans: 'Inter', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Inter', caption: 'big-left', transition: 'flip', mascot: { x: 830, y: 1925, h: 600 }, zone: [70, 520, 1010, 1240] },
  'neon-hud': { name: 'neon-hud', bg: '#050904', ink: '#ecffe2', sub: '#7f9a74', accent: '#c6ff3d', accent2: '#ff6a3d', card: 'rgba(11,19,9,.92)', cardInk: '#ecffe2', border: '1.5px solid rgba(198,255,61,.42)', radius: 12, shadow: '0 0 40px rgba(198,255,61,.16)',
    sans: 'Archivo', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Archivo', caption: 'title-top', transition: 'glitch', mascot: { x: 880, y: 1690, h: 380 }, zone: [60, 470, 1020, 1300] },
  'ember-grid': { name: 'ember-grid', bg: '#120906', ink: '#fff2e6', sub: '#a7826c', accent: '#ff6a2b', accent2: '#ffc08a', card: '#1d100a', cardInk: '#fff2e6', border: '1.5px solid rgba(255,106,43,.38)', radius: 20, shadow: '0 0 70px rgba(255,106,43,.2), 0 30px 60px rgba(0,0,0,.5)',
    sans: 'Montserrat', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Montserrat', caption: 'chip-bottom', transition: 'push', mascot: { x: 900, y: 560, h: 300 }, zone: [70, 520, 1010, 1210], three: true },
  'poster-room': { name: 'poster-room', bg: '#0b0a10', ink: '#18162c', sub: '#6a6880', accent: '#5b3df5', accent2: '#ff5a8a', card: '#ffffff', cardInk: '#18162c', border: '1px solid #e3e1ea', radius: 8, shadow: '0 24px 60px rgba(0,0,0,.28)',
    sans: 'Inter', serif: 'Playfair', mono: 'JetBrains Mono', display: 'Montserrat', caption: 'poster', transition: 'poster', mascot: { x: 950, y: 1900, h: 380 }, zone: [190, 600, 890, 1420] },
  'kinetic-3d': { name: 'kinetic-3d', bg: '#06060a', ink: '#ffffff', sub: '#9a98a8', accent: '#ff6a2b', accent2: '#7aa2ff', card: 'rgba(255,255,255,.07)', cardInk: '#ffffff', border: '1.5px solid rgba(255,255,255,.16)', radius: 26, shadow: '0 40px 90px rgba(0,0,0,.6)',
    sans: 'Inter', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Anton', caption: '3d', transition: 'fly', mascot: { x: 820, y: 1940, h: 640 }, zone: [80, 480, 1000, 1200], three: true },
  'cinematic': { name: 'cinematic', bg: '#050506', ink: '#ffffff', sub: '#c9c6c0', accent: '#ffb54a', accent2: '#ff6a2b', card: 'rgba(14,14,18,.62)', cardInk: '#ffffff', border: '1px solid rgba(255,255,255,.16)', radius: 18, shadow: '0 20px 60px rgba(0,0,0,.5)',
    sans: 'Inter', serif: 'Instrument Serif', mono: 'JetBrains Mono', display: 'Inter', caption: 'small-center', transition: 'dissolve', mascot: null, zone: [90, 330, 990, 880] },
};
export const FORMAT_NAMES = Object.keys(THEMES);

/* ---------------- keyframe helpers ---------------- */
const K = (/** @type {[number, any, any?][]} */ ...ks) => ({ k: ks.map(([t, v, e]) => ({ t: r3(t), v, ...(e ? { e } : {}) })) });
/** a value that comes in at a, holds, leaves at b */
const life = (a, b, from, rest, out, e = 'expoOut', ein = 'expoIn', dur = 0.5, odur = 0.32) => K([a, from, e], [a + dur, rest], [Math.max(a + dur, b - odur), rest, ein], [b, out]);

/* ---------------- the builder ---------------- */
class Reel {
  /** @param {Theme} th @param {{ w: number, h: number, dur: number, dir: string, brand: string }} o */
  constructor(th, o) { this.th = th; this.o = o; this.layers = /** @type {any[]} */ ([]); this.cues = /** @type {any[]} */ ([]); this.n = 0; }
  id(p) { return `${p}${++this.n}`; }
  /** add on top of what is there (later calls draw over earlier ones) */
  add(l) { this.layers.unshift(l); return l.id; }
  cue(t, type, extra = {}) { if (t >= 0 && t < this.o.dur) this.cues.push({ t: r3(t), type, ...extra }); }
  null(name, pos, extra = {}) { return this.add({ id: this.id('n'), name, type: 'null', props: { position: pos, ...(extra.props ?? {}) }, ...extra, ...(extra.props ? { props: { position: pos, ...extra.props } } : {}) }); }
  html(name, html, size, extra = {}) { return this.add({ id: this.id('h'), name, type: 'html', html, size, ...extra }); }
  text(name, text, style, extra = {}) { return this.add({ id: this.id('t'), name, type: 'text', text, style, ...extra }); }
  card(inner, w, h, extra = {}) {
    const th = this.th;
    return this.html(extra.name ?? 'card', `<div style="width:${w}px;height:${h}px;box-sizing:border-box;background:${th.card};color:${th.cardInk};border:${th.border};border-radius:${th.radius}px;box-shadow:${th.shadow};overflow:hidden;font-family:'${th.sans}';${extra.css ?? ''}">${inner}</div>`, [w, h], extra);
  }
}

/** captions: one layer per phrase (≤ 7 words), each word lands when it is said */
function captions(R, segs, words) {
  const th = R.th;
  const accentStyle = th.name === 'print-myths' || th.name === 'presenter-ui' || th.name === 'poster-room'
    ? { fontFamily: `'${th.serif}'`, fontStyle: 'italic', fontWeight: '400', color: th.accent, letterSpacing: '0' }
    : th.name === 'ember-grid' ? { background: th.accent, color: '#160806', padding: '0 12px', borderRadius: '10px' }
      : { color: th.accent };
  for (const [si, g] of segs.entries()) {
    const ws = words.filter((w) => w.t0 >= g.t0 - 0.05 && w.t0 < g.t1 - 0.05);
    const marks = accentWords(g);
    for (let i = 0; i < ws.length;) {
      let n = Math.min(7, ws.length - i);
      for (let k = 2; k < n; k++) if (/[.?!,]$/.test(ws[i + k - 1].w) && k >= 3) { n = k; break; }
      const ph = ws.slice(i, i + n); i += n;
      const a = ph[0].t0, b = i < ws.length ? ws[i].t0 : g.t1;
      const text = ph.map((w) => w.w).join(' ');
      const times = ph.map((w) => r3(w.t0 - a));
      const common = { start: r3(a - 0.04), end: r3(Math.min(b + 0.02, R.o.dur)), mark: { words: marks, style: accentStyle } };
      if (th.caption === 'card-tl') {
        const box = R.html('caption card', `<div style="background:#16161b;border:1px solid #2c2c33;border-radius:18px;padding:22px 28px;width:560px;height:100%;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.5)"></div>`, [560, 0], { ...common, props: { position: [60, 120], opacity: K([0, 100]) } });
        const cap = R.text('caption', text, { fontFamily: `'${th.sans}'`, fontSize: '44px', fontWeight: '600', color: th.ink, lineHeight: '1.15' }, { ...common, size: [510, 0], parent: undefined, props: { position: [88, 144] }, animator: { by: 'word', times, from: { y: 18, opacity: 0, blur: 6 }, dur: 0.28, e: 'expoOut' } });
        const lay = R.layers.find((l) => l.id === box); lay.size = [560, Math.ceil(text.length / 22) * 52 + 50];
        lay.html = lay.html.replace('height:100%', `height:${lay.size[1]}px`);
        void cap;
      } else if (th.caption === 'big-left') {
        const dark = si % 2 === 1 && th.bgAlt;
        R.text('caption', text, { fontFamily: `'${th.sans}'`, fontSize: '68px', fontWeight: '600', letterSpacing: '-0.02em', color: dark ? th.inkAlt : th.ink, lineHeight: '1.08' }, { ...common, size: [900, 0], props: { position: [70, 170] }, animator: { by: 'word', times, from: { y: 26, opacity: 0, blur: 8 }, dur: 0.3 } });
      } else if (th.caption === 'title-top') {
        R.text('caption', text.toUpperCase(), { fontFamily: `'${th.display}'`, fontSize: '74px', fontWeight: '900', letterSpacing: '-0.01em', color: th.ink, lineHeight: '1', textAlign: 'center', textShadow: `0 0 30px ${th.accent}55` }, { ...common, size: [960, 0], props: { position: [60, 150] }, animator: { by: 'word', times, from: { scale: 1.5, opacity: 0, blur: 10 }, dur: 0.22, e: 'backOut' } });
      } else if (th.caption === 'chip-bottom') {
        R.text('caption', text, { fontFamily: `'${th.sans}'`, fontSize: '58px', fontWeight: '900', color: th.ink, lineHeight: '1.25', textAlign: 'center' }, { ...common, size: [940, 0], props: { position: [70, 1290] }, animator: { by: 'word', times, from: { y: 30, opacity: 0 }, dur: 0.25, e: 'backOut' } });
      } else if (th.caption === 'poster') {
        R.text('caption', text, { fontFamily: `'${th.sans}'`, fontSize: '46px', fontWeight: '700', color: '#ffffff', lineHeight: '1.15', textAlign: 'center', textShadow: '0 3px 18px rgba(0,0,0,.7)' }, { ...common, size: [900, 0], props: { position: [90, 1560] }, animator: { by: 'word', times, from: { y: 14, opacity: 0, blur: 6 }, dur: 0.25 } });
      } else if (th.caption === '3d') {
        R.text('caption', text.toUpperCase(), { fontFamily: `'${th.display}'`, fontSize: '96px', color: th.ink, lineHeight: '0.95', textAlign: 'center', letterSpacing: '0.01em' }, { ...common, size: [960, 0], props: { position: [60, 170] }, animator: { by: 'word', times, from: { y: 60, opacity: 0, rotX: -80, blur: 8 }, dur: 0.32 } });
      } else { // small-center
        R.text('caption', text, { fontFamily: `'${th.sans}'`, fontSize: '40px', fontWeight: '600', color: '#fff', lineHeight: '1.2', textAlign: 'center', textShadow: '0 2px 14px rgba(0,0,0,.85)' }, { ...common, size: [900, 0], props: { position: [90, 1500] }, animator: { by: 'word', times, from: { opacity: 0, blur: 4 }, dur: 0.2 } });
      }
    }
  }
}
/** the words to colour: *starred* in onScreen / scene words, else the longest word of the line */
function accentWords(g) {
  const src = [g.onScreen, ...(g.scenes ?? []).map((s) => (Array.isArray(s.words) ? s.words.join(' ') : s.title ?? ''))].join(' ');
  const star = [...String(src).matchAll(/\*([^*]+)\*/g)].flatMap((m) => m[1].split(/\s+/));
  const clean = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, '');
  if (star.length) return star.map(clean).filter(Boolean);
  const said = g.say.split(/\s+/).map(clean).filter((w) => w.length > 4);
  return said.sort((a, b) => b.length - a.length).slice(0, 1);
}

/* ---------------- backgrounds and chrome ---------------- */
function chrome(R, segs, brand) {
  const th = R.th, { w, h, dur } = R.o;
  if (th.name === 'presenter-ui') {
    R.html('glow', `<div style="width:${w}px;height:${h}px;background:radial-gradient(60% 40% at 70% 78%,rgba(255,106,43,.16),transparent 70%),radial-gradient(50% 30% at 20% 10%,rgba(255,255,255,.05),transparent 70%)"></div>`, [w, h], { props: { position: [0, 0], opacity: K([0, 70, 'easy'], [dur / 2, 100, 'easy'], [dur, 70]) } });
    R.html('dots', `<div style="width:${w}px;height:${h}px;background-image:radial-gradient(rgba(255,255,255,.07) 1.4px,transparent 1.6px);background-size:34px 34px"></div>`, [w, h], { props: { position: K([0, [0, 0]], [dur, [0, -120]], 'linear') } });
    R.html('brand chip', `<div style="font:600 22px '${th.mono}';color:${th.sub};letter-spacing:.14em">${esc(brand.toUpperCase())} ·</div>`, [360, 40], { props: { position: [700, 60] } });
  } else if (th.name === 'print-myths') {
    R.html('paper grain', `<div style="width:${w}px;height:${h}px;opacity:.5;background-image:radial-gradient(rgba(0,0,0,.05) 1px,transparent 1px);background-size:6px 6px"></div>`, [w, h], { props: { position: [0, 0] } });
    segs.forEach((g, i) => {
      const dark = i % 2 === 1;
      R.html('header', `<div style="display:flex;justify-content:space-between;width:940px;font:500 21px '${th.mono}';color:${dark ? '#8c877e' : '#6d6a64'}"><span>// ${String(i + 1).padStart(2, '0')} — ${esc(g.kind)} · ${esc(brand.toLowerCase())}</span><span>PART ${i + 1}/${segs.length}</span></div>`, [940, 30], { start: g.t0, end: g.t1, props: { position: [70, 78] } });
    });
    R.html('logo chip', `<div style="display:inline-flex;gap:10px;align-items:center;background:#fbf8f2;border:3px solid #151515;box-shadow:6px 6px 0 #151515;border-radius:10px;padding:10px 16px;font:800 24px '${th.sans}';color:#151515"><span style="width:16px;height:16px;background:${th.accent};border-radius:4px"></span>${esc(brand.toUpperCase())}</div>`, [320, 60], { props: { position: [60, 1800] } });
    // the paper flips cream ↔ black per section
    segs.forEach((g, i) => { if (i % 2 === 1) R.layers.push({ id: R.id('bgalt'), name: 'black section', type: 'solid', color: th.bgAlt, size: [w, h], start: g.t0, end: g.t1, props: { position: [0, 0] } }); });
  } else if (th.name === 'neon-hud') {
    R.html('scanlines', `<div style="width:${w}px;height:${h}px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 2px,transparent 2px 5px);mix-blend-mode:multiply"></div>`, [w, h], { props: { position: [0, 0] } });
    R.html('vignette', `<div style="width:${w}px;height:${h}px;background:radial-gradient(70% 55% at 50% 48%,transparent 55%,rgba(0,0,0,.75))"></div>`, [w, h], { props: { position: [0, 0] } });
    R.html('glow floor', `<div style="width:${w}px;height:${h}px;background:radial-gradient(45% 30% at 50% 62%,rgba(198,255,61,.12),transparent 70%)"></div>`, [w, h], { props: { position: [0, 0], opacity: K([0, 60, 'easy'], [dur / 3, 100, 'easy'], [dur * 2 / 3, 60, 'easy'], [dur, 100]) } });
    for (const [x, y, r] of [[40, 40, 0], [1040, 40, 90], [1040, 1880, 180], [40, 1880, 270]]) R.html('bracket', `<div style="width:44px;height:44px;border-left:3px solid ${th.accent};border-top:3px solid ${th.accent};opacity:.75"></div>`, [44, 44], { props: { position: [x, y], rotation: r } });
    R.html('hud label', `<div style="font:500 20px '${th.mono}';color:${th.accent};letter-spacing:.2em">● REC · ${esc(brand.toUpperCase())}</div>`, [500, 30], { props: { position: [80, 60], opacity: K([0, 100], [0.5, 30], [1, 100]) && { k: [{ t: 0, v: 100, hold: true }, { t: 0.6, v: 35, hold: true }, { t: 1.2, v: 100 }], loop: 'cycle' } } });
  } else if (th.name === 'ember-grid') {
    R.html('grid', `<div style="width:${w + 120}px;height:${h + 120}px;background-image:linear-gradient(rgba(255,106,43,.09) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(255,106,43,.09) 1.5px,transparent 1.5px);background-size:60px 60px"></div>`, [w + 120, h + 120], { props: { position: K([0, [-60, -60]], [dur, [-60, -180]], 'linear') } });
    R.html('ember glow', `<div style="width:${w}px;height:${h}px;background:radial-gradient(55% 35% at 50% 45%,rgba(255,106,43,.18),transparent 70%)"></div>`, [w, h], { props: { position: [0, 0] } });
    const chapters = Math.min(4, segs.length);
    const per = Math.ceil(segs.length / chapters);
    for (let c = 0; c < chapters; c++) {
      const g0 = segs[c * per], g1 = segs[Math.min(segs.length - 1, (c + 1) * per - 1)];
      if (!g0) break;
      const label = (g0.onScreen ?? g0.say).replace(/\*/g, '').split(/\s+/).slice(0, 2).join(' ');
      R.html('step', `<div style="display:inline-flex;gap:8px;align-items:center;padding:8px 16px;border-radius:999px;border:1.5px solid rgba(255,106,43,.35);font:700 20px '${th.sans}';color:#fff2e6;white-space:nowrap"><b style="display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#ff6a2b;color:#160806;font-size:16px">${c + 1}</b>${esc(label)}</div>`, [250, 48],
        { props: { position: [60 + c * 245, 120], opacity: K([0, 45], [g0.t0, 45, 'snap'], [g0.t0 + 0.2, 100], [g1.t1, 100, 'snap'], [g1.t1 + 0.2, 45]), scale: K([g0.t0, [100, 100], 'backOut'], [g0.t0 + 0.35, [108, 108]], [g1.t1, [108, 108]], [g1.t1 + 0.3, [100, 100]]) } });
      R.cue(g0.t0, 'click');
    }
  } else if (th.name === 'poster-room') {
    R.html('room', `<div style="width:${w}px;height:${h}px;background:radial-gradient(60% 40% at 50% 38%,#2a1f2e,#0b0a10 75%)"></div>`, [w, h], { props: { position: [0, 0] } });
    for (let i = 0; i < 14; i++) R.html('bokeh', `<div style="width:${60 + (i * 37) % 90}px;height:${60 + (i * 37) % 90}px;border-radius:50%;background:${['#ff9a3d', '#5b3df5', '#ffd27a', '#ff5a8a'][i % 4]};filter:blur(18px);opacity:.35"></div>`, [150, 150], { props: { position: K([0, [(i * 173) % 1080, (i * 389) % 700 + 1450]], [dur, [((i * 173) % 1080) + (i % 2 ? 40 : -40), (i * 389) % 700 + 1420]], 'linear') } });
    R.html('top caption', `<div style="width:960px;text-align:center;font:700 42px '${th.sans}';color:#fff;line-height:1.2;text-shadow:0 2px 12px rgba(0,0,0,.6)">${esc(brand)}</div>`, [960, 60], { props: { position: [60, 120] } });
  } else if (th.name === 'kinetic-3d') {
    for (let i = 0; i < 40; i++) R.add({ id: R.id('star'), name: 'particle', type: 'html', threeD: true, html: `<div style="width:8px;height:8px;border-radius:50%;background:${i % 5 ? '#ffffff' : th.accent};opacity:.7"></div>`, size: [8, 8], props: { position: [((i * 271) % 1400) - 160, ((i * 613) % 2400) - 240, (i * 397) % 3000 - 200] } });
  } else if (th.name === 'cinematic') {
    R.html('letterbox', `<div style="width:${w}px;height:${h}px;box-shadow:inset 0 160px 140px -60px rgba(0,0,0,.85),inset 0 -380px 220px -80px rgba(0,0,0,.9)"></div>`, [w, h], { props: { position: [0, 0] } });
  }
}

/* ---------------- the mascot: a rig (controller null → shadow, body sprite) ---------------- */
function mascotRig(R, segs, words, dir, name) {
  const th = R.th; if (!th.mascot) return;
  const home = mascotHome(name);
  if (!existsSync(join(home, 'poses.json'))) return;
  const meta = JSON.parse(readFileSync(join(home, 'poses.json'), 'utf8'));
  const have = new Set(Object.keys(meta.poses ?? {}));
  const acts = actsOf(segs.map((g) => ({ t0: g.t0, t1: g.t1, text: g.say })), have, 3.6);
  mkdirSync(join(dir, 'assets', 'mascot'), { recursive: true });
  const used = new Set(acts.map((a) => a.pose));
  for (const p of used) { const f = meta.poses[p]?.src ?? `${p}.png`; if (existsSync(join(home, f))) copyFileSync(join(home, f), join(dir, 'assets', 'mascot', basename(f))); }
  /* lip-sync: mouth states per pose (rig/mouth_states.py → mouths.json), chosen per 1/15 s from the voice */
  /** @type {Record<string, { open?: string, closed?: string }>} */
  let mouths = {};
  try { mouths = JSON.parse(readFileSync(join(home, 'mouths.json'), 'utf8')); } catch { /* none: no lip-sync */ }
  for (const p of used) for (const f of Object.values(mouths[p] ?? {})) if (f && existsSync(join(home, f))) copyFileSync(join(home, f), join(dir, 'assets', 'mascot', f));
  const env = mouths && R.o.voice ? voiceEnvelope(join(dir, R.o.voice)) : null;
  const tall = th.mascot.h, ref = meta.poses.talk ?? Object.values(meta.poses)[0];
  const k = tall / (ref.h || 560);
  const W = Math.round(420 * k), H = Math.round(600 * k);
  const ctrl = R.null('Mascot controller', [th.mascot.x, th.mascot.y], {
    props: {
      position: K([0, [th.mascot.x, th.mascot.y + 260], 'backOut'], [0.55, [th.mascot.x, th.mascot.y]]),
      scale: K(...words.filter((w, i) => i % 9 === 0).flatMap((w) => [[w.t0, [100, 100], 'easyOut'], [w.t0 + 0.09, [102.5, 97.5], 'easy'], [w.t0 + 0.24, [100, 100]]]).sort((a, b) => a[0] - b[0]).filter((x, i, a) => !i || x[0] > a[i - 1][0] + 0.001)),
    },
    osc: [{ prop: 'position', axis: 1, amp: 5, freq: 0.45 }, { prop: 'rotation', axis: 2, amp: 0.8, freq: 0.3 }],
  });
  R.layers.find((l) => l.id === ctrl).props.rotation = 0;
  if (th.name !== 'neon-hud') R.html('mascot shadow', `<div style="width:${Math.round(W * 0.7)}px;height:${Math.round(W * 0.12)}px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),transparent)"></div>`, [Math.round(W * 0.7), Math.round(W * 0.12)], { parent: ctrl, props: { position: [0, -Math.round(W * 0.05)], anchor: [Math.round(W * 0.35), Math.round(W * 0.06)] } });
  const base = (/** @type {string} */ pose) => `../assets/mascot/${basename(meta.poses[pose]?.src ?? `${pose}.png`)}`;
  /** @type {{ t: number, src: string }[]} */
  let frames = acts.map((a) => ({ t: r3(a.t0), src: base(a.pose) }));
  if (env) {
    frames = [];
    /* natural speech: inside a word the mouth opens a little on each syllable (louder than that word's own average)
       and closes between; in a pause (≥ 0.3 s) it rests on the pose's own expression. Never the wide mouth. */
    const wordAt = (/** @type {number} */ t) => words.find((x) => t >= x.t0 - 0.03 && t <= x.t1 + 0.01);
    const meanOf = new Map();
    const wordMean = (/** @type {any} */ x) => { if (!meanOf.has(x)) { let s = 0, n = 0; for (let u = x.t0; u <= x.t1; u += 1 / 30) { s += env.at(u); n++; } meanOf.set(x, n ? s / n : -40); } return meanOf.get(x); };
    let last = '', held = 0;
    for (const a of acts) {
      const m = mouths[a.pose] ?? {};
      for (let t = a.t0; t < a.t1; t += 1 / 15) {
        const x = wordAt(t);
        const nextW = words.find((y) => y.t0 > t);
        const pause = !x && (!nextW || nextW.t0 - t > 0.3);
        let st = pause ? 'rest' : !x ? 'closed' : env.at(t + 0.03) >= wordMean(x) ? 'slight' : 'closed';
        if (t - a.t0 < 0.01) held = 99;
        if (held < 1 && st !== last) st = last; // each mouth shape holds two frames at least: no flicker
        const img = st === 'slight' ? m.slight : st === 'closed' ? m.closed : null;
        const src = img ? `../assets/mascot/${img}` : base(a.pose);
        if (!frames.length || frames[frames.length - 1].src !== src) { frames.push({ t: r3(t), src }); held = 0; } else held++;
        last = st;
      }
    }
  }
  R.add({ id: R.id('mascot'), name: 'Mascot body', type: 'image', fit: 'contain', size: [W, H], frames, parent: ctrl,
    style: th.name === 'neon-hud' ? { imageRendering: 'pixelated', filter: 'drop-shadow(0 0 18px rgba(198,255,61,.35))' } : { filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.45))' },
    props: { anchor: [W / 2, H], position: [0, 0], scale: K(...acts.flatMap((a) => [[a.t0, [94, 106], 'backOut'], [a.t0 + 0.22, [100, 100]]])) } });
  for (const a of acts) R.cue(a.t0 + 0.02, 'pop', { g: 0.35 });
}

/* ---------------- scene props ---------------- */
/** Each prop: a card null at the zone centre (entrance/exit keys) with parts parented to it. */
function prop(R, sc, a, b, assets) {
  const th = R.th;
  const [zx0, zy0, zx1, zy1] = th.zone;
  const cx = (zx0 + zx1) / 2, cy = (zy0 + zy1) / 2;
  const zw = zx1 - zx0;
  const tilt = th.three ? [12, -14, 0] : [0, 0, th.name === 'print-myths' ? -5 : 0];
  const entry = th.name === 'print-myths' ? { from: [cx, cy + 140], rot: [0, 0, -9] } : th.name === 'neon-hud' ? { from: [cx, cy], rot: [0, 0, 0] } : { from: [cx, cy + 90], rot: tilt };
  const root = R.add({ id: R.id('card'), name: `${sc.type} card`, type: 'null', start: a, end: b, threeD: !!th.three,
    props: {
      position: K([a, [...entry.from, th.three ? 400 : 0], 'expoOut'], [a + 0.55, [cx, cy, 0]], [Math.max(a + 0.6, b - 0.3), [cx, cy - 20, 0], 'expoIn'], [b, [cx, cy - 60, th.three ? -300 : 0]]),
      rotation: th.three ? K([a, tilt, 'expoOut'], [a + 0.7, [tilt[0] * 0.35, tilt[1] * 0.35, 0], 'easy'], [b, [-tilt[0] * 0.25, tilt[1] * 0.4, 0]]) : K([a, entry.rot, 'backOut'], [a + 0.5, [0, 0, th.name === 'print-myths' ? -1.5 : 0]]),
      scale: th.name === 'neon-hud' ? K([a, [100, 0], 'expoOut'], [a + 0.25, [100, 100]], [b - 0.18, [100, 100], 'expoIn'], [b, [100, 0]]) : K([a, [86, 86], 'backOut'], [a + 0.5, [100, 100]], [b - 0.25, [100, 100], 'expoIn'], [b, [94, 94]]),
      opacity: K([a, 0, 'easyOut'], [a + 0.18, 100], [b - 0.2, 100], [b, 0]),
    } });
  R.cue(a, th.name === 'neon-hud' ? 'glitch' : 'whoosh', { len: 0.45 });
  const kid = (l) => { l.parent = root; l.start = a; l.end = b; if (th.three) l.threeD = true; return R.add({ id: R.id('p'), ...l }); };
  const cardHtml = (inner, w, h, css = '') => `<div style="width:${w}px;height:${h}px;box-sizing:border-box;background:${th.card};color:${th.cardInk};border:${th.border};border-radius:${th.radius}px;box-shadow:${th.shadow};overflow:hidden;font-family:'${th.sans}';${css}">${inner}</div>`;
  const inAt = (t, from = [0, 40], e = 'backOut') => ({ position: undefined, _in: [t, from, e] });
  void inAt;
  /** a part that pops in at t (relative position x,y from the card centre) */
  const part = (name, html, w, h, x, y, t, extra = {}) => kid({ name, type: 'html', html, size: [w, h], ...extra, props: { anchor: [w / 2, h / 2], position: K([t, [x, y + 36], 'backOut'], [t + 0.42, [x, y]]), opacity: K([a, 0], [t, 0, 'easyOut'], [t + 0.16, 100]), scale: K([t, [80, 80], 'backOut'], [t + 0.42, [100, 100]]), blur: K([t, 9, 'expoOut'], [t + 0.28, 0]), ...(extra.props ?? {}) } });
  const span = b - a;
  const W = Math.min(zw, 900);
  const words = (s) => String(s ?? '').replace(/\*([^*]+)\*/g, `<span style="color:${th.accent};font-family:'${th.serif}';font-style:italic;font-weight:400">$1</span>`);
  switch (sc.type) {
    case 'stat': {
      const v = Number(String(sc.value ?? '0').replace(/[^0-9.]/g, '')) || 0;
      part('stat panel', cardHtml('', W, 520), W, 520, 0, 0, a + 0.05);
      kid({ name: 'counter', type: 'text', text: '0', size: [W, 0], count: { from: 0, to: v, start: 0.35, dur: Math.min(1.8, span * 0.5), prefix: sc.prefix ?? '', suffix: sc.suffix ?? '', decimals: String(sc.value).includes('.') ? 1 : 0 },
        style: { fontFamily: `'${th.display}'`, fontSize: '220px', fontWeight: '900', color: th.accent, textAlign: 'center', letterSpacing: '-0.04em', lineHeight: '1', textShadow: th.name === 'neon-hud' ? `0 0 40px ${th.accent}` : 'none' },
        props: { anchor: [W / 2, 110], position: [0, -60], scale: K([a + 0.3, [70, 70], 'backOut'], [a + 0.8, [100, 100]]) } });
      part('stat label', `<div style="width:${W - 80}px;text-align:center;font:600 40px '${th.sans}';color:${th.cardInk};line-height:1.2">${words(sc.label)}</div>`, W - 80, 110, 0, 130, a + 0.6);
      if (sc.source) part('source', `<div style="width:${W - 80}px;text-align:center;font:500 22px '${th.mono}';color:${th.sub}">source · ${esc(sc.source)}</div>`, W - 80, 36, 0, 215, a + 0.9);
      R.cue(a + 0.35, 'tick', { len: Math.min(1.8, span * 0.5) }); R.cue(a + 0.35 + Math.min(1.8, span * 0.5), 'hit');
      break;
    }
    case 'chat': {
      const msgs = (sc.messages ?? []).slice(0, 5);
      const CH = 150 + msgs.length * 125;
      part('chat window', cardHtml(`<div style="padding:22px 28px;border-bottom:${th.border};font:600 28px '${th.sans}';display:flex;gap:12px;align-items:center"><span style="width:44px;height:44px;border-radius:50%;background:${th.accent}"></span>${esc(sc.title ?? 'WhatsApp')}</div>`, W, CH), W, CH, 0, 0, a + 0.02);
      msgs.forEach((m, i, all) => {
        const me = m.from === 'me';
        const t = a + 0.4 + i * Math.max(0.45, (span - 1) / Math.max(1, all.length));
        const bw = Math.min(620, 120 + String(m.text).length * 15);
        part(`bubble ${i + 1}`, `<div style="max-width:${bw}px;padding:18px 24px;border-radius:24px;${me ? `background:${th.accent};color:#140804;border-bottom-right-radius:6px` : `background:${th.name === 'print-myths' ? '#ece6da' : 'rgba(255,255,255,.08)'};color:${th.cardInk};border-bottom-left-radius:6px`};font:500 30px '${th.sans}';line-height:1.25">${esc(m.text)}</div>`, bw, 60 + Math.ceil(String(m.text).length * 15 / bw) * 38, me ? W / 2 - bw / 2 - 30 : -W / 2 + bw / 2 + 30, -CH / 2 + 160 + i * 125, t);
        R.cue(t, me ? 'pop' : 'chime', { g: 0.6 });
      });
      break;
    }
    case 'search': {
      const q = String(sc.query ?? sc.title ?? '');
      part('search bar', cardHtml(`<div style="display:flex;align-items:center;gap:18px;padding:0 30px;height:100%;font:500 34px '${th.sans}'"><span style="font-size:34px;opacity:.6">⌕</span></div>`, W, 110, 'border-radius:999px'), W, 110, 0, -250, a + 0.02);
      kid({ name: 'typed query', type: 'text', text: q, typeOn: { start: 0.45 - 0, cps: 20 }, start: a, style: { fontFamily: `'${th.sans}'`, fontSize: '34px', fontWeight: '500', color: th.cardInk, whiteSpace: 'nowrap' }, props: { position: [-W / 2 + 100, -272] } });
      R.cue(a + 0.45, 'key', { len: Math.min(2.4, q.length / 20), n: q.length });
      (sc.results ?? []).slice(0, 3).forEach((rs, i) => {
        const t = a + 0.6 + q.length / 20 + i * 0.3;
        part(`result ${i + 1}`, cardHtml(`<div style="padding:22px 28px"><div style="font:600 32px '${th.sans}';color:${th.accent}">${esc(rs.title)}</div><div style="font:400 26px '${th.sans}';opacity:.75;margin-top:8px">${esc(rs.note ?? '')}</div></div>`, W, 150), W, 150, 0, -80 + i * 170, t);
        R.cue(t, 'pop', { g: 0.5 });
      });
      break;
    }
    case 'list': {
      const items = (sc.items ?? []).slice(0, 5);
      if (sc.title) part('list title', `<div style="width:${W}px;font:800 48px '${th.display}';color:${th.name === 'print-myths' ? th.ink : th.ink};letter-spacing:-.01em">${words(sc.title)}</div>`, W, 70, 0, -330, a + 0.05);
      items.forEach((it, i) => {
        const t = a + 0.35 + i * Math.max(0.35, (span - 1.2) / Math.max(1, items.length));
        const mark = sc.mark === 'x' ? `<b style="color:#ff4a3d">✕</b>` : `<b style="color:${th.accent}">✓</b>`;
        part(`item ${i + 1}`, cardHtml(`<div style="display:flex;gap:22px;align-items:center;padding:0 30px;height:100%;font:600 36px '${th.sans}'"><span style="font-size:40px">${mark}</span>${esc(it)}</div>`, W, 120), W, 120, 0, -200 + i * 140, t);
        R.cue(t, sc.mark === 'x' ? 'click' : 'pop', { g: 0.6 });
      });
      break;
    }
    case 'versus': {
      const L = sc.left ?? {}, Rr = sc.right ?? {};
      const cw = (W - 40) / 2;
      part('left', cardHtml(`<div style="padding:30px"><div style="font:700 26px '${th.mono}';color:#ff4a3d;letter-spacing:.12em">${esc(L.title ?? 'MYTH')}</div><div style="font:600 40px '${th.sans}';margin-top:20px;line-height:1.2">${esc(L.text)}</div></div>`, cw, 520), cw, 520, -cw / 2 - 20, 0, a + 0.1, { props: { rotation: K([a + 0.1, [0, 0, -8], 'backOut'], [a + 0.5, [0, 0, -2]]) } });
      part('right', cardHtml(`<div style="padding:30px"><div style="font:700 26px '${th.mono}';color:${th.accent};letter-spacing:.12em">${esc(Rr.title ?? 'SACH')}</div><div style="font:600 40px '${th.sans}';margin-top:20px;line-height:1.2">${esc(Rr.text)}</div></div>`, cw, 520), cw, 520, cw / 2 + 20, 0, a + Math.min(1.4, span * 0.45), { props: { rotation: K([a + Math.min(1.4, span * 0.45), [0, 0, 8], 'backOut'], [a + Math.min(1.4, span * 0.45) + 0.4, [0, 0, 2]]) } });
      part('vs', `<div style="width:110px;height:110px;border-radius:50%;background:${th.accent};color:#140804;display:grid;place-items:center;font:900 40px '${th.display}'">VS</div>`, 110, 110, 0, 0, a + Math.min(1.4, span * 0.45) + 0.15);
      R.cue(a + 0.1, 'whoosh'); R.cue(a + Math.min(1.4, span * 0.45), 'hit');
      break;
    }
    case 'quote': {
      const QH = 170 + Math.ceil(String(sc.text ?? '').length / 26) * 66;
      part('quote', cardHtml(`<div style="padding:50px 54px;font:600 54px '${th.sans}';line-height:1.18;letter-spacing:-.01em">“${words(sc.text)}”<div style="font:500 26px '${th.mono}';color:${th.sub};margin-top:30px">— ${esc(sc.by ?? '')}</div></div>`, W, QH), W, QH, 0, 0, a + 0.05);
      break;
    }
    case 'laptop': case 'phone': {
      /* a live app mockup: the screen plays the flow the line is about (src/mockups.mjs) */
      const wide = sc.type === 'laptop';
      const flow = flowFor(`${sc._say ?? ''} ${(sc.tags ?? []).join(' ')} ${sc.title ?? ''}`);
      const screen = appScreen(/** @type {any} */ (flow), { accent: th.accent, brand: R.o.brand, products: assets.products ?? [], dur: span, wide, lines: (sc.messages ?? []).map((/** @type {any} */ m) => m.text) });
      const dv = device(screen, { wide, accent: th.accent });
      const sc0 = wide ? 0.95 : 0.86;
      kid({ name: wide ? 'browser (live)' : 'phone (live)', type: 'html', html: dv.html, size: [dv.w, dv.h], anim: true,
        props: { anchor: [dv.w / 2, dv.h / 2], position: [wide ? 0 : -150, wide ? 40 : 150, 0], scale: [100 * sc0, 100 * sc0, 100],
          rotation: K([a, [0, wide ? 0 : 38, wide ? 0 : -6], 'expoOut'], [a + 0.9, [0, wide ? -6 : 10, wide ? 0 : -2], 'easy'], [b, [0, wide ? 6 : -6, 0]]),
          blur: K([a, 12, 'expoOut'], [a + 0.35, 0]) } });
      (sc.tags ?? []).slice(0, 2).forEach((/** @type {string} */ tg, i) => {
        const t = a + 0.9 + i * 0.6;
        part(`tag ${i + 1}`, `<div style="display:inline-block;padding:14px 22px;border-radius:999px;background:${th.accent};color:#140804;font:800 28px '${th.sans}';white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,.45)">${esc(tg)}</div>`, 380, 66, wide ? (i ? 240 : -240) : 200, wide ? -dv.h / 2 - 20 + i * (dv.h + 40) : -260 + i * 300, t);
        R.cue(t, 'pop', { g: 0.6 });
      });
      R.cue(a + 0.15, 'swipe', { g: 0.6 });
      if (flow === 'signup') R.cue(a + span * 0.86, 'error', { g: 0.7 });
      if (flow === 'fee') R.cue(a + span * 0.63, 'cash', { g: 0.7 });
      if (flow === 'guest' || flow === 'success') R.cue(a + span * 0.65, 'chime', { g: 0.7 });
      if (flow === 'store') R.cue(a + span * 0.6, 'click', { g: 0.8 });
      if (flow === 'signup') R.cue(a + span * 0.2, 'key', { len: Math.min(2.2, span * 0.55), n: 30 });
      break;
    }
    case 'image': {
      const pic = assets.pictures?.length ? assets.pictures[(assets.p = (assets.p ?? -1) + 1) % assets.pictures.length] : null;
      const clip = pic && assets.clips ? assets.clips[assets.p % assets.pictures.length] : null;
      const fw = th.name === 'cinematic' ? R.o.w : W, fh = th.name === 'cinematic' ? R.o.h : Math.round(W * 1.15);
      const frame = th.name === 'print-myths' ? `border:14px solid #fbf8f2;outline:3px solid #151515;box-shadow:12px 12px 0 #151515` : th.name === 'neon-hud' ? `border:1.5px solid ${th.accent}66;box-shadow:0 0 50px ${th.accent}33` : th.name === 'cinematic' ? '' : `border-radius:${th.radius}px;box-shadow:${th.shadow}`;
      if (th.name === 'cinematic') { // full-bleed, a slow camera on it
        if (clip) R.layers.push({ id: R.id('clip'), name: 'shot', type: 'video', src: `../${clip}`, size: [R.o.w, R.o.h], start: a, end: b + 0.4, props: { position: [0, 0], opacity: K([a, 0], [a + 0.4, 100]) } });
        else if (pic) R.layers.push({ id: R.id('pic'), name: 'shot', type: 'image', src: `../${pic}`, size: [R.o.w, R.o.h], start: a, end: b + 0.4, props: { anchor: [R.o.w / 2, R.o.h / 2], position: [R.o.w / 2, R.o.h / 2], scale: K([a, [104, 104], 'linear'], [b + 0.4, [116, 116]]), opacity: K([a, 0], [a + 0.4, 100]) } });
        break;
      }
      const media = clip ? `<video src="../${esc(clip)}" muted style="width:100%;height:100%;object-fit:cover;display:block"></video>` : pic ? `<img src="../${esc(pic)}" style="width:100%;height:100%;object-fit:cover;display:block">` : '';
      if (clip) {
        kid({ name: 'shot frame', type: 'html', html: `<div style="width:${fw}px;height:${fh}px;box-sizing:border-box;overflow:hidden;${frame}"></div>`, size: [fw, fh], props: { anchor: [fw / 2, fh / 2], position: [0, 0] } });
        kid({ name: 'shot', type: 'video', src: `../${clip}`, size: [fw - 28, fh - 28], props: { anchor: [(fw - 28) / 2, (fh - 28) / 2], position: [0, 0] } });
      } else {
        kid({ name: 'picture', type: 'html', html: `<div style="width:${fw}px;height:${fh}px;box-sizing:border-box;overflow:hidden;${frame}">${media.replace('display:block', `display:block;transform-origin:50% 50%`)}</div>`, size: [fw, fh], props: { anchor: [fw / 2, fh / 2], position: [0, 0], scale: K([a, [100, 100], 'linear'], [b, [107, 107]]) } });
      }
      if (sc.title) part('picture title', `<div style="display:inline-block;padding:16px 26px;background:${th.accent};color:#140804;font:900 44px '${th.display}';letter-spacing:-.01em;border-radius:${Math.min(14, th.radius)}px;white-space:nowrap">${esc(String(sc.title).replace(/\*/g, ''))}</div>`, 600, 80, -fw / 2 + 300, fh / 2 - 30, a + 0.5);
      break;
    }
    default: { // kinetic: the words themselves, big, with a pill
      const ws = Array.isArray(sc.words) ? sc.words : [sc.title ?? ''];
      const big = ws.map((x) => String(x)).join(' ');
      if (sc.pill) part('pill', `<div style="display:inline-block;padding:12px 22px;border-radius:999px;border:2px solid ${th.accent};color:${th.accent};font:700 26px '${th.mono}';letter-spacing:.14em;white-space:nowrap">${esc(sc.pill)}</div>`, 400, 60, -W / 2 + 200, -260, a + 0.05);
      kid({ name: 'kinetic words', type: 'text', text: big.replace(/\*/g, ''), size: [W, 0],
        mark: { words: [...big.matchAll(/\*([^*]+)\*/g)].flatMap((m) => m[1].split(/\s+/)).map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, '')), style: { color: th.accent, fontFamily: `'${th.serif}'`, fontStyle: 'italic', fontWeight: '400' } },
        style: { fontFamily: `'${th.display}'`, fontSize: big.length > 26 ? '88px' : '120px', fontWeight: '900', color: th.name === 'print-myths' ? th.ink : th.ink, lineHeight: '1', letterSpacing: '-0.03em' },
        animator: { by: 'word', start: 0.15, stagger: Math.min(0.22, (span - 0.6) / Math.max(1, big.split(/\s+/).length)), from: { y: 90, opacity: 0, rotX: th.three ? -70 : 0, scale: th.three ? 1 : 1.25, blur: 10 }, dur: 0.42, e: 'expoOut' },
        props: { position: [-W / 2, -150] } });
      for (let i = 0; i < Math.min(4, big.split(/\s+/).length); i++) R.cue(a + 0.15 + i * Math.min(0.22, (span - 0.6) / Math.max(1, big.split(/\s+/).length)), 'pop', { g: 0.4 });
    }
  }
  return root;
}

/* ---------------- transitions ---------------- */
function transition(R, t, i) {
  const th = R.th, { w, h } = R.o;
  if (th.transition === 'wipe') {
    R.add({ id: R.id('wipe'), name: 'ember wipe', type: 'solid', color: th.accent, size: [w * 0.5, h], start: t - 0.3, end: t + 0.32, props: { position: K([t - 0.3, [w + 20, 0], 'expo'], [t + 0.32, [-w * 0.5 - 20, 0]]) } });
    R.cue(t - 0.3, 'wipe');
  } else if (th.transition === 'flip') {
    R.add({ id: R.id('slide'), name: 'paper slide', type: 'solid', color: i % 2 ? '#151515' : '#efe9df', size: [w, h], start: t - 0.25, end: t + 0.05, props: { position: K([t - 0.25, [0, h], 'expoIn'], [t, [0, 0]]) } });
    R.cue(t - 0.25, 'whoosh', { len: 0.3 });
  } else if (th.transition === 'glitch') {
    for (let k = 0; k < 5; k++) R.add({ id: R.id('glitch'), name: 'glitch bar', type: 'solid', color: k % 2 ? th.accent : '#ff2d55', size: [w, 18 + (k * 37) % 70], blend: 'screen', start: t - 0.08 + k * 0.025, end: t + 0.02 + k * 0.025, props: { position: [((k * 97) % 60) - 30, (k * 433) % h] } });
    R.add({ id: R.id('flash'), name: 'flash', type: 'solid', color: '#eaffd0', size: [w, h], start: t - 0.02, end: t + 0.12, props: { position: [0, 0], opacity: K([t - 0.02, 60], [t + 0.12, 0]) } });
    R.cue(t - 0.08, 'glitch');
  } else if (th.transition === 'push') {
    R.add({ id: R.id('streak'), name: 'ember streak', type: 'html', html: `<div style="width:${w}px;height:10px;background:linear-gradient(90deg,transparent,${th.accent},transparent);filter:blur(2px)"></div>`, size: [w, 10], start: t - 0.2, end: t + 0.2, props: { position: K([t - 0.2, [-w, h * 0.45], 'expo'], [t + 0.2, [w, h * 0.45]]) } });
    R.cue(t - 0.2, 'whoosh', { len: 0.4 });
  } else if (th.transition === 'poster') {
    R.add({ id: R.id('flash'), name: 'camera flash', type: 'solid', color: '#ffffff', size: [w, h], start: t - 0.02, end: t + 0.2, props: { position: [0, 0], opacity: K([t - 0.02, 75], [t + 0.2, 0]) } });
    R.cue(t - 0.02, 'camera');
  } else if (th.transition === 'fly') {
    R.cue(t - 0.25, 'whoosh', { len: 0.5 });
  } else {
    R.add({ id: R.id('dip'), name: 'dip', type: 'solid', color: '#000', size: [w, h], start: t - 0.25, end: t + 0.25, props: { position: [0, 0], opacity: K([t - 0.25, 0], [t, 70], [t + 0.25, 0]) } });
    R.cue(t - 0.2, 'whoosh', { len: 0.6, g: 0.6 });
  }
}

/* ---------------- poster-room posters ---------------- */
function posters(R, segs, assets, brand) {
  const th = R.th; if (th.name !== 'poster-room') return;
  const pw = 720, ph = 1060, cx = 540, cy = 1000;
  segs.forEach((g, i) => {
    const pic = assets.pictures?.length ? assets.pictures[i % assets.pictures.length] : null;
    const head = String(g.onScreen ?? g.say.split(/\s+/).sort((x, y) => y.length - x.length)[0] ?? '').replace(/\*/g, '').toUpperCase().slice(0, 22);
    const small = g.say.split(/\s+/).slice(0, 4).join(' ').toLowerCase();
    const poster = R.add({ id: R.id('poster'), name: `poster ${i + 1}`, type: 'html', start: g.t0, end: g.t1 + 0.2, size: [pw, ph],
      html: `<div style="width:${pw}px;height:${ph}px;background:#f4f3f0;box-shadow:0 40px 90px rgba(0,0,0,.55);position:relative;overflow:hidden;font-family:'${th.sans}'">
        <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.035) 1px,transparent 1px);background-size:5px 5px"></div>
        <div style="position:absolute;left:40px;top:36px;font:600 16px '${th.mono}';color:#18162c;opacity:.6">${String(i + 1).padStart(2, '0')} · ${esc(brand.toUpperCase())}</div>
        <div style="position:absolute;right:40px;top:30px;width:120px;height:34px;background:repeating-linear-gradient(90deg,#18162c 0 3px,transparent 3px 5px,#18162c 5px 6px,transparent 6px 10px)"></div>
        ${pic ? `<img src="../${esc(pic)}" style="position:absolute;left:60px;top:250px;width:${pw - 120}px;height:620px;object-fit:cover;filter:saturate(1.05) contrast(1.05)">` : ''}
        <div style="position:absolute;left:0;right:0;top:110px;text-align:center;font:italic 400 40px '${th.serif}';color:#18162c">${esc(small)}</div>
        <div style="position:absolute;left:0;right:0;top:150px;text-align:center;font:900 78px '${th.display}';color:${th.accent};letter-spacing:-.02em">${esc(head)}</div>
        <div style="position:absolute;left:60px;right:60px;bottom:50px;font:400 18px '${th.sans}';color:#18162c;opacity:.65;line-height:1.35">${esc(g.say.slice(0, 160))}</div></div>`,
      props: { anchor: [pw / 2, ph / 2], position: K([g.t0, [cx, cy + 60], 'expoOut'], [g.t0 + 0.5, [cx, cy]]), rotation: K([g.t0, [0, 0, i % 2 ? 4 : -4], 'backOut'], [g.t0 + 0.6, [0, 0, i % 2 ? 0.6 : -0.6]]), scale: K([g.t0, [92, 92], 'expoOut'], [g.t0 + 0.6, [100, 100]], [g.t1, [103, 103]]), opacity: K([g.t0, 0], [g.t0 + 0.15, 100]) } });
    void poster;
  });
}

/* ---------------- kinetic-3d camera ---------------- */
function camera3d(R, segs) {
  const th = R.th; if (!th.three) return;
  const { w, h, dur } = R.o;
  const keys = [[0, [w / 2, h / 2, -1900], 'easy']];
  segs.forEach((g, i) => { keys.push([g.t0 + 0.01, [w / 2 + (i % 2 ? 120 : -120), h / 2 + (i % 3 - 1) * 60, -1900 + (th.name === 'kinetic-3d' ? 40 : 0)], 'easy']); });
  keys.push([dur, [w / 2, h / 2, -1750]]);
  R.add({ id: 'camera', name: 'Camera', type: 'camera', props: { position: K(...keys.sort((a, b) => a[0] - b[0]).filter((x, i, a) => !i || x[0] > a[i - 1][0] + 0.01)), poi: [w / 2, h / 2, 0], zoom: 1900, focus: 1900, aperture: th.name === 'kinetic-3d' ? 3 : 1.2 } });
}

/** The hook: a pattern interrupt in the first second (flash, punch, hit, a riser before the first reveal). */
function hook(R, segs) {
  const th = R.th, { w, h } = R.o;
  R.add({ id: R.id('flash'), name: 'hook flash', type: 'solid', color: th.name === 'print-myths' ? '#151515' : '#ffffff', size: [w, h], start: 0, end: 0.22, props: { position: [0, 0], opacity: K([0, 90], [0.22, 0]) } });
  R.cue(0, 'hit'); R.cue(0.02, 'drop', { g: 0.8 });
  for (const g of segs.slice(1)) if (/reveal|payoff|turn|rehook/i.test(g.kind) && g.t0 > 1.4) R.cue(g.t0 - 1.2, 'riser', { len: 1.2, g: 0.7 });
}

/**
 * Build a reel in a format. Returns the rig file, the page and the typed cues.
 * @param {{ dir: string, format: string, segs: { t0: number, t1: number, say: string, scenes: any[], onScreen?: string, kind: string }[],
 *   words: { w: string, t0: number, t1: number }[], length: number, brand?: string, mascot?: string | null,
 *   pictures?: string[], clips?: (string | null)[], screens?: string[], site?: string,
 *   heavy?: { objects: Record<string, { src: string, w: number, h: number }>, objDir: string, plates: any[], broll?: string[] } }} o
 */
export function buildFormat(o) {
  const th = o.heavy ? { ...(THEMES[o.format] ?? THEMES['presenter-ui']), three: true } : (THEMES[o.format] ?? THEMES['presenter-ui']);
  const w = 1080, h = 1920, dur = r3(o.length);
  const R = new Reel(th, { w, h, dur, dir: o.dir, brand: o.brand ?? 'Shotlin', voice: /** @type {any} */ (o).voice });
  const assets = { pictures: o.pictures ?? [], clips: o.clips ?? [], screens: o.screens ?? [], site: o.site,
    products: o.heavy ? Object.entries(o.heavy.objects).filter(([k]) => /milk|bread|egg|rice|tea|oil|fruit|bag|gift|box|parcel|shoe|shirt|book/.test(k)).map(([k, v]) => ({ name: k[0].toUpperCase() + k.slice(1), src: `../${o.heavy?.objDir}/${v.src}` })) : [] };
  /* bottom to top: background, chrome, posters, props, mascot, captions, transitions, hook */
  chrome(R, o.segs, o.brand ?? 'Shotlin');
  posters(R, o.segs, assets, o.brand ?? 'Shotlin');
  if (o.heavy) heavy(R, o.segs, o.words, o.heavy); // the world and its camera first: the effects move that camera
  const allLines = o.segs.map((x) => x.onScreen || x.say).filter(Boolean);
  const eUsed = new Map(); let eIdx = 0; /** @type {string | null} */ let ePrev = null;
  for (const g of o.segs) {
    const scenes = (g.scenes ?? []).length ? g.scenes : [{ type: 'kinetic', words: [g.onScreen ?? g.say.split(/\s+/).slice(0, 5).join(' ')] }];
    if (th.name === 'poster-room') continue; // the posters are the scenes
    if (o.heavy) { // the effects director: one coded motion effect per line (two for a long line)
      const n2 = (g.t1 - g.t0) > 5.5 ? 2 : 1, sp = (g.t1 - g.t0) / n2;
      for (let i = 0; i < n2; i++) {
        const sc = scenes[Math.min(i, scenes.length - 1)];
        const fx = directEffect(g, sc, eIdx, eUsed, ePrev); ePrev = fx; eIdx++;
        const label = String(sc?.title ?? g.onScreen ?? (Array.isArray(sc?.words) ? sc.words.join(' ') : '') ?? '').replace(/\*/g, '').trim() || g.say.split(/\s+/).slice(0, 4).join(' ');
        const ctx = { say: g.say, label, scene: sc, marks: accentWords(g), lines: allLines, tags: sc?.tags ?? [], chat: (sc?.messages ?? []).map((/** @type {any} */ m) => m.text), products: assets.products, objects: o.heavy.objects, objDir: o.heavy.objDir, spoken: o.words };
        /** @type {any} */ (EFFECTS)[fx](R, r3(g.t0 + i * sp), r3(g.t0 + (i + 1) * sp), ctx);
        R.layers.forEach((/** @type {any} */ l) => { if (!l.fx) l.fx = fx; });
      }
      continue;
    }
    const n = Math.min(2, scenes.length), span = (g.t1 - g.t0) / n;
    for (let i = 0; i < n; i++) prop(R, { ...scenes[i], _say: g.say }, r3(g.t0 + i * span), r3(g.t0 + (i + 1) * span), assets);
  }

  mascotRig(R, o.segs, o.words, o.dir, o.mascot ?? 'souvik3d');
  if (o.heavy?.broll?.length && o.heavy.photoBroll) broll(R, o.segs, o.heavy.broll); // photoreal cutaways only when asked
  captions(R, o.segs, o.words);
  o.segs.slice(1).forEach((g, i) => transition(R, g.t0, i + 1));
  hook(R, o.segs);
  if (!o.heavy) camera3d(R, o.segs);
  /* the builders key in reel time; a rig keys in layer time (After Effects): shift each layer's keys by its start */
  for (const l of R.layers) {
    const s = l.start || 0; if (!s) continue;
    for (const v of Object.values(l.props ?? {})) if (v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.k)) for (const k of v.k) k.t = r3(k.t - s);
  }
  const doc = { name: `${o.format} reel`, w, h, dur, fps: 30, bg: th.bg, css: fontCss(o.dir), layers: R.layers };
  mkdirSync(join(o.dir, 'cards'), { recursive: true });
  const rigFile = join(o.dir, 'cards', 'reel.rig.json');
  writeFileSync(rigFile, JSON.stringify(doc, null, 1));
  writeFileSync(join(o.dir, 'cards', 'reel.html'), rigPage(doc));
  const cues = R.cues.sort((a, b) => a.t - b.t);
  writeFileSync(join(o.dir, 'cards', 'cues.json'), JSON.stringify(cues, null, 1));
  return { rigFile, page: 'cards/reel.html', cues, layers: R.layers.length, format: th.name };
}

/* ---------------- music: real CC0 tracks from OpenFilm's library, matched to the format, ducked under the voice ---------------- */
const MOOD = {
  'presenter-ui': { groups: ['electronic', 'corporate'], tags: ['tech', 'focused', 'synth', 'drums'] },
  'print-myths': { groups: ['playful', 'upbeat'], tags: ['funk', 'comedy', 'plucked', 'happy'] },
  'neon-hud': { groups: ['electronic', 'tense'], tags: ['action', 'synth', 'drums', 'tech'] },
  'ember-grid': { groups: ['electronic', 'corporate'], tags: ['tech', 'drums', 'focused', 'uplifting'] },
  'poster-room': { groups: ['cinematic', 'lofi'], tags: ['mysterious', 'night', 'dreamy', 'minimal'] },
  'kinetic-3d': { groups: ['tense', 'cinematic'], tags: ['trailer', 'epic', 'action', 'riser'] },
  'cinematic': { groups: ['emotional', 'cinematic'], tags: ['strings', 'wonder', 'documentary', 'epic'] },
};
const LIB = join(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), 'library', 'audio.json');
const usedFile = () => join(process.env.OPSGEN_HOME || join(homedir(), '.opsgen'), 'music-used.json');

/** Pick tracks for a format (not used in the last 20 reels), fetch them, chain to the length, duck under the voice. */
export async function musicFor(format, length, dir, voiceAbs, seed = 0, pin = /** @type {string[] | null} */ (null)) {
  const { execFileSync } = await import('node:child_process');
  const mood = MOOD[format] ?? MOOD['presenter-ui'];
  let items = [];
  try { items = JSON.parse(readFileSync(LIB, 'utf8')).items.filter((i) => i.cat === 'music'); } catch { return null; }
  let used = []; try { used = JSON.parse(readFileSync(usedFile(), 'utf8')); } catch { /* first */ }
  const score = (i) => (mood.groups.includes(i.group) ? 3 : 0) + i.tags.filter((t) => mood.tags.includes(t)).length + (i.durationMs > 50000 ? 1 : 0) + ((i.energy ?? 5) >= 5 ? 1 : 0) - (used.includes(i.id) ? 10 : 0);
  const ranked = items.map((i) => ({ i, s: score(i) })).sort((a, b) => b.s - a.s || ((a.i.id.length * 7 + seed) % 13) - ((b.i.id.length * 7 + seed) % 13));
  const top = pin?.length ? pin.map((id) => items.find((i) => i.id === id)).filter(Boolean) : ranked.slice(0, 8).map((x) => x.i);
  if (!top.length) return null;
  const chain = [];
  let total = 0;
  for (let k = 0; total < length + 8 && k < 8; k++) { const t = top[(pin?.length ? k : seed + k) % top.length]; chain.push(t); total += t.durationMs / 1000 - 2; }
  mkdirSync(join(dir, 'assets', 'music'), { recursive: true });
  const files = [];
  for (const t of chain) {
    const to = join(dir, 'assets', 'music', basename(t.id));
    if (!existsSync(to)) {
      const res = await fetch(`https://openfilm.dev/library/${t.id}`);
      if (!res.ok) continue;
      writeFileSync(to, Buffer.from(await res.arrayBuffer()));
    }
    files.push(to);
  }
  if (!files.length) return null;
  const out = join(dir, 'assets', 'music', 'bed.mp3');
  /* chain with 2 s crossfades, then duck under the voice (sidechain), fade out at the end */
  const inputs = files.flatMap((f) => ['-i', f]);
  let fc = '', last = '[0:a]';
  for (let k = 1; k < files.length; k++) { fc += `${last}[${k}:a]acrossfade=d=2:c1=tri:c2=tri[x${k}];`; last = `[x${k}]`; }
  const vi = files.length;
  fc += `${last}atrim=0:${(length + 0.5).toFixed(2)},afade=t=out:st=${Math.max(0, length - 2.5).toFixed(2)}:d=2.5,volume=0.9[m];[${vi}:a]aformat=channel_layouts=stereo,volume=1.0[v];[m][v]sidechaincompress=threshold=0.035:ratio=7:attack=25:release=350:makeup=1[out]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-i', voiceAbs, '-filter_complex', fc, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', out]);
  used = [...chain.map((t) => t.id), ...used].slice(0, 40);
  writeFileSync(usedFile(), JSON.stringify(used));
  let bedLen = length;
  try { bedLen = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString().trim()) || length; } catch { /* as asked */ }
  return { file: 'assets/music/bed.mp3', len: Math.floor(Math.min(length, bedLen - 0.05) * 1000) / 1000, tracks: chain.map((t) => t.name?.en ?? t.id) };
}

/**
 * The whole reel as a film: the format's rig page as the picture, the voice, every cue as a real sound
 * (src/sfx.mjs), a matched CC0 music bed ducked under the voice. Writes film.html.
 * @param {Parameters<typeof buildFormat>[0] & { voice: string, title?: string, seed?: number, music?: string[] }} o
 */
export async function buildFormatFilm(o) {
  const b = buildFormat(o);
  const { sfxClips } = await import('./sfx.mjs');
  const clips = sfxClips(b.cues, o.dir);
  const music = await musicFor(b.format, o.length, o.dir, join(o.dir, o.voice), o.seed ?? 0, o.music ?? null).catch(() => null);
  /* sounds on three tracks so they may overlap */
  const tracks = [[], [], []], free = [0, 0, 0];
  clips.forEach((c, i) => { const k = free.findIndex((f) => f <= c.at); if (k < 0) return; free[k] = c.at + c.len; tracks[k].push(`  <audio id="sfx-${i + 1}" src="${c.src}#t=${c.from ?? 0},${r3((c.from ?? 0) + c.len)}" at="${c.at}" volume="${c.volume}"></audio>`); });
  const L = r3(o.length);
  const film = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080, height=1920">
<title>${esc(o.title ?? 'Reel')}</title>
<!-- Built by OpsGen formats (src/formats.mjs) · format ${b.format} · the picture is one rig (cards/reel.rig.json: open it with \`opsgen rig edit\`) -->
</head>
<body>
<section data-track="picture">
  <iframe id="reel" src="${b.page}#t=0,${L}" at="0"></iframe>
</section>
<section data-track="voice">
  <audio id="voice" src="${esc(o.voice)}" at="0"></audio>
</section>
${tracks.map((t, i) => (t.length ? `<section data-track="sfx-${i + 1}">\n${t.join('\n')}\n</section>\n` : '')).join('')}${music ? `<section data-track="music">\n  <audio id="music" src="${music.file}#t=0,${music.len}" at="0" volume="0.32"></audio>\n</section>\n` : ''}</body>
</html>
`;
  writeFileSync(join(o.dir, 'film.html'), film);
  return { ...b, sfx: clips.length, music: music?.tracks ?? [] };
}


/** The voice's loudness per 1/15 s (dB), with thresholds for a closed / mid / open mouth. @param {string} file */
function voiceEnvelope(file) {
  try {
    const { execFileSync } = require_cp();
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 256 << 20 });
    const n = Math.floor(raw.length / 2), hop = Math.round(8000 / 15);
    const db = [];
    for (let i = 0; i + hop <= n; i += hop) { let s = 0; for (let k = i; k < i + hop; k++) { const v = raw.readInt16LE(k * 2) / 32768; s += v * v; } db.push(10 * Math.log10(s / hop + 1e-9)); }
    const speech = db.filter((x) => x > -50).sort((a, b) => a - b);
    const q = (/** @type {number} */ p) => speech[Math.floor(p * (speech.length - 1))] ?? -30;
    return { at: (/** @type {number} */ t) => db[Math.max(0, Math.min(db.length - 1, Math.round(t * 15)))] ?? -90, lo: q(0.25), hi: q(0.62) };
  } catch { return null; }
}
