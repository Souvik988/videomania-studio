// SU — Shotlin Universe engine: one 3D world, one stickman cast, real light, real lens. Needs three.bundle.js, motion-kit.js, g3-core.js.
//   SU.stage(canvas,{fov}) → {scene,cam,render(lt,{focus,ap,exposure,bloom,flash})}   depth of field + bloom + split-tone grade
//   SU.person(o) → {g,torso,head,face(p),hand(side,[x,y,z],o),foot(),lean,set}        every pose is a pure function of its inputs
//   SU.ease / SU.blink(lt,seed) / SU.wob(lt,f,seed)                                    acting helpers
(function () {
  const { clamp, lerp, R, E } = GF, V = (x, y, z) => new THREE.Vector3(x, y, z), INK = 0x15101a;

  // ------------------------------------------------------------------ lens: gather blur by circle of confusion, then bloom, then grade
  const PV = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }';
  const DOF = `uniform sampler2D t,d; uniform vec2 r; uniform float near,far,focus,ap,mx; varying vec2 u;
    float lin(vec2 q){ float z = texture2D(d,q).x*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
    float coc(float z){ return clamp(abs(z-focus)/z*ap,0.,1.)*mx; }
    void main(){ float cz = lin(u), cc = coc(cz); vec3 c = texture2D(t,u).rgb; float tot = 1., rad = .7;
      for(int i=0;i<110;i++){ if(rad>mx) break; float a = float(i)*2.39996; vec2 q = u + vec2(cos(a),sin(a))*rad/r; vec3 s = min(texture2D(t,q).rgb, vec3(14.)); float sz = lin(q), sc = coc(sz); if(sz>cz) sc = min(sc,cc*2.); float m = smoothstep(rad-.6,rad+.6,sc); c += mix(c/tot,s,m); tot += 1.; rad += .95/ max(rad,.7) * 3.1; }
      gl_FragColor = vec4(c/tot,1.); }`;
  const BLUR = 'uniform sampler2D t; uniform vec2 s; uniform float th; varying vec2 u; void main(){ vec3 c = vec3(0.); float w = 0.; for(int i=-7;i<=7;i++){ float g = exp(-float(i*i)/18.); vec3 p = texture2D(t,u+s*float(i)).rgb; if(th>0.) p = max(p-th,0.)*min(1.,6./(1.+max(p.r,max(p.g,p.b)))); c += p*g; w += g; } gl_FragColor = vec4(c/w,1.); }';
  const FIN = `uniform sampler2D t,b,b2; uniform float time,bloom,vig,grain,flash,ca; uniform vec3 sh,hi; varying vec2 u;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*13.7)*43758.5453); }
    void main(){ vec2 o = (u-.5)*ca*dot(u-.5,u-.5)*4.; vec4 c = vec4(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b,1.); c.rgb += (texture2D(b,u).rgb*.6+texture2D(b2,u).rgb*.8)*bloom; gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 q = gl_FragColor.rgb; float l = dot(q,vec3(.299,.587,.114)); q += sh*(1.-smoothstep(0.,.45,l)) + hi*smoothstep(.45,1.,l); q = mix(vec3(l),q,1.12); q = mix(q,q*q*(3.-2.*q),.28);
      q *= 1.-vig*smoothstep(.32,.95,length((u-.5)*vec2(1.,1.2))); q += (h(gl_FragCoord.xy)-.5)*grain; gl_FragColor = vec4(mix(q,vec3(1.,.93,.8),flash),1.); }`;
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qd.frustumCulled = false; qs.add(qd);
  const sm = (f, u) => new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: f, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(u.map((k) => [k, { value: 0 }])) });
  const rt = (w, h, o = {}) => { const q = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: o.ms || 0 }); if (o.depth) q.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return q; };
  const stage = (cv, o = {}) => {
    const W = cv.width, H = cv.height, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov || 34, W / H, 0.12, 60), c2 = cv.getContext('2d');
    const A = rt(W, H, { ms: 4, depth: 1 }), D = rt(W, H), bw = W >> 2, bh = H >> 2, B = [rt(bw, bh), rt(bw, bh), rt(bw >> 2, bh >> 2), rt(bw >> 2, bh >> 2)];
    const md = sm(DOF, ['t', 'd', 'r', 'near', 'far', 'focus', 'ap', 'mx']), mb = sm(BLUR, ['t', 's', 'th']), mf = sm(FIN, ['t', 'b', 'b2', 'time', 'bloom', 'vig', 'grain', 'flash', 'ca', 'sh', 'hi']);
    const go = (m, dst) => { const r = T3.renderer(); qd.material = m; r.setRenderTarget(dst); r.render(qs, qc); };
    const blur = (src, dst, x, y, th = 0) => { mb.uniforms.t.value = src.texture; mb.uniforms.s.value = new THREE.Vector2(x / dst.width, y / dst.height); mb.uniforms.th.value = th; go(mb, dst); };
    return { scene, cam, W, H, c2, render(lt, q = {}) {
      const r = T3.renderer(); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = q.exposure ?? 1; r.autoClear = true; r.setClearColor(0x05060c, 1);
      r.setRenderTarget(A); r.clear(); r.render(scene, cam);
      let U = md.uniforms; U.t.value = A.texture; U.d.value = A.depthTexture; U.r.value = new THREE.Vector2(W, H); U.near.value = cam.near; U.far.value = cam.far; U.focus.value = q.focus ?? 6; U.ap.value = q.ap ?? 1; U.mx.value = q.mx ?? 30; go(md, D);
      blur(D, B[0], 1, 0, q.th ?? 1.7); blur(B[0], B[1], 0, 1); blur(B[1], B[2], 1.4, 0); blur(B[2], B[3], 0, 1.4);
      U = mf.uniforms; U.t.value = D.texture; U.b.value = B[1].texture; U.b2.value = B[3].texture; U.time.value = Math.floor(lt * 24) % 97; U.bloom.value = q.bloom ?? 0.6; U.vig.value = q.vig ?? 0.42; U.grain.value = 0.035; U.flash.value = q.flash || 0; U.ca.value = q.ca ?? 0.0016; U.sh.value = V(-0.012, 0.0, 0.03); U.hi.value = V(0.025, 0.008, -0.02);
      go(mf, null); c2.drawImage(r.domElement, 0, 0, W, H, 0, 0, W, H);
    }, project(v) { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H]; } };
  };

  // ------------------------------------------------------------------ acting helpers
  const blink = (lt, seed = 1) => { const r = R(seed); let t = 0.5 + r() * 1.2; while (t < lt + 0.3) { const d = (lt - t) / 0.16; if (d > 0 && d < 1) return 1 - Math.sin(d * Math.PI); t += 1.3 + r() * 1.7; } return 1; };
  const wob = (lt, f, s = 0) => Math.sin(lt * f + s) * 0.6 + Math.sin(lt * f * 1.73 + s * 2.1) * 0.4;

  // ------------------------------------------------------------------ the face: drawn each frame, wrapped on the front of the skull
  const paintFace = (c, S, o, p) => {
    c.save(); c.scale(S / 512, S / 512); c.lineCap = c.lineJoin = 'round'; const ink = '#17101a';
    if (p.blush) [[104, 318], [408, 318]].forEach(([x, y]) => { const g = c.createRadialGradient(x, y, 0, x, y, 62); g.addColorStop(0, `rgba(214,72,52,${0.5 * p.blush})`); g.addColorStop(1, 'rgba(214,72,52,0)'); c.fillStyle = g; c.fillRect(x - 64, y - 64, 128, 128); });
    if (o.old) { c.strokeStyle = 'rgba(92,44,28,.55)'; c.lineWidth = 5; [[70, 276, 92, 296], [62, 292, 82, 316], [442, 276, 420, 296], [450, 292, 430, 316], [170, 322, 156, 366], [342, 322, 356, 366]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 4, (b + e) / 2 - 4, d, e); c.stroke(); }); c.beginPath(); c.moveTo(190, 96); c.quadraticCurveTo(256, 84, 322, 96); c.stroke(); }
    if (o.bindi) { c.fillStyle = '#b3121d'; c.beginPath(); c.arc(256, 128, 14, 0, 7); c.fill(); }
    [-1, 1].forEach((s) => {
      const x = 256 + s * 88, y = 226, op = clamp(p.open ?? 1, 0.03, 1.35), rx = 50, ry = 58 * op; c.save();
      c.beginPath(); c.ellipse(x, y + (1 - op) * 14, rx, ry, 0, 0, 7); c.fillStyle = '#fffaf2'; c.fill(); c.clip();
      const px = x + (p.px || 0) * 26, py = y + (p.py || 0) * 30, pr = 23 * (p.pupil || 1); c.fillStyle = o.iris || '#3a1f12'; c.beginPath(); c.arc(px, py, pr + 5, 0, 7); c.fill(); c.fillStyle = '#0b070a'; c.beginPath(); c.arc(px, py, pr - 3, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px - 8, py - 10, 8, 0, 7); c.fill(); c.beginPath(); c.arc(px + 9, py + 8, 3.6, 0, 7); c.fill();
      c.fillStyle = 'rgba(60,20,30,.20)'; c.fillRect(x - 60, y - 70, 120, 34 + 12 * (1 - op));
      if (p.well) { c.fillStyle = `rgba(214,240,255,${0.85 * Math.min(1, p.well)})`; c.beginPath(); c.ellipse(x, y + ry + 4, 44, 16 * p.well, 0, 0, 7); c.fill(); }
      c.restore(); c.strokeStyle = ink; c.lineWidth = 11; c.beginPath(); c.ellipse(x, y + (1 - op) * 14, rx, ry, 0, 0, 7); c.stroke(); c.lineWidth = 16; c.beginPath(); c.ellipse(x, y + (1 - op) * 14, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      const by = 138 - (p.bUp || 0) * 26, bi = (p.bIn || 0) * 30; c.strokeStyle = o.brow || ink; c.lineWidth = o.browW || 18; c.beginPath(); c.moveTo(x - s * 46, by + bi * 0.9 + 4); c.quadraticCurveTo(x, by - 14, x + s * 50, by - bi * 0.55 + 6); c.stroke();
    });
    c.strokeStyle = 'rgba(70,28,18,.75)'; c.lineWidth = 9; c.beginPath(); c.moveTo(258, 262); c.quadraticCurveTo(284, 300, 252, 306); c.stroke();
    const m = p.mouth || {}, cu = m.curve || 0, w = 62 * (m.w ?? 1), oh = (m.open || 0) * 60, mx = 256 + (m.x || 0) * 10, my = 366, q = m.q || 0; c.strokeStyle = ink; c.lineWidth = 11;
    if (oh > 4) { const lip = new Path2D(); lip.moveTo(mx - w, my - cu * 22); lip.quadraticCurveTo(mx, my - 12 + cu * 16, mx + w, my - cu * 22); lip.bezierCurveTo(mx + w * 0.95, my + oh * 1.2, mx - w * 0.95, my + oh * 1.2, mx - w, my - cu * 22); lip.closePath(); c.fillStyle = '#4b0d18'; c.fill(lip); c.save(); c.clip(lip); c.fillStyle = '#e06a72'; c.beginPath(); c.ellipse(mx, my + oh * 0.95, w * 0.6, oh * 0.4, 0, 0, 7); c.fill(); c.fillStyle = '#fff6e8'; c.fillRect(mx - w, my - 30, w * 2, 30 + oh * 0.12 + cu * 6); c.restore(); c.stroke(lip); } else { c.beginPath(); for (let i = 0; i <= 20; i++) { const k = i / 10 - 1, yy = my + cu * 26 * (1 - k * k) - cu * 12 + Math.sin(i * 1.7) * 5 * q; i ? c.lineTo(mx + k * w, yy) : c.moveTo(mx + k * w, yy); } c.stroke(); }
    if (o.beard) { c.fillStyle = 'rgba(30,18,16,.16)'; for (let i = 0, r = R(4); i < 260; i++) { const a = r() * Math.PI, d = 100 + r() * 70; c.fillRect(256 + Math.cos(a) * d * 1.1, 320 + Math.sin(a) * d * 0.85, 4, 8); } }
    (p.tears || []).forEach((t) => { if (t.k <= 0) return; const x = 256 + t.s * (92 + 12 * t.k), y0 = 288, y = lerp(y0, 486, t.k); const g = c.createLinearGradient(0, y0, 0, y); g.addColorStop(0, 'rgba(190,232,255,.25)'); g.addColorStop(1, 'rgba(222,244,255,.95)'); c.strokeStyle = g; c.lineWidth = 15; c.beginPath(); c.moveTo(x - t.s * 6, y0); c.quadraticCurveTo(x + t.s * 12, (y0 + y) / 2, x, y); c.stroke(); c.fillStyle = 'rgba(232,249,255,.98)'; c.beginPath(); c.ellipse(x, y, 13, 18, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 4, y - 5, 4.5, 0, 7); c.fill(); });
    c.restore();
  };

  // ------------------------------------------------------------------ cloth: woven texture with folds, so light has something to hold
  const cloth = (hex, o = {}) => { const t = T3.ctex(512, 512, (c) => { c.fillStyle = hex; c.fillRect(0, 0, 512, 512); const r = R(o.seed || 3); for (let i = 0; i < 26; i++) { const x = r() * 512, w = 14 + r() * 40, g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(${r() > 0.5 ? '255,235,210' : '20,5,20'},${0.1 + r() * 0.1})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, 0, w, 512); } c.globalAlpha = 0.09; for (let y = 0; y < 512; y += 3) { c.fillStyle = y % 6 ? '#000' : '#fff'; c.fillRect(0, y, 512, 1); } c.globalAlpha = 1; if (o.paint) o.paint(c); }, { repeat: o.rep || [1, 1] }).tex; return T3.pbr('#ffffff', { r: 0.88, map: t, env: 0.35 }); };

  const person = (o) => {
    const g = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(), hr = 0.62, OL = o.ol ?? 0.026; const ol = (m, k = 1) => T3.outline(m, OL * k, INK);
    const skin = T3.pbr(o.skin, { r: 0.62, env: 0.4 }), dark = T3.pbr(o.limb || 0x1d1a26, { r: 0.7, env: 0.35 }); torso.position.y = 1.35; g.add(torso); torso.add(head); head.position.y = 1.0;
    // body: lathe profile, so shoulders round off and cloth flares
    const prof = o.robe ? [[0.5, -1.22], [0.46, -0.9], [0.4, -0.35], [0.36, 0.1], [0.37, 0.45], [0.31, 0.72], [0.15, 0.9], [0.1, 0.96]] : [[0.02, -0.1], [0.3, -0.08], [0.33, 0.0], [0.33, 0.3], [0.34, 0.55], [0.28, 0.76], [0.14, 0.9], [0.09, 0.96]];
    const body = T3.mesh(new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(...q)), 40), cloth(o.cloth, { seed: o.seed, paint: o.paint })); body.scale.z = 0.82; torso.add(ol(body));
    const skull = T3.ball(hr, skin, 48); skull.scale.set(1, 1.03, 0.96); skull.position.y = 0.6; head.add(ol(skull, 1.15));
    [-1, 1].forEach((s) => { const e = T3.ball(0.12, skin, 18); e.scale.set(0.55, 1, 0.8); e.position.set(s * 0.615, 0.56, -0.02); head.add(ol(e)); });
    const ft = T3.ctex(512, 512, (c, w, h, p) => paintFace(c, w, o, p || {})), fg = new THREE.SphereGeometry(hr * 1.008, 48, 40, Math.PI / 2 - 0.98, 1.96, Math.PI / 2 - 0.92, 1.84), fm = T3.pbr('#ffffff', { r: 0.55, env: 0.3, map: ft.tex, tr: 1 }); fm.depthWrite = false; fm.polygonOffset = true; fm.polygonOffsetFactor = -2; const fmesh = new THREE.Mesh(fg, fm); fmesh.scale.copy(skull.scale); fmesh.position.copy(skull.position); fmesh.receiveShadow = true; fmesh.renderOrder = 2; head.add(fmesh);
    // limbs: two real bones each, solved to the hand or foot
    const bone = (r, m) => { const b = T3.mesh(new THREE.CylinderGeometry(r, r, 1, 16), m); b.geometry.translate(0, 0.5, 0); g.add(b); return b; }; const joint = (r, m) => { const b = T3.ball(r, m, 18); g.add(b); return b; };
    const span = (b, a, c) => { const d = c.clone().sub(a), l = d.length(); b.position.copy(a); b.scale.y = l; b.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); };
    const limb = (r, l1, l2, m) => { const L = { a: bone(r, m), b: bone(r * 0.92, m), s: joint(r * 1.02, m), e: joint(r * 1.02, m) }; L.solve = (from, to, hint) => { const d = to.clone().sub(from), full = l1 + l2 - 0.002, n = Math.min(d.length(), full); d.normalize(); const end = from.clone().addScaledVector(d, n), x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), up = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(), el = from.clone().addScaledVector(d, x).addScaledVector(up, y); span(L.a, from, el); span(L.b, el, end); L.s.position.copy(from); L.e.position.copy(el); return { end, dir: end.clone().sub(el).normalize() }; }; return L; };
    const arms = {}, legs = {}; [['L', -1], ['R', 1]].forEach(([k, s]) => { const A = limb(0.062, 0.62, 0.62, dark); const sl = o.sleeve ? T3.pbr(o.sleeve, { r: 0.88, env: 0.35 }) : body.material, cuff = T3.cyl(0.125, 0.105, 0.24, sl, 22); cuff.material.side = THREE.DoubleSide; g.add(ol(cuff, 0.8)); if (o.sleeve) { [A.a, A.s, A.e].forEach((m) => { m.material = sl; }); A.a.scale.set(1.5, 1, 1.5); } const h = new THREE.Group(); const palm = T3.ball(0.115, skin, 20); palm.scale.set(0.85, 1.05, 0.6); h.add(ol(palm)); const fing = []; for (let i = 0; i < 4; i++) { const p = new THREE.Group(), f = T3.mesh(new THREE.CapsuleGeometry(0.031, 0.1, 6, 10), skin); f.position.y = 0.065; p.add(ol(f, 0.5)); p.position.set((i - 1.5) * 0.052, 0.075 - Math.abs(i - 1.4) * 0.01, 0.01); p.rotation.z = -(i - 1.5) * 0.09; h.add(p); fing.push(p); } const th = T3.mesh(new THREE.CapsuleGeometry(0.033, 0.08, 6, 10), skin); th.position.set(-s * 0.1, 0.03, 0.05); th.rotation.z = s * 0.8; h.add(ol(th, 0.5)); g.add(h); arms[k] = { A, h, cuff, s, fing }; const G = limb(0.075, 0.68, 0.68, dark); const shoe = T3.mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 14), T3.pbr(o.shoe || 0x2b2330, { r: 0.5 })); shoe.rotation.x = Math.PI / 2; g.add(ol(shoe)); legs[k] = { G, shoe, s }; });
    const api = { g, torso, head, skull, skin, arms, legs, face: (p) => ft.redraw(p),
      hand(k, to, q = {}) { torso.updateMatrix(); const a = arms[k], from = V(a.s * 0.31, 0.7, 0).applyMatrix4(torso.matrix), r = a.A.solve(from, V(...to), V(...(q.hint || [a.s * 0.6, -0.8, -0.35]))); a.h.position.copy(r.end); if (q.point) { const iq = g.quaternion.clone().invert(), Y = V(...q.point).applyQuaternion(iq).normalize(), Z = V(...(q.palm || [0, -1, 0])).applyQuaternion(iq); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); a.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z)); } else a.h.quaternion.setFromUnitVectors(V(0, 1, 0), r.dir); const idx = a.s > 0 ? 0 : 3; a.fing.forEach((p, i) => { p.rotation.x = q.index && i !== idx ? lerp(q.curl ?? 0.3, 2.0, q.index) : (q.curl ?? 0.3) * (1 - (q.index || 0)); }); a.cuff.position.copy(from).addScaledVector(a.A.e.position.clone().sub(from).normalize(), 0.08); a.cuff.quaternion.copy(a.A.a.quaternion); },
      feet(st = 0.2) { ['L', 'R'].forEach((k) => { const L = legs[k], to = V(L.s * st, 0.12, 0); L.G.solve(V(L.s * 0.15, 1.36, 0), to, V(0, 0, 1)); L.shoe.position.set(to.x, 0.1, 0.1); }); } };
    if (o.robe) Object.values(legs).forEach((L) => { [L.G.a, L.G.b, L.G.s, L.G.e].forEach((m) => { m.visible = false; }); });
    api.feet(); api.face({}); api.hand('L', [-0.45, 0.8, 0.1]); api.hand('R', [0.45, 0.8, 0.1]); return api;
  };
  window.SU = { stage, person, cloth, blink, wob, INK, V };
})();
