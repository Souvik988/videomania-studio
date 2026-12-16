//! canvas=gl,ui bg=#241a52
/* s27 · 80.58–82.92 · "Sab aapke brand mein. Customised."
   STYLE: PAINT, high-speed camera. The family photograph from the last shot does not cut; three buckets of paint hit it.
   · 0.42 (aapke) teal: every screen becomes DOSA JUNCTION     · 0.78 (brand) green: BIRYANI BHAI     · 1.28 (customised) gold: CHAI ADDA
   Each hit is a wall of wet paint from a new side; the backdrop is flooded by a growing disc, the devices kick back, the name changes on all six at once. */
G3.scene('s27', 2.34, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 33, bg: 0x241a52, exposure: 1.0, bloom: 0.12, th: 1.3, vig: 0.2, grain: 0.01 });
  const S = st.scene, ui = c('ui'), r = R(27);
  F2.light(S, 'soft', { i: 0.75, key: 0xffffff, keyI: 2.3, keyP: [-5, 12, 10], sh: 10, hemi: 0.5, map: 2048 });
  const f = F2.family(S), d = f.dev;
  const HITS = [{ t: T.aapke, br: 1, from: [-9, 1, 9] }, { t: T.brand, br: 2, from: [9, 3, 9] }, { t: T.customised, br: 3, from: [0, -9, 10] }];
  const colOf = (b) => new THREE.Color(UI.brands[b].a), alt = (b) => new THREE.Color(UI.brands[b].b);
  // ------------------------------------------------------------ backdrop: base + one flood disc per hit, stacked; a floor that takes the same paint
  const base = T3.plane(60, 50, T3.pbr(0x241a52, { r: 0.9, env: 0.35 }));
  T3.at(base, 0, 4, -5.2);
  base.receiveShadow = true;
  S.add(base);
  const flood = HITS.map((h, i) => {
    const q = R(i + 60), sh = new THREE.Shape(), n = 64;
    for (let k = 0; k <= n; k++) { const a = (k / n) * 2 * PI, rr = 1 + Math.sin(a * 7 + i) * 0.05 + Math.sin(a * 13 + i * 3) * 0.04 + (k % 5 === 0 ? q() * 0.16 : 0), x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const m = T3.mesh(new THREE.ShapeGeometry(sh), T3.pbr(colOf(h.br).getHex(), { r: 0.28, cc: 0.9, env: 0.6 }));
    m.receiveShadow = true;
    T3.at(m, Math.sign(h.from[0]) * 1.5, 1.4 + i * 0.4, -5.1 + i * 0.06);
    S.add(m);
    return m;
  });
  const spl = HITS.map((h, i) => { const a = F2.splat(130, { seed: i + 8, size: 0.34 }), b = F2.splat(60, { seed: i + 30, size: 0.16 }); S.add(a, b); return [a, b]; });
  // ------------------------------------------------------------ a ribbon of paint that keeps turning round the family
  const NB = 150, rib = F2.inst(new THREE.SphereGeometry(1, 14, 10), T3.pbr(0xffffff, { r: 0.08, cc: 1, env: 1.1 }), NB), rk = Array.from({ length: NB }, () => [r(), r(), r()]);
  S.add(rib);
  // 3D brand name in front of everything
  const names = [1, 2, 3].map((b) => { const t = T3.text(UI.brands[b].name.toUpperCase(), { size: 0.78, depth: 0.26, bevel: 0.03, mat: T3.pbr(0xffffff, { r: 0.18, cc: 1 }), side: T3.pbr(new THREE.Color(UI.brands[b].b).getHex(), { r: 0.3 }), gap: 0.03 }); const bb = new THREE.Box3().setFromObject(t), w = bb.max.x - bb.min.x; t.sc = Math.min(1.1, 5.6 / w); S.add(t); return t; });

  return (lt) => {
    const on = HITS.filter((h) => lt > h.t + 0.2), br = on.length ? on[on.length - 1].br : 0, hi = on.length - 1;
    // ---- the devices: each flips its screen when the paint reaches it, a ripple of 60 ms
    const brs = {};
    f.keys.forEach((k, i) => { let b = 0; HITS.forEach((h) => { if (lt > h.t + 0.14 + i * 0.016) b = h.br; }); brs[k] = b; });
    f.set(1.4 + lt * 0.8, brs);
    f.keys.forEach((k, i) => {
      const kick = HITS.reduce((a, h) => a + F2.ring(lt, h.t + 0.16 + i * 0.016, 0.4, 20, 5), 0), sx = HITS.reduce((a, h) => a + F2.ring(lt, h.t + 0.16, 1, 20, 5) * Math.sign(h.from[0]), 0), fl = HITS.reduce((a, h, n) => a + (n === 2 ? K(lt, h.t + 0.1 + i * 0.03, h.t + 0.5 + i * 0.03, 'power2.inOut') : 0), 0);
      f.stand(k, 1, undefined, [0, 1.35, 0]);
      const g = d[k].g;
      g.position.z -= kick * 0.9;
      g.position.y += Math.sin(lt * 3 + i) * 0.03;
      g.rotation.x += -kick * 0.25;
      g.rotation.y += sx * -0.16 + (k === 'dash' || k === 'web' || k === 'pos' ? 0 : fl * 2 * PI);
    });
    // ---- paint
    HITS.forEach((h, i) => {
      const t = lt - h.t + 0.04, g = K(lt, h.t + 0.12, h.t + 0.52, 'power3.out');
      flood[i].visible = g > 0;
      flood[i].scale.setScalar(Math.max(0.001, g * 17));
      spl[i][0].draw(t, { from: h.from, to: [0, 1.6, -4.6], col: colOf(h.br).getHex(), spread: 5.4, fly: 0.2, life: 0.5 });
      spl[i][1].draw(t - 0.05, { from: h.from, to: [0, 1.0, 1.4], col: alt(h.br).getHex(), spread: 3.8, fly: 0.22, life: 0.1 });
    });
    rk.forEach(([a, b, e], i) => { if (!on.length) { rib.hide(i); return; } const u = i / NB, an = u * 5.2 + lt * 4.4, t = clamp((lt - HITS[0].t - 0.2 - u * 0.3) / 0.2), rad = 3.5 + Math.sin(u * 20 + lt * 5) * 0.18, s = (0.07 + e * 0.12) * t * Math.sin(u * PI) * 1.7; rib.put(i, Math.sin(an) * rad, 0.3 + u * 4.4 + Math.sin(an * 2) * 0.3, Math.cos(an) * rad * 0.8, 0, an, 0, [s * 1.8, s, s]); rib.col(i, i % 3 ? alt(br).getHex() : 0xffffff); });
    rib.done();
    // ---- the name
    names.forEach((n, i) => {
      const h = HITS[i], nx = HITS[i + 1] ? HITS[i + 1].t + 0.14 : 9;
      n.visible = lt > h.t + 0.12 && lt < nx;
      if (!n.visible) return;
      const s = K(lt, h.t + 0.12, h.t + 0.26, 'power4.out'), j = F2.ring(lt, h.t + 0.26, 0.12, 28, 7);
      T3.at(n, 0, 6.35, 1.2);
      n.scale.setScalar(n.sc * lerp(2.6, 1, s) * (1 + j));
      n.rotation.set(-0.06, Math.sin(lt * 3) * 0.1, (i % 2 ? -1 : 1) * 0.03 * (1 - s) + j * 0.2);
    });
    const hs = HITS.map((h) => [h.t + 0.15, 0.26, 0.3]);
    T3.cam(st.cam, [
      { t: 0, p: [0.3, 1.2, 20.0], l: [0, 1.75, 0], fov: 33, roll: 0.012 },
      { t: T.aapke, p: [-0.8, 1.3, 20.8], l: [0, 1.95, 0], fov: 34, roll: 0, ease: 'power1.inOut' },
      { t: T.brand + 0.1, p: [2.6, 1.6, 21.0], l: [0, 2.1, 0], fov: 35, roll: 0.03, ease: 'power1.inOut' },
      { t: T.customised + 0.1, p: [-2.4, 0.9, 21.2], l: [0, 2.15, 0], fov: 35, roll: -0.03, ease: 'power1.inOut' },
      { t: 2.34, p: [0.2, 1.6, 20.0], l: [0, 2.15, 0], fov: 35, roll: 0, ease: 'power2.inOut' },
    ], lt, F2.shakes(lt, hs));
    st.render(lt, {});
    ui.clearRect(0, 0, 1080, 1920);
    // drops on the lens
    HITS.forEach((h, i) => { const t = lt - h.t - 0.14; if (t < 0 || t > 0.5) return; const q = R(i * 9 + 2); for (let k = 0; k < 13; k++) { const x = q() * 1080, y = q() * 1500 + t * t * 900 * q(), s = (14 + q() * 70) * (1 - t / 0.5); ui.fillStyle = k % 2 ? UI.brands[h.br].a : UI.brands[h.br].b; ui.beginPath(); ui.ellipse(x, y, s, s * (1 + t), 0, 0, 7); ui.fill(); ui.fillStyle = 'rgba(255,255,255,.5)'; ui.beginPath(); ui.ellipse(x - s * 0.3, y - s * 0.4, s * 0.2, s * 0.14, -0.5, 0, 7); ui.fill(); } });
  };
});
