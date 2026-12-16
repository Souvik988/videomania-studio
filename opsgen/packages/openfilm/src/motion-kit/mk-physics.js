/*
 * OpsGen motion kit — physics and particle simulation (extends window.MK).
 * Simulations that need integration (cloth, ropes, flocks, flow fields, rigid bodies, force fields) are run at a
 * fixed step ONCE when the composition builds and stored per frame, so any seek reads the same state
 * (deterministic). Closed-form effects (smoke, fractal growth) are computed straight from time.
 *
 *   MK.bake(fps, dur, init, step)          generic: run step(state, dt, frameIndex) and keep snapshots
 *   MK.verlet({…})                          points + sticks + pins: ropes, cloth, soft bodies, hanging signs
 *     .rope(x, y, n, seg) / .cloth(x, y, cols, rows, gap, pinTop) / .blob(cx, cy, r, n) / .bake(dur)
 *   MK.drawVerlet(tl, canvas, sim, t, {…})  draw a baked verlet sim (lines, cloth quads, blob fill)
 *   MK.bodies({…})                          rigid circles/boxes: gravity, bounce, friction, collisions, floor, walls
 *   MK.boids({…})                           flocking: separation, alignment, cohesion, a goal, bounds
 *   MK.forceParticles({…})                  particles in force fields: gravity, drag, attractors, repellers,
 *                                           vortices, curl-noise turbulence (fluid advection), floor collision
 *   MK.drawBaked(tl, canvas, baked, t, draw) draw any baked frames on a canvas
 *   MK.smoke(tl, canvas, t, dur, {…})       soft rising smoke/steam/dust (closed form)
 *   MK.fractalTree(tl, svg, t, dur, {…})    a branching tree growing (fractal), drawn with trim paths
 *   MK.curl(x, y, t)                         2D curl noise (divergence-free flow) for advection
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);

  /** smooth 2D noise and its curl (a divergence-free velocity field: fluid-looking flow) */
  const n2 = (x, y, s = 0) => MK.noise(x + MK.noise(y * 1.3 + s * 7.1, s) * 2.1 + s * 3.3, s + 1) * 0.5 + MK.noise(y + MK.noise(x * 0.7 + s, s + 2) * 1.7, s + 4) * 0.5;
  MK.curl = (x, y, t = 0, s = 0) => { const e = 0.01, a = n2(x, y + e + t * 0.3, s), b = n2(x, y - e + t * 0.3, s), c = n2(x + e, y + t * 0.3, s), d = n2(x - e, y + t * 0.3, s); return [(a - b) / (2 * e), -(c - d) / (2 * e)]; };

  /** bake: frames[i] = copy of state after i steps (fps steps per second) */
  MK.bake = (fps, dur, init, step, copy = (s) => JSON.parse(JSON.stringify(s))) => {
    const frames = [], st = init(), dt = 1 / fps, N = Math.ceil(dur * fps) + 1;
    for (let i = 0; i < N; i++) { frames.push(copy(st)); step(st, dt, i); }
    return { fps, frames, at: (t) => frames[Math.max(0, Math.min(frames.length - 1, Math.round(t * fps)))] };
  };

  // ---------------- verlet ----------------
  MK.verlet = ({ gravity = 1400, drag = 0.995, iters = 8, floor = null, wind = 0, windFreq = 0.8, seed = 1, sub = 2 } = {}) => {
    const P = [], K = [], shapes = [];
    const sim = {
      P, K, shapes,
      point(x, y, pin = null) { P.push({ x, y, px: x, py: y, pin }); return P.length - 1; },
      stick(a, b, len = null, k = 1) { K.push({ a, b, len: len ?? Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y), k }); },
      /** rope hanging from (x,y): pin = (t) => [x, y] moves the top; returns point indices */
      rope(x, y, n = 16, seg = 30, pin = null) { const ids = []; for (let i = 0; i < n; i++) { ids.push(sim.point(x, y + i * seg, i === 0 ? (pin || (() => [x, y])) : null)); if (i) sim.stick(ids[i - 1], ids[i]); } shapes.push({ kind: 'rope', ids }); return ids; },
      /** cloth grid pinned along the top row (pinTop = 'all' | 'corners' | array of columns) */
      cloth(x, y, cols = 14, rows = 10, gap = 34, pinTop = 'all', pinMove = null) {
        const id = (r, c) => base + r * cols + c, base = P.length;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const pinned = r === 0 && (pinTop === 'all' || (pinTop === 'corners' && (c === 0 || c === cols - 1)) || (Array.isArray(pinTop) && pinTop.includes(c))); const X = x + c * gap, Y = y + r * gap; sim.point(X, Y, pinned ? (pinMove ? (t) => { const [dx, dy] = pinMove(t, c); return [X + dx, Y + dy]; } : () => [X, Y]) : null); }
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (c) sim.stick(id(r, c - 1), id(r, c)); if (r) sim.stick(id(r - 1, c), id(r, c)); }
        shapes.push({ kind: 'cloth', base, cols, rows }); return base;
      },
      /** soft body ring with a pressure-ish centre spring (jelly blob) */
      blob(cx, cy, r = 90, n = 18, stiff = 0.25) { const c = sim.point(cx, cy), ids = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ids.push(sim.point(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } ids.forEach((p, i) => { sim.stick(p, ids[(i + 1) % n]); sim.stick(p, c, null, stiff); sim.stick(p, ids[(i + 2) % n], null, 0.5); }); shapes.push({ kind: 'blob', ids, c }); return ids; },
      bake(dur, fps = 60) {
        let time = 0;
        return MK.bake(fps, dur, () => P.map((p) => ({ x: p.x, y: p.y })), (st, dt) => {
          const h = dt / sub;
          for (let s = 0; s < sub; s++) {
            time += h;
            const w = wind ? MK.noise(time * windFreq, seed) * wind : 0;
            P.forEach((p) => {
              if (p.pin) { const [x, y] = p.pin(time); p.px = p.x = x; p.py = p.y = y; return; }
              const vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag; p.px = p.x; p.py = p.y; p.x += vx + w * h * h; p.y += vy + gravity * h * h;
            });
            for (let it = 0; it < iters; it++) {
              K.forEach(({ a, b, len, k }) => { const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, diff = ((d - len) / d) * 0.5 * k; const ox = dx * diff, oy = dy * diff; if (!A.pin) { A.x += ox; A.y += oy; } if (!B.pin) { B.x -= ox; B.y -= oy; } });
              if (floor != null) P.forEach((p) => { if (p.y > floor) { p.y = floor; p.px = p.x - (p.x - p.px) * 0.6; } });
            }
          }
          P.forEach((p, i) => { st[i].x = p.x; st[i].y = p.y; });
        }, (s) => s.map((q) => ({ x: q.x, y: q.y })));
      },
    };
    return sim;
  };
  /** draw a baked verlet sim: style per shape kind */
  MK.drawVerlet = (tl, canvas, sim, baked, t, dur, { color = '#fff', fill = null, width = 6, img = null } = {}) => {
    const cv = $(canvas), x = cv.getContext('2d');
    MK.drive(tl, t, dur, (lt) => {
      const F = baked.at(lt); x.clearRect(0, 0, cv.width, cv.height); x.lineWidth = width; x.strokeStyle = color; x.lineJoin = 'round'; x.lineCap = 'round';
      sim.shapes.forEach((s) => {
        if (s.kind === 'rope') { x.beginPath(); s.ids.forEach((i, k) => (k ? x.lineTo(F[i].x, F[i].y) : x.moveTo(F[i].x, F[i].y))); x.stroke(); }
        else if (s.kind === 'cloth') {
          for (let r = 0; r < s.rows - 1; r++) for (let c = 0; c < s.cols - 1; c++) {
            const a = F[s.base + r * s.cols + c], b = F[s.base + r * s.cols + c + 1], d = F[s.base + (r + 1) * s.cols + c], e = F[s.base + (r + 1) * s.cols + c + 1];
            const area = ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)) / (s.gap0 || 1200), slope = (b.y - a.y + d.x - a.x) / 60, shade = Math.max(0.45, Math.min(1.15, 0.6 + 0.4 * area + 0.25 * slope));
            x.fillStyle = typeof fill === 'function' ? fill(r, c, shade) : fill ? (() => { const [R, G, B] = gsap.utils.splitColor(fill); return `rgb(${Math.round(R * shade)},${Math.round(G * shade)},${Math.round(B * shade)})`; })() : `rgba(255,90,31,${shade})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.lineTo(e.x, e.y); x.lineTo(d.x, d.y); x.closePath(); x.fill();
          }
        } else if (s.kind === 'blob') { x.fillStyle = fill || color; x.beginPath(); const pts = s.ids.map((i) => F[i]); pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; k ? x.quadraticCurveTo(p.x, p.y, mx, my) : x.moveTo(mx, my); }); x.closePath(); x.fill(); }
      });
    });
  };

  // ---------------- rigid bodies ----------------
  /** circles (r) or boxes (w,h → collide as circles, drawn rotated): gravity, restitution, friction, walls */
  MK.bodies = ({ items, gravity = 2200, restitution = 0.45, friction = 0.985, floor = 1700, walls = [0, 1080], dur = 4, fps = 60 } = {}) =>
    MK.bake(fps, dur, () => items.map((b) => ({ x: b.x, y: b.y, vx: b.vx || 0, vy: b.vy || 0, a: b.a || 0, va: b.va || 0, r: b.r || Math.max(b.w, b.h) / 2, born: b.born || 0 })), (S, dt, i) => {
      const t = i * dt;
      S.forEach((b) => { if (t < b.born) return; b.vy += gravity * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        if (b.y + b.r > floor) { b.y = floor - b.r; b.vy = -b.vy * restitution; b.vx *= friction; b.va = b.vx / b.r * 57.3; }
        if (b.x - b.r < walls[0]) { b.x = walls[0] + b.r; b.vx = -b.vx * restitution; } if (b.x + b.r > walls[1]) { b.x = walls[1] - b.r; b.vx = -b.vx * restitution; } });
      for (let a = 0; a < S.length; a++) for (let c = a + 1; c < S.length; c++) { const A = S[a], B = S[c]; if (t < A.born || t < B.born) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), m = A.r + B.r; if (d > 0 && d < m) { const nx = dx / d, ny = dy / d, o = (m - d) / 2; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (rv < 0) { const j = -(1 + restitution) * rv / 2; A.vx -= j * nx; A.vy -= j * ny; B.vx += j * nx; B.vy += j * ny; } } }
    });
  /** move DOM elements from a baked bodies sim (els[i] centred with margins / left-top at -w/2) */
  MK.playBodies = (tl, els, baked, t, dur) => { const E = (typeof els === 'string' ? [...document.querySelectorAll(els)] : els); MK.drive(tl, t, dur, (lt) => { const F = baked.at(lt); E.forEach((e, i) => gsap.set(e, { x: F[i].x, y: F[i].y, rotation: F[i].a })); }); };

  // ---------------- flocking ----------------
  MK.boids = ({ n = 60, seed = 4, w = 1080, h = 1920, dur = 5, fps = 30, sep = 34, ali = 0.05, coh = 0.004, maxV = 360, goal = null, goalK = 0.6 } = {}) => {
    const R = MK.rng(seed);
    return MK.bake(fps, dur, () => Array.from({ length: n }, () => ({ x: R() * w, y: R() * h, vx: (R() - 0.5) * 200, vy: (R() - 0.5) * 200 })), (B, dt, i) => {
      const t = i * dt;
      B.forEach((b) => {
        let cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0, k = 0;
        B.forEach((o) => { if (o === b) return; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d < 180) { cx += o.x; cy += o.y; ax += o.vx; ay += o.vy; k++; if (d < sep) { sx -= dx / (d || 1); sy -= dy / (d || 1); } } });
        if (k) { b.vx += (cx / k - b.x) * coh * fps + (ax / k - b.vx) * ali + sx * 40; b.vy += (cy / k - b.y) * coh * fps + (ay / k - b.vy) * ali + sy * 40; }
        if (goal) { const [gx, gy] = goal(t); b.vx += (gx - b.x) * goalK * dt * 3; b.vy += (gy - b.y) * goalK * dt * 3; }
        if (b.x < 60) b.vx += 30; if (b.x > w - 60) b.vx -= 30; if (b.y < 60) b.vy += 30; if (b.y > h - 60) b.vy -= 30;
        const v = Math.hypot(b.vx, b.vy); if (v > maxV) { b.vx *= maxV / v; b.vy *= maxV / v; }
      });
      B.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; });
    });
  };

  // ---------------- force-field particles ----------------
  /**
   * fields: [{ type: 'attract'|'repel'|'vortex', at: [x,y] | (t)=>[x,y], k, r }], curl: turbulence strength,
   * emit: { count, origin:[x,y], spread, speed:[a,b], angle:[a,b], rate } — particles born over time
   */
  MK.forceParticles = ({ count = 200, seed = 7, dur = 5, fps = 30, origin = [540, 960], speed = [100, 400], angle = [0, 360], rate = 0, gravity = 0, drag = 0.6, curl = 0, curlScale = 0.004, fields = [], floor = null, bounce = 0.4 } = {}) => {
    const R = MK.rng(seed);
    return MK.bake(fps, dur, () => Array.from({ length: count }, (_, i) => { const a = ((angle[0] + R() * (angle[1] - angle[0])) * Math.PI) / 180, s = speed[0] + R() * (speed[1] - speed[0]); const o = typeof origin === 'function' ? origin(i, R) : origin; return { x: o[0], y: o[1], vx: Math.cos(a) * s, vy: Math.sin(a) * s, born: rate ? i / rate : 0, alive: 0 }; }), (P, dt, i) => {
      const t = i * dt;
      P.forEach((p) => {
        if (t < p.born) return; p.alive += dt;
        let fx = 0, fy = gravity;
        fields.forEach((f) => { const [X, Y] = typeof f.at === 'function' ? f.at(t) : f.at, dx = X - p.x, dy = Y - p.y, d = Math.hypot(dx, dy) + 1, fall = Math.exp(-((d / (f.r || 400)) ** 2)); if (f.type === 'attract') { fx += (dx / d) * f.k * fall; fy += (dy / d) * f.k * fall; } else if (f.type === 'repel') { fx -= (dx / d) * f.k * fall; fy -= (dy / d) * f.k * fall; } else if (f.type === 'vortex') { fx += (-dy / d) * f.k * fall; fy += (dx / d) * f.k * fall; } });
        if (curl) { const [cx, cy] = MK.curl(p.x * curlScale, p.y * curlScale, t, seed); fx += cx * curl; fy += cy * curl; }
        p.vx += fx * dt; p.vy += fy * dt; p.vx *= 1 - drag * dt; p.vy *= 1 - drag * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (floor != null && p.y > floor) { p.y = floor; p.vy = -p.vy * bounce; }
      });
    });
  };
  /** draw baked frames: draw(ctx, frame, localTime) */
  MK.drawBaked = (tl, canvas, baked, t, dur, draw) => { const cv = $(canvas), x = cv.getContext('2d'); MK.drive(tl, t, dur, (lt) => { x.clearRect(0, 0, cv.width, cv.height); draw(x, baked.at(lt), lt); }); };

  // ---------------- smoke (closed form) ----------------
  MK.smoke = (tl, canvas, t, dur, { origin = [540, 1500], count = 70, rise = 220, spread = 160, size = [40, 140], color = '255,255,255', alpha = 0.16, seed = 11, rate = 20 } = {}) => {
    const cv = $(canvas), x = cv.getContext('2d'), R = MK.rng(seed), P = Array.from({ length: count }, (_, i) => ({ b: i / rate, life: 2 + R() * 1.6, s0: size[0] + R() * (size[1] - size[0]), sx: (R() - 0.5) * spread, sd: R() * 100 }));
    MK.drive(tl, t, dur, (lt) => {
      x.clearRect(0, 0, cv.width, cv.height);
      P.forEach((p, i) => { let a = lt - p.b; if (a < 0) return; a = a % p.life; const k = a / p.life;
        const px = origin[0] + p.sx * k + MK.noise(a * 0.8 + p.sd, i) * 60 * k, py = origin[1] - rise * a, r = p.s0 * (0.4 + k * 1.6);
        const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${color},${alpha * Math.sin(Math.PI * k)})`); g.addColorStop(1, `rgba(${color},0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); });
    });
  };

  // ---------------- fractal tree (growth) ----------------
  MK.fractalTree = (tl, svg, t, dur, { x = 540, y = 1700, len = 340, angle = 24, depth = 9, shrink = 0.72, color = '#25d366', width = 22, seed = 5 } = {}) => {
    const s = $(svg), R = MK.rng(seed), segs = [];
    const grow = (x0, y0, a, l, d, w) => { if (d === 0) return; const x1 = x0 + Math.sin((a * Math.PI) / 180) * l, y1 = y0 - Math.cos((a * Math.PI) / 180) * l; segs.push({ d: depth - d, x0, y0, x1, y1, w }); const j = (R() - 0.5) * 14; grow(x1, y1, a - angle + j, l * shrink, d - 1, w * 0.7); grow(x1, y1, a + angle + j, l * shrink, d - 1, w * 0.7); };
    grow(x, y, 0, len, depth, width);
    const NS = 'http://www.w3.org/2000/svg', lines = segs.map((g) => { const l = document.createElementNS(NS, 'line'); [['x1', g.x0], ['y1', g.y0], ['x2', g.x0], ['y2', g.y0], ['stroke', color], ['stroke-width', g.w], ['stroke-linecap', 'round']].forEach(([k, v]) => l.setAttribute(k, v)); s.appendChild(l); return l; });
    MK.drive(tl, t, dur, (lt, p) => { const lvl = p * depth; segs.forEach((g, i) => { const k = Math.max(0, Math.min(1, lvl - g.d)); lines[i].setAttribute('x2', g.x0 + (g.x1 - g.x0) * k); lines[i].setAttribute('y2', g.y0 + (g.y1 - g.y0) * k); }); });
  };
})();
