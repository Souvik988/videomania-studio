// TEST SHOT — "Teen ghante... Screen jal uthi. Kamla... chai bana do na."   four shots, one place, 7.6 s
(function () {
  const DUR = 7.6, { clamp, lerp, E } = GF, V = SU.V, K = T3.K, B = SU.blink, N = SU.wob; window.__timelines = window.__timelines || {};
  const ON = 1.28, C = [0, 1.86, 3.2, 5.42]; // the screen wakes; the four shot starts
  const io = 'sine.inOut', out = 'power3.out', ol = (m, k = 0.026) => T3.outline(m, k, SU.INK), L2 = (a) => a.map((q) => new THREE.Vector2(...q));

  // ------------------------------------------------------------------ cast
  const makeAunty = (s) => {
    const a = SU.person({ skin: '#cf9163', cloth: '#f1e2c6', limb: '#c98d61', sleeve: '#8f1f35', robe: 1, old: 1, brow: '#8d8a90', browW: 15, seed: 5, shoe: '#5b3324', paint: (c) => { c.fillStyle = '#a52a35'; c.fillRect(0, 470, 512, 42); c.fillStyle = '#d9a441'; c.fillRect(0, 458, 512, 7); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(165,42,53,.5)'; c.beginPath(); c.arc((i * 97) % 512, (i * 61) % 450, 4, 0, 7); c.fill(); } } });
    const hair = T3.pbr('#ffffff', { r: 0.8, env: 0.4, map: T3.ctex(1024, 512, (c) => { c.fillStyle = '#cfcad2'; c.fillRect(0, 0, 1024, 512); const r = GF.R(31); for (let i = 0; i < 900; i++) { const x = r() * 1024, d = r(); c.strokeStyle = d > 0.6 ? 'rgba(255,255,255,.55)' : d > 0.25 ? 'rgba(120,112,130,.35)' : 'rgba(70,62,84,.4)'; c.lineWidth = 0.8 + r() * 2.6; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 14 - 7, 170, x + r() * 20 - 10, 340, x + r() * 12 - 6, 512); c.stroke(); } }).tex });
    const cap = T3.mesh(new THREE.SphereGeometry(0.655, 56, 36, 0, Math.PI * 2, 0, 1.68), hair); cap.scale.set(1.0, 1.04, 1.0); cap.position.set(0, 0.605, -0.035); cap.rotation.x = -0.95; a.head.add(ol(cap));
    const bun = T3.ball(0.27, hair, 28); bun.position.set(0, 0.86, -0.66); a.head.add(ol(bun));
    [-1, 1].forEach((k) => { const e = T3.ball(0.045, T3.pbr('#f0b43c', { r: 0.2, m: 1 }), 14); e.position.set(k * 0.66, 0.4, 0.02); a.head.add(e); });
    // round glasses whose lenses carry the moving waveform
    const gM = T3.pbr('#3b1d16', { r: 0.25, cc: 0.8 }); a.refl = [];
    [-1, 1].forEach((k) => {
      const t = T3.mesh(new THREE.TorusGeometry(0.19, 0.02, 14, 48), gM); t.position.set(k * 0.208, 0.665, 0.6); t.rotation.y = k * 0.2; a.head.add(t);
      const rc = T3.ctex(128, 128, (c, w, h, p = {}) => { if (!p.k) return; c.globalAlpha = p.k * 0.8; c.fillStyle = '#ffbf63'; for (let i = 0; i < 9; i++) { const q = 44 * ELC.wave(i + 4, p.t) + 4; c.beginPath(); c.roundRect(30 + i * 8, 100 - q / 2, 5, q, 2); c.fill(); } c.globalAlpha = p.k * 0.5; c.fillStyle = '#fff6df'; c.beginPath(); c.ellipse(42, 30, 16, 7, -0.6, 0, 7); c.fill(); c.globalAlpha = 1; });
      const ln = T3.mesh(new THREE.CircleGeometry(0.185, 40), T3.flat('#ffffff', { map: rc.tex, tr: 1, dw: false }), false); ln.material.blending = THREE.AdditiveBlending; ln.position.copy(t.position); ln.position.z += 0.015; ln.rotation.y = t.rotation.y; ln.renderOrder = 5; a.head.add(ln); a.refl.push(rc);
      const arm = T3.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(k * 0.39, 0.68, 0.56), V(k * 0.56, 0.68, 0.4), V(k * 0.665, 0.67, 0.14), V(k * 0.69, 0.62, 0.0)]), 24, 0.014, 8), gM); a.head.add(arm);
    });
    const br = T3.mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 20, Math.PI), gM); br.position.set(0, 0.665, 0.625); a.head.add(br);
    const sw = SU.cloth('#8f1f35', { seed: 9, paint: (c) => { c.fillStyle = '#e0a33e'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 44, 498); c.lineTo(i * 44 + 22, 462); c.lineTo(i * 44 + 44, 498); c.fill(); } c.fillRect(0, 500, 512, 12); } }); sw.side = THREE.DoubleSide;
    const shawl = T3.mesh(new THREE.LatheGeometry(L2([[0.47, -0.22], [0.5, -0.16], [0.47, 0.15], [0.42, 0.5], [0.3, 0.8], [0.2, 0.93], [0.17, 0.97]]), 48, 0.5, Math.PI * 2 - 1.0), sw); shawl.scale.z = 0.9; a.torso.add(ol(shawl, 0.02));
    s.add(a.g); a.g.position.set(1.1, -0.16, 0.12); a.g.scale.setScalar(0.95); return a;
  };
  const makeVicky = (s) => {
    const v = SU.person({ skin: '#b9794a', cloth: '#1f8f86', limb: '#1c1a26', seed: 14, beard: 1, browW: 22, paint: (c) => { c.fillStyle = 'rgba(255,240,210,.9)'; c.fillRect(0, 300, 512, 16); c.fillRect(0, 330, 512, 6); } });
    const hv = T3.mesh(new THREE.SphereGeometry(0.65, 44, 28, 0, 6.3, 0, 1.75), T3.pbr('#191218', { r: 0.75 })); hv.position.set(0, 0.6, -0.07); hv.rotation.x = -0.45; v.head.add(ol(hv));
    const oM = T3.pbr('#ee5a16', { r: 0.8, bump: T3.knitBump(), bs: 0.8 }); const ct = T3.mesh(new THREE.SphereGeometry(0.69, 48, 28, 0, 6.3, 0, 1.36), oM); ct.position.set(0, 0.68, -0.02); ct.rotation.x = -0.12; v.head.add(ol(ct));
    const brim = T3.mesh(new THREE.SphereGeometry(0.5, 40, 14, 0, 6.3, 0, 1.2), oM); brim.scale.set(0.98, 0.16, 0.95); brim.position.set(0, 0.86, 0.6); brim.rotation.x = 0.2; v.head.add(ol(brim)); const btn = T3.ball(0.06, oM, 14); btn.position.set(0, 1.38, -0.1); v.head.add(ol(btn));
    const sd = new THREE.Group(); sd.add(T3.at(ol(T3.cyl(0.045, 0.036, 0.24, T3.pbr('#ffd23c', { r: 0.3, cc: 0.8 }), 16), 0.014), 0, -0.13, 0), T3.at(T3.cyl(0.014, 0.014, 0.4, T3.pbr('#e6ebef', { r: 0.2, m: 1 }), 10), 0, 0.2, 0)); sd.position.set(0.69, 0.68, 0.04); sd.rotation.set(1.45, 0, 0.1); v.head.add(sd);
    s.add(v.g); v.g.position.set(-1.1, 0, 0.1); return v;
  };

  // ------------------------------------------------------------------ the voice, made physical: threads of light leave the glass and wrap her like a shawl
  const makeVoice = (s, TOP) => {
    const N0 = 260, TH = 5, list = []; for (let i = 0; i < TH; i++) {
      const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N0 * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N0 * 6), 3)); for (let k = 0; k < N0 - 1; k++) { const a = k * 2; ix.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 20 + i; s.add(m); list.push({ m, g });
    }
    const hue = ['#ffb84d', '#ff8a2e', '#ffd98a', '#ff6f3c', '#ffc765'].map((h) => new THREE.Color(h)), A = V(0, TOP + 0.62, 0.5), bz = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
    const path = (u, i) => { // 0–.34 flight over the counter · .34–1 one and a half turns round her shoulders
      const cx = 1.04, cz = 0.14, rr = 0.6 + i * 0.022, th0 = 2.5, y0 = 2.0 - i * 0.05, ex = cx + Math.cos(th0) * rr, ez = cz + Math.sin(th0) * rr * 0.9;
      if (u < 0.34) { const t = u / 0.34; return [bz(A.x, A.x - 0.02, ex - 0.24, ex, t), bz(A.y, A.y + 0.5, y0 + 0.2, y0, t), bz(A.z, A.z + 0.12, ez - 0.24, ez, t)]; }
      const t = (u - 0.34) / 0.66, th = th0 - t * Math.PI * 2.7; return [cx + Math.cos(th) * rr, y0 - t * 0.6 - Math.sin(Math.min(1, t * 8) * Math.PI) * 0.02, cz + Math.sin(th) * rr * 0.9]; };
    return (lt) => list.forEach((q, i) => {
      const a = q.g.attributes.position, c = q.g.attributes.color, head = E('sine.inOut')(clamp((lt - 3.36 - i * 0.07) / 1.75)) * 1.05, fade = 1 - K(lt, 6.6, 7.5) * 0.45, voice = 0.35 + 0.65 * clamp(K(lt, 3.3, 3.5) - K(lt, 5.5, 5.9) * 0.6);
      for (let k = 0; k < N0; k++) {
        const u = k / (N0 - 1), [x, y, z] = path(u, i), env = Math.sin(clamp(u / 0.34) * Math.PI) * 0.075 + 0.022, w = Math.sin(u * 74 - lt * 15 + i * 1.3) * Math.sin(u * 21 + i + lt * 2) * env * voice, th = (0.011 + 0.008 * (i % 2)) * clamp((head - u) * 14) * clamp(u * 30 + 0.2);
        a.setXYZ(k * 2, x, y + w - th, z); a.setXYZ(k * 2 + 1, x, y + w + th, z); const lead = Math.exp(-Math.abs(head - u) * 26) * (head < 1 ? 1 : 0), v = u > head ? 0 : (1.5 + lead * 8) * fade * (0.8 + 0.2 * Math.sin(lt * 6 - u * 20)), h = hue[i]; c.setXYZ(k * 2, h.r * v, h.g * v, h.b * v); c.setXYZ(k * 2 + 1, h.r * v, h.g * v, h.b * v);
      }
      a.needsUpdate = c.needsUpdate = true; q.m.visible = lt > 3.36;
    });
  };

  // ------------------------------------------------------------------ captions: one zone, lower middle, words land on the voice
  const CAP = [[0.12, 0.98, 'TEEN GHANTE'], [1.3, 2.3, 'SCREEN JAL UTHI'], [3.36, 4.2, '“KAMLA...”'], [4.42, 5.9, '“CHAI BANA DO NA”']];
  const caps = (c, lt) => {
    c.clearRect(0, 0, 1080, 1920); CAP.forEach(([a, b, t]) => {
      if (lt < a || lt > b) return; const p = E('back.out(2.2)')(clamp((lt - a) / 0.2)), k = 0.7 + 0.3 * p; c.save(); c.globalAlpha = 1 - clamp((lt - b + 0.14) / 0.14); c.translate(540, 1560); c.scale(k, k); c.font = "900 78px 'Poppins ExtraBold'";
      const w = c.measureText(t).width; if (w > 900) c.scale(900 / w, 900 / w); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#0e0912'; c.lineWidth = 20; c.strokeText(t, 0, 0); c.fillStyle = /“/.test(t) ? '#ffc558' : '#ffffff'; c.fillText(t, 0, 0); c.restore();
    });
  };

  const make = () => {
    const S = SU.stage(document.querySelector('#w'), { fov: 34 }), s = S.scene, H = ELC.build(s), TOP = H.TOP, aunty = makeAunty(s), vicky = makeVicky(s), ribbons = makeVoice(s, TOP), tc = document.querySelector('#t').getContext('2d');
    const local = (p) => { p.g.updateMatrixWorld(); return (x, y, z) => p.g.worldToLocal(V(x, y, z)).toArray(); };

    // ---------------- phone, lamp, shelf, steam, dust
    const world = (lt, on, warm, talk, shot) => {
      H.scr.redraw({ k: on, t: lt, prog: K(lt, 3.3, 5.6), amp: 0.25 + talk * 0.9 }); H.glow.intensity = warm * (2.3 + talk * (0.7 + 0.4 * Math.sin(lt * 21))) * (shot === 1 ? 0.85 : 1);
      const press = K(lt, 0.86, 1.1, 'power3.in') - K(lt, 1.2, 1.5, out); H.phone.position.y = TOP + 0.43 - press * 0.02; H.phone.rotation.z = N(lt, 34, 2) * 0.006 * (on < 1 && lt > ON ? 3 : talk);
      H.lamp.rotation.z = Math.sin(lt * 1.7) * 0.035 + (lt > ON ? Math.sin((lt - ON) * 5) * 0.05 * Math.exp(-(lt - ON) * 1.1) : 0); H.lamp.rotation.x = Math.cos(lt * 1.3) * 0.018;
      const dip = lt > ON && lt < ON + 0.35 ? 0.35 + 0.4 * Math.abs(Math.sin(lt * 60)) : 1; H.spot.intensity = 17 * dip * (1 - 0.35 * warm); H.bulb.material.color.set('#ffcf8a').multiplyScalar(6.5 * dip);
      H.sleep.forEach((q, i) => { const w = K(lt, 3.5 + i * 0.13, 3.75 + i * 0.13); q.m.color.set('#0d1220').lerp(new THREE.Color('#ffb347'), w).multiplyScalar(1 + w * (0.9 + 0.2 * Math.sin(lt * 5 + i))); q.g.position.y = q.y + 0.25 + Math.sin(w * Math.PI) * 0.06; });
      H.steam.forEach((q, i) => { const a = (lt * 0.42 + i / 9) % 1; q.position.set(0.46 + Math.sin(a * 5 + i) * 0.05 * (1 + a), TOP + 0.26 + a * 0.75, 1.12 + Math.cos(a * 4 + i) * 0.03); q.scale.setScalar(0.09 + a * 0.26); q.material.opacity = Math.sin(a * Math.PI) * 0.2; });
      const d = H.dust.geometry.attributes.position; H.dseed.forEach(([x, y, z, w], i) => { const k = (y + lt * (0.012 + w * 0.02)) % 1; d.setXYZ(i, (x - 0.5) * 3.4 + Math.sin(lt * 0.5 + w * 9) * 0.12, 1.7 + k * 3.2, (z - 0.4) * 3.4 + Math.cos(lt * 0.4 + x * 9) * 0.1); }); d.needsUpdate = true;
      return press;
    };

    // ---------------- Vicky: works, presses, flinches back, looks from the phone to aunty, then down
    const actVicky = (lt, press) => {
      const br = Math.sin(lt * 2.1), jump = lt > ON ? Math.exp(-(lt - ON) * 3.2) * Math.sin(Math.min(1, (lt - ON) * 5) * 1.57) : 0, look = K(lt, 3.75, 4.05, io), hum = K(lt, 5.5, 6.1, io);
      vicky.g.rotation.y = lerp(1.05, 0.8, K(lt, 3.6, 4.1, io)); vicky.torso.rotation.set(0.2 - jump * 0.34 + br * 0.008 - 0.06 * K(lt, 2.2, 3.2, io), 0, 0.02); vicky.head.rotation.set(0.16 - jump * 0.25 - look * 0.14 + hum * 0.2, look * 0.28 - 0.08, 0.05 + Math.sin(lt * 1.2) * 0.02 + hum * 0.08);
      vicky.face({ open: (lt > ON ? 1.18 - 0.2 * K(lt, 2.2, 2.8) : 0.66) * B(lt, 3) * (1 - 0.25 * hum), px: 0.35 + 0.3 * look, py: 0.55 - 0.4 * look + 0.35 * hum, bUp: lt > ON ? 0.8 - hum * 0.3 : -0.15, bIn: lt > ON ? -0.55 - hum * 0.3 : 0.35, blush: 0.5,
        mouth: lt < ON ? { curve: 0.15, w: 0.55, x: 0.6 } : lt < 2.6 ? { open: 0.75 * K(lt, ON, ON + 0.12, out), w: 0.62 } : { curve: 0.1 + 0.35 * hum, w: 0.55 } });
      const L = local(vicky), pull = K(lt, ON, ON + 0.22, 'back.out(1.5)'), rest = K(lt, 2.3, 3.1, io), go = 1 - K(lt, 0.18, 0.62, io), hov = Math.sin(lt * 5) * 0.008 * (1 - press), mix = (a, b, c) => a.map((v, i) => lerp(lerp(v, b[i], clamp(pull)), c[i], rest));
      const at = mix([-0.2 - go * 0.16, TOP + 0.115 + go * 0.22 + hov, 0.7 - press * 0.03 + go * 0.12], [-0.43, TOP + 0.5, 0.92], [-0.34, TOP + 0.07, 0.62]);
      vicky.hand('L', L(...at), { index: 1 - clamp(pull), curl: lerp(0.12, 0.3, rest), point: mix([0.85, -0.2, -0.36], [0.28, 0.95, 0.0], [0.95, 0.02, -0.2]), palm: mix([-0.3, -0.1, -0.95], [0.5, 0, -0.8], [0, -1, 0]), hint: [-0.7, -0.9, -0.1] }); vicky.hand('R', L(-0.38, TOP + 0.07, -0.3), { hint: [0.8, -0.6, -0.2], point: [0.9, 0.02, 0.2], palm: [0, -1, 0] });
    };

    // ---------------- aunty: holds her breath, hears him, breaks, and almost smiles
    const actAunty = (lt, warm) => {
      const br = Math.sin(lt * 1.9 + 1), hear = K(lt, 3.4, 3.62, out), brk = K(lt, 4.7, 5.5, io), sob = lt > 5.5 ? Math.max(0, Math.sin((lt - 5.5) * 9)) * 0.5 * K(lt, 5.5, 5.9) * (1 - K(lt, 6.7, 7.3)) : 0, rec = lt > ON ? Math.exp(-(lt - ON) * 2.6) * Math.sin(Math.min(1, (lt - ON) * 6) * 1.57) : 0, smile = K(lt, 5.6, 6.8, io);
      aunty.g.rotation.y = lerp(-0.92, -0.72, K(lt, 3.2, 4.4, io)); aunty.torso.rotation.set(0.14 + br * 0.008 - rec * 0.16 + 0.1 * K(lt, 2.0, 3.1, io) - hear * 0.08 + brk * 0.1, 0, -0.02); aunty.head.rotation.set(0.1 - rec * 0.18 - hear * 0.06 + brk * 0.14 - sob * 0.05, -0.04 + 0.1 * hear, -0.04 - brk * 0.1 + Math.sin(lt * 1.1) * 0.012);
      aunty.refl.forEach((q) => q.redraw({ k: warm, t: lt }));
      aunty.face({ open: (lt > ON ? lerp(1.22, 0.92, K(lt, 4.4, 5.5)) : 0.86) * B(lt, 11) * (1 - sob * 0.35), px: -0.32, py: 0.6 - 0.12 * brk, pupil: 1 + 0.18 * hear, bUp: lt > ON ? 0.9 : 0.25, bIn: -0.35 - 0.75 * Math.max(hear * 0.6, brk), well: K(lt, 3.9, 5.2), blush: 0.45 + 0.4 * brk,
        tears: [{ s: -1, k: K(lt, 4.98, 6.3, 'power1.in') }, { s: 1, k: K(lt, 5.75, 7.3, 'power1.in') }, { s: -1, k: lt > 6.4 ? K(lt, 6.4, 7.5, 'power1.in') : 0 }],
        mouth: lt < ON ? { curve: -0.3, w: 0.5 } : lt < 3.4 ? { open: 0.4 * K(lt, ON, ON + 0.2, out) * (1 - 0.5 * K(lt, 2.4, 3.2)), w: 0.45 } : brk < 0.35 ? { open: 0.5 * hear, w: 0.48 } : { curve: lerp(-0.3, 0.55, smile), w: 0.74, q: 0.9 * (0.5 + sob) * (1 - K(lt, 6.5, 7.2)) } });
      const L = local(aunty), up = K(lt, 4.45, 5.2, io), to = K(lt, 5.75, 6.5, io), tr = N(lt, 23, 5) * 0.007 * (hear + 0.3) * (1 - to * 0.6), mix = (a, b, c) => a.map((v, i) => lerp(lerp(v, b[i], up), c[i], to)), at = mix([0.42, TOP + 0.07, 0.62], [0.5, TOP + 0.36, 0.78], [0.27, TOP + 0.5 - 0.05 * K(lt, 6.6, 7.5, io), 0.6]);
      aunty.hand('R', L(at[0] + tr, at[1] + tr, at[2]), { curl: lerp(0.28, 0.12, to), point: mix([-0.95, 0.02, -0.1], [-0.75, 0.6, -0.1], [-0.82, 0.42, -0.2]), palm: mix([0, -1, 0], [-0.3, -0.5, -0.7], [-0.2, -0.15, -0.95]), hint: [0.5, -0.9, 0.1] }); aunty.hand('L', L(0.46, TOP + 0.07, -0.2), { hint: [-0.8, -0.6, 0], point: [-0.95, 0.02, 0.1], palm: [0, -1, 0] });
    };

    // ---------------- four cameras, each with its own focus
    const shoot = (lt, shot) => {
      const hh = (a) => N(lt, 2.3, a) * 0.012, cam = S.cam, foc = (x, y, z) => cam.position.distanceTo(V(x, y, z)); let f, q;
      if (shot === 0) { const hit = T3.shake(lt, 1.08, 0.014, 0.2); T3.cam(cam, [{ t: 0, p: [1.15, 2.5, 5.0], l: [-0.34, 2.3, 0.4], fov: 31, roll: -0.03 }, { t: C[1], p: [0.42, 2.2, 3.5], l: [-0.2, 2.14, 0.4], fov: 31, roll: 0.015, ease: 'power2.inOut' }], lt, [hh(1) + hit[0], hh(2) + hit[1], 0]); f = foc(0, 2.05, 0.45); q = { ap: 1.5, mx: 30, flash: lt > ON ? 0.16 * Math.exp(-(lt - ON) * 14) : 0 }; }
      if (shot === 1) { T3.cam(cam, [{ t: C[1], p: [-1.5, 2.28, 4.9], l: [0.86, 2.62, 0.2], fov: 31, roll: 0.03 }, { t: C[2], p: [-1.05, 2.42, 4.2], l: [0.88, 2.62, 0.2], fov: 30, roll: 0, ease: 'power1.inOut' }], lt, [hh(3), hh(4), 0]); f = foc(0.75, 2.6, 0.55); q = { ap: 1.3, mx: 32 }; }
      if (shot === 2) { T3.cam(cam, [{ t: C[2], p: [0.9, 2.5, 10.6], l: [0, 2.5, 0.1], fov: 34 }, { t: C[3], p: [-0.3, 2.75, 9.7], l: [0, 2.5, 0.1], fov: 34, ease: 'sine.inOut' }], lt, [hh(5), hh(6), 0]); f = foc(0, 2.4, 0.5); q = { ap: 1.5, mx: 20, bloom: 0.7 }; }
      if (shot === 3) { T3.cam(cam, [{ t: C[3], p: [-1.75, 2.6, 5.1], l: [0.74, 2.48, 0.2], fov: 31 }, { t: DUR, p: [-1.2, 2.6, 4.3], l: [0.68, 2.5, 0.22], fov: 30, ease: 'sine.inOut' }], lt, [hh(7) * 1.3, hh(8) * 1.3, 0]); f = foc(0.75, 2.55, 0.55); q = { ap: 1.3, mx: 32 }; }
      S.render(lt, { exposure: 1.0, bloom: 0.5, focus: f, ...q });
    };
    return (lt) => {
      const on = lt < ON ? 0 : lt < ON + 0.07 ? 0.75 : lt < ON + 0.14 ? 0.12 : lt < ON + 0.2 ? 0.9 : lt < ON + 0.27 ? 0.4 : 1, warm = on * K(lt, ON, ON + 0.5, out), talk = clamp(K(lt, 3.3, 3.45) - K(lt, 5.5, 5.8)) * (lt > 4.14 && lt < 4.36 ? 0.25 : 1), shot = lt < C[1] ? 0 : lt < C[2] ? 1 : lt < C[3] ? 2 : 3;
      const press = world(lt, on, warm, talk, shot); ribbons(lt); actVicky(lt, press); actAunty(lt, warm); shoot(lt, shot); caps(tc, lt);
    };
  };

  const tl = gsap.timeline({ paused: true }); T3.preload([]); window.__timelines.main = tl; let raw;
  const draw = (lt) => { try { raw = raw || make(); raw(lt); } catch (e) { console.error('[G3 elc @' + lt.toFixed(2) + ']', e.message, (e.stack || '').split('\n').slice(1, 3).join(' ')); } };
  MK.drive(tl, 0, DUR, draw); window.__hf.buildReady.elc = window.__hf.buildReady['g3-images'].then(() => { draw(0); T3.late.splice(0).forEach((f) => f()); draw(Math.max(0, tl.time())); });
})();
