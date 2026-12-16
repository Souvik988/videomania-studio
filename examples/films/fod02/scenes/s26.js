//! canvas=gl,ui bg=#f3efe9
/* s26 · 75.16–80.58 · "Customer app, restaurant app, POS ke saath. Delivery app, website, master dashboard."
   STYLE: PRODUCT FILM, one endless studio, one take. Six real devices, six different entrances, every screen alive. (key scene)
   · 0.14 CUSTOMER APP drops, spins once, lands; a real biryani breaks out of its glass and goes round it
   · 1.00 whip → RESTAURANT APP swings in on its edge like a door; 1.90 the POS slams down next to it and prints
   · 2.86 whip → DELIVERY APP: a scooter drives a full circle round the phone, a route drawn behind it on the floor
   · 3.72 whip → WEBSITE: the laptop is shut, jumps, opens, the hero plate flies out
   · 4.45 whip → MASTER DASHBOARD comes down like a screen in a stadium, and all the others roll in under it: the family photograph */
G3.scene('s26', 5.42, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0xf3efe9, exposure: 1.0, bloom: 0.12, th: 1.3, vig: 0.18, grain: 0.01, fog: [0xf3efe9, 0.004] });
  const S = st.scene, ui = c('ui'), r = R(26);
  const key = F2.light(S, 'soft', { i: 0.75, key: 0xffffff, keyI: 2.3, keyP: [-5, 12, 10], sh: 10, hemi: 0.5, map: 2048 });

  // ------------------------------------------------------------ stations along x; a floor and a wall whose colour changes station by station
  const X = [0, 14, 28, 42, 56], FL = -2.3;
  const BG = [0xff8f5a, 0x5ec4a8, 0x7fb2ff, 0xffc95a, 0x241a52];
  const strip = T3.ctex(2048, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0), tot = X[4] + 28; X.forEach((v, i) => { const u = (v + 14) / tot; g.addColorStop(clamp(u - 0.055), '#' + BG[i].toString(16).padStart(6, '0')); g.addColorStop(clamp(u + 0.055), '#' + BG[i].toString(16).padStart(6, '0')); }); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const wall = T3.plane(X[4] + 28, 40, T3.pbr(0xffffff, { map: strip.tex, r: 0.95, env: 0.35 })), floor = T3.plane(X[4] + 28, 24, T3.pbr(0xffffff, { map: strip.tex, r: 0.35, cc: 0.5, env: 0.5 }));
  T3.at(wall, X[4] / 2, 8, -6);
  T3.at(floor, X[4] / 2, FL, 4);
  floor.rotation.x = -PI / 2;
  wall.receiveShadow = floor.receiveShadow = true;
  S.add(wall, floor);
  // a big soft disc behind every hero
  X.slice(0, 4).forEach((x, i) => { const d = T3.cyl(3.5, 3.5, 0.2, T3.pbr(BG[i], { r: 0.9 }), 90); d.material.color.lerp(new THREE.Color(0xffffff), 0.35); d.rotation.x = PI / 2; S.add(T3.at(d, x, 0.8, -5.6)); });
  const ped = [0, 1, 2, 3].map((i) => { const p = F2.pedestal(i === 1 || i === 3 ? 2.2 : 1.7, 0.6, 0xffffff); T3.at(p, X[i], FL + 0.66, 0); S.add(p); return p; });
  const PY = FL + 0.66;

  const f = F2.family(S), d = f.dev;
  // ------------------------------------------------------------ what breaks out of the glass
  const cutN = ['biryani', 'butter', 'dosa', 'lassi'], cuts = cutN.map((n) => { const m = F2.cut(n, 1.15, { k: 1.02 }); m.renderOrder = 8; S.add(m); return m; });
  const hero = F2.cut('butter', 1.9, { k: 1.02 });
  S.add(hero);
  const rings = F2.tapRings(4, 0xffffff);
  S.add(rings);
  // ------------------------------------------------------------ scooter and its route
  const lg = T3.ctex(300, 270, (x, w, h) => F2.bolt(x, w / 2, h / 2, 3.9, '#ff6a1a')), sc = FC.scooter({ col: 0x2f6bf0, boxCol: 0xffffff, logo: lg.tex });
  sc.g.scale.setScalar(0.5);
  S.add(sc.g);
  const NR = 80, route = F2.inst(new THREE.RoundedBoxGeometry(0.16, 0.05, 0.3, 2, 0.02), T3.pbr(0xffffff, { r: 0.3, em: 0xffffff, ei: 0.4 }), NR);
  S.add(route);
  // receipt out of the POS
  const rec = F2.parchi({ w: 0.62, h: 1.5, res: 420, paint: (x, w, h) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, w, h); F2.txt(x, 'VERMA DHABA', w / 2, 60, 46, { col: '#17130f', maxW: w - 40 }); x.fillStyle = '#17130f'; for (let i = 0; i < 9; i++) x.fillRect(30, 130 + i * 62, (w - 60) * (0.5 + ((i * 37) % 50) / 100), 14); F2.txt(x, '₹880', w / 2, h - 150, 110, { col: '#c01f2c', maxW: w - 40 }); } });
  S.add(rec);
  const puff = F2.puffs(40, { kind: 'smoke', add: false, op: 0.85 }), pk = Array.from({ length: 40 }, () => [r() * 6.28, r(), r()]);
  S.add(puff);
  const conf = F2.inst(new THREE.RoundedBoxGeometry(0.16, 0.16, 0.04, 1, 0.01), T3.pbr(0xffffff, { r: 0.4 }), 120), ck = Array.from({ length: 120 }, (_, i) => { conf.col(i, [0xff6a1a, 0xffc42e, 0x37e08b, 0x6fa8ff, 0xffffff][i % 5]); return [(r() - 0.5) * 9, r() * 3, r(), r() * 12]; });
  S.add(conf);

  const A = { user: T.app + 0.02, resto: T.restaurant, pos: T.pos, rider: T.delivery, web: T.website, dash: T.master + 0.22 }, GA = T.master + 0.1;
  const LABEL = [['Customer app', T.customer, T.restaurant - 0.1], ['Restaurant app', T.restaurant, T.pos - 0.04], ['+ POS', T.pos, T.delivery - 0.1], ['Delivery app', T.delivery, T.website - 0.1], ['Website', T.website, T.master - 0.08], ['Master dashboard', T.master, 9]];

  return (lt) => {
    // ---- which station are we at? only its devices are repainted
    const gather = K(lt, GA, GA + 0.42, 'power3.out');
    d.user.g.visible = lt < 1.2 || gather > 0;
    d.resto.g.visible = (lt > 0.85 && lt < 3.0) || gather > 0;
    d.pos.g.visible = (lt > A.pos - 0.3 && lt < 3.0) || gather > 0;
    d.rider.g.visible = (lt > 2.6 && lt < 3.9) || gather > 0;
    d.web.g.visible = (lt > 3.4 && lt < 4.7) || gather > 0;
    d.dash.g.visible = lt > GA - 0.1;
    f.set({ user: lt - 0.24, resto: lt - 1.0, pos: lt - 1.9, rider: lt - 2.9, web: lt - 3.82, dash: lt - A.dash }, 0, { resto: { br: 0 }, pos: { mode: 0, hit: lt > 2.25 && lt < 2.36 ? 0 : lt > 2.5 && lt < 2.6 ? 4 : -1, press: lt > 2.66 && lt < 2.76 ? 1 : 0 } });

    if (gather <= 0) {
      // 1 ─ customer app: drop, one full spin, squash
      const k = K(lt, 0.02, A.user, 'power3.in'), j = F2.ring(lt, A.user, 0.1, 30, 8);
      f.pose('user', [X[0], PY + 2.05 + (1 - k) * 8 - j, 0.2], [-0.04 + j * 0.5, (1 - k) * -5 + Math.sin(lt * 2.4) * 0.12, j * 0.3], 2.05 * (1 + j * 0.2));
      // 2 ─ restaurant app swings in on its edge
      const h = K(lt, A.resto - 0.16, A.resto + 0.14, 'back.out(1.5)'), side = K(lt, A.pos - 0.22, A.pos, 'power3.inOut');
      f.pose('resto', [X[1] - 0.9 * (1 - h) - side * 1.0, PY + 2.0 - side * 0.1, 0.4 + (1 - h) * -1 + side * 0.3], [-0.04, (1 - h) * -1.5 + side * 0.28 + Math.sin(lt * 2) * 0.06, 0], 2.0 - side * 0.35);
      //     the POS slams
      const p = K(lt, A.pos - 0.16, A.pos, 'power4.in'), pj = F2.ring(lt, A.pos, 0.1, 34, 8);
      f.pose('pos', [X[1] + 0.78, PY + (1 - p) * 8 - pj, 0.1], [0, -0.34 + (1 - p) * 0.7, pj * 0.4], 1.02);
      // 3 ─ delivery app
      const q = K(lt, A.rider - 0.14, A.rider + 0.12, 'back.out(1.3)');
      f.pose('rider', [X[2], PY + 1.95 - (1 - q) * 5, 0], [-0.04, (1 - q) * 3 + Math.sin(lt * 2.2) * 0.2, 0], 1.95);
      // 4 ─ laptop jumps open
      const w = K(lt, A.web - 0.16, A.web + 0.02, 'power3.in'), o = K(lt, A.web + 0.04, A.web + 0.26, 'back.out(1.4)'), wj = F2.ring(lt, A.web + 0.02, 0.14, 26, 7);
      f.pose('web', [X[3], PY + 0.06 + (1 - w) * 6 + Math.sin(o * PI) * 0.7 - wj * 0.4, 0.7], [0.04, (1 - w) * 1.6 + 0.18 * Math.sin(lt * 2), wj * 0.3], 1.42);
      d.web.open(o);
    } else {
      // 5 ─ the family
      d.web.open(1);
      const dq = K(lt, GA - 0.1, A.dash, 'power3.in'), dj = F2.ring(lt, A.dash, 0.16, 26, 6), off = [X[4], 1.35, 0];
      f.stand('dash', 1, undefined, [X[4], 1.35 + (1 - dq) * 9 - dj, 0]);
      d.dash.g.rotation.x = dj * 0.5;
      const from = { web: { p: [X[4] - 9, 1, -2], r: [0, 2, 0], s: 1 }, pos: { p: [X[4] + 9, 1, -2], r: [0, -2, 0], s: 1 }, user: { p: [X[4] - 8, -5, 6], r: [0, 5, 1], s: 1.6 }, resto: { p: [X[4], -9, 7], r: [-3, 0, 0], s: 1.8 }, rider: { p: [X[4] + 8, -5, 6], r: [0, -5, -1], s: 1.6 } };
      ['web', 'pos', 'user', 'rider', 'resto'].forEach((n, i) => { const u = K(lt, A.dash - 0.06 + i * 0.05, A.dash + 0.24 + i * 0.05, 'back.out(1.25)'); f.stand(n, u, from[n], off); d[n].g.position.y += Math.sin(lt * 3 + i) * 0.03; });
    }
    // ---- food round the customer app
    cuts.forEach((m, i) => { const t = lt - A.user - 0.1 - i * 0.05, k = E('back.out(1.6)')(clamp(t / 0.26)), a = i * (PI / 2) + lt * 2.6 - 1; m.visible = t > 0 && lt < 1.3; T3.at(m, X[0] + Math.sin(a) * 1.75 * k, PY + 2.2 + Math.cos(i * 2.1) * 1.1 * k + Math.sin(lt * 3 + i) * 0.1, 0.3 + Math.cos(a) * 1.9 * k); m.scale.setScalar(Math.max(0.001, k * 0.95)); m.quaternion.copy(st.cam.quaternion); });
    // ---- POS prints
    const pr = K(lt, A.pos + 0.16, A.pos + 0.6, 'power1.inOut');
    rec.visible = pr > 0 && gather <= 0;
    { const g = d.pos.g, v = new THREE.Vector3(1.505, 0.8 + pr * 0.66 - 0.72, 0.24); g.updateMatrixWorld(); v.applyMatrix4(g.matrixWorld); rec.position.copy(v); rec.rotation.set(-0.12, g.rotation.y, 0); rec.scale.setScalar(1.02); rec.bend({ cu: pr * 0.5, cx: 0, fl: 0.01, ph: lt * 9 }); }
    // ---- scooter lap
    const su = K(lt, A.rider - 0.04, A.rider + 0.86, 'power1.inOut'), ang = -2.4 + su * 2 * PI * 1.02, RAD = 1.62;
    sc.g.visible = lt > 2.6 && lt < 3.95;
    T3.at(sc.g, X[2] + Math.sin(ang) * RAD, PY + 0.02 - 0.0, Math.cos(ang) * RAD);
    sc.g.rotation.set(0, ang + PI / 2, -0.26);
    sc.roll(lt * 20);
    for (let i = 0; i < NR; i++) { const a = -2.4 + (i / NR) * 2 * PI; if (i / NR > su - 0.04 || !sc.g.visible) { route.hide(i); continue; } route.put(i, X[2] + Math.sin(a) * RAD, PY + 0.03, Math.cos(a) * RAD, 0, a + PI / 2, 0, 1); }
    route.done();
    // ---- plate out of the website
    const hp = K(lt, A.web + 0.26, A.web + 0.6, 'back.out(1.5)');
    hero.visible = hp > 0 && gather <= 0;
    T3.at(hero, X[3] + 0.8, PY + 1.6 + hp * 1.35, 0.4 + hp * 1.9);
    hero.rotation.z = -lt * 0.9;
    hero.scale.setScalar(Math.max(0.001, hp * 0.95));
    // ---- dust at every landing
    const L = [[A.user, X[0], PY, 0.4], [A.pos, X[1] + 0.8, PY, 0.6], [A.web + 0.02, X[3], PY, 1], [A.dash, X[4], 0.9, 0.5]].filter(([t]) => lt > t && lt < t + 0.6).pop();
    pk.forEach(([a, b, e], i) => { if (!L) { puff.hide(i); return; } const t = lt - L[0], g = 1 - Math.exp(-t * 6); puff.face(st.cam, i, L[1] + Math.cos(a) * (1 + g * 2.4), L[2] + 0.1 + b * g * 0.6, L[3] + Math.sin(a) * (0.6 + g * 1.6), 0.4 + g * 0.9, 0xffffff, clamp(0.6 - t * 1.4)); });
    puff.done();
    const ct = lt - A.dash - 0.2;
    ck.forEach(([a, b, e, s], i) => { if (ct <= 0) { conf.hide(i); return; } conf.put(i, X[4] + a, 8.5 + b - ct * (3 + e * 4), -1 + e * 5, ct * s, ct * s * 0.7, 0, 1); });
    conf.done();
    key.position.set(st.cam.position.x - 5, 12, 10);
    if (key.target) { key.target.position.set(st.cam.position.x, 0, 0); key.target.updateMatrixWorld(); }
    // ---- one take: dolly, whip, dolly, whip
    const wh = [[T.restaurant - 0.2, 0, 1], [T.delivery - 0.22, 1, 2], [T.website - 0.22, 2, 3], [T.master - 0.14, 3, 4]];
    let cx = X[0];
    wh.forEach(([t, a, b]) => { if (lt > t) cx = lerp(X[a], X[b], K(lt, t, t + 0.26, 'power3.inOut')); });
    const sp = wh.reduce((m, [t]) => Math.max(m, lt > t && lt < t + 0.26 ? Math.sin(((lt - t) / 0.26) * PI) : 0), 0);
    const seg = wh.filter(([t]) => lt > t).pop(), s0 = seg ? lt - seg[0] : lt, dr = Math.sin(clamp(s0 / 1.8) * PI * 0.5);
    const base = seg && seg[2] === 4 ? [0, 1.2, 21.6, 1.75] : [0, 0.75, 12.6, 0.55], si = wh.filter(([t]) => lt > t).length;
    T3.cam(st.cam, [{ t: 0, p: [cx + (si % 2 ? 1 : -1) * lerp(1.5, -0.5, dr), base[1] + lerp(0.8, 0, dr), base[2] - dr * (si === 4 ? 1.6 : 1.3) + sp * 2 + (si === 1 ? K(lt, A.pos - 0.2, A.pos + 0.1, 'power2.out') * 2.6 : 0)], l: [cx + 0, base[3], 0], fov: 33 + sp * 10, roll: sp * (si % 2 ? 0.1 : -0.1) + Math.sin(lt * 1.6) * 0.012 }], lt, F2.shakes(lt, [[A.user, 0.1, 0.22], [A.pos, 0.16, 0.25], [A.web + 0.02, 0.1, 0.2], [A.dash, 0.24, 0.35]]));
    st.render(lt, {});
    // ---- whip streaks + the name of each thing on a tag
    ui.clearRect(0, 0, 1080, 1920);
    if (sp > 0.05) { const q = R(Math.floor(lt * 30)); for (let i = 0; i < 40; i++) { ui.fillStyle = `rgba(255,255,255,${sp * 0.5 * q()})`; ui.fillRect(0, q() * 1920, 1080, 2 + q() * 9); } }
    LABEL.forEach(([s, a, b], i) => {
      if (lt < a - 0.04 || lt > b + 0.1) return;
      const k = K(lt, a - 0.04, a + 0.14, 'back.out(1.8)'), o = K(lt, b, b + 0.1, 'power2.in'), y = 232, dk = i === 5;
      ui.save();
      ui.translate(540, y - (1 - k) * 300 - o * 300);
      ui.rotate((1 - k) * 0.2);
      ui.font = `92px ${F2.POP.includes('{s}') ? "'Poppins ExtraBold'" : "'Poppins ExtraBold'"}`;
      const w = Math.min(900, ui.measureText(s).width + 110);
      ui.shadowColor = 'rgba(40,20,0,.28)'; ui.shadowBlur = 40; ui.shadowOffsetY = 18;
      ui.fillStyle = dk ? '#ff6a1a' : '#17130f';
      ui.beginPath(); ui.roundRect(-w / 2, -84, w, 168, 84); ui.fill();
      ui.shadowColor = 'transparent';
      F2.txt(ui, s, 0, 6, 92, { col: '#fff', maxW: w - 90 });
      ui.restore();
    });
  };
});
