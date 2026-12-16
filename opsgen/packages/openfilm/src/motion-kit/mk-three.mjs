// OpsGen motion kit — real 3D with Three.js (ES module). Seek-safe: everything is posed from HyperFrames time
// (the `hf-seek` event / window.__hfThreeTime), never from requestAnimationFrame.
//
//   index.html <head> needs the import map (one Three.js instance for core + addons):
//   <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.181.2/build/three.module.js",
//     "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/"}}</script>
//   <canvas id="gl" width="1080" height="1920"></canvas>
//   <script type="module">
//     import { studio, text3D, cloner, blob, shaderBg, turntable, explode, splineCamera, ease } from './assets/js/mk-three.mjs';
//     const S = await studio('#gl', { bg: null, dof: { focus: 9, aperture: 0.002 } });
//     const title = await text3D(S, 'APP', { size: 2.4, depth: 0.7, color: 0xff5a1f });
//     S.onFrame((t) => { title.rotation.y = Math.sin(t) * 0.4; });
//     S.start();   // renders now and on every hf-seek
//   </script>
//   Root composition needs data-duration (the three adapter does not infer it).
//
// What it gives: studio lighting (key/fill/rim + hemisphere + soft shadow), PBR materials, extruded 3D text,
// cloner + effector (InstancedMesh grid/radial with a travelling falloff wave), exploded views, product
// turntables, vertex-animated noise blobs (displacement), animated shader backgrounds, camera along a spline,
// material animation, optional depth of field (BokehPass).
import * as THREE from 'three';
export { THREE };
const ADD = 'three/addons/', FONTS = 'https://cdn.jsdelivr.net/npm/three@0.181.2/examples/fonts/';

export const ease = {
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  out: (p) => 1 - Math.pow(1 - p, 3),
  backOut: (p) => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
  spring: (p, z = 0.35, f = 3) => (p >= 1 ? 1 : 1 - Math.exp(-z * f * 6.28 * p) * Math.cos(f * 6.28 * Math.sqrt(1 - z * z) * p)),
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** local progress of a window [t0, t0+d] */
export const win = (t, t0, d) => clamp01((t - t0) / d);

export async function studio(canvas, { width = 1080, height = 1920, fov = 35, bg = null, exposure = 1.1, shadows = true, dof = null, camPos = [0, 0, 14] } = {}) {
  const cv = typeof canvas === 'string' ? document.querySelector(canvas) : canvas;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: bg == null, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false); renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); if (bg != null) scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 200); camera.position.set(...camPos);
  // studio light rig
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(6, 9, 8); key.castShadow = shadows; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12; scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.9); fill.position.set(-8, 2, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe0c0, 2.0); rim.position.set(0, 6, -10); scene.add(rim);
  let composer = null, bokeh = null;
  if (dof) {
    const [{ EffectComposer }, { RenderPass }, { BokehPass }, { OutputPass }] = await Promise.all([import(ADD + 'postprocessing/EffectComposer.js'), import(ADD + 'postprocessing/RenderPass.js'), import(ADD + 'postprocessing/BokehPass.js'), import(ADD + 'postprocessing/OutputPass.js')]);
    composer = new EffectComposer(renderer); composer.setSize(width, height); composer.addPass(new RenderPass(scene, camera));
    bokeh = new BokehPass(scene, camera, { focus: dof.focus ?? 10, aperture: dof.aperture ?? 0.002, maxblur: dof.maxblur ?? 0.01 }); composer.addPass(bokeh); composer.addPass(new OutputPass());
  }
  const frames = [];
  const S = {
    THREE, scene, camera, renderer, lights: { key, fill, rim }, bokeh,
    onFrame(fn) { frames.push(fn); return S; },
    render(t) { frames.forEach((f) => f(t)); if (composer) composer.render(); else renderer.render(scene, camera); },
    start() { window.addEventListener('hf-seek', (e) => S.render(e.detail.time)); S.render(window.__hfThreeTime || 0); return S; },
    /** a shadow-catching floor */
    floor(y = -3, color = 0x000000, opacity = 0.25) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color, opacity })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; },
    mat(color, { metal = 0.1, rough = 0.35, emissive = 0x000000, clearcoat = 0.6 } = {}) { return new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, emissive, clearcoat, clearcoatRoughness: 0.2 }); },
  };
  return S;
}

/** extruded, bevelled 3D text (Helvetiker bold); returns a centred mesh added to the scene */
export async function text3D(S, text, { size = 2, depth = 0.6, bevel = 0.06, color = 0xffffff, font = 'helvetiker_bold', material = null } = {}) {
  const [{ FontLoader }, { TextGeometry }] = await Promise.all([import(ADD + 'loaders/FontLoader.js'), import(ADD + 'geometries/TextGeometry.js')]);
  const f = await new FontLoader().loadAsync(FONTS + `${font}.typeface.json`);
  const g = new TextGeometry(text, { font: f, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 4 });
  g.computeBoundingBox(); g.center();
  const m = new THREE.Mesh(g, material || S.mat(color)); m.castShadow = true; S.scene.add(m); return m;
}

