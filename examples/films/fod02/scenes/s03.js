//! canvas=gl bg=#d9c48c
/* s03 · 3.80–5.22 · "Waiter parchi likhta hai,"
   STYLE: MACRO PHOTOGRAPHY. The nib is the size of a building. Every stroke is a real single-line letterform written by hand below,
   the ball follows it exactly, ploughs a groove into the paper and leaves wet ink that dries behind it.
   · 0.10 the steel point lands and dents the sheet       · 0.16–1.15 "Table 4 / 2 Paneer" is written; the camera rides the nib
   · 1.06 the pen flicks away, the slip is ripped off the pad toward the lens */
G3.scene('s03', 1.42, ({ el }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 30, exposure: 1.22, bloom: 0.25, th: 1.3, vig: 0.42, grain: 0.03, ca: 0.0012, near: 0.05, bg: 0x2a1c0e });
  const S = st.scene;
  F2.light(S, 'kitchen', { i: 0.8, key: 0xffe3b8, keyI: 2.1, keyP: [-5, 4.2, -1.5], sh: 5, hemi: 0.3, map: 2048 });

  // ------------------------------------------------------------ single-stroke handwriting (units: x right, y up, x-height 1)
  const G = {
    T: [2.0, [[0.1, 2.1], [0.9, 2.2], [1.9, 2.12]], [[1.02, 2.16], [0.95, 1.2], [0.86, 0.02]]],
    a: [1.35, [[1.0, 0.86], [0.62, 1.02], [0.22, 0.7], [0.2, 0.22], [0.52, 0.0], [0.9, 0.34], [1.02, 0.88], [0.98, 0.3], [1.1, 0.02], [1.35, 0.16]]],
    b: [1.3, [[0.2, 0.3], [0.42, 1.6], [0.4, 2.2], [0.24, 1.8], [0.24, 0.4], [0.5, 0.02], [0.94, 0.28], [0.94, 0.78], [0.56, 0.98], [0.28, 0.66]], [[0.94, 0.5], [1.12, 0.62], [1.3, 0.5]]],
    l: [0.85, [[0.0, 0.3], [0.44, 1.5], [0.42, 2.2], [0.22, 1.9], [0.2, 0.5], [0.44, 0.0], [0.85, 0.22]]],
    e: [1.15, [[0.0, 0.3], [0.5, 0.5], [0.86, 0.74], [0.62, 1.0], [0.26, 0.74], [0.24, 0.26], [0.56, 0.0], [1.1, 0.22]]],
    4: [1.5, [[0.9, 2.1], [0.5, 1.3], [0.12, 0.72], [0.8, 0.68], [1.4, 0.74]], [[1.04, 1.3], [1.0, 0.6], [0.94, -0.1]]],
    2: [1.5, [[0.16, 1.6], [0.5, 2.1], [1.04, 1.94], [1.0, 1.3], [0.5, 0.5], [0.1, 0.04], [0.7, 0.08], [1.36, 0.04]]],
    P: [1.5, [[0.3, 0.0], [0.4, 1.1], [0.48, 2.1]], [[0.2, 1.92], [0.84, 2.24], [1.42, 1.8], [1.1, 1.2], [0.42, 1.04]]],
    n: [1.4, [[0.1, 0.9], [0.22, 0.5], [0.2, 0.02], [0.34, 0.66], [0.72, 1.0], [0.94, 0.66], [0.92, 0.2], [1.14, 0.0], [1.4, 0.2]]],
    r: [1.05, [[0.1, 0.9], [0.22, 0.5], [0.2, 0.02], [0.34, 0.7], [0.66, 1.0], [1.02, 0.9]]],
  };
  const PX = 2048, U = 118, lines = [['Table', 300, 620], ['4', 1130, 620], ['2', 250, 1180], ['Paneer', 620, 1180]];
  const path = []; // [x, y, pen down?]
  lines.forEach(([w, X, Y]) => {
    let x = X;
    [...w].forEach((ch) => {
      const [adv, ...strokes] = G[ch];
      strokes.forEach((p) => {
        const cv = new THREE.CatmullRomCurve3(p.map(([a, b]) => new THREE.Vector3(x + a * U + b * 14, Y - b * U, 0)), false, 'catmullrom', 0.5), n = Math.ceil(cv.getLength() / 5);
        for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n); path.push([q.x, q.y, i > 0]); }
      });
      x += adv * U * 1.02;
    });
  });
  const N = path.length;

  // ------------------------------------------------------------ the paper: colour, and a live height map for the groove
  const noise = T3.ctex(512, 512, (c) => { const r = R(3); c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const v = (110 + r() * 90) | 0; c.strokeStyle = `rgba(${v},${v},${v},.35)`; c.lineWidth = 0.6 + r(); const x = r() * 512, y = r() * 512, a = r() * 6.28, l = 4 + r() * 16; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
  const trace = (c, k, w, col, dx = 0, dy = 0) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < Math.floor(k * N); i++) { const [x, y, d] = path[i]; d ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy); } c.stroke(); };
  const map = T3.ctex(PX, PX, (c, w, h, k = 0) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#fff7dc');
    g.addColorStop(1, '#f0e0b0');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.1;
    c.drawImage(noise.c, 0, 0, w, h);
    c.globalAlpha = 1;
    c.fillStyle = '#b3202c';
    c.fillRect(0, 250, w, 10);
    c.fillRect(540, 250, 8, h);
    c.textAlign = 'center';
    c.font = "900 170px 'Poppins ExtraBold'";
    c.fillText('VERMA DHABA', w / 2, 190);
    for (let y = 700; y < h; y += 560) { c.fillStyle = 'rgba(50,104,190,.45)'; c.fillRect(0, y, w, 7); }
    trace(c, k, 34, 'rgba(24,56,160,.22)');
    trace(c, k, 25, '#173794');
    trace(c, k, 9, 'rgba(90,130,240,.5)', -4, -4);
  });
  const bump = T3.ctex(1024, 1024, (c, w, h, k = 0) => { c.drawImage(noise.c, 0, 0, w, h); c.scale(0.5, 0.5); trace(c, k, 56, 'rgba(225,225,225,.5)'); trace(c, k, 26, '#202020'); });
  const rough = T3.ctex(512, 512, (c, w, h, k = 0) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.scale(0.25, 0.25); trace(c, k, 24, '#303030'); });
  const mat = new THREE.MeshPhysicalMaterial({ map: map.tex, bumpMap: bump.tex, bumpScale: 5, roughnessMap: rough.tex, roughness: 0.95, envMapIntensity: 0.7, side: THREE.DoubleSide });
  const pad = new THREE.Group();
  S.add(pad);
  const sheet = T3.sheet(10, 10, 40, 40, mat), under = T3.plane(10.2, 10.4, T3.pbr(0xf3e6bd, { r: 1, env: 0.4 }));
  pad.add(sheet, T3.at(under, 0, -0.05, -0.06), T3.at(T3.box(10.6, 11, 0.5, 0.05, T3.pbr(0x8d1a22, { r: 0.8 })), 0, -0.1, -0.36));
  const desk = T3.plane(60, 60, F2.wood({ m: { r: 0.3 } }));
  T3.at(desk, 0, 0, -0.7);
  pad.add(desk);

  // ------------------------------------------------------------ the pen: brass tip, tungsten ball, clear barrel, blue refill; a thumb and finger in soft focus
  const pen = new THREE.Group(), br = F2.brass({ r: 0.16 }), clear = new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, envMapIntensity: 2 });
  const cone = T3.mesh(new THREE.LatheGeometry([[0.035, 0.05], [0.07, 0.12], [0.08, 0.5], [0.17, 0.62], [0.36, 1.7], [0.4, 1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 48), br);
  pen.add(T3.at(T3.ball(0.05, F2.steel({ r: 0.05, env: 2.4 }), 20), 0, 0.04, 0), cone, T3.at(T3.cyl(0.42, 0.4, 7, clear, 40), 0, 5.2, 0), T3.at(T3.cyl(0.13, 0.13, 7, T3.pbr(0x1736a0, { r: 0.3, cc: 1 }), 24), 0, 5.2, 0));
  const skin = T3.pbr(0xb9774a, { r: 0.62, env: 0.5, bump: T3.noiseTex(61, 0.5, [6, 6]), bs: 1.2 }), nail = T3.pbr(0xe8b79a, { r: 0.25, cc: 0.6 });
  const fin = (x, y, z, rx, rz, s) => { const g = new THREE.Group(), f = T3.mesh(new THREE.CapsuleGeometry(0.62, 3.4, 12, 28), skin), n = T3.ball(0.44, nail, 20); n.scale.set(0.8, 1.1, 0.35); g.add(f, T3.at(n, 0, -1.5, 0.48)); g.rotation.set(rx, 0, rz); g.scale.setScalar(s); return T3.at(g, x, y, z); };
  pen.add(fin(0.95, 4.1, 0.5, 0.2, 0.35, 1), fin(-0.95, 4.5, 0.3, 0.2, -0.3, 1.08), fin(0.2, 4.0, -1.1, -0.4, 0.1, 1));
  S.add(pen);
  const P3 = (i) => { const q = path[Math.max(0, Math.min(N - 1, i))]; return [(q[0] / PX - 0.5) * 10, (0.5 - q[1] / PX) * 10]; };

  let last = -1;
  return (lt) => {
    // pen speed follows the voice: Table (waiter) · 4 (parchi) · 2 Paneer (likhta hai)
    const k = lerp(0, 1, clamp(K(lt, 0.1, 0.5) * 0.46 + K(lt, 0.5, 1.1) * 0.54)), idx = Math.floor(k * 150) / 150;
    const kk = Math.floor(k * N) / N;
    if (kk !== last) { last = kk; map.redraw(kk); bump.redraw(kk); rough.redraw(kk); }
    const i = Math.floor(k * N), [x, y] = P3(i), up = path[Math.min(N - 1, i)][2] ? 0 : 0.09;
    const off = K(lt, 1.12, 1.4, 'power3.in'), land = 1 - K(lt, 0, 0.1, 'power3.in');
    T3.at(pen, x + off * 7, y + off * 4, 0.0 + up + land * 1.6 + off * 5);
    pen.rotation.set(PI / 2 - 0.62 + Math.sin(i * 0.05) * 0.03, 0, -0.5 + Math.sin(i * 0.021) * 0.06, 'ZXY');
    // the sheet gives way under the ball, then is ripped off
    const a = sheet.geometry.attributes.position, b = sheet.base, rip = K(lt, 1.1, 1.4, 'power2.in');
    for (let j = 0; j < a.count; j++) { const X = b[j * 3], Y = b[j * 3 + 1], d = (X - x) ** 2 + (Y - y) ** 2; let z = -0.05 * Math.exp(-d * 5) * (1 - land) * (1 - off) + 0.03 * Math.exp(-d * 0.9); const v = clamp(rip * 2.2 - (Y + 5) / 10); z += v * v * 9; a.setXYZ(j, X, Y + v * v * 1.6, z + Math.sin(Y * 2 - lt * 26) * 0.12 * v); }
    a.needsUpdate = true;
    sheet.geometry.computeVertexNormals();
    // the lens rides a hand's breadth behind the ball
    const z = K(lt, 0, 0.5, 'power2.out'), w = K(lt, 0.95, 1.3, 'power2.inOut');
    const sh = F2.shakes(lt, [[0.1, 0.06, 0.25], [1.16, 0.12, 0.3]]);
    st.cam.up.set(0, 0.4, 1);
    const tx = lerp(x * 0.75, 0, w), ty = lerp(y * 0.9, 1.4, w);
    st.cam.fov = lerp(34, 30, z) + w * 10;
    st.cam.updateProjectionMatrix();
    st.cam.position.set(tx - 1.6 + Math.sin(lt * 3) * 0.2 + sh[0], ty - lerp(5.4, 4.6, z) - w * 5 + sh[1], lerp(3.4, 3.0, z) + w * 6 + sh[2]);
    st.cam.lookAt(tx + 0.25, ty + 0.55, 0.35 * (1 - w));
    st.render(lt, {});
  };
});
