/*
 * OpsGen motion kit — the hand-built motion vocabulary of whatsapp-orders v4, as reusable, seek-safe helpers.
 * Load it in a HyperFrames film (index.html: <script src="assets/js/motion-kit.js"></script>, after GSAP) and use
 * window.MK inside any composition's script. Every helper is a pure function of the timeline's time: no
 * Math.random, no Date, no requestAnimationFrame. Anything that is not a plain GSAP tween is driven by a proxy
 * tween whose onUpdate re-poses the element from the local time (MK.drive), so seeking anywhere renders the same.
 *
 *   rigs      springEase, pendulumEase, squash, shake, wiggle, ik2 / ikArm (two-bone IK), fk chains via nested divs
 *   paths     bezier (arc-length), followPath (+ orient, trail ghosts), trimPath
 *   type      splitChars, type3D (per-char 3D flips), extrude (text depth), scramble, odometer, typeOn
 *   physics   emitter (seeded particles: gravity, drag, turbulence, attractor, life), fall (gravity + bounces)
 *   camera    parallax (multi-plane), dolly (scale + DoF blur), orbit
 *   audio     envAt (amplitude envelope from audio-env.mjs JSON), beatsIn
 */
(function () {
  const MK = {};
  // ---------- determinism ----------
  MK.rng = (seed = 1) => { let s = seed % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /** smooth 1D value noise in [-1, 1] */
  MK.noise = (x, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i + seed * 101) * (1 - u) + hash(i + 1 + seed * 101) * u) * 2 - 1; };
  /** run fn(localTime, progress) on every seek between start and start+dur */
  MK.drive = (tl, start, dur, fn) => { const p = { t: 0 }; tl.fromTo(p, { t: 0 }, { t: dur, duration: dur, ease: 'none', onUpdate: () => fn(p.t, p.t / dur) }, start); return p; };
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  const $$ = (q) => (typeof q === 'string' ? [...document.querySelectorAll(q)] : Array.isArray(q) ? q : [q]);

  // ---------- eases (physics as easing curves, so plain fromTo tweens get real dynamics) ----------
  /** damped spring: zeta = damping ratio (0.2 bouncy … 1 critical), freq = oscillations over the tween */
  MK.springEase = (zeta = 0.35, freq = 3.2) => (p) => { if (p >= 1) return 1; const w = freq * 2 * Math.PI, wd = w * Math.sqrt(1 - Math.min(0.999, zeta) ** 2); return 1 - Math.exp(-zeta * w * p) * (Math.cos(wd * p) + ((zeta * w) / wd) * Math.sin(wd * p)); };
  /** pendulum settle around the target: a swinging tag, a hanging sign (use with rotation fromTo) */
  MK.pendulumEase = (decay = 4, swings = 3.5) => (p) => (p >= 1 ? 1 : 1 - Math.exp(-decay * p) * Math.cos(swings * 2 * Math.PI * p));
  /** inertial decay (a flick that coasts to a stop) */
  MK.inertiaEase = (k = 5) => (p) => (1 - Math.exp(-k * p)) / (1 - Math.exp(-k));

  // ---------- secondary animation ----------
  /** squash on impact then stretch-recover (transform-origin should be the contact point) */
  MK.squash = (tl, el, t, { amt = 0.18, dur = 0.32 } = {}) => {
    tl.fromTo(el, { scaleX: 1, scaleY: 1 }, { scaleX: 1 + amt, scaleY: 1 - amt, duration: dur * 0.2, ease: 'power2.out' }, t);
    tl.to(el, { scaleX: 1, scaleY: 1, duration: dur * 0.8, ease: MK.springEase(0.3, 2.5) }, t + dur * 0.2);
  };
  /** camera/object shake: decaying noise, not a yoyo */
  MK.shake = (tl, el, t, { amp = 18, dur = 0.35, freq = 28, rot = 1.5, seed = 1 } = {}) => {
    const e = $(el);
    MK.drive(tl, t, dur, (lt, p) => { const d = (1 - p) ** 2; gsap.set(e, { x: MK.noise(lt * freq, seed) * amp * d, y: MK.noise(lt * freq, seed + 7) * amp * d, rotation: MK.noise(lt * freq, seed + 13) * rot * d }); });
    tl.set(e, { x: 0, y: 0, rotation: 0 }, t + dur);
  };
  /** AE wiggle(freq, amp) on any props, added on top of a base value */
  MK.wiggle = (tl, el, t, dur, { props = { x: 10, y: 10 }, freq = 1.5, seed = 3, base = {} } = {}) => {
    const e = $(el);
    MK.drive(tl, t, dur, (lt) => { const v = {}; Object.entries(props).forEach(([k, a], i) => { v[k] = (base[k] || 0) + MK.noise(lt * freq, seed + i * 17) * a; }); gsap.set(e, v); });
  };

  // ---------- rigging ----------
  /** two-bone IK: lengths l1,l2, target (dx,dy) from the root → { a1, a2 } in degrees (bend = 1 or -1) */
  MK.ik2 = (l1, l2, dx, dy, bend = 1) => {
    const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.001);
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
    const base = Math.atan2(dy, dx);
    return { a1: ((base - bend * a) * 180) / Math.PI, a2: (bend * (Math.PI - b) * 180) / Math.PI };
  };
  /** an IK arm: upper and lower are nested divs (lower inside upper, origin at the joint), the hand follows target(t) */
  MK.ikArm = (tl, { upper, lower, l1, l2, root, bend = 1 }, start, dur, target) => {
    const u = $(upper), l = $(lower);
    MK.drive(tl, start, dur, (lt, p) => { const [tx, ty] = target(lt, p); const s = MK.ik2(l1, l2, tx - root[0], ty - root[1], bend); gsap.set(u, { rotation: s.a1 }); gsap.set(l, { rotation: s.a2 }); });
  };
  /** procedural walk/bob on a rig: body bobs twice a stride, leans with the step */
  MK.walk = (tl, body, t, dur, { stride = 0.36, bob = 16, lean = 3 } = {}) => {
    const e = $(body);
    MK.drive(tl, t, dur, (lt) => { const ph = (lt / stride) * 2 * Math.PI; gsap.set(e, { y: -Math.abs(Math.sin(ph)) * bob, rotation: Math.sin(ph) * lean }); });
    tl.set(e, { y: 0, rotation: 0 }, t + dur);
  };

  // ---------- paths ----------
  /** cubic bezier chain [[x,y], c1, c2, p1, c1, c2, p2 …] with arc-length parameterisation */
  MK.bezier = (pts) => {
    const segs = [];
    for (let i = 0; i + 3 < pts.length; i += 3) segs.push(pts.slice(i, i + 4));
    const at1 = (s, u) => { const v = 1 - u; return [0, 1].map((k) => v * v * v * s[0][k] + 3 * v * v * u * s[1][k] + 3 * v * u * u * s[2][k] + u * u * u * s[3][k]); };
    const N = 120 * segs.length, table = [[0, 0, ...pts[0]]];
    let len = 0, prev = pts[0];
    for (let i = 1; i <= N; i++) { const g = i / N, si = Math.min(segs.length - 1, Math.floor(g * segs.length)), u = g * segs.length - si, q = at1(segs[si], u); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); table.push([g, len, ...q]); prev = q; }
    const atLen = (f) => { const L = Math.max(0, Math.min(1, f)) * len; let lo = 0, hi = table.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m][1] < L) lo = m; else hi = m; } const a = table[lo], b = table[hi], k = b[1] === a[1] ? 0 : (L - a[1]) / (b[1] - a[1]); return [a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; };
    return { length: len, at: atLen, angle: (f) => { const a = atLen(f - 0.004), b = atLen(f + 0.004); return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; } };
  };
  /** move el (positioned at left/top 0 with its centre via margins) along a path; orient to tangent; ghost trail */
  MK.followPath = (tl, el, path, t, dur, { ease = 'power2.inOut', orient = 0, scale = [1, 1], trail = 0, trailParent = null, trailMake = null, lag = 0.035 } = {}) => {
    const e = $(el), E = typeof ease === 'function' ? ease : gsap.parseEase(ease), ghosts = [];
    if (trail && trailParent) for (let i = 0; i < trail; i++) { const g = trailMake ? trailMake(i) : e.cloneNode(true); g.removeAttribute('id'); g.style.opacity = '0'; $(trailParent).appendChild(g); ghosts.push(g); }
    const pose = (node, f, s) => { const [x, y] = path.at(f); gsap.set(node, { x, y, rotation: orient ? path.angle(f) * orient : 0, scale: s }); };
    MK.drive(tl, t, dur, (lt, p) => {
      const f = E(p), s = scale[0] + (scale[1] - scale[0]) * f; pose(e, f, s);
      ghosts.forEach((g, i) => { const fp = E(Math.max(0, p - (i + 1) * lag)); pose(g, fp, s * (1 - i / (trail + 2))); g.style.opacity = p > 0 && p < 1 ? String(0.5 * (1 - i / trail)) : '0'; });
    });
    return ghosts;
  };
  /** draw an SVG stroke (trim path end 0 → 1, or a travelling segment with from/to windows) */
  MK.trimPath = (tl, pathEl, t, dur, { ease = 'power2.inOut', start = [0, 0], end = [0, 1] } = {}) => {
    const p = $(pathEl), L = p.getTotalLength(), E = gsap.parseEase(ease);
    p.style.strokeDasharray = `${L} ${L}`;
    MK.drive(tl, t, dur, (lt, k) => { const f = E(k), a = start[0] + (start[1] - start[0]) * f, b = end[0] + (end[1] - end[0]) * f, vis = Math.max(0, b - a) * L; p.style.strokeDasharray = `${vis} ${L}`; p.style.strokeDashoffset = String(-a * L); p.style.visibility = vis < 0.5 ? 'hidden' : 'visible'; });
  };

  // ---------- typography ----------
  MK.splitChars = (el, cls = 'mk-ch') => {
    // words stay together (no mid-word wraps), <br> and nested elements are kept, each character gets its own span
    const e = $(el), html = [];
    [...e.childNodes].forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; if (/^\s+$/.test(w)) { html.push(' '); return; } html.push(`<span style="display:inline-block;white-space:nowrap">${[...w].map((c) => `<span class="${cls}" style="display:inline-block;transform-style:preserve-3d">${c}</span>`).join('')}</span>`); });
      else if (n.nodeName === 'BR') html.push('<br>');
      else html.push(n.outerHTML);
    });
    e.innerHTML = html.join('');
    return [...e.querySelectorAll('.' + cls)];
  };
  /** text depth: n stacked shadows from colour a to b, plus a soft drop */
  MK.extrude = (a = '#d5ddd9', b = '#5d7066', n = 6, step = 2, drop = 'rgba(0,0,0,.55)') => { const A = gsap.utils.splitColor(a), B = gsap.utils.splitColor(b); const s = []; for (let i = 1; i <= n; i++) { const k = (i - 1) / Math.max(1, n - 1); s.push(`0 ${i * step}px 0 rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * k)).join(',')})`); } s.push(`0 ${n * step * 2.5}px ${n * step * 3}px ${drop}`); return s.join(', '); };
  /** per-character 3D flip in (from 'below' hinge bottom, or 'above' hinge top), with a word-level camera swing */
  MK.type3D = (tl, el, t, { from = 'below', stagger = 0.03, dur = 0.42, swing = 12, out = null } = {}) => {
    const ch = MK.splitChars(el), up = from === 'below';
    ch.forEach((c) => { c.style.transformOrigin = up ? '50% 100%' : '50% 0%'; });
    tl.fromTo(ch, { rotationX: up ? -105 : 105, y: up ? 140 : -140, opacity: 0 }, { rotationX: 0, y: 0, opacity: 1, duration: dur, ease: 'back.out(1.8)', stagger, transformPerspective: 700 }, t);
    if (swing) tl.fromTo($(el), { rotationY: -swing }, { rotationY: swing * 0.4, duration: dur + stagger * ch.length, ease: 'power2.out', transformPerspective: 1400 }, t);
    if (out != null) tl.to(ch, { rotationX: up ? -105 : 105, y: up ? 140 : -140, opacity: 0, duration: 0.18, ease: 'power3.in', stagger: stagger * 0.5 }, out);
    return ch;
  };
  /** decode/scramble into the final text */
  MK.scramble = (tl, el, text, t, dur, { chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&', seed = 5 } = {}) => {
    const e = $(el), orig = e.textContent;
    MK.drive(tl, t, dur, (lt, p) => { if (p <= 0) { e.textContent = orig; return; } const n = p >= 1 ? text.length : Math.floor(p * text.length * 1.15); e.textContent = [...text].map((c, i) => (i < n || c === ' ' ? c : chars[Math.floor(hash(i * 13 + Math.floor(lt * 24) + seed) * chars.length)])).join(''); });
  };
  /** rolling digits (odometer) or a plain counter with formatting */
  MK.odometer = (tl, el, from, to, t, dur, { ease = 'power3.out', fmt = (v) => Math.round(v).toLocaleString('en-IN') } = {}) => { const e = $(el), o = { v: from }; tl.fromTo(o, { v: from }, { v: to, duration: dur, ease, onUpdate: () => { e.textContent = fmt(o.v); } }, t); };
  MK.typeOn = (tl, el, text, t, dur) => { const e = $(el); MK.drive(tl, t, dur, (lt, p) => { e.textContent = text.slice(0, Math.round(p * text.length)); }); };

  // ---------- physics ----------
  /**
   * Seeded particle emitter drawn on a canvas (or into DOM nodes). Every particle's state is a closed-form function
   * of time since its birth: position = origin + v*t + ½g t² with drag, plus curl-ish turbulence from noise.
   * opts: { count, seed, origin:[x,y] | (i)=>[x,y], speed:[min,max], angle:[min,max] deg, gravity, drag, turb,
   *         life:[min,max], birth: (i)=>seconds, size:[min,max], colors:[], shape:'circle'|'rect'|'bubble'|'coin',
   *         attract: {at:[x,y], from: seconds, k} }
   */
  MK.emitter = (canvas, o) => {
    const cv = $(canvas), x = cv.getContext('2d'), R = MK.rng(o.seed || 9), P = [];
    for (let i = 0; i < (o.count || 80); i++) {
      const ang = (((o.angle || [0, 360])[0] + R() * ((o.angle || [0, 360])[1] - (o.angle || [0, 360])[0])) * Math.PI) / 180;
      const sp = (o.speed || [200, 600])[0] + R() * ((o.speed || [200, 600])[1] - (o.speed || [200, 600])[0]);
      P.push({ i, o: typeof o.origin === 'function' ? o.origin(i, R) : o.origin || [cv.width / 2, cv.height / 2], vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, b: o.birth ? o.birth(i, R) : R() * 0.3, life: (o.life || [1, 2])[0] + R() * ((o.life || [1, 2])[1] - (o.life || [1, 2])[0]), s: (o.size || [6, 16])[0] + R() * ((o.size || [6, 16])[1] - (o.size || [6, 16])[0]), c: (o.colors || ['#fff'])[i % (o.colors || ['#fff']).length], r: R() * 360, vr: (R() - 0.5) * 720 });
    }
    const g = o.gravity || 0, dr = o.drag || 0, tb = o.turb || 0;
    return {
      render(t) {
        x.clearRect(0, 0, cv.width, cv.height);
        for (const p of P) {
          const a = t - p.b; if (a < 0 || a > p.life) continue;
          const dk = dr ? (1 - Math.exp(-dr * a)) / dr : a;
          let px = p.o[0] + p.vx * dk + MK.noise(a * 1.7, p.i) * tb * a, py = p.o[1] + p.vy * dk + 0.5 * g * a * a + MK.noise(a * 1.7, p.i + 50) * tb * a;
          if (o.attract && t > o.attract.from) { const k = 1 - Math.exp(-(o.attract.k || 4) * (t - o.attract.from)); px += (o.attract.at[0] - px) * k; py += (o.attract.at[1] - py) * k; }
          const fade = Math.min(1, a / 0.08) * Math.min(1, (p.life - a) / 0.25), sz = p.s * (o.shrink ? 1 - a / p.life : 1);
          x.globalAlpha = fade; x.fillStyle = p.c; x.save(); x.translate(px, py); x.rotate(((p.r + p.vr * a) * Math.PI) / 180);
          if (o.shape === 'rect') x.fillRect(-sz / 2, -sz / 3, sz, sz * 0.66);
          else if (o.shape === 'bubble') { x.beginPath(); x.roundRect(-sz * 0.7, -sz * 0.5, sz * 1.4, sz, sz * 0.45); x.fill(); }
          else if (o.shape === 'coin') { x.beginPath(); x.ellipse(0, 0, sz * Math.max(0.15, Math.abs(Math.cos(a * 6 + p.i))), sz, 0, 0, 7); x.fill(); }
          else { x.beginPath(); x.arc(0, 0, sz / 2, 0, 7); x.fill(); }
          x.restore();
        }
        x.globalAlpha = 1;
      },
    };
  };
  /** bind an emitter (or any renderer) to the timeline */
  MK.play = (tl, renderer, t, dur) => MK.drive(tl, t, dur, (lt) => renderer.render(lt));
  /** gravity drop with n decaying bounces onto a floor (a ball, a coin, a falling order) */
  MK.fall = (tl, el, t, { from = -600, floor = 0, bounces = 2, dur = 0.9, restitution = 0.45 } = {}) => {
    const e = $(el), H = floor - from, segs = [];
    for (let k = 1; k <= bounces; k++) segs.push({ h: H * restitution ** k, d: 2 * Math.sqrt(restitution ** k) });
    const T = 1 + segs.reduce((a, s) => a + s.d, 0);
    MK.drive(tl, t, dur, (lt, p) => {
      let tt = p * T, y = floor;
      if (tt < 1) y = from + H * tt * tt;
      else { tt -= 1; for (const s of segs) { if (tt < s.d) { const u = (2 * tt) / s.d - 1; y = floor - s.h * (1 - u * u); break; } tt -= s.d; } }
      gsap.set(e, { y });
    });
  };

  // ---------- camera ----------
  /** multi-plane parallax: layers [{el, depth}] (depth 0 = locked to screen, 1 = full move) */
  MK.parallax = (tl, layers, t, dur, { x = -200, y = 0, ease = 'power2.inOut' } = {}) => layers.forEach(({ el, depth }) => tl.to(el, { x: x * depth, y: y * depth, duration: dur, ease }, t));
  /** dolly with focus pull: the subject sharpens while the rest blurs (rack focus) */
  MK.rackFocus = (tl, sharp, soft, t, dur = 0.5, blur = 8) => { tl.to(sharp, { filter: 'blur(0px)', duration: dur }, t); tl.to(soft, { filter: `blur(${blur}px)`, duration: dur }, t); };

  // ---------- audio-reactive ----------
  /** env = JSON from `node audio-env.mjs voice.mp3` ({fps, rms:[0..1], onsets:[s], beats:[s]}) */
  MK.envAt = (env, t) => { const i = t * env.fps, a = Math.floor(i), f = i - a; return (env.rms[a] || 0) * (1 - f) + (env.rms[a + 1] || 0) * f; };
  MK.beatsIn = (env, a, b) => (env.beats || []).filter((s) => s >= a && s < b);
  /** amplitude → property: drive scale/glow of an element from the loudness of the voice or music */
  MK.react = (tl, el, env, t, dur, map = (v) => ({ scale: 1 + v * 0.25 })) => { const e = $(el); MK.drive(tl, t, dur, (lt) => gsap.set(e, map(MK.envAt(env, t + lt)))); };

  /** clone an element keeping its computed look (id-based CSS does not follow a clone) */
  MK.cloneStyled = (el) => {
    const e = $(el), c = e.cloneNode(true), cs = getComputedStyle(e);
    c.removeAttribute('id');
    ['position', 'left', 'top', 'right', 'bottom', 'width', 'height', 'margin', 'padding', 'font', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'textAlign', 'color', 'background', 'backgroundColor', 'borderRadius', 'boxShadow', 'display', 'placeItems', 'justifyContent', 'alignItems', 'whiteSpace', 'transformOrigin', 'textShadow', 'zIndex'].forEach((k) => { c.style[k] = cs[k]; });
    return c;
  };
  MK.version = '1.1';
  window.MK = MK;
})();
