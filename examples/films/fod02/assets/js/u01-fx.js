// u01 FX additions (extends window.FX from r01-fx.js) — all seek-safe, driven from timeline time.
//   FX.slam(tl, el, t, o)            giant word slams down from the camera: scale 3→1, blur→0, squash, shake parent
//   FX.stamp(tl, el, t, o)           rubber stamp: drop from above at an angle, overshoot, ink ring burst
//   FX.confetti(tl, host, x, y, t, o) paper confetti + doodle stars with gravity, flutter and spin
//   FX.pings(tl, host, x, y, t, o)   broadcast radar pings (rings that leave on a rhythm)
//   FX.swing(tl, el, t, o)           pendulum on a pin: damped swing (signboards, tags)
//   FX.tears(tl, host, x, y, t, o)   cartoon tear drops that arc out and fall (satire)
//   FX.chars3D(el)                   wrap each char for per-letter 3D (returns spans)
//   FX.line(host, x1,y1,x2,y2, o)    an svg line/path you can trim with stroke-dashoffset (returns path)
(function () {
  const $ = (e) => (typeof e === 'string' ? document.querySelector(e) : e);
  const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  Object.assign(window.FX, {
    slam(tl, el, t, { from = 3.2, dur = 0.26, blur = 18, shakeHost = null, amp = 22, rot = 0 } = {}) {
      const e = $(el);
      tl.fromTo(e, { opacity: 0, scale: from, filter: `blur(${blur}px)`, rotation: rot * 2 }, { opacity: 1, scale: 1, filter: 'blur(0px)', rotation: rot, duration: dur, ease: 'power4.in', immediateRender: false }, t);
      tl.fromTo(e, { scaleY: 1, scaleX: 1 }, { scaleY: 0.86, scaleX: 1.08, duration: 0.06, ease: 'power2.out', yoyo: true, repeat: 1, immediateRender: false }, t + dur);
      if (shakeHost) MK.shake(tl, shakeHost, t + dur, { amp, dur: 0.35 });
    },
    stamp(tl, el, t, { rot = -12, dur = 0.22, host = null, color = 'rgba(227,38,29,.6)' } = {}) {
      const e = $(el);
      tl.fromTo(e, { opacity: 0, scale: 2.6, rotation: rot - 18, y: -60 }, { opacity: 1, scale: 1, rotation: rot, y: 0, duration: dur, ease: 'power4.in', immediateRender: false }, t);
      tl.to(e, { scale: 1.06, duration: 0.05, yoyo: true, repeat: 1 }, t + dur);
      if (host) { const r = e.getBoundingClientRect ? null : null; FX.shock(tl, host, e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2, t + dur, { n: 2, color, size: Math.max(e.offsetWidth, 300) * 2, width: 8, dur: 0.5 }); }
    },
    confetti(tl, host, x, y, t, { n = 60, seed = 4, colors = ['#ff7a1a', '#3ddc84', '#ffcf33', '#3b5bff', '#ffffff', '#ff4d6d'], power = 1300, gravity = 1900, dur = 2.2, spread = 2.2 } = {}) {
      const h = $(host), R = rng(seed * 131 + 7);
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'), w = 12 + R() * 16, star = R() > 0.85;
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: (star ? w : w * 0.45) + 'px', marginLeft: -w / 2 + 'px', background: star ? 'none' : colors[i % colors.length], borderRadius: star ? '0' : '3px', opacity: '0', pointerEvents: 'none', zIndex: 300 });
        if (star) d.innerHTML = `<svg width="${w}" height="${w}" viewBox="0 0 60 60"><path d="M30 4 L37 22 L56 23 L41 35 L46 54 L30 43 L14 54 L19 35 L4 23 L23 22 Z" fill="${colors[i % colors.length]}"/></svg>`;
        h.appendChild(d);
        const a = -Math.PI / 2 + (R() - 0.5) * spread, v = power * (0.45 + R() * 0.75), vx = Math.cos(a) * v, vy = Math.sin(a) * v, sp = (R() - 0.5) * 1600, fl = 6 + R() * 10, ph = R() * 6;
        MK.drive(tl, t, dur, (lt) => { const drag = Math.exp(-lt * 1.3), px = vx * (1 - drag) / 1.3 + Math.sin(lt * fl + ph) * 30 * lt, py = vy * (1 - drag) / 1.3 + 0.5 * gravity * lt * lt * 0.55; gsap.set(d, { x: px, y: py, rotation: sp * lt, scaleX: Math.cos(lt * fl + ph), opacity: lt <= 0 ? 0 : lt > dur * 0.75 ? 1 - (lt - dur * 0.75) / (dur * 0.25) : 1 }); });
      }
    },
    pings(tl, host, x, y, t, { n = 4, gap = 0.28, color = 'rgba(255,122,26,.8)', size = 1400, dur = 1.1, width = 8 } = {}) {
      for (let i = 0; i < n; i++) FX.shock(tl, host, x, y, t + i * gap, { n: 1, color, size, width, dur });
    },
    swing(tl, el, t, { amp = 24, dur = 2.4, freq = 2.2, decay = 2.2, origin = '50% 0%' } = {}) {
      const e = $(el); e.style.transformOrigin = origin;
      MK.drive(tl, t, dur, (lt) => gsap.set(e, { rotation: amp * Math.cos(lt * freq * Math.PI * 2) * Math.exp(-lt * decay) }));
    },
    tears(tl, host, x, y, t, { n = 6, seed = 2, color = '#7fd3ff', dur = 1.1, dir = 1 } = {}) {
      const h = $(host), R = rng(seed * 71 + 3);
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'), w = 16 + R() * 14;
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: w * 1.35 + 'px', marginLeft: -w / 2 + 'px', background: color, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', opacity: '0', pointerEvents: 'none', boxShadow: 'inset -4px -4px 0 rgba(0,0,0,.12)' });
        h.appendChild(d);
        const s = i % 2 ? -1 : 1, vx = s * dir * (160 + R() * 260), vy = -(300 + R() * 300), t0 = t + i * 0.12;
        MK.drive(tl, t0, dur, (lt) => gsap.set(d, { x: vx * lt, y: vy * lt + 0.5 * 2400 * lt * lt, rotation: s * 20, opacity: lt <= 0 ? 0 : lt > dur * 0.8 ? 1 - (lt - dur * 0.8) / (dur * 0.2) : 1 }));
      }
    },
    chars3D(el) {
      const e = $(el), txt = e.textContent; e.textContent = '';
      return [...txt].map((c) => { const s = document.createElement('span'); s.textContent = c; s.style.display = 'inline-block'; s.style.whiteSpace = 'pre'; e.appendChild(s); return s; });
    },
    line(host, d, { color = '#fff', width = 6, dash = true, z = 5 } = {}) {
      const h = $(host), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '1080'); svg.setAttribute('height', '1920'); svg.setAttribute('viewBox', '0 0 1080 1920');
      Object.assign(svg.style, { position: 'absolute', left: '0', top: '0', pointerEvents: 'none', zIndex: z, overflow: 'visible' });
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', width); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p); h.appendChild(svg);
      const L = p.getTotalLength ? p.getTotalLength() : 2000; if (dash) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; } p.L = L; return p;
    },
  });
})();
