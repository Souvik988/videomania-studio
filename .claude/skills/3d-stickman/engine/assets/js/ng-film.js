// NG film — the cutting room. A shot = {a, b, tod, cam(t), act(t), post(t), over(c,t)}. Every frame starts from an empty stage, so any frame can be drawn alone.
(function () {
  const { V, clamp, lerp, R, E, K, ss, spring, drop, n1 } = NG, PI = Math.PI; const FILM = window.FILM = { shots: [], dur: 168.24 }; let T;
  FILM.shot = (a, b, q) => { FILM.shots.push({ a, b, ...q }); };
  const ST = window.ST = {}; // stage helpers

  // ================================================================== people
  ST.who = (n) => { const p = typeof n === 'string' ? (n.startsWith('rider') && n !== 'raju' ? NG.rider(+n.slice(5)) : NG.P(n)) : n; p.show(true); return p; };
  /** natural standing: breath, weight shift, arms hanging. q: lean, head, look [yaw,pitch], dy, w */
  ST.stand = (n, x, y, z, ry, t, q = {}) => { const p = ST.who(n), s = (p.o.seed || 1) * 0.7, br = Math.sin(t * 1.9 + s), l = q.lean || [0, 0, 0], h = q.head || [0, 0, 0]; p.at(x, y, z, ry); const sh = n1(t, 0.35, s) * 0.012; p.body({ dy: (q.dy || 0) - 0.006 + br * 0.003, hip: [sh, 0], lean: [l[0] + 0.02 + br * 0.008, l[1], l[2] - sh * 0.6], head: [h[0] + n1(t, 0.5, s) * 0.03, h[1] + n1(t, 0.4, s + 2) * 0.05, h[2] + sh], sq: q.sq || 0 }); p.fm = 'stand'; p.foot('L', [-(q.w ?? 0.085), 0, q.st || 0.02]); p.foot('R', [q.w ?? 0.085, 0, -(q.st || 0.02)]); if (q.rest !== false) { if (q.rest !== 'R') p.rest('L', t); if (q.rest !== 'L') p.rest('R', t); } p.cloth(t, q.v || [0, 0]); return p; };
  /** sitting on something of height h */
  ST.sit = (n, x, y, z, ry, t, h = 0.42, q = {}) => { const p = ST.who(n), s = p.o.seed || 1, br = Math.sin(t * 1.8 + s); p.at(x, y, z, ry); p.body({ dy: h + 0.07 - p.HY, lean: [(q.lean?.[0] ?? 0.1) + br * 0.01, q.lean?.[1] || 0, q.lean?.[2] || 0], head: q.head || [0, 0, 0] }); const f = q.f ?? 0.4; p.foot('L', [-0.12, 0, f]); p.foot('R', [0.12, 0, f + (q.f2 || 0.04)]); p.rest('L', t); p.rest('R', t); p.cloth(t); return p; };
  /** running or walking from a to b along x/z; returns the person. k distance walked drives the legs so the feet never skate */
  ST.go = (n, a, b, t0, t1, t, q = {}) => { const p = ST.who(n), k = q.ease ? E(q.ease)(clamp((t - t0) / (t1 - t0))) : clamp((t - t0) / (t1 - t0)), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), st = q.stride ?? (q.run ? 1.35 : 0.66); p.at(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), q.ry ?? Math.atan2(dx, dz)); p.gait(k * L / st + (q.ph || 0), { ...q, stride: st }); p.cloth(t, [0, L / (t1 - t0) * 0.25]); return p; };
  /** put a prop in a hand. o.p offset, o.r turn, o.s size */
  ST.hold = (p, k, prop, o = {}) => { const g = prop.g || prop, h = p.arms[k].h; p.g.updateMatrixWorld(true); const m = h.matrixWorld.clone().multiply(NG.mx((([x, y, z]) => [x, y, z + (prop.paint || prop.set ? 0.04 : 0)])(o.p || [0, 0.075, 0.045]), o.r || [0, 0, 0], 1)), a = V(), q = new THREE.Quaternion(), s = V(); m.decompose(a, q, s); g.position.copy(a); g.quaternion.copy(q); g.scale.setScalar(o.s ?? 0.24); return prop; };
  /** world position of a hand */
  ST.handPos = (p, k) => { p.g.updateMatrixWorld(true); const v = V(0, 0.05, 0.03).applyMatrix4(p.arms[k].h.matrixWorld); return [v.x, v.y, v.z]; };
  ST.headPos = (p) => { p.g.updateMatrixWorld(true); const v = V(0, 0, 0).applyMatrix4(p.hb.matrixWorld); return [v.x, v.y, v.z]; };
  /** rider on a scooter */
  ST.ride = (n, sc, x, z, ry, t, q = {}) => { const p = ST.who(n), b = Math.sin(t * 23 + (p.o.seed || 0)) * 0.006, h = p.o.h || 1, ln = q.lean || 0, y = q.y || 0; sc.visible = true; sc.position.set(x, y + b, z); sc.rotation.set(0, ry, ln); p.g.rotation.order = 'XYZ'; p.at(x, y + b, z, ry); p.g.rotation.z = ln; p.body({ dy: 0.93 / h - p.HY, hip: [0, -0.36 / h], lean: [0.16, 0, 0], head: [-0.1 + (q.hp || 0), q.hy || 0, 0] }); p.foot('L', [-0.11, 0.4 / h, 0.1]); p.foot('R', [0.11, 0.4 / h, 0.1]); p.hand('L', [-0.3 / h, 1.08 / h, 0.26 / h], { curl: 1.2, pm: [0, -1, 0.2], pt: [0, 0.1, 1], hint: [-1, -0.3, -0.4] }); if (!q.wave) p.hand('R', [0.3 / h, 1.08 / h, 0.26 / h], { curl: 1.2, pm: [0, -1, 0.2], pt: [0, 0.1, 1], hint: [1, -0.3, -0.4] }); else p.hand('R', [0.42, p.SHY + 0.3 + 0.0, 0.15 + Math.sin(t * 9) * 0.1], { curl: 0.1, spread: 0.7, pt: [0, 1, 0], pm: [0, 0, 1] }); p.cloth(t, [0, q.v ?? 1.4]); return p; };
  const scs = {}; ST.scooter = (i, hex = 0x1b2c8f) => { const s = scs[i] || (scs[i] = NG.scooter(hex, { box: 1 })); s.visible = true; return s; };
  ST.two = (p, k) => { const A = p.arms[k]; A.two = true; const a = k === 'R' ? [0, 1] : [3, 2]; A.f.forEach(([f1, f2], i) => { const on = a.includes(i); f1.rotation.x = on ? 0.02 : 1.5; f2.rotation.x = on ? 0.02 : 1.7; if (on) f1.rotation.z = (i === a[0] ? 1 : -1) * 0.2 * (k === 'R' ? 1 : -1); }); };
  /** gesture between poses: list of [t, hand target, options] blended with springy ease */
  ST.path = (t, ks) => { let i = 0; while (i < ks.length - 1 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1]; if (!b) return [a[1], a[2] || {}]; const d = b[3] ?? Math.min(0.28, b[0] - a[0]), k = E('back.out(1.4)')(clamp((t - (b[0] - d)) / d)); return [NG.mix3(a[1], b[1], k), (k > 0.5 ? b[2] : a[2]) || {}]; };
  ST.lamp = (i, p, I, hex, d) => NG.lampSet(i, p, I, hex, d);

  // ================================================================== every frame
  const reset = () => { Object.values(NG.made).forEach((p) => { p.g.visible = false; p.g.rotation.z = 0; }); PR.hideAll(); Object.values(scs).forEach((s) => { s.visible = false; }); Object.values(T.shops).forEach((s) => { s.setShutter(1); s.g.visible = true; s.sign.visible = true; }); T.bikes.forEach((b) => { b.visible = true; }); T.auto.visible = true; T.auto.position.set(-18, 0, 5.8); T.auto.rotation.set(0, PI / 2, 0); T.blue.door(0); T.city.g.visible = true; T.root.visible = true; NG.pl.forEach((l) => { l.intensity = 0; }); NG.spot.intensity = 0; NG.U.mask.value = 0.12; T.blue.g.visible = false; };
  const spl = { a: 0, b: 0 };
  FILM.find = (t) => { const S = FILM.shots; for (let i = S.length - 1; i >= 0; i--) if (t >= S[i].a - 1e-5) return S[i]; return S[0]; };
  let caps;
  FILM.draw = (c, t) => {
    T = T || TOWN.build(); window.TW = T; if (!FILM.sorted) { FILM.shots.sort((x, y) => x.a - y.a); FILM.sorted = 1; } reset(); const s = FILM.find(t), lt = t - s.a;
    const td = typeof s.tod === 'function' ? s.tod(t) : s.tod; Array.isArray(td) ? NG.tod(...td) : NG.tod(td || 'noon');
    s.cam(t - 1 / 60); const pv = NG.pvNow(); s.cam(t); NG.pvNow();
    const sh = typeof s.sh === 'function' ? s.sh(t) : s.sh || [[0, 0, 3], 11]; NG.shadow(...sh);
    { const C = NG.cam, f = V(0, 0, -1).applyQuaternion(C.quaternion); T.mega.g.visible = !(f.z < -0.3 && C.position.z > 7.4 && C.position.z < 16); }
    NG.perform(s, t, reset); if (FILM.noRender) return; const q = { focus: 6, ap: 0.5, ...(s.post ? s.post(t, lt) : {}) }; if (s.mb !== 0) q.prevPV = pv;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(NG.render(t, q), 0, 0);
    if (s.over) { c.save(); s.over(c, t, lt); c.restore(); }
    if (!caps) caps = NG.caps(window.NGW, { keys: FILM.keys || [] });
    if (!FILM.nocap && !(s.capEnd && t > s.capEnd)) caps(c, t, (typeof s.capY === "function" ? s.capY(t) : s.capY) || 1392, 88, s.nocap);
  };
  FILM.ready = () => Promise.all([document.fonts.load("900 40px 'Poppins ExtraBold'"), document.fonts.load("700 40px 'Poppins Bold'"), UI.ready]);
  /** draw a 2D element with bounce */
  ST.pop2 = (c, x, y, s, r, f) => { if (s <= 0.002) return; c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(c); c.restore(); };
  FILM.keys = ['phone', 'nahi', 'khaali', 'dabbe', 'dabba', 'teen', 'sau', 'order', 'ruko!', 'ruko', 'naukri', 'online', 'chaalees', 'gyaarah', 'sab', 'app', 'stock', 'customer', 'sharma', 'ting!', 'gyaarah', 'scan', 'bill', 'toota', 'gupta', 'verma', 'manzil', 'thok', 'auction', 'bika!', 'aath', 'kamai', 'commission', 'nau', 'hazaar', 'dashboard', 'baarah', 'mujhe', 'vendor', 'website', 'admin', 'naam', 'customised', 'paanch', 'pachaas', 'godown', 'follow', 'jodo'];
})();
