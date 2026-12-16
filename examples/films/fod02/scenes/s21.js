//! canvas=gl bg=#3aa7a0
/* s21 · 56.60–61.18 · "Verma ji ne online ke liye kuch alag kiya hi nahi. Restaurant chalaya… aur online aa gaye."
   STYLE: CLAYMATION, shot on twos (12 fps), fingerprints and all.
   · 0.00 Verma ji, a tawa, a paratha the size of a wheel. He only looks at the paratha.
   · 0.56–2.2 behind his back a clay phone taps his shoulder, waves, does star jumps; he shrugs (kuch alag kiya hi nahi)
   · 2.56 (restaurant chalaya) three parathas in the air at once     · 3.70 (online aa gaye) the sky opens: it rains clay orders,
     they queue up on the counter by themselves; the moustache curls */
G3.scene('s21', 4.58, ({ el, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0x2f9c96, exposure: 1.04, bloom: 0.14, th: 1.2, vig: 0.28, grain: 0.02 });
  const S = st.scene, r = R(21), C = FC.claymat;
  F2.light(S, 'soft', { i: 0.55, key: 0xffe6c0, keyI: 2.7, keyP: [-5, 9, 8], sh: 8, hemi: 0.35, map: 2048 });
  F2.point(S, 0xff8a3a, 22, 14, 4.5, 3, 4);

  // ------------------------------------------------------------ a set somebody pressed together by hand
  const lump = (geo, k, s) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.1 + s) * Math.cos(v.y * 1.7 + s * 2) + Math.sin(v.z * 2.6 + v.x * 1.3 + s) * 0.6; v.multiplyScalar(1 + n * k); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };
  const back = T3.mesh(lump(new THREE.PlaneGeometry(26, 20, 50, 40), 0.012, 2), C(0x37aaa3));
  T3.at(back, 0, 4, -4);
  back.receiveShadow = true;
  const ctr = T3.mesh(lump(new THREE.RoundedBoxGeometry(9.4, 3.2, 3.4, 8, 0.3), 0.012, 4), C(0xd9663a));
  T3.at(ctr, 0, -1.7, 1.3);
  const top = T3.mesh(lump(new THREE.RoundedBoxGeometry(9.8, 0.4, 3.8, 8, 0.18), 0.01, 5), C(0xf6dfae));
  T3.at(top, 0, 0.0, 1.3);
  S.add(back, ctr, top);
  // bunting of clay triangles, a clay sun with rolled rays
  const rope = new THREE.CatmullRomCurve3([[-5, 6.9, -3.2], [-2, 6.1, -3.1], [0, 6.0, -3.1], [2, 6.1, -3.1], [5, 6.9, -3.2]].map((p) => new THREE.Vector3(...p)));
  S.add(T3.mesh(new THREE.TubeGeometry(rope, 40, 0.05, 8), C(0xf6ead2)));
  const flags = Array.from({ length: 9 }, (_, i) => { const p = rope.getPoint((i + 0.5) / 9), m = T3.mesh(new THREE.ConeGeometry(0.4, 0.8, 3), C([0xe0303a, 0xffc42e, 0xf6ead2, 0x2f7de0][i % 4])); m.rotation.set(PI, 0.5, 0); m.scale.z = 0.25; T3.at(m, p.x, p.y - 0.4, p.z + 0.05); S.add(m); return m; });
  const sign = T3.ctex(900, 240, (x, w, h) => { x.fillStyle = '#f6ead2'; x.fillRect(0, 0, w, h); F2.txt(x, 'VERMA DHABA', w / 2, h / 2 + 8, 150, { col: '#c9302c', maxW: 820 }); });
  S.add(T3.at(T3.mesh(new THREE.RoundedBoxGeometry(4.5, 1.15, 0.3, 5, 0.14), C(0xc9302c)), 0, 7.6, -3.2), T3.at(T3.plane(4.15, 0.95, C(0xffffff, { map: sign.tex })), 0, 7.6, -3.03));

  // ------------------------------------------------------------ the man, the tawa, the parathas
  const vj = FC.clay({});
  T3.at(vj.g, 0, 0.1, -0.9);
  vj.g.scale.setScalar(1.15);
  const man = new THREE.Group();
  S.add(man);
  man.add(vj.g);
  const tawa = T3.grp(T3.at(T3.cyl(1.15, 1.0, 0.14, C(0x2b2a2e, { r: 0.5 }), 40), 0, 0.5, 0), T3.at(T3.cyl(0.55, 0.75, 0.32, C(0x6b6b72), 30), 0, 0.28, 0));
  T3.at(tawa, 0, 0, 1.4);
  S.add(tawa);
  const flame = Array.from({ length: 7 }, (_, i) => { const m = T3.mesh(new THREE.ConeGeometry(0.13, 0.4, 10), C(i % 2 ? 0xff8a1f : 0xffd23f, { em: 0xff6a10, ei: 0.5 })); const a = (i / 7) * 6.28; T3.at(m, Math.cos(a) * 0.74, 0.36, 1.4 + Math.sin(a) * 0.74); S.add(m); return m; });
  const pg = () => { const g = lump(new THREE.CylinderGeometry(0.86, 0.86, 0.13, 40, 2), 0.03, 7), t = T3.ctex(256, 256, (x) => { x.fillStyle = '#e8b463'; x.fillRect(0, 0, 256, 256); const q = R(9); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${130 + q() * 40},${60 + q() * 20},20,${0.3 + q() * 0.5})`; x.beginPath(); x.ellipse(q() * 256, q() * 256, 6 + q() * 20, 5 + q() * 14, q() * 3, 0, 7); x.fill(); } }); return T3.mesh(g, C(0xffffff, { map: t.tex })); };
  const par = [pg(), pg(), pg()];
  S.add(...par);
  const stack = Array.from({ length: 7 }, (_, i) => { const p = pg(); T3.at(p, -2.7 + Math.sin(i * 3) * 0.05, 0.28 + i * 0.14, 1.5); p.rotation.y = i; S.add(p); return p; });
  stack.forEach((p, i) => { p.visible = i < 3; });

  // ------------------------------------------------------------ clay props: the clingy phone, and the orders
  const face = (g, y, z, k = 1) => { [-1, 1].forEach((s) => g.add(T3.at(T3.ball(0.1 * k, C(0xffffff), 14), s * 0.17 * k, y, z), T3.at(T3.ball(0.055 * k, C(0x15110f, { r: 0.2 }), 12), s * 0.17 * k, y, z + 0.075 * k))); const m = T3.mesh(new THREE.TorusGeometry(0.1 * k, 0.028 * k, 8, 16, PI), C(0x15110f)); m.rotation.z = PI; g.add(T3.at(m, 0, y - 0.15 * k, z + 0.04 * k)); };
  const phone = (col = 0xff6a1a) => { const g = new THREE.Group(); g.add(T3.mesh(new THREE.RoundedBoxGeometry(0.86, 1.5, 0.22, 5, 0.1), C(0x23242c)), T3.at(T3.mesh(new THREE.RoundedBoxGeometry(0.72, 1.3, 0.08, 4, 0.04), C(col)), 0, 0, 0.1)); face(g, 0.18, 0.18, 1.1); const ar = [-1, 1].map((s) => { const a = new THREE.Group(); a.add(T3.at(T3.mesh(new THREE.CapsuleGeometry(0.055, 0.45, 6, 12), C(0x23242c)), 0, 0.28, 0), T3.at(T3.ball(0.11, C(0xffffff), 12), 0, 0.58, 0)); T3.at(a, s * 0.44, 0.1, 0); g.add(a); return a; }), lg = [-1, 1].map((s) => { const a = new THREE.Group(); a.add(T3.at(T3.mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 12), C(0x23242c)), 0, -0.16, 0), T3.at(T3.ball(0.12, C(0xffffff), 12), 0, -0.36, 0.05)); T3.at(a, s * 0.22, -0.72, 0); g.add(a); return a; }); return { g, ar, lg }; };
  const bag = (col) => { const g = new THREE.Group(); g.add(T3.mesh(lump(new THREE.RoundedBoxGeometry(0.95, 1.05, 0.6, 5, 0.1), 0.02, 3), C(col))); [-0.2, 0.2].forEach((z) => { const h = T3.mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 20, PI), C(0x8a4a22)); g.add(T3.at(h, 0, 0.52, z)); }); face(g, 0.05, 0.32, 1.1); return { g, ar: [], lg: [] }; };
  const globe = () => { const g = new THREE.Group(); g.add(T3.ball(0.56, C(0x2f7de0), 26)); [0, 1, 2, 3, 4].forEach((i) => { const b = T3.ball(0.26, C(0x4fb04a), 14); b.scale.set(1, 0.8, 0.35); const a = i * 1.3; T3.at(b, Math.cos(a) * 0.44, Math.sin(i * 2) * 0.28, Math.sin(a) * 0.44); b.lookAt(0, 0, 0); g.add(b); }); face(g, 0.06, 0.52, 1.1); return { g, ar: [], lg: [] }; };
  const pest = phone();
  S.add(pest.g);
  const Q = Array.from({ length: 20 }, (_, i) => { const o = [phone, () => bag(0xe0303a), globe, () => phone(0x18a37a), () => bag(0xffc42e), () => phone(0x8b4fd8)][i % 6](); S.add(o.g); const row = Math.floor(i / 5), k = i % 5; return Object.assign(o, { t: T.online2 - 0.12 + i * 0.034 + r() * 0.03, x: (k - 2) * 1.02 + (row % 2) * 0.3 + (r() - 0.5) * 0.1, y: i < 10 ? 0.8 + Math.floor(i / 5) * 1.05 : 0.8 + (row - 2) * 1.05, z: i < 10 ? 2.75 : 2.0, rot: (r() - 0.5) * 8, l: (r() - 0.5) * 0.4 }); });
  // keep the middle of the counter open so that his face and the tawa stay visible
  Q.forEach((o, i) => { if (i >= 10) { const s = i % 2 ? 1 : -1, n = Math.floor((i - 10) / 2); o.x = s * (2.3 + (n % 2) * 0.95); o.y = 0.85 + Math.floor(n / 2) * 1.1; o.z = 1.5; } else if (i >= 5) { const s = i % 2 ? 1 : -1, n = Math.floor((i - 5) / 2); o.x = s * (1.95 + n * 0.8); o.y = 1.85; o.z = 2.5; } });

  const ON = T.online2, RUN = T.restaurant;
  return (lt) => {
    const t = F2.step(lt, 12), n = Math.round(t * 12), bo = R(n + 3), j = () => (bo() - 0.5) * 0.02;
    // ---- what the hands do
    const juggle = t > RUN - 0.1 && t < ON + 0.05, ph = (t - RUN) * 2.6;
    const toss = (p) => { const q = ((p % 1) + 1) % 1; return q; };
    let hL = [-0.85, 1.35, 1.75], hR = [0.95, 1.3, 1.75], look = [0, -0.8], brow = [0, 0, 0], hd = [0.22, 0, 0], tw = 0.0, say = 0, sq = 1 + Math.sin(t * 7) * 0.02;
    if (t < RUN - 0.1) {
      // press and turn; flip once on every bar
      const f = (t * 1.05) % 1;
      hR = [0.95 - Math.sin(f * PI) * 0.3, 1.25 + Math.max(0, Math.sin(f * 2 * PI)) * 0.8, 1.8];
      hL = [-0.85 + Math.sin(f * 2 * PI) * 0.2, 1.3, 1.75];
      const h = Math.max(0, Math.sin(clamp((f - 0.1) / 0.6) * PI));
      T3.at(par[0], Math.sin(f * 6) * 0.04, 0.64 + h * 2.1, 1.4);
      par[0].rotation.set(h > 0 ? clamp((f - 0.1) / 0.6) * PI * 3 : 0, t * 2, 0);
      look = [0, lerp(-0.9, 0.5, h)];
      const sh = K(t, T.kuch, T.alag + 0.05) * (1 - K(t, T.nahi, T.nahi + 0.3));
      if (sh > 0) { hL = [lerp(hL[0], -1.65, sh), lerp(hL[1], 2.4, sh), lerp(hL[2], 0.9, sh)]; hR = [lerp(hR[0], 1.65, sh), lerp(hR[1], 2.4, sh), lerp(hR[2], 0.9, sh)]; brow = [sh, sh, sh * 0.2]; hd = [0.05, sh * 0.2, sh * -0.2]; look = [sh * 0.8, 0]; tw = sh * -0.1; }
      par[1].visible = par[2].visible = false;
    } else if (juggle) {
      par.forEach((p, i) => { const q = toss(ph / 2 + i / 3), side = Math.floor(ph / 2 + i / 3) % 2 ? 1 : -1, x = lerp(-side * 1.1, side * 1.1, q), y = 1.5 + Math.sin(q * PI) * 4.0; p.visible = true; T3.at(p, x, y, 1.55); p.rotation.set(q * PI * 4, t * 5, side * 0.3); });
      const a = Math.sin(ph * PI * 1.5);
      hL = [-1.15, 1.4 + a * 0.35, 1.5]; hR = [1.15, 1.4 - a * 0.35, 1.5];
      look = [Math.sin(ph * 4) * 0.5, 0.9]; hd = [-0.2, Math.sin(ph * 4) * 0.12, 0]; brow = [0.5, 0.5, 0.1]; say = 0.3;
      stack.forEach((p, i) => { p.visible = i < 3 + Math.floor((t - RUN) * 4); });
    } else {
      const w = K(t, ON + 0.05, ON + 0.3), pr = K(t, 4.15, 4.4, 'back.out(2)');
      par.forEach((p, i) => { p.visible = i === 0; });
      T3.at(par[0], 0, 0.64, 1.4);
      par[0].rotation.set(0, t, 0);
      hL = [lerp(-1.2, -1.5, w), lerp(1.4, 2.5, w), 1.2]; hR = [lerp(1.2, 1.5, w), lerp(1.4, 2.5, w), 1.2];
      hL = [lerp(hL[0], -0.72, pr), lerp(hL[1], 2.95, pr), lerp(hL[2], 1.0, pr)]; hR = [lerp(hR[0], 0.72, pr), lerp(hR[1], 2.95, pr), lerp(hR[2], 1.0, pr)];
      look = [Math.sin(t * 9) * 0.9 * (1 - pr), 0.3 * (1 - pr)]; brow = [1, 1, -0.1]; hd = [-0.04, Math.sin(t * 8) * 0.14 * (1 - pr), 0]; say = 0.75 * (1 - pr); tw = pr * 0.42;
      sq = 1 + F2.ring(t, ON, 0.1, 22, 6);
    }
    vj.pose({ hL, hR, hd: [hd[0] + j(), hd[1] + j(), hd[2] + j()], look, brow, tw, say, sq, blink: n % 23 === 0 ? 1 : 0 });
    vj.belly.scale.x = 1.18 + Math.sin(t * 7) * 0.02;
    // ---- the clingy phone, ignored
    const p0 = K(t, 0.34, 0.62, 'back.out(1.5)'), p1 = K(t, T.hi, T.nahi + 0.2, 'power2.in'), jump = Math.abs(Math.sin(t * 11)) * 0.5;
    pest.g.visible = t < T.nahi + 0.25;
    T3.at(pest.g, lerp(5.5, 1.62, p0) + p1 * 1.2, 1.15 + jump * (1 - p1) - p1 * 0.3, 1.5);
    pest.g.rotation.set(p1 * 0.5, -0.45, Math.sin(t * 11) * 0.12 + p1 * -0.3);
    pest.ar.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * lerp(0.5 + Math.sin(t * 22) * 0.5, 2.7, p1); });
    pest.lg.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * jump * 0.7; });
    // ---- the rain of orders
    Q.forEach((o, i) => {
      const k = clamp((t - o.t) / 0.26), a = k * k;
      o.g.visible = t > o.t;
      const land = t - o.t - 0.26, sqz = land > 0 ? Math.exp(-land * 12) * Math.cos(land * 30) * 0.35 : -0.12, bob = land > 0.2 ? Math.abs(Math.sin(t * 9 + i)) * 0.12 : 0;
      T3.at(o.g, o.x, lerp(10, o.y, a) + bob, o.z);
      o.g.rotation.set(0, -o.x * 0.08, o.rot * (1 - k) + o.l * (land > 0 ? Math.sin(t * 8 + i) * 0.3 : 1));
      o.g.scale.set(1 + sqz * 0.6, 1 - sqz, 1 + sqz * 0.6);
      o.ar.forEach((q, s) => { q.rotation.z = (s ? -1 : 1) * (0.5 + Math.sin(t * 16 + i) * 0.5); });
    });
    flame.forEach((m, i) => { m.scale.y = 0.8 + ((n * 7 + i * 3) % 5) * 0.14; });
    flags.forEach((m, i) => { m.rotation.z = Math.sin(t * 3 + i) * 0.14; });
    const land = Q.filter((o) => t > o.t + 0.26).length;
    T3.cam(st.cam, [
      { t: 0, p: [-2.6, 3.6, 13.2], l: [0.15, 2.6, 0.3], fov: 34, roll: -0.04 },
      { t: 1.2, p: [0.6, 3.3, 12.8], l: [0.2, 2.6, 0.3], fov: 33, roll: 0, ease: 'power1.inOut' },
      { t: RUN - 0.2, p: [1.2, 3.1, 12.0], l: [0.2, 2.5, 0.3], fov: 33, roll: 0.02, ease: 'power1.inOut' },
      { t: RUN + 0.15, p: [0.2, 1.8, 12.4], l: [0, 3.3, 0.3], fov: 36, roll: 0, ease: 'power2.inOut' },
      { t: ON - 0.05, p: [-0.6, 1.9, 12.0], l: [0, 3.4, 0.3], fov: 36, roll: -0.03, ease: 'power1.inOut' },
      { t: ON + 0.35, p: [0.2, 3.6, 14.2], l: [0, 2.8, 0.3], fov: 37, roll: 0, ease: 'power2.out' },
      { t: 4.58, p: [0, 3.2, 10.6], l: [0, 3.0, 0.3], fov: 35, roll: 0, ease: 'power2.inOut' },
    ], t, land && land < 20 ? [Math.sin(n * 5) * 0.04, Math.cos(n * 7) * 0.05, 0] : [0, 0, 0]);
    st.render(t, {});
  };
});
