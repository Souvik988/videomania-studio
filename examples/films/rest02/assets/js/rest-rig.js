/* rest-rig.js — a jointed cartoon rig for the spoof-logo characters (zomaato / Pet-Pooja) in rest01.
 *
 *   const rig = RIG.build(charEl, bodyEl, { hips: [x1, x2], shoulders: [[x, y, side], ...], leg: 54, shin: 50 })
 *   RIG.pose(rig, lt, { mode, phase, amt, ... })   — call every frame from one MK.drive (seek-safe: pure f(t))
 *
 * Joints are nested divs (hip > thigh > knee > shin > ankle > shoe), so a rotation at the hip carries the whole leg.
 * Gait (mode 'walk' / 'sneak' / 'run'): each leg runs a stance (foot planted, hip sweeps back, foot counter-rotated
 * to stay flat) then a swing (knee folds up to ~60°, foot toe-down, hip sweeps forward on an ease); legs are half a
 * cycle apart. The body bobs twice a cycle (lowest at heel strike, highest at mid-stance), leans into the motion,
 * squashes on contact, and lags a few hundredths of a cycle behind the hips (overlapping action). Arms counter-swing
 * with a trailing elbow. Modes 'shiver' (knees knock, body jitters), 'crouch' (knees bent, body low, arms hugging),
 * 'stand' (breathing idle) blend by `amt`.
 */
