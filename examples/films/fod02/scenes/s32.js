//! canvas=gl,ui bg=#1a100a
/* s32 · 96.40–99.46 · "Kyunki Shukravaar raat ki parchi… ab girti nahi."
   STYLE: 3D STICKMAN, the same corridor as scene 4, and the film's promise kept. (key scene)
   · 0.00 the same low camera, the same run, the same puddle of dal (kyunki Shukravaar raat ki…)
   · 1.46 (parchi) the same slip: the slip flies out of his hand, the same arc, towards the same drain
   · 2.05 (ab) a hand's width above the bars it STOPS. Sound and air stop with it; ink lifts off the paper and turns to light
   · 2.24 (girti) it is a ticket now; it turns and shoots the length of the corridor, pulling a line of light through the lamps
   · 2.61 (nahi) it lands in the kitchen screen: ORDER #061 ✓ and he, on his back on the floor, gives it a thumbs up */
G3.scene('s32', 3.06, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 46, bg: 0x2a180c, exposure: 1.05, bloom: 0.36, th: 1.02, vig: 0.34, grain: 0.022, near: 0.03, fog: [0x3a2412, 0.014] });
  const S = st.scene, ui = c('ui'), r = R(32);
  const kl = F2.light(S, 'kitchen', { i: 0.55, key: 0xffe4ba, keyI: 1.7, keyP: [4, 11, 7], sh: 9, hemi: 0.75 });
  const DZ = 3.6, C = FC.corridor(S, { drain: DZ });
  const w = FC.stick({ out: 0xf2a51f, apron: 0xf7f3e6, towel: 0xd8371f, hair: 0x2a1d16 });
  S.add(w.g);

  // ------------------------------------------------------------ the slip has two lives: paper, and light
  const p = F2.parchi({ w: 0.92, h: 1.25, res: 700 });
  S.add(p);
  const tk = T3.ctex(700, 950, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(8,40,30,.82)'; x.beginPath(); x.roundRect(14, 14, W - 28, H - 28, 60); x.fill(); x.strokeStyle = '#37e08b'; x.lineWidth = 16; x.stroke(); F2.bolt(x, 120, 130, 2.4, '#ff8a3c'); F2.txt(x, '#061', 430, 130, 130, { col: '#fff', maxW: 400 }); F2.txt(x, 'Table 7', W / 2, 290, 120, { col: '#8dffc4', maxW: 600 }); ['2x Biryani', '1x Paneer', '4x Roti'].forEach((s, i) => F2.txt(x, s, 70, 450 + i * 140, 92, { col: '#fff', align: 'left', maxW: 560 })); x.fillStyle = '#37e08b'; x.fillRect(60, 855, W - 120, 22); });
  const lit = T3.card(0.92, 1.25, 0.08, new THREE.MeshBasicMaterial({ map: tk.tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  const litF = T3.plane(0.92, 1.25, new THREE.MeshBasicMaterial({ map: tk.tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  S.add(litF);
  // the paper burns away into squares of light
  const NX = 18, NY = 24, sq = F2.inst(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), NX * NY, { shadow: false }), qk = Array.from({ length: NX * NY }, () => [r(), r(), r(), r()]);
  S.add(sq);
  const halo = F2.puffs(3), rings = Array.from({ length: 5 }, () => { const m = T3.mesh(new THREE.TorusGeometry(1, 0.018, 8, 80), T3.glow(0x7dffc0, 1.6), false); S.add(m); return m; }), PL = F2.point(S, 0x6dffb4, 0, 12, 0, 1, DZ);
  S.add(halo);
  const tr = F2.trail(120, { hex: 0x6dffb4, size: 0.16 });
  S.add(tr);

  // ------------------------------------------------------------ what the fall is made of
  const pl = Array.from({ length: 7 }, (_, i) => { const q = T3.cyl(0.46, 0.34, 0.07, T3.pbr(0xeef1f4, { r: 0.22, cc: 0.8 }), 30); T3.outline(q, 0.014); S.add(q); return { q, a: r() * 6.28, d: 0.9 + r() * 1.1, h: 2.4 + r() * 2.1, rx: r() * 6, rz: r() * 6, i }; });
  const dal = T3.mesh(new THREE.SphereGeometry(1, 40, 18), T3.pbr(0xe9a21c, { r: 0.08, cc: 1 }));
  dal.scale.set(0.95, 0.05, 0.6);
  T3.at(dal, 0.15, 0.02, -2.2);
  S.add(dal);
  const drp = F2.inst(new THREE.SphereGeometry(0.07, 12, 9), T3.pbr(0xe9a21c, { r: 0.08, cc: 1 }), 46), dk = Array.from({ length: 46 }, () => [r() * 6.28, 0.5 + r() * 1.9, 0.6 + r() * 2.2, 0.5 + r() * 1.5]);
  S.add(drp);
  // the screen at the end of the corridor, over the kitchen pass, facing us
  const SCZ = -13, mon = F2.monitor((x, t, o) => {
    UI.kds(x, 3 + t, {});
    if (o && o.on) { x.fillStyle = `rgba(6,30,22,${0.9 * o.on})`; x.fillRect(0, 0, 1280, 720); const s = 0.7 + o.on * 0.3; x.save(); x.translate(640, 360); x.scale(s, s); x.fillStyle = '#37e08b'; x.beginPath(); x.roundRect(-560, -250, 1120, 500, 60); x.fill(); F2.txt(x, 'ORDER #061', 0, -80, 190, { col: '#06281b', maxW: 1000 }); x.strokeStyle = '#06281b'; x.lineWidth = 46; x.lineCap = x.lineJoin = 'round'; const k = clamp(o.ok); x.beginPath(); x.moveTo(-110, 110); x.lineTo(lerp(-110, -30, clamp(k * 2)), lerp(110, 185, clamp(k * 2))); if (k > 0.5) x.lineTo(lerp(-30, 130, k * 2 - 1), lerp(185, 40, k * 2 - 1)); x.stroke(); x.restore(); }
  }, { w: 5.6, lw: 1280, lh: 720, foot: false });
  T3.at(mon.g, 0, 4.2, SCZ);
  S.add(mon.g);
  const hit = F2.burst(150, { seed: 5, sp: 9, g: 5, size: 0.12, life: 0.8, col: [0x8dffc4, 0xffffff, 0xffd98a] });
  S.add(hit);

  const SLIP = T.raat + 0.02, STOP = T.ab - 0.02, GO = T.girti + 0.02, IN = T.nahi - 0.02;
  const FL = new THREE.CatmullRomCurve3([[0.62, 4.5, -1.1], [1.5, 4.2, 0.2], [0.3, 3.0, 1.3], [-1.1, 2.2, 2.2], [0.35, 1.5, 2.9], [0.1, 1.0, 3.35]].map((q) => new THREE.Vector3(...q)));
  const BK = new THREE.CatmullRomCurve3([[0.1, 1.0, 3.35], [0.6, 2.6, 3.6], [1.9, 3.6, 0.5], [-1.6, 4.4, -4.5], [0.8, 4.6, -9], [0, 4.2, SCZ + 0.2]].map((q) => new THREE.Vector3(...q)));
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const AIR = { hip: [0, 2.35, -1.5], lean: [-1.02, 0.18, 0.12], fL: [-0.35, 3.35, 0.35], fR: [0.55, 2.55, 0.72], hL: [-1.35, 3.2, -1.9], hR: [1.05, 3.75, -1.6], hd: [0.35, 0.2, 0] };

  return (lt) => {
    const run = lt < SLIP, air = !run && lt < SLIP + 0.52, down = K(lt, SLIP + 0.24, SLIP + 0.5, 'power3.in'), still = lt >= STOP && lt < GO;
    // ---- the waiter: the same gait, the same fall, and then he looks up
    w.g.rotation.set(0, 0, 0);
    if (run) {
      const z = lerp(-15, -2.4, K(lt, 0, SLIP));
      T3.at(w.g, 0, 0, z);
      w.run(lt * 3.5, { st: 1.05, up: 0.8, lean: 0.42, arms: 0.8, o: { hR: [0.72, 3.5 + Math.sin(lt * 44) * 0.07, 0.35], hL: [-0.95, 2.35 + Math.sin(lt * 44) * 0.05, 0.45] } });
      w.face(lt > 0.8 ? 'wide|up|o' : 'squint|angry|teeth');
    } else if (air) {
      T3.at(w.g, 0, 0, -0.9);
      const a = K(lt, SLIP, SLIP + 0.14, 'power3.out'), g = (v) => [v[0], v[1] - down * 2.1, v[2]], b = { hip: [0, 1.2, -1.5], lean: [0.4, 0, 0], fL: [-0.2, 0.3, -0.6], fR: [0.2, 0.06, -1], hL: [-0.9, 2.4, -1], hR: [0.8, 3.4, -1.1], hd: [0, 0, 0] };
      w.pose({ hip: g(mix(b.hip, AIR.hip, a)), lean: mix(b.lean, AIR.lean, a), fL: g(mix(b.fL, AIR.fL, a)), fR: g(mix(b.fR, AIR.fR, a)), hL: g(mix(b.hL, AIR.hL, a)), hR: g(mix(b.hR, AIR.hR, a)), hd: mix(b.hd, AIR.hd, a), kL: [0, 1, 0.4], kR: [0, 1, 0.4], face: 'wide|up|shout' });
    } else {
      const s = lt - SLIP - 0.52, b = Math.abs(Math.cos(s * 13)) * Math.exp(-s * 7) * 0.35, th = K(lt, IN + 0.02, IN + 0.18, 'back.out(2.2)');
      T3.at(w.g, 0, 0, -0.9);
      w.pose({ hip: [0, 0.34 + b, -1.4], lean: [lerp(-1.35, -0.75, th), 0, 0], fL: [-0.4, 0.4 + b, 0.2], fR: [0.45, 0.9 + b, 0.3], hL: [-1.3, 0.2, -2.2], hR: mix([1.2, 0.9, -1.4], [1.25, 3.1, -1.0], th), hd: [lerp(0.9, 0.4, th), still ? 0.25 : 0, 0], sq: 1 - b * 0.4, face: th > 0.3 ? 'happy|up|grin' : still || lt > GO ? 'wide|up|o' : 'x|sad|wob' });
    }
    // ---- the slip
    let pos, lk = K(lt, STOP + 0.03, GO - 0.01, 'power1.inOut');
    if (run) {
      pos = [0.72, 4.0 + Math.sin(lt * 44) * 0.07, w.g.position.z + 0.4];
      p.rotation.set(0.15, 0.1, -0.08 + Math.sin(lt * 22) * 0.05);
      p.bend({ cu: -0.5, fl: 0.16, ph: lt * 46 });
    } else if (lt < GO) {
      const f = K(lt, SLIP, STOP, 'power1.in'), q = FL.getPoint(clamp(f)), over = F2.ring(lt, STOP, 0.16, 26, 9);
      pos = [q.x, q.y - Math.abs(over), q.z];
      const v = still ? Math.exp(-(lt - STOP) * 20) : 1;
      p.rotation.set(lerp(0, -0.2 - f * 1.3, v), lerp(0, 0.35 + Math.sin(f * 9) * 0.8, v), lerp(0, 0.18 + Math.sin(f * 14) * 0.7, v));
      p.bend({ cu: (0.55 + Math.sin(f * 12) * 0.4) * v, cx: 0.2 * v, fl: 0.07 * v, ph: lt * 20 });
    } else { const f = K(lt, GO, IN, 'power2.in'), q = BK.getPoint(clamp(f)); pos = [q.x, q.y, q.z]; }
    p.visible = lt < GO && lk < 0.98;
    T3.at(p, ...pos);
    p.material.alphaTest = 0.5;
    litF.visible = lk > 0.02 && lt < IN;
    litF.material.opacity = lk;
    T3.at(litF, pos[0], pos[1], pos[2] + 0.02);
    if (lt < GO) litF.rotation.set(0, (1 - lk) * -0.4, 0); else { const f = K(lt, GO, IN, 'power2.in'); litF.rotation.set(f * -0.5, Math.sin(f * PI) * 2 * PI * 0.5 + f * 2 * PI, Math.sin(f * 9) * 0.6); litF.scale.setScalar(1 + f * 0.5); }
    if (lt < GO) litF.scale.setScalar(1 + F2.ring(lt, STOP, 0.1, 30, 8));
    p.material.emissive = p.material.emissive || new THREE.Color();
    p.material.emissive.setHex(0x37e08b);
    p.material.emissiveIntensity = lk * 0.22;
    // ---- squares of light climb off the paper
    for (let i = 0; i < NX * NY; i++) {
      const ix = i % NX, iy = Math.floor(i / NX), [a, b, d, e] = qk[i], born = STOP + 0.02 + (1 - iy / NY) * 0.1 + a * 0.05, t = lt - born;
      if (t <= 0 || t > 0.7) { sq.hide(i); continue; }
      const g = 1 - Math.exp(-t * 4);
      sq.put(i, 0.1 + (ix / NX - 0.5) * 0.92 + (a - 0.5) * g * 2.2, 1.0 + (iy / NY - 0.5) * 1.25 + g * (0.4 + b * 1.6), 3.35 + (d - 0.3) * g * 1.6, t * 4 * a, t * 5 * b, 0, (1 - t / 0.7) * (0.6 + e));
      sq.col(i, i % 5 ? 0x6dffb4 : 0xffd98a, 0.8);
    }
    sq.done();
    // ---- time rings, light, trail
    rings.forEach((m, i) => { const t = (lt - STOP - i * 0.035) / 0.42; m.visible = t > 0 && t < 1; if (!m.visible) return; T3.at(m, 0.1, 1.0, 3.35); m.quaternion.copy(st.cam.quaternion); m.scale.setScalar(0.2 + E('power3.out')(t) * (1.3 + i * 0.35)); m.material.opacity = 1 - t; m.material.transparent = true; });
    const L = lt > STOP && lt < IN ? 1 : 0;
    halo.face(st.cam, 0, pos[0], pos[1], pos[2] - 0.1, run ? 2.4 : 3.4, run || lt < STOP ? 0xffd98a : 0x5dffac, lt < STOP ? 0.16 : L * 0.2);
    halo.face(st.cam, 1, 0, 4.2, SCZ + 0.6, 12, 0x5dffac, Math.exp(-Math.max(0, lt - IN) * 3) * (lt > IN ? 0.45 : 0));
    halo.hide(2);
    halo.done();
    PL.position.set(pos[0], pos[1] + 0.2, pos[2] + 0.5);
    PL.intensity = lt < STOP ? 0 : lt < IN ? 7 : Math.exp(-(lt - IN) * 4) * 80;
    const tf = K(lt, GO, IN, 'power2.in');
    tr.draw(st.cam, (u) => { const q = BK.getPoint(clamp(u)); return [q.x, q.y, q.z]; }, lt > GO ? tf : 0, { len: 0.55, pow: 1.6, a: lt < IN ? 1 : Math.max(0, 1 - (lt - IN) * 4) });
    hit.draw(st.cam, lt - IN, { x: 0, y: 4.2, z: SCZ + 0.6, pow: 2.4 });
    mon.set(lt, { on: K(lt, IN, IN + 0.1), ok: K(lt, IN + 0.08, IN + 0.26, 'power2.out') });
    mon.g.rotation.x = F2.ring(lt, IN, 0.08, 30, 6);
    mon.g.visible = lt > SLIP;
    // ---- plates and dal: they stop with the slip, then finish falling
    const clock = lt < STOP ? lt : lt < GO ? STOP + (lt - STOP) * 0.06 : STOP + (GO - STOP) * 0.06 + (lt - GO);
    pl.forEach(({ q, a, d, h, rx, rz, i }) => {
      if (run) { T3.at(q, -0.95, 2.45 + i * 0.085 + Math.sin(lt * 44) * 0.05, w.g.position.z + 0.5); q.rotation.set(0, 0, Math.sin(lt * 40) * 0.04 * i); return; }
      const t = clock - SLIP, e = 1 - Math.exp(-t * 7);
      const y = Math.max(0.06, lerp(2.6, h + 1.4, e) - t * t * 5.2);
      T3.at(q, -0.95 + (Math.cos(a) * d * 1.3 + 0.2) * e, y, -2 + Math.sin(a) * d * 0.9 * e + t * 1.2);
      q.rotation.set(y > 0.07 ? rx * t * 2 : 0, 0, y > 0.07 ? rz * t * 1.6 : 0);
    });
    dk.forEach(([a, d, h, s], i) => { const t = clock - SLIP, e = 1 - Math.exp(-t * 6); if (run || t > 1.1) { drp.hide(i); return; } drp.put(i, 0.15 + Math.cos(a) * d * e, Math.max(0.03, h * e * 1.1 - t * t * 4), -2.2 + Math.sin(a) * d * e + 0.5 * e, a, 0, 0, [s, s * 1.4, s]); });
    drp.done();
    C.door.forEach((dd, i) => { dd.rotation.y = (i ? 1 : -1) * 1.5 * Math.exp(-lt * 2.4) * Math.cos(lt * 8); });
    C.lamps.forEach((l, i) => { if (l.rotation) l.rotation.z = Math.sin(lt * 3 + i) * 0.05 + (lt > GO ? Math.sin((lt - GO) * 14 + i) * 0.16 * Math.exp(-(lt - GO) * 3) : 0); });
    // ---- the world dims while the paper is thinking
    const dim = K(lt, STOP, STOP + 0.06) * (1 - K(lt, GO, GO + 0.12));
    kl.intensity = 1.7 * (1 - dim * 0.65);
    S.environmentIntensity = 0.55 * (1 - dim * 0.5);

    // ---- cameras: scene 4's run; then beside the slip; then hanging on to it; then home
    const sh = F2.shakes(lt, [[SLIP, 0.22, 0.25], [SLIP + 0.48, 0.2, 0.2], [IN, 0.34, 0.35]]), cam = st.cam;
    cam.up.set(0, 1, 0);
    if (run) {
      const z = w.g.position.z, b = Math.sin(lt * 22) * 0.06, u = lt / SLIP;
      cam.fov = lerp(62, 70, u);
      cam.position.set(lerp(1.7, -1.9, K(lt, 0, SLIP, 'power1.inOut')), 1.0 + b + lt * 0.4, z + lerp(5.2, 4.2, u));
      cam.up.set(-Math.sin(lt * 5) * 0.12, 1, 0);
      cam.lookAt(0, 2.35 + b, z);
    } else if (lt < GO) {
      const f = K(lt, SLIP, STOP - 0.1, 'power2.inOut'), o = K(lt, STOP - 0.05, GO, 'power1.inOut');
      cam.fov = lerp(62, 44, f);
      const a = lerp(0.2, 0.95, f) - o * 0.5, rad = lerp(6.6, 3.5, f) - o * 0.4;
      const tx = lerp(0.3, pos[0], f), ty = lerp(3.2, pos[1], f), tz = lerp(-1, pos[2], f);
      cam.position.set(tx + Math.sin(a) * rad + sh[0], ty + lerp(0.5, 0.55, f) + sh[1], tz + Math.cos(a) * rad + sh[2]);
      cam.lookAt(tx, ty + 0.12, tz);
    } else {
      const f = K(lt, GO, IN, 'power2.in'), q = BK.getPoint(clamp(f)), h = K(lt, IN, IN + 0.36, 'power3.out');
      cam.fov = lerp(lerp(44, 74, K(lt, GO, IN)), 50, h);
      const cx = lerp(q.x * 0.5 + (1 - f) * 2.0, 0.2, h), cy = lerp(q.y + lerp(0.55, 0.7, f), 2.7, h), cz = lerp(q.z + lerp(2.5, 4.6, f), 5.4, h);
      cam.position.set(cx + sh[0], cy + sh[1], cz + sh[2]);
      cam.up.set(Math.sin(f * 7) * 0.2 * (1 - h), 1, 0);
      cam.lookAt(lerp(q.x, 0.1, h), lerp(q.y, 2.75, h), lerp(q.z, -6, h));
    }
    cam.updateProjectionMatrix();
    st.render(lt, { flash: lt >= IN && lt < IN + 0.034 ? 0.4 : lt >= STOP && lt < STOP + 0.034 ? 0.22 : 0, bloom: 0.36 + dim * 0.2 });

    ui.clearRect(0, 0, 1080, 1920);
    if (run) D2.speed(ui, 540, 820, lt, { col: 'rgba(255,255,255,.7)', r0: 720, r1: 1500, n: 46, w: 0.013, a: K(lt, 0, 0.15) });
    if (lt > GO && lt < IN) D2.speed(ui, 540, 900, lt, { col: 'rgba(160,255,210,.85)', r0: 420, r1: 1500, n: 56, w: 0.012, a: tf });
    if (dim > 0) { const g = ui.createRadialGradient(540, 880, 320, 540, 900, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.72 * dim})`); ui.fillStyle = g; ui.fillRect(0, 0, 1080, 1920); }
  };
});
