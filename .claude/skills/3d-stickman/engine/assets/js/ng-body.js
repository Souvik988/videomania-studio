// NG body — the physical layer that sits on top of the poses. It runs in this order on every frame:
//   1 pose      the shot says what everybody wants to do (act1 … act4)
//   2 inertia   the last 0.5 s of the shot is replayed; head, hair, jacket, hanging arms and wrists lag, swing past and settle like springs
//   3 feet      a standing person who turns or slides takes real little steps instead of skating
//   4 grip      the hand is put on the prop (never the prop through the hand) and each finger closes until it touches
//   5 audit     FILM.audit(t) reports every hand that still goes through something
(function () {
  const { V, clamp, lerp } = NG, PI = Math.PI, ST = window.ST, M4 = THREE.Matrix4, Q4 = THREE.Quaternion; const HS = NG.HS = 1.12; // hands are drawn 12% larger than life: they read better on a phone
  const LATE = [], Z3 = V(); NG.dry = false;

  // ================================================================== shapes a finger can touch, in world metres
  const boxOf = (prop, dim, ctr) => { const g = prop.g || prop, d = dim || prop.dim || [0.1, 0.1, 0.1], s = g.scale, c = ctr || prop.ctr || [0, 0, 0]; g.updateMatrix(); const m = new M4().compose(V(c[0] * s.x, c[1] * s.y, c[2] * s.z).applyQuaternion(g.quaternion).add(g.position), g.quaternion.clone(), V(1, 1, 1)); return { m, inv: m.clone().invert(), e: [d[0] * s.x / 2, d[1] * s.y / 2, d[2] * s.z / 2] }; };
  ST.boxOf = boxOf; ST.block = (c, e, ry = 0) => { const m = new M4().compose(V(...c), new Q4().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1)); return { m, inv: m.clone().invert(), e }; };
  const tmp = V(); const sd = (sh, w) => { if (sh.r) return Math.hypot(w.x - sh.c[0], w.y - sh.c[1], w.z - sh.c[2]) - sh.r; tmp.copy(w).applyMatrix4(sh.inv); const a = Math.abs(tmp.x) - sh.e[0], b = Math.abs(tmp.y) - sh.e[1], c = Math.abs(tmp.z) - sh.e[2]; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0); };
  const near = (shs, w) => { let m = 9; for (const s of shs) m = Math.min(m, sd(s, w)); return m; };

  // ================================================================== close the hand until it touches
  const L1 = [0.034, 0.038, 0.037, 0.03], w = V();
  const fk = (i, a1, a2, rz, u) => { const l1 = L1[i] + 0.008, x0 = (i - 1.5) * 0.0215, y0 = 0.068 - Math.abs(i - 1.4) * 0.004; let y, z; if (u <= 1) { y = l1 * u; z = 0; } else { const d = (u - 1) * L1[i] * 0.86; y = l1 + Math.cos(a2) * d; z = Math.sin(a2) * d; } const X = -Math.sin(rz) * y, Y = Math.cos(rz) * y; return w.set(x0 + X, y0 + Y * Math.cos(a1) - z * Math.sin(a1), 0.003 + Y * Math.sin(a1) + z * Math.cos(a1)); };
  const hit = (H, shs, i, a1, a2, rz, us, r) => { for (const u of us) if (near(shs, fk(i, a1, a2, rz, u).applyMatrix4(H)) < r) return true; return false; };
  const thk = (s, x, z, x2, u) => { let y, zz; if (u <= 1) { y = 0.03 * u; zz = 0; } else { const d = (u - 1) * 0.026; y = 0.03 + Math.cos(x2) * d; zz = Math.sin(x2) * d; } const X = -Math.sin(z) * y, Y = Math.cos(z) * y; return w.set(-s * 0.034 + X, 0.022 + Y * Math.cos(x) - zz * Math.sin(x), 0.014 + Y * Math.sin(x) + zz * Math.cos(x)); };
  /** q.max how far the fingers close when they meet nothing · q.thumb 'front' (comes down on the face) or 'in' (closes with the fingers) · q.tz thumb side angle */
  const close = (p, k, shs, q = {}) => {
    const A = p.arms[k]; if (!A.th || NG.dry) return; p.g.updateMatrixWorld(true); const H = A.h.matrixWorld, S = p.g.scale.x * HS, r1 = 0.0122 * S, r2 = 0.0115 * S, mx = q.max ?? 1.45, sp = q.spread ?? 0.08;
    A.f.forEach(([f1, f2], i) => {
      const rz = -(i - 1.5) * (0.07 + sp); let a1 = q.open ?? -0.3, a2 = 0.05, on = false; if (q.only && !q.only.includes(i)) { f1.rotation.set(1.5, 0, rz); f2.rotation.x = 1.6; return; }
      for (let a = a1; a <= mx; a += 0.045) { const b = Math.max(0.04, a * 0.55); if (hit(H, shs, i, a, b, rz, [0.35, 0.7, 1], r1) || hit(H, shs, i, a, b, rz, [1.35, 1.7, 2], r2)) { on = true; break; } a1 = a; a2 = b; }
      for (let b = a2; b <= (q.max2 ?? (on ? 1.75 : Math.max(a2, mx * 0.9))); b += 0.05) { if (hit(H, shs, i, a1, b, rz, [1.3, 1.6, 1.85, 2], r2)) break; a2 = b; }
      f1.rotation.set(a1, 0, rz); f2.rotation.x = a2;
    });
    const s = A.s, tr = 0.0138 * S, TH = (x, z, x2) => { for (const u of [0.35, 0.7, 1, 1.35, 1.7, 2]) if (near(shs, thk(s, x, z, x2, u).applyMatrix4(H)) < tr) return true; return false; };
    let x, z = s * (q.tz ?? 0.25), x2 = 0.1; if (q.thumb === 'front') { x = 1.75; x2 = 0; for (let a = x; a > 0.1; a -= 0.04) { if (TH(a, z, 0)) break; x = a; } for (let b = 0; b > -0.5; b -= 0.05) { if (TH(x, z, b)) break; x2 = b; } } else { x = -0.3; for (let a = x; a < 1.5; a += 0.045) { if (TH(a, z, 0.1)) break; x = a; } for (let b = 0.1; b < 1.3; b += 0.05) { if (TH(x, z, b)) break; x2 = b; } }
    A.th.rotation.set(x, 0, z); A.t2.rotation.x = x2;
  };
  ST.close = close;

  // ================================================================== put the hand on the prop. The prop is placed first, the arm goes to it
  const inv = new M4(); const dirIn = (p, v) => v.clone().transformDirection(inv); // world direction → the person's own space
  /** place a prop in the person's own space (metres from their feet, +z in front of them) */
  ST.own = (p, prop, pos, rot = [0, 0, 0], s = 1) => { const g = prop.g || prop; p.g.updateMatrixWorld(true); const a = V(...pos).applyMatrix4(p.g.matrixWorld); const q = p.g.quaternion.clone().multiply(new Q4().setFromEuler(new THREE.Euler(...rot))); g.position.copy(a); g.quaternion.copy(q); Array.isArray(s) ? g.scale.set(...s) : g.scale.setScalar(s); return prop; };
  const wrist = (p, k, at, f, n, q) => { inv.copy(p.g.matrixWorld).invert(); const to = at.clone().applyMatrix4(inv), s = p.arms[k].s, A = p.arms[k]; p.hand(k, [to.x, to.y, to.z], { pt: dirIn(p, f).toArray(), pm: dirIn(p, n).toArray(), curl: q.curl ?? 0.3, hint: q.hint || [s * 0.9, -0.9, -0.5], thumb: q.th, idx: q.idx, spread: q.spread }); A.mode = 'grip'; p.g.updateMatrixWorld(true); return V().setFromMatrixPosition(A.h.matrixWorld).sub(at); };
  /** how: pinch (thumb on the face, fingers behind, at an edge) · cup (carried on the palm) · side (palm on a side) · top (palm on the lid)
      o: edge 'b|t|l|r' · u along that edge −1…1 · tilt in the plane · back 1 = thumb on the back · f finger direction in the prop's frame · dim · v slide along the fingers */
  const grab = (p, k, prop, how, o) => {
    p.g.updateMatrixWorld(true); const b = boxOf(prop, o.dim, o.ctr), [X, Y, Z] = b.e, S = p.g.scale.x * HS, s = p.arms[k].s, R3 = new M4().extractRotation(b.m), W = (a) => V(...a).applyMatrix4(R3), P = (a) => V(...a).applyMatrix4(b.m); let f, n, at, cq;
    if (how === 'pinch') { const e = { b: [0, -1], t: [0, 1], l: [-1, 0], r: [1, 0] }[o.edge || 'b'], sg = o.back ? -1 : 1, tl = (o.tilt ?? 0) , ca = Math.cos(tl), sa = Math.sin(tl), d = [-e[0] * ca + e[1] * sa, -e[1] * ca - e[0] * sa], u = o.u || 0, c = [e[0] * X + Math.abs(e[1]) * u * X, e[1] * Y + Math.abs(e[0]) * u * Y]; f = W([d[0], d[1], 0]); n = W([0, 0, sg]); at = P([c[0], c[1], -sg * (Z + 0.0172 * S)]).addScaledVector(f, -(0.066 - (o.v ?? 0.004)) * S); cq = { thumb: 'front', tz: o.tz ?? -0.12, max: 0.35, max2: 0.5, open: -0.12, spread: o.spread ?? 0.1 }; }
    else if (how === 'cup') { const up = o.n || [0, 1, 0], c = o.c || [0, -Y, 0]; n = W(up); let d = o.f; if (!d) { const ax = V(...W([1, 0, 0]).toArray()), me = V(s, 0, 0).transformDirection(p.g.matrixWorld); d = ax.dot(me) > 0 ? [-1, 0, 0] : [1, 0, 0]; } f = W(d); at = P(c).addScaledVector(n, -0.0275 * S).addScaledVector(f, -(0.052 + (o.v || 0)) * S); cq = { thumb: 'in', tz: o.tz ?? 0.75, max: 1.4, spread: 0.06 }; }
    else { const sd2 = o.side ?? null; let nn = o.n; if (!nn) { const ax = W([1, 0, 0]), me = V(s, 0, 0).transformDirection(p.g.matrixWorld), g = sd2 ?? (ax.dot(me) > 0 ? 1 : -1); nn = how === 'top' ? [0, -1, 0] : [-g, 0, 0]; } const c = o.c || [-nn[0] * X, -nn[1] * Y + (o.y || 0) * Y, -nn[2] * Z]; n = W(nn); f = o.fw ? V(...o.fw).normalize() : W(o.f || (how === 'top' ? [0, 0, -1] : [0, 0.55, 0.83])); at = P(c).addScaledVector(n, -0.0275 * S).addScaledVector(f, -(0.05 + (o.v || 0)) * S); cq = { thumb: 'in', tz: o.tz ?? 0.95, max: o.max ?? 1.4, spread: 0.12 }; }
    const miss = wrist(p, k, at, f, n, o); if (!o.fix && miss.length() > 0.004 && !NG.dry) { (prop.g || prop).position.add(miss); const b2 = boxOf(prop, o.dim, o.ctr); b.m.copy(b2.m); b.inv.copy(b2.inv); }
    close(p, k, [b].concat(o.also || []), { ...cq, ...(o.q || {}) }); return prop;
  };
  /** a moving part of a prop (a lid) as something to hold */
  ST.part = (o, dim, ctr) => { o.updateWorldMatrix(true, false); const g = new THREE.Object3D(); o.matrixWorld.decompose(g.position, g.quaternion, g.scale); return { g, dim, ctr }; };
  ST.grab = (p, k, prop, how = 'pinch', o = {}) => { const fn = typeof prop === 'function', g = fn ? null : prop.g || prop, P0 = g && g.position.clone(), run = () => { if (g) g.position.copy(P0); grab(p, k, fn ? prop() : prop, how, fn ? { ...o, fix: 1 } : o); if (o.then) o.then(); }; run(); LATE.push(run); return prop; };
  /** something to hold that is only a shape (an instanced bundle, a part of a pool) */
  ST.ghost = (dim) => ({ g: new THREE.Object3D(), dim });
  /** a board on a stick, held in the fist */
  ST.paddle = (p, k, b, pos, rot, s) => { ST.own(p, b, pos, rot, s); return ST.grab(p, k, b, 'side', { dim: [0.05, 0.56, 0.05], ctr: [0, 0.06, -0.02], y: -0.25, f: [0, 0.45, 0.9], fix: 1 }); };
  ST.grabNow = (p, k, prop, how, o = {}) => { grab(p, k, prop, how, o); return prop; };
  /** a flat palm on a surface: point, outward normal of the surface, where the fingers go */
  ST.palm = (p, k, pt, up = [0, 1, 0], f = [0, 0, 1], o = {}) => { const run = () => { const S = p.g.scale.x * HS, n = V(...up).normalize().negate(), d = V(...f).normalize(), at = V(...pt).addScaledVector(n, -(0.0262 + (o.gap || 0)) * S).addScaledVector(d, -0.05 * S); wrist(p, k, at, d, n, o); const sh = o.on || [{ ...ST.block([0, 0, 0], [0.6, 0.05, 0.6]), m: 0 }]; if (!o.on) { const q = new Q4().setFromUnitVectors(V(0, 1, 0), n.clone().negate()), m = new M4().compose(V(...pt).addScaledVector(n, 0.05), q, V(1, 1, 1)); sh[0].m = m; sh[0].inv = m.clone().invert(); } close(p, k, sh, { thumb: 'in', tz: 0.9, max: o.max ?? 0.9, spread: o.spread ?? 0.16, open: -0.2 }); }; run(); LATE.push(run); return p; };
  /** the tip of the first finger is exactly on a point. d = the way it points */
  ST.poke = (p, k, pt, d = [0, 0, -1], o = {}) => { const run = () => { const S = p.g.scale.x * HS, s = p.arms[k].s, i = s > 0 ? 0 : 3, f = V(...d).normalize(), n0 = V(...(o.n || [0, -1, 0])); n0.addScaledVector(f, -n0.dot(f)).normalize(); const x = f.clone().cross(n0), len = 0.0665 + L1[i] * 1.86 + 0.008 + 0.0118; const at = V(...pt).addScaledVector(f, -(len + (o.gap || 0)) * S).addScaledVector(x, -(i - 1.5) * 0.0215 * S).addScaledVector(n0, -0.003 * S); wrist(p, k, at, f, n0, { ...o, idx: 1, curl: 0.3 }); const A = p.arms[k]; A.f[i][0].rotation.set(0, 0, 0); A.f[i][1].rotation.x = 0.02; }; run(); if (!o.now) LATE.push(run); return p; };
  ST.pokeNow = (p, k, pt, d, o = {}) => ST.poke(p, k, pt, d, { ...o, now: 1 });
  /** world position of a finger tip (0 = towards −x of the hand) or of a joint */
  ST.tip = (p, k, i, u = 2) => { const A = p.arms[k]; p.g.updateMatrixWorld(true); const [f1, f2] = A.f[i], v = fk(i, f1.rotation.x, f2.rotation.x, f1.rotation.z, u).clone().applyMatrix4(A.h.matrixWorld); return [v.x, v.y, v.z]; };
  ST.at = (p, o) => { p.g.updateMatrixWorld(true); const v = V().setFromMatrixPosition(o.matrixWorld); return [v.x, v.y, v.z]; };
  /** run something after inertia, when every body is in its last position */
  ST.late = (f) => { f(); LATE.push(f); };

  // the old way (prop follows the hand) still works, but it is now re-seated after inertia as well
  const hold0 = ST.hold; ST.hold = (p, k, prop, o = {}) => { const run = () => hold0(p, k, prop, o); run(); LATE.push(run); return prop; };

  // ================================================================== inertia
  const N = 15, DT = 1 / 30; const snap = () => { const o = new Map(); Object.values(NG.made).forEach((p) => { if (!p.g.visible) return; p.g.updateMatrixWorld(true); const c = V(0, p.SHY, 0).applyMatrix4(p.g.matrixWorld), m = p.torso.matrixWorld; o.set(p, { ch: V(0, p.SHY - p.HY, 0).applyMatrix4(m), hd: V(0, 0.28, 0).applyMatrix4(p.head.matrixWorld), L: V().setFromMatrixPosition(p.arms.L.h.matrixWorld), R: V().setFromMatrixPosition(p.arms.R.h.matrixWorld), ry: p.g.rotation.y, at: p.g.position.clone() }); }); return o; };
  /** y follows x on a spring of frequency f (Hz) and damping z; returns how far y is away from x now */
  const lag = (xs, f, z) => { const w0 = f * 2 * PI; const y = xs[0].clone(), v = xs[1].clone().sub(xs[0]).divideScalar(DT), a = V(), n = 3, h = DT / n; for (let i = 1; i < xs.length; i++) { const vx = xs[i].clone().sub(xs[i - 1]).divideScalar(DT); for (let q = 1; q <= n; q++) { const x = xs[i - 1].clone().lerp(xs[i], q / n); a.copy(x).sub(y).multiplyScalar(w0 * w0).addScaledVector(vx.clone().sub(v), 2 * z * w0); v.addScaledVector(a, h); y.addScaledVector(v, h); } } return y.sub(xs[xs.length - 1]); };
  const cl = (v, m) => clamp(v, -m, m);
  const series = (H, p, key) => { const xs = []; let n = 0; for (let j = 0; j < H.length; j++) { const o = H[j] && H[j].get(p); xs.push(o ? o[key].clone() : null); if (o) n++; } let f = xs.findIndex(Boolean); if (n < 2) return null; const step = xs[f + 1] ? xs[f + 1].clone().sub(xs[f]) : V(); if (step.length() > 0.5) return null; for (let i = f - 1; i >= 0; i--) xs[i] = xs[i + 1].clone().sub(step); for (let i = f + 1; i < xs.length; i++) { if (!xs[i]) xs[i] = xs[i - 1].clone(); if (xs[i].distanceTo(xs[i - 1]) > 0.9) { for (let q = 0; q < i; q++) xs[q] = xs[i].clone(); } } return xs; };
  const apply = (p, H, t) => {
    const ch = series(H, p, 'ch'); if (!ch) return; const Q = p.g.quaternion.clone().invert(), own = (v) => v.applyQuaternion(Q).divideScalar(p.g.scale.x), hd = series(H, p, 'hd') || ch, a = own(lag(ch, 2.6, 0.34)), h = own(lag(hd, 3.4, 0.22)), b = { ...(p.bq || {}) }, le = (b.lean || [0, 0, 0]).slice(), he = (b.head || [0, 0, 0]).slice();
    // the trunk drags a little, the head more, a landing squeezes the body
    le[0] += cl(a.z * 0.28, 0.07); le[2] -= cl(a.x * 0.28, 0.07); he[0] += cl(a.z * 0.95, 0.2); he[2] -= cl(a.x * 0.95, 0.2); b.lean = le; b.head = he; b.sq = (b.sq || 0) + cl(-a.y * 0.55, 0.075); p.body(b);
    // hair, glasses and whatever hangs from the head
    if (p.hair) { p.hair.rotation.set(cl(h.z * 0.5, 0.075), 0, cl(-h.x * 0.5, 0.075)); const q = cl(h.y * 0.5, 0.05); p.hair.scale.set(1 - q * 0.35, 1 + q, 1 - q * 0.35); } if (p.shells.glass && !p.o.glass.up) p.shells.glass.position.y = cl(h.y * 0.12, 0.008);
    // open jackets and aprons
    const ov = p.shells.over; if (ov) { const g = ov.geometry, at = g.attributes.position, b0 = ov.userData.b || (ov.userData.b = Float32Array.from(at.array)), top = p.B.len * 0.8; const dx = cl(a.x * 1.0, 0.07), dz = cl(a.z * 1.0, 0.07), dy = cl(a.y * 0.6, 0.04); for (let i = 0; i < at.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], z = b0[i * 3 + 2], u = clamp((top - y) / top) ** 1.6, fr = z > 0 ? 1 + 0.5 * (z / 0.15) : 1, fl = (Math.abs(dz) + Math.abs(dx)) * 0.35 * u * fr; at.setXYZ(i, x + dx * u * 0.8 + Math.sign(x) * fl, Math.max(y + dy * u, y - 0.02), Math.max(z + dz * u, z > 0 ? z - 0.012 : z - 0.09) + (z > 0 ? fl * 0.6 : 0)); } at.needsUpdate = true; }
    if (p.shells.skirt && p.cv) p.cloth(p.ct, [p.cv[0] - cl(a.x * 6, 1.2), p.cv[1] - cl(a.z * 6, 1.2)]);
    // turning on the spot: lift one foot, then the other
    const n = H.length - 1, A = H[n].get(p), B = H[n - 1] && H[n - 1].get(p); if (p.fm === 'stand' && A && B) { const dr = Math.abs(Math.atan2(Math.sin(A.ry - B.ry), Math.cos(A.ry - B.ry))) / DT, dv = Math.hypot(A.at.x - B.at.x, A.at.z - B.at.z) / DT, lift = Math.min(0.075, dr * 0.02 + (A.at.y < 0.3 || 1 ? dv * 0.06 : 0)), ph = A.ry * 4.4 + (A.at.x + A.at.z) * 8; if (lift > 0.004 && dv < 4) ['L', 'R'].forEach((k, i) => { const G = p.legs[k], u = Math.max(0, Math.sin(ph + i * PI)); G.add = [0, lift * u * 1.6, 0]; }); }
    ['L', 'R'].forEach((k) => { const G = p.legs[k]; if (G.to) { const u = G.add || [0, 0, 0]; p.foot(k, [G.to[0] + u[0], G.to[1] + u[1], G.to[2] + u[2]], G.pi + u[1] * 4, G.yw, 1); G.add = null; } });
    // arms: hanging ones swing, busy ones drag at the wrist
    ['L', 'R'].forEach((k) => { const G = p.arms[k]; if (!G.to || G.mode === 'grip') return; const to = G.to.slice(), q = { ...G.q }; if (G.mode === 'rest') { to[0] += cl(a.x * 1.5, 0.12); to[2] += cl(a.z * 1.5, 0.16); to[1] += Math.min(0.06, Math.hypot(a.x, a.z) * 0.3); } else { const ws = series(H, p, k); if (ws && G.mode !== 'gait') { const d = own(lag(ws, 4.2, 0.42)); const pt = V(...(q.pt || [0, 1, 0])).normalize(); pt.x += cl(d.x * 2.6, 0.5); pt.y += cl(d.y * 2.6, 0.5); pt.z += cl(d.z * 2.6, 0.5); if (q.pt) q.pt = pt.toArray(); if (!q.idx) q.curl = Math.max(0.02, (q.curl ?? 0.35) + cl(d.length() * 1.4, 0.28)); } } const m = G.mode, tw = G.two; p.hand(k, to, q, 1); G.mode = m; if (tw) ST.two(p, k); });
  };

  // ================================================================== the frame
  /** act(t) with everything above. reset() empties the stage */
  NG.perform = (s, t, reset) => {
    if (!s.act) return; const C = s.hist || (s.hist = new Map()), key = (x) => Math.round(x * 30000), H = []; if (C.size > 400) C.clear();
    if (s.phys !== 0) { NG.dry = true; for (let j = N; j >= 1; j--) { const x = t - j * DT; if (x < s.a - 1e-4) { H.push(null); continue; } const id = key(x); let o = C.get(id); if (!o) { reset(); LATE.length = 0; s.act(x, x - s.a); o = snap(); C.set(id, o); } H.push(o); } NG.dry = false; }
    reset(); LATE.length = 0; Object.values(NG.made).forEach((p) => { p.fm = ''; ['L', 'R'].forEach((k) => { p.arms[k].two = false; }); }); s.act(t, t - s.a); const me = snap(); C.set(key(t), me); H.push(me); const first = H.findIndex(Boolean);
    if (s.phys !== 0 && H.length - first > 1) { if (first) for (let i = 0; i < first; i++) H[i] = null; me.forEach((_, p) => apply(p, H, t)); }
    const L = LATE.slice(); L.forEach((f) => f()); LATE.length = 0; const n = LATE.length; if (n) LATE.length = 0;
  };

  // ================================================================== audit: hands through things
  NG.audit = () => { const out = [], things = []; PR.each((k, o) => { if (o.dim && (o.g || o).visible) things.push([k, boxOf(o)]); }); Object.entries(NG.made).forEach(([nm, p]) => { if (!p.g.visible || !p.arms.L.th) return; p.g.updateMatrixWorld(true); ['L', 'R'].forEach((k) => { const A = p.arms[k], H = A.h.matrixWorld, S = p.g.scale.x * HS, v = V(); const pts = [[[0, 0.03, 0], 0.022]]; A.f.forEach(([f1, f2], i) => [0.5, 1, 1.5, 2].forEach((u) => { const q = fk(i, f1.rotation.x, f2.rotation.x, f1.rotation.z, u); pts.push([[q.x, q.y, q.z], 0.009]); })); things.forEach(([tk, b]) => { let d = 0; pts.forEach(([a, r]) => { d = Math.min(d, sd(b, v.set(...a).applyMatrix4(H)) - r * S); }); const fa = V().setFromMatrixPosition(A.el.matrixWorld), fb = V().setFromMatrixPosition(H); for (let u = 0.2; u < 0.95; u += 0.15) { const q = sd(b, v.copy(fa).lerp(fb, u)) - 0.022 * S; if (q < -0.012) d = Math.min(d, q); } if (d < -0.006) out.push(`${nm}.${k}×${tk} ${(d * 1000).toFixed(0)}mm`); }); Object.entries(NG.made).forEach(([n2, p2]) => { if (!p2.g.visible) return; const c = V(0, p2.B.len * 0.45, 0).applyMatrix4(p2.torso.matrixWorld), m = new M4().extractRotation(p2.torso.matrixWorld).invert(), q = v.set(0, 0.04, 0).applyMatrix4(H).sub(c).applyMatrix4(m), g = p2.g.scale.x, e = Math.hypot(q.x / (p2.B.ch * g), q.z / (p2.B.ch * 0.74 * (1 + p2.B.bf * 0.5) * g)); if (Math.abs(q.y) < 0.22 * g && e < 0.92) out.push(`${nm}.${k} in body of ${n2} ${e.toFixed(2)}`); }); const u = V(0, 1, 0).transformDirection(H), fo = V().setFromMatrixPosition(H).sub(V().setFromMatrixPosition(A.el.matrixWorld)).normalize(), an = Math.acos(clamp(u.dot(fo), -1, 1)); if (an > 1.75) out.push(`${nm}.${k} wrist ${(an * 57.3).toFixed(0)}°`); }); }); return out; };
})();
