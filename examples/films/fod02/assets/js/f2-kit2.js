// fod02 film kit, part two — machines shared by the product scenes
//   F2.finger(o)            a real finger (nail, knuckle creases) that presses glass: .g, tip at the origin, pointing −z
//   F2.dissolve(mesh, o)    burns a textured mesh away along a noisy front: .set(0..1) → returns the height of the front
//   F2.tapRings(n)          ripples on glass          F2.trail(n, o)   a comet tail through world space
//   F2.shutter(w, h, o)     steel rolling shutter, slat by slat: .set(0..1)
//   F2.ringTimer(o)         extruded progress ring with rolling digits: .set(progress, text)
(function () {
  const { clamp, lerp, R, E } = GF;
  const PI = Math.PI;

  F2.finger = ({ skin = 0xb9774a, s = 1 } = {}) => {
    const g = new THREE.Group(), m = T3.pbr(skin, { r: 0.58, env: 0.55, cc: 0.12, bump: T3.noiseTex(61, 0.5, [6, 6]), bs: 1.1 }), n = T3.pbr(0xe9bea2, { r: 0.22, cc: 0.7 });
    const prof = [[0.001, 0], [0.12, 0.02], [0.2, 0.1], [0.235, 0.26], [0.23, 0.5], [0.215, 0.7], [0.25, 0.95], [0.245, 1.2], [0.24, 1.6], [0.28, 1.95], [0.3, 2.4], [0.32, 3.4]].map(([x, y]) => new THREE.Vector2(x, y));
    const f = T3.mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(50), 34), m);
    f.scale.z = 0.86;
    const nail = T3.ball(0.17, n, 24);
    nail.scale.set(0.95, 1.25, 0.3);
    f.add(T3.at(nail, 0, 0.27, 0.205));
    const k = T3.mesh(new THREE.CapsuleGeometry(0.5, 1.2, 10, 24), m);
    k.rotation.z = PI / 2;
    const in3 = [0.5, 1.0, 1.46].map((x, i) => { const q = T3.mesh(new THREE.CapsuleGeometry(0.3, 0.8, 8, 18), m); q.rotation.x = 0.9; return T3.at(q, x, 3.0 + i * 0.14, -0.35); });
    const in4 = new THREE.Group();
    in4.add(f, T3.at(k, 0.75, 3.7, -0.1), ...in3);
    in4.rotation.x = PI / 2 - 0.75; // the finger leans away from the glass it is touching
    g.add(in4);
    g.scale.setScalar(s);
    return g;
  };

  F2.dissolve = (mesh, { seed = 5, dir = 1, rough = 0.34 } = {}) => {
    const r = R(seed), n = Array.from({ length: 900 }, () => [r() * 256, r() * 256, 3 + r() * 22, r()]);
    const t = T3.ctex(256, 256, (c, w, h) => {
      const d = c.createImageData(w, h), v = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] = (dir > 0 ? y / h : 1 - y / h) * (1 - rough) + rough * 0.5;
      n.forEach(([a, b, z, q]) => { for (let y = Math.max(0, (b - z) | 0); y < Math.min(h, b + z); y++) for (let x = Math.max(0, (a - z) | 0); x < Math.min(w, a + z); x++) { const l = 1 - Math.hypot(x - a, y - b) / z; if (l > 0) v[y * w + x] += (q - 0.5) * l * rough * 0.42; } });
      for (let i = 0; i < v.length; i++) { const k = clamp(v[i], 0.02, 0.98) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = k; d.data[i * 4 + 3] = 255; }
      c.putImageData(d, 0, 0);
    }, { linear: true });
    mesh.material.alphaMap = t.tex;
    mesh.material.alphaTest = 0.01;
    mesh.material.needsUpdate = true;
    return { set(k) { mesh.material.alphaTest = lerp(0.01, 0.99, clamp(k)); return dir > 0 ? 0.5 - clamp(k) : clamp(k) - 0.5; } };
  };

  F2.tapRings = (n = 3, hex = 0xffffff) => {
    const g = new THREE.Group(), l = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.renderOrder = 30; g.add(m); return m; });
    g.set = (t, r = 0.5) => l.forEach((m, i) => { const k = clamp((t - i * 0.06) / 0.4); m.visible = t > 0 && k < 1; m.scale.setScalar(Math.max(0.001, E('power2.out')(k) * r)); m.material.opacity = (1 - k) * 0.85; });
    return g;
  };

  F2.trail = (n = 40, { hex = 0x37e08b, size = 0.5, kind = 'dot' } = {}) => {
    const m = F2.puffs(n, { kind });
    /** fn(u) → [x, y, z], head at u = k */
    m.draw = (cam, fn, k, { len = 0.35, pow = 0.8, a = 1 } = {}) => { for (let i = 0; i < n; i++) { const u = k - (i / n) * len; if (u <= 0 || a <= 0) { m.hide(i); continue; } const p = fn(Math.min(1, u)); m.face(cam, i, p[0], p[1], p[2], size * (1 - i / n) ** 0.7, hex, pow * a * (1 - i / n) ** 1.6); } m.done(); };
    return m;
  };

  F2.shutter = (w, h, { label = 'BAND', col = '#8b929c', lab = '#e0222e', n = 16 } = {}) => {
    const t = T3.ctex(512, Math.round((512 * h) / w), (c, W, H) => {
      const z = H / n;
      for (let i = 0; i < n; i++) { const g = c.createLinearGradient(0, i * z, 0, (i + 1) * z); g.addColorStop(0, '#e1e5ea'); g.addColorStop(0.22, '#b9c0c9'); g.addColorStop(0.75, col); g.addColorStop(0.95, '#3d434b'); g.addColorStop(1, '#23272c'); c.fillStyle = g; c.fillRect(0, i * z, W, z + 1); }
      const r = R(4);
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(90,50,20,${r() * 0.16})`; c.fillRect(r() * W, r() * H, 2 + r() * 5, 20 + r() * 90); }
      c.save();
      c.translate(W / 2, H * 0.5);
      c.rotate(-0.1);
      const f = F2.fit(c, label, F2.POP, 190, W * 0.8), m = c.measureText(label).width;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff6e2';
      c.strokeStyle = lab;
      c.lineWidth = 14;
      c.beginPath();
      c.roundRect(-m / 2 - 34, -f * 0.68, m + 68, f * 1.36, 16);
      c.fill();
      c.stroke();
      c.fillStyle = lab;
      c.fillText(label, 0, f * 0.05);
      c.restore();
    });
    const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: t.tex, metalness: 0.55, roughness: 0.42, bumpMap: t.tex, bumpScale: 1.5 }), geo = new THREE.PlaneGeometry(w, h), m = T3.mesh(geo, mat), uv0 = geo.attributes.uv.array.slice(), box = T3.box(w * 1.06, h * 0.07, h * 0.07, 0.01, F2.steel({ hex: 0x9aa2ab })), bar = T3.box(w * 1.02, h * 0.03, h * 0.035, 0.005, F2.steel({ hex: 0x50565e }));
    g.add(m, T3.at(box, 0, h / 2, 0), bar);
    g.set = (k) => { const p = clamp(k); m.visible = p > 0.002; m.scale.y = Math.max(0.001, p); m.position.y = h / 2 - (h * p) / 2; const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setY(i, uv0[i * 2 + 1] * p); a.needsUpdate = true; bar.position.y = h / 2 - h * p; };
    g.set(0);
    return g;
  };

  F2.ringTimer = ({ r = 1.6, tube = 0.13, hex = 0x37e08b, dial = true } = {}) => {
    const g = new THREE.Group(), N = 60, seg = F2.inst(new THREE.RoundedBoxGeometry(0.12 * r * 0.6, 0.34 * r * 0.6, tube, 2, 0.02), T3.pbr(0xffffff, { r: 0.25, cc: 0.8, em: hex, ei: 0.05 }), N), head = T3.ball(tube * 0.9, T3.glow(hex, 3), 18);
    g.add(seg, head);
    g.set = (p, lt = 0) => {
      for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, on = i / N <= p, j = on ? 1 + 0.5 * Math.exp(-(p * N - i) * 0.6) : 0.8; seg.put(i, Math.sin(a) * r, Math.cos(a) * r, 0, 0, 0, -a, [1, j, on ? 1.6 : 0.6]); seg.col(i, on ? hex : 0x33404a, on ? 1.6 : 1); }
      seg.done();
      const a = p * 2 * PI;
      head.position.set(Math.sin(a) * r, Math.cos(a) * r, tube * 1.2);
    };
    g.set(0);
    return g;
  };
})();
