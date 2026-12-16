// fod02 film library 2/4 — the cast and the sets, all modelled by hand in code
//   FC.stick(o)      true-3D ink stickman: bean body, ball head with drawn expressions, IK arms and legs.  .pose({...}) .run(phase)
//   FC.mann(o)       lacquered faceless mannequin with jointed fingers, for the noir scenes                 .pose({...})
//   FC.clay(o)       Verma ji in plasticine: belly, handlebar moustache, gamchha                            .pose({...})
//   FC.corridor(S,o) the long dhaba kitchen corridor: tiles, counters, lamps, swing door, floor drain
//   FC.scooter(o)    toy delivery scooter with a box       FC.table() FC.chair()      FC.dhaba(o) blocky dhaba with a roof terrace
//   FC.paneer()      charred paneer cube material + geometry                 FC.claymat(hex)
(function () {
  const { clamp, lerp, R, E } = GF;
  const { pbr, toon, glow, box, cyl, ball, at, mesh, V3 } = T3;
  const { inst, between, ik, once } = F2;
  const PI = Math.PI;
  const INK = '#191410';

  // ==================================================================== drawn faces for the stickman
  /** key: 'eyes|brows|mouth' e.g. 'wide|up|o'.  eyes: dot wide x happy sleep squint · brows: flat up sad angry none · mouth: line o shout smile sad teeth wob */
  const faceTex = (key) =>
    once('sf' + key, () => T3.ctex(384, 384, (c) => {
      const [e, b, m] = key.split('|');
      c.translate(192, 190);
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = c.fillStyle = INK;
      [-58, 58].forEach((x, k) => {
        const s = k ? 1 : -1;
        c.lineWidth = 13;
        c.beginPath();
        if (e === 'dot') { c.ellipse(x, 0, 15, 23, 0, 0, 7); c.fill(); }
        if (e === 'wide') { c.fillStyle = '#fff'; c.ellipse(x, 0, 40, 46, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(x + 4, 4, 11, 0, 7); c.fill(); }
        if (e === 'x') { c.moveTo(x - 24, -24); c.lineTo(x + 24, 24); c.moveTo(x + 24, -24); c.lineTo(x - 24, 24); c.stroke(); }
        if (e === 'happy') { c.arc(x, 14, 28, 3.5, 5.9); c.stroke(); }
        if (e === 'sleep') { c.arc(x, -8, 28, 0.4, 2.7); c.stroke(); }
        if (e === 'squint') { c.moveTo(x - 24 * s, -18); c.lineTo(x + 16 * s, 0); c.lineTo(x - 24 * s, 18); c.stroke(); }
        if (e === 'star') { c.fillStyle = '#ffcf33'; for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, q = i % 2 ? 17 : 40; c.lineTo(x + Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.lineWidth = 9; c.stroke(); c.fillStyle = INK; }
        c.lineWidth = 15;
        c.beginPath();
        const y = -72;
        if (b === 'flat') { c.moveTo(x - 30, y); c.lineTo(x + 30, y); }
        if (b === 'up') { c.moveTo(x - 30, y - 10); c.quadraticCurveTo(x, y - 36, x + 30, y - 10); }
        if (b === 'angry') { c.moveTo(x - 32 * s, y + 20); c.lineTo(x + 32 * s, y - 14); }
        if (b === 'sad') { c.moveTo(x - 32 * s, y - 20); c.lineTo(x + 32 * s, y + 12); }
        if (b !== 'none') c.stroke();
      });
      const y = 84;
      c.lineWidth = 13;
      c.beginPath();
      if (m === 'line') { c.moveTo(-34, y); c.lineTo(34, y); c.stroke(); }
      if (m === 'smile') { c.arc(0, y - 30, 48, 0.4, 2.74); c.stroke(); }
      if (m === 'sad') { c.arc(0, y + 46, 46, 3.7, 5.7); c.stroke(); }
      if (m === 'wob') { c.moveTo(-44, y); for (let i = 0; i <= 8; i++) c.lineTo(-44 + i * 11, y + (i % 2 ? 11 : -7)); c.stroke(); }
      if (m === 'o') { c.ellipse(0, y, 22, 29, 0, 0, 7); c.fillStyle = '#7a1c22'; c.fill(); c.stroke(); }
      if (m === 'teeth') { c.roundRect(-54, y - 24, 108, 50, 16); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = 6; for (let q = -36; q <= 36; q += 18) { c.beginPath(); c.moveTo(q, y - 22); c.lineTo(q, y + 24); c.stroke(); } c.beginPath(); c.moveTo(-52, y); c.lineTo(52, y); c.stroke(); }
      if (m === 'shout') { c.moveTo(-58, y - 30); c.lineTo(58, y - 30); c.bezierCurveTo(60, y + 66, -60, y + 66, -58, y - 30); c.fillStyle = '#7a1c22'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-60, y - 30, 120, 18); c.fillStyle = '#f2788c'; c.beginPath(); c.ellipse(0, y + 44, 36, 22, 0, 0, 7); c.fill(); c.restore(); c.stroke(); }
      if (m === 'grin') { c.moveTo(-62, y - 22); c.quadraticCurveTo(0, y - 6, 62, y - 22); c.bezierCurveTo(54, y + 54, -54, y + 54, -62, y - 22); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    }).tex);

  const stick = ({ out = 0xf2a51f, apron = null, hair = 0x3b2a20, hat = null, towel = null, ol = 0.03, mou = false } = {}) => {
    const g = new THREE.Group(), black = new THREE.MeshToonMaterial({ color: 0x191410, gradientMap: null }), tor = new THREE.Group(), head = new THREE.Group();
    g.add(tor);
    // bean body, lathe
    const prof = [[0, -0.16], [0.3, -0.14], [0.44, 0.02], [0.47, 0.25], [0.42, 0.55], [0.34, 0.85], [0.26, 1.06], [0.14, 1.17], [0, 1.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const bodyGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(28), 30);
    bodyGeo.computeVertexNormals();
    const body = mesh(bodyGeo, toon(out, { steps: 3 }));
    body.scale.z = 0.82;
    T3.outline(body, ol, 0x191410);
    tor.add(body);
    if (apron != null) {
      const ap = mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0.48, 0.0], [0.505, 0.25], [0.45, 0.55], [0.375, 0.84]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(10), 18, -0.95, 1.9), toon(apron, { steps: 3, ds: 1 }));
      ap.scale.z = 0.84;
      T3.outline(ap, 0.012, 0x191410);
      tor.add(ap);
    }
    if (towel != null) { const tw = box(0.2, 0.62, 0.1, 0.04, toon(towel, { steps: 3 })); at(tw, 0.26, 0.86, 0.22); tw.rotation.set(-0.25, 0, 0.18); T3.outline(tw, 0.014, 0x191410); tor.add(tw); }
    // head
    at(head, 0, 1.62, 0);
    const hb = ball(0.6, toon(0xfdfdf9, { steps: 4 }), 36);
    hb.scale.set(1.1, 1.0, 0.92);
    T3.outline(hb, ol, 0x191410);
    head.add(hb);
    const fm = new THREE.MeshBasicMaterial({ transparent: true, map: faceTex('dot|flat|line'), toneMapped: false, depthWrite: false });
    const fp = mesh(new THREE.SphereGeometry(0.61, 24, 18, PI / 2 - 0.92, 1.84, PI / 2 - 0.86, 1.72), fm, false);
    fp.scale.set(-1.1, 1.0, 0.93);
    fm.side = THREE.DoubleSide;
    // sphere patches mirror u: flip it back
    { const u = fp.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); }
    fp.scale.x = 1.1;
    fp.rotation.y = 0;
    fp.renderOrder = 3;
    head.add(fp);
    if (hair != null) {
      const hm = toon(hair, { steps: 3 });
      [[-0.1, 0.5, 0.06, 0.34, 0.2, 0.44, 0.2], [0.26, 0.46, 0.02, 0.34, 0.2, 0.42, -0.35], [-0.4, 0.34, -0.04, 0.24, 0.26, 0.4, 0.7], [0.02, 0.3, -0.36, 0.54, 0.4, 0.3, 0]].forEach(([x, y, z, a, b, c, rz]) => { const s = ball(1, hm, 16); s.scale.set(a, b, c); s.rotation.z = rz; at(s, x, y, z); T3.outline(s, ol / 0.3, 0x191410); head.add(s); });
    }
    if (hat != null) { const h1 = cyl(0.44, 0.38, 0.44, toon(hat, { steps: 3 }), 24), h2 = ball(0.5, toon(hat, { steps: 3 }), 20); h2.scale.y = 0.6; at(h1, 0, 0.66, 0); at(h2, 0, 0.94, 0); [h1, h2].forEach((h) => T3.outline(h, ol, 0x191410)); head.add(h1, h2); }
    if (mou) { [-1, 1].forEach((s) => { const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, -0.12, 0.6), new V3(s * 0.2, -0.16, 0.58), new V3(s * 0.38, -0.1, 0.5), new V3(s * 0.46, 0.04, 0.46)]), 14, 0.055, 8), black); head.add(m); }); }
    tor.add(head);
    // limbs
    const LG = new THREE.CylinderGeometry(0.052, 0.052, 1, 10), seg = {};
    ['la', 'lb', 'ra', 'rb', 'ta', 'tb', 'ua', 'ub'].forEach((k) => { seg[k] = mesh(LG, black); g.add(seg[k]); });
    const jn = ['lj', 'rj', 'tj', 'uj'].map(() => { const b = ball(0.052, black, 10); g.add(b); return b; });
    const hands = [0, 1].map(() => { const b = ball(0.09, black, 14); g.add(b); return b; }), feet = [0, 1].map(() => { const b = ball(0.12, black, 14); b.scale.set(0.8, 0.55, 1.5); g.add(b); return b; });
    const v = new V3();
    const toG = (x, y, z) => { v.set(x, y, z).applyEuler(tor.rotation).add(tor.position); return [v.x, v.y, v.z]; };
    const r = {
      g, tor, head, body, hands, feet, cur: '',
      face(k) { if (k !== r.cur) { r.cur = k; fm.map = faceTex(k); fm.needsUpdate = true; } },
      /** all points in the figure's own space; feet at y 0 stand on the floor */
      pose({ hip = [0, 1.22, 0], lean = [0, 0, 0], fL = [-0.2, 0.06, 0.04], fR = [0.2, 0.06, 0.04], hL = [-0.7, 1.35, 0.15], hR = [0.7, 1.35, 0.15], hd = [0, 0, 0], sq = 1, face = null, kL = [0, 0, 1], kR = [0, 0, 1], eL = [-0.6, -0.4, -0.6], eR = [0.6, -0.4, -0.6], toe = [0, 0] } = {}) {
        tor.position.set(...hip);
        tor.rotation.set(...lean);
        body.scale.set(1 / Math.sqrt(sq), sq, 0.82 / Math.sqrt(sq));
        head.position.y = 1.62 * sq + (1 - sq) * 0.1;
        head.rotation.set(...hd);
        const sL = toG(-0.3, 0.94 * sq, 0), sR = toG(0.3, 0.94 * sq, 0), pL = toG(-0.2, -0.06, 0), pR = toG(0.2, -0.06, 0);
        [[sL, hL, 'la', 'lb', 0, 1.22, eL], [sR, hR, 'ra', 'rb', 1, 1.22, eR], [pL, fL, 'ta', 'tb', 2, 1.3, kL], [pR, fR, 'ua', 'ub', 3, 1.3, kR]].forEach(([a, b, s1, s2, j, L, d]) => { const m = ik(a, b, L, d); between(seg[s1], a, m); between(seg[s2], m, b); jn[j].position.set(...m); });
        hands[0].position.set(...hL);
        hands[1].position.set(...hR);
        feet[0].position.set(fL[0], fL[1], fL[2] + 0.06);
        feet[1].position.set(fR[0], fR[1], fR[2] + 0.06);
        feet[0].rotation.x = toe[0];
        feet[1].rotation.x = toe[1];
        if (face) r.face(face);
      },
      /** sprint: ph in cycles, runs toward +z */
      run(ph, { st = 0.95, up = 0.62, lean = 0.34, arms = 0.75, o = {} } = {}) {
        const a = ph * PI * 2, leg = (q) => { const z = Math.cos(q) * st, y = Math.max(0, Math.sin(q)) * up + 0.06; return [z, y]; };
        const [lz, ly] = leg(a), [rz, ry] = leg(a + PI), bob = Math.abs(Math.sin(a)) * 0.16;
        r.pose({ hip: [0, 1.16 + bob, 0], lean: [lean, Math.sin(a) * 0.16, 0], fL: [-0.16, ly, lz - 0.1], fR: [0.16, ry, rz - 0.1], hL: [-0.5, 1.75 + bob + Math.max(0, -Math.cos(a)) * 0.3, 0.25 - Math.cos(a) * arms], hR: [0.5, 1.75 + bob + Math.max(0, Math.cos(a)) * 0.3, 0.25 + Math.cos(a) * arms], toe: [Math.sin(a) > 0 ? 0.9 : -0.2, Math.sin(a + PI) > 0 ? 0.9 : -0.2], hd: [-lean * 0.7, 0, Math.sin(a) * 0.06], ...o });
      },
    };
    r.pose({});
    return r;
  };

  // ==================================================================== the mannequin
  const mann = ({ suit = 0x17181c, shirt = 0xe9ebef, apron = null, gloss = 0xf1f2f4, sleeves = true } = {}) => {
    const g = new THREE.Group(), skin = pbr(gloss, { r: 0.12, cc: 1, ccr: 0.04, env: 1.3 }), cloth = pbr(suit, { r: 0.92, bump: T3.noiseTex(41, 0.7, [9, 9]), bs: 0.9, env: 0.6 }), sh = pbr(shirt, { r: 0.85, bump: T3.noiseTex(42, 0.5, [10, 10]), bs: 0.5, env: 0.6 });
    const V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
    const head = new THREE.Group(), hg = new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0, -0.52], [0.15, -0.5], [0.27, -0.38], [0.345, -0.16], [0.385, 0.1], [0.36, 0.34], [0.24, 0.52], [0, 0.6]])).getPoints(40), 48);
    const hm = mesh(hg, skin);
    hm.scale.set(0.92, 1, 1.06);
    head.add(hm);
    // the faintest brow ridge and nose, as on a shop dummy
    const nose = ball(0.07, skin, 20);
    nose.scale.set(0.7, 1.5, 0.8);
    head.add(at(nose, 0, -0.06, 0.375));
    const neck = cyl(0.15, 0.19, 0.4, skin, 28);
    const torso = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0.001, 0], [0.42, 0.02], [0.45, 0.35], [0.5, 0.85], [0.56, 1.25], [0.5, 1.5], [0.3, 1.63], [0.16, 1.68]])).getPoints(36), 40), cloth);
    torso.scale.set(1.12, 1, 0.66);
    const collar = mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 30), sh);
    collar.rotation.x = PI / 2 - 0.12;
    g.add(torso, at(neck, 0, 1.82, 0), at(collar, 0, 1.68, 0.01), head);
    at(head, 0, 2.38, 0.02);
    if (apron != null) { const ap = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0.455, 0.0], [0.475, 0.4], [0.52, 0.9], [0.55, 1.2]])).getPoints(12), 18, -0.8, 1.6), pbr(apron, { r: 0.9, ds: 1, env: 0.5, bump: T3.noiseTex(43, 0.6, [8, 8]), bs: 0.8 })); ap.scale.set(1.13, 1, 0.7); g.add(ap); }
    const cap = (ra, m) => mesh(new THREE.CapsuleGeometry(ra, 1, 8, 18).scale(1, 1 / (1 + ra * 2), 1), m);
    const up = [cap(0.15, cloth), cap(0.15, cloth)], fo = [cap(sleeves ? 0.125 : 0.1, sleeves ? cloth : skin), cap(sleeves ? 0.125 : 0.1, sleeves ? cloth : skin)], cu = [0, 1].map(() => cyl(0.115, 0.115, 0.07, sh, 22));
    const hand = () => {
      const h = new THREE.Group(), palm = box(0.2, 0.24, 0.08, 0.04, skin);
      h.add(at(palm, 0, 0.13, 0));
      const fs = [-0.075, -0.026, 0.026, 0.075].map((x, i) => { const a = new THREE.Group(), b = new THREE.Group(), L = [0.1, 0.12, 0.115, 0.09][i]; at(a, x, 0.24, 0); a.add(at(mesh(new THREE.CapsuleGeometry(0.024, L, 6, 10), skin), 0, L / 2, 0)); at(b, 0, L + 0.01, 0); b.add(at(mesh(new THREE.CapsuleGeometry(0.022, L * 0.8, 6, 10), skin), 0, L * 0.45, 0)); a.add(b); h.add(a); return [a, b]; });
      const th = new THREE.Group();
      at(th, 0.1, 0.08, 0.02);
      th.add(at(mesh(new THREE.CapsuleGeometry(0.028, 0.13, 6, 10), skin), 0, 0.08, 0));
      th.rotation.z = -0.7;
      h.add(th);
      h.curl = (k, p = k) => { fs.forEach(([a, b], i) => { const q = i === 0 ? p : k; a.rotation.x = q * 1.3; b.rotation.x = q * 1.5; }); th.rotation.x = k * 0.5; };
      g.add(h);
      return h;
    };
    const hands = [hand(), hand()];
    g.add(...up, ...fo, ...cu);
    const r = {
      g, head, torso, hands, skin,
      pose({ hL = [-0.6, 0.5, 0.5], hR = [0.6, 0.5, 0.5], hd = [0, 0, 0], eL = [-0.7, -0.5, -0.3], eR = [0.7, -0.5, -0.3], rL = [0, 0, 0], rR = [0, 0, 0], cL = 0.3, cR = 0.3, pR = null } = {}) {
        head.rotation.set(...hd);
        [[-0.56, hL, eL, rL, cL], [0.56, hR, eR, rR, cR]].forEach(([x, h, e, ro, c], i) => { const a = [x, 1.36, 0], m = ik(a, h, 1.5, e); between(up[i], a, m); between(fo[i], m, h); hands[i].position.set(...h); hands[i].rotation.set(...ro); hands[i].curl(c, i && pR != null ? pR : c); cu[i].position.set(lerp(m[0], h[0], 0.93), lerp(m[1], h[1], 0.93), lerp(m[2], h[2], 0.93)); cu[i].quaternion.copy(fo[i].quaternion); });
      },
    };
    r.pose({});
    return r;
  };

  // ==================================================================== plasticine
  const clayBump = () =>
    once('claybump', () => T3.ctex(512, 512, (c) => {
      const r = R(77);
      c.fillStyle = '#8a8a8a';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, z = 30 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, z), v = r() > 0.5 ? '255,255,255' : '20,20,20'; g.addColorStop(0, `rgba(${v},.26)`); g.addColorStop(1, `rgba(${v},0)`); c.fillStyle = g; c.fillRect(0, 0, 512, 512); }
      // fingerprints
      for (let i = 0; i < 11; i++) { const x = r() * 512, y = r() * 512, an = r() * 3; c.save(); c.translate(x, y); c.rotate(an); c.strokeStyle = 'rgba(30,30,30,.34)'; c.lineWidth = 2.2; for (let k = 1; k < 9; k++) { c.beginPath(); c.ellipse(0, k * 1.5, k * 4.4, k * 6.4, 0, 0.2, 5.8); c.stroke(); } c.restore(); }
    }, { linear: true, repeat: [2, 2] }).tex);
  const claymat = (hex, o = {}) => pbr(hex, { r: 0.72, bump: clayBump(), bs: 2.6, env: 0.55, cc: 0.12, ccr: 0.6, ...o });
  const clay = ({ kurta = 0xe8a52a, skin = 0xb9764a, apron = 0xf1ead8 } = {}) => {
    const g = new THREE.Group(), K = claymat(kurta), S = claymat(skin), W = claymat(apron), Bk = claymat(0x1c1715, { r: 0.55 }), Rd = claymat(0xc9302c), Gy = claymat(0x4a4340);
    const belly = ball(1, K, 40);
    belly.scale.set(1.18, 1.2, 1.0);
    const chest = ball(0.8, K, 32);
    chest.scale.set(1.12, 0.86, 0.86);
    const ap = mesh(new THREE.SphereGeometry(1.03, 30, 24, PI / 2 - 0.85, 1.7, 0.75, 1.5), W);
    ap.scale.set(1.19, 1.21, 1.03);
    const strap = mesh(new THREE.TorusGeometry(0.52, 0.06, 10, 30, PI), W);
    g.add(at(belly, 0, 1.2, 0), at(chest, 0, 2.05, 0.02), at(ap, 0, 1.2, 0), at(strap, 0, 2.1, 0.46));
    const head = new THREE.Group(), hb = ball(0.72, S, 36);
    hb.scale.set(1, 0.98, 0.94);
    head.add(hb);
    const hair = mesh(new THREE.SphereGeometry(0.755, 32, 20, 0, PI * 2, 0, 1.15), Gy);
    hair.rotation.x = -0.35;
    head.add(hair);
    [-1, 1].forEach((s) => { const ear = ball(0.16, S, 16); ear.scale.z = 0.6; head.add(at(ear, s * 0.7, -0.02, 0)); const ck = ball(0.17, claymat(0xd2785a), 16); ck.scale.z = 0.4; head.add(at(ck, s * 0.42, -0.12, 0.52)); });
    head.add(at(ball(0.17, S, 20), 0, -0.02, 0.7));
    const eyes = [-1, 1].map((s) => { const e = new THREE.Group(), w = ball(0.135, claymat(0xfbf8f0, { r: 0.35 }), 20), p = ball(0.068, pbr(0x0d0a09, { r: 0.1, cc: 1 }), 16); e.add(w, at(p, 0, 0, 0.1)); at(e, s * 0.25, 0.14, 0.58); head.add(e); return { e, p }; });
    const brows = [-1, 1].map((s) => { const b = mesh(new THREE.CapsuleGeometry(0.055, 0.2, 6, 12), Bk); b.rotation.z = PI / 2; at(b, s * 0.26, 0.35, 0.62); head.add(b); return b; });
    // the moustache: two fat tapering handlebars
    const mous = [-1, 1].map((s) => { const m = new THREE.Group(), cv = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0.2, -0.07, 0.02), new V3(0.42, -0.03, -0.08), new V3(0.58, 0.14, -0.2), new V3(0.56, 0.3, -0.24)]); for (let i = 0; i < 17; i++) { const u = i / 16, q = cv.getPoint(u), b = ball(lerp(0.13, 0.045, u ** 1.1), Bk, 14); b.position.set(q.x * s, q.y, q.z); m.add(b); } at(m, 0, -0.2, 0.7); head.add(m); return m; });
    const mouth = ball(0.12, claymat(0x7a1c22), 16);
    mouth.scale.set(1.2, 0.8, 0.5);
    head.add(at(mouth, 0, -0.4, 0.58));
    at(head, 0, 3.0, 0.08);
    g.add(head);
    const gam = new THREE.Group(), gt = T3.ctex(256, 256, (c) => { c.fillStyle = '#c9302c'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 256; i += 32) { c.fillRect(i, 0, 8, 256); c.fillRect(0, i, 256, 8); } }, { repeat: [1, 2] }).tex, gm = pbr(0xffffff, { map: gt, r: 0.85, bump: clayBump(), bs: 2 });
    [[0.74, 1.95, 0.62, -0.45, 0.95], [0.72, 2.0, -0.45, 0.3, 0.9]].forEach(([x, y, z, rx, h]) => { const b = box(0.42, h, 0.12, 0.05, gm); b.rotation.x = rx; at(b, x, y, z); gam.add(b); });
    gam.add(at(box(0.44, 0.14, 0.95, 0.06, gm), 0.72, 2.46, 0.1));
    g.add(gam);
    const cap = (ra, m) => mesh(new THREE.CapsuleGeometry(ra, 1, 8, 18).scale(1, 1 / (1 + ra * 2), 1), m);
    const up = [cap(0.24, K), cap(0.24, K)], fo = [cap(0.17, S), cap(0.17, S)], hands = [0, 1].map(() => { const h = new THREE.Group(); h.add(ball(0.24, S, 20)); for (let i = 0; i < 4; i++) { const f = mesh(new THREE.CapsuleGeometry(0.065, 0.12, 6, 10), S); at(f, -0.14 + i * 0.095, 0.2, 0); h.add(f); } const t = mesh(new THREE.CapsuleGeometry(0.07, 0.1, 6, 10), S); t.rotation.z = -0.9; at(t, 0.22, 0.06, 0.04); h.add(t); g.add(h); return h; });
    g.add(...up, ...fo);
    const r = {
      g, head, eyes, brows, mous, mouth, belly, hands,
      pose({ hL = [-1.5, 1.2, 0.9], hR = [1.5, 1.2, 0.9], hd = [0, 0, 0], look = [0, 0], brow = [0, 0], tw = 0, say = 0, sq = 1, rL = [0, 0, 0], rR = [0, 0, 0], blink = 0 } = {}) {
        g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
        head.rotation.set(...hd);
        eyes.forEach(({ e, p }) => { p.position.set(look[0] * 0.07, look[1] * 0.07, 0.1); e.scale.y = 1 - blink * 0.9; });
        brows.forEach((b, i) => { b.position.y = 0.35 + brow[i] * 0.14; b.rotation.z = PI / 2 + (i ? 1 : -1) * (brow[2] || 0); });
        mous.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * tw; });
        mouth.scale.set(1.2 - say * 0.2, 0.25 + say * 1.1, 0.5);
        [[-0.86, hL, rL, -1], [0.86, hR, rR, 1]].forEach(([x, h, ro, s], i) => { const a = [x, 2.2, 0.05], m = ik(a, h, 1.9, [s * 0.9, -0.6, -0.4]); between(up[i], a, m); between(fo[i], m, h); hands[i].position.set(...h); hands[i].rotation.set(...ro); });
      },
    };
    r.pose({});
    return r;
  };

  // ==================================================================== the kitchen corridor (stickman world)
  /** z runs from +6 (camera side) to -len (the swing door at the far end). Floor drain at z = drain */
  const corridor = (S, { len = 46, w = 7.4, h = 7.2, drain = null, wall = '#1d8f8a', wall2 = '#17807c', warm = 1 } = {}) => {
    const g = new THREE.Group();
    S.add(g);
    const fl = T3.plane(w, len + 10, new THREE.MeshPhysicalMaterial({ map: F2.tiles('#f3f1ea', '#1c1b20', 4, [1, (len + 10) / w]), roughness: 0.28, clearcoat: 0.5, envMapIntensity: 0.8 }));
    fl.rotation.x = -PI / 2;
    fl.receiveShadow = true;
    at(fl, 0, 0, -len / 2 + 5);
    g.add(fl);
    const wm = () => pbr(0xffffff, { map: F2.tiles(wall, wall2, 8, [6, 1]), r: 0.35, cc: 0.4, env: 0.6 }), cream = pbr(0xf4e2bd, { r: 0.9, env: 0.4 });
    [-1, 1].forEach((s) => { const a = T3.plane(len + 10, h * 0.6, wm()); a.rotation.y = -s * (PI / 2); at(a, s * (w / 2), h * 0.3, -len / 2 + 5); a.receiveShadow = true; const b = T3.plane(len + 10, h * 0.4, cream); b.rotation.y = -s * (PI / 2); at(b, s * (w / 2), h * 0.8, -len / 2 + 5); const st = box(0.08, 0.18, len + 10, 0.02, toon(0xe8452b)); at(st, s * (w / 2 - 0.02), h * 0.61, -len / 2 + 5); g.add(a, b, st); });
    const ceil = T3.plane(w, len + 10, pbr(0xd9c69c, { r: 1, env: 0.2 }));
    ceil.rotation.x = PI / 2;
    at(ceil, 0, h, -len / 2 + 5);
    g.add(ceil);
    // counters with plates, pans, masala jars on both sides
    const r = R(52), ctop = pbr(0xc9ccd1, { m: 0.9, r: 0.35, env: 1 }), cb = pbr(0x8a3b24, { r: 0.7, env: 0.5 }), plate = pbr(0xe9ecef, { m: 0.6, r: 0.3 }), cols = [0xe8452b, 0xf2b61f, 0x3fa34d, 0xf1ead8, 0x8b4fd8];
    for (let z = 2; z > -len + 4; z -= 5.2) [-1, 1].forEach((s) => {
      const c = box(1.25, 1.9, 4.7, 0.06, cb), t = box(1.4, 0.14, 4.9, 0.04, ctop);
      at(c, s * (w / 2 - 0.62), 0.95, z);
      at(t, s * (w / 2 - 0.66), 1.97, z);
      T3.outline(c, 0.02);
      T3.outline(t, 0.02);
      g.add(c, t);
      for (let k = 0; k < 4; k++) { const zz = z - 1.8 + k * 1.15, x = s * (w / 2 - 0.7), q = r(); if (q < 0.4) { const n = 3 + Math.floor(r() * 7); for (let i = 0; i < n; i++) { const p = cyl(0.34, 0.26, 0.07, plate, 22); at(p, x + (r() - 0.5) * 0.04, 2.08 + i * 0.075, zz); g.add(p); } } else if (q < 0.75) { const p = cyl(0.36, 0.3, 0.4, toon(0x3b3d45), 22); at(p, x, 2.24, zz); T3.outline(p, 0.02); const hd = box(0.7, 0.07, 0.1, 0.03, toon(0x191410)); at(hd, x - s * 0.5, 2.36, zz); g.add(p, hd); } else { for (let i = 0; i < 2; i++) { const j = cyl(0.16, 0.16, 0.42, toon(cols[Math.floor(r() * 5)]), 16); at(j, x - 0.2 + i * 0.42, 2.25, zz); T3.outline(j, 0.018); g.add(j); } } }
      // ladles on a rail
      if (Math.abs(z) % 2 < 1.4) for (let k = 0; k < 4; k++) { const l = cyl(0.025, 0.025, 0.8, toon(0x9aa0a8), 8), b = ball(0.12, toon(0x9aa0a8), 12); at(l, s * (w / 2 - 0.16), 3.7, z - 1 + k * 0.6); at(b, s * (w / 2 - 0.2), 3.28, z - 1 + k * 0.6); g.add(l, b); }
    });
    const lamps = [];
    for (let z = 0; z > -len + 6; z -= 9) { const sh = mesh(new THREE.ConeGeometry(0.75, 0.6, 28, 1, true), toon(0xf2801f, { ds: 1 })), bl = ball(0.2, glow(0xffe2a8, 4), 14), cd = cyl(0.02, 0.02, 1.4, toon(0x191410), 6); at(sh, 0, h - 1.5, z); at(bl, 0, h - 1.75, z); at(cd, 0, h - 0.6, z); T3.outline(sh, 0.02); g.add(sh, bl, cd); lamps.push({ sh, bl, cd, z }); const l = new THREE.PointLight(0xffc078, 26 * warm, 15, 2); at(l, 0, h - 2, z); g.add(l); }
    // swing door
    const door = [-1, 1].map((s) => { const p = new THREE.Group(), d = box(1.7, 4.4, 0.14, 0.05, toon(0xe8452b)), win = cyl(0.42, 0.42, 0.18, glow(0xfff0c8, 1.5), 28), rim = mesh(new THREE.TorusGeometry(0.44, 0.06, 10, 30), toon(0xd8dade)); win.rotation.x = PI / 2; d.position.x = -s * 0.85; win.position.set(-s * 0.85, 0.9, 0); rim.position.set(-s * 0.85, 0.9, 0.1); T3.outline(d, 0.025); p.add(d, win, rim); at(p, s * 1.72, 2.2, -len + 2); g.add(p); return p; });
    const back = T3.plane(w, h, cream);
    at(back, 0, h / 2, -len + 1.6);
    g.add(back);
    let dr = null;
    if (drain != null) { dr = new THREE.Group(); const hole = cyl(0.78, 0.78, 0.02, new THREE.MeshBasicMaterial({ color: 0x020203 }), 40), rim = mesh(new THREE.TorusGeometry(0.8, 0.07, 10, 44), pbr(0x9aa0a8, { m: 0.9, r: 0.35 })); rim.rotation.x = PI / 2; dr.add(at(hole, 0, 0.012, 0), at(rim, 0, 0.03, 0)); for (let i = 0; i < 5; i++) { const b = box(Math.sqrt(0.78 ** 2 - (0.3 * (i - 2)) ** 2) * 2, 0.05, 0.1, 0.02, pbr(0x7d838c, { m: 0.9, r: 0.4 })); at(b, 0, 0.03, (i - 2) * 0.3); dr.add(b); } at(dr, 0, 0.001, drain); g.add(dr); }
    return { g, floor: fl, lamps, door, drain: dr, w, h, len };
  };

  // ==================================================================== props
  const scooter = ({ col = 0xe8452b, boxCol = 0xffffff, logo = null } = {}) => {
    const g = new THREE.Group(), m = pbr(col, { r: 0.22, cc: 1, env: 1.1 }), dk = pbr(0x17181d, { r: 0.7 }), ch = pbr(0xd8dce2, { m: 1, r: 0.2 }), cream = pbr(0xf7efdc, { r: 0.5 });
    const wheels = [1.25, -1.2].map((z) => { const w = new THREE.Group(), t = mesh(new THREE.TorusGeometry(0.42, 0.17, 14, 36), dk), h = cyl(0.26, 0.26, 0.2, ch, 24); t.rotation.y = PI / 2; h.rotation.z = PI / 2; w.add(t, h); for (let i = 0; i < 5; i++) { const s = box(0.22, 0.5, 0.06, 0.02, ch); s.rotation.x = (i * PI) / 5; w.add(s); } at(w, 0, 0.58, z); g.add(w); return w; });
    g.add(at(box(0.8, 0.16, 1.5, 0.07, m), 0, 0.72, 0.12));
    const rear = box(0.86, 0.85, 1.5, 0.32, m);
    at(rear, 0, 1.12, -0.95);
    const shield = box(0.95, 1.5, 0.2, 0.1, m);
    shield.rotation.x = -0.28;
    at(shield, 0, 1.4, 0.95);
    const fender = mesh(new THREE.TorusGeometry(0.56, 0.16, 12, 28, PI), m);
    fender.rotation.y = PI / 2;
    at(fender, 0, 0.62, 1.25);
    const seat = box(0.74, 0.2, 1.1, 0.1, dk);
    at(seat, 0, 1.62, -0.62);
    const neck = cyl(0.07, 0.07, 1, ch, 14);
    neck.rotation.x = -0.28;
    at(neck, 0, 2.2, 0.82);
    const bar = new THREE.Group(), hb = cyl(0.05, 0.05, 1.5, ch, 12);
    hb.rotation.z = PI / 2;
    bar.add(hb);
    [-0.72, 0.72].forEach((x) => { const k = cyl(0.08, 0.08, 0.3, dk, 12); k.rotation.z = PI / 2; bar.add(at(k, x, 0, 0)); const mi = cyl(0.17, 0.17, 0.05, ch, 22); mi.rotation.x = PI / 2 - 0.2; bar.add(at(mi, x * 0.8, 0.42, 0.06), at(cyl(0.02, 0.02, 0.36, ch, 6), x * 0.8, 0.2, 0.02)); });
    at(bar, 0, 2.62, 0.7);
    const lampB = ball(0.26, m, 22), lamp = ball(0.2, glow(0xfff2c8, 2.6), 18);
    lamp.scale.z = 0.6;
    at(lampB, 0, 2.42, 0.95);
    at(lamp, 0, 2.42, 1.12);
    g.add(rear, shield, fender, seat, neck, bar, lampB, lamp);
    const bx = new THREE.Group(), b = box(1.15, 1.1, 1.05, 0.09, pbr(boxCol, { r: 0.5, env: 0.8 }));
    bx.add(b, at(box(1.2, 0.14, 1.1, 0.05, m), 0, 0.5, 0));
    if (logo) [[0, 0, 0.54, 0], [0, 0, -0.54, PI], [0.585, 0, 0, PI / 2], [-0.585, 0, 0, -PI / 2]].forEach(([x, y, z, ry]) => { const p = T3.plane(0.9, 0.8, new THREE.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false })); p.rotation.y = ry; at(p, x, y - 0.06, z); bx.add(p); });
    at(bx, 0, 2.2, -1.35);
    g.add(bx);
    return { g, wheels, lamp, box: bx, bar, roll: (a) => wheels.forEach((w) => { w.rotation.x = a; }) };
  };
  const chair = (col = 0xe8452b) => { const g = new THREE.Group(), m = pbr(col, { r: 0.45, cc: 0.4 }); g.add(at(box(1.5, 0.16, 1.5, 0.07, m), 0, 1.5, 0), at(box(1.5, 1.6, 0.16, 0.07, m), 0, 2.4, -0.7)); [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([x, z]) => g.add(at(box(0.16, 1.5, 0.16, 0.05, m), x, 0.75, z))); return g; };
  const table = ({ w = 3.6, d = 2.6, h = 2.5, top = null } = {}) => { const g = new THREE.Group(), t = box(w, 0.2, d, 0.07, top || F2.wood({})), l = pbr(0x2b2e36, { m: 0.8, r: 0.4 }); g.add(at(t, 0, h, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => g.add(at(cyl(0.08, 0.08, h, l, 12), x * (w / 2 - 0.25), h / 2, z * (d / 2 - 0.25)))); g.top = t; return g; };
  /** blocky dhaba with a flat roof you can stand on */
  const dhaba = ({ sign = 'VERMA DHABA', wall = 0xf7d9a0, a = 0xe8452b, w = 7, h = 4.6, d = 5, signBg = '#b3202c', signInk = '#fff3d6' } = {}) => {
    const g = new THREE.Group(), wm = pbr(wall, { r: 0.95, env: 0.4, bump: T3.noiseTex(19, 0.5, [5, 5]), bs: 0.8 });
    g.add(at(box(w, h, d, 0.12, wm), 0, h / 2, 0), at(box(w + 0.5, 0.3, d + 0.5, 0.08, pbr(0xd9b87a, { r: 0.9 })), 0, h + 0.12, 0));
    [[-1, 0], [1, 0]].forEach(([s]) => g.add(at(box(0.25, 0.7, d + 0.4, 0.05, wm), s * (w / 2 + 0.1), h + 0.55, 0)));
    g.add(at(box(w + 0.4, 0.34, 0.25, 0.05, wm), 0, h + 0.4, d / 2 + 0.1));
    g.add(at(box(w * 0.5, h * 0.56, 0.1, 0.03, pbr(0x3a1d0c, { r: 0.9, em: 0xff8a2a, ei: 0.5 })), -w * 0.16, h * 0.3, d / 2 + 0.03), at(box(w * 0.24, h * 0.3, 0.12, 0.03, pbr(0x7fc6e8, { r: 0.1, cc: 1 })), w * 0.3, h * 0.44, d / 2 + 0.03));
    for (let i = 0; i < 9; i++) { const s = box(w / 9, 0.1, 1.5, 0.03, pbr(i % 2 ? 0xffffff : a, { r: 0.8 })); s.position.set(-w / 2 + (i + 0.5) * (w / 9), h * 0.66, d / 2 + 0.66); s.rotation.x = 0.42; g.add(s); }
    const t = T3.ctex(1024, 220, (c, W, H) => { c.fillStyle = signBg; c.fillRect(0, 0, W, H); c.strokeStyle = signInk; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); c.fillStyle = signInk; c.textAlign = 'center'; c.textBaseline = 'middle'; F2.fit(c, sign, F2.POP, 130, W - 90); c.fillText(sign, W / 2, H / 2 + 8); });
    g.add(at(box(w * 0.94, h * 0.23, 0.2, 0.05, pbr(0x2a1c10, { r: 0.7 })), 0, h * 0.87, d / 2 + 0.1));
    const sf = T3.plane(w * 0.9, h * 0.2, new THREE.MeshBasicMaterial({ map: t.tex, toneMapped: false }));
    g.add(at(sf, 0, h * 0.87, d / 2 + 0.21));
    g.roofY = h + 0.27;
    return g;
  };

  // ==================================================================== paneer, close enough to smell
  const paneerTex = () =>
    once('paneer3d', () => T3.ctex(512, 512, (c) => {
      const r = R(15), g = c.createLinearGradient(0, 0, 512, 512);
      g.addColorStop(0, '#f0a23c');
      g.addColorStop(0.5, '#e67a1e');
      g.addColorStop(1, '#d9641a');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, z = 20 + r() * 70, q = c.createRadialGradient(x, y, 0, x, y, z); q.addColorStop(0, r() > 0.45 ? 'rgba(255,214,130,.5)' : 'rgba(150,40,8,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, 512, 512); }
      for (let k = 0; k < 3; k++) { const y = 90 + k * 165; for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${20 + r() * 30},${8 + r() * 10},4,${0.12 + r() * 0.3})`; c.beginPath(); c.ellipse(r() * 512, y + (r() - 0.5) * 60, 20 + r() * 50, 5 + r() * 14, 0.5, 0, 7); c.fill(); } }
      for (let i = 0; i < 220; i++) { c.fillStyle = ['rgba(90,12,4,.8)', 'rgba(40,110,30,.85)', 'rgba(255,225,160,.8)', 'rgba(20,10,5,.8)'][i % 4]; c.beginPath(); c.ellipse(r() * 512, r() * 512, 1.5 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); c.fill(); }
    }).tex);
  const paneerMat = () => once('paneermat', () => pbr(0xffffff, { map: paneerTex(), r: 0.42, cc: 0.75, ccr: 0.25, bump: paneerTex(), bs: 3.2, env: 1.1 }));

  window.FC = { faceTex, stick, mann, clay, claymat, clayBump, corridor, scooter, chair, table, dhaba, paneerMat, paneerTex };
})();
