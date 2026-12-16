//! canvas=gl,ui bg=#e9f0dc
/* s28 · 82.92–85.52 · "Aisa system pehle lakhon mein banta tha."
   STYLE: BANKNOTE ENGRAVING. Everything is made of parallel lines, one ink, one paper.
   · 0.12 a palace of columns stands on a hill of coins; guilloche rosettes draw themselves in the corners
   · 0.78 (pehle) towers of note bundles grow out of the ground, floor by floor      · 1.22 (lakhon) the number runs out of zeros
   · 2.20 (tha) the columns crack, the palace goes down into its own money; the paper tears across */
G3.scene('s28', 2.6, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI, INK = '#1f4a34', PAP = '#eaf1dc';
  const st = T3.stage(el('gl'), { fov: 36, bg: 0xf2f2f2, exposure: 0.82, bloom: 0, th: 2, vig: 0, grain: 0, mode: 'engrave', tintA: 0x1f4a34, tintB: 0xeaf1dc, lineC: 0x1f4a34 });
  const S = st.scene, ui = c('ui'), r = R(28);
  F2.light(S, 'white', { i: 0.7, key: 0xffffff, keyI: 2.6, keyP: [-6, 10, 7], sh: 12, hemi: 0.5, map: 2048 });
  const M = (v, o = {}) => T3.pbr(new THREE.Color(v, v, v).getHex(), { r: 0.9, env: 0.35, ...o });
  const lt1 = M(0.82), lt2 = M(0.66), mid = M(0.42), dk = M(0.2);

  // ------------------------------------------------------------ the palace: steps, 8 columns, pediment, dome, flag
  const pal = new THREE.Group();
  S.add(pal);
  [[9.4, 0.4, 5.2, 0.2], [8.6, 0.4, 4.6, 0.6], [7.8, 0.4, 4.0, 1.0]].forEach(([w, h, d, y]) => pal.add(T3.at(T3.box(w, h, d, 0.03, lt2), 0, y, 0)));
  const colG = new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.16], [0.4, 0.24], [0.34, 0.5], [0.3, 3.6], [0.36, 3.75], [0.48, 3.9], [0.5, 4.05], [0, 4.05]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
  const cols = Array.from({ length: 12 }, (_, i) => { const m = T3.mesh(colG, lt1); const back = i >= 6; T3.at(m, -3.3 + (i % 6) * 1.32, 1.2, back ? -1.4 : 1.5); pal.add(m); return { m, x: m.position.x, z: m.position.z, a: (r() - 0.5) * 2, t: r() * 0.14 }; });
  const roof = new THREE.Group();
  roof.add(T3.at(T3.box(8.2, 0.5, 4.2, 0.03, lt2), 0, 0.25, 0));
  const tri = new THREE.Shape();
  tri.moveTo(-4.2, 0); tri.lineTo(4.2, 0); tri.lineTo(0, 1.7);
  roof.add(T3.at(T3.mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: false }), lt1), 0, 0.5, 1.6));
  const nm = T3.ctex(1024, 160, (x, w, h) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h); F2.txt(x, 'SYSTEM', w / 2, h / 2 + 6, 140, { col: '#111', font: F2.SERIF, maxW: 900 }); });
  roof.add(T3.at(T3.plane(3.4, 0.53, M(1, { map: nm.tex })), 0, 0.86, 2.13));
  const dome = T3.mesh(new THREE.SphereGeometry(1.7, 40, 24, 0, 2 * PI, 0, PI / 2), lt1);
  roof.add(T3.at(T3.cyl(1.8, 1.9, 0.9, lt2, 40), 0, 1.6, -0.6), T3.at(dome, 0, 2.0, -0.6), T3.at(T3.cyl(0.05, 0.05, 1.8, dk, 8), 0, 4.4, -0.6));
  for (let i = 0; i < 12; i++) { const rb = T3.mesh(new THREE.TorusGeometry(1.72, 0.04, 6, 24, PI / 2), mid); rb.rotation.y = (i / 12) * 2 * PI; roof.add(T3.at(rb, 0, 2.0, -0.6)); }
  const flag = T3.sheet(1.3, 0.8, 10, 4, M(0.35, { ds: 1 }));
  roof.add(T3.at(flag, 0.68, 4.9, -0.6));
  T3.at(roof, 0, 5.25, 0);
  pal.add(roof, T3.at(T3.box(6.6, 4.0, 2.2, 0.03, dk), 0, 3.2, -0.2));
  // clerks on the steps carrying ledgers, tiny
  const ppl = F2.inst(new THREE.CapsuleGeometry(0.11, 0.34, 5, 10), dk, 34), pk = Array.from({ length: 34 }, () => [(r() - 0.5) * 8, r(), r(), r() > 0.5 ? 1 : -1]);
  S.add(ppl);

  // ------------------------------------------------------------ money: coins underfoot, bundles that grow into towers
  const coin = F2.inst(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 26), lt2, 620);
  for (let i = 0; i < 620; i++) { const a = r() * 2 * PI, d = 2.5 + Math.sqrt(r()) * 8; coin.put(i, Math.cos(a) * d, -0.1 + Math.max(0, 1.2 - Math.abs(d - 7) * 0.4) * r(), Math.sin(a) * d * 0.8 + 1.5, (r() - 0.5) * 1.6, r() * 6, (r() - 0.5) * 1.6, 0.8 + r() * 0.5); }
  coin.done();
  S.add(coin);
  const note = T3.ctex(512, 256, (x, w, h) => { x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#444'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24); x.beginPath(); x.arc(w / 2, h / 2, 74, 0, 7); x.stroke(); F2.txt(x, '₹', w / 2, h / 2 + 6, 120, { col: '#222' }); F2.txt(x, '500', 84, 60, 56, { col: '#222' }); F2.txt(x, '500', w - 84, h - 56, 56, { col: '#222' }); });
  const edge = T3.ctex(128, 64, (x, w, h) => { x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#6a6a6a'; for (let i = 0; i < 16; i++) x.fillRect(0, i * 4, w, 1.4); });
  const em = M(1, { map: edge.tex }), nmT = M(1, { map: note.tex }), bund = F2.inst(new THREE.BoxGeometry(1.5, 0.34, 0.78), [em, em, nmT, nmT, em, em], 330);
  const TW = [[-5.2, 2.6], [5.2, 2.6], [-3.9, 4.6], [3.9, 4.6], [-6.6, 0.4], [6.6, 0.4], [-2.2, 6.0], [2.3, 6.0], [-5.6, 5.8], [5.8, 5.8], [0, 6.9]].map(([x, z], i) => ({ x: x * 0.68, z, h: [26, 30, 19, 15, 34, 36, 10, 8, 22, 25, 6][i], t: r() * 0.3 }));
  S.add(bund);
  const gp = T3.plane(60, 40, M(0.78));
  gp.rotation.x = -PI / 2;
  gp.receiveShadow = true;
  S.add(T3.at(gp, 0, -0.16, 0));
  const deb = F2.inst(new THREE.DodecahedronGeometry(0.17), lt2, 120), dq = Array.from({ length: 120 }, () => [(r() - 0.5) * 9, r() * 6, (r() - 0.5) * 5, r() * 6.28, r() * 5, r() * 9, 0.4 + r() * 1.2]);
  S.add(deb);

  // ------------------------------------------------------------ 2D guilloche, drawn live with one pen
  const rosette = (cx, cy, rad, p, lt, n = 7, k = 3) => {
    ui.save(); ui.translate(cx, cy); ui.rotate(lt * 0.2); ui.strokeStyle = INK; ui.lineWidth = 2.4;
    for (let j = 0; j < k; j++) { ui.beginPath(); const m = 260 * p; for (let i = 0; i <= m; i++) { const a = (i / 260) * 2 * PI, q = rad * (0.66 + 0.3 * Math.sin(a * n + j * (2 * PI / k)) + 0.04 * Math.sin(a * n * 5)); ui.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ui.stroke(); }
    for (let j = 0; j < 4; j++) { ui.beginPath(); ui.arc(0, 0, rad * (0.2 + j * 0.07), 0, 2 * PI * p); ui.stroke(); }
    ui.restore();
  };
  const border = (p, lt) => {
    ui.strokeStyle = INK;
    ui.lineWidth = 2.6;
    const side = (f, L) => { for (let j = 0; j < 5; j++) { ui.beginPath(); for (let i = 0; i <= 170 * p; i++) { const u = (i / 170) * L, v = 46 + Math.sin(u * 0.05 + j * 1.256 + lt * 2) * 22; const [a, b] = f(u, v); i ? ui.lineTo(a, b) : ui.moveTo(a, b); } ui.stroke(); } };
    side((u, v) => [u, v], 1080); side((u, v) => [1080 - u, 1920 - v], 1080); side((u, v) => [v, 1920 - u], 1920); side((u, v) => [1080 - v, u], 1920);
    ui.lineWidth = 7;
    ui.strokeRect(88, 88, 904 * 1, 1744);
    ui.lineWidth = 2.5;
    ui.strokeRect(102, 102, 876, 1716);
  };
  const plate = document.createElement('canvas');
  plate.width = 1080; plate.height = 1920;

  return (lt) => {
    const fall = lt - T.tha, f2 = clamp(fall / 0.4);
    // ---- towers grow a floor per frame-pair, then topple
    let id = 0;
    TW.forEach((w, k) => { for (let i = 0; i < w.h; i++) { if (id >= 330) break; const born = T.pehle - 0.1 + w.t * 0.5 + (i / 36) * 0.75, u = K(lt, born, born + 0.07, 'power2.out'); if (u <= 0) { bund.hide(id++); continue; } const tip = fall > 0 ? Math.min(1.2, fall * fall * 5) * (i / w.h) * Math.sign(w.x || 1) : 0, sw = Math.sin(lt * 4 + k) * 0.012 * i * (i / 20); bund.put(id++, w.x + Math.sin(i * 9.7) * 0.06 + sw + tip * i * 0.2, 0.1 + i * 0.35 + (1 - u) * 1.2 - Math.abs(tip) * i * 0.12, w.z + Math.cos(i * 5.3) * 0.05, 0, Math.sin(i * 3.1) * 0.1 + k, tip * -1.1, u); } });
    while (id < 330) bund.hide(id++);
    bund.done();
    // ---- palace goes down
    cols.forEach((o) => { const t = fall - o.t; o.m.position.set(o.x + (t > 0 ? o.a * t * 2 : 0), 1.2 - (t > 0 ? 7 * t * t : 0), o.z); o.m.rotation.z = t > 0 ? o.a * t * 3 : 0; });
    roof.position.y = 5.25 - (fall > 0.08 ? 9 * (fall - 0.08) ** 2 : 0) + (fall > 0 ? Math.sin(lt * 80) * 0.04 : 0);
    roof.rotation.z = fall > 0.08 ? (fall - 0.08) * 0.5 : 0;
    { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5 - lt * 14) * 0.12 * (p.getX(i) + 0.65)); p.needsUpdate = true; flag.geometry.computeVertexNormals(); }
    dq.forEach(([x, y, z, a, v, s, k], i) => { if (fall <= 0) { deb.hide(i); return; } deb.put(i, x + Math.cos(a) * v * fall, Math.max(0, y + v * 0.8 * fall - 8 * fall * fall), z + 2 + Math.abs(Math.sin(a)) * v * fall, s * fall, s * fall, 0, k); });
    deb.done();
    pk.forEach(([x, z, p, s], i) => ppl.put(i, x + Math.sin(lt * 0.8 + i) * 0.5 * s, 0.6 + Math.abs(Math.sin(lt * 12 + i)) * 0.06 + (fall > 0 ? Math.abs(Math.sin(lt * 20 + i)) * 0.4 : 0), 2.5 + z * 1.8, 0, 0, Math.sin(lt * 12 + i) * 0.1, 1));
    ppl.done();
    T3.cam(st.cam, [
      { t: 0, p: [6.5, 1.6, 15.5], l: [0, 4.0, 0], fov: 36, roll: 0.05 },
      { t: 0.8, p: [2.6, 2.4, 18.6], l: [0, 4.4, 0], fov: 37, roll: 0, ease: 'power1.inOut' },
      { t: 1.7, p: [-1.8, 6.0, 23.5], l: [0, 5.2, 0], fov: 38, roll: -0.02, ease: 'power1.inOut' },
      { t: T.tha, p: [-1.0, 5.4, 22.5], l: [0, 5.0, 0], fov: 37, roll: 0, ease: 'power1.inOut' },
      { t: 2.6, p: [0, 3.0, 17], l: [0, 2.6, 0], fov: 37, roll: 0.03, ease: 'power2.in' },
    ], lt, F2.shakes(lt, [[T.lakhon, 0.2, 0.3], [T.tha, 0.5, 0.5]]));
    st.render(lt, {});
    // ---- the note itself
    ui.setTransform(1, 0, 0, 1, 0, 0);
    ui.clearRect(0, 0, 1080, 1920);
    const p = K(lt, 0.02, 0.7, 'power2.inOut'), sh = F2.ring(lt, T.lakhon, 26, 40, 7) + F2.ring(lt, T.tha, 34, 40, 6);
    ui.translate(sh, sh * 0.4);
    border(p, lt);
    [[170, 170], [910, 170], [170, 1750], [910, 1750]].forEach(([a, b], i) => { ui.fillStyle = PAP; ui.beginPath(); ui.arc(a, b, 112 * p, 0, 7); ui.fill(); rosette(a, b, 118, p, lt * (i % 2 ? 1 : -1)); });
    // the running figure
    const z = K(lt, T.pehle, T.lakhon + 0.1, 'power1.in'), digits = ['₹', '₹9,', '₹99,', '₹9,99,', '₹99,99,', '₹99,99,9'];
    if (lt > T.lakhon - 0.02) {
      const s = lerp(2.2, 1, K(lt, T.lakhon - 0.02, T.lakhon + 0.1, 'power4.out'));
      ui.save();
      ui.translate(540, 350);
      ui.scale(s, s);
      const bw = 800;
      ui.fillStyle = PAP;
      ui.beginPath(); ui.roundRect(-bw / 2, -130, bw, 260, 130); ui.fill();
      ui.strokeStyle = INK; ui.lineWidth = 6; ui.stroke();
      ui.lineWidth = 2;
      for (let j = 0; j < 3; j++) { ui.beginPath(); ui.roundRect(-bw / 2 + 12 + j * 7, -118 + j * 7, bw - 24 - j * 14, 236 - j * 14, 118 - j * 7); ui.stroke(); }
      F2.txt(ui, 'LAKHON', 0, 14, 210, { col: INK, maxW: 640 });
      ui.globalCompositeOperation = 'source-atop';
      ui.restore();
    } else if (z > 0) {
      const n = Math.floor(z * 9999999), t = n.toLocaleString('en-IN');
      ui.save(); ui.translate(540, 350); ui.fillStyle = PAP; ui.fillRect(-400, -90, 800, 180); F2.txt(ui, '₹' + t, 0, 6, 150, { col: INK, maxW: 740 }); ui.restore();
    }
    // ---- the sheet tears on the last word
    if (fall > 0.14) {
      const q = E('power2.in')(clamp((fall - 0.14) / 0.26)), g = plate.getContext('2d');
      ui.setTransform(1, 0, 0, 1, 0, 0);
      const pts = [], z2 = R(9);
      for (let i = 0; i <= 18; i++) pts.push([i * 60, 980 + (z2() - 0.5) * 130]);
      ui.fillStyle = '#050505';
      ui.beginPath();
      pts.forEach(([a, b], i) => ui.lineTo(a, b - q * 120 * (0.3 + a / 1080)));
      [...pts].reverse().forEach(([a, b]) => ui.lineTo(a, b + q * 160 * (0.3 + a / 1080)));
      ui.fill();
      ui.strokeStyle = '#fffef6'; ui.lineWidth = 10;
      ui.beginPath(); pts.forEach(([a, b], i) => ui.lineTo(a, b - q * 120 * (0.3 + a / 1080))); ui.stroke();
      ui.beginPath(); pts.forEach(([a, b], i) => ui.lineTo(a, b + q * 160 * (0.3 + a / 1080))); ui.stroke();
    }
  };
});
