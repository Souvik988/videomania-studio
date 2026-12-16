// u02 FX additions (extends window.FX) — all seek-safe: pure functions of a seed + the time you pass in.
//   FX.depth(dark, n, step, dx, dy)        text-shadow stack → solid 3D extruded type (plus a soft cast shadow)
//   FX.split(el)                           wrap each character in an inline-block span (returns spans)
//   FX.fallLetters(tl, spans, t, o)        letters drop from above with gravity, bounce, squash (stagger)
//   FX.sinkLetters(tl, spans, t, o)        letters sink one by one, wobbling, fading into murk
//   FX.makeCity(seed, cols, rows)          a seeded isometric city: blocks with heights, windows, shops (nodes)
//   FX.drawCity(c, city, o)                draws it on a 2D canvas; returns projected shop node positions
//   FX.water(c, level, t, o)               flood water: layered sine surface + caustics + depth fog
//   FX.grain(c, w, h, seed, amt)           film grain
//   FX.zap(c, x1, y1, x2, y2, seed, o)     a jittering electric line (network links, beams)
//   FX.arcPt(x1,y1,x2,y2,lift,p)            point on a lifted quadratic arc (flights)
(function () {
  const rng = (s) => { s = s % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  Object.assign(window.FX, {
    depth(dark = '#7a3b00', n = 14, step = 1.6, dx = 0.55, dy = 1) {
      const a = []; for (let i = 1; i <= n; i++) a.push(`${(i * step * dx).toFixed(1)}px ${(i * step * dy).toFixed(1)}px 0 ${dark}`);
      a.push(`${(n * step * dx + 10).toFixed(0)}px ${(n * step * dy + 26).toFixed(0)}px 30px rgba(0,0,0,.55)`); return a.join(',');
    },
    split(el) {
      const txt = el.textContent; el.textContent = '';
      return [...txt].map((ch) => { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; s.style.whiteSpace = 'pre'; el.appendChild(s); return s; });
    },
    fallLetters(tl, spans, t, { from = -900, stagger = 0.05, dur = 0.55, rot = 30, seed = 3 } = {}) {
      const R = rng(seed);
      spans.forEach((s, i) => {
        const r = (R() - 0.5) * rot * 2, at = t + i * stagger;
        tl.fromTo(s, { y: from - R() * 300, rotation: r, opacity: 1 }, { y: 0, rotation: 0, duration: dur, ease: 'bounce.out', immediateRender: false }, at);
        tl.fromTo(s, { scaleY: 1, scaleX: 1 }, { scaleY: 0.7, scaleX: 1.25, duration: 0.06, ease: 'power2.out', immediateRender: false }, at + dur * 0.36);
        tl.to(s, { scaleY: 1, scaleX: 1, duration: 0.3, ease: 'elastic.out(1,0.4)' }, at + dur * 0.36 + 0.06);
      });
    },
    sinkLetters(tl, spans, t, { depth = 260, stagger = 0.08, dur = 1.0 } = {}) {
      spans.forEach((s, i) => {
        const at = t + i * stagger;
        tl.fromTo(s, { y: 0, rotation: 0, opacity: 1, filter: 'blur(0px)' }, { y: depth, rotation: (i % 2 ? 1 : -1) * 18, opacity: 0.15, filter: 'blur(6px)', duration: dur, ease: 'power2.in', immediateRender: false }, at);
      });
    },
    makeCity(seed = 7, cols = 14, rows = 14, { shopRate = 0.42 } = {}) {
      const R = rng(seed), B = [];
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
        if ((gx % 4 === 3) || (gy % 4 === 3)) continue; // streets
        const h = 0.5 + Math.pow(R(), 2.2) * 4.2, shop = R() < shopRate;
        B.push({ gx, gy, h, shop, hue: Math.floor(R() * 6), win: R(), ph: R() * 6.28, k: B.length });
      }
      B.sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
      return { cols, rows, B };
    },
    // isometric projection: tile (gx, gy) → screen; s = tile size; ox/oy = origin; lit(b) 0..1 per shop; win = window light
    drawCity(c, city, { ox = 540, oy = 600, s = 46, t = 0, lit = () => 1, glow = '#ff7a1a', off = '#5b6076', win = 0.8, top = '#1b2040', left = '#10142c', right = '#161b38', reveal = 1, grey = 0 } = {}) {
      const nodes = [], hw = s, hh = s * 0.5;
      const P = (x, y, z) => [ox + (x - y) * hw, oy + (x + y) * hh - z * s];
      for (const b of city.B) {
        const order = (b.gx + b.gy) / (city.cols + city.rows);
        if (order > reveal) continue;
        const rise = Math.min(1, (reveal - order) * 6), h = b.h * rise;
        const x = b.gx, y = b.gy, w = 0.86;
        const a = P(x, y, h), bb = P(x + w, y, h), cc = P(x + w, y + w, h), d = P(x, y + w, h);
        const b0 = P(x + w, y, 0), c0 = P(x + w, y + w, 0), d0 = P(x, y + w, 0);
        // left face
        c.fillStyle = left; c.beginPath(); c.moveTo(d[0], d[1]); c.lineTo(cc[0], cc[1]); c.lineTo(c0[0], c0[1]); c.lineTo(d0[0], d0[1]); c.closePath(); c.fill();
        // right face
        c.fillStyle = right; c.beginPath(); c.moveTo(cc[0], cc[1]); c.lineTo(bb[0], bb[1]); c.lineTo(b0[0], b0[1]); c.lineTo(c0[0], c0[1]); c.closePath(); c.fill();
        // top
        c.fillStyle = top; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bb[0], bb[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.closePath(); c.fill();
        // windows on both faces (flicker by phase)
        if (win > 0 && h > 0.6) {
          const rowsW = Math.floor(h * 2);
          for (let r = 0; r < rowsW; r++) for (let k = 0; k < 3; k++) {
            const on = ((Math.sin(b.ph + r * 1.7 + k * 2.3) + 1) / 2) > 0.45;
            if (!on) continue;
            const zz = 0.35 + r * 0.5, f = 0.12 + k * 0.27;
            const p1 = P(x + f * w, y + w, zz), p2 = P(x + w, y + f * w, zz);
            c.fillStyle = `rgba(255,214,150,${0.55 * win})`; c.fillRect(p1[0] - 3, p1[1] - 5, 6, 8);
            c.fillStyle = `rgba(255,214,150,${0.35 * win})`; c.fillRect(p2[0] - 3, p2[1] - 5, 6, 8);
          }
        }
        if (b.shop) {
          const L = Math.max(0, Math.min(1, lit(b))), base = P(x + w * 0.5, y + w, 0.18);
          const col = grey > 0 ? off : glow;
          // shopfront strip on the left face (awning)
          const s1 = P(x + 0.08, y + w, 0.42), s2 = P(x + w - 0.08, y + w, 0.42), s3 = P(x + w - 0.08, y + w, 0.08), s4 = P(x + 0.08, y + w, 0.08);
          c.fillStyle = L > 0.05 ? col : '#2a2e44'; c.globalAlpha = 0.35 + 0.65 * L;
          c.beginPath(); c.moveTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]); c.lineTo(s3[0], s3[1]); c.lineTo(s4[0], s4[1]); c.closePath(); c.fill(); c.globalAlpha = 1;
          if (L > 0.02 && grey < 1) { const g = c.createRadialGradient(base[0], base[1], 2, base[0], base[1], s * 1.6); g.addColorStop(0, hexA(glow, 0.55 * L * (1 - grey))); g.addColorStop(1, hexA(glow, 0)); c.fillStyle = g; c.fillRect(base[0] - s * 1.6, base[1] - s * 1.6, s * 3.2, s * 3.2); }
          nodes.push({ x: base[0], y: base[1], b, L });
        }
      }
      return nodes;
    },
    water(c, level, t, { W = 1080, H = 1920, col = '#0e3a52', deep = '#03121c', amp = 18, alpha = 0.92 } = {}) {
      if (level >= H) return;
      const g = c.createLinearGradient(0, level, 0, H); g.addColorStop(0, hexA(col, alpha)); g.addColorStop(1, hexA(deep, Math.min(1, alpha + 0.06)));
      c.fillStyle = g; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, level + Math.sin(x * 0.012 + t * 2.4) * amp + Math.sin(x * 0.031 - t * 3.1) * amp * 0.45);
      c.lineTo(W, H); c.closePath(); c.fill();
      // surface highlight
      c.strokeStyle = 'rgba(160,230,255,.55)'; c.lineWidth = 4; c.beginPath();
      for (let x = 0; x <= W; x += 20) { const y = level + Math.sin(x * 0.012 + t * 2.4) * amp + Math.sin(x * 0.031 - t * 3.1) * amp * 0.45; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      // caustic streaks
      c.strokeStyle = 'rgba(160,230,255,.09)'; c.lineWidth = 3;
      for (let i = 0; i < 14; i++) { const yy = level + 60 + i * 90; if (yy > H) break; c.beginPath(); for (let x = 0; x <= W; x += 30) { const y = yy + Math.sin(x * 0.02 + t * 1.6 + i) * 12; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    },
    grain(c, w, h, seed, amt = 0.22, n = 1400) {
      const R = rng(seed + 11);
      for (let i = 0; i < n; i++) { const v = R() > 0.5 ? 255 : 0; c.fillStyle = `rgba(${v},${v},${v},${amt * R()})`; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    },
    zap(c, x1, y1, x2, y2, seed, { col = '#ff7a1a', w = 4, jit = 14, seg = 9, glow = 18, p = 1 } = {}) {
      const R = rng(seed); const pts = [[x1, y1]];
      for (let i = 1; i < seg; i++) { const f = i / seg; pts.push([x1 + (x2 - x1) * f + (R() - 0.5) * jit, y1 + (y2 - y1) * f + (R() - 0.5) * jit]); }
      pts.push([x2, y2]);
      const n = Math.max(1, Math.floor(pts.length * p));
      c.save(); c.shadowColor = col; c.shadowBlur = glow; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = w * 0.35; c.stroke(); c.restore();
    },
    arcPt(x1, y1, x2, y2, lift, p) { const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - lift, q = 1 - p; return [q * q * x1 + 2 * q * p * mx + p * p * x2, q * q * y1 + 2 * q * p * my + p * p * y2]; },
  });
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; }
  window.FX.hexA = hexA;
})();
