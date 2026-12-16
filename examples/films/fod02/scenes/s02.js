//! canvas=gl,ui bg=#05060f
/* s02 · 2.02–3.80 · "Verma Dhaba ke kitchen mein jaake dekho."
   STYLE: NIGHT NEON → FIRE. One unbroken drone shot: highway puddle → neon → through the bead curtain → the kitchen.
   · 0.04 VERMA buzzes on, tube by tube, then 0.24 DHABA; the wet road mirrors it
   · 0.40 the camera drops its nose and charges the door
   · 0.66 (kitchen) it bursts through the bead curtain; two hundred beads swing and fly past the lens
   · 1.02 (jaake dekho) a kadhai catches fire: the flame climbs over the lens */
G3.scene('s02', 1.78, ({ el, c }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 50, exposure: 1.05, bloom: 0.8, th: 1.0, vig: 0.5, grain: 0.04, ca: 0.0014, fog: [0x070a1c, 0.016], bg: 0x05071a });
  const S = st.scene, ui = c('ui'), r = R(4);
  F2.light(S, 'moon', { i: 0.8, key: 0x9db8ff, keyI: 0.7, keyP: [-6, 12, 10], sh: 14, hemi: 0.12 });

  // ------------------------------------------------------------ the sky and the road
  const sky = F2.backdrop(st, 'plate_night', { blur: 3, dim: 0.5, z: -90, k: 1.1 });
  const road = T3.plane(40, 60, T3.pbr(0x15171f, { r: 0.22, m: 0.1, cc: 1, ccr: 0.12, env: 1.5, bump: T3.noiseTex(6, 0.9, [12, 18]), bs: 0.5 }));
  road.rotation.x = -PI / 2;
  road.receiveShadow = true;
  T3.at(road, 0, 0, 10);
  S.add(road);
  // ------------------------------------------------------------ the dhaba front, modelled
  const wall = T3.pbr(0x7d4a2c, { r: 0.95, bump: T3.noiseTex(19, 0.7, [5, 4]), bs: 1.4, env: 0.5 }), dark = T3.pbr(0x1c120c, { r: 0.9 }), tin = F2.steel({ hex: 0x8a8f98, r: 0.5 });
  const dh = new THREE.Group();
  S.add(dh);
  dh.add(T3.at(T3.box(5, 6.4, 0.5, 0.05, wall), -4.1, 3.2, 0), T3.at(T3.box(5, 6.4, 0.5, 0.05, wall), 4.1, 3.2, 0), T3.at(T3.box(13, 2.2, 0.5, 0.05, wall), 0, 6.0, 0));
  [-1.62, 1.62].forEach((x) => dh.add(T3.at(T3.box(0.22, 4.9, 0.7, 0.04, F2.wood({})), x, 2.45, 0.05)));
  dh.add(T3.at(T3.box(3.5, 0.25, 0.7, 0.04, F2.wood({})), 0, 4.98, 0.05));
  for (let i = 0; i < 34; i++) { const q = T3.cyl(0.2, 0.2, 3.4, tin, 10); q.rotation.x = PI / 2 - 0.36; T3.at(q, -6.4 + i * 0.39, 5.35, 1.4); q.scale.x = 0.9; dh.add(q); }
  // benches, matkas, a string of bulbs
  [-4.4, 4.4].forEach((x) => { dh.add(T3.at(T3.box(3, 0.16, 0.9, 0.04, F2.wood({})), x, 1.0, 2.4)); [-1.3, 1.3].forEach((d) => dh.add(T3.at(T3.box(0.14, 1, 0.7, 0.03, dark), x + d, 0.5, 2.4))); });
  const bulbs = F2.inst(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), 26, { shadow: false });
  dh.add(bulbs);
  const halo = F2.puffs(26), rain = F2.inst(new THREE.BoxGeometry(0.012, 0.9, 0.012), new THREE.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.32 }), 170, { shadow: false });
  S.add(halo, rain);
  const drops = Array.from({ length: 170 }, () => [(r() - 0.5) * 18, r() * 12, r() * 18, 0.7 + r() * 0.6]);
  // neon sign, mirrored in the puddles by a second, broken copy
  const sg = F2.neon('VERMA DHABA', { col: '#ff3d1f', W: 6.6, k: 2.6 }), mir = F2.neon('VERMA DHABA', { col: '#ff3d1f', W: 6.6, k: 0.75 }), arrow = F2.neon('➜  24x7', { col: '#18d8ff', W: 4.6, k: 1.8, size: 190 });
  T3.at(sg, 0, 6.9, 2.3);
  T3.at(mir, 0, 0.03, 9.2);
  mir.rotation.x = -PI / 2;
  mir.scale.y = -2.6;
  T3.at(arrow, 0, 5.1, 3.25);
  S.add(sg, mir, arrow);
  const nl = F2.point(S, 0xff4a22, 0, 22, 0, 6.2, 4.6), door = F2.point(S, 0xff9a3c, 70, 16, 0, 2.6, -1.6);

  // ------------------------------------------------------------ bead curtain: 15 strings × 16 beads, pushed apart by the lens
  const bd = F2.inst(new THREE.SphereGeometry(0.085, 12, 9), T3.pbr(0xffffff, { r: 0.25, cc: 1, env: 1.2 }), 15 * 24), BC = [0xe8452b, 0xffb32e, 0xf7efdc, 0x18a37a, 0xd9336f];
  for (let i = 0; i < 360; i++) bd.col(i, BC[(Math.floor(i / 24) + (i % 24)) % 5]);
  S.add(bd);

  // ------------------------------------------------------------ the kitchen on the other side
  const inn = F2.plate(S, 'plate_kitchen', { z: -15, h: 24, y: 6.2, blur: 4, dim: 1.15 });
  const floor = T3.plane(18, 16, new THREE.MeshPhysicalMaterial({ map: F2.tiles('#b9ad98', '#3a2f28', 8, [2, 2]), roughness: 0.35, clearcoat: 0.6 }));
  floor.rotation.x = -PI / 2;
  T3.at(floor, 0, 0.01, -8.4);
  S.add(floor);
  const stove = T3.grp(T3.at(T3.box(6.2, 2, 2.4, 0.08, F2.steel({ r: 0.36 })), 0, 1, 0), T3.at(T3.box(6.4, 0.16, 2.6, 0.04, F2.castiron()), 0, 2.06, 0));
  T3.at(stove, 0, 0, -8.2);
  const wok = new THREE.Group(), bowl = T3.mesh(new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(Math.sin((i / 14) * 1.45) * 1.25, 1.25 - Math.cos((i / 14) * 1.45) * 1.25)), 44), F2.castiron());
  bowl.material.side = THREE.DoubleSide;
  const oil = T3.cyl(0.9, 0.9, 0.04, T3.pbr(0xb34a08, { r: 0.1, cc: 1, em: 0xff6a10, ei: 0.7 }), 40);
  wok.add(bowl, T3.at(oil, 0, 0.4, 0));
  [-1, 1].forEach((s) => { const h = T3.mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 24), F2.castiron()); h.rotation.x = PI / 2 - 0.2; wok.add(T3.at(h, s * 1.36, 1.08, 0)); });
  T3.at(wok, 0, 2.2, -8);
  S.add(stove, wok);
  const fl = [F2.fire(4.6, 7, { seed: 2, hot: 0.95 }), F2.fire(3.6, 5.6, { seed: 7, hot: 0.85 }), F2.fire(7.4, 9, { seed: 11, hot: 0.6 })];
  T3.at(fl[0], 0, 5.4, -7.8);
  T3.at(fl[1], 0.4, 4.8, -7.1);
  T3.at(fl[2], 0, 6.2, -6.4);
  S.add(...fl);
  const gas = Array.from({ length: 12 }, (_, i) => { const f = F2.fire(0.5, 0.9, { seed: i + 20, hot: 1.6, col: [0.1, 0.35, 1] }), a = (i / 12) * 6.283; T3.at(f, Math.cos(a) * 0.95, 2.35, -8 + Math.sin(a) * 0.95); S.add(f); return f; });
  const chunks = Array.from({ length: 12 }, (_, i) => { const q = T3.box(0.34, 0.34, 0.34, 0.06, FC.paneerMat()); S.add(q); return { q, a: r() * 6.28, v: 2.5 + r() * 3.4, k: 0.3 + r() * 0.9, s: r() * 9 }; });
  const em = F2.embers(90, { box: [8, 10, 6], size: 0.1, up: 2.6 }), bu = F2.burst(120, { sp: 12, size: 0.12, life: 0.7, cone: [0.3, 1.4] });
  S.add(em, bu);
  const kl = F2.point(S, 0xff7a22, 30, 26, 0, 4.4, -6.6);

  const CAM = [
    { t: 0, p: [-1.6, 0.55, 17], l: [0, 5.6, 0], fov: 56, roll: -0.08 },
    { t: 0.4, p: [-0.5, 1.5, 12.2], l: [0, 5.1, 0], fov: 52, roll: -0.02, ease: 'power2.out' },
    { t: 0.74, p: [0, 2.7, 1.4], l: [0, 2.8, -8], fov: 66, roll: 0.06, ease: 'power3.in' },
    { t: 1.02, p: [0.2, 3.7, -3.1], l: [0, 3.0, -8], fov: 58, roll: -0.04, ease: 'power3.out' },
    { t: 1.3, p: [0.5, 5.2, -1.4], l: [0, 4.4, -8], fov: 66, roll: 0.04, ease: 'power2.out' },
    { t: 1.78, p: [-0.3, 5.6, -2.4], l: [0, 4.6, -8], fov: 60, roll: 0, ease: 'power1.inOut' },
  ];
  return (lt) => {
    T3.cam(st.cam, CAM, lt, F2.shakes(lt, [[0.04, 0.05, 0.2], [0.24, 0.07, 0.2], [0.72, 0.3, 0.4], [1.04, 0.5, 0.6]]));
    // ---- neon strikes: every tube stutters before it holds
    const on = [...'VERMA DHABA'].map((_, i) => { const t = lt - (i < 5 ? 0 : 0.2) - (i % 6) * 0.022; return t < 0 ? 0.04 : t < 0.12 ? (Math.floor(t * 60) % 2 ? 1 : 0.15) : 1 - (i === 8 && Math.floor(lt * 22) % 5 === 0 ? 0.6 : 0); });
    sg.on(on);
    mir.on(on);
    arrow.on([...'➜  24x7'].map((_, i) => (lt > 0.3 ? (Math.floor(lt * 14 + i) % 6 ? 1 : 0.3) : 0)));
    nl.intensity = 90 * (on.reduce((a, b) => a + b, 0) / 11);
    for (let i = 0; i < 26; i++) { const x = -6.2 + i * 0.5, y = 4.55 - Math.sin(((i % 6.5) / 6.5) * PI) * 0.4, k = 0.6 + 0.4 * Math.sin(lt * 20 + i * 2.1); bulbs.put(i, x, y, 2.9, 0, 0, 0, 1); bulbs.col(i, 0xffd48a, 1.5 + k); halo.face(st.cam, i, x, y, 2.95, 0.9, 0xffa040, 0.34 * k); }
    bulbs.done();
    halo.done();
    drops.forEach(([x, y, z, v], i) => { rain.put(i, x, 12 - ((12 - y + lt * 17 * v) % 12), z + 1.2, 0, 0, 0.05); });
    rain.done();
    // ---- beads
    const push = K(lt, 0.58, 0.76, 'power2.out'), back = lt > 0.8 ? Math.exp(-(lt - 0.8) * 3) * Math.cos((lt - 0.8) * 11) : 1;
    for (let s = 0; s < 15; s++) { const x0 = -1.42 + s * 0.203, side = Math.sign(x0) || 1, w = (1 - Math.abs(x0) / 1.9) * push * back; for (let j = 0; j < 24; j++) { const v = j / 23, sw = Math.sin(lt * 5 + s) * 0.03 * v; bd.put(s * 24 + j, x0 + side * w * v * 1.35 + sw, 4.8 - j * 0.196 + w * v * v * 1.2, 0.1 - w * v * 2.4, 0, 0, 0, 1); } }
    bd.done();
    // ---- the kadhai answers "dekho"
    const boom = K(lt, 1.0, 1.16, 'back.out(1.6)'), hold = boom * (1 - K(lt, 1.5, 1.78) * 0.25);
    fl[0].set(lt * 1.2, 0.35 + hold * 0.4);
    fl[1].set(lt * 1.4 + 4, 0.3 + hold * 0.25);
    fl[2].set(lt * 1.1 + 9, hold * 0.45);
    fl[0].scale.set(0.5 + hold * 0.4, 0.3 + hold * 0.8, 1);
    fl[1].scale.set(0.5 + hold * 0.6, 0.35 + hold * 0.9, 1);
    fl[2].scale.set(0.3 + hold * 0.9, 0.2 + hold * 1.1, 1);
    // every flame stands on the rim of the pan, never in front of it
    fl.forEach((f, i) => { f.position.y = 3.0 + ([7, 5.6, 9][i] * f.scale.y) / 2; });
    gas.forEach((g, i) => { g.lookAt(st.cam.position.x, 2.35, st.cam.position.z); g.set(lt * 2 + i, 1); });
    wok.rotation.z = Math.sin(lt * 18) * 0.04 * (lt > 0.9 ? 1 : 0);
    wok.position.y = 2.2 + Math.max(0, Math.sin(K(lt, 0.94, 1.2) * PI)) * 0.5;
    chunks.forEach(({ q, a, v, k, s }) => { const t = Math.max(0, lt - 1.0); T3.at(q, Math.cos(a) * k * (0.5 + t * 2), 2.9 + v * t * 1.9 - 7.5 * t * t, -8 + Math.sin(a) * k * (0.5 + t * 2)); q.rotation.set(t * 7 + s, t * 5, s); });
    kl.intensity = 40 + hold * 120 * (0.85 + 0.15 * Math.sin(lt * 47));
    inn.dim(0.8 + hold * 0.15);
    sky.fit(0, 4, 0.5 * (1 - K(lt, 0.6, 0.75)) + 0.02);
    em.draw(st.cam, lt, { y: 5, z: -6, k: 1 + hold * 4 });
    bu.draw(st.cam, lt - 1.02, { y: 3, z: -7.6, pow: 5 });
    st.render(lt, { flash: lt > 1.02 && lt < 1.06 ? 0.2 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
    const sp = K(lt, 0.4, 0.7) * (1 - K(lt, 0.76, 0.9));
    if (sp > 0) D2.speed(ui, 540, 900, lt, { col: 'rgba(255,190,130,.75)', r0: lerp(1000, 420, sp), r1: 1500, n: 60, w: 0.012, a: sp });
  };
});
