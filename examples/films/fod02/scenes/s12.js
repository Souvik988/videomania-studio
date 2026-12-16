//! canvas=gl,ui bg=#eef0f3
/* s12 · 28.46–31.30 · "Table pe QR. Customer khud scan karta hai."
   STYLE: PRODUCT FILM, white studio. A QR code is 320 little black cubes; we take it apart.
   · 0.34 the standee lands on the table, its cubes are still falling into place one by one
   · 0.95 the code lets go: the cubes rise in a spiral, the camera goes round
   · 1.65 a phone flies through the middle of the swarm; the cubes are sucked into its glass and become the menu
   · 2.20 Add, Add, Kitchen ko bhejo: the order leaves the top of the phone as a slip of light */
G3.scene('s12', 2.84, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 30, bg: 0xe9ecf1, exposure: 1.0, bloom: 0.14, th: 1.3, vig: 0.16, grain: 0.01 });
  const S = st.scene, ui = c('ui'), r = R(14);
  F2.light(S, 'soft', { i: 0.75, key: 0xffffff, keyI: 2.2, keyP: [-5, 10, 6], sh: 7, hemi: 0.5, map: 2048 });

  // ------------------------------------------------------------ a round marble table in an endless white room
  const marble = T3.ctex(1024, 1024, (x) => { x.fillStyle = '#f6f5f3'; x.fillRect(0, 0, 1024, 1024); const q = R(12); for (let i = 0; i < 26; i++) { let a = q() * 1024, b = q() * 1024, d = q() * 6.28; x.strokeStyle = `rgba(120,124,134,${0.08 + q() * 0.22})`; x.lineWidth = 1 + q() * 7; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 22; j++) { d += (q() - 0.5) * 0.9; a += Math.cos(d) * 44; b += Math.sin(d) * 44; x.lineTo(a, b); } x.stroke(); } });
  const floor = T3.plane(80, 80, T3.pbr(0xe9ecf1, { r: 0.9, env: 0.6 }));
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  T3.at(floor, 0, -4, 0);
  const top = T3.cyl(3.5, 3.5, 0.2, T3.pbr(0xffffff, { map: marble.tex, r: 0.14, cc: 1, env: 0.9 }), 90), rim = T3.mesh(new THREE.TorusGeometry(3.5, 0.06, 14, 90), F2.brass());
  rim.rotation.x = PI / 2;
  T3.at(top, 0, -0.1, 0);
  T3.at(rim, 0, -0.1, 0);
  S.add(floor, top, rim, T3.at(T3.cyl(0.16, 0.16, 4, F2.brass(), 30), 0, -2.1, 0));
  // dressing: a glass, a lime, chilli
  const gls = T3.at(T3.cyl(0.36, 0.28, 0.95, new THREE.MeshPhysicalMaterial({ color: 0xd9f0ff, roughness: 0.04, transparent: true, opacity: 0.4, clearcoat: 1, envMapIntensity: 1.6 }), 40), -1.95, 0.48, -0.7), lime = T3.at(T3.ball(0.24, T3.pbr(0x8fce2e, { r: 0.35, cc: 0.5 }), 24), 1.9, 0.22, 0.7);
  lime.scale.y = 0.85;
  S.add(gls, lime);

  // ------------------------------------------------------------ the standee
  const std = new THREE.Group(), acr = T3.pbr(0xc01f2c, { r: 0.15, cc: 1, env: 1 });
  const bd = F2.slab(2.5, 3.5, 0.12, 0.14, acr, 0.02), hd = T3.ctex(700, 980, (x, w, h) => { x.fillStyle = '#c01f2c'; x.fillRect(0, 0, w, h); F2.txt(x, 'VERMA DHABA', w / 2, 92, 84, { col: '#ffe9b8', maxW: 600 }); x.fillStyle = '#fffdf6'; x.beginPath(); x.roundRect(50, 168, 600, 600, 34); x.fill(); F2.txt(x, 'Scan karo', w / 2, 846, 96, { col: '#fff', maxW: 600 }); F2.txt(x, 'TABLE 4', w / 2, 926, 50, { col: '#ffe9b8', maxW: 600 }); });
  std.add(T3.at(bd, 0, 1.85, 0), T3.at(T3.card(2.42, 3.42, 0.11, T3.flat(0xffffff, { map: hd.tex, tm: true })), 0, 1.85, 0.0625), T3.at(T3.box(1.9, 0.14, 0.9, 0.05, F2.wood({})), 0, 0.07, 0));
  std.rotation.x = -0.08;
  S.add(std);

  // ------------------------------------------------------------ the code: 25×25, three finders, seeded body
  const N = 25, on = [];
  const finder = (i, j) => { for (const [a, b] of [[0, 0], [18, 0], [0, 18]]) { const u = i - a, v = j - b; if (u >= -1 && u < 8 && v >= -1 && v < 8) { if (u < 0 || v < 0 || u > 6 || v > 6) return 0; return u === 0 || v === 0 || u === 6 || v === 6 || (u > 1 && u < 5 && v > 1 && v < 5) ? 1 : 0; } } return -1; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = finder(i, j); if (f === 1 || (f < 0 && r() > 0.52)) on.push([i, j, r(), r(), r(), r()]); }
  const Z = 1.94 / N, cubes = F2.inst(new THREE.RoundedBoxGeometry(Z * 0.96, Z * 0.96, Z * 0.96, 2, Z * 0.12), T3.pbr(0xffffff, { r: 0.3, cc: 0.6, env: 0.9 }), on.length);
  on.forEach((_, i) => cubes.col(i, 0x111317));
  S.add(cubes);
  const HOT = [0xe8452b, 0xffb32e, 0x18a37a, 0x111317, 0x111317];

  // ------------------------------------------------------------ the phone, and the order that leaves it
  const ph = F2.phone(UI.menu, { k: 2 });
  S.add(ph.g);
  const qrPaint = (x, cx, cy, s) => { x.fillStyle = '#fff'; x.fillRect(cx - s / 2, cy - s / 2, s, s); x.fillStyle = '#111'; const z = (s - 20) / N; on.forEach(([i, j]) => x.fillRect(cx - s / 2 + 10 + i * z, cy - s / 2 + 10 + j * z, z + 0.4, z + 0.4)); };
  ph.scr.redraw = ((f) => (t, o) => f(t, { ...o, qr: qrPaint }))(ph.scr.redraw);
  const slip = F2.parchi({ w: 0.7, h: 0.95, res: 500 }), hal = F2.puffs(14);
  slip.write({ digital: 1 });
  slip.material.emissive = new THREE.Color(0x37e08b);
  slip.material.emissiveMap = slip.tex.tex;
  slip.material.emissiveIntensity = 0.9;
  S.add(slip, hal);

  const IN = new THREE.Vector3(), FL = 0.95, PH = 1.5;
  return (lt) => {
    const land = K(lt, 0.12, T.pe, 'power3.in'), j = F2.ring(lt, T.pe, 0.16, 30, 8);
    T3.at(std, 0, lerp(7, 0, land), 0);
    std.scale.set(1 + j * 0.3, 1 - j * 0.5, 1 + j * 0.3);
    const gone = K(lt, 1.5, 1.8, 'power2.in');
    std.position.z = -gone * 4;
    std.rotation.x = -0.08 - gone * 1.2;
    std.position.y -= gone * 1.2;
    // ---- the phone cuts through the swarm
    const p = K(lt, PH, PH + 0.34, 'power3.out'), q = K(lt, 2.35, 2.84, 'power1.inOut');
    T3.at(ph.g, lerp(5.6, 0, p), lerp(4.6, 2.15, p) + Math.sin(lt * 3) * 0.03, lerp(5, 1.7, p));
    ph.g.rotation.set(lerp(0.6, -0.04, p) + q * 0.04, lerp(-5.4, -0.1 + Math.sin(lt * 2.2) * 0.08, p), lerp(-0.8, 0.02, p));
    ph.g.scale.setScalar(1.72);
    const suck = K(lt, 1.66, 1.98, 'power2.in');
    ph.set(Math.max(0, lt - 1.9), { scan: K(lt, 1.8, 2.02), add: K(lt, 2.16, 2.3), send: K(lt, 2.48, 2.52) });
    ph.g.updateMatrixWorld();
    // ---- cubes: rain in → lie still → spiral → drink
    on.forEach(([i, k, a, b, d, e], n) => {
      const X = (i - 12) * Z, Y = 1.85 + 0.12 + (12 - k) * Z, f = K(lt, 0.2 + (k / N) * 0.34 + a * 0.1, 0.36 + (k / N) * 0.34 + a * 0.1, 'power2.in');
      let x = X, y = lerp(Y + 6, Y, f) + (f >= 1 ? std.position.y - 0 : 0), z = 0.13, rx = (1 - f) * 8 * a, ry = (1 - f) * 6 * b, s = f > 0 ? 1 : 0;
      const u = K(lt, FL + (1 - k / N) * 0.22 + a * 0.06, FL + 0.5 + (1 - k / N) * 0.22 + a * 0.06, 'power2.inOut');
      if (u > 0) {
        const an = Math.atan2(X, 0.5) + u * 2.6 + (lt - FL) * (1.2 + d), rad = lerp(0.6, 1.5 + b * 1.5, u), hy = lerp(Y, 0.7 + e * 3.6, u);
        x = lerp(X, Math.sin(an) * rad, u);
        y = hy + Math.sin(lt * 4 + a * 9) * 0.12 * u;
        z = lerp(0.13, Math.cos(an) * rad + 0.6, u);
        rx += lt * 5 * u * (a - 0.5);
        ry += lt * 6 * u * (b - 0.5);
        s = 1 + u * d * 0.9;
        cubes.col(n, HOT[n % 5]);
      } else cubes.col(n, 0x111317);
      if (suck > 0) { const w = clamp(suck * 1.5 - a * 0.5); IN.set((i / N - 0.5) * 0.84, (0.5 - k / N) * 1.8, 0.08).applyMatrix4(ph.g.matrixWorld); x = lerp(x, IN.x, w); y = lerp(y, IN.y, w); z = lerp(z, IN.z, w); s *= 1 - w * w * 0.98; }
      cubes.put(n, x, y, z, rx, ry, 0, Math.max(0, s));
    });
    cubes.done();
    // ---- the order leaves
    const o = K(lt, 2.5, 2.84, 'power2.in');
    slip.visible = lt > 2.5;
    T3.at(slip, Math.sin(o * 3) * 0.3, lerp(2.6, 6.4, o), 2.0 + o * 1.2);
    slip.rotation.set(-0.3 * o, o * 2.4, 0.1);
    slip.scale.setScalar(lerp(0.4, 1.2, clamp(o * 3)));
    slip.bend({ cu: 0.5, fl: 0.06, ph: lt * 24 });
    for (let i = 0; i < 14; i++) { const w = clamp(o - i * 0.035); hal.face(st.cam, i, Math.sin(w * 3) * 0.3, lerp(2.6, 6.4, w), 1.95 + w * 1.2, 0.9 - i * 0.05, 0x37e08b, o > 0 ? 0.55 * (1 - i / 14) : 0); }
    hal.done();
    T3.cam(st.cam, [
      { t: 0, p: [3.2, 4.6, 11.5], l: [0, 1.9, 0], fov: 32, roll: 0.03 },
      { t: 0.5, p: [1.6, 3.2, 10.2], l: [0, 1.95, 0], fov: 31, roll: 0, ease: 'power2.out' },
      { t: 0.95, p: [0.4, 2.8, 9.4], l: [0, 2.0, 0], fov: 31, roll: 0, ease: 'power1.inOut' },
      { t: 1.55, p: [-4.2, 3.4, 8.6], l: [0, 2.1, 0.2], fov: 34, roll: -0.05, ease: 'power1.inOut' },
      { t: 2.0, p: [-0.6, 2.5, 9.6], l: [0, 2.15, 0.6], fov: 31, roll: 0, ease: 'power2.inOut' },
      { t: 2.84, p: [0.5, 2.3, 8.7], l: [0, 2.25, 0.8], fov: 31, roll: 0.02, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[T.pe, 0.14, 0.25], [1.98, 0.06, 0.2]]));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
  };
});
