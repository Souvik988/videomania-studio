//! canvas=gl bg=#1b0614
/* s08 · 15.86–18.14 · "Online order… kisi aur ke app se."
   STYLE: KATHPUTLI THEATRE, painted on paper, five planes deep.
   · 0.00 the curtains part on Verma ji as a string puppet, dancing with a parcel; ONLINE ORDER unrolls on a banner
   · 0.94 the strings go tight; the camera climbs them, past the proscenium and the lamps, into the dark loft
   · 1.12 the hand that holds the bar: white cuff, black sleeve. KISI AUR KA … APP
   · 1.80 the fingers pull: far below, the puppet is jerked off his feet */
G3.scene('s08', 2.28, ({ c, T }) => {
  const { clamp, lerp, R, E } = GF, K = T3.K, x = c('gl');
  const Ln = '#1a0b10';
  const once = (w, h, f) => { const v = document.createElement('canvas'); v.width = w; v.height = h; f(v.getContext('2d'), w, h); return v; };

  // ------------------------------------------------------------ the painted cloth: sunset, sunburst, palace
  const cloth = once(1300, 1500, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#23307e');
    s.addColorStop(0.55, '#e8632b');
    s.addColorStop(1, '#ffc14a');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(650, 900);
    for (let i = 0; i < 24; i += 2) { g.fillStyle = 'rgba(255,220,120,.35)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1300, (i / 24) * 6.2832, ((i + 1) / 24) * 6.2832); g.fill(); }
    g.restore();
    g.fillStyle = '#ffe27a';
    g.beginPath();
    g.arc(650, 900, 250, 0, 7);
    g.fill();
    g.fillStyle = '#b3243a';
    g.fillRect(90, 900, 1120, 600);
    for (let i = 0; i < 5; i++) {
      const X = 130 + i * 224, t = i % 2 ? 760 : 690;
      g.fillStyle = i % 2 ? '#d8374a' : '#8f1830';
      g.fillRect(X, t, 150, 900);
      g.fillStyle = '#ffc94a';
      g.beginPath();
      g.moveTo(X - 14, t);
      g.bezierCurveTo(X, t - 150, X + 60, t - 120, X + 75, t - 190);
      g.bezierCurveTo(X + 90, t - 120, X + 150, t - 150, X + 164, t);
      g.fill();
      for (let j = 0; j < 3; j++) {
        g.fillStyle = '#2a0a24';
        g.beginPath();
        g.moveTo(X + 45, t + 170 + j * 190);
        g.lineTo(X + 45, t + 90 + j * 190);
        g.quadraticCurveTo(X + 75, t + 40 + j * 190, X + 105, t + 90 + j * 190);
        g.lineTo(X + 105, t + 170 + j * 190);
        g.fill();
        g.strokeStyle = '#ffc94a';
        g.lineWidth = 6;
        g.stroke();
      }
    }
    const q = R(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = q() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(30,0,10,.07)'; g.fillRect(q() * w, q() * h, 2 + q() * 40, 2); }
  });
  const boards = once(1500, 620, (g, w, h) => {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#8a4a24' : '#75391a';
      g.beginPath();
      const a = (i / 12) * w, b = ((i + 1) / 12) * w;
      g.moveTo(lerp(w / 2, a, 0.72), 0);
      g.lineTo(lerp(w / 2, b, 0.72), 0);
      g.lineTo(b, h);
      g.lineTo(a, h);
      g.fill();
      g.strokeStyle = 'rgba(20,4,0,.5)';
      g.lineWidth = 5;
      g.stroke();
    }
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, 'rgba(255,190,90,.35)');
    s.addColorStop(1, 'rgba(20,0,10,.6)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  });
  const arch = once(1080, 420, (g) => {
    g.fillStyle = '#8d1024';
    g.fillRect(0, 0, 1080, 250);
    g.fillStyle = '#ffc94a';
    g.fillRect(0, 238, 1080, 20);
    for (let i = 0; i < 9; i++) {
      const X = 60 + i * 120;
      g.fillStyle = i % 2 ? '#c01f38' : '#a1152c';
      g.beginPath();
      g.moveTo(X - 60, 256);
      g.lineTo(X + 60, 256);
      g.lineTo(X + 60, 320);
      g.quadraticCurveTo(X, 420, X - 60, 320);
      g.fill();
      g.strokeStyle = '#ffc94a';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(X - 60, 320);
      g.quadraticCurveTo(X, 420, X + 60, 320);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) TR.lotus(g, 108 + i * 216, 170, 1.15, i);
  });
  const parcel = (g) => {
    g.save();
    g.translate(8, -30);
    g.rotate(0.1);
    g.lineWidth = 8;
    g.strokeStyle = Ln;
    g.fillStyle = '#c98a4a';
    g.beginPath();
    g.moveTo(-70, -74);
    g.lineTo(70, -74);
    g.lineTo(78, 72);
    g.lineTo(-78, 72);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, -76, 28, Math.PI, 0);
    g.stroke();
    F2.txt(g, 'ORDER', 0, 4, 40, { col: '#fff', line: '#b3202c', lw: 9, maxW: 130 });
    g.restore();
  };
  /** the hand that holds the bar, drawn large */
  const hand = (g, pull) => {
    g.save();
    g.translate(0, pull * 60);
    g.lineJoin = g.lineCap = 'round';
    g.save();
    g.rotate(-0.34);
    g.fillStyle = '#2b2740';
    g.strokeStyle = '#000';
    g.lineWidth = 12;
    g.beginPath();
    g.roundRect(80, -210, 1100, 330, 30);
    g.fill();
    g.stroke();
    CV.hatch(g, 200, -150, 12, 110, 60, 6, '#4a4468', 9, 4, 1.2);
    g.fillStyle = '#f4f1ea';
    g.beginPath();
    g.roundRect(30, -196, 110, 300, 24);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffc94a';
    g.beginPath();
    g.arc(84, 60, 17, 0, 7);
    g.fill();
    g.stroke();
    g.restore();
    g.fillStyle = '#d9a27a';
    g.lineWidth = 11;
    g.beginPath();
    CV.curve(g, [[90, -170], [-60, -190], [-190, -120], [-230, -10], [-150, 60], [40, 70], [130, 20]], true);
    g.fill();
    g.stroke();
    CV.brush(g, [[-150, -90], [-40, -130], [60, -120]], '#a86a48', 9);
    for (let i = 0; i < 4; i++) {
      const X = -206 + i * 82, d = (i % 2 ? 1 : 0.6) * pull * 24;
      g.fillStyle = '#d9a27a';
      g.lineWidth = 11;
      g.beginPath();
      CV.curve(g, [[X - 36, -36], [X - 44, 60 + d], [X - 12, 122 + d], [X + 30, 108 + d], [X + 38, 30], [X + 30, -40]], true);
      g.fill();
      g.stroke();
      g.fillStyle = '#f0cdb2';
      g.beginPath();
      g.ellipse(X - 8, 92 + d, 18, 14, 0.2, 0, 7);
      g.fill();
      g.lineWidth = 5;
      g.stroke();
    }
    g.restore();
  };

  const UPH = 1500;
  return (lt) => {
    const up = K(lt, 0.9, 1.2, 'power3.inOut'), pull = K(lt, 1.76, 1.9, 'back.out(2)'), Y = up * UPH;
    const jig = Math.sin(lt * 13) * (1 - up) * 0.5 + pull;
    const sw = Math.sin(lt * 6.5) * 0.1 * (1 - up * 0.6), hop = Math.abs(Math.sin(lt * 6.5)) * 46 * (1 - up) + pull * 130;
    const shk = F2.ring(lt, 1.28, 18, 40, 8) + F2.ring(lt, T.app + 0.13, 26, 46, 8);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#12040f';
    x.fillRect(0, 0, 1080, 1920);
    const z = lerp(1.14, 1, K(lt, 0, 0.5, 'power2.out')) * (1 + up * (1 - up) * 0.5);
    x.translate(540 + shk, 960);
    x.scale(z, z);
    x.rotate(Math.sin(up * Math.PI) * 0.05);
    x.translate(-540, -960);
    // ---- plane 1: cloth (slow)
    x.drawImage(cloth, -110, 160 + Y * 1.2, 1300, 1500);
    if (lt < 1.1) {
      const b = K(lt, 0.1, 0.34, 'back.out(1.3)');
      x.save();
      x.translate(540, 520 + Y * 1.0);
      x.scale(b, 1);
      x.fillStyle = '#fff3d6';
      x.strokeStyle = Ln;
      x.lineWidth = 12;
      x.beginPath();
      x.moveTo(-460, -110);
      x.quadraticCurveTo(0, -160, 460, -110);
      x.lineTo(400, 0);
      x.lineTo(460, 110);
      x.quadraticCurveTo(0, 60, -460, 110);
      x.lineTo(-400, 0);
      x.closePath();
      x.fill();
      x.stroke();
      F2.txt(x, 'ONLINE ORDER', 0, -14, 120, { col: '#c01f38', maxW: 720 });
      x.restore();
    }
    // ---- plane 2: boards
    x.drawImage(boards, -210, 1470 + Y, 1500, 620);
    // ---- strings from the puppet to the bar
    const bx = 540 + Math.sin(lt * 6.5) * 34 * (1 - up), by = 620 - UPH + Y - pull * 20, pxx = 540 + sw * -260, py = 1250 + Y - hop;
    x.fillStyle = 'rgba(20,0,10,.4)';
    x.beginPath();
    x.ellipse(pxx, 1640 + Y, Math.max(20, 190 - hop * 0.5), 26, 0, 0, 7);
    x.fill();
    const pts = [];
    if (Y < 1400) PUP.puppet(x, { x: pxx, y: py, s: 1.25, sw: sw + pull * 0.25, jig, hold: parcel, strings: pts, armL: 0.9, armR: 0.25 });
    const C = Math.cos(sw), Sn = Math.sin(sw);
    (pts.length ? pts : [[-1, -150, -40], [1, 150, -40], [0, 0, -262]]).forEach(([k, a, b]) => {
      const X = pxx + (a * C - b * Sn) * 1.25, yy = py + (a * Sn + b * C) * 1.25, ex = bx + k * 250, t = (1 - up) * 22 * Math.sin(lt * 14 + k);
      x.strokeStyle = 'rgba(255,244,214,.95)';
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(X, yy);
      x.quadraticCurveTo((X + ex) / 2 + t, (yy + by) / 2, ex, by);
      x.stroke();
    });
    // ---- plane 4: proscenium rushes past
    x.drawImage(arch, 0, -40 + Y * 1.3, 1080, 420);
    // ---- loft: dust in a spot of light, the bar, the hand, the words
    if (up > 0.02) {
      const g = x.createRadialGradient(540, by + 60, 40, 540, by + 60, 1000);
      g.addColorStop(0, `rgba(255,196,110,${0.75 * up})`);
      g.addColorStop(1, 'rgba(120,40,80,0)');
      x.fillStyle = g;
      x.fillRect(-100, -100, 1280, 2120);
      const q = R(9);
      for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,230,180,${q() * 0.6 * up})`; x.beginPath(); x.arc(q() * 1080, (q() * 1900 + lt * 60 * q()) % 1900, 1.5 + q() * 3.5, 0, 7); x.fill(); }
      x.save();
      x.translate(bx, by);
      x.rotate(Math.sin(lt * 5) * 0.05 + pull * 0.12);
      x.strokeStyle = Ln;
      [0, 1].forEach((k) => { x.save(); if (k) x.scale(0.36, 1.5); x.fillStyle = '#a5602c'; x.lineWidth = 11; x.beginPath(); x.roundRect(-330, -27, 660, 54, 20); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,220,160,.35)'; x.fillRect(-310, -19, 620, 9); x.restore(); });
      [-250, 0, 250].forEach((v) => { x.fillStyle = '#ffc94a'; x.beginPath(); x.arc(v, 4, 15, 0, 7); x.fill(); x.stroke(); });
      hand(x, pull);
      x.restore();
      [['KISI AUR KA', T.kisi, 1070, 160], ['APP', T.app, 1330, 330]].forEach(([s, t, y, f], i) => {
        const k = clamp((lt - t) / 0.13);
        if (k <= 0) return;
        const w = F2.ring(lt, t + 0.13, 0.14, 34, 8);
        F2.txt(x, s, 540, y, f, { col: i ? '#ff3b4a' : '#fff3d6', line: '#12040f', lw: 34, maxW: 940, s: lerp(2.4, 1, E('power4.in')(k)), sx: 1 + w, sy: 1 - w, a: clamp(k * 3), rot: i ? -0.03 : 0.015 });
      });
    }
    // ---- footlights vignette
    x.setTransform(1, 0, 0, 1, 0, 0);
    const v = x.createRadialGradient(540, 900, 480, 540, 960, 1250);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(10,0,10,.7)');
    x.fillStyle = v;
    x.fillRect(0, 0, 1080, 1920);
  };
});
