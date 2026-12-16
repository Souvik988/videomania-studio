//! canvas=gl,ui bg=#120a06
/* s16 · 40.62–44.22 · "Paneer khatam? Ek tap. Dish har jagah se band."
   STYLE: FOOD MACRO → MULTIPLEX.
   · 0.00 one cube of paneer, the size of a car, hissing on black iron; 0.38 (khatam?) a fork takes it: an empty plate, one crumb
   · 0.86 the owner's phone; 1.22 (tap) a finger lands on the switch — the press travels through the glass
   · 1.60 pull back: nine screens, nine places the dish lives
   · 2.62–3.05 nine steel shutters slam one after another, the last one, the biggest, on "band" */
G3.scene('s16', 3.6, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const r = R(16), ui = c('ui');
  // ============================================================ A: the plate
  const a1 = T3.stage(el('gl'), { fov: 26, bg: 0x0c0604, exposure: 1.1, bloom: 0.5, th: 1.0, vig: 0.5, grain: 0.03, ca: 0.0013, near: 0.05 }), S1 = a1.scene;
  F2.light(S1, 'kitchen', { i: 1.0, key: 0xffe0b4, keyI: 2.6, keyP: [-3, 5, 3], sh: 4, hemi: 0.2, map: 2048 });
  const rimL = F2.point(S1, 0xff7a2a, 20, 12, 3, 1.5, -2.6), iron = F2.castiron();
  const bd = F2.backdrop(a1, 'plate_kitchen', { blur: 12, dim: 0.5, crop: [0, 0.4, 1, 0.6], ar: 1024 / 922 });
  const sk = T3.mesh(new THREE.LatheGeometry([[0, 0], [2.1, 0], [2.35, 0.08], [2.5, 0.36], [2.62, 0.36], [2.5, 0], [2.2, -0.16], [0, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 70), iron);
  sk.scale.z = 0.72;
  S1.add(sk, T3.at(T3.box(6.6, 0.3, 4.4, 0.1, F2.wood({ a: '#6a3f20', b: '#341b0a', seed: 5 })), 0, -0.32, 0));
  const cubeG = new THREE.RoundedBoxGeometry(1, 1, 1, 6, 0.13), pm = FC.paneerMat();
  { const p = cubeG.attributes.position, q = R(2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 7 + y * 5) * Math.cos(z * 6 + x * 3) * 0.02; p.setXYZ(i, x * (1 + n), y * (1 + n * 1.4), z * (1 + n)); } cubeG.computeVertexNormals(); }
  const cube = T3.mesh(cubeG, pm);
  S1.add(cube);
  // bed of onion rings, capsicum, coriander, sauce
  const bed = new THREE.Group();
  S1.add(bed);
  for (let i = 0; i < 11; i++) { const m = T3.mesh(new THREE.TorusGeometry(0.3 + r() * 0.26, 0.05, 10, 30), T3.pbr(i % 3 ? 0xd9a0c0 : 0xf3e7ee, { r: 0.25, cc: 0.6 })); m.rotation.set(PI / 2 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.4, 0); const a = r() * 6.28, d = 0.8 + r() * 0.9; T3.at(m, Math.cos(a) * d, 0.08 + r() * 0.1, Math.sin(a) * d * 0.7); bed.add(m); }
  for (let i = 0; i < 7; i++) { const m = T3.mesh(new THREE.TorusGeometry(0.3, 0.12, 8, 14, 1.6), T3.pbr([0x2f8f2e, 0xd8301f, 0xf2b61f][i % 3], { r: 0.2, cc: 0.9 })); m.scale.z = 1.8; const a = (i / 7) * 6.28 + 0.3; m.rotation.set(1.2 + r(), r() * 6, 0); T3.at(m, Math.cos(a) * 1.5, 0.16, Math.sin(a) * 1.0); bed.add(m); }
  const leaf = F2.inst(new THREE.SphereGeometry(0.07, 8, 6), T3.pbr(0x3f9a2c, { r: 0.6 }), 50);
  for (let i = 0; i < 50; i++) { const a = r() * 6.28, d = r() * 1.9; leaf.put(i, Math.cos(a) * d, 0.1 + r() * 0.06, Math.sin(a) * d * 0.7, r() * 3, r() * 3, 0, [1.3, 0.2, 0.8]); }
  leaf.done();
  S1.add(leaf);
  // fork
  const fk = new THREE.Group(), fs = F2.steel({ r: 0.14, env: 1.9 });
  [-0.21, -0.07, 0.07, 0.21].forEach((x) => fk.add(T3.at(T3.cyl(0.032, 0.012, 1.0, fs, 12), x, -0.1, 0)));
  fk.add(T3.at(T3.box(0.54, 0.34, 0.07, 0.03, fs), 0, 0.5, 0), T3.at(T3.cyl(0.07, 0.05, 3.4, fs, 18), 0, 2.2, 0));
  S1.add(fk);
  const sm = F2.steam(26, { w: 1.8, h: 3, size: 1.1 }), oil = F2.burst(60, { seed: 8, sp: 4.5, g: 12, size: 0.045, life: 0.5, cone: [0.5, 1.4] });
  S1.add(sm, oil);

  // ============================================================ B: nine screens in a dark hall
  const b1 = T3.stage(el('gl'), { fov: 34, bg: 0x0a0c12, exposure: 1.02, bloom: 0.25, th: 1.1, vig: 0.4, grain: 0.02, fog: [0x0a0c12, 0.012] }), S2 = b1.scene;
  F2.light(S2, 'soft', { i: 0.55, key: 0xfff2e0, keyI: 2.1, keyP: [-5, 9, 10], sh: 10, hemi: 0.25, map: 2048 });
  const bw = T3.plane(60, 40, T3.pbr(0x2a3146, { r: 0.8, bump: T3.noiseTex(3, 0.6, [20, 14]), bs: 0.6 }));
  T3.at(bw, 0, 0, -1.6);
  bw.receiveShadow = true;
  S2.add(bw);
  const main = F2.phone(UI.resto, { k: 2 });
  main.g.scale.setScalar(2.1);
  S2.add(main.g);
  const fin = F2.finger({ s: 0.62 }), rings = F2.tapRings(4, 0xff5a5f);
  S2.add(fin);
  // the toggle of "paneer" lives at (323, 541) on the 390×844 screen
  const TX = (323 / 390 - 0.5) * 0.893, TY = (0.5 - 541 / 844) * 1.932;
  main.g.add(T3.at(rings, TX, TY, 0.07));
  // the product card as it looks everywhere else
  const card = (bg, ink, acc, name) => (x) => { x.fillStyle = bg; x.fillRect(0, 0, 400, 560); x.fillStyle = acc; x.fillRect(0, 0, 400, 74); UI.tx(x, name, 200, 50, UI.P(30), '#fff', 'center'); UI.pic(x, 'paneer', 40, 88, 320, 270); UI.ft(x, 'Paneer Tikka', 200, 414, UI.P, 40, 350, ink, 'center'); UI.tx(x, '₹240', 200, 466, UI.P(40), acc, 'center'); UI.rr(x, 90, 486, 220, 54, 27, acc); UI.tx(x, 'Add +', 200, 522, UI.P(26), '#fff', 'center'); };
  const L = [
    ['QR menu', '#2a080d', '#fff1d6', '#c8752a'], ['Online', '#fff4e2', '#2a0d06', '#e8452b'], ['Website', '#eaf4ff', '#04203f', '#0f6fd6'], ['Counter POS', '#f6efe2', '#17130f', '#17130f'],
    ['Takeaway', '#effbe9', '#03241a', '#0d8a5f'], ['Waiter', '#f4edff', '#170636', '#6a2bd9'], ['Table 4', '#fff0f4', '#3a0616', '#d9336f'], ['Kitchen', '#141a1f', '#ffffff', '#1a9a5c'],
  ];
  const POSN = [[-2.15, 3.35], [0, 3.6], [2.15, 3.35], [-2.2, 0.2], [2.2, 0.2], [-2.15, -3.0], [0, -3.3], [2.15, -3.0]];
  const units = L.map(([n, bg, ink, acc], i) => {
    const g = new THREE.Group(), t = T3.ctex(800, 1120, (x) => { x.scale(2, 2); card(bg, ink, acc, n)(x); });
    g.add(F2.slab(1.86, 2.56, 0.16, 0.13, T3.pbr(0x17181c, { r: 0.35, m: 0.5, cc: 0.4 })));
    const f = F2.face(1.72, 2.41, 0.08, t.tex), sh = F2.shutter(1.76, 2.44);
    g.add(T3.at(f, 0, 0, 0.083), T3.at(sh, 0, 0, 0.13));
    T3.at(g, POSN[i][0], POSN[i][1], 0);
    S2.add(g);
    return { g, sh, f };
  });
  const bigS = F2.shutter(2.0, 4.2, { n: 22 });
  main.g.add(T3.at(bigS, 0, 0, 0.1));
  bigS.scale.setScalar(0.48);
  const dust = F2.burst(130, { seed: 12, sp: 5, g: 7, size: 0.07, life: 0.7, col: [0xffd08a, 0xffffff] });
  S2.add(dust);

  const CUT = 0.84, TAP = T.tap, OUT = 1.62, BAND = T.band;
  const order = [0, 2, 5, 7, 1, 3, 4, 6];
  return (lt) => {
    ui.clearRect(0, 0, 1080, 1920);
    if (lt < CUT) {
      const FK = T.khatam - 0.02, up = K(lt, FK + 0.05, CUT, 'power2.in'), st0 = K(lt, FK - 0.16, FK, 'power3.in');
      T3.at(cube, 0, 0.56 + up * 3.4 + F2.ring(lt, FK, 0.05, 40, 10), 0.05);
      cube.rotation.set(up * 0.5, 0.62 + up * 0.8, up * -0.3);
      cube.scale.set(1.05, 0.96 + F2.ring(lt, FK, 0.1, 36, 10), 1.05);
      T3.at(fk, lerp(1.5, 0.16, st0), lerp(4.2, 1.5, st0) + up * 3.4, lerp(1.4, 0.3, st0));
      fk.rotation.set(0.35, 0.3, -0.34 - up * 0.2);
      sm.draw(a1.cam, lt + 3, { y: 0.2, a: 0.16, sp: 0.6 });
      oil.draw(a1.cam, (lt % 0.45) + 0.02, { y: 0.12, pow: 3 });
      rimL.intensity = 18 + Math.sin(lt * 40) * 4;
      T3.cam(a1.cam, [
        { t: 0, p: [-2.9, 2.2, 7.0], l: [0, 0.5, 0], fov: 27, roll: -0.04 },
        { t: 0.36, p: [-1.0, 1.7, 6.2], l: [0, 0.66, 0], fov: 25, roll: 0, ease: 'power1.inOut' },
        { t: 0.84, p: [1.2, 3.2, 7.0], l: [0, 0.6, 0], fov: 31, roll: 0.05, ease: 'power2.inOut' },
      ], lt, F2.shakes(lt, [[FK, 0.05, 0.2]]));
      bd.fit(0, 4, 0.6);
      a1.render(lt, {});
      F2.title(ui, lt, 'KHATAM?', { y: 330, size: 190, t0: FK, k: 'slam', rot: -0.04, line: '#1a0703', lw: 36, col: '#fff' });
      return;
    }
    // ---- B
    const press = Math.sin(clamp((lt - TAP + 0.1) / 0.24) * PI), j = F2.ring(lt, TAP, 0.1, 30, 8);
    main.set(Math.max(0, lt - TAP) + 0.4, {});
    main.g.rotation.set(-0.04 - j * 0.6, Math.sin(lt * 2) * 0.05, j * 0.2);
    T3.at(main.g, 0, 0.1, 0.35 - j * 0.5);
    rings.set(lt - TAP, 0.34);
    const fi = K(lt, CUT, TAP, 'power3.in'), fo = K(lt, TAP + 0.1, TAP + 0.4, 'power2.in');
    const wx = TX * 2.1, wy = TY * 2.1 + 0.1;
    T3.at(fin, wx + (1 - fi) * 0.9 + fo * 1.6, wy - (1 - fi) * 1.2 - fo * 2.2, 0.48 + (1 - fi) * 1.4 + fo * 1.5 - press * 0.02);
    fin.rotation.set(0, 0, PI - 0.5);
    fin.visible = fo < 1;
    // screens wake up as the lens pulls back
    units.forEach(({ g, sh }, i) => {
      const k = K(lt, OUT - 0.16 + i * 0.035, OUT + 0.16 + i * 0.035, 'back.out(1.5)'), n = order.indexOf(i), t0 = lerp(T.jagah, BAND - 0.1, n / 7), q = K(lt, t0 - 0.1, t0, 'power3.in'), w = F2.ring(lt, t0, 0.1, 34, 9);
      g.scale.setScalar(Math.max(0.001, k));
      T3.at(g, POSN[i][0] * lerp(0.4, 1, k), POSN[i][1] * lerp(0.4, 1, k) - w * 0.6, -0.2 + w);
      g.rotation.set(w * 0.4, POSN[i][0] * -0.06, 0);
      sh.set(q >= 1 ? 1 - Math.abs(w) * 0.5 : q);
    });
    const bq = K(lt, BAND - 0.13, BAND, 'power4.in'), bj = F2.ring(lt, BAND, 0.1, 32, 8);
    bigS.visible = bq > 0;
    bigS.set(bq >= 1 ? 1 - Math.abs(bj) * 0.5 : bq);
    dust.draw(b1.cam, lt - BAND, { y: -1.6, z: 1, pow: 2.5 });
    const all = units.map((_, i) => [lerp(T.jagah, BAND - 0.1, order.indexOf(i) / 7), 0.07, 0.12]);
    T3.cam(b1.cam, [
      { t: CUT, p: [1.5, -0.9, 5.2], l: [0.5, -0.4, 0.3], fov: 34, roll: 0.05 },
      { t: TAP, p: [0.9, -0.7, 4.4], l: [0.55, -0.55, 0.4], fov: 32, roll: 0.02, ease: 'power2.in' },
      { t: TAP + 0.2, p: [0.6, -0.4, 5.4], l: [0.2, -0.2, 0.4], fov: 33, roll: 0, ease: 'power3.out' },
      { t: OUT + 0.34, p: [-2.4, 1.0, 17.2], l: [0, 0.1, 0], fov: 41, roll: -0.04, ease: 'power3.inOut' },
      { t: BAND - 0.05, p: [0.8, 0.4, 16.4], l: [0, 0.1, 0], fov: 40, roll: 0.01, ease: 'power1.inOut' },
      { t: BAND + 0.12, p: [0.6, 0.2, 17.6], l: [0, 0.1, 0], fov: 40, roll: 0.02, ease: 'power3.out' },
      { t: 3.6, p: [-0.2, 0.2, 15.6], l: [0, 0.1, 0], fov: 35, roll: 0, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[TAP, 0.05, 0.15], ...all, [BAND, 0.42, 0.45]]));
    b1.render(lt, { flash: lt > BAND && lt < BAND + 0.04 ? 0.25 : 0 });
  };
});
