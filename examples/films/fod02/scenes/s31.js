//! canvas=gl,ui bg=#8d3b20
/* s31 · 93.44–96.40 · "Restaurant app ke liye nahi judta. Wo judta hai…"
   STYLE: WARLI. Rice paste on a mud wall, painted as we watch, then the painting lifts off the wall.
   · 0.15 a hut with a chulha, the sign RESTAURANT; a line of figures walks in, each carrying a phone        · 1.12 (nahi) the phones fall and crumble to powder
   · 2.00 (wo) the figures take each other's hands; the tarpa spiral closes around one table      · 2.21 (judta) the ring turns, faster, in 3D off the wall
   · 2.61 (hai) the camera looks straight down: the spiral is a thali, everybody round it */
G3.scene('s31', 2.96, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 36, bg: 0x8d3b20, exposure: 1.0, bloom: 0.08, th: 1.2, vig: 0.4, grain: 0.03 });
  const S = st.scene, ui = c('ui'), r = R(31);
  F2.light(S, 'soft', { i: 0.42, key: 0xffd2a0, keyI: 2.7, keyP: [-8, 9, 9], sh: 11, hemi: 0.35, map: 2048 });
  const fire = F2.point(S, 0xff8a2a, 30, 14, 0, -2, 3);

  // ------------------------------------------------------------ the wall: mud and straw, real relief
  const W = 12, H = 18, PX = 1500, PY = 2250, sc = PX / W;
  const mud = T3.ctex(PX, PY, (x, w, h) => WAR.mudWall(x, w, h));
  const wall = T3.plane(W, H, T3.pbr(0xffffff, { map: mud.tex, r: 1, env: 0.25, bump: T3.noiseTex(19, 1, [5, 8]), bs: 5 }));
  wall.receiveShadow = true;
  S.add(wall);
  const CHA = WAR.CH;
  // ------------------------------------------------------------ the painting, a second canvas on the same wall, redrawn while the brush works
  const art = T3.ctex(PX, PY, (x, w, h, o = {}) => {
    x.clearRect(0, 0, w, h);
    const t = o.t || 0, p = (a, b) => E('power1.inOut')(clamp((t - a) / (b - a)));
    WAR.border(x, 330, p(0, 0.5)); WAR.border(x, h - 330, p(0.1, 0.6), true);
    x.strokeStyle = x.fillStyle = CHA;
    // ground line and hills
    x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 100 * p(0.05, 0.5); i++) { const X = 200 + i * 11; x.lineTo(X, 1540 + Math.sin(i * 0.2) * 12); } x.stroke();
    const a1 = 1 - clamp((t - 1.85) / 0.25);
    x.save();
    x.globalAlpha = a1;
    WAR.hut(x, 985, 1540, 1.35, p(0.1, 0.55));
    WAR.tree(x, 330, 1540, 1.5, p(0.15, 0.8), 4);
    if (t > 0.2) { x.save(); x.globalAlpha = a1 * p(0.2, 0.35); x.fillRect(705, 1010, 400, 96); F2.txt(x, 'RESTAURANT', 905, 1060, 62, { col: '#7a2f18', maxW: 370 }); x.restore(); }
    // sun with rays
    x.lineWidth = 7; const s = p(0.2, 0.6); x.beginPath(); x.arc(430, 640, 92, 0, 7 * s); x.stroke(); x.beginPath(); for (let i = 0; i < 90 * s; i++) { const A = i * 0.35, q = i * 0.95; x.lineTo(430 + Math.cos(A) * q, 640 + Math.sin(A) * q); } x.stroke(); for (let i = 0; i < 26 * s; i++) { const A = (i / 26) * 2 * PI; x.beginPath(); x.moveTo(430 + Math.cos(A) * 110, 640 + Math.sin(A) * 110); x.lineTo(430 + Math.cos(A) * (i % 2 ? 160 : 138), 640 + Math.sin(A) * (i % 2 ? 160 : 138)); x.stroke(); }
    // birds
    for (let i = 0; i < 6; i++) { const X = 640 + i * 92 + t * 60, Y = 560 + Math.sin(i * 2 + t * 3) * 40, f = Math.sin(t * 16 + i) * 16; x.beginPath(); x.moveTo(X - 26, Y - f); x.lineTo(X, Y); x.lineTo(X + 26, Y - f); x.stroke(); }
    // the procession with phones
    for (let i = 0; i < 5; i++) {
      const g = p(0.25 + i * 0.08, 0.5 + i * 0.08); if (g <= 0) continue;
      const X = 330 + i * 128 + t * 46, drop = clamp((t - T.nahi - 0.02 - i * 0.04) / 0.4), Yp = 1270 + drop * drop * 260;
      x.save(); x.globalAlpha = a1 * g;
      WAR.man(x, X, 1536, 1.12, t * 9 + i, { aL: [-34, -86], aR: [44, drop > 0 ? -30 : -100], legs: 1, seed: i });
      x.globalAlpha = a1 * g * (1 - clamp((drop - 0.8) * 5));
      x.translate(X + 52, Yp - 6); x.rotate(drop * (i % 2 ? 2 : -2)); x.lineWidth = 6; x.strokeRect(-22, -38, 44, 76); x.fillRect(-14, -28, 28, 10); x.fillRect(-14, -10, 28, 5); x.fillRect(-14, 4, 20, 5); x.beginPath(); x.arc(0, 26, 5, 0, 7); x.fill();
      x.restore();
      if (drop >= 0.9) { const q = R(i + 4), d = clamp((t - T.nahi - 0.4 - i * 0.04) / 0.4); for (let k = 0; k < 20; k++) { x.globalAlpha = a1 * (1 - d); x.beginPath(); x.arc(X + 52 + (q() - 0.5) * 190 * d, 1530 - q() * 60 * d * (1 - d) * 4, 3 + q() * 6, 0, 7); x.fill(); } x.globalAlpha = 1; }
    }
    // the cross-out on NAHI, one sweep of a full brush
    const n = p(T.nahi - 0.02, T.nahi + 0.1), n2 = p(T.nahi + 0.08, T.nahi + 0.2); x.globalAlpha = a1; x.lineWidth = 34; x.lineCap = 'round';
    if (n > 0) { x.beginPath(); x.moveTo(300, 1180); x.lineTo(300 + 700 * n, 1180 + 330 * n); x.stroke(); } if (n2 > 0) { x.beginPath(); x.moveTo(1000, 1170); x.lineTo(1000 - 700 * n2, 1170 + 330 * n2); x.stroke(); }
    x.restore();
    x.globalAlpha = 1;
  });
  const am = T3.plane(W, H, new THREE.MeshStandardMaterial({ map: art.tex, transparent: true, roughness: 0.95, depthWrite: false, bumpMap: art.tex, bumpScale: 3 }));
  am.renderOrder = 2;
  S.add(T3.at(am, 0, 0, 0.02));

  // ------------------------------------------------------------ the dancers: each a raised slab of rice paste, cut along the Warli triangles
  const paste = T3.pbr(0xfbf1de, { r: 0.85, env: 0.5 }), dark = T3.pbr(0xe4d3b4, { r: 0.9 });
  const tri = (a, b, d) => { const s = new THREE.Shape(); s.moveTo(...a); s.lineTo(...b); s.lineTo(...d); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); };
  const N = 22, limb = (len) => { const m = T3.cyl(0.028, 0.028, len, paste, 8); return m; };
  const men = Array.from({ length: N }, (_, i) => {
    const g = new THREE.Group();
    g.add(T3.mesh(tri([-0.26, 0.98], [0.26, 0.98], [0, 0.6]), paste), T3.mesh(tri([-0.2, 0.28], [0.2, 0.28], [0, 0.62]), paste), T3.at(T3.ball(0.115, paste, 18), 0, 1.16, 0.04));
    if (i % 2) g.add(T3.at(T3.ball(0.06, paste, 12), 0.12, 1.22, 0.04));
    const lg = [-1, 1].map((s) => { const p = new THREE.Group(), l = limb(0.34); T3.at(l, 0, -0.16, 0); const f = limb(0.12); f.rotation.z = PI / 2; p.add(l, T3.at(f, 0.05, -0.32, 0)); T3.at(p, s * 0.1, 0.3, 0.04); g.add(p); return p; });
    S.add(g);
    return { g, lg };
  });
  const arms = F2.inst(new THREE.CylinderGeometry(0.028, 0.028, 1, 8), paste, N * 2);
  S.add(arms);
  // the table in the middle: a thali with a steaming handi
  const tb = new THREE.Group(), ring = (a, b, k = 46) => { for (let i = 0; i < k; i++) { const an = (i / k) * 2 * PI, d = T3.box(0.06, b, 0.06, 0.01, paste); d.rotation.z = an; T3.at(d, -Math.sin(an) * a, Math.cos(an) * a, 0.05); tb.add(d); } };
  tb.add(T3.at(T3.mesh(new THREE.TorusGeometry(0.95, 0.05, 10, 70), paste), 0, 0, 0.06), T3.at(T3.mesh(new THREE.TorusGeometry(0.72, 0.03, 10, 60), paste), 0, 0, 0.06));
  ring(0.84, 0.12);
  [[0, 0.36], [-0.34, -0.1], [0.34, -0.1], [0, -0.42]].forEach(([x, y], i) => tb.add(T3.at(T3.mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 30), paste), x, y, 0.07), T3.at(T3.ball(0.11, i % 2 ? dark : paste, 14), x, y, 0.06)));
  S.add(tb);
  const dst = F2.puffs(40, { kind: 'smoke', add: false, op: 0.8 }), dk = Array.from({ length: 40 }, () => [r() * 6.28, r(), r()]), bits = F2.embers(60, { box: [10, 14, 4], size: 0.045, up: 0.3, col: [0xfbf1de, 0xffd9a0] });
  S.add(dst, bits);
  const word = T3.text('JUDTA HAI', { size: 1.02, depth: 0.2, bevel: 0.03, mat: paste, side: T3.pbr(0xd0863c, { r: 0.8 }), gap: 0.05 });
  S.add(word);

  const J = T.wo, CY = 0.2;
  return (lt) => {
    art.redraw({ t: Math.round(lt * 30) / 30 });
    const jn = K(lt, J - 0.06, J + 0.22, 'power3.out'), grow = K(lt, T.judta2, T.judta2 + 0.3, 'back.out(1.5)'), lift = K(lt, T.judta2 - 0.05, T.judta2 + 0.4, 'power2.inOut'), rot = lt > J ? (lt - J) * (1.1 + (lt - J) * 1.2) : 0;
    const pos = [];
    men.forEach((m, i) => {
      const k = K(lt, J - 0.1 + i * 0.012, J + 0.16 + i * 0.012, 'back.out(1.4)'), a = (i / N) * 2 * PI - rot, rad = lerp(5.6, 2.46, k) + Math.sin(lt * 14 + i * PI) * 0.06 * jn, x = Math.sin(a) * rad, y = CY + Math.cos(a) * rad;
      m.g.visible = k > 0.01;
      const b = Math.abs(Math.sin(lt * 11 + i * 0.6)) * 0.12;
      // feet point at the table, heads outward, standing up off the wall as it lifts
      m.g.position.set(x, y, 0.12 + lift * (0.2 + b));
      m.g.rotation.set(0, 0, -a);
      m.g.rotateX(lift * 0.6);
      m.g.scale.setScalar(Math.max(0.01, k) * 1.12);
      m.lg.forEach((l, s) => (l.rotation.z = Math.sin(lt * 14 + i + s * PI) * 0.5));
      m.g.updateMatrixWorld();
      pos.push([new THREE.Vector3(-0.26, 0.96, 0.05).applyMatrix4(m.g.matrixWorld), new THREE.Vector3(0.26, 0.96, 0.05).applyMatrix4(m.g.matrixWorld), k]);
    });
    // ---- joined hands: one limb from each shoulder to the shared hand, nobody lets go
    const up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), d = new THREE.Vector3();
    pos.forEach((p, i) => { const q = pos[(i + 1) % N], A = p[1], B = q[0], M = A.clone().add(B).multiplyScalar(0.5); const c0 = new THREE.Vector3(0, CY, M.z); M.lerp(c0, 0.1); [[A, M, i * 2], [B, M, i * 2 + 1]].forEach(([u, v, n]) => { if (p[2] < 0.6) { arms.hide(n); return; } d.subVectors(v, u); const L = d.length(); Q.setFromUnitVectors(up, d.clone().normalize()); arms.putQ(n, (u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2, Q, [1, L, 1]); }); });
    arms.done();
    tb.scale.setScalar(Math.max(0.001, K(lt, J + 0.04, J + 0.26, 'back.out(1.8)')) * 1.2);
    T3.at(tb, 0, CY, 0.05 + lift * 0.25);
    tb.rotation.z = rot * 0.4;
    // ---- the words come up out of the mud below the ring
    word.visible = lt > T.judta2 - 0.02;
    T3.at(word, 0, 4.85, 0.1 + grow * 0.35);
    word.scale.setScalar(0.74);
    word.chars.forEach((ch, i) => { const k = K(lt, T.judta2 - 0.02 + i * 0.022, T.judta2 + 0.16 + i * 0.022, 'back.out(1.8)'); ch.scale.setScalar(Math.max(0.001, k)); ch.position.z = (1 - k) * 2.4 + Math.sin(lt * 9 - i) * 0.04; ch.rotation.z = (1 - k) * 0.6; });
    // ---- powder
    const t2 = lt - J;
    dk.forEach(([a, b, e], i) => { if (t2 <= 0 || t2 > 0.8) { dst.hide(i); return; } const g = 1 - Math.exp(-t2 * 5); dst.face(st.cam, i, Math.cos(a) * g * (2.4 + b * 2), CY + Math.sin(a) * g * (2.4 + b * 2), 0.6 + e, 0.5 + g * 1.4, 0xf0d9b4, (1 - t2 / 0.8) * 0.4); });
    dst.done();
    bits.draw(st.cam, lt + 3, { z: 2, k: 0.8 });
    fire.intensity = 24 + Math.sin(lt * 23) * 6;
    T3.cam(st.cam, [
      { t: 0, p: [3.4, -3.4, 10.0], l: [1.3, -2.4, 0], fov: 38, roll: 0.07 },
      { t: 0.7, p: [0.6, -1.8, 17.2], l: [0.2, -0.9, 0], fov: 40, roll: 0, ease: 'power2.out' },
      { t: T.nahi, p: [-0.4, -2.2, 15.8], l: [0.15, -1.4, 0], fov: 40, roll: -0.02, ease: 'power1.inOut' },
      { t: J - 0.1, p: [-0.2, -1.4, 15.6], l: [0.1, -0.8, 0], fov: 40, roll: 0, ease: 'power1.inOut' },
      { t: T.judta2 + 0.1, p: [1.6, -2.4, 17.4], l: [0, 0.9, 0], fov: 40, roll: 0.05, ease: 'power2.inOut' },
      { t: 2.96, p: [-0.6, -0.2, 18.6], l: [0, 1.2, 0], fov: 40, roll: -0.03, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[T.nahi, 0.18, 0.2], [J + 0.06, 0.14, 0.2], [T.judta2 + 0.06, 0.2, 0.25]]));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
  };
});
