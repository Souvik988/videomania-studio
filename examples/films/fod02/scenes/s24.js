//! canvas=gl,ui bg=#8fd3ff
/* s24 · 69.02–73.12 · "Ab Verma ji ko samjhana nahi padta. Wo khud Sharma ji ko bolte hain…"
   STYLE: BLOCKY TOY WORLD, golden hour on the rooftops.
   · 0.00 the same salesman, the same speech, a flip chart; Verma ji, feet up on his terrace, raises one hand   · 1.40 (nahi) the flip chart goes over the edge
   · 2.25 (khud) he walks to the parapet, cups his hands     · 2.64 (Sharma ji) the camera rides the shout across the street, over traffic
   · 3.14 it lands: a speech bubble as big as a shop, with the bolt in it. SHARMA SWEETS lights up like a fairground */
G3.scene('s24', 4.1, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 38, bg: 0x8fd3ff, exposure: 1.04, bloom: 0.16, th: 1.2, vig: 0.18, grain: 0.01, fog: [0xffd9a8, 0.0085] });
  const S = st.scene, ui = c('ui'), r = R(24);
  F2.light(S, 'soft', { i: 0.6, key: 0xffd9a0, keyI: 3.0, keyP: [-12, 14, 12], sh: 20, hemi: 0.5, map: 2048 });
  // sky dome as a card, sun, clouds
  const sky = T3.ctex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f9fee'); g.addColorStop(0.55, '#9fdcff'); g.addColorStop(0.8, '#ffe3b0'); g.addColorStop(1, '#ffc98a'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(150, 80), new THREE.MeshBasicMaterial({ map: sky.tex, fog: false }));
  T3.at(sk, 10, 16, -50);
  S.add(sk);
  const clouds = Array.from({ length: 7 }, (_, i) => { const k = BLK.cloud(1.6 + r() * 1.8); T3.at(k, -16 + i * 8, 15 + r() * 8, -26 - r() * 10); S.add(k); return k; });

  // ------------------------------------------------------------ street, blocks, traffic
  const road = T3.ctex(256, 1024, (x, w, h) => { x.fillStyle = '#4a4e5c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9b8'; for (let i = 0; i < 12; i++) x.fillRect(w / 2 - 6, i * 88 + 12, 12, 50); }, { repeat: [1, 2] });
  const gr = T3.plane(120, 90, T3.pbr(0x9ed36a, { r: 1, env: 0.4 })), rd = T3.plane(8, 90, T3.pbr(0xffffff, { map: road.tex, r: 0.9 }));
  gr.rotation.x = rd.rotation.x = -PI / 2;
  gr.receiveShadow = rd.receiveShadow = true;
  T3.at(gr, 8, 0, 0);
  T3.at(rd, 8.5, 0.02, 0);
  S.add(gr, rd);
  const cols = [0xf7b267, 0xf4845f, 0xa8dadc, 0xf6d6ad, 0xbde0a8, 0xe9c46a];
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, w = 4 + r() * 3, h = 4 + r() * 7, z = -8 - Math.floor(i / 4) * 6.2, x = 8.5 + s * (8 + (i % 4 > 1 ? 8 : 0) + r() * 1.5), b = T3.box(w, h, 4.6, 0.12, T3.pbr(cols[i % 6], { r: 0.95, env: 0.4 })); T3.at(b, x, h / 2, z); S.add(b); for (let a = 0; a < 2; a++) for (let q = 0; q < Math.floor(h / 2) - 1; q++) { const wd = T3.box(0.9, 1, 0.1, 0.03, T3.pbr(0x6fc3e8, { r: 0.12, cc: 1, em: 0xffd58a, ei: r() > 0.5 ? 0.5 : 0 })); T3.at(wd, x + (a - 0.5) * w * 0.48, 1.6 + q * 2, z + 2.32); S.add(wd); } if (r() > 0.5) { const tk = T3.cyl(0.7, 0.7, 1.3, T3.pbr(0x22252e, { r: 0.6 }), 22); T3.at(tk, x, h + 0.65, z); S.add(tk); } }
  [[1.5, 6], [15.5, 7], [1.6, -5.5], [15.6, -5.2]].forEach(([x, z]) => { const t = BLK.tree(1.5); T3.at(t, x + (x < 8 ? 2.2 : -2.2), 0, z); S.add(t); });
  const cars = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(), m = T3.pbr([0xffc42e, 0xe0303a, 0x2f7de0, 0x18a37a][i], { r: 0.25, cc: 1 }); g.add(T3.at(T3.box(1.9, 0.8, 3.6, 0.2, m), 0, 0.85, 0), T3.at(T3.box(1.6, 0.8, 1.9, 0.2, T3.pbr(0x9fdcff, { r: 0.1, cc: 1 })), 0, 1.5, -0.1), T3.at(T3.box(1.64, 0.14, 1.9, 0.05, m), 0, 1.92, -0.1)); [[-0.9, 1.1], [0.9, 1.1], [-0.9, -1.1], [0.9, -1.1]].forEach(([x, z]) => { const w = T3.cyl(0.42, 0.42, 0.3, T3.pbr(0x1a1b20, { r: 0.8 }), 20); w.rotation.z = PI / 2; g.add(T3.at(w, x, 0.42, z)); }); S.add(g); return g; });

  // ------------------------------------------------------------ the two roofs
  const A = FC.dhaba({ sign: 'VERMA DHABA', w: 7.6, h: 5, d: 6 }), B = FC.dhaba({ sign: 'SHARMA SWEETS', w: 7.6, h: 5, d: 6, wall: 0xf4b7c0, a: 0x8b4fd8, signBg: '#5a2bb0' });
  T3.at(A, 0, 0, 0);
  T3.at(B, 17, 0, 0);
  S.add(A, B);
  const RY = A.roofY;
  // terrace life: charpai, washing line, water tank, dish
  const ch = T3.grp(T3.at(T3.box(3.4, 0.16, 1.5, 0.05, T3.pbr(0xf0d9a8, { r: 0.95, map: F2.tiles('#f3e3bd', '#d9b87a', 10, [2, 1]) })), 0, 0.85, 0));
  [[-1.6, -0.65], [1.6, -0.65], [-1.6, 0.65], [1.6, 0.65]].forEach(([x, z]) => ch.add(T3.at(T3.box(0.18, 1.05, 0.18, 0.05, F2.wood({})), x, 0.5, z)));
  T3.at(ch, -1.5, RY, -0.3);
  const tank = T3.at(T3.cyl(0.95, 0.95, 1.8, T3.pbr(0x22252e, { r: 0.5 }), 30), 2.7, RY + 0.9, -2);
  S.add(ch, tank);
  const cloth = Array.from({ length: 5 }, (_, i) => { const m = T3.sheet(1.0, 1.3, 4, 8, T3.pbr([0xe0303a, 0xffffff, 0x2f7de0, 0xffc42e, 0x18a37a][i], { r: 0.95, ds: 1 })); T3.at(m, 13.8 + i * 1.5, RY + 2.4, -2.2); m.castShadow = true; S.add(m); return m; });
  const ln = T3.cyl(0.02, 0.02, 8, T3.pbr(0xffffff), 6);
  ln.rotation.z = PI / 2;
  S.add(T3.at(ln, 17, RY + 3.06, -2.2));

  // ------------------------------------------------------------ people
  const mk = (o, s = 0.78) => { const a = BLK.avatar(o); a.g.scale.setScalar(s); S.add(a.g); return a; };
  const V = mk({ shirt: 0xf2b022, pant: 0xf4efe2, skin: 0xb9774a, hair: 0x4a4340, face: 'mou', kurta: true }), SH = mk({ shirt: 0xf4b7c0, pant: 0xffffff, skin: 0xc98a5e, hair: 0x2b2320, face: 'flat', kurta: true }), SM = mk({ shirt: 0x2848b0, pant: 0x1d2f80, skin: 0xe8b48c, hair: 0x21103a, hairKind: 'spike', face: 'shout' });
  V.torso.add(T3.at(T3.box(0.6, 2.2, 0.16, 0.05, T3.pbr(0xffffff, { map: F2.tiles('#ffffff', '#d8313a', 6, [1, 3]), r: 0.9 })), 0.72, 0.16, 0.5));
  SM.torso.add(T3.at(T3.box(0.36, 1.2, 0.08, 0.03, T3.pbr(0xffd23f, { r: 0.4 })), 0, 0.2, 0.54));
  // flip chart
  const fc = new THREE.Group(), ft = T3.ctex(512, 660, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); F2.txt(x, 'MERE APP', w / 2, 110, 92, { col: '#2848b0', maxW: 460 }); F2.txt(x, 'PE AA JAO', w / 2, 210, 92, { col: '#2848b0', maxW: 460 }); x.strokeStyle = '#e0303a'; x.lineWidth = 18; x.beginPath(); x.moveTo(50, 590); x.lineTo(170, 470); x.lineTo(270, 520); x.lineTo(450, 320); x.stroke(); x.beginPath(); x.moveTo(380, 320); x.lineTo(455, 314); x.lineTo(452, 392); x.stroke(); });
  fc.add(T3.at(T3.box(2.3, 2.9, 0.1, 0.04, T3.pbr(0x8a4a22, { r: 0.7 })), 0, 2.7, 0), T3.at(T3.plane(2.1, 2.7, T3.flat(0xffffff, { map: ft.tex, tm: false })), 0, 2.7, 0.06));
  [-0.8, 0.8].forEach((x) => { const l = T3.box(0.12, 3.2, 0.12, 0.03, F2.wood({})); l.rotation.z = -x * 0.14; fc.add(T3.at(l, x * 1.2, 1.5, -0.1)); });
  S.add(fc);

  // ------------------------------------------------------------ THE SHOUT: rings of sound, then a 3D bubble with the bolt
  const wav = F2.inst(new THREE.TorusGeometry(1, 0.07, 10, 44), T3.glow(0xffffff, 1.2), 12, { shadow: false });
  S.add(wav);
  const bub = new THREE.Group(), bmat = T3.pbr(0xffffff, { r: 0.25, cc: 0.8 });
  bub.add(T3.box(5.6, 3.3, 0.9, 0.5, bmat));
  const tail = T3.mesh(new THREE.ConeGeometry(0.55, 1.4, 4), bmat);
  tail.rotation.set(0, 0.78, 2.5);
  bub.add(T3.at(tail, -2.1, -1.9, 0));
  const bx = T3.ctex(1120, 640, (x, w, h) => { F2.bolt(x, 190, h / 2, 6.4, '#ff6a1a'); F2.txt(x, 'SYSTEM', 690, 220, 190, { col: '#1b1640', maxW: 640 }); F2.txt(x, 'LE LO!', 690, 430, 220, { col: '#e0303a', maxW: 640 }); });
  bub.add(T3.at(T3.plane(5.3, 3.03, T3.flat(0xffffff, { map: bx.tex, tr: true, tm: false })), 0, 0, 0.46));
  S.add(bub);
  const conf = F2.inst(new THREE.BoxGeometry(0.24, 0.24, 0.24), T3.pbr(0xffffff, { r: 0.4 }), 150), ck = Array.from({ length: 150 }, (_, i) => { conf.col(i, [0xe0303a, 0xffc42e, 0x2f7de0, 0x18a37a, 0xffffff][i % 5]); return [r() * 6.28, r(), r(), r() * 12]; }), bulb = F2.inst(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40, { shadow: false });
  S.add(conf, bulb);

  const THR = T.nahi, GO = T.khud, SHT = T.sharma - 0.08, LAND = T.ji2 + 0.1;
  return (lt) => {
    const t = lt;
    cars.forEach((g, i) => { const d = i % 2 ? 1 : -1, z = ((t * 9 + i * 17) % 60) - 30; T3.at(g, 8.5 + d * 2, 0, d * z); g.rotation.y = d > 0 ? 0 : PI; });
    clouds.forEach((k, i) => { k.position.x += 0; k.rotation.z = Math.sin(t + i) * 0.03; });
    cloth.forEach((m, i) => { const p = m.geometry.attributes.position, b = m.base || null; for (let q = 0; q < p.count; q++) { const y = p.getY(q); p.setZ(q, Math.sin(t * 6 + i + y * 3) * 0.16 * (0.65 - y)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
    // ---- the salesman performs, then loses his chart
    const ex = K(t, THR, THR + 0.5, 'power1.in'), sc = t > THR;
    T3.at(SM.g, 1.55 + ex * 0.4, RY + Math.abs(Math.sin(t * 12)) * (sc ? 0.5 : 0.18), -0.2);
    SM.g.rotation.y = -0.9 + (sc ? 0.9 + Math.sin(t * 20) * 0.2 : Math.sin(t * 6) * 0.1);
    SM.armL.rotation.set(sc ? -3 + Math.sin(t * 30) * 0.3 : -1.7 + Math.sin(t * 13) * 0.6, 0, sc ? 0.2 : -0.2);
    SM.armR.rotation.set(sc ? -3 - Math.sin(t * 30) * 0.3 : -0.9 - Math.sin(t * 11) * 0.7, 0, sc ? -0.2 : 0);
    SM.face(sc ? 'shock' : Math.floor(t * 9) % 2 ? 'shout' : 'grin');
    T3.at(fc, 3.0 + ex * 1.2, RY + (sc ? (t - THR) * 4 - 10 * (t - THR) ** 2 : 0) + F2.ring(t, 0.1, 0.05, 30, 6), -1.6 + ex * 5.4);
    fc.rotation.set(ex * 1.4, -0.5, ex * -2.4);
    // ---- Verma ji: feet up → one hand → walks to the edge → shout
    const rise = K(t, T.padta, T.padta + 0.26, 'back.out(1.6)'), walk = K(t, T.padta + 0.16, SHT - 0.2, 'power1.inOut'), sh = K(t, SHT - 0.16, SHT, 'back.out(2)'), stop = K(t, T.samjhana, T.samjhana + 0.14, 'back.out(2.4)') * (1 - rise);
    const vx = lerp(-1.5, 3.1, walk), vy = RY + lerp(0.1, 0, rise);
    T3.at(V.g, vx, vy + Math.abs(Math.sin(walk * PI * 5)) * 0.2 * (walk > 0 && walk < 1 ? 1 : 0), lerp(-0.3, 1.9, walk));
    V.g.rotation.set(0, lerp(0.35, 1.25, rise), 0);
    const ph = Math.sin(walk * PI * 5) * 0.7 * (walk > 0 && walk < 1 ? 1 : 0);
    V.legL.rotation.x = lerp(-1.5, ph, rise);
    V.legR.rotation.x = lerp(-1.35 + Math.sin(t * 8) * 0.1, -ph, rise);
    V.torso.rotation.x = 0;
    V.armL.rotation.set(lerp(-0.5, -ph, rise) - sh * 2.2, 0, sh * 0.75);
    V.armR.rotation.set(lerp(-0.5, ph, rise) - stop * 1.6 - sh * 2.2, 0, sh * -0.75);
    V.head.rotation.set(-sh * 0.2, (1 - rise) * stop * 0.3, 0);
    V.face(sh > 0.5 ? 'mouS' : 'mou');
    // ---- Sharma ji
    const got = K(t, LAND, LAND + 0.1), hop = t > LAND ? Math.abs(Math.sin((t - LAND) * 12)) * 0.7 * Math.exp(-(t - LAND) * 0.8) : 0;
    T3.at(SH.g, 15.2, RY + hop, 1.6);
    SH.g.rotation.y = lerp(0.5, -0.55, K(t, SHT + 0.1, SHT + 0.3));
    SH.armL.rotation.x = -got * 2.8;
    SH.armR.rotation.x = -got * 2.8;
    SH.armL.rotation.z = got * -0.3;
    SH.armR.rotation.z = got * 0.3;
    SH.face(got > 0 ? 'grin' : t > SHT + 0.12 ? 'shock' : 'flat');
    // ---- rings and bubble on a real arc
    for (let i = 0; i < 12; i++) { const q = (t - SHT - i * 0.05) / 0.55; if (q <= 0 || q >= 1) { wav.hide(i); continue; } wav.put(i, lerp(4.4, 14.8, q), RY + 4.1 + Math.sin(q * PI) * 2.2, 1.9, 0, PI / 2 - (0.5 - q) * 0.9, 0, 0.35 + q * 1.3); }
    wav.done();
    const bq = K(t, SHT + 0.02, LAND, 'power1.in'), bj = F2.ring(t, LAND, 0.16, 24, 6);
    bub.visible = t > SHT + 0.02;
    T3.at(bub, lerp(5, 17.2, bq), RY + lerp(4.4, 6.5, bq) + Math.sin(bq * PI) * 3.0 + bj * 2, lerp(1.9, 2.8, bq));
    bub.rotation.set(0, (1 - bq) * -1.2, (1 - bq) * 1.5 + bj * 0.4);
    bub.scale.set(lerp(0.15, 1.06, bq) * (1 + bj), lerp(0.15, 1.06, bq) * (1 - bj), lerp(0.15, 1, bq));
    const cb = t - LAND;
    ck.forEach(([a, b, d, s], i) => { if (cb <= 0) { conf.hide(i); return; } const e = 1 - Math.exp(-cb * 3); conf.put(i, 17 + Math.cos(a) * e * (2 + b * 6), RY + 5 + (2 + d * 7) * e - 5.5 * cb * cb, 2.5 + Math.sin(a) * e * 4, cb * s, cb * s * 0.7, 0, 0.6 + b); });
    conf.done();
    for (let i = 0; i < 40; i++) { const on = t > LAND && (i + Math.floor(t * 12)) % 3 < 2, a = i < 20 ? [13.4 + i * 0.38, 5.55] : [13.4 + (i - 20) * 0.38, 3.25]; bulb.put(i, a[0], a[1], 3.35, 0, 0, 0, 1); bulb.col(i, on ? 0xffe27a : 0x5a4a6a, on ? 1.8 : 0.7); }
    bulb.done();
    T3.cam(st.cam, [
      { t: 0, p: [-3.4, RY + 4.0, 15.0], l: [0.25, RY + 2.1, 0], fov: 38, roll: 0.06 },
      { t: 0.5, p: [-1.6, RY + 3.2, 16.0], l: [0.3, RY + 2.1, 0], fov: 37, roll: 0, ease: 'power2.out' },
      { t: 1.3, p: [-2.4, RY + 2.8, 13.4], l: [-0.1, RY + 2.1, 0], fov: 37, roll: -0.02, ease: 'power1.inOut' },
      { t: GO, p: [-0.4, RY + 3.0, 13.4], l: [1.6, RY + 2.3, 0.6], fov: 38, roll: 0.02, ease: 'power1.inOut' },
      { t: SHT, p: [0.4, RY + 3.6, 9.6], l: [3.9, RY + 3.2, 1.4], fov: 38, roll: 0, ease: 'power2.inOut' },
      { t: LAND, p: [13.8, RY + 4.8, 20.4], l: [16.4, RY + 3.4, 1.4], fov: 40, roll: -0.07, ease: 'power2.inOut' },
      { t: 4.1, p: [17.4, RY + 2.2, 22.0], l: [17, RY + 3.1, 1.4], fov: 40, roll: 0.01, ease: 'power2.out' },
    ], lt, F2.shakes(lt, [[SHT, 0.14, 0.4], [LAND, 0.36, 0.4]]));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
    if (t > SHT && t < LAND) D2.speed(ui, 540, 900, t, { col: 'rgba(255,255,255,.8)', r0: 640, r1: 1500, n: 46, w: 0.012, a: Math.sin(clamp((t - SHT) / (LAND - SHT)) * PI) });
    if (t > SHT - 0.02 && t < SHT + 0.5) F2.title(ui, t, 'SHARMA JIII!', { y: 330, size: 190, t0: SHT, k: 'stretch', line: '#1b1640', lw: 34, col: '#ffd23f', rot: -0.05 });
  };
});
