/*
 * OpsGen Rig — an After-Effects-style scene graph that renders a film page as a pure function of time.
 *
 *   layers (null, image, video, text, shape, solid, html, camera) with parent → child hierarchy,
 *   anchor / position / scale / rotation (x, y, z) / opacity / blur, 2D and 3D layers,
 *   keyframes with temporal easing (cubic bezier, hold) and spatial bezier motion paths (auto-orient),
 *   a two-node camera (point of interest, zoom, depth of field) that can itself be parented to a null (camera rig),
 *   text animators (per character / word / line: offset, fade, blur, scale, rotation, stagger),
 *   shape trim paths, oscillators (sway, breathe, bob), wiggle, loopOut, motion-tracking attach (points per frame).
 *
 * A rig document is JSON (see rig/README.md). `Rig.mount(el, doc)` builds the DOM once; `rig.at(t)` poses every layer.
 * In a film page: `window.film = { frame: (t) => rig.frame(t) }` (done by `Rig.page(doc)`).
 * No dependencies; deterministic (same t → same picture), so the renderer can seek anywhere.
 */
(function (root) {
  'use strict';

  /* ---------- 4x4 matrices (column vectors, row-major arrays) ---------- */
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(a, b) {
    const o = new Array(16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + a[r * 4 + 3] * b[12 + c];
    }
    return o;
  }
  const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z || 0, 0, 0, 0, 1];
  const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const D = Math.PI / 180;
  const apply = (m, p) => {
    const x = p[0], y = p[1], z = p[2] || 0;
    return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  };
  function invRigid(m) { // inverse of rotation+translation (camera world)
    const r = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]];
    const t = [m[3], m[7], m[11]];
    return [r[0], r[1], r[2], -(r[0] * t[0] + r[1] * t[1] + r[2] * t[2]),
      r[3], r[4], r[5], -(r[3] * t[0] + r[4] * t[1] + r[5] * t[2]),
      r[6], r[7], r[8], -(r[6] * t[0] + r[7] * t[1] + r[8] * t[2]), 0, 0, 0, 1];
  }
  /* CSS matrix3d wants column-major */
  const css = (m) => `matrix3d(${[m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], m[3], m[7], m[11], m[15]].map((v) => +v.toFixed(6)).join(',')})`;

  /* ---------- easing ---------- */
  const EASE = {
    linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], easeIn: [0.42, 0, 1, 1], easeOut: [0, 0, 0.58, 1],
    easy: [0.33, 0, 0.67, 1], easyIn: [0.33, 0, 1, 1], easyOut: [0, 0, 0.67, 1],
    expoOut: [0.16, 1, 0.3, 1], expoIn: [0.7, 0, 0.84, 0], expo: [0.87, 0, 0.13, 1],
    backOut: [0.34, 1.56, 0.64, 1], backIn: [0.36, 0, 0.66, -0.56], back: [0.68, -0.6, 0.32, 1.6],
    snap: [0.9, 0, 0.1, 1], whip: [0.95, 0.05, 0.05, 0.95], soft: [0.45, 0, 0.2, 1],
  };
  function bez(e) {
    const [x1, y1, x2, y2] = Array.isArray(e) ? e : (EASE[e] || EASE.easy);
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t, fy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const d = dx(t); const e2 = fx(t) - x; if (Math.abs(e2) < 1e-6 || !d) break; t -= e2 / d; }
      if (t < 0 || t > 1) { let lo = 0, hi = 1; t = x; for (let i = 0; i < 30; i++) { const v = fx(t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return fy(t);
    };
  }
  const bezCache = new Map();
  const ease = (e, x) => { const k = JSON.stringify(e || 'easy'); let f = bezCache.get(k); if (!f) { f = bez(e); bezCache.set(k, f); } return f(x); };

  /* ---------- deterministic noise (wiggle) ---------- */
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise1(x, seed) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + seed * 57) * (1 - u) + hash(i + 1 + seed * 57) * u) * 2 - 1; }

  /* ---------- property values ---------- */
  const arr = (v) => (Array.isArray(v) ? v : [v]);
  const lerp = (a, b, k) => a + (b - a) * k;
  function cubicPt(p0, c0, c1, p1, u) {
    const v = 1 - u;
    return p0.map((_, i) => v * v * v * p0[i] + 3 * v * v * u * c0[i] + 3 * v * u * u * c1[i] + u * u * u * p1[i]);
  }
  /** a spatial bezier segment sampled by arc length, so motion along a curve keeps the temporal easing */
  const arcCache = new WeakMap();
  function arcPoint(k0, k1, p) {
    const p0 = arr(k0.v), p1 = arr(k1.v);
    const c0 = p0.map((x, i) => x + (arr(k0.to || [])[i] || 0));
    const c1 = p1.map((x, i) => x + (arr(k1.ti || [])[i] || 0));
    let tab = arcCache.get(k0);
    if (!tab) {
      tab = [0]; let prev = p0, len = 0;
      for (let i = 1; i <= 48; i++) { const q = cubicPt(p0, c0, c1, p1, i / 48); len += Math.hypot(...q.map((x, j) => x - prev[j])); tab.push(len); prev = q; }
      arcCache.set(k0, tab);
    }
    const target = p * tab[48];
    let i = 1; while (i < 48 && tab[i] < target) i++;
    const seg = tab[i] - tab[i - 1] || 1;
    const u = (i - 1 + (target - tab[i - 1]) / seg) / 48;
    return { pt: cubicPt(p0, c0, c1, p1, u), u, c0, c1, p0, p1 };
  }
  const isKeyed = (v) => v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.k);
  /** value of a property at time t (seconds, layer time): a constant, or {k:[{t,v,e,hold,to,ti}], loop} */
  function valueAt(prop, t, spatial) {
    if (!isKeyed(prop)) return prop;
    const ks = prop.k;
    if (!ks.length) return 0;
    const first = ks[0].t, last = ks[ks.length - 1].t;
    if (prop.loop && ks.length > 1 && t > last) {
      const span = last - first;
      const n = Math.floor((t - first) / span), r = (t - first) % span;
      t = prop.loop === 'pingpong' && n % 2 ? last - r : first + r;
    }
    if (t <= first) return ks[0].v;
    if (t >= last) return ks[ks.length - 1].v;
    let i = 0; while (i < ks.length - 2 && t >= ks[i + 1].t) i++;
    const a = ks[i], b = ks[i + 1];
    if (a.hold) return a.v;
    const p = ease(a.e || prop.e || 'easy', (t - a.t) / (b.t - a.t || 1));
    if (spatial && (a.to || b.ti)) return arcPoint(a, b, p).pt;
    if (Array.isArray(a.v)) return a.v.map((x, j) => lerp(x, arr(b.v)[j] ?? x, p));
    if (typeof a.v === 'number') return lerp(a.v, b.v, p);
    return p < 1 ? a.v : b.v;
  }
  /** the motion direction at t (auto-orient), degrees */
  function headingAt(prop, t) {
    const a = valueAt(prop, t - 1 / 60, true), b = valueAt(prop, t + 1 / 60, true);
    const dx = arr(b)[0] - arr(a)[0], dy = arr(b)[1] - arr(a)[1];
    return Math.hypot(dx, dy) < 1e-4 ? null : Math.atan2(dy, dx) / D;
  }
  const v3 = (v, d) => { const a = arr(v); return [a[0] ?? d, a[1] ?? (a.length === 1 ? a[0] : d), a[2] ?? (a.length === 1 ? a[0] : d)]; };

  /* ---------- the rig ---------- */
  const DEF = { anchor: [0, 0, 0], position: [0, 0, 0], scale: [100, 100, 100], rotation: [0, 0, 0], opacity: 100, blur: 0 };

  function Rig(stage, doc) {
    this.doc = doc;
    this.stage = stage;
    this.byId = new Map();
    this.els = new Map();
    this.tracks = new Map();
    this.media = [];
    for (const L of doc.layers) this.byId.set(L.id, L);
    stage.style.cssText += `;position:relative;width:${doc.w}px;height:${doc.h}px;overflow:hidden;background:${doc.bg || 'transparent'}`;
    const order = [...doc.layers].reverse(); // the first layer is the top one, like After Effects
    for (const L of order) {
      if (L.type === 'null' || L.type === 'camera') continue;
      const el = this.build(L);
      el.dataset.rigLayer = L.id;
      el.style.position = 'absolute'; el.style.left = '0'; el.style.top = '0'; el.style.transformOrigin = '0 0';
      el.style.backfaceVisibility = L.backface === false ? 'hidden' : 'visible';
      stage.appendChild(el);
      this.els.set(L.id, el);
    }
  }

  Rig.prototype.build = function (L) {
    const st = L.style || {};
    let el;
    const size = L.size || [0, 0];
    if (L.type === 'image') {
      el = document.createElement('img'); el.src = L.src || (L.frames && L.frames[0] && L.frames[0].src) || ''; el.draggable = false;
      for (const f of L.frames || []) { const pre = new Image(); pre.src = f.src; }
      el.style.width = size[0] + 'px'; el.style.height = size[1] + 'px'; el.style.objectFit = L.fit || 'cover';
      this.media.push(el);
    } else if (L.type === 'video') {
      el = document.createElement('video'); el.src = L.src; el.muted = true; el.playsInline = true; el.preload = 'auto';
      el.style.width = size[0] + 'px'; el.style.height = size[1] + 'px'; el.style.objectFit = L.fit || 'cover';
      this.media.push(el);
    } else if (L.type === 'solid') {
      el = document.createElement('div'); el.style.width = size[0] + 'px'; el.style.height = size[1] + 'px'; el.style.background = L.color || '#000';
    } else if (L.type === 'text') {
      el = document.createElement('div');
      el.style.whiteSpace = 'pre'; el.style.lineHeight = '1.05';
      if (size[0]) { el.style.width = size[0] + 'px'; el.style.whiteSpace = 'pre-wrap'; }
      const by = L.animator && L.animator.by;
      const parts = [];
      const text = String(L.text ?? '');
      if (by === 'char') { for (const ch of text) parts.push(ch); }
      else if (by === 'word' || by === 'line') { text.split(by === 'line' ? /(\n)/ : /(\s+)/).forEach((p) => parts.push(p)); }
      else parts.push(text);
      L._units = [];
      for (const p of parts) {
        if (p === '\n') { el.appendChild(document.createElement('br')); continue; }
        const s = document.createElement('span'); s.textContent = p; s.style.display = /^\s+$/.test(p) ? 'inline' : 'inline-block';
        if (L.mark && L.mark.words && L.mark.words.some((w) => p.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, '') === w.toLowerCase())) Object.assign(s.style, L.mark.style || {});
        el.appendChild(s); if (!/^\s+$/.test(p)) L._units.push(s);
      }
    } else if (L.type === 'shape') {
      const ns = 'http://www.w3.org/2000/svg';
      el = document.createElementNS(ns, 'svg');
      el.setAttribute('width', size[0]); el.setAttribute('height', size[1]); el.setAttribute('viewBox', `0 0 ${size[0]} ${size[1]}`);
      el.style.overflow = 'visible';
      const sh = L.shape || {};
      let node;
      if (sh.kind === 'rect') { node = document.createElementNS(ns, 'rect'); node.setAttribute('width', size[0]); node.setAttribute('height', size[1]); node.setAttribute('rx', sh.radius || 0); }
      else if (sh.kind === 'ellipse') { node = document.createElementNS(ns, 'ellipse'); node.setAttribute('cx', size[0] / 2); node.setAttribute('cy', size[1] / 2); node.setAttribute('rx', size[0] / 2); node.setAttribute('ry', size[1] / 2); }
      else { node = document.createElementNS(ns, 'path'); node.setAttribute('d', sh.d || ''); }
      node.setAttribute('fill', sh.fill || 'none');
      if (sh.stroke) { node.setAttribute('stroke', sh.stroke); node.setAttribute('stroke-width', sh.width || 4); node.setAttribute('stroke-linecap', sh.cap || 'round'); node.setAttribute('stroke-linejoin', 'round'); }
      el.appendChild(node); L._node = node;
    } else { // html
      el = document.createElement('div'); el.innerHTML = L.html || '';
      if (size[0]) { el.style.width = size[0] + 'px'; el.style.height = size[1] + 'px'; }
    }
    for (const [k, v] of Object.entries(st)) el.style.setProperty(k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), String(v));
    if (L.blend) el.style.mixBlendMode = L.blend;
    if (L.className) el.setAttribute('class', L.className);
    return el;
  };

  /** a layer's own transform values at comp time t (after keyframes, oscillators, wiggle, tracking) */
  Rig.prototype.props = function (L, t) {
    const lt = t - (L.start || 0);
    const P = L.props || {};
    const val = (name) => (P[name] === undefined ? DEF[name] : valueAt(P[name], lt, name === 'position' || name === 'poi'));
    const out = {
      anchor: v3(val('anchor'), 0), position: v3(val('position'), 0), scale: v3(val('scale'), 100),
      rotation: v3(val('rotation'), 0), opacity: +val('opacity'), blur: +val('blur'),
    };
    if (L.type === 'camera') { out.poi = P.poi === undefined ? null : v3(valueAt(P.poi, lt, true), 0); out.zoom = P.zoom === undefined ? null : +valueAt(P.zoom, lt); out.focus = P.focus === undefined ? null : +valueAt(P.focus, lt); out.aperture = P.aperture === undefined ? 0 : +valueAt(P.aperture, lt); }
    if (!Array.isArray(P.rotation) && typeof P.rotation === 'number') out.rotation = [0, 0, P.rotation];
    if (isKeyed(P.rotation) && typeof P.rotation.k[0].v === 'number') out.rotation = [0, 0, +valueAt(P.rotation, lt)];
    if (L.autoOrient && isKeyed(P.position)) { const h = headingAt(P.position, lt); if (h !== null) out.rotation[2] += h; }
    for (const o of L.osc || []) { // {prop, axis 0|1|2, amp, freq, phase}
      const w = Math.sin((lt * (o.freq || 1) + (o.phase || 0)) * Math.PI * 2) * (o.amp || 0);
      if (o.prop === 'opacity' || o.prop === 'blur') out[o.prop] += w; else out[o.prop][o.axis || 0] += w;
    }
    for (const g of L.wiggle || []) { // {prop, freq, amp, axes}
      const ax = g.axes || [0, 1];
      for (const a of ax) out[g.prop][a] += noise1(lt * (g.freq || 2), (g.seed || 1) * 13 + a * 7) * (g.amp || 10);
    }
    if (L.track && this.tracks.has(L.track.src)) {
      const tr = this.tracks.get(L.track.src);
      const f = Math.max(0, Math.min(tr.points.length - 1, Math.round((t - (L.track.from || 0)) * (tr.fps || 30))));
      const p = tr.points[f];
      if (p) { out.position[0] = p[0] + (L.track.offset?.[0] || 0); out.position[1] = p[1] + (L.track.offset?.[1] || 0); }
    }
    return out;
  };

  /** the layer's local matrix: T(position) · Rz · Ry · Rx · S(scale) · T(−anchor) */
  const local = (p) => mul(T(...p.position), mul(RZ(p.rotation[2] * D), mul(RY(p.rotation[1] * D), mul(RX(p.rotation[0] * D), mul(S(p.scale[0] / 100, p.scale[1] / 100, p.scale[2] / 100), T(-p.anchor[0], -p.anchor[1], -p.anchor[2]))))));

  Rig.prototype.world = function (L, t, memo, opa) {
    if (memo.has(L.id)) return memo.get(L.id);
    const p = this.props(L, t);
    let m = local(p);
    let o = p.opacity / 100;
    const par = L.parent && this.byId.get(L.parent);
    if (par) {
      const pw = this.world(par, t, memo, opa);
      m = mul(pw, m);
      if (this.doc.inheritOpacity !== false && par.type !== 'null') o *= opa.get(par.id) ?? 1;
    }
    memo.set(L.id, m); opa.set(L.id, o);
    L._p = p;
    return m;
  };

  /** the camera at t: view-projection, zoom, focus */
  Rig.prototype.camera = function (t, memo, opa) {
    const C = this.doc.layers.find((l) => l.type === 'camera' && (l.start || 0) <= t && (l.end ?? 1e9) > t);
    const { w, h } = this.doc;
    const zoomDefault = this.doc.zoom || (h / 2) / Math.tan(25 * D); // a 50° vertical field of view
    if (!C) return { vp: mul(T(w / 2, h / 2, 0), mul([zoomDefault, 0, 0, 0, 0, zoomDefault, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0], T(-w / 2, -h / 2, zoomDefault))), view: T(-w / 2, -h / 2, zoomDefault), zoom: zoomDefault, eye: [w / 2, h / 2, -zoomDefault], focus: zoomDefault, aperture: 0 };
    const cw = this.world(C, t, memo, opa);
    const p = C._p;
    const eye = [cw[3], cw[7], cw[11]];
    let view;
    if (p.poi) {
      const poi = C.poiParent && this.byId.get(C.poiParent) ? apply(this.world(this.byId.get(C.poiParent), t, memo, opa), p.poi) : p.poi;
      const f = norm(sub(poi, eye));
      const upW = [0, -1, 0];
      let r = norm(cross(f, upW)); if (!isFinite(r[0]) || Math.hypot(...r) < 0.5) r = [1, 0, 0];
      const u = cross(r, f);
      const rollM = RZ((p.rotation[2] || 0) * D);
      const basis = [r[0], u[0], f[0], eye[0], r[1], u[1], f[1], eye[1], r[2], u[2], f[2], eye[2], 0, 0, 0, 1];
      view = mul(rollM, invRigid(basis));
      // screen y grows downwards: u points up in world (−y), so flip
      view = mul(S(1, -1, 1), view);
    } else view = invRigid(cw);
    const zoom = p.zoom || zoomDefault;
    const proj = [zoom, 0, w / 2, 0, 0, zoom, h / 2, 0, 0, 0, 0, 1, 0, 0, 1, 0]; // third row ≠ fourth: an invertible matrix, or the browser draws nothing
    return { vp: mul(proj, view), view, zoom, eye, focus: p.focus ?? zoom, aperture: p.aperture || 0 };
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /** pose everything at comp time t */
  Rig.prototype.at = function (t) {
    const memo = new Map(), opa = new Map();
    const cam = this.camera(t, memo, opa);
    this.screenOf = new Map(); this.cam = cam; this.t = t;
    const depth = [];
    let i = 0;
    for (const L of this.doc.layers) {
      i++;
      const el = this.els.get(L.id);
      if (!el) { const wm0 = this.world(L, t, memo, opa); this.screenOf.set(L.id, L.threeD ? mul(cam.vp, wm0) : wm0); continue; }
      const on = t >= (L.start || 0) && t < (L.end ?? 1e9);
      if (!on) { el.style.display = 'none'; continue; }
      el.style.display = '';
      const wm = this.world(L, t, memo, opa);
      const p = L._p;
      let m = wm, z = 0;
      if (L.threeD) {
        m = mul(cam.vp, wm);
        const sz = L.size || [0, 0];
        const centre = apply(wm, [sz[0] / 2, sz[1] / 2, 0]);
        z = apply(cam.view || I(), centre)[2];
        if (z <= 1) { el.style.display = 'none'; continue; }
      }
      el.style.transform = css(m);
      this.screenOf.set(L.id, m);
      let blur = Math.max(0, p.blur);
      if (L.threeD && cam.aperture) blur += Math.min(40, Math.abs(z - cam.focus) * cam.aperture / 100);
      const o = Math.max(0, Math.min(1, opa.get(L.id) ?? 1));
      el.style.opacity = String(o);
      el.style.filter = (blur > 0.05 ? `blur(${blur.toFixed(2)}px) ` : '') + (L.filter || '');
      depth.push({ el, z, three: !!L.threeD, i });
      if (L.type === 'text' && L.animator) this.textAt(L, t - (L.start || 0));
      if (L.anim && el.getAnimations) { // CSS animations inside an html layer, seeked to the layer's time (app mockups)
        const lt = Math.max(0, t - (L.start || 0)) * 1000;
        for (const an of el.getAnimations({ subtree: true })) { an.pause(); an.currentTime = lt; }
      }
      if (L.frames && el.tagName === 'IMG') { // a sprite: the picture changes with time (poses, flipbooks)
        let src = L.src; for (const f of L.frames) if (t - (L.start || 0) >= f.t) src = f.src;
        if (el.getAttribute('src') !== src) el.setAttribute('src', src);
      }
      if (L.count) { // a counter rolling from one number to another
        const c = L.count, k = ease(c.e || 'expoOut', Math.max(0, Math.min(1, (t - (L.start || 0) - (c.start || 0)) / (c.dur || 1.2))));
        const v = c.from + (c.to - c.from) * k;
        const num = c.decimals ? v.toFixed(c.decimals) : Math.round(v).toLocaleString(c.locale || 'en-IN');
        el.textContent = (c.prefix || '') + num + (c.suffix || '');
      }
      if (L.typeOn) { // typed out, with a caret
        const ty = L.typeOn, full = String(L.text ?? ''), n = Math.max(0, Math.min(full.length, Math.floor((t - (L.start || 0) - (ty.start || 0)) * (ty.cps || 18))));
        const caret = ty.caret !== false && (n < full.length || Math.floor(t * 2) % 2 === 0) ? (ty.caretChar || '▍') : '';
        el.textContent = full.slice(0, n) + caret;
      }
      if (L.type === 'shape' && L._node && L.props && (L.props.trimEnd !== undefined || L.props.trimStart !== undefined)) {
        const len = L._len || (L._len = L._node.getTotalLength ? L._node.getTotalLength() : 1000);
        const a = (L.props.trimStart === undefined ? 0 : +valueAt(L.props.trimStart, t - (L.start || 0))) / 100;
        const b = (L.props.trimEnd === undefined ? 100 : +valueAt(L.props.trimEnd, t - (L.start || 0))) / 100;
        L._node.setAttribute('stroke-dasharray', `${Math.max(0, (b - a) * len)} ${len}`);
        L._node.setAttribute('stroke-dashoffset', String(-a * len));
      }
    }
    // stacking, like After Effects: list order (first = top), and each unbroken run of 3D layers sorted by depth
    const up = depth.slice().reverse(); // bottom to top
    let z = 1;
    for (let j = 0; j < up.length;) {
      if (!up[j].three) { up[j].el.style.zIndex = String(z++); j++; continue; }
      let e = j; while (e < up.length && up[e].three) e++;
      up.slice(j, e).sort((p, q) => Math.round(q.z / 60) - Math.round(p.z / 60)) // near-equal depths (parts of one card) keep their list order.forEach((d) => { d.el.style.zIndex = String(z++); });
      j = e;
    }
    return this;
  };

  /** text animator: each unit (char / word / line) runs from `from` to rest, staggered */
  Rig.prototype.textAt = function (L, lt) {
    const A = L.animator;
    const units = L._units || [];
    const n = units.length;
    const order = A.order === 'reverse' ? (i) => n - 1 - i : A.order === 'center' ? (i) => Math.abs(i - (n - 1) / 2) : A.order === 'random' ? (i) => Math.floor(hash(i + 3) * n) : (i) => i;
    units.forEach((u, i) => {
      const t0 = A.times ? (A.times[i] ?? A.times[A.times.length - 1] ?? 0) : (A.start || 0) + order(i) * (A.stagger ?? 0.04); // times: each unit when it is said
      const k = ease(A.e || 'expoOut', Math.max(0, Math.min(1, (lt - t0) / (A.dur || 0.45))));
      const f = A.from || {};
      let k2 = 1;
      if (A.out !== undefined) k2 = 1 - ease(A.outE || 'expoIn', Math.max(0, Math.min(1, (lt - A.out - order(i) * (A.stagger ?? 0.04) * 0.5) / (A.outDur || 0.3))));
      const mix = (from, rest) => from + (rest - from) * k;
      const x = mix(f.x || 0, 0), y = mix(f.y || 0, 0), sc = mix(f.scale ?? 1, 1), r = mix(f.rot || 0, 0), rx = mix(f.rotX || 0, 0);
      u.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      u.style.opacity = String(mix(f.opacity ?? 0, 1) * k2);
      const b = mix(f.blur || 0, 0); u.style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : '';
      if (A.highlight && k >= 1 && A.highlight.at !== undefined && lt >= A.highlight.at) Object.assign(u.style, A.highlight.style || {});
    });
  };

  /** wait for pictures and seek videos, then pose: the film renderer awaits this per frame */
  Rig.prototype.frame = async function (t) {
    await Promise.all(this.media.map((m) => (m.tagName === 'IMG' ? (m.decode ? m.decode().catch(() => {}) : 0) : 0)));
    const seeks = [];
    for (const L of this.doc.layers) {
      if (L.type !== 'video') continue;
      const el = this.els.get(L.id); if (!el) continue;
      const vt = Math.max(0, (t - (L.start || 0)) * (L.speed || 1) + (L.offset || 0));
      if (Math.abs(el.currentTime - vt) > 0.01) seeks.push(new Promise((ok) => { const done = () => { el.removeEventListener('seeked', done); ok(); }; el.addEventListener('seeked', done); el.currentTime = vt; setTimeout(ok, 3000); }));
    }
    await Promise.all(seeks);
    this.at(t);
    await Promise.all(this.media.map((m) => (m.tagName === 'IMG' && m.decode ? m.decode().catch(() => {}) : 0)));
  };

  Rig.prototype.load = async function () {
    for (const L of this.doc.layers) {
      if (L.track && L.track.src && !this.tracks.has(L.track.src)) {
        try { this.tracks.set(L.track.src, await (await fetch(L.track.src)).json()); } catch { /* no track: the keyframes stand */ }
      }
    }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    return this;
  };

  /** mount and register as the page's film */
  Rig.page = async function (doc, el) {
    const stage = el || document.getElementById('rig') || document.body.appendChild(document.createElement('div'));
    const r = new Rig(stage, doc);
    await r.load();
    r.at(0);
    root.film = { frame: (t) => r.frame(t), duration: doc.dur, rig: r };
    return r;
  };
  /** a point in a layer's own px space → stage px (perspective divided) */
  Rig.prototype.project = function (id, p) {
    const m = this.screenOf && this.screenOf.get(id); if (!m) return null;
    const x = p[0], y = p[1], z = p[2] || 0;
    const w = m[12] * x + m[13] * y + m[14] * z + m[15] || 1e-6;
    return [(m[0] * x + m[1] * y + m[2] * z + m[3]) / w, (m[4] * x + m[5] * y + m[6] * z + m[7]) / w];
  };
  Rig.valueAt = valueAt; Rig.ease = ease; Rig.EASE = EASE; Rig.mul = mul; Rig.apply = apply; Rig.local = local;
  root.Rig = Rig;
  if (typeof module !== 'undefined') module.exports = Rig;
})(typeof window !== 'undefined' ? window : globalThis);
