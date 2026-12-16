// grc01 film library (window.GF) — grocery-network motion pieces. Seek-safe: every draw is a pure function of the time passed in.
//   GF.clamp GF.lerp GF.E(ease) GF.R(seed) GF.div(host, css, html)   GF.img(host, name, css) → <img> in a positioned div
//   GF.word(host, text, o)       extruded block word, per-char spans {el, chars}  (o: size, color, side, depth, font)
//   GF.shop(host, o)             3D shop facade: signboard (real text), awning, rolling shutter, glowing interior with Codex
//                                packshots on shelves {el, sign, shutter, glow, setShutter(p), setLight(p), setSign(on)}
//   GF.radar(c, cx, cy, r, lt, o)    radar sweep + rings on a 2D canvas
//   GF.link(c, a, b, p, o)       glowing network link drawn to progress p (with a travelling spark)
//   GF.rays(c, cx, cy, lt, o)    volumetric god-rays          GF.dust(c, lt, o) floating dust motes in a beam
//   GF.rain(c, lt, o)            night drizzle streaks        GF.grain(c, seed, amt) film grain
//   GF.vignette(c, amt)          GF.bokeh(c, lt, o) warm out-of-focus street lights
//   GF.coinSpin(el, lt, speed)   3D coin spin (rotateY + edge thickness via scaleX shading)
//   GF.counter(el, v, fmt)       sets an odometer-like number
//   GF.flash(tl, el, t, o)       white flash + fade     GF.kick(tl, el, t, o) camera kick (shake decay)
//   GF.letters(tl, chars, t, o)  per-letter 3D drop-in (rotX from -90, y from -200, bounce, stagger)
//   GF.stamp(tl, el, t, o)       stamp slam (scale 3 → 1, rotate, squash, shake)
(function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const R = (s0) => { let s = (Math.abs(Math.floor(s0)) * 7919 + 104729) % 2147483647 || 1; const f = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; f(); f(); return f; };
  const E = (n) => gsap.parseEase(n);
  const css = `
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-700-latin.woff2');font-weight:700}
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-400-latin.woff2');font-weight:400}
  .gf-word{position:absolute;white-space:nowrap;font-weight:900;letter-spacing:-.03em;line-height:.9;transform-style:preserve-3d}
  .gf-word span{display:inline-block;transform-origin:50% 90%;backface-visibility:hidden}
  .gf-shop{position:absolute;transform-origin:50% 100%;transform-style:preserve-3d}
  .gf-shop .wall{position:absolute;inset:0;border-radius:14px 14px 0 0;background:linear-gradient(180deg,var(--w1),var(--w2));box-shadow:inset 0 -40px 60px rgba(0,0,0,.45),0 40px 80px rgba(0,0,0,.45)}
  .gf-shop .sign{position:absolute;left:5%;right:5%;top:4%;height:17%;border-radius:12px;background:var(--sb);display:flex;align-items:center;justify-content:center;font:900 var(--fs) Inter,sans-serif;color:var(--st);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.4),inset 0 -6px 0 rgba(0,0,0,.18);border:5px solid rgba(255,255,255,.18)}
  .gf-shop .sign small{display:block;font-size:.42em;font-weight:800;opacity:.75;letter-spacing:.12em}
  .gf-shop .awn{position:absolute;left:2%;right:2%;top:22%;height:9%;background:repeating-linear-gradient(90deg,var(--a1) 0 60px,var(--a2) 60px 120px);clip-path:polygon(0 0,100% 0,97% 100%,3% 100%);box-shadow:0 14px 18px rgba(0,0,0,.35)}
  .gf-shop .door{position:absolute;left:7%;right:7%;top:32%;bottom:0;overflow:hidden;border-radius:6px 6px 0 0;background:#1b140c}
  .gf-shop .in{position:absolute;inset:0;background:radial-gradient(90% 80% at 50% 30%,#fff2cf,#e0a752 55%,#5a3410)}
  .gf-shop .shelf{position:absolute;left:4%;right:4%;height:3%;background:linear-gradient(#8a5a2b,#5b3816);box-shadow:0 6px 8px rgba(0,0,0,.35)}
  .gf-shop .row{position:absolute;left:5%;right:5%;display:flex;justify-content:space-around;align-items:flex-end}
  .gf-shop .row img{height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))}
  .gf-shop .shut{position:absolute;left:0;right:0;top:0;height:100%;background:repeating-linear-gradient(180deg,#9aa1a8 0 14px,#6f767d 14px 17px,#b8bec4 17px 30px);box-shadow:inset 0 -12px 0 #4a5056;transform-origin:50% 0}
  .gf-shop .glow{position:absolute;left:-20%;right:-20%;top:30%;height:110%;background:radial-gradient(50% 40% at 50% 10%,rgba(255,214,130,.55),rgba(255,214,130,0));mix-blend-mode:screen;pointer-events:none}
  `;
  const addCss = () => { if (document.getElementById('gf-css')) return; const s = document.createElement('style'); s.id = 'gf-css'; s.textContent = css; document.head.appendChild(s); };
  const div = (host, style = '', html = '') => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;' + style; d.innerHTML = html; host.appendChild(d); return d; };

  addCss();
  window.GF = {
    clamp, lerp, R, E, div,
    img(host, name, style = '') { const d = div(host, style, `<img src="assets/gen/${name}.png" style="width:100%;height:100%;object-fit:contain;display:block"/>`); return d; },
    depth(dark = '#000', n = 14, step = 1.6, dx = 1, dy = 1) { const a = []; for (let i = 1; i <= n; i++) a.push(`${(i * step * dx).toFixed(1)}px ${(i * step * dy).toFixed(1)}px 0 ${dark}`); a.push(`${n * step * dx * 1.6}px ${n * step * dy * 2.2}px ${n * 2.2}px rgba(0,0,0,.45)`); return a.join(','); },
    word(host, text, { left = 0, top = 0, width = 1080, size = 160, color = '#fff', side = '#000', depth = 14, align = 'center', font = 'Inter', z = 10, ls = '-.03em' } = {}) {
      addCss();
      const el = div(host, `left:${left}px;top:${top}px;width:${width}px;text-align:${align};z-index:${z}`);
      el.className = 'gf-word';
      el.style.font = `900 ${size}px ${font},sans-serif`; el.style.color = color; el.style.letterSpacing = ls;
      el.innerHTML = [...text].map((c) => c === ' ' ? '<span>&nbsp;</span>' : `<span style="text-shadow:${GF.depth(side, depth, size / 110, 1, 1)}">${c}</span>`).join('');
      return { el, chars: [...el.querySelectorAll('span')] };
    },
    shop(host, { left = 140, top = 500, w = 800, h = 1000, name = 'SHARMA KIRANA', sub = 'GENERAL STORE · EST 1998', fs = 62, sb = '#ffd23f', st = '#3a1d00', w1 = '#c9472e', w2 = '#7d2414', a1 = '#ffd23f', a2 = '#e8392b', items = ['milk', 'bread', 'atta', 'oil', 'rice', 'chai', 'biscuit', 'butter', 'noodles'], z = 3 } = {}) {
      addCss();
      const el = div(host, `left:${left}px;top:${top}px;width:${w}px;height:${h}px;z-index:${z}`); el.className = 'gf-shop';
      el.style.setProperty('--w1', w1); el.style.setProperty('--w2', w2); el.style.setProperty('--sb', sb); el.style.setProperty('--st', st); el.style.setProperty('--a1', a1); el.style.setProperty('--a2', a2); el.style.setProperty('--fs', fs + 'px');
      const rows = [items.slice(0, 3), items.slice(3, 6), items.slice(6, 9)];
      el.innerHTML = `<div class="wall"></div><div class="sign"><div style="text-align:center;line-height:1">${name}<small>${sub}</small></div></div><div class="awn"></div>
        <div class="door"><div class="in"></div>${rows.map((r, i) => `<div class="row" style="top:${8 + i * 30}%;height:22%">${r.map((k) => `<img src="assets/gen/${k}.png"/>`).join('')}</div><div class="shelf" style="top:${30 + i * 30}%"></div>`).join('')}<div class="shut"></div></div><div class="glow"></div>`;
      const sign = el.querySelector('.sign'), shutter = el.querySelector('.shut'), glow = el.querySelector('.glow'), inn = el.querySelector('.in');
      return { el, sign, shutter, glow,
        setShutter(p) { shutter.style.transform = `scaleY(${(1 - clamp(p)).toFixed(3)})`; },
        setLight(p) { glow.style.opacity = clamp(p).toFixed(3); inn.style.filter = `brightness(${(0.35 + 0.75 * clamp(p)).toFixed(3)})`; },
        setSign(on) { sign.style.filter = on ? 'none' : 'brightness(.35) saturate(.4)'; sign.style.boxShadow = on ? '0 0 40px 6px rgba(255,210,63,.45),0 10px 24px rgba(0,0,0,.4)' : '0 10px 24px rgba(0,0,0,.4)'; } };
    },
    radar(c, cx, cy, r, lt, { col = '200,245,60', speed = 2.4, rings = 4 } = {}) {
      for (let i = 1; i <= rings; i++) { c.strokeStyle = `rgba(${col},${0.12 + 0.05 * i})`; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, (r * i) / rings, 0, 6.2832); c.stroke(); }
      const a = lt * speed; const g = c.createConicGradient ? c.createConicGradient(a - 0.9, cx, cy) : null;
      if (g) { g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.14, `rgba(${col},.42)`); g.addColorStop(0.145, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, 0, 6.2832); c.fill(); }
      c.strokeStyle = `rgba(${col},.9)`; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
      return a;
    },
    link(c, a, b, p, { col = '#c8f53c', w = 4, lift = 0.25, spark = true, glow = 18 } = {}) {
      if (p <= 0) return null;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * lift;
      const pt = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1]];
      c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = glow; c.beginPath();
      const n = 40, k = clamp(p); for (let i = 0; i <= n * k; i++) { const q = pt(i / n); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke();
      let s = null; if (spark && k < 1) { s = pt(k); c.fillStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], w * 2.2, 0, 6.2832); c.fill(); }
      c.restore(); return s || pt(k);
    },
    rays(c, cx, cy, lt, { n = 9, len = 1900, col = '255,230,170', a = 0.10, spread = 0.9 } = {}) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const ang = Math.PI / 2 + (i / (n - 1) - 0.5) * spread + Math.sin(lt * 0.6 + i) * 0.02; const w = 0.025 + 0.02 * Math.sin(i * 3.1 + lt * 0.8);
        const g = c.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); g.addColorStop(0, `rgba(${col},${a * 1.8})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang - w) * len, cy + Math.sin(ang - w) * len); c.lineTo(cx + Math.cos(ang + w) * len, cy + Math.sin(ang + w) * len); c.fill(); }
      c.restore();
    },
    dust(c, lt, { n = 70, seed = 4, x0 = 0, x1 = 1080, y0 = 0, y1 = 1920, col = '255,240,210', size = 3 } = {}) {
      const r = R(seed); for (let i = 0; i < n; i++) { const bx = lerp(x0, x1, r()), by = lerp(y0, y1, r()), sp = 6 + r() * 20, ph = r() * 6.28, s = size * (0.4 + r());
        const x = bx + Math.sin(lt * 0.5 + ph) * 24, y = by - ((lt * sp) % (y1 - y0)); const yy = y < y0 ? y + (y1 - y0) : y; c.fillStyle = `rgba(${col},${0.25 + 0.5 * Math.abs(Math.sin(lt + ph))})`; c.beginPath(); c.arc(x, yy, s, 0, 6.2832); c.fill(); }
    },
    rain(c, lt, { n = 110, seed = 9, col = '180,210,255', a = 0.35, len = 46, speed = 2400, wind = -0.18 } = {}) {
      const r = R(seed); c.save(); c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = 2;
      for (let i = 0; i < n; i++) { const x0 = r() * 1300 - 110, ph = r(), y = ((lt * speed * (0.7 + 0.6 * r()) + ph * 2200) % 2200) - 140, x = x0 + y * wind; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len * wind, y + len); c.stroke(); }
      c.restore();
    },
    bokeh(c, lt, { n = 26, seed = 12, cols = ['255,190,90', '255,120,60', '120,200,255', '255,230,160'], y0 = 0, y1 = 1920, a = 0.22, r0 = 30, r1 = 110 } = {}) {
      const r = R(seed); c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const x = r() * 1080 + Math.sin(lt * 0.3 + i) * 14, y = lerp(y0, y1, r()), rr = lerp(r0, r1, r()), col = cols[i % cols.length];
        const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.7, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 6.2832); c.fill(); }
      c.restore();
    },
    grain(c, seed, amt = 0.07, w = 1080, h = 1920) { const r = R(seed); c.save(); for (let i = 0; i < 900; i++) { c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${amt})` : `rgba(0,0,0,${amt})`; c.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); } c.restore(); },
    vignette(c, amt = 0.6, w = 1080, h = 1920) { const g = c.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${amt})`); c.fillStyle = g; c.fillRect(0, 0, w, h); },
    coinSpin(el, lt, speed = 6) { const a = lt * speed; const sx = Math.cos(a); gsap.set(el, { scaleX: Math.abs(sx) < 0.08 ? 0.08 * Math.sign(sx || 1) : sx, filter: `brightness(${(0.75 + 0.35 * Math.abs(Math.sin(a + 0.6))).toFixed(2)})` }); },
    counter(el, v, fmt = (x) => Math.round(x).toLocaleString('en-IN')) { el.textContent = fmt(v); },
    flash(tl, el, t, { a = 0.9, dur = 0.35 } = {}) { tl.fromTo(el, { opacity: a }, { opacity: 0, duration: dur, ease: 'power2.out', immediateRender: false }, t); },
    kick(tl, el, t, { amp = 28, dur = 0.5, rot = 1.2 } = {}) {
      const o = { k: 0 };
      tl.fromTo(o, { k: 1 }, { k: 0, duration: dur, ease: 'power2.out', immediateRender: false, onUpdate() { const k = o.k, ph = (1 - k) * 40; gsap.set(el, { x: Math.sin(ph) * amp * k, y: Math.cos(ph * 1.3) * amp * 0.7 * k, rotation: Math.sin(ph * 0.8) * rot * k }); }, onComplete() { gsap.set(el, { x: 0, y: 0, rotation: 0 }); } }, t);
    },
    letters(tl, chars, t, { stagger = 0.045, dur = 0.55, y = -260, rx = -95, ease = 'back.out(2.2)' } = {}) {
      chars.forEach((s, i) => tl.fromTo(s, { y, rotationX: rx, opacity: 0, scale: 1.4 }, { y: 0, rotationX: 0, opacity: 1, scale: 1, duration: dur, ease, immediateRender: false }, t + i * stagger));
    },
    stamp(tl, el, t, { from = 3, rot = -10, dur = 0.32 } = {}) {
      tl.fromTo(el, { scale: from, opacity: 0, rotation: rot - 14 }, { scale: 1, opacity: 1, rotation: rot, duration: dur, ease: 'power4.in', immediateRender: false }, t)
        .fromTo(el, { scaleY: 0.82, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 0.35, ease: 'elastic.out(1.2,.4)', immediateRender: false }, t + dur);
    },
  };
})();
