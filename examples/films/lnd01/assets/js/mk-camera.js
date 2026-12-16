/*
 * OpsGen motion kit — 3D camera rig for DOM scenes (extends window.MK).
 * Layers live at real depths (z) inside a preserve-3d world; the camera is a state the world is posed from,
 * so every classic move is a keyframe on the camera: dolly, truck, pedestal, pan/tilt, roll, orbit, arc, crane,
 * dolly zoom (vertigo), rack focus with real depth of field (blur by distance from the focus plane),
 * handheld drift and impact shake, multi-plane parallax for free (because layers have depth).
 *
 *   const cam = MK.camera('#stage', { perspective: 1400 });
 *   cam.layer('#bg', -1200); cam.layer('#hero', 0); cam.layer('#fg', 400);
 *   cam.move(tl, 0, 2, { z: 600 }, 'power2.inOut');        // dolly in
 *   cam.orbit(tl, 2, 2, 40);                                 // orbit 40° around the focus point
 *   cam.dollyZoom(tl, 4, 1.5, { z0: 600, z1: 1100, subjectZ: 0 }); // vertigo on the layer at z=0
 *   cam.rackFocus(tl, 5.5, 0.4, -1200);                      // pull focus to the background
 *   cam.handheld(tl, 0, 8, { amp: 6 });  cam.shake(tl, 3.1, { amp: 30 });
 */
(function () {
  const MK = window.MK; if (!MK) throw new Error('load motion-kit.js first');
  const $ = (q) => (typeof q === 'string' ? document.querySelector(q) : q);

  MK.camera = (host, { perspective = 1400, width = 1080, height = 1920 } = {}) => {
    const h = $(host);
    h.style.perspective = perspective + 'px'; h.style.perspectiveOrigin = '50% 50%'; h.style.overflow = 'hidden';
    const world = document.createElement('div');
    world.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px;transform-style:preserve-3d;transform-origin:${width / 2}px ${height / 2}px`;
    [...h.children].forEach((c) => world.appendChild(c)); h.appendChild(world);
    const S = { x: 0, y: 0, z: 0, pan: 0, tilt: 0, roll: 0, orbit: 0, persp: perspective, focus: 0, aperture: 0, hx: 0, hy: 0, hr: 0 };
    const layers = [];
    const apply = () => {
      h.style.perspective = Math.max(50, S.persp) + 'px';
      world.style.transform = `translateZ(${S.z}px) rotateZ(${-(S.roll + S.hr)}deg) rotateX(${S.tilt}deg) rotateY(${-(S.pan + S.orbit)}deg) translate3d(${-(S.x + S.hx)}px, ${-(S.y + S.hy)}px, 0)`;
      if (S.aperture) layers.forEach((L) => { L.el.style.filter = `blur(${(Math.abs(L.z - S.focus) * S.aperture).toFixed(2)}px)`; });
    };
    const cam = {
      state: S, world, apply,
      /** put an element at depth z (negative = farther); scale it up so it still fills the frame at that depth */
      layer(el, z, { fill = false } = {}) { const e = $(el); if (e.parentNode !== world) world.appendChild(e); const k = fill ? (S.persp - z) / S.persp : 1; e.style.transform = `translateZ(${z}px) scale(${k})`; layers.push({ el: e, z }); apply(); return e; },
      /** tween any camera props: x y z pan tilt roll orbit persp focus aperture */
      move(tl, t, dur, props, ease = 'power2.inOut') { tl.to(S, { ...props, duration: dur, ease, onUpdate: apply }, t); return cam; },
      set(tl, t, props) { tl.to(S, { ...props, duration: 0.001, onUpdate: apply }, t); return cam; },
      dolly(tl, t, dur, dz, ease) { return cam.move(tl, t, dur, { z: `+=${dz}` }, ease); },
      truck(tl, t, dur, dx, ease) { return cam.move(tl, t, dur, { x: `+=${dx}` }, ease); },
      pedestal(tl, t, dur, dy, ease) { return cam.move(tl, t, dur, { y: `+=${dy}` }, ease); },
      panTilt(tl, t, dur, pan, tilt, ease) { return cam.move(tl, t, dur, { pan, tilt }, ease); },
      rollTo(tl, t, dur, roll, ease) { return cam.move(tl, t, dur, { roll }, ease); },
      /** orbit around the focus point (rotation of the world around its centre) */
      orbit(tl, t, dur, deg, ease = 'power1.inOut') { return cam.move(tl, t, dur, { orbit: `+=${deg}` }, ease); },
      /** arc: orbit + push in on a curve */
      arc(tl, t, dur, deg, dz, ease = 'power2.inOut') { return cam.move(tl, t, dur, { orbit: `+=${deg}`, z: `+=${dz}` }, ease); },
      /** crane: rise and tilt down at the same time (or reverse with negatives) */
      crane(tl, t, dur, dy, tilt, ease = 'power2.inOut') { return cam.move(tl, t, dur, { y: `+=${dy}`, tilt }, ease); },
      /** dolly zoom (vertigo), stateless so any seek renders it: the camera goes z0 → z1 while the perspective
       *  changes so the layer at subjectZ keeps its on-screen size. Needs subjectZ + z0 > 0 (the subject in front of
       *  the z=0 plane, e.g. dolly in first). p0 = the perspective at the start. */
      dollyZoom(tl, t, dur, { z0 = 0, z1 = 400, subjectZ = 300, p0 = S.persp, ease = 'power2.inOut' } = {}) {
        const s0 = p0 / (p0 - subjectZ - z0), E = gsap.parseEase(ease);
        MK.drive(tl, t, dur, (lt, k) => { const z = z0 + (z1 - z0) * E(k); S.z = z; S.persp = s0 > 1.0001 ? (s0 * (subjectZ + z)) / (s0 - 1) : p0; apply(); });
        return cam;
      },
      rackFocus(tl, t, dur, focusZ, aperture = 0.012, ease = 'power2.inOut') { return cam.move(tl, t, dur, { focus: focusZ, aperture }, ease); },
      /** slow noise drift on position + roll (simulated hand-held camera) */
      handheld(tl, t, dur, { amp = 6, rot = 0.4, freq = 0.6, seed = 21 } = {}) { MK.drive(tl, t, dur, (lt) => { S.hx = MK.noise(lt * freq, seed) * amp; S.hy = MK.noise(lt * freq, seed + 5) * amp; S.hr = MK.noise(lt * freq, seed + 11) * rot; apply(); }); return cam; },
      /** impact shake: decaying high-frequency noise */
      shake(tl, t, { amp = 26, dur = 0.4, freq = 30, seed = 3 } = {}) { MK.drive(tl, t, dur, (lt, p) => { const d = (1 - p) ** 2; S.hx = MK.noise(lt * freq, seed) * amp * d; S.hy = MK.noise(lt * freq, seed + 7) * amp * d; S.hr = MK.noise(lt * freq, seed + 13) * 1.2 * d; apply(); }); return cam; },
    };
    apply();
    return cam;
  };
})();
