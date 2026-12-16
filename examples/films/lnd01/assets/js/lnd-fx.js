// lnd01 film library (window.L) — laundry motion pieces. Seek-safe: every draw is a pure function of local time.
//   L.clamp L.lerp L.E(ease) L.R(seed) L.div(host, cls, html, style)
//   L.shop(host, o)        → shop facade (awning, neon sign, rolling shutter) {el, sign, shutter, setShutter(p), setSign(b)}
//   L.bubbles(c, lt, o)    canvas foam bubbles rising (with highlights)
//   L.drum(c, cx, cy, r, lt, o)   washing drum: glass, water slosh, tumbling clothes, spin speed
//   L.steam(c, x, y, lt, o)       soft steam puffs
//   L.tag(host, o)         paper laundry tag (hole, string, barcode, code) → el
//   L.word(host, text, o)  extruded block word (FX.block) with per-char spans → {el, chars}
//   L.ring(c, x, y, p, o)  expanding ring     L.dots(c, lt, o) drifting dot field     L.grid(c, lt, o) perspective floor grid
//   L.pin(host, o)         map pin el         L.cloth(c, x, y, s, rot, col, kind) tiny garment silhouette
//   L.wa(size)             WhatsApp mark html (real mark: green bubble + handset)
(function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const R = (s0) => { let s = (Math.abs(Math.floor(s0)) * 7919 + 104729) % 2147483647 || 1; const f = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; f(); f(); return f; };
  const E = (n) => gsap.parseEase(n);
  const css = `
  .l-shop{position:absolute;transform-origin:50% 100%}
  .l-shop .wall{position:absolute;inset:0;border-radius:10px 10px 0 0;background:linear-gradient(180deg,var(--w1),var(--w2));box-shadow:inset 0 -30px 40px rgba(0,0,0,.35)}
  .l-shop .sign{position:absolute;left:8%;right:8%;top:6%;height:17%;border-radius:12px;display:grid;place-items:center;font:900 var(--fs) Inter,sans-serif;letter-spacing:.08em;white-space:nowrap;overflow:hidden;color:#fff;background:#141821;border:4px solid var(--c)}
  .l-shop .awn{position:absolute;left:-3%;right:-3%;top:26%;height:11%;background:repeating-linear-gradient(90deg,var(--c) 0 14%,#fff 14% 28%);border-radius:0 0 16px 16px;box-shadow:0 10px 0 rgba(0,0,0,.25)}
  .l-shop .door{position:absolute;left:10%;right:10%;top:40%;bottom:0;background:linear-gradient(180deg,#ffe7a8,#ffb84a 60%,#ff9a2a);overflow:hidden}
  .l-shop .door i{position:absolute;bottom:0;width:22%;border-radius:8px 8px 0 0;background:rgba(80,40,0,.35)}
  .l-shop .sh{position:absolute;left:10%;right:10%;top:40%;bottom:0;background:repeating-linear-gradient(180deg,#9aa3ad 0 10px,#6f7883 10px 13px,#b7bfc8 13px 22px);transform-origin:50% 0;box-shadow:0 6px 0 #4a525c}
  .l-shop .sh b{position:absolute;left:44%;bottom:6px;width:12%;height:8px;border-radius:4px;background:#3b424b}
  .l-tag{position:absolute;width:150px;height:240px;transform-origin:50% 8%}
  .l-tag .p{position:absolute;inset:0;background:#fffdf5;clip-path:polygon(22% 0,78% 0,100% 14%,100% 100%,0 100%,0 14%);box-shadow:0 0 0 2px #e6dcc0 inset}
  .l-tag .h{position:absolute;left:50%;top:7%;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#d8cba6;box-shadow:inset 0 0 0 5px #fffdf5}
  .l-tag .c{position:absolute;left:0;right:0;top:22%;text-align:center;font:900 30px 'JB Mono',monospace;color:#0d1b24}
  .l-tag .k{position:absolute;left:0;right:0;top:38%;text-align:center;font:800 16px Inter;color:#0a6f78;letter-spacing:.08em}
  .l-tag .bc{position:absolute;left:14%;right:14%;bottom:12%;height:34%;background:repeating-linear-gradient(90deg,#0d1b24 0 3px,transparent 3px 6px,#0d1b24 6px 7px,transparent 7px 11px,#0d1b24 11px 15px,transparent 15px 17px)}
  .l-pin{position:absolute;width:64px;height:84px;margin:-84px 0 0 -32px;transform-origin:50% 100%}
  .l-pin i{position:absolute;left:0;top:0;width:64px;height:64px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--c);box-shadow:inset 0 0 0 10px rgba(255,255,255,.25)}
  .l-pin b{position:absolute;left:18px;top:18px;width:28px;height:28px;border-radius:50%;background:#fff}
  `;
  const inject = () => { if (document.getElementById('l-css')) return; const s = document.createElement('style'); s.id = 'l-css'; s.textContent = css; document.head.appendChild(s); };
  const div = (host, cls, html = '', style = '') => { inject(); const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; if (style) d.style.cssText = style; host.appendChild(d); return d; };
  window.L = {
    clamp, lerp, R, E, div, inject,
    shop(host, { left = 0, top = 0, w = 300, h = 420, c = '#14c8c0', w1 = '#3a4256', w2 = '#1d2333', name = 'LAUNDRY', fs = 34, z = 1 } = {}) {
      const el = div(host, 'l-shop', `<div class="wall"></div><div class="door"><i style="left:14%;height:38%"></i><i style="left:62%;height:52%"></i></div><div class="sh"><b></b></div><div class="awn"></div><div class="sign">${name}</div>`, `left:${left}px;top:${top}px;width:${w}px;height:${h}px;z-index:${z};--c:${c};--w1:${w1};--w2:${w2};--fs:${fs}px`);
      const sign = el.querySelector('.sign'), shutter = el.querySelector('.sh');
      return {
        el, sign, shutter,
        setShutter(p) { shutter.style.transform = `scaleY(${(1 - p).toFixed(3)})`; },
        setSign(b) { sign.style.color = b > 0.5 ? '#fff' : '#555'; sign.style.textShadow = b > 0.5 ? `0 0 10px ${c},0 0 26px ${c},0 0 60px ${c}` : 'none'; sign.style.boxShadow = b > 0.5 ? `0 0 22px ${c},inset 0 0 16px ${c}` : 'none'; },
      };
    },
    bubbles(c, lt, { n = 40, seed = 3, x0 = 0, x1 = 1080, y0 = 1920, y1 = -100, speed = 0.12, r = [6, 26], a = 1, wob = 30 } = {}) {
      for (let i = 0; i < n; i++) {
        const q = R(seed + i * 13), rr = lerp(r[0], r[1], q()), sp = speed * (0.6 + q()), ph = (lt * sp + q()) % 1;
        const x = lerp(x0, x1, q()) + Math.sin(lt * 2 + i) * wob, y = lerp(y0, y1, ph);
        c.globalAlpha = a * Math.min(1, ph * 6, (1 - ph) * 4);
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.fillStyle = 'rgba(190,245,255,.14)';
        c.beginPath(); c.arc(x, y, rr, 0, 6.283); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - rr * 0.35, y - rr * 0.35, rr * 0.22, 0, 6.283); c.fill();
      }
      c.globalAlpha = 1;
    },
    drum(c, cx, cy, r, lt, { spin = 1, level = 0.45, cols = ['#ff5a4e', '#ffd23f', '#1747ff', '#f6efe3', '#14c8c0', '#e0457b'], seed = 5, glass = true } = {}) {
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.clip();
      const g = c.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, '#1b5fff'); g.addColorStop(1, '#061a5a'); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      // tumbling clothes
      const rot = lt * spin * 5;
      for (let i = 0; i < 9; i++) {
        const q = R(seed + i * 17), a = rot * (0.7 + q() * 0.5) + q() * 6.283, d = r * (0.25 + q() * 0.5);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9 + r * 0.12;
        c.save(); c.translate(x, y); c.rotate(a * 1.3); c.fillStyle = cols[i % cols.length];
        c.beginPath(); c.ellipse(0, 0, r * (0.2 + q() * 0.12), r * (0.09 + q() * 0.06), 0, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-r * 0.05, -r * 0.03, r * 0.1, r * 0.03, 0, 0, 6.283); c.fill(); c.restore();
      }
      // water with slosh
      const wl = cy + r - r * 2 * level;
      c.fillStyle = 'rgba(80,200,255,.45)'; c.beginPath(); c.moveTo(cx - r, cy + r);
      for (let x = -r; x <= r; x += 8) c.lineTo(cx + x, wl + Math.sin(x * 0.03 + lt * 7 * spin) * r * 0.07 + Math.sin(lt * 3) * r * 0.05 * (x / r));
      c.lineTo(cx + r, cy + r); c.fill();
      // suds
      for (let i = 0; i < 26; i++) { const q = R(seed * 3 + i); const x = cx - r + q() * 2 * r, y = wl + Math.sin(x * 0.03 + lt * 7 * spin) * r * 0.07 - q() * 10; c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, 4 + q() * 10, 0, 6.283); c.fill(); }
      c.restore();
      if (glass) { c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(cx, cy, r * 0.82, -2.4, -1.2); c.stroke(); c.restore(); }
    },
    steam(c, x, y, lt, { n = 7, seed = 9, h = 260, w = 60, a = 0.6 } = {}) {
      for (let i = 0; i < n; i++) {
        const q = R(seed + i * 11), ph = (lt * (0.5 + q() * 0.4) + q()) % 1;
        const px = x + Math.sin(ph * 6 + i) * w * ph + (q() - 0.5) * w, py = y - ph * h, rr = 18 + ph * 60;
        const g = c.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, `rgba(255,255,255,${a * (1 - ph)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(px, py, rr, 0, 6.283); c.fill();
      }
    },
    tag(host, { left = 0, top = 0, code = 'C-0912', kind = 'SHIRT · WASH', z = 50, s = 1 } = {}) {
      return div(host, 'l-tag', `<div class="p"></div><div class="h"></div><div class="c">${code}</div><div class="k">${kind}</div><div class="bc"></div>`, `left:${left}px;top:${top}px;z-index:${z};transform:scale(${s})`);
    },
    word(host, text, { left = 0, top = 0, size = 200, color = '#fff', dark = '#0a6f78', n = 14, step = 1.6, z = 40, w = 1080, align = 'center', ls = '-.05em', show = false } = {}) {
      const el = div(host, '', [...text].map((ch) => `<span style="display:inline-block;white-space:pre;opacity:${show ? 1 : 0}">${ch}</span>`).join(''), `position:absolute;left:${left}px;top:${top}px;width:${w}px;text-align:${align};z-index:${z};font:900 ${size}px Inter,sans-serif;letter-spacing:${ls};line-height:1;white-space:nowrap;color:${color};text-shadow:${FX.depth(dark, n, step)}`);
      return { el, chars: [...el.querySelectorAll('span')] };
    },
    ring(c, x, y, p, { r = 600, col = '255,255,255', w = 10 } = {}) { if (p <= 0 || p >= 1) return; c.strokeStyle = `rgba(${col},${1 - p})`; c.lineWidth = w * (1 - p) + 1; c.beginPath(); c.arc(x, y, r * E('power2.out')(p), 0, 6.283); c.stroke(); },
    dots(c, lt, { col = 'rgba(255,255,255,.12)', gap = 54, r = 3, dx = 20, dy = 0 } = {}) { c.fillStyle = col; const ox = (lt * dx) % gap, oy = (lt * dy) % gap; for (let x = -gap; x < 1080 + gap; x += gap) for (let y = -gap; y < 1920 + gap; y += gap) { c.beginPath(); c.arc(x + ox, y + oy, r, 0, 6.283); c.fill(); } },
    grid(c, lt, { hor = 1180, col = 'rgba(20,200,192,.35)', speed = 120, w = 2 } = {}) {
      c.strokeStyle = col; c.lineWidth = w;
      for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(540 + i * 20, hor); c.lineTo(540 + i * 260, 1920); c.stroke(); }
      for (let k = 0; k < 14; k++) { const ph = ((k + (lt * speed) / 140) % 14) / 14, y = hor + (1920 - hor) * ph * ph; c.globalAlpha = ph; c.beginPath(); c.moveTo(0, y); c.lineTo(1080, y); c.stroke(); }
      c.globalAlpha = 1;
    },
    pin(host, { left = 0, top = 0, c = '#14c8c0', z = 20 } = {}) { return div(host, 'l-pin', '<i></i><b></b>', `left:${left}px;top:${top}px;--c:${c};z-index:${z}`); },
    cloth(c, x, y, s, rot, col, kind = 0) {
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = col; c.beginPath();
      if (kind === 0) { c.moveTo(-16, -22); c.lineTo(-6, -16); c.lineTo(6, -16); c.lineTo(16, -22); c.lineTo(28, -12); c.lineTo(22, -2); c.lineTo(15, -6); c.lineTo(15, 24); c.lineTo(-15, 24); c.lineTo(-15, -6); c.lineTo(-22, -2); c.lineTo(-28, -12); }
      else if (kind === 1) { c.moveTo(-14, -24); c.lineTo(14, -24); c.lineTo(17, 24); c.lineTo(5, 24); c.lineTo(0, -2); c.lineTo(-5, 24); c.lineTo(-17, 24); }
      else { c.rect(-24, -16, 48, 32); }
      c.closePath(); c.fill(); c.restore();
    },
    /** an iso town of `n` little laundry shops on a cols x rows grid (hand-projected, rotatable). make once, draw per frame. */
    isoTown(n = 100, cols = 10, seed = 17) {
      const q = R(seed), cols6 = ['#14c8c0', '#ff5a4e', '#ffd23f', '#1747ff', '#e0457b', '#3ddc84', '#ff8a3d', '#8a6cff'];
      return Array.from({ length: n }, (_, i) => ({ i, gx: i % cols, gy: Math.floor(i / cols), h: 46 + q() * 56, c: cols6[Math.floor(q() * cols6.length)], r: q(), cols }));
    },
    /** iso projection with a yaw rotation. returns P(x, y, z) → [sx, sy] and depth(x, y) */
    isoP({ cx = 540, cy = 1000, unit = 44, rot = 0, cols = 10 } = {}) {
      const ca = Math.cos(rot), sa = Math.sin(rot), m = (cols - 1) / 2;
      const P = (x, y, z = 0) => { const X = x - m, Y = y - m, rx = X * ca - Y * sa, ry = X * sa + Y * ca; return [cx + (rx - ry) * unit, cy + (rx + ry) * unit * 0.5 - z]; };
      const D = (x, y) => { const X = x - m, Y = y - m; return (X * ca - Y * sa) + (X * sa + Y * ca); };
      return { P, D };
    },
    /** draw one shop block: base square w (in cells) at (gx, gy), height h px; k 0..1 = rise; glow 0..1 = neon outline */
    isoShop(c, pr, s, { k = 1, w = 0.72, glow = 0, grey = 0, lit = 1 } = {}) {
      if (k <= 0) return null;
      const { P } = pr, o = (1 - w) / 2, x0 = s.gx + o - 0.5, y0 = s.gy + o - 0.5, h = s.h * k;
      const base = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + w], [x0, y0 + w]];
      const B = base.map(([x, y]) => P(x, y, 0)), Tp = base.map(([x, y]) => P(x, y, h));
      // visible side faces: those whose screen-space bottom edge faces down (outward normal points toward viewer)
      const cxp = (B[0][0] + B[2][0]) / 2, cyp = (B[0][1] + B[2][1]) / 2;
      const faces = [];
      for (let j = 0; j < 4; j++) { const a = B[j], b = B[(j + 1) % 4], my = (a[1] + b[1]) / 2; if (my > cyp + 0.5) faces.push([j, (j + 1) % 4, (a[0] + b[0]) / 2 < cxp ? 0 : 1]); }
      const col = grey ? '#6b6f7a' : s.c;
      faces.forEach(([a, b, side]) => {
        c.fillStyle = side ? '#20263a' : '#171c2c'; c.beginPath(); c.moveTo(B[a][0], B[a][1]); c.lineTo(B[b][0], B[b][1]); c.lineTo(Tp[b][0], Tp[b][1]); c.lineTo(Tp[a][0], Tp[a][1]); c.closePath(); c.fill();
        // awning band
        const at = 0.78, ab = 0.6, L2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        const pA = L2(B[a], Tp[a], ab), pB = L2(B[b], Tp[b], ab), qA = L2(B[a], Tp[a], at), qB = L2(B[b], Tp[b], at);
        c.fillStyle = col; c.beginPath(); c.moveTo(pA[0], pA[1]); c.lineTo(pB[0], pB[1]); c.lineTo(qB[0], qB[1]); c.lineTo(qA[0], qA[1]); c.closePath(); c.fill();
        // lit shop window
        if (lit > 0) { const w0 = L2(B[a], B[b], 0.18), w1 = L2(B[a], B[b], 0.82), u0 = L2(w0, L2(Tp[a], Tp[b], 0.18), 0.08), u1 = L2(w1, L2(Tp[a], Tp[b], 0.82), 0.08), v0 = L2(w0, L2(Tp[a], Tp[b], 0.18), 0.52), v1 = L2(w1, L2(Tp[a], Tp[b], 0.82), 0.52);
          c.fillStyle = grey ? `rgba(150,150,150,${0.5 * lit})` : `rgba(255,214,140,${0.85 * lit})`; c.beginPath(); c.moveTo(u0[0], u0[1]); c.lineTo(u1[0], u1[1]); c.lineTo(v1[0], v1[1]); c.lineTo(v0[0], v0[1]); c.closePath(); c.fill(); }
      });
      c.fillStyle = grey ? '#8a8f9a' : '#2e3650'; c.beginPath(); Tp.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
      if (glow > 0) { c.save(); c.shadowColor = '#14c8c0'; c.shadowBlur = 24 * glow; c.strokeStyle = `rgba(63,227,217,${glow})`; c.lineWidth = 3; c.beginPath(); Tp.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke(); c.restore(); }
      const top = P(s.gx, s.gy, h);
      return { x: top[0], y: top[1] };
    },
    /** a small paper register (book) icon */
    book(c, x, y, s, rot, spine = '#c4261d', open = 0) {
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-20, -12, 44, 30);
      if (open > 0) { c.fillStyle = '#f3e6c4'; c.beginPath(); c.moveTo(0, -14); c.lineTo(-26 * open - 4, -18); c.lineTo(-26 * open - 4, 14); c.lineTo(0, 16); c.fill(); }
      c.fillStyle = '#efe1bd'; c.fillRect(-22, -16, 44, 30); c.fillStyle = spine; c.fillRect(-22, -16, 9, 30);
      c.strokeStyle = 'rgba(120,80,50,.45)'; c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-8, -9 + k * 6); c.lineTo(18, -9 + k * 6); c.stroke(); }
      c.restore();
    },
    wa(size = 120) { return `<img src="assets/marks/whatsapp.svg" style="width:${size}px;height:${size}px;display:block"/>`; },
  };
})();
