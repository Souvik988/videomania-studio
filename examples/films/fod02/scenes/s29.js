//! canvas=gl,ui bg=#000
/* s29 · 85.52–90.06 · "Aur ab? Price? Sirf paanch hazaar rupaye mahina. Monthly subscription."
   STYLE: THE DROP. A clean frame, one object, one action. Photoreal thermal printer, the size of a building. (key scene)
   · 0.00 black. A single green LED. 0.39 (ab?) it blinks      · 0.83 (price?) the lid light comes up: a printer, alone on an endless floor
   · 1.30 the frame is cleared, the printer inhales (squash)     · 1.48 (sirf) KA-CHUNK: the bill starts
   · 2.04 (paanch) ₹5 … 2.14 , … 2.24 (hazaar) 0 0 0 — every glyph is burned on its own line of heat, the paper climbs past the lens, lit from behind
   · 2.60 / 2.76 rupaye, mahina printed    · 2.92 the cutter bites; the bill tears free and hangs, the camera goes once round it
   · 3.41 MONTHLY / 3.76 SUBSCRIPTION: a real rubber stamp comes round from behind the lens and leaves its ring on the paper */
G3.scene('s29', 4.54, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0x030203, exposure: 1.05, bloom: 0.34, th: 1.0, vig: 0.5, grain: 0.022, ca: 0.0012, near: 0.05, fog: [0x030203, 0.02] });
  const S = st.scene, ui = c('ui'), r = R(29);
  const kl = F2.light(S, 'soft', { i: 0.3, key: 0xfff0dc, keyI: 1, keyP: [-5, 11, 8], sh: 9, hemi: 0.12, map: 2048 });
  const rimL = new THREE.SpotLight(0xff6a1a, 0, 40, 0.5, 0.8, 1.6), rimR = new THREE.SpotLight(0x5f8cff, 0, 40, 0.5, 0.8, 1.6), top = new THREE.SpotLight(0xffffff, 0, 40, 0.36, 0.7, 1.5);
  T3.at(rimL, -9, 5, -6);
  T3.at(rimR, 9, 6, -6);
  T3.at(top, 0, 16, 3);
  top.castShadow = true;
  top.shadow.mapSize.set(1536, 1536);
  top.shadow.bias = -0.0005;
  [rimL, rimR, top].forEach((l) => { l.target.position.set(0, 2, 0); S.add(l, l.target); });

  // ------------------------------------------------------------ the floor: black lacquer, one ring of light around the printer
  const fl = T3.plane(90, 90, T3.pbr(0x0c0b0f, { r: 0.22, cc: 1, ccr: 0.08, env: 0.7 }));
  fl.rotation.x = -PI / 2;
  fl.receiveShadow = true;
  S.add(fl);
  const ringM = T3.glow(0xff6a1a, 1.4), ring = T3.mesh(new THREE.TorusGeometry(4.3, 0.035, 10, 160), ringM, false);
  ring.rotation.x = PI / 2;
  S.add(T3.at(ring, 0, 0.05, 0));

  // ------------------------------------------------------------ THE PRINTER
  const P = new THREE.Group(), body = T3.pbr(0x17181d, { r: 0.42, cc: 0.5, bump: T3.noiseTex(3, 0.35, [5, 5]), bs: 0.6 }), sh = T3.pbr(0x24262e, { r: 0.3, cc: 0.8 }), or = T3.pbr(0xff6a1a, { r: 0.25, cc: 1, em: 0xff5a10, ei: 0.25 });
  P.add(T3.at(T3.box(5.4, 2.1, 4.4, 0.36, body), 0, 1.15, 0), T3.at(T3.box(5.1, 0.7, 4.0, 0.3, sh), 0, 2.2, -0.1), T3.at(T3.box(5.46, 0.1, 4.46, 0.04, or), 0, 0.5, 0));
  [[-2.1, 1.6], [2.1, 1.6], [-2.1, -1.6], [2.1, -1.6]].forEach(([x, z]) => P.add(T3.at(T3.cyl(0.34, 0.4, 0.2, F2.rubber(), 30), x, 0.06, z)));
  const jawF = T3.box(4.1, 0.2, 0.34, 0.06, sh), jawB = T3.box(4.1, 0.2, 0.34, 0.06, sh);
  P.add(T3.at(jawF, 0, 2.62, 0.5), T3.at(jawB, 0, 2.62, -0.18));
  // serrated cutter
  const blade = new THREE.Group(), bl = F2.steel({ hex: 0xe8ecf2, r: 0.2 });
  for (let i = 0; i < 34; i++) { const t = T3.mesh(new THREE.ConeGeometry(0.062, 0.2, 4), bl); T3.at(t, -1.98 + i * 0.12, 2.8, 0.4); blade.add(t); }
  P.add(blade);
  const led = T3.ball(0.085, T3.glow(0x37e08b, 2.2), 20), ledL = F2.point(S, 0x37e08b, 0, 7, 2, 1.8, 3);
  P.add(T3.at(led, 1.98, 1.6, 2.22));
  const bb = T3.ctex(500, 160, (x, w, h) => { F2.bolt(x, 70, h / 2, 2.1, '#ff6a1a'); F2.txt(x, 'SHOTLIN', 300, h / 2 + 6, 78, { col: '#e9e6ef', maxW: 350 }); });
  P.add(T3.at(T3.plane(1.9, 0.61, T3.pbr(0xffffff, { map: bb.tex, tr: true, r: 0.5, em: 0x333333, ei: 0.4 })), -1.3, 1.45, 2.215));
  [0, 1].forEach((i) => P.add(T3.at(T3.box(0.5, 0.2, 0.1, 0.06, i ? or : sh), 1.1 + i * 0.0, 1.5 - i * 0.36, 2.2)));
  S.add(P);
  const slotL = F2.point(S, 0xffc48a, 0, 9, 0, 3.0, 0.3);

  // ------------------------------------------------------------ THE BILL: 3.7 wide, 7.8 long, a canvas that burns in row by row
  const W = 3.7, H = 7.6, PX = 1100, PH = Math.round((PX * H) / W);
  // layout in canvas px, from the top of the paper
  const Y = { head: 250, price: 860, per: 1330, stamp: 1830 };
  const draw = (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.beginPath();
    x.moveTo(0, 26);
    for (let i = 0; i <= 44; i++) x.lineTo((i / 44) * w, i % 2 ? 0 : 26);
    x.lineTo(w, h); x.lineTo(0, h); x.closePath();
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#f1ece2'); g.addColorStop(0.5, '#fffdf8'); g.addColorStop(1, '#efe9de');
    x.fillStyle = g; x.fill();
    F2.bolt(x, 170, Y.head - 20, 3.6, '#17130f');
    F2.txt(x, 'SHOTLIN', 620, Y.head - 70, 130, { col: '#17130f', maxW: 640 });
    F2.txt(x, 'Restaurant system, poora', 620, Y.head + 40, 54, { col: '#17130f', font: F2.MONO, maxW: 700 });
    x.setLineDash([24, 14]); x.strokeStyle = '#17130f'; x.lineWidth = 6;
    x.beginPath(); x.moveTo(60, 430); x.lineTo(w - 60, 430); x.stroke();
    x.beginPath(); x.moveTo(60, 1500); x.lineTo(w - 60, 1500); x.stroke();
    x.setLineDash([]);
    F2.txt(x, 'SIRF', w / 2, 530, 110, { col: '#17130f', maxW: 700 });
    F2.txt(x, '₹5,000', w / 2, Y.price, 330, { col: '#17130f', maxW: w - 90 });
    F2.txt(x, '/ mahina', w / 2, Y.per - 150, 150, { col: '#c8341a', maxW: 800 });
    const q = R(8); let a = 120;
    while (a < w - 120) { const b = 5 + q() * 17; x.fillStyle = '#17130f'; x.fillRect(a, h - 250, b, 150); a += b + 5 + q() * 13; }
    // rubber-stamp ring, inked by the stamp at 3.76
  };
  const tex = T3.ctex(PX, PH, (x, w, h) => draw(x, w, h));
  const paper = T3.sheet(W, H, 14, 60, new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.86, side: THREE.DoubleSide, alphaTest: 0.5, envMapIntensity: 0.7, emissive: 0xffffff, emissiveMap: tex.tex, emissiveIntensity: 0.06 }));
  paper.castShadow = true;
  paper.frustumCulled = false;
  S.add(paper);
  const pp = paper.geometry.attributes.position, base = Float32Array.from(pp.array);
  // the line of heat that writes
  const heat = T3.mesh(new THREE.BoxGeometry(W, 0.05, 0.03), T3.glow(0xff8a3a, 2.2), false);
  S.add(heat);

  // ------------------------------------------------------------ the stamp
  const stp = new THREE.Group(), wd = F2.wood({ a: '#7a3d1c', b: '#3c1a0a', seed: 5 });
  stp.add(T3.at(T3.cyl(0.95, 0.95, 0.34, wd, 60), 0, 0.2, 0), T3.at(T3.mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.34, 0.3], [0.26, 0.8], [0.42, 1.25], [0.46, 1.6], [0.3, 1.9], [0, 1.96]].map(([a, b]) => new THREE.Vector2(a, b)), 40), wd), 0, 0.36, 0), T3.at(T3.cyl(0.92, 0.92, 0.08, T3.pbr(0x9c1620, { r: 0.6 }), 60), 0, 0, 0));
  S.add(stp);
  const inkT = T3.ctex(900, 900, (x, w, h, o = {}) => {
    x.clearRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2); x.strokeStyle = x.fillStyle = '#c01f2c';
    x.lineWidth = 22; x.beginPath(); x.arc(0, 0, 420, 0, 7); x.stroke(); x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 385, 0, 7); x.stroke();
    F2.txt(x, 'MONTHLY', 0, -90, 165, { col: '#c01f2c', maxW: 640 });
    if (o.b) { x.fillRect(-372, 12, 744, 150); F2.txt(x, 'SUBSCRIPTION', 0, 92, 118, { col: '#fff8ea', maxW: 690 }); F2.bolt(x, 0, 258, 2.6, '#c01f2c'); F2.bolt(x, 0, -262, 2.6, '#c01f2c'); }
    const q = R(5); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(0,0,0,${q() * 0.7})`; x.beginPath(); x.arc((q() - 0.5) * 900, (q() - 0.5) * 900, q() * 6, 0, 7); x.fill(); }
    x.restore();
  });
  const ink = T3.plane(2.35, 2.35, new THREE.MeshStandardMaterial({ map: inkT.tex, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -6, side: THREE.DoubleSide }));
  ink.renderOrder = 8;
  S.add(ink);

  // ------------------------------------------------------------ air: paper dust, ink mist, sparks from the cutter
  const dust = F2.embers(90, { box: [9, 12, 7], size: 0.045, up: 0.5, col: [0xffe2c0, 0xffffff] }), sp = F2.burst(170, { seed: 12, sp: 10, g: 11, size: 0.07, life: 0.7, cone: [0, 1.2] }), mist = F2.puffs(24, { kind: 'smoke', add: false, op: 0.8 }), mk = Array.from({ length: 24 }, () => [r() * 6.28, r(), r()]), scrap = F2.inst(new THREE.PlaneGeometry(0.14, 0.1), T3.pbr(0xfffdf4, { r: 0.9, ds: 1 }), 120), sc = Array.from({ length: 120 }, () => [r() * 6.28, r(), r(), r() * 10]);
  S.add(dust, sp, mist, scrap);

  const ON = T.price - 0.02, GO = T.sirf - 0.04, CUT = T.mahina + 0.3, ST1 = T.monthly + 0.12, ST2 = T.subscription;
  // how much paper is out (in canvas px), tied to spoken words: each word brings its line to the slot
  const FEED = [[GO, 0], [GO + 0.16, 620], [T.paanch - 0.1, 660], [T.paanch + 0.06, 830], [T.hazaar, 930], [T.hazaar + 0.12, 1060], [T.rupaye, 1120], [T.mahina + 0.06, 1400], [CUT - 0.06, PH - 60]];
  const feed = (t) => { if (t <= FEED[0][0]) return 0; for (let i = 1; i < FEED.length; i++) if (t < FEED[i][0]) { const [a, x] = FEED[i - 1], [b, y] = FEED[i]; return lerp(x, y, E('power1.inOut')((t - a) / (b - a))); } return PH - 60; };

  return (lt) => {
    const on = K(lt, ON, ON + 0.22, 'power2.out'), blink = lt < ON ? (lt > T.ab - 0.03 && Math.floor((lt - T.ab) * 9) % 2 === 0 ? 1 : 0.18) : 1;
    // ---- light arrives on "price?"
    const fk = lt > ON && lt < ON + 0.2 ? (Math.floor((lt - ON) * 40) % 2 ? 0.35 : 1) : 1;
    kl.intensity = on * 0.62 * fk;
    top.intensity = on * 170 * fk;
    rimL.intensity = K(lt, ON + 0.1, ON + 0.5) * 900;
    rimR.intensity = K(lt, ON + 0.2, ON + 0.6) * 700;
    S.environmentIntensity = 0.03 + on * 0.36;
    ledL.intensity = blink * 7;
    led.material.color && led.material.color.setHex(0x37e08b).multiplyScalar(blink * 2.4 + 0.2);
    ring.scale.setScalar(Math.max(0.01, lerp(0.3, 1, K(lt, GO, GO + 0.4, 'expo.out'))));
    ring.visible = lt > GO;
    // ---- the machine: inhale, kick, rattle while feeding, bite
    const inh = Math.sin(clamp((lt - (GO - 0.26)) / 0.26) * PI) * (lt < GO ? 1 : 0), fd = feed(lt), v = clamp((feed(lt + 0.02) - fd) / 34), kick = F2.ring(lt, GO, 0.06, 40, 7) + F2.ring(lt, CUT, 0.08, 44, 7), rt = v * (lt < CUT ? 1 : 0);
    P.scale.set(1 + inh * 0.05 - kick * 0.4, 1 - inh * 0.1 + kick, 1 + inh * 0.05);
    P.position.set(Math.sin(lt * 190) * 0.014 * rt, Math.abs(Math.sin(lt * 150)) * 0.02 * rt, 0);
    P.rotation.z = Math.sin(lt * 120) * 0.003 * rt;
    const bite = Math.max(0, 1 - Math.abs(lt - CUT) / 0.06);
    jawF.position.z = 0.5 - bite * 0.22;
    blade.position.z = -bite * 0.34;
    blade.position.y = bite * 0.12;
    // ---- the paper: rises out of the slot, leans back, then is free
    const out = (fd / PH) * H, free = K(lt, CUT, CUT + 0.34, 'power3.out'), drift = Math.max(0, lt - CUT);
    const hit = F2.ring(lt, ST1, 1, 24, 7) + F2.ring(lt, ST2, 1.3, 24, 7);
    paper.visible = out > 0.05;
    const SY = 2.74, curl = lerp(0.045, 0.02, free);
    for (let i = 0; i < pp.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1] + H / 2; // 0 (bottom) … H (top)
      const u = by - (H - out); // height above the slot
      let y, z;
      if (u <= 0 && free <= 0) { y = -0.2; z = 0; } else { const q = Math.max(0, u); z = -(1 - Math.cos(q * curl)) / curl + Math.sin(q * 1.3 - lt * 13) * 0.05 * Math.min(1, q / 3) * (1 - free * 0.5) - Math.exp(-(((bx - 0.15) ** 2) + (by - (H - (Y.stamp / PH) * H)) ** 2) * 0.5) * hit * 0.45; y = Math.sin(q * curl) / curl; }
      z += (bx / W) ** 2 * lerp(0.35, 0.22, free);
      pp.setXYZ(i, bx, y, z);
    }
    pp.needsUpdate = true;
    paper.geometry.computeVertexNormals();
    const spin = K(lt, CUT + 0.02, ST1 - 0.1, 'power2.inOut');
    paper.position.set(Math.sin(lt * 1.7) * 0.06 * free, SY + P.position.y + free * 0.75 + Math.sin(drift * 2.4) * 0.08 + hit * 0.03, 0.16 + free * 0.5);
    paper.rotation.set(free * (-0.02 + hit * 0.02), Math.sin(lt * 1.3) * 0.06 * free + hit * 0.02, free * (0.02 + Math.sin(lt * 1.9) * 0.012));
    const printing = fd > 10 && lt < CUT - 0.05 && v > 0.02;
    heat.visible = printing;
    T3.at(heat, 0, SY + 0.04, 0.2);
    slotL.intensity = printing ? 12 * (0.7 + 0.3 * Math.sin(lt * 90)) : Math.exp(-Math.max(0, lt - CUT) * 10) * 20 * (lt > GO ? 1 : 0);
    // ---- cutter sparks and paper crumbs, one puff of warm smoke at the slot
    sp.draw(st.cam, lt - CUT, { x: 0, y: SY + 0.1, z: 0.5, pow: 3.4 });
    sc.forEach(([a, b, d, s], i) => { const t = lt - CUT; if (t <= 0 || t > 1.2) { scrap.hide(i); return; } scrap.put(i, (b - 0.5) * 4 + Math.cos(a) * t * 2, Math.max(0.03, SY + 0.1 + (1 + d * 3) * t - 5.5 * t * t), 0.6 + Math.sin(a) * t * 2 + t, t * s, t * s * 0.7, 0, 0.6 + d); });
    scrap.done();
    mk.forEach(([a, b, d], i) => { const t0 = GO + b * 1.3, t = lt - t0; if (t <= 0 || t > 0.9) { mist.hide(i); return; } mist.face(st.cam, i, (d - 0.5) * 3.6, SY + t * 2.2, -0.1 + Math.sin(a) * 0.4, 0.5 + t * 1.8, 0xd8c8bc, Math.sin(clamp(t / 0.9) * PI) * 0.16); });
    mist.done();
    dust.draw(st.cam, lt + 2, { y: 4, z: 1, k: 0.5 + on * 1.2 });
    // ---- the stamp: round from behind the lens, down, twist, away
    const L1 = [0.1, SY + 0.75 + (H - (Y.stamp / PH) * H), 0.72], a1 = K(lt, ST1 - 0.3, ST1, 'power3.in'), b1 = K(lt, ST1 + 0.05, ST1 + 0.18, 'power2.out') * (1 - K(lt, ST2 - 0.12, ST2, 'power4.in')), off = K(lt, ST2 + 0.08, ST2 + 0.36, 'power2.in'), dz = (1 - a1) * 9 + b1 * 1.5 + off * 7;
    stp.visible = lt > ST1 - 0.32 && off < 1;
    T3.at(stp, L1[0] + (1 - a1) * 4 + off * 4, L1[1] - (1 - a1) * 3 + b1 * 0.3 - off * 3, L1[2] + 0.1 + dz);
    stp.rotation.set(PI / 2, 0, (1 - a1) * 1.2 - off * 0.8);
    inkT.redraw({ b: lt >= ST2 });
    ink.visible = lt >= ST1;
    T3.at(ink, L1[0], L1[1] + Math.sin(drift * 2.4) * 0.08, L1[2] - 0.02 - hit * 0.3 + 0.04);
    ink.rotation.z = 0.1;
    const full = K(lt, GO, T.paanch, 'power2.inOut');
    // ---- camera: low and still in the dark; rides up with the price; once round the free bill; square on for the stamp
    const orb = Math.sin(spin * PI) * 0.75;
    T3.cam(st.cam, [
      { t: 0, p: [1.9, 2.0, 9.0], l: [1.4, 1.7, 0], fov: 26, roll: 0 },
      { t: ON, p: [1.2, 2.2, 12.0], l: [0.6, 2.0, 0], fov: 30, roll: 0, ease: 'power1.inOut' },
      { t: GO - 0.04, p: [-0.4, 2.8, 19.5], l: [0, 2.6, 0], fov: 32, roll: 0.01, ease: 'power3.out' },
      { t: T.paanch - 0.1, p: [-2.4, 3.2, 15.6], l: [0, 4.4, 0], fov: 33, roll: -0.03, ease: 'power2.inOut' },
      { t: T.hazaar + 0.16, p: [1.2, 4.6, 12.6], l: [0, 4.5, 0], fov: 33, roll: 0.015, ease: 'power1.inOut' },
      { t: CUT, p: [0.4, 4.6, 16.8], l: [0, 5.5, 0], fov: 34, roll: 0, ease: 'power1.inOut' },
      { t: ST1 - 0.1, p: [-0.2, 6.6, 19.4], l: [0, 6.9, 0], fov: 33, roll: 0, ease: 'power2.inOut' },
      { t: ST2 + 0.1, p: [0.2, 6.5, 18.0], l: [0, 6.9, 0], fov: 33, roll: 0.012, ease: 'power1.inOut' },
      { t: 4.54, p: [0, 6.7, 16.6], l: [0, 7.0, 0], fov: 33, roll: 0, ease: 'power1.out' },
    ], lt, F2.shakes(lt, [[GO, 0.16, 0.25], [T.paanch, 0.1, 0.2], [T.hazaar, 0.14, 0.2], [CUT, 0.26, 0.3], [ST1, 0.2, 0.25], [ST2, 0.34, 0.3]]));
    if (orb > 0.001) { const p = st.cam.position, a = orb, x = p.x, z = p.z; p.x = x * Math.cos(a) + z * Math.sin(a); p.z = -x * Math.sin(a) + z * Math.cos(a); st.cam.lookAt(0, lerp(5.5, 6.9, spin), 0); }
    st.render(lt, { flash: lt > CUT && lt < CUT + 0.034 ? 0.35 : lt > ST2 && lt < ST2 + 0.034 ? 0.2 : 0, bloom: 0.34 + full * 0.06 });

    // ---- "AB?" typed next to the LED, the only type before the drop
    ui.clearRect(0, 0, 1080, 1920);
    const q = [['Aur ab?', T.aur, ON - 0.04], ['Price?', ON, GO - 0.1]];
    q.forEach(([s, a, b]) => { const k = K(lt, a - 0.02, a + 0.12, 'power3.out') * (1 - K(lt, b, b + 0.06)); if (k <= 0) return; ui.save(); ui.globalAlpha = k; F2.txt(ui, s, 540, 520 + (1 - k) * 40, s === 'Price?' ? 190 : 130, { col: '#fff', maxW: 900 }); ui.restore(); });
  };
});
