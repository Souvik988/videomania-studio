/*
 * OpsGen motion kit — typography engine (extends window.MK; load after motion-kit.js).
 * Every helper is seek-safe (GSAP tweens or MK.drive re-posing from time).
 *
 *   MK.textOnPath      text riding a bezier/SVG path, startOffset animated, optional per-glyph wave
 *   MK.strokeReveal    outlined SVG text draws itself (trim path on the glyph outlines), then fills (stroke-to-fill)
 *   MK.karaoke         words light up exactly on their spoken times (word timings JSON)
 *   MK.carousel        rolling words: a 3D drum turning to the next word on each time
 *   MK.fragment        letters break apart with physics (velocity, gravity, spin) and fade
 *   MK.replicate       echo stack: N copies of the word offset in depth, swinging in a cascade
 *   MK.assemble        typography built from particles that fly in from a cloud (canvas)
 *   MK.varAxis         variable-font axis animation (wght / wdth / slnt) — needs a variable font
 *   MK.stretch         letters stretch on a beat with spring recovery (text stretch)
 *   MK.textWave        per-character displacement wave (text displacement)
 *   MK.handwrite       a handwriting stroke drawn along an SVG path with a pen dot following
 *   MK.maskReveal      words slide up out of a hard mask, one line at a time
 *   MK.glyphMorph      one word melts into another (blur + scale crossfade per letter, staggered)
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };

  /** text on a path: svg = target <svg>, d = path data; offset animates 0→1 of the path length */
  MK.textOnPath = (tl, svg, d, text, t, dur, { size = 64, fill = '#fff', weight = 900, from = 1, to = 0, wave = 0, id = 'mk-top' + Math.round(t * 1000) } = {}) => {
    const s = $(svg), defs = s.querySelector('defs') || svgEl('defs', {}, s);
    svgEl('path', { id: id, d, fill: 'none' }, defs);
    const tx = svgEl('text', { 'font-size': size, 'font-weight': weight, fill, 'font-family': 'Inter, sans-serif' }, s);
    const tp = svgEl('textPath', { href: '#' + id }, tx);
    const spans = [...text].map((c) => { const sp = svgEl('tspan', {}, tp); sp.textContent = c; return sp; });
    MK.drive(tl, t, dur, (lt, p) => {
      const e = gsap.parseEase('power2.inOut')(p);
      tp.setAttribute('startOffset', `${(from + (to - from) * e) * 100}%`);
      if (wave) spans.forEach((sp, i) => sp.setAttribute('dy', i ? String(Math.sin(lt * 6 + i * 0.6) * wave - Math.sin(lt * 6 + (i - 1) * 0.6) * wave) : '0'));
    });
    return tx;
  };

  /** outlined SVG text draws its strokes, then fills (stroke reveal + stroke-to-fill) */
  MK.strokeReveal = (tl, svg, text, t, { x = 540, y = 960, size = 200, color = '#fff', strokeW = 4, draw = 1.2, fill = 0.4 } = {}) => {
    const s = $(svg);
    const tx = svgEl('text', { x, y, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 900, 'font-family': 'Inter, sans-serif', fill: color, 'fill-opacity': 0, stroke: color, 'stroke-width': strokeW, 'stroke-dasharray': 1400, 'stroke-dashoffset': 1400, 'paint-order': 'stroke' }, s);
    tx.textContent = text;
    tl.fromTo(tx, { attr: { 'stroke-dashoffset': 1400 } }, { attr: { 'stroke-dashoffset': 0 }, duration: draw, ease: 'power2.inOut' }, t);
    tl.fromTo(tx, { attr: { 'fill-opacity': 0 } }, { attr: { 'fill-opacity': 1 }, duration: fill, ease: 'power2.out' }, t + draw * 0.8);
    return tx;
  };

  /** karaoke: el holds words; words = [{w, s, e}] in comp seconds (relative to this composition) */
  MK.karaoke = (tl, el, words, { base = 'rgba(255,255,255,.35)', hot = '#ffc82e', pop = 1.12 } = {}) => {
    const e = $(el); e.innerHTML = words.map((w, i) => `<span class="mk-kw" id="${e.id}-k${i}" style="display:inline-block;color:${base};margin-right:.25em">${w.w}</span>`).join('');
    words.forEach((w, i) => {
      const sp = `#${e.id}-k${i}`;
      tl.fromTo(sp, { color: base, scale: 1 }, { color: hot, scale: pop, duration: 0.12, ease: 'power2.out', immediateRender: false }, w.s);
      tl.to(sp, { scale: 1, duration: 0.25, ease: MK.springEase(0.4, 2) }, w.s + 0.12);
    });
  };

  /** rolling words on a 3D drum: words = [text], times = [t0, t1, …] when each becomes the front face */
  MK.carousel = (tl, el, words, times, { size = 140, color = '#fff' } = {}) => {
    const e = $(el), n = words.length, step = 360 / Math.max(n, 4), r = Math.round(size * 0.6 / Math.tan(Math.PI / Math.max(n, 4)) + size * 0.3);
    e.style.cssText += `;position:relative;height:${size * 1.2}px;perspective:1000px`;
    const drum = document.createElement('div'); drum.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d'; e.appendChild(drum);
    words.forEach((w, i) => { const f = document.createElement('div'); f.textContent = w; f.style.cssText = `position:absolute;left:0;right:0;top:0;text-align:center;font:900 ${size}px Inter,sans-serif;color:${color};letter-spacing:-.04em;line-height:1.2;backface-visibility:hidden;transform:rotateX(${-i * step}deg) translateZ(${r}px)`; drum.appendChild(f); });
    tl.fromTo(drum, { rotationX: 0, z: -r }, { rotationX: 0, z: -r, duration: 0.01 }, 0);
    times.forEach((tt, i) => { if (i) tl.to(drum, { rotationX: i * step, duration: 0.45, ease: 'back.out(1.6)' }, tt); });
    return drum;
  };

  /** letters fly apart: velocity, gravity, spin, fade (text fragmentation / shatter) */
  MK.fragment = (tl, el, t, { dur = 1.1, power = 900, gravity = 1800, seed = 3 } = {}) => {
    const chars = MK.splitChars(el), R = MK.rng(seed);
    const P = chars.map(() => ({ vx: (R() - 0.5) * power * 1.6, vy: -R() * power, vr: (R() - 0.5) * 720 }));
    MK.drive(tl, t, dur, (lt) => chars.forEach((c, i) => gsap.set(c, { x: P[i].vx * lt, y: P[i].vy * lt + 0.5 * gravity * lt * lt, rotation: P[i].vr * lt, opacity: Math.max(0, 1 - lt / dur) })));
    return chars;
  };

  /** echo stack: n copies offset in Z/Y, cascading in with lag (text replication) */
  MK.replicate = (tl, el, t, { n = 6, dy = 26, dz = -60, color = null, fade = 0.14, lag = 0.05 } = {}) => {
    const e = $(el), par = e.parentNode, copies = [];
    for (let i = 1; i <= n; i++) { const c = MK.cloneStyled(e); c.style.opacity = String(Math.max(0, 1 - i * fade)); if (color) c.style.color = color; c.style.zIndex = String(-i); par.insertBefore(c, e); copies.push(c); }
    copies.forEach((c, i) => tl.fromTo(c, { y: 0, z: 0, scale: 1 }, { y: (i + 1) * dy, z: (i + 1) * dz, scale: 1 - (i + 1) * 0.03, duration: 0.6, ease: 'back.out(1.7)', transformPerspective: 900 }, t + i * lag));
    return copies;
  };

  /** particles fly in and assemble into the text (sampled from a canvas render of the glyphs) */
  MK.assemble = (tl, canvas, text, t, { dur = 1.4, size = 230, color = '#fff', step = 7, seed = 2, scatter = 900, out = null } = {}) => {
    const cv = $(canvas), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d');
    o.font = `900 ${size}px Inter, sans-serif`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff'; o.fillText(text, W / 2, H / 2);
    const data = o.getImageData(0, 0, W, H).data, pts = [], R = MK.rng(seed);
    for (let yy = 0; yy < H; yy += step) for (let xx = 0; xx < W; xx += step) if (data[(yy * W + xx) * 4 + 3] > 128) pts.push({ tx: xx, ty: yy, sx: W / 2 + (R() - 0.5) * scatter * 2, sy: H / 2 + (R() - 0.5) * scatter * 2, d: R() * 0.35 });
    const ease = gsap.parseEase('expo.out');
    MK.drive(tl, t, dur + (out ? out.dur || 0.8 : 0), (lt) => {
      x.clearRect(0, 0, W, H); x.fillStyle = color;
      for (const p of pts) {
        let k = ease(Math.min(1, Math.max(0, (lt - p.d) / (dur - 0.35))));
        if (out && lt > dur) k = 1 - gsap.parseEase('power3.in')(Math.min(1, (lt - dur) / (out.dur || 0.8)));
        const px = p.sx + (p.tx - p.sx) * k, py = p.sy + (p.ty - p.sy) * k;
        x.globalAlpha = Math.min(1, k * 2); x.beginPath(); x.arc(px, py, step * 0.42, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
    });
    return pts.length;
  };

  /** variable font axes: needs a variable font face; axes = { wght: [100, 900], wdth: [75, 125] } */
  MK.varAxis = (tl, el, t, dur, axes, { ease = 'power2.inOut' } = {}) => {
    const e = $(el), E = gsap.parseEase(ease);
    MK.drive(tl, t, dur, (lt, p) => { const k = E(p); e.style.fontVariationSettings = Object.entries(axes).map(([a, [v0, v1]]) => `'${a}' ${(v0 + (v1 - v0) * k).toFixed(1)}`).join(', '); });
  };

  /** letters stretch tall on a hit and spring back (text stretch) */
  MK.stretch = (tl, el, t, { amt = 0.6, stagger = 0.03 } = {}) => {
    const e = $(el), ch = e.querySelector('.mk-ch') ? [...e.querySelectorAll('.mk-ch')] : MK.splitChars(e);
    ch.forEach((c, i) => { c.style.transformOrigin = '50% 100%'; tl.fromTo(c, { scaleY: 1 + amt, scaleX: 1 - amt * 0.3 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: MK.springEase(0.25, 3) }, t + i * stagger); });
  };

  /** a travelling sine wave through the letters (text displacement) */
  MK.textWave = (tl, el, t, dur, { amp = 24, freq = 5, len = 0.5, rot = 6 } = {}) => {
    const ch = MK.splitChars(el);
    MK.drive(tl, t, dur, (lt, p) => { const env = Math.sin(Math.PI * p); ch.forEach((c, i) => gsap.set(c, { y: Math.sin(lt * freq - i * len) * amp * env, rotation: Math.cos(lt * freq - i * len) * rot * env })); });
    return ch;
  };

  /** handwriting: draw an SVG path stroke with a pen tip following the drawing head */
  MK.handwrite = (tl, svg, d, t, dur, { color = '#fff', width = 10, pen = true } = {}) => {
    const s = $(svg), p = svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
    const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = String(L);
    const tip = pen ? svgEl('circle', { r: width * 0.9, fill: color }, s) : null;
    MK.drive(tl, t, dur, (lt, k) => { const e = gsap.parseEase('power1.inOut')(k); p.style.strokeDashoffset = String(L * (1 - e)); if (tip) { const q = p.getPointAtLength(L * e); tip.setAttribute('cx', q.x); tip.setAttribute('cy', q.y); tip.setAttribute('opacity', k > 0 && k < 1 ? '1' : '0'); } });
    return p;
  };

  /** each line rises out of its own hard mask (text mask reveal); lines = elements */
  MK.maskReveal = (tl, lines, t, { stagger = 0.08, dur = 0.55 } = {}) => {
    [...(typeof lines === 'string' ? document.querySelectorAll(lines) : lines)].forEach((ln, i) => {
      const w = document.createElement('div'); w.style.cssText = 'overflow:hidden;display:block'; ln.parentNode.insertBefore(w, ln); w.appendChild(ln); ln.style.display = 'block';
      tl.fromTo(ln, { yPercent: 110, rotation: 4 }, { yPercent: 0, rotation: 0, duration: dur, ease: 'expo.out' }, t + i * stagger);
    });
  };

  /** word A melts into word B letter by letter (glyph morph approximation: blur + scale + crossfade) */
  MK.glyphMorph = (tl, elA, elB, t, { stagger = 0.04, dur = 0.35 } = {}) => {
    const a = MK.splitChars(elA), b = MK.splitChars(elB);
    tl.to(a, { opacity: 0, scaleY: 1.6, scaleX: 0.6, filter: 'blur(10px)', duration: dur, ease: 'power2.in', stagger }, t);
    tl.fromTo(b, { opacity: 0, scaleY: 0.5, scaleX: 1.5, filter: 'blur(10px)' }, { opacity: 1, scaleY: 1, scaleX: 1, filter: 'blur(0px)', duration: dur, ease: 'back.out(2)', stagger }, t + dur * 0.6);
  };
})();
