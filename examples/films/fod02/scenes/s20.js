//! canvas=gl,ui bg=#f2efe8
/* s20 · 52.56–56.60 · "Online order bhi wahi kitchen screen pe aata hai. Koi alag tablet nahi."
   STYLE: MARBLE RUN, one continuous shot, every ball is simulated along its own chute.
   · 0.00 we ride behind one orange ball, ONLINE, through its loops      · 1.04 (wahi) the four chutes meet in one brass funnel
   · 1.66 (screen) the ball drops into the top of the kitchen screen and comes out as a ticket; QR, COUNTER, WEBSITE follow
   · 2.20 the whole machine, top to bottom       · 2.82 on the side, a tower of ringing spare tablets
   · 3.20 (tablet) a steel ball on a chain is already on its way     · 3.54 (nahi) gone */
G3.scene('s20', 4.04, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI, V = THREE.Vector3;
  const st = T3.stage(el('gl'), { fov: 36, bg: 0xf0ece3, exposure: 1.0, bloom: 0.14, th: 1.25, vig: 0.2, grain: 0.012, fog: [0xf0ece3, 0.006] });
  const S = st.scene, ui = c('ui'), r = R(20);
  F2.light(S, 'soft', { i: 0.7, key: 0xfff6e6, keyI: 2.4, keyP: [-7, 14, 12], sh: 12, hemi: 0.45, map: 2048 });
  const wall = T3.plane(80, 60, T3.pbr(0xf3eee4, { r: 0.95, env: 0.5 })), floor = T3.plane(80, 40, T3.pbr(0xe6dfd0, { r: 0.5, cc: 0.3, env: 0.6 }));
  T3.at(wall, 0, 10, -3);
  T3.at(floor, 0, -3.3, 0);
  floor.rotation.x = -PI / 2;
  wall.receiveShadow = floor.receiveShadow = true;
  S.add(wall, floor);
  // pegboard holes: a toy maker's wall
  const peg = F2.inst(new THREE.CircleGeometry(0.055, 12), new THREE.MeshBasicMaterial({ color: 0xd4ccba }), 460, { shadow: false });
  for (let i = 0; i < 460; i++) peg.put(i, -9.5 + (i % 20) * 1, -2.6 + Math.floor(i / 20) * 0.9, -2.98);
  peg.done();
  S.add(peg);

  // ------------------------------------------------------------ chutes: half pipes swept along a curve, brackets to the wall
  const LN = [
    { n: 'QR', col: 0x18a37a, hex: '#18a37a', kind: 'table', src: 'Table 4', p: [[-3.35, 10.6, -0.6], [-3.5, 9.7, 0.5], [-2.3, 9.0, 1.3], [-1.2, 8.3, 0.3], [-2.3, 7.6, -0.9], [-3.4, 6.9, 0.2], [-2.3, 6.2, 1.1], [-1.2, 5.6, 0.2], [-0.55, 5.1, 0]] },
    { n: 'COUNTER', col: 0x2f7de0, hex: '#2f7de0', kind: 'counter', src: 'Counter', p: [[-1.15, 11.2, -1.2], [-0.9, 10.2, -0.2], [-1.6, 9.4, -1.2], [-0.5, 8.5, -1.6], [0.3, 7.6, -1.0], [-0.5, 6.7, -1.6], [-0.2, 5.9, -0.9], [-0.1, 5.2, -0.5]] },
    { n: 'ONLINE', col: 0xff6a1a, hex: '#ff6a1a', kind: 'online', src: 'Online #881', p: [[1.15, 11.2, -0.2], [0.2, 10.4, 1.0], [1.3, 9.7, 2.0], [2.6, 9.0, 1.0], [1.5, 8.3, 0.0], [0.3, 7.6, 1.2], [1.5, 6.9, 2.0], [2.4, 6.3, 1.0], [1.3, 5.7, 0.3], [0.55, 5.15, 0.1]] },
    { n: 'WEBSITE', col: 0x8b4fd8, hex: '#8b4fd8', kind: 'online', src: 'Website', p: [[3.35, 10.6, -1.0], [3.6, 9.6, 0], [2.5, 8.7, -1.2], [3.5, 7.8, -1.5], [2.6, 6.9, -0.6], [1.5, 6.1, -1.2], [0.6, 5.4, -0.5], [0.3, 5.15, -0.4]] },
  ];
  const UP = new V(0, 1, 0);
  const chute = (P, mat, rad = 0.36) => {
    const cv = new THREE.CatmullRomCurve3(P.map((p) => new V(...p))), N = 150, M = 14, pos = [], ix = [], fr = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPointAt(u), t = cv.getTangentAt(u), s = new V().crossVectors(t, UP).normalize(), b = new V().crossVectors(s, t).normalize(), k = cv.getTangentAt(Math.min(1, u + 0.02)).clone().sub(cv.getTangentAt(Math.max(0, u - 0.02))).dot(s); const bank = clamp(k * 1.6, -0.6, 0.6); s.applyAxisAngle(t, bank); b.applyAxisAngle(t, bank); fr.push({ p, t, s, b }); for (let j = 0; j <= M; j++) { const a = PI + (j / M) * PI; [rad, rad - 0.05].forEach((q) => { pos.push(p.x + (s.x * Math.cos(a) + b.x * Math.sin(a)) * q, p.y + (s.y * Math.cos(a) + b.y * Math.sin(a)) * q, p.z + (s.z * Math.cos(a) + b.z * Math.sin(a)) * q); }); } }
    const W = (M + 1) * 2;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * W + j * 2, b = a + W; ix.push(a, b, a + 2, b, b + 2, a + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = T3.mesh(g, mat);
    S.add(m);
    // lips and brackets
    [-1, 1].forEach((sd) => S.add(T3.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fr.filter((_, i) => i % 3 === 0).map((f) => f.p.clone().addScaledVector(f.s, sd * rad))), 120, 0.035, 8), mat)));
    for (let i = 12; i < N; i += 34) { const f = fr[i], h = f.p.z + 2.95; if (h > 0.3) { const rod = T3.cyl(0.045, 0.045, h, F2.brass(), 10); rod.rotation.x = PI / 2; S.add(T3.at(rod, f.p.x, f.p.y - rad, f.p.z - h / 2)); } }
    return { cv, fr, at: (u) => { const i = clamp(u) * N, a = fr[Math.floor(i)], b = fr[Math.min(N, Math.floor(i) + 1)], k = i % 1; return a.p.clone().lerp(b.p, k).addScaledVector(a.b, -rad + 0.31); }, tan: (u) => cv.getTangentAt(clamp(u)) };
  };
  LN.forEach((l) => {
    l.c = chute(l.p, T3.pbr(l.col, { r: 0.18, cc: 1, env: 0.9, ds: 1 }));
    const t = T3.ctex(700, 220, (x, w, h) => { x.fillStyle = l.hex; x.beginPath(); x.roundRect(0, 0, w, h, 60); x.fill(); F2.txt(x, l.n, w / 2, h / 2 + 8, 130, { maxW: 600 }); });
    const sg = T3.grp(F2.slab(1.75, 0.56, 0.14, 0.16, T3.pbr(l.col, { r: 0.25, cc: 1 })), T3.at(T3.card(1.72, 0.54, 0.15, T3.flat(0xffffff, { map: t.tex, tm: false })), 0, 0, 0.075));
    const top = l.p[0];
    T3.at(sg, top[0] * 1.02, top[1] + 0.95, top[2] + 0.3);
    S.add(sg);
    l.sg = sg;
  });

  // ------------------------------------------------------------ the funnel and the screen with a slot on its head
  const brass = T3.pbr(0xf4b52c, { r: 0.16, cc: 1, env: 1 });
  brass.side = THREE.DoubleSide;
  const fun = T3.mesh(new THREE.LatheGeometry([[1.45, 1.0], [1.5, 1.02], [1.36, 0.8], [0.8, 0.25], [0.46, -0.1], [0.42, -0.9], [0.36, -0.9], [0.4, -0.1], [0.75, 0.3], [1.3, 0.85], [1.45, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 60), brass);
  T3.at(fun, 0, 4.05, 0);
  S.add(fun);
  const mon = F2.monitor(UI.kds, { w: 5.7, k: 1.25, foot: false, arm: false });
  T3.at(mon.g, 0, 1.2, 0);
  S.add(mon.g, T3.at(T3.box(1.5, 0.34, 0.7, 0.1, T3.pbr(0x17181c, { r: 0.4, m: 0.4 })), 0, 2.98, -0.05), T3.at(T3.box(1.05, 0.06, 0.46, 0.03, T3.glow(0xff8a2a, 1.4)), 0, 3.15, -0.05));
  [-2.2, 2.2].forEach((x) => S.add(T3.at(T3.box(0.4, 1.9, 0.5, 0.08, T3.pbr(0x2b2e36, { m: 0.7, r: 0.35 })), x, -1.35, -0.1), T3.at(T3.box(1.3, 0.2, 1.6, 0.08, T3.pbr(0x2b2e36, { m: 0.7, r: 0.35 })), x, -2.4, 0.1)));
  const IT = [[['2', 'Biryani'], ['1', 'Raita']], [['1', 'Dosa'], ['2', 'Chai']], [['2', 'Paneer Tikka'], ['4', 'Roti']], [['1', 'Butter Chicken'], ['1', 'Lassi']]];

  // ------------------------------------------------------------ balls: lane, time of arrival at the funnel lip
  const ARR = T.screen - 0.22;
  const BL = [[2, ARR], [0, ARR + 0.34], [1, ARR + 0.62], [3, ARR + 0.9], [2, ARR + 1.22], [0, ARR + 1.5], [1, ARR + 1.72], [3, ARR + 1.95], [2, ARR + 2.15], [0, ARR + 2.4], [1, ARR + 2.6], [3, ARR + 2.8]];
  const TRIP = 1.75, ballT = LN.map((l) => T3.ctex(512, 256, (x) => { x.fillStyle = l.hex; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.fillRect(0, 108, 512, 40); [128, 384].forEach((X) => { x.beginPath(); x.arc(X, 128, 56, 0, 7); x.fill(); F2.txt(x, l.n[0], X, 132, 78, { col: l.hex }); }); }));
  const balls = BL.map(([i, t]) => { const b = T3.mesh(new THREE.SphereGeometry(0.31, 34, 26), T3.pbr(0xffffff, { map: ballT[i].tex, r: 0.12, cc: 1, env: 1 })); S.add(b); return { b, l: LN[i], t }; });
  const TK = [...new Set(BL.map(([i]) => i))].slice(0, 4).map((i, n) => ({ src: LN[i].src, kind: LN[i].kind, items: IT[i], t0: BL[n][1] + 0.22, slot: n }));
  const spark = F2.burst(60, { seed: 3, sp: 6, size: 0.09, g: 9, life: 0.5, col: [0xffb060, 0xffffff] }), gl = F2.puffs(2);
  S.add(spark, gl);

  // ------------------------------------------------------------ the tower of spare tablets, and their end
  const tabs = [0, 1, 2].map((i) => { const t = F2.tablet(UI.other, { w: 1.65, stand: false, k: 0.75 }); S.add(t.g); return { t, v: [5 + r() * 3 + i * 0.8, 3 + r() * 4 + i * 1.4, 4 + r() * 5], s: [r() * 9 - 2, r() * 8, 7 + r() * 8] }; });
  const wb = T3.ball(0.95, F2.steel({ r: 0.16, env: 1.7 }), 44), chain = F2.inst(new THREE.TorusGeometry(0.14, 0.04, 8, 18), F2.steel({ r: 0.25 }), 46);
  S.add(wb, chain);
  const shards = F2.inst(new THREE.TetrahedronGeometry(0.14), T3.pbr(0x20242c, { r: 0.08, cc: 1, env: 1.4 }), 120), sk = Array.from({ length: 120 }, () => [2 + r() * 9, (r() - 0.35) * 9, (r() - 0.2) * 10, r() * 14, 0.4 + r()]);
  S.add(shards);
  const HIT = T.nahi - 0.06, PV = [2.1, 12.5, 1.5], LEN = 12.9;

  const ridePos = (b, lt) => { const u = 1 - (b.t - lt) / TRIP; return u; };
  return (lt) => {
    // ---- balls
    balls.forEach((o, n) => {
      const u = ridePos(o, lt), q = o.b;
      if (u < -0.02) { q.visible = false; return; }
      if (u <= 1) {
        const e = clamp(u) ** 1.12, p = o.l.c.at(e), t = o.l.c.tan(e);
        q.visible = true;
        q.position.copy(p);
        q.rotation.set(0, 0, 0);
        const ax = new V().crossVectors(UP, t).normalize();
        q.setRotationFromAxisAngle(ax, e * 46);
      } else {
        // a lap and a half round the funnel, then straight down the throat
        const f = lt - o.t, k = clamp(f / 0.22), a = n * 2.1 + k * 8, rad = lerp(0.95, 0.04, k ** 0.8);
        q.visible = f < 0.26;
        q.position.set(Math.cos(a) * rad, lerp(4.95, 3.2, k ** 1.7), Math.sin(a) * rad);
        q.rotation.x += 1;
      }
    });
    const hit = TK.map((k) => lt - k.t0), last = hit.filter((h) => h > 0).pop() ?? -1;
    mon.set(lt, { tickets: TK, cols: 4, clock: '21:04', speed: 5 });
    mon.g.position.y = 1.2 - Math.max(0, hit.reduce((a, h) => (h > 0 ? a + Math.exp(-h * 12) * Math.sin(h * 40) * 0.09 : a), 0));
    spark.draw(st.cam, last, { y: 3.3, z: 0.4, pow: 1.4 });
    gl.face(st.cam, 0, 0, 3.15, 0.3, 2.6, 0xff8a2a, last > 0 ? Math.exp(-last * 8) * 0.8 : 0);
    gl.hide(1);
    gl.done();
    fun.rotation.y = lt * 2;
    fun.scale.setScalar(1 + (last > 0 ? F2.ring(last, 0, 0.04, 40, 10) : 0));
    LN.forEach((l, i) => { l.sg.rotation.z = Math.sin(lt * 3 + i) * 0.03; l.sg.rotation.y = Math.sin(lt * 2 + i) * 0.1; });
    // ---- tablets: they stand on each other, ringing, then physics
    const h = lt - HIT, in3 = K(lt, 2.5, T.koi, 'back.out(1.2)');
    tabs.forEach(({ t, v, s }, i) => {
      t.g.visible = lt > 2.45;
      const y0 = -2.6 + i * 1.28, jig = Math.sin(lt * 80 + i * 2) * 0.03;
      if (h <= 0) { T3.at(t.g, 2.35 + jig, y0 + (1 - in3) * 12, 2.1); t.g.rotation.set(0, -0.2 + jig, (i - 1) * 0.05 + jig); } else { T3.at(t.g, 2.35 + (v[0] - 5.6) * h * 1.1, Math.max(-3.1, y0 + v[1] * h * 1.5 - 9 * h * h), 2.1 + v[2] * h * 1.7); t.g.rotation.set(s[0] * h, s[1] * h, s[2] * h * -1); }
      t.set(h > 0 ? HIT : lt + i * 0.3, { ring: h > 0 ? 0 : 1 });
    });
    // ---- the ball on the chain: a real pendulum, lowest point at the hit
    const ang = lt < HIT ? -1.25 * Math.cos(K(lt, HIT - 0.62, HIT, 'power1.in') * (PI / 2)) : Math.sin(Math.min(1.5, h * 2.6)) * 0.75, wx = PV[0] - 0.5 + Math.sin(ang) * LEN, wy = PV[1] - Math.cos(ang) * LEN - 0.9;
    wb.visible = chain.visible = lt > HIT - 0.6;
    T3.at(wb, wx, wy, 2.2);
    for (let i = 0; i < 46; i++) { const k = i / 45; chain.put(i, lerp(wx, PV[0], k), lerp(wy + 0.95, PV[1], k), 2.2, 0, i % 2 ? PI / 2 : 0, -ang, 1); }
    chain.done();
    sk.forEach(([a, b, d, s, z], i) => { if (h <= 0) { shards.hide(i); return; } shards.put(i, 1.6 + (a - 4) * h * 1.1, Math.max(-3.2, -0.6 + b * h - 9 * h * h), 2.4 + d * h * 1.2, h * s, h * s * 0.6, 0, z); });
    shards.done();
    // ---- camera: chase → funnel → wide → the tower
    const b0 = balls[0], u = ridePos(b0, lt);
    if (lt < ARR - 0.12) {
      const e = clamp(u) ** 1.12, p = b0.l.c.at(e), q = b0.l.c.at(Math.max(0, e - 0.17)), n = b0.l.c.at(Math.min(1, e + 0.08)), k = K(lt, 0.55, ARR - 0.12, 'power2.in');
      const tg = b0.l.c.tan(e);
      st.cam.position.set(lerp(p.x - tg.x * 2.0 + (p.x - q.x) * -0.2, 0.8, k), lerp(p.y + 3.0, 7.4, k), lerp(p.z - tg.z * 1.5 + 2.2, 5.6, k));
      st.cam.up.set(Math.sin(lt * 5) * 0.14 * (1 - k), 1, 0);
      st.cam.fov = lerp(58, 46, k);
      st.cam.lookAt(lerp(n.x, p.x, 0.5), lerp(n.y, p.y, 0.5) - 0.1, lerp(n.z, p.z, 0.5));
      st.cam.up.set(0, 1, 0);
      st.cam.updateProjectionMatrix();
    } else {
      T3.cam(st.cam, [
        { t: ARR - 0.12, p: [0.8, 6.6, 5.2], l: [0.45, 5.2, 0.1], fov: 46, roll: 0 },
        { t: T.screen, p: [0.5, 3.6, 8.2], l: [0, 2.7, 0], fov: 44, roll: -0.02, ease: 'power2.inOut' },
        { t: T.pe + 0.04, p: [0.2, 2.2, 9.6], l: [0, 1.7, 0], fov: 42, roll: 0, ease: 'power2.out' },
        { t: 2.66, p: [-2.4, 4.2, 21.4], l: [0, 4.4, 0], fov: 40, roll: -0.02, ease: 'power3.inOut' },
        { t: HIT - 0.1, p: [0.4, 1.5, 14.6], l: [0.75, 0.9, 1], fov: 40, roll: 0.02, ease: 'power2.inOut' },
        { t: HIT + 0.1, p: [0.2, 1.4, 15.4], l: [0.6, 1.1, 1], fov: 41, roll: -0.03, ease: 'power3.out' },
        { t: 4.04, p: [-0.4, 2.0, 15.0], l: [0, 1.8, 0], fov: 40, roll: 0, ease: 'power1.inOut' },
      ], lt, F2.shakes(lt, [[TK[0].t0, 0.1, 0.25], [HIT, 0.4, 0.4]]));
    }
    st.render(lt, { flash: h > 0 && h < 0.035 ? 0.25 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
  };
});
