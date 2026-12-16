//! canvas=gl,ui bg=#15a04a
/* s22 · 61.18–64.90 · "Rider apne hain, toh wahi. Nahi hain… toh app ke rider."
   STYLE: TRUCK ART. The back of a painted Indian lorry: every centimetre is decorated, everything that can spin spins.
   · 0.15 RIDER is painted on in front of us, two shutters below it   · 0.88 (apne) the left shutter lights up
   · 1.42 (wahi) it bursts open: his own rider, red scooter, VERMA on the box, rides out over the number plate at us
   · 1.98 (nahi hain…) the second shutter, · 2.78 (app ke) three green scooters with the bolt on the box */
G3.scene('s22', 3.72, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 34, bg: 0x0f7a3a, exposure: 1.04, bloom: 0.2, th: 1.15, vig: 0.22, grain: 0.015 });
  const S = st.scene, ui = c('ui'), r = R(22);
  F2.light(S, 'soft', { i: 0.75, key: 0xfff0d0, keyI: 2.3, keyP: [-4, 8, 10], sh: 7, hemi: 0.45, map: 2048 });
  const sun = F2.point(S, 0xffb347, 0, 16, 0, 1, 6);

  // ------------------------------------------------------------ the painted tail of the truck, repainted every frame
  const W = 1080, H = 1920, AP = T.apne, WA = T.wahi, NA = T.nahi, AK = T.app;
  const paint = T3.ctex(W, H, (x, w, h, lt = 0) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f8f52'); g.addColorStop(0.5, '#0a6f9a'); g.addColorStop(1, '#7a1a5a');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // vines that grow
    const gr = K(lt, 0, 0.8, 'power2.out');
    [[120, 1], [960, -1]].forEach(([X, s], q) => { x.strokeStyle = '#ffd21f'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 90 * gr; i++) { const y = 1740 - i * 17, xx = X + Math.sin(i * 0.22 + q * 2) * 34 * s; i ? x.lineTo(xx, y) : x.moveTo(xx, y); } x.stroke(); for (let i = 4; i < 90 * gr; i += 7) { const y = 1740 - i * 17, xx = X + Math.sin(i * 0.22 + q * 2) * 34 * s; TR.lotus(x, xx + (i % 2 ? 22 : -22), y, 0.62 + Math.sin(lt * 6 + i) * 0.05, i % 5, (i % 2 ? 1 : -1) * 0.9); } });
    // the two peacocks of every Indian truck
    [-1, 1].forEach((s) => { x.save(); x.translate(540 + s * 250, 330); x.scale(s * 1.05, 1.05); for (let i = 0; i < 11; i++) { const a = -2.5 + i * 0.2 + Math.sin(lt * 3 + i * 0.4) * 0.03; x.save(); x.rotate(a); x.fillStyle = i % 2 ? '#15a04a' : '#22c3e6'; x.strokeStyle = '#16102a'; x.lineWidth = 4; x.beginPath(); x.ellipse(120, 0, 100, 17, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(192, 0, 17, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2a3bd0'; x.beginPath(); x.arc(194, 0, 9, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#2a3bd0'; x.strokeStyle = '#16102a'; x.lineWidth = 6; x.beginPath(); x.ellipse(0, 16, 46, 64, 0.5, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-14, -20); x.quadraticCurveTo(-70, -70, -40, -124); x.lineTo(-18, -110); x.quadraticCurveTo(-32, -70, 20, -24); x.fill(); x.stroke(); x.fillStyle = '#ffd21f'; x.beginPath(); x.moveTo(-42, -122); x.lineTo(-76, -108); x.lineTo(-44, -104); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-34, -112, 6, 0, 7); x.fill(); x.restore(); });
    TR.rosette(x, 540, 330, 124, 14, 0, lt * 1.4);
    TR.rosette(x, 540, 1640, 150, 16, 2, -lt * 1.2);
    [[300, 1560], [780, 1560]].forEach(([a, b], i) => TR.rosette(x, a, b, 84, 12, i + 1, lt * (i ? 2 : -2)));
    // hero lettering
    const k = K(lt, T.rider - 0.08, T.rider + 0.12, 'back.out(2)');
    if (k > 0) TR.lettering(x, 'RIDER', 540, 600, 240, { s: k, maxW: 780, rot: F2.ring(lt, T.rider + 0.1, 0.05, 26, 7) });
    // panels round the shutters
    [[300, 0], [780, 1]].forEach(([X, i]) => {
      const on = i ? lt > NA : lt > AP, p = i ? NA : AP, q = on ? 1 + F2.ring(lt, p, 0.08, 28, 7) : 1;
      x.save();
      x.translate(X, 1105);
      x.scale(q, q);
      x.fillStyle = '#16102a'; x.beginPath(); x.roundRect(-226, -350, 452, 700, 40); x.fill();
      for (let j = 0; j < 30; j++) { const per = j / 30, L = 2 * (430 + 678), d = per * L; let a, b; if (d < 430) { a = -215 + d; b = -339; } else if (d < 1108) { a = 215; b = -339 + d - 430; } else if (d < 1538) { a = 215 - (d - 1108); b = 339; } else { a = -215; b = 339 - (d - 1538); } x.fillStyle = (j + Math.floor(lt * 12)) % 3 === 0 && on ? '#fff' : j % 2 ? '#ffd21f' : '#e8232f'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); }
      x.fillStyle = '#05130c'; x.fillRect(-196, -320, 392, 640);
      if (on) { const gg = x.createRadialGradient(0, 120, 20, 0, 60, 380); gg.addColorStop(0, i ? '#b8ffd8' : '#ffe27a'); gg.addColorStop(1, i ? '#0a7a45' : '#c01f2c'); x.fillStyle = gg; x.fillRect(-196, -320, 392, 640); for (let a = 0; a < 18; a++) { x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(0, 120); const q2 = a * 0.349 + lt * 1.2; x.lineTo(Math.cos(q2) * 420, 120 + Math.sin(q2) * 420); x.lineTo(Math.cos(q2 + 0.16) * 420, 120 + Math.sin(q2 + 0.16) * 420); x.save(); x.beginPath(); x.rect(-196, -320, 392, 640); x.clip(); x.beginPath(); x.moveTo(0, 120); x.lineTo(Math.cos(q2) * 420, 120 + Math.sin(q2) * 420); x.lineTo(Math.cos(q2 + 0.16) * 420, 120 + Math.sin(q2 + 0.16) * 420); x.fill(); x.restore(); } }
      x.restore();
    });
    TR.frame(x, lt * 260);
  });
  const PH = 14, PW = (PH * W) / H, pl = T3.plane(PW, PH, T3.flat(0xffffff, { map: paint.tex, tm: false }));
  S.add(pl);
  const X2 = (px) => (px / W - 0.5) * PW, Y2 = (py) => (0.5 - py / H) * PH;

  // ------------------------------------------------------------ the two shutters: painted metal leaves on hinges
  const leaf = (i, s) => {
    const t = T3.ctex(220, 660, (x, w, h) => { x.fillStyle = i ? '#15a04a' : '#e8232f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd21f'; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, h - 28); TR.lotus(x, w / 2, 190, 1.5, i ? 0 : 4); TR.lotus(x, w / 2, 560, 1.5, i ? 2 : 3); TR.rosette(x, w / 2, 340, 70, 12, i ? 1 : 2, 0); });
    const g = new THREE.Group(), m = T3.box(1.43, 4.67, 0.1, 0.03, T3.pbr(0xffffff, { map: t.tex, r: 0.35, cc: 0.6 }));
    g.add(T3.at(m, -s * 0.715, 0, 0));
    T3.at(g, X2(i ? 780 : 300) + s * 1.43, Y2(1105), 0.08);
    S.add(g);
    return { g, s };
  };
  const doors = [[leaf(0, -1), leaf(0, 1)], [leaf(1, -1), leaf(1, 1)]];
  const lab = ['APNE', 'APP KE'].map((s, i) => { const t = T3.ctex(700, 240, (x, w, h) => TR.lettering(x, s, w / 2, h / 2, 170, { maxW: 620, fill: i ? '#7dffb8' : '#ffd21f', side: i ? '#0a7a45' : '#e8232f' })); const m = T3.plane(3.2, 1.1, T3.flat(0xffffff, { map: t.tex, tr: true, tm: false })); m.renderOrder = 8; T3.at(m, X2(i ? 780 : 300), Y2(815), 0.5); S.add(m); return m; });

  // ------------------------------------------------------------ riders
  const rider = ({ col, box, logo, shirt, cap }) => {
    const g = new THREE.Group(), s = FC.scooter({ col, boxCol: box, logo }), a = BLK.avatar({ shirt, skin: 0xb9774a, face: 'grin', hairKind: 'none' });
    a.g.scale.setScalar(0.5);
    T3.at(a.g, 0, 0.72, -0.42);
    a.legL.rotation.x = a.legR.rotation.x = -1.25;
    a.armL.rotation.set(-1.15, 0, 0.18);
    a.armR.rotation.set(-1.15, 0, -0.18);
    const hm = T3.ball(1.02, T3.pbr(cap, { r: 0.15, cc: 1 }), 30), vz = T3.box(1.5, 0.18, 0.5, 0.06, T3.pbr(cap, { r: 0.3 }));
    hm.scale.set(1, 0.8, 1);
    a.head.add(T3.at(hm, 0, 0.98, -0.12), T3.at(vz, 0, 1.12, 0.82));
    g.add(s.g, a.g);
    S.add(g);
    return { g, s, a };
  };
  const vlogo = T3.ctex(300, 270, (x, w, h) => { F2.txt(x, 'VERMA', w / 2, 100, 84, { col: '#c01f2c', maxW: 280 }); F2.txt(x, 'DHABA', w / 2, 180, 70, { col: '#c01f2c', maxW: 280 }); }), blogo = T3.ctex(300, 270, (x, w, h) => F2.bolt(x, w / 2, h / 2, 0.5, '#ff6a1a'));
  const own = rider({ col: 0xe0222e, box: 0xfff3d6, logo: vlogo.tex, shirt: 0xe0303a, cap: 0xffc42e });
  const net = [0, 1, 2].map(() => rider({ col: 0x18a35a, box: 0xffffff, logo: blogo.tex, shirt: 0x18a35a, cap: 0xffffff }));
  const pet = F2.inst(new THREE.SphereGeometry(0.12, 10, 8), T3.pbr(0xffffff, { r: 0.6 }), 90), pk = Array.from({ length: 90 }, (_, i) => { pet.col(i, [0xff9a1f, 0xffd21f, 0xff5aa0][i % 3]); return [(r() - 0.5) * 2, r(), r(), r() * 9, 0.6 + r()]; });
  const smk = F2.puffs(40, { kind: 'smoke', add: false, op: 0.7 });
  S.add(pet, smk);

  /** ride-out: u 0 → 1 from inside the panel, over the plate, into the lens lane */
  const ride = (o, u, x0, x1, lt, sc) => {
    o.g.visible = u > 0.001;
    const e = E('power2.out')(clamp(u)), y = lerp(Y2(1430), -4.15, e) + Math.sin(clamp(u * 1.5) * PI) * 1.2, z = lerp(-1.2, 4.6, e);
    T3.at(o.g, lerp(x0, x1, e), y, z);
    const wh = Math.max(0, Math.sin(clamp(u * 1.4) * PI)) * 0.5;
    o.g.rotation.set(-wh + Math.sin(lt * 30) * 0.012, (x1 - x0) * 0.12 * (1 - e) + Math.sin(lt * 2.4) * 0.16, Math.sin(lt * 3) * 0.04);
    o.g.scale.setScalar(sc * lerp(0.7, 1, e));
    o.s.roll(lt * 24);
    o.a.head.rotation.y = Math.sin(lt * 4) * 0.2;
  };

  return (lt) => {
    paint.redraw(lt);
    const o0 = K(lt, WA - 0.1, WA + 0.06, 'power4.in'), o1 = K(lt, AK - 0.1, AK + 0.06, 'power4.in');
    [o0, o1].forEach((o, i) => doors[i].forEach(({ g, s }) => { g.rotation.y = s * -(-o * 2.3 - F2.ring(lt, (i ? AK : WA) + 0.06, 0.35, 22, 5)) * -1; const kn = i ? NA : AP; g.position.z = 0.08 + Math.max(0, F2.ring(lt, kn, 0.25, 34, 8)); }));
    lab.forEach((m, i) => { const p = i ? AK - 0.5 : AP, k = K(lt, p, p + 0.14, 'back.out(2.2)'); m.scale.setScalar(Math.max(0.001, k * (1 + F2.ring(lt, i ? AK : WA, 0.2, 26, 6)))); m.position.z = 0.5 + k * 0.4; m.rotation.z = Math.sin(lt * 5 + i) * 0.03; });
    // ---- his own rider
    const u = clamp((lt - WA) / 0.5), mv = K(lt, NA + 0.1, AK, 'power2.inOut');
    ride(own, u, X2(300), lerp(-0.2, -1.95, mv), lt, 1.0);
    own.g.position.z -= mv * 1.6;
    own.g.position.y += mv * 0.35;
    // ---- the app's riders, in formation
    net.forEach((o, i) => ride(o, clamp((lt - AK - i * 0.11) / 0.46), X2(780), [0.95, 2.35, 1.75][i], lt + i, [1, 0.8, 0.66][i]));
    net[1].g.position.z -= 1.4;
    net[2].g.position.z -= 3.0;
    net[1].g.position.y += 0.3;
    net[2].g.position.y += 1.0;
    // ---- marigold petals and exhaust
    const t1 = lt - WA, t2 = lt - AK;
    pk.forEach(([a, b, d, s, z], i) => { const t = i % 2 ? t2 : t1; if (t <= 0) { pet.hide(i); return; } const e = 1 - Math.exp(-t * 3); pet.put(i, X2(i % 2 ? 780 : 300) + a * e * 3.6, Y2(1105) + (b * 5.4) * e - 3.2 * t * t, 0.5 + d * e * 6, t * s, t * s, 0, [z, z * 0.4, z]); });
    pet.done();
    for (let i = 0; i < 40; i++) { const o = i % 2 ? net[0] : own, t = i % 2 ? t2 : t1, p = (lt * 2.4 + i / 20) % 1; if (t < 0.05) { smk.hide(i); continue; } smk.face(st.cam, i, o.g.position.x + Math.sin(i * 7) * 0.3, o.g.position.y + 0.4 + p * 0.5, o.g.position.z - 1.4 - p * 2.4, 0.5 + p * 1.3, 0xfff1dc, 0.5 * (1 - p)); }
    smk.done();
    sun.intensity = (t1 > 0 ? 30 * Math.exp(-t1 * 5) : 0) + (t2 > 0 ? 30 * Math.exp(-t2 * 5) : 0);
    sun.position.x = t2 > 0 ? 1.6 : -1.6;
    T3.cam(st.cam, [
      { t: 0, p: [0, 2.6, 15.5], l: [0, 2.2, 0], fov: 37, roll: -0.08 },
      { t: 0.4, p: [0.5, 1.6, 17.6], l: [0, 1.2, 0], fov: 36, roll: 0.01, ease: 'power3.out' },
      { t: WA - 0.06, p: [-0.5, 0.2, 18.6], l: [-0.1, 0.1, 0], fov: 37, roll: 0.02, ease: 'power1.inOut' },
      { t: WA + 0.3, p: [0.7, -0.9, 19.2], l: [-0.1, -0.1, 0], fov: 38, roll: -0.03, ease: 'power2.out' },
      { t: AK - 0.06, p: [0.5, 0.0, 18.8], l: [0.1, 0.0, 0], fov: 37, roll: 0.02, ease: 'power1.inOut' },
      { t: AK + 0.3, p: [-0.6, -1.0, 19.4], l: [0.05, -0.1, 0], fov: 38, roll: 0.03, ease: 'power2.out' },
      { t: 3.72, p: [0, -0.6, 18.4], l: [0, -0.2, 0], fov: 37, roll: 0, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[T.rider + 0.04, 0.1, 0.2], [WA, 0.22, 0.3], [AK, 0.22, 0.3]]));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
  };
});
