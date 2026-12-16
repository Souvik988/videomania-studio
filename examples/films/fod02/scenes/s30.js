//! canvas=gl,ui bg=#1a0508
/* s30 · 90.06–93.44 · "Lekin is price pe sirf pehle pachaas customers ko milega."
   STYLE: BRASS AND VELVET, a cloakroom. Fifty hooks, fifty numbered tokens.
   · 0.00 an empty rack, engraved numbers 1–50 (₹5,000 on the header)    · 0.52 (price) a tray tips: fifty tokens fall like rain
   · 1.04–2.20 they find their hooks in a wave, ching ching ching; counter 00 → 50
   · 2.26 (customers) the last hook takes token 50, the rack lights up     · 2.58 (ko) one more comes: 51. No hook. It bounces off
   · 2.84 (milega) falls past the lens, and a brass shutter drops: BAS 50 */
G3.scene('s30', 3.38, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 33, bg: 0x1a0508, exposure: 1.06, bloom: 0.26, th: 1.05, vig: 0.42, grain: 0.02, ca: 0.001 });
  const S = st.scene, ui = c('ui'), r = R(30);
  F2.light(S, 'gold', { i: 0.95, key: 0xfff0cf, keyI: 2.5, keyP: [-5, 9, 11], sh: 9, hemi: 0.3, map: 2048 });
  const sweep = F2.point(S, 0xffffff, 60, 14, -6, 0, 4);
  const gold = (o = {}) => T3.pbr(0xf6b836, { m: 0.82, r: 0.24, cc: 0.5, env: 1.5, em: 0xb06a08, ei: 0.32, ...o });

  // ------------------------------------------------------------ velvet wall, walnut rack, brass frame
  const vel = T3.ctex(512, 512, (x, w, h) => { x.fillStyle = '#7d1020'; x.fillRect(0, 0, w, h); const q = R(4); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${q() > 0.5 ? '255,120,120' : '20,0,4'},${q() * 0.13})`; x.fillRect(q() * w, q() * h, 1.5, 5); } }, { repeat: [4, 6] });
  const wall = T3.plane(40, 50, T3.pbr(0xffffff, { map: vel.tex, r: 1, env: 0.35 }));
  wall.receiveShadow = true;
  S.add(T3.at(wall, 0, 0, -0.9));
  for (let i = 0; i < 18; i++) { const f = T3.cyl(0.75, 0.75, 50, T3.pbr(0x6a0c1a, { r: 1, env: 0.3 }), 20); T3.at(f, -13 + i * 1.55, 0, -1.5); S.add(f); }
  const RK = new THREE.Group(), wd = F2.wood({ a: '#5a2d14', b: '#2c1206', seed: 3 });
  RK.add(T3.box(6.5, 9.6, 0.4, 0.12, wd));
  [[0, 4.86, 6.9, 0.24], [0, -4.86, 6.9, 0.24], [-3.34, 0, 0.24, 9.9], [3.34, 0, 0.24, 9.9]].forEach(([x, y, w, h]) => RK.add(T3.at(T3.box(w, h, 0.62, 0.08, gold()), x, y, 0.05)));
  S.add(RK);
  const hd = T3.ctex(1200, 300, (x, w, h) => { x.fillStyle = '#f3bd45'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a2d05'; x.lineWidth = 10; x.strokeRect(22, 22, w - 44, h - 44); F2.txt(x, '₹5,000 / mahina', w / 2, 115, 128, { col: '#3a1a02', maxW: 1080 }); F2.txt(x, 'PEHLE 50 CUSTOMERS', w / 2, 222, 76, { col: '#8b1520', maxW: 1040 }); });
  const HD = T3.grp(T3.box(6.0, 1.5, 0.3, 0.1, gold()), T3.at(T3.plane(5.8, 1.38, T3.pbr(0xffffff, { map: hd.tex, r: 0.9, env: 0.15 })), 0, 0, 0.16));
  T3.at(HD, 0, 5.95, 0.2);
  S.add(HD);

  // ------------------------------------------------------------ 50 hooks (5 × 10) with engraved numbers behind them
  const HP = Array.from({ length: 50 }, (_, i) => [-2.4 + (i % 5) * 1.2, 4.15 - Math.floor(i / 5) * 0.91]);
  const numT = T3.ctex(1300, 1920, (x, w, h) => { x.clearRect(0, 0, w, h); HP.forEach(([a, b], i) => F2.txt(x, String(i + 1), w / 2 + a * 200, h / 2 - b * 200 + 66, 54, { col: 'rgba(255,205,110,.5)' })); });
  S.add(T3.at(T3.plane(6.5, 9.6, new THREE.MeshStandardMaterial({ map: numT.tex, transparent: true, roughness: 0.5 })), 0, 0, 0.21));
  const hook = F2.inst(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), gold(), 50), ball = F2.inst(new THREE.SphereGeometry(0.07, 14, 10), gold(), 50);
  HP.forEach(([x, y], i) => { hook.put(i, x, y, 0.4, PI / 2 - 0.25, 0, 0, 1); ball.put(i, x, y + 0.05, 0.61, 0, 0, 0, 1); });
  hook.done();
  ball.done();
  S.add(hook, ball);

  // ------------------------------------------------------------ tokens: a disc with a hole, its number struck in relief. one atlas, one mesh each
  const ds = new THREE.Shape();
  ds.absarc(0, 0, 0.4, 0, PI * 2);
  const ho = new THREE.Path();
  ho.absarc(0, 0.27, 0.062, 0, PI * 2);
  ds.holes.push(ho);
  const tg = new THREE.ExtrudeGeometry(ds, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 36 });
  tg.translate(0, -0.27, -0.035);
  const rim = new THREE.TorusGeometry(0.35, 0.02, 8, 40);
  const mkT = (n, red) => {
    const t = T3.ctex(220, 220, (x, w, h) => { x.clearRect(0, 0, w, h); F2.txt(x, String(n), w / 2, h / 2 + 26, n > 50 ? 112 : 122, { col: red ? '#fff3e0' : '#4a2202', maxW: 180 }); });
    const m = red ? T3.pbr(0xd0202c, { r: 0.22, cc: 1, env: 1 }) : gold(), g = T3.grp(T3.mesh(tg, m), T3.at(T3.mesh(rim, m), 0, -0.27, 0.05), T3.at(T3.plane(0.8, 0.8, new THREE.MeshStandardMaterial({ map: t.tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -3 })), 0, -0.27, 0.062));
    S.add(g);
    return g;
  };
  const order = Array.from({ length: 50 }, (_, i) => i), tok = order.map((i) => mkT(i + 1)), seed = order.map(() => [r(), r(), r(), r()]);
  const X51 = mkT(51, true);
  X51.scale.setScalar(1.7);
  const A0 = T.price - 0.06, land = order.map((i) => lerp(T.sirf - 0.06, T.customers - 0.12, Math.pow(i / 49, 0.82))), L50 = land[49];
  // ------------------------------------------------------------ the shutter that ends it
  const SHW = T3.grp(T3.box(7.2, 2.5, 0.4, 0.12, gold({ r: 0.32 }))), st2 = T3.ctex(1400, 480, (x, w, h) => { x.clearRect(0, 0, w, h); F2.txt(x, 'BAS 50', w / 2, h / 2 + 16, 330, { col: '#5d0d16', maxW: 1200 }); });
  for (let i = 0; i < 14; i++) SHW.add(T3.at(T3.ball(0.1, gold(), 14), -3.3 + (i % 7) * 1.1, i < 7 ? 1.08 : -1.08, 0.22));
  SHW.add(T3.at(T3.plane(6.2, 2.1, T3.pbr(0xffffff, { map: st2.tex, tr: true, r: 0.4 })), 0, 0, 0.215));
  S.add(SHW);
  const chain = F2.inst(new THREE.TorusGeometry(0.16, 0.045, 8, 20), gold(), 60);
  S.add(chain);
  const sp = F2.burst(130, { seed: 3, sp: 9, g: 9, size: 0.09, life: 0.7, col: [0xffe08a, 0xffffff] }), sp2 = F2.burst(60, { seed: 8, sp: 6, g: 9, size: 0.08, life: 0.5, col: [0xff8a7a, 0xffe08a] }), star = F2.puffs(10, { kind: 'star' }), bulbs = F2.inst(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), 56, { shadow: false });
  S.add(sp, sp2, star, bulbs);
  const BP = Array.from({ length: 56 }, (_, i) => { const u = i / 56 * 33.2; return u < 6.7 ? [-3.35 + u, 4.86] : u < 16.6 ? [3.34, 4.86 - (u - 6.7) * 0.98] : u < 23.3 ? [3.35 - (u - 16.6), -4.86] : [-3.34, -4.86 + (u - 23.3) * 0.98]; });

  return (lt) => {
    // ---- fifty falls: out of the top, tumbling, drawn to a hook, swing on it
    let n = 0;
    tok.forEach((g, i) => {
      const [a, b, d, e] = seed[i], t1 = land[i], t0 = Math.max(A0, t1 - 0.62 - a * 0.2), p = clamp((lt - t0) / (t1 - t0)), [hx, hy] = HP[i];
      g.visible = lt > t0;
      if (!g.visible) return;
      if (p < 1) {
        const q = E('power1.in')(p), m = K(p, 0.55, 1, 'power2.inOut'), fx = (b - 0.5) * 6, fz = 3.4 + d * 1.6;
        g.position.set(lerp(fx, hx, m), lerp(9.5 + e * 2, hy + 0.05, q), lerp(fz, 0.56, m));
        g.rotation.set((1 - p) * (8 + a * 6), (1 - p) * (b * 14 - 7), (1 - p) * 4);
      } else {
        n++;
        const s = lt - t1;
        g.position.set(hx, hy + 0.05, 0.56);
        g.rotation.set(Math.exp(-s * 4) * Math.abs(Math.sin(s * 16)) * 0.35, 0, Math.exp(-s * 2.6) * Math.sin(s * 15) * (i % 2 ? 0.6 : -0.6) + F2.ring(lt, T.ko, 0.16, 26, 5) * (i % 2 ? 1 : -1) + F2.ring(lt, T.milega + 0.12, 0.3, 30, 5) * (i % 2 ? 1 : -1));
      }
    });
    // ---- number 51 looks for a hook, hits the rack, falls at us
    const q = lt - (T.ko - 0.5), h = lt - T.ko;
    X51.visible = q > 0 && h < 1.1;
    if (h < 0) { const p = clamp(q / 0.5); X51.position.set(lerp(2.5, 0.3, p), lerp(8, 1.0, E('power2.in')(p)), lerp(5, 0.9, p)); X51.rotation.set((1 - p) * 8, (1 - p) * 5, 0.1); } else { X51.position.set(0.3 - h * 1.4, 1.0 + h * 3.4 - h * h * 15, 0.9 + h * 8.5); X51.rotation.set(h * 9, h * 3, h * 5); }
    sp2.draw(st.cam, h, { x: 0.3, y: 0.8, z: 0.9, pow: 2.2 });
    // ---- fifty are home
    const win = lt - L50, w = K(lt, L50, L50 + 0.1);
    sp.draw(st.cam, win, { x: HP[49][0], y: HP[49][1], z: 0.9, pow: 2.4 });
    for (let i = 0; i < 56; i++) { const on = win > 0 ? (i + Math.floor(lt * 16)) % 4 < 2 : i / 56 < n / 50; bulbs.put(i, BP[i][0], BP[i][1], 0.42, 0, 0, 0, 1); bulbs.col(i, on ? 0xffe6a0 : 0x6a3a14, on ? 1.9 : 0.6); }
    bulbs.done();
    for (let i = 0; i < 10; i++) { const k = Math.floor(r.length ? 0 : (i * 7 + Math.floor(lt * 6 + i) * 3) % 50), v = Math.max(0, Math.sin(lt * 18 + i * 2)); star.face(st.cam, i, HP[k][0] + 0.15, HP[k][1] - 0.15, 1.0, k < n ? v * 0.9 : 0, 0xfff2cc, 2.2); }
    star.done();
    sweep.position.x = Math.sin(lt * 2.2) * 5;
    sweep.position.y = Math.cos(lt * 1.7) * 4;
    // ---- the shutter on chains
    const d = K(lt, T.milega - 0.1, T.milega + 0.12, 'power4.in'), j = F2.ring(lt, T.milega + 0.12, 0.3, 24, 6), sy = lerp(11, 0.2, d) + Math.abs(j);
    T3.at(SHW, 0, sy, 1.5);
    SHW.rotation.set(j * 0.2, 0, j * 0.06 - 0.03 * d);
    for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); chain.put(i, s * 2.9, sy + 1.35 + k * 0.26, 1.5, 0, k % 2 ? PI / 2 : 0, 0, 1); }
    chain.done();
    RK.rotation.z = F2.ring(lt, T.ko, 0.006, 40, 8) + j * 0.01;
    T3.cam(st.cam, [
      { t: 0, p: [2.6, 5.0, 9.0], l: [0.2, 5.3, 0], fov: 33, roll: 0.05 },
      { t: T.is, p: [0.8, 4.6, 12.4], l: [0, 4.6, 0], fov: 34, roll: 0, ease: 'power2.out' },
      { t: T.sirf, p: [-2.2, 2.0, 17.0], l: [0, 1.6, 0], fov: 37, roll: -0.03, ease: 'power1.inOut' },
      { t: T.pachaas, p: [2.0, -0.4, 19.0], l: [0, 0.8, 0], fov: 37, roll: 0.03, ease: 'power1.inOut' },
      { t: T.customers, p: [0.4, 0.4, 20.6], l: [0, 1.0, 0], fov: 37, roll: 0, ease: 'power2.inOut' },
      { t: T.ko, p: [0.2, 0.6, 17.6], l: [0, 0.8, 0], fov: 37, roll: 0, ease: 'power2.inOut' },
      { t: T.milega + 0.12, p: [0, 0.2, 20.4], l: [0, 0.8, 0], fov: 37, roll: 0, ease: 'power3.out' },
      { t: 3.38, p: [0, 0.4, 18.6], l: [0, 0.6, 0], fov: 37, roll: 0.01, ease: 'power1.out' },
    ], lt, F2.shakes(lt, [[T.ko, 0.14, 0.2], [T.milega + 0.12, 0.34, 0.35], ...land.filter((_, i) => i % 7 === 0).map((t) => [t, 0.03, 0.08])]));
    st.render(lt, { flash: lt > L50 && lt < L50 + 0.034 ? 0.2 : 0 });
    // ---- the counter, bottom centre above the captions: a two-drum mechanical counter
    ui.clearRect(0, 0, 1080, 1920);
    const ck = K(lt, A0, A0 + 0.16, 'back.out(1.8)') * (1 - K(lt, T.milega - 0.06, T.milega + 0.04));
    if (ck > 0) {
      ui.save(); ui.translate(540, 1530); ui.scale(ck, ck);
      ui.fillStyle = '#f3bd45'; ui.beginPath(); ui.roundRect(-250, -100, 500, 200, 34); ui.fill();
      ui.fillStyle = '#2b0a0e'; ui.beginPath(); ui.roundRect(-232, -82, 464, 164, 24); ui.fill();
      ui.beginPath(); ui.roundRect(-232, -82, 464, 164, 24); ui.clip();
      const pulse = win > 0 && win < 0.3 ? 1 + Math.sin(win * 30) * 0.08 : 1;
      F2.txt(ui, `${String(n).padStart(2, '0')}/50`, 0, 8, 142 * pulse, { col: n === 50 ? '#ffe27a' : '#fff3dc', maxW: 430 });
      const g = ui.createLinearGradient(0, -82, 0, 82); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ui.fillStyle = g; ui.fillRect(-232, -82, 464, 164);
      ui.restore();
    }
  };
});
