//! canvas=bk bg=#1a0a06
/* s33 · 99.46–104.80 · "Follow karo, aur comment mein likho: PARCHI."
   STYLE: everything comes home. The real @shotlin_official profile on a real phone, in a kitchen full of falling order slips. (key scene)
   · 0.00 the phone is stabbed up through the pile on the same spike that opened the film   · 0.13 (follow) finger, Follow → Following ✓, hearts
   · 0.96 (comment) the phone flips on its spine: the comment sheet      · 1.42 (likho) P-A-R-C-H-I, one key per letter, sent
   · 2.05 (PARCHI) six slips, one giant letter each, slam out of the glass and are stabbed into a row
   · 3.05 they fly together, crumple into one ball, and the ball bursts: the Shotlin bolt, handle, sticker. Slips keep orbiting it
   · 5.10 one last slip falls across the frame and stops in mid-air, exactly where it stopped before */
G3.scene('s33', 5.34, ({ q, c, el, tl, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const a = c('bk'), b = c('ui');
  const TAP = 0.5, FLIP = T.comment - 0.1, SENT = T.parchi - 0.08, END = 3.3, r = R(33);

  // ------------------------------------------------------------ the two real screens
  const Gm = { left: 285, top: 380, w: 510, h: 1104, r: 72, b: 14, depth: 26 }, SC = Gm.w / 390;
  const A = APP.phoneWith(q('#s33-p1'), APP.sProfile(), Gm).ph, B = APP.phoneWith(q('#s33-p2'), APP.sComments(), Gm).ph;
  const k = (ph, n) => ph.scr.querySelector(`[data-k="${n}"]`);
  const fbtn = k(A, 'follow'), flbl = k(A, 'flbl'), typed = k(B, 'typed'), caret = k(B, 'caret'), mine = k(B, 'mine'), send = k(B, 'send'), list = k(B, 'list');
  const CM = [['verma_dhaba', 'PARCHI'], ['sharma.sweets', 'Verma ji ne bola tha 😅'], ['dosa.junction', 'Mera waiter bhi girta hai 😂'], ['biryani.bhai', 'PARCHI'], ['cafe.ravi', 'Kitchen screen chahiye!'], ['tandoor.tales', 'PARCHI 🙌'], ['chai.adda', 'Shukravaar se pehle chahiye']];
  for (let i = 3; i < 7; i++) { const n = list.children[i % 3].cloneNode(true); n.dataset.k = 'c' + i; n.children[0].style.background = ['#9b6bff', '#ff4f8b', '#ffcf33', '#3ddc84'][i - 3]; list.appendChild(n); }
  CM.forEach(([u, t], i) => { const row = k(B, 'c' + i), d = row && row.children[1]; if (d && d.children.length >= 2) { d.children[0].textContent = `${u} · ${i * 2 + 1}m`; d.children[1].textContent = t; } });
  mine.querySelectorAll('div').forEach((d) => { if (!d.children.length && d.textContent.trim() === 'DUKAAN') d.textContent = 'PARCHI'; });
  const FOL = [Gm.left + 105 * SC, Gm.top + 345 * SC], SND = [Gm.left + 350 * SC, Gm.top + 800 * SC], fin = FX.finger(q('#s33-fx'), { size: 190, z: 90 });
  FX.press(tl, fin, FOL[0], FOL[1], TAP, { from: [300, 500], dur: 0.2, hold: 0.07, out: [340, 600], size: 190 });
  FX.press(tl, fin, SND[0], SND[1], SENT, { from: [260, 500], dur: 0.14, hold: 0.05, out: [300, 600], size: 190 });

  // ------------------------------------------------------------ 3D: slips, letters, spike, bolt
  const st = T3.stage(el('gl'), { fov: 34, exposure: 1.02, vig: 0, grain: 0 }), S = st.scene;
  S.environment = T3.env();
  S.environmentIntensity = 0.6;
  S.add(new THREE.HemisphereLight(0xffffff, 0x7a4a2a, 0.9));
  T3.sun(S, 0xffffff, 2.2, [-5, 8, 10], 11);
  const orl = new THREE.PointLight(0xff6a1a, 60, 30);
  S.add(T3.at(orl, 4, -3, 6));
  const spike = T3.grp(T3.cyl(0.07, 0.1, 9, F2.steel({ r: 0.25, env: 2 }), 24), T3.at(T3.mesh(new THREE.ConeGeometry(0.07, 0.7, 24), F2.steel({ r: 0.2, env: 2.4 })), 0, 4.85, 0));
  // six slips, one letter each
  const WORD = 'PARCHI', LT = [...WORD].map((ch, i) => {
    const s = F2.parchi({ w: 1.02, h: 1.5, nx: 12, ny: 16, res: 520, paint: (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#f3e6c2'); x.fillStyle = g; x.fillRect(0, 22, w, h - 22);
      x.beginPath(); for (let j = 0; j <= 18; j++) x.lineTo((j / 18) * w, j % 2 ? 4 : 24); x.fill();
      x.fillStyle = 'rgba(192,31,44,.85)'; x.fillRect(0, 92, w, 7); x.fillStyle = 'rgba(40,90,190,.2)'; for (let j = 0; j < 9; j++) x.fillRect(0, 170 + j * 66, w, 3);
      F2.txt(x, `No. 06${i + 1}`, 30, 62, 42, { col: '#c01f2c', font: F2.MONO, align: 'left' });
      F2.txt(x, ch, w / 2, h * 0.57, ch === 'I' ? 520 : 500, { col: i % 2 ? '#c01f2c' : '#17130f', maxW: w * 0.86 });
    } });
    s.castShadow = true;
    const g = new THREE.Group();
    g.add(s);
    S.add(g);
    return { g, s };
  });
  // loose slips for the weather and the orbit
  const NS = 30, slT = T3.ctex(300, 400, (x, w, h) => F2.slip(x, w, h, { big: '₹', col: '#17130f', no: '061' })), loose = Array.from({ length: NS }, (_, i) => { const m = T3.sheet(0.62, 0.84, 4, 5, new THREE.MeshStandardMaterial({ map: slT.tex, roughness: 0.95, side: THREE.DoubleSide })); const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, (p.getX(j) ** 2) * 0.8 - (p.getY(j) ** 2) * 0.4); m.geometry.computeVertexNormals(); S.add(m); return { m, s: [r(), r(), r(), r()] }; });
  const ball = T3.mesh(new THREE.IcosahedronGeometry(0.9, 5), T3.pbr(0xfff6df, { r: 0.95, env: 0.4, bump: T3.noiseTex(8, 1, [3, 3]), bs: 6 }));
  { const p = ball.geometry.attributes.position, z = (x, y, w) => Math.abs(Math.sin(x * 5.1 + y * 3.3) * Math.cos(w * 4.7 - x * 2.1)); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = p.getZ(i), f = 0.78 + z(x, y, w) * 0.32; p.setXYZ(i, x * f, y * f, w * f); } ball.geometry.computeVertexNormals(); }
  S.add(ball);
  const bs = new THREE.Shape();
  [[178, 8], [6, 212], [38, 193], [132, 212], [78, 235], [46, 392], [207, 180], [175, 188], [85, 172], [138, 160]].map(([x, y]) => [(x - 106) / 62, (200 - y) / 62]).forEach(([x, y], i) => (i ? bs.lineTo(x, y) : bs.moveTo(x, y)));
  const bolt = T3.mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.8, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.22, bevelSegments: 2 }), T3.pbr(0x0b0b0e, { m: 0.5, r: 0.2, cc: 1, env: 2.4 }));
  bolt.geometry.translate(0, 0, -0.4);
  S.add(bolt);
  const ringM = [0, 1].map((i) => { const m = T3.mesh(new THREE.TorusGeometry(3.1 + i * 0.35, 0.045, 10, 100), T3.glow([0xffffff, 0xffe27a][i], 1.4), false); S.add(m); return m; });
  const conf = F2.inst(new THREE.PlaneGeometry(0.2, 0.26), T3.pbr(0xffffff, { r: 0.9, ds: 1 }), 170), ck = Array.from({ length: 170 }, (_, i) => { conf.col(i, [0xfff6df, 0xffd23f, 0xffffff, 0xc01f2c, 0xfff6df, 0xff6a1a][i % 6]); return [r() * 6.28, r(), r(), r() * 12]; });
  S.add(conf);
  const heart = (x, y, s, rot, col) => { b.save(); b.translate(x, y); b.rotate(rot); b.scale(s, s); b.fillStyle = col; b.beginPath(); b.moveTo(0, 30); b.bezierCurveTo(-60, -10, -34, -56, 0, -24); b.bezierCurveTo(34, -56, 60, -10, 0, 30); b.fill(); b.restore(); };
  const hs = Array.from({ length: 34 }, () => [r(), r(), r(), r()]), CY = 1.9, kit = T3.img('plate_kitchen');

  return (lt) => {
    const be = lt - END, fin2 = K(lt, END - 0.02, END + 0.3);
    // ================================================================ background
    a.setTransform(1, 0, 0, 1, 0, 0);
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, 1080, 1920);
    const g = a.createRadialGradient(540, 880, 40, 540, 960, 1250);
    if (be < 0) { g.addColorStop(0, '#8a3a14'); g.addColorStop(0.5, '#3c1508'); g.addColorStop(1, '#120503'); } else { g.addColorStop(0, '#ffa04a'); g.addColorStop(0.5, '#f0641a'); g.addColorStop(1, '#a8320a'); }
    a.fillStyle = g;
    a.fillRect(0, 0, 1080, 1920);
    if (kit.ready && be < 0.3) { a.save(); a.globalAlpha = 0.34 * (1 - fin2); a.filter = 'blur(14px)'; const s = 1980 / kit.height * (1 + lt * 0.03); a.drawImage(kit, 540 - (kit.width * s) / 2 + Math.sin(lt) * 20, -20, kit.width * s, kit.height * s); a.restore(); }
    if (be >= 0) { a.save(); a.translate(540, 700); a.rotate(lt * 0.25); a.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 18; i++) { a.rotate((2 * PI) / 18); a.beginPath(); a.moveTo(0, 0); a.lineTo(1700, -130); a.lineTo(1700, 130); a.fill(); } a.restore(); }

    // ================================================================ phones: stabbed up, tapped, flipped, knocked back
    const up = K(lt, 0.0, 0.2, 'power4.out'), st1 = F2.ring(lt, 0.2, 1, 26, 7), fp = clamp((lt - FLIP) / 0.3), half = fp < 0.5, rec = lt > T.parchi ? Math.exp(-(lt - T.parchi) * 6) * Math.sin((lt - T.parchi) * 30) : 0, back = K(lt, T.parchi - 0.04, T.parchi + 0.2, 'power3.out'), away = K(lt, END - 0.3, END - 0.04, 'power3.in');
    const base = { y: lerp(1500, 0, up) - st1 * 60 + rec * 30 + back * 130 + Math.sin(lt * 2) * 8, rotation: lerp(22, 2.5, up) + st1 * 5 + Math.sin(lt * 1.4) - back * 2, transformOrigin: '540px 960px' }, sc = lerp(1, 0.84, back) * (1 - away * 0.97);
    gsap.set(q('#s33-p1'), { ...base, opacity: half && away < 1 ? 1 : 0, scaleX: (half ? Math.cos(fp * PI) : 0.001) * sc, scaleY: sc });
    gsap.set(q('#s33-p2'), { ...base, opacity: !half && away < 1 ? 1 : 0, scaleX: (half ? 0.001 : -Math.cos(fp * PI)) * sc, scaleY: sc, filter: `brightness(${1 - back * 0.4})` });
    A.setTilt(Math.sin(lt * 1.1) * 5 + st1 * 14, lerp(50, 6, up) + Math.sin(lt * 0.8) * 4);
    B.setTilt(Math.sin(lt * 1.1) * 5, 6 + Math.sin(lt * 0.8) * 4);
    const fo = lt > TAP + 0.08;
    flbl.textContent = fo ? 'Following ✓' : 'Follow';
    fbtn.style.background = fo ? '#26262e' : '#3b5bff';
    fbtn.style.transform = `scale(${1 - Math.max(0, 1 - Math.abs(lt - TAP - 0.04) / 0.08) * 0.12})`;
    const kk = clamp((lt - T.likho) / (SENT - T.likho - 0.06)), sent = lt > SENT + 0.06;
    typed.textContent = sent ? '' : WORD.slice(0, Math.round(6 * kk));
    caret.style.opacity = Math.floor(lt * 4) % 2 ? 1 : 0.15;
    const m = clamp((lt - SENT - 0.06) / 0.3);
    mine.style.opacity = m;
    mine.style.transform = `translateY(${(1 - E('back.out(2)')(m)) * 120}px)`;
    send.style.transform = `scale(${lt > SENT - 0.02 && lt < SENT + 0.12 ? 0.85 : 1})`;
    list.style.transform = `translateY(${-K(lt, FLIP + 0.2, T.parchi, 'power1.inOut') * 130}px)`;

    // ================================================================ spike: up behind the phone with it, gone with the flip
    const su = K(lt, 0.08, 0.2, 'power4.in') * (1 - K(lt, FLIP - 0.1, FLIP + 0.06, 'power2.in'));
    if (su > 0) { const y = lerp(2100, 96, su), sg = a.createLinearGradient(518, 0, 562, 0); sg.addColorStop(0, '#5c6470'); sg.addColorStop(0.35, '#ffffff'); sg.addColorStop(0.6, '#aab2be'); sg.addColorStop(1, '#3a404a'); a.fillStyle = sg; a.beginPath(); a.moveTo(540, y); a.lineTo(562, y + 190); a.lineTo(564, 2000); a.lineTo(516, 2000); a.lineTo(518, y + 190); a.fill(); }
    // ================================================================ letters
    const suck = K(lt, END - 0.34, END - 0.06, 'power2.in');
    LT.forEach(({ g: o, s }, i) => {
      const t0 = T.parchi - 0.05 + i * 0.055, p = K(lt, t0 - 0.16, t0 + 0.03, 'power3.in'), h = lt - t0 - 0.03, sl = h > 0 ? Math.exp(-h * 8) * Math.cos(h * 30) : 0;
      o.visible = p > 0 && lt < END;
      if (!o.visible) return;
      const cx = (i - 2.5) * 0.73, cy = 1.1 + (i % 2 ? -0.1 : 0.1);
      o.position.set(lerp(lerp(0, cx, p), 0, suck), lerp(lerp(-2.4, cy, p), CY, suck) + Math.sin(lt * 4 + i) * 0.03, lerp(lerp(-4, 2.6, p) + Math.sin(p * PI) * 4, 0, suck));
      o.rotation.set((1 - p) * 5 + suck * 6, (1 - p) * (i % 2 ? 4 : -4) + Math.sin(lt * 3 + i) * 0.12 + suck * 8, (i % 2 ? 0.06 : -0.06) + sl * 0.2);
      o.scale.setScalar(0.75 * (1 + sl * 0.14) * (1 - suck * 0.6));
      s.bend({ cu: p < 1 ? 0.9 : -sl * 0.7 + 0.1 + suck * 2.4, cx: suck * 2.6 + sl * 0.4, fl: 0.03 + (1 - p) * 0.12, ph: lt * 18 + i, lift: 0.07 });
    });
    const bp = K(lt, END - 0.16, END - 0.04, 'power2.out') * (be < 0 ? 1 : 0);
    ball.visible = bp > 0;
    T3.at(ball, 0, CY, 0.6);
    ball.scale.setScalar(Math.max(0.01, bp * (1.1 + Math.sin(lt * 60) * 0.06)));
    ball.rotation.set(lt * 13, lt * 9, 0);
    // ================================================================ loose slips: weather first, an orbit at the end
    const orb = K(lt, END + 0.05, END + 0.7, 'power3.out');
    loose.forEach(({ m: o, s: [u, v, w, e] }, i) => {
      if (be < 0) {
        const t = ((lt * (0.34 + v * 0.3) + w) % 1), side = u < 0.5 ? -1 : 1;
        o.visible = true;
        o.position.set(side * (2.1 + e * 1.2) + Math.sin(lt * 2 + i) * 0.3, 6 - t * 12.5, -2 + v * 5);
        o.rotation.set(lt * (2 + u * 2) + i, Math.sin(lt * 2 + i) * 1.2, i);
        o.scale.setScalar(0.85);
      } else {
        const n = 14;
        o.visible = i < n;
        const an = lt * 1.5 + (i / n) * 2 * PI, rd = 2.25 * orb;
        o.position.set(Math.sin(an) * rd, CY + Math.sin(an + 0.7) * 0.62, Math.cos(an) * rd);
        o.rotation.set(0.1, an + PI / 2 + PI / 2, 0.2);
        o.scale.setScalar(Math.max(0.01, 0.78 * orb));
      }
    });
    // ---- the last slip falls through the end card and stops
    { const L = loose[NS - 1].m, f = K(lt, 4.55, 4.98, 'power1.in'), hold = lt > 4.98; if (be > 0) { L.visible = lt > 4.55; L.position.set(1.15 - Math.sin(f * 5) * 0.5 * (1 - f), lerp(6, -3.65, f) + F2.ring(lt, 4.98, 0.12, 24, 7), 4.2); L.rotation.set(hold ? -0.1 : (1 - f) * 5, (1 - f) * 3, hold ? 0.12 + Math.sin(lt * 3) * 0.02 : (1 - f) * 4 + 0.12); L.scale.setScalar(1.15); } }
    // ================================================================ the bolt
    const bk = E('elastic.out(1,.5)')(clamp(be / 0.7));
    bolt.visible = be > 0;
    T3.at(bolt, 0, CY, 0);
    bolt.scale.setScalar(Math.max(0.01, bk * 0.8 * (1 + Math.max(0, Math.sin(lt * 7)) * 0.02)));
    bolt.rotation.set(0, lerp(-9, 0, E('power3.out')(clamp(be / 0.9))) + Math.sin(lt * 2.2) * 0.4, 0);
    ringM.forEach((o, i) => { o.visible = be > 0; T3.at(o, 0, CY, 0); o.scale.setScalar(Math.max(0.01, E('back.out(1.6)')(clamp((be - i * 0.08) / 0.4)) * 0.74)); o.rotation.set(1.35 + Math.sin(lt * 1.2 + i) * 0.2, lt * (i ? -1 : 1.2), 0); });
    ck.forEach(([u, v, w, s], i) => { const t = be > 0 ? be : lt - T.parchi - 0.02; if (t <= 0 || t > 2.3) { conf.hide(i); return; } const e = 1 - Math.exp(-t * 3), rr = (1 + v * 5) * e; conf.put(i, Math.cos(u) * rr, (be > 0 ? CY : 1.0) + Math.sin(u) * rr * 1.2 + 1.4 * t - 2 * t * t, 1 + w * 5 * e, t * s, t * s * 0.6, t * 4, 0.6 + v); });
    conf.done();
    const sh = F2.shakes(lt, [[0.2, 0.2, 0.25], ...LT.map((_, i) => [T.parchi - 0.02 + i * 0.055, 0.1, 0.12]), [END + 0.02, 0.45, 0.35]]);
    st.cam.position.set(sh[0] + Math.sin(lt * 0.9) * 0.3, sh[1], 16);
    st.cam.lookAt(sh[0] * 0.4, sh[1] * 0.4, 0);
    st.render(lt);

    // ================================================================ type
    hs.forEach(([u, v, w, e], i) => { const t = lt - TAP - 0.06 - i * 0.012; if (t <= 0 || t > 1.1 || lt > END) return; heart(FOL[0] + Math.sin(t * 5 + i) * 40 + (u - 0.5) * 900 * t, FOL[1] - (500 + v * 900) * t + 700 * t * t, (0.6 + w) * Math.min(1, t * 8) * (1 - t * 0.7), (e - 0.5) * 1.4, ['#ff3a6e', '#ff6a1a', '#ffd23f'][i % 3]); });
    const head = (s, t0, t1, col) => { const p = clamp((lt - t0 + 0.04) / 0.15), o = 1 - K(lt, t1 - 0.08, t1); if (p <= 0 || o <= 0) return; b.save(); b.globalAlpha = p * o; const z = lerp(1.9, 1, E('power4.in')(p)); b.translate(540, 250); b.scale(z, z); F2.txt(b, s, 0, 0, 150, { col, line: '#1a0a04', lw: 30, maxW: 900 }); b.restore(); };
    head('Follow karo', T.follow, T.comment - 0.04, '#fff');
    head('Comment mein', T.comment, T.likho - 0.02, '#fff');
    head('likho…', T.likho, T.parchi - 0.02, '#ffd23f');
    if (be > 0.1) {
      const p = E('back.out(1.7)')(clamp((be - 0.16) / 0.3)), p2 = E('back.out(2)')(clamp((be - 0.4) / 0.28));
      if (p > 0) { b.save(); b.translate(540, 1190); b.scale(p, p); b.fillStyle = 'rgba(0,0,0,.3)'; b.beginPath(); b.roundRect(-400, -56, 800, 140, 70); b.fill(); b.fillStyle = '#fff'; b.beginPath(); b.roundRect(-400, -72, 800, 140, 70); b.fill(); F2.txt(b, '@shotlin_official', 0, 0, 78, { col: '#17130f', font: F2.INT, maxW: 720 }); b.restore(); }
      if (p2 > 0) { b.save(); b.translate(540, 1400); b.rotate(-0.045 + Math.sin(lt * 5) * 0.012); b.scale(p2, p2); b.fillStyle = '#7a5a00'; b.beginPath(); b.roundRect(-360, -60, 720, 148, 34); b.fill(); b.fillStyle = '#ffd23f'; b.beginPath(); b.roundRect(-360, -76, 720, 148, 34); b.fill(); F2.txt(b, 'Comment “PARCHI”', 0, 2, 82, { col: '#17130f', maxW: 650 }); b.restore(); }
    }
    if (be >= 0 && be < 0.045) { b.fillStyle = '#fff'; b.fillRect(0, 0, 1080, 1920); }
  };
});
