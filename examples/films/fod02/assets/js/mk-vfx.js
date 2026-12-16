/*
 * OpsGen motion kit — VFX, compositing, time and audio (extends window.MK).
 *
 * Looks       MK.rgbSplit (chromatic aberration), MK.vhs (scanlines + tracking band + jitter), MK.lightLeak,
 *             MK.filmBurn, MK.lensFlare, MK.godRays (volumetric light), MK.flash, MK.lightWrap, MK.grain
 * Compositing MK.cornerPin / MK.cornerPinAnim (homography → matrix3d: screen replacement, fit to a surface),
 *             MK.chromaKey (canvas keyer for an <img>/<video> with spill suppression), MK.lumaMask, MK.trackMatte
 * Glitch      MK.pixelSort (rows sorted by brightness above a threshold, revealed over time), MK.datamosh
 *             (block motion-vector smear of one image into the next), MK.sliceGlitch
 * Time        MK.remap (drive a nested timeline through a curve: speed ramp, freeze, reverse, stutter),
 *             MK.speedRamp (build that curve from speed keys), MK.echo (temporal echo of any posed element)
 * Audio       MK.spectrumBars / MK.bandsAt (needs audio-env.mjs --bands output)
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);

  // ---------- looks ----------
  /** chromatic aberration: red and cyan copies offset, screen-blended, amount over time (or a hit) */
  MK.rgbSplit = (tl, el, t, dur, { amt = 14, env = 'hit' } = {}) => {
    const e = $(el), mk = (col) => { const c = MK.cloneStyled(e); c.style.mixBlendMode = 'screen'; c.style.filter = `drop-shadow(0 0 0 ${col})`; c.style.opacity = '0'; c.style.pointerEvents = 'none'; e.parentNode.insertBefore(c, e.nextSibling); return c; };
    const r = mk('#ff0040'), b = mk('#00e5ff'); r.style.filter = 'sepia(1) saturate(8) hue-rotate(-50deg)'; b.style.filter = 'sepia(1) saturate(8) hue-rotate(150deg)';
    MK.drive(tl, t, dur, (lt, p) => { const k = env === 'hit' ? (1 - p) ** 2 : Math.sin(Math.PI * p); const j = MK.noise(lt * 30, 2) * 0.4 + 0.8; gsap.set(r, { x: amt * k * j, opacity: 0.55 * k }); gsap.set(b, { x: -amt * k * j, opacity: 0.55 * k }); });
    return [r, b];
  };
  /** VHS: scanlines, a rolling tracking band, horizontal jitter of the host, chroma bleed */
  MK.vhs = (tl, host, t, dur, { strength = 1 } = {}) => {
    const h = $(host), lay = document.createElement('div');
    lay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:50;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 2px,transparent 2px 5px);mix-blend-mode:multiply;opacity:0';
    const band = document.createElement('div'); band.style.cssText = 'position:absolute;left:0;right:0;height:120px;background:linear-gradient(transparent,rgba(255,255,255,.25),transparent);mix-blend-mode:screen';
    lay.appendChild(band); h.appendChild(lay);
    MK.drive(tl, t, dur, (lt, p) => { const k = Math.min(1, p * 6, (1 - p) * 6) * strength; lay.style.opacity = String(k); band.style.top = `${((lt * 0.6) % 1) * 2100 - 120}px`; gsap.set(h, { x: (MK.noise(lt * 40, 9) * 6 + (Math.floor(lt * 12) % 7 === 0 ? 18 : 0)) * k }); });
    tl.set(h, { x: 0 }, t + dur);
  };
  /** light leak: big soft warm blobs drifting over the frame, screen blend */
  MK.lightLeak = (tl, host, t, dur, { colors = ['#ff7a18', '#ff2d55', '#ffd200'], strength = 0.85, seed = 4 } = {}) => {
    const h = $(host), R = MK.rng(seed), blobs = colors.map((c) => { const d = document.createElement('div'); const s = 900 + R() * 600; d.style.cssText = `position:absolute;left:${-300 + R() * 900}px;top:${-300 + R() * 1600}px;width:${s}px;height:${s}px;border-radius:50%;background:radial-gradient(closest-side,${c},transparent);mix-blend-mode:screen;opacity:0;pointer-events:none;z-index:40`; h.appendChild(d); return d; });
    MK.drive(tl, t, dur, (lt, p) => blobs.forEach((b, i) => gsap.set(b, { x: Math.sin(lt * 0.8 + i * 2) * 260, y: Math.cos(lt * 0.6 + i) * 300, opacity: Math.sin(Math.PI * p) * strength * (0.7 + 0.3 * MK.noise(lt * 3, i)) })));
  };
  /** film burn: a hot white-orange bloom eats in from an edge and fades (good as a transition) */
  MK.filmBurn = (tl, host, t, dur = 0.9, { from = [1080, 400], seed = 7 } = {}) => {
    const h = $(host), d = document.createElement('div');
    d.style.cssText = `position:absolute;inset:-200px;pointer-events:none;z-index:45;mix-blend-mode:screen;opacity:0;background:radial-gradient(circle at ${from[0] + 200}px ${from[1] + 200}px,#fff 0%,#ffe9a8 12%,#ff8a1f 30%,#b3260a 48%,transparent 62%);filter:blur(6px)`;
    h.appendChild(d);
    tl.fromTo(d, { opacity: 0, scale: 0.4, transformOrigin: `${from[0] + 200}px ${from[1] + 200}px` }, { opacity: 1, scale: 2.6, duration: dur * 0.55, ease: 'power2.in' }, t);
    tl.to(d, { opacity: 0, duration: dur * 0.45, ease: 'power2.out' }, t + dur * 0.55);
    MK.ripple && MK.ripple(tl, d, t, dur, { kind: 'turb', scale: 80, env: false });
  };
  /** lens flare: bright source + ghosts mirrored through the frame centre + horizontal streak */
  MK.lensFlare = (tl, host, t, dur, { from = [200, 300], to = [880, 500], color = '#ffd9a0' } = {}) => {
    const h = $(host), mk = (css) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;border-radius:50%;pointer-events:none;mix-blend-mode:screen;z-index:46;${css}`; h.appendChild(d); return d; };
    const src = mk(`width:240px;height:240px;margin:-120px 0 0 -120px;background:radial-gradient(closest-side,#fff,${color} 30%,transparent)`);
    const streak = mk(`width:1600px;height:14px;margin:-7px 0 0 -800px;border-radius:7px;background:linear-gradient(90deg,transparent,${color},#fff,${color},transparent);opacity:.7`);
    const ghosts = [0.4, 0.7, 1.15, 1.5, 1.9].map((k, i) => [k, mk(`width:${60 + i * 50}px;height:${60 + i * 50}px;margin:${-(30 + i * 25)}px 0 0 ${-(30 + i * 25)}px;background:radial-gradient(closest-side,transparent 60%,${['#7cdcff', '#ff7ab2', '#ffd200', '#25d366', '#a29bfe'][i]}66)`)]);
    MK.drive(tl, t, dur, (lt, p) => {
      const e = gsap.parseEase('power1.inOut')(p), x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e, op = Math.sin(Math.PI * p);
      gsap.set(src, { left: x, top: y, opacity: op }); gsap.set(streak, { left: x, top: y, opacity: op * 0.7 });
      ghosts.forEach(([k, g]) => gsap.set(g, { left: 540 + (540 - x) * (k - 1) * -1, top: 960 + (960 - y) * (k - 1) * -1, opacity: op * 0.8 }));
    });
  };
  /** volumetric light rays from a point (god rays), canvas */
  MK.godRays = (tl, canvas, t, dur, { origin = [540, -100], rays = 26, color = '255,240,200', len = 2600, seed = 3 } = {}) => {
    const cv = $(canvas), x = cv.getContext('2d'), R = MK.rng(seed), A = Array.from({ length: rays }, () => ({ a: (R() - 0.5) * 1.6 + Math.PI / 2, w: 0.015 + R() * 0.05, ph: R() * 6 }));
    MK.drive(tl, t, dur, (lt, p) => { x.clearRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'lighter'; A.forEach((r) => { const a = r.a + Math.sin(lt * 0.4 + r.ph) * 0.05, op = (0.06 + 0.06 * Math.sin(lt * 1.3 + r.ph)) * Math.sin(Math.PI * p); const g = x.createLinearGradient(origin[0], origin[1], origin[0] + Math.cos(a) * len, origin[1] + Math.sin(a) * len); g.addColorStop(0, `rgba(${color},${op * 2})`); g.addColorStop(1, `rgba(${color},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(origin[0], origin[1]); x.lineTo(origin[0] + Math.cos(a - r.w) * len, origin[1] + Math.sin(a - r.w) * len); x.lineTo(origin[0] + Math.cos(a + r.w) * len, origin[1] + Math.sin(a + r.w) * len); x.fill(); }); x.globalCompositeOperation = 'source-over'; });
  };
  MK.flash = (tl, host, t, { dur = 0.35, color = '#fff', peak = 0.9 } = {}) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;background:${color};opacity:0;pointer-events:none;z-index:60`; $(host).appendChild(d); tl.fromTo(d, { opacity: 0 }, { opacity: peak, duration: 0.04, immediateRender: false }, t); tl.to(d, { opacity: 0, duration: dur, ease: 'power2.out' }, t + 0.04); return d; };
  MK.lightWrap = (el, { color = 'rgba(255,220,180,.7)', size = 28 } = {}) => { $(el).style.filter = `drop-shadow(0 0 ${size}px ${color})`; };
  /** film grain via animated SVG noise overlay (seeded per frame) */
  MK.grain = (tl, host, t, dur, { amount = 0.12, fps = 24 } = {}) => {
    const h = $(host), NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('width', '100%'); s.setAttribute('height', '100%'); s.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:70;opacity:${amount};mix-blend-mode:overlay`;
    s.innerHTML = '<filter id="mk-grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="1"/></filter><rect width="100%" height="100%" filter="url(#mk-grain)"/>'; h.appendChild(s);
    const tb = s.querySelector('feTurbulence'); MK.drive(tl, t, dur, (lt) => tb.setAttribute('seed', String(1 + Math.floor(lt * fps))));
  };

  // ---------- compositing ----------
  /** homography mapping the w×h rectangle onto quad [[x0,y0] TL, [x1,y1] TR, [x2,y2] BR, [x3,y3] BL] → CSS matrix3d */
  MK.cornerPin = (el, w, h, quad) => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / det, hh = (dx1 * sy - sx * dy1) / det;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
    const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
    const E = $(el); E.style.transformOrigin = '0 0'; E.style.transform = `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`; E.style.left = '0px'; E.style.top = '0px';
  };
  /** animate the pin: quadAt(lt) → quad (e.g. from a tracking JSON) */
  MK.cornerPinAnim = (tl, el, w, h, t, dur, quadAt) => MK.drive(tl, t, dur, (lt) => MK.cornerPin(el, w, h, quadAt(lt)));
  /** keyer: draws src (img/video) to canvas with pixels near the key colour made transparent; spill suppressed */
  MK.chromaKey = (tl, canvas, src, t, dur, { key = [0, 255, 0], tol = 120, soft = 60, spill = 0.6, x = 0, y = 0, w = null, h = null } = {}) => {
    const cv = $(canvas), c = cv.getContext('2d', { willReadFrequently: true }), s = $(src);
    MK.drive(tl, t, dur, () => {
      const W = w || cv.width, H = h || cv.height; c.clearRect(0, 0, cv.width, cv.height);
      try { c.drawImage(s, x, y, W, H); } catch (e) { return; }
      const im = c.getImageData(x, y, W, H), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const dist = Math.hypot(d[i] - key[0], d[i + 1] - key[1], d[i + 2] - key[2]); if (dist < tol) d[i + 3] = 0; else if (dist < tol + soft) d[i + 3] = Math.round(255 * (dist - tol) / soft); if (spill && key[1] > key[0] && d[i + 1] > Math.max(d[i], d[i + 2])) d[i + 1] = Math.round(d[i + 1] * (1 - spill) + Math.max(d[i], d[i + 2]) * spill); }
      c.putImageData(im, x, y);
    });
  };
  /** luma key / track matte via CSS masks */
  MK.lumaMask = (el, maskUrl) => { const e = $(el); e.style.maskImage = e.style.webkitMaskImage = `url(${maskUrl})`; e.style.maskMode = 'luminance'; e.style.maskSize = e.style.webkitMaskSize = 'cover'; };
  MK.trackMatte = (el, matteCss) => { const e = $(el); e.style.maskImage = e.style.webkitMaskImage = matteCss; };

  // ---------- glitch ----------
  /** pixel sort: rows of an image sorted by brightness inside spans above a threshold; reveal grows over time */
  MK.pixelSort = (tl, canvas, img, t, dur, { threshold = 0.45, vertical = false } = {}) => {
    const cv = $(canvas), c = cv.getContext('2d', { willReadFrequently: true }), im = $(img); let base = null, sorted = null;
    const prep = () => {
      c.drawImage(im, 0, 0, cv.width, cv.height); base = c.getImageData(0, 0, cv.width, cv.height); sorted = new ImageData(new Uint8ClampedArray(base.data), cv.width, cv.height);
      const W = cv.width, H = cv.height, d = sorted.data, L = (i) => (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      const lines = vertical ? W : H, len = vertical ? H : W, idx = (a, b) => (vertical ? (b * W + a) : (a * W + b)) * 4;
      for (let a = 0; a < lines; a++) { let s = -1; for (let b = 0; b <= len; b++) { const bright = b < len && L(idx(a, b)) > threshold; if (bright && s < 0) s = b; if ((!bright || b === len) && s >= 0) { const px = []; for (let k = s; k < b; k++) { const i = idx(a, k); px.push([d[i], d[i + 1], d[i + 2], d[i + 3]]); } px.sort((p, q) => p[0] + p[1] + p[2] - (q[0] + q[1] + q[2])); px.forEach((p, k) => { const i = idx(a, s + k); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3]; }); s = -1; } } }
    };
    MK.drive(tl, t, dur, (lt, p) => { if (!base) { if (!im.complete) return; prep(); } const out = new ImageData(new Uint8ClampedArray(base.data), cv.width, cv.height), cut = Math.floor((vertical ? cv.width : cv.height) * p); for (let a = 0; a < cut; a++) { if (vertical) { for (let b = 0; b < cv.height; b++) { const i = (b * cv.width + a) * 4; out.data.set(sorted.data.subarray(i, i + 4), i); } } else { const i = a * cv.width * 4; out.data.set(sorted.data.subarray(i, i + cv.width * 4), i); } } c.putImageData(out, 0, 0); });
  };
  /** datamosh: blocks of A drift along a noise motion field while B "bleeds" through block by block */
  MK.datamosh = (tl, canvas, imgA, imgB, t, dur, { block = 48, drift = 220, seed = 5 } = {}) => {
    const cv = $(canvas), c = cv.getContext('2d'), A = $(imgA), B = $(imgB), W = cv.width, H = cv.height, R = MK.rng(seed), order = [];
    for (let y = 0; y < H; y += block) for (let x = 0; x < W; x += block) order.push([x, y, R()]);
    MK.drive(tl, t, dur, (lt, p) => {
      c.drawImage(A, 0, 0, W, H);
      order.forEach(([x, y, r]) => { const [vx, vy] = MK.curl(x * 0.004, y * 0.004, 0, seed); const k = Math.min(1, p * 1.6); const sx = x + vx * drift * k * 6, sy = y + vy * drift * k * 6; if (r < p * 1.2) c.drawImage(B, (sx / W) * B.naturalWidth, (sy / H) * B.naturalHeight, (block / W) * B.naturalWidth, (block / H) * B.naturalHeight, x, y, block, block); else c.drawImage(A, (sx / W) * A.naturalWidth, (sy / H) * A.naturalHeight, (block / W) * A.naturalWidth, (block / H) * A.naturalHeight, x, y, block, block); });
    });
  };
  /** horizontal slice glitch on any element (clip-path slices jump) */
  MK.sliceGlitch = (tl, el, t, dur, { slices = 8, amp = 60, fps = 15, seed = 2 } = {}) => {
    const e = $(el), par = e.parentNode, copies = Array.from({ length: slices }, (_, i) => { const c = MK.cloneStyled(e); c.style.clipPath = `inset(${(i / slices) * 100}% 0 ${100 - ((i + 1) / slices) * 100}% 0)`; c.style.opacity = '0'; par.insertBefore(c, e.nextSibling); return c; });
    MK.drive(tl, t, dur, (lt, p) => { const f = Math.floor(lt * fps), on = p > 0 && p < 1; e.style.opacity = on ? '0' : '1'; copies.forEach((c, i) => { c.style.opacity = on ? '1' : '0'; gsap.set(c, { x: MK.noise(f * 1.7 + i * 3.1, seed) * amp * (MK.noise(f, i) > 0.2 ? 1 : 0.1) }); }); });
  };

  // ---------- time ----------
  /** drive a paused child timeline through curve(p) → 0..1 of its duration (speed ramp, reverse, freeze, stutter) */
  MK.remap = (tl, child, t, dur, curve = (p) => p) => { child.pause(); MK.drive(tl, t, dur, (lt, p) => child.seek(curve(p) * child.duration(), true)); };
  /** curve from speed keys [[p, speed]…] (speed 1 = normal, 0.2 = slow-mo, 0 = freeze), normalised to end at 1 */
  MK.speedRamp = (keys) => { const N = 400, acc = [0]; const sp = (p) => { for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return va + (vb - va) * ((p - a) / (b - a || 1)); } return keys[keys.length - 1][1]; }; for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + sp(i / N) / N); const tot = acc[N] || 1; return (p) => acc[Math.round(Math.max(0, Math.min(1, p)) * N)] / tot; };
  /** temporal echo: clones of el posed at earlier times by the same pose function */
  MK.echo = (tl, el, pose, t, dur, { n = 5, lag = 0.05, fade = 0.6 } = {}) => {
    const e = $(el), copies = Array.from({ length: n }, () => { const c = MK.cloneStyled(e); c.style.pointerEvents = 'none'; e.parentNode.insertBefore(c, e); return c; });
    MK.drive(tl, t, dur, (lt) => { gsap.set(e, pose(lt)); copies.forEach((c, i) => { gsap.set(c, pose(Math.max(0, lt - (i + 1) * lag))); c.style.opacity = String(fade * (1 - i / n)); }); });
  };

  // ---------- audio ----------
  MK.bandsAt = (env, t) => { const i = Math.max(0, Math.min((env.bands || []).length - 1, Math.round(t * env.fps))); return env.bands ? env.bands[i] : [0, 0, 0]; };
  /** spectrum bars on a canvas from env.spectrum (16 bands per frame) */
  MK.spectrumBars = (tl, canvas, env, t, dur, { color = '#25d366', x0 = 90, y0 = 1400, w = 900, h = 500, offset = 0 } = {}) => {
    const cv = $(canvas), c = cv.getContext('2d');
    MK.drive(tl, t, dur, (lt) => { const i = Math.max(0, Math.min(env.spectrum.length - 1, Math.round((offset + lt) * env.fps))), S = env.spectrum[i], n = S.length, bw = w / n; c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = color; S.forEach((v, k) => { const bh = Math.max(6, v * h); c.beginPath(); c.roundRect(x0 + k * bw + bw * 0.15, y0 - bh, bw * 0.7, bh, bw * 0.35); c.fill(); }); });
  };
})();
