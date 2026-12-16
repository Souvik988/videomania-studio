//! canvas=gl,ui bg=#120804
/* s01 · 0.00–2.02 · "Shukravaar raat, nau baje."
   STYLE: PHOTOREAL MACRO. The bill spike on the kitchen pass. The first words of the film are not titles, they are order slips,
   and every one of them is stabbed.
   · 0.00 frame one is already violent: the slip SHUKRAVAAR is a hand's width above the steel point and comes down on it (hit 0.07)
   · 0.50 "RAAT" slams on top; the flames behind the pass jump with every hit
   · 0.70–1.14 the Friday rush: nine more slips, faster and faster, rat-tat-tat, the pile climbs, the camera winds around the spike
   · 1.24 "9 BAJE" — the biggest slip, from behind the lens, stabbed so hard the whole pass jumps and sparks fly
   · 1.70 the camera dives down the steel point into the paper */
G3.scene('s01', 2.02, ({ el, c }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const T = { shu: 0.02, raat: 0.5, nau: 1.24, baje: 1.38 };
  const st = T3.stage(el('gl'), { fov: 36, exposure: 0.98, bloom: 0.4, th: 1.5, vig: 0.5, grain: 0.035, ca: 0.0012, near: 0.05 });
  const S = st.scene, ui = c('ui');
  const key = F2.light(S, 'kitchen', { i: 1.1, key: 0xffd9a8, keyI: 1.35, keyP: [-3.5, 9, 4], sh: 5, hemi: 0.2 });
  key.shadow.radius = 3;
  const fireL = F2.point(S, 0xff6a1a, 60, 18, -3.4, 2.2, -2.6), fireR = F2.point(S, 0xff8a3a, 40, 18, 3.6, 2.6, -2.2);

  // ------------------------------------------------------------ the pass: steel counter, blurred kitchen behind
  const bd = F2.backdrop(st, 'plate_kitchen', { blur: 9, dim: 0.72, crop: [0, 0.42, 1, 0.56], ar: 1024 / 860 });
  const top = T3.plane(30, 12, F2.steel({ r: 0.5, env: 1.6, hex: 0xb9bcc4 }));
  top.rotation.x = -PI / 2;
  top.receiveShadow = true;
  T3.at(top, 0, 0, 0.6);
  S.add(top);
  const fA = F2.fire(5, 6, { seed: 3, hot: 1.5 }), fB = F2.fire(4, 5, { seed: 9, hot: 1.4 });
  T3.at(fA, -3.1, 3.2, -5.5);
  T3.at(fB, 3.3, 2.6, -6);
  S.add(fA, fB);

  // ------------------------------------------------------------ the spike
  const spike = new THREE.Group();
  const base = T3.mesh(new THREE.LatheGeometry([[0, 0], [1.02, 0], [1.06, 0.06], [1.0, 0.16], [0.5, 0.24], [0.2, 0.34], [0.12, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 64), F2.steel({ r: 0.22, env: 1.4 }));
  const rod = T3.cyl(0.035, 0.05, 3.1, F2.steel({ r: 0.3, env: 3.2 }), 24), tip = T3.mesh(new THREE.ConeGeometry(0.035, 0.34, 24), F2.steel({ r: 0.25, env: 4 }));
  T3.at(rod, 0, 1.75, 0);
  T3.at(tip, 0, 3.47, 0);
  spike.add(base, rod, tip);
  S.add(spike);
  // the old slips already on it: crumpled, stained, forty of them
  const old = [];
  {
    const r = R(17), mats = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: F2.parchi({ res: 300, data: { no: '0' + (31 + i), table: 'Table ' + (i * 3 + 2) } }).tex.tex, roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5 }));
    for (let i = 0; i < 26; i++) {
      const q = F2.parchi({ w: 1.5 + r() * 0.3, h: 1.9 + r() * 0.3, nx: 8, ny: 10, res: 64 });
      q.material = mats[i % 3];
      q.bend({ cu: (r() - 0.5) * 0.7, cx: (r() - 0.5) * 0.6, fl: 0.05 + r() * 0.06, ph: r() * 9 });
      q.rotation.set(-PI / 2 + (r() - 0.5) * 0.1, 0, r() * PI * 2);
      T3.at(q, 0, 0.42 + i * 0.026, 0);
      S.add(q);
      old.push(q);
    }
  }

  // ------------------------------------------------------------ the new slips, each with its moment of impact
  const words = [
    { t: 0.07, big: 'SHUKRA', small: 'VAAR', w: 2.5, rz: 0.05, col: '#c01f2c', no: '061', size: 190 },
    { t: 0.5, big: 'RAAT', w: 2.55, rz: -0.09, col: '#17130f', no: '062', size: 260 },
    ...[0.7, 0.78, 0.85, 0.92, 0.98, 1.03, 1.08, 1.12].map((t, i) => ({ t, big: ['T-4', '2x', 'ROTI', 'T-9', 'DAL', 'T-2', 'JALDI', 'T-7'][i], w: 2.0, rz: [0.5, -0.6, 0.35, -0.3, 0.7, -0.45, 0.25, -0.75][i], col: i === 6 ? '#c01f2c' : '#1d3fae', no: String(63 + i).padStart(3, '0'), size: 230 })),
    { t: T.nau, big: '9', small: 'BAJE', w: 2.75, rz: 0.03, col: '#c01f2c', no: '071', size: 400 },
  ];
  const slips = words.map((d, i) => {
    const q = F2.parchi({ w: d.w, h: d.w * 1.12, nx: 18, ny: 20, res: i < 2 || i === words.length - 1 ? 1000 : 420, paint: (x, w, h) => F2.slip(x, w, h, d) });
    q.d = d;
    q.y1 = 1.14 + i * 0.085;
    S.add(q);
    return q;
  });
  const sp = F2.burst(70, { sp: 9, g: 10, size: 0.09, life: 0.6, cone: [0.1, 1.2] }), sp2 = F2.burst(150, { seed: 4, sp: 15, g: 9, size: 0.12, life: 0.75, cone: [0, 1.3] }), em = F2.embers(70, { box: [9, 9, 5], size: 0.07 });
  S.add(sp, sp2, em);

  // ------------------------------------------------------------ camera: high, close, winding around the point, then down it
  const CAM = [
    { t: 0, p: [0.5, 6.4, 4.6], l: [0, 1.35, 0.05], fov: 40, roll: 0.05 },
    { t: 0.46, p: [0.15, 6.1, 4.5], l: [0, 1.35, 0.05], fov: 37, roll: -0.02, ease: 'power2.out' },
    { t: 0.68, p: [-0.5, 5.9, 4.9], l: [0, 1.5, 0], fov: 38, roll: -0.05, ease: 'power2.inOut' },
    { t: 1.14, p: [1.9, 5.0, 5.2], l: [0, 1.8, 0], fov: 40, roll: 0.09, ease: 'power1.inOut' },
    { t: 1.3, p: [0.1, 7.2, 4.4], l: [0, 1.9, 0], fov: 40, roll: -0.03, ease: 'power3.in' },
    { t: 1.72, p: [-0.1, 6.7, 3.9], l: [0, 2, 0], fov: 37, roll: 0.02, ease: 'power2.out' },
    { t: 2.02, p: [0, 3.2, 0.9], l: [0, 1.6, 0], fov: 46, roll: 0.5, ease: 'power3.in' },
  ];
  return (lt) => {
    const jolt = words.reduce((a, d) => { const t = lt - d.t; return t > 0 && t < 0.5 ? a + Math.exp(-t * 9) * (d.w > 2.6 ? 1.6 : d.w > 2.2 ? 1 : 0.4) : a; }, 0);
    // ---- slips: fall edges-up, get stabbed, slap down, ripple
    slips.forEach((q, i) => {
      const d = q.d, big = d.w > 2.2, dur = i === slips.length - 1 ? 0.2 : big ? 0.17 : 0.09, p = clamp((lt - d.t + dur) / dur), t = lt - d.t;
      q.visible = p > 0 || (i === 0 && lt < 0.2);
      if (!q.visible) return;
      const fall = E('power2.in')(i === 0 ? Math.max(p, 0.35) : p), from = i === slips.length - 1 ? 7.4 : 5.4;
      const later = words.filter((w, j) => j > i && lt > w.t).length;
      q.position.set(0, lerp(from, q.y1, fall) - later * 0.012, (1 - fall) * (i === slips.length - 1 ? 1.6 : 0.5));
      q.rotation.set(-PI / 2 + (1 - fall) * 0.35, 0, d.rz + (1 - fall) * (i % 2 ? 0.7 : -0.5));
      const slap = t > 0 ? Math.exp(-t * 8) * Math.cos(t * 30) : 0, calm = t > 0 ? 1 - Math.exp(-t * 6) : 0;
      q.bend({ cu: t > 0 ? slap * 0.55 - calm * 0.1 : 0.75 * (1 - fall * 0.2), cx: t > 0 ? slap * 0.3 - calm * 0.14 : 0.4, fl: 0.03 + (t > 0 ? Math.exp(-t * 5) * 0.12 : 0.1), ph: lt * 30 + i, lift: calm * 0.05 });
    });
    // ---- the whole spike jumps on its base
    spike.position.y = Math.max(0, jolt * 0.05 * Math.sin(lt * 70));
    spike.rotation.z = jolt * 0.012 * Math.sin(lt * 61);
    // ---- fire answers every hit
    const kick = 1 + jolt * 0.8;
    fA.set(lt * 1.2 + 3, 0.8 * kick);
    fB.set(lt * 1.35 + 8, 0.7 * kick);
    fA.scale.set(1 + jolt * 0.12, 1 + jolt * 0.3, 1);
    fB.scale.set(1 + jolt * 0.12, 1 + jolt * 0.34, 1);
    fireL.intensity = 50 * kick * (0.85 + 0.15 * Math.sin(lt * 33));
    fireR.intensity = 34 * kick * (0.85 + 0.15 * Math.sin(lt * 41));

    const sh = F2.shakes(lt, [[0.07, 0.16], [0.5, 0.16], ...words.slice(2, -1).map((w) => [w.t, 0.05, 0.12]), [T.nau, 0.34, 0.5]]);
    T3.cam(st.cam, CAM, lt, sh);
    sp.draw(st.cam, lt < T.raat ? lt - 0.07 : lt - T.raat, { y: lt < T.raat ? slips[0].y1 : slips[1].y1, pow: 4 });
    sp2.draw(st.cam, lt - T.nau, { y: 2.1, pow: 5 });
    em.draw(st.cam, lt + 4, { y: 2, k: 3 + jolt * 2 });
    bd.fit(Math.sin(lt * 1.2) * 0.8, 5, 1.1 + jolt * 0.3, 1);
    st.render(lt, { flash: lt >= T.nau && lt < T.nau + 0.04 ? 0.35 : lt >= 0.07 && lt < 0.1 ? 0.15 : lt >= T.raat && lt < T.raat + 0.03 ? 0.12 : 0, bloom: 0.5 + jolt * 0.2 });

    // ---- heat shimmer streaks and speed lines on the last dive
    ui.clearRect(0, 0, 1080, 1920);
    const dv = K(lt, 1.74, 2.02, 'power2.in');
    if (dv > 0) D2.speed(ui, 540, 900, lt, { col: 'rgba(255,236,200,.8)', r0: lerp(1000, 300, dv), r1: 1500, n: 60, w: 0.016, a: dv });
  };
});