/** cloner + effector: InstancedMesh on a grid (or radial); effect(t, i, x, y) → {s, y, rot} per instance */
export function cloner(S, { geo = new THREE.BoxGeometry(0.8, 0.8, 0.8), color = 0x2a4bff, cols = 9, rows = 9, gap = 1.05, radial = 0, effect = null } = {}) {
  const n = radial || cols * rows, mesh = new THREE.InstancedMesh(geo, S.mat(color), n); mesh.castShadow = true; S.scene.add(mesh);
  const pos = []; for (let i = 0; i < n; i++) { if (radial) { const a = (i / n) * Math.PI * 2; pos.push([Math.cos(a) * gap * 4, 0, Math.sin(a) * gap * 4]); } else pos.push([(i % cols - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap]); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
  const fx = effect || ((t, i, x, z) => { const d = Math.hypot(x, z), w = Math.sin(d * 0.9 - t * 4) * 0.5 + 0.5; return { s: 0.3 + w * 0.8, y: w * 1.4, rot: w * 1.2 }; });
  S.onFrame((t) => { pos.forEach(([x, y, z], i) => { const r = fx(t, i, x, z); E.set(r.rot || 0, r.rot || 0, 0); Q.setFromEuler(E); V.set(x, y + (r.y || 0), z); SC.setScalar(r.s ?? 1); M.compose(V, Q, SC); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; });
  return mesh;
}

/** vertex-animated noise blob (displacement): a sphere breathing with 3D sine noise */
export function blob(S, { r = 2.4, detail = 64, color = 0xff5a1f, amp = 0.35, freq = 1.4, speed = 1.2 } = {}) {
  const g = new THREE.SphereGeometry(r, detail, detail), base = g.attributes.position.array.slice(), m = new THREE.Mesh(g, S.mat(color, { rough: 0.25, clearcoat: 1 })); m.castShadow = true; S.scene.add(m);
  S.onFrame((t) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = base[i], y = base[i + 1], z = base[i + 2]; const n = Math.sin(x * freq + t * speed) * Math.sin(y * freq * 1.3 + t * speed * 0.8) * Math.sin(z * freq * 0.9 + t * speed * 1.1); const k = 1 + n * amp / r; p[i] = x * k; p[i + 1] = y * k; p[i + 2] = z * k; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); });
  return m;
}

/** animated shader background (full-frame plane behind everything): flowing gradient noise in two colours */
export function shaderBg(S, { a = 0x0b1533, b = 0x2a4bff, c = 0xff5a1f, z = -30 } = {}) {
  const mat = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, A: { value: new THREE.Color(a) }, B: { value: new THREE.Color(b) }, C: { value: new THREE.Color(c) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 A,B,C; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a*n(p); p *= 2.0; a *= 0.5; } return v; }
      void main(){ vec2 p = vUv*3.0; float q = fbm(p + vec2(t*0.15, -t*0.1)); float r = fbm(p + q*2.0 + vec2(-t*0.12, t*0.08)); vec3 col = mix(A, B, smoothstep(0.2,0.8,r)); col = mix(col, C, smoothstep(0.62,0.95,q*r*1.6)); gl_FragColor = vec4(col,1.0); }` });
  const camDist = S.camera.position.z - z, hgt = 2 * Math.tan((S.camera.fov * Math.PI) / 360) * camDist, plane = new THREE.Mesh(new THREE.PlaneGeometry(hgt * S.camera.aspect * 1.8, hgt * 1.4), mat);
  plane.position.z = z; S.scene.add(plane); S.onFrame((t) => { mat.uniforms.t.value = t; }); return plane;
}

/** product turntable: rotate an object, sweep the key light around it */
export function turntable(S, obj, { speed = 0.6, tilt = 0.12, lightOrbit = true } = {}) {
  S.onFrame((t) => { obj.rotation.y = t * speed; obj.rotation.x = Math.sin(t * 0.7) * tilt; if (lightOrbit) S.lights.key.position.set(Math.cos(t * 0.5) * 9, 9, Math.sin(t * 0.5) * 9); });
}

/** exploded view: parts move along their vectors in [t0, t0+d] and back after hold */
export function explode(S, parts, vectors, { t0 = 1, d = 1, hold = 1.2 } = {}) {
  const home = parts.map((p) => p.position.clone());
  S.onFrame((t) => { const k = ease.inOut(win(t, t0, d)) - ease.inOut(win(t, t0 + d + hold, d)); parts.forEach((p, i) => { const v = vectors[i]; p.position.set(home[i].x + v[0] * k, home[i].y + v[1] * k, home[i].z + v[2] * k); }); });
}

/** camera rides a Catmull-Rom spline through points, looking at a target (fly-through, crane, arc) */
export function splineCamera(S, points, { t0 = 0, d = 4, look = [0, 0, 0], easeFn = ease.inOut } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), L = new THREE.Vector3(...look);
  S.onFrame((t) => { curve.getPointAt(easeFn(win(t, t0, d)), S.camera.position); S.camera.lookAt(L); });
  return curve;
}

/** material animation: colour / emissive / metalness keyed over [t0, t0+d] */
export function animateMaterial(S, mat, { t0 = 0, d = 1, from = {}, to = {} } = {}) {
  const cA = from.color != null ? new THREE.Color(from.color) : null, cB = to.color != null ? new THREE.Color(to.color) : null, tmp = new THREE.Color();
  S.onFrame((t) => { const k = ease.inOut(win(t, t0, d)); if (cA && cB) mat.color.copy(tmp.copy(cA).lerp(cB, k)); ['metalness', 'roughness', 'emissiveIntensity'].forEach((p) => { if (from[p] != null) mat[p] = from[p] + (to[p] - from[p]) * k; }); });
}
