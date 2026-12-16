/*
 * OpsGen motion kit — animated data visualisation (extends window.MK). SVG/DOM, seek-safe, story-first:
 * every chart builds in the order the voice explains it, numbers count with odometers, the key value lands with a
 * hit (scale punch + colour), axes and labels never animate louder than the data.
 *
 *   MK.bars           vertical bars grow in a staggered wave from the baseline, counters ride their tops
 *   MK.barRace        horizontal bar chart race: values change at keyframes, bars re-rank (y) and re-size
 *   MK.lineChart      line draws left→right (trim path), area fills under it, a dot rides the head with a label
 *   MK.donut          segments draw one after another around the ring; centre counter
 *   MK.radial         radial progress ring to a %, with counter
 *   MK.heatmap        grid cells colour in with a stagger from a point (calendar / intensity)
 *   MK.sankey         flows between two columns drawn as ribbons, width = value
 *   MK.network        nodes pop, edges draw, packets travel along edges (layout baked by force simulation)
 *   MK.timelineViz    an axis draws and events pop on their dates
 *   MK.mapRoute       a dashed route draws between pins, a vehicle rides it, distance counts
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };
  const fmtN = (v, d = 0, pre = '', suf = '') => pre + Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }) + suf;

  MK.bars = (tl, svg, values, t, { x = 120, y = 1500, w = 840, h = 700, gap = 0.28, colors = ['#2a4bff'], hot = null, hotColor = '#ff5a1f', labels = [], fmt = (v) => fmtN(v), stagger = 0.08, dur = 0.7, font = 40 } = {}) => {
    const s = $(svg), max = Math.max(...values), bw = (w / values.length) * (1 - gap), step = w / values.length;
    el('line', { x1: x - 20, y1: y, x2: x + w + 20, y2: y, stroke: 'currentColor', 'stroke-width': 4, opacity: 0.35 }, s);
    values.forEach((v, i) => {
      const bh = (v / max) * h, bx = x + i * step + (step - bw) / 2, col = i === hot ? hotColor : colors[i % colors.length];
      const r = el('rect', { x: bx, y: y - bh, width: bw, height: bh, rx: 14, fill: col }, s); r.style.transformOrigin = `${bx + bw / 2}px ${y}px`;
      const lab = el('text', { x: bx + bw / 2, y: y - bh - 18, 'text-anchor': 'middle', 'font-size': font, 'font-weight': 900, fill: col, 'font-family': 'Inter, sans-serif' }, s);
      if (labels[i]) { const lb = el('text', { x: bx + bw / 2, y: y + font + 10, 'text-anchor': 'middle', 'font-size': font * 0.7, 'font-weight': 700, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, s); lb.textContent = labels[i]; }
      tl.fromTo(r, { scaleY: 0 }, { scaleY: 1, duration: dur, ease: 'back.out(1.4)' }, t + i * stagger);
      MK.drive(tl, t + i * stagger, dur, (lt, p) => { const e = gsap.parseEase('power3.out')(p); lab.textContent = fmt(v * e); lab.setAttribute('y', y - bh * gsap.parseEase('back.out(1.4)')(p) - 18); });
      if (i === hot) tl.fromTo(r, { scaleX: 1 }, { scaleX: 1.12, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, t + values.length * stagger + dur);
    });
  };

  /** keys = [{t, values:{name: v}}]; names keep their colour; top n shown */
  MK.barRace = (tl, host, keys, { x = 100, y = 520, w = 860, rowH = 110, n = 6, colors = {}, fmt = (v) => fmtN(v), font = 38 } = {}) => {
    const h = $(host), names = Object.keys(keys[0].values), rows = {};
    names.forEach((nm, i) => { const r = document.createElement('div'); r.style.cssText = `position:absolute;left:${x}px;top:${y}px;height:${rowH - 18}px;border-radius:16px;background:${colors[nm] || ['#2a4bff', '#ff5a1f', '#25d366', '#ffc82e', '#d81f2a', '#7c5cff'][i % 6]};display:flex;align-items:center;justify-content:space-between;padding:0 22px;color:#fff;font:900 ${font}px Inter,sans-serif;white-space:nowrap;box-shadow:0 10px 24px rgba(0,0,0,.2)`; r.innerHTML = `<span>${nm}</span><b></b>`; h.appendChild(r); rows[nm] = r; });
    const stateAt = (tt) => { let a = keys[0], b = keys[0]; for (let i = 0; i < keys.length; i++) { if (keys[i].t <= tt) { a = keys[i]; b = keys[i + 1] || keys[i]; } } const k = b.t > a.t ? gsap.parseEase('power2.inOut')(Math.min(1, (tt - a.t) / (b.t - a.t))) : 1; const v = {}; names.forEach((nm) => { v[nm] = a.values[nm] + (b.values[nm] - a.values[nm]) * k; }); return v; };
    const t0 = keys[0].t, t1 = keys[keys.length - 1].t;
    MK.drive(tl, t0, t1 - t0 + 0.5, (lt) => {
      const v = stateAt(t0 + lt), order = [...names].sort((p, q) => v[q] - v[p]), max = v[order[0]] || 1;
      // rank position eases toward its slot (smooth re-ranking): use fractional rank by value
      names.forEach((nm) => { const rank = order.indexOf(nm); const r = rows[nm]; r.style.width = `${Math.max(140, (v[nm] / max) * w)}px`; r.style.transform = `translateY(${rank * rowH}px)`; r.style.opacity = rank < n ? '1' : '0'; r.querySelector('b').textContent = fmt(v[nm]); });
    });
  };

  MK.lineChart = (tl, svg, values, t, dur, { x = 100, y = 1450, w = 880, h = 600, color = '#25d366', width = 10, area = true, dot = true, fmt = (v) => fmtN(v), font = 44, min = null, max = null } = {}) => {
    const s = $(svg), lo = min ?? Math.min(...values), hi = max ?? Math.max(...values), pts = values.map((v, i) => [x + (i / (values.length - 1)) * w, y - ((v - lo) / (hi - lo || 1)) * h]);
    // smooth Catmull-Rom → bezier
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`; }
    const gid = 'mk-lg' + Math.round(t * 1000);
    if (area) { const defs = s.querySelector('defs') || el('defs', {}, s); const g = el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); el('stop', { offset: 0, 'stop-color': color, 'stop-opacity': 0.45 }, g); el('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 }, g); }
    const clip = el('clipPath', { id: gid + 'c' }, s.querySelector('defs') || el('defs', {}, s)); const cr = el('rect', { x, y: y - h - 40, width: 0, height: h + 80 }, clip);
    if (area) el('path', { d: d + ` L${x + w} ${y} L${x} ${y} Z`, fill: `url(#${gid})`, 'clip-path': `url(#${gid}c)` }, s);
    const line = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, s);
    const L = line.getTotalLength(); line.style.strokeDasharray = `${L} ${L}`;
    const dt = dot ? el('circle', { r: width * 1.6, fill: '#fff', stroke: color, 'stroke-width': width * 0.6 }, s) : null;
    const lab = dot ? el('text', { 'font-size': font, 'font-weight': 900, fill: color, 'font-family': 'Inter, sans-serif', 'text-anchor': 'middle' }, s) : null;
    MK.drive(tl, t, dur, (lt, p) => {
      const e = gsap.parseEase('power2.inOut')(p); line.style.strokeDashoffset = String(L * (1 - e));
      const q = line.getPointAtLength(L * e); cr.setAttribute('width', q.x - x);
      if (dt) { dt.setAttribute('cx', q.x); dt.setAttribute('cy', q.y); lab.setAttribute('x', q.x); lab.setAttribute('y', q.y - 40); const fi = ((q.x - x) / w) * (values.length - 1), a = Math.floor(fi), b = Math.min(values.length - 1, a + 1); lab.textContent = fmt(values[a] + (values[b] - values[a]) * (fi - a)); }
    });
  };

  MK.donut = (tl, svg, segs, t, { cx = 540, cy = 960, r = 280, width = 90, gap = 3, dur = 0.5, center = null, font = 110, centerFmt = (v) => fmtN(v, 0, '', '%') } = {}) => {
    const s = $(svg), total = segs.reduce((a, g) => a + g.value, 0), C = 2 * Math.PI * r; let acc = 0;
    segs.forEach((g, i) => {
      const len = (g.value / total) * C - gap, c = el('circle', { cx, cy, r, fill: 'none', stroke: g.color, 'stroke-width': width, 'stroke-dasharray': `0 ${C}`, transform: `rotate(${-90 + (acc / total) * 360} ${cx} ${cy})` }, s);
      MK.drive(tl, t + i * dur * 0.8, dur, (lt, p) => c.setAttribute('stroke-dasharray', `${len * gsap.parseEase('power3.out')(p)} ${C}`)); acc += g.value;
    });
    if (center != null) { const tx = el('text', { x: cx, y: cy + font * 0.35, 'text-anchor': 'middle', 'font-size': font, 'font-weight': 900, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, s); MK.odometer(tl, tx, 0, center, t, segs.length * dur * 0.8 + dur, { fmt: centerFmt }); }
  };

  MK.radial = (tl, svg, pct, t, dur, { cx = 540, cy = 960, r = 260, width = 50, color = '#25d366', track = 'rgba(255,255,255,.15)', font = 130 } = {}) => {
    const s = $(svg), C = 2 * Math.PI * r;
    el('circle', { cx, cy, r, fill: 'none', stroke: track, 'stroke-width': width }, s);
    const ring = el('circle', { cx, cy, r, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${C}`, transform: `rotate(-90 ${cx} ${cy})` }, s);
    const tx = el('text', { x: cx, y: cy + font * 0.35, 'text-anchor': 'middle', 'font-size': font, 'font-weight': 900, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, s);
    MK.drive(tl, t, dur, (lt, p) => { const e = gsap.parseEase('power3.inOut')(p); ring.setAttribute('stroke-dasharray', `${C * (pct / 100) * e} ${C}`); tx.textContent = Math.round(pct * e) + '%'; });
  };

  /** values: rows×cols array 0..1; palette: [low, high] colours */
  MK.heatmap = (tl, host, values, t, { x = 90, y = 600, cell = 64, gap = 8, low = '#1b2340', high = '#ff5a1f', from = [0, 0], amount = 0.9 } = {}) => {
    const h = $(host), lo = gsap.utils.splitColor(low), hi = gsap.utils.splitColor(high), cells = [];
    values.forEach((row, r) => row.forEach((v, c) => { const d = document.createElement('div'); d.className = 'mk-hm'; d.style.cssText = `position:absolute;left:${x + c * (cell + gap)}px;top:${y + r * (cell + gap)}px;width:${cell}px;height:${cell}px;border-radius:${cell * 0.2}px;background:rgb(${lo.map((a, j) => Math.round(a + (hi[j] - a) * v)).join(',')})`; h.appendChild(d); cells.push(d); }));
    tl.fromTo(cells, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2)', stagger: { grid: [values.length, values[0].length], from, amount } }, t);
    return cells;
  };

  /** two-column sankey: left = [{name, value}], right = [{name, value}], links = [[li, ri, value]] */
  MK.sankey = (tl, svg, left, right, links, t, { x0 = 160, x1 = 920, y = 480, h = 1000, colors = ['#2a4bff', '#ff5a1f', '#25d366', '#ffc82e'], dur = 0.8, font = 34 } = {}) => {
    const s = $(svg), tot = left.reduce((a, n) => a + n.value, 0), k = h / tot, ly = [], ry = [];
    let a = y; left.forEach((n) => { ly.push(a); a += n.value * k + 14; }); a = y; right.forEach((n) => { ry.push(a); a += n.value * k + 14; });
    const lo = left.map(() => 0), ro = right.map(() => 0);
    links.forEach(([li, ri, v], i) => {
      const hgt = v * k, ya = ly[li] + lo[li] + hgt / 2, yb = ry[ri] + ro[ri] + hgt / 2; lo[li] += hgt; ro[ri] += hgt;
      const p = el('path', { d: `M${x0} ${ya} C${(x0 + x1) / 2} ${ya}, ${(x0 + x1) / 2} ${yb}, ${x1} ${yb}`, fill: 'none', stroke: colors[li % colors.length], 'stroke-width': hgt, 'stroke-opacity': 0.55 }, s);
      const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`;
      tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, t + 0.3 + i * 0.08);
    });
    [[left, ly, x0 - 30, 'end'], [right, ry, x1 + 30, 'start']].forEach(([col, ys, xx, anc], side) => col.forEach((n, i) => {
      const r = el('rect', { x: side ? x1 : x0 - 24, y: ys[i], width: 24, height: n.value * k, rx: 6, fill: colors[i % colors.length] }, s); r.style.transformOrigin = `0 ${ys[i]}px`;
      const tx = el('text', { x: xx, y: ys[i] + (n.value * k) / 2 + font * 0.35, 'text-anchor': anc, 'font-size': font, 'font-weight': 800, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, s); tx.textContent = n.name;
      tl.fromTo([r, tx], { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: 0.4, ease: 'back.out(2)' }, t + i * 0.06 + side * 0.4);
    }));
  };

  /** network: nodes [{id, label?, r?, color?}], edges [[a, b]]; layout is a baked force simulation */
  MK.network = (tl, svg, nodes, edges, t, { cx = 540, cy = 960, spread = 380, seed = 3, packets = 6, dur = 3, color = '#25d366', font = 28 } = {}) => {
    const s = $(svg), R = MK.rng(seed), idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));
    const P = nodes.map(() => ({ x: cx + (R() - 0.5) * spread * 2, y: cy + (R() - 0.5) * spread * 2, vx: 0, vy: 0 }));
    for (let it = 0; it < 400; it++) {
      P.forEach((a, i) => P.forEach((b, j) => { if (i >= j) return; const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy + 1, f = 9000 / d2; a.vx -= dx * f / 60; a.vy -= dy * f / 60; b.vx += dx * f / 60; b.vy += dy * f / 60; }));
      edges.forEach(([u, v]) => { const a = P[idx[u]], b = P[idx[v]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - spread * 0.55) * 0.02; a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f; });
      P.forEach((p) => { p.vx += (cx - p.x) * 0.004; p.vy += (cy - p.y) * 0.004; p.x += p.vx; p.y += p.vy; p.vx *= 0.6; p.vy *= 0.6; });
    }
    const E = edges.map(([u, v], i) => { const a = P[idx[u]], b = P[idx[v]], l = el('line', { x1: a.x, y1: a.y, x2: a.x, y2: a.y, stroke: color, 'stroke-width': 5, 'stroke-opacity': 0.5 }, s); MK.drive(tl, t + 0.3 + i * 0.05, 0.4, (lt, p) => { l.setAttribute('x2', a.x + (b.x - a.x) * p); l.setAttribute('y2', a.y + (b.y - a.y) * p); }); return [a, b]; });
    nodes.forEach((n, i) => { const g = el('g', {}, s), c = el('circle', { cx: P[i].x, cy: P[i].y, r: n.r || 34, fill: n.color || color }, g); c.style.transformOrigin = `${P[i].x}px ${P[i].y}px`; if (n.label) { const tx = el('text', { x: P[i].x, y: P[i].y + (n.r || 34) + font + 6, 'text-anchor': 'middle', 'font-size': font, 'font-weight': 800, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, g); tx.textContent = n.label; } tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.01 }, t + i * 0.05); tl.fromTo(c, { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, t + i * 0.05); });
    const dots = Array.from({ length: packets }, () => el('circle', { r: 10, fill: '#fff', opacity: 0 }, s));
    MK.drive(tl, t + 1, dur, (lt) => dots.forEach((d, i) => { const e = E[(i * 3) % E.length], k = ((lt * 0.9 + i * 0.37) % 1); d.setAttribute('cx', e[0].x + (e[1].x - e[0].x) * k); d.setAttribute('cy', e[0].y + (e[1].y - e[0].y) * k); d.setAttribute('opacity', '1'); }));
    return P;
  };

  /** events [{at: 0..1 position on the axis, t, label}] */
  MK.timelineViz = (tl, svg, events, t, { x = 110, y = 960, w = 860, color = '#ffc82e', font = 34, drawDur = 0.8 } = {}) => {
    const s = $(svg), ax = el('line', { x1: x, y1: y, x2: x, y2: y, stroke: 'currentColor', 'stroke-width': 6, 'stroke-linecap': 'round' }, s);
    MK.drive(tl, t, drawDur, (lt, p) => ax.setAttribute('x2', x + w * gsap.parseEase('power3.inOut')(p)));
    events.forEach((ev, i) => { const ex = x + ev.at * w, up = i % 2 ? 1 : -1, g = el('g', {}, s); el('line', { x1: ex, y1: y, x2: ex, y2: y + up * 90, stroke: color, 'stroke-width': 4 }, g); const c = el('circle', { cx: ex, cy: y, r: 16, fill: color }, g); c.style.transformOrigin = `${ex}px ${y}px`; const tx = el('text', { x: ex, y: y + up * 120 + (up > 0 ? font : 0), 'text-anchor': 'middle', 'font-size': font, 'font-weight': 800, fill: 'currentColor', 'font-family': 'Inter, sans-serif' }, g); tx.textContent = ev.label; tl.fromTo(g, { opacity: 0, y: up * 30 }, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(2)' }, ev.t ?? t + drawDur * ev.at); });
  };

  /** route through points [[x,y]…]; a vehicle element rides it; distance counter optional */
  MK.mapRoute = (tl, svg, pts, t, dur, { color = '#ff5a1f', width = 10, vehicle = null, counter = null, km = 0 } = {}) => {
    const s = $(svg); let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; d += ` Q${(p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.2} ${(p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.2} ${q[0]} ${q[1]}`; }
    const path = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': '2 22' }, s), L = path.getTotalLength();
    const cover = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width + 4, 'stroke-linecap': 'round' }, s); cover.style.strokeDasharray = `${L} ${L}`;
    [pts[0], pts[pts.length - 1]].forEach(([px, py], i) => { const pin = el('circle', { cx: px, cy: py, r: 22, fill: i ? color : '#fff', stroke: color, 'stroke-width': 8 }, s); pin.style.transformOrigin = `${px}px ${py}px`; tl.fromTo(pin, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }, i ? t + dur : t - 0.2); });
    MK.drive(tl, t, dur, (lt, p) => { const e = gsap.parseEase('power2.inOut')(p); cover.style.strokeDashoffset = String(L * (1 - e)); if (vehicle) { const q = path.getPointAtLength(L * e), q2 = path.getPointAtLength(Math.min(L, L * e + 2)); gsap.set($(vehicle), { x: q.x, y: q.y, rotation: (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI }); } if (counter) $(counter).textContent = (km * e).toFixed(1) + ' km'; });
  };
})();
