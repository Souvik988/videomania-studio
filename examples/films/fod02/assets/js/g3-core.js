// grc03 film library 1/4 — T3: one shared WebGL renderer, many style-worlds. (three.bundle.js + font-poppins.js must load first)
// Every draw is a pure function of local time. Scenes own a normal 2D canvas; T3 renders into the shared WebGL canvas and
// copies the result over, so 23 scenes never hold more than one GL context.
//
//   T3.img(name)                     cached <img> from assets/gen (decoded before the render starts, via __hf.buildReady)
//   T3.tex(name, o)                  texture of a generated image         T3.ctex(w,h,paint,o)  canvas texture {tex, c, redraw(...)}
//   T3.stage(canvas, o)              {scene, cam, render(post)}  o: w,h,fov,bg,fog,exposure,mode:'plain'|'pixel'|'ink'|'halftone',bloom
//   T3.toon(hex,o) T3.pbr(hex,o) T3.knit(hex) T3.glow(hex) T3.xray(hex) T3.glass(hex)
//   T3.box(w,h,d,r,mat) T3.cyl(...) T3.ball(...) T3.mesh(geo,mat)   T3.outline(mesh, px, color)   inverted-hull ink line
//   T3.text(str, o)                  real extruded Poppins ExtraBold (₹ included), centred, per-char groups in .chars
//   T3.light(scene, preset)          'day' | 'noir' | 'studio' | 'pixel' | 'clinic' | 'gold' | 'night'
//   T3.shake(lt, t0, amp, dur)       impact shake offset [x, y, roll]
//   T3.cam(cam, keys, lt)            keyframed camera [{t,p:[x,y,z],l:[x,y,z],fov,roll,ease}]
(function () {
  const { clamp, lerp, R, E } = GF;
  const V3 = THREE.Vector3;
  const gen = 'assets/gen/';

  // ------------------------------------------------------------------ images: decoded before the first captured frame
  const IM = {}, waits = [];
  const img = (name) => {
    if (IM[name]) return IM[name];
    const i = new Image(); IM[name] = i; i.ready = false; i.cbs = [];
    waits.push(new Promise((ok) => {
      i.onload = () => { i.ready = true; i.cbs.forEach((f) => f()); ok(); };
      i.onerror = () => { console.warn('[T3] missing image', name); ok(); };
    }));
    i.src = /\//.test(name) ? name : gen + name + (/\.\w+$/.test(name) ? '' : '.png');
    return i;
  };
  const onImg = (i, f) => { if (i.ready) f(); else i.cbs.push(f); };
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
  // canvas text needs its fonts before the first frame
  [['Poppins ExtraBold', 'Poppins-ExtraBold.ttf', '900'], ['Poppins', 'Poppins-Bold.ttf', '700'], ['JB Mono', 'JetBrainsMono-Bold.ttf', '700'], ['Caveat', 'Caveat-700-latin.woff2', '700'], ['Instrument Serif', 'InstrumentSerif-Italic.ttf', '400']].forEach(([f, u, w]) => { const ff = new FontFace(f, `url(assets/fonts/${u})`, { weight: w }); document.fonts.add(ff); waits.push(ff.load().catch(() => console.warn('[T3] font', f))); });
  const preload = (names) => { names.forEach(img); window.__hf.buildReady['g3-images'] = Promise.all(waits); };

  // ------------------------------------------------------------------ the one renderer
  let rn = null, size = [0, 0];
  const renderer = () => {
    if (rn) return rn;
    rn = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    rn.setPixelRatio(1); rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFSoftShadowMap; rn.outputColorSpace = THREE.SRGBColorSpace;
    return rn;
  };
  const setSize = (w, h) => { if (size[0] !== w || size[1] !== h) { renderer().setSize(w, h, false); size = [w, h]; } };

  let envTex = null;
  const env = () => { if (!envTex) { const p = new THREE.PMREMGenerator(renderer()); envTex = p.fromScene(new THREE.RoomEnvironment(), 0.04).texture; p.dispose(); } return envTex; };

  // ------------------------------------------------------------------ canvas textures
  const late = []; // anything painted before its pictures arrived is painted again
  const ctex = (w, h, paint, o = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; tex.anisotropy = 8;
    if (o.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(o.repeat[0], o.repeat[1]); }
    if (o.nearest) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
    const redraw = (...a) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (paint) paint(x, w, h, ...a); tex.needsUpdate = true; };
    redraw(); if (Object.values(IM).some((i) => !i.ready)) late.push(redraw); return { tex, c, x, redraw };
  };
  const tex = (name, o = {}) => {
    const i = img(name), t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
    onImg(i, () => { t.needsUpdate = true; }); return t;
  };

  // ------------------------------------------------------------------ procedural surface maps (seeded, drawn once)
  const memo = {}; const once = (k, f) => memo[k] || (memo[k] = f());
  const noiseTex = (seed, amt, rep = [4, 4]) => once(`n${seed}${amt}${rep}`, () => ctex(256, 256, (c) => {
    const r = R(seed), d = c.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 255 * (1 - amt * r()); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0);
  }, { repeat: rep }).tex);
  const knitBump = () => once('knit', () => ctex(256, 256, (c) => {
    for (let x = 0; x < 256; x += 4) { const g = c.createLinearGradient(x, 0, x + 4, 0); g.addColorStop(0, '#333'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#333'); c.fillStyle = g; c.fillRect(x, 0, 4, 256); }
    c.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 256; y += 6) c.fillRect(0, y, 256, 2);
  }, { linear: true, repeat: [3, 3] }).tex);
  const brushed = () => once('brushed', () => ctex(256, 256, (c) => { const r = R(31); for (let y = 0; y < 256; y++) { const v = 120 + r() * 120 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, 256, 1); } }, { linear: true, repeat: [1, 2] }).tex);
  const ramp = (n) => once('ramp' + n, () => { const d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = Math.round(70 + (185 * i) / (n - 1)); const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.NearestFilter; return t; });
  const pavement = (a, b, seed = 5) => ctex(512, 512, (c) => { c.fillStyle = a; c.fillRect(0, 0, 512, 512); const r = R(seed); for (let i = 0; i < 5200; i++) { c.fillStyle = r() > 0.5 ? b : 'rgba(0,0,0,.18)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 2.2, 1 + r() * 2.2); } }, { repeat: [6, 6] }).tex;

  // ------------------------------------------------------------------ materials
  const toon = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: ramp(o.steps || 3), ...(o.map ? { map: o.map } : {}), ...(o.em ? { emissive: o.em, emissiveIntensity: o.ei ?? 1 } : {}), transparent: !!o.tr, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
  const pbr = (hex, o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: hex, roughness: o.r ?? 0.5, metalness: o.m ?? 0, clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? 0.15, envMapIntensity: o.env ?? 1, transparent: !!o.tr, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide }); if (o.map) m.map = o.map; if (o.em) { m.emissive = new THREE.Color(o.em); m.emissiveIntensity = o.ei ?? 1; } if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bs ?? 1; } if (o.rmap) m.roughnessMap = o.rmap; return m; };
  const knit = (hex, o = {}) => pbr(hex, { r: 0.86, bump: knitBump(), bs: 2.2, env: 0.5, ...o });
  const glow = (hex, i = 2.2, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(i), transparent: !!o.tr, opacity: o.op ?? 1, depthWrite: o.dw ?? true, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, map: o.map || null }); if (o.add) m.blending = THREE.AdditiveBlending; return m; };
  const flat = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: hex, map: o.map || null, transparent: !!o.tr, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, alphaTest: o.at || 0, depthWrite: o.dw ?? true, toneMapped: o.tm ?? true });
  const xray = (hex, o = {}) => new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(hex) }, p: { value: o.p ?? 2.2 }, a: { value: o.a ?? 1 }, b: { value: o.b ?? 0.06 }, cut: { value: 9999 }, side: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 w; void main(){ vec4 q = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; v = -q.xyz; w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*q; }',
    fragmentShader: 'uniform vec3 c; uniform float p,a,b,cut,side; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ if (side*w.x > side*cut) discard; float f = pow(clamp(1.-abs(dot(normalize(n),normalize(v))),0.,1.),p); gl_FragColor = vec4(c*(f*1.6+b)*a, 1.); }',
  });

  // ------------------------------------------------------------------ geometry helpers
  const mesh = (g, m, sh = true) => { const q = new THREE.Mesh(g, m); q.castShadow = sh; q.receiveShadow = sh; return q; };
  const rbox = (w, h, d, r = 0.06, seg = 3) => new THREE.RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const box = (w, h, d, r, m) => mesh(r ? rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), m);
  const cyl = (a, b, h, m, seg = 32) => mesh(new THREE.CylinderGeometry(a, b, h, seg), m);
  const ball = (r, m, s = 24) => mesh(new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), m);
  const plane = (w, h, m) => mesh(new THREE.PlaneGeometry(w, h), m, false);
  const grp = (...k) => { const g = new THREE.Group(); k.forEach((x) => g.add(x)); return g; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const rrShape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  /** rounded-rect plane with clean 0..1 UVs — phone screens, stickers, cards */
  const card = (w, h, r, m, seg = 10) => { const g = new THREE.ShapeGeometry(rrShape(w, h, r), seg), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return mesh(g, m, false); };
  /** grid plane whose vertices can be bent (sticker peels, flags) */
  const sheet = (w, h, nx, ny, m) => { const q = mesh(new THREE.PlaneGeometry(w, h, nx, ny), m); q.base = q.geometry.attributes.position.array.slice(); return q; };
  /** peel a sheet around a cylinder: p 0 = stuck, 1 = fully rolled off. dir = angle the peel travels */
  const peel = (q, p, { rad = 0.35, dir = 0.8, lift = 0.002 } = {}) => {
    const a = q.geometry.attributes.position, b = q.base, c = Math.cos(dir), s = Math.sin(dir); let mx = 0; for (let i = 0; i < b.length; i += 3) mx = Math.max(mx, Math.abs(b[i] * c + b[i + 1] * s));
    const edge = lerp(mx * 1.02, -mx * 1.1 - rad * 3.2, p);
    for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], u = x * c + y * s, v = -x * s + y * c; let uu = u, z = lift; const d = u - edge; if (d > 0) { const th = d / rad; if (th < Math.PI) { uu = edge + Math.sin(th) * rad; z = lift + rad - Math.cos(th) * rad; } else { uu = edge - (d - Math.PI * rad); z = lift + rad * 2; } } a.setXYZ(i, uu * c - v * s, uu * s + v * c, z); }
    a.needsUpdate = true; q.geometry.computeVertexNormals();
  };
  const outline = (m, t = 0.03, col = 0x14101c) => { const g = m.geometry.clone(); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide })); o.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${t.toFixed(4)};`); }; o.material.customProgramCacheKey = () => 'ol' + t; m.add(o); m.ol = o; return m; };
  const outlineAll = (g, t, col) => { const l = []; g.traverse((m) => { if (m.isMesh && !m.material.map && !m.noOutline) l.push(m); }); l.forEach((m) => outline(m, t, col)); return g; };

  // ------------------------------------------------------------------ extruded text
  let font = null;
  const text = (str, { size = 1, depth = 0.3, bevel = 0.03, mat, side, gap = 0.02, align = 'c', seg = 6 } = {}) => {
    font = font || new THREE.Font(window.POPPINS);
    const g = new THREE.Group(); g.chars = []; let x = 0; const sc = size / font.data.resolution;
    [...str].forEach((ch) => {
      const gl = font.data.glyphs[ch]; const adv = (gl ? gl.ha : 500) * sc;
      if (ch !== ' ' && gl) {
        const geo = new THREE.TextGeometry(ch, { font, size, depth, curveSegments: seg, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 3 });
        geo.computeBoundingBox(); const bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2; geo.translate(-cx, 0, -depth / 2);
        const m = mesh(geo, side ? [mat, side] : mat); const h = new THREE.Group(); h.add(m); h.position.x = x + cx; h.home = h.position.clone(); h.mesh = m; h.ch = ch; g.add(h); g.chars.push(h);
      }
      x += adv + gap * size;
    });
    g.width = x - gap * size; const off = align === 'c' ? -g.width / 2 : 0; g.chars.forEach((h) => { h.position.x += off; h.home.x += off; }); return g;
  };

  // ------------------------------------------------------------------ lights
  const sun = (s, col, i, p, sh = 10, map = 1536) => { const l = new THREE.DirectionalLight(col, i); l.position.set(...p); l.castShadow = true; l.shadow.mapSize.set(map, map); const c = l.shadow.camera; c.left = -sh; c.right = sh; c.top = sh; c.bottom = -sh; c.near = 0.1; c.far = 80; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 5; s.add(l, l.target); return l; };
  const light = (s, preset, o = {}) => {
    const hemi = (a, b, i) => { const h = new THREE.HemisphereLight(a, b, i); s.add(h); return h; };
    if (preset === 'day') { hemi(0xbfd9ea, 0x6f8c5a, 1.25); s.environment = env(); s.environmentIntensity = 0.35; return sun(s, 0xfff2df, 3.0, [-7, 13, 9], o.sh || 14); }
    if (preset === 'studio') { s.environment = env(); s.environmentIntensity = o.env ?? 0.9; hemi(0xffffff, 0x8899aa, 0.5); return sun(s, 0xffffff, 2.2, [5, 9, 8], o.sh || 6); }
    if (preset === 'clinic') { s.environment = env(); s.environmentIntensity = 1; hemi(0xffffff, 0xcfd8dc, 1.4); return sun(s, 0xffffff, 1.5, [2, 10, 6], o.sh || 8); }
    if (preset === 'pixel') { hemi(0x8f9bff, 0x2a1840, 1.1); return sun(s, 0xfff0d0, 3.2, [-6, 9, 8], o.sh || 9, 1024); }
    if (preset === 'noir') { s.environment = env(); s.environmentIntensity = 0.08; hemi(0x1b2a3a, 0x050508, 0.5); return sun(s, 0x9fc6ff, 1.2, [-6, 8, 2], o.sh || 8); }
    if (preset === 'gold') { s.environment = env(); s.environmentIntensity = 0.55; hemi(0xffe2b0, 0x2a1505, 0.5); return sun(s, 0xffd9a0, 2.6, [4, 8, 7], o.sh || 8); }
    if (preset === 'night') { s.environment = env(); s.environmentIntensity = 0.18; hemi(0x3a4a9a, 0x0a0818, 0.8); return sun(s, 0xaebfff, 1.5, [-5, 10, 6], o.sh || 14); }
  };

  // ------------------------------------------------------------------ post pass: colour output + the style shaders
  const quadS = new THREE.Scene(), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const PV = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const PF = `
    uniform sampler2D t, d, b; uniform vec2 r; uniform float k, time, bloom, vig, grain, near, far, flash, ca, sat; uniform vec3 tintA, tintB, lineC; varying vec2 u;
    float lin(vec2 q){ float z = texture2D(d,q).x*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*13.7)*43758.5453); }
    float bayer(vec2 p){ vec2 f = mod(floor(p),4.); float i = f.x + f.y*4.; float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.; for(int n=0;n<16;n++){ if(float(n)==i) return (m[n]+.5)/16.-.5; } return 0.; }
    float edge(float w){ vec2 e = w/r; float c = lin(u); float s = abs(lin(u+vec2(e.x,0.))-c)+abs(lin(u-vec2(e.x,0.))-c)+abs(lin(u+vec2(0.,e.y))-c)+abs(lin(u-vec2(0.,e.y))-c); return smoothstep(.035,.09,s/c); }
    void main(){
      vec4 c = texture2D(t,u);
      if (ca > 0.) { vec2 o = (u-.5)*ca; c.r = texture2D(t,u+o).r; c.b = texture2D(t,u-o).b; }
      if (bloom > 0.) c.rgb += texture2D(b,u).rgb*bloom;
      gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q = gl_FragColor.rgb; float l = dot(q, vec3(.299,.587,.114)); q = mix(vec3(l), q, sat);
      #if MODE == 1
        float ln = edge(1.); q = mix(q, lineC, ln*.85); q = floor(clamp(q + bayer(gl_FragCoord.xy)*.11, 0., 1.)*7.+.5)/7.;
      #elif MODE == 2
        l = dot(q, vec3(.299,.587,.114)); q = floor(q*5.+.55)/5.; q = mix(q*mix(tintA, vec3(1.), smoothstep(.18,.42,l)), q*tintB, .35); q = mix(q, lineC, edge(2.6));
      #elif MODE == 3
        l = dot(q, vec3(.299,.587,.114)); mat2 m = mat2(.707,-.707,.707,.707); vec2 g = fract(m*gl_FragCoord.xy/14.)-.5; float dt = smoothstep(.03,-.03,length(g)-(1.-l)*.62); q = mix(mix(q*1.15, tintB, .12), tintA, dt*.55); q = mix(q, lineC, edge(3.));
      #elif MODE == 4
        // banknote intaglio: shading made only of engraved parallel lines, cross-hatched in the darks
        l = dot(q, vec3(.299,.587,.114)); vec2 p4 = gl_FragCoord.xy; float wv = sin(p4.x*.011)*7. + sin(p4.y*.007+p4.x*.004)*9.;
        float a1 = abs(fract((p4.y+wv)/7.5)-.5)*2.; float a2 = abs(fract((p4.x*.62-p4.y*.78+wv*.6)/7.5)-.5)*2.; float dk = 1.-l;
        float ln4 = smoothstep(a1-.2, a1+.2, dk*1.08-.04); ln4 = max(ln4, smoothstep(a2-.2, a2+.2, (dk-.5)*1.5)); ln4 = max(ln4, edge(1.7)*.95);
        q = mix(tintB, tintA, clamp(ln4,0.,1.)); q *= .93+.07*hash(floor(p4/2.));
      #elif MODE == 5
        // two-ink riso print: dots at two angles, slightly out of register
        l = dot(q, vec3(.299,.587,.114)); vec2 p5 = gl_FragCoord.xy; mat2 ma = mat2(.966,-.259,.259,.966), mb = mat2(.707,-.707,.707,.707);
        float l2 = dot(texture2D(t,u+vec2(4.,-3.)/r).rgb, vec3(.299,.587,.114)); float g1 = length(fract(ma*p5/9.)-.5), g2 = length(fract(mb*p5/9.)-.5);
        q = lineC; q *= mix(vec3(1.), tintB, smoothstep(.06,-.06,g2-(1.-l2)*.78)); q *= mix(vec3(1.), tintA, smoothstep(.06,-.06,g1-max(0.,.62-l)*1.15));
      #endif
      q *= 1. - vig*smoothstep(.35,.95,length((u-.5)*vec2(1.,1.25)));
      q += (hash(gl_FragCoord.xy)-.5)*grain; q = mix(q, vec3(1.), flash);
      gl_FragColor = vec4(q, max(c.a, 0.));
    }`;
  const BF = 'uniform sampler2D t; uniform vec2 d; uniform float th; varying vec2 u; void main(){ vec3 s = vec3(0.); float w = 0.; for(int i=-6;i<=6;i++){ float g = exp(-float(i*i)/14.); vec3 c = texture2D(t,u+d*float(i)).rgb; if (th > 0.) c = max(c-th, 0.); s += c*g; w += g; } gl_FragColor = vec4(s/w,1.); }';
  const pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); pq.frustumCulled = false; quadS.add(pq);
  const pmat = {}; const post = (mode) => pmat[mode] || (pmat[mode] = new THREE.ShaderMaterial({ defines: { MODE: mode }, vertexShader: PV, fragmentShader: PF, depthTest: false, depthWrite: false, transparent: false, uniforms: Object.fromEntries(['t', 'd', 'b', 'r', 'k', 'time', 'bloom', 'vig', 'grain', 'near', 'far', 'flash', 'ca', 'sat', 'tintA', 'tintB', 'lineC'].map((k) => [k, { value: 0 }])) }));
  let bmat = null; const rts = {};
  const rt = (key, w, h, o = {}) => { const k = key + w + 'x' + h; if (!rts[k]) { rts[k] = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: o.ms ?? 0, minFilter: o.near ? THREE.NearestFilter : THREE.LinearFilter, magFilter: o.near ? THREE.NearestFilter : THREE.LinearFilter }); if (o.depth) rts[k].depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); } return rts[k]; };
  const MODES = { plain: 0, pixel: 1, ink: 2, halftone: 3, engrave: 4, riso: 5 };

  const stages = [];
  const stage = (canvas, o = {}) => {
    const W = canvas.width, H = canvas.height, px = o.pixel || (o.mode === 'pixel' ? 4 : 1), w = Math.round(W / px), h = Math.round(H / px);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov || 36, W / H, o.near || 0.1, o.far || 120); const c2 = canvas.getContext('2d');
    if (o.bg != null) scene.background = o.bg.isTexture ? o.bg : new THREE.Color(o.bg); if (o.fog) scene.fog = new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]);
    const st = { scene, cam, o: { exposure: 1, bloom: 0, th: 1, vig: 0.35, grain: 0.03, ca: 0, sat: 1, flash: 0, tintA: 0x30466f, tintB: 0xffe3cf, lineC: 0x120e1a, ...o }, c2, W, H };
    st.render = (lt = 0, p = {}) => {
      const q = { ...st.o, ...p }, r = renderer(), mode = MODES[q.mode || 'plain']; setSize(w, h);
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = q.exposure; r.setClearColor(0x000000, 0); r.autoClear = true;
      const ms = mode === 1 ? 0 : 4, A = rt('a' + mode, w, h, { ms, depth: mode > 0, near: mode === 1 });
      r.setRenderTarget(A); r.clear(); r.render(scene, cam);
      const m = post(mode), U = m.uniforms;
      if (q.bloom > 0) {
        const bw = Math.round(w / 4), bh = Math.round(h / 4), B1 = rt('b1', bw, bh), B2 = rt('b2', bw, bh);
        bmat = bmat || new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: BF, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, depthTest: false, depthWrite: false });
        pq.material = bmat; const pass = (src, dst, x, y, th) => { bmat.uniforms.t.value = src.texture; bmat.uniforms.d.value.set(x / bw, y / bh); bmat.uniforms.th.value = th; r.setRenderTarget(dst); r.render(quadS, quadC); };
        pass(A, B1, 1, 0, q.th); pass(B1, B2, 0, 1, 0); pass(B2, B1, 2.6, 0, 0); pass(B1, B2, 0, 2.6, 0); U.b.value = B2.texture;
      }
      U.t.value = A.texture; U.d.value = A.depthTexture || null; U.r.value = new THREE.Vector2(w, h); U.time.value = Math.floor(lt * 24) % 97; ['bloom', 'vig', 'grain', 'flash', 'ca', 'sat'].forEach((n) => { U[n].value = q[n]; }); U.near.value = cam.near; U.far.value = cam.far;
      ['tintA', 'tintB', 'lineC'].forEach((n) => { const cc = new THREE.Color(q[n]); cc.convertLinearToSRGB(); U[n].value = new V3(cc.r, cc.g, cc.b); });
      pq.material = m; r.setRenderTarget(null); r.render(quadS, quadC);
      c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over'; c2.imageSmoothingEnabled = px === 1; c2.clearRect(0, 0, W, H); c2.drawImage(r.domElement, 0, 0, w, h, 0, 0, W, H);
    };
    /** world point → canvas px (for 2D labels pinned to 3D things) */
    st.project = (v) => { const p = (v.isVector3 ? v.clone() : new V3(...v)).project(cam); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H, p.z]; };
    stages.push(st); return st;
  };

  // ------------------------------------------------------------------ time helpers
  const K = (lt, a, b, e) => { const p = clamp((lt - a) / (b - a)); return e ? E(e)(p) : p; };
  const shake = (lt, t0, amp = 1, dur = 0.45, f = 46) => { const t = lt - t0; if (t < 0 || t > dur) return [0, 0, 0]; const d = (1 - t / dur) ** 2 * amp; return [Math.sin(t * f) * d, Math.cos(t * f * 1.27) * d, Math.sin(t * f * 0.8) * d * 0.4]; };
  const bounce = (p, n = 3) => Math.abs(Math.cos(p * Math.PI * (n - 0.5))) * (1 - p) ** 1.6; // 1 → 0 with hops
  const camKeys = (c, keys, lt, sh) => {
    let i = 0; while (i < keys.length - 1 && lt >= keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1] || a, p = b === a ? 0 : E(b.ease || 'power2.inOut')(clamp((lt - a.t) / (b.t - a.t)));
    const m = (u, v) => u.map((x, j) => lerp(x, v[j], p)); const P = m(a.p, b.p), L = m(a.l, b.l); c.position.set(...P); const f = lerp(a.fov || 36, b.fov || 36, p); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    c.up.set(0, 1, 0); c.lookAt(...L); c.rotateZ(lerp(a.roll || 0, b.roll || 0, p)); if (sh) { c.translateX(sh[0]); c.translateY(sh[1]); c.rotateZ(sh[2] * 0.2); } c.updateMatrixWorld();
  };

  window.T3 = { stages, late, img, onImg, preload, tex, ctex, noiseTex, knitBump, brushed, pavement, toon, pbr, knit, glow, flat, xray, mesh, rbox, box, cyl, ball, plane, card, sheet, peel, grp, at, outline, outlineAll, text, light, sun, env, stage, K, shake, bounce, cam: camKeys, renderer, V3 };
})();
