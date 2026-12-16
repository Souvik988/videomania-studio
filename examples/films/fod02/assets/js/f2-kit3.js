// fod02 film kit, part three — THE PRODUCT FAMILY (used by the parade, the rebrand and nothing else)
//   F2.family(S)           six real devices with their own screens: user, resto, pos, rider, web, dash
//     .dev.<k>.g           groups           .set(t, br, o)      repaint all screens in brand br
//     .home[k]             {p, r, s}        the group photograph (portrait format: dashboard on top, laptop + POS, three phones)
//     .stand(k, u, from)   blends device k from a pose to its place in the photograph
//   F2.pedestal(r, h, hex) a studio plinth    F2.splat(n, o)   thick wet paint: blobs that fly, hit, and run
(function () {
  const { clamp, lerp, R, E } = GF;

  F2.family = (S) => {
    const dev = {
      dash: F2.monitor(UI.dash, { w: 4.5, lw: 1280, lh: 800, k: 1.25, foot: true }),
      web: F2.laptop(UI.web, { w: 2.5, k: 1 }),
      pos: F2.pos(UI.pos, { w: 1.75, k: 1 }),
      user: F2.phone(UI.user, { k: 2 }),
      resto: F2.phone(UI.resto, { k: 2 }),
      rider: F2.phone(UI.rider, { k: 2 }),
    };
    dev.web.open(1);
    const home = {
      dash: { p: [0, 3.05, -1.9], r: [0, 0, 0], s: 1 },
      web: { p: [-1.1, -0.42, 0.1], r: [0.12, 0.22, 0], s: 0.92 },
      pos: { p: [1.22, -0.42, 0.35], r: [0.06, -0.26, 0], s: 0.92 },
      user: { p: [-1.45, -2.2, 2.0], r: [-0.06, 0.2, 0.02], s: 1.18 },
      resto: { p: [0, -2.35, 2.5], r: [-0.06, 0, 0], s: 1.26 },
      rider: { p: [1.45, -2.2, 2.0], r: [-0.06, -0.2, -0.02], s: 1.18 },
    };
    Object.values(dev).forEach((d) => S.add(d.g));
    const f = {
      dev, home, keys: Object.keys(dev),
      set(t, br = 0, o = {}) { f.keys.forEach((k) => { if (dev[k].g.visible) dev[k].set(typeof t === 'object' ? Math.max(0, t[k] ?? 0) : t, { br: typeof br === 'object' ? br[k] : br, ...(o[k] || {}) }); }); },
      pose(k, p, r, s) { const g = dev[k].g; g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); },
      stand(k, u, a = { p: [0, 0, 0], r: [0, 0, 0], s: 1 }, off = [0, 0, 0]) { const h = home[k]; f.pose(k, h.p.map((v, i) => lerp(a.p[i], v + off[i], u)), h.r.map((v, i) => lerp(a.r[i], v, u)), lerp(a.s, h.s, u)); },
    };
    return f;
  };

  F2.pedestal = (r = 1.6, h = 0.5, hex = 0xffffff) => T3.grp(T3.at(T3.cyl(r, r, h, T3.pbr(hex, { r: 0.35, cc: 0.6, env: 0.8 }), 80), 0, -h / 2, 0), T3.at(T3.cyl(r * 1.16, r * 1.16, h * 0.4, T3.pbr(hex, { r: 0.4, cc: 0.4, env: 0.7 }), 80), 0, -h * 0.9, 0));

  /** paint: n blobs; .draw(t, {from, to, col, spread}) — stretched along their flight, flat after impact, then dripping */
  F2.splat = (n = 90, { seed = 4, size = 0.3 } = {}) => {
    const mat = T3.pbr(0xffffff, { r: 0.08, cc: 1, ccr: 0.05, env: 1.2 }), m = F2.inst(new THREE.SphereGeometry(1, 18, 14), mat, n), r = R(seed), k = Array.from({ length: n }, () => { const a = r() * 6.2832, d = Math.sqrt(r()); return [Math.cos(a) * d, Math.sin(a) * d, r(), r(), r()]; });
    m.draw = (t, { from = [0, -6, 6], to = [0, 0, 0], col = 0xff0000, spread = 2, fly = 0.22, run = 1.2, life = 0.8 } = {}) => {
      k.forEach(([a, b, c, d, e], i) => {
        const t0 = c * 0.12, u = (t - t0) / fly, s = size * (0.35 + e * e * 1.5);
        if (u <= 0 || t > t0 + fly + life) { m.hide(i); return; }
        const tx = to[0] + a * spread, ty = to[1] + b * spread, tz = to[2] + (d - 0.5) * 0.4;
        if (u < 1) { const q = u, x = lerp(from[0] + a * 0.4, tx, q), y = lerp(from[1] + b * 0.4, ty, q) + Math.sin(q * Math.PI) * 1.2 * d, z = lerp(from[2], tz, q); m.put(i, x, y, z, Math.atan2(to[1] - from[1], Math.hypot(to[0] - from[0], to[2] - from[2])) * -1, 0, 0, [s * 0.7, s * 0.7, s * (1.5 + d)]); } else { const g = t - t0 - fly, f = E('power2.out')(clamp(g / 0.1)), dr = g * g * run * (0.4 + d), fade = 1 - clamp((g - life * 0.45) / (life * 0.55)); m.put(i, tx + a * f * 0.5, ty + b * f * 0.5 - dr, tz + 0.06, 0, 0, 0, [s * (1 + f * 0.9) * fade, s * (1 + f * 0.6 + dr * 1.2) * fade, s * 0.1 * fade]); }
        m.col(i, col, 0.9 + d * 0.25);
      });
      m.done();
    };
    return m;
  };
})();
