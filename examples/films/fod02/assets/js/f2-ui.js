// fod02 film library 3/4 — UI: every screen in the film, each designed as a different product and alive (pure functions of t)
//   phones 390×844     UI.menu (QR dine-in, maroon + gold)   UI.wa (WhatsApp bill)   UI.insight (night menu intelligence)
//                      UI.user (customer app)   UI.resto (owner's restaurant app)   UI.rider (night map)
//   landscape          UI.kds 1280×720 (kitchen display)   UI.pos 1280×800   UI.other 1024×768 (somebody else's app)
//                      UI.web 1280×800   UI.dash 1280×800 (master dashboard, on the web)
//   UI.brands[]        {name, short, a, b, ink, logo} — "sab aapke brand mein": every product takes {br: index}
(function () {
  const { clamp, lerp, R, E } = GF;
  const { bolt } = F2;
  const P = (s) => `900 ${s}px 'Poppins ExtraBold'`, I = (w, s) => `${w} ${s}px Inter,Arial`, M = (s) => `700 ${s}px 'JB Mono'`;
  const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } };
  const tx = (c, s, x, y, f, col, al = 'left') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y); };
  const ft = (c, s, x, y, font, size, maxW, col, al = 'left') => { let z = size; c.font = font(z); const w = c.measureText(s).width; if (w > maxW) { z = Math.floor((z * maxW) / w); c.font = font(z); } c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y); };
  const pic = (c, n, x, y, w, h, rot = 0) => { const im = T3.img(n); if (!im.ready) return; const k = Math.min(w / im.width, h / im.height); c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.drawImage(im, (-im.width * k) / 2, (-im.height * k) / 2, im.width * k, im.height * k); c.restore(); };
  const back = E('back.out(1.8)'), out = E('power3.out');
  const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const status = (c, col, t = '9:04') => { tx(c, t, 30, 34, I(700, 15), col); c.fillStyle = col; for (let i = 0; i < 4; i++) c.fillRect(296 + i * 6, 32 - i * 3, 4, 3 + i * 3); rr(c, 330, 21, 28, 13, 4, col); };

  // ------------------------------------------------------------------ brands
  const brands = [
    { name: 'Verma Dhaba', short: 'VD', a: '#e8452b', b: '#ffb32e', ink: '#2a0d06', paper: '#fff4e2', logo: 'flame' },
    { name: 'Dosa Junction', short: 'DJ', a: '#0d8a5f', b: '#c8f25a', ink: '#03241a', paper: '#effbe9', logo: 'leaf' },
    { name: 'Biryani Bhai', short: 'BB', a: '#6a2bd9', b: '#ffcf33', ink: '#170636', paper: '#f4edff', logo: 'crown' },
    { name: 'Chai Adda', short: 'CA', a: '#0f6fd6', b: '#ff8a3c', ink: '#04203f', paper: '#eaf4ff', logo: 'cup' },
  ];
  const logo = (c, kind, x, y, s, col) => {
    c.save();
    c.translate(x, y);
    c.scale(s / 50, s / 50);
    c.fillStyle = c.strokeStyle = col;
    c.lineWidth = 8;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    if (kind === 'flame') { c.moveTo(0, -42); c.bezierCurveTo(34, -10, 38, 10, 24, 30); c.bezierCurveTo(12, 46, -14, 46, -26, 28); c.bezierCurveTo(-36, 10, -22, -2, -16, -16); c.bezierCurveTo(-8, -8, -4, -4, -2, 4); c.bezierCurveTo(6, -8, 6, -24, 0, -42); c.fill(); }
    if (kind === 'leaf') { c.moveTo(-32, 30); c.bezierCurveTo(-40, -20, 0, -40, 36, -36); c.bezierCurveTo(40, 8, 12, 36, -32, 30); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-30, 28); c.quadraticCurveTo(0, 0, 24, -24); c.stroke(); }
    if (kind === 'crown') { c.moveTo(-38, 26); c.lineTo(-42, -20); c.lineTo(-18, 2); c.lineTo(0, -34); c.lineTo(18, 2); c.lineTo(42, -20); c.lineTo(38, 26); c.closePath(); c.fill(); }
    if (kind === 'cup') { c.roundRect(-30, -14, 48, 44, 12); c.fill(); c.beginPath(); c.arc(22, 6, 12, -1.4, 1.4); c.stroke(); c.beginPath(); c.moveTo(-14, -24); c.quadraticCurveTo(-4, -32, -12, -42); c.moveTo(6, -24); c.quadraticCurveTo(16, -32, 8, -42); c.lineWidth = 6; c.stroke(); }
    c.restore();
  };
  const DISH = { paneer: ['Paneer Tikka', 240], butter: ['Butter Chicken', 320], biryani: ['Chicken Biryani', 280], dosa: ['Masala Dosa', 120], lassi: ['Mango Lassi', 80] };

  // ================================================================== 1 · QR menu at the table: maroon, gold rules, big plates
  /** o.add: 0..1 the add tap · o.send: 0..1 the order leaving · o.scan 0..1 camera view → menu */
  const menu = (c, t, o = {}) => {
    const scan = o.scan ?? 1;
    const g = c.createLinearGradient(0, 0, 0, 844);
    g.addColorStop(0, '#4a0f16');
    g.addColorStop(1, '#22060a');
    c.fillStyle = g;
    c.fillRect(0, 0, 390, 844);
    status(c, '#ffe2b0');
    tx(c, 'Verma Dhaba', 195, 92, "400 44px 'Instrument Serif'", '#ffdf9e', 'center');
    c.strokeStyle = 'rgba(255,207,120,.55)';
    c.lineWidth = 1.5;
    [[40, 112], [222, 350]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a + (a > 100 ? 8 : 0), 116); c.lineTo(b + 48 > 350 ? 350 : b + 48, 116); c.stroke(); });
    rr(c, 152, 100, 86, 32, 16, '#ffcf78');
    tx(c, 'Table 4', 195, 122, I(900, 15), '#3a0a10', 'center');
    const add = o.add || 0, rows = [['paneer', 'Tandoor se, dhuen wala'], ['butter', 'Makhan maar ke'], ['biryani', 'Handi mein dum']];
    rows.forEach(([n, d], i) => {
      const k = out(clamp((t - 0.05 - i * 0.07) / 0.3)), y = 152 + i * 172;
      c.save();
      c.globalAlpha = k;
      c.translate(0, (1 - k) * 60);
      rr(c, 20, y, 350, 158, 26, 'rgba(255,214,150,.1)');
      c.strokeStyle = 'rgba(255,207,120,.35)';
      c.lineWidth = 1.5;
      c.stroke();
      pic(c, n, 28, y + 8, 138, 142, i === 0 ? Math.sin(t * 2) * 0.05 + add * 0.4 : 0);
      ft(c, DISH[n][0], 180, y + 44, P, 23, 180, '#fff1d6');
      tx(c, d, 180, y + 68, I(500, 13.5), '#d9ad8d');
      tx(c, inr(DISH[n][1]), 180, y + 120, P(26), '#ffcf78');
      const on = i === 0 && add > 0.5, pz = i === 0 ? 1 - Math.sin(clamp(add) * Math.PI) * 0.16 : 1;
      c.save();
      c.translate(318, y + 111);
      c.scale(pz, pz);
      rr(c, -40, -20, 80, 40, 20, on ? '#37c871' : '#ffcf78');
      tx(c, on ? '2 ✓' : 'Add +', 0, 6, I(900, 16), on ? '#04230f' : '#3a0a10', 'center');
      c.restore();
      c.restore();
    });
    const send = o.send || 0, up = back(clamp((add - 0.5) * 2.4));
    if (up > 0) {
      const y = 844 - up * 118;
      rr(c, 18, y, 354, 84, 30, '#ffcf78');
      if (send < 0.5) { tx(c, '2 item · ₹480', 44, y + 35, I(800, 15), '#5a2a08'); tx(c, 'Kitchen ko bhejo', 44, y + 62, P(21), '#3a0a10'); rr(c, 306, y + 17, 50, 50, 25, '#3a0a10'); tx(c, '➜', 331, y + 50, I(900, 22), '#ffcf78', 'center'); } else tx(c, 'Order bhej diya ✓', 195, y + 52, P(25), '#3a0a10', 'center');
    }
    if (scan < 1) {
      // camera viewfinder while the code is being read
      c.save();
      c.globalAlpha = 1 - clamp((scan - 0.8) / 0.2);
      c.fillStyle = '#0b0c0f';
      c.fillRect(0, 0, 390, 844);
      status(c, '#fff');
      tx(c, 'QR scan karo', 195, 130, P(27), '#fff', 'center');
      const z = 118;
      c.strokeStyle = '#ffcf33';
      c.lineWidth = 8;
      c.lineCap = 'round';
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { c.beginPath(); c.moveTo(195 + a * z, 400 + b * (z - 44)); c.lineTo(195 + a * z, 400 + b * z); c.lineTo(195 + a * (z - 44), 400 + b * z); c.stroke(); });
      if (o.qr) o.qr(c, 195, 400, 176);
      c.fillStyle = 'rgba(255,207,51,.85)';
      c.fillRect(195 - z, 400 - z + ((t * 1.7) % 1) * 2 * z, 2 * z, 4);
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(195, 728, 36, 0, 7);
      c.stroke();
      c.restore();
    }
  };

  // ================================================================== 2 · KITCHEN DISPLAY 1280×720 — huge, readable from the tawa
  /** tickets: [{src:'Table 4', kind:'table|counter|online', items:[[n,name]], t0 (arrival), done}] */
  const KC = { table: '#37e08b', counter: '#35b6ff', online: '#ff9d2e' }, KL = { table: 'TABLE', counter: 'COUNTER', online: 'ONLINE' };
  const kds = (c, t, o = {}) => {
    c.fillStyle = '#0a0d10';
    c.fillRect(0, 0, 1280, 720);
    c.fillStyle = '#141a1f';
    c.fillRect(0, 0, 1280, 78);
    logo(c, 'flame', 46, 39, 24, '#ff7a22');
    tx(c, 'KITCHEN', 84, 53, P(38), '#fff');
    const L = o.tickets || [];
    const cnt = L.filter((k) => t >= k.t0 && !(k.done && t > k.done)).length;
    rr(c, 1010, 16, 250, 46, 23, '#222b33');
    tx(c, cnt + ' order', 1135, 49, P(28), '#37e08b', 'center');
    tx(c, o.clock || '21:04', 980, 50, M(30), '#8fa3b0', 'right');
    const cols = o.cols || 4, W = (1280 - 24 * (cols + 1)) / cols;
    L.forEach((k, i) => {
      if (t < k.t0) return;
      const a = t - k.t0, p = back(clamp(a / 0.28)), gone = k.done && t > k.done ? E('power3.in')(clamp((t - k.done) / 0.25)) : 0;
      if (gone >= 1) return;
      const slot = k.slot ?? i, x = 24 + slot * (W + 24), y = 102 - gone * 760, col = KC[k.kind], fl = a < 0.5 ? (Math.floor(a * 14) % 2 ? 0.5 : 0) : 0, H = 590;
      c.save();
      c.translate(x + W / 2, y + H / 2);
      c.scale(lerp(0.6, 1, p), lerp(0.6, 1, p));
      c.translate(-W / 2, -H / 2);
      c.globalAlpha = clamp(a / 0.08);
      rr(c, 0, 0, W, H, 22, fl ? '#f4fff8' : '#18212a');
      rr(c, 0, 0, W, 106, [22, 22, 0, 0], col);
      ft(c, k.src, 20, 52, P, 40, W - 40, '#04120a');
      tx(c, KL[k.kind], 20, 88, I(900, 22), 'rgba(4,18,10,.75)');
      const sec = Math.floor((k.age || 0) + a * (o.speed || 1)), mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
      tx(c, `${mm}:${ss}`, W - 18, 90, M(30), '#04120a', 'right');
      k.items.forEach(([n, s], j) => { const q = clamp((a - 0.12 - j * 0.07) / 0.16); if (q <= 0) return; c.globalAlpha = q; rr(c, 14, 124 + j * 88, W - 28, 76, 14, '#222e39'); tx(c, n, 34, 176 + j * 88, P(40), col); ft(c, s, 84, 173 + j * 88, (z) => I(800, z), 28, W - 112, '#fff'); });
      c.globalAlpha = clamp(a / 0.08);
      const tl = o.timer ? clamp((sec % 60) / 60 + 0.12) : clamp(a / 4 + 0.1);
      rr(c, 18, H - 104, W - 36, 16, 8, '#2a3742');
      rr(c, 18, H - 104, (W - 36) * tl, 16, 8, col);
      rr(c, 18, H - 72, W - 36, 54, 16, k.ready && t > k.ready ? col : '#2a3742');
      tx(c, k.ready && t > k.ready ? 'READY ✓' : 'Ban raha hai', W / 2, H - 36, P(24), k.ready && t > k.ready ? '#04120a' : '#b9c8d2', 'center');
      c.restore();
    });
    if (o.off) { c.fillStyle = `rgba(0,0,0,${o.off})`; c.fillRect(0, 0, 1280, 720); }
  };

  // ================================================================== 3 · somebody else's order tablet 1024×768
  const other = (c, t, o = {}) => {
    const k = 0.5 + 0.5 * Math.sin(t * 16);
    const g = c.createRadialGradient(512, 340, 40, 512, 384, 760);
    g.addColorStop(0, '#ff3a3a');
    g.addColorStop(1, '#9c0712');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 768);
    for (let i = 0; i < 4; i++) { const p = (t * 1.1 + i / 4) % 1; c.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.4})`; c.lineWidth = 10; c.beginPath(); c.arc(512, 260, 70 + p * 420, 0, 7); c.stroke(); }
    c.save();
    c.translate(512, 260);
    c.rotate(Math.sin(t * 38) * 0.16 * (o.ring ?? 1));
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(-74, 50);
    c.bezierCurveTo(-52, 30, -62, -70, 0, -78);
    c.bezierCurveTo(62, -70, 52, 30, 74, 50);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, 66, 18, 0, 7);
    c.arc(0, -84, 13, 0, 7);
    c.fill();
    c.restore();
    tx(c, 'NAYA ORDER', 512, 468, P(104), '#fff', 'center');
    rr(c, 152, 506, 720, 86, 24, 'rgba(0,0,0,.28)');
    tx(c, 'Customer:  ● ● ● ● ● ●', 512, 561, I(800, 36), '#ffd2d2', 'center');
    rr(c, 152, 616, 720, 104, 30, `rgba(255,255,255,${0.82 + k * 0.18})`);
    tx(c, 'ACCEPT', 512, 688, P(56), '#b30a16', 'center');
    rr(c, 28, 24, 250, 54, 27, 'rgba(0,0,0,.3)');
    tx(c, 'Kisi aur ka app', 153, 60, I(800, 24), '#fff', 'center');
  };

  // ================================================================== 4 · counter POS 1280×800 — cream, big thumbs
  const posUI = (c, t, o = {}) => {
    c.fillStyle = '#f6efe2';
    c.fillRect(0, 0, 1280, 800);
    const mode = o.mode || 0;
    rr(c, 24, 22, 780, 84, 24, '#e6dac3');
    const sx = lerp(30, 417, mode);
    rr(c, sx, 28, 381, 72, 20, '#17130f');
    tx(c, 'DINE-IN', 220, 79, P(38), mode < 0.5 ? '#ffcf33' : '#8c7f68', 'center');
    tx(c, 'TAKEAWAY', 608, 79, P(38), mode >= 0.5 ? '#ffcf33' : '#8c7f68', 'center');
    const L = ['paneer', 'butter', 'biryani', 'dosa', 'lassi', 'paneer'];
    L.forEach((n, i) => { const x = 24 + (i % 3) * 264, y = 128 + Math.floor(i / 3) * 326, hit = o.hit === i ? 0.94 : 1; c.save(); c.translate(x + 126, y + 152); c.scale(hit, hit); rr(c, -126, -152, 252, 304, 30, '#fff'); pic(c, n, -100, -138, 200, 180); ft(c, DISH[n][0], 0, 92, P, 26, 226, '#17130f', 'center'); tx(c, inr(DISH[n][1]), 0, 130, P(28), '#e8452b', 'center'); c.restore(); });
    rr(c, 826, 22, 430, 756, 34, '#17130f');
    tx(c, mode < 0.5 ? 'Table 4' : 'Takeaway #18', 856, 84, P(38), '#fff');
    const rows = [['2', 'Paneer Tikka', 480], ['1', 'Butter Chicken', 320], ['1', 'Mango Lassi', 80]];
    let tot = 0;
    rows.forEach(([n, s, p], i) => { const k = clamp((t - 0.1 - i * 0.16) / 0.16); if (k <= 0) return; tot += p * out(k); c.globalAlpha = k; rr(c, 848, 112 + i * 100, 386, 86, 20, '#2a241d'); tx(c, n, 872, 168 + i * 100, P(34), '#ffcf33'); tx(c, s, 914, 166 + i * 100, I(800, 25), '#fff'); tx(c, inr(p), 1216, 167 + i * 100, I(800, 25), '#cdbfa8', 'right'); c.globalAlpha = 1; });
    tx(c, 'Total', 856, 560, I(700, 28), '#a79a85');
    tx(c, inr(tot), 1228, 566, P(62), '#fff', 'right');
    const pz = 1 - (o.press || 0) * 0.05;
    c.save();
    c.translate(1041, 690);
    c.scale(pz, pz);
    rr(c, -192, -66, 384, 132, 34, o.press ? '#1faa5a' : '#37e08b');
    tx(c, 'BILL BHEJO', 0, 18, P(46), '#04230f', 'center');
    c.restore();
  };

  // ================================================================== 5 · WhatsApp: the bill lands in the chat
  const wa = (c, t, o = {}) => {
    c.fillStyle = '#efe7dd';
    c.fillRect(0, 0, 390, 844);
    c.save();
    c.globalAlpha = 0.07;
    const r = R(44);
    for (let i = 0; i < 60; i++) { c.strokeStyle = '#3a2a10'; c.lineWidth = 2; c.beginPath(); const x = r() * 390, y = 100 + r() * 700; if (i % 3 === 0) c.arc(x, y, 8 + r() * 8, 0, 6); else if (i % 3 === 1) c.roundRect(x, y, 20, 14, 4); else { c.moveTo(x, y); c.lineTo(x + 12, y - 16); c.lineTo(x + 22, y); } c.stroke(); }
    c.restore();
    c.fillStyle = '#0b6156';
    c.fillRect(0, 0, 390, 108);
    status(c, '#fff');
    rr(c, 50, 54, 44, 44, 22, '#fff');
    logo(c, 'flame', 72, 76, 17, '#e8452b');
    tx(c, 'Verma Dhaba', 106, 74, I(800, 18), '#fff');
    tx(c, 'online', 106, 94, I(500, 13), '#bfe5dd');
    tx(c, '‹', 24, 88, I(600, 34), '#fff');
    rr(c, 92, 128, 206, 32, 12, '#d8eefb');
    tx(c, 'Shukravaar, 9:46 PM', 195, 149, I(600, 13), '#4c6472', 'center');
    const land = o.land ?? 0.1, a = t - land, k = back(clamp(a / 0.26));
    if (a > 0) {
      c.save();
      c.translate(20, 186);
      c.scale(k, k);
      rr(c, 0, 0, 316, 420, [6, 22, 22, 22], '#fff');
      rr(c, 10, 10, 296, 296, 16, '#fff6e6');
      c.fillStyle = '#b3202c';
      tx(c, 'VERMA DHABA', 158, 52, P(26), '#b3202c', 'center');
      [['2 × Paneer Tikka', '₹480'], ['1 × Butter Chicken', '₹320'], ['1 × Mango Lassi', '₹80']].forEach(([s, p], i) => { tx(c, s, 28, 96 + i * 36, I(700, 16), '#3a2a18'); tx(c, p, 288, 96 + i * 36, I(800, 16), '#3a2a18', 'right'); });
      c.setLineDash([6, 6]);
      c.strokeStyle = '#c9b48c';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(28, 196);
      c.lineTo(288, 196);
      c.stroke();
      c.setLineDash([]);
      tx(c, 'TOTAL', 28, 250, P(26), '#17130f');
      tx(c, '₹880', 288, 252, P(38), '#17130f', 'right');
      tx(c, 'Dhanyavaad! Phir aaiyega.', 158, 288, I(600, 14), '#8a7553', 'center');
      rr(c, 10, 316, 296, 58, 14, '#f0f2f4');
      rr(c, 22, 326, 34, 38, 6, '#e8352b');
      tx(c, 'PDF', 39, 350, I(900, 12), '#fff', 'center');
      tx(c, 'Bill-047.pdf', 68, 343, I(800, 16), '#17212b');
      tx(c, '1 page', 68, 362, I(500, 12), '#7b8894');
      tx(c, '9:46 PM', 250, 402, I(500, 12), '#8b98a3', 'right');
      const rd = a > 0.42 ? '#34b7f1' : '#9aa7b1';
      c.strokeStyle = rd;
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      [0, 8].forEach((d) => { c.beginPath(); c.moveTo(262 + d, 397); c.lineTo(268 + d, 403); c.lineTo(280 + d, 389); c.stroke(); });
      c.restore();
    }
    const k2 = back(clamp((a - 0.5) / 0.24));
    if (k2 > 0) { c.save(); c.translate(372, 700); c.scale(k2, k2); rr(c, -214, -54, 214, 62, [22, 22, 6, 22], '#d9fdd3'); tx(c, 'Wah bhaiya! 👌', -194, -15, I(700, 21), '#17212b'); c.restore(); }
    rr(c, 14, 770, 306, 52, 26, '#fff');
    tx(c, 'Message', 40, 803, I(500, 17), '#9aa7b1');
    rr(c, 328, 770, 52, 52, 26, '#0b8f74');
    tx(c, '➤', 355, 804, I(900, 20), '#fff', 'center');
  };

  // ================================================================== 6 · menu intelligence at night (owner's phone)
  const insight = (c, t, o = {}) => {
    const g = c.createLinearGradient(0, 0, 0, 844);
    g.addColorStop(0, '#0d1230');
    g.addColorStop(1, '#05060f');
    c.fillStyle = g;
    c.fillRect(0, 0, 390, 844);
    status(c, '#cfd8ff', '23:41');
    tx(c, 'Aaj ki raat', 24, 88, P(31), '#fff');
    tx(c, 'Shukravaar · 128 order', 24, 114, I(600, 15), '#8e9ad0');
    const n = out(clamp(t / 0.8));
    rr(c, 20, 134, 350, 128, 26, '#19215a');
    tx(c, 'Kamaai', 44, 172, I(700, 16), '#aab6ff');
    tx(c, inr(42860 * n), 44, 232, P(50), '#fff');
    const L = [['biryani', 14200, '#ffcf33'], ['butter', 11800, '#ff7a4a'], ['paneer', 9400, '#37e08b'], ['dosa', 4100, '#6fa8ff'], ['lassi', 2300, '#c08bff']];
    tx(c, 'Kaunsi dish kamaati hai?', 24, 304, P(20), '#fff');
    L.forEach(([d, v, col], i) => { const k = out(clamp((t - 0.2 - i * 0.08) / 0.45)), y = 320 + i * 82; rr(c, 20, y, 350, 72, 20, i === 0 ? '#2a2a14' : '#11163a'); pic(c, d, 26, y + 5, 64, 62); tx(c, DISH[d][0], 100, y + 28, I(800, 16), '#fff'); rr(c, 100, y + 42, 180, 14, 7, '#232a5c'); rr(c, 100, y + 42, 180 * (v / 14200) * k, 14, 7, col); tx(c, inr(v * k), 360, y + 34, P(17), col, 'right'); });
    rr(c, 20, 742, 350, 78, 22, '#3a1220');
    tx(c, 'Karela Fry', 44, 776, I(800, 18), '#ffb3bf');
    tx(c, '1 order · bas jagah gher raha', 44, 802, I(600, 14), '#d98896');
    tx(c, '₹140', 350, 790, P(22), '#ff6b81', 'right');
  };

  // ================================================================== 7 · customer app (takes a brand)
  const user = (c, t, o = {}) => {
    const b = brands[o.br || 0];
    c.fillStyle = b.paper;
    c.fillRect(0, 0, 390, 844);
    const g = c.createLinearGradient(0, 0, 390, 420);
    g.addColorStop(0, b.a);
    g.addColorStop(1, b.b);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(390, 0);
    c.lineTo(390, 356);
    c.quadraticCurveTo(195, 440, 0, 356);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.restore();
    status(c, '#fff');
    rr(c, 22, 58, 50, 50, 16, '#fff');
    logo(c, b.logo, 47, 83, 19, b.a);
    ft(c, b.name, 84, 92, P, 27, 280, '#fff');
    pic(c, o.hero || ['biryani', 'dosa', 'biryani', 'lassi'][o.br || 0], 70, 116, 250, 236, Math.sin(t * 1.4) * 0.06 + (1 - out(clamp(t / 0.5))) * 1.6);
    tx(c, 'Bhook lagi hai?', 195, 452, P(31), b.ink, 'center');
    ['butter', 'paneer', 'dosa'].forEach((n, i) => { const k = back(clamp((t - 0.1 - i * 0.07) / 0.3)), x = 20 + i * 122; c.save(); c.translate(x + 54, 556); c.scale(k, k); rr(c, -54, -76, 108, 158, 24, '#fff'); pic(c, n, -44, -70, 88, 84); ft(c, DISH[n][0], 0, 34, (z) => I(800, z), 14, 96, b.ink, 'center'); tx(c, inr(DISH[n][1]), 0, 62, P(19), b.a, 'center'); c.restore(); });
    const tr = clamp((t - 0.3) / 0.9);
    rr(c, 20, 660, 350, 156, 28, b.ink);
    tx(c, 'Raste mein hai', 42, 700, P(22), '#fff');
    tx(c, Math.max(4, Math.round(22 - tr * 14)) + ' min', 348, 700, P(22), b.b, 'right');
    rr(c, 42, 744, 306, 10, 5, 'rgba(255,255,255,.2)');
    rr(c, 42, 744, 306 * lerp(0.15, 0.75, tr), 10, 5, b.b);
    pic(c, 'rider', 42 + 306 * lerp(0.15, 0.75, tr) - 34, 704, 68, 74);
    tx(c, b.name + ' ka apna rider', 42, 796, I(600, 14), 'rgba(255,255,255,.75)');
  };

  // ================================================================== 8 · restaurant app (owner's phone): live floor
  const resto = (c, t, o = {}) => {
    const b = brands[o.br || 0];
    c.fillStyle = '#101418';
    c.fillRect(0, 0, 390, 844);
    status(c, '#fff');
    tx(c, 'Live floor', 22, 86, P(30), '#fff');
    rr(c, 262, 60, 108, 36, 18, b.a);
    tx(c, '● LIVE', 316, 84, I(900, 15), '#fff', 'center');
    rr(c, 20, 110, 350, 330, 28, '#1a2129');
    for (let i = 0; i < 9; i++) {
      const x = 76 + (i % 3) * 118, y = 172 + Math.floor(i / 3) * 104, on = [0, 1, 3, 4, 5, 7].includes(i), hot = i === 3, p = hot ? 1 + Math.sin(t * 9) * 0.06 : 1;
      c.save();
      c.translate(x, y);
      c.scale(p, p);
      c.fillStyle = on ? (hot ? b.b : b.a) : '#2d3742';
      c.beginPath();
      c.roundRect(-38, -30, 76, 60, 18);
      c.fill();
      c.fillStyle = on ? 'rgba(255,255,255,.5)' : '#3b4754';
      [[-26, -42], [10, -42], [-26, 34], [10, 34]].forEach(([a, d]) => { c.beginPath(); c.roundRect(a, d, 18, 8, 4); c.fill(); });
      tx(c, 'T' + (i + 1), 0, 9, P(24), on ? (hot ? b.ink : '#fff') : '#7a8896', 'center');
      c.restore();
    }
    tx(c, 'Menu · ek tap', 22, 486, P(22), '#fff');
    [['paneer', 0.5], ['butter', 9], ['biryani', 9]].forEach(([n, off], i) => { const y = 504 + i * 84, is = t < off; rr(c, 20, y, 350, 74, 20, '#1a2129'); pic(c, n, 28, y + 6, 62, 62); tx(c, DISH[n][0], 102, y + 34, I(800, 18), is ? '#fff' : '#75828f'); tx(c, is ? 'Available' : 'Band — har jagah', 102, y + 57, I(700, 14), is ? '#37e08b' : '#ff6b81'); const k = clamp((t - off) / 0.12); rr(c, 292, y + 20, 62, 34, 17, is ? '#37e08b' : '#46525f'); c.fillStyle = '#fff'; c.beginPath(); c.arc(lerp(337, 309, off > 5 ? 0 : k), y + 37, 13, 0, 7); c.fill(); });
    rr(c, 20, 762, 350, 62, 22, b.a);
    tx(c, '₹42,860 aaj', 195, 802, P(26), '#fff', 'center');
  };

  // ================================================================== 9 · rider app: night map, one giant instruction
  const riderUI = (c, t, o = {}) => {
    const b = brands[o.br || 0];
    c.fillStyle = '#0e1526';
    c.fillRect(0, 0, 390, 844);
    c.save();
    c.translate(195, 520);
    c.transform(1, 0, -0.18, 0.62, 0, 0);
    c.rotate(-0.5);
    c.translate(0, (t * 90) % 120);
    c.strokeStyle = '#26324f';
    c.lineWidth = 24;
    for (let i = -8; i < 9; i++) { c.beginPath(); c.moveTo(-900, i * 120); c.lineTo(900, i * 120); c.stroke(); c.beginPath(); c.moveTo(i * 150, -1100); c.lineTo(i * 150, 1100); c.stroke(); }
    const r = R(7);
    for (let i = -7; i < 8; i++) for (let j = -5; j < 6; j++) { c.fillStyle = r() > 0.8 ? '#163a33' : '#18213a'; c.fillRect(j * 150 + 18, i * 120 + 18, 114, 84); }
    c.restore();
    c.lineCap = c.lineJoin = 'round';
    const path = () => { c.beginPath(); c.moveTo(195, 560); c.lineTo(195, 400); c.quadraticCurveTo(195, 350, 250, 330); c.lineTo(330, 300); };
    c.strokeStyle = b.a;
    c.lineWidth = 26;
    path();
    c.stroke();
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.setLineDash([2, 22]);
    c.lineDashOffset = -t * 60;
    path();
    c.stroke();
    c.setLineDash([]);
    pic(c, 'rider', 135, 500, 120, 130);
    rr(c, 18, 50, 354, 132, 30, b.a);
    c.strokeStyle = '#fff';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(58, 150);
    c.lineTo(58, 112);
    c.quadraticCurveTo(58, 94, 78, 94);
    c.lineTo(112, 94);
    c.moveTo(96, 74);
    c.lineTo(116, 94);
    c.lineTo(96, 114);
    c.stroke();
    tx(c, '80 m', 144, 112, P(46), '#fff');
    tx(c, 'Station Road', 146, 148, I(700, 19), 'rgba(255,255,255,.85)');
    rr(c, 0, 648, 390, 220, 36, '#fff');
    tx(c, 'Order #129', 28, 700, P(27), '#0e1526');
    tx(c, '₹480 · Paid ✓', 28, 728, I(700, 17), '#1faa5a');
    rr(c, 296, 672, 66, 66, 33, '#e7f6ec');
    tx(c, '✆', 329, 717, I(900, 32), '#1faa5a', 'center');
    const s = out(clamp((t - 0.35) / 0.5));
    rr(c, 24, 756, 342, 66, 33, b.b);
    tx(c, 'Pahunch gaya', 212, 797, P(20), b.ink, 'center');
    c.fillStyle = b.a;
    c.beginPath();
    c.arc(58 + s * 30, 789, 27, 0, 7);
    c.fill();
    tx(c, '➜', 58 + s * 30, 797, I(900, 22), '#fff', 'center');
  };

  // ================================================================== 10 · website 1280×800 — editorial, huge type
  const web = (c, t, o = {}) => {
    const b = brands[o.br || 0];
    c.fillStyle = b.paper;
    c.fillRect(0, 0, 1280, 800);
    c.fillStyle = '#dfd9ce';
    c.fillRect(0, 0, 1280, 52);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(30 + i * 26, 26, 8, 0, 7); c.fill(); });
    rr(c, 320, 11, 640, 30, 15, '#fff');
    tx(c, b.name.toLowerCase().replace(' ', '') + '.in', 640, 32, I(700, 16), '#5d554b', 'center');
    c.save();
    c.beginPath();
    c.rect(0, 52, 1280, 748);
    c.clip();
    const sy = -E('power2.inOut')(clamp((t - 0.45) / 0.6)) * 150;
    c.translate(0, sy);
    logo(c, b.logo, 76, 108, 26, b.a);
    tx(c, b.name, 116, 120, P(32), b.ink);
    ['Menu', 'Order', 'Table'].forEach((s, i) => tx(c, s, 900 + i * 110, 118, I(700, 20), b.ink));
    const [l1, l2] = [['Asli', 'tandoor.'], ['Garam', 'dosa.'], ['Dum', 'biryani.'], ['Kadak', 'chai.']][o.br || 0];
    const k = out(clamp(t / 0.4));
    tx(c, l1, 66 - (1 - k) * 200, 330, P(176), b.ink);
    tx(c, l2, 66 - (1 - k) * 300, 494, P(176), b.a);
    rr(c, 72, 548, 300, 78, 39, b.ink);
    tx(c, 'Order karo', 222, 598, P(29), '#fff', 'center');
    c.fillStyle = b.b;
    c.beginPath();
    c.arc(980, 400, 250 * k, 0, 7);
    c.fill();
    pic(c, ['butter', 'dosa', 'biryani', 'lassi'][o.br || 0], 740, 160, 480, 480, Math.sin(t) * 0.05 + (1 - k) * 1.2);
    ['paneer', 'biryani', 'dosa', 'butter', 'lassi'].forEach((n, i) => { const x = 62 + i * 236; rr(c, x, 700, 216, 230, 30, '#fff'); pic(c, n, x + 28, 712, 160, 130); tx(c, inr(DISH[n][1]), x + 108, 890, P(30), b.a, 'center'); });
    c.restore();
  };

  // ================================================================== 11 · master dashboard 1280×800 (web) — light, dense, calm
  const dash = (c, t, o = {}) => {
    const b = brands[o.br || 0];
    c.fillStyle = '#f3f4f8';
    c.fillRect(0, 0, 1280, 800);
    c.fillStyle = b.ink;
    c.fillRect(0, 0, 220, 800);
    logo(c, b.logo, 48, 50, 22, b.b);
    tx(c, 'Master', 82, 60, P(27), '#fff');
    ['Orders', 'Outlets', 'Menu', 'Riders', 'Zones', 'Offers', 'Reports'].forEach((s, i) => { if (!i) rr(c, 16, 100, 188, 50, 15, b.a); tx(c, s, 40, 132 + i * 60, I(700, 19), i ? 'rgba(255,255,255,.6)' : '#fff'); });
    const n = out(clamp(t / 0.7));
    [['Orders aaj', Math.round(1284 * n).toLocaleString('en-IN'), b.a], ['Bikri', inr(386400 * n), '#1faa5a'], ['Riders live', String(Math.round(36 * n)), '#2f7de0']].forEach(([a, v, col], i) => { const x = 244 + i * 340; rr(c, x, 24, 324, 138, 26, '#fff'); tx(c, a, x + 26, 68, I(700, 19), '#8b92a5'); tx(c, v, x + 26, 130, P(48), col); });
    rr(c, 244, 182, 664, 360, 26, '#fff');
    tx(c, 'Online + table + counter', 272, 226, P(22), b.ink);
    const pts = [40, 70, 55, 96, 120, 105, 160, 190, 170, 230];
    [[1, b.a, 5], [0.6, '#2f7de0', 4], [0.36, '#ffb32e', 4]].forEach(([m, col, lw], j) => { c.save(); c.beginPath(); c.rect(260, 236, 640 * clamp((t - 0.1 - j * 0.1) / 0.7), 300); c.clip(); c.beginPath(); pts.forEach((v, i) => { const x = 284 + i * 65, y = 510 - (v + Math.sin(i * 2 + j * 3) * 22) * m; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); if (!j) { c.lineTo(284 + 585, 520); c.lineTo(284, 520); c.globalAlpha = 0.14; c.fillStyle = col; c.fill(); } c.restore(); });
    rr(c, 926, 182, 330, 360, 26, '#fff');
    tx(c, 'Outlets', 952, 226, P(22), b.ink);
    ['Civil Lines', 'Station Road', 'Highway', 'Sadar Bazaar'].forEach((s, i) => { const y = 246 + i * 70, v = [0.9, 0.7, 0.55, 0.42][i] * out(clamp((t - 0.2 - i * 0.08) / 0.4)); tx(c, s, 952, y + 26, I(700, 18), '#40485c'); rr(c, 952, y + 38, 278, 12, 6, '#eceef4'); rr(c, 952, y + 38, 278 * v, 12, 6, b.a); });
    rr(c, 244, 562, 1012, 214, 26, '#fff');
    const hd = ['#1290', 'Table 4', 'Online', 'Counter'], r = R(5);
    for (let i = 0; i < 3; i++) { const y = 584 + i * 62, kk = clamp((t - 0.3 - i * 0.12) / 0.2); c.globalAlpha = kk; tx(c, '#' + (1290 - i), 272, y + 32, M(21), '#8b92a5'); tx(c, hd[(i + 1) % 4 || 1], 400, y + 32, I(800, 20), b.ink); rr(c, 560, y + 8, 120, 34, 17, ['#e2f7ea', '#fff0dc', '#e3eefc'][i]); tx(c, ['Ready', 'Ban raha', 'Raste mein'][i], 620, y + 31, I(800, 15), ['#148a48', '#b8650a', '#1f62b8'][i], 'center'); rr(c, 720, y + 18, 340, 12, 6, '#eceef4'); rr(c, 720, y + 18, 340 * (0.3 + r() * 0.6), 12, 6, b.b); tx(c, inr(480 + i * 170), 1226, y + 33, P(22), b.ink, 'right'); c.globalAlpha = 1; }
  };

  window.UI = { brands, logo, pic, DISH, inr, rr, tx, ft, P, I, M, bolt, menu, kds, other, pos: posUI, wa, insight, user, resto, rider: riderUI, web, dash };
})();
