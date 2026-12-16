//! canvas=gl,ui bg=#020205
/* s07 · 13.46–15.86 · "Aur ek kone mein tablet… ting, ting."
   STYLE: MANNEQUIN NOIR. The rush has vanished. One chef who has no face, one knife, and something in the corner that breathes red.
   · 0.00 the knife comes down, silence, moonlight      · 0.56 (kone mein) the head turns, alone, ninety degrees
   · 0.80 a slow push into the corner: the tablet wakes
   · 1.71 TING — a ring of red light crosses the kitchen, TING in solid letters is blown out of the screen
   · 2.04 TING — a second, larger; every hanging ladle becomes a shadow on the wall; the knife falls over */
G3.scene('s07', 2.4, ({ el, c, T }) => {
  const { clamp, lerp, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0x020308, exposure: 1.25, bloom: 0.7, th: 0.95, vig: 0.56, grain: 0.06, ca: 0.0016, fog: [0x04060c, 0.022] });
  const S = st.scene, ui = c('ui');
  F2.light(S, 'redroom', { i: 0.5, hemi: 0.07 });
  const moon = T3.sun(S, 0x9fbcff, 2.1, [-6, 10, 7], 8, 2048);

  // ------------------------------------------------------------ the kitchen corner
  const tl = T3.pbr(0xffffff, { map: F2.tiles('#3a4854', '#303c47', 6, [2, 2]), r: 0.24, cc: 0.8, env: 0.9 }), wallB = T3.plane(16, 11, tl), wallR = T3.plane(16, 11, tl);
  T3.at(wallB, 0, 5.5, -4);
  wallR.rotation.y = -PI / 2;
  T3.at(wallR, 5, 5.5, 2);
  const floor = T3.plane(20, 20, T3.pbr(0x0f1318, { r: 0.18, cc: 1, env: 1.2 }));
  floor.rotation.x = -PI / 2;
  const steel = F2.steel({ r: 0.28, env: 1.5 }), dark = T3.pbr(0x1a2028, { r: 0.4, m: 0.5 });
  const counter = T3.grp(T3.at(T3.box(10, 0.16, 2.4, 0.04, steel), 0, 2.6, -2.4), T3.at(T3.box(9.8, 2.5, 2.2, 0.05, dark), 0, 1.25, -2.4), T3.at(T3.box(2.4, 0.16, 8, 0.04, steel), 3.8, 2.6, 1.6), T3.at(T3.box(2.2, 2.5, 7.8, 0.05, dark), 3.8, 1.25, 1.6));
  [wallB, wallR, floor].forEach((m) => { m.receiveShadow = true; S.add(m); });
  S.add(counter);
  // a rail of ladles, all of them casting
  const rail = T3.cyl(0.04, 0.04, 8, steel, 12);
  rail.rotation.z = PI / 2;
  T3.at(rail, 0, 7.1, -3.2);
  S.add(rail);
  const lad = Array.from({ length: 9 }, (_, i) => {
    const g = T3.grp(T3.at(T3.cyl(0.028, 0.028, 1.5, steel, 8), 0, -0.75, 0), i % 3 ? T3.at(T3.ball(0.2, steel, 18), 0, -1.6, 0) : T3.at(T3.box(0.4, 0.5, 0.04, 0.02, steel), 0, -1.7, 0));
    T3.at(g, -3.4 + i * 0.85, 7.1, -3.1);
    S.add(g);
    return g;
  });
  // plates stacked, one onion, one board
  for (let i = 0; i < 9; i++) S.add(T3.at(T3.cyl(0.5, 0.38, 0.06, T3.pbr(0xcfd6de, { r: 0.2, cc: 1 }), 34), 1.1, 2.72 + i * 0.07, -3));
  const board = T3.box(1.9, 0.12, 1.2, 0.04, F2.wood({ a: '#7a4e2c', b: '#3d220f', seed: 8 })), onion = T3.ball(0.3, T3.pbr(0xa23a5c, { r: 0.2, cc: 0.8 }), 26);
  T3.at(board, -1.5, 2.74, -1.7);
  T3.at(onion, -0.9, 3.04, -1.7);
  onion.scale.set(1, 0.9, 1);
  S.add(board, onion);
  const knife = new THREE.Group(), bl = new THREE.Shape([[0, 0], [1.25, 0], [1.45, 0.1], [1.2, 0.3], [0, 0.34]].map(([a, b]) => new THREE.Vector2(a, b)));
  knife.add(T3.mesh(new THREE.ExtrudeGeometry(bl, { depth: 0.015, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 }), F2.steel({ r: 0.2, env: 3 })), T3.at(T3.box(0.6, 0.2, 0.1, 0.05, T3.pbr(0x17100c, { r: 0.5 })), -0.3, 0.2, 0));
  S.add(knife);

  // ------------------------------------------------------------ the chef and the thing
  const m = FC.mann({ suit: 0xe9edf2, apron: 0x2a3038 });
  m.g.scale.setScalar(1.45);
  T3.at(m.g, -1.6, 2.0, -3.0);
  S.add(m.g);
  const tab = F2.tablet(UI.other, { w: 2.1, k: 1 });
  T3.at(tab.g, 2.0, 4.05, -1.5);
  tab.g.rotation.y = -0.32;
  S.add(tab.g);
  const red = F2.point(S, 0xff1420, 0, 24, 2.0, 4.0, -0.5);
  red.castShadow = true;
  red.shadow.mapSize.set(1024, 1024);
  red.shadow.bias = -0.004;
  // sound made of light: expanding rings
  const rings = Array.from({ length: 6 }, () => { const q = T3.mesh(new THREE.TorusGeometry(1, 0.016, 8, 90), T3.glow(0xff2a30, 3, { tr: true, add: true, dw: false }), false); tab.g.add(q); return q; });
  const mk = (s) => { const t = T3.text('TING', { size: s, depth: 0.3, bevel: 0.04, mat: T3.pbr(0xff2a30, { r: 0.2, cc: 1, em: 0xff0a14, ei: 0.9 }), side: T3.pbr(0x3a0206, { r: 0.35, em: 0x8a0008, ei: 0.5 }) }); S.add(t); return t; };
  const t1 = mk(0.78), t2 = mk(0.98), A = T.ting, B = T.ting2;

  return (lt) => {
    const a = lt - A, b = lt - B, wake = K(lt, 0.8, 1.2), pulse = (t) => (t > 0 ? Math.exp(-t * 4.2) : 0), p = Math.max(pulse(a), pulse(b) * 1.5);
    // ---- knife: one chop, then nothing
    const chop = lt < 0.2 ? 1 - E('power3.in')(clamp(lt / 0.18)) : 0, drop = K(lt, B + 0.04, B + 0.22, 'power2.in');
    const turn = K(lt, 0.5, 0.86, 'power3.inOut'), tilt = K(lt, B, B + 0.2, 'back.out(2)');
    m.pose({ hL: [-0.35, 0.72, 0.9], hR: [0.42 + drop * 0.1, 0.78 + chop * 0.7 + drop * 0.25, 0.82], hd: [0.42 * (1 - turn), turn * 1.12, tilt * 0.22], cL: 0.7, cR: 0.85 - drop * 0.8, rL: [1.3, 0, 0.2], rR: [1.2, 0, -0.2] });
    T3.at(knife, -0.95, 2.86 + chop * 1.1 - drop * 0.08, -1.6);
    knife.rotation.set(0, 0.15, -0.06 - chop * 0.3 - drop * 0.9 + (drop >= 1 ? Math.sin(lt * 60) * 0.03 * Math.exp(-(lt - B - 0.2) * 9) : 0));
    // ---- the tablet: a breath of red, then a bell
    tab.set(wake > 0.02 ? lt : 0, { ring: p > 0.05 ? 1 : 0.1 });
    const breath = wake * (0.45 + 0.15 * Math.sin(lt * 7));
    tab.face.material.color.setScalar(0.08 + breath * 1.1 + p * 1.1);
    red.intensity = breath * 22 + p * 170;
    tab.g.rotation.z = p * Math.sin(lt * 90) * 0.05;
    tab.g.position.y = 4.05 + p * Math.abs(Math.sin(lt * 55)) * 0.07;
    rings.forEach((q, i) => { const t = (i < 3 ? a : b) - (i % 3) * 0.07, k = clamp(t / 0.5); q.visible = t > 0 && k < 1; q.scale.setScalar(0.8 + E('power2.out')(k) * 9); q.position.z = 0.2 + k * 1.5; q.material.opacity = (1 - k) ** 2; });
    lad.forEach((g, i) => { g.rotation.z = Math.sin(lt * 2 + i) * 0.015 + p * Math.sin(lt * 30 + i * 2) * 0.12; });
    moon.intensity = 2.1 * (1 - p * 0.6);
    // ---- the word is thrown at us
    [[t1, a, 0.2, 6.35, 0.4, 0.1], [t2, b, 0.1, 1.95, 1.5, -0.08]].forEach(([t, q, x, y, z, rz], i) => {
      t.visible = q > 0;
      if (!t.visible) return;
      const k = E('power4.out')(clamp(q / 0.24));
      T3.at(t, lerp(2.5, x, k), lerp(4, y, k), lerp(-1.4, z, k) + q * 0.4);
      t.scale.setScalar(Math.max(0.01, k));
      t.rotation.set(0, lerp(-1.4, -0.1, k), rz + (1 - k) * 0.8 + Math.sin(lt * 52 + i) * 0.05 * Math.exp(-q * 6));
    });
    T3.cam(st.cam, [
      { t: 0, p: [-2.3, 5.0, 7.4], l: [-1.2, 4.1, -2.2], fov: 37, roll: 0.02 },
      { t: 0.5, p: [-2.0, 4.9, 6.8], l: [-1.1, 4.3, -2.4], fov: 36, roll: 0, ease: 'power1.out' },
      { t: 0.95, p: [-0.2, 4.6, 9.2], l: [0.55, 4.3, -2.2], fov: 41, roll: -0.03, ease: 'power3.inOut' },
      { t: 1.68, p: [0.5, 4.4, 8.2], l: [0.95, 4.3, -2], fov: 39, roll: 0.01, ease: 'power1.in' },
      { t: 1.82, p: [0.1, 4.5, 9.8], l: [0.5, 4.3, -2], fov: 44, roll: -0.04, ease: 'power3.out' },
      { t: 2.4, p: [-0.2, 4.7, 10.2], l: [0.45, 4.2, -2], fov: 45, roll: 0.03, ease: 'power1.out' },
    ], lt, F2.shakes(lt, [[0.18, 0.06, 0.2], [A, 0.16, 0.35], [B, 0.3, 0.4]]));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
    if (p > 0.35) { ui.fillStyle = `rgba(255,10,20,${(p - 0.35) * 0.2})`; ui.fillRect(0, 0, 1080, 1920); }
  };
});
