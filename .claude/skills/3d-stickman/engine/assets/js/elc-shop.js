// ELC — Vicky's repair counter at closing time: the one set of the film. ELC.build(scene) → handles for everything that moves.
(function () {
  const { clamp, lerp, R } = GF, V = SU.V, at = T3.at, P = T3.pbr;

  // ------------------------------------------------------------------ surfaces
  const wood = (a, b, seed, rep) => T3.ctex(512, 512, (c) => {
    c.fillStyle = a; c.fillRect(0, 0, 512, 512); const r = R(seed);
    for (let i = 0; i < 420; i++) {
      const y = r() * 512; c.strokeStyle = r() > 0.45 ? b : 'rgba(255,200,140,.10)'; c.globalAlpha = 0.12 + r() * 0.35; c.lineWidth = 0.6 + r() * 2.4;
      c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x * 0.012 + i) * 5 + Math.sin(x * 0.04 + i * 2) * 1.5); c.stroke();
    }
    c.globalAlpha = 0.5; // scratches from years of phones sliding across
    for (let i = 0; i < 40; i++) { c.strokeStyle = '#1a0c06'; c.lineWidth = 0.8 + r(); c.beginPath(); const x = r() * 512, y = r() * 512; c.moveTo(x, y); c.lineTo(x + 20 + r() * 70, y + r() * 14 - 7); c.stroke(); }
    c.globalAlpha = 1;
  }, { repeat: rep || [1, 1] }).tex;
  const plaster = () => T3.ctex(1024, 1024, (c) => {
    c.fillStyle = '#2d6570'; c.fillRect(0, 0, 1024, 1024); const r = R(8);
    for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024, d = 40 + r() * 190, g = c.createRadialGradient(x, y, 0, x, y, d), k = r(); g.addColorStop(0, k > 0.5 ? 'rgba(16,40,52,.30)' : 'rgba(120,170,160,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2); }
    for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(8,20,28,.5)'; c.lineWidth = 1 + r() * 1.5; let x = r() * 1024, y = r() * 900; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += r() * 40 - 20; y += 10 + r() * 26; c.lineTo(x, y); } c.stroke(); }
  }).tex;
  const label = (w, h, paint, lit) => { const t = T3.ctex(w, h, paint); return lit ? T3.flat('#ffffff', { map: t.tex, tm: true }) : P('#ffffff', { r: 0.7, map: t.tex, env: 0.3 }); };
  const F = (s) => `900 ${s}px 'Poppins ExtraBold'`;

  // ------------------------------------------------------------------ what the phone's glass shows
  const cracks = (c) => {
    const r = R(17);
    const line = (x, y, a, l, w) => {
      if (l < 14) return; c.lineWidth = w; c.strokeStyle = 'rgba(235,245,255,.78)'; c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < 5; i++) { a += (r() - 0.5) * 0.42; x += Math.cos(a) * l / 5; y += Math.sin(a) * l / 5; c.lineTo(x, y); } c.stroke();
      line(x, y, a + 0.5 + r() * 0.4, l * 0.5, w * 0.7); if (r() > 0.35) line(x, y, a - 0.5 - r() * 0.4, l * 0.45, w * 0.7);
    };
    for (let i = 0; i < 9; i++) line(306, 150, i * 0.7 + r() * 0.3, 110 + r() * 170, 2.6);
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 12; i++) { const x = 306 + (r() - 0.5) * 40, y = 150 + (r() - 0.5) * 40; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 16, y + r() * 12); c.lineTo(x - r() * 12, y + r() * 16); c.fill(); }
  };
  const wave = (i, t) => Math.abs(Math.sin(i * 1.31 + 0.6) * Math.sin(i * 0.37 + 1.1)) * (0.55 + 0.45 * Math.sin(t * 9 + i * 0.8)) + 0.08;
  /** 400×640 voice-note screen of the old phone: off → boot flash → the one saved recording, playing */
  const screen = (c, p) => {
    const k = p.k || 0; c.fillStyle = '#05060b'; c.fillRect(0, 0, 400, 640);
    if (k <= 0) { const g = c.createLinearGradient(0, 0, 400, 500); g.addColorStop(0, 'rgba(120,150,190,.22)'); g.addColorStop(0.5, 'rgba(120,150,190,0)'); c.fillStyle = g; c.fillRect(0, 0, 400, 640); return; }
    c.globalAlpha = clamp(k); const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#ffb13d'); g.addColorStop(1, '#f2682c'); c.fillStyle = g; c.fillRect(0, 0, 400, 640);
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = F(30); c.fillText('VOICE NOTE', 200, 70);
    c.beginPath(); c.arc(200, 190, 74, 0, 7); c.fillStyle = '#fff2d8'; c.fill(); c.save(); c.clip(); c.fillStyle = '#6b3a20'; c.beginPath(); c.arc(200, 172, 27, 0, 7); c.fill(); c.beginPath(); c.ellipse(200, 254, 52, 46, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#fff'; c.font = F(44); c.fillText('Ramesh ji', 200, 326);
    for (let i = 0; i < 26; i++) { const on = i / 26 < (p.prog || 0), h = 110 * wave(i, p.t || 0) * (p.amp ?? 1) + 8; c.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,.42)'; c.beginPath(); c.roundRect(34 + i * 13, 430 - h / 2, 8, h, 4); c.fill(); }
    c.beginPath(); c.arc(200, 560, 44, 0, 7); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#f2682c'; c.fillRect(183, 540, 12, 40); c.fillRect(205, 540, 12, 40); c.globalAlpha = 1;
  };

  // ------------------------------------------------------------------ the set
  const build = (s) => {
    const H = {}, TOP = 1.62, M = new THREE.Matrix4(), r = R(21), bc = ['#e8553a', '#f2b23a', '#2f7fb8', '#f1e6d2', '#3c9a78', '#d9447a'];
    const ol = (m, k = 0.02) => T3.outline(m, k, SU.INK), add = (m, x, y, z) => { s.add(at(m, x, y, z)); return m; };

    // ---------------- room
    const tiles = T3.ctex(512, 512, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#33222a' : '#59404a'; c.fillRect(i * 128, j * 128, 127, 127); } }, { repeat: [5, 5] }).tex;
    const floor = T3.plane(18, 18, P('#ffffff', { r: 0.42, env: 0.5, map: tiles })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    const wallM = P('#ffffff', { r: 0.9, map: plaster(), env: 0.25 });
    add(T3.box(5.2, 7, 0.2, 0, wallM), -2.2, 3.5, -3.3); add(T3.box(4.4, 2.1, 0.2, 0, wallM), 2.6, 5.95, -3.3);
    add(T3.box(0.22, 5, 0.34, 0.03, P('#3a2418', { r: 0.7 })), 0.48, 2.5, -3.2);
    // rolling shutter, half down over the street opening: he was closing
    const slat = new THREE.InstancedMesh(T3.rbox(4, 0.13, 0.08, 0.03), P('#7d8b94', { r: 0.38, m: 0.75 }), 12);
    for (let i = 0; i < 12; i++) { M.makeTranslation(2.55, 4.85 - i * 0.145, -3.22); slat.setMatrixAt(i, M); } slat.castShadow = slat.receiveShadow = true; s.add(slat);
    add(T3.box(4, 0.1, 0.16, 0.03, P('#c7402f', { r: 0.5 })), 2.55, 3.13, -3.2);

    // ---------------- the street and the big showroom, far behind and out of focus
    const st = new THREE.Group(); s.add(st);
    const road = T3.plane(30, 20, P('#141a2c', { r: 0.25, env: 0.8 })); road.rotation.x = -Math.PI / 2; road.position.set(2, 0.01, -13.2); st.add(road);
    const show = T3.box(8, 4.4, 0.4, 0, T3.glow('#bfe0ff', 1.3)); show.position.set(3.2, 2.4, -15); show.castShadow = false; st.add(show);
    const sg = T3.plane(7.4, 1.25, label(1024, 176, (c) => { c.fillStyle = '#0b2fd0'; c.fillRect(0, 0, 1024, 176); c.fillStyle = '#fff'; c.font = F(118); c.textAlign = 'center'; c.fillText('MEGA MOBILE', 512, 130); }, 1)); sg.position.set(3.2, 3.75, -14.7); st.add(sg);
    const rb = R(77), cols = ['#ffb45e', '#ff7a4a', '#ffd79a', '#7fc4ff', '#ff5f6d', '#8affd2'];
    for (let i = 0; i < 46; i++) { const b = T3.ball(0.05 + rb() * 0.07, T3.glow(cols[(rb() * 6) | 0], 3.4 + rb() * 3), 10); b.castShadow = false; b.position.set(-1 + rb() * 9, 0.5 + rb() * 5, -8 - rb() * 6); st.add(b); }

    // ---------------- the wall of stock; the sleeping phones are handles, so they can wake
    for (let y = 0; y < 3; y++) add(ol(T3.box(3.6, 0.07, 0.5, 0.015, P('#ffffff', { r: 0.6, map: wood('#6b3f22', '#2a130a', 4 + y, [2, 0.3]) })), 0.014), -1.75, 2.35 + y * 0.98, -2.95);
    H.sleep = [];
    for (let y = 0; y < 3; y++) for (let i = 0; i < 11; i++) {
      const x = -3.4 + i * 0.32, yy = 2.39 + y * 0.98;
      if ((i + y * 2) % 3 === 0) {
        const g = new THREE.Group(), b = T3.box(0.24, 0.5, 0.045, 0.03, P('#14151d', { r: 0.3, cc: 0.6 })); g.add(ol(b, 0.012));
        const sm = T3.flat('#0d1220'), sc = T3.card(0.2, 0.42, 0.02, sm); sc.position.z = 0.026; g.add(sc); g.rotation.x = -0.16; g.position.set(x, yy + 0.25, -2.84); s.add(g); H.sleep.push({ m: sm, g, x, y: yy });
      } else {
        const h = 0.3 + r() * 0.34, b = T3.box(0.27, h, 0.24, 0.015, P(bc[(r() * 6) | 0], { r: 0.75 })); b.rotation.y = (r() - 0.5) * 0.3; add(ol(b, 0.012), x, yy + h / 2, -2.92);
        const lb = T3.plane(0.17, 0.08, T3.flat('#d9ccb4')); lb.position.set(0, 0, 0.122); b.add(lb);
      }
    }
    const cov = new THREE.InstancedMesh(T3.rbox(0.2, 0.4, 0.03, 0.04), P('#ffffff', { r: 0.45, cc: 0.5 }), 33), col = new THREE.Color();
    for (let i = 0; i < 33; i++) { M.makeRotationZ((r() - 0.5) * 0.12); M.setPosition(-3.4 + (i % 11) * 0.33, 1.95 - ((i / 11) | 0) * 0.52, -3.14); cov.setMatrixAt(i, M); cov.setColorAt(i, col.set(bc[(r() * 6) | 0])); } cov.castShadow = true; s.add(cov);
    add(ol(T3.box(3.1, 0.62, 0.07, 0.03, label(1240, 248, (c) => { c.fillStyle = '#f6c33c'; c.fillRect(0, 0, 1240, 248); c.strokeStyle = '#8e1c17'; c.lineWidth = 14; c.strokeRect(14, 14, 1212, 220); c.fillStyle = '#a3201b'; c.font = F(116); c.textAlign = 'center'; c.fillText('VICKY MOBILE', 620, 128); c.fillStyle = '#1d2a5a'; c.font = F(62); c.fillText('REPAIR  •  RECHARGE', 620, 206); })), 0.016), -1.7, 5.45, -3.1);
    add(T3.plane(0.5, 0.68, label(256, 348, (c) => { c.fillStyle = '#fff8e6'; c.fillRect(0, 0, 256, 348); c.fillStyle = '#c62b22'; c.fillRect(0, 0, 256, 84); c.fillStyle = '#fff'; c.font = F(52); c.textAlign = 'center'; c.fillText('DEC', 128, 60); c.fillStyle = '#1b1b1b'; c.font = F(190); c.fillText('31', 128, 276); })), 0.12, 4.35, -3.17);

    // ---------------- the counter
    add(ol(T3.box(1.36, 0.12, 4.2, 0.03, P('#ffffff', { r: 0.34, cc: 0.35, map: wood('#8a5128', '#3a1a0c', 12, [0.5, 1.4]) })), 0.022), 0, TOP - 0.06, -0.5);
    add(T3.box(1.16, TOP - 0.12, 3.9, 0.02, P('#ffffff', { r: 0.6, map: wood('#5a3018', '#1e0b05', 13, [1, 1]) })), 0, (TOP - 0.12) / 2, -0.55);
    add(T3.box(1.02, 1.0, 0.06, 0.02, T3.flat('#0a0f1c')), 0, 0.86, 1.4); add(T3.box(0.96, 0.03, 0.03, 0.01, T3.glow('#ffc27a', 2)), 0, 1.31, 1.47);
    for (let i = 0; i < 10; i++) { const b = T3.box(0.155, 0.34, 0.06, 0.02, P(bc[i % 6], { r: 0.4, cc: 0.4 })); b.rotation.x = -0.12; add(ol(b, 0.01), -0.4 + (i % 5) * 0.2, 0.62 + ((i / 5) | 0) * 0.45, 1.5); }
    const pl = new THREE.PointLight(0xffb469, 0.7, 2.4, 1.6); pl.position.set(0, 1.25, 1.85); s.add(pl);
    const mat = T3.box(1.0, 0.025, 0.95, 0.01, P('#2b6fb0', { r: 0.8 })); add(ol(mat, 0.012), 0.02, TOP + 0.013, 0.42);
    for (let i = 0; i < 7; i++) { const l = T3.box(0.9, 0.004, 0.008, 0, T3.flat('#5d93c4')); add(l, 0.02, TOP + 0.028, 0.06 + i * 0.12); l.castShadow = false; }

    // ---------------- tools, screws, the dead battery, chai
    add(ol(T3.cyl(0.13, 0.11, 0.3, P('#c9cfd4', { r: 0.25, m: 0.85 })), 0.014), -0.46, TOP + 0.15, -0.35);
    ['#e6432f', '#f3b62f', '#2fa36b', '#3d7be0'].forEach((h, i) => {
      const g = new THREE.Group(); g.add(at(ol(T3.cyl(0.035, 0.028, 0.2, P(h, { r: 0.35, cc: 0.7 }), 14), 0.01), 0, 0.42, 0), at(T3.cyl(0.011, 0.011, 0.3, P('#dfe5ea', { r: 0.2, m: 0.95 }), 10), 0, 0.2, 0));
      g.position.set(-0.46 + Math.cos(i * 1.6) * 0.05, TOP + 0.05, -0.35 + Math.sin(i * 1.6) * 0.05); g.rotation.set(Math.sin(i * 1.6) * 0.2, 0, -Math.cos(i * 1.6) * 0.22); s.add(g);
    });
    for (let i = 0; i < 16; i++) add(T3.cyl(0.014, 0.014, 0.012, P('#e3e7ea', { r: 0.2, m: 0.9 }), 8), -0.32 + r() * 0.2, TOP + 0.032, 0.55 + r() * 0.25);
    const bat = T3.box(0.26, 0.035, 0.34, 0.02, label(200, 260, (c) => { c.fillStyle = '#20242c'; c.fillRect(0, 0, 200, 260); c.fillStyle = '#f2b632'; c.fillRect(0, 0, 200, 60); c.fillStyle = '#fff'; c.font = F(30); c.fillText('OLD', 60, 150); })); bat.rotation.y = 0.5; add(ol(bat, 0.012), 0.33, TOP + 0.045, 0.72);
    const prof = (a) => a.map((q) => new THREE.Vector2(...q)), chai = new THREE.Group();
    const gz = T3.mesh(new THREE.LatheGeometry(prof([[0.075, 0], [0.08, 0.02], [0.072, 0.1], [0.1, 0.27]]), 28), P('#dfe9ea', { r: 0.05, tr: 1, op: 0.16, cc: 1, ds: 1 }), false), tea = T3.cyl(0.088, 0.07, 0.2, P('#a35a26', { r: 0.25, em: '#3a1504', ei: 0.4 }), 28);
    tea.position.y = 0.125; gz.material.depthWrite = true; gz.renderOrder = 4; chai.add(tea, gz); chai.position.set(0.46, TOP, 1.12); s.add(chai);
    const puff = T3.ctex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,244,228,.8)'); g.addColorStop(1, 'rgba(255,244,228,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }).tex;
    H.steam = []; for (let i = 0; i < 9; i++) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false })); s.add(q); H.steam.push(q); }

    // ---------------- the phone: old, thick, cracked, leaning on a red stand
    const ph = new THREE.Group(); ph.add(ol(T3.box(0.4, 0.76, 0.07, 0.05, P('#23242e', { r: 0.35, m: 0.35, cc: 0.5 })), 0.016));
    H.scr = T3.ctex(400, 640, (c, w, h, p = {}) => screen(c, p)); H.scrM = T3.flat('#ffffff', { map: H.scr.tex, tm: true }); const sc = T3.card(0.345, 0.56, 0.012, H.scrM); sc.position.set(0, 0.015, 0.0365); ph.add(sc);
    const hb = T3.cyl(0.035, 0.035, 0.012, P('#3b3c48', { r: 0.4 }), 20); hb.rotation.x = Math.PI / 2; hb.position.set(0, -0.32, 0.036); ph.add(hb); const sp = T3.box(0.11, 0.014, 0.01, 0.004, P('#0a0a0e', { r: 0.5 })); sp.position.set(0, 0.335, 0.036); ph.add(sp);
    const crk = T3.card(0.385, 0.66, 0.03, T3.flat('#ffffff', { tr: 1, dw: false, map: T3.ctex(400, 686, cracks).tex })); crk.position.z = 0.0385; crk.renderOrder = 3; ph.add(crk);
    add(ol(T3.box(0.5, 0.06, 0.3, 0.02, P('#b5402e', { r: 0.6 })), 0.012), 0, TOP + 0.05, 0.42); const prop = T3.box(0.3, 0.36, 0.05, 0.02, P('#b5402e', { r: 0.6 })); prop.rotation.x = -0.42; add(ol(prop, 0.012), 0, TOP + 0.24, 0.3);
    ph.position.set(0, TOP + 0.43, 0.42); ph.rotation.x = -0.42; s.add(ph); H.phone = ph;
    const cab = new THREE.CatmullRomCurve3([V(0, TOP + 0.06, 0.44), V(0.1, TOP + 0.05, 0.15), V(0.42, TOP + 0.04, -0.2), V(0.5, TOP + 0.04, -0.9), V(0.2, TOP + 0.04, -1.8)]); s.add(T3.mesh(new THREE.TubeGeometry(cab, 50, 0.016, 8), P('#f2ead8', { r: 0.5 })));

    // ---------------- the lamp, on a pivot, and its light
    const lamp = new THREE.Group(); lamp.position.set(-0.1, 6.9, 0.35); const cord = T3.cyl(0.014, 0.014, 2.0, P('#141016', { r: 0.8 }), 8); cord.position.y = -1;
    const shade = T3.mesh(new THREE.LatheGeometry(prof([[0.52, -0.15], [0.5, -0.12], [0.2, 0.14], [0.12, 0.27], [0.07, 0.3]]), 44), P('#1f6b4d', { r: 0.35, cc: 0.6, ds: 1 }), false); shade.position.y = -2.15;
    const bulb = T3.ball(0.13, T3.glow('#ffcf8a', 7), 20); bulb.position.y = -2.25; bulb.castShadow = false; lamp.add(cord, ol(shade, 0.02), bulb); s.add(lamp); H.lamp = lamp; H.bulb = bulb;
    const spot = new THREE.SpotLight(0xffc084, 19, 14, 0.8, 0.65, 1.0); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.03; spot.shadow.radius = 6; spot.position.set(0, -2.3, 0); spot.target.position.set(0, -6, 0.15); lamp.add(spot, spot.target); H.spot = spot;

    // ---------------- fill, street rim, and the light that comes out of the phone
    s.add(new THREE.HemisphereLight(0x5a78c8, 0x2a1626, 0.85)); s.environment = T3.env(); s.environmentIntensity = 0.22;
    const dir = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); s.add(l); return l; }; dir(0x7fb0ff, 2.6, 4, 5, -6); dir(0x5f7dff, 1.3, -5, 4, -4); dir(0xffc79a, 0.55, 0.5, 4, 8);
    H.glow = new THREE.PointLight(0xff9a3c, 0, 7, 1.5); H.glow.position.set(0, TOP + 0.75, 0.95); s.add(H.glow); s.fog = new THREE.Fog(0x141a34, 9, 24);

    // ---------------- dust in the lamp beam
    const n = 170, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    H.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.022, map: puff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); H.dust.frustumCulled = false; s.add(H.dust); H.dseed = Array.from({ length: n }, () => [r(), r(), r(), r()]);
    H.TOP = TOP; return H;
  };
  window.ELC = { build, wave };
})();
