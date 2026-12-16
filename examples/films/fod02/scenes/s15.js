//! canvas=gl bg=#dff3ea
/* s15 · 39.22–40.62 · "Bill WhatsApp pe."
   STYLE: ORIGAMI, soft studio. The bill is printed, folds itself into a dart on "bill", loops once round the phone and lands in the chat.
   Every crease is a real edge: corners in, body folded on the keel, wings out. */
G3.scene('s15', 1.4, ({ el, T }) => {
  const { clamp, lerp, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 32, bg: 0xbfe9d6, exposure: 1.0, bloom: 0.12, th: 1.3, vig: 0.18, grain: 0.01 });
  const S = st.scene;
  F2.light(S, 'soft', { i: 0.7, key: 0xffffff, keyI: 2.3, keyP: [-4, 8, 7], sh: 7, hemi: 0.5, map: 2048 });
  const wall = T3.plane(60, 60, T3.pbr(0x25c08a, { r: 0.9, env: 0.5 }));
  T3.at(wall, 0, 0, -3.2);
  wall.receiveShadow = true;
  S.add(wall);
  // big paper discs behind, like a cut-paper sky
  const disc = [[0, 0.4, 3.6, 0x4fd6a6], [0, 0.4, 2.5, 0x8ff0c8]].map(([x, y, r, col], i) => { const m = T3.cyl(r, r, 0.12, T3.pbr(col, { r: 0.85 }), 80); m.rotation.x = PI / 2; T3.at(m, x, y, -2.9 + i * 0.35); S.add(m); return m; });

  // ------------------------------------------------------------ the phone
  const ph = F2.phone(UI.wa, { k: 2 });
  ph.g.scale.setScalar(1.9);
  S.add(ph.g);
  const rings = F2.tapRings(4, 0x25d366);
  ph.g.add(T3.at(rings, -0.05, 0.1, 0.08));

  // ------------------------------------------------------------ the bill: one sheet, 12 facets, three shapes
  const tex = T3.ctex(700, 1000, (x, w, h) => {
    x.fillStyle = '#fffaf0';
    x.fillRect(0, 0, w, h);
    F2.txt(x, 'VERMA DHABA', w / 2, 110, 78, { col: '#b3202c', maxW: 600 });
    F2.txt(x, 'BILL', w / 2, 220, 120, { col: '#17130f' });
    [['2 x Paneer Tikka', '480'], ['1 x Butter Chicken', '320'], ['1 x Mango Lassi', '80']].forEach(([a, b], i) => { F2.txt(x, a, 60, 360 + i * 84, 46, { col: '#3a2a18', align: 'left', font: F2.INT, maxW: 440 }); F2.txt(x, b, 640, 360 + i * 84, 50, { col: '#3a2a18', align: 'right', font: F2.INT }); });
    x.strokeStyle = '#b9a77c';
    x.lineWidth = 6;
    x.setLineDash([16, 12]);
    x.beginPath();
    x.moveTo(50, 620);
    x.lineTo(650, 620);
    x.stroke();
    F2.txt(x, 'TOTAL', 60, 720, 80, { col: '#17130f', align: 'left' });
    F2.txt(x, '₹880', 640, 720, 110, { col: '#b3202c', align: 'right' });
  });
  // vertices: 0 nose, 1/2 top corners, 3/4 crease ends on the sides, 5/6 bottom corners, 7/8 wing roots at the bottom, 9 keel bottom, 10 keel mid
  const flat = [[0, 1], [-0.7, 1], [0.7, 1], [-0.7, 0.3], [0.7, 0.3], [-0.7, -1], [0.7, -1], [-0.22, -1], [0.22, -1], [0, -1], [0, 0.1]];
  const tri = [[0, 1, 3], [0, 4, 2], [0, 3, 7], [3, 5, 7], [0, 8, 4], [4, 8, 6], [0, 7, 10], [7, 9, 10], [0, 10, 8], [10, 9, 8]];
  const A = flat.map(([x, y]) => [x, y, 0]);
  const B = A.map((p) => [...p]); // corners folded in to the centre line
  B[1] = [-0.02, 0.32, 0.03];
  B[2] = [0.02, 0.32, 0.03];
  B[0] = [0, 1, 0];
  const C = [[0, 1.15, 0.1], [-0.1, 0.1, 0.13], [0.1, 0.1, 0.13], [-0.36, 0.0, 0.14], [0.36, 0.0, 0.14], [-0.86, -1, 0.2], [0.86, -1, 0.2], [-0.07, -1, 0.12], [0.07, -1, 0.12], [0, -1, -0.34], [0, 0.1, -0.16]];
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(tri.length * 9), uv = new Float32Array(tri.length * 6);
  tri.forEach((t, i) => t.forEach((v, j) => { uv[(i * 3 + j) * 2] = flat[v][0] / 1.4 + 0.5; uv[(i * 3 + j) * 2 + 1] = flat[v][1] / 2 + 0.5; }));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const pl = new THREE.Group(), sh = T3.mesh(geo, new THREE.MeshStandardMaterial({ map: tex.tex, side: THREE.DoubleSide, roughness: 0.85 }));
  sh.frustumCulled = false;
  pl.add(sh);
  S.add(pl);
  const fold = (a, b) => {
    const V = flat.map((_, i) => { const p = A[i], q = B[i], r = C[i], lift = (i === 1 || i === 2 ? Math.sin(a * PI) * 0.45 : 0) + Math.sin(b * PI) * (i === 5 || i === 6 ? 0.5 : 0); return [0, 1, 2].map((k) => lerp(lerp(p[k], q[k], a), r[k], b) + (k === 2 ? lift : 0)); });
    tri.forEach((t, i) => t.forEach((v, j) => pos.set(V[v], (i * 3 + j) * 3)));
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  // flight: up, round the back of the phone, over the top, into the glass
  const way = new THREE.CatmullRomCurve3([[0, -0.1, 3.6], [-1.0, 0.9, 2.5], [-1.35, 1.5, 0.3], [0.1, 2.15, -0.9], [1.35, 1.2, 0.3], [0.8, 0.6, 1.9], [-0.1, 0.35, 0.2]].map((p) => new THREE.Vector3(...p)));
  const M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), tr = F2.inst(new THREE.SphereGeometry(0.035, 10, 8), T3.pbr(0xffffff, { r: 0.6 }), 34);
  S.add(tr);
  const LAND = T.pe;

  return (lt) => {
    const a = K(lt, 0.1, 0.2, 'power2.inOut'), b = K(lt, 0.18, 0.32, 'power2.inOut'), u = K(lt, 0.26, LAND, 'power1.inOut');
    fold(a, b);
    const p = way.getPoint(u), n = way.getPoint(Math.min(1, u + 0.015)), d = n.clone().sub(p).normalize();
    pl.position.copy(p);
    if (u > 0.002) {
      // nose (+y) along the path, belly down, banking into the turn
      const side = new THREE.Vector3().crossVectors(d, up).normalize(), nor = new THREE.Vector3().crossVectors(side, d);
      M.makeBasis(side, d, nor);
      pl.quaternion.setFromRotationMatrix(M);
      pl.rotateY(Math.sin(u * PI * 2) * 0.9);
    } else pl.rotation.set(-0.12, (1 - K(lt, 0, 0.1, 'power3.out')) * -1.2, 0.04);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0.04));
    if (u > 0 && u < 0.12) pl.quaternion.slerp(q, 1 - u / 0.12);
    pl.scale.setScalar(lerp(1.05, 0.62, b) * (1 - K(lt, LAND - 0.07, LAND) * 0.9));
    pl.visible = lt < LAND;
    // dashes it leaves in the air
    for (let i = 0; i < 34; i++) { const v = (i / 34) * 0.97; if (v > u - 0.03 || u <= 0) { tr.hide(i); continue; } const w = way.getPoint(v); tr.put(i, w.x, w.y, w.z, 0, 0, 0, Math.max(0, 1 - K(lt, LAND + v * 0.2, LAND + 0.15 + v * 0.2))); }
    tr.done();
    // ---- phone
    const j = F2.ring(lt, LAND, 0.14, 26, 7), inn = K(lt, 0.14, 0.4, 'back.out(1.4)');
    T3.at(ph.g, 0, lerp(-6, 0.02, inn), -j * 0.6);
    ph.g.rotation.set(-0.05 - j * 0.6, lerp(0.9, -0.1, inn) + Math.sin(lt * 2) * 0.05, 0.02 + j * 0.2);
    ph.set(Math.max(0, lt - LAND), { land: 0 });
    if (lt < LAND) ph.set(0, { land: 9 });
    rings.set(lt - LAND, 0.9);
    disc.forEach((m, i) => m.scale.setScalar(K(lt, i * 0.06, 0.26 + i * 0.06, 'back.out(1.5)') + j * 0.3));
    T3.cam(st.cam, [
      { t: 0, p: [0.6, 0.4, 9.6], l: [0, 0, 1], fov: 30, roll: 0.02 },
      { t: 0.55, p: [-1.0, 0.9, 11.2], l: [0, 0.4, 0], fov: 34, roll: -0.05, ease: 'power1.inOut' },
      { t: LAND, p: [0.3, 0.3, 9.4], l: [0, 0.1, 0], fov: 30, roll: 0.01, ease: 'power2.inOut' },
      { t: 1.4, p: [0.1, 0.5, 7.0], l: [0, 0.35, 0], fov: 30, roll: 0, ease: 'power2.out' },
    ], lt, F2.shakes(lt, [[LAND, 0.08, 0.2]]));
    st.render(lt, {});
  };
});
