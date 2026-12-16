//! canvas=gl,ui bg=#05071a
/* s17 · 44.22–48.24 · "Aur raat ko phone batata hai… kaunsi dish sabse zyada kamaati hai."
   STYLE: HOLOGRAM, bedside, 23:41. The only light in the room is the phone.
   · 0.00 dark; it buzzes and crawls on the wood   · 0.99 (phone) it stands up into the lens: the real night report, bars filling
   · 1.80 it lies back and fires a cone of light; five dishes assemble scan-line by scan-line on a podium of coins
   · 2.64–3.26 (sabse zyada) the coin stacks race each other up     · 3.26 (kamaati) the biryani wins: a crown drops on it, coins erupt */
G3.scene('s17', 4.02, ({ el, c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, PI = Math.PI;
  const st = T3.stage(el('gl'), { fov: 34, bg: 0x04061a, exposure: 1.12, bloom: 0.5, th: 0.95, vig: 0.5, grain: 0.035, ca: 0.0016, fog: [0x04061a, 0.014] });
  const S = st.scene, ui = c('ui'), r = R(17);
  F2.light(S, 'moon', { i: 0.55, key: 0x8fb0ff, keyI: 0.9, keyP: [-6, 8, 2], sh: 8, hemi: 0.2, map: 1536 });
  const cy = F2.point(S, 0x35d0ff, 0, 16, 0, 1.4, 1.2), warm = F2.point(S, 0xff9a3c, 5, 10, 4.6, 2.6, -2);
  const bd = F2.backdrop(st, 'plate_night', { blur: 9, dim: 0.5 });

  // ------------------------------------------------------------ the bedside table, a glass of water, a lamp that is off, keys
  const wood = T3.at(T3.cyl(4.4, 4.4, 0.3, F2.wood({ a: '#5b3820', b: '#2c180b', seed: 9 }), 80), 0, -0.15, 0);
  const glass = T3.at(T3.cyl(0.44, 0.36, 1.2, new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.03, transparent: true, opacity: 0.32, clearcoat: 1, envMapIntensity: 2 }), 40), -2.7, 0.6, -0.9);
  const water = T3.at(T3.cyl(0.4, 0.35, 0.8, new THREE.MeshPhysicalMaterial({ color: 0x3fa8e0, roughness: 0.02, transparent: true, opacity: 0.4 }), 40), -2.7, 0.42, -0.9);
  const ring = T3.mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 40), F2.brass());
  ring.rotation.x = PI / 2;
  T3.at(ring, 2.4, 0.04, 0.9);
  const keys = [0, 1, 2].map((i) => { const k = T3.grp(T3.box(0.12, 0.03, 0.8, 0.02, F2.steel()), T3.at(T3.cyl(0.16, 0.16, 0.035, F2.brass(), 24), 0, 0, -0.46)); k.rotation.y = -0.6 + i * 0.5; return T3.at(k, 2.35 + i * 0.2, 0.03 + i * 0.035, 1.45 - i * 0.1); });
  S.add(wood, glass, water, ring, ...keys);

  // ------------------------------------------------------------ the phone
  const ph = F2.phone(UI.insight, { k: 2 });
  ph.g.scale.setScalar(1.35);
  S.add(ph.g);

  // ------------------------------------------------------------ hologram optics
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 0.5, 6.4, 60, 1, true), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u; varying vec3 n, v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec2 u; varying vec3 n, v; uniform float t,a; void main(){ float e=abs(dot(n,v)); float s=.6+.4*sin(u.y*120.-t*18.); float r=.55+.45*sin(u.x*90.+sin(t*2.)*3.); gl_FragColor=vec4(vec3(.12,.55,1.)*pow(1.-u.y,1.7)*(.35+e*.65)*s*r*a*.55,1.); }',
  }));
  T3.at(beam, 0, 3.3, 0.2);
  S.add(beam);
  const holo = (name, h) => {
    const im = T3.img(name), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({
      uniforms: { m: { value: T3.tex(name) }, t: { value: 0 }, k: { value: 0 }, w: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u; uniform float t,k; void main(){ u=uv; vec3 p=position; float g=step(.985,fract(sin(floor(p.y*18.)+floor(t*14.))*43758.)); p.x+=g*.12*(1.-k*.6); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `uniform sampler2D m; uniform float t,k,w; varying vec2 u;
        void main(){ vec4 c=texture2D(m,u); float ln=.72+.28*sin(u.y*230.-t*26.); float edge=smoothstep(k*1.15,k*1.15-.06,u.y); float hot=smoothstep(.07,.0,abs(u.y-k*1.1))*step(.001,k)*step(k,.97);
          float l=dot(c.rgb,vec3(.3,.6,.1)); vec3 h=mix(vec3(.15,.75,1.)*(l*1.7+.1), c.rgb*1.5, .35+w*.65); vec2 d=vec2(.006,0.); float rim=clamp(c.a*4.-texture2D(m,u+d).a-texture2D(m,u-d).a-texture2D(m,u+d.yx).a-texture2D(m,u-d.yx).a,0.,1.);
          gl_FragColor=vec4(h*ln+vec3(.4,.95,1.)*(hot*2.+rim*1.4), c.a*edge*(.86+w*.14)); }`,
    }));
    T3.onImg(im, () => m.geometry.scale((h * im.width) / im.height, h, 1));
    m.renderOrder = 6;
    m.set = (t, k, w) => { const q = m.material.uniforms; q.t.value = t; q.k.value = k; q.w.value = w; };
    return m;
  };
  // ------------------------------------------------------------ five dishes, five stacks of light coins
  const ROW = [
    { n: 'lassi', name: 'Lassi', v: 2300, x: 1.2, z: -1.25, h: 1.0, c: 0xb58cff },
    { n: 'dosa', name: 'Dosa', v: 4100, x: -1.2, z: -1.25, h: 1.15, c: 0x5a9bff },
    { n: 'paneer', name: 'Paneer', v: 9400, x: 1.42, z: 0.35, h: 1.2, c: 0x37e08b },
    { n: 'butter', name: 'Butter Chicken', v: 11800, x: -1.42, z: 0.35, h: 1.25, c: 0xff8a4a },
    { n: 'biryani', name: 'Biryani', v: 14200, x: 0, z: 0.0, h: 1.75, c: 0xffcf33 },
  ];
  const NC = 18, coins = F2.inst(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.4, roughness: 0.25, transparent: true, opacity: 0.9 }), 5 * NC), rims = F2.inst(new THREE.TorusGeometry(0.5, 0.016, 8, 44).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 5 * NC, { shadow: false });
  S.add(coins, rims);
  ROW.forEach((d, i) => {
    d.m = holo(d.n, d.h);
    S.add(d.m);
    d.lab = T3.ctex(512, 200, (x, w, h, v = 0) => { F2.txt(x, d.name, w / 2, 52, 66, { col: '#dff6ff', maxW: 490 }); F2.txt(x, UI.inr(Math.round(v / 10) * 10), w / 2, 140, 108, { col: '#' + d.c.toString(16).padStart(6, '0'), maxW: 490 }); });
    d.lm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.45), new THREE.MeshBasicMaterial({ map: d.lab.tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
    d.lm.renderOrder = 15;
    S.add(d.lm);
  });
  // ------------------------------------------------------------ crown
  const crown = new THREE.Group(), gold = T3.pbr(0xffc83a, { m: 0.75, r: 0.2, cc: 0.6, env: 1.4, em: 0xff9a10, ei: 0.42 });
  { const sh = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 2 * PI, up = 0.36 + 0.3 * Math.abs(Math.sin(a * 3)) ** 2.4; sh.push([a, up]); }
    const p = [], ix = []; sh.forEach(([a, u]) => { p.push(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, Math.cos(a) * 0.6, u, Math.sin(a) * 0.6); }); for (let i = 0; i < 60; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const gm = gold.clone(); gm.side = THREE.DoubleSide; crown.add(T3.mesh(g, gm)); }
  const cb = T3.mesh(new THREE.TorusGeometry(0.5, 0.06, 12, 50), gold);
  cb.rotation.x = PI / 2;
  crown.add(cb);
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI; crown.add(T3.at(T3.ball(0.075, gold, 14), Math.cos(a) * 0.61, 0.68, Math.sin(a) * 0.61), T3.at(T3.ball(0.06, T3.pbr([0xff2f4f, 0x2fe0ff][i % 2], { r: 0.05, cc: 1, em: [0xff2f4f, 0x2fe0ff][i % 2], ei: 0.8 }), 14), Math.cos(a) * 0.56, 0.13, Math.sin(a) * 0.56)); }
  S.add(crown);
  // ------------------------------------------------------------ eruption of coins, dust in the beam
  const NF = 90, fly = F2.inst(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 22), gold, NF), fk = Array.from({ length: NF }, () => [r() * 6.28, 0.6 + r() * 2.6, 4 + r() * 6, r() * 20, r()]);
  const mote = F2.embers(70, { box: [5, 8, 4], col: [0x7fe8ff, 0x4aa8ff, 0xffffff], size: 0.045, up: 1.2 }), star = F2.puffs(6, { kind: 'star' });
  S.add(fly, mote, star);

  const ON = T.phone, BACK = 1.72, RACE = T.sabse - 0.05, WIN = T.kamaati;
  return (lt) => {
    // ---- buzz → stand → lie back
    const buzz = (lt > 0.3 && lt < 0.52) || (lt > 0.62 && lt < 0.84) ? 1 : 0, j = buzz * Math.sin(lt * 190) * 0.03;
    const up = K(lt, ON - 0.16, ON + 0.12, 'back.out(1.3)'), bk = K(lt, BACK, BACK + 0.3, 'power3.inOut'), s = up * (1 - bk);
    ph.g.position.set(j + (1 - up) * 0.15, lerp(0.1, 2.75, s) + Math.sin(lt * 3) * 0.04 * s, lerp(0.35, 2.2, s) + bk * 0.1);
    ph.g.rotation.set(lerp(-PI / 2, -0.05, s), s * Math.sin(lt * 2.6) * 0.14, (1 - up) * 0.2 + j * 2);
    ph.set(Math.max(0, lt - ON - 0.02), {});
    const lit = lt > 0.3 ? (buzz ? 1 : 0.5) * (1 - up) + up : 0;
    cy.intensity = lit * 9 + bk * 34 + (lt > WIN ? 30 * Math.exp(-(lt - WIN) * 5) : 0);
    cy.position.set(0, lerp(0.8, 2.4, bk), lerp(1.4, 1.0, bk));
    warm.intensity = 5 + Math.sin(lt * 3) * 0.6;
    // ---- beam
    const b = K(lt, BACK + 0.16, BACK + 0.4, 'power2.out');
    beam.material.uniforms.t.value = lt;
    beam.material.uniforms.a.value = b * (0.85 + 0.15 * Math.sin(lt * 50));
    beam.scale.set(lerp(0.2, 1, b), 1, lerp(0.2, 1, b));
    mote.draw(st.cam, lt + 2, { y: 2.6, z: 0.4, k: 1.6 * b });
    // ---- podium
    const race = K(lt, RACE, WIN - 0.02, 'power2.inOut'), spin = (1 - K(lt, BACK + 0.2, 2.7, 'power2.out')) * 2.6;
    ROW.forEach((d, i) => {
      const a = K(lt, BACK + 0.2 + i * 0.07, BACK + 0.52 + i * 0.07, 'power1.inOut'), cs = Math.cos(spin), sn = Math.sin(spin), X = d.x * cs + d.z * sn, Z = -d.x * sn + d.z * cs;
      // they fight for the lead until the last moment
      const v = d.v * race * (1 + (1 - race) * Math.sin(race * 9 + i * 2) * 0.3), n = 2 + (v / 14200) * (NC - 2) * (i === 4 ? 1 : 0.9), win = i === 4 ? K(lt, WIN - 0.05, WIN + 0.1) : 0, lose = i < 4 ? K(lt, WIN, WIN + 0.3) : 0;
      let top = 0.2;
      for (let q = 0; q < NC; q++) {
        const id = i * NC + q, on = clamp(n - q) * a;
        if (on <= 0.02) { coins.hide(id); rims.hide(id); continue; }
        const y = 0.2 + q * 0.125 + (1 - on) * 0.6, wob = Math.sin(lt * 5 + q * 0.7 + i) * 0.03 * race;
        coins.put(id, X + wob, y, Z, 0, 0, 0, [on, 1, on]);
        coins.col(id, d.c, (0.28 + win * 0.5) * (1 - lose * 0.6));
        rims.put(id, X + wob, y + 0.05, Z, 0, 0, 0, on);
        rims.col(id, d.c, (1.25 + win * 0.9) * (1 - lose * 0.65));
        top = Math.max(top, y + 0.06);
      }
      T3.at(d.m, X, top + d.h * 0.5 + 0.06 + Math.sin(lt * 3 + i) * 0.04 + win * F2.ring(lt, WIN, 0.5, 18, 5), Z + 0.05);
      d.m.rotation.y = spin * 0.6 + Math.sin(lt * 1.3 + i) * 0.14 * (1 - win);
      d.m.scale.setScalar(a * (1 + win * 0.22) * (1 - lose * 0.12));
      d.m.set(lt, a, Math.max(win, 0.15) * (1 - lose * 0.8));
      d.lab.redraw(v);
      d.lm.visible = a > 0.7 && (race > 0.02) && (i !== 4 || lt < WIN);
      T3.at(d.lm, X, top + d.h + 0.42, Z + 0.1);
      d.lm.quaternion.copy(st.cam.quaternion);
      d.lm.material.opacity = 1 - lose * 0.55;
      d.top = top;
    });
    coins.done();
    rims.done();
    // ---- crown and victory
    const w = ROW[4], cr = K(lt, WIN - 0.16, WIN + 0.02, 'power3.in'), cj = F2.ring(lt, WIN + 0.02, 0.2, 24, 6), th = lt - WIN;
    crown.visible = lt > WIN - 0.16;
    T3.at(crown, 0, lerp(8.5, w.top + 1.75 * 1.22 + 0.1, cr) + cj, 0.1);
    crown.rotation.set(0.14, lt * 1.6, 0.1 + cj);
    crown.scale.setScalar(0.88 * (1 + cj * 0.6));
    fk.forEach(([a, v, u, sp, q], i) => { if (th <= 0) { fly.hide(i); return; } fly.put(i, Math.cos(a) * v * th * 1.7, Math.max(0.05, w.top + 0.6 + u * th - 7 * th * th), Math.sin(a) * v * th * 1.7 + 0.4, th * sp, q * 6, th * sp * 0.6, 1); });
    fly.done();
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + lt, k = th > 0 ? Math.max(0, Math.sin(lt * 9 + i * 2)) : 0; star.face(st.cam, i, Math.cos(a) * 0.9, w.top + 2.2 + Math.sin(i * 2.3) * 0.7, 0.8, 0.5 * k, 0xfff0b0, 2 * k); }
    star.done();
    bd.fit(Math.sin(lt * 0.6) * 0.6, 0, 0.4 + lit * 0.12);
    // ---- camera
    T3.cam(st.cam, [
      { t: 0, p: [2.4, 2.2, 6.4], l: [0, 0.25, 0.3], fov: 34, roll: 0.06 },
      { t: ON - 0.12, p: [1.0, 1.9, 5.8], l: [0, 0.5, 0.4], fov: 34, roll: 0.02, ease: 'power1.inOut' },
      { t: ON + 0.14, p: [0.1, 2.9, 7.3], l: [0, 2.75, 1.5], fov: 32, roll: 0, ease: 'power3.inOut' },
      { t: BACK, p: [-0.5, 2.9, 6.7], l: [0, 2.75, 1.5], fov: 32, roll: -0.02, ease: 'power1.inOut' },
      { t: 2.2, p: [-2.6, 3.8, 12.6], l: [0, 2.4, 0], fov: 38, roll: -0.04, ease: 'power3.inOut' },
      { t: WIN - 0.04, p: [1.6, 3.2, 12.8], l: [0, 2.9, 0], fov: 38, roll: 0.02, ease: 'power1.inOut' },
      { t: WIN + 0.16, p: [0.7, 2.7, 11.4], l: [0, 3.5, 0], fov: 38, roll: 0, ease: 'power3.out' },
      { t: 4.02, p: [-0.8, 2.6, 10.6], l: [0, 3.5, 0], fov: 38, roll: -0.02, ease: 'power1.inOut' },
    ], lt, F2.shakes(lt, [[WIN + 0.02, 0.22, 0.35]]));
    st.render(lt, { flash: th > 0 && th < 0.04 ? 0.3 : 0 });
    ui.clearRect(0, 0, 1080, 1920);
    if (lt > WIN) F2.title(ui, lt, '₹14,200', { y: 300, size: 210, t0: WIN + 0.04, k: 'slam', col: '#ffcf33', line: '#0a0c28', lw: 34 });
  };
});
