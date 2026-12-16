// @ts-check
/**
 * The heavy edit layer for a look (src/formats.mjs): a living background and a new asset every ~2.4 s.
 *
 *   background   generated plates in deep 3D (crossfading per section, parallax under a moving camera, depth blur),
 *                drifting ember orbs, a 3D grid floor rolling towards the camera, dust in depth, light sweeps,
 *                a giant outlined keyword behind everything, grain and vignette
 *   camera       a two-node camera that sways, dollies and punches in on every new line (only 3D layers move,
 *                so captions, cards and the mascot stay put while the world swims behind them)
 *   asset beats  every ~2.4 s, chosen from the words being said: a hero object flying in on a curved 3D path
 *                (Pinterest rf-06 "hero 3D object"), an orbit of three objects round the mascot passing in front of
 *                and behind it (depth sorted), a burst of coins / notes / receipts with spin and gravity (rf-02 money
 *                rain), corner icons in depth blur (rf-07 silver icons), and a keyword with its object beside it
 *
 * Objects: cut-outs from ChatGPT / Higgsfield sheets (rig/cut_sheet.py) in <project>/assets/gen/heavy/objects.json.
 */
const r3 = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const K = (/** @type {[number, any, any?][]} */ ...ks) => ({ k: ks.map(([t, v, e]) => ({ t: r3(t), v, ...(e ? { e } : {}) })) });
const rnd = (/** @type {number} */ i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** which object a word calls for (Hinglish and English) */
const WORDS = /** @type {[RegExp, string[]][]} */ ([
  [/cart|checkout|khareed|kharid|shop/i, ['cart', 'bag']],
  [/password|login|lock|deewar|wall/i, ['password', 'padlock', 'brick']],
  [/account|profile|signup|sign/i, ['account', 'padlock']],
  [/deliver|shipping|truck|courier/i, ['truck']],
  [/₹|rupee|rupay|paisa|price|charge|cost|total|fee|kharcha|\d{2,}/i, ['coins', 'notes', 'receipt']],
  [/phone|mobile|app/i, ['phone']],
  [/card|payment|pay/i, ['card']],
  [/receipt|bill|invoice/i, ['receipt']],
  [/galat|wrong|surprise|warning|problem|atke/i, ['warning', 'xbutton']],
  [/ads?\b|traffic|marketing|promot/i, ['megaphone']],
  [/exam|test|sawal/i, ['exam']],
  [/doodh|milk/i, ['milk']], [/bread/i, ['bread']],
  [/raat|time|der|late|wait|jaldi/i, ['clock', 'hourglass']],
  [/search|dekho|dhundh|find|google/i, ['magnifier']],
  [/fix|sahi|done|solve|guest|saaf|clear/i, ['check']],
  [/no\b|nahi|band|mat\b|stop/i, ['xbutton']],
  [/customer|gussa|bhaga|angry|chhod/i, ['angry', 'account']],
  [/order|gift|offer/i, ['bag', 'gift']],
  [/address|location|map|ghar/i, ['pin']],
  [/click|button|tap/i, ['cursor']],
  [/website|online|store|laptop/i, ['laptop']],
]);
const BURSTY = new Set(['coins', 'notes', 'receipt', 'xbutton', 'check', 'cursor']);

/** @param {string} text @param {Record<string, any>} objects @param {number} k */
const recent = /** @type {string[]} */ ([]);
function objectFor(text, objects, k) {
  const names = Object.keys(objects);
  const fresh = (/** @type {string[]} */ xs) => xs.filter((x) => names.includes(x) && !recent.includes(x));
  let pick = null;
  const low = text.toLowerCase();
  /* the object's own trigger words (from the asset plan) first */
  const own = names.filter((n) => !recent.includes(n) && (objects[n].words ?? []).some((/** @type {string} */ w) => w && low.includes(String(w).toLowerCase())));
  if (own.length) pick = own[k % own.length];
  if (!pick) for (const [re, want] of WORDS) if (re.test(text)) { const hit = fresh(want); if (hit.length) { pick = hit[k % hit.length]; break; } }
  if (!pick) { const rest = fresh(names); pick = rest.length ? rest[(k * 7) % rest.length] : names[k % names.length]; }
  recent.push(pick); if (recent.length > 5) recent.shift(); // no object twice within five beats
  return pick;
}

/**
 * @param {any} R the Reel builder (formats.mjs) @param {{ t0: number, t1: number, say: string, onScreen?: string, kind: string }[]} segs
 * @param {{ w: string, t0: number, t1: number }[]} words
 * @param {{ objects: Record<string, { src: string, w: number, h: number }>, objDir: string, plates: (string | { src: string, len: number })[] }} A
 */
export function heavy(R, segs, words, A) {
  const th = R.th, { w, h, dur } = R.o;
  const objects = A.objects ?? {};
  const has = Object.keys(objects).length > 0;
  const src = (/** @type {string} */ n) => `../${A.objDir}/${objects[n].src}`;
  const FAR = 1500, ZOOM = 1900;
  /* the heavy layer adds no sounds of its own unless asked: the look's own cues are the mix the user approved */
  const cue = A.sfx ? (/** @type {any[]} */ ...x) => R.cue(...x) : () => {};

  /* ---- the camera: sway, dolly, a punch on every line ---- */
  const camKeys = [[0, [w / 2 - 40, h / 2, -ZOOM - 160], 'easy']];
  segs.forEach((g, i) => {
    const x = w / 2 + (i % 2 ? 70 : -70), y = h / 2 + ((i % 3) - 1) * 40;
    camKeys.push([g.t0 + 0.02, [x, y, -ZOOM + 40], 'expoOut'], [Math.min(g.t1 - 0.05, g.t0 + 0.6), [x * 0.98 + w / 2 * 0.02, y, -ZOOM - 20], 'easy']);
  });
  camKeys.push([dur, [w / 2, h / 2, -ZOOM - 120]]);
  const ck = camKeys.sort((a, b) => a[0] - b[0]).filter((x, i, a) => !i || x[0] > a[i - 1][0] + 0.02);
  R.layers.push({ id: 'camera', name: 'Camera', type: 'camera', props: { position: K(...ck), poi: [w / 2, h / 2, 0], zoom: ZOOM, focus: ZOOM, aperture: 0.9 } });

  /* ---- background, bottom to top (pushed to the end of the list = bottom) ---- */
  /** @type {any[]} */
  const bg = []; // bottom to top
  const bottom = (/** @type {any} */ l) => { bg.push({ id: R.id('bg'), ...l }); };
  // plates in deep 3D, one per section (~14 s), crossfading
  const plates = A.plates ?? [];
  if (plates.length) {
    const per = Math.max(10, dur / Math.max(1, Math.ceil(dur / 14)));
    const pw = w * 2.1, ph = h * 2.1;
    for (let t = 0, k = 0; t < dur; t += per, k++) {
      const a = Math.max(0, t - 0.8), b = Math.min(dur, t + per + 0.8);
      const pl = /** @type {any} */ (plates[k % plates.length]);
      const file = typeof pl === 'string' ? pl : pl.src, clipLen = typeof pl === 'string' ? 0 : pl.len || 0;
      const isClip = /\.(mp4|webm|mov)$/i.test(file);
      bottom({ name: `plate ${k + 1}`, type: isClip ? 'video' : 'image', src: `../${file}`, size: [pw, ph], fit: 'cover', threeD: true, start: a, end: b,
        ...(isClip && clipLen ? { speed: r3(Math.max(0.25, Math.min(1, (clipLen - 0.1) / (b - a)))) } : {}),
        filter: 'brightness(.62) saturate(1.15) contrast(1.05)',
        props: { anchor: [pw / 2, ph / 2], position: K([a, [w / 2 + (k % 2 ? 80 : -80), h / 2, FAR], 'linear'], [b, [w / 2 + (k % 2 ? -80 : 80), h / 2 - 60, FAR - 260]]),
          opacity: K([a, 0, 'easy'], [a + 0.8, 100], [b - 0.8, 100, 'easy'], [b, 0]) } });
    }
  }
  // the 3D grid floor rolling towards the camera
  bottom({ name: 'grid floor', type: 'html', threeD: true, size: [3000, 3000],
    html: `<div style="width:3000px;height:3000px;background-image:linear-gradient(${th.accent}33 2px,transparent 2px),linear-gradient(90deg,${th.accent}33 2px,transparent 2px);background-size:120px 120px;-webkit-mask-image:radial-gradient(closest-side,#000 30%,transparent 100%);mask-image:radial-gradient(closest-side,#000 30%,transparent 100%)"></div>`,
    props: { anchor: [1500, 1500], rotation: [80, 0, 0], position: { k: [{ t: 0, v: [w / 2, h + 260, 700], e: 'linear' }, { t: 2, v: [w / 2, h + 260, 580] }], loop: 'cycle' }, opacity: 70 } });
  // ember orbs drifting (2D, blurred)
  for (let i = 0; i < 5; i++) {
    const s = 380 + rnd(i) * 420;
    bottom({ name: 'orb', type: 'html', size: [s, s], blend: 'screen', html: `<div style="width:${s}px;height:${s}px;border-radius:50%;background:radial-gradient(closest-side,${i % 3 === 2 ? th.accent2 : th.accent}55,transparent)"></div>`,
      props: { anchor: [s / 2, s / 2], position: { k: [{ t: 0, v: [rnd(i + 3) * w, rnd(i + 7) * h], e: 'easy' }, { t: 9 + i * 2, v: [rnd(i + 11) * w, rnd(i + 13) * h], e: 'easy' }, { t: 18 + i * 4, v: [rnd(i + 3) * w, rnd(i + 7) * h] }], loop: 'cycle' }, opacity: 70 } });
  }
  // dust in depth
  for (let i = 0; i < 46; i++) {
    const s = 3 + Math.round(rnd(i + 40) * 6);
    bottom({ name: 'dust', type: 'html', threeD: true, size: [s, s], html: `<div style="width:${s}px;height:${s}px;border-radius:50%;background:${i % 6 ? '#ffe3cc' : th.accent};box-shadow:0 0 ${s * 2}px ${th.accent}"></div>`,
      props: { position: { k: [{ t: 0, v: [rnd(i) * w * 1.6 - w * 0.3, rnd(i + 1) * h * 1.3 - h * 0.15, rnd(i + 2) * 2400 - 500], e: 'linear' }, { t: 12 + rnd(i) * 8, v: [rnd(i) * w * 1.6 - w * 0.3 + 60, rnd(i + 1) * h * 1.3 - h * 0.15 - 240, rnd(i + 2) * 2400 - 500] }], loop: 'pingpong' }, opacity: 40 + Math.round(rnd(i + 9) * 50) } });
  }
  // the giant outlined keyword behind everything, one per line
  segs.forEach((g, i) => {
    const word = String(g.onScreen ?? g.say).replace(/\*/g, '').split(/\s+/).sort((a, b) => b.length - a.length)[0]?.toUpperCase().slice(0, 12) ?? '';
    if (!word) return;
    bottom({ name: 'giant word', type: 'text', threeD: true, text: word, start: g.t0, end: g.t1,
      style: { fontFamily: `'${th.display}'`, fontSize: '420px', fontWeight: '900', color: 'transparent', webkitTextStroke: `3px ${th.accent}55`, letterSpacing: '-0.04em', whiteSpace: 'nowrap' },
      props: { position: K([g.t0, [-200 - word.length * 40, 700, 900], 'linear'], [g.t1, [-60 - word.length * 40, 680, 760]]), opacity: K([g.t0, 0, 'easy'], [g.t0 + 0.4, 100], [g.t1 - 0.3, 100], [g.t1, 0]) } });
  });
  // light sweeps
  for (let t = 3; t < dur; t += 8.5) bottom({ name: 'light sweep', type: 'html', size: [420, h * 1.6], blend: 'screen', start: t, end: t + 1.4,
    html: `<div style="width:420px;height:${h * 1.6}px;background:linear-gradient(90deg,transparent,rgba(255,170,120,.16),transparent);filter:blur(30px)"></div>`,
    props: { anchor: [210, h * 0.8], rotation: 18, position: K([t, [-400, h / 2], 'easy'], [t + 1.4, [w + 400, h / 2]]) } });

  bottom({ name: 'vignette', type: 'html', size: [w, h], html: `<div style="width:${w}px;height:${h}px;background:radial-gradient(75% 60% at 50% 45%,transparent 50%,rgba(0,0,0,.78))"></div>`, props: { position: [0, 0] } });
  R.layers.push(...bg.reverse()); // the list is top first
  if (!has) return;

  /* ---- asset beats (flying objects): off unless asked; the effects director puts objects inside scenes instead ---- */
  if (!A.beats) return;
  const beats = [];
  for (const g of segs) {
    const n = Math.max(1, Math.round((g.t1 - g.t0) / 2.0));
    for (let k = 0; k < n; k++) beats.push({ g, a: r3(g.t0 + (g.t1 - g.t0) * k / n), b: r3(g.t0 + (g.t1 - g.t0) * (k + 1) / n) });
  }
  const KINDS = ['hero', 'burst', 'orbit', 'hero', 'corner', 'hero', 'burst', 'word'];
  beats.forEach((bt, i) => {
    const said = words.filter((x) => x.t0 >= bt.a - 0.1 && x.t0 < bt.b).map((x) => x.w).join(' ') || bt.g.say;
    const name = objectFor(said, objects, i);
    let kind = KINDS[i % KINDS.length];
    if (kind === 'burst' && !BURSTY.has(name)) kind = 'hero';
    const o = objects[name], asp = o.h / o.w;
    const a = bt.a, b = Math.min(dur, bt.b + 0.15);
    const left = i % 2 === 0;
    if (kind === 'hero') {
      const W0 = left ? 400 : 250, H0 = W0 * asp; // free zones only: lower left beside the mascot, the top right corner
      const land = left ? [250, 1400, -200] : [880, 220, -60];
      const from = left ? [-400, 1700, 300] : [1500, 120, 400];
      R.add({ id: R.id('obj'), name: `${name} (hero)`, type: 'image', src: src(name), fit: 'contain', size: [W0, H0], threeD: true, start: a, end: b,
        style: { filter: `drop-shadow(0 30px 40px rgba(0,0,0,.55)) drop-shadow(0 0 30px ${th.accent}44)` },
        props: { anchor: [W0 / 2, H0 / 2],
          position: { k: [{ t: a, v: from, e: 'expoOut', to: [left ? 200 : -200, -300, 0] }, { t: a + 0.7, v: land, ti: [left ? -120 : 120, 60, 0], e: 'easy' }, { t: Math.max(a + 0.75, b - 0.35), v: [land[0], land[1] - 30, land[2]], e: 'expoIn' }, { t: b, v: [land[0] + (left ? -700 : 700), land[1] - 200, land[2] - 200] }] },
          rotation: K([a, [0, left ? -160 : 160, left ? -25 : 25], 'expoOut'], [a + 0.8, [8, left ? 14 : -14, left ? -6 : 6], 'easy'], [b, [-4, left ? -10 : 10, left ? 4 : -4]]),
          scale: K([a, [60, 60, 60], 'backOut'], [a + 0.6, [100, 100, 100]]) },
        osc: [{ prop: 'position', axis: 1, amp: 10, freq: 0.6, phase: rnd(i) }] });
      cue(a, 'whoosh', { len: 0.5, g: 0.8 }); cue(a + 0.62, 'pop', { g: 0.55 });
    } else if (kind === 'burst') {
      const c = left ? [280, 1420] : [880, 230];
      for (let k = 0; k < 7; k++) {
        const W0 = 150 + rnd(i * 9 + k) * 90, H0 = W0 * asp;
        const ang = (rnd(i * 7 + k) - 0.5) * Math.PI * 1.4 - Math.PI / 2, sp = 320 + rnd(k + i) * 380;
        const end = [c[0] + Math.cos(ang) * sp, c[1] + Math.sin(ang) * sp + 520, -100 + rnd(k) * -500];
        R.add({ id: R.id('obj'), name: `${name} (burst)`, type: 'image', src: src(name), fit: 'contain', size: [W0, H0], threeD: true, start: a + k * 0.04, end: b,
          style: { filter: 'drop-shadow(0 18px 24px rgba(0,0,0,.5))' },
          props: { anchor: [W0 / 2, H0 / 2],
            position: { k: [{ t: a + k * 0.04, v: [c[0], c[1], 0], e: 'expoOut', to: [Math.cos(ang) * sp * 0.6, Math.sin(ang) * sp * 0.6 - 300, 0] }, { t: b, v: end, ti: [0, -260, 0] }] },
            rotation: K([a, [rnd(k) * 60, rnd(k + 1) * 180, rnd(k + 2) * 90], 'linear'], [b, [rnd(k) * 200, rnd(k + 1) * 540 + 180, rnd(k + 2) * 260]]),
            scale: K([a + k * 0.04, [20, 20, 20], 'backOut'], [a + k * 0.04 + 0.35, [100, 100, 100]]), opacity: K([b - 0.35, 100], [b, 0]) } });
      }
      cue(a, /coins|notes/.test(name) ? 'cash' : 'pop', { g: 0.9 }); cue(a + 0.05, 'whoosh', { len: 0.4, g: 0.5 });
    } else if (kind === 'orbit') {
      const piv = R.add({ id: R.id('orbit'), name: 'orbit null', type: 'null', threeD: true, start: a, end: b,
        props: { position: [th.mascot ? th.mascot.x - 40 : w / 2, th.mascot ? th.mascot.y - th.mascot.h * 0.55 : h / 2, 0], rotation: K([a, [-12, 0, 0], 'linear'], [b, [-12, 260, 0]]), scale: K([a, [10, 10, 10], 'backOut'], [a + 0.5, [100, 100, 100]], [b - 0.25, [100, 100, 100], 'expoIn'], [b, [10, 10, 10]]) } });
      const names = [name, ...Object.keys(objects).filter((x) => x !== name)].slice(0, 3);
      names.forEach((nm, k) => {
        const oo = objects[nm], W0 = 200, H0 = W0 * oo.h / oo.w, ang = k * Math.PI * 2 / 3;
        R.add({ id: R.id('obj'), name: `${nm} (orbit)`, type: 'image', src: src(nm), fit: 'contain', size: [W0, H0], threeD: true, parent: piv, start: a, end: b,
          style: { filter: 'drop-shadow(0 16px 20px rgba(0,0,0,.5))' },
          props: { anchor: [W0 / 2, H0 / 2], position: [Math.cos(ang) * 430, Math.sin(k * 2.1) * 60, Math.sin(ang) * 430], rotation: K([a, [0, -k * 120, 0], 'linear'], [b, [0, -k * 120 - 260, 0]]) } });
      });
      cue(a, 'whoosh', { len: 0.6, g: 0.6 }); cue(a + 0.3, 'swipe', { g: 0.5 });
    } else if (kind === 'corner') {
      [[150, 1250, -350], [930, 210, -250]].forEach((p, k) => {
        const nm = k ? objectFor(bt.g.say, objects, i + 3) : name;
        const oo = objects[nm], W0 = 210, H0 = W0 * oo.h / oo.w;
        R.add({ id: R.id('obj'), name: `${nm} (corner)`, type: 'image', src: src(nm), fit: 'contain', size: [W0, H0], threeD: true, start: a + k * 0.15, end: b,
          style: { filter: 'drop-shadow(0 16px 22px rgba(0,0,0,.5))' },
          props: { anchor: [W0 / 2, H0 / 2], position: K([a + k * 0.15, [p[0], p[1] + 120, p[2] - 300], 'backOut'], [a + k * 0.15 + 0.5, p]), rotation: K([a, [0, 0, k ? 18 : -18], 'easy'], [b, [10, k ? 30 : -30, k ? 4 : -4]]), opacity: K([a + k * 0.15, 0], [a + k * 0.15 + 0.2, 100], [b - 0.25, 100], [b, 0]) },
          osc: [{ prop: 'position', axis: 1, amp: 12, freq: 0.5, phase: k * 0.4 }] });
        cue(a + k * 0.15, 'pop', { g: 0.5 });
      });
    } else { // word: a keyword with its object cutting into it
      const kw = said.split(/\s+/).sort((x, y) => y.length - x.length)[0]?.replace(/[^\p{L}\p{N}₹%]/gu, '').toUpperCase() ?? '';
      if (!kw) return;
      const y = 1150;
      R.add({ id: R.id('kw'), name: 'keyword', type: 'text', threeD: true, text: kw, start: a, end: b,
        style: { fontFamily: `'${th.display}'`, fontSize: '118px', fontWeight: '900', color: th.ink, letterSpacing: '-0.04em', whiteSpace: 'nowrap', textShadow: `0 10px 40px rgba(0,0,0,.6)` },
        animator: { by: 'char', from: { y: 120, opacity: 0, rotX: -90, blur: 12 }, stagger: 0.03, dur: 0.45, start: 0 },
        props: { position: K([a, [60, y, -150], 'easy'], [b, [40, y - 20, -220]]), opacity: K([b - 0.25, 100], [b, 0]) } });
      const W0 = 260, H0 = W0 * asp;
      R.add({ id: R.id('obj'), name: `${name} (in word)`, type: 'image', src: src(name), fit: 'contain', size: [W0, H0], threeD: true, start: a + 0.25, end: b,
        style: { filter: 'drop-shadow(0 20px 30px rgba(0,0,0,.6))' },
        props: { anchor: [W0 / 2, H0 / 2], position: K([a + 0.25, [140 + kw.length * 82, y - 320, -400], 'backOut'], [a + 0.8, [120 + kw.length * 82, y + 70, -300]]), rotation: K([a + 0.25, [0, 90, -30], 'backOut'], [a + 0.9, [0, -12, 10]], [b, [0, 12, -4]]), opacity: K([b - 0.25, 100], [b, 0]) } });
      cue(a, 'hit', { g: 0.5 }); cue(a + 0.3, 'pop', { g: 0.5 });
    }
  });
}

/**
 * Full-screen B-roll cutaways (a director's inserts): at the story's turns, reveals and stories, and at least every
 * ~15 s, a cinematic picture or clip takes the whole frame for ~2 s — whip in, a slow 3D push, a flash out — above
 * the cards and the mascot, under the captions. @param {any} R @param {any[]} segs @param {string[]} shots project paths
 */
export function broll(R, segs, shots) {
  if (!shots?.length) return;
  const { w, h, dur } = R.o;
  let last = -99, k = 0;
  for (const g of segs) {
    const want = /turn|reveal|rehook|story|payoff/i.test(g.kind) || g.t0 - last > 15;
    if (!want || g.t0 < 2.5 || g.t0 - last < 10 || g.t1 - g.t0 < 2.2) continue;
    const a = r3(g.t0 + 0.05), b = r3(Math.min(g.t1 - 0.1, a + 2.3));
    const file = shots[k++ % shots.length];
    const isClip = /\.(mp4|webm)$/i.test(file);
    R.add({ id: R.id('broll'), name: 'B-roll', type: isClip ? 'video' : 'image', src: `../${file}`, fit: 'cover', size: [w, h], start: a, end: b,
      filter: 'contrast(1.08) saturate(1.1)',
      props: { anchor: [w / 2, h / 2], position: K([a, [w / 2 + (k % 2 ? 120 : -120), h / 2], 'expoOut'], [a + 0.35, [w / 2, h / 2]]),
        scale: K([a, [128, 128], 'expoOut'], [a + 0.35, [108, 108], 'linear'], [b, [100, 100]]), rotation: K([a, k % 2 ? 4 : -4, 'expoOut'], [a + 0.4, 0]),
        blur: K([a, 22, 'expoOut'], [a + 0.3, 0], [b - 0.12, 0, 'easyIn'], [b, 14]), opacity: K([a, 0], [a + 0.08, 100], [b - 0.1, 100], [b, 0]) } });
    R.add({ id: R.id('grad'), name: 'B-roll shade', type: 'html', size: [w, h], start: a, end: b, html: `<div style="width:${w}px;height:${h}px;background:linear-gradient(180deg,rgba(0,0,0,.55),transparent 30%,transparent 62%,rgba(0,0,0,.6))"></div>`, props: { position: [0, 0], opacity: K([a, 0], [a + 0.1, 100], [b - 0.1, 100], [b, 0]) } });
    R.add({ id: R.id('flash'), name: 'out flash', type: 'solid', color: '#fff4ea', size: [w, h], start: b - 0.04, end: b + 0.14, props: { position: [0, 0], opacity: K([b - 0.04, 70], [b + 0.14, 0]) } });
    R.cue(a, 'whoosh', { len: 0.4, g: 0.7 });
    last = a;
  }
  void dur;
}
