// rest02 FX (window.RX) — every effect is a pure function of the time you pass in (seek-safe: no Math.random, no rAF).
//   RX.word(host, text, o)                 extruded 3D word: per-letter spans with a solid FX.depth side → { el, spans }
//   RX.slam(tl, el, t, o)                  from-giant slam: scale 3 → 1 with overshoot, blur off, squash, returns impact t
//   RX.slamLetters(tl, spans, t, o)        letter-by-letter slams with random tilt
//   RX.blast(tl, spans, t, o)              letters blown outward (rotation, scale, fade)
//   RX.steam(ctx, x, y, t, o)              rising steam wisps (sine-bent, fading), for food / kitchen / chai
//   RX.speed(ctx, cx, cy, t, o)            anime speed lines converging on a point (radial streaks, seeded)
//   RX.lines(ctx, t, o)                    horizontal motion streaks (a fast pass across the frame)
//   RX.beam(ctx, x0, y0, x1, y1, t, o)     a scanner beam fan from a phone camera to a target + a sweeping bar
//   RX.rings(ctx, x, y, t, o)              expanding ping rings (drawn, seek-safe)
//   RX.ghost(host, src, n, o) → draw(pts)  motion-trail ghosts of an image along recent positions
//   RX.path(pts, p)                        point on a polyline at progress p (arc-length)
//   RX.money(ctx, pts, t, o)               ₹ coins streaming along a polyline (flow of money)
//   RX.vignette(ctx, a), RX.grain(ctx, t, amt)
//   RX.chip(text, o) → element             a pill label that never overflows (nowrap, font sized to fit)
//   RX.burstImgs(tl, host, x, y, t, srcs, o)  image debris burst (coins / food / confetti) with gravity + spin
(function () {
  const rng = (s) => { s = s % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const RX = (window.RX = {
    rng, clamp,
    word(host, text, { size = 140, color = '#fff', dark = '#5a0010', depth = 12, step = 1.2, weight = 900, family = 'Inter', ls = -0.04, glow = '' } = {}) {
      const w = document.createElement('div');
      Object.assign(w.style, { position: 'absolute', whiteSpace: 'nowrap', font: `${weight} ${size}px ${family}, sans-serif`, letterSpacing: ls + 'em', color, lineHeight: 1 });
      const spans = [...text].map((c) => { const s = document.createElement('span'); s.textContent = c; s.style.display = 'inline-block'; s.style.whiteSpace = 'pre'; s.style.textShadow = FX.depth(dark, depth, step, 0.5, 1) + (glow ? ', ' + glow : ''); w.appendChild(s); return s; });
      host.appendChild(w); return { el: w, spans };
    },
    slam(tl, el, t, { from = 3, rot = 0, y = 0, dur = 0.16, blur = 14 } = {}) {
      tl.fromTo(el, { opacity: 0, scale: from, rotation: rot, y, filter: `blur(${blur}px)` }, { opacity: 1, scale: 1, rotation: 0, y: 0, filter: 'blur(0px)', duration: dur, ease: 'power4.in', immediateRender: false }, t);
      tl.fromTo(el, { scaleY: 1, scaleX: 1 }, { scaleY: 0.82, scaleX: 1.12, duration: 0.06, ease: 'power2.out', immediateRender: false }, t + dur);
      tl.to(el, { scaleY: 1, scaleX: 1, duration: 0.4, ease: 'elastic.out(1,0.4)' }, t + dur + 0.06);
      return t + dur;
    },
    slamLetters(tl, spans, t, { stagger = 0.04, seed = 3, from = 3.2, rot = 40, dur = 0.12 } = {}) {
      const R = rng(seed);
      spans.forEach((s, i) => { const r = (R() - 0.5) * rot * 2; tl.fromTo(s, { opacity: 0, scale: from, rotation: r, y: -30 }, { opacity: 1, scale: 1, rotation: 0, y: 0, duration: dur, ease: 'power4.in', immediateRender: false }, t + i * stagger); });
      return t + (spans.length - 1) * stagger + dur;
    },
    blast(tl, spans, t, { power = 1000, seed = 9, dur = 0.5, up = 200 } = {}) {
      const R = rng(seed), n = spans.length;
      spans.forEach((s, i) => { const a = (i / Math.max(1, n - 1) - 0.5) * 2.6 - Math.PI / 2, d = power * (0.7 + R() * 0.6); tl.fromTo(s, { x: 0, y: 0, rotation: 0, opacity: 1, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 - up, rotation: (R() - 0.5) * 600, opacity: 0, scale: 1.5, duration: dur, ease: 'power3.in', immediateRender: false }, t + R() * 0.06); });
    },
    steam(ctx, x, y, t, { n = 5, h = 220, w = 60, a = 0.35, seed = 2, color = '255,255,255' } = {}) {
      const R = rng(seed); ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const ph = R() * 10, sp = 0.5 + R() * 0.5, off = (R() - 0.5) * w;
        const life = ((t * sp + ph) % 2.2) / 2.2;
        ctx.beginPath();
        for (let k = 0; k <= 16; k++) { const q = k / 16, yy = y - (life * 0.4 + q * 0.6) * h, xx = x + off + Math.sin(q * 5 + t * 2 + ph) * 16 * q; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.strokeStyle = `rgba(${color},${(a * Math.sin(life * Math.PI)).toFixed(3)})`; ctx.lineWidth = 10 + 10 * life; ctx.stroke();
      }
      ctx.restore();
    },
    speed(ctx, cx, cy, t, { n = 60, r0 = 260, r1 = 1300, a = 0.5, seed = 4, color = '255,255,255', width = 5 } = {}) {
      const R = rng(seed); ctx.save();
      for (let i = 0; i < n; i++) { const ang = R() * Math.PI * 2, ph = R(), sp = 2 + R() * 3, q = (t * sp + ph) % 1, rr0 = r0 + (r1 - r0) * q * 0.6, len = 80 + R() * 260; ctx.strokeStyle = `rgba(${color},${(a * (1 - q)).toFixed(3)})`; ctx.lineWidth = width * (0.4 + R()); ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * rr0, cy + Math.sin(ang) * rr0); ctx.lineTo(cx + Math.cos(ang) * (rr0 + len), cy + Math.sin(ang) * (rr0 + len)); ctx.stroke(); }
      ctx.restore();
    },
    lines(ctx, t, { n = 40, dir = 1, a = 0.4, seed = 6, color = '255,255,255', y0 = 0, y1 = 1920 } = {}) {
      const R = rng(seed); ctx.save();
      for (let i = 0; i < n; i++) { const y = y0 + R() * (y1 - y0), sp = 3000 + R() * 3000, len = 120 + R() * 400, x = ((t * sp + R() * 2000) % 1600) - 260; const xx = dir > 0 ? x : 1080 - x; ctx.strokeStyle = `rgba(${color},${(a * (0.3 + R() * 0.7)).toFixed(3)})`; ctx.lineWidth = 2 + R() * 5; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx - dir * len, y); ctx.stroke(); }
      ctx.restore();
    },
    beam(ctx, x0, y0, x1, y1, t, { w = 220, a = 0.5, color = '127,231,255', p = 1 } = {}) {
      if (p <= 0) return; ctx.save();
      const nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1, ux = nx / L, uy = ny / L;
      const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(${color},${a * 0.9 * p})`); g.addColorStop(1, `rgba(${color},${a * 0.25 * p})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + ux * w / 2, y1 + uy * w / 2); ctx.lineTo(x1 - ux * w / 2, y1 - uy * w / 2); ctx.closePath(); ctx.fill();
      const s = (Math.sin(t * 9) + 1) / 2, bx = x1 + ux * w * (s - 0.5), by = y1 + uy * w * (s - 0.5);
      ctx.strokeStyle = `rgba(${color},${0.95 * p})`; ctx.lineWidth = 6; ctx.shadowColor = `rgba(${color},1)`; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
    },
    rings(ctx, x, y, t, { n = 3, period = 0.9, r0 = 20, r1 = 260, color = '255,255,255', width = 6, a = 0.8 } = {}) {
      ctx.save();
      for (let i = 0; i < n; i++) { const q = ((t / period) + i / n) % 1; ctx.strokeStyle = `rgba(${color},${(a * (1 - q)).toFixed(3)})`; ctx.lineWidth = width * (1 - q * 0.6); ctx.beginPath(); ctx.arc(x, y, r0 + (r1 - r0) * q, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    },
    ghost(host, src, n = 5, { w = 300, op = 0.35 } = {}) {
      const G = []; for (let i = 0; i < n; i++) { const g = document.createElement('img'); g.src = src; Object.assign(g.style, { position: 'absolute', left: '0', top: '0', width: w + 'px', opacity: '0', pointerEvents: 'none', filter: 'blur(2px) saturate(1.4)' }); host.appendChild(g); G.push(g); }
      return (pts, on = true) => G.forEach((g, i) => { const p = pts[i]; if (!p || !on) { g.style.opacity = '0'; return; } gsap.set(g, { x: p.x, y: p.y, rotation: p.r || 0, scaleX: p.sx || 1, opacity: op * (1 - i / n) }); });
    },
    path(pts, p) {
      const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
      let want = clamp(p) * tot; for (let i = 0; i < seg.length; i++) { if (want <= seg[i] || i === seg.length - 1) { const q = seg[i] ? want / seg[i] : 0, a = pts[i], b = pts[i + 1]; return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; } want -= seg[i]; }
      return { x: pts[0][0], y: pts[0][1], ang: 0 };
    },
    money(ctx, pts, t, { n = 14, speed = 0.6, size = 26, a = 1, on = 1 } = {}) {
      if (on <= 0) return; ctx.save();
      for (let i = 0; i < n; i++) { const q = (t * speed + i / n) % 1, p = RX.path(pts, q), fade = Math.min(1, q * 6, (1 - q) * 6) * a * on; const r = size * (0.85 + 0.15 * Math.sin(t * 8 + i));
        ctx.globalAlpha = fade; const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, 2, p.x, p.y, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffcf33'); g.addColorStop(1, '#c08a00'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * Math.abs(Math.cos(t * 6 + i)) + 4, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(122,74,0,.9)'; ctx.font = `900 ${Math.round(r)}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (Math.abs(Math.cos(t * 6 + i)) > 0.4) ctx.fillText('₹', p.x, p.y + 1); }
      ctx.restore();
    },
    vignette(ctx, a = 0.6) { const g = ctx.createRadialGradient(540, 960, 400, 540, 960, 1200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920); },
    grain(ctx, t, amt = 0.05) { const R = rng(1 + Math.floor(t * 24)); ctx.save(); ctx.globalAlpha = amt; for (let i = 0; i < 900; i++) { ctx.fillStyle = R() > 0.5 ? '#fff' : '#000'; ctx.fillRect(R() * 1080, R() * 1920, 2, 2); } ctx.restore(); },
    chip(text, { bg = '#fff', ink = '#111', size = 40, h = 80, maxW = 900, pad = 32, weight = 900 } = {}) {
      const c = document.createElement('div');
      const fs = Math.min(size, ((maxW - pad * 2) / Math.max(1, text.length)) * 1.75);
      Object.assign(c.style, { position: 'absolute', height: h + 'px', padding: `0 ${pad}px`, borderRadius: h / 2 + 'px', background: bg, color: ink, font: `${weight} ${fs.toFixed(0)}px Inter, sans-serif`, display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: maxW + 'px', boxShadow: '0 16px 30px rgba(0,0,0,.35)' });
      c.textContent = text; return c;
    },
    burstImgs(tl, host, x, y, t, srcs, { n = 12, seed = 7, size = [50, 110], power = 1100, gravity = 2600, dur = 1.2, spin = 720 } = {}) {
      const R = rng(seed); const h = typeof host === 'string' ? document.querySelector(host) : host;
      for (let i = 0; i < n; i++) {
        const im = document.createElement('img'); im.src = srcs[i % srcs.length]; const s = size[0] + R() * (size[1] - size[0]);
        Object.assign(im.style, { position: 'absolute', left: x - s / 2 + 'px', top: y - s / 2 + 'px', width: s + 'px', opacity: '0', pointerEvents: 'none' }); h.appendChild(im);
        const a = -Math.PI / 2 + (R() - 0.5) * 2.4, v = power * (0.5 + R() * 0.6), vx = Math.cos(a) * v, vy = Math.sin(a) * v, rs = (R() - 0.5) * spin;
        MK.drive(tl, t, dur, (lt) => { gsap.set(im, { x: vx * lt, y: vy * lt + 0.5 * gravity * lt * lt, rotation: rs * lt, opacity: lt > 0 && lt < dur - 0.02 ? Math.min(1, (dur - lt) * 4) : 0 }); });
        tl.set(im, { opacity: 0 }, t + dur);
      }
    },
  });
})();
