// NG — Shotlin Nagar engine. One world, one sun, one lens. Everything is a pure function of film time.
// Needs: three.bundle.js (r186), grc-fx.js (GF), g3-core.js (T3 helpers), gsap.
//   NG.scene / NG.cam                 the one world and the one camera
//   NG.tod(name | a, b, k)            time of day: morning, noon, gold, dusk, night (sun, sky, haze, lamps in one switch)
//   NG.mat(hex, o)                    weathered PBR surface (world-space grime, streaks, dust at the foot of walls)
//   NG.skin(hex, o)                   character surface: warm rim, soft terminator, own motion-blur mask
//   new NG.Bake()                     merges thousands of small parts into a few meshes, one per surface kind
//   NG.render(t, q)                   scene → AO → haze → lens blur → shutter blur → bloom → grade
//   NG.keys / NG.hand                 camera keyframes and operator noise
(function () {
  const { clamp, lerp, R, E } = GF;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = 1080, H = 1920;
  const NG = window.NG = { V, W, H, clamp, lerp, R, E, tick: [] };
  const C = (h) => new THREE.Color(h);

  // ================================================================== time helpers
  NG.K = (t, a, b, e) => { const p = clamp((t - a) / (b - a)); return e ? E(e)(p) : p; };
  NG.ss = (a, b, x) => { const p = clamp((x - a) / (b - a)); return p * p * (3 - 2 * p); };
  /** damped spring from 0 to 1 that starts at t0: overshoots, settles */
  NG.spring = (t, t0, f = 3.2, d = 5.5) => { const x = t - t0; return x <= 0 ? 0 : 1 - Math.exp(-d * x) * (Math.cos(f * 6.283 * x) + d / (f * 6.283) * Math.sin(f * 6.283 * x)); };
  /** something dropped from height h at t0 under gravity, bouncing with restitution e → current height */
  NG.drop = (t, t0, h, g = 26, e = 0.38) => { let x = t - t0; if (x <= 0) return h; let T = Math.sqrt(2 * h / g); if (x < T) return h - 0.5 * g * x * x; x -= T; let v = g * T * e; for (let i = 0; i < 6; i++) { T = 2 * v / g; if (x < T) return v * x - 0.5 * g * x * x; x -= T; v *= e; } return 0; };
  /** ballistic throw between two points with apex lift */
  NG.arc = (a, b, k, lift) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * lift * k * (1 - k), lerp(a[2], b[2], k)];
  NG.n1 = (t, f = 1, s = 0) => (Math.sin(t * f * 2.13 + s * 1.7) + Math.sin(t * f * 3.71 + s * 4.1) * 0.6 + Math.sin(t * f * 6.17 + s * 2.3) * 0.3) / 1.9;
  NG.mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  /** keyed value track: [[t, v, ease?], …] */
  NG.track = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const a = ks[i - 1], b = ks[i], p = E(b[2] || 'power2.inOut')((t - a[0]) / (b[0] - a[0])); return Array.isArray(a[1]) ? NG.mix3(a[1], b[1], p) : lerp(a[1], b[1], p); } return ks[ks.length - 1][1]; };

  // ================================================================== renderer
  let rn;
  const GL = NG.gl = () => {
    if (rn) return rn; rn = T3.renderer(); rn.setSize(W, H, false); rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFShadowMap; return rn;
  };
  const scene = NG.scene = new THREE.Scene(), cam = NG.cam = new THREE.PerspectiveCamera(34, W / H, 0.08, 420);

  // ================================================================== shared shader pieces
  const NOISE = `
    float ngh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float ngn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(ngh(i),ngh(i+vec3(1,0,0)),f.x),mix(ngh(i+vec3(0,1,0)),ngh(i+vec3(1,1,0)),f.x),f.y),mix(mix(ngh(i+vec3(0,0,1)),ngh(i+vec3(1,0,1)),f.x),mix(ngh(i+vec3(0,1,1)),ngh(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float ngf(vec3 p){ return ngn(p)*.55+ngn(p*2.1)*.28+ngn(p*4.3)*.17; }`;
  const U = NG.U = { wet: { value: 0 }, rim: { value: C(0xffd9a8) }, rimI: { value: 0.5 }, mask: { value: 1 }, lamps: { value: 0 }, time: { value: 0 } };

  /** weathered surface. o: r roughness, m metal, dirt 0..1, vc vertex colours, map, em, ei, ds, tr, op, lamp (emissive follows the lamps) */
  const weather = (m, dirt, inner = 0) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uWet = U.wet; s.uniforms.uLamps = U.lamps; s.uniforms.uInner = { value: inner }; s.uniforms.uDirt = { value: dirt };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed,1.); vec3 nn = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix*q; nn = mat3(instanceMatrix)*nn;
        #endif
        vWP = (modelMatrix*q).xyz; vWN = normalize(mat3(modelMatrix)*nn); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uDirt, uWet, uLamps, uInner;${NOISE}\nfloat ngG;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { float a = ngf(vWP*1.3), b = ngn(vWP*9.), wall = 1.-abs(vWN.y);
            float st = ngn(vec3(vWP.x*4.5,vWP.y*.45,vWP.z*4.5)); float foot = exp(-max(vWP.y,0.)*2.4)*wall;
            ngG = a; float d = uDirt;
            diffuseColor.rgb *= 1. + d*((a-.5)*.75 + (b-.5)*.22);
            diffuseColor.rgb *= 1. - d*.42*wall*smoothstep(.55,.86,st);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.25,.17)*(.6+.5*a), clamp(d*foot*.75,0.,.8));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56,.47,.36), d*.22*smoothstep(.6,1.,vWN.y)*a); }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + uDirt*(ngG-.5)*.5, .06, 1.);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.84,.62)*uInner*(.16+.62*uLamps);`);
    };
    m.customProgramCacheKey = () => 'ngw'; return m;
  };
  NG.mat = (hex, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: o.vc ? 0xffffff : hex, vertexColors: !!o.vc, roughness: o.r ?? 0.82, metalness: o.m ?? 0, envMapIntensity: o.env ?? 0.8, map: o.map || null, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.tr, opacity: o.op ?? 1, alphaTest: o.at || 0, flatShading: !!o.flat });
    if (o.em != null) { m.emissive = C(o.em); m.emissiveIntensity = o.ei ?? 1; if (o.map && o.emap) m.emissiveMap = o.map; }
    if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bs ?? 1; }
    return o.dirt === 0 && !o.inner ? m : weather(m, o.dirt ?? 0.55, o.inner || 0);
  };
  /** people: rim light plus a mask so the shutter blur can leave a tracked runner sharp */
  NG.skin = (hex, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: o.r ?? 0.6, metalness: o.m ?? 0, envMapIntensity: o.env ?? 0.55, map: o.map || null, transparent: !!o.tr, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: !!o.po, polygonOffsetFactor: o.po || 0, polygonOffsetUnits: o.po ? -2 : 0, alphaTest: o.at || 0, vertexColors: !!o.vc });
    if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bs ?? 1; } if (o.dw === false) m.depthWrite = false;
    const sss = o.sss ?? 0;
    m.onBeforeCompile = (s) => { s.uniforms.uRim = U.rim; s.uniforms.uRimI = U.rimI; s.uniforms.uMask = U.mask;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimI, uMask;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { float f = pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.); totalEmissiveRadiance += uRim*uRimI*f*(diffuseColor.rgb*.8+.12); ${sss ? `totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.42,.26)*${sss.toFixed(3)};` : ''} }`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n ${o.tr ? '' : 'gl_FragColor.a = uMask;'}`); };
    m.customProgramCacheKey = () => 'ngs' + (o.tr ? 1 : 0) + sss; return m;
  };
  /** ink line in view space, so stretched limbs keep an even line */
  const inkM = {}; NG.ink = (mesh, t = 0.012, col = 0x17101a) => {
    const k = t + '|' + col; const m = inkM[k] || (inkM[k] = (() => { const q = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide }); q.onBeforeCompile = (s) => { s.uniforms.uMask = U.mask;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n').replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix*mvPosition;
        #endif
        mvPosition = modelViewMatrix*mvPosition; vec3 nv = normalize(normalMatrix*normal); mvPosition.xyz += nv*${t.toFixed(4)}*clamp(-mvPosition.z*.22+.35,.6,2.2); gl_Position = projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMask;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = uMask;'); }; q.customProgramCacheKey = () => 'ngi' + t; return q; })());
    const o = new THREE.Mesh(mesh.geometry, m); o.castShadow = false; o.receiveShadow = false; mesh.add(o); mesh.inkMesh = o; return mesh;
  };
  /** lamp-driven glow: bright at night, sleepy by day */
  NG.glow = (hex, i = 2, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: C(hex).multiplyScalar(i), map: o.map || null, transparent: !!o.tr, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, depthWrite: o.dw ?? true, vertexColors: !!o.vc, fog: false }); if (o.add) m.blending = THREE.AdditiveBlending; if (o.day != null) NG.tick.push(() => { m.color.copy(C(hex)).multiplyScalar(lerp(o.day, i, U.lamps.value)); }); return m; };

  // ================================================================== Bake: many parts, few draw calls
  const M4 = new THREE.Matrix4(), QU = new THREE.Quaternion(), EU = new THREE.Euler();
  NG.mx = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(EU.set(r[0], r[1], r[2])), V(...(typeof s === 'number' ? [s, s, s] : s)));
  const geoC = {}; const geo = (k, f) => geoC[k] || (geoC[k] = f());
  NG.Bake = class {
    constructor(base) { this.k = {}; this.base = base || new THREE.Matrix4(); this.stack = []; }
    push(m) { this.stack.push(this.base); this.base = this.base.clone().multiply(m); return this; }
    pop() { this.base = this.stack.pop(); return this; }
    add(kind, g, hex, p, r, s) {
      const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(this.base.clone().multiply(p && p.isMatrix4 ? p : NG.mx(p, r, s)));
      const n = q.attributes.position.count, c = C(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      q.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); q.morphAttributes = {};
      (this.k[kind] = this.k[kind] || []).push(q); return this;
    }
    box(kind, hex, w, h, d, p, r, rad = 0) { return this.add(kind, rad ? geo(`rb${w}|${h}|${d}|${rad}`, () => new THREE.RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2.02, h / 2.02, d / 2.02))) : geo(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), hex, p, r); }
    cyl(kind, hex, a, b, h, p, r, seg = 14) { return this.add(kind, geo(`c${a}|${b}|${h}|${seg}`, () => new THREE.CylinderGeometry(a, b, h, seg)), hex, p, r); }
    ball(kind, hex, rad, p, s, seg = 12) { return this.add(kind, geo(`s${rad}|${seg}`, () => new THREE.SphereGeometry(rad, seg, Math.round(seg * 0.7))), hex, p, [0, 0, 0], s || [1, 1, 1]); }
    rod(kind, hex, a, b, rad = 0.02, seg = 7) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, l, 1)); return this.add(kind, geo(`r${rad}|${seg}`, () => new THREE.CylinderGeometry(rad, rad, 1, seg)), hex, m); }
    /** sagging cable */
    wire(a, b, sag = 0.5, rad = 0.012, hex = 0x15151a, n = 10) { let p = a; for (let i = 1; i <= n; i++) { const k = i / n, q = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 4 * sag * k * (1 - k), lerp(a[2], b[2], k)]; this.rod('matte', hex, p, q, rad, 5); p = q; } return this; }
    build(parent, o = {}) {
      const out = []; for (const [kind, list] of Object.entries(this.k)) { const g = THREE.mergeGeometries(list, false); list.forEach((x) => x.dispose()); const m = new THREE.Mesh(g, NG.kind(kind)); m.castShadow = o.cast !== false && kind !== 'glow' && kind !== 'glass'; m.receiveShadow = true; m.frustumCulled = o.cull !== false; parent.add(m); out.push(m); }
      this.k = {}; return out;
    }
  };
  const kinds = {}; NG.kind = (k) => kinds[k] || (kinds[k] = ({
    matte: () => NG.mat(0, { vc: 1, r: 0.88, dirt: 0.6 }), wall: () => NG.mat(0, { vc: 1, r: 0.93, dirt: 0.95 }), clean: () => NG.mat(0, { vc: 1, r: 0.6, dirt: 0.12 }), gloss: () => NG.mat(0, { vc: 1, r: 0.25, dirt: 0.15 }), metal: () => NG.mat(0, { vc: 1, r: 0.42, m: 0.85, dirt: 0.5 }), wood: () => NG.mat(0, { vc: 1, r: 0.62, dirt: 0.8 }),
    cloth: () => NG.mat(0, { vc: 1, r: 0.95, dirt: 0.3, ds: 1 }), leaf: () => NG.mat(0, { vc: 1, r: 0.8, dirt: 0.5, flat: 1 }),
    inner: () => NG.mat(0, { vc: 1, r: 0.7, dirt: 0.25, inner: 1 }),
    glow: () => NG.glow(0xffffff, 3.4, { vc: 1, day: 1.15 }), glass: () => { const m = new THREE.MeshPhysicalMaterial({ color: 0xbfd6dd, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.17, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }); return m; },
  }[k] || (() => { throw new Error('no kind ' + k); }))());

  // ================================================================== painted textures
  NG.ctex = (w, h, paint, o) => T3.ctex(w, h, paint, o);
  NG.F = (s, w = 900) => `${w} ${s}px 'Poppins ExtraBold', Poppins, 'Nirmala UI', sans-serif`;
  NG.HI = (s) => `700 ${s}px 'Nirmala UI', 'Poppins ExtraBold', sans-serif`;
  const rr = NG.rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  NG.fit = (c, s, max, size, font = NG.F) => { c.font = font(size); const w = c.measureText(s).width; if (w > max) c.font = font(size * max / w); };

  // ================================================================== sky: gradient, sun, drifting fbm clouds, stars
  const skyU = { top: { value: C(0x2f7fd6) }, hor: { value: C(0xcfe6f2) }, low: { value: C(0xb9c9c4) }, sun: { value: V(0, 1, 0) }, sunC: { value: C(0xffffff) }, cl: { value: C(0xffffff) }, cd: { value: C(0x9fb4c8) }, cov: { value: 0.5 }, t: { value: 0 }, star: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 48, 32), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,hor,low,sun,sunC,cl,cd; uniform float cov,t,star; varying vec3 d;${NOISE}
      void main(){ vec3 n = normalize(d); float h = n.y; vec3 c = mix(hor, top, pow(clamp(h,0.,1.),.52)); c = mix(c, low, smoothstep(0.,-.18,h));
        float s = max(dot(n,normalize(sun)),0.); c += sunC*(pow(s,900.)*14. + pow(s,60.)*.55 + pow(s,8.)*.22);
        if(h>.01){ vec2 p = n.xz/(h+.16)*1.25; vec3 q = vec3(p.x+t*.012, p.y, t*.006); float f = ngf(q*1.15)+.35*ngf(q*3.7); float m = smoothstep(1.02-cov*.62,1.28-cov*.45,f*1.28); float lit = clamp(.55+ (ngf(q*1.15+vec3(.18,.10,0.))-ngf(q*1.15))*-3.4,0.,1.); vec3 cc = mix(cd,cl,lit)+sunC*pow(s,10.)*.35; c = mix(c,cc,m*smoothstep(.015,.16,h)*.94); }
        if(star>.01){ vec3 g = floor(n*190.); float r = ngh(g+.5); c += vec3(.9,.95,1.)*star*step(.9966,r)*(.5+.5*sin(t*3.+r*900.))*smoothstep(.05,.35,h); }
        gl_FragColor = vec4(c,1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); NG.sky = sky;

  // ================================================================== lights: a fixed rig, so nothing ever recompiles mid-film
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xbfdfff, 0x8a7a60, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3.2; scene.add(sun, sun.target, hemi);
  const PL = NG.pl = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffc27a, 0, 9, 1.6); scene.add(l); return l; });
  const spot = NG.spot = new THREE.SpotLight(0xffe0b0, 0, 14, 0.7, 0.6, 1.2); spot.castShadow = true; spot.shadow.mapSize.set(1536, 1536); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 4; scene.add(spot, spot.target);
  NG.lampSet = (i, p, I, hex = 0xffc27a, d = 8) => { const l = PL[i]; l.position.set(...p); l.intensity = I; l.color.set(hex); l.distance = d; };
  NG.spotSet = (p, t, I, hex = 0xffe0b0, ang = 0.7) => { spot.position.set(...p); spot.target.position.set(...t); spot.intensity = I; spot.color.set(hex); spot.angle = ang; spot.target.updateMatrixWorld(); };

  const TOD = NG.TOD = {
    morning: { dir: [-0.62, 0.56, 0.5], sc: 0xffdcae, si: 3.5, hs: 0xa9cbe6, hg: 0x9a7f5c, hi: 1.05, top: 0x2d7fd0, hor: 0xe9dcc2, low: 0xb3a88e, glow: 0xffc98a, cl: 0xfff6e6, cd: 0xa6b4c8, cov: 0.5, hz: 0xd9d6c8, hd: 0.0105, ex: 0.94, lamps: 0.12, star: 0, env: 0.5, rim: 0xffdcae, ri: 0.55 },
    noon: { dir: [-0.42, 0.86, 0.42], sc: 0xfff1da, si: 3.7, hs: 0xa4cdf0, hg: 0x9c8a68, hi: 1.15, top: 0x1f74cf, hor: 0xc4e0f0, low: 0xa9b3a6, glow: 0xfff0cc, cl: 0xffffff, cd: 0x9db6d0, cov: 0.52, hz: 0xc2dbe8, hd: 0.0085, ex: 0.9, lamps: 0, star: 0, env: 0.55, rim: 0xfff0d8, ri: 0.5 },
    gold: { dir: [-0.66, 0.52, 0.58], sc: 0xffb26a, si: 4.5, hs: 0x9fb0dc, hg: 0xa06a42, hi: 0.85, top: 0x3d6cb8, hor: 0xffc27c, low: 0xb58860, glow: 0xff9a4a, cl: 0xffe0b4, cd: 0xb57f8e, cov: 0.56, hz: 0xf3b479, hd: 0.0125, ex: 0.95, lamps: 0.45, star: 0, env: 0.45, rim: 0xffb06a, ri: 0.85 },
    dusk: { dir: [-0.8, 0.16, -0.4], sc: 0xff7a52, si: 1.5, hs: 0x7d7fd0, hg: 0x5a3c50, hi: 0.95, top: 0x27306e, hor: 0xf08a6a, low: 0x5a4660, glow: 0xff7a4a, cl: 0xf0a08a, cd: 0x5a4a82, cov: 0.6, hz: 0x9a6a86, hd: 0.013, ex: 1.05, lamps: 0.9, star: 0.2, env: 0.32, rim: 0xff9a78, ri: 0.8 },
    night: { dir: [0.45, 0.72, 0.5], sc: 0x8fb0ff, si: 0.95, hs: 0x3c4f9e, hg: 0x2a2038, hi: 0.72, top: 0x060c26, hor: 0x233062, low: 0x120f22, glow: 0x9fb8ff, cl: 0x38477e, cd: 0x10162f, cov: 0.46, hz: 0x1c2650, hd: 0.012, ex: 1.16, lamps: 1, star: 1, env: 0.16, rim: 0x9fb8ff, ri: 0.8 },
  };
  const cur = {}; const numK = ['si', 'hi', 'cov', 'hd', 'ex', 'lamps', 'star', 'env', 'ri'], colK = ['sc', 'hs', 'hg', 'top', 'hor', 'low', 'glow', 'cl', 'cd', 'hz', 'rim'];
  const envs = {}; let pm;
  /** a small sky-only scene baked into reflections, once per named time of day */
  const envOf = (name) => { if (envs[name]) return envs[name]; pm = pm || new THREE.PMREMGenerator(GL()); const keep = { ...cur, dir: cur.dir }; apply(TOD[name]); const s = new THREE.Scene(); const m = sky.clone(); s.add(m); const g = new THREE.Mesh(new THREE.CircleGeometry(350, 32), new THREE.MeshBasicMaterial({ color: C(TOD[name].hg).multiplyScalar(0.55) })); g.rotation.x = -Math.PI / 2; g.position.y = -6; s.add(g); envs[name] = pm.fromScene(s, 0.02, 0.1, 500).texture; if (keep.dir) apply(keep); return envs[name]; };
  const apply = (p) => {
    numK.forEach((k) => { cur[k] = p[k]; }); colK.forEach((k) => { cur[k] = p[k].isColor ? p[k].clone() : C(p[k]); }); cur.dir = p.dir.slice();
    sun.color.copy(cur.sc); sun.intensity = cur.si; hemi.color.copy(cur.hs); hemi.groundColor.copy(cur.hg); hemi.intensity = cur.hi;
    skyU.top.value.copy(cur.top); skyU.hor.value.copy(cur.hor); skyU.low.value.copy(cur.low); skyU.sunC.value.copy(cur.glow); skyU.cl.value.copy(cur.cl); skyU.cd.value.copy(cur.cd); skyU.cov.value = cur.cov; skyU.star.value = cur.star; skyU.sun.value.set(...cur.dir);
    U.lamps.value = cur.lamps; U.rim.value.copy(cur.rim); U.rimI.value = cur.ri; scene.environmentIntensity = cur.env;
  };
  NG.tod = (a, b, k = 0) => {
    const A = TOD[a], e = envOf(k > 0.5 ? b : a); if (!b) apply(A); else { const B = TOD[b], o = {}; numK.forEach((n) => { o[n] = lerp(A[n], B[n], k); }); colK.forEach((n) => { o[n] = C(A[n]).lerp(C(B[n]), k); }); o.dir = NG.mix3(A.dir, B.dir, k); apply(o); } scene.environment = e; return cur;
  };
  NG.cur = cur;
  NG.shadow = (c, s = 12) => { const d = V(...cur.dir).normalize(); const q = sun.shadow.camera; if (q.right !== s) { q.left = -s; q.right = s; q.top = s; q.bottom = -s; q.near = 1; q.far = 120; q.updateProjectionMatrix(); } sun.target.position.set(...c); sun.position.copy(sun.target.position).addScaledVector(d, 60); sun.target.updateMatrixWorld(); };

  // ================================================================== lens and lab
  const PV = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }';
  const LIN = 'uniform float near,far; float lin(float z){ z = z*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }';
  const AO = `uniform sampler2D d; uniform vec2 r, tn; uniform float rad; varying vec2 u; ${LIN}
    vec3 P(vec2 q){ float z = lin(texture2D(d,q).x); return vec3((q*2.-1.)*tn*z,-z); } float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec3 p = P(u); if(-p.z>120.){ gl_FragColor = vec4(1.); return; } vec2 e = 1./r; vec3 a = P(u+vec2(e.x,0.))-p, b = p-P(u-vec2(e.x,0.)), c = P(u+vec2(0.,e.y))-p, f = p-P(u-vec2(0.,e.y)); vec3 n = normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(f.z)?c:f));
      float R = rad*(1.+-p.z*.05), o = 0., an = h(gl_FragCoord.xy)*6.283; for(int i=0;i<18;i++){ float k = (float(i)+.5)/18.; float t = an+float(i)*2.39996; vec2 q = u+vec2(cos(t),sin(t))*sqrt(k)*R/(tn*2.*-p.z); vec3 s = P(q)-p; float l = length(s); o += max(dot(s/l,n)-.08,0.)*smoothstep(R*1.6,R*.15,l); }
      gl_FragColor = vec4(vec3(clamp(1.-o/18.*2.5,0.,1.)),1.); }`;
  const AOB = `uniform sampler2D t,d; uniform vec2 s; varying vec2 u; ${LIN} void main(){ float z = lin(texture2D(d,u).x), w = 0., c = 0.; for(int i=-4;i<=4;i++){ vec2 q = u+s*float(i); float g = exp(-float(i*i)/10.)*exp(-abs(lin(texture2D(d,q).x)-z)*6./(1.+z*.15)); c += texture2D(t,q).r*g; w += g; } gl_FragColor = vec4(vec3(c/w),1.); }`;
  const MIX = `uniform sampler2D t,d,ao; uniform vec3 hz,glow,sd,cp; uniform float hd,aoI; uniform mat4 iv; varying vec2 u; ${LIN}
    void main(){ vec4 c = texture2D(t,u); float dz = texture2D(d,u).x, z = lin(dz); float a = texture2D(ao,u).r; c.rgb *= mix(vec3(1.),mix(vec3(.16,.12,.20),vec3(1.),a),aoI);
      if(dz<.99999){ vec4 w = iv*vec4(u*2.-1.,dz*2.-1.,1.); w /= w.w; vec3 v = normalize(w.xyz-cp); float l = length(w.xyz-cp); float y = max(w.y,0.); float f = 1.-exp(-max(l-5.,0.)*hd*(.35+.9*exp(-y*.09))); float s = pow(max(dot(v,normalize(sd)),0.),6.); c.rgb = mix(c.rgb, hz*.85+glow*s*.8, clamp(f,0.,.93)); }
      gl_FragColor = c; }`;
  const DOF = `uniform sampler2D t,d; uniform vec2 r; uniform float focus,ap,mx; varying vec2 u; ${LIN}
    float L(vec2 q){ return lin(texture2D(d,q).x); } float coc(float z){ return clamp(abs(z-focus)/z*ap,0.,1.)*mx; }
    void main(){ float cz = L(u), cc = coc(cz); vec4 c0 = texture2D(t,u); vec3 c = c0.rgb; float tot = 1., rad = .7;
      for(int i=0;i<96;i++){ if(rad>mx) break; float a = float(i)*2.39996; vec2 q = u+vec2(cos(a),sin(a))*rad/r; vec3 s = min(texture2D(t,q).rgb,vec3(12.)); float sz = L(q), sc = coc(sz); if(sz>cz) sc = min(sc,cc*2.); float m = smoothstep(rad-.6,rad+.6,sc); c += mix(c/tot,s,m); tot += 1.; rad += 3./max(rad,.7); }
      gl_FragColor = vec4(c/tot,c0.a); }`;
  const MB = `uniform sampler2D t,d; uniform mat4 iv,pv; uniform float amt,focus,keep; varying vec2 u; ${LIN}
    void main(){ vec4 c0 = texture2D(t,u); float dz = texture2D(d,u).x; vec4 w = iv*vec4(u*2.-1.,dz*2.-1.,1.); w /= w.w; vec4 p = pv*w; vec2 q = p.xy/p.w*.5+.5; vec2 v = (u-q)*amt*c0.a; v *= mix(keep,1.,smoothstep(.08,.4,abs(lin(dz)-focus)/focus)); float l = length(v); if(l>.16) v *= .16/l; if(l<.0007){ gl_FragColor = c0; return; }
      vec3 c = vec3(0.); float n = 0.; float j = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<18;i++){ vec2 s = u+v*((float(i)+j)/18.-.5); vec4 k = texture2D(t,s); float g = mix(.04,1.,k.a); c += k.rgb*g; n += g; } gl_FragColor = vec4(c/n,c0.a); }`;
  const BLUR = 'uniform sampler2D t; uniform vec2 s; uniform float th; varying vec2 u; void main(){ vec3 c = vec3(0.); float w = 0.; for(int i=-7;i<=7;i++){ float g = exp(-float(i*i)/18.); vec3 p = texture2D(t,u+s*float(i)).rgb; if(th>0.) p = max(p-th,0.)*min(1.,6./(1.+max(p.r,max(p.g,p.b)))); c += p*g; w += g; } gl_FragColor = vec4(c/w,1.); }';
  const FIN = `uniform sampler2D t,b,b2; uniform float time,bloom,vig,grain,flash,ca,sat,con,fade,rb; uniform vec3 sh,hi,tint; uniform vec2 rc; varying vec2 u;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*13.7)*43758.5453); }
    void main(){ vec2 o = (u-.5)*ca*dot(u-.5,u-.5)*4.; vec4 c; if(rb>0.){ c = vec4(0.); for(int i=0;i<16;i++){ float k = float(i)/15.; c += texture2D(t,mix(u,rc,k*rb)); } c /= 16.; } else c = vec4(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b,1.);
      c.rgb += (texture2D(b,u).rgb*.55+texture2D(b2,u).rgb*.75)*bloom; c.rgb *= tint; gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q = gl_FragColor.rgb; float l = dot(q,vec3(.299,.587,.114)); q += sh*(1.-smoothstep(0.,.5,l)) + hi*smoothstep(.45,1.,l); q = mix(vec3(l),q,sat); q = mix(q,q*q*(3.-2.*q),con);
      q *= 1.-vig*smoothstep(.34,.98,length((u-.5)*vec2(1.,1.2))); q += (h(gl_FragCoord.xy)-.5)*grain; q = mix(q,vec3(1.,.96,.88),clamp(flash,0.,1.)); q *= 1.-fade; gl_FragColor = vec4(q,1.); }`;
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qd.frustumCulled = false; qs.add(qd);
  const sm = (f, u) => new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: f, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(u.map((k) => [k, { value: 0 }])) });
  const rt = (w, h, o = {}) => { const q = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: o.ms || 0 }); if (o.depth) q.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return q; };
  let P; const lab = () => P || (P = { A: rt(W, H, { ms: 4, depth: 1 }), ao: [rt(W >> 1, H >> 1), rt(W >> 1, H >> 1)], S: [rt(W, H), rt(W, H)], B: [rt(W >> 2, H >> 2), rt(W >> 2, H >> 2), rt(W >> 4, H >> 4), rt(W >> 4, H >> 4)],
    mao: sm(AO, ['d', 'r', 'tn', 'rad', 'near', 'far']), maob: sm(AOB, ['t', 'd', 's', 'near', 'far']), mix: sm(MIX, ['t', 'd', 'ao', 'hz', 'glow', 'sd', 'cp', 'hd', 'aoI', 'iv', 'near', 'far']), dof: sm(DOF, ['t', 'd', 'r', 'focus', 'ap', 'mx', 'near', 'far']), mb: sm(MB, ['t', 'd', 'iv', 'pv', 'amt', 'focus', 'keep', 'near', 'far']), bl: sm(BLUR, ['t', 's', 'th']), fin: sm(FIN, ['t', 'b', 'b2', 'time', 'bloom', 'vig', 'grain', 'flash', 'ca', 'sat', 'con', 'fade', 'rb', 'sh', 'hi', 'tint', 'rc']) });
  const pass = (m, u, dst) => { const r = GL(); for (const k in u) m.uniforms[k].value = u[k]; qd.material = m; r.setRenderTarget(dst); r.render(qs, qc); };
  const V2 = (a, b) => new THREE.Vector2(a, b), shV = V(-0.004, 0.004, 0.022), hiV = V(0.022, 0.008, -0.018), prev = new THREE.Matrix4(), inv = new THREE.Matrix4(), WHITE = V(1, 1, 1);
  /** q: focus, ap (aperture), mx (max blur px), prevCam (matrix), exposure, bloom, flash, fade, sat, con, vig, ao, rb (radial blur), rc */
  NG.render = (t, q = {}) => {
    const r = GL(), p = lab(); skyU.t.value = t + 40; U.time.value = t; NG.tick.forEach((f) => f(t)); sky.position.copy(cam.position);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = (q.exposure ?? 1) * cur.ex; r.autoClear = true; r.setClearColor(0x05060c, 1);
    scene.updateMatrixWorld(); cam.updateMatrixWorld(); r.setRenderTarget(p.A); r.clear(); r.render(scene, cam);
    const D = p.A.depthTexture, nf = { near: cam.near, far: cam.far }, tn = V2(Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360)), aw = W >> 1, ah = H >> 1;
    inv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
    pass(p.mao, { d: D, r: V2(aw, ah), tn, rad: q.aoR ?? 0.34, ...nf }, p.ao[0]); pass(p.maob, { t: p.ao[0].texture, d: D, s: V2(1 / aw, 0), ...nf }, p.ao[1]); pass(p.maob, { t: p.ao[1].texture, d: D, s: V2(0, 1 / ah), ...nf }, p.ao[0]);
    pass(p.mix, { t: p.A.texture, d: D, ao: p.ao[0].texture, hz: V(cur.hz.r, cur.hz.g, cur.hz.b), glow: V(cur.glow.r, cur.glow.g, cur.glow.b), sd: V(...cur.dir), cp: cam.position, hd: q.haze ?? cur.hd, aoI: q.ao ?? 0.95, iv: inv, ...nf }, p.S[0]);
    let a = 0; if ((q.ap ?? 0.6) > 0) { pass(p.dof, { t: p.S[0].texture, d: D, r: V2(W, H), focus: q.focus ?? 6, ap: q.ap ?? 0.6, mx: q.mx ?? 18, ...nf }, p.S[1]); a = 1; }
    if (q.prevPV) { pass(p.mb, { t: p.S[a].texture, d: D, iv: inv, pv: q.prevPV, amt: q.shutter ?? 1, focus: q.focus ?? 6, keep: q.keep ?? 0.22, ...nf }, p.S[1 - a]); a = 1 - a; }
    const bl = (src, dst, x, y, th) => pass(p.bl, { t: src.texture, s: V2(x / dst.width, y / dst.height), th }, dst); bl(p.S[a], p.B[0], 1, 0, q.th ?? 1.5); bl(p.B[0], p.B[1], 0, 1, 0); bl(p.B[1], p.B[2], 1.4, 0, 0); bl(p.B[2], p.B[3], 0, 1.4, 0);
    pass(p.fin, { t: p.S[a].texture, b: p.B[1].texture, b2: p.B[3].texture, time: Math.floor(t * 24) % 97, bloom: q.bloom ?? 0.55, vig: q.vig ?? 0.34, grain: 0.028, flash: q.flash || 0, ca: q.ca ?? 0.0014, sat: q.sat ?? 1.16, con: q.con ?? 0.24, fade: q.fade || 0, rb: q.rb || 0, rc: V2(...(q.rc || [0.5, 0.5])), sh: shV, hi: hiV, tint: q.tint ? V(...q.tint) : WHITE }, null);
    return r.domElement;
  };
  NG.project = (p) => { const q = V(...p).project(cam); return [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H, q.z]; };

  // ================================================================== camera
  /** operator noise: breathing and weight, never jitter */
  NG.hand = (t, a = 0.012, s = 0) => [NG.n1(t, 0.9, s) * a, NG.n1(t, 1.1, s + 3) * a, NG.n1(t, 0.7, s + 7) * a * 0.35];
  /** keys: [{t, p, l, fov, roll, ease}] p/l may be functions of time (tracking shots) */
  NG.keys = (ks, t, o = {}) => {
    let i = 0; while (i < ks.length - 1 && t >= ks[i + 1].t) i++; const a = ks[i], b = ks[i + 1] || a, k = a === b ? 0 : E(b.ease || 'sine.inOut')(clamp((t - a.t) / (b.t - a.t))); const g = (v) => (typeof v === 'function' ? v(t) : v);
    const p = NG.mix3(g(a.p), g(b.p), k), l = NG.mix3(g(a.l), g(b.l), k), f = lerp(a.fov ?? 34, b.fov ?? a.fov ?? 34, k), ro = lerp(a.roll || 0, b.roll || 0, k), h = o.hand === 0 ? [0, 0, 0] : NG.hand(t, o.hand ?? 0.012, o.seed || 0); let sx = 0, sy = 0, sr = 0;
    (o.hits || []).forEach(([t0, amp, dur]) => { const s = T3.shake(t, t0, amp, dur || 0.4); sx += s[0]; sy += s[1]; sr += s[2]; });
    cam.fov = f; cam.updateProjectionMatrix(); cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...l); cam.rotateZ(ro + h[2] + sr * 0.2); cam.translateX(h[0] + sx); cam.translateY(h[1] + sy); cam.updateMatrixWorld(); return l;
  };
  NG.pvNow = () => new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
  NG.dist = (p) => cam.position.distanceTo(V(...p));

  // ================================================================== particles and light toys (instanced, seeded)
  const tmpO = new THREE.Object3D();
  /** pool of n instances; set(i, pos, scale, rot, color) then done() */
  NG.pool = (geoM, mat, n, o = {}) => { const m = new THREE.InstancedMesh(geoM, mat, n); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; scene.add(m); m.count = 0; let i = 0; const c = C(0xffffff);
    return { m, begin() { i = 0; }, put(p, s = 1, r, col) { if (i >= n) return; tmpO.position.set(...p); if (typeof s === 'number') tmpO.scale.setScalar(s); else tmpO.scale.set(...s); if (r && r.isQuaternion) tmpO.quaternion.copy(r); else tmpO.rotation.set(...(r || [0, 0, 0])); tmpO.updateMatrix(); m.setMatrixAt(i, tmpO.matrix); if (col != null) m.setColorAt(i, col.isColor ? col : c.set(col)); i++; }, end() { m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }; };
  /** soft round sprite texture */
  let soft; NG.soft = () => soft || (soft = NG.ctex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }).tex);
  /** camera-facing puffs: dust, smoke, sparks glow */
  NG.puffs = (n, hex, o = {}) => { const mat = new THREE.MeshBasicMaterial({ map: NG.soft(), color: C(hex).multiplyScalar(o.i ?? 1), transparent: true, depthWrite: false, opacity: o.op ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }); const p = NG.pool(new THREE.PlaneGeometry(1, 1), mat, n); p.m.renderOrder = 5; const put = p.put; p.put = (q, s, spin = 0, col) => { const k = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), spin)); put(q, s, k, col); }; return p; };

  // ================================================================== captions: two or three words at a time, inked, the key word in colour
  NG.caps = (words, o = {}) => {
    const keyW = new Set(o.keys || []), max = o.max || 17, G = []; let g = null;
    words.forEach((w, i) => { const clean = w.w.replace(/[",]|\.\.\.$/g, '').replace(/\.$/, ''); const brk = g && (g.txt.length + clean.length + 1 > max || g.words.length >= 3 || /[.?!…]["”]?$/.test(g.last) || /,$/.test(g.last) || w.s - g.e > 0.42); if (!g || brk) { g = { s: w.s, e: w.e, words: [], txt: '', last: '' }; G.push(g); } g.words.push({ t: clean, s: w.s, key: keyW.has(i) || keyW.has(clean.toLowerCase()) }); g.txt += (g.txt ? ' ' : '') + clean; g.e = w.e; g.last = w.w; });
    G.forEach((q, i) => { q.out = Math.min(q.e + 0.3, G[i + 1] ? G[i + 1].s - 0.02 : q.e + 0.5); });
    return (c, t, y = 1330, size = 84, off) => { if (off) return; const q = G.find((x) => t >= x.s - 0.03 && t < x.out); if (!q) return; const k = NG.spring(t, q.s - 0.05, 2.6, 13), s = 0.72 + 0.28 * k; c.save(); c.translate(W / 2, y); c.font = NG.F(size); c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const sp = size * 0.27, ws = q.words.map((w) => c.measureText(w.t).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), fit = Math.min(1, 960 / tot); c.scale(s * fit, s * fit); let x = -tot / 2;
      q.words.forEach((w, i) => { const on = t >= w.s - 0.04, kk = NG.spring(t, w.s - 0.05, 3, 12); c.save(); c.translate(x + ws[i] / 2, (1 - kk) * 16 * (on ? 1 : 0)); c.scale(on ? 0.9 + 0.1 * kk : 1, on ? 0.9 + 0.1 * kk : 1); c.globalAlpha = on ? 1 : 0.42; c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.lineWidth = size * 0.2; c.strokeStyle = '#120c14'; c.strokeText(w.t, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = w.key ? '#ffd02e' : '#ffffff'; c.fillText(w.t, 0, 0); c.restore(); x += ws[i] + sp; }); c.restore(); };
  };
})();
