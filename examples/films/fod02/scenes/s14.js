//! canvas=gl bg=#f6e3b4
/* s14 · 35.58–39.22 · "Counter pe POS. Dine-in, takeaway… ek hi jagah."
   STYLE: 16-BIT FACTORY, a cross-section you can watch for an hour (216 × 384 art pixels, hard steps at 15 fps).
   · 0.14 the counter slides in   · 0.96 the POS drops on it like a boss, pixel dust, the whole building hops
   · 1.64 left wing switches on: DINE-IN, tables send plates down a belt    · 2.26 right wing: TAKEAWAY, bags come down another
   · 3.04 both belts reach the same funnel: one machine, one bill, EK HI JAGAH, lamps run round the frame */
G3.scene('s14', 3.64, ({ c, T }) => {
  const { clamp, lerp, R, E } = GF, x = c('gl'), U = 5;
  x.imageSmoothingEnabled = false;
  const px = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a) * U, Math.round(b) * U, Math.round(w) * U, Math.round(h) * U); };
  const C = { k: '#1b1430', w: '#fffaf0', y: '#ffc42e', o: '#f2762e', r: '#e0303a', g: '#2fc06e', G: '#1a8a4c', b: '#3f7cff', B: '#2848b0', t: '#159a95', T: '#0d6f70', s: '#f2b98a', n: '#8a4a22', N: '#5c2c12', l: '#c9d2e0', d: '#7d8aa3', c: '#f6e3b4', C: '#e6cb8c', p: '#ff5aa8' };
  const spr = (rows, a, b, m = {}) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(a + i, b + j, 1, 1, C[m[ch] || ch]); }));
  const PLATE = ['....oooo....', '..oorrgroo..', '.orrgorrgro.', 'llllllllllll', '.dllllllllld', '...dddddd...'];
  const BAG = ['...kk..kk...', '..k......k..', '.yyyyyyyyyy.', '.yyyyyyyyyy.', '.yyyrrrryyy.', '.yyyrwwryyy.', '.yyyrrrryyy.', '.yyyyyyyyyy.', '.oyyyyyyyyo.', '.oooooooooo.'];
  const MAN = (f) => ['..hhhhhh..', '.hhhhhhhh.', '.hssssssh.', '.sskssks..', '.ssssssss.', f ? '.ssskkss..' : '.sskkkks..', '..ssssss..', '.cccccccc.', 'scccccccs.', 'sccccccccs'].map((v) => v);
  const CHEF = ['..wwwwww..', '.wwwwwwww.', '.wwwwwwww.', '..wwwwww..', '..ssssss..', '..skssks..', '.kkssssk..', '..kkkkkk..', '.wwwwwwww.', 'swwwwwwwws'];

  // belts: conveyor lines as polylines in art pixels (left and right are mirrored)
  const LB = [[26, 118], [70, 118], [70, 168], [34, 168], [34, 214], [88, 214], [88, 246]], len = (P) => P.slice(1).reduce((a, q, i) => a + Math.abs(q[0] - P[i][0]) + Math.abs(q[1] - P[i][1]), 0), LL = len(LB);
  const along = (d, mir) => { let s = d; for (let i = 1; i < LB.length; i++) { const a = LB[i - 1], b = LB[i], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); if (s <= l) { const k = s / l, X = lerp(a[0], b[0], k); return [mir ? 216 - X : X, lerp(a[1], b[1], k)]; } s -= l; } return null; };
  const belt = (mir, on, f) => {
    for (let i = 1; i < LB.length; i++) {
      const a = LB[i - 1], b = LB[i], X = (v) => (mir ? 216 - v : v);
      if (a[1] === b[1]) { const x0 = Math.min(X(a[0]), X(b[0])) - 8, w = Math.abs(b[0] - a[0]) + 16; px(x0, a[1] + 8, w, 6, C.k); px(x0 + 1, a[1] + 9, w - 2, 4, on ? C.d : '#55506a'); for (let j = 0; j < w - 4; j += 6) px(x0 + 1 + ((j + (on ? f * 2 * (b[0] > a[0] !== mir ? 1 : -1) : 0) + 600) % (w - 4)), a[1] + 9, 2, 4, C.k); } else { const x0 = X(a[0]); px(x0 - 10, Math.min(a[1], b[1]) + 14, 2, Math.abs(b[1] - a[1]) - 6, C.k); px(x0 + 9, Math.min(a[1], b[1]) + 14, 2, Math.abs(b[1] - a[1]) - 6, C.k); }
    }
  };
  const room = (a, b, w, h, on, wall, floor) => { px(a, b, w, h, C.k); px(a + 2, b + 2, w - 4, h - 4, on ? wall : '#3a3358'); if (on) for (let i = 0; i < w - 4; i += 8) px(a + 2 + i, b + 2, 4, 3, 'rgba(255,255,255,.22)'); px(a + 2, b + h - 6, w - 4, 4, on ? floor : '#241f3d'); };

  return (lt) => {
    const t = Math.floor(lt * 30 + 1e-6) / 30, f = Math.floor(lt * 15);
    const POS = T.pos, DI = T.dinein, TA = T.takeaway, EK = T.ek;
    const drop = clamp((t - (POS - 0.2)) / 0.2), hit = t - POS, hop = hit > 0 && hit < 0.3 ? [4, 2, -2, -1, 1, 0][Math.floor(hit * 20)] || 0 : 0;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.translate(0, hop * U);
    // ---- sky, skyline, building shell
    px(0, -10, 216, 400, '#ffd98a');
    for (let i = 0; i < 12; i++) px(0, i * 10, 216, 10, i % 2 ? '#ffd27c' : '#ffdb92');
    const r = R(3);
    for (let i = 0; i < 14; i++) { const h = 20 + r() * 50; px(i * 16 - 2, 84 - h, 14, h + 20, '#f2b25e'); for (let j = 0; j < h / 8; j++) px(i * 16 + 2 + (j % 2) * 5, 88 - h + j * 8, 3, 3, r() > 0.4 ? '#fff2c0' : '#d98f3e'); }
    px(4, 74, 208, 306, C.k);
    px(7, 77, 202, 300, C.c);
    // roof sign
    px(28, 50, 160, 22, C.k);
    px(30, 52, 156, 18, C.r);
    D2.px(x, 'VERMA DHABA', 540, 273, 8, '#fff3d6', { align: 'c' });
    for (let i = 0; i < 20; i++) px(30 + i * 8, 70, 4, 3, (i + f) % 2 ? C.y : C.w);
    // ---- wings
    const dOn = t > DI, tOn = t > TA, both = t > EK;
    room(9, 80, 97, 152, dOn, '#159a95', C.n);
    room(110, 80, 97, 152, tOn, '#e2567f', C.n);
    const sign = (a, s, on, t0, col) => { const j = on && t - t0 < 0.14 ? (f % 2 ? 1 : -1) : 0; px(a + j, 86, 85, 18, C.k); px(a + 1 + j, 87, 83, 16, on ? col : '#4b4468'); D2.px(x, s, (a + 43 + j) * U, 90 * U, s.length > 7 ? 8 : 9, on ? C.k : '#6f688e', { align: 'c' }); };
    sign(15, 'DINE-IN', dOn, DI, C.y);
    sign(116, 'TAKEAWAY', tOn, TA, C.w);
    belt(false, dOn, f);
    belt(true, tOn, f);
    // people: diners at tables, riders at a window
    if (dOn) { [[14, 138, 'r'], [52, 182, 'b'], [14, 190, 'p']].forEach(([a, b, q], i) => { spr(MAN(f % 4 < 2), a, b - ((f + i) % 6 === 0 ? 1 : 0), { c: q, h: 'k' }); px(a - 2, b + 10, 16, 3, C.N); px(a - 1, b + 13, 2, 8, C.N); px(a + 11, b + 13, 2, 8, C.N); }); }
    if (tOn) { [[190, 138, 'g'], [152, 182, 'y'], [190, 190, 'b']].forEach(([a, b, q], i) => { spr(MAN(f % 4 > 1), a, b - ((f + i) % 5 === 0 ? 1 : 0), { c: q, h: i % 2 ? 'r' : 'k' }); px(a - 1, b + 10, 12, 11, C.k); px(a, b + 11, 10, 9, C[q]); }); }
    // goods on the belts
    const spd = 190;
    [[false, DI, PLATE, 6], [true, TA, BAG, 10]].forEach(([m, t0, S, h]) => { if (t < t0) return; for (let i = 0; i < 12; i++) { const d = (t - t0) * spd - i * 34 + 30; if (d < 0 || d > LL) continue; const p = along(d, m); if (p) spr(S, p[0] - 6, p[1] + 8 - h - ((f + i) % 3 === 0 ? 1 : 0)); } });
    // ---- the counter floor
    const ci = Math.round(lerp(120, 0, E('steps(6)')(clamp((t - 0.06) / 0.22))));
    px(9, 236, 198, 140, '#3f7cff');
    for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) px(9 + i * 12, 236 + j * 12, 11, 11, (i + j) % 2 ? '#3a72ee' : '#4a86ff');
    // funnel
    px(74, 234, 68, 5, C.k);
    for (let i = 0; i < 10; i++) px(78 + i * 2, 239 + i * 2, 60 - i * 4, 2, both && (i + f) % 3 === 0 ? C.y : C.l);
    px(9 - ci, 336, 198, 40, C.k);
    px(10 - ci, 337, 196, 6, '#ffb25a');
    px(10 - ci, 343, 196, 33, '#c97a3c');
    for (let i = 0; i < 10; i++) { px(14 + i * 20 - ci, 347, 16, 25, '#a85e28'); px(15 + i * 20 - ci, 348, 14, 2, '#e09a58'); }
    // ---- POS: big, cute, unstoppable
    if (drop > 0) {
      const y = Math.round(lerp(-120, 258, drop * drop)), sq = hit > 0 && hit < 0.1 ? 3 : 0, eat = both ? (f % 2) : 0;
      const X = 58 - sq - eat, W = 100 + sq * 2 + eat * 2;
      px(X - 2, y - 2 + sq, W + 4, 66 - sq, C.k);
      px(X, y + sq, W, 62 - sq, C.l);
      px(X, y + sq, W, 3, C.w);
      px(X + 5, y + 6 + sq, W - 10, 46, C.k);
      px(X + 7, y + 8 + sq, W - 14, 42 - sq, both ? C.g : '#123a66');
      if (t < EK) { const b = f % 14 === 0; px(X + 28, y + 20, 8, b ? 2 : 10, '#8fe8ff'); px(X + W - 36, y + 20, 8, b ? 2 : 10, '#8fe8ff'); px(X + 38, y + 36, W - 76, 3, '#8fe8ff'); px(X + 35, y + 33, 3, 3, '#8fe8ff'); px(X + W - 38, y + 33, 3, 3, '#8fe8ff'); } else { D2.px(x, '₹880'.replace('₹', 'RS '), 540, (y + 16) * U, 11, '#08301a', { align: 'c', bold: true }); D2.px(x, 'EK BILL', 540, (y + 35) * U, 6, '#eafff2', { align: 'c' }); }
      px(X + 12, y + 56, 26, 3, C.r);
      px(X + W - 24, y + 55, 4, 4, f % 4 < 2 ? C.g : C.G);
      px(X + W - 17, y + 55, 4, 4, f % 4 > 1 ? C.y : C.o);
      px(X + 20, y + 64, W - 40, 8, C.k);
      px(X + 22, y + 64, W - 44, 6, C.d);
      px(X - 8, y + 72, W + 16, 10, C.k);
      px(X - 6, y + 73, W + 12, 7, '#4d5b78');
      // the receipt
      if (both) { const L = Math.min(34, Math.floor((t - EK) * 110)); px(166, 322 - L, 24, L + 4, C.k); px(167, 323 - L, 22, L + 2, C.w); for (let i = 3; i < L - 1; i += 4) px(169, 323 - L + i, i % 8 ? 12 : 17, 1, C.d); px(160, 324, 36, 14, C.k); px(161, 325, 34, 12, '#4d5b78'); }
      // dust
      if (hit > 0 && hit < 0.4) for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, d = hit * (90 + (i % 5) * 40), z = Math.max(1, Math.round(6 - hit * 14)); px(108 + s * (50 + d) - z / 2, 332 - Math.sin(hit * 8) * (4 + (i % 4) * 5), z, z, i % 3 ? C.w : C.C); }
    }
    spr(CHEF, 22 - ci, 326 - (f % 8 < 4 ? 1 : 0));
    // ---- title tiles on the beat
    const big = (s, y, z, col, t0) => { if (t < t0) return; const k = t - t0 < 0.07 ? 1.35 : 1, w = D2.pxW(s, z * k); D2.pxBox(x, 540 - w / 2 - 34, y - 26, w + 68, 7 * z * k + 52, { bg: C.k, bd: C.y, hi: C.w, b: 8 }); D2.px(x, s, 540, y, z * k, col, { align: 'c' }); };
    if (t < DI) big('POS', 560, 26, C.y, POS);
    if (both) big('EK HI JAGAH', 560, 13, f % 4 < 2 ? C.y : C.w, EK);
    // marquee lamps round the building once everything is one
    if (both) { let n = 0; const lamp = (a, b) => { px(a, b, 4, 4, (n++ + f) % 3 ? '#8a5a1a' : C.y); }; for (let i = 0; i < 25; i++) lamp(6 + i * 8.3, 75); for (let i = 0; i < 36; i++) { lamp(4, 80 + i * 8.2); lamp(208, 80 + i * 8.2); } if (t - EK < 0.1) { x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(0, -50, 1080, 2000); } }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = 'rgba(30,10,0,.07)';
    for (let y = 0; y < 1920; y += 5) x.fillRect(0, y, 1080, 1);
  };
});
