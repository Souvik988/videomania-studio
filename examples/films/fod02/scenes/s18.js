//! canvas=gl bg=#ff9a3d
/* s18 · 48.24–50.84 · "Aur kaunsi… bas menu mein jagah gherti hai."
   STYLE: VINYL TOY COMEDY, one shot. The menu is a three-storey shelf. Everybody works, except KARELA FRY, who lives there.
   · 0.00 he lies across the whole middle shelf in sunglasses, snoring Z's made of plastic
   · 1.54 (jagah) he stretches; his neighbours are squeezed off the edge     · 1.84 (gherti) the shelf under him is a trapdoor
   · 2.15 a boxing glove on a spring comes out of the menu and he leaves through the lens */
G3.scene('s18', 2.6, ({ el, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0xff9a3d, exposure: 1.0, bloom: 0.12, th: 1.3, vig: 0.2, grain: 0.01 });
  const S = st.scene, r = R(18);
  F2.light(S, 'soft', { i: 0.7, key: 0xfff3dc, keyI: 2.4, keyP: [-5, 9, 9], sh: 7, hemi: 0.45, map: 2048 });
  const V = (hex, o = {}) => T3.pbr(hex, { r: 0.22, cc: 1, ccr: 0.12, env: 0.9, ...o });
  const wall = T3.plane(60, 40, T3.pbr(0xffa03f, { r: 0.95, env: 0.4 })), floor = T3.plane(60, 30, T3.pbr(0xf47c2a, { r: 0.6, env: 0.5 }));
  T3.at(wall, 0, 10, -4.5);
  floor.rotation.x = -PI / 2;
  wall.receiveShadow = floor.receiveShadow = true;
  S.add(wall, floor);
  // sunburst slats on the wall
  for (let i = 0; i < 16; i++) { const b = T3.box(0.7, 16, 0.1, 0.03, T3.pbr(i % 2 ? 0xffb860 : 0xffac4e, { r: 0.9 })), g = T3.grp(T3.at(b, 0, 10, 0)); g.rotation.z = (i / 16) * 2 * PI; T3.at(g, 0, 5, -4.35); S.add(g); }

  // ------------------------------------------------------------ the menu: a big red booklet with shelves
  const menu = new THREE.Group();
  S.add(menu);
  const red = V(0xc01f2c), cream = T3.pbr(0xfff3d6, { r: 0.8, env: 0.5 });
  menu.add(T3.at(T3.box(7.0, 10.6, 0.5, 0.22, red), 0, 5.5, -0.9), T3.at(T3.box(6.4, 10.0, 0.2, 0.1, cream), 0, 5.5, -0.62));
  const hd = T3.ctex(1200, 300, (x, w, h) => { F2.txt(x, 'MENU', w / 2, h / 2 + 10, 250, { col: '#c01f2c' }); });
  menu.add(T3.at(T3.plane(5.2, 1.3, T3.flat(0xffffff, { map: hd.tex, tr: true, tm: false })), 0, 9.55, -0.5));
  const price = (n, p, y) => { const t = T3.ctex(1200, 150, (x, w, h) => { F2.txt(x, n, 30, h / 2, 82, { col: '#4a1a10', align: 'left', maxW: 760 }); F2.txt(x, p, w - 30, h / 2, 92, { col: '#c01f2c', align: 'right' }); x.fillStyle = '#4a1a10'; for (let i = 0; i < 9; i++) x.fillRect(800 + i * 22, h / 2 + 24, 9, 9); }); const m = T3.plane(5.7, 0.71, T3.flat(0xffffff, { map: t.tex, tr: true, tm: false })); menu.add(T3.at(m, 0, y, -0.5)); return m; };
  const Y = [6.55, 3.75, 0.95];
  price('Paneer Tikka · Biryani', '₹240+', 5.98);
  const dead = price('Karela Fry', '₹140', 3.18);
  price('Lassi · Butter Chicken', '₹80+', 0.38);
  const wd = F2.wood({ a: '#b97a42', b: '#8a5426', seed: 4 }), shelf = [0, 2].map((i) => { const s = T3.box(6.5, 0.22, 1.9, 0.07, wd); menu.add(T3.at(s, 0, Y[i] - 0.11, 0.3)); return s; });
  const trap = [-1, 1].map((s) => { const g = new THREE.Group(); g.add(T3.at(T3.box(3.24, 0.22, 1.9, 0.07, wd), -s * 1.62, 0, 0)); T3.at(g, s * 3.25, Y[1] - 0.11, 0.3); menu.add(g); return g; });

  // ------------------------------------------------------------ toy faces
  const blk = V(0x18120f), wht = V(0xffffff);
  const eyes = (g, y, z, k = 1) => { const E2 = [-1, 1].map((s) => { const e = T3.grp(T3.ball(0.15 * k, wht, 18), T3.at(T3.ball(0.08 * k, blk, 14), 0, 0, 0.1 * k)); T3.at(e, s * 0.2 * k, y, z); g.add(e); return e; }); const m = T3.mesh(new THREE.TorusGeometry(0.1 * k, 0.03 * k, 8, 20, PI), blk); m.rotation.z = PI; T3.at(m, 0, y - 0.24 * k, z + 0.08 * k); g.add(m); return { e: E2, m }; };
  const legs = (g, col, w = 0.28) => [-1, 1].map((s) => { const l = T3.grp(T3.at(T3.cyl(0.07, 0.07, 0.34, V(col), 12), 0, -0.14, 0), T3.at(T3.ball(0.13, V(col), 14), 0, -0.3, 0.05)); T3.at(l, s * w, 0.36, 0); g.add(l); return l; });
  const toy = (build, col) => { const g = new THREE.Group(), b = new THREE.Group(); build(b); b.position.y = 0.34; g.add(b); const f = eyes(b, 0.5, 0.66), l = legs(g, col); S.add(g); return { g, b, f, l }; };
  const pile = (b, y, rad, col, n, sz) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, m = T3.ball(sz * (0.7 + r() * 0.6), V(col[i % col.length], { r: 0.4 }), 12); b.add(T3.at(m, Math.cos(a) * d, y + (rad - d) * 0.45, Math.sin(a) * d)); } };
  const bowl = (hex) => (b) => { const m = T3.mesh(new THREE.LatheGeometry([[0, 0], [0.42, 0.02], [0.66, 0.35], [0.72, 0.8], [0.66, 0.8], [0.5, 0.3], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 40), V(hex)); b.add(m); };
  const A = [
    Object.assign(toy((b) => { bowl(0xe0303a)(b); pile(b, 0.84, 0.56, [0xf2801f, 0xe8641a, 0xf2a03f], 22, 0.17); for (let i = 0; i < 5; i++) b.add(T3.at(T3.box(0.22, 0.22, 0.22, 0.05, V(0xffe2a8)), (r() - 0.5) * 0.7, 1.06, (r() - 0.5) * 0.5)); }, 0xe0303a), { x: -1.5, y: 0 }),
    Object.assign(toy((b) => { bowl(0xb9742c)(b); pile(b, 0.84, 0.58, [0xffd76a, 0xfff1c4, 0xf2a51f], 60, 0.08); b.add(T3.at(T3.ball(0.16, V(0x3fa34d), 10), 0.2, 1.16, 0.1)); }, 0xb9742c), { x: 1.5, y: 0 }),
    Object.assign(toy((b) => { b.add(T3.at(T3.cyl(0.52, 0.4, 1.3, V(0xffd35a), 34), 0, 0.65, 0), T3.at(T3.ball(0.46, V(0xfff6e0), 20), 0, 1.3, 0)); const s = T3.cyl(0.05, 0.05, 1.1, V(0xe0303a), 12); s.rotation.z = -0.3; b.add(T3.at(s, 0.25, 1.75, 0)); }, 0xffb31f), { x: -1.5, y: 2 }),
    Object.assign(toy((b) => { bowl(0x2f7de0)(b); pile(b, 0.8, 0.56, [0xe8552e, 0xf2801f], 16, 0.22); const c2 = T3.mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 26), V(0xfff6e0)); c2.rotation.x = PI / 2; b.add(T3.at(c2, 0, 1.06, 0)); }, 0x2f7de0), { x: 1.5, y: 2 }),
  ];
  A.forEach((a) => a.f.e.forEach((e) => { e.position.z = a.y === 2 && a.x < 0 ? 0.5 : 0.68; }));
  A[2].f.m.position.z = 0.56;

  // ------------------------------------------------------------ KARELA: a warty green capsule with attitude
  const kar = new THREE.Group(), kb = new THREE.Group(), gm = V(0x4f9a2e, { r: 0.3 });
  const kg = new THREE.SphereGeometry(1, 70, 46);
  { const p = kg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, y), bump = 1 + 0.07 * Math.sin(a * 9) + 0.05 * Math.sin(x * 34 + a * 3) * Math.sin(a * 14 + x * 8), t = 1 - Math.abs(x) ** 5 * 0.35; p.setXYZ(i, x * 1.75, y * 0.72 * bump * t, z * 0.66 * bump * t); } kg.computeVertexNormals(); }
  kb.add(T3.mesh(kg, gm));
  const stem = T3.cyl(0.07, 0.12, 0.5, V(0x2f6a1c), 12);
  stem.rotation.z = PI / 2 + 0.3;
  kb.add(T3.at(stem, -1.9, 0.1, 0));
  // sunglasses, smug mouth
  const gl = [-1, 1].map((s) => T3.at(T3.box(0.42, 0.3, 0.1, 0.1, V(0x111216, { r: 0.04 })), -1.0 + s * 0.26, 0.2, 0.66));
  const mo = T3.mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20, 1.9), blk);
  mo.rotation.z = PI + 0.8;
  kb.add(...gl, T3.at(T3.box(0.2, 0.06, 0.06, 0.02, blk), -1.0, 0.26, 0.68), T3.at(mo, -0.95, -0.12, 0.66));
  const limb = (len) => { const g = new THREE.Group(); g.add(T3.at(T3.cyl(0.06, 0.06, len, gm, 12), 0, -len / 2, 0), T3.at(T3.ball(0.13, V(0xffffff), 14), 0, -len, 0)); kb.add(g); return g; };
  const al = [T3.at(limb(0.95), -0.7, 0.35, 0.3), T3.at(limb(0.95), -0.2, 0.1, 0.55)], ll = [T3.at(limb(1.1), 1.35, 0.1, 0.2), T3.at(limb(1.1), 1.4, 0.0, -0.1)];
  kar.add(kb);
  S.add(kar);
  // plastic Z's
  const zs = [0, 1, 2].map((i) => { const z = T3.text('Z', { size: 0.5 + i * 0.16, depth: 0.16, bevel: 0.03, mat: V(0xffffff), side: V(0x2f7de0) }); S.add(z); return z; });
  // ------------------------------------------------------------ glove on a spring
  const gv = new THREE.Group(), gm2 = V(0xe0222e);
  const fist = T3.ball(0.95, gm2, 34);
  fist.scale.set(1, 0.95, 1.1);
  const th = T3.mesh(new THREE.CapsuleGeometry(0.28, 0.5, 8, 18), gm2);
  th.rotation.x = 1.2;
  gv.add(fist, T3.at(th, -0.75, 0.3, 0.2));
  const cf = T3.cyl(0.6, 0.66, 0.5, V(0xffffff), 34);
  cf.rotation.x = PI / 2;
  gv.add(T3.at(cf, 0, 0, -1.1));
  S.add(gv);
  const coil = F2.inst(new THREE.TorusGeometry(0.42, 0.06, 10, 30), F2.steel({ r: 0.15, env: 1.6 }), 12);
  S.add(coil);
  const pow = F2.burst(80, { seed: 5, sp: 12, size: 0.16, g: 10, life: 0.6, col: [0xffffff, 0xffe27a] }), pf = F2.puffs(14, { kind: 'smoke', add: false, op: 0.9 });
  S.add(pow, pf);

  const JG = T.jagah, GH = T.gherti, HIT = 2.14;
  return (lt) => {
    const t = F2.step(lt, 30), enter = K(t, 0, 0.26, 'back.out(1.3)');
    menu.position.y = (1 - enter) * -2 + F2.ring(t, 0.2, 0.1, 22, 6);
    menu.rotation.z = F2.ring(t, HIT, 0.05, 24, 5);
    // ---- the workers: they hop in time, then get squeezed, then celebrate
    const sq = K(t, JG, JG + 0.16, 'back.out(1.6)'), free = K(t, HIT, HIT + 0.2, 'power2.out');
    A.forEach((a, i) => {
      const s = Math.sign(a.x), hop = Math.abs(Math.sin(t * 7.4 + i * 0.9)), joy = free * Math.abs(Math.sin((t - HIT) * 11 + i)) * 0.9;
      T3.at(a.g, a.x, Y[a.y] + hop * 0.16 * (1 - free) + joy + menu.position.y, 0.45);
      a.g.rotation.z = Math.sin(t * 7.4 + i) * 0.06 + F2.ring(t, GH, 0.1, 26, 6) * s;
      a.b.scale.set(1 + (1 - hop) * 0.05, 1 - (1 - hop) * 0.07 + joy * 0.08, 1);
      a.l.forEach((l, q) => { l.rotation.x = Math.sin(t * 14.8 + q * PI + i) * 0.5; });
      const look = a.y === 0 ? -1 : 1;
      a.f.e.forEach((e) => e.rotation.set(free > 0 ? 0 : look * -0.5, -s * 0.4, 0));
      a.g.scale.setScalar(1.12);
    });
    // ---- karela: snore, stretch, fall, fly
    const sn = Math.sin(t * 5.2) * (1 - sq), fall = K(t, GH + 0.02, HIT, 'power2.in'), out = clamp((t - HIT) / 0.34), eo = E('power1.in')(out);
    const ky = Y[1] + 0.62 - fall * 1.15 + menu.position.y, long = 1 + sn * 0.03 + sq * 0.26;
    T3.at(kar, lerp(0, 1.2, eo), ky + eo * 2.2 + Math.sin(out * PI) * 1.4, lerp(0.55, 17.5, eo));
    kar.rotation.set(out * 9, out * 3, sn * 0.02 + fall * -0.35 + out * 5);
    kb.scale.set(long, (1 + sn * 0.07 - sq * 0.08) * 1.1, 1.1);
    al[0].rotation.set(0, 0, -2.4 - sq * 0.7);
    al[1].rotation.set(-0.9 + out * 3, 0, 1.2 + sq * 1.2 + (fall > 0 ? Math.sin(t * 50) * 0.7 : 0));
    ll[0].rotation.set(0, 0, 1.45 + (fall > 0 ? Math.sin(t * 46) * 0.6 : 0));
    ll[1].rotation.set(0.2, 0, 1.75 + Math.sin(t * 4) * 0.12 + (fall > 0 ? Math.cos(t * 46) * 0.6 : 0));
    gl.forEach((g) => { g.position.y = 0.2 + fall * 0.3; });
    zs.forEach((z, i) => { const p = (t * 0.9 + i / 3) % 1; T3.at(z, -0.7 + p * 1.5 + Math.sin(p * 7) * 0.15, Y[1] + 1.1 + p * 1.6, 1.3); z.rotation.set(0, Math.sin(t * 3 + i) * 0.4, 0.15 + Math.sin(p * 9) * 0.2); z.scale.setScalar(sq > 0 ? Math.max(0, 1 - sq * 2) : Math.sin(p * PI)); });
    // ---- trapdoor
    const op = K(t, GH - 0.02, GH + 0.12, 'power3.in'), cl = K(t, HIT + 0.16, HIT + 0.34, 'back.out(2)');
    trap.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * -(op - cl) * 1.25 + F2.ring(t, GH + 0.12, 0.1, 30, 6) * (i ? 1 : -1); g.position.y = Y[1] - 0.11 + menu.position.y; });
    dead.visible = t < HIT;
    // ---- glove
    const g0 = K(t, HIT - 0.07, HIT + 0.02, 'power2.out'), g1 = K(t, HIT + 0.14, 2.6, 'power2.inOut'), gz = lerp(-2.2, 3.6, g0 - g1 * 0.85) + F2.ring(t, HIT + 0.02, 0.5, 30, 6);
    gv.visible = coil.visible = t > HIT - 0.08;
    T3.at(gv, 0, ky + 0.1 - out * 0.2, gz);
    gv.rotation.z = F2.ring(t, HIT, 0.4, 22, 5);
    for (let i = 0; i < 12; i++) coil.put(i, 0, ky + 0.1 + Math.sin(i * 0.8 + t * 30) * 0.03, lerp(-0.6, gz - 1.3, i / 11), 0, 0.1, 0, 1);
    coil.done();
    pow.draw(st.cam, t - HIT, { y: ky, z: 1.6, pow: 2.4 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28, q = t - HIT, e = 1 - Math.exp(-Math.max(0, q) * 7); pf.face(st.cam, i, Math.cos(a) * e * 2.2, ky + Math.sin(a) * e * 1.6, 1.3, q > 0 ? 0.8 + e * 1.2 : 0, 0xffffff, clamp(0.9 - q * 2.4)); }
    pf.done();
    T3.cam(st.cam, [
      { t: 0, p: [3.2, 7.4, 22], l: [0, 4.4, 0], fov: 33, roll: 0.07 },
      { t: 0.4, p: [1.0, 5.9, 23.4], l: [0, 5.1, 0], fov: 32, roll: 0.01, ease: 'power2.out' },
      { t: JG - 0.1, p: [-1.2, 4.9, 17.6], l: [0, 4.7, 0], fov: 33, roll: -0.02, ease: 'power1.inOut' },
      { t: GH, p: [-0.4, 5.0, 18.6], l: [0, 4.6, 0], fov: 34, roll: 0.02, ease: 'power2.out' },
      { t: HIT + 0.04, p: [0, 4.8, 20.4], l: [0, 4.8, 0], fov: 34, roll: 0, ease: 'power2.in' },
      { t: 2.6, p: [0.6, 5.2, 23.6], l: [0, 5.0, 0], fov: 32, roll: -0.02, ease: 'power2.out' },
    ], lt, F2.shakes(lt, [[JG, 0.1, 0.2], [GH + 0.1, 0.12, 0.2], [HIT, 0.36, 0.35]]));
    st.render(lt, { flash: lt > HIT && lt < HIT + 0.04 ? 0.35 : 0 });
  };
});
