// NG props — things people hold, drop, join and count. Built once, hidden at the start of every frame, shown by the shot that needs them.
(function () {
  const { V, clamp, lerp, R, E, rr, F, K, ss, spring, drop } = NG; const C = (h) => new THREE.Color(h), PI = Math.PI;
  const PR = window.PR = {}, pool = {}; const live = [];
  /** PR.get(key, make) → object3D or {g}; hidden automatically every frame until used */
  PR.get = (k, make) => { let o = pool[k]; if (!o) { o = pool[k] = make(); const g = o.g || o; if (!g.parent) NG.scene.add(g); live.push(g); } (o.g || o).visible = true; return o; };
  PR.each = (f) => Object.entries(pool).forEach(([k, o]) => f(k, o)); PR.hideAll = () => live.forEach((g) => { g.visible = false; });
  const put = PR.put = (o, p, r = [0, 0, 0], s = 1) => { const g = o.g || o; g.position.set(...p); if (r.isQuaternion) g.quaternion.copy(r); else g.rotation.set(...r); if (Array.isArray(s)) g.scale.set(...s); else g.scale.setScalar(s); return o; };
  const M = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };

  // ================================================================== the phone: 1 unit tall, milled edge, real glass, camera island, live 780 x 1688 screen
  const rrs = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -PI / 2, 0); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, PI / 2, PI); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, PI, PI * 1.5); return s; };
  const face = (w, h, r) => { const g = new THREE.ShapeGeometry(rrs(w, h, r), 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; }; PR.face = face; PR.rrs = rrs;
  const slab = (w, h, d, r, bv = 0.008) => { const g = new THREE.ExtrudeGeometry(rrs(w - bv * 2, h - bv * 2, r - bv), { depth: d - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 4, curveSegments: 12 }); g.translate(0, 0, -(d - bv * 2) / 2); return g; }; PR.slab = slab;
  const SCR = PR.SCR = 1.32;
  PR.phone = (key, hex = 0x1d2440) => PR.get('phone' + key, () => {
    const g = new THREE.Group(), h = 1, w = 0.474, d = 0.05;
    const fr = M(slab(w, h, d, 0.072), new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0.75, roughness: 0.26, clearcoat: 0.6, envMapIntensity: 1.5 })); g.add(fr); NG.ink(fr, 0.005);
    const gl = M(face(w - 0.012, h - 0.012, 0.066), new THREE.MeshPhysicalMaterial({ color: 0x020308, roughness: 0.08, envMapIntensity: 1.2 }), false); gl.position.z = d / 2 + 0.0006; g.add(gl);
    const cv = document.createElement('canvas'); cv.width = 780; cv.height = 1688; const x = cv.getContext('2d');
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    const sm = new THREE.MeshBasicMaterial({ map: t, color: C(0xffffff).multiplyScalar(SCR), fog: false }), sc = M(face(w - 0.026, h - 0.026, 0.06), sm, false); sc.position.z = d / 2 + 0.0022; sc.receiveShadow = false; g.add(sc);
    const b = new NG.Bake(), bk = C(hex).multiplyScalar(0.8).getHex(); b.add('gloss', slab(0.19, 0.2, 0.02, 0.045, 0.004), bk, [-0.115, 0.365, -d / 2 - 0.006]);
    [[-0.155, 0.41], [-0.155, 0.325], [-0.075, 0.368]].forEach(([a, c]) => { b.cyl('metal', 0xb8bcc8, 0.034, 0.034, 0.02, [a, c, -d / 2 - 0.018], [PI / 2, 0, 0], 22); b.cyl('gloss', 0x06070c, 0.027, 0.027, 0.022, [a, c, -d / 2 - 0.019], [PI / 2, 0, 0], 22); });
    b.box('metal', 0x9aa0b4, 0.008, 0.09, 0.018, [w / 2 + 0.002, 0.12, 0]); b.box('metal', 0x9aa0b4, 0.008, 0.055, 0.018, [-w / 2 - 0.002, 0.2, 0]); b.box('metal', 0x9aa0b4, 0.008, 0.055, 0.018, [-w / 2 - 0.002, 0.12, 0]); b.build(g);
    let last = '';
    return { g, sm, sc, frame: fr, dim: [w, h, d],
      /** paint(name, k, o): one of the UI screens, or a function */
      paint(n, k, q) { if (NG.dry) return this; const id = (typeof n === 'string' ? n : 'fn') + '|' + k.toFixed(3); if (id === last) return this; last = id; x.setTransform(2, 0, 0, 2, 0, 0); x.globalAlpha = 1; x.shadowColor = 'transparent'; x.clearRect(0, 0, 390, 844); x.save(); (typeof n === 'string' ? UI[n] : n)(x, k, q || {}); x.restore(); t.needsUpdate = true; return this; },
      lum(v) { sm.color.setScalar(SCR * v); return this; } };
  });

  /** the old cracked phone: one hero object for the whole third act. set(crack 0..1, lit 0..1, sweep 0..1) */
  PR.note = (key = '') => PR.get('note' + key, () => {
    const g = new THREE.Group(), w = 0.5, h = 1, d = 0.07;
    const fr = M(slab(w, h, d, 0.07, 0.012), new THREE.MeshPhysicalMaterial({ color: 0x8f97a6, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.4 })); g.add(fr); NG.ink(fr, 0.005);
    const bk = M(slab(w - 0.02, h - 0.02, 0.02, 0.06, 0.006), new THREE.MeshPhysicalMaterial({ color: 0x14161f, roughness: 0.2, clearcoat: 1 })); bk.position.z = -d / 2; g.add(bk);
    const bb = new NG.Bake(); bb.cyl('gloss', 0x06070c, 0.05, 0.05, 0.02, [0, 0.34, -d / 2 - 0.014], [PI / 2, 0, 0], 28); bb.cyl('metal', 0xb8bcc8, 0.058, 0.058, 0.012, [0, 0.34, -d / 2 - 0.01], [PI / 2, 0, 0], 28); bb.build(g);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const sm = new THREE.MeshBasicMaterial({ map: t, fog: false }), sc = M(face(w - 0.02, h - 0.02, 0.06), sm, false); sc.position.z = d / 2 + 0.0015; g.add(sc); let last = '';
    const crack = (c, k) => {
      const r = R(71);
      [[340, 300], [110, 780]].forEach(([cx, cy], j) => {
        const N = j ? 12 : 20;
        for (let i = 0; i < N; i++) { let a = i / N * 6.283 + r() * 0.3, px = cx, py = cy; const L = (160 + r() * 480) * k * (j ? 0.6 : 1), n = 7; c.beginPath(); c.moveTo(px, py); for (let q = 0; q < n; q++) { a += (r() - 0.5) * 0.5; px += Math.cos(a) * L / n; py += Math.sin(a) * L / n; c.lineTo(px, py); } c.strokeStyle = `rgba(235,242,255,${0.55 + r() * 0.4})`; c.lineWidth = 1.2 + r() * 2.6; c.stroke(); }
        for (let i = 1; i < 5; i++) { c.beginPath(); for (let q = 0; q <= 14; q++) { const a = q / 14 * 6.283, d2 = i * 34 * k * (0.75 + r() * 0.5); c.lineTo(cx + Math.cos(a) * d2, cy + Math.sin(a) * d2); } c.strokeStyle = 'rgba(225,235,255,.5)'; c.lineWidth = 1.6; c.stroke(); }
        const g2 = c.createRadialGradient(cx, cy, 0, cx, cy, 80 * k + 1); g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(0.3, 'rgba(230,240,255,.4)'); g2.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = g2; c.beginPath(); c.arc(cx, cy, 80 * k + 1, 0, 7); c.fill();
      });
    };
    return { g, dim: [w, h, d], set(cr = 1, on = 0, sw = 0) { if (NG.dry) return this;
      const id = [cr, on, sw].map((v) => v.toFixed(2)).join();
      if (id !== last) {
        last = id; x.globalAlpha = 1; x.fillStyle = '#0b0c13'; x.fillRect(0, 0, 512, 1024); x.save(); rr(x, 22, 92, 468, 836, 8); x.clip();
        const a = x.createLinearGradient(0, 92, 0, 928); a.addColorStop(0, '#16205e'); a.addColorStop(0.45, '#7a3cdc'); a.addColorStop(0.8, '#ff7a3c'); a.addColorStop(1, '#ffd45a');
        x.globalAlpha = on; x.fillStyle = a; x.fillRect(0, 0, 512, 1024); x.globalAlpha = on * 0.95; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = F(120); x.fillText('10:24', 256, 320); x.font = F(34); x.fillText('Naya jaisa', 256, 376); x.globalAlpha = 1;
        if (on < 1) { x.fillStyle = `rgba(22,24,36,${1 - on})`; x.fillRect(0, 0, 512, 1024); } x.restore();
        x.strokeStyle = '#3a3f50'; x.lineWidth = 5; rr(x, 212, 948, 88, 40, 20); x.stroke(); x.fillStyle = '#2a2e3c'; rr(x, 206, 44, 100, 12, 6); x.fill(); if (cr > 0) crack(x, cr);
        if (sw > 0 && sw < 1) { const y = lerp(-200, 1200, sw), q = x.createLinearGradient(0, y - 160, 0, y + 60); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.8, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.rotate(-0.12); x.fillStyle = q; x.fillRect(-200, y - 160, 900, 220); x.restore(); }
        t.needsUpdate = true;
      }
      sm.color.setScalar(1 + on * 0.35); return this;
    } };
  });

  // ================================================================== the empty boxes
  const DES = [['ph-blue', '#f4f6fb', '#1b2c6f', 'NOVA'], ['ph-orange', '#ff6a3c', '#ffffff', 'SUNSET'], ['ph-mint', '#d8f2e0', '#14533a', 'AERO'], ['earbuds', '#1f2a5a', '#ffffff', 'PODS'], ['watch', '#ffd02e', '#3a1a00', 'TIME'], ['headphone', '#e8e2f8', '#4a2aa0', 'BASS']]; const DT = {};
  const dtex = (i) => DT[i] || (DT[i] = NG.ctex(256, 512, (c) => { const [n, bg, fg, t] = DES[i]; c.fillStyle = bg; c.fillRect(0, 0, 256, 512); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(128, 220, 120, 0, 7); c.fill(); UI.img(c, n, 24, 84, 208, 280); c.fillStyle = fg; c.textAlign = 'center'; c.font = F(50); c.fillText(t, 128, 448); c.fillRect(88, 468, 80, 6); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, 0, 256, 6); c.fillRect(0, 506, 256, 6); }).tex);
  const BX = [0.2, 0.36, 0.1]; PR.BX = BX;
  const thin = {}; const sideM = (i) => thin[i] || (thin[i] = NG.mat(DES[i][1], { dirt: 0.1, r: 0.55 })), frM = {}, frontM = (i) => frM[i] || (frM[i] = NG.mat('#ffffff', { map: dtex(i), dirt: 0.08, r: 0.5 })); let innM, trayM;
  /** one box. open(k): the lid lifts off and shows there is nothing inside */
  PR.dabba = (key, i = 0) => PR.get('dab' + key, () => {
    const [w, h, d] = BX, g = new THREE.Group(), side = sideM(i), fr = frontM(i), inn = innM || (innM = NG.mat(0x8a7a66, { dirt: 0.1, r: 0.9 })), lid = new THREE.Group(), th = 0.006, base = new THREE.Group();
    [[w - 0.012, h - 0.012, th, 0, 0, -d / 2 + th], [th, h - 0.012, d - 0.01, -w / 2 + 0.01, 0, 0], [th, h - 0.012, d - 0.01, w / 2 - 0.01, 0, 0], [w - 0.012, th, d - 0.01, 0, h / 2 - 0.01, 0], [w - 0.012, th, d - 0.01, 0, -h / 2 + 0.01, 0]].forEach(([a, b, c, x, y, z]) => { const m = M(new THREE.BoxGeometry(a, b, c), z < -0.01 && !x && !y ? [side, side, side, side, inn, side] : inn); m.position.set(x, y, z); base.add(m); });
    const tray = M(new THREE.BoxGeometry(w * 0.6, h * 0.7, 0.004), trayM || (trayM = NG.mat(0x3a3028, { dirt: 0 }))); tray.position.z = -d / 2 + 0.014; base.add(tray);
    const ld = d * 0.8, f = M(new THREE.BoxGeometry(w, h, th), [side, side, side, side, fr, inn]); f.position.z = d / 2; lid.add(f);
    [[th, h, ld, -w / 2, 0], [th, h, ld, w / 2, 0], [w, th, ld, 0, h / 2], [w, th, ld, 0, -h / 2]].forEach(([a, b, c, x, y]) => { const m = M(new THREE.BoxGeometry(a, b, c), side); m.position.set(x, y, d / 2 - ld / 2); lid.add(m); }); g.add(base, lid); NG.ink(f, 0.004);
    return { g, lid, base, dim: [w, h, d], open(k, dir = 1) { lid.position.set(k * 0.02 * dir, k * 0.2, k * 0.15); lid.rotation.set(-k * 0.95, 0, k * 0.14 * dir); return this; } };
  });

  // ================================================================== Vicky's back wall: four planks, thirty-six boxes
  PR.ROW = [0.56, 0.97, 1.38, 1.79]; PR.NB = 36;
  PR.slot = (i) => [-1.08 + (i % 9) * 0.27, PR.ROW[Math.floor(i / 9)] + BX[1] / 2 + 0.02, -2.42];
  PR.shelf = () => PR.get('shelf', () => { const g = new THREE.Group(), b = new NG.Bake(); PR.ROW.concat([2.2]).forEach((y) => b.box('wood', 0x9a6436, 2.56, 0.035, 0.3, [0, y, -2.48], [0, 0, 0], 0.008)); [-1.27, 1.27].forEach((x) => b.box('wood', 0x7a4c28, 0.04, 2.1, 0.3, [x, 1.2, -2.5])); b.box('inner', 0x2f7f80, 2.56, 2.05, 0.02, [0, 1.25, -2.64]); for (let i = 0; i < 4; i++) b.box('glow', 0xffe2a8, 2.4, 0.012, 0.012, [0, PR.ROW[i] + 0.385, -2.34]); b.build(g); return { g }; });
  /** whole wall at once. f(i) → {p offset, r, open, s, hide} */
  PR.wall = (f = () => ({})) => { PR.shelf(); for (let i = 0; i < PR.NB; i++) { const q = f(i) || {}; if (q.hide) continue; const s = PR.slot(i), o = PR.dabba('w' + i, (i * 7 + Math.floor(i / 9) * 2) % 6), a = q.p || [0, 0, 0]; put(o, [s[0] + a[0], s[1] + a[1], s[2] + a[2]], q.r || [0, ((i * 37) % 7 - 3) * 0.02, 0], q.s ?? 1); o.open(q.open || 0, i % 2 ? 1 : -1); } };
  PR.counter = () => PR.get('counter', () => {
    const g = new THREE.Group(), b = new NG.Bake(); b.box('wood', 0x8a5228, 1.7, 0.8, 0.42, [0, 0.55, -0.62], [0, 0, 0], 0.02); for (let i = 0; i < 3; i++) b.box('wood', 0xa8682f, 0.5, 0.56, 0.02, [-0.56 + i * 0.56, 0.54, -0.405], [0, 0, 0], 0.01); b.box('wood', 0x5a3218, 1.8, 0.05, 0.52, [0, 0.97, -0.62], [0, 0, 0], 0.014); b.build(g);
    const t = NG.ctex(1024, 220, (c) => { c.fillStyle = '#ffc62e'; c.fillRect(0, 0, 1024, 220); c.fillStyle = '#a81e1e'; c.textAlign = 'center'; c.font = NG.HI(92); c.fillText('उधार मांग कर', 512, 100); c.font = NG.HI(70); c.fillText('शर्मिंदा न करें', 512, 185); TOWN.aged(c, 1024, 220, 4); }), s = M(new THREE.PlaneGeometry(0.78, 0.168), NG.mat('#fff', { map: t.tex, dirt: 0.2 })); s.position.set(0, 0.56, -0.388); g.add(s); return { g };
  });

  // ================================================================== parcels, coins, notes, shards (instanced). put() appends for this frame
  const inst = (k, make) => { const key = 'i' + k; let o = pool[key]; if (!o) { o = pool[key] = make(); o.m.visible = false; live.push(o.m); o.ap = (...a) => { o.put(...a); o.end(); }; } if (!o.m.visible) { o.begin(); o.end(); o.m.visible = true; } return { put: (...a) => { o.ap(...a); } }; };
  const ptex = () => NG.ctex(256, 256, (c) => { c.fillStyle = '#d9a35c'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffd02e'; c.fillRect(96, 0, 64, 256); c.fillRect(0, 96, 256, 64); c.save(); c.translate(64, 64); c.scale(0.5, 0.5); c.fillStyle = '#ffd02e'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); NG.vkLogo(c, 256); c.restore(); c.strokeStyle = 'rgba(70,36,8,.5)'; c.lineWidth = 8; c.strokeRect(2, 2, 252, 252); }).tex;
  let parM; const parMat = () => parM || (parM = NG.mat('#ffffff', { map: ptex(), dirt: 0.15, r: 0.7 }));
  PR.parcels = () => inst('parcel', () => NG.pool(new THREE.RoundedBoxGeometry(1, 1, 1, 2, 0.05), parMat(), 420, { cast: true, recv: true }));
  PR.parcel = (k) => PR.get('par' + k, () => { const m = M(new THREE.RoundedBoxGeometry(1, 1, 1, 2, 0.05), parMat()), g = new THREE.Group(); g.add(m); NG.ink(m, 0.006); return { g, dim: [1, 1, 1] }; });
  const ctx2 = () => NG.ctex(256, 256, (c) => { c.fillStyle = '#e0a11e'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fbe08a'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.fillStyle = '#fff0b0'; c.font = F(150); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 128, 138); }).tex;
  PR.coins = () => inst('coin', () => { const t = ctx2(), side = new THREE.MeshStandardMaterial({ color: 0xe8ac2a, metalness: 0.95, roughness: 0.25, envMapIntensity: 1.7 }), f = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, metalness: 0.6, roughness: 0.3, envMapIntensity: 1.5 }); return NG.pool(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 30), [side, f, f], 500, { cast: true, recv: true }); });
  const ntex = (v, col) => NG.ctex(512, 240, (c) => { c.fillStyle = col; c.fillRect(0, 0, 512, 240); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 8; c.strokeRect(14, 14, 484, 212); c.strokeStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(400, 120, 10 + i * 8, 0, 7); c.lineWidth = 2; c.stroke(); } c.fillStyle = '#fff'; c.font = F(100); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('₹' + v, 40, 130); c.font = F(22); c.fillText('KAHAANI BANK', 44, 44); }).tex;
  PR.rup = (v = 100, col = '#7a62c8') => inst('rup' + v, () => { const g = new THREE.PlaneGeometry(1, 0.47, 10, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin((a.getX(i) + 0.5) * 4.4) * 0.05); g.computeVertexNormals(); return NG.pool(g, NG.mat('#fff', { map: ntex(v, col), ds: 1, dirt: 0.1, r: 0.8 }), 260, { cast: true, recv: true }); });
  PR.bundle = () => inst('bun', () => { const top = NG.mat('#fff', { map: ntex(500, '#8a9a70'), dirt: 0.1 }), sd = NG.mat('#fff', { dirt: 0.1, map: NG.ctex(128, 64, (c) => { c.fillStyle = '#dfe4d0'; c.fillRect(0, 0, 128, 64); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a8b094' : '#c8d0b4'; c.fillRect(0, i * 4, 128, 2); } c.fillStyle = '#e8402c'; c.fillRect(50, 0, 28, 64); }).tex }); return NG.pool(new THREE.BoxGeometry(1, 0.3, 0.47), [sd, sd, top, top, sd, sd], 420, { cast: true, recv: true }); });
  PR.shards = () => inst('shard', () => { const g = new THREE.TetrahedronGeometry(0.5); g.scale(1, 1, 0.12); return NG.pool(g, new THREE.MeshPhysicalMaterial({ color: 0xcfe2f2, metalness: 0.3, roughness: 0.05, envMapIntensity: 2.4 }), 260, { cast: true }); });
  const pf = (k, hex, n, o) => () => inst('pf' + k, () => NG.puffs(n, hex, o));
  PR.dust = pf('dust', 0xd8c2a0, 260, { op: 0.42 }); PR.smoke = pf('smoke', 0xf2f0ea, 120, { op: 0.28 }); PR.spark = pf('spark', 0xffd27a, 400, { add: 1, i: 3 }); PR.blueG = pf('blue', 0x5a8aff, 300, { add: 1, i: 2.6 }); PR.white = pf('white', 0xffffff, 200, { add: 1, i: 2.2 });
  /** burst of dust at p from t0 */
  PR.puff = (t, t0, p, o = {}) => { const k = (t - t0) / (o.dur || 0.9); if (k <= 0 || k >= 1) return; const d = PR[o.kind || 'dust'](), r = R(o.seed || 3), n = o.n || 18; for (let i = 0; i < n; i++) { const a = r() * 6.283, v = (0.4 + r() * 0.8) * (o.r || 0.8), e = 1 - Math.exp(-3.4 * k); d.put([p[0] + Math.cos(a) * v * e, p[1] + (0.05 + r() * 0.5 * (o.up ?? 0.7)) * e, p[2] + Math.sin(a) * v * e * (o.flat ?? 1)], (o.s || 0.4) * (0.5 + r() * 0.7) * Math.sin(Math.min(1, k * 1.9 + 0.12) * PI * 0.5) * (1 - k) ** 0.6, r() * 6 + k); } };
  PR.burst = (t, t0, p, o = {}) => { const k = (t - t0) / (o.dur || 0.8); if (k <= 0 || k >= 1) return; const d = PR[o.kind || 'spark'](), r = R(o.seed || 5), n = o.n || 40, e = 1 - Math.exp(-4 * k); for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), v = (0.3 + r()) * (o.r || 1); d.put([p[0] + Math.cos(a) * Math.sin(b) * v * e, p[1] + Math.cos(b) * v * e - (o.g ?? 1.2) * k * k, p[2] + Math.sin(a) * Math.sin(b) * v * e], (o.s || 0.1) * (0.4 + r()) * (1 - k), 0); } };
  /** shock ring lying on the ground or facing the lens */
  PR.ring = (key, t, t0, p, o = {}) => { const k = (t - t0) / (o.dur || 0.6); if (k <= 0 || k >= 1) return; const q = PR.get('ring' + key, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), new THREE.MeshBasicMaterial({ color: C(o.c || 0xffd27a).multiplyScalar(2.2), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); return { g: m, m }; }); put(q, p, o.rot || [-PI / 2, 0, 0], (o.r || 2) * E('expo.out')(k) + 0.01); if (o.cam) q.g.quaternion.copy(NG.cam.quaternion); q.m.material.opacity = (1 - k) ** 1.4 * (o.op ?? 1); };

  // ================================================================== huge extruded words that live in the street
  PR.word = (str, o = {}) => PR.get('word' + str + (o.k || ''), () => {
    const T = T3.text(str, { size: 1, depth: o.depth ?? 0.34, mat: new THREE.MeshPhysicalMaterial({ color: o.c ?? 0xffc62e, roughness: 0.34, metalness: o.m ?? 0.1, clearcoat: 0.8, envMapIntensity: 1.1, emissive: C(o.c ?? 0xffc62e), emissiveIntensity: o.em ?? 0.12 }), side: new THREE.MeshPhysicalMaterial({ color: o.s ?? 0xb3261a, roughness: 0.4, envMapIntensity: 1 }) }), g = new THREE.Group();
    const o3 = T.g || T.group || T; g.add(o3); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); const bb = new THREE.Box3().setFromObject(g); return { g, T, chars: T.chars, w: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y, y0: bb.min.y };
  });

  // ================================================================== routes drawn over the city, pins, light columns
  PR.route = (key, pts, o = {}) => {
    const q = PR.get('route' + key, () => {
      const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', o.ten ?? 0.2), g = new THREE.TubeGeometry(cv, o.seg || 90, o.r || 0.1, 8, false);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: o.dt ?? true, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, b: { value: 1 }, t: { value: 0 }, c: { value: C(o.c || 0xffb52e) }, i: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float a,b,t,i; uniform vec3 c; varying vec2 u; void main(){ if(u.x<a||u.x>b) discard; float d = .55+.45*smoothstep(.35,.65,abs(fract(u.x*14.-t*1.6)-.5)*2.); float h = exp(-(b-u.x)*26.); gl_FragColor = vec4(c*(d*1.5+h*5.)*i,1.); }' });
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 4; return { g: me, m, cv };
    });
    q.set = (a, b, t, i = 1) => { const u = q.m.uniforms; u.a.value = a; u.b.value = Math.max(1e-4, b); u.t.value = t; u.i.value = i; q.g.visible = b > a && i > 0; return q; }; q.at = (k) => { const p = q.cv.getPointAt(clamp(k)); return [p.x, p.y, p.z]; }; q.dir = (k) => { const p = q.cv.getTangentAt(clamp(k)); return Math.atan2(p.x, p.z); }; return q;
  };
  PR.pin = (key, icon, hex = 0xffd02e) => PR.get('pin' + key, () => {
    const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, 0.5, -0.65, PI + 0.65); s.lineTo(0, -0.95);
    const b = M(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 30 }), new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.3, clearcoat: 0.8, emissive: C(hex), emissiveIntensity: 0.35 })); b.position.set(0, 0.95, -0.08); g.add(b); NG.ink(b, 0.012);
    const t = NG.ctex(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); UI.img(c, icon, 34, 34, 188, 188); }).tex; [1, -1].forEach((z) => { const f = new THREE.Mesh(new THREE.CircleGeometry(0.39, 40), new THREE.MeshBasicMaterial({ map: t, color: C(0xffffff).multiplyScalar(1.25) })); f.position.set(0, 0.95, z * 0.135); if (z < 0) f.rotation.y = PI; g.add(f); }); return { g };
  });
  PR.beam = (key, hex = 0xffc24a) => PR.get('beam' + key, () => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(hex) }, i: { value: 1 } }, vertexShader: 'varying vec2 u; varying vec3 n, v; void main(){ u = uv; n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float i; varying vec2 u; varying vec3 n, v; void main(){ float f = pow(abs(dot(normalize(n),v)),1.6); gl_FragColor = vec4(c*(1.-u.y)*(1.-u.y)*f*i,1.); }' }), g = new THREE.CylinderGeometry(1, 1, 1, 30, 1, true); g.translate(0, 0.5, 0); const q = new THREE.Mesh(g, m); q.frustumCulled = false;
    return { g: q, m, set(p, r, h, i) { q.position.set(...p); q.scale.set(r, h, r); m.uniforms.i.value = i; q.visible = i > 0.001; return this; } };
  });

  // ================================================================== cut-out cards, monitor, jar, gavel, paper, basket, plank, labels
  PR.card = (key, icon, o = {}) => PR.get('card' + key, () => { const t = NG.ctex(512, 512, (c) => { c.clearRect(0, 0, 512, 512); UI.img(c, icon, 16, 16, 480, 480); }, { alpha: true }).tex, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, color: C(0xffffff).multiplyScalar(o.i ?? 1.15), side: THREE.DoubleSide })); m.castShadow = true; const g = new THREE.Group(); g.add(m); return { g, m, face(roll = 0) { g.quaternion.copy(NG.cam.quaternion); g.rotateZ(roll); return this; } }; });
  PR.monitor = (key = '') => PR.get('mon' + key, () => {
    const g = new THREE.Group(), b = new NG.Bake(); b.box('clean', 0x14161f, 1.66, 1.07, 0.05, [0, 0, 0], [0, 0, 0], 0.02); b.box('clean', 0x22252f, 0.9, 0.6, 0.06, [0, 0, -0.04], [0, 0, 0], 0.03); b.cyl('metal', 0xaab0bc, 0.04, 0.04, 0.4, [0, -0.6, -0.03]); b.box('metal', 0xaab0bc, 0.5, 0.025, 0.3, [0, -0.8, 0], [0, 0, 0], 0.01); b.build(g);
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1000; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: t, color: C(0xffffff).multiplyScalar(1.2) })); s.position.z = 0.0262; g.add(s); let last = '';
    return { g, paint(n, k, q) { const id = n + k.toFixed(3); if (id === last) return this; last = id; x.setTransform(1.25, 0, 0, 1.25, 0, 0); x.save(); UI[n](x, k, q || {}); x.restore(); t.needsUpdate = true; return this; } };
  });
  PR.jar = () => PR.get('jar', () => { const g = new THREE.Group(), gl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.46, 1.1, 40, 1, true), NG.kind('glass')); gl.position.y = 0.55; g.add(gl); const b = new NG.Bake(); b.add('metal', new THREE.TorusGeometry(0.5, 0.035, 10, 44), 0xd8a52c, [0, 1.1, 0], [PI / 2, 0, 0]); b.cyl('clean', 0xbfd6dd, 0.46, 0.46, 0.03, [0, 0.015, 0], [0, 0, 0], 40); b.build(g); const t = NG.ctex(512, 220, (c) => { c.fillStyle = '#fff6da'; rr(c, 0, 0, 512, 220, 30); c.fill(); c.fillStyle = '#a81e1e'; c.font = F(64); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VICKY KA', 256, 70); c.fillText('COMMISSION', 256, 152); }).tex, l = new THREE.Mesh(new THREE.CylinderGeometry(0.497, 0.478, 0.36, 30, 1, true, -0.85, 1.7), NG.mat('#fff', { map: t, dirt: 0.05 })); l.position.y = 0.5; g.add(l); return { g }; });
  PR.gavel = () => PR.get('gavel', () => { const g = new THREE.Group(), b = new NG.Bake(); b.cyl('wood', 0x8a3a1c, 0.2, 0.2, 0.56, [0, 0, 0], [0, 0, 0], 30); [-0.2, 0.2].forEach((y) => b.cyl('metal', 0xe8b43a, 0.212, 0.212, 0.06, [0, y, 0], [0, 0, 0], 30)); b.cyl('wood', 0xa8542a, 0.04, 0.055, 1.2, [0.66, 0, 0], [0, 0, PI / 2], 16); b.build(g); return { g }; });
  PR.block = () => PR.get('gblock', () => { const g = new THREE.Group(), b = new NG.Bake(); b.cyl('wood', 0x7a3016, 0.42, 0.48, 0.16, [0, 0.08, 0], [0, 0, 0], 40); b.cyl('metal', 0xe8b43a, 0.43, 0.43, 0.03, [0, 0.155, 0], [0, 0, 0], 40); b.build(g); return { g }; });
  PR.paper = (key, w, h, paint) => PR.get('paper' + key, () => { const t = NG.ctex(512, Math.round(512 * h / w), paint), gm = new THREE.PlaneGeometry(w, h, 12, 24), m = M(gm, NG.mat('#fff', { map: t.tex, ds: 1, dirt: 0.1, r: 0.9 })); const b = gm.attributes.position.array.slice(); return { g: m, t, dim: [w, h, 0.004], bend(f) { if (NG.dry) return this; const a = gm.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(b[i * 3], b[i * 3 + 1])); a.needsUpdate = true; gm.computeVertexNormals(); return this; } }; });
  PR.basket = () => PR.get('basket', () => { const g = new THREE.Group(), b = new NG.Bake(); for (let i = 0; i < 6; i++) b.add('wood', new THREE.TorusGeometry(0.24 - (5 - i) * 0.014, 0.024, 8, 30), i % 2 ? 0xc08a4a : 0xa87238, [0, i * 0.045, 0], [PI / 2, 0, 0]); b.cyl('wood', 0x9a6430, 0.17, 0.17, 0.02, [0, 0, 0], [0, 0, 0], 24); b.add('wood', new THREE.TorusGeometry(0.22, 0.016, 8, 24, PI), 0x8a5a2a, [0, 0.22, 0]); b.build(g); return { g }; });
  /** hand-painted board that gets nailed over the shop sign */
  PR.plank = () => PR.get('plank', () => {
    const t = NG.ctex(1024, 300, (c) => { c.fillStyle = '#e8d2a0'; c.fillRect(0, 0, 1024, 300); const r = R(3); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(120,70,20,${0.05 + r() * 0.12})`; c.fillRect(0, r() * 300, 1024, 1 + r() * 4); } c.fillStyle = 'rgba(70,36,8,.6)'; c.fillRect(0, 146, 1024, 6); c.fillStyle = '#b01818'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = F(138); c.save(); c.translate(512, 152); c.transform(1, -0.02, 0, 1, 0, 0); c.fillText('KHAALI DABBA', 0, 0, 950); c.restore(); for (let i = 0; i < 7; i++) c.fillRect(110 + i * 128 + r() * 40, 208, 5 + r() * 4, 26 + r() * 46); [[40, 40], [984, 40], [40, 260], [984, 260]].forEach(([x, y]) => { c.fillStyle = '#4a4a52'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }); });
    const w = M(new THREE.BoxGeometry(2.6, 0.76, 0.05), [0, 0, 0, 0, 1, 0].map((q) => (q ? NG.mat('#fff', { map: t.tex, dirt: 0.3, inner: 0.6 }) : NG.mat(0xa87a44)))); NG.ink(w, 0.01); const g = new THREE.Group(); g.add(w); return { g };
  });
  /** small label floating in the world, always facing the lens */
  PR.tag = (key, paint, w, h, o = {}) => PR.get('tag' + key, () => { const t = NG.ctex(Math.round(w * 400), Math.round(h * 400), paint, { alpha: true }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, color: C(0xffffff).multiplyScalar(o.i ?? 1.2), depthTest: o.dt ?? true, side: THREE.DoubleSide })); m.renderOrder = 6; return { g: m, t, face(roll = 0) { m.quaternion.copy(NG.cam.quaternion); m.rotateZ(roll); return this; } }; });
  /** pill label: text on a coloured plate */
  PR.pill = (key, s, bg = '#e8402c', fg = '#fff', w = 1.4, h = 0.36) => PR.tag('pill' + key, (c, W, H) => { const ww = Math.round(w * 400), hh = Math.round(h * 400); c.clearRect(0, 0, ww, hh); c.fillStyle = '#17101a'; rr(c, 0, 0, ww, hh, hh * 0.4); c.fill(); c.fillStyle = bg; rr(c, 7, 7, ww - 14, hh - 14, hh * 0.36); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; NG.fit(c, s, ww * 0.88, hh * 0.62); c.fillText(s, ww / 2, hh * 0.53); }, w, h);
})();
