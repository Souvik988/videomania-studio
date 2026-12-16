/*
 * OpsGen motion kit — shape, illustration and deformation engine (extends window.MK).
 *
 *   MK.morph         SVG path A → path B (both resampled to N points by arc length; any two shapes)
 *   MK.smear         speed-driven stretch along the motion direction for fast moves (smear frames)
 *   MK.repeater      N clones of an element, transform offsets per index (AE repeater), animated
 *   MK.isoStage      an isometric stage (rotateX 55, rotateZ 45) with blocks at x/y/z
 *   MK.explode       exploded view: children fly apart along their own axes and reassemble
 *   MK.ripple        liquid ripple / wave warp / turbulent displacement on any element (SVG filter, animated)
 *   MK.puppet        mesh deformation (puppet pins): an image warped through a triangle grid on canvas,
 *                    each vertex pulled by pins with smooth falloff; pins move from time
 *   MK.brush         a painted brush stroke revealed along a path (thick stroke + rough edge filter)
 *   MK.stopMotion    stepped timing (on twos/threes) plus jitter, for stop-motion / claymation feel
 *   MK.loop / MK.boomerang   finite looping helpers (seek-safe: no repeat:-1)
 *   MK.doodle        hand-drawn marks (circle, underline, arrow, cross, star) drawn with a wobble
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };

  // ---- morph ----
  const sample = (d, n) => { const p = svgEl('path', { d }); const tmp = svgEl('svg', {}); tmp.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; tmp.appendChild(p); document.body.appendChild(tmp); const L = p.getTotalLength(), pts = []; for (let i = 0; i < n; i++) { const q = p.getPointAtLength((L * i) / n); pts.push([q.x, q.y]); } tmp.remove(); return pts; };
  /** rotate B's point list so its start lines up with A's (minimises twisting) */
  const align = (A, B) => { let best = 0, bd = Infinity; for (let s = 0; s < B.length; s += 2) { let d = 0; for (let i = 0; i < A.length; i += 4) { const b = B[(i + s) % B.length]; d += (A[i][0] - b[0]) ** 2 + (A[i][1] - b[1]) ** 2; } if (d < bd) { bd = d; best = s; } } return B.map((_, i) => B[(i + best) % B.length]); };
  const toD = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' Z';
  /** morph pathEl through a list of shapes: shapes = [dA, dB, dC…], times = [t of each arrival] */
  MK.morph = (tl, pathEl, shapes, times, { n = 160, dur = 0.6, ease = 'power3.inOut' } = {}) => {
    const p = $(pathEl), S = [sample(shapes[0], n)];
    for (let i = 1; i < shapes.length; i++) S.push(align(S[i - 1], sample(shapes[i], n)));
    p.setAttribute('d', toD(S[0]));
    const E = gsap.parseEase(ease);
    for (let i = 1; i < S.length; i++) {
      const A = S[i - 1], B = S[i];
      MK.drive(tl, times[i] - dur, dur, (lt, k) => { const e = E(k); p.setAttribute('d', toD(A.map((a, j) => [a[0] + (B[j][0] - a[0]) * e, a[1] + (B[j][1] - a[1]) * e]))); });
    }
  };

  // ---- smear ----
  /** while el moves from (x0,y0) to (x1,y1) it stretches along the direction by its speed */
  MK.smear = (tl, el, t, dur, from, to, { ease = 'expo.inOut', amount = 0.004, max = 3 } = {}) => {
    const e = $(el), E = gsap.parseEase(ease), ang = Math.atan2(to[1] - from[1], to[0] - from[0]) * 57.3, D = Math.hypot(to[0] - from[0], to[1] - from[1]);
    MK.drive(tl, t, dur, (lt, k) => { const f = E(k), v = (E(Math.min(1, k + 0.01)) - E(Math.max(0, k - 0.01))) / 0.02 * (D / dur), s = Math.min(max, 1 + v * amount * dur); gsap.set(e, { x: from[0] + (to[0] - from[0]) * f, y: from[1] + (to[1] - from[1]) * f, rotation: ang, scaleX: s, scaleY: 1 / Math.sqrt(s) }); });
    tl.set(e, { rotation: 0, scaleX: 1, scaleY: 1 }, t + dur);
  };

  // ---- repeater ----
  /** clones el n times; per index offset {x, y, rotation, scale, opacity}; animate with `t` cascading */
  MK.repeater = (tl, el, n, t, { x = 0, y = 0, rotation = 0, scale = 1, opacity = 1, stagger = 0.04, dur = 0.6, ease = 'back.out(1.6)' } = {}) => {
    const e = $(el), out = [];
    for (let i = 1; i < n; i++) { const c = MK.cloneStyled(e); e.parentNode.appendChild(c); out.push(c); }
    out.forEach((c, i) => { const k = i + 1; tl.fromTo(c, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 0 }, { x: x * k, y: y * k, rotation: rotation * k, scale: scale ** k, opacity: opacity ** k, duration: dur, ease }, t + k * stagger); });
    return out;
  };

  // ---- isometric ----
  /** an isometric stage: returns {stage, block(x,y,z,w,d,h,colours)} – blocks are 3-face CSS boxes */
  MK.isoStage = (host, { size = 600, tilt = 55, turn = 45 } = {}) => {
    const h = $(host), st = document.createElement('div');
    st.style.cssText = `position:absolute;left:50%;top:50%;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;transform-style:preserve-3d;transform:rotateX(${tilt}deg) rotateZ(${turn}deg)`;
    h.style.perspective = h.style.perspective || '4000px'; h.appendChild(st);
    const block = (bx, by, bz, w, d, hh, [top = '#fff', left = '#ddd', right = '#bbb'] = []) => {
      const b = document.createElement('div'); b.style.cssText = `position:absolute;left:${bx}px;top:${by}px;width:${w}px;height:${d}px;transform-style:preserve-3d;transform:translateZ(${bz}px)`;
      b.innerHTML = `<i style="position:absolute;inset:0;background:${top};transform:translateZ(${hh}px)"></i><i style="position:absolute;left:0;top:${d}px;width:${w}px;height:${hh}px;background:${left};transform-origin:0 0;transform:rotateX(-90deg) translateY(-${hh}px)"></i><i style="position:absolute;left:${w}px;top:0;width:${hh}px;height:${d}px;background:${right};transform-origin:0 0;transform:rotateY(90deg) translateX(-${hh}px)"></i>`;
      st.appendChild(b); return b;
    };
    return { stage: st, block };
  };

  // ---- exploded view ----
  /** children of el separate along per-part vectors (dx, dy, dz) and come back */
  MK.explode = (tl, parts, t, { vectors, dur = 0.8, hold = 1.0, back = true, ease = 'expo.inOut' } = {}) => {
    const P = typeof parts === 'string' ? [...document.querySelectorAll(parts)] : parts;
    P.forEach((p, i) => { const [dx, dy, dz = 0] = vectors[i] || [0, 0, 0]; tl.fromTo(p, { x: 0, y: 0, z: 0 }, { x: dx, y: dy, z: dz, duration: dur, ease }, t + i * 0.03); if (back) tl.to(p, { x: 0, y: 0, z: 0, duration: dur, ease }, t + dur + hold + i * 0.03); });
  };

  // ---- liquid / displacement ----
  /** animated displacement on an element: kind 'ripple' (fine), 'warp' (big wave), 'turb' (boil) */
  let fid = 0;
  MK.ripple = (tl, el, t, dur, { kind = 'ripple', scale = 40, freq = null, svgHost = null, env = true } = {}) => {
    const e = $(el), id = 'mk-disp' + fid++, host = svgHost ? $(svgHost) : (() => { const s = svgEl('svg', { width: 0, height: 0 }); s.style.cssText = 'position:absolute;width:0;height:0'; document.body.appendChild(s); return s; })();
    const f = svgEl('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%' }, host);
    const bf = freq || (kind === 'warp' ? 0.004 : kind === 'turb' ? 0.02 : 0.012);
    const turb = svgEl('feTurbulence', { type: kind === 'turb' ? 'turbulence' : 'fractalNoise', baseFrequency: `${bf} ${bf * (kind === 'warp' ? 3 : 1)}`, numOctaves: kind === 'turb' ? 3 : 2, seed: 4, result: 'n' }, f);
    const disp = svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 0, xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    e.style.filter = `url(#${id})`;
    MK.drive(tl, t, dur, (lt, p) => { const k = env ? Math.sin(Math.PI * p) : 1; disp.setAttribute('scale', String(scale * k)); turb.setAttribute('seed', String(4 + Math.floor(lt * 12))); turb.setAttribute('baseFrequency', `${bf * (1 + 0.15 * Math.sin(lt * 3))} ${bf * (kind === 'warp' ? 3 : 1)}`); });
    tl.set(e, { filter: 'none' }, t + dur);
    return id;
  };

  // ---- puppet / mesh deformation ----
  /**
   * img (loaded <img>) drawn on canvas through a cols×rows triangle mesh. pins = [{ at:[x,y] (image px),
   * move:(lt)=>[dx,dy] }]; every vertex moves by the pins' offsets weighted by 1/d² (smooth falloff), like
   * After Effects' Puppet tool. Pins with move returning [0,0] act as anchors.
   */
  MK.puppet = (tl, canvas, img, t, dur, { x = 0, y = 0, w = null, h = null, cols = 14, rows = 18, pins = [], stiffness = 2 } = {}) => {
    const cv = $(canvas), c = cv.getContext('2d'), im = $(img);
    const draw = (lt) => {
      const W = w || im.naturalWidth, H = h || im.naturalHeight, sx = im.naturalWidth / W, sy = im.naturalHeight / H;
      const off = pins.map((p) => p.move(lt));
      const V = [];
      for (let r = 0; r <= rows; r++) for (let q = 0; q <= cols; q++) {
        const px = (q / cols) * W, py = (r / rows) * H; let wx = 0, wy = 0, ws = 0;
        pins.forEach((p, i) => { const d2 = (px - p.at[0]) ** 2 + (py - p.at[1]) ** 2 + 1; const wgt = 1 / Math.pow(d2, stiffness / 2); wx += off[i][0] * wgt; wy += off[i][1] * wgt; ws += wgt; });
        V.push([px, py, px + (ws ? wx / ws : 0), py + (ws ? wy / ws : 0)]);
      }
      c.clearRect(0, 0, cv.width, cv.height);
      const tri = (a, b, d) => {
        // affine map from source triangle to destination triangle, clip and draw
        const [x0, y0, X0, Y0] = a, [x1, y1, X1, Y1] = b, [x2, y2, X2, Y2] = d;
        const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1); if (!den) return;
        const A = (X0 * (y1 - y2) + X1 * (y2 - y0) + X2 * (y0 - y1)) / den, B = (Y0 * (y1 - y2) + Y1 * (y2 - y0) + Y2 * (y0 - y1)) / den;
        const C = (X0 * (x2 - x1) + X1 * (x0 - x2) + X2 * (x1 - x0)) / den, D = (Y0 * (x2 - x1) + Y1 * (x0 - x2) + Y2 * (x1 - x0)) / den;
        const E = (X0 * (x1 * y2 - x2 * y1) + X1 * (x2 * y0 - x0 * y2) + X2 * (x0 * y1 - x1 * y0)) / den, F = (Y0 * (x1 * y2 - x2 * y1) + Y1 * (x2 * y0 - x0 * y2) + Y2 * (x0 * y1 - x1 * y0)) / den;
        const cx = (X0 + X1 + X2) / 3, cy = (Y0 + Y1 + Y2) / 3, g = (P, Q) => [P + (P - cx) * 0.02, Q + (Q - cy) * 0.02];
        c.save(); c.beginPath(); c.moveTo(x + g(X0, Y0)[0], y + g(X0, Y0)[1]); c.lineTo(x + g(X1, Y1)[0], y + g(X1, Y1)[1]); c.lineTo(x + g(X2, Y2)[0], y + g(X2, Y2)[1]); c.closePath(); c.clip();
        c.setTransform(A, B, C, D, E + x, F + y); c.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, 0, 0, W, H); c.restore();
      };
      const at = (r, q) => V[r * (cols + 1) + q];
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { tri(at(r, q), at(r, q + 1), at(r + 1, q)); tri(at(r, q + 1), at(r + 1, q + 1), at(r + 1, q)); }
      void sx; void sy;
    };
    // registered immediately (seek-safe); draws once the image has decoded
    MK.drive(tl, t, dur, (lt) => { if (im.complete && im.naturalWidth) draw(lt); });
  };

  // ---- brush stroke ----
  MK.brush = (tl, svg, d, t, dur, { color = '#ff5a1f', width = 70, rough = 6 } = {}) => {
    const s = $(svg), id = 'mk-brush' + fid++, f = svgEl('filter', { id }, s.querySelector('defs') || svgEl('defs', {}, s));
    svgEl('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.08', numOctaves: 2, result: 'n' }, f);
    svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: rough }, f);
    const p = svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', filter: `url(#${id})` }, s);
    const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`;
    tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, t);
    return p;
  };

  // ---- stop-motion / loops ----
  /** add stepped timing + jitter to any element's transform for the hand-animated feel ("on twos") */
  MK.stopMotion = (tl, el, t, dur, { fps = 12, jitter = 2, rot = 1, seed = 6 } = {}) => {
    const e = $(el);
    MK.drive(tl, t, dur, (lt) => { const f = Math.floor(lt * fps); gsap.set(e, { x: MK.noise(f * 0.9, seed) * jitter, y: MK.noise(f * 0.9, seed + 3) * jitter, rotation: MK.noise(f * 0.9, seed + 6) * rot }); });
  };
  /** finite loop: fn(phase 0..1) called for `cycles` cycles of `period` seconds */
  MK.loop = (tl, t, period, cycles, fn) => MK.drive(tl, t, period * cycles, (lt) => fn((lt / period) % 1));
  MK.boomerang = (tl, t, period, cycles, fn) => MK.drive(tl, t, period * cycles, (lt) => { const ph = (lt / period) % 2; fn(ph < 1 ? ph : 2 - ph); });

  // ---- doodles ----
  const wob = (pts, amp, seed) => pts.map(([x, y], i) => [x + MK.noise(i * 0.7, seed) * amp, y + MK.noise(i * 0.7, seed + 9) * amp]);
  const pathOf = (pts) => 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
  /** kind: circle | underline | arrow | cross | star around box [x, y, w, h] */
  MK.doodle = (tl, svg, kind, box, t, { dur = 0.5, color = '#ff5a1f', width = 9, seed = 1 } = {}) => {
    const [x, y, w, h] = box, pts = [];
    if (kind === 'circle') for (let i = 0; i <= 64; i++) { const a = (i / 60) * Math.PI * 2 - 0.4; pts.push([x + w / 2 + Math.cos(a) * w * 0.58, y + h / 2 + Math.sin(a) * h * 0.62]); }
    else if (kind === 'underline') for (let i = 0; i <= 20; i++) pts.push([x + (w * i) / 20, y + h + 10 + Math.sin(i / 3) * 4]);
    else if (kind === 'cross') { pts.push([x, y], [x + w, y + h]); }
    else if (kind === 'arrow') { pts.push([x, y + h], [x + w * 0.5, y + h * 0.4], [x + w, y]); }
    else if (kind === 'star') for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? w * 0.2 : w * 0.5; pts.push([x + w / 2 + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r]); }
    const d = pathOf(wob(pts, 3, seed)) + (kind === 'cross' ? ` M${x + w} ${y} L${x} ${y + h}` : kind === 'arrow' ? ` M${x + w - 40} ${y + 6} L${x + w} ${y} L${x + w - 8} ${y + 40}` : '');
    return MK.handwrite ? MK.handwrite(tl, svg, d, t, dur, { color, width, pen: false }) : null;
  };
})();
