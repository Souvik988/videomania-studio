// fod02 film library 4/4 — the hand-drawn worlds (2D canvas, seeded, pure functions of time)
//   curve(c, pts, close)        smooth Catmull-Rom path through points        IK.*   ligne-claire ink: Verma ji, close up and waist up
//   TR.*   Indian truck art: lettering, lotus, border, eyes                   PUP.*  kathputli string puppets
//   WAR.*  Warli wall figures                                                 BASS.* cut-paper title-sequence shapes
(function () {
  const { clamp, lerp, R, E } = GF;
  const PI = Math.PI;

  const curve = (c, pts, close = false, move = true) => {
    const n = pts.length, P = (i) => (close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    if (move) c.moveTo(...pts[0]);
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2);
      c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
    }
    if (close) c.closePath();
  };
  const shape = (c, pts, fill, line = '#140d1f', lw = 12) => { c.beginPath(); curve(c, pts, true); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
  const stroke = (c, pts, col, w) => { c.beginPath(); curve(c, pts); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  /** a swelling brush line: thin → fat → thin */
  const brush = (c, pts, col, w) => {
    const N = 30, out = [], n = pts.length - 1, at = (u) => { const q = u * n, i = Math.min(n - 1, Math.floor(q)), k = q - i, a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(n, i + 2)]; return [0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * k * k + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * k * k * k)); };
    for (let i = 0; i <= N; i++) out.push(at(i / N));
    c.fillStyle = col;
    c.beginPath();
    const L = [], Rr = [];
    out.forEach((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, h = (w / 2) * Math.sin(PI * clamp((i / N) * 0.94 + 0.03)) ** 0.7; L.push([p[0] + nx * h, p[1] + ny * h]); Rr.unshift([p[0] - nx * h, p[1] - ny * h]); });
    [...L, ...Rr].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.closePath();
    c.fill();
  };
  const hatch = (c, x, y, n, len, dx, dy, col, w, seed = 1, ang = -0.9) => { const r = R(seed); for (let i = 0; i < n; i++) { const a = ang + (r() - 0.5) * 0.25, l = len * (0.6 + r() * 0.6), X = x + dx * i + (r() - 0.5) * 8, Y = y + dy * i + (r() - 0.5) * 8; brush(c, [[X, Y], [X + Math.cos(a) * l * 0.5, Y + Math.sin(a) * l * 0.5 + 2], [X + Math.cos(a) * l, Y + Math.sin(a) * l]], col, w); } };

  // ==================================================================== INK — Verma ji
  const L = '#140d1f', SKIN = '#f58f5e', SHADE = '#b5346b', COOL = '#2b3bb0', CLOTH = '#f7b733', CLOTH2 = '#d9801a';
  /** one half of the moustache. side −1|1, up: how far the tip curls, j: wobble */
  const mouHalf = (c, side, up = 0, j = 0) => {
    const s = side, t = up * 70 + j * 60, o = (x, y) => [x * s, y];
    const top = [o(0, -8), o(70, -46), o(160, -40), o(250, -14 - t * 0.2), o(330, -40 - t * 0.7), o(372, -108 - t), o(350, -168 - t)], bot = [o(344, -140 - t), o(346, -88 - t * 0.9), o(300, 4 - t * 0.4), o(210, 52), o(110, 58), o(34, 40), o(0, 18)];
    c.beginPath();
    curve(c, top);
    c.lineTo(...bot[0]);
    curve(c, bot, false, false);
    c.closePath();
    c.fillStyle = '#1c1430';
    c.fill();
    c.strokeStyle = L;
    c.lineWidth = 9;
    c.lineJoin = 'round';
    c.stroke();
    // strand highlights in cobalt and cream
    for (let i = 0; i < 9; i++) { const u = i / 8, y0 = lerp(-26, 36, u); brush(c, [o(30 + i * 8, y0), o(130 + i * 12, y0 * 0.8 - 6), o(235 + i * 6, y0 * 0.5 - 6 - t * 0.2)], i % 3 === 1 ? '#f3d9c0' : '#4457d8', i % 3 === 1 ? 4 : 6); }
  };
  const eye = (c, x, y, s, { lid = 0.45, look = [0, 0], wide = 0 } = {}) => {
    c.save();
    c.translate(x, y);
    c.scale(s, 1);
    const h = 42 + wide * 20;
    c.beginPath();
    curve(c, [[-86, 6], [-40, -h], [30, -h * 1.02], [84, -2], [36, h * 0.72], [-40, h * 0.66]], true);
    c.fillStyle = '#fff6e6';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#3a1a10';
    c.beginPath();
    c.arc(look[0] * 34 * s, look[1] * 18, 31, 0, 7);
    c.fill();
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(look[0] * 34 * s, look[1] * 18, 16, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(look[0] * 34 * s + 11, look[1] * 18 - 12, 8, 0, 7);
    c.fill();
    // heavy lid
    c.fillStyle = SKIN;
    c.strokeStyle = L;
    c.lineWidth = 11;
    c.beginPath();
    const ly = lerp(-h - 14, h, lid);
    c.moveTo(-110, -90);
    c.lineTo(-110, ly + 4);
    c.quadraticCurveTo(0, ly - 12, 110, ly + 6);
    c.lineTo(110, -90);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
    c.strokeStyle = L;
    c.lineWidth = 11;
    c.beginPath();
    curve(c, [[-86, 6], [-40, -h], [30, -h * 1.02], [84, -2], [36, h * 0.72], [-40, h * 0.66]], true);
    c.stroke();
    brush(c, [[-78, 48], [-20, 76], [50, 62], [86, 34]], L, 9);
    brush(c, [[-56, 78], [0, 98], [52, 86]], SHADE, 8);
    c.restore();
  };
  /** extreme close-up, about 900 wide × 1250 tall around (x, y) = bridge of the nose */
  const face = (c, { x = 540, y = 860, s = 1, sx = 1, sy = 1, rot = 0, lidL = 0.45, lidR = 0.45, look = [0, 0], wide = 0, browL = 0, browR = 0, tiltL = 0, tiltR = 0, mou = [0, 0], wob = [0, 0], mouth = 0, sweat = -1, lt = 0, body = true } = {}) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s * sx, s * sy);
    c.lineJoin = c.lineCap = 'round';
    if (body) {
      shape(c, [[-760, 980], [-620, 700], [-330, 590], [0, 640], [330, 590], [620, 700], [760, 980], [760, 1500], [-760, 1500]], CLOTH, L, 15);
      shape(c, [[-210, 420], [-230, 640], [-120, 760], [0, 800], [120, 760], [230, 640], [210, 420]], SKIN, L, 13);
      c.save();
      c.beginPath();
      curve(c, [[-210, 420], [-230, 640], [-120, 760], [0, 800], [120, 760], [230, 640], [210, 420]], true);
      c.clip();
      c.fillStyle = COOL;
      c.beginPath();
      c.ellipse(0, 470, 330, 150, 0, 0, 7);
      c.fill();
      c.restore();
      brush(c, [[-30, 800], [-10, 1000], [-20, 1300]], L, 16);
      [880, 1000, 1120].forEach((yy) => { c.beginPath(); c.arc(26, yy, 13, 0, 7); c.fillStyle = '#fff6e6'; c.fill(); c.lineWidth = 7; c.strokeStyle = L; c.stroke(); });
      hatch(c, -520, 860, 9, 90, 34, 16, CLOTH2, 10, 3, 0.9);
      // red checked gamchha
      c.save();
      c.beginPath();
      curve(c, [[300, 560], [470, 560], [640, 690], [700, 1000], [690, 1500], [420, 1500], [400, 1000], [340, 720]], true);
      c.fillStyle = '#e0303a';
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(255,246,230,.85)';
      c.lineWidth = 15;
      for (let i = -6; i < 16; i++) { c.beginPath(); c.moveTo(220 + i * 66, 520); c.lineTo(300 + i * 66, 1500); c.stroke(); c.beginPath(); c.moveTo(250, 520 + i * 76); c.lineTo(780, 590 + i * 76); c.stroke(); }
      c.restore();
      c.lineWidth = 14;
      c.strokeStyle = L;
      c.stroke();
      c.restore();
    }
    // ears
    [-1, 1].forEach((k) => { shape(c, [[k * 372, -60], [k * 452, -100], [k * 486, -10], [k * 452, 100], [k * 384, 128]], SKIN, L, 13); brush(c, [[k * 402, -40], [k * 446, -30], [k * 430, 50], [k * 408, 76]], L, 10); });
    // head
    const hd = [[0, -560], [-200, -530], [-340, -400], [-390, -180], [-392, 60], [-350, 280], [-230, 450], [0, 520], [230, 450], [350, 280], [392, 60], [390, -180], [340, -400], [200, -530]];
    shape(c, hd, SKIN, null);
    c.save();
    c.beginPath();
    curve(c, hd, true);
    c.clip();
    // hard-edged shadow side
    c.fillStyle = SHADE;
    c.beginPath();
    curve(c, [[430, -600], [300, -420], [262, -180], [300, 20], [200, 180], [250, 330], [120, 470], [60, 560], [460, 560]], true);
    c.fill();
    c.fillStyle = '#ff6a4d';
    [[-250, 110], [250, 110]].forEach(([a, b]) => { c.globalAlpha = 0.55; c.beginPath(); c.ellipse(a, b, 96, 70, 0, 0, 7); c.fill(); });
    c.globalAlpha = 1;
    // stubble
    const r = R(9);
    for (let i = 0; i < 120; i++) { const a = r() * PI, d = 300 + r() * 180; c.strokeStyle = '#4b1a3a'; c.lineWidth = 5; const px = Math.cos(a) * d * 0.95, py = 70 + Math.sin(a) * d; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 4, py + 15); c.stroke(); }
    c.restore();
    // short greying hair
    shape(c, [[-398, -60], [-420, -260], [-360, -480], [-190, -610], [0, -640], [190, -610], [360, -480], [420, -260], [398, -60], [352, -190], [330, -330], [220, -420], [60, -452], [-120, -430], [-260, -400], [-330, -310], [-352, -180]], '#2a2140', L, 14);
    for (let i = 0; i < 17; i++) { const a = -2.75 + i * 0.145; brush(c, [[Math.cos(a) * 372, Math.sin(a) * 470 - 60], [Math.cos(a) * 396, Math.sin(a) * 520 - 66], [Math.cos(a) * 412, Math.sin(a) * 566 - 60]], i % 3 ? '#4a5ad0' : '#f3e2d2', i % 3 ? 8 : 10); }
    c.strokeStyle = L;
    c.lineWidth = 15;
    c.beginPath();
    curve(c, [[-392, 60], [-350, 280], [-230, 450], [0, 520], [230, 450], [350, 280], [392, 60]]);
    c.stroke();
    // forehead lines lift with the brows
    const bl = (browL + browR) / 2;
    [0, 1, 2].forEach((i) => brush(c, [[-190 + i * 14, -330 + i * 40 - bl * 26], [-60, -350 + i * 42 - bl * 40], [80, -344 + i * 42 - bl * 36], [200 - i * 16, -326 + i * 40 - bl * 22]], L, 8 + bl * 4));
    // eyes and brows
    eye(c, -158, -70, 1, { lid: lidL, look, wide });
    eye(c, 158, -70, -1, { lid: lidR, look: [look[0], look[1]], wide });
    [[-1, browL, tiltL], [1, browR, tiltR]].forEach(([k, b, t]) => { c.save(); c.translate(k * 160, -172 - b * 96); c.rotate(k * t); c.beginPath(); curve(c, [[-k * 120, 16], [-k * 60, -30], [k * 40, -44], [k * 138, -8], [k * 158, 30], [k * 60, 12], [-k * 50, 24]], true); c.fillStyle = '#1c1430'; c.fill(); c.lineWidth = 8; c.strokeStyle = L; c.stroke(); for (let i = 0; i < 6; i++) brush(c, [[-k * 96 + k * i * 40, 10], [-k * 70 + k * i * 40, -14], [-k * 40 + k * i * 40, -26]], '#4a5ad0', 6); c.restore(); });
    // nose
    c.beginPath();
    curve(c, [[-34, -90], [-52, 40], [-112, 110], [-96, 180], [-30, 196], [36, 198], [104, 176], [116, 104], [52, 40], [40, -80]]);
    c.fillStyle = '#ff7f52';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = SHADE;
    c.beginPath();
    c.ellipse(100, 110, 74, 160, 0.12, 0, 7);
    c.fill();
    c.restore();
    brush(c, [[-36, -80], [-54, 40], [-114, 108], [-98, 180], [-34, 196]], L, 15);
    brush(c, [[40, -40], [56, 44], [118, 104], [104, 178], [40, 198]], L, 15);
    brush(c, [[-40, 196], [0, 208], [44, 198]], L, 13);
    [[-52, 168], [56, 168]].forEach(([a, b]) => { c.fillStyle = L; c.beginPath(); c.ellipse(a, b, 23, 13, 0, 0, 7); c.fill(); });
    hatch(c, -20, 30, 5, 34, 3, 24, '#ffd2ae', 8, 4, -0.3);
    // mouth under the moustache
    if (mouth > 0.03) { const h = mouth * 120; c.beginPath(); curve(c, [[-110, 286], [0, 270], [110, 286], [84, 290 + h * 0.7], [0, 300 + h], [-84, 290 + h * 0.7]], true); c.fillStyle = '#5a0f26'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff6e6'; c.fillRect(-90, 268, 180, 34); c.fillStyle = '#f2607a'; c.beginPath(); c.ellipse(0, 320 + h * 0.9, 60, 40, 0, 0, 7); c.fill(); c.restore(); c.lineWidth = 12; c.strokeStyle = L; c.stroke(); } else brush(c, [[-90, 300], [0, 314], [90, 298]], L, 12);
    brush(c, [[-70, 372 + mouth * 70], [0, 388 + mouth * 70], [70, 372 + mouth * 70]], L, 9);
    c.save();
    c.translate(0, 236);
    mouHalf(c, -1, mou[0], wob[0]);
    mouHalf(c, 1, mou[1], wob[1]);
    c.restore();
    if (sweat >= 0) { const yy = -420 + sweat * 520; c.fillStyle = '#7fd6ff'; c.strokeStyle = L; c.lineWidth = 9; c.beginPath(); c.moveTo(306, yy); c.bezierCurveTo(262, yy + 70, 270, yy + 116, 306, yy + 116); c.bezierCurveTo(344, yy + 116, 350, yy + 70, 306, yy); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(292, yy + 78, 8, 16, 0.3, 0, 7); c.fill(); }
    c.restore();
  };
  /** an arm in a rolled mustard sleeve with a big hand gripping something; from shoulder (a) to wrist (b) */
  const arm = (c, a, b, bend = 60, w = 120, grip = null) => {
    const m = [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])) * bend, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])) * bend];
    const tube = (P, ww, col) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = L; c.lineWidth = ww + 24; c.beginPath(); curve(c, P); c.stroke(); c.strokeStyle = col; c.lineWidth = ww; c.beginPath(); curve(c, P); c.stroke(); };
    tube([m, [lerp(m[0], b[0], 0.6), lerp(m[1], b[1], 0.6)], b], w * 0.7, SKIN);
    tube([a, [lerp(a[0], m[0], 0.6), lerp(a[1], m[1], 0.6)], [lerp(m[0], b[0], 0.1), lerp(m[1], b[1], 0.1)]], w, CLOTH);
    hatch(c, m[0] - 20, m[1] - 10, 5, 46, 12, 10, CLOTH2, 9, 6, 1.2);
    if (grip) grip(c, b);
  };
  const IK = { face, arm, eye, mouHalf, L, SKIN, SHADE, COOL, CLOTH };

  // ==================================================================== TRUCK ART
  const CL = ['#ffd21f', '#e8232f', '#15a04a', '#ff6fb0', '#22c3e6', '#ffffff'];
  const lotus = (c, x, y, s, col = 0, rot = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    [[1.2, 7, 60, 0], [0.8, 7, 46, 1], [0.4, 5, 34, 2]].forEach(([sp, n, len, k]) => { for (let i = 0; i < n; i++) { const a = -PI / 2 + lerp(-sp, sp, i / (n - 1)); c.save(); c.rotate(a + PI / 2); c.fillStyle = CL[(col + k) % 5]; c.strokeStyle = '#16102a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-20, -len * 0.5, -10, -len * 0.9, 0, -len); c.bezierCurveTo(10, -len * 0.9, 20, -len * 0.5, 0, 0); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -len * 0.25); c.lineTo(0, -len * 0.72); c.stroke(); c.restore(); } });
    c.restore();
  };
  const rosette = (c, x, y, r, n, k, spin = 0) => { c.save(); c.translate(x, y); c.rotate(spin); for (let j = 3; j > 0; j--) for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * 2 * PI + (j % 2) * (PI / n)); c.fillStyle = CL[(k + j) % 5]; c.strokeStyle = '#16102a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, (-r * j) / 3.4, (r / n) * 1.7, r * 0.26, 0, 0, 7); c.fill(); c.stroke(); c.restore(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.13, 0, 7); c.fill(); c.stroke(); c.restore(); };
  const lettering = (c, str, x, y, size, { maxW = 900, fill = '#ffd21f', side = '#e8232f', line = '#16102a', rot = 0, s = 1, dots = true } = {}) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const f = F2.fit(c, str, F2.POP, size, maxW);
    for (let i = Math.ceil(f * 0.11); i > 0; i -= 3) { c.fillStyle = c.strokeStyle = i > f * 0.07 ? line : side; c.lineWidth = f * 0.07; c.strokeText(str, i * 0.8, i); c.fillText(str, i * 0.8, i); }
    c.strokeStyle = line;
    c.lineWidth = f * 0.17;
    c.strokeText(str, 0, 0);
    c.strokeStyle = '#fff';
    c.lineWidth = f * 0.07;
    c.strokeText(str, 0, 0);
    const g = c.createLinearGradient(0, -f * 0.4, 0, f * 0.4);
    g.addColorStop(0, '#fff3a0');
    g.addColorStop(0.5, fill);
    g.addColorStop(0.52, '#ff9a1f');
    g.addColorStop(1, fill);
    c.fillStyle = g;
    c.fillText(str, 0, 0);
    if (dots) { c.save(); c.globalCompositeOperation = 'source-atop'; c.restore(); }
    c.restore();
  };
  /** the full painted frame; off = marching offset of the diamonds */
  const frame = (c, off = 0, o = {}) => {
    const W = o.W || 1080, H = o.H || 1920;
    c.save();
    [['#16102a', 0], ['#e8232f', 10], ['#ffd21f', 44], ['#16102a', 64]].forEach(([col, i]) => { c.strokeStyle = col; c.lineWidth = i === 10 ? 60 : 18; c.strokeRect(i + 9, i + 9, W - 2 * i - 18, H - 2 * i - 18); });
    const run = (x0, y0, dx, dy, len) => { const n = Math.floor(len / 72); for (let i = -1; i <= n; i++) { const d = ((i * 72 + off) % len + len) % len, x = x0 + dx * d, y = y0 + dy * d; c.save(); c.translate(x, y); c.rotate(PI / 4); c.fillStyle = CL[(i + 1) % 2 ? 2 : 5]; c.strokeStyle = '#16102a'; c.lineWidth = 4; c.fillRect(-15, -15, 30, 30); c.strokeRect(-15, -15, 30, 30); c.fillStyle = '#e8232f'; c.fillRect(-6, -6, 12, 12); c.restore(); } };
    run(36, 36, 1, 0, W - 72);
    run(W - 36, 36, 0, 1, H - 72);
    run(W - 36, H - 36, -1, 0, W - 72);
    run(36, H - 36, 0, -1, H - 72);
    c.restore();
  };
  const TR = { lotus, rosette, lettering, frame, CL };

  // ==================================================================== KATHPUTLI
  /** a string puppet hanging from (hx, hy) control bar. o: {x, y (chest), sw (swing), col, col2, turban, face, hold(c), jig (0..1 jerk of the arms)} */
  const puppet = (c, { x, y, s = 1, sw = 0, jig = 0, col = '#e8232f', col2 = '#ffd21f', turban = '#15a04a', hold = null, strings = [], mou = true, skin = '#b9683a', armL = 0.6, armR = 0.6 } = {}) => {
    c.save();
    c.translate(x, y);
    c.rotate(sw);
    c.scale(s, s);
    c.lineJoin = c.lineCap = 'round';
    const ol = (w = 7) => { c.strokeStyle = '#1a0b10'; c.lineWidth = w; c.stroke(); };
    // skirt, the part that twirls
    const fl = Math.sin(sw * 9 + jig * 4) * 26;
    c.beginPath();
    c.moveTo(-58, 60);
    c.quadraticCurveTo(-120, 210, -170 + fl, 330);
    for (let i = 0; i <= 6; i++) c.quadraticCurveTo(-150 + i * 56 + fl, 372, -118 + i * 56 + fl, 332);
    c.quadraticCurveTo(120, 210, 58, 60);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    ol(9);
    c.save();
    c.clip();
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? col2 : '#fff'; c.beginPath(); c.arc(-160 + i * 42 + fl * 0.8, 292, 13, 0, 7); c.fill(); }
    c.strokeStyle = col2;
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(-240, 250);
    c.quadraticCurveTo(0, 300, 260, 250);
    c.stroke();
    for (let i = -2; i < 3; i++) { c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 8; c.beginPath(); c.moveTo(i * 18, 70); c.lineTo(i * 64 + fl, 330); c.stroke(); }
    c.restore();
    // torso
    c.beginPath();
    c.roundRect(-64, -62, 128, 140, 34);
    c.fillStyle = col2;
    c.fill();
    ol(9);
    c.fillStyle = col;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, -30 + i * 36, 9, 0, 7); c.fill(); }
    // arms as two wooden sticks each
    [[-1, armL], [1, armR]].forEach(([k, a]) => { const up = a + jig * 0.9, ex = k * (70 + Math.cos(up) * 76), ey = -34 + Math.sin(-up + 1.2) * 74, hx = ex + k * Math.cos(up * 1.5) * 74, hy = ey - Math.sin(up * 1.5) * 82; [[k * 62, -38, ex, ey, col, 34], [ex, ey, hx, hy, skin, 25]].forEach(([a0, b0, a1, b1, cc, w]) => { c.strokeStyle = '#1a0b10'; c.lineWidth = w + 14; c.beginPath(); c.moveTo(a0, b0); c.lineTo(a1, b1); c.stroke(); c.strokeStyle = cc; c.lineWidth = w; c.stroke(); }); c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 23, 0, 7); c.fill(); ol(7); strings.push([k, hx, hy]); if (k > 0 && hold) { c.save(); c.translate(hx, hy); hold(c); c.restore(); } });
    // carved head
    c.beginPath();
    curve(c, [[0, -226], [-58, -206], [-74, -146], [-58, -92], [0, -62], [58, -92], [74, -146], [58, -206]], true);
    c.fillStyle = skin;
    c.fill();
    ol(9);
    [[-28, -154], [28, -154]].forEach(([a, b]) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(a, b, 19, 13, 0, 0, 7); c.fill(); ol(5); c.fillStyle = '#1a0b10'; c.beginPath(); c.arc(a, b + 1, 8, 0, 7); c.fill(); c.lineWidth = 8; c.beginPath(); c.arc(a, b - 6, 25, 3.6, 5.8); c.strokeStyle = '#1a0b10'; c.stroke(); });
    c.beginPath();
    c.moveTo(0, -148);
    c.lineTo(10, -116);
    c.lineTo(-8, -114);
    c.lineWidth = 6;
    c.stroke();
    if (mou) { c.fillStyle = '#1a0b10'; c.beginPath(); c.moveTo(0, -108); c.bezierCurveTo(-30, -118, -50, -104, -66, -128); c.bezierCurveTo(-58, -88, -24, -88, 0, -98); c.bezierCurveTo(24, -88, 58, -88, 66, -128); c.bezierCurveTo(50, -104, 30, -118, 0, -108); c.fill(); } else { c.fillStyle = '#e8232f'; c.beginPath(); c.ellipse(0, -96, 15, 8, 0, 0, 7); c.fill(); }
    // turban
    c.beginPath();
    curve(c, [[-86, -178], [-76, -238], [0, -270], [78, -238], [88, -178], [0, -200]], true);
    c.fillStyle = turban;
    c.fill();
    ol(9);
    c.strokeStyle = col2;
    c.lineWidth = 10;
    [[-66, -184, -20, -254], [-14, -198, 40, -252], [40, -196, 74, -220]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 12, (b + e) / 2, d, e); c.stroke(); });
    c.fillStyle = col2;
    c.beginPath();
    c.moveTo(0, -262);
    c.quadraticCurveTo(30, -330, 6, -350);
    c.quadraticCurveTo(-26, -320, 0, -262);
    c.fill();
    ol(6);
    strings.push([0, 0, -262]);
    c.restore();
    return strings;
  };
  const PUP = { puppet };

  // ==================================================================== WARLI
  const CH = '#fbf1de';
  /** a dancer made of two triangles. limbs swing with ph. o.hand: draws something at the right hand */
  const warli = (c, x, y, s, ph = 0, { rot = 0, col = CH, aL = null, aR = null, seed = 1, legs = 0.5, big = false } = {}) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    c.fillStyle = c.strokeStyle = col;
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = 6;
    const w = Math.sin(ph) * 6;
    c.beginPath();
    c.moveTo(-32 + w * 0.4, -74);
    c.lineTo(32 + w * 0.4, -74);
    c.lineTo(w * 0.2, -36);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(w * 0.2, -38);
    c.lineTo(25, 0);
    c.lineTo(-25, 0);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(w * 0.7, -98, 17, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(w * 0.7 - 15, -112, 8, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(w * 0.5, -76);
    c.lineTo(w * 0.6, -84);
    c.stroke();
    const k = Math.sin(ph * 2) * legs;
    [[-1, k], [1, -k]].forEach(([q, l]) => { c.beginPath(); c.moveTo(q * 13, 0); c.lineTo(q * (20 + l * 18), 30); c.lineTo(q * (16 + l * 30), 62); c.lineTo(q * (16 + l * 30) + 14, 62); c.stroke(); });
    const l = aL || [-58, -52], r = aR || [58, -52];
    [[-30, l], [30, r]].forEach(([q, p]) => { c.beginPath(); c.moveTo(q + w * 0.4, -72); c.lineTo((q + p[0]) / 2 + (q < 0 ? -8 : 8), (p[1] - 72) / 2 + 12); c.lineTo(p[0], p[1]); c.stroke(); });
    c.restore();
  };
  const wTree = (c, x, y, s, g = 1, seed = 3) => { const r = R(seed); c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = CH; c.lineCap = 'round'; const br = (x0, y0, a, l, w) => { if (l < 14 || w < 1) return; const x1 = x0 + Math.cos(a) * l * g, y1 = y0 + Math.sin(a) * l * g; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (l < 50) for (let i = 0; i < 4; i++) { const q = i / 4, lx = lerp(x0, x1, q), ly = lerp(y0, y1, q); c.lineWidth = 3; [-0.8, 0.8].forEach((d) => { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a + d) * 14 * g, ly + Math.sin(a + d) * 14 * g); c.stroke(); }); } br(x1, y1, a - 0.35 - r() * 0.3, l * 0.72, w * 0.66); br(x1, y1, a + 0.35 + r() * 0.3, l * 0.72, w * 0.66); }; br(0, 0, -PI / 2, 110, 11); c.restore(); };
  const wHut = (c, x, y, s, g = 1) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = CH; c.lineWidth = 5; c.lineCap = 'round'; const n = Math.ceil(15 * g); for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(-105 + i * 15, 0); c.lineTo(-105 + i * 15, -96); c.stroke(); } c.beginPath(); c.moveTo(-112, 0); c.lineTo(-112, -98); c.lineTo(112, -98); c.lineTo(112, 0); c.stroke(); for (let i = 0; i < Math.ceil(12 * g); i++) { c.beginPath(); c.moveTo(-150 + i * 27, -92); c.lineTo(i * 7 - 38, -196); c.stroke(); } c.beginPath(); c.moveTo(-158, -90); c.lineTo(-40, -200); c.lineTo(40, -200); c.lineTo(158, -90); c.closePath(); c.stroke(); c.fillStyle = '#7d3219'; c.fillRect(-26, -70, 52, 70); c.strokeRect(-26, -70, 52, 70); c.restore(); };
  /** rows of rice-paste dots and triangles, drawn on along their length */
  const wBorder = (c, y, p, flip = 1) => { c.fillStyle = CH; const n = 30; for (let i = 0; i < n * p; i++) { const x = 30 + i * 36; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 18, y - 26 * flip); c.lineTo(x + 36, y); c.fill(); c.beginPath(); c.arc(x + 18, y + 18 * flip, 5, 0, 7); c.fill(); } c.fillRect(24, y + 32 * flip, 1032 * p, 5); };
  const mudWall = (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8d3b20'); g.addColorStop(0.5, '#a0482a'); g.addColorStop(1, '#6f2c15'); c.fillStyle = g; c.fillRect(0, 0, W, H); const r = R(31); for (let i = 0; i < 420; i++) { c.strokeStyle = r() > 0.5 ? 'rgba(255,190,140,.07)' : 'rgba(40,8,0,.1)'; c.lineWidth = 8 + r() * 34; c.lineCap = 'round'; const x = r() * W, y = r() * H, a = (r() - 0.5) * 1.3, l = 80 + r() * 260; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 34, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } for (let i = 0; i < 1500; i++) { c.strokeStyle = r() > 0.4 ? 'rgba(240,200,140,.3)' : 'rgba(30,8,0,.35)'; c.lineWidth = 1 + r() * 2; const x = r() * W, y = r() * H, a = r() * 6.28, l = 4 + r() * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } const v = c.createRadialGradient(W / 2, H * 0.45, 200, W / 2, H / 2, H * 0.7); v.addColorStop(0, 'rgba(255,170,90,.2)'); v.addColorStop(1, 'rgba(20,4,0,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H); };
  const WAR = { man: warli, tree: wTree, hut: wHut, border: wBorder, mudWall, CH };

  // ==================================================================== cut paper (Bass)
  /** scissored polygon: straight, slightly wrong edges, hard little shadow */
  const cutp = (c, pts, col, { seed = 1, j = 6, sh = 12 } = {}) => { const r = R(seed), P = pts.map(([x, y]) => [x + (r() - 0.5) * j * 2, y + (r() - 0.5) * j * 2]); const path = () => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); }; c.save(); if (sh) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = sh; c.shadowOffsetX = sh * 0.4; c.shadowOffsetY = sh * 0.7; } c.fillStyle = col; path(); c.fill(); c.restore(); };
  const BASS = { cut: cutp };

  window.CV = { curve, shape, stroke, brush, hatch };
  window.IK = IK;
  window.TR = TR;
  window.PUP = PUP;
  window.WAR = WAR;
  window.BASS = BASS;
})();
