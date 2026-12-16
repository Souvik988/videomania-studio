//! canvas=gl,ui bg=#07100c
/* s23 · 64.90–69.02 · "Aur ye naye order kiske the? Jo pehle kabhi Verma Dhaba aaye hi nahi the."
   STYLE: DOCUMENTARY EVIDENCE BOARD. Torchlight, pins, red string, a nervous camera.
   · 0.00 a wall in the dark, the torch finds NAYE ORDER #881 … #884   · 0.86 (kiske the?) four photographs, face down, flip one after another
   · 1.79 the string runs from every face to one pin on the map: VERMA DHABA    · 2.24 the register: "Pehle kabhi aaye?"
   · 3.08 / 3.44 / 3.56 (aaye hi nahi) NAHI. NAHI. NAHI. Stamped so hard the board jumps off its nails */
G3.scene('s23', 4.12, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 34, bg: 0x030705, exposure: 1.1, bloom: 0.2, th: 1.1, vig: 0.62, grain: 0.06, ca: 0.0016, sat: 0.86 });
  const S = st.scene, ui = c('ui'), r = R(23);
  F2.light(S, 'moon', { i: 0.25, key: 0x9fc0ff, keyI: 0.25, keyP: [-6, 6, 6], sh: 8, hemi: 0.34, map: 512 });
  // the torch
  const torch = new THREE.SpotLight(0xffe2b4, 620, 30, 0.34, 0.55, 2), tgt = new THREE.Object3D();
  torch.castShadow = true;
  torch.shadow.mapSize.set(1536, 1536);
  torch.shadow.bias = -0.0006;
  torch.target = tgt;
  S.add(torch, tgt);

  // ------------------------------------------------------------ the board: a map under cork, framed
  const im = T3.img('ev-board');
  const bt = T3.ctex(1400, 2100, (x, w, h) => {
    x.fillStyle = '#123026'; x.fillRect(0, 0, w, h);
    if (im.ready) x.drawImage(im, 0, 0, w, h);
    const q = R(2); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${q() > 0.5 ? '255,240,200' : '0,0,0'},${q() * 0.12})`; x.fillRect(q() * w, q() * h, 1 + q() * 3, 1 + q() * 3); }
  });
  T3.onImg(im, () => bt.redraw());
  const board = new THREE.Group();
  S.add(board);
  const bm = T3.plane(11, 16.5, T3.pbr(0xffffff, { map: bt.tex, r: 0.92, env: 0.3, bump: T3.noiseTex(8, 1, [8, 12]), bs: 2 }));
  bm.receiveShadow = true;
  board.add(bm);
  const fr = F2.wood({ a: '#3a2212', b: '#1d0f06', seed: 7 });
  [[0, 8.4, 11.6, 0.5], [0, -8.4, 11.6, 0.5], [-5.6, 0, 0.5, 17.2], [5.6, 0, 0.5, 17.2]].forEach(([x, y, w, h]) => board.add(T3.at(T3.box(w, h, 0.4, 0.06, fr), x, y, 0.12)));

  // ------------------------------------------------------------ paper things, each a real curled sheet with a pin
  const paper = (w, h, paint, k = 260) => { const t = T3.ctex(Math.round(w * k), Math.round(h * k), paint), m = T3.sheet(w, h, 8, 10, T3.pbr(0xffffff, { map: t.tex, r: 0.9, env: 0.3, ds: 1 })); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / h; p.setZ(i, 0.05 + (x * x * 0.22 + Math.max(0, -y) ** 2 * 0.5) * 0.5); } m.geometry.computeVertexNormals(); m.castShadow = true; return Object.assign(m, { t }); };
  const pinM = T3.pbr(0xd8202a, { r: 0.15, cc: 1 }), pin = (x, y, z = 0.12, par = board) => { const g = T3.grp(T3.at(T3.ball(0.13, pinM, 18), 0, 0, 0.16), T3.at(T3.cyl(0.02, 0.02, 0.2, F2.steel(), 8), 0, 0, 0.05)); g.children[1].rotation.x = PI / 2; T3.at(g, x, y, z); par.add(g); return g; };
  const P = [
    { n: 'g-riya-phone', who: 'RIYA', via: 'Online', x: -2.35, y: 4.3, rot: 0.09 },
    { n: 'g-aman-phone', who: 'AMAN', via: 'QR', x: 2.3, y: 4.55, rot: -0.07 },
    { n: 'g-couple', who: 'KABIR + ZOYA', via: 'Website', x: -2.15, y: 0.15, rot: -0.06 },
    { n: 'g-riya-call', who: 'MEERA', via: 'App', x: 2.4, y: 0.3, rot: 0.08 },
  ].map((o, i) => {
    const pi = T3.img(o.n), g = new THREE.Group();
    const f = paper(2.7, 3.35, (x, w, h) => { x.fillStyle = '#efe8d6'; x.fillRect(0, 0, w, h); const gg = x.createLinearGradient(0, 0, 0, h * 0.78); gg.addColorStop(0, ['#c98f4a', '#5c87a8', '#a8604a', '#6f9a5c'][i]); gg.addColorStop(1, '#2a2118'); x.fillStyle = gg; x.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.73); if (pi.ready) { x.save(); x.beginPath(); x.rect(w * 0.06, h * 0.05, w * 0.88, h * 0.73); x.clip(); x.filter = 'contrast(1.06) saturate(.72) sepia(.22)'; const s = (w * (i === 2 ? 0.95 : 1.02)) / pi.width; x.drawImage(pi, w / 2 - (pi.width * s) / 2, h * 0.1, pi.width * s, pi.height * s); x.filter = 'none'; x.restore(); } F2.txt(x, o.who, w / 2, h * 0.865, 74, { col: '#1b1712', font: F2.HAND, maxW: w * 0.86 }); F2.txt(x, `via ${o.via}`, w / 2, h * 0.945, 40, { col: '#a3202a', font: F2.MONO, maxW: w * 0.8 }); });
    T3.onImg(pi, () => f.t.redraw());
    const b = paper(2.7, 3.35, (x, w, h) => { x.fillStyle = '#d9cfb6'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.14)'; for (let k = 0; k < 14; k++) { x.beginPath(); x.moveTo(0, k * 64); x.lineTo(w, k * 64 + 20); x.stroke(); } F2.txt(x, '?', w / 2, h * 0.5, 520, { col: '#a3202a' }); F2.txt(x, `ORDER #88${i + 1}`, w / 2, h * 0.9, 62, { col: '#1b1712', font: F2.MONO, maxW: w * 0.86 }); });
    b.rotation.y = PI;
    b.position.z = -0.02;
    g.add(f, b);
    T3.at(g, o.x, o.y, 0.12);
    board.add(g);
    return Object.assign(o, { g, pin: pin(o.x, o.y + 1.5, 0.22), t: lerp(T.kiske - 0.12, T.the + 0.12, i / 3) });
  });
  // the hub: a map pin with the dhaba, the register under it
  const hub = [0.05, 2.35], hubP = paper(2.3, 1.2, (x, w, h) => { x.fillStyle = '#b3202c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffe9b8'; x.lineWidth = 10; x.strokeRect(16, 16, w - 32, h - 32); F2.txt(x, 'VERMA DHABA', w / 2, h / 2 + 6, 110, { col: '#ffe9b8', maxW: w - 80 }); });
  T3.at(hubP, hub[0], hub[1] - 0.55, 0.3);
  board.add(hubP);
  pin(hub[0], hub[1], 0.42);
  const reg = paper(7.4, 4.7, (x, w, h) => {
    x.fillStyle = '#f3ead0'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(60,110,190,.28)'; x.fillRect(0, 250 + i * 92, w, 4); }
    x.fillStyle = 'rgba(179,32,44,.5)'; x.fillRect(w * 0.52, 0, 6, h);
    F2.txt(x, 'PEHLE KABHI AAYE?', w / 2, 130, 150, { col: '#1b1712', maxW: w - 160 });
    ['Riya', 'Aman', 'Kabir + Zoya'].forEach((s, i) => F2.txt(x, s, 110, 400 + i * 290, 150, { col: '#1d2c6b', font: F2.HAND, align: 'left', maxW: w * 0.42 }));
  }, 220);
  T3.at(reg, 0, -4.6, 0.14);
  reg.scale.setScalar(0.76);
  reg.rotation.z = 0.02;
  board.add(reg);
  pin(-2.5, -3.05, 0.3);
  pin(2.5, -3.05, 0.3);

  // ------------------------------------------------------------ red string, pulled tight from hub to faces
  const strM = T3.pbr(0xe0202c, { r: 0.8, em: 0x7a0810, ei: 0.7 });
  const strs = P.map((o) => { const a = new THREE.Vector3(hub[0], hub[1], 0.55), b = new THREE.Vector3(o.x, o.y + 1.5, 0.42), n = 26, m = F2.inst(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), strM, n); board.add(m); m.draw = (p, sag) => { const at = (u) => { const q = a.clone().lerp(b, u); q.y -= Math.sin(u * PI) * sag; return q; }; const d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; if (u0 >= p) { m.hide(i); continue; } const A = at(u0), B = at(Math.min(u1, p)); d.subVectors(B, A); const L = d.length() || 1e-3; Q.setFromUnitVectors(up, d.normalize()); A.add(B).multiplyScalar(0.5); m.putQ(i, A.x, A.y, A.z, Q, [1, L * 1.05, 1]); } m.done(); }; return m; });
  // ------------------------------------------------------------ the stamp, a real block of wood and rubber; and its ink
  const stp = T3.grp(T3.at(T3.box(2.5, 1.15, 0.45, 0.08, F2.wood({})), 0, 0, 0.4), T3.at(T3.cyl(0.28, 0.4, 1.5, F2.wood({ a: '#8a3b1f', b: '#4c1c0c' }), 26), 0, 0, 1.3), T3.at(T3.box(2.4, 1.05, 0.14, 0.03, T3.pbr(0x8e1420, { r: 0.7 })), 0, 0, 0.1));
  stp.children[1].rotation.x = PI / 2;
  board.add(stp);
  const HITS = [T.aaye, T.nahi - 0.06, T.the2 - 0.06], MK = HITS.map((t, i) => { const q = T3.ctex(620, 300, (x, w, h) => { x.translate(w / 2, h / 2); const z = R(i + 3); x.strokeStyle = x.fillStyle = '#c8202a'; x.lineWidth = 20; x.beginPath(); x.roundRect(-280, -120, 560, 240, 24); x.stroke(); F2.txt(x, 'NAHI', 0, 10, 220, { col: '#c8202a', maxW: 500 }); x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 240; k++) { x.fillStyle = `rgba(0,0,0,${z() * 0.8})`; x.beginPath(); x.arc((z() - 0.5) * 620, (z() - 0.5) * 300, z() * 7, 0, 7); x.fill(); } }), m = T3.plane(2.5, 1.21, T3.flat(0xffffff, { map: q.tex, tr: true })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -4; T3.at(m, 1.42 + (i - 1) * 0.12, -4.14 - i * 0.99, 0.3);
    m.scale.setScalar(0.78); m.rotation.z = [0.08, -0.1, 0.05][i]; m.renderOrder = 6; m.visible = false; board.add(m); return m; });
  const dust = F2.embers(60, { box: [8, 12, 5], col: [0xffe2b4, 0xffffff], size: 0.05, up: 0.4 }), puff = F2.burst(50, { seed: 6, sp: 5, size: 0.12, g: 5, life: 0.5, col: [0xffe9c8, 0xc8202a] });
  S.add(dust, puff);

  return (lt) => {
    // ---- photographs turn over
    P.forEach((o, i) => {
      const k = K(lt, o.t, o.t + 0.24, 'power2.inOut'), sw = Math.sin(lt * 4 + i * 2) * 0.02 + F2.ring(lt, o.t + 0.24, 0.1, 18, 4);
      o.g.rotation.set(0, PI * (1 - k), o.rot + sw);
      o.g.position.z = 0.16 + Math.sin(k * PI) * 1.5;
      strs[i].draw(K(lt, lerp(T.jo, T.pehle + 0.1, i / 4), lerp(T.jo, T.pehle + 0.1, i / 4) + 0.22, 'power2.out'), 0.25 * Math.exp(-Math.max(0, lt - 2) * 5) + F2.ring(lt, 2.0 + i * 0.08, 0.14, 40, 6));
    });
    // ---- stamps
    let z = 9, sx = 1.9, sy = -4, hit = 0;
    HITS.forEach((t, i) => { MK[i].visible = lt > t; if (lt > t - 0.12) { const dn = K(lt, t - 0.12, t, 'power4.in'), up = K(lt, t + 0.03, (HITS[i + 1] || 9) - 0.12, 'power2.out'); z = lerp(3.4, 0.28, dn) + up * 3.1; sx = MK[i].position.x; sy = MK[i].position.y; } if (lt > t) hit += Math.exp(-(lt - t) * 16) * Math.cos((lt - t) * 70); });
    const gone = K(lt, HITS[2] + 0.08, HITS[2] + 0.3, 'power2.in');
    stp.visible = lt > HITS[0] - 0.2 && gone < 1;
    T3.at(stp, sx + gone * 5, sy + gone * 1, z);
    stp.rotation.z = 0.05;
    board.position.set(0, hit * 0.06, hit * 0.12);
    board.rotation.z = hit * 0.006 + K(lt, HITS[2], HITS[2] + 0.16, 'back.out(3)') * -0.035;
    const lh = [...HITS].reverse().findIndex((t) => lt > t), li = lh < 0 ? -1 : 2 - lh;
    puff.draw(st.cam, li < 0 ? -1 : lt - HITS[li], { x: 1.42, y: li < 0 ? 0 : MK[li].position.y, z: 0.6, pow: 1.1 });
    dust.draw(st.cam, lt + 4, { z: 4, k: 0.7 });
    // ---- torch leads, camera follows half a beat later
    const aim = (q) => { const L = [[0, -2.4, 4.4], [0.45, 2.2, 4.4], [P[0].t + 0.1, -2.3, 4.2], [P[1].t + 0.12, 2.2, 4.4], [P[2].t + 0.14, -2.0, 0.6], [P[3].t + 0.16, 2.2, 0.6], [T.jo, 0, 2.3], [T.kabhi, 0, 1.6], [T.verma, 0, -2.4], [T.aaye, 0.7, -4.4], [4.2, 0.5, -4.8]]; let i = 0; while (i < L.length - 2 && q > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = E('power2.inOut')(clamp((q - a[0]) / (b[0] - a[0]))); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
    const t1 = aim(lt + 0.05), open = K(lt, T.jo - 0.05, T.kabhi, 'power1.inOut') * 0.34;
    tgt.position.set(t1[0], t1[1], 0);
    torch.position.set(t1[0] * 0.4 + 1.2, t1[1] * 0.6 + 2.2, 11);
    torch.angle = 0.2 + open * 0.62 + K(lt, 0.8, 1.3) * 0.06;
    torch.intensity = (lt < 0.1 ? 0 : lt < 0.16 ? 900 : lt < 0.2 ? 100 : 900) * (1 + 0.03 * Math.sin(lt * 50));
    const hh = [Math.sin(lt * 5.3) * 0.07 + Math.sin(lt * 11) * 0.03, Math.cos(lt * 4.7) * 0.07, 0];
    T3.cam(st.cam, [
      { t: 0, p: [-2.8, 4.2, 11.0], l: [-1.7, 4.0, 0], fov: 40, roll: 0.06 },
      { t: 0.84, p: [0.6, 3.4, 16.4], l: [0, 2.9, 0], fov: 42, roll: -0.02, ease: 'power1.inOut' },
      { t: T.the + 0.2, p: [-0.5, 2.4, 17.2], l: [0, 2.35, 0], fov: 42, roll: 0.02, ease: 'power1.inOut' },
      { t: T.kabhi, p: [0.8, 2.6, 16.4], l: [0.1, 1.9, 0], fov: 42, roll: -0.03, ease: 'power1.inOut' },
      { t: T.aaye - 0.1, p: [-0.5, -2.8, 14.2], l: [0, -3.9, 0], fov: 42, roll: 0.02, ease: 'power3.inOut' },
      { t: 4.12, p: [0.3, -3.4, 13.2], l: [0.05, -4.2, 0], fov: 43, roll: -0.01, ease: 'power1.out' },
    ], lt, F2.shakes(lt, HITS.map((t) => [t, 0.22, 0.25])).map((v, i) => v + hh[i]));
    st.render(lt, { flash: li >= 0 && lt - HITS[li] < 0.034 ? 0.18 : 0 });
    // ---- documentary furniture: date line typed in the corner
    ui.clearRect(0, 0, 1080, 1920);
    ui.save();
    ui.globalAlpha = 0.92;
    ui.fillStyle = '#e8202c';
    if (Math.floor(lt * 2.6) % 2 === 0) { ui.beginPath(); ui.arc(78, 108, 13, 0, 7); ui.fill(); }
    F2.txt(ui, 'SHUKRAVAAR 21:47'.slice(0, Math.floor(lt * 26)), 108, 110, 34, { font: F2.MONO, align: 'left', col: '#f3ead0' });
    F2.txt(ui, 'NAYE ORDER: 04'.slice(0, Math.max(0, Math.floor((lt - 0.4) * 26))), 108, 158, 34, { font: F2.MONO, align: 'left', col: '#ffb3a8' });
    ui.restore();
  };
});
