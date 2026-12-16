//! canvas=gl,ui bg=#0c0805
/* s13 · 31.30–35.58 · "Order seedha kitchen ki screen pe. Timer ke saath. Parchi… gayab."
   STYLE: PHOTOREAL KITCHEN, one continuous steadicam move.
   · 0.00 we ride behind the order — a slip of light — between hanging pans and steam, straight at the wall monitor
   · 0.80 (kitchen) it hits the glass; 0.98 the ticket slams down, wall-size; two more follow
   · 1.93 (timer) the clock is torn out of the screen: a ring of sixty steel ticks, fully round, filling while the lens goes round it
   · 3.02 (parchi…) an old paper slip drifts down between us and all this
   · 3.65 (gayab) it burns to dust from the bottom up; behind it the screen is calm and green */
G3.scene('s13', 4.28, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 40, bg: 0x0a0705, exposure: 1.06, bloom: 0.42, th: 1.05, vig: 0.42, grain: 0.03, ca: 0.0012 });
  const S = st.scene, ui = c('ui'), r = R(31);
  F2.light(S, 'kitchen', { i: 0.9, key: 0xffdcae, keyI: 1.9, keyP: [-5, 9, 7], sh: 8, hemi: 0.25 });
  const grn = F2.point(S, 0x37e08b, 0, 14, 0, 3.4, 1.6), fl = F2.point(S, 0xff7a22, 30, 16, -4.6, 1.4, -2);

  // ------------------------------------------------------------ plate and set
  const pl = F2.plate(S, 'plate_kitchen', { z: -9, h: 25, y: 3.2, blur: 6, dim: 0.9, res: 1024 });
  const steel = F2.steel({ r: 0.3, env: 1.3 }), dark = T3.pbr(0x15181c, { r: 0.4, m: 0.5 });
  const wall = T3.at(T3.box(6.6, 4.5, 0.2, 0.08, T3.pbr(0x2a2f35, { r: 0.35, m: 0.7, bump: F2.steelMap(), bs: 0.5 })), 0, 3.55, -0.42);
  const pass = T3.grp(T3.at(T3.box(12, 0.18, 2.6, 0.04, steel), 0, -0.4, 0.8), T3.at(T3.box(11.8, 3, 2.4, 0.05, dark), 0, -2, 0.8));
  S.add(wall, pass);
  // heat lamps over the pass
  const lamps = [-3.1, 3.1].map((x) => { const g = T3.grp(T3.mesh(new THREE.ConeGeometry(0.62, 0.72, 34, 1, true), F2.brass()), T3.at(T3.ball(0.2, T3.glow(0xffb45a, 4), 16), 0, -0.22, 0), T3.at(T3.cyl(0.025, 0.025, 5, dark, 8), 0, 2.8, 0)); g.children[0].material.side = THREE.DoubleSide; T3.at(g, x, 5.3, 1.6); S.add(g); return g; });
  // plates waiting on the pass: three real dishes with steam
  const dish = ['butter', 'biryani', 'paneer'].map((n, i) => { const g = new THREE.Group(), m = F2.cut(n, 1.5, { k: 1.02 }); m.rotation.x = -1.0; g.add(T3.at(m, 0, 0.18, 0)); T3.at(g, -2.2 + i * 2.2, -0.2, 1.0); S.add(g); return g; });
  const steam = F2.steam(18, { w: 5.5, h: 3.6, size: 1.6, col: 0xffe7cc }), em = F2.embers(40, { box: [11, 7, 5], size: 0.06 });
  // pans hanging in the foreground that we fly between
  const pans = Array.from({ length: 6 }, (_, i) => { const g = T3.grp(T3.at(T3.mesh(new THREE.CylinderGeometry(0.72, 0.56, 0.26, 40, 1, true), F2.castiron()), 0, -1.5, 0), T3.at(T3.cyl(0.56, 0.56, 0.04, F2.castiron(), 40), 0, -1.62, 0), T3.at(T3.box(0.12, 1.3, 0.05, 0.02, steel), 0, -0.5, -0.3)); g.children[0].material.side = THREE.DoubleSide; g.rotation.x = 1.2; T3.at(g, (i % 2 ? 1 : -1) * (1.7 + (i % 3) * 0.35), 6.3, 12 - i * 1.5); S.add(g); return g; });

  // ------------------------------------------------------------ the wall screen
  const mon = F2.monitor(UI.kds, { w: 5.9, k: 1.25, foot: false, arm: true });
  T3.at(mon.g, 0, 3.6, 0);
  S.add(mon.g);
  const tick = (s, k, items, t0, slot, ready) => ({ src: s, kind: k, items, t0, slot, ready });
  const TK = [tick('Table 4', 'table', [['2', 'Paneer Tikka'], ['1', 'Dal Makhani'], ['6', 'Roti']], T.screen - 0.02, 0, 3.7), tick('Counter', 'counter', [['1', 'Butter Chicken'], ['2', 'Lassi']], T.pe, 1), tick('Table 9', 'table', [['3', 'Biryani'], ['1', 'Raita']], T.pe + 0.22, 2)];
  const flashP = F2.puffs(3), rip = F2.tapRings(4, 0x37e08b);
  S.add(flashP);
  mon.g.add(T3.at(rip, -1.9, 0, 0.09));

  // ------------------------------------------------------------ the order: slip of light
  const slip = F2.parchi({ w: 0.95, h: 1.28, res: 600 });
  slip.write({ digital: 1 });
  Object.assign(slip.material, { emissive: new THREE.Color(0xffffff), emissiveMap: slip.tex.tex, emissiveIntensity: 0.75 });
  S.add(slip);
  const path = new THREE.CatmullRomCurve3([[0.4, 2.6, 15], [-0.7, 3.6, 11], [0.7, 4.4, 7], [-0.5, 3.7, 3.4], [-1.9, 3.6, 0.1]].map((p) => new THREE.Vector3(...p)));
  const at = (u) => { const p = path.getPoint(clamp(u)); return [p.x, p.y, p.z]; };
  const tail = F2.trail(60, { size: 1.1 });
  S.add(tail);

  // ------------------------------------------------------------ the timer ring and its digits, as solid objects
  const ring = F2.ringTimer({ r: 1.75, tube: 0.26 });
  S.add(ring);
  const num = [...'0123456789:'].reduce((o, ch) => { const t = T3.text(ch, { size: 1.0, depth: 0.28, bevel: 0.03, mat: T3.pbr(0xffffff, { r: 0.2, cc: 1, em: 0x37e08b, ei: 0.2 }), side: T3.pbr(0x0d6a3f, { r: 0.3, em: 0x18c878, ei: 0.5 }) }); o[ch] = t; return o; }, {});
  const digs = [0, 1, 2, 3, 4].map((i) => { const g = new THREE.Group(), set = {}; (i === 2 ? ':' : '0123456789').split('').forEach((ch) => { const q = num[ch].clone(); q.visible = false; g.add(q); set[ch] = q; }); S.add(g); return { g, set, cur: '' }; });

  // ------------------------------------------------------------ the paper slip and its dust
  const par = F2.parchi({ w: 2.0, h: 2.72, res: 900 });
  S.add(par);
  const burn = F2.dissolve(par, { seed: 9, dir: 1 });
  const ND = 420, dust = F2.inst(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 }), ND), dk = Array.from({ length: ND }, (_, i) => { dust.col(i, [0xfff3cf, 0xe9d7a0, 0x3a2412, 0xd9b86a][i % 4]); return [(r() - 0.5) * 2, r(), r(), r(), r()]; }), spk = F2.puffs(90), sk = Array.from({ length: 90 }, () => [(r() - 0.5) * 2, r(), r(), r()]);
  S.add(dust, spk);

  const HIT = T.kitchen, TM = T.timer, PA = T.parchi, GO = T.gayab;
  return (lt) => {
    // ---- flight
    const u = K(lt, 0, HIT, 'power1.in'), p = at(u), n = at(Math.min(1, u + 0.02));
    slip.visible = lt < HIT;
    T3.at(slip, ...p);
    slip.rotation.set(-0.9 + u * 0.9, Math.atan2(n[0] - p[0], 1) * 0.5, (n[0] - p[0]) * -3);
    slip.bend({ cu: 0.7, fl: 0.1, ph: lt * 34 });
    tail.draw(st.cam, at, lt < HIT ? u : 1 + (lt - HIT) * 2, { len: 0.4, pow: 0.55, a: 1 - K(lt, HIT, HIT + 0.2) });
    const h = lt - HIT;
    flashP.face(st.cam, 0, -1.9, 3.6, 0.3, 5 * (0.4 + h), 0x37e08b, h > 0 ? 2 * Math.exp(-h * 9) : 0);
    flashP.face(st.cam, 1, -1.9, 3.6, 0.3, 2.2, 0xffffff, h > 0 ? 2.4 * Math.exp(-h * 14) : 0);
    flashP.hide(2);
    flashP.done();
    rip.set(h, 1.5);
    // ---- the screen
    mon.set(lt, { tickets: TK, cols: 3, speed: 7, timer: true, clock: '21:04' });
    mon.g.rotation.y = F2.ring(lt, HIT, 0.05, 26, 6);
    mon.g.position.z = -F2.ring(lt, T.screen, 0.16, 30, 7);
    grn.intensity = (h > 0 ? 10 + 60 * Math.exp(-h * 5) : u * 20) + (lt > TM ? 12 : 0);
    grn.position.set(h > 0 ? -1 : p[0], h > 0 ? 3.6 : p[1], h > 0 ? 2 : p[2] + 0.4);
    // ---- the timer
    const t = lt - TM, q = K(lt, TM - 0.1, TM + 0.2, 'back.out(1.5)'), away = K(lt, PA - 0.06, PA + 0.26, 'power2.inOut');
    ring.visible = t > -0.1 && away < 1;
    const prog = clamp(0.06 + Math.max(0, t) * 0.62);
    ring.set(prog, lt);
    T3.at(ring, lerp(-1.9, 0, q), lerp(5.0, 3.55, q), lerp(0.1, 2.6, q) - away * 2.4);
    ring.scale.setScalar(Math.max(0.001, lerp(0.08, 1, q) * (1 - away)));
    ring.rotation.set(0, (1 - q) * 3 + Math.sin(lt * 1.6) * 0.16, 0);
    const str = `00:${String(Math.min(59, Math.floor(prog * 24))).padStart(2, '0')}`;
    digs.forEach((d, i) => {
      const ch = str[i];
      if (ch !== d.cur) { if (d.cur) d.set[d.cur].visible = false; d.set[ch].visible = true; d.cur = ch; }
      d.g.visible = ring.visible;
      const s = ring.scale.x * 0.78, X = [-1.12, -0.5, 0, 0.5, 1.12][i] * 0.88;
      T3.at(d.g, ring.position.x + Math.cos(ring.rotation.y) * X * s * 1.18, ring.position.y - 0.3 * s + Math.abs(F2.ring(lt, TM + 0.2 + i * 0.03, 0.2, 26, 7)), ring.position.z + 0.24 - Math.sin(ring.rotation.y) * X * s * 1.18);
      d.g.rotation.y = ring.rotation.y;
      d.g.scale.setScalar(s * 0.84);
    });
    // ---- the paper
    const f = K(lt, PA - 0.14, GO - 0.1, 'power2.out'), k = K(lt, GO - 0.04, GO + 0.5, 'power1.in');
    par.visible = lt > PA - 0.14 && k < 1;
    const py = lerp(7.6, 3.45, f), pz = 4.4;
    T3.at(par, Math.sin(lt * 3.4) * 0.34 * (1 - f) + 0.05, py, pz);
    par.rotation.set(-0.1 + Math.sin(lt * 4) * 0.16 * (1 - f), Math.sin(lt * 3) * 0.3 * (1 - f * 0.7), Math.sin(lt * 3.4 + 1) * 0.2 * (1 - f * 0.6));
    par.bend({ cu: 0.22, cx: 0.1, fl: 0.05 + k * 0.06, ph: lt * 7 });
    const fy = burn.set(k) * 2.72;
    dk.forEach(([a, b, d, e, g], i) => {
      const born = GO - 0.04 + 0.54 * Math.sqrt(b), age = lt - born;
      if (age <= 0 || lt < GO - 0.04) { dust.hide(i); return; }
      const y0 = 3.45 + (0.5 - b) * -2.72 * -1;
      const yy = 3.45 - (b - 0.5) * -2.72;
      dust.put(i, a + 0.05 + age * (1.4 + d * 2.4) + Math.sin(age * 6 + e * 9) * 0.14, yy + age * (0.5 + e * 1.9) - age * age * 0.5, pz + (g - 0.4) * age * 2.4, age * 9 * d, age * 7 * e, g * 6, (0.5 + g) * Math.max(0, 1 - age * 0.9));
    });
    dust.done();
    sk.forEach(([a, b, d, e], i) => { const born = GO - 0.04 + 0.54 * Math.sqrt(b), age = lt - born; if (age <= 0 || age > 0.5) { spk.hide(i); return; } spk.face(st.cam, i, a + 0.05 + age * (1 + d * 2), 3.45 + (b - 0.5) * 2.72 + age * (0.8 + e * 2), pz + 0.05 + e * age, 0.12 * (1 - age * 2) * (0.6 + d), 0xffa040, 4); });
    spk.done();
    // ---- life on the set
    pans.forEach((g, i) => { g.rotation.z = Math.sin(lt * 2.4 + i) * 0.06 + (lt < 0.6 ? Math.sin(lt * 16 + i) * 0.12 * Math.exp(-lt * 2) : 0); g.visible = lt < 1.0; });
    lamps.forEach((g, i) => { g.rotation.z = Math.sin(lt * 1.5 + i * 2) * 0.02 + F2.ring(lt, HIT, 0.1, 12, 3); });
    steam.draw(st.cam, lt + 3, { y: 0, z: 1.2, a: 0.1 });
    em.draw(st.cam, lt + 3, { y: 2.4, z: 2, k: 2 });
    fl.intensity = 26 * (0.8 + 0.2 * Math.sin(lt * 37));
    pl.dim(0.85 + (h > 0 ? 0.2 * Math.exp(-h * 5) : 0));
    // ---- steadicam
    if (lt < HIT) {
      const b = at(Math.max(0, u - 0.14));
      T3.cam(st.cam, [{ t: 0, p: [b[0] * 0.6, b[1] + 0.35, p[2] + 4.4], l: [p[0] * 0.7, p[1] + 0.1, p[2] - 4], fov: lerp(62, 56, u), roll: (n[0] - p[0]) * 1.6 }], lt, [Math.sin(lt * 21) * 0.03, Math.cos(lt * 17) * 0.03, 0]);
    } else {
      T3.cam(st.cam, [
        { t: HIT, p: [-1.7, 3.8, 5.2], l: [-1.85, 3.62, 0], fov: 50, roll: 0 },
        { t: 1.06, p: [-1.5, 3.5, 6.0], l: [-1.75, 3.5, 0], fov: 46, roll: -0.03, ease: 'power3.out' },
        { t: 1.7, p: [0.5, 3.4, 14.6], l: [0, 3.2, 0], fov: 46, roll: 0.01, ease: 'power1.inOut' },
        { t: 2.1, p: [1.5, 3.2, 11.4], l: [0, 3.5, 1.4], fov: 44, roll: 0.04, ease: 'power3.out' },
        { t: 2.95, p: [-1.9, 3.6, 11.2], l: [0, 3.45, 1.4], fov: 43, roll: -0.03, ease: 'power1.inOut' },
        { t: 3.3, p: [-0.2, 3.5, 11.0], l: [0, 3.4, 2], fov: 42, roll: 0, ease: 'power2.inOut' },
        { t: 4.28, p: [0.2, 3.5, 11.6], l: [0, 3.45, 0], fov: 42, roll: 0, ease: 'power1.inOut' },
      ], lt, F2.shakes(lt, [[HIT, 0.14, 0.3], [T.screen, 0.2, 0.3], [T.pe, 0.1, 0.2], [TM, 0.16, 0.3]]));
    }
    st.render(lt, { flash: h > 0 && h < 0.04 ? 0.35 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
    if (lt < HIT) D2.speed(ui, 540, 900, lt, { col: 'rgba(170,255,210,.5)', r0: lerp(900, 640, u), r1: 1500, n: 40, w: 0.01, a: u });
  };
});
