// fod02 film library 1/4 — F2: the physical world of a dhaba, on top of T3 (one shared WebGL renderer, pure functions of time)
//
//   F2.env(name)                      image-based light: 'kitchen' 'soft' 'neon' 'redroom' 'gold' 'moon' 'forge' 'white'
//   F2.plate(S, img, o)               a photographic plate behind the set (cover-fitted, pre-blurred for real depth of field)
//   F2.parchi(o)                      THE HERO: an order slip of bending paper, hand-written. .bend({cu,cx,fl,ph,tw})
//   F2.inst(geo, mat, n)              instanced pool: put(i,…) hide(i) col(i,hex) done()
//   F2.puffs(n, o)                    camera-facing soft sprites (steam, glow, sparks) — brightness through instance colour
//   F2.fire(w, h, o)                  procedural flame card (fbm shader)          F2.smoke(w, h, o)
//   F2.phone / tablet / monitor / laptop / pos      real devices with live canvas screens: .set(t, data)
//   F2.neon(str, o)                   bent-glass neon lettering with a flicker function
//   F2.between(mesh, a, b)            stretch a unit cylinder between two points      F2.ik(a, b, len, bend)
//   F2.T(id)                          {word: local time} of a scene, straight from the voice
(function () {
  const { clamp, lerp, R, E } = GF;
  const { pbr, box, cyl, ball, card, at, mesh, glow, V3 } = T3;
  const PI = Math.PI;
  const T = (id) => G3DATA.times[id] || {};
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());

  // ==================================================================== image-based light rooms
  const ROOMS = {
    // name: [ambient, [[x, y, z, w, h, colour, intensity], …soft boxes]]
    kitchen: [0x1a0f08, [[0, 6, 1, 7, 1.2, 0xffe2b8, 16], [-7, 1, 2, 3, 4, 0xff7a22, 9], [7, 2, 3, 2, 5, 0x6fa8d8, 3.2], [0, 3, 8, 9, 2, 0xffd0a0, 2.4]]],
    soft: [0x3c4046, [[0, 8, 2, 10, 5, 0xffffff, 9], [-8, 2, 4, 3, 8, 0xffffff, 6], [8, 2, 4, 3, 8, 0xdfe9ff, 5], [0, 1, 10, 12, 3, 0xffffff, 2]]],
    white: [0xc4c9d0, [[0, 8, 3, 12, 8, 0xffffff, 5], [-9, 3, 3, 4, 9, 0xffffff, 4], [9, 3, 3, 4, 9, 0xffffff, 3], [0, -8, 0, 14, 14, 0xffffff, 1.2]]],
    neon: [0x0a0716, [[-8, 3, 3, 2, 7, 0xff2e7e, 12], [8, 3, 3, 2, 7, 0x22c8ff, 10], [0, 8, 1, 5, 1, 0xffffff, 8], [0, -6, 3, 8, 3, 0x5c2cff, 2]]],
    redroom: [0x030204, [[7, 0, 4, 2.4, 3, 0xff1a1a, 14], [-8, 5, -3, 1.6, 7, 0x7fa8ff, 5], [0, 9, 0, 1.4, 1.4, 0xffffff, 5]]],
    gold: [0x2a1605, [[0, 8, 2, 9, 2, 0xfff0cf, 16], [-8, 2, 3, 2, 8, 0xffc46a, 9], [8, 1, 4, 2, 8, 0xff9a3c, 6], [0, 2, 9, 10, 1, 0xffffff, 5]]],
    moon: [0x060a1c, [[-6, 8, 2, 4, 3, 0xbcd0ff, 11], [7, 2, 3, 2, 6, 0x3f6bff, 5], [0, -5, 5, 7, 3, 0xff8a3c, 1.6]]],
    forge: [0x0a0302, [[0, -3, 5, 9, 3, 0xff5a12, 14], [0, 8, 0, 4, 1, 0xffc890, 6], [-8, 2, 0, 1.5, 7, 0x3a5c9a, 3]]],
  };
  const env = (name) =>
    once('env' + name, () => {
      const [amb, boxes] = ROOMS[name];
      const s = new THREE.Scene();
      s.add(new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: amb, side: THREE.BackSide })));
      boxes.forEach(([x, y, z, w, h, col, i]) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
      });
      const p = new THREE.PMREMGenerator(T3.renderer());
      const t = p.fromScene(s, 0.025).texture;
      p.dispose();
      return t;
    });
  /** light a scene with one of the rooms plus an optional shadow-casting key */
  const light = (S, name, { i = 1, key, keyI = 2, keyP = [4, 8, 6], sh = 8, hemi = 0.25, map = 1536 } = {}) => {
    S.environment = env(name);
    S.environmentIntensity = i;
    if (hemi) S.add(new THREE.HemisphereLight(0xffffff, 0x20202c, hemi));
    return key != null ? T3.sun(S, key, keyI, keyP, sh, map) : null;
  };
  const point = (S, col, i, d, x, y, z) => {
    const l = new THREE.PointLight(col, i, d, 2);
    l.position.set(x, y, z);
    S.add(l);
    return l;
  };

  // ==================================================================== photographic plates with baked depth of field
  const plate = (S, name, { z = -12, h = 18, x = 0, y = 0, blur = 0, dim = 1, res = 1024, tint = 0xffffff, sat = 1, crop = null, ar = 1024 / 1536 } = {}) => {
    const im = T3.img(name);
    const t = T3.ctex(res, Math.round(res / ar), (c, w, hh) => {
      if (!im.ready) return;
      c.filter = `blur(${blur}px) saturate(${sat})`;
      const m = blur * 2;
      if (crop) c.drawImage(im, crop[0] * im.width, crop[1] * im.height, crop[2] * im.width, crop[3] * im.height, -m, -m, w + 2 * m, hh + 2 * m);
      else c.drawImage(im, -m, -m, w + 2 * m, hh + 2 * m);
      c.filter = 'none';
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * ar, h), new THREE.MeshBasicMaterial({ map: t.tex, color: new THREE.Color(tint).multiplyScalar(dim), fog: false }));
    m.position.set(x, y, z);
    S.add(m);
    m.dim = (k) => m.material.color.set(tint).multiplyScalar(k);
    return m;
  };
  /** a cut-out photograph standing in the 3D set */
  const cut = (name, h, o = {}) => {
    const im = T3.img(name);
    const t = T3.tex(name);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, color: new THREE.Color(1, 1, 1).multiplyScalar(o.k || 1), fog: !!o.fog }));
    const fitIt = () => m.geometry.scale((h * im.width) / im.height, h, 1).translate(0, o.foot ? h / 2 : 0, 0);
    T3.onImg(im, fitIt);
    m.renderOrder = o.order || 4;
    return m;
  };

  // ==================================================================== instancing
  const inst = (geo, mat, n, { shadow = true } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = shadow;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(), p = new V3(), s = new V3(), c = new THREE.Color();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const scl = (sc) => (Array.isArray(sc) ? s.set(...sc) : s.set(sc, sc, sc));
    m.put = (i, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => { e.set(rx, ry, rz); Q.setFromEuler(e); scl(sc); M.compose(p.set(x, y, z), Q, s); m.setMatrixAt(i, M); };
    m.putQ = (i, x, y, z, q, sc = 1) => { scl(sc); M.compose(p.set(x, y, z), q, s); m.setMatrixAt(i, M); };
    m.hide = (i) => m.setMatrixAt(i, zero);
    m.col = (i, hex, k = 1) => m.setColorAt(i, c.set(hex).multiplyScalar(k));
    m.done = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
    for (let i = 0; i < n; i++) { m.hide(i); m.col(i, 0xffffff); }
    m.done();
    return m;
  };

  // ==================================================================== soft sprites
  const softTex = (kind = 'dot') =>
    once('soft' + kind, () => T3.ctex(128, 128, (c) => {
      if (kind === 'smoke') {
        const r = R(12);
        for (let i = 0; i < 46; i++) {
          const a = r() * 6.28, d = r() * 30, z = 12 + r() * 24, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
          const g = c.createRadialGradient(x, y, 0, x, y, z);
          g.addColorStop(0, 'rgba(255,255,255,.12)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.fillRect(0, 0, 128, 128);
        }
        return;
      }
      if (kind === 'star') {
        c.translate(64, 64);
        for (let k = 0; k < 2; k++) {
          const g = c.createLinearGradient(-60, 0, 60, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.5, 'rgba(255,255,255,1)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.fillRect(-60, -2, 120, 4);
          c.rotate(PI / 2);
        }
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 20);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(-20, -20, 40, 40);
        return;
      }
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }).tex);
  const puffs = (n, { kind = 'dot', add = true, op = 1 } = {}) => {
    const mat = new THREE.MeshBasicMaterial({ map: softTex(kind), transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    const m = inst(new THREE.PlaneGeometry(1, 1), mat, n, { shadow: false });
    m.renderOrder = 20;
    if (add) { m.face = (cam, i, x, y, z, s, hex, k = 1) => { m.putQ(i, x, y, z, cam.quaternion, s); m.col(i, hex, k); }; return m; }
    // smoke that covers: k is real per-puff opacity, never black
    const ia = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1);
    m.geometry.setAttribute('ia', ia);
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float ia; varying float vIa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIa = ia;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIa;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vIa;\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'f2puff-alpha';
    m.face = (cam, i, x, y, z, s, hex, k = 1) => { if (k <= 0.004) { m.hide(i); return; } m.putQ(i, x, y, z, cam.quaternion, s); m.col(i, hex, 1); ia.array[i] = Math.min(1, k); ia.needsUpdate = true; };
    return m;
  };

  // ==================================================================== fire and smoke, shader cards
  const NOISE = `
    float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }`;
  const shaderCard = (w, h, frag, uni, add = true) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: 1 }, ...uni }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${NOISE} uniform float t, a, seed; varying vec2 u; ${frag}`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.renderOrder = 12;
    m.set = (lt, al = 1) => { mat.uniforms.t.value = lt; mat.uniforms.a.value = al; };
    return m;
  };
  const fire = (w, h, { seed = 1, hot = 2.4, col = [1, 0.36, 0.06] } = {}) =>
    shaderCard(w, h, `uniform vec3 c; uniform float hot;
      void main(){
        vec2 p = vec2((u.x-.5)*3., u.y*2.2);
        float n = fbm(vec2(p.x*1.5+seed, p.y*1.3 - t*2.6)), n2 = fbm(vec2(p.x*3.+seed*2., p.y*2.4 - t*4.2));
        float body = 1.-abs(u.x-.5)*2.*(1.+u.y*.9);
        float f = body*1.35 + (n-.5)*1.5 + (n2-.5)*.7 - u.y*1.35; f *= smoothstep(0.,.08,u.y);
        f *= smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x)*smoothstep(1.,.85,u.y);
        float k = smoothstep(.12,.85,f); vec3 q = c*k*hot + vec3(1.,.85,.45)*pow(k,3.)*hot*1.1; gl_FragColor = vec4(q*a, 1.);
      }`, { seed: { value: seed }, c: { value: new V3(...col) }, hot: { value: hot } });
  const smoke = (w, h, { seed = 1, col = [0.5, 0.5, 0.55], sp = 0.35, k = 0.5 } = {}) =>
    shaderCard(w, h, `uniform vec3 c; uniform float sp, kk;
      void main(){
        vec2 p = vec2(u.x*2.4+seed, u.y*2.6 - t*sp); float n = fbm(p + fbm(p*1.4+t*.1)*.9);
        float m = smoothstep(0.,.35,u.y)*smoothstep(1.,.5,u.y)*smoothstep(0.,.3,u.x)*smoothstep(1.,.7,u.x);
        gl_FragColor = vec4(c*smoothstep(.38,.85,n)*m*a*kk, 1.);
      }`, { seed: { value: seed }, c: { value: new V3(...col) }, sp: { value: sp }, kk: { value: k } });

  // ==================================================================== surfaces
  const steelMap = () =>
    once('steelmap', () => T3.ctex(512, 512, (c) => {
      const r = R(8);
      c.fillStyle = '#8d8d8d';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const v = (90 + r() * 120) | 0, y = r() * 512, x = r() * 512;
        c.strokeStyle = `rgba(${v},${v},${v},.35)`;
        c.lineWidth = 0.5 + r();
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 40 + r() * 200, y + (r() - 0.5) * 3);
        c.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const x = r() * 512, y = r() * 512;
        c.strokeStyle = 'rgba(40,40,40,.25)';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (r() - 0.5) * 160, y + (r() - 0.5) * 160);
        c.stroke();
      }
    }, { linear: true, repeat: [2, 2] }).tex);
  const steel = (o = {}) => pbr(o.hex || 0xc9ccd1, { m: 1, r: o.r ?? 0.42, rmap: steelMap(), bump: steelMap(), bs: 0.3, env: o.env ?? 1.2, ...o });
  const brass = (o = {}) => pbr(o.hex || 0xe0a546, { m: 1, r: o.r ?? 0.24, rmap: steelMap(), env: 1.4, ...o });
  const castiron = () => pbr(0x24262a, { m: 0.7, r: 0.6, bump: T3.noiseTex(14, 0.8, [3, 3]), bs: 1.4 });
  const rubber = (hex = 0x15161a) => pbr(hex, { r: 0.85 });
  const woodMap = (a = '#7a4a26', b = '#4d2a12', seed = 3) =>
    once('wood' + a + b + seed, () => T3.ctex(1024, 1024, (c) => {
      const r = R(seed);
      c.fillStyle = a;
      c.fillRect(0, 0, 1024, 1024);
      for (let p = 0; p < 5; p++) {
        const y0 = p * 205;
        c.fillStyle = `rgba(${r() > 0.5 ? '255,200,140' : '20,8,0'},${0.06 + r() * 0.1})`;
        c.fillRect(0, y0, 1024, 203);
        for (let i = 0; i < 120; i++) {
          const y = y0 + r() * 203, w = 6 + r() * 14, f = 0.004 + r() * 0.006, ph = r() * 9;
          c.strokeStyle = b;
          c.globalAlpha = 0.08 + r() * 0.2;
          c.lineWidth = 0.6 + r() * 2.4;
          c.beginPath();
          for (let x = 0; x <= 1024; x += 32) c.lineTo(x, Math.min(y0 + 203, Math.max(y0, y + Math.sin(x * f + ph) * w)));
          c.stroke();
        }
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(10,4,0,.75)';
        c.fillRect(0, y0 + 202, 1024, 3);
      }
    }).tex);
  const wood = (o = {}) => { const t = woodMap(o.a, o.b, o.seed); return pbr(0xffffff, { map: t, r: 0.48, cc: 0.35, ccr: 0.4, bump: t, bs: 0.6, ...o.m }); };
  const tiles = (a, b, n = 8, rep = [1, 1]) =>
    once(`tile${a}${b}${n}${rep}`, () => T3.ctex(1024, 1024, (c) => {
      const z = 1024 / n, r = R(6);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? a : b; c.fillRect(x * z, y * z, z, z); }
      c.strokeStyle = 'rgba(0,0,0,.35)';
      c.lineWidth = 4;
      for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * z, 0); c.lineTo(i * z, 1024); c.moveTo(0, i * z); c.lineTo(1024, i * z); c.stroke(); }
      for (let i = 0; i < 2600; i++) { const s = r() * 9; c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; c.fillRect(r() * 1024, r() * 1024, s, s); }
    }, { repeat: rep }).tex);

  // ==================================================================== THE PARCHI
  const INKB = '#1d3fae';
  const bolt = (c, x, y, s, col = '#ff6a1a') => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = col;
    c.beginPath();
    [[6, -30], [-20, 6], [-2, 6], [-6, 30], [20, -8], [3, -8]].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.closePath();
    c.fill();
    c.restore();
  };
  /** paints an order slip. o: {table, items, w (0..1 = how much is already written), digital (0..1), header, bolt} */
  const paintParchi = (c, w, h, o = {}) => {
    const S = w / 600, H = h / S, r = R(21), dg = o.digital || 0;
    c.save();
    c.scale(S, S);
    const pap = c.createLinearGradient(0, 0, 600, H);
    pap.addColorStop(0, o.paper || '#fff8dd');
    pap.addColorStop(1, o.paper2 || '#f3e6bd');
    c.fillStyle = pap;
    // body with a torn, perforated top edge
    c.beginPath();
    c.moveTo(0, 20);
    for (let x = 0; x <= 600; x += 20) { c.lineTo(x + 5, 8 + r() * 5); c.lineTo(x + 10, 20 + r() * 4); c.lineTo(x + 20, 16 + r() * 5); }
    c.lineTo(600, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { c.fillStyle = r() > 0.5 ? 'rgba(150,110,40,.06)' : 'rgba(255,255,255,.18)'; c.fillRect(r() * 600, r() * H, 1 + r() * 22, 1); }
    if (o.stain !== false) {
      c.strokeStyle = 'rgba(170,96,20,.22)';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(470, H - 170, 84, 0.3, 5.9);
      c.stroke();
      c.fillStyle = 'rgba(190,110,20,.12)';
      c.beginPath();
      c.ellipse(110, H - 80, 60, 34, 0.4, 0, 7);
      c.fill();
    }
    c.restore();
    // the printed pad
    c.fillStyle = '#b3202c';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = "900 56px 'Poppins ExtraBold'";
    c.fillText(o.header || 'VERMA DHABA', 300, 96);
    c.font = '700 21px Inter,Arial';
    c.fillText('ORDER PARCHI', 300, 128);
    c.textAlign = 'left';
    c.font = "700 34px 'JB Mono'";
    c.fillText('No.' + (o.no || '047'), 34, 176);
    c.strokeStyle = 'rgba(179,32,44,.75)';
    c.lineWidth = 3;
    c.strokeRect(22, 192, 556, H - 224);
    c.lineWidth = 2;
    for (let y = 290; y < H - 60; y += 86) { c.strokeStyle = 'rgba(60,110,190,.4)'; c.beginPath(); c.moveTo(24, y); c.lineTo(576, y); c.stroke(); }
    c.strokeStyle = 'rgba(179,32,44,.6)';
    c.beginPath();
    c.moveTo(130, 194);
    c.lineTo(130, H - 34);
    c.stroke();
    // ball-pen handwriting, revealed along its length
    const rows = [['T', o.table || 'Table 4'], ...(o.items || [['2', 'Paneer Tikka'], ['1', 'Dal Makhani'], ['6', 'Roti'], ['!', 'jaldi!!']])];
    const w0 = (o.w ?? 1) * rows.length;
    rows.forEach(([n, s], i) => {
      const p = clamp(w0 - i);
      if (p <= 0) return;
      const y = 272 + i * 86;
      c.save();
      c.beginPath();
      c.rect(26, y - 78, 8 + p * 560, 112);
      c.clip();
      c.translate(0, y);
      c.rotate(-0.012 + (i % 2) * 0.016);
      c.fillStyle = c.strokeStyle = n === '!' ? '#c01f2c' : INKB;
      c.lineWidth = 1.6;
      c.font = `700 ${n === 'T' ? 78 : 72}px Caveat`;
      c.fillText(n === 'T' ? '▸' : n, 62, 4);
      c.fillText(s, 152, 4);
      c.strokeText(s, 152, 4);
      c.restore();
    });
    if (o.bolt) { c.save(); c.globalAlpha = o.bolt; bolt(c, 300, H - 160, 3.4); c.restore(); }
    // the same slip turning into light
    if (dg > 0) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = `rgba(10,26,20,${dg * 0.94})`;
      c.fillRect(0, 0, 600, H);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = dg;
      c.strokeStyle = '#37e08b';
      c.lineWidth = 10;
      c.beginPath();
      c.roundRect(10, 24, 580, H - 40, 26);
      c.stroke();
      c.fillStyle = '#37e08b';
      c.fillRect(10, 24, 580, 116);
      c.fillStyle = '#05170d';
      c.font = "900 66px 'Poppins ExtraBold'";
      c.fillText(o.table || 'Table 4', 40, 106);
      c.textAlign = 'right';
      c.font = "700 46px 'JB Mono'";
      c.fillText('00:04', 560, 104);
      c.textAlign = 'left';
      (o.items || [['2', 'Paneer Tikka'], ['1', 'Dal Makhani'], ['6', 'Roti']]).filter((q) => q[0] !== '!').forEach(([n, s], i) => {
        c.fillStyle = '#0f3322';
        c.beginPath();
        c.roundRect(34, 178 + i * 118, 532, 96, 18);
        c.fill();
        c.fillStyle = '#37e08b';
        c.font = "900 52px 'Poppins ExtraBold'";
        c.fillText(n, 62, 244 + i * 118);
        c.fillStyle = '#eafff3';
        c.font = '800 44px Inter,Arial';
        c.fillText(s, 132, 242 + i * 118);
      });
      c.globalAlpha = 1;
    }
    c.restore();
  };
  const parchi = ({ w = 1, h = 1.36, nx = 14, ny = 24, res = 600, data = {}, paint = null } = {}) => {
    const t = T3.ctex(res, Math.round((res * h) / w), (c, W, H, o) => (paint || paintParchi)(c, W, H, { ...data, ...(o || {}) }));
    const mat = new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.92, side: THREE.DoubleSide, alphaTest: 0.5, envMapIntensity: 0.55 });
    const q = T3.sheet(w, h, nx, ny, mat);
    q.w = w;
    q.h = h;
    q.tex = t;
    let key = '';
    q.write = (o = {}) => { const k = JSON.stringify(o); if (k !== key) { key = k; t.redraw(o); } };
    /** cu: curl along the length, cx: across, fl: flutter amount, ph: flutter phase, tw: twist, lift: corner curl */
    q.bend = ({ cu = 0, cx = 0, fl = 0, ph = 0, tw = 0, lift = 0 } = {}) => {
      const a = q.geometry.attributes.position, b = q.base;
      for (let i = 0; i < a.count; i++) {
        let x = b[i * 3], y = b[i * 3 + 1], z = 0;
        const u = x / w, v = y / h;
        z += fl * (Math.sin(ph + v * 5.2 + u * 1.4) * 0.6 + Math.sin(ph * 1.7 + v * 9 - u * 3) * 0.25) * (0.35 + Math.abs(v) * 1.3);
        if (Math.abs(cu) > 1e-3) { const th = y * cu; z += (1 - Math.cos(th)) / cu; y = Math.sin(th) / cu; }
        if (Math.abs(cx) > 1e-3) { const th = x * cx; z += (1 - Math.cos(th)) / cx; x = Math.sin(th) / cx; }
        if (lift) { const d = clamp((u + v * 0.9 + 0.1) / 0.9); z += lift * d * d; }
        if (tw) { const an = tw * v, c = Math.cos(an), s = Math.sin(an), x2 = x * c - z * s; z = x * s + z * c; x = x2; }
        a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true;
      q.geometry.computeVertexNormals();
    };
    q.bend({ cu: 0.2 });
    return q;
  };

  // ==================================================================== live screens and real devices
  /** live canvas texture at logical size: scr.set(t, data) repaints only when something changed */
  const screen = (w, h, paint, { k = 2 } = {}) => {
    const s = T3.ctex(w * k, h * k, (c, W, H, t = 0, o = {}) => { c.scale(k, k); c.textBaseline = 'alphabetic'; paint(c, t, o); });
    let key = '';
    s.set = (t = 0, o = {}) => { const q = Math.round(t * 30) + JSON.stringify(o); if (q !== key) { key = q; s.redraw(t, o); } };
    return s;
  };
  const rrs = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
    return s;
  };
  const slab = (w, h, d, r, mat, bev = 0.02) => {
    const g = new THREE.ExtrudeGeometry(rrs(w - bev * 2, h - bev * 2, Math.max(0.01, r - bev)), { depth: Math.max(0.001, d - bev * 2), bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 14 });
    g.translate(0, 0, -Math.max(0.001, d - bev * 2) / 2);
    return mesh(g, mat);
  };
  const face = (w, h, r, map) => { const m = card(w, h, r, new THREE.MeshBasicMaterial({ map, toneMapped: false }), 14); m.castShadow = false; return m; };
  const glare = (w, h, r, op = 0.1) => {
    const map = once('glare', () => T3.ctex(256, 512, (c) => {
      c.rotate(-0.42);
      const g = c.createLinearGradient(-40, 0, 230, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, 'rgba(255,255,255,.9)');
      g.addColorStop(0.55, 'rgba(255,255,255,.9)');
      g.addColorStop(0.56, 'rgba(255,255,255,.15)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(-300, -100, 800, 900);
    }).tex);
    const m = card(w, h, r, new THREE.MeshBasicMaterial({ transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, map }), 14);
    m.castShadow = m.receiveShadow = false;
    return m;
  };
  /** phone, 2 units tall, titanium band, glass edge to edge */
  const phone = (paint, o = {}) => {
    const g = new THREE.Group();
    const ti = pbr(o.body || 0x8d8a86, { m: 1, r: 0.3, rmap: steelMap(), env: 1.5 }), glass = pbr(0x050508, { r: 0.06, cc: 1, env: 1.3 }), back = pbr(o.back || 0x3a3834, { r: 0.35, cc: 0.4, env: 1 });
    g.add(slab(0.956, 2, 0.1, 0.17, ti));
    g.add(slab(0.93, 1.974, 0.104, 0.158, glass, 0.008));
    const bk = slab(0.92, 1.96, 0.02, 0.15, back, 0.006);
    bk.position.z = -0.048;
    g.add(bk);
    const s = o.screen || screen(390, 844, paint, { k: o.k || 2 });
    const f = face(0.893, 1.932, 0.135, s.tex);
    f.position.z = 0.0545;
    g.add(f);
    const isl = card(0.25, 0.068, 0.034, new THREE.MeshBasicMaterial({ color: 0x000000 }));
    isl.position.set(0, 0.895, 0.056);
    g.add(isl);
    const gr = glare(0.893, 1.932, 0.135);
    gr.position.z = 0.0575;
    g.add(gr);
    [[0.48, 0.42, 0.22], [-0.48, 0.5, 0.12], [-0.48, 0.28, 0.2]].forEach(([x, y, h]) => g.add(at(box(0.016, h, 0.045, 0.007, ti), x, y, 0)));
    const bump = slab(0.42, 0.42, 0.05, 0.11, back, 0.012);
    bump.position.set(0.2, 0.7, -0.075);
    g.add(bump);
    [[-0.09, 0.09], [-0.09, -0.09], [0.09, 0]].forEach(([x, y]) => {
      const ring = cyl(0.082, 0.082, 0.03, ti, 32), l = cyl(0.064, 0.064, 0.032, glass, 32);
      ring.rotation.x = l.rotation.x = PI / 2;
      g.add(at(ring, 0.2 + x, 0.7 + y, -0.112), at(l, 0.2 + x, 0.7 + y, -0.115));
    });
    return { g, scr: s, face: f, glare: gr, set: (t, d) => s.set(t, d) };
  };
  const tablet = (paint, { w = 2, lw = 1024, lh = 768, body = 0x17181c, k = 1, stand = true, screen: sc = null } = {}) => {
    const g = new THREE.Group(), tb = new THREE.Group(), h = (w * lh) / lw, mt = pbr(body, { r: 0.35, m: 0.5, cc: 0.4 });
    tb.add(slab(w + 0.16, h + 0.16, 0.09, 0.1, mt));
    const s = sc || screen(lw, lh, paint, { k });
    const f = face(w, h, 0.03, s.tex), gr = glare(w, h, 0.03);
    f.position.z = 0.048;
    gr.position.z = 0.051;
    tb.add(f, gr);
    g.add(tb);
    if (stand) {
      const st = steel({ r: 0.3 }), leg = box(0.16, h * 0.8, 0.06, 0.02, st);
      leg.position.set(0, -h * 0.42, -0.2);
      leg.rotation.x = 0.28;
      g.add(leg, at(cyl(0.5, 0.54, 0.06, st, 40), 0, -h * 0.82, -0.28));
    }
    return { g, tb, scr: s, face: f, w, h, set: (t, d) => s.set(t, d) };
  };
  const monitor = (paint, { w = 4, lw = 1280, lh = 720, k = 1, body = 0x101114, arm = false, foot = true, screen: sc = null } = {}) => {
    const g = new THREE.Group(), h = (w * lh) / lw, mt = pbr(body, { r: 0.4, m: 0.4 });
    g.add(slab(w + 0.14, h + 0.14, 0.14, 0.06, mt));
    const s = sc || screen(lw, lh, paint, { k });
    const f = face(w, h, 0.02, s.tex), gr = glare(w, h, 0.02, 0.07);
    f.position.z = 0.073;
    gr.position.z = 0.077;
    g.add(f, gr);
    if (foot) g.add(at(box(0.34, h * 0.4, 0.1, 0.03, mt), 0, -h * 0.66, -0.12), at(box(w * 0.36, 0.07, 0.9, 0.03, mt), 0, -h * 0.86, 0.05));
    if (arm) g.add(at(box(0.4, 0.4, 0.6, 0.04, steel()), 0, 0, -0.4));
    return { g, scr: s, face: f, w, h, set: (t, d) => s.set(t, d) };
  };
  const keysTex = () =>
    once('keys', () => T3.ctex(1024, 480, (c) => {
      c.fillStyle = '#1b1c20';
      c.fillRect(0, 0, 1024, 480);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 14; x++) {
        c.fillStyle = '#0a0a0c';
        c.beginPath();
        c.roundRect(14 + x * 71.5, 12 + y * 76, 62, 64, 9);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.font = '600 22px Inter';
        c.fillText('QWERTYUIOPASDFGHJKLZXCVBNM1234567890'[(x + y * 14) % 36], 34 + x * 71.5, 52 + y * 76);
      }
      c.fillStyle = '#0a0a0c';
      c.beginPath();
      c.roundRect(260, 396, 480, 68, 9);
      c.fill();
    }).tex);
  const laptop = (paint, { w = 3, k = 1 } = {}) => {
    const g = new THREE.Group(), al = pbr(0xb9bcc2, { m: 1, r: 0.34, rmap: steelMap(), env: 1.2 }), h = w * 0.625;
    const base = slab(w + 0.14, h + 0.16, 0.09, 0.1, al);
    base.rotation.x = -PI / 2;
    const kb = card(w * 0.88, h * 0.5, 0.03, new THREE.MeshStandardMaterial({ map: keysTex(), roughness: 0.7 })), tp = card(w * 0.34, h * 0.28, 0.03, pbr(0xa6a9af, { m: 0.9, r: 0.28 }));
    kb.rotation.x = tp.rotation.x = -PI / 2;
    g.add(base, at(kb, 0, 0.047, -h * 0.14), at(tp, 0, 0.047, h * 0.3));
    const lid = at(new THREE.Group(), 0, 0.045, -h / 2 - 0.06), s = screen(1280, 800, paint, { k }), y = h / 2 + 0.07;
    lid.add(at(slab(w + 0.14, h + 0.14, 0.06, 0.1, al), 0, y, 0), at(card(w + 0.1, h + 0.1, 0.08, new THREE.MeshBasicMaterial({ color: 0x050506 })), 0, y, 0.0315), at(face(w, h, 0.03, s.tex), 0, y, 0.035), at(glare(w, h, 0.03, 0.06), 0, y, 0.039));
    g.add(lid);
    return { g, lid, scr: s, open: (p) => { lid.rotation.x = lerp(PI / 2 - 0.02, -0.28, p); }, set: (t, d) => s.set(t, d) };
  };
  /** counter POS: tilted touch screen, printer with a paper slot, cash drawer */
  const pos = (paint, { w = 2.6, body = 0x23252b, k = 1 } = {}) => {
    const g = new THREE.Group(), h = w * 0.625, mt = pbr(body, { r: 0.42, m: 0.35, cc: 0.3 }), dk = pbr(0x0c0d10, { r: 0.6 });
    const drawer = at(box(w * 1.22, 0.42, 1.7, 0.06, mt), 0, 0.21, 0), front = at(box(w * 1.14, 0.3, 0.06, 0.02, pbr(0x2d3038, { r: 0.4, m: 0.4 })), 0, 0.21, 0.86), lock = at(cyl(0.05, 0.05, 0.05, steel(), 20), 0, 0.21, 0.9);
    lock.rotation.x = PI / 2;
    g.add(drawer, front, lock);
    const scrG = at(new THREE.Group(), -w * 0.06, 0.62 + h * 0.42, 0.05);
    scrG.rotation.x = -0.3;
    const s = screen(1280, 800, paint, { k }), f = face(w, h, 0.03, s.tex);
    scrG.add(slab(w + 0.16, h + 0.16, 0.14, 0.07, mt), at(f, 0, 0, 0.073), at(glare(w, h, 0.03, 0.06), 0, 0, 0.077));
    g.add(scrG, at(box(0.5, 0.7, 0.3, 0.05, mt), -w * 0.06, 0.66, -0.3));
    const printer = at(new THREE.Group(), w * 0.86, 0, 0.1);
    printer.add(at(box(0.92, 0.78, 1.1, 0.1, mt), 0, 0.39, 0), at(box(0.7, 0.04, 0.1, 0.01, dk), 0, 0.79, 0.14), at(ball(0.025, glow(0x37e08b, 3), 10), 0.34, 0.72, 0.53));
    g.add(printer);
    return { g, scrG, scr: s, face: f, front, drawer, printer, w, h, set: (t, d) => s.set(t, d) };
  };

  // ==================================================================== neon sign (bent glass: hot core + coloured halo)
  const neon = (str, { col = '#ff5a1f', core = '#fff1df', w = 1600, h = 420, size = 250, font = "900 {s}px 'Poppins ExtraBold'", W = 8, lw = 13, k = 2.2 } = {}) => {
    const t = T3.ctex(w, h, (c, ww, hh, on = [...str].map(() => 1)) => {
      fit(c, str, font, size, w - 120);
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.lineJoin = 'round';
      let x = (w - c.measureText(str).width) / 2;
      [...str].forEach((ch, i) => {
        const q = on[i] ?? 1;
        if (ch !== ' ') {
          c.globalAlpha = 1;
          c.strokeStyle = 'rgba(60,50,60,.55)';
          c.lineWidth = lw * 0.8;
          c.strokeText(ch, x, h / 2 + 8);
          if (q > 0.02) {
            c.globalAlpha = q;
            c.shadowColor = c.strokeStyle = col;
            c.lineWidth = lw;
            for (let n = 0; n < 3; n++) { c.shadowBlur = 70 - n * 22; c.strokeText(ch, x, h / 2 + 8); }
            c.shadowBlur = 10;
            c.strokeStyle = core;
            c.lineWidth = lw * 0.38;
            c.strokeText(ch, x, h / 2 + 8);
            c.shadowBlur = 0;
          }
        }
        x += c.measureText(ch).width;
      });
      c.globalAlpha = 1;
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, (W * h) / w), new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(k, k, k) }));
    m.renderOrder = 8;
    let key = '';
    m.on = (a) => { const q = a.map((v) => Math.round(v * 8)).join(); if (q !== key) { key = q; t.redraw(a); } };
    return m;
  };

  // ==================================================================== limbs
  const UP = new V3(0, 1, 0), va = new V3(), vb = new V3(), vd = new V3();
  /** stretch a unit-height cylinder (or capsule) between two points */
  const between = (m, a, b) => { va.set(...a); vb.set(...b); vd.subVectors(vb, va); const L = vd.length() || 1e-4; m.position.copy(va).addScaledVector(vd, 0.5); m.quaternion.setFromUnitVectors(UP, vd.normalize()); m.scale.y = L; };
  /** two-bone IK: returns the joint point. dir = bend direction hint */
  const ik = (a, b, L, dir = [0, 0, 1]) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-4, h = Math.sqrt(Math.max(0, (L / 2) ** 2 - (Math.min(l, L) / 2) ** 2));
    const u = d.map((x) => x / l), k = dir[0] * u[0] + dir[1] * u[1] + dir[2] * u[2];
    let p = dir.map((x, i) => x - u[i] * k);
    const pl = Math.hypot(...p) || 1;
    p = p.map((x) => x / pl);
    return [0, 1, 2].map((i) => (a[i] + b[i]) / 2 + p[i] * h);
  };

  // ==================================================================== 2D helpers shared by every screen and overlay
  const fit = (c, str, font, size, maxW) => {
    let f = size;
    c.font = font.replace('{s}', f);
    const m = c.measureText(str).width;
    if (m > maxW) { f = Math.floor((f * maxW) / m); c.font = font.replace('{s}', f); }
    return f;
  };
  const POP = "900 {s}px 'Poppins ExtraBold'", INT = '900 {s}px Inter,Arial', MONO = "700 {s}px 'JB Mono'", HAND = '700 {s}px Caveat', SERIF = "400 {s}px 'Instrument Serif'";
  const txt = (c, str, x, y, size, { font = POP, col = '#fff', align = 'center', maxW = 960, line = null, lw = 0, a = 1, rot = 0, s = 1, sx = 1, sy = 1, glow: gl = null, gb = 30, base = 'middle', ls = 0, skew = 0 } = {}) => {
    if (a <= 0 || s <= 0) return 0;
    c.save();
    c.globalAlpha *= a;
    c.translate(x, y);
    c.rotate(rot);
    c.transform(1, 0, skew, 1, 0, 0);
    c.scale(s * sx, s * sy);
    c.textAlign = align;
    c.textBaseline = base;
    c.letterSpacing = ls + 'px';
    const f = fit(c, str, font, size, maxW);
    if (gl) { c.shadowColor = gl; c.shadowBlur = gb; }
    if (line) { c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = lw || f * 0.2; c.strokeText(str, 0, 0); }
    c.fillStyle = col;
    c.fillText(str, 0, 0);
    const w = c.measureText(str).width;
    c.restore();
    return w;
  };
  /** kinetic pop: 0 → overshoot → 1 */
  const pop = (lt, t0, d = 0.22, e = 'back.out(2)') => E(e)(clamp((lt - t0) / d));
  /** decaying wobble after an impact */
  const ring = (lt, t0, amp = 0.25, f = 26, dec = 7) => { const t = lt - t0; return t <= 0 ? 0 : Math.exp(-t * dec) * Math.sin(t * f) * amp; };
  const step = (lt, fps) => Math.floor(lt * fps + 1e-6) / fps;
  const shakes = (lt, list) => list.reduce((p, [t, k, d]) => { const s = T3.shake(lt, t, k, d || 0.4); return p.map((v, i) => v + s[i]); }, [0, 0, 0]);

  window.F2 = { T, env, light, point, plate, cut, inst, puffs, softTex, fire, smoke, shaderCard, steelMap, steel, brass, castiron, rubber, wood, woodMap, tiles, bolt, paintParchi, parchi, screen, slab, face, glare, rrs, phone, tablet, monitor, laptop, pos, neon, between, ik, fit, txt, pop, ring, step, shakes, once, POP, INT, MONO, HAND, SERIF, INKB };
})();
