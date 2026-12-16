/*
 * OpsGen motion kit — UI / SaaS motion design (extends window.MK).
 * Timing defaults follow Material 3 (emphasized 500 ms on-screen, emphasized-decelerate 400 ms enter,
 * emphasized-accelerate 200 ms exit; standard 300/250/200 ms for small utility moves) and the rule
 * "one thing demands attention at a time": choreography staggers 40–80 ms, the hero element moves last/most.
 *
 *   MK.EASE.emph / emphIn / emphOut / std / stdIn / stdOut   Material-style curves for GSAP
 *   MK.cardStack     cards fan out of a stack, then re-stack (card stacking)
 *   MK.bento         bento grid cells pop/flip in from a point, hero cell expands
 *   MK.glass / MK.neu   glassmorphism and neumorphic surface styles (+ animated light sweep on glass)
 *   MK.hud           HUD: rotating segmented rings, ticks, a scanning arc and live readouts (SVG)
 *   MK.terminal      a terminal types commands at a human cadence, prints output lines, cursor blinks
 *   MK.codeType      code types in with syntax colours and a caret
 *   MK.pipeline      steps light up in order, connectors fill, a token travels through
 *   MK.skeleton      skeleton placeholders shimmer, then content swaps in
 *   MK.cursorPath    cursor choreography: flies a bezier, hovers, clicks (press + ripple), drags
 *   MK.sharedElement interface morph: an element flies/resizes from its box in screen A to its box in screen B
 *   MK.floatUI       floating UI: cards drift in depth with parallax and breathing shadows
 *   MK.press         micro-interaction: press squash + ripple + state swap
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  const $$ = (q) => (typeof q === 'string' ? [...document.querySelectorAll(q)] : Array.isArray(q) ? q : [...q]);
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };
  const bez = (x1, y1, x2, y2) => (p) => { let a = p; for (let i = 0; i < 8; i++) { const x = 3 * (1 - a) ** 2 * a * x1 + 3 * (1 - a) * a * a * x2 + a ** 3 - p; const dx = 3 * (1 - a) ** 2 * x1 + 6 * (1 - a) * a * (x2 - x1) + 3 * a * a * (1 - x2); if (Math.abs(dx) < 1e-6) break; a -= x / dx; } a = Math.max(0, Math.min(1, a)); return 3 * (1 - a) ** 2 * a * y1 + 3 * (1 - a) * a * a * y2 + a ** 3; };
  MK.EASE = { emph: bez(0.2, 0, 0, 1), emphIn: bez(0.3, 0, 0.8, 0.15), emphOut: bez(0.05, 0.7, 0.1, 1), std: bez(0.2, 0, 0, 1), stdIn: bez(0.3, 0, 1, 1), stdOut: bez(0, 0, 0, 1) };

  MK.cardStack = (tl, cards, t, { fan = 160, rot = 7, hold = 1.2, restack = true } = {}) => {
    const C = $$(cards), mid = (C.length - 1) / 2;
    C.forEach((c, i) => { tl.fromTo(c, { y: 0, rotation: 0, scale: 1 - (C.length - i) * 0.03 }, { y: (i - mid) * fan, rotation: (i - mid) * rot, scale: 1, duration: 0.5, ease: MK.EASE.emph }, t + i * 0.05); });
    if (restack) C.forEach((c, i) => tl.to(c, { y: 0, rotation: 0, scale: 1 - (C.length - i) * 0.03, duration: 0.4, ease: MK.EASE.emphIn }, t + 0.5 + hold + (C.length - i) * 0.04));
  };

  MK.bento = (tl, cells, t, { from = 'center', hero = null, flip = true } = {}) => {
    const C = $$(cells);
    tl.fromTo(C, flip ? { rotationY: -90, scale: 0.8, opacity: 0 } : { scale: 0, opacity: 0 }, { rotationY: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', transformPerspective: 1200, stagger: { each: 0.06, from } }, t);
    if (hero != null) tl.to(C[hero], { scale: 1.06, duration: 0.3, ease: MK.EASE.emphOut, yoyo: true, repeat: 1 }, t + 0.6 + C.length * 0.06);
  };

  MK.glass = (el, { tint = 'rgba(255,255,255,.16)', blur = 22, border = 'rgba(255,255,255,.35)' } = {}) => { const e = $(el); Object.assign(e.style, { background: tint, backdropFilter: `blur(${blur}px) saturate(1.4)`, webkitBackdropFilter: `blur(${blur}px)`, border: `1.5px solid ${border}`, boxShadow: '0 30px 60px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.4)', overflow: 'hidden', position: e.style.position || 'absolute' }); return e; };
  MK.sweep = (tl, el, t, { dur = 0.7, width = 120, color = 'rgba(255,255,255,.5)' } = {}) => { const e = $(el), s = document.createElement('i'); s.style.cssText = `position:absolute;top:-50%;left:0;width:${width}px;height:200%;background:linear-gradient(90deg,transparent,${color},transparent);transform:rotate(20deg);pointer-events:none;display:block;opacity:0`; e.appendChild(s); tl.fromTo(s, { x: -width * 2, opacity: 1 }, { x: e.offsetWidth + width * 2, duration: dur, ease: 'power2.inOut' }, t); tl.set(s, { opacity: 0 }, t + dur); };
  MK.neu = (el, { base = '#e6e9ef', depth = 16 } = {}) => { const e = $(el); Object.assign(e.style, { background: base, boxShadow: `${depth}px ${depth}px ${depth * 2}px rgba(0,0,0,.18), -${depth}px -${depth}px ${depth * 2}px rgba(255,255,255,.85)` }); return e; };

  MK.hud = (tl, svg, cx, cy, t, dur, { r = 260, color = '#00e5ff', readouts = [] } = {}) => {
    const s = $(svg), g = svgEl('g', { opacity: 0 }, s);
    const ring = (rad, w, dash, op) => svgEl('circle', { cx, cy, r: rad, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-dasharray': dash, opacity: op }, g);
    const r1 = ring(r, 6, '40 14', 0.9), r2 = ring(r * 0.82, 14, '4 10', 0.6), r3 = ring(r * 1.18, 3, '200 40 10 40', 0.5);
    const arc = svgEl('path', { d: `M${cx} ${cy - r * 0.62} A${r * 0.62} ${r * 0.62} 0 0 1 ${cx + r * 0.62} ${cy}`, fill: 'none', stroke: color, 'stroke-width': 18, 'stroke-linecap': 'round', opacity: 0.85 }, g);
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 10 : 24; svgEl('line', { x1: cx + Math.cos(a) * (r * 1.3), y1: cy + Math.sin(a) * (r * 1.3), x2: cx + Math.cos(a) * (r * 1.3 + l), y2: cy + Math.sin(a) * (r * 1.3 + l), stroke: color, 'stroke-width': 3, opacity: 0.6 }, g); }
    const txt = readouts.map((rd, i) => { const tx = svgEl('text', { x: cx, y: cy + r * 1.55 + i * 44, 'text-anchor': 'middle', fill: color, 'font-size': 34, 'font-family': "'JB Mono', monospace", 'font-weight': 700 }, g); return [tx, rd]; });
    tl.fromTo(g, { opacity: 0, scale: 0.6, transformOrigin: `${cx}px ${cy}px` }, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' }, t);
    MK.drive(tl, t, dur, (lt) => { [[r1, 20], [r2, -35], [r3, 9]].forEach(([e, sp]) => e.setAttribute('transform', `rotate(${lt * sp} ${cx} ${cy})`)); arc.setAttribute('transform', `rotate(${lt * 140} ${cx} ${cy})`); txt.forEach(([tx, rd]) => { tx.textContent = typeof rd === 'function' ? rd(lt) : rd; }); });
  };

  MK.terminal = (tl, el, lines, t, { cps = 28, prompt = '$ ', outDelay = 0.25, color = '#d7ffe8', promptColor = '#25d366' } = {}) => {
    const e = $(el); e.style.whiteSpace = 'pre-wrap'; let at = t; const states = [];
    lines.forEach((ln) => { const typed = ln.cmd != null; const text = typed ? ln.cmd : ln.out; const d = typed ? text.length / cps : 0.05; states.push({ at, typed, text, d }); at += d + (typed ? outDelay : 0.08); });
    MK.drive(tl, t, at - t + 1, (lt) => {
      const now = t + lt; let out = '';
      states.forEach((s) => { if (now < s.at) return; const k = s.typed ? Math.min(s.text.length, Math.floor((now - s.at) * cps)) : s.text.length; out += s.typed ? `<span style="color:${promptColor}">${prompt}</span>${s.text.slice(0, k)}` : `<span style="opacity:.8">${s.text}</span>`; out += '\n'; });
      const blink = Math.floor(lt * 2) % 2 === 0; e.innerHTML = out.replace(/\n$/, '') + `<span style="display:inline-block;width:.6em;height:1em;vertical-align:-.12em;background:${color};opacity:${blink ? 1 : 0}"></span>`; 
    });
    return at;
  };

  MK.codeType = (tl, el, code, t, { cps = 40, theme = { kw: '#ff7ab2', str: '#ffc82e', num: '#7cdcff', com: '#7a8a80', fn: '#25d366' } } = {}) => {
    const e = $(el); e.style.whiteSpace = 'pre';
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const TOK = /(\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*"|`[^`]*`)|\b(const|let|var|function|return|await|async|import|from|export|if|else|new|for|while)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()/g;
    const color = (s) => { let out = '', last = 0; s.replace(TOK, (m, com, str, kw, num, fn, at) => { out += esc(s.slice(last, at)); const c = com ? theme.com : str ? theme.str : kw ? theme.kw : num ? theme.num : theme.fn; out += `<span style="color:${c}">${esc(m)}</span>`; last = at + m.length; return m; }); return out + esc(s.slice(last)); };
    const dur = code.length / cps;
    MK.drive(tl, t, dur + 0.8, (lt) => { const k = Math.min(code.length, Math.floor(lt * cps)); e.innerHTML = color(code.slice(0, k)) + `<span style="border-left:3px solid #fff;margin-left:1px;opacity:${Math.floor(lt * 2) % 2 ? 0 : 1}"></span>`; });
    return dur;
  };

  MK.pipeline = (tl, steps, connectors, t, { each = 0.45, on = '#25d366' } = {}) => {
    const S = $$(steps), Cn = $$(connectors);
    S.forEach((s, i) => { tl.fromTo(s, { scale: 0.9, opacity: 0.35 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, t + i * each); tl.fromTo(s, { boxShadow: '0 0 0 0 rgba(0,0,0,0)' }, { boxShadow: `0 0 0 6px ${on}`, duration: 0.2 }, t + i * each + 0.1); if (Cn[i]) tl.fromTo(Cn[i], { scaleX: 0 }, { scaleX: 1, transformOrigin: '0 50%', duration: each * 0.8, ease: 'power2.inOut' }, t + i * each + 0.2); });
  };

  MK.skeleton = (tl, blocks, content, t, dur, { swap = true } = {}) => {
    const B = $$(blocks);
    B.forEach((b) => { b.style.background = 'linear-gradient(90deg,#e8e8e8 25%,#f6f6f6 50%,#e8e8e8 75%)'; b.style.backgroundSize = '300% 100%'; });
    MK.drive(tl, t, dur, (lt) => B.forEach((b, i) => { b.style.backgroundPosition = `${100 - ((lt * 1.1 + i * 0.07) % 1) * 200}% 0`; }));
    if (swap) { tl.to(B, { opacity: 0, duration: 0.2, stagger: 0.03 }, t + dur); tl.fromTo($$(content), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: MK.EASE.emphOut, stagger: 0.05 }, t + dur + 0.1); }
  };

  /** cursor flies through points (bezier through waypoints), clicks at given times with press + ripple */
  MK.cursorPath = (tl, cursor, pts, t, dur, { clicks = [], ripple = null, ease = 'power2.inOut' } = {}) => {
    const c = $(cursor), path = MK.bezier(pts.length >= 4 ? pts : [pts[0], pts[0], pts[pts.length - 1], pts[pts.length - 1]]);
    MK.followPath(tl, c, path, t, dur, { ease });
    clicks.forEach((ct) => { tl.fromTo(c, { scale: 1 }, { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1, ease: 'power2.in', immediateRender: false }, ct); if (ripple) { const r = $(ripple); tl.fromTo(r, { scale: 0.2, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, ct); } });
  };

  /** element moves from the box of A to the box of B (FLIP, measured at build) */
  MK.sharedElement = (tl, el, boxA, boxB, t, { dur = 0.5, ease = MK.EASE.emph, radius = null } = {}) => {
    const e = $(el); Object.assign(e.style, { position: 'absolute', left: boxA[0] + 'px', top: boxA[1] + 'px', width: boxA[2] + 'px', height: boxA[3] + 'px' });
    tl.fromTo(e, { left: boxA[0], top: boxA[1], width: boxA[2], height: boxA[3], borderRadius: radius ? radius[0] : undefined }, { left: boxB[0], top: boxB[1], width: boxB[2], height: boxB[3], borderRadius: radius ? radius[1] : undefined, duration: dur, ease }, t);
  };

  MK.floatUI = (tl, cards, t, dur, { depth = [0.4, 1, 0.7], amp = 18, freq = 0.5 } = {}) => {
    const C = $$(cards);
    MK.drive(tl, t, dur, (lt) => C.forEach((c, i) => { const d = depth[i % depth.length]; gsap.set(c, { y: Math.sin(lt * freq * 2 * Math.PI + i) * amp * d, rotationX: Math.sin(lt * freq * 2 + i) * 4 * d, rotationY: Math.cos(lt * freq * 2 + i) * 6 * d, transformPerspective: 1200, boxShadow: `0 ${30 + 20 * Math.sin(lt * freq * 6 + i)}px ${60 * d + 20}px rgba(0,0,0,.22)` }); }));
  };

  MK.press = (tl, btn, t, { ripple = null, swapOut = null, swapIn = null, color = null } = {}) => {
    const b = $(btn); tl.fromTo(b, { scale: 1 }, { scale: 0.93, duration: 0.08, yoyo: true, repeat: 1, ease: 'power2.in', immediateRender: false }, t);
    if (ripple) tl.fromTo($(ripple), { scale: 0.3, opacity: 1 }, { scale: 2.6, opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, t);
    if (swapOut) tl.fromTo($(swapOut), { y: 0, opacity: 1 }, { y: -60, opacity: 0, duration: 0.2, ease: MK.EASE.emphIn, immediateRender: false }, t + 0.15);
    if (swapIn) tl.fromTo($(swapIn), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(2)', immediateRender: false }, t + 0.25);
    if (color) tl.to(b, { backgroundColor: color, duration: 0.25 }, t + 0.25);
  };
})();
