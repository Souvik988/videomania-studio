//! canvas=gl,ui bg=#0b0a0c
/* s11 · 24.98–28.46 · "Isliye unhe app mat do. Unhe SYSTEM do."
   STYLE: HYDRAULIC PRESS, shot like a test film.
   · 0.00 forty tonnes of hazard-striped steel; on the anvil a shiny little square: APP
   · 0.80 the ram comes down, the square squeals, bulges …   · 1.40 (do) it bursts into a thousand pieces of glass
   · 1.85 the ram leaves; the conveyor brings in a block the size of the machine: SYSTEM, engraved, with its own light inside
   · 2.55 the ram hits it at full speed. CLANG. The block does not move.
   · 2.80 (do) the PRESS gives up: head splits, columns bow, bolts fly, steam, sparks */
G3.scene('s11', 3.48, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 38, bg: 0x0e0d11, exposure: 1.1, bloom: 0.45, th: 1.0, vig: 0.45, grain: 0.04, ca: 0.0014, fog: [0x14110f, 0.018] });
  const S = st.scene, ui = c('ui'), r = R(8);
  const key = F2.light(S, 'kitchen', { i: 0.85, key: 0xfff0dc, keyI: 2.4, keyP: [-5, 10, 7], sh: 8, hemi: 0.3, map: 2048 });
  const warn = F2.point(S, 0xff7a1a, 40, 20, 4.2, 6.4, 2.4);

  // ------------------------------------------------------------ the hall
  const floor = T3.plane(40, 40, T3.pbr(0x3a3d42, { r: 0.4, m: 0.2, cc: 0.5, bump: T3.noiseTex(33, 0.8, [10, 10]), bs: 0.8 }));
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  const back = T3.plane(40, 20, T3.pbr(0x4d3226, { r: 0.95, bump: T3.noiseTex(34, 0.9, [8, 5]), bs: 1.6 }));
  T3.at(back, 0, 8, -7);
  back.receiveShadow = true;
  S.add(floor, back);
  const hz = (rep) => T3.ctex(256, 256, (x) => { x.fillStyle = '#f5b916'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#17171a'; for (let i = -2; i < 6; i++) { x.beginPath(); x.moveTo(i * 64, 256); x.lineTo(i * 64 + 32, 256); x.lineTo(i * 64 + 288, 0); x.lineTo(i * 64 + 256, 0); x.fill(); } const q = R(6); for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(${q() > 0.5 ? '60,40,20' : '200,200,200'},${q() * 0.35})`; x.fillRect(q() * 256, q() * 256, q() * 16, 1 + q() * 3); } }, { repeat: rep }).tex;
  const stl = F2.steel({ r: 0.34, env: 1.2 }), drk = F2.steel({ hex: 0x5c626b, r: 0.5 }), chrome = F2.steel({ r: 0.1, env: 1.8 }), yel = T3.pbr(0xf2b61f, { r: 0.45, cc: 0.4, bump: T3.noiseTex(35, 0.5, [4, 4]), bs: 0.6 });

  // ------------------------------------------------------------ the press: bed, two columns made of slices (so they can bow), crown, ram, head in two halves
  const press = new THREE.Group();
  S.add(press);
  const bed = T3.grp(T3.at(T3.box(7.4, 1.4, 4, 0.1, yel), 0, 0.7, 0), T3.at(T3.box(7.5, 0.4, 4.1, 0.04, T3.pbr(0xffffff, { map: hz([10, 0.6]), r: 0.5 })), 0, 1.5, 0));
  press.add(bed);
  const SL = 16, col = [-1, 1].map((s) => Array.from({ length: SL }, () => { const g = T3.grp(T3.cyl(0.36, 0.36, 0.56, chrome, 30), T3.cyl(0.4, 0.4, 0.06, drk, 30)); g.s = s; press.add(g); return g; }));
  const crown = T3.grp(T3.box(7.8, 1.7, 3.6, 0.12, yel), T3.at(T3.box(7.9, 0.36, 3.7, 0.04, T3.pbr(0xffffff, { map: hz([10, 0.6]), r: 0.5 })), 0, -0.72, 0), T3.at(T3.cyl(1.2, 1.2, 1.4, drk, 40), 0, 1.3, 0));
  press.add(crown);
  [-3.1, 3.1].forEach((x) => [-1, 1].forEach((z) => { const n = T3.cyl(0.3, 0.3, 0.3, stl, 6); T3.at(n, x, 0, z * 1.85); n.rotation.x = PI / 2; crown.add(n); }));
  const plateT = T3.ctex(1024, 220, (x, w, h) => { x.fillStyle = '#17171a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f5b916'; x.lineWidth = 10; x.strokeRect(16, 16, w - 32, h - 32); F2.txt(x, '40 TON PRESS', w / 2, h / 2 + 8, 120, { col: '#f5b916', maxW: 900 }); });
  crown.add(T3.at(T3.plane(4.2, 0.9, T3.flat(0xffffff, { map: plateT.tex })), 0, 0.16, 1.81));
  const ram = new THREE.Group(), rod = T3.cyl(0.62, 0.62, 5, chrome, 40);
  const halves = [-1, 1].map((s) => { const g = T3.grp(T3.at(T3.box(1.75, 0.9, 2.9, 0.06, stl), s * 0.875, 0, 0), T3.at(T3.box(1.76, 0.26, 2.95, 0.02, T3.pbr(0xffffff, { map: hz([3, 0.4]), r: 0.5 })), s * 0.875, -0.18, 0)); ram.add(g); return g; });
  ram.add(T3.at(rod, 0, 2.9, 0));
  press.add(ram);
  // gauge with a needle that will regret this
  const gauge = new THREE.Group(), gf = T3.ctex(256, 256, (x) => { x.fillStyle = '#fbf8ef'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.lineWidth = 18; x.strokeStyle = '#d8301f'; x.beginPath(); x.arc(128, 128, 92, -0.5, 0.75); x.stroke(); x.strokeStyle = '#222'; x.lineWidth = 6; for (let i = 0; i < 11; i++) { const a = 2.4 + i * 0.47; x.beginPath(); x.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84); x.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); x.stroke(); } F2.txt(x, 'TON', 128, 188, 34, { col: '#222' }); });
  const gb = T3.cyl(0.66, 0.66, 0.24, F2.brass(), 40), nd = T3.box(0.05, 0.46, 0.03, 0.01, T3.pbr(0xd8301f));
  gb.rotation.x = PI / 2;
  nd.geometry.translate(0, 0.18, 0);
  gauge.add(gb, T3.at(T3.mesh(new THREE.CircleGeometry(0.58, 40), T3.flat(0xffffff, { map: gf.tex })), 0, 0, 0.13), T3.at(nd, 0, 0, 0.16));
  T3.at(gauge, 2.75, 0.1, 1.95);
  crown.add(gauge);

  // ------------------------------------------------------------ APP: a glossy squircle with nothing inside
  const app = new THREE.Group(), at = T3.ctex(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff7ab8'); g.addColorStop(1, '#6a3cff'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(w / 2, 30, 330, 190, 0, 0, 7); x.fill(); F2.txt(x, 'APP', w / 2, h / 2 + 12, 210, { col: '#fff' }); });
  const body = F2.slab(2, 2, 0.6, 0.46, T3.pbr(0x8a4cff, { r: 0.12, cc: 1, env: 1.4 }), 0.06), af = T3.card(1.88, 1.88, 0.42, T3.pbr(0xffffff, { map: at.tex, r: 0.15, cc: 1, env: 0.7 }));
  app.add(body, T3.at(af, 0, 0, 0.306));
  S.add(app);
  const sh = F2.inst(new THREE.TetrahedronGeometry(0.17), T3.pbr(0xffffff, { r: 0.08, cc: 1, env: 1.5 }), 170), sk = Array.from({ length: 170 }, (_, i) => { sh.col(i, [0xff7ab8, 0x8a4cff, 0xffffff, 0x5a8cff][i % 4]); const a = r() * 6.28; return [Math.cos(a), r() * 0.8, Math.sin(a), 3 + r() * 11, r() * 12, 0.4 + r() * 1.3]; });
  S.add(sh);

  // ------------------------------------------------------------ SYSTEM: machined, engraved, lit from inside
  const sys = new THREE.Group(), gun = F2.steel({ hex: 0x7d8792, r: 0.3, env: 1.4 });
  sys.add(T3.box(5.0, 2.3, 2.7, 0.1, gun));
  const seams = [[0, 1.02, 1.36, 4.6, 0.06], [0, -1.02, 1.36, 4.6, 0.06], [-2.36, 0, 1.36, 0.06, 2.0], [2.36, 0, 1.36, 0.06, 2.0]].map(([x, y, z, w, h]) => { const m = T3.box(w, h, 0.05, 0.01, T3.glow(0x2cff9a, 2.4)); sys.add(T3.at(m, x, y, z)); return m; });
  const st3 = T3.text('SYSTEM', { size: 0.8, depth: 0.22, bevel: 0.026, mat: T3.pbr(0xffffff, { r: 0.18, cc: 1, em: 0x2cff9a, ei: 0.25 }), side: T3.pbr(0x0f5a38, { r: 0.3, em: 0x18c878, ei: 0.6 }), gap: 0.03 });
  T3.at(st3, 0, 0, 1.42);
  sys.add(st3);
  [[-2.25, 1.0], [2.25, 1.0], [-2.25, -1.0], [2.25, -1.0]].forEach(([x, y]) => { const b = T3.cyl(0.12, 0.12, 0.08, chrome, 6); b.rotation.x = PI / 2; sys.add(T3.at(b, x * 0.96, y * 0.84, 1.37)); });
  S.add(sys);
  const gl = F2.point(S, 0x2cff9a, 0, 16, 0, 1.2, 6.5);

  // ------------------------------------------------------------ violence
  const sp1 = F2.burst(90, { seed: 2, sp: 9, size: 0.1, col: [0xffc0e0, 0xc0a0ff] }), sp2 = F2.burst(220, { seed: 3, sp: 17, g: 12, size: 0.11, life: 1.0, cone: [-0.1, 0.9] }), steam = F2.puffs(34, { kind: 'smoke', add: false, op: 0.8 }), stk = Array.from({ length: 34 }, () => [r() * 6.28, 0.6 + r(), r(), r() > 0.5 ? 1 : -1]);
  const bolts = Array.from({ length: 18 }, () => { const b = T3.grp(T3.cyl(0.13, 0.13, 0.12, stl, 6), T3.at(T3.cyl(0.06, 0.06, 0.4, stl, 10), 0, -0.24, 0)); S.add(b); return { b, a: r() * 6.28, v: 4 + r() * 8, u: 3 + r() * 8, s: 6 + r() * 14, x: (r() - 0.5) * 6, y: 4 + r() * 3 }; });
  S.add(sp1, sp2, steam);

  const TOP = 1.7, CR = T.do, HIT = T.system, BRK = T.do2 + 0.02;
  return (lt) => {
    const tc = lt - CR, th = lt - HIT, tb = lt - BRK;
    // ---- where the ram is
    const sq = K(lt, 1.02, CR, 'power1.in');             // squeeze
    const appH = lt < CR ? lerp(2, 0.2, sq * sq) : 0.1;
    let y = lerp(7.0, TOP + 2 + 0.45, K(lt, 0.45, 1.02, 'power1.in'));
    if (lt >= 1.02) y = TOP + appH + 0.45;
    if (lt >= CR + 0.14) y = lerp(TOP + 0.55, 7.2, K(lt, CR + 0.14, 1.98, 'power2.inOut'));
    if (lt >= 2.2) y = lerp(7.2, TOP + 2.3 + 0.45, K(lt, 2.26, HIT, 'power3.in'));
    const jolt = th > 0 ? Math.exp(-th * 9) * Math.sin(th * 70) : 0, brk = tb > 0 ? E('power2.out')(clamp(tb / 0.5)) : 0;
    ram.position.set(0, y + jolt * 0.07, 0);
    halves.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.z = s * -brk * 0.5; g.position.set(s * brk * 0.5, brk * 0.3, 0); });
    rod.rotation.z = brk * 0.16;
    rod.position.x = brk * 0.3;
    // ---- columns bow outwards, crown lifts and tilts
    const bow = (th > 0 ? 0.12 * (1 - Math.exp(-th * 12)) : 0) + brk * 0.75 + jolt * 0.05;
    col.forEach((a) => a.forEach((g, i) => { const v = i / (SL - 1), b = Math.sin(v * PI) * bow; T3.at(g, g.s * (3.1 + b), 1.7 + v * 8.2 + bow * 0.5 * v, 0); g.rotation.z = -g.s * Math.cos(v * PI) * bow * 0.36; }));
    T3.at(crown, jolt * 0.08, 9.4 + bow * 0.8 + brk * 0.3, 0);
    crown.rotation.z = brk * 0.09 + jolt * 0.02;
    nd.rotation.z = 2.1 - (lt < CR ? K(lt, 0.9, CR) * 2.6 : lt < HIT ? 2.6 * (1 - K(lt, CR, CR + 0.4)) : 4.6 * (1 - Math.exp(-th * 14)) + Math.sin(lt * 90) * 0.14);
    // ---- APP
    app.visible = lt < CR;
    const k = appH / 2, tr = lt > 0.75 ? Math.sin(lt * 80) * 0.03 * (0.4 + sq) : 0;
    app.scale.set(1 + (1 - k) * 0.85 + tr, k, 1 + (1 - k) * 2.2);
    T3.at(app, tr, TOP + appH / 2, 0.4);
    app.rotation.y = lt < 1 ? Math.sin(lt * 2.2) * 0.35 * (1 - K(lt, 0.8, 1)) : 0;
    sk.forEach(([a, b, d, v, s, z], i) => { if (tc <= 0 || lt > 2.3) { sh.hide(i); return; } const e = (1 - Math.exp(-tc * 2.4)) / 2.4; sh.put(i, a * v * e, Math.max(0.06, TOP + 0.3 + b * v * e * 0.9 - 5 * tc * tc), 0.8 + d * v * e, tc * s, tc * s * 0.7, s, z); });
    sh.done();
    sp1.draw(st.cam, tc, { y: TOP + 0.3, z: 1, pow: 3.5 });
    // ---- SYSTEM arrives, waits, wins
    const inn = K(lt, 1.72, 2.12, 'power3.out');
    sys.visible = lt > 1.7;
    T3.at(sys, lerp(-13, 0, inn), TOP + 1.16, 0.1 + brk * 0.25);
    const on = K(lt, 2.1, 2.4);
    seams.forEach((m) => m.material.color.set(0x2cff9a).multiplyScalar(0.3 + on * 2 + (th > 0 ? Math.exp(-th * 5) * 4 : 0) + brk));
    gl.intensity = on * 14 + brk * 46;
    // ---- consequences
    sp2.draw(st.cam, lt < BRK ? th : tb, { y: TOP + 2.45, z: 1.2, pow: 5 });
    bolts.forEach(({ b, a, v, u, s, x, y: y0 }) => { b.visible = tb > 0; if (tb <= 0) return; T3.at(b, x + Math.cos(a) * v * tb, Math.max(0.15, y0 + u * tb - 13 * tb * tb), 1.5 + Math.abs(Math.sin(a)) * v * tb * 1.1); b.rotation.set(tb * s, tb * s * 0.6, s); });
    stk.forEach(([a, v, q, s], i) => { const t0 = lt >= BRK ? tb : th; if (t0 <= 0) { steam.hide(i); return; } const e = 1 - Math.exp(-t0 * 4); steam.face(st.cam, i, s * (3.1 + e * 2.2 * v), 3 + q * 5 + e * 1.2, 0.8 + Math.sin(a) * e * 2, 0.8 + e * 3, 0xcfd4da, clamp(0.75 - t0 * 0.7)); });
    steam.done();
    warn.intensity = 34 + Math.max(0, Math.sin(lt * 11)) * 70;
    key.intensity = 2.4;
    // ---- camera
    T3.cam(st.cam, [
      { t: 0, p: [4.2, 2.3, 9.6], l: [0, 4.0, 0], fov: 46, roll: 0.07 },
      { t: 0.85, p: [2.2, 2.6, 8.6], l: [0, 3.5, 0], fov: 42, roll: 0.02, ease: 'power1.inOut' },
      { t: 1.36, p: [1.0, 2.5, 6.6], l: [0, 2.7, 0.3], fov: 40, roll: -0.02, ease: 'power1.in' },
      { t: 1.56, p: [0.4, 3.4, 10.4], l: [0, 3.2, 0], fov: 46, roll: -0.06, ease: 'power3.out' },
      { t: 2.2, p: [-2.2, 2.8, 13.6], l: [0, 3.8, 0], fov: 46, roll: -0.02, ease: 'power2.inOut' },
      { t: 2.52, p: [-1.2, 2.7, 12.8], l: [0, 3.7, 0], fov: 45, roll: 0, ease: 'power1.in' },
      { t: 2.7, p: [-0.4, 2.4, 14.4], l: [0, 4.3, 0], fov: 49, roll: 0.05, ease: 'power3.out' },
      { t: 3.48, p: [1.0, 2.3, 13.2], l: [0, 4.0, 0], fov: 46, roll: -0.03, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[CR, 0.3, 0.35], [2.1, 0.08, 0.2], [HIT, 0.75, 0.4], [BRK, 0.55, 0.6]]));
    st.render(lt, { flash: (tc > 0 && tc < 0.04) || (th > 0 && th < 0.05) ? 0.4 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
    if (lt < 1.4) { ui.save(); ui.globalAlpha = 0.85; F2.txt(ui, `TEST 01 · ${Math.round(40 * sq)} TON`, 60, 110, 36, { font: F2.MONO, align: 'left', col: '#f5b916' }); ui.restore(); } else if (lt > 2.1) F2.txt(ui, th > 0 ? 'TEST 02 · OVERLOAD' : 'TEST 02', 60, 110, 36, { font: F2.MONO, align: 'left', col: th > 0 && Math.floor(lt * 12) % 2 ? '#ff4a3a' : '#f5b916', a: 0.9 });
  };
});
