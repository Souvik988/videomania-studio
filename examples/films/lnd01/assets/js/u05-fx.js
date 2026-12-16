// u05 "Beech wali seat" — film library (U5). Seat prop, brand blocks, mascot pose-swapper, neon sign, brush X, word pops,
// toll packets, speed lines, halftone. Everything is seek-safe: drives set state from local time only.
(function () {
  const clamp = (v) => Math.max(0, Math.min(1, v)), lerp = (a, b, t) => a + (b - a) * t;
  const R = (s0) => { let s = (Math.abs(Math.floor(s0)) * 7919 + 104729) % 2147483647 || 1; const f = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; f(); f(); f(); return f; };
  const css = `
  .u5-logo { position: absolute; display: grid; place-items: center; border-radius: 44px; overflow: hidden; white-space: nowrap; }
  .u5-logo.zomato { background: linear-gradient(160deg, #f04452, #c81d2c); box-shadow: inset 0 0 0 6px rgba(255,255,255,.12), 0 18px 0 #7d0f19, 0 46px 60px rgba(0,0,0,.5); }
  .u5-logo.zomato b { font: italic 900 150px/1 Inter, sans-serif; color: #fff; letter-spacing: -.06em; }
  .u5-logo.uber { background: linear-gradient(160deg, #1b1b1f, #000); box-shadow: inset 0 0 0 6px rgba(255,255,255,.08), 0 18px 0 #333, 0 46px 60px rgba(0,0,0,.55); }
  .u5-logo.uber b { font: 600 168px/1 Inter, sans-serif; color: #fff; letter-spacing: -.04em; }
  .u5-logo small { position: absolute; bottom: 26px; font: 900 22px Inter; letter-spacing: .3em; color: rgba(255,255,255,.75); }
  .u5-seat { position: absolute; transform-origin: 50% 100%; }
  .u5-seat img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; object-position: 50% 100%; filter: drop-shadow(0 30px 40px rgba(0,0,0,.55)); }
  .u5-seat .sh { position: absolute; left: 10%; right: 10%; bottom: -26px; height: 60px; border-radius: 50%; background: radial-gradient(ellipse, rgba(0,0,0,.6), rgba(0,0,0,0) 70%); }
  .u5-seat .gl { position: absolute; left: -30%; right: -30%; top: -10%; bottom: -10%; border-radius: 50%; background: radial-gradient(ellipse, rgba(255,201,74,.45), rgba(255,122,26,0) 62%); opacity: 0; }
  .u5-m { position: absolute; transform-origin: 50% 100%; }
  .u5-m img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; object-position: 50% 100%; opacity: 0; }
  .u5-neon { position: absolute; white-space: nowrap; font: 900 96px Inter, sans-serif; letter-spacing: .08em; color: #fff; padding: 8px 34px; border-radius: 22px; border: 6px solid currentColor; }
  .u5-pop { display: inline-block; opacity: 0; }
  .u5-half { background-image: radial-gradient(rgba(0,0,0,.18) 22%, transparent 24%); background-size: 16px 16px; }
  `;
  let injected = false;
  const inject = () => { if (injected) return; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); injected = true; };
  const div = (host, cls, html = '', style = '') => { inject(); const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (style) d.style.cssText = style; host.appendChild(d); return d; };

  window.U5 = {
    clamp, lerp, R,
    div,
    /** brand-styled block (CSS recreation of the wordmark style, for commentary) */
    logo(host, kind, { left = 0, top = 0, w = 600, h = 300, sub = '' } = {}) {
      const word = kind === 'zomato' ? 'zomato' : 'Uber';
      return div(host, 'u5-logo ' + kind, `<b>${word}</b>${sub ? `<small>${sub}</small>` : ''}`, `left:${left}px;top:${top}px;width:${w}px;height:${h}px;`);
    },
    /** the hero seat: image + contact shadow + glow; returns {el, glow} */
    seat(host, { left = 290, top = 700, w = 500, h = 750, z = 50, src = 'assets/gen/seat.png' } = {}) {
      const el = div(host, 'u5-seat', `<div class="gl"></div><div class="sh"></div><img src="${src}"/>`, `left:${left}px;top:${top}px;width:${w}px;height:${h}px;z-index:${z};opacity:0;`);
      return { el, glow: el.querySelector('.gl'), shadow: el.querySelector('.sh') };
    },
    /** mascot with several poses stacked; drive with .show(name, k) each frame (k = pop progress 0..1) */
    mascot(host, poses, { left = 0, top = 1100, w = 420, h = 620, z = 300 } = {}) {
      const el = div(host, 'u5-m', poses.map((p) => `<img data-p="${p}" src="assets/gen/${p}.png"/>`).join(''), `left:${left}px;top:${top}px;width:${w}px;height:${h}px;z-index:${z};`);
      const imgs = [...el.querySelectorAll('img')];
      return {
        el,
        show(name, k = 1) {
          imgs.forEach((im) => { im.style.opacity = im.dataset.p === name ? '1' : '0'; });
          const s = k >= 1 ? 1 : 1 + Math.sin(k * Math.PI) * 0.12, sy = k >= 1 ? 1 : 1 - Math.sin(k * Math.PI * 2) * 0.08;
          gsap.set(el, { scaleX: s, scaleY: s * sy });
        },
        hide() { imgs.forEach((im) => { im.style.opacity = '0'; }); },
      };
    },
    /** neon sign; flicker(lt, on) returns brightness for a given local time */
    neon(host, text, { left = 0, top = 0, color = '#ff3d4f', size = 96, z = 60 } = {}) {
      const el = div(host, 'u5-neon', text, `left:${left}px;top:${top}px;color:${color};font-size:${size}px;z-index:${z};opacity:0;`);
      el.set = (b, lt = 0) => {
        const c = color;
        el.style.opacity = String(0.25 + 0.75 * b);
        el.style.textShadow = b > 0.5 ? `0 0 12px ${c}, 0 0 34px ${c}, 0 0 80px ${c}` : 'none';
        el.style.boxShadow = b > 0.5 ? `0 0 18px ${c}, inset 0 0 18px ${c}, 0 0 70px ${c}` : 'none';
        el.style.color = b > 0.5 ? '#fff' : c; el.style.borderColor = c;
      };
      el.flick = (lt, t0) => { if (lt < t0) return 0; const q = lt - t0; if (q > 0.7) return 1; const r = R(900 + Math.floor(q * 30))(); return r > 0.45 ? 1 : 0; };
      return el;
    },
    /** brush-stroke red X drawn over a box (svg, stroke-dash) — set(p) 0..1 */
    xmark(host, { left = 0, top = 0, w = 400, h = 400, color = '#ff2d3d', width = 46, z = 80 } = {}) {
      inject();
      const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
      s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${w}px;height:${h}px;z-index:${z};overflow:visible;filter:drop-shadow(0 8px 0 rgba(90,0,8,.6));`;
      const mk = (d) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', width); p.setAttribute('stroke-linecap', 'round'); s.appendChild(p); const L = Math.hypot(w, h) * 1.1; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return [p, L]; };
      const a = mk(`M ${w * 0.1} ${h * 0.12} Q ${w * 0.5} ${h * 0.46} ${w * 0.9} ${h * 0.9}`), b = mk(`M ${w * 0.88} ${h * 0.1} Q ${w * 0.46} ${h * 0.52} ${w * 0.12} ${h * 0.9}`);
      host.appendChild(s);
      s.set = (p) => { const p1 = clamp(p * 2), p2 = clamp(p * 2 - 1); a[0].style.strokeDashoffset = a[1] * (1 - p1); b[0].style.strokeDashoffset = b[1] * (1 - p2); };
      s.set(0);
      return s;
    },
    /** word pops: spans pop on their times (scale overshoot + rise) */
    pops(tl, spans, times, { y = 40, s0 = 0.4 } = {}) {
      spans.forEach((sp, i) => tl.fromTo(sp, { opacity: 0, scale: s0, y }, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'back.out(3)', immediateRender: false }, times[i]));
    },
    /** canvas: speed lines toward a centre */
    speed(c, lt, { cx = 540, cy = 960, n = 60, col = 'rgba(255,255,255,.5)', seed = 11, r0 = 380 } = {}) {
      for (let i = 0; i < n; i++) {
        const r = R(seed + i * 7), a = r() * 6.283, sp = 0.6 + r() * 1.4, ph = (lt * sp * 2 + r()) % 1;
        const d0 = r0 + ph * 900, d1 = d0 + 120 + r() * 240;
        c.strokeStyle = col; c.lineWidth = 2 + r() * 5; c.globalAlpha = 1 - ph;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * d0, cy + Math.sin(a) * d0); c.lineTo(cx + Math.cos(a) * d1, cy + Math.sin(a) * d1); c.stroke();
      }
      c.globalAlpha = 1;
    },
    /** canvas: glowing packets travelling along a polyline; p0..p1 window, each packet carries a label */
    packets(c, pts, lt, { n = 6, speed = 0.6, col = '#ffc94a', r = 16, label = '' } = {}) {
      const segs = []; let L = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); L += l; }
      for (let k = 0; k < n; k++) {
        let d = ((lt * speed + k / n) % 1) * L, i = 0;
        while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
        const t = d / segs[i], x = lerp(pts[i][0], pts[i + 1][0], t), y = lerp(pts[i][1], pts[i + 1][1], t);
        c.save(); c.shadowColor = col; c.shadowBlur = 26; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.restore();
        if (label) { c.save(); c.font = '900 20px Inter'; c.fillStyle = '#2a1405'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 1); c.restore(); }
      }
    },
    /** canvas: radial burst rays */
    burst(c, x, y, p, { n = 16, r = 900, col = 'rgba(255,201,74,.5)', w = 0.07, rot = 0 } = {}) {
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.globalAlpha = 1 - p;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * r * (0.4 + p), Math.sin(a - w) * r * (0.4 + p)); c.lineTo(Math.cos(a + w) * r * (0.4 + p), Math.sin(a + w) * r * (0.4 + p)); c.fill(); }
      c.restore();
    },
  };
})();
