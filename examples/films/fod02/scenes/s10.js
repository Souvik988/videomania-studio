//! canvas=gl bg=#ffb02e
/* s10 · 20.96–24.98 · "Wo bolenge, 'beta… ek aur tablet? Pehle se do pade hain.'"
   STYLE: INK STORY, second page. All acting: eyelids, one eyebrow, a moustache.
   · 0.00 he breathes in; the lens creeps to one eye      · 0.76 (beta…) the right eyebrow leaves the face
   · 1.22 EK · 1.86 AUR · 2.02 TABLET? — three snap reframes, each on its own flat colour, lettering as big as his head
   · 2.84 he looks down, left, right      · 3.18 / 3.30 DO: two fists slam two screaming tablets into the frame; he does not blink */
G3.scene('s10', 4.02, ({ c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, x = c('gl'), L = '#140d1f';

  // two tablets, live
  const mk = () => { const v = document.createElement('canvas'); v.width = 1024; v.height = 768; return v; };
  const scr = [mk(), mk()];
  const tablet = (i, lt, X, Y, rot, s, ring) => {
    const g = scr[i].getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.textBaseline = 'alphabetic';
    UI.other(g, lt + i * 0.37, { ring });
    if (i) { g.globalCompositeOperation = 'hue'; g.fillStyle = '#ff8a00'; g.fillRect(0, 0, 1024, 768); g.globalCompositeOperation = 'source-over'; }
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.scale(s, s);
    x.fillStyle = '#23202e';
    x.strokeStyle = L;
    x.lineWidth = 16;
    x.beginPath();
    x.roundRect(-290, -226, 580, 452, 44);
    x.fill();
    x.stroke();
    x.save();
    x.beginPath();
    x.roundRect(-254, -190, 508, 380, 14);
    x.clip();
    x.drawImage(scr[i], -254, -190, 508, 381);
    x.fillStyle = 'rgba(255,255,255,.16)';
    x.beginPath();
    x.moveTo(-60, -200);
    x.lineTo(90, -200);
    x.lineTo(-110, 200);
    x.lineTo(-260, 200);
    x.fill();
    x.restore();
    x.lineWidth = 9;
    x.beginPath();
    x.roundRect(-254, -190, 508, 380, 14);
    x.stroke();
    // noise marks
    for (let k = 0; k < 7; k++) { const a = -2.6 + k * 0.34, d = 400 + (Math.floor(lt * 22 + k) % 3) * 26; if (ring > 0.1) CV.brush(x, [[Math.cos(a) * d, Math.sin(a) * d * 0.85], [Math.cos(a) * (d + 60), Math.sin(a) * (d + 60) * 0.85], [Math.cos(a) * (d + 110), Math.sin(a) * (d + 110) * 0.85]], L, 20); }
    x.restore();
  };
  /** knuckles over the edge of the tablet */
  const fist = (X, Y, s) => {
    x.save();
    x.translate(X, Y);
    x.scale(s, 1);
    for (let i = 0; i < 4; i++) CV.shape(x, [[-52, -120 + i * 66], [34, -128 + i * 66], [62, -92 + i * 66], [30, -62 + i * 66], [-52, -66 + i * 66]], IK.SKIN, L, 11);
    CV.shape(x, [[-60, -150], [-20, -210], [40, -206], [52, -158], [0, -120]], '#ff7f52', L, 11);
    x.restore();
  };

  const bgs = [
    { t: 0, a: '#ffb02e', b: '#ffc85a' },
    { t: 0.72, a: '#ff7a3c', b: '#ff8f54' },
    { t: T.ek, a: '#17b5a6', b: '#2cc9ba' },
    { t: T.aur, a: '#ff3d68', b: '#ff5f80' },
    { t: T.tablet, a: '#3b3bd6', b: '#5252ee' },
    { t: 2.74, a: '#ffb02e', b: '#ffc85a' },
    { t: T.do, a: '#e0222e', b: '#f23a40' },
  ];
  const WORDS = [
    { s: 'EK', t: T.ek, y: 330, f: 430, col: '#fff' },
    { s: 'AUR', t: T.aur, y: 330, f: 400, col: '#ffd23f' },
    { s: 'TABLET?', t: T.tablet, y: 330, f: 270, col: '#fff' },
  ];
  const lettering = (s, X, Y, f, col, sc, rot, w = 0) => {
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.scale(sc * (1 + w), sc * (1 - w));
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    F2.fit(x, s, F2.POP, f, 940);
    x.strokeStyle = L;
    x.fillStyle = L;
    x.lineWidth = 40;
    for (let i = 30; i >= 0; i -= 3) x.strokeText(s, i * 0.7, i);
    x.fillStyle = col;
    x.fillText(s, 0, 0);
    x.restore();
  };

  return (lt) => {
    const bg = bgs.filter((b) => lt >= b.t).pop(), since = lt - bg.t;
    const d1 = T.do, d2 = T.do + 0.13, slam = Math.max(0, lt > d1 ? Math.exp(-(lt - d1) * 9) : 0, lt > d2 ? Math.exp(-(lt - d2) * 9) : 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.translate(Math.sin(lt * 95) * slam * 24, Math.cos(lt * 83) * slam * 26);
    x.fillStyle = bg.a;
    x.fillRect(-100, -100, 1280, 2120);
    x.save();
    x.translate(540, 900);
    x.rotate(lt * 0.16);
    x.fillStyle = bg.b;
    for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos((i / 18) * 6.2832) * 2400, Math.sin((i / 18) * 6.2832) * 2400); x.lineTo(Math.cos(((i + 0.5) / 18) * 6.2832) * 2400, Math.sin(((i + 0.5) / 18) * 6.2832) * 2400); x.fill(); }
    x.restore();
    D2.halftone(x, { x0: -100, y0: 1050, x1: 1180, y1: 2000, step: 34, col: 'rgba(60,0,60,.24)', f: (u, v) => v });

    // ---- framing: creep → eye → three snaps → wide
    const creep = K(lt, 0, 0.7, 'power1.inOut'), eyeIn = K(lt, 0.66, 0.84, 'power3.inOut') * (1 - K(lt, 1.14, 1.24, 'power3.in'));
    const snap = Math.exp(-since * 11) * (lt > 1.2 && lt < 2.7 ? 0.14 : 0);
    let y = 900, X = 540, s = 0.92 + creep * 0.1, rot = 0;
    s = lerp(s, 2.5, eyeIn);
    X = lerp(X, 170, eyeIn);
    y = lerp(y, 1170, eyeIn);
    if (lt >= T.ek && lt < 2.74) { const n = lt >= T.tablet ? 2 : lt >= T.aur ? 1 : 0; s = [0.98, 1.1, 1.2][n] + snap; y = [1120, 1150, 1190][n]; rot = [-0.05, 0.05, -0.03][n]; }
    const low = K(lt, 2.74, 2.9, 'power2.out');
    if (lt >= 2.74) { s = lerp(1.2, 0.82, low); y = lerp(1190, 820, low); }
    const browUp = K(lt, 0.78, 0.96, 'back.out(2.4)'), tired = K(lt, 2.1, 2.4), blink = [0.5, 1.5, 2.62].some((t) => lt > t && lt < t + 0.1) ? 0.55 : 0;
    const lookDown = K(lt, 2.8, 2.92) * (1 - K(lt, 3.1, 3.2));
    const talk = [T.beta, T.ek, T.aur, T.tablet, T.pehle, T.se, T.do, T.pade, T.hain].some((t) => lt > t && lt < t + 0.12) ? 0.55 : 0.04;
    IK.face(x, {
      x: X, y, s, rot,
      lidL: clamp(0.46 + tired * 0.12 + blink), lidR: clamp(0.46 - browUp * 0.28 + tired * 0.2 + blink),
      look: [lt > 2.8 && lt < 3.14 ? Math.sin((lt - 2.8) * 18) * 0.9 : 0, lookDown], browL: -0.06, browR: browUp * 0.95 - low * 0.5, tiltR: browUp * 0.16,
      mou: [0.2 + talk * 0.3 - tired * 0.2, 0.2 + talk * 0.3 - tired * 0.2], wob: [Math.sin(lt * 40) * talk * 0.1 + slam * Math.sin(lt * 60) * 0.5, -Math.sin(lt * 40) * talk * 0.1 - slam * Math.sin(lt * 60) * 0.5], mouth: talk,
      sweat: lt > 2.1 && lt < 2.74 ? (lt - 2.1) / 0.64 : -1,
    });
    // ---- "beta…" — a very small, very dry line under the raised eyebrow
    if (lt > T.beta && lt < 1.16) { const k = K(lt, T.beta, T.beta + 0.12, 'back.out(2)'); lettering('BETA…', 690, 1480, 220, '#fff', k, -0.04, F2.ring(lt, T.beta + 0.1, 0.06, 26, 7)); }
    // ---- three words
    WORDS.forEach((w, i) => { const t = lt - w.t, nx = WORDS[i + 1] ? WORDS[i + 1].t : 2.74; if (t < 0 || lt >= nx) return; const k = clamp(t / 0.1); lettering(w.s, 540, w.y, w.f, w.col, lerp(2.4, 1, E('power4.in')(k)), [-0.05, 0.05, -0.03][i], F2.ring(lt, w.t + 0.1, 0.12, 32, 8)); });
    // ---- do: the tablets
    if (lt > d1 - 0.14) {
      [[d1, 285, 1385, -0.13, 1], [d2, 800, 1410, 0.12, -1]].forEach(([t0, tx, ty, r, sd], i) => {
        const k = K(lt, t0 - 0.12, t0, 'power3.in'), w = F2.ring(lt, t0, 40, 34, 8), jit = lt > t0 ? Math.sin(lt * 88 + i * 2) * 5 : 0;
        if (k <= 0) return;
        const Y = lerp(2500, ty, k) + w;
        IK.arm(x, [tx - sd * 60, Y + 620], [tx - sd * 150, Y + 190], sd * 50, 170);
        tablet(i, lt, tx + jit, Y, r + jit * 0.002, 0.98, lt > t0 ? 1 : 0);
        fist(tx - sd * 262 + jit, Y + 40, sd);
      });
      const k = K(lt, d2 + 0.02, d2 + 0.14, 'power4.in');
      if (k > 0) lettering('PEHLE SE 2!', 540, 250, 220, '#ffd23f', lerp(2, 1, k), -0.03, F2.ring(lt, d2 + 0.14, 0.1, 32, 8));
    }
  };
});
