// grc03 film library 2/4 — CAST: the one clone app that returns in every style, plus the performers.
//   CLONE.names[100]  CLONE.hues[100]  CLONE.logo(c, i, x, y, r, col)      CLONE.paint(c, w, h, {i, name, hue, state, ...})
//   CLONE.tex(i, o)                     phone-screen texture               CLONE.phone(o) → {g, scr, body, set(i,o)}  real 3D phone
//   BLK.avatar(o) → {g, head, armL, armR, legL, legR, face(name), pose(name, lt, o)}   original blocky toy people
//   BLK.crowd(n, o) → {g, set(i, {x,y,z,ry,sc,arm,leg,bob}), done()}       instanced crowd, every one holding the clone
//   BLK.tree() BLK.cloud() BLK.shop(o)
//   STK.draw(c, w, h, p)                flat ink stickman (pose + face + outfit + prop)      STK.board(o) → billboard with shadow
(function () {
  const { clamp, lerp, R, E } = GF;

  // ================================================================== the clone app
  const A = ['Sasta', 'Fresh', 'Ghar', 'Apna', 'Daily', 'Mohalla', 'Super', 'Fatafat', 'Desi', 'City'], B = ['Bazaar', 'Kirana', 'Basket', 'Grocer', 'Thela', 'Mart', 'Dukaan', 'Sabzi', 'Ration', 'Cart'];
  const names = [], hues = []; { const r = R(404); for (let i = 0; i < 100; i++) { names.push(A[(i * 3 + Math.floor(i / 10)) % 10] + ' ' + B[(i * 7 + Math.floor(i / 10) * 3) % 10]); hues.push(Math.round((i * 137.5 + r() * 14) % 360)); } hues[0] = 145; hues[1] = 22; hues[2] = 265; hues[3] = 205; hues[4] = 338; hues[5] = 48; }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const logo = (c, i, x, y, r, col = '#fff') => {
    c.save(); c.translate(x, y); c.scale(r / 50, r / 50); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round';
    switch (i % 8) {
      case 0: c.beginPath(); c.moveTo(-34, -10); c.lineTo(34, -10); c.lineTo(24, 32); c.lineTo(-24, 32); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -10, 20, Math.PI, 0); c.stroke(); break;
      case 1: c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(-46, 6, -22, -42, 34, -36); c.bezierCurveTo(40, 14, 14, 34, 0, 36); c.fill(); break;
      case 2: c.beginPath(); c.moveTo(8, -40); c.lineTo(-26, 8); c.lineTo(-2, 8); c.lineTo(-8, 40); c.lineTo(28, -10); c.lineTo(4, -10); c.closePath(); c.fill(); break;
      case 3: c.beginPath(); c.moveTo(-38, -28); c.lineTo(-24, -28); c.lineTo(-12, 14); c.lineTo(26, 14); c.lineTo(34, -14); c.lineTo(-18, -14); c.stroke(); c.beginPath(); c.arc(-8, 30, 7, 0, 7); c.arc(22, 30, 7, 0, 7); c.fill(); break;
      case 4: for (let k = 0; k < 5; k++) { const a = -1.57 + k * 1.2566; c.beginPath(); c.arc(Math.cos(a) * 20, Math.sin(a) * 20, 14, 0, 7); c.fill(); } break;
      case 5: c.beginPath(); c.moveTo(-34, 0); c.lineTo(0, -34); c.lineTo(34, 0); c.lineTo(24, 0); c.lineTo(24, 32); c.lineTo(-24, 32); c.lineTo(-24, 0); c.closePath(); c.fill(); break;
      case 6: c.beginPath(); c.arc(0, 4, 30, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(8, -46, 24, -42); c.stroke(); break;
      default: c.beginPath(); for (let k = 0; k < 10; k++) { const a = -1.57 + k * 0.6283, q = k % 2 ? 17 : 38; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill();
    }
    c.restore();
  };
  const PK = ['milk', 'bread', 'eggs', 'atta', 'oil', 'veg']; const PN = ['Doodh 500ml', 'Bread', 'Ande x12', 'Atta 5kg', 'Tel 1L', 'Sabzi']; const PP = [32, 45, 84, 245, 138, 60];
  const pics = {}; const pic = (n) => pics[n] || (pics[n] = T3.img(n));
  /** 390×844 logical. ALWAYS the same layout — only name, colour and logo change. That is the whole joke. */
  const paint = (c, w, h, o = {}) => {
    const i = o.i ?? 0, hue = o.hue ?? hues[i % 100], name = o.name ?? names[i % 100], S = w / 390; const col = o.col || `hsl(${hue} 72% 42%)`, lite = `hsl(${hue} 70% 94%)`, mid = `hsl(${hue} 75% 55%)`;
    c.save(); c.scale(S, h / 844); c.fillStyle = '#f5f6f8'; c.fillRect(0, 0, 390, 844);
    c.fillStyle = col; c.fillRect(0, 0, 390, 186); c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '700 14px Inter,Arial'; c.textAlign = 'left'; c.fillText('9:41', 28, 28); rr(c, 330, 16, 30, 14, 4); c.fill();
    if (o.logoK !== 0) { c.save(); const k = o.logoK ?? 1; c.translate(47, 82); c.scale(k, k); c.fillStyle = '#fff'; rr(c, -25, -25, 50, 50, 14); c.fill(); logo(c, o.logo ?? i, 0, 0, 18, col); c.restore(); }
    c.save(); c.beginPath(); c.rect(82, 50, 300, 64); c.clip(); c.fillStyle = '#fff'; c.font = '900 27px Inter,Arial'; c.letterSpacing = '-0.8px'; c.fillText(name, 84, 84 + (o.nameY || 0)); if (o.name2) c.fillText(o.name2, 84, 84 + (o.nameY || 0) + 64); c.font = '600 13px Inter,Arial'; c.letterSpacing = '0px'; c.globalAlpha = 0.85; c.fillText('Delivery in 20 min', 85, 106); c.restore();
    c.fillStyle = '#fff'; rr(c, 20, 126, 350, 44, 12); c.fill(); c.strokeStyle = '#9aa0ab'; c.lineWidth = 3; c.beginPath(); c.arc(44, 147, 7, 0, 7); c.moveTo(49, 152); c.lineTo(55, 158); c.stroke(); c.fillStyle = '#9aa0ab'; c.font = '500 16px Inter,Arial'; c.fillText('Search doodh, atta...', 68, 153);
    c.fillStyle = mid; rr(c, 20, 204, 350, 118, 18); c.fill(); c.fillStyle = '#fff'; c.font = '900 26px Inter,Arial'; c.fillText('FLAT 20% OFF', 40, 252); c.font = '600 15px Inter,Arial'; c.fillText('Pehle order pe', 40, 278); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(318, 262, 46, 0, 7); c.fill(); logo(c, o.logo ?? i, 318, 262, 26, '#fff');
    for (let k = 0; k < 6; k++) { const x = 20 + (k % 2) * 180, y = 340 + Math.floor(k / 2) * 142; c.fillStyle = '#fff'; rr(c, x, y, 170, 132, 16); c.fill(); c.fillStyle = lite; rr(c, x + 10, y + 10, 150, 66, 10); c.fill(); const im = pic(PK[k]); if (im.ready) { const q = Math.min(62 / im.height, 80 / im.width); c.drawImage(im, x + 85 - (im.width * q) / 2, y + 43 - (im.height * q) / 2, im.width * q, im.height * q); } c.fillStyle = '#16181d'; c.font = '700 14px Inter,Arial'; c.fillText(PN[k], x + 12, y + 96); c.font = '900 16px Inter,Arial'; c.fillText('₹' + PP[k], x + 12, y + 119); c.fillStyle = col; rr(c, x + 112, y + 100, 48, 24, 8); c.fill(); c.fillStyle = '#fff'; c.font = '800 12px Inter,Arial'; c.fillText('ADD', x + 123, y + 117); }
    c.fillStyle = '#fff'; c.fillRect(0, 772, 390, 72); for (let k = 0; k < 4; k++) { c.fillStyle = k ? '#c3c8d0' : col; rr(c, 42 + k * 88, 788, 26, 26, 8); c.fill(); rr(c, 38 + k * 88, 820, 34, 5, 3); c.fill(); }
    if (o.wipe) { c.globalAlpha = o.wipe; c.fillStyle = '#e9ebee'; c.fillRect(0, 0, 390, 844); }
    c.restore();
  };
  const tex = (i, o = {}) => { const t = T3.ctex(o.w || 390, o.h || 844, (c, w, h, q) => paint(c, w, h, { i, ...o, ...(q || {}) }), o); let key = null; t.set = (q = {}) => { const k = JSON.stringify(q) + PK.every((n) => pic(n).ready); if (k !== key) { key = k; t.redraw(q); } }; return t; };
  /** a real 3D phone (unit height 2): slab, metal rim, buttons, camera bump, live clone screen */
  const phone = (o = {}) => {
    const g = new THREE.Group(), H = 2, W = 0.94, D = 0.1, toon = o.toon; const mk = (hex, q = {}) => toon ? T3.toon(hex) : T3.pbr(hex, { r: 0.32, m: 0.7, cc: 0.6, ...q });
    const body = T3.box(W, H, D, 0.05, mk(o.body || 0x1a1b22)); g.add(body);
    const bez = T3.card(W - 0.02, H - 0.02, 0.12, new THREE.MeshBasicMaterial({ color: 0x050507 })); bez.position.z = D / 2 + 0.002; g.add(bez);
    const st = tex(o.i ?? 0, o.paint || {}); const scr = T3.card(W - 0.07, H - 0.08, 0.1, new THREE.MeshBasicMaterial({ map: st.tex, toneMapped: false })); scr.position.z = D / 2 + 0.005; g.add(scr);
    if (!o.lite) { const b1 = T3.box(0.02, 0.2, 0.05, 0.008, mk(0x3a3c46)); b1.position.set(W / 2 + 0.006, 0.4, 0); g.add(b1); const bump = T3.box(0.34, 0.34, 0.05, 0.07, mk(0x23242c)); bump.position.set(-0.22, 0.72, -D / 2 - 0.02); g.add(bump); [[0.07, 0.07], [-0.07, 0.07], [0.07, -0.07]].forEach(([x, y]) => { const l = T3.cyl(0.055, 0.055, 0.03, mk(0x08080c, { r: 0.05 }), 20); l.rotation.x = Math.PI / 2; l.position.set(-0.22 + x, 0.72 + y, -D / 2 - 0.05); g.add(l); }); }
    return { g, body, scr, st, W, H, D, set(q) { st.set(q); } };
  };
  window.CLONE = { names, hues, logo, paint, tex, phone, pic, PK };

  // ================================================================== blocky toy people (our own cast: kurta, saree, hoodie…)
  const faceTex = {}; const face = (n) => faceTex[n] || (faceTex[n] = T3.ctex(256, 256, (c) => {
    const ink = '#1b1410'; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = ink; c.fillStyle = ink;
    const eye = (x, y = 112, w = 15, h = 21) => { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 5, y - 8, 5, 0, 7); c.fill(); c.fillStyle = ink; };
    const wide = (x) => { c.fillStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(x, 108, 26, 0, 7); c.fill(); c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(x, 110, 8, 0, 7); c.fill(); };
    const brow = (x, d) => { c.lineWidth = 11; c.beginPath(); c.moveTo(x - 24, 70 + d); c.lineTo(x + 24, 70 - d); c.stroke(); };
    const L = 84, Q = 172;
    if (n === 'smile') { eye(L); eye(Q); c.lineWidth = 8; c.beginPath(); c.arc(128, 150, 34, 0.35, 2.8); c.stroke(); }
    if (n === 'grin') { eye(L); eye(Q); brow(L, 0); brow(Q, 0); c.beginPath(); c.moveTo(86, 158); c.lineTo(170, 158); c.bezierCurveTo(168, 214, 88, 214, 86, 158); c.fillStyle = '#7a1420'; c.fill(); c.fillStyle = '#fff'; c.fillRect(92, 159, 72, 13); c.lineWidth = 6; c.stroke(); }
    if (n === 'flat') { eye(L); eye(Q); c.lineWidth = 8; c.beginPath(); c.moveTo(102, 172); c.lineTo(154, 172); c.stroke(); }
    if (n === 'shock') { wide(L); wide(Q); brow(L, -8); brow(Q, 8); c.beginPath(); c.ellipse(128, 184, 18, 26, 0, 0, 7); c.fillStyle = '#7a1420'; c.fill(); c.lineWidth = 6; c.stroke(); c.fillStyle = '#8fd4ff'; c.beginPath(); c.moveTo(224, 60); c.quadraticCurveTo(206, 100, 224, 106); c.quadraticCurveTo(242, 100, 224, 60); c.fill(); }
    if (n === 'angry') { eye(L); eye(Q); brow(L, -14); brow(Q, 14); c.lineWidth = 8; c.beginPath(); c.arc(128, 206, 32, 3.6, 5.8); c.stroke(); }
    if (n === 'smug') { eye(L, 118, 16, 12); eye(Q, 118, 16, 12); c.lineWidth = 9; c.beginPath(); c.moveTo(62, 102); c.lineTo(108, 106); c.moveTo(148, 106); c.lineTo(194, 102); c.stroke(); c.beginPath(); c.moveTo(100, 176); c.quadraticCurveTo(140, 190, 168, 160); c.stroke(); }
    if (n === 'shout') { eye(L); eye(Q); brow(L, -12); brow(Q, 12); c.beginPath(); c.roundRect(84, 150, 88, 62, 18); c.fillStyle = '#7a1420'; c.fill(); c.fillStyle = '#fff'; c.fillRect(92, 151, 72, 13); c.fillStyle = '#f2788c'; c.beginPath(); c.ellipse(128, 202, 24, 10, 0, 0, 7); c.fill(); c.lineWidth = 6; c.stroke(); }
    if (n === 'mou' || n === 'mouS') { eye(L); eye(Q); brow(L, 0); brow(Q, 0); c.fillStyle = '#2b2320'; c.beginPath(); c.moveTo(128, 148); c.bezierCurveTo(88, 136, 66, 156, 58, 178); c.bezierCurveTo(92, 182, 118, 172, 128, 162); c.bezierCurveTo(138, 172, 164, 182, 198, 178); c.bezierCurveTo(190, 156, 168, 136, 128, 148); c.fill(); if (n === 'mouS') { c.beginPath(); c.moveTo(98, 184); c.bezierCurveTo(112, 212, 144, 212, 158, 184); c.fillStyle = '#7a1420'; c.fill(); } }
  }));
  const SK = [0xe8b48c, 0xc98a5e, 0xa8683f, 0xf0c8a4];
  const avatar = (o = {}) => {
    const u = 1, g = new THREE.Group(), skin = T3.pbr(o.skin || SK[1], { r: 0.6, env: 0.5 }), shirt = T3.knit(o.shirt || 0x2f7de0), pant = T3.knit(o.pant || 0x2b2f45, { r: 0.9 }), dark = T3.pbr(o.hair || 0x24211f, { r: 0.45, env: 0.6 }), shoe = T3.pbr(o.shoe || 0xf4f4f0, { r: 0.5 });
    const torso = T3.at(T3.box(2 * u, o.kurta ? 2.5 : 2, 1, 0.12, shirt), 0, o.kurta ? 2.75 : 3, 0); g.add(torso);
    const head = new THREE.Group(); head.position.set(0, 4.06, 0); const hb = T3.at(T3.box(1.34, 1.24, 1.24, 0.14, skin), 0, 0.64, 0); head.add(hb);
    const fm = T3.flat(0xffffff, { tr: true, map: face(o.face || 'smile').tex, tm: false }); const fp = T3.at(T3.plane(1.16, 1.16, fm), 0, 0.62, 0.626); head.add(fp);
    const hk = o.hairKind || 'flat';
    if (hk === 'flat') { head.add(T3.at(T3.box(1.44, 0.36, 1.34, 0.1, dark), 0, 1.24, -0.02)); head.add(T3.at(T3.box(1.44, 0.8, 0.5, 0.1, dark), 0, 0.86, -0.46)); }
    if (hk === 'spike') { head.add(T3.at(T3.box(1.42, 0.26, 1.34, 0.08, dark), 0, 1.22, -0.02)); for (let k = 0; k < 4; k++) { const s = T3.at(T3.box(0.32, 0.46, 0.5, 0.08, dark), -0.5 + k * 0.33, 1.46, 0.12); s.rotation.z = 0.35 - k * 0.2; head.add(s); } }
    if (hk === 'bun') { head.add(T3.at(T3.box(1.46, 0.34, 1.36, 0.12, dark), 0, 1.22, 0)); head.add(T3.at(T3.box(1.46, 1.3, 0.46, 0.12, dark), 0, 0.6, -0.5)); head.add(T3.at(T3.box(0.6, 0.6, 0.6, 0.2, dark), 0, 1.2, -0.8)); }
    if (hk === 'cap') { const cm = T3.knit(o.cap || 0xe8452b); head.add(T3.at(T3.box(1.46, 0.42, 1.38, 0.14, cm), 0, 1.26, 0)); head.add(T3.at(T3.box(1.2, 0.1, 0.6, 0.04, cm), 0, 1.1, 0.86)); }
    if (hk === 'turban') { const tm = T3.knit(o.cap || 0xf2a51f); head.add(T3.at(T3.box(1.56, 0.5, 1.46, 0.2, tm), 0, 1.22, 0)); head.add(T3.at(T3.box(1.3, 0.36, 1.24, 0.16, tm), 0, 1.58, 0)); }
    g.add(head);
    const limb = (x, y, w, h, m, m2, cut) => { const p = new THREE.Group(); p.position.set(x, y, 0); const top = h * cut; p.add(T3.at(T3.box(w, top, w, 0.1, m), 0, -top / 2 + 0.08, 0)); p.add(T3.at(T3.box(w * 0.94, h - top, w * 0.94, 0.1, m2), 0, -top - (h - top) / 2 + 0.1, 0)); g.add(p); return p; };
    const armL = limb(-1.46, 3.94, 0.86, 2, shirt, skin, 0.68), armR = limb(1.46, 3.94, 0.86, 2, shirt, skin, 0.68), legL = limb(-0.5, 2, 0.92, 2, pant, shoe, 0.84), legR = limb(0.5, 2, 0.92, 2, pant, shoe, 0.84);
    const av = { g, head, torso, armL, armR, legL, legR, cur: null,
      face(n) { if (av.cur !== n) { av.cur = n; fm.map = face(n).tex; fm.needsUpdate = true; } },
      hold(obj, arm = armR) { arm.add(obj); return obj; },
      walk(lt, k = 1, f = 2) { const s = Math.sin(lt * Math.PI * 2 * f * 0.5 * 2) * k; legL.rotation.x = s * 0.55; legR.rotation.x = -s * 0.55; armL.rotation.x = -s * 0.5; g.position.y = (g.baseY || 0) + Math.abs(s) * 0.12; },
    };
    return av;
  };
  /** n people, one draw call per part; every one of them holds the same green phone */
  const crowd = (n, o = {}) => {
    const g = new THREE.Group(), rnd = R(o.seed || 77); const parts = [
      ['torso', T3.rbox(2, 2, 1, 0.12, 2), T3.knit(0xffffff), 1], ['head', T3.rbox(1.34, 1.24, 1.24, 0.14, 2), T3.pbr(0xffffff, { r: 0.6, env: 0.5 }), 2], ['hair', T3.rbox(1.46, 0.4, 1.36, 0.12, 2), T3.pbr(0xffffff, { r: 0.5 }), 3],
      ['armL', T3.rbox(0.86, 2, 0.86, 0.1, 2).translate(0, -0.92, 0), T3.knit(0xffffff), 1], ['armR', T3.rbox(0.86, 2, 0.86, 0.1, 2).translate(0, -0.92, 0), T3.knit(0xffffff), 1], ['legL', T3.rbox(0.92, 2, 0.92, 0.1, 2).translate(0, -1, 0), T3.knit(0xffffff), 4], ['legR', T3.rbox(0.92, 2, 0.92, 0.1, 2).translate(0, -1, 0), T3.knit(0xffffff), 4]];
    const im = {}; const P = { 1: [0x2f7de0, 0xe8552e, 0xf2b61f, 0x8b4fd8, 0x18a37a, 0xd9336f, 0xf5f1e6, 0x3a3f58], 2: SK, 3: [0x24211f, 0x3b2a20, 0x15130f, 0x5c5148], 4: [0x2b2f45, 0x4a3b2c, 0x1f2430, 0x64748b] }; const pick = []; for (let i = 0; i < n; i++) pick.push({ 1: rnd(), 2: rnd(), 3: rnd(), 4: rnd(), ph: rnd() });
    parts.forEach(([k, geo, mat, pal]) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(P[pal][Math.floor(pick[i][pal] * P[pal].length)])); g.add(m); im[k] = m; });
    const fm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.16, 1.16), T3.flat(0xffffff, { tr: true, map: face(o.face || 'grin').tex, tm: false }), n); fm.frustumCulled = false; g.add(fm); im.face = fm;
    const pb = new THREE.InstancedMesh(T3.rbox(0.94, 1.9, 0.12, 0.05, 2), T3.pbr(0x16171d, { r: 0.4, m: 0.4 }), n); pb.frustumCulled = false; pb.castShadow = true; g.add(pb); im.pb = pb;
    const ps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.86, 1.8), new THREE.MeshBasicMaterial({ map: (o.screen || tex(0)).tex, toneMapped: false }), n); ps.frustumCulled = false; g.add(ps); im.ps = ps;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(), root = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const put = (k, i, x, y, z, rx = 0, ry = 0, rz = 0) => { e.set(rx, ry, rz); Q.setFromEuler(e); M.compose(v.set(x, y, z), Q, one); M.premultiply(root); im[k].setMatrixAt(i, M); };
    return { g, n, pick, im, set(i, { x = 0, y = 0, z = 0, ry = 0, sc = 0.2, arm = 2.6, leg = 0, sway = 0, tilt = 0 } = {}) {
      e.set(0, ry, tilt); Q.setFromEuler(e); root.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(sc, sc, sc));
      put('torso', i, 0, 3, 0); put('head', i, 0, 4.7, 0); put('hair', i, 0, 5.32, -0.04); put('face', i, 0, 4.68, 0.63); put('armL', i, -1.46, 3.94, 0, -leg * 0.8); put('armR', i, 1.46, 3.94, 0, -arm, 0, sway); put('legL', i, -0.5, 2, 0, leg); put('legR', i, 0.5, 2, 0, -leg);
      const hy = 3.94 - Math.cos(arm) * 2.5, hz = Math.sin(arm) * 2.5; put('pb', i, 1.46 + sway * 2.4, hy, hz + 0.3); put('ps', i, 1.46 + sway * 2.4, hy, hz + 0.37);
    }, done() { Object.values(im).forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); } };
  };
  const tree = (s = 1) => { const g = new THREE.Group(), m = T3.pbr(0x3fa34d, { r: 0.9, env: 0.3 }), t = T3.pbr(0x8a5a35, { r: 0.9 }); g.add(T3.at(T3.cyl(0.14, 0.2, 1.4, t, 12), 0, 0.7, 0)); [[0, 1.9, 0, 0.9], [0.5, 1.6, 0.2, 0.6], [-0.5, 1.65, 0.1, 0.62], [0.1, 2.4, 0, 0.6]].forEach(([x, y, z, r]) => g.add(T3.at(T3.ball(r, m, 18), x, y, z))); g.scale.setScalar(s); return g; };
  const cloud = (s = 1) => { const g = new THREE.Group(), m = T3.pbr(0xffffff, { r: 1, env: 0.6 }); [[0, 0, 0, 1], [0.9, -0.15, 0, 0.7], [-0.9, -0.15, 0, 0.72], [0.3, 0.35, 0.1, 0.7]].forEach(([x, y, z, r]) => { const b = T3.ball(r, m, 18); b.scale.y = 0.62; b.castShadow = false; g.add(T3.at(b, x, y, z)); }); g.scale.setScalar(s); return g; };
  const shop = ({ w = 4, h = 3.4, d = 3, wall = 0xf2e3c8, a = 0xe8452b, sign = 'KIRANA', signBg = '#ffd23f', signInk = '#2a1500' } = {}) => {
    const g = new THREE.Group(); g.add(T3.at(T3.box(w, h, d, 0.12, T3.pbr(wall, { r: 0.9, env: 0.4 })), 0, h / 2, 0)); g.add(T3.at(T3.box(w * 0.78, h * 0.56, 0.1, 0.04, T3.pbr(0x3a2413, { r: 0.8 })), 0, h * 0.3, d / 2 + 0.02));
    for (let k = 0; k < 8; k++) { const s = T3.box(w / 8, 0.1, 1.1, 0.03, T3.pbr(k % 2 ? 0xffffff : a, { r: 0.8 })); s.position.set(-w / 2 + (k + 0.5) * (w / 8), h * 0.62, d / 2 + 0.5); s.rotation.x = 0.42; g.add(s); }
    const st = T3.ctex(768, 200, (c, W, H, t) => { c.fillStyle = signBg; c.fillRect(0, 0, W, H); c.strokeStyle = signInk; c.lineWidth = 10; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = signInk; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 110; c.font = `900 ${f}px Inter,Arial`; while (c.measureText(t || sign).width > W - 70) { f -= 4; c.font = `900 ${f}px Inter,Arial`; } c.fillText(t || sign, W / 2, H / 2 + 6); });
    const sb = T3.at(T3.box(w * 0.94, h * 0.26, 0.16, 0.05, T3.pbr(0x2a1c10, { r: 0.7 })), 0, h * 0.86, d / 2 + 0.08); g.add(sb); const sf = T3.at(T3.plane(w * 0.9, h * 0.23, T3.flat(0xffffff, { map: st.tex, tm: false })), 0, h * 0.86, d / 2 + 0.17); g.add(sf); g.sign = st; g.signMesh = sf; return g;
  };
  window.BLK = { avatar, crowd, tree, cloud, shop, face };

  // ================================================================== flat ink stickmen
  const INK = '#231a17';
  /** p: {x,y (feet), s (scale, 1 = 560 px tall), out (outfit colour), hair, hat, face:{b,e,m}, aL:[ex,ey], aR:[ex,ey] hand targets in body units, lL, lR, tilt, sq, prop(c, hand), light:-1|1} */
  const draw = (c, p) => {
    const s = p.s || 1, sq = p.sq || 1; c.save(); c.translate(p.x, p.y); c.scale(s * (p.flip ? -1 : 1), s); c.rotate(p.tilt || 0); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK;
    const hip = -190, sh = -330, head = -450; c.save(); c.scale(1 / sq, sq);
    const limb = (x0, y0, x1, y1, bend, w = 11) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - (dy / L) * bend, my + (dx / L) * bend, x1, y1); c.stroke(); };
    const fL = p.lL || [-44, 0], fR = p.lR || [44, 0]; limb(-30, hip, fL[0], fL[1], 12); limb(30, hip, fR[0], fR[1], -12); [fL, fR].forEach((f) => { c.lineWidth = 16; c.beginPath(); c.moveTo(f[0], f[1]); c.lineTo(f[0] + 24, f[1]); c.stroke(); });
    const aL = p.aL || [-120, -220], aR = p.aR || [120, -220]; if (p.aLback) limb(-62, sh + 12, aL[0], aL[1], p.bL ?? 26);
    // bean body
    c.beginPath(); c.moveTo(-58, sh + 10); c.bezierCurveTo(-78, sh + 90, -96, hip + 10, -60, hip + 20); c.lineTo(60, hip + 20); c.bezierCurveTo(96, hip + 10, 78, sh + 90, 58, sh + 10); c.bezierCurveTo(40, sh - 40, -40, sh - 40, -58, sh + 10); c.closePath();
    const bg = c.createLinearGradient(0, sh, 0, hip); bg.addColorStop(0, p.out || '#f2a51f'); bg.addColorStop(1, p.out2 || p.out || '#d98c10'); c.fillStyle = bg; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(30,20,60,.22)'; c.beginPath(); c.ellipse((p.light || -1) * -70, hip - 40, 60, 150, 0, 0, 7); c.fill(); c.restore(); c.lineWidth = 10; c.stroke();
    c.lineWidth = 6; if (p.kurta) { c.beginPath(); c.moveTo(0, sh - 18); c.lineTo(0, sh + 60); c.stroke(); for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(12, sh + 6 + k * 20, 3, 0, 7); c.stroke(); } }
    if (p.apron) { c.fillStyle = p.apron; c.beginPath(); c.roundRect(-46, sh + 50, 92, 96, 12); c.fill(); c.stroke(); }
    if (!p.aLback) limb(-62, sh + 12, aL[0], aL[1], p.bL ?? 26); limb(62, sh + 12, aR[0], aR[1], p.bR ?? -26); c.fillStyle = INK; [aL, aR].forEach((a) => { c.beginPath(); c.arc(a[0], a[1], 13, 0, 7); c.fill(); });
    c.restore();
    // head
    c.save(); c.translate((p.hx || 0), head * sq + (p.hy || 0)); c.rotate(p.ht || 0); c.beginPath(); c.ellipse(0, 0, 112, 103, 0, 0, 7); c.fillStyle = '#fbfbf9'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(150,155,190,.34)'; c.beginPath(); c.ellipse((p.light || -1) * -62, 26, 84, 110, 0, 0, 7); c.fill(); c.fillStyle = '#fbfbf9'; c.beginPath(); c.ellipse((p.light || -1) * 26, -12, 92, 92, 0, 0, 7); c.fill(); c.restore(); c.lineWidth = 11; c.beginPath(); c.ellipse(0, 0, 112, 103, 0, 0, 7); c.stroke();
    const f = { b: 'flat', e: 'dot', m: 'line', ...(p.face || {}) }, lx = (f.look || 0) * 10; c.fillStyle = INK;
    [-36, 36].forEach((x, k) => { const sd = k ? 1 : -1; c.lineWidth = 9; c.beginPath(); if (f.e === 'dot') { c.ellipse(x + lx, 2, 10, 15, 0, 0, 7); c.fill(); } else if (f.e === 'wide') { c.fillStyle = '#fff'; c.ellipse(x, 2, 25, 28, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + lx, 4, 7, 0, 7); c.fill(); } else if (f.e === 'smug') { c.ellipse(x + lx, 6, 11, 9, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 22, -4); c.lineTo(x + 22, -4); c.stroke(); } else if (f.e === 'happy') { c.arc(x, 8, 18, 3.5, 5.9); c.stroke(); } else if (f.e === 'sleep') { c.arc(x, -4, 18, 0.4, 2.7); c.stroke(); } else if (f.e === 'squint') { c.moveTo(x - 14 * sd, -10); c.lineTo(x + 10 * sd, 2); c.lineTo(x - 14 * sd, 14); c.stroke(); }
      c.lineWidth = 10; c.beginPath(); const by = -42; if (f.b === 'flat') { c.moveTo(x - 20, by); c.lineTo(x + 20, by); } if (f.b === 'up') { c.moveTo(x - 20, by - 8); c.quadraticCurveTo(x, by - 24, x + 20, by - 8); } if (f.b === 'angry') { c.moveTo(x - 20 * sd, by + 12); c.lineTo(x + 20 * sd, by - 10); } if (f.b === 'sad') { c.moveTo(x - 20 * sd, by - 12); c.lineTo(x + 20 * sd, by + 8); } if (f.b === 'one') { c.moveTo(x - 20, by - (k ? 18 : 0)); c.lineTo(x + 20, by - (k ? 22 : 0)); } if (f.b !== 'none') c.stroke(); });
    c.lineWidth = 9; c.beginPath(); const my = 52; if (f.m === 'line') { c.moveTo(-22, my); c.lineTo(22, my); c.stroke(); } if (f.m === 'smile') { c.arc(0, my - 16, 28, 0.4, 2.74); c.stroke(); } if (f.m === 'smirk') { c.moveTo(-24, my + 4); c.quadraticCurveTo(8, my + 12, 32, my - 12); c.stroke(); } if (f.m === 'sad') { c.arc(0, my + 26, 28, 3.6, 5.8); c.stroke(); } if (f.m === 'o') { c.ellipse(0, my + 2, 13, 17, 0, 0, 7); c.fillStyle = '#7a1c22'; c.fill(); c.stroke(); }
    if (f.m === 'shout') { c.moveTo(-34, my - 14); c.lineTo(34, my - 14); c.bezierCurveTo(34, my + 40, -34, my + 40, -34, my - 14); c.fillStyle = '#7a1c22'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f2788c'; c.beginPath(); c.ellipse(0, my + 28, 22, 14, 0, 0, 7); c.fill(); c.restore(); c.stroke(); } if (f.m === 'teeth') { c.roundRect(-34, my - 14, 68, 32, 10); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = 4; for (let q = -22; q <= 22; q += 11) { c.beginPath(); c.moveTo(q, my - 12); c.lineTo(q, my + 16); c.stroke(); } c.beginPath(); c.moveTo(-32, my + 2); c.lineTo(32, my + 2); c.stroke(); }
    if (p.mou) { c.fillStyle = INK; c.beginPath(); c.moveTo(0, 28); c.bezierCurveTo(-30, 14, -54, 28, -62, 46); c.bezierCurveTo(-34, 50, -10, 44, 0, 38); c.bezierCurveTo(10, 44, 34, 50, 62, 46); c.bezierCurveTo(54, 28, 30, 14, 0, 28); c.fill(); }
    c.lineWidth = 10; if (p.hair === 'side') { c.beginPath(); c.moveTo(-112, -20); c.bezierCurveTo(-130, -110, -20, -150, 60, -112); c.bezierCurveTo(112, -96, 118, -40, 110, -22); c.bezierCurveTo(60, -50, 0, -66, -40, -72); c.bezierCurveTo(-70, -60, -96, -44, -112, -20); c.closePath(); c.fillStyle = p.hc || '#3b2a20'; c.fill(); c.stroke(); } if (p.hair === 'bun') { c.beginPath(); c.arc(10, -132, 34, 0, 7); c.fillStyle = p.hc || '#2b1c18'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-114, 6); c.bezierCurveTo(-130, -120, 130, -120, 114, 6); c.bezierCurveTo(90, -60, 20, -80, 0, -82); c.bezierCurveTo(-20, -80, -90, -60, -114, 6); c.closePath(); c.fill(); c.stroke(); } if (p.hair === 'grey') { c.beginPath(); c.moveTo(-112, 0); c.bezierCurveTo(-124, -60, -100, -80, -84, -70); c.bezierCurveTo(-92, -40, -96, -10, -112, 0); c.moveTo(112, 0); c.bezierCurveTo(124, -60, 100, -80, 84, -70); c.bezierCurveTo(92, -40, 96, -10, 112, 0); c.fillStyle = '#b9b4ad'; c.fill(); c.stroke(); }
    if (p.glasses) { c.lineWidth = 7; [-38, 38].forEach((x) => { c.beginPath(); c.arc(x, 2, 30, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke(); }
    if (p.sweat != null) { c.fillStyle = '#8fd4ff'; c.lineWidth = 5; const y = -40 + p.sweat * 80; c.beginPath(); c.moveTo(122, y); c.quadraticCurveTo(104, y + 34, 122, y + 40); c.quadraticCurveTo(140, y + 34, 122, y); c.fill(); c.stroke(); }
    c.restore(); if (p.prop) p.prop(c, aL, aR); c.restore();
  };
  /** billboard in a 3D set; redraw every frame with STK pose */
  const board = ({ w = 900, h = 900, size = 3 } = {}) => { let cur = {}; const t = T3.ctex(w, h, (c) => { if (cur.out) draw(c, { x: w / 2, y: h - 30, s: (h - 60) / 620, ...cur }); }); const m = T3.plane(size * (w / h), size, new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false })); m.geometry.translate(0, size / 2, 0); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t.tex, alphaTest: 0.5 }); return { m, set(p) { cur = p; t.redraw(); } }; };
  window.STK = { draw, board, INK };
})();
