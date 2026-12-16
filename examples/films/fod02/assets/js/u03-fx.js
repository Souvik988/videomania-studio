// u03 FX additions (extends window.FX) — seek-safe: everything is a pure function of seed + the local time passed in.
//   FX.odo(host, text, o) → { el, set(p) }   a rolling 3D odometer: one drum per digit, rolls from 0 to the target text
//   FX.odoRun(tl, odo, t, dur)               drives it (staggered drums, overshoot + settle)
//   FX.finger(host, o) → el                  a 3D cartoon finger pointer (for taps on phones)
//   FX.press(tl, f, x, y, t, o)              finger glides to (x,y), presses (squash) and lifts
//   FX.coinRain(tl, host, t, o)              gold coins (png) rain + spin + bounce on a floor
//   FX.petals(c, lt, o)                      marigold petals falling (canvas, deterministic)
//   FX.rays(c, x, y, lt, o)                  rotating light rays behind a hero
//   FX.stream(c, pts, p, lt, o)              a glowing coin stream that flows along a polyline (p = 0..1 length drawn)
//   FX.block(el, text, o)                    giant extruded block type (face + depth + cast shadow) in one call
//   FX.wobble(tl, el, t, o)                  jelly squash/stretch wobble after a landing
//   FX.kick(tl, host, t, o)                  camera kick: a fast scale+rotate punch that settles
//   FX.ticker(tl, el, list, t, gap)          swaps text through a list (split-flap style)
(function () {
  const rng = (s) => { s = s % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  const $ = (e) => (typeof e === 'string' ? document.querySelector(e) : e);
  Object.assign(window.FX, {
    odo(host, text, { size = 160, color = '#fff', face = 'transparent', font = "'JB Mono', monospace", weight = 700, depth = '', gap = 2, pad = 0 } = {}) {
      const h = $(host), wrap = document.createElement('div');
      Object.assign(wrap.style, { display: 'inline-flex', alignItems: 'flex-start', gap: gap + 'px', lineHeight: '1', font: `${weight} ${size}px ${font}`, color, textShadow: depth, whiteSpace: 'nowrap' });
      const drums = [];
      [...text].forEach((ch, i) => {
        if (/[0-9]/.test(ch)) {
          const cell = document.createElement('span');
          Object.assign(cell.style, { display: 'inline-block', height: size * 1.06 + 'px', overflow: 'hidden', position: 'relative', background: face, borderRadius: size * 0.12 + 'px', padding: `0 ${pad}px` });
          const strip = document.createElement('span');
          Object.assign(strip.style, { display: 'flex', flexDirection: 'column', alignItems: 'center' });
          for (let k = 0; k <= 19; k++) { const d = document.createElement('span'); d.textContent = String(k % 10); d.style.height = size * 1.06 + 'px'; d.style.display = 'block'; strip.appendChild(d); }
          cell.appendChild(strip); wrap.appendChild(cell);
          drums.push({ strip, target: 10 + +ch, i });
        } else { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; wrap.appendChild(s); }
      });
      h.appendChild(wrap);
      const H = size * 1.06;
      return {
        el: wrap, drums,
        set(p) { // p 0..1 overall; each drum lands a little later than the one to its right (like a real meter)
          const n = drums.length;
          drums.forEach((d, k) => {
            const lag = (n - 1 - k) / Math.max(1, n) * 0.35, q = Math.max(0, Math.min(1, (p - lag * 0.6) / (1 - lag * 0.6)));
            const e = q >= 1 ? 1 : 1 - Math.pow(1 - q, 3) + Math.sin(q * Math.PI) * 0.04;
            const pos = d.target * e; d.strip.style.transform = `translateY(${(-pos * H).toFixed(1)}px)`;
            d.strip.style.filter = q > 0 && q < 0.85 ? `blur(${((1 - q) * 3).toFixed(1)}px)` : 'none';
          });
        },
      };
    },
    odoRun(tl, odo, t, dur) { odo.set(0); MK.drive(tl, t, dur, (lt, p) => odo.set(p)); },

    finger(host, { size = 220, skin = '#f1b98a', nail = '#ffe2cf', sleeve = '#1b1b22', z = 80 } = {}) {
      const f = document.createElement('div');
      Object.assign(f.style, { position: 'absolute', left: '0', top: '0', width: size + 'px', height: size * 1.6 + 'px', zIndex: z, opacity: '0', pointerEvents: 'none', transformOrigin: '18% 6%' });
      f.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 100 160" style="overflow:visible;filter:drop-shadow(-10px 24px 18px rgba(0,0,0,.4))">
        <path d="M18 8 Q18 0 26 0 Q34 0 34 8 L34 58 Q40 50 48 54 Q54 46 62 52 Q70 46 76 54 Q86 54 86 66 L86 104 Q86 128 70 140 L66 160 L22 160 L20 138 Q6 120 6 98 L6 74 Q6 64 18 66 Z" fill="${skin}" stroke="#c98a5e" stroke-width="2"/>
        <path d="M20 4 Q26 -1 32 4 L32 16 Q26 20 20 16 Z" fill="${nail}"/>
        <path d="M34 58 L34 80 M48 54 L48 80 M62 52 L62 82" stroke="#c98a5e" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="16" y="140" width="60" height="30" rx="8" fill="${sleeve}"/></svg>`;
      $(host).appendChild(f);
      return f;
    },
    press(tl, f, x, y, t, { from = [260, 520], dur = 0.32, hold = 0.12, out = [300, 640], size = 220 } = {}) {
      const ox = -size * 0.18, oy = -size * 0.02; // fingertip offset
      tl.fromTo(f, { opacity: 0, x: x + ox + from[0], y: y + oy + from[1], rotation: 18, scale: 1.1 }, { opacity: 1, x: x + ox, y: y + oy, rotation: -4, scale: 1, duration: dur, ease: 'power3.out', immediateRender: false }, t - dur);
      tl.to(f, { scale: 0.9, y: y + oy + 10, duration: 0.07, ease: 'power2.in' }, t);
      tl.to(f, { scale: 1, y: y + oy, duration: 0.14, ease: 'back.out(3)' }, t + 0.07 + hold);
      if (out) tl.to(f, { x: x + ox + out[0], y: y + oy + out[1], rotation: 14, opacity: 0, duration: 0.32, ease: 'power3.in' }, t + 0.24 + hold);
    },

    coinRain(tl, host, t, { n = 26, seed = 9, src = 'assets/gen/coin.png', x = [80, 1000], y0 = -200, floor = 1700, size = [60, 120], dur = 1.8, z = 60, spread = 0.6 } = {}) {
      const h = $(host), R = rng(seed);
      for (let i = 0; i < n; i++) {
        const im = document.createElement('img'), w = size[0] + R() * (size[1] - size[0]); im.src = src;
        Object.assign(im.style, { position: 'absolute', left: '0', top: '0', width: w + 'px', zIndex: z, opacity: '0', pointerEvents: 'none', filter: 'drop-shadow(0 10px 10px rgba(0,0,0,.35))' });
        h.appendChild(im);
        const px = x[0] + R() * (x[1] - x[0]), delay = R() * spread, g = 2600 + R() * 900, sp = (R() - 0.5) * 900, fl = floor - R() * 220, vx = (R() - 0.5) * 160;
        MK.drive(tl, t + delay, dur, (lt) => {
          let yy = y0 + 0.5 * g * lt * lt, bounce = 0;
          const tHit = Math.sqrt(Math.max(0, (fl - y0) * 2 / g));
          if (lt > tHit) { const u = lt - tHit, v0 = g * tHit * 0.32; bounce = Math.max(0, v0 * u - 0.5 * g * u * u); yy = fl - bounce; }
          gsap.set(im, { x: px + vx * lt, y: yy, rotation: sp * Math.min(lt, tHit + 0.2), scaleX: Math.cos(lt * 9 + i), opacity: lt <= 0 ? 0 : lt > dur * 0.85 ? (dur - lt) / (dur * 0.15) : 1 });
        });
      }
    },

    petals(c, lt, { n = 70, seed = 21, W = 1080, H = 1920, cols = ['#ff9f1a', '#ffc21a', '#ff6a00', '#ffd35a', '#e84a1a'], speed = 340, a = 1 } = {}) {
      const R = rng(seed);
      for (let i = 0; i < n; i++) {
        const x0 = R() * W, y0 = -100 - R() * 900, v = speed * (0.6 + R() * 0.8), sw = 40 + R() * 80, ph = R() * 6.28, sz = 12 + R() * 18, col = cols[i % cols.length], sp = (R() - 0.5) * 6;
        const y = y0 + v * lt; if (y > H + 40 || y < -60) continue;
        const x = x0 + Math.sin(lt * 1.6 + ph) * sw, rot = lt * sp + ph, fl = Math.abs(Math.cos(lt * 3 + ph));
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, 0.25 + fl * 0.75); c.globalAlpha = a;
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, sz, sz * 0.62, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-sz * 0.3, -sz * 0.15, sz * 0.35, sz * 0.18, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },

    rays(c, x, y, lt, { n = 18, r = 1400, col = 'rgba(255,220,140,.16)', speed = 0.12, width = 0.09 } = {}) {
      c.save(); c.translate(x, y); c.rotate(lt * speed); c.fillStyle = col;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a - width, a + width); c.closePath(); c.fill(); }
      c.restore();
    },

    stream(c, pts, p, lt, { col = '#ffc94a', glow = 'rgba(255,201,74,.55)', w = 16, coins = 14, coinR = 13, dash = 0 } = {}) {
      // total length
      const seg = []; let L = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
      const at = (s) => { let k = 0; while (k < seg.length - 1 && s > seg[k]) { s -= seg[k]; k++; } const f = Math.min(1, s / seg[k]); return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; };
      const vis = L * Math.max(0, Math.min(1, p)); if (vis <= 0) return;
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); let acc = 0;
      for (let i = 1; i < pts.length; i++) { if (acc + seg[i - 1] <= vis) { c.lineTo(pts[i][0], pts[i][1]); acc += seg[i - 1]; } else { const q = at(vis); c.lineTo(q[0], q[1]); break; } }
      c.shadowColor = glow; c.shadowBlur = 30; c.strokeStyle = glow; c.lineWidth = w * 2.2; c.stroke();
      c.shadowBlur = 0; c.strokeStyle = col; c.lineWidth = w; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = w * 0.25; c.setLineDash([18, 26]); c.lineDashOffset = -lt * 260; c.stroke(); c.setLineDash([]);
      for (let i = 0; i < coins; i++) {
        const s = ((lt * 300 + (i * L) / coins) % L); if (s > vis) continue; const [x, y] = at(s);
        c.fillStyle = '#ffd86a'; c.beginPath(); c.ellipse(x, y, coinR * Math.abs(Math.cos(lt * 7 + i)) + 2, coinR, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#b8860b'; c.lineWidth = 2.5; c.stroke();
      }
      c.restore();
    },

    block(el, text, { size = 200, color = '#fff', dark = '#7a3b00', n = 16, step = 1.7, font = 'Inter, sans-serif', weight = 900, ls = '-.06em' } = {}) {
      const e = $(el); if (text != null) e.textContent = text;
      Object.assign(e.style, { font: `${weight} ${size}px ${font}`, color, letterSpacing: ls, lineHeight: '1', whiteSpace: 'nowrap', textShadow: FX.depth(dark, n, step) });
      return e;
    },

    wobble(tl, el, t, { amt = 0.22, dur = 0.7 } = {}) {
      tl.fromTo(el, { scaleX: 1 + amt, scaleY: 1 - amt }, { scaleX: 1, scaleY: 1, duration: dur, ease: 'elastic.out(1.2, 0.35)', immediateRender: false }, t);
    },

    kick(tl, host, t, { s = 1.06, r = 1.4, dur = 0.5 } = {}) {
      tl.fromTo(host, { scale: s, rotation: r }, { scale: 1, rotation: 0, duration: dur, ease: 'elastic.out(1, 0.45)', immediateRender: false }, t);
    },

    ticker(tl, el, list, t, gap = 0.12) {
      const e = $(el), first = e.textContent;
      list.forEach((txt, i) => {
        tl.call(() => { e.textContent = txt; }, null, t + i * gap);
        tl.call(() => { e.textContent = i ? list[i - 1] : first; }, null, t + i * gap - 0.001);
        tl.fromTo(e, { rotationX: -80 }, { rotationX: 0, duration: gap * 0.9, ease: 'power2.out', immediateRender: false }, t + i * gap);
      });
    },
  });
})();