(function () {
  const RIG = (window.RIG = {});
  const css = `
  .rg-leg{position:absolute;width:0;height:0;z-index:1}
  .rg-thigh,.rg-shin{position:absolute;left:-12px;top:0;width:24px;border-radius:12px;transform-origin:12px 8px}
  .rg-thigh{background:linear-gradient(90deg,#0b0b0b,#2c2c2c 45%,#121212)}
  .rg-shin{left:-1px;width:22px;border-radius:11px;background:linear-gradient(90deg,#0b0b0b,#333 45%,#141414);transform-origin:11px 8px}
  .rg-shoe{position:absolute;left:-20px;width:58px;height:26px;transform-origin:26px 4px}
  .rg-shoe i{position:absolute;inset:0;border-radius:10px 16px 6px 6px;background:linear-gradient(180deg,#fff,#e6e6e6);box-shadow:inset 0 -5px 0 #c9c9c9}
  .rg-shoe b{position:absolute;left:4px;right:4px;bottom:-3px;height:5px;border-radius:3px;background:#ff4b5c}
  .rg-arm{position:absolute;width:0;height:0;z-index:3}
  .rg-up,.rg-fo{position:absolute;left:-9px;top:-9px;height:18px;border-radius:9px;transform-origin:9px 9px;background:linear-gradient(180deg,#2c2c2c,#0e0e0e)}
  .rg-fo{left:0;top:0}
  .rg-mitt{position:absolute;top:-8px;width:32px;height:32px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#dcdcdc);box-shadow:0 2px 0 #bdbdbd}
  .rg-shadow{position:absolute;height:22px;border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.55),rgba(0,0,0,0) 70%);z-index:0}`;
  if (!document.getElementById('rg-css')) { const s = document.createElement('style'); s.id = 'rg-css'; s.textContent = css; document.head.appendChild(s); }

  const D = (cls, parent, st = {}) => { const e = document.createElement('div'); e.className = cls; Object.assign(e.style, st); parent.appendChild(e); return e; };
  const ease = (p) => p * p * (3 - 2 * p);
  const R = (deg) => `rotate(${deg.toFixed(2)}deg)`;

  /** build legs + arms on a character element; body = the logo element inside it */
  RIG.build = (ch, body, { hips = [120, 220], hipY = null, shoulders = [], leg = 54, shin = 50, upper = 40, fore = 36, shadowW = 300, col = null } = {}) => {
    ch.querySelectorAll('.leg,.arm').forEach((e) => e.remove());
    const H = hipY ?? body.offsetHeight - 8;
    const sh = D('rg-shadow', ch, { left: `${(hips[0] + hips[1]) / 2 - shadowW / 2}px`, top: `${H + leg + shin - 4}px`, width: `${shadowW}px` });
    const legs = hips.map((x) => {
      const hip = D('rg-leg', ch, { left: `${x}px`, top: `${H}px` });
      const thigh = D('rg-thigh', hip, { height: `${leg + 8}px` });
      const knee = D('rg-leg', thigh, { left: '12px', top: `${leg}px` });
      const sn = D('rg-shin', knee, { height: `${shin + 8}px` });
      const ank = D('rg-leg', sn, { left: '11px', top: `${shin}px` });
      const shoe = D('rg-shoe', ank, { top: '-2px' }); shoe.innerHTML = '<i></i><b></b>';
      return { thigh, sn, shoe };
    });
    const arms = shoulders.map(([x, y, side]) => {
      const a = D('rg-arm', ch, { left: `${x}px`, top: `${y}px` });
      const up = D('rg-up', a, { width: `${upper + 14}px` });
      const el = D('rg-arm', up, { left: `${upper + 7}px`, top: '7px' });
      const fo = D('rg-fo', el, { width: `${fore + 14}px`, top: '-7px' });
      const mitt = D('rg-mitt', fo, { left: `${fore}px` });
      return { up, fo, mitt, side };
    });
    body.style.transformOrigin = '50% 100%';
    // brand-coloured limbs so they read on dark floors: col = [light, mid, dark]
    if (col) { const g = (a) => `linear-gradient(${a},${col[2]},${col[0]} 45%,${col[1]})`;
      ch.querySelectorAll('.rg-thigh,.rg-shin').forEach((e) => { e.style.background = g('90deg'); e.style.boxShadow = '0 0 0 2px rgba(0,0,0,.35)'; });
      ch.querySelectorAll('.rg-up,.rg-fo').forEach((e) => { e.style.background = g('180deg'); e.style.boxShadow = '0 0 0 2px rgba(0,0,0,.35)'; }); }
    return { ch, body, legs, arms, sh, leg, shin };
  };

  /** one leg in the gait cycle: returns [hip, knee, foot] angles (deg, + = toward facing direction) */
  const gaitLeg = (p, stride, lift) => {
    if (p < 0.6) { const s = p / 0.6; const hip = stride * (1 - 2 * s); const knee = 6 + 8 * Math.sin(Math.PI * s); return [hip, -knee, -(hip - knee) * 0.92]; }
    const s = (p - 0.6) / 0.4, e = ease(s); const hip = -stride + 2 * stride * e; const knee = lift * Math.sin(Math.PI * s); return [hip, -knee, -(hip - knee) * 0.4 + 18 * Math.sin(Math.PI * s)];
  };

  /**
   * pose the rig at local time lt.
   * mode: 'walk' | 'sneak' | 'run' | 'shiver' | 'crouch' | 'stand' | 'hold'   dir: +1 faces right, -1 faces left
   * phase: gait phase (cycles), amt 0..1 blends the mode in over 'stand'. holdArm: index of an arm held out (hand-in-hand)
   */
  RIG.pose = (rig, lt, { mode = 'stand', phase = 0, amt = 1, dir = 1, holdArm = -1, holdAng = 0, seed = 1 } = {}) => {
    const M = { walk: [24, 50, 10, 5, 0.05], sneak: [16, 64, 6, 9, 0.03], run: [40, 85, 18, 14, 0.09] }[mode];
    let bodyY = Math.sin(lt * 3.1 + seed) * 2, bodyR = 0, sq = 1;
    rig.legs.forEach((L, i) => {
      let hip = 0, knee = 0, foot = 0;
      if (M) { const p = (((phase + i * 0.5) % 1) + 1) % 1; [hip, knee, foot] = gaitLeg(p, M[0], M[1]); }
      else if (mode === 'shiver') { const k = Math.sin(lt * 52 + i * Math.PI) * 7; hip = (i ? -1 : 1) * (5 + k * 0.5) * dir; knee = -(14 + Math.abs(k)); foot = -hip - knee; }
      else if (mode === 'crouch') { hip = 26 * (i ? 1 : 0.8); knee = -58; foot = -hip - knee; }
      hip *= amt; knee *= amt; foot *= amt;
      L.thigh.style.transform = R(-hip * dir); L.sn.style.transform = R(-knee * dir); L.shoe.style.transform = `${R(-foot * dir)} scaleX(${dir})`;
    });
    if (M) {
      const c = phase * 2 * Math.PI;
      bodyY += (-M[2] * (0.5 - 0.5 * Math.cos(2 * c - 0.5))) * amt;                 // two bobs a cycle, lagging the hips
      bodyR += (M[3] * dir + Math.sin(c - 0.4) * 3) * amt;                            // lean + side rock
      sq += Math.max(0, Math.cos(2 * c)) * M[4] * amt;                                // squash at heel strike
    } else if (mode === 'shiver') { bodyY += Math.sin(lt * 61 + seed) * 3 * amt; bodyR += Math.sin(lt * 47 + seed * 3) * 3 * amt; }
    else if (mode === 'crouch') { bodyY += 34 * amt; sq += 0.08 * amt; }
    rig.body.style.transform = `translateY(${bodyY.toFixed(2)}px) rotate(${bodyR.toFixed(2)}deg) scale(${(1 + (sq - 1) * 0.6).toFixed(3)}, ${(1 / sq).toFixed(3)})`;
    rig.legs.forEach((L) => { L.thigh.parentElement.style.transform = `translateY(${(bodyY * 0.9).toFixed(2)}px)`; });
    rig.sh.style.transform = `scale(${(1 - bodyY / 260).toFixed(3)}, 1)`; rig.sh.style.opacity = (0.9 + bodyY / 120).toFixed(2);
    rig.arms.forEach((A, i) => {
      let s = 0, e = 0;
      if (i === holdArm) { s = holdAng; e = -10 + Math.sin(lt * 4 + i) * 4; }
      // s = arm angle out from hanging straight down, e = elbow fold inward (negative)
      else if (M) { const p = phase * 2 * Math.PI + (A.side > 0 ? 0 : Math.PI); s = (24 + Math.sin(p) * M[0] * 0.7) * amt + 18 * (1 - amt); e = -(14 + 26 * (0.5 + 0.5 * Math.sin(p - 0.6))) * amt; if (mode === 'run') { s = 55 + Math.sin(p) * 40; e = -95; } }
      else if (mode === 'shiver') { s = 34 + Math.sin(lt * 50 + i) * 5; e = -125; }
      else if (mode === 'crouch') { s = 44; e = -128; }
      else { s = 18 + Math.sin(lt * 2.6 + i) * 3; e = -10; }
      const sd = A.side; A.up.style.transform = `translateY(${(bodyY * 0.95).toFixed(2)}px) ${R(sd > 0 ? 90 - s : 90 + s)}`; A.fo.style.transform = R(sd > 0 ? -e : e);
    });
  };
})();
