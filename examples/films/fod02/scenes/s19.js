//! canvas=gl bg=#d8321f
/* s19 · 50.84–52.56 · "Aur ab… asli twist."
   STYLE: CUT PAPER, 1958. Scissors, four colours, vertigo.
   · 0.00 we fall down a paper spiral; a black paper waiter falls with us, still holding the tray
   · 0.34 (ab) the spiral stops dead … 0.70 (asli) it opens: an eye, and in the pupil a ringing tablet
   · 1.10 (twist) everything turns the other way, the colours swap, and the word itself is wrung like a towel */
G3.scene('s19', 1.72, ({ c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, x = c('gl'), PI = Math.PI;
  const BK = '#15100e', CR = '#f6ead2', RD = '#d8321f', OR = '#f28a1c';
  // paper grain, once
  const grain = document.createElement('canvas');
  grain.width = 540; grain.height = 960;
  { const g = grain.getContext('2d'), r = R(58); for (let i = 0; i < 5200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.12)'; g.fillRect(r() * 540, r() * 960, 1 + r() * 2, 1 + r() * 5); } for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 230 : 0},200,.09)`; g.beginPath(); const a = r() * 540, b = r() * 960, d = r() * 6.28; g.moveTo(a, b); g.lineTo(a + Math.cos(d) * 24, b + Math.sin(d) * 24); g.stroke(); } }

  /** spiral of scissored wedges: every ring is a polygon with a wrong edge */
  const spiral = (rot, zoom, a, b, arms = 2) => {
    x.fillStyle = a;
    x.fillRect(-700, -1100, 1400, 2200);
    const r = R(7), J = Array.from({ length: 400 }, () => (r() - 0.5) * 0.05);
    for (let m = 0; m < arms; m++) {
      const base = (m / arms) * 2 * PI + rot, IN = [], OUT = [];
      for (let i = 0; i <= 92; i++) { const th = i * 0.21, q = Math.exp(th * 0.2 + (zoom % 1) * 0.2 * 2 * PI * 0) * 9 * Math.exp((zoom % 1) * 0.628), an = base + th; IN.push([Math.cos(an) * q * (1 + J[i + m * 100]), Math.sin(an) * q * (1 + J[i + m * 100])]); const w = q * 1.36 * (1 + J[i + 50 + m * 100]); OUT.push([Math.cos(an) * w, Math.sin(an) * w]); }
      x.save();
      x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 22; x.shadowOffsetY = 14;
      x.fillStyle = b;
      x.beginPath();
      IN.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      OUT.reverse().forEach((p) => x.lineTo(...p));
      x.fill();
      x.restore();
    }
  };
  /** the falling waiter, nine pieces of black paper */
  const man = (X, Y, s, rot, k) => {
    x.save();
    x.translate(X, Y); x.rotate(rot); x.scale(s, s);
    const P = (pts, col = BK, sd = 1) => BASS.cut(x, pts, col, { seed: sd, j: 5, sh: 16 });
    const L = Math.sin(k) * 40;
    P([[-60, -120], [64, -130], [44, 70], [-40, 64]], BK, 1);
    P([[-40, 40], [-4, 50], [-70 - L, 240], [-130 - L, 226]], BK, 2);
    P([[2, 50], [44, 40], [130 + L, 190], [78 + L, 226]], BK, 3);
    P([[-130 - L, 222], [-66 - L, 236], [-92 - L, 268], [-176 - L, 250]], BK, 4);
    P([[78 + L, 222], [132 + L, 186], [186 + L, 206], [120 + L, 250]], BK, 5);
    P([[-56, -118], [-40, -70], [-190, -150 + L], [-206, -188 + L]], BK, 6);
    P([[60, -126], [52, -76], [190, -210 - L], [170, -250 - L]], BK, 7);
    P([[-36, -220], [34, -228], [46, -146], [-30, -138]], BK, 8);
    P([[-22, -116], [26, -120], [20, 30], [-18, 28]], CR, 9);
    P([[-20, -112], [22, -116], [2, -92]], RD, 10);
    P([[110, -262 - L], [262, -300 - L], [264, -282 - L], [116, -244 - L]], CR, 11);
    P([[150, -276 - L], [214, -330 - L], [244, -290 - L]], OR, 12);
    x.restore();
  };
  const tablet = (s, lt) => {
    x.save();
    x.rotate(Math.sin(lt * 70) * 0.05);
    x.scale(s, s);
    BASS.cut(x, [[-150, -104], [152, -110], [148, 106], [-146, 110]], BK, { seed: 3, j: 4, sh: 20 });
    BASS.cut(x, [[-126, -84], [128, -88], [124, 84], [-124, 88]], RD, { seed: 4, j: 3, sh: 0 });
    BASS.cut(x, [[-34, 30], [-28, -36], [0, -58], [30, -34], [36, 32]], CR, { seed: 5, j: 2, sh: 0 });
    BASS.cut(x, [[-12, 40], [12, 40], [4, 56], [-6, 56]], CR, { seed: 6, j: 1, sh: 0 });
    x.restore();
  };
  // ------------------------------------------------------------ the word, wrung like a towel: vertical slices of a texture, each turned by its own angle
  const word = document.createElement('canvas');
  word.width = 1000; word.height = 420;
  { const g = word.getContext('2d'), L = [['T', 20, -0.05], ['W', 190, 0.04], ['I', 470, -0.04], ['S', 570, 0.05], ['T', 780, -0.03]]; g.textBaseline = 'middle'; g.fillStyle = '#fff'; L.forEach(([ch, X, rt]) => { g.save(); g.translate(X + 90, 214); g.rotate(rt); g.font = `380px ${F2.POP.replace(/^.*?(['"])/, '$1')}`; g.restore(); }); g.font = '10px sans-serif'; }
  const paintWord = (col) => { const g = word.getContext('2d'); g.clearRect(0, 0, 1000, 420); F2.txt(g, 'TWIST', 500, 224, 400, { col, maxW: 970 }); };
  const wring = (Y, amt, ph, sx) => {
    const n = 100, w = 10;
    for (let i = 0; i < n; i++) {
      const u = i / n - 0.5, a = u * amt + ph, cs = Math.cos(a), hh = Math.max(3, Math.abs(cs) * 420);
      const front = cs > 0;
      x.globalAlpha = 1;
      x.drawImage(front ? word : word, i * w, 0, w, 420, (i * w - 500) * sx, Y - (front ? hh : hh) / 2 + Math.sin(a) * 34, w * sx + 1, hh);
      const sh = 1 - Math.abs(cs);
      if (sh > 0.05 && !front) { x.globalCompositeOperation = 'source-over'; }
    }
    x.globalAlpha = 1;
  };

  return (lt) => {
    const TW = T.twist, AS = T.asli, inv = lt >= TW;
    x.setTransform(1, 0, 0, 1, 0, 0);
    // rotation with inertia: fast, dead stop on "ab", creep, then hard reverse
    const a1 = lt < T.ab ? lt * 9 : T.ab * 9 + F2.ring(lt, T.ab, 0.16, 26, 7) + (lt - T.ab) * 0.6;
    const rot = inv ? -(lt - TW) * 11 * Math.exp(-(lt - TW) * 0.6) + 4 : a1, zm = lt * 1.4;
    const jit = F2.step(lt, 12) * 0.0;
    const sh = [T.ab, AS, TW].reduce((q, t) => (lt > t ? q + Math.exp(-(lt - t) * 12) : q), 0);
    x.translate(540 + Math.sin(lt * 90) * sh * 16, 860 + Math.cos(lt * 80) * sh * 18);
    x.save();
    const sc = 1.25 + (inv ? 0.2 * Math.exp(-(lt - TW) * 5) : 0);
    x.scale(sc, sc);
    spiral(rot + jit, zm, inv ? CR : RD, inv ? RD : OR);
    x.restore();
    // ---- the eye
    const op = K(lt, AS - 0.08, AS + 0.1, 'back.out(1.7)'), shut = K(lt, TW - 0.1, TW, 'power3.in'), e = op * (1 - shut);
    if (e > 0.01) {
      const w = 470, h = 300 * e, up = [], dn = [];
      for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; up.push([u * w, -h * (1 - u * u)]); dn.push([-u * w, h * (1 - u * u)]); }
      const r = R(4);
      for (let i = 0; i < 11; i++) { const u = (i / 10) * 2 - 1, X = u * w * 0.94, Y = -h * (1 - u * u) - 10; BASS.cut(x, [[X - 20, Y + 16], [X + 20, Y + 16], [X * 1.26 + r() * 14, Y - 110 * e]], BK, { seed: i + 20, j: 3, sh: 10 }); }
      BASS.cut(x, [...up, ...dn].map(([a, b]) => [a * 1.07, b * 1.13]), BK, { seed: 31, j: 5, sh: 30 });
      BASS.cut(x, [...up, ...dn], CR, { seed: 32, j: 4, sh: 0 });
      x.save();
      x.beginPath();
      [...up, ...dn].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      x.clip();
      const ci = (rad, col, sd) => BASS.cut(x, Array.from({ length: 22 }, (_, i) => [Math.cos((i / 22) * 2 * PI) * rad, Math.sin((i / 22) * 2 * PI) * rad]), col, { seed: sd, j: 4, sh: 12 });
      ci(262, OR, 40);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI + lt; BASS.cut(x, [[Math.cos(a) * 150, Math.sin(a) * 150], [Math.cos(a - 0.07) * 250, Math.sin(a - 0.07) * 250], [Math.cos(a + 0.07) * 250, Math.sin(a + 0.07) * 250]], RD, { seed: i + 60, j: 3, sh: 0 }); }
      ci(168, CR, 41);
      tablet(0.92 + F2.ring(lt, AS + 0.05, 0.2, 30, 7), lt);
      x.restore();
    }
    // ---- the fall
    if (lt < AS - 0.02) { const q = K(lt, 0, AS, 'power1.in'); man(Math.cos(-lt * 6) * 260 * (1 - q), Math.sin(-lt * 6) * 260 * (1 - q) - 40, lerp(2.3, 0.2, q), -lt * 7, lt * 22); }
    if (inv) { const q = lt - TW; man(Math.cos(q * 5 + 1) * (q * 1300), Math.sin(q * 5 + 1) * (q * 1300), 0.3 + q * 4, q * 12, lt * 22); }
    // ---- the word
    if (inv) {
      const q = lt - TW, k = K(lt, TW, TW + 0.34, 'power3.out'), amt = lerp(26, 0, k) + F2.ring(lt, TW + 0.34, 1.4, 20, 5), s = lerp(1.5, 1, K(lt, TW, TW + 0.12, 'power4.out'));
      x.save();
      x.rotate(-0.07 + F2.ring(lt, TW + 0.2, 0.06, 22, 6));
      BASS.cut(x, [[-560, -226], [580, -250], [560, 236], [-580, 252]], BK, { seed: 70, j: 12, sh: 40 });
      paintWord(q < 0.06 ? OR : CR);
      wring(0, amt, 0, s * 0.94);
      x.restore();
    } else if (lt > T.aur && lt < AS - 0.04) {
      // AUR / AB, two labels cut in a hurry
      [['AUR', T.aur, -560, -0.12, OR === OR ? CR : CR], ['AB…', T.ab, -330, 0.07, CR]].forEach(([s, t0, Y, r0, col], i) => { const k = K(lt, t0, t0 + 0.09, 'power4.out'); if (k <= 0) return; x.save(); x.translate(i ? 150 : -150, Y); x.rotate(r0); x.scale(lerp(2.2, 1, k), lerp(2.2, 1, k)); BASS.cut(x, [[-230, -110], [236, -124], [224, 112], [-240, 120]], BK, { seed: 80 + i, j: 10, sh: 24 }); F2.txt(x, s, 0, 8, 190, { col, maxW: 400 }); x.restore(); });
    } else if (lt > AS && lt < TW) { const k = K(lt, AS, AS + 0.09, 'power4.out'); x.save(); x.translate(0, -560); x.rotate(-0.06); x.scale(lerp(2.2, 1, k), lerp(2.2, 1, k)); BASS.cut(x, [[-360, -124], [366, -138], [350, 120], [-370, 132]], BK, { seed: 84, j: 10, sh: 24 }); F2.txt(x, 'ASLI', 0, 8, 250, { col: OR, maxW: 660 }); x.restore(); }
    // ---- one sheet of paper
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(grain, 0, 0, 1080, 1920);
  };
});
