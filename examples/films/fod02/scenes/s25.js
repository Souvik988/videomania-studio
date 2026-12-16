//! canvas=gl,ui bg=#0a0504
/* s25 · 73.12–75.16 · "Ye poora system… hum banate hain."
   STYLE: THE FORGE. Photoreal iron, white heat, one hammer.
   · 0.26 (poora) first blow: a red ingot      · 0.58 (system) second: corners appear     · 1.02 (hum) third: it IS the bolt
   · 1.32 (banate) water: it screams, steam takes the lens        · 1.55 out of the steam, polished, the Shotlin bolt rises and turns, SHOTLIN under it */
G3.scene('s25', 2.04, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 34, bg: 0x080403, exposure: 1.1, bloom: 0.6, th: 0.95, vig: 0.55, grain: 0.035, ca: 0.0014 });
  const S = st.scene, ui = c('ui'), r = R(25);
  F2.light(S, 'forge', { i: 0.7, key: 0x9fb8ff, keyI: 0.8, keyP: [5, 8, 4], sh: 7, hemi: 0.1, map: 1536 });
  const heat = F2.point(S, 0xff6a1a, 60, 16, 0, 2.4, 1.4), rim = F2.point(S, 0xff8a3a, 40, 18, -5, 3, -3), white = F2.point(S, 0xfff2dc, 0, 16, 2.5, 5, 6);
  // ------------------------------------------------------------ workshop: brick, hood, fire, tools
  const brick = T3.ctex(1024, 1024, (x) => { x.fillStyle = '#1d100b'; x.fillRect(0, 0, 1024, 1024); const q = R(5); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = 40 + q() * 46; x.fillStyle = `rgb(${v + 34},${v * 0.62},${v * 0.42})`; x.fillRect(i * 128 + (j % 2) * 64 + 4, j * 64 + 4, 120, 56); } });
  const wl = T3.plane(26, 18, T3.pbr(0xffffff, { map: brick.tex, r: 0.95, bump: brick.tex, bs: 4 }));
  T3.at(wl, 0, 5, -6);
  wl.receiveShadow = true;
  S.add(wl);
  const fires = [0, 1, 2].map((i) => { const f = F2.fire(6, 6, { seed: i * 3 + 2, hot: 1.0 }); T3.at(f, -2.6 + i * 2.4, 2.6, -5 + i * 0.3); S.add(f); return f; });
  // anvil
  const iron = T3.pbr(0x3b3e44, { m: 0.95, r: 0.42, bump: T3.noiseTex(14, 0.7, [4, 4]), bs: 1.6, env: 1.1 }), anv = new THREE.Group();
  const face = T3.box(4.4, 0.5, 1.7, 0.06, iron), horn = T3.mesh(new THREE.ConeGeometry(0.72, 2.2, 34), iron);
  horn.rotation.z = -PI / 2;
  horn.scale.z = 1.05;
  const waist = T3.mesh(new THREE.CylinderGeometry(0.95, 1.5, 1.6, 4, 6), iron);
  waist.rotation.y = PI / 4;
  anv.add(face, T3.at(horn, 3.2, -0.12, 0), T3.at(waist, 0, -1.0, 0), T3.at(T3.box(3.6, 0.6, 2.4, 0.1, iron), 0, -2.0, 0));
  S.add(anv);
  S.add(T3.at(T3.cyl(2.2, 2.3, 2, F2.wood({ a: '#4a2a14', b: '#1f1008', seed: 8 }), 40), 0, -3.3, 0));

  // ------------------------------------------------------------ the metal: a bar whose outline is hammered into the bolt
  const BP = [[178, 8], [6, 212], [38, 193], [132, 212], [78, 235], [46, 392], [207, 180], [175, 188], [85, 172], [138, 160]].map(([x, y]) => [(x - 106) / 100, (200 - y) / 100]);
  // resample the bolt's outline by arc length, and an ingot outline with the same number of points and matching angle order
  const N = 120, sam = (P) => { const L = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const tot = L[P.length]; return Array.from({ length: N }, (_, k) => { const d = (k / N) * tot; let i = 0; while (L[i + 1] < d) i++; const a = P[i], b = P[(i + 1) % P.length], u = (d - L[i]) / (L[i + 1] - L[i] || 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }); };
  const bo = sam(BP), ing = bo.map((_, k) => { const a = Math.atan2(0, 1) + PI * 0.42 + (k / N) * 2 * PI, cs = Math.cos(a), sn = Math.sin(a), m = Math.max(Math.abs(cs) / 0.62, Math.abs(sn) / 1.25); return [cs / m, sn / m]; });
  const D = 0.42, geo = new THREE.BufferGeometry(), tri = THREE.ShapeUtils.triangulateShape(bo.map((p) => new THREE.Vector2(...p)), []), nT = tri.length * 2 + N * 2, pos = new Float32Array(nT * 9);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xff6a1a, metalness: 0.85, roughness: 0.4, emissive: 0xff3a08, emissiveIntensity: 1, side: THREE.DoubleSide, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.5 }), bolt = T3.mesh(geo, metal);
  bolt.frustumCulled = false;
  const shapeIt = (k, j) => { const P = bo.map((b, i) => [lerp(ing[i][0], b[0], k) + Math.sin(i * 1.7) * j, lerp(ing[i][1], b[1], k) + Math.cos(i * 2.3) * j]); let o = 0; const put = (p, z) => { pos[o++] = p[0]; pos[o++] = p[1]; pos[o++] = z; }; tri.forEach(([a, b, d]) => { put(P[a], D / 2); put(P[b], D / 2); put(P[d], D / 2); put(P[b], -D / 2); put(P[a], -D / 2); put(P[d], -D / 2); }); for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; put(a, D / 2); put(a, -D / 2); put(b, D / 2); put(b, D / 2); put(a, -D / 2); put(b, -D / 2); } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  const piece = T3.grp(bolt);
  S.add(piece);
  // ------------------------------------------------------------ hammer
  const ham = new THREE.Group(), hd = F2.steel({ hex: 0x8d949e, r: 0.35 });
  ham.add(T3.at(T3.box(1.0, 1.5, 1.0, 0.12, hd), 0, 0.75, 0), T3.at(T3.cyl(0.16, 0.13, 6, F2.wood({}), 20), 0, 0.85, 3.2));
  ham.children[1].rotation.x = PI / 2;
  S.add(ham);
  const HIT = [T.poora, T.system, T.hum], sp = HIT.map((_, i) => { const b = F2.burst(230, { seed: i + 20, sp: 17, g: 13, size: 0.085, life: 0.8, cone: [-0.05, 0.95], col: [0xffe2a0, 0xff9a30, 0xffffff] }); S.add(b); return b; });
  const em = F2.embers(90, { box: [9, 10, 6], size: 0.06, up: 2.4 }), stm = F2.puffs(46, { kind: 'smoke', add: false, op: 0.95 }), sk = Array.from({ length: 46 }, () => [r() * 6.28, r(), r(), r()]), gl = F2.puffs(3), star = F2.puffs(4, { kind: 'star' });
  S.add(em, stm, gl, star);
  const name = T3.text('SHOTLIN', { size: 0.95, depth: 0.28, bevel: 0.035, mat: T3.pbr(0xffffff, { r: 0.2, cc: 1 }), side: T3.pbr(0xff6a1a, { r: 0.3, em: 0xff5a10, ei: 0.5 }), gap: 0.04 });
  S.add(name);

  const Q = T.banate, UP = 1.5;
  return (lt) => {
    // ---- blows
    let h = 9, shape = 0, jit = 0.02, sq = 0;
    HIT.forEach((t, i) => { const dn = K(lt, t - 0.14, t, 'power4.in'), b = lt - t; if (lt > t - 0.26) h = lerp(4.6, 0, dn) + (b > 0 ? E('power2.out')(clamp((b - 0.03) / 0.16)) * 4.6 : 0); if (b > 0) { shape = lerp(shape, [0.35, 0.72, 1][i], E('power3.out')(clamp(b / 0.07))); sq += Math.exp(-b * 18) * 0.5; jit = [0.05, 0.02, 0][i]; } sp[i].draw(st.cam, b, { x: 0, y: 0.45, z: 0.3, pow: 4.2, floor: -3 }); });
    const away = K(lt, T.hum + 0.1, T.hum + 0.3, 'power2.in');
    T3.at(ham, 0.1 + away * 4, 0.72 + h + away * 5, 0.1);
    ham.rotation.set(h * 0.12, 0.35, away * -0.6);
    ham.visible = away < 1;
    shapeIt(shape, jit);
    // ---- heat colour: white → orange → quenched → brand orange, polished
    const last = [...HIT].reverse().find((t) => lt > t), glow = last ? Math.exp(-(lt - last) * 4) : 0, cool = K(lt, Q, Q + 0.2), pol = K(lt, UP, UP + 0.2);
    metal.emissive.setHex(0xff4a0c);
    metal.emissiveIntensity = lerp(1.0 + glow * 1.3 + Math.sin(lt * 30) * 0.06, 0.8, cool);
    metal.color.setHex(0xff6a1a);
    metal.roughness = lerp(0.6, 0.14, pol);
    metal.metalness = lerp(0.7, 0, pol);
    metal.emissive.lerp(new THREE.Color(0xff5a10), pol);
    // ---- lying on the anvil, then standing up
    const up = K(lt, UP - 0.08, UP + 0.26, 'back.out(1.4)');
    T3.at(piece, 0, lerp(0.5 - sq * 0.06, 2.75, up), lerp(0.05, 1.2, up));
    piece.rotation.set(lerp(-PI / 2, -0.04, up), lerp(-2 * PI, -0.22, K(lt, UP - 0.08, 1.9, 'power3.out')), lerp(0.5, 0, up));
    piece.scale.set(1 + sq * 0.1, 1 + sq * 0.1, 1 - sq * 0.6);
    piece.scale.multiplyScalar(lerp(0.95, 1.2, up));
    anv.position.y = -sq * 0.06;
    // ---- light
    heat.intensity = lerp(34 + glow * 60, 14, cool) * (0.92 + 0.08 * Math.sin(lt * 43));
    rim.intensity = 34 + Math.sin(lt * 27) * 8;
    white.intensity = pol * 260;
    fires.forEach((f, i) => f.set(lt + i, 0.34 + glow * 0.16));
    em.draw(st.cam, lt + 2, { y: 2.6, z: 1, k: 3 });
    gl.face(st.cam, 0, 0, 0.7, 0.5, 4.4 + glow * 3, 0xff7a1a, glow * 0.6);
    gl.face(st.cam, 1, 0, 2.8, -1.4, 8, 0xff5a10, pol * 0.75);
    gl.hide(2);
    gl.done();
    // ---- steam
    const q = lt - Q;
    sk.forEach(([a, b, d, e], i) => { if (q <= 0) { stm.hide(i); return; } const g = 1 - Math.exp(-q * 5), al = clamp(1 - (q - 0.08) / 0.26); stm.face(st.cam, i, Math.cos(a) * g * (1 + b * 3), 0.4 + g * (0.6 + d * 5), 1 + Math.sin(a) * g * 3 + e * 2, 1 + g * 4.5, 0xd9d2cc, al * 0.62); });
    stm.done();
    // ---- name
    const n = K(lt, UP + 0.14, UP + 0.34, 'power4.out');
    name.visible = lt > UP + 0.12;
    T3.at(name, 0, 0.2, 2.4);
    name.chars.forEach((ch, i) => { const k = K(lt, UP + 0.12 + i * 0.018, UP + 0.28 + i * 0.018, 'back.out(1.8)'); ch.position.y = (1 - k) * -2.4; ch.rotation.x = (1 - k) * -1.6; });
    name.scale.setScalar(0.67);
    for (let i = 0; i < 4; i++) star.face(st.cam, i, [0.72, -0.9, 0.4, -0.5][i], 2.7 + [1.9, 0.1, -1.5, 1.0][i], 1.7, pol * Math.max(0, Math.sin(lt * 10 + i * 1.7)) * 1.1, 0xfff0d8, 2.4);
    star.done();
    T3.cam(st.cam, [
      { t: 0, p: [4.6, 2.6, 7.4], l: [0, 0.6, 0], fov: 38, roll: 0.06 },
      { t: T.system, p: [2.0, 2.2, 7.0], l: [0, 0.6, 0], fov: 37, roll: -0.02, ease: 'power1.inOut' },
      { t: T.hum, p: [-1.2, 3.4, 5.8], l: [0, 0.5, 0], fov: 38, roll: 0.03, ease: 'power1.inOut' },
      { t: Q + 0.1, p: [-0.4, 5.2, 4.8], l: [0, 0.5, 0.2], fov: 38, roll: 0, ease: 'power2.out' },
      { t: UP + 0.14, p: [0.3, 2.2, 16.6], l: [0, 2.0, 1], fov: 35, roll: 0, ease: 'power3.inOut' },
      { t: 2.04, p: [-0.2, 2.1, 15.2], l: [0, 2.0, 1], fov: 35, roll: 0, ease: 'power1.out' },
    ], lt, F2.shakes(lt, HIT.map((t, i) => [t, 0.26 + i * 0.1, 0.28])));
    const fl = HIT.some((t) => lt > t && lt < t + 0.034);
    st.render(lt, { flash: fl ? 0.26 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
  };
});
