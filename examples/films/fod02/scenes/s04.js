//! canvas=gl,ui bg=#1a100a
/* s04 · 5.22–8.32 · "bhaag ke kitchen… parchi kahin gir gayi."
   STYLE: 3D STICKMAN. Three shots, one slip of paper.
   · 0.00–1.10 the sprint: a low camera flies backwards in front of the waiter, parchi held up like a torch
   · 1.10 his heel finds a puddle of dal. TIME STOPS: he hangs in the air, plates hang in the air, the camera swings 200° around him
     and the word PARCHI orbits the slip that has just left his fingers
   · 2.10 time snaps back: he crashes, the slip sails away from him, dips, and slides between the bars of the drain
   · 2.62 from INSIDE the drain: the slip drops past the lens, his face arrives at the bars */
G3.scene('s04', 3.1, ({ el, c }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 46, bg: 0x2a180c, exposure: 1.05, bloom: 0.35, th: 1.05, vig: 0.34, grain: 0.025, near: 0.03, fog: [0x3a2412, 0.014] });
  const S = st.scene, ui = c('ui'), r = R(11);
  F2.light(S, 'kitchen', { i: 0.55, key: 0xffe4ba, keyI: 1.7, keyP: [4, 11, 7], sh: 9, hemi: 0.75 });
  const DZ = 3.6;
  const C = FC.corridor(S, { drain: DZ });

  // ------------------------------------------------------------ cast
  const w = FC.stick({ out: 0xf2a51f, apron: 0xf7f3e6, towel: 0xd8371f, hair: 0x2a1d16 });
  S.add(w.g);
  const p = F2.parchi({ w: 0.92, h: 1.25, res: 700 });
  S.add(p);
  const halo = F2.puffs(1);
  S.add(halo);
  // a tower of steel plates he was carrying
  const pl = Array.from({ length: 7 }, (_, i) => { const q = T3.cyl(0.46, 0.34, 0.07, T3.pbr(0xeef1f4, { r: 0.22, cc: 0.8 }), 30); T3.outline(q, 0.014); S.add(q); return { q, a: r() * 6.28, d: 0.9 + r() * 1.1, h: 2.4 + r() * 2.1, rx: r() * 6, rz: r() * 6, i }; });
  // dal puddle, and drops of it hanging in the air
  const dal = T3.mesh(new THREE.SphereGeometry(1, 40, 18), T3.pbr(0xe9a21c, { r: 0.08, cc: 1 }));
  dal.scale.set(0.95, 0.05, 0.6);
  T3.at(dal, 0.15, 0.02, -2.2);
  S.add(dal);
  const drp = F2.inst(new THREE.SphereGeometry(0.07, 12, 9), T3.pbr(0xe9a21c, { r: 0.08, cc: 1 }), 46), dk = Array.from({ length: 46 }, () => [r() * 6.28, 0.5 + r() * 1.9, 0.6 + r() * 2.2, 0.5 + r() * 1.5]);
  S.add(drp);
  // PARCHI, letters walking around the slip on a ring
  const tw = T3.text('PARCHI', { size: 0.54, depth: 0.17, bevel: 0.035, mat: T3.pbr(0xfff6dc, { r: 0.35, cc: 0.6, em: 0xffb32e, ei: 0.16 }), side: T3.pbr(0xd8371f, { r: 0.4, cc: 0.5 }) });
  S.add(tw);
  tw.chars.forEach((q) => T3.outline(q.mesh || q, 0.02, 0x191410));
  // the inside of the drain
  const pit = new THREE.Group(), pw = T3.mesh(new THREE.CylinderGeometry(0.95, 0.8, 5, 40, 1, true), T3.pbr(0x2b2620, { r: 0.4, cc: 0.5, bump: T3.noiseTex(51, 0.9, [8, 4]), bs: 2, ds: 1 }));
  pw.material.side = THREE.BackSide;
  pit.add(T3.at(pw, 0, -2.52, 0));
  const bars = Array.from({ length: 5 }, (_, i) => T3.at(T3.box(0.11, 0.1, 1.6 * Math.cos((i - 2) * 0.36), 0.03, T3.pbr(0x565b62, { m: 0.9, r: 0.4 })), (i - 2) * 0.31, -0.02, 0));
  pit.add(...bars);
  T3.at(pit, 0, 0, DZ);
  pit.visible = false;
  const pl2 = F2.point(S, 0xffe0b0, 0, 12, 0, -1.6, DZ + 0.3);
  S.add(pit);

  const HIT = 1.1, SNAP = 1.94, PIT = 2.4;
  // where he hangs while the clock is stopped
  const AIR = { hip: [0, 2.35, -1.5], lean: [-1.02, 0.18, 0.12], fL: [-0.35, 3.35, 0.35], fR: [0.55, 2.55, 0.72], hL: [-1.35, 3.2, -1.9], hR: [1.05, 3.75, -1.6], hd: [0.35, 0.2, 0] };
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // the slip's whole flight, in world space
  const FL = new THREE.CatmullRomCurve3([[0.62, 4.5, -1.1], [1.5, 4.2, 0.2], [0.3, 3.0, 1.3], [-1.1, 2.2, 2.2], [0.5, 1.2, 2.9], [0.1, 0.5, 3.45], [0.0, 0.06, DZ]].map((q) => new THREE.Vector3(...q)));

  return (lt) => {
    const inPit = lt >= PIT;
    pit.visible = inPit;
    pl2.intensity = inPit ? lerp(0.4, 5, K(lt, PIT + 0.16, PIT + 0.34)) : 0;
    C.drain.visible = !inPit;
    C.floor.visible = !inPit;
    dal.visible = !inPit;
    const run = lt < HIT;
    const slow = clamp((lt - HIT) / (SNAP - HIT));        // 0…1 through the frozen second
    const down = K(lt, SNAP, SNAP + 0.2, 'power3.in');     // the crash
    // ------------------------------------------------ the waiter
    if (run) {
      const z = lerp(-17, -2.4, K(lt, 0, HIT));
      T3.at(w.g, 0, 0, z);
      w.run(lt * 3.5, { st: 1.05, up: 0.8, lean: 0.42, arms: 0.8, o: { hR: [0.72, 3.5 + Math.sin(lt * 44) * 0.07, 0.35], hL: [-0.95, 2.35 + Math.sin(lt * 44) * 0.05, 0.45] } });
      w.face(lt > 0.85 ? 'wide|up|o' : 'squint|angry|teeth');
    } else if (lt < SNAP + 0.2) {
      T3.at(w.g, 0, 0, -0.9);
      const a = K(lt, HIT, HIT + 0.14, 'power3.out'), dr = slow * 0.16, g = (v) => [v[0], v[1] + dr - down * 2.1, v[2]];
      const base = { hip: [0, 1.2, -1.5], lean: [0.4, 0, 0], fL: [-0.2, 0.3, -0.6], fR: [0.2, 0.06, -1], hL: [-0.9, 2.4, -1], hR: [0.8, 3.4, -1.1], hd: [0, 0, 0] };
      w.pose({ hip: g(mix(base.hip, AIR.hip, a)), lean: mix(base.lean, AIR.lean, a), fL: g(mix(base.fL, AIR.fL, a)), fR: g(mix(base.fR, AIR.fR, a)), hL: g(mix(base.hL, AIR.hL, a)), hR: g(mix(base.hR, AIR.hR, a)), hd: mix(base.hd, AIR.hd, a), kL: [0, 1, 0.4], kR: [0, 1, 0.4], face: 'wide|up|shout' });
    } else if (!inPit) {
      const b = Math.abs(Math.cos((lt - SNAP - 0.2) * 13)) * Math.exp(-(lt - SNAP - 0.2) * 7) * 0.4;
      T3.at(w.g, 0, 0, -0.9);
      w.pose({ hip: [0, 0.34 + b, -1.4], lean: [-1.35, 0, 0], fL: [-0.4, 0.4 + b, 0.2], fR: [0.45, 0.9 + b, 0.3], hL: [-1.3, 0.2, -2.2], hR: [1.2, 0.9, -1.4], hd: [0.9, 0, 0], sq: 1 - b * 0.4, face: 'x|sad|wob' });
    } else {
      // his face comes down to the bars
      const q = K(lt, PIT + 0.06, PIT + 0.26, 'back.out(1.5)');
      T3.at(w.g, 0.05, lerp(4.5, 0.85, q), DZ + 0.2);
      w.g.rotation.set(PI / 2, 0, 0);
      w.pose({ hip: [0, -1.66, 0], lean: [0, 0, 0], hL: [-0.95, 0.15, 0.95], hR: [0.95, 0.15, 0.95], hd: [0, Math.sin(lt * 9) * 0.08, Math.sin(lt * 6) * 0.1], face: 'wide|sad|wob', eL: [-1, 0, 0.3], eR: [1, 0, 0.3] });
    }
    if (!inPit) w.g.rotation.set(0, 0, 0);

    // ------------------------------------------------ the slip
    let pp;
    if (run) {
      const z = w.g.position.z;
      pp = [0.72, 4.0 + Math.sin(lt * 44) * 0.07, z + 0.4];
      p.rotation.set(0.15, 0.1, -0.08 + Math.sin(lt * 22) * 0.05);
      p.bend({ cu: -0.5, fl: 0.16, ph: lt * 46 });
    } else if (!inPit) {
      const f = lt < SNAP ? slow * 0.07 : lerp(0.07, 1, K(lt, SNAP, PIT - 0.04, 'power1.in')), q = FL.getPoint(clamp(f));
      pp = [q.x, q.y, q.z];
      const live = lt < SNAP ? slow * 0.5 : 1;
      p.rotation.set(-0.2 - f * 1.3, 0.35 + slow * 0.5 + Math.sin(f * 9) * 0.8 * live, 0.18 + Math.sin(f * 14) * 0.7 * live);
      p.bend({ cu: 0.55 + Math.sin(f * 12) * 0.4, cx: 0.2, fl: 0.07, ph: lt * (lt < SNAP ? 2 : 20) });
    } else {
      const q = clamp((lt - PIT) / 0.34);
      pp = [Math.sin(q * 5) * 0.14 - 0.3, lerp(0.1, -4.6, q), DZ + 0.3];
      p.rotation.set(PI / 2 + q * 0.6, 0, 0.4 + q * 1.4);
      p.bend({ cu: 1.0, cx: 0.4, fl: 0.05, ph: lt * 20 });
      p.scale.setScalar(0.8);
    }
    if (!inPit) p.scale.setScalar(1);
    T3.at(p, ...pp);
    halo.face(st.cam, 0, pp[0], pp[1], pp[2] - 0.1, 3.2, 0xffd98a, !run && lt < SNAP ? 0.35 : 0);
    halo.done();

    // ------------------------------------------------ everything that hangs in the air with him
    pl.forEach(({ q, a, d, h, rx, rz, i }) => {
      if (run) { T3.at(q, -0.95, 2.45 + i * 0.085 + Math.sin(lt * 44) * 0.05, w.g.position.z + 0.5); q.rotation.set(0, 0, Math.sin(lt * 40) * 0.04 * i); return; }
      const e = K(lt, HIT, HIT + 0.22, 'power3.out') * (1 + slow * 0.12), fall = lt > SNAP ? (lt - SNAP) ** 2 * 22 : 0;
      T3.at(q, -0.95 + (Math.cos(a) * d + 0.2) * e, Math.max(0.06, lerp(2.6, h + 0.8, e) - fall), -2 + Math.sin(a) * d * 0.9 * e);
      q.rotation.set(rx * e + slow * 0.3, 0, rz * e + slow * 0.2);
      q.visible = !inPit;
    });
    dk.forEach(([a, d, h, s], i) => { const e = K(lt, HIT, HIT + 0.2, 'power3.out'); if (run || inPit || lt > SNAP + 0.3) { drp.hide(i); return; } drp.put(i, 0.15 + Math.cos(a) * d * e, Math.max(0.03, h * e * 0.9 + slow * 0.1 - (lt > SNAP ? (lt - SNAP) ** 2 * 20 : 0)), -2.2 + Math.sin(a) * d * e + 0.5 * e, a, 0, 0, [s, s * 1.4, s]); });
    drp.done();

    const az = lerp(-0.55, 0.6, E('power1.inOut')(slow)); // camera azimuth around him
    // ------------------------------------------------ the word walks around the slip
    tw.visible = lt >= 1.2 && lt < SNAP + 0.12;
    if (tw.visible) tw.chars.forEach((q, i) => {
      const k = K(lt, 1.2 + i * 0.035, 1.42 + i * 0.035, 'back.out(1.8)'), a = az + (i - 2.5) * 0.35 - 0.2 + lerp(0.22, -0.3, slow), bl = lt > SNAP ? (lt - SNAP) * 24 : 0, rr = 1.35 + bl;
      q.position.set(pp[0] + Math.sin(a) * rr, pp[1] + 0.1 + Math.sin((a - az) * 2 + slow * 3) * 0.12, pp[2] + Math.cos(a) * rr);
      q.rotation.set(0, Math.atan2(q.position.x - pp[0], q.position.z - pp[2]), 0);
      q.scale.setScalar(Math.max(0.001, k) * 0.86);
    });

    // ------------------------------------------------ doors behind him, lamps swaying from the wind he makes
    C.door.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * 1.5 * Math.exp(-lt * 2.4) * Math.cos(lt * 8); });
    C.lamps.forEach((l, i) => { if (l.rotation) l.rotation.z = Math.sin(lt * 3 + i) * 0.05; });

    // ------------------------------------------------ cameras
    const sh = F2.shakes(lt, [[HIT, 0.22, 0.3], [SNAP + 0.18, 0.35, 0.4]]);
    if (run) {
      const z = w.g.position.z, b = Math.sin(lt * 22) * 0.06;
      st.cam.fov = lerp(62, 70, lt / HIT);
      st.cam.position.set(lerp(-2.3, 1.7, K(lt, 0, HIT, 'power1.inOut')), 1.0 + b + lt * 0.5, z + lerp(5.2, 4.2, lt / HIT));
      st.cam.up.set(Math.sin(lt * 5) * 0.12, 1, 0);
      st.cam.lookAt(0, 2.35 + b, z);
    } else if (!inPit) {
      const a = az, f = K(lt, SNAP, PIT, 'power2.inOut');
      const px = Math.sin(a) * 4.6, pz = -0.6 + Math.cos(a) * 6.6;
      st.cam.up.set(0, 1, 0);
      st.cam.fov = lerp(lerp(64, 56, slow), 58, f);
      st.cam.position.set(lerp(px, 1.4, f) + sh[0], lerp(lerp(1.5, 3.7, slow), 3.1, f) + sh[1], lerp(pz, 7.2, f) + sh[2]);
      st.cam.lookAt(lerp(0.45, pp[0] * 0.6, f), lerp(3.75, Math.max(0.1, pp[1] * 0.7), f), lerp(-1.4, pp[2], f));
    } else {
      st.cam.up.set(0, 0, -1);
      st.cam.fov = 64;
      st.cam.position.set(0.02, -2.7, DZ + 0.12);
      st.cam.lookAt(0, 4, DZ);
    }
    st.cam.updateProjectionMatrix();
    st.render(lt, { flash: lt >= HIT && lt < HIT + 0.04 ? 0.3 : 0 });

    ui.clearRect(0, 0, 1080, 1920);
    if (run) D2.speed(ui, 540, 820, lt, { col: 'rgba(255,255,255,.7)', r0: 720, r1: 1500, n: 46, w: 0.013, a: K(lt, 0, 0.2) });
    if (inPit) { const g = ui.createRadialGradient(540, 900, 380, 540, 960, 1100); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); ui.fillStyle = g; ui.fillRect(0, 0, 1080, 1920); }
  };
});
