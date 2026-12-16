//! canvas=gl bg=#f0395f
/* s09 · 18.14–20.96 · "Ab aap Verma ji ko bolo, 'mere app pe aa jao.'"
   STYLE: INK STORY, ligne claire, hard colour. A pitch meets a moustache.
   · 0.00 the salesman: mirror shades, forty teeth, a finger that grows into the lens on "aap"; VERMA DHABA is reflected in both lenses
   · 1.28 whip pan along the speech lines
   · 1.67–2.40 every word of his pitch arrives as a slab of solid ink and is bounced off Verma ji's moustache: MERE · APP · PE · AA JAO
   · 2.40 the last one hangs on the curl for a moment, and the moustache simply flicks it away */
G3.scene('s09', 2.82, ({ c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, x = c('gl'), L = '#140d1f';
  const { shape, brush, curve, hatch } = CV;

  // ------------------------------------------------------------ print backgrounds
  const rays = (cx, cy, a, b, rot, n = 18) => {
    x.fillStyle = a;
    x.fillRect(-200, -200, 1480, 2320);
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    x.fillStyle = b;
    for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos((i / n) * 6.2832) * 2600, Math.sin((i / n) * 6.2832) * 2600); x.lineTo(Math.cos(((i + 0.5) / n) * 6.2832) * 2600, Math.sin(((i + 0.5) / n) * 6.2832) * 2600); x.fill(); }
    x.restore();
  };

  // ------------------------------------------------------------ the salesman
  const SK = '#ffb28a', SH = '#7a2fd0';
  const salesman = (lt) => {
    const talk = [T.aap, T.verma, T.ji, T.ko, T.bolo].some((t) => lt > t - 0.02 && lt < t + 0.1) ? 1 : 0.25, nod = Math.sin(lt * 9) * 0.03;
    x.save();
    x.translate(540, 900 + Math.sin(lt * 9) * 12);
    x.rotate(nod - 0.05);
    x.scale(1.06, 1.06);
    // blazer, shirt, tie
    shape(x, [[-720, 1000], [-580, 720], [-280, 600], [0, 660], [280, 600], [580, 720], [720, 1000], [760, 1500], [-760, 1500]], '#1f35b8', L, 15);
    shape(x, [[-210, 600], [0, 1250], [210, 600], [110, 520], [-110, 520]], '#fffaf0', L, 13);
    shape(x, [[-46, 690], [46, 690], [78, 1060], [0, 1200], [-78, 1060]], '#ffd23f', L, 12);
    shape(x, [[-62, 640], [62, 640], [44, 730], [-44, 730]], '#f5a800', L, 12);
    [-1, 1].forEach((s) => { shape(x, [[s * 215, 590], [s * 370, 730], [s * 290, 850], [s * 60, 1320], [s * 30, 1260], [s * 120, 900]], '#3550e8', L, 12); });
    hatch(x, -560, 900, 8, 130, 34, 22, '#142384', 11, 3, 1.1);
    // neck and head
    shape(x, [[-150, 400], [-160, 600], [0, 690], [160, 600], [150, 400]], SH, L, 12);
    [-1, 1].forEach((s) => shape(x, [[s * 330, -60], [s * 400, -90], [s * 420, 20], [s * 380, 110], [s * 330, 110]], SK, L, 12));
    const hd = [[0, -470], [-210, -440], [-320, -280], [-345, -40], [-320, 180], [-230, 380], [-90, 500], [0, 520], [90, 500], [230, 380], [320, 180], [345, -40], [320, -280], [210, -440]];
    shape(x, hd, SK, null);
    x.save();
    x.beginPath();
    curve(x, hd, true);
    x.clip();
    x.fillStyle = SH;
    x.beginPath();
    curve(x, [[420, -500], [240, -380], [220, -100], [276, 80], [190, 260], [120, 560], [440, 560]], true);
    x.fill();
    x.restore();
    x.lineWidth = 14;
    x.strokeStyle = L;
    x.beginPath();
    curve(x, hd, true);
    x.stroke();
    // a quiff you could surf on
    shape(x, [[-350, -120], [-380, -330], [-300, -520], [-90, -660], [180, -690], [400, -600], [430, -470], [330, -440], [370, -300], [345, -120], [290, -300], [120, -360], [-120, -330], [-290, -300]], '#21103a', L, 14);
    for (let i = 0; i < 7; i++) brush(x, [[-280 + i * 50, -400 - i * 18], [-60 + i * 50, -560 - i * 10], [190 + i * 34, -600 + i * 14]], i % 2 ? '#ff4fa0' : '#6a4cff', 12);
    // shades with the target in both lenses
    [-1, 1].forEach((s) => {
      x.save();
      const ln = [[s * 24, -110], [s * 150, -140], [s * 300, -120], [s * 306, 0], [s * 220, 96], [s * 90, 88], [s * 28, 0]];
      x.beginPath();
      curve(x, ln, true);
      const g = x.createLinearGradient(0, -130, 0, 100);
      g.addColorStop(0, '#0a1440');
      g.addColorStop(1, '#19b6e6');
      x.fillStyle = g;
      x.fill();
      x.save();
      x.clip();
      x.translate(s * 165, -20);
      const z = 1 + lt * 0.35;
      x.scale(z, z);
      x.fillStyle = '#ffb347';
      x.fillRect(-84, -22, 168, 74);
      x.fillStyle = '#e0303a';
      x.fillRect(-96, -46, 192, 34);
      F2.txt(x, 'VERMA DHABA', 0, -28, 25, { maxW: 176 });
      x.fillStyle = L;
      x.fillRect(-20, 2, 40, 50);
      x.restore();
      x.fillStyle = 'rgba(255,255,255,.35)';
      x.beginPath();
      x.moveTo(s * 60 + ((lt * 260) % 220) * 0.6, -150);
      x.lineTo(s * 60 + ((lt * 260) % 220) * 0.6 + 44, -150);
      x.lineTo(s * 60 + ((lt * 260) % 220) * 0.6 - 26, 110);
      x.lineTo(s * 60 + ((lt * 260) % 220) * 0.6 - 70, 110);
      x.save();
      x.beginPath();
      curve(x, ln, true);
      x.clip();
      x.fillRect(s * 120 - 40 + Math.sin(lt * 4) * 30, -150, 26, 260);
      x.restore();
      x.lineWidth = 17;
      x.strokeStyle = L;
      x.beginPath();
      curve(x, ln, true);
      x.stroke();
      x.restore();
    });
    brush(x, [[-34, -92], [0, -110], [34, -92]], L, 24);
    brush(x, [[-20, 60], [-58, 150], [0, 176], [50, 156]], L, 15);
    // forty teeth
    const o = lerp(34, 92, talk);
    x.beginPath();
    curve(x, [[-200, 232], [-90, 262], [0, 268], [90, 262], [204, 226], [150, 262 + o], [0, 292 + o * 1.35], [-150, 268 + o]], true);
    x.fillStyle = '#5a0f26';
    x.fill();
    x.save();
    x.clip();
    x.fillStyle = '#fff';
    x.fillRect(-220, 220, 440, 88);
    x.strokeStyle = 'rgba(20,13,31,.4)';
    x.lineWidth = 5;
    for (let i = -7; i < 8; i++) { x.beginPath(); x.moveTo(i * 28, 220); x.lineTo(i * 27, 308); x.stroke(); }
    x.restore();
    x.lineWidth = 13;
    x.strokeStyle = L;
    x.stroke();
    // gleam
    const gl = Math.max(0, Math.sin((lt - 0.2) * 8)) ** 6;
    if (gl > 0.02) { x.save(); x.translate(120, 262); x.rotate(lt * 3); x.scale(gl, gl); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, r = i % 2 ? 22 : 120; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.restore(); }
    x.restore();
    // ---- the finger: it comes straight out of the page on "aap"
    const f = K(lt, T.aap - 0.12, T.aap + 0.06, 'back.out(1.9)'), w = F2.ring(lt, T.aap + 0.06, 0.1, 30, 6);
    if (f > 0) {
      x.save();
      x.translate(540, lerp(2300, 1490, f));
      x.scale((0.5 + f * 1.0) * (1 + w), (0.5 + f * 1.0) * (1 - w));
      x.rotate(-0.12 + Math.sin(lt * 11) * 0.04);
      shape(x, [[-250, 420], [-240, 120], [-120, 10], [120, 0], [250, 110], [270, 420]], '#3550e8', L, 13);
      shape(x, [[-210, 170], [-200, 30], [-60, -30], [100, -30], [215, 40], [225, 180]], '#fffaf0', L, 12);
      shape(x, [[-190, 60], [-230, -80], [-170, -190], [-30, -230], [120, -220], [210, -130], [200, 50], [0, 90]], SK, L, 13);
      [-120, -20, 80].forEach((v, i) => shape(x, [[v - 52, -20], [v - 56, -110], [v, -150], [v + 54, -110], [v + 50, -14], [v, 18]], i % 2 ? '#ffa479' : SK, L, 11));
      // the index comes straight at the lens: a fingertip as big as a plate
      shape(x, [[60, -210], [190, -210], [240, -60], [210, 60], [60, 70], [20, -60]], '#ffa479', L, 13);
      const tip = 1 + Math.sin(lt * 11) * 0.05;
      x.save();
      x.translate(130, 10);
      x.scale(tip, tip);
      shape(x, [[0, -128], [104, -92], [132, 10], [92, 112], [0, 140], [-92, 112], [-132, 10], [-104, -92]], SK, L, 15);
      shape(x, [[60, 120], [116, 20], [120, -50], [70, -96], [96, 0]], SH, null);
      [34, 62, 90].forEach((d) => { x.beginPath(); x.ellipse(-10, 20, d * 0.62, d * 0.8, 0.2, 0.5, 5.6); x.lineWidth = 6; x.strokeStyle = 'rgba(160,60,40,.55)'; x.stroke(); });
      x.restore();
      x.restore();
    }
  };

  // ------------------------------------------------------------ his words, as solid things with weight
  const MX = 560, MY = 1128;
  const WORDS = [
    { s: 'MERE', t: T.mere, f: 250, y: 620, col: '#ffffff', out: [1500, -260, 9], rot: -0.1 },
    { s: 'APP', t: T.app, f: 300, y: 1500, col: '#ffd23f', out: [1300, 2300, -8], rot: 0.08 },
    { s: 'PE', t: T.pe, f: 270, y: 760, col: '#7fe6ff', out: [-500, -200, 10], rot: -0.06 },
    { s: 'AA JAO!', t: T.aa, f: 270, y: 1280, col: '#ff5a7a', out: [1500, -300, 12], rot: 0.03 },
  ];
  const slab = (w, X, Y, s, rot, sx = 1, sy = 1) => {
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.scale(s * sx, s * sy);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    F2.fit(x, w.s, F2.POP, w.f, 860);
    for (let i = 26; i >= 0; i -= 3) { x.strokeStyle = x.fillStyle = L; x.lineWidth = 34; x.strokeText(w.s, i, i); }
    x.fillStyle = w.col;
    x.fillText(w.s, 0, 0);
    x.restore();
  };

  return (lt) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    const pan = K(lt, 1.28, 1.5, 'power3.inOut');
    const boom = WORDS.reduce((a, w) => { const t = lt - (w.t + 0.2); return t > 0 ? a + Math.exp(-t * 14) : a; }, 0);
    x.translate(Math.sin(lt * 90) * boom * 16, Math.cos(lt * 77) * boom * 14);
    if (pan < 1) {
      x.save();
      x.translate(-pan * 1500, 0);
      const z = lerp(1.22, 1, K(lt, 0, 0.3, 'power3.out')) + lt * 0.02;
      x.translate(540, 900);
      x.scale(z, z);
      x.translate(-540, -900);
      rays(540, 820, '#ff3d68', '#ff6a3c', lt * 0.35);
      D2.halftone(x, { x0: -100, y0: 900, x1: 1180, y1: 2000, step: 34, col: 'rgba(110,10,90,.5)', f: (u, v) => v });
      salesman(lt);
      x.restore();
    }
    if (pan > 0) {
      x.save();
      x.translate((1 - pan) * 1500, 0);
      const sp = WORDS.map((w) => lt - (w.t + 0.2));
      const hitL = F2.ring(lt, WORDS[0].t + 0.2, 0.9, 30, 6) + F2.ring(lt, WORDS[2].t + 0.2, 1, 30, 6), hitR = F2.ring(lt, WORDS[1].t + 0.2, 1, 30, 6) + F2.ring(lt, WORDS[3].t + 0.2, 0.7, 26, 5);
      const flick = K(lt, 2.6, 2.7, 'back.out(3)'), z = 1 + boom * 0.035;
      x.translate(540, 960);
      x.scale(z, z);
      x.translate(-540, -960);
      rays(540, 1000, '#ffb02e', '#ffc85a', -lt * 0.2);
      D2.halftone(x, { x0: -100, y0: 1050, x1: 1180, y1: 2000, step: 34, col: 'rgba(224,80,20,.4)', f: (u, v) => v });
      IK.face(x, { y: 900, s: 0.92, lidL: 0.42 + (sp.some((t) => t > -0.05 && t < 0.07) ? 0.4 : 0), lidR: 0.42 + (sp.some((t) => t > -0.05 && t < 0.07) ? 0.4 : 0), look: [lerp(-0.9, 0, K(lt, 2.3, 2.5)), 0.1], browL: 0.05 - boom * 0.1, browR: 0.05 + flick * 0.5, mou: [0.25 + flick * 0.5 - hitL * 0.6, 0.25 + flick * 0.9 - hitR * 0.6], wob: [hitL, hitR], rot: hitL * -0.02 + hitR * 0.02 });
      x.restore();
    }
    // ---- speech lines along the whip
    const wl = Math.sin(pan * Math.PI);
    if (wl > 0.02) { const r = R(6); for (let i = 0; i < 46; i++) { x.fillStyle = i % 4 ? `rgba(255,255,255,${wl * 0.8})` : `rgba(20,13,31,${wl})`; x.fillRect(-100, r() * 1920, 1300, 3 + r() * 16); } }
    // ---- the words fly, hit, and are returned to sender
    WORDS.forEach((w, i) => {
      const t = lt - w.t, fly = 0.2, last = i === 3;
      if (t < 0 || t > (last ? 0.62 : 0.6)) return;
      if (t < fly) {
        const k = E('power2.in')(t / fly), X = lerp(-260, MX - (i === 2 ? 60 : 0), k), Y = lerp(w.y, MY, k) - Math.sin(k * Math.PI) * 90;
        for (let j = 1; j < 4; j++) { x.globalAlpha = 0.18; slab(w, X - j * 90 * (0.3 + k), Y + j * 12, lerp(0.75, 1, k), w.rot); }
        x.globalAlpha = 1;
        slab(w, X, Y, lerp(0.75, 1, k), w.rot);
      } else {
        const hold = last ? 0.14 : 0.05, sq = Math.exp(-(t - fly) * 22);
        const b = Math.max(0, t - fly - hold), k = E('power1.in')(clamp(b / 0.28));
        const X = lerp(MX, w.out[0], k), Y = lerp(MY - 40, w.out[1], k) - Math.sin(k * Math.PI) * 260;
        slab(w, X, Y, lerp(1, 1.5, k), w.rot + k * w.out[2] * 0.28, 1 - sq * 0.4, 1 + sq * 0.3);
        if (t - fly < 0.12) { const q = (t - fly) / 0.12; D2.burst(x, MX - 30, MY, 90 + q * 260, 220 + q * 420, 15, { fill: `rgba(255,255,255,${1 - q})`, line: `rgba(20,13,31,${1 - q})`, lw: 12, seed: i + 4 }); }
      }
    });
  };
});
