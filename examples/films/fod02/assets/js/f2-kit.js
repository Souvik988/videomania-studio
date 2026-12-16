// fod02 film kit — small shared machines used by many scenes
//   F2.backdrop(st, img, o)     photographic plate locked to the camera (always fills the frame); .fit(parallaxX, parallaxY, dim)
//   F2.embers(n, o)             hot sparks rising past the lens      .draw(cam, lt, o)
//   F2.burst(n, o)              one-shot debris/spark explosion      .draw(cam, t, o)
//   F2.steam(n, o)              rolling steam column                 .draw(cam, lt, o)
//   F2.slip(c, w, h, o)         a slip with one gigantic word on it (the film's title cards are order slips)
//   F2.count(v, from, to)       rolling integer                      F2.rays(c, …) 2D light shafts
//   F2.title(ui, str, o)        one-line fitted headline with a physical entrance (drop, slam, type, stretch)
(function () {
  const { clamp, lerp, R, E } = GF;
  const { V3 } = T3;

  F2.backdrop = (st, name, { z = -40, blur = 8, dim = 1, k = 1.16, tint = 0xffffff, sat = 1, crop = null, res = 900, ar = 1024 / 1536 } = {}) => {
    const m = F2.plate(st.scene, name, { z: 0, h: 1, blur, dim, res, tint, sat, crop, ar });
    st.scene.remove(m);
    st.scene.add(st.cam);
    st.cam.add(m);
    m.renderOrder = -10;
    m.material.depthWrite = false;
    m.fit = (px = 0, py = 0, d = dim, zoom = 1) => {
      const hh = 2 * -z * Math.tan((st.cam.fov * Math.PI) / 360), need = Math.max(hh, (hh * 9) / 16 / ar) * k * zoom;
      m.scale.set(need, need, 1);
      m.position.set(px, py, z);
      m.dim(d);
    };
    m.fit();
    return m;
  };

  F2.embers = (n, { seed = 5, box = [5, 8, 4], col = [0xffa040, 0xffd080, 0xff6a20], size = 0.07, up = 1.6, kind = 'dot' } = {}) => {
    const m = F2.puffs(n, { kind }), r = R(seed), k = [];
    for (let i = 0; i < n; i++) k.push([r(), r(), r(), r(), r()]);
    m.draw = (cam, lt, { x = 0, y = 0, z = 0, k: pow = 2.5, gust = 0 } = {}) => {
      k.forEach(([a, b, c, d, e], i) => {
        const p = (b + lt * (0.12 + d * 0.16) * up) % 1;
        const fl = 0.55 + 0.45 * Math.sin(lt * (9 + e * 14) + a * 30);
        m.face(cam, i, x + (a - 0.5) * box[0] + Math.sin(lt * (1 + d * 2) + e * 9) * 0.3 + gust * p, y + (p - 0.3) * box[1], z + (c - 0.5) * box[2], size * (0.5 + e) * (1 + p * 0.4), col[i % col.length], pow * fl * clamp(p * 8) * clamp((1 - p) * 4));
      });
      m.done();
    };
    return m;
  };

  F2.burst = (n, { seed = 9, col = [0xffd08a, 0xff8a2a], size = 0.1, sp = 6, g = 9, life = 0.9, kind = 'dot', cone = null } = {}) => {
    const m = F2.puffs(n, { kind }), r = R(seed), k = [];
    for (let i = 0; i < n; i++) { const a = r() * 6.2832, el = cone ? cone[0] + r() * (cone[1] - cone[0]) : (r() - 0.3) * 2.6; k.push([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el), 0.35 + r() * 0.65, r()]); }
    m.draw = (cam, t, { x = 0, y = 0, z = 0, pow = 3, s = 1, floor = -99 } = {}) => {
      k.forEach(([a, b, c, v, e], i) => {
        const l = life * (0.5 + e * 0.5);
        if (t <= 0 || t > l) { m.hide(i); return; }
        const d = (1 - Math.exp(-t * 3.2)) / 3.2, yy = y + b * v * sp * d * s - g * 0.5 * t * t * 0.6;
        m.face(cam, i, x + a * v * sp * d * s, Math.max(floor, yy), z + c * v * sp * d * s, size * (0.6 + e) * (1 - (t / l) * 0.6), col[i % col.length], pow * (1 - t / l));
      });
      m.done();
    };
    return m;
  };

  F2.steam = (n, { seed = 3, w = 1.2, h = 4, size = 1.6, col = 0xffe9d0 } = {}) => {
    const m = F2.puffs(n, { kind: 'smoke' }), r = R(seed), k = [];
    for (let i = 0; i < n; i++) k.push([r(), r(), r(), r()]);
    m.draw = (cam, lt, { x = 0, y = 0, z = 0, a = 1, sp = 0.45 } = {}) => {
      k.forEach(([u, v, q, e], i) => { const p = (v + lt * sp * (0.7 + e * 0.5)) % 1; m.face(cam, i, x + (u - 0.5) * w * (1 + p * 1.6) + Math.sin(p * 5 + e * 7) * 0.25, y + p * h, z + (q - 0.5) * 0.8, size * (0.5 + p * 1.4), col, a * clamp(p * 4) * (1 - p) ** 1.4); });
      m.done();
    };
    return m;
  };

  /** order slip carrying one huge word. o: {big, small, col, no, stamp, rot} */
  F2.slip = (c, w, h, o = {}) => {
    const S = w / 600, H = h / S, r = R(o.seed || 21);
    c.save();
    c.scale(S, S);
    const g = c.createLinearGradient(0, 0, 600, H);
    g.addColorStop(0, o.paper || '#fffaf0');
    g.addColorStop(1, o.paper2 || '#f4e8c6');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 18);
    for (let x = 0; x <= 600; x += 20) { c.lineTo(x + 5, 8 + r() * 5); c.lineTo(x + 10, 20 + r() * 4); c.lineTo(x + 20, 14 + r() * 5); }
    c.lineTo(600, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();
    for (let i = 0; i < 500; i++) { c.fillStyle = r() > 0.5 ? 'rgba(150,110,40,.05)' : 'rgba(255,255,255,.2)'; c.fillRect(r() * 600, 24 + r() * (H - 24), 1 + r() * 24, 1); }
    c.strokeStyle = 'rgba(179,32,44,.8)';
    c.lineWidth = 4;
    c.strokeRect(22, 44, 556, H - 70);
    c.fillStyle = '#b3202c';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = "900 40px 'Poppins ExtraBold'";
    c.fillText('VERMA DHABA', 44, 100);
    c.textAlign = 'right';
    c.font = "700 30px 'JB Mono'";
    c.fillText('No.' + (o.no || '047'), 556, 98);
    c.fillRect(22, 122, 556, 4);
    c.save();
    c.translate(300, (H + 120) / 2);
    c.rotate(o.rot || 0);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const f = F2.fit(c, o.big, F2.POP, o.size || 300, 520);
    c.fillStyle = o.col || '#17130f';
    c.fillText(o.big, 0, o.small ? -f * 0.12 : f * 0.06);
    if (o.small) { c.font = "900 84px 'Poppins ExtraBold'"; c.fillText(o.small, 0, f * 0.52); }
    c.restore();
    c.restore();
  };

  F2.count = (p, a, b) => Math.round(lerp(a, b, clamp(p)));
  F2.rays = (c, x, y, lt, { n = 14, r = 1800, col = '255,220,160', a = 0.12, w = 0.12, sp = 0.12 } = {}) => {
    c.save();
    c.translate(x, y);
    for (let i = 0; i < n; i++) { const an = (i / n) * 6.2832 + lt * sp, g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an - w) * r, Math.sin(an - w) * r); c.lineTo(Math.cos(an + w) * r, Math.sin(an + w) * r); c.fill(); }
    c.restore();
  };

  /** physical headline. k: 'slam' 'drop' 'stretch' 'type' · t0 in, t1 out */
  F2.title = (c, lt, str, { x = 540, y = 260, size = 170, t0 = 0, t1 = 99, k = 'slam', rot = 0, d = 0.16, ...o } = {}) => {
    const t = lt - t0;
    if (t <= 0 || lt > t1) return;
    const p = clamp(t / d), ex = 1 - clamp((lt - t1 + 0.1) / 0.1), q = t - d;
    const wob = q > 0 ? Math.exp(-q * 9) * Math.cos(q * 34) : 0;
    let s = 1, yy = y, sx = 1, sy = 1, a = clamp(t / 0.05), st = str;
    if (k === 'slam') { s = lerp(2.6, 1, E('power4.in')(p)); if (q > 0) { sx = 1 + wob * 0.08; sy = 1 - wob * 0.12; } }
    if (k === 'drop') { yy = lerp(y - 700, y, E('power3.in')(p)); if (q > 0) { sx = 1 + wob * 0.16; sy = 1 - wob * 0.22; } }
    if (k === 'stretch') { sx = lerp(3.4, 1, E('power3.out')(p)); sy = lerp(0.12, 1, E('back.out(2)')(p)); }
    if (k === 'type') st = str.slice(0, Math.ceil(str.length * p));
    F2.txt(c, st, x, yy, size, { ...o, s: s * lerp(0.8, 1, ex), sx, sy, rot, a: a * ex });
  };
  F2.V3 = V3;
})();
