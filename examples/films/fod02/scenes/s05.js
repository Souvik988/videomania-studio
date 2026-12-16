//! canvas=gl,ui bg=#f6c46a
/* s05 · 8.32–12.02 · "Table chaar pe… chaalees minute se intezaar."
   STYLE: BLOCKY TOY WORLD. One table, forty minutes, in three seconds.
   · 0.21 the number stand TABLE 4 is slammed down between two hungry families; forks bang on the table in rhythm
   · 1.30–2.15 time-lapse: the sun races across the window, the clock spins, beards grow, cobwebs join the chairs, dust settles
   · 2.23 a concrete 40 falls from the sky, snaps the table in half and throws everybody into the air
   · 2.60 MINUTE drops on top; the only thing still standing is the glass of water */
G3.scene('s05', 3.7, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 36, bg: 0xf2b45a, exposure: 1.0, bloom: 0.16, th: 1.2, vig: 0.22, grain: 0.012 });
  const S = st.scene, ui = c('ui'), r = R(23);
  const sun = F2.light(S, 'soft', { i: 0.42, key: 0xfff0d0, keyI: 2.5, keyP: [7, 10, 6], sh: 11, hemi: 0.5 });

  // ------------------------------------------------------------ the room
  const floor = T3.plane(40, 30, new THREE.MeshPhysicalMaterial({ map: F2.tiles('#e8dcc0', '#c9572f', 8, [3, 2.4]), roughness: 0.45, clearcoat: 0.3 }));
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  S.add(floor);
  const wall = T3.plane(40, 22, T3.pbr(0x2f9e93, { r: 0.95, env: 0.5 })), dado = T3.box(40, 3, 0.3, 0.05, T3.pbr(0xf4e2bd, { r: 0.8 }));
  T3.at(wall, 0, 11, -6);
  wall.receiveShadow = true;
  T3.at(dado, 0, 1.5, -5.9);
  S.add(wall, dado);
  // a window whose sky runs through the night
  const win = new THREE.Group(), sky = T3.ctex(256, 320, (x, w, h, k = 0) => {
    const d = (k * 3.2) % 1, day = Math.sin(d * PI * 2) * 0.5 + 0.5, g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgb(${lerp(10, 90, day)},${lerp(14, 180, day)},${lerp(50, 245, day)})`);
    g.addColorStop(1, `rgb(${lerp(60, 255, day)},${lerp(30, 214, day)},${lerp(90, 150, day)})`);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = day > 0.5 ? '#fff3b0' : '#e9eeff';
    x.beginPath();
    x.arc(((d * 2) % 1) * (w + 80) - 40, 120 - Math.sin(((d * 2) % 1) * PI) * 70, 30, 0, 7);
    x.fill();
  });
  win.add(T3.at(T3.box(4.2, 5, 0.3, 0.08, T3.pbr(0xfff3d6, { r: 0.6 })), 0, 0, 0), T3.at(T3.plane(3.7, 4.5, T3.flat(0xffffff, { map: sky.tex })), 0, 0, 0.17), T3.at(T3.box(0.16, 4.5, 0.1, 0.02, T3.pbr(0xfff3d6)), 0, 0, 0.2), T3.at(T3.box(3.7, 0.16, 0.1, 0.02, T3.pbr(0xfff3d6)), 0, 0, 0.2));
  T3.at(win, -3.4, 8.9, -5.8);
  S.add(win);
  const clk = new THREE.Group(), cf = T3.cyl(1.5, 1.5, 0.3, T3.pbr(0xe8452b, { r: 0.4, cc: 0.5 }), 40), cd = T3.cyl(1.28, 1.28, 0.32, T3.pbr(0xfffaf0, { r: 0.5 }), 40);
  cf.rotation.x = cd.rotation.x = PI / 2;
  clk.add(cf, cd);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, t = T3.box(0.08, i % 3 ? 0.16 : 0.3, 0.05, 0.01, T3.pbr(0x24211f)); T3.at(t, Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0.18); t.rotation.z = -a; clk.add(t); }
  const hh = new THREE.Group(), mh = new THREE.Group();
  hh.add(T3.at(T3.box(0.14, 0.7, 0.05, 0.02, T3.pbr(0x24211f)), 0, 0.3, 0.2));
  mh.add(T3.at(T3.box(0.09, 1.02, 0.05, 0.02, T3.pbr(0xc01f2c)), 0, 0.46, 0.24));
  clk.add(hh, mh);
  T3.at(clk, 2.9, 9.4, -5.7);
  S.add(clk);

  // ------------------------------------------------------------ the table, already sawn in two (nobody knows yet)
  const wd = F2.wood({}), half = [-1, 1].map((s) => { const g = new THREE.Group(); g.add(T3.at(T3.box(2.8, 0.26, 3.2, 0.05, wd), s * 1.4, 0, 0)); [-1.2, 1.2].forEach((z) => g.add(T3.at(T3.box(0.24, 2.4, 0.24, 0.04, T3.pbr(0x4a2c17, { r: 0.8 })), s * 2.4, -1.3, z))); T3.at(g, 0, 2.6, 0); S.add(g); return g; });
  const stand = new THREE.Group(), face = T3.ctex(512, 512, (x, w, h) => { x.fillStyle = '#c01f2c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffe9b8'; x.lineWidth = 16; x.strokeRect(22, 22, w - 44, h - 44); F2.txt(x, 'TABLE', w / 2, 104, 92, { col: '#ffe9b8' }); F2.txt(x, '4', w / 2, 306, 330, { col: '#fff' }); });
  stand.add(T3.at(T3.box(1.9, 1.9, 0.22, 0.08, T3.pbr(0x8d1420, { r: 0.4, cc: 0.4 })), 0, 1.15, 0), T3.at(T3.plane(1.76, 1.76, T3.flat(0xffffff, { map: face.tex, tm: false })), 0, 1.15, 0.115), T3.at(T3.box(1.1, 0.2, 0.7, 0.05, F2.brass()), 0, 0.1, 0));
  S.add(stand);
  const glass = T3.cyl(0.24, 0.19, 0.62, new THREE.MeshPhysicalMaterial({ color: 0xcfeaff, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 }), 24);
  S.add(glass);
  const plates = [-1.8, -0.2, 1.8].map((x) => { const g = T3.grp(T3.cyl(0.52, 0.4, 0.08, T3.pbr(0xf3f5f7, { r: 0.25, cc: 0.6 }), 30)); S.add(g); g.x = x; return g; });

  // ------------------------------------------------------------ the guests. Every one has a beard waiting inside the chin
  const P = [[-4.1, -0.4, PI / 2 - 0.25, { shirt: 0x2f7de0, hairKind: 'flat', hair: 0x2a1d16 }], [4.1, -0.4, -PI / 2 + 0.25, { shirt: 0xd9336f, hairKind: 'bun', hair: 0x1d1412, skin: 0xc98a5a }], [-1.75, -2.9, 0.12, { shirt: 0xf2b61f, hairKind: 'spike', hair: 0x3b2a20 }], [1.75, -2.9, -0.12, { shirt: 0x18a37a, hairKind: 'cap', hair: 0x24211f, skin: 0xa86b3f }]].map(([x, z, ry, o], i) => {
    const a = BLK.avatar({ face: 'flat', ...o });
    const hd = a.head || a.parts?.head, b = new THREE.Group(), bm = T3.knit([0x8a5a35, 0xd8d0c4, 0xb9703a, 0xeeeae2][i]);
    const g = a.g || a;
    g.rotation.y = ry;
    S.add(g);
    b.add(T3.at(T3.box(1.2, 1, 0.5, 0.08, bm), 0, -0.5, 0));
    T3.at(b, 0, 0.3, 0.5);
    (hd || g).add(b);
    // chair block behind
    const ch = T3.grp(T3.at(T3.box(2.4, 0.3, 2.2, 0.08, T3.pbr(0xe8452b, { r: 0.4, cc: 0.4 })), 0, 1.05, 0), T3.at(T3.box(2.4, 2.4, 0.3, 0.08, T3.pbr(0xe8452b, { r: 0.4, cc: 0.4 })), 0, 2.3, -1));
    ch.rotation.y = ry;
    T3.at(ch, x, 0, z);
    S.add(ch);
    return { a, g, x, z, ry, b, ch, i };
  });
  const setFace = (o, f) => { if (o.cf !== f) { o.cf = f; (o.a.setFace || o.a.face || (() => {}))(f); } };
  // cobwebs
  const web = T3.ctex(512, 512, (x) => { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; const rr = R(3); for (let i = 0; i <= 8; i++) { const a = (i / 8) * (PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); x.stroke(); } for (let k = 1; k < 11; k++) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * (PI / 2), d = k * 44 + rr() * 10, q = a - PI / 32; if (i) x.quadraticCurveTo(Math.cos(q) * d * 0.9, Math.sin(q) * d * 0.9, Math.cos(a) * d, Math.sin(a) * d); else x.moveTo(d, 0); } x.stroke(); } });
  const webs = [[-2.6, 6.3, -2.6, 2.6, 0], [2.6, 6.3, -2.6, 2.6, 1], [-0.9, 4.6, 0.4, 1.8, 0]].map(([x, y, z, s, f]) => { const m = T3.plane(s, s, T3.flat(0xffffff, { map: web.tex, tr: true, ds: 1 })); T3.at(m, x, y, z); m.scale.x = f ? -1 : 1; m.material.opacity = 0; S.add(m); return m; });
  const spider = T3.grp(T3.ball(0.2, T3.pbr(0x17141a, { r: 0.4 }), 16), ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => { const l = T3.box(0.36, 0.04, 0.04, 0.01, T3.pbr(0x17141a)); l.rotation.z = s * (0.5 - i * 0.2); return T3.at(l, s * 0.28, 0.04 - i * 0.03, -0.12 + i * 0.08); }))), thr = T3.cyl(0.012, 0.012, 1, T3.flat(0xffffff), 6);
  S.add(spider, thr);

  // ------------------------------------------------------------ the 40
  const conc = T3.pbr(0xf2b61f, { r: 0.35, cc: 0.7 }), side = T3.pbr(0xc01f2c, { r: 0.4, cc: 0.5 }), forty = T3.text('40', { size: 2.9, depth: 1.3, bevel: 0.1, mat: conc, side, gap: 0.12 }), mn = T3.text('MINUTE', { size: 0.92, depth: 0.6, bevel: 0.05, mat: T3.pbr(0xffffff, { r: 0.3, cc: 0.7 }), side: T3.pbr(0x1d2a4a, { r: 0.4 }), gap: 0.06 });
  S.add(forty, mn);
  const chips = F2.inst(new THREE.BoxGeometry(0.22, 0.12, 0.3), F2.wood({}), 60), ck = Array.from({ length: 60 }, () => [r() * 6.28, 1.5 + r() * 6, 3 + r() * 7, r() * 9]), dust = F2.puffs(26, { kind: 'smoke', add: false, op: 0.9 }), dk = Array.from({ length: 26 }, (_, i) => [(i / 26) * 6.28, 1 + r(), r()]);
  S.add(chips, dust);

  const HIT = T.chaalees, M2 = T.minute + 0.22;
  let skyK = -1;
  return (lt) => {
    const lapse = K(lt, 1.15, 2.15, 'power1.inOut'), t = lt - HIT, hit = t > 0, fly = hit ? Math.max(0, 17 * t - 15.5 * t * t) : 0;
    // ---- window, clock and sun run away
    const sk = Math.floor(lapse * 60) / 60;
    if (sk !== skyK) { skyK = sk; sky.redraw(sk); }
    mh.rotation.z = -lapse * PI * 2 * 9 - lt * 0.2;
    hh.rotation.z = -1.2 - lapse * PI * 2 * 0.75;
    const sa = lapse * PI * 2 * 3.2;
    sun.position.set(7 * Math.cos(sa), 10, 6 + Math.sin(sa) * 2);
    sun.intensity = lerp(2.5, 1.2 + 1.4 * (0.5 + 0.5 * Math.sin(sa + PI / 2)), lapse > 0 && lapse < 1 ? 1 : 0);
    // ---- fists and forks on the table, on the beat
    const beat = lt < 1.2 ? Math.abs(Math.sin(lt * PI * 4.2)) : 0;
    P.forEach((o) => {
      const j = fly * (0.8 + (o.i % 2) * 0.35), g = o.g;
      T3.at(g, o.x + Math.sign(o.x) * (hit ? Math.min(1.6, t * 4) : 0), -1.0 + j + beat * 0.12 * ((o.i % 2) ? 1 : 0.6), o.z - (hit ? Math.min(1.4, t * 3) : 0));
      g.rotation.set(hit ? -Math.min(0.5, t * 2) * (1 - K(lt, HIT + 0.55, HIT + 0.8)) : 0, o.ry, Math.sin(lt * 2 + o.i) * 0.02 + (hit ? Math.sin(t * 9 + o.i) * 0.2 * Math.exp(-t * 2) : 0));
      const arm = lt < 1.2 ? -1.25 - beat * 0.5 : hit ? -2.9 * clamp(t * 6) * Math.exp(-Math.max(0, t - 0.6) * 1.4) - 0.5 : -0.9;
      ['armL', 'armR'].forEach((k, q) => { const m = o.a[k]; if (m) m.rotation.x = arm * (q ? 1 : 0.94); });
      ['legL', 'legR'].forEach((k) => { if (o.a[k]) o.a[k].rotation.x = hit ? -0.6 : -1.45; });
      o.b.scale.set(clamp(lapse * 6), Math.max(0.001, lapse * [2.3, 1.4, 1.9, 2.7][o.i]), clamp(lapse * 6));
      o.b.rotation.x = hit ? -Math.min(1.1, t * 7) * Math.exp(-t * 1.5) : Math.sin(lt * 3 + o.i) * 0.04;
      setFace(o, hit ? 'shock' : lapse > 0.75 ? 'flat' : lt < 1.15 ? 'angry' : 'flat');
      T3.at(o.ch, o.x * 1.06, 0, o.z * 1.06);
    });
    // ---- the stand
    const sd = K(lt, T.table - 0.2, T.table, 'power4.in'), sj = F2.ring(lt, T.table, 0.3, 30, 9);
    T3.at(stand, -0.1 + (hit ? t * 5 : 0), lerp(13, 2.73, sd) + (hit ? 9 * t - 16 * t * t : 0), 0.6 + (hit ? t * 5 : 0));
    stand.scale.set(1 + sj * 0.4, 1 - sj * 0.6, 1 + sj * 0.4);
    stand.rotation.set(hit ? -t * 8 : 0, 0, hit ? -t * 5 : 0);
    plates.forEach((g, i) => { T3.at(g, g.x + (hit ? (i - 1) * t * 4 : 0), hit ? Math.max(0.06, 2.8 + (6 + i) * t - 17 * t * t) : 2.78 + beat * 0.14, i === 1 ? -0.9 : 0.7); g.rotation.set(hit ? t * (7 + i) : 0, 0, hit ? t * 5 : 0); });
    T3.at(glass, 1.0, hit ? 3.04 - K(lt, HIT, HIT + 0.12) * 2.7 : 3.04, 1.35);
    // ---- the table folds
    half.forEach((g, i) => { const s = i ? 1 : -1, k = hit ? E('bounce.out')(clamp(t / 0.35)) : 0; g.rotation.z = s * k * 0.62; T3.at(g, s * k * 0.35, 2.6 - k * 1.25 - beat * 0.03, 0); });
    // ---- webs and the spider
    const wk = K(lt, 1.6, 2.05);
    webs.forEach((m, i) => { m.material.opacity = wk * 0.85 * (hit ? Math.max(0, 1 - t * 6) : 1); m.scale.y = 0.6 + wk * 0.4; });
    const sy = lerp(13, 5.6, K(lt, 1.7, 2.15, 'back.out(1.2)')) + (hit ? t * 30 : 0);
    T3.at(spider, 0.75, sy, 1.4);
    T3.at(thr, 0.75, sy + 5, 1.4);
    thr.scale.y = 10;
    spider.visible = thr.visible = lt > 1.6 && lt < 2.7;
    // ---- 40 · MINUTE
    const f = K(lt, HIT - 0.22, HIT, 'power3.in'), fq = F2.ring(lt, HIT, 0.22, 28, 8);
    forty.visible = lt > HIT - 0.24;
    T3.at(forty, 0, lerp(19, 1.55, f) + Math.abs(fq) * 0.8, 1.2);
    forty.scale.set(1 + fq * 0.5, 1 - fq * 0.7, 1);
    forty.rotation.set(0, Math.sin(lt * 1.4) * 0.12, 0.04 + fq * 0.2);
    const m = K(lt, M2 - 0.18, M2, 'power3.in'), mq = F2.ring(lt, M2, 0.25, 30, 8);
    mn.visible = lt > M2 - 0.2;
    T3.at(mn, 0, lerp(17, 3.72, m), 1.9);
    mn.scale.set(1 + mq * 0.4, 1 - mq * 0.6, 1);
    mn.rotation.z = -0.05 + mq * 0.1;
    ck.forEach(([a, v, u, s], i) => { if (!hit || t > 1.2) { chips.hide(i); return; } chips.put(i, Math.cos(a) * v * t, Math.max(0.05, 2.6 + u * t - 14 * t * t), 0.8 + Math.sin(a) * v * t, t * s, t * s * 0.8, s, 1); });
    chips.done();
    dk.forEach(([a, v, q], i) => { if (!hit) { dust.hide(i); return; } const e = 1 - Math.exp(-t * 5); dust.face(st.cam, i, Math.cos(a) * (1.5 + e * 4.5 * v), 0.5 + q + e * 0.8, 1 + Math.sin(a) * (1 + e * 3), 1.6 + e * 2.6, 0xf3dcb4, clamp(1 - t * 0.9)); });
    dust.done();
    // ---- camera
    T3.cam(st.cam, [
      { t: 0, p: [3.4, 5.4, 19.5], l: [0, 4.2, 0], fov: 40, roll: 0.05 },
      { t: 0.3, p: [2.2, 6.2, 17.5], l: [0, 4.4, 0], fov: 38, roll: -0.02, ease: 'power3.out' },
      { t: 1.15, p: [0.4, 6.4, 16.8], l: [0, 4.9, 0], fov: 38, roll: 0, ease: 'power1.inOut' },
      { t: 2.1, p: [-2.6, 6.8, 16], l: [0, 5.3, 0], fov: 40, roll: 0.03, ease: 'power1.inOut' },
      { t: 2.3, p: [-1.2, 3.6, 18.5], l: [0, 4.5, 0], fov: 42, roll: -0.04, ease: 'power3.out' },
      { t: 3.7, p: [1.8, 3.8, 17.4], l: [0, 4.1, 0], fov: 39, roll: 0.02, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[T.table, 0.12, 0.25], [HIT, 0.7, 0.6], [M2, 0.35, 0.4]]));
    st.render(lt, { flash: hit && t < 0.04 ? 0.35 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
  };
});
