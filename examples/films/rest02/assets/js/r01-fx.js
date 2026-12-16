// r01 shared motion FX (window.FX) — all seek-safe (driven from timeline time)
//   FX.orbit(host, text, opts) → { el, draw(angleDeg, tiltDeg) }   3D text ring circling an object (front letters bright, back dim)
//   FX.extrude(el, { depth, color, step })                         solid 3D type: stacked copies behind the face
//   FX.shock(tl, host, x, y, t, opts)                              expanding shockwave rings
//   FX.debris(tl, host, x, y, t, opts)                             chunks with gravity + spin (concrete / paper / coins)
//   FX.sweep(host) → draw(p)                                       diagonal light sweep across a host
//   FX.counter(tl, el, from, to, t, dur, fmt)                      odometer with a per-digit flip (y jitter)
(function () {
  const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  window.FX = {
    orbit(host, text, { cx = 540, cy = 960, r = 360, size = 64, color = '#fff', font = '900', tilt = 72, spacing = 1, ry = 0.38 } = {}) {
      // projected by hand (no CSS 3D): a ring in a horizontal plane seen from `tilt` degrees above. Letters billboard to camera,
      // scale with depth, and their z-index flips above / below `front` (put the circled object at z-index 100).
      const ring = document.createElement('div');
      Object.assign(ring.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', pointerEvents: 'none' });
      const chars = [...text], N = chars.length, S = [];
      chars.forEach((c, i) => {
        const s = document.createElement('span'); s.textContent = c;
        Object.assign(s.style, { position: 'absolute', left: '0', top: '0', font: `${font} ${size}px Inter, sans-serif`, color, whiteSpace: 'pre', width: size + 'px', marginLeft: -size / 2 + 'px', marginTop: -size * 0.6 + 'px', textAlign: 'center' });
        ring.appendChild(s); S.push({ s, a: (i / N) * 360 * spacing });
      });
      host.appendChild(ring);
      return {
        el: ring,
        /** angle = ring spin (deg), t = elevation (deg; 90 = top-down), op = global opacity, x/y = centre override */
        draw(angle, t = tilt, op = 1, x = cx, y = cy) {
          const el = (t * Math.PI) / 180, sE = Math.sin(el) * ry * 2.6, cE = Math.cos(el);
          S.forEach(({ s, a }) => {
            const rad = ((a + angle) * Math.PI) / 180, z = Math.cos(rad), px = x + Math.sin(rad) * r, py = y + z * r * sE, k = 1600 / (1600 - z * r * cE);
            s.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${k.toFixed(3)})`;
            s.style.opacity = String(op * (0.25 + 0.75 * (z * 0.5 + 0.5)));
            s.style.zIndex = z >= 0 ? String(200 + Math.round(z * 50)) : String(40 + Math.round(z * 30));
            s.style.filter = z < -0.3 ? `blur(${(-z * 2.2).toFixed(1)}px)` : 'none';
          });
        },
      };
    },
    extrude(el, { depth = 14, color = '#7a1410', step = 2 } = {}) {
      const e = typeof el === 'string' ? document.querySelector(el) : el;
      const shadows = []; for (let i = 1; i <= depth; i++) shadows.push(`${(i * step * 0.5).toFixed(1)}px ${(i * step).toFixed(1)}px 0 ${color}`);
      shadows.push(`${depth * step * 0.6}px ${depth * step * 1.4}px ${depth * 2}px rgba(0,0,0,.45)`);
      e.style.textShadow = shadows.join(',');
    },
    shock(tl, host, x, y, t, { n = 3, color = 'rgba(255,255,255,.8)', size = 900, dur = 0.7, width = 10 } = {}) {
      const h = typeof host === 'string' ? document.querySelector(host) : host;
      for (let i = 0; i < n; i++) {
        const r = document.createElement('i');
        Object.assign(r.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px', margin: `${-size / 2}px 0 0 ${-size / 2}px`, borderRadius: '50%', border: `${width}px solid ${color}`, boxSizing: 'border-box', opacity: '0', pointerEvents: 'none' });
        h.appendChild(r);
        tl.fromTo(r, { opacity: 0.95, scale: 0.03 }, { opacity: 0, scale: 1, duration: dur + i * 0.15, ease: 'power3.out', immediateRender: false }, t + i * 0.07);
      }
    },
    debris(tl, host, x, y, t, { n = 18, seed = 3, colors = ['#8d8d92', '#6b6b70', '#b3b0aa'], size = [14, 46], power = 900, gravity = 2600, dur = 1.4, src = null } = {}) {
      const h = typeof host === 'string' ? document.querySelector(host) : host, R = rng(seed * 977 + 13);
      for (let i = 0; i < n; i++) {
        const d = document.createElement(src ? 'img' : 'i'), w = size[0] + R() * (size[1] - size[0]);
        if (src) d.src = src;
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: (src ? w : w * (0.5 + R() * 0.6)) + 'px', marginLeft: -w / 2 + 'px', background: src ? 'none' : colors[i % colors.length], borderRadius: src ? '0' : (R() * 6) + 'px', opacity: '0', pointerEvents: 'none', objectFit: 'contain' });
        h.appendChild(d);
        const a = -Math.PI / 2 + (R() - 0.5) * 2.6, v = power * (0.4 + R() * 0.8), vx = Math.cos(a) * v, vy = Math.sin(a) * v, sp = (R() - 0.5) * 1400;
        tl.set(d, { opacity: 1 }, t);
        MK.drive(tl, t, dur, (lt) => gsap.set(d, { x: vx * lt, y: vy * lt + 0.5 * gravity * lt * lt, rotation: sp * lt, opacity: lt <= 0 ? 0 : lt > dur * 0.8 ? 1 - (lt - dur * 0.8) / (dur * 0.2) : 1 }));
        tl.set(d, { opacity: 0 }, t + dur); // hard end: a jumped seek never leaves a chunk frozen on screen
      }
    },
    sweep(host, { width = 260, color = 'rgba(255,255,255,.35)' } = {}) {
      const h = typeof host === 'string' ? document.querySelector(host) : host, s = document.createElement('i');
      Object.assign(s.style, { position: 'absolute', top: '-40%', left: '0', width: width + 'px', height: '180%', background: `linear-gradient(90deg, transparent, ${color}, transparent)`, transform: 'rotate(18deg)', pointerEvents: 'none', opacity: '0' });
      if (getComputedStyle(h).overflow !== 'hidden') h.style.overflow = 'hidden';
      h.appendChild(s);
      return (p) => { s.style.opacity = p > 0 && p < 1 ? '1' : '0'; s.style.left = (-width + p * (h.offsetWidth + width * 2)) + 'px'; };
    },
    counter(tl, el, from, to, t, dur, fmt = (v) => Math.round(v)) {
      const e = typeof el === 'string' ? document.querySelector(el) : el; let last = '';
      MK.drive(tl, t, dur, (lt, p) => { const v = from + (to - from) * gsap.parseEase('power3.out')(p), s = String(fmt(v)); if (s !== last) { e.textContent = s; last = s; } gsap.set(e, { y: p < 1 ? Math.sin(lt * 60) * 3 * (1 - p) : 0 }); });
    },
  };
})();
