// rest01 FX (window.RF) — every effect is a pure function of timeline time (seek-safe; no Math.random / rAF).
//   RF.flame(ctx, x, y, t, s)                flickering diya flame (layered teardrops + glow), closed form
//   RF.smoke(ctx, x, y, t, o)                incense smoke ribbons that curl with noise and thin out upward
//   RF.notes(tl, host, t, o)                 ₹500 notes raining with flutter (rotationX flip + sway + gravity)
//   RF.confetti(tl, host, x, y, t, o)        confetti burst (rects + ribbons) with gravity, spin, drag
//   RF.sparks(tl, host, x, y, t, o)          star sparkles that pop and twinkle out
//   RF.tear(tl, el, t, o)                    rips an element in two along a jagged seam, halves fly apart
//   RF.stamp(tl, el, t, o)                   rubber-stamp slam: from 3x, overshoot, ink bleed, jitter
//   RF.siren(ctx, t, o)                      rotating red warning beams + strobe
//   RF.glitch(tl, el, t, dur, o)             RGB-split slices that jump sideways (pure transforms)
//   RF.tears(ctx, x, y, t, o)                cartoon tears dripping from two eyes
//   RF.sweat(tl, host, x, y, t, o)           sweat drops flicking off a character
//   RF.coinRain(ctx, t, o)                   coins falling into a target (for "pet bharna")
//   RF.rays(ctx, x, y, t, o)                 god-rays from a point (vault, box, reveal)
//   RF.grain(ctx, t, amt)                    film grain + vignette overlay
(function () {
  const rng = (s) => { s = s % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  const nz = (x, seed = 0) => MK.noise(x, seed);
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  window.RF = {
    flame(c, x, y, t, s = 1, { alpha = 1 } = {}) {
      if (alpha <= 0) return;
      c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = alpha;
      const fl = 1 + nz(t * 9, 3) * 0.12, sw = nz(t * 5, 11) * 6;
      const g = c.createRadialGradient(0, -40, 4, 0, -40, 160); g.addColorStop(0, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, -40, 160 * fl, 0, Math.PI * 2); c.fill();
      const layer = (h, w, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(w, -h * 0.25, w * 0.6 + sw * 0.3, -h * 0.75, sw, -h * fl); c.bezierCurveTo(-w * 0.6 + sw * 0.3, -h * 0.75, -w, -h * 0.25, 0, 0); c.fill(); };
      layer(110, 34, 'rgba(255,110,20,.9)'); layer(84, 24, 'rgba(255,190,60,.95)'); layer(54, 14, 'rgba(255,250,220,1)');
      c.restore();
    },
    smoke(c, x, y, t, { n = 3, h = 520, col = '210,210,220', alpha = 0.55, spread = 40 } = {}) {
      for (let k = 0; k < n; k++) {
        const ox = (k - (n - 1) / 2) * spread * 0.5;
        for (let i = 0; i < 110; i++) {
          const p = i / 110, yy = y - p * h, a = alpha * (1 - p) * Math.min(1, p * 6);
          const xx = x + ox + nz(p * 3 - t * 0.6, k * 7) * 60 * p + Math.sin(p * 9 + t * 1.6 + k) * 18 * p;
          c.fillStyle = `rgba(${col},${(a * 0.1).toFixed(3)})`; c.beginPath(); c.arc(xx, yy, 10 + p * 46, 0, Math.PI * 2); c.fill();
        }
      }
    },
    notes(tl, host, t, { n = 16, seed = 4, x0 = 0, x1 = 1080, from = -300, to = 2200, dur = 2.4, src = 'assets/gen2/cash.png', w = 170, stagger = 0.05 } = {}) {
      const h = $(host), R = rng(seed * 31 + 7);
      for (let i = 0; i < n; i++) {
        const d = document.createElement('img'); d.src = src;
        Object.assign(d.style, { position: 'absolute', left: '0', top: '0', width: w + 'px', opacity: '0', pointerEvents: 'none', willChange: 'transform' });
        h.appendChild(d);
        const sx = x0 + R() * (x1 - x0), sy = from - R() * 400, sp = 0.6 + R() * 0.7, ph = R() * 6, at = t + i * stagger;
        MK.drive(tl, at, dur, (lt) => { const y = sy + (to - sy) * (lt / dur) * sp * 1.4; gsap.set(d, { x: sx + Math.sin(lt * 3 + ph) * 90, y, rotation: Math.sin(lt * 2.2 + ph) * 40, rotationX: Math.sin(lt * 5 + ph) * 70, opacity: lt <= 0 ? 0 : 1 }); });
        tl.set(d, { opacity: 0 }, at + dur);
      }
    },
    confetti(tl, host, x, y, t, { n = 60, seed = 9, power = 1500, gravity = 2400, dur = 1.8, colors = ['#ffb347', '#e2590f', '#3ddc84', '#ffffff', '#ff4b5c', '#7c4dff'] } = {}) {
      const h = $(host), R = rng(seed * 97 + 1);
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'), w = 10 + R() * 16;
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: w * (0.4 + R() * 0.5) + 'px', background: colors[i % colors.length], opacity: '0', borderRadius: '2px', pointerEvents: 'none' });
        h.appendChild(d);
        const a = -Math.PI / 2 + (R() - 0.5) * 2.4, v = power * (0.35 + R() * 0.75), vx = Math.cos(a) * v, vy = Math.sin(a) * v, sp = (R() - 0.5) * 1800, fl = 6 + R() * 10;
        MK.drive(tl, t, dur, (lt) => { const drag = Math.exp(-lt * 1.4); gsap.set(d, { x: vx * lt * drag, y: vy * lt * drag + 0.5 * gravity * lt * lt * 0.55, rotation: sp * lt, scaleY: Math.cos(lt * fl), opacity: lt <= 0 ? 0 : lt > dur * 0.8 ? (dur - lt) / (dur * 0.2) : 1 }); });
        tl.set(d, { opacity: 0 }, t + dur);
      }
    },
    sparks(tl, host, x, y, t, { n = 10, seed = 2, r = 220, col = '#ffe08a', size = 34, dur = 0.8 } = {}) {
      const h = $(host), R = rng(seed * 13 + 5);
      for (let i = 0; i < n; i++) {
        const d = document.createElement('div'), a = (i / n) * Math.PI * 2 + R() * 0.5, rr = r * (0.5 + R() * 0.6), s = size * (0.5 + R() * 0.8);
        d.innerHTML = `<svg width="${s}" height="${s}" viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" fill="${col}"/></svg>`;
        Object.assign(d.style, { position: 'absolute', left: x - s / 2 + 'px', top: y - s / 2 + 'px', opacity: '0', pointerEvents: 'none' });
        h.appendChild(d);
        tl.fromTo(d, { x: 0, y: 0, scale: 0, opacity: 1, rotation: 0 }, { x: Math.cos(a) * rr, y: Math.sin(a) * rr, scale: 1, rotation: 180, duration: dur * 0.5, ease: 'power3.out', immediateRender: false }, t + i * 0.012);
        tl.to(d, { scale: 0, opacity: 0, duration: dur * 0.5, ease: 'power2.in' }, t + dur * 0.5 + i * 0.012);
      }
    },
    tear(tl, el, t, { dx = 260, rot = 16, dur = 0.7, seed = 3, vertical = true, fall = 500 } = {}) {
      // the element is cloned; each half clipped by a jagged seam polygon; the original hides
      const e = $(el), R = rng(seed * 7 + 3), pts = [];
      for (let i = 0; i <= 14; i++) pts.push([50 + (R() - 0.5) * 9, (i / 14) * 100]);
      const left = 'polygon(0% 0%,' + pts.map(([x, y]) => `${x}% ${y}%`).join(',') + ',0% 100%)';
      const right = 'polygon(100% 0%,' + pts.map(([x, y]) => `${x}% ${y}%`).join(',') + ',100% 100%)';
      const L = e.cloneNode(true), Rr = e.cloneNode(true); [L, Rr].forEach((c) => { c.removeAttribute('id'); c.style.opacity = '0'; e.parentNode.appendChild(c); });
      L.style.clipPath = left; Rr.style.clipPath = right;
      tl.set([L, Rr], { opacity: 1 }, t); tl.set(e, { opacity: 0 }, t);
      tl.fromTo(L, { x: 0, y: 0, rotation: 0 }, { x: -dx, y: fall, rotation: -rot, duration: dur, ease: 'power2.in', immediateRender: false }, t);
      tl.fromTo(Rr, { x: 0, y: 0, rotation: 0 }, { x: dx, y: fall * 1.1, rotation: rot, duration: dur, ease: 'power2.in', immediateRender: false }, t);
      return { L, R: Rr };
    },
    stamp(tl, el, t, { rot = -12, from = 3.2, dur = 0.22 } = {}) {
      const e = $(el);
      tl.fromTo(e, { opacity: 0, scale: from, rotation: rot - 10 }, { opacity: 1, scale: 0.92, rotation: rot, duration: dur * 0.6, ease: 'power4.in', immediateRender: false }, t);
      tl.to(e, { scale: 1, duration: dur, ease: 'back.out(3)' }, t + dur * 0.6);
      MK.shake(tl, e, t + dur * 0.6, { amp: 10, dur: 0.25, rot: 2 });
    },
    siren(c, t, { W = 1080, H = 1920, x = 540, y = -60, alpha = 1, col = '255,40,60' } = {}) {
      if (alpha <= 0) return;
      const a0 = t * 4.4;
      for (let k = 0; k < 2; k++) {
        const a = a0 + k * Math.PI, g = c.createRadialGradient(x, y, 10, x, y, H * 1.2);
        g.addColorStop(0, `rgba(${col},${(0.55 * alpha).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, H * 1.3, a - 0.32, a + 0.32); c.closePath(); c.fill();
      }
      const strobe = Math.max(0, Math.sin(t * 22)) ** 8;
      c.fillStyle = `rgba(${col},${(0.12 * strobe * alpha).toFixed(3)})`; c.fillRect(0, 0, W, H);
    },
    glitch(tl, el, t, dur, { amp = 40, seed = 5 } = {}) {
      const e = $(el);
      MK.drive(tl, t, dur, (lt, p) => {
        const on = p < 1 && nz(lt * 40, seed) > -0.2, k = on ? 1 : 0;
        gsap.set(e, { x: nz(lt * 60, seed + 1) * amp * k, skewX: nz(lt * 50, seed + 2) * 12 * k, filter: on ? `drop-shadow(${(amp * 0.25).toFixed(0)}px 0 0 rgba(255,0,80,.8)) drop-shadow(${(-amp * 0.25).toFixed(0)}px 0 0 rgba(0,220,255,.8))` : 'none' });
      });
    },
    tears(c, x, y, t, { gap = 46, alpha = 1, rate = 1.6, col = '110,200,255' } = {}) {
      if (alpha <= 0) return;
      [-1, 1].forEach((sd) => {
        for (let i = 0; i < 4; i++) {
          const ph = ((t * rate + i / 4) % 1), yy = y + ph * 260, xx = x + sd * gap + sd * ph * 30;
          c.fillStyle = `rgba(${col},${(alpha * (1 - ph)).toFixed(3)})`;
          c.beginPath(); c.moveTo(xx, yy - 18); c.quadraticCurveTo(xx + 10, yy, xx, yy + 8); c.quadraticCurveTo(xx - 10, yy, xx, yy - 18); c.fill();
        }
      });
    },
    sweat(tl, host, x, y, t, { n = 6, seed = 8, dur = 0.7, every = 0.5, times = 4 } = {}) {
      const h = $(host), R = rng(seed);
      for (let r = 0; r < times; r++) for (let i = 0; i < n; i++) {
        const d = document.createElement('i'), s = 14 + R() * 12;
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: s + 'px', height: s * 1.4 + 'px', borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'linear-gradient(180deg,#d9f3ff,#6fc8ff)', opacity: '0', pointerEvents: 'none' });
        h.appendChild(d);
        const a = -Math.PI / 2 + (R() - 0.5) * 2.6, v = 380 + R() * 300, at = t + r * every + R() * 0.1;
        MK.drive(tl, at, dur, (lt) => gsap.set(d, { x: Math.cos(a) * v * lt, y: Math.sin(a) * v * lt + 1400 * lt * lt, opacity: lt <= 0 || lt >= dur * 0.95 ? 0 : 1 - lt / dur }));
      }
    },
    coinRain(c, t, { x = 540, y = 900, n = 26, seed = 4, alpha = 1, span = 1.4 } = {}) {
      if (alpha <= 0) return; const R = rng(seed);
      for (let i = 0; i < n; i++) {
        const sx = x + (R() - 0.5) * 900, delay = R() * span, sp = R();
        const p = Math.min(1, Math.max(0, (t - delay) / 0.6)); if (p <= 0 || p >= 1) continue;
        const e = p * p, cx = sx + (x - sx) * e, cy = -80 + (y + 80) * e, sc = 1 - p * 0.6;
        c.save(); c.translate(cx, cy); c.scale(Math.cos(t * 12 + sp * 6) * sc, sc); c.globalAlpha = alpha;
        c.fillStyle = '#ffcf33'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#b8860b'; c.lineWidth = 5; c.stroke();
        c.fillStyle = '#8a5a00'; c.font = '900 28px Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 0, 1); c.restore();
      }
    },
    rays(c, x, y, t, { n = 14, len = 1600, alpha = 1, col = '255,200,110', spin = 0.15, w = 0.09 } = {}) {
      if (alpha <= 0) return;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * spin, ww = w * (0.6 + 0.4 * Math.sin(i * 3.1 + t * 2));
        const g = c.createRadialGradient(x, y, 0, x, y, len); g.addColorStop(0, `rgba(${col},${(0.42 * alpha).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, len, a - ww, a + ww); c.closePath(); c.fill();
      }
    },
    grain(c, t, amt = 0.16, { W = 1080, H = 1920, vig = 0.55 } = {}) {
      const R = rng(Math.floor(t * 24) + 11);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${(R() * amt).toFixed(3)})`; c.fillRect(R() * W, R() * H, 2, 2); }
      if (vig > 0) { const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vig})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    },
  };
})();
