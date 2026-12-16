//! canvas=gl bg=#120b2e
/* s06 · 12.02–13.46 · "Counter pe bill ki line."
   STYLE: PIXEL ARCADE. The queue IS the snake. It is a real game on a 15×21 grid: every customer who joins makes it longer, it winds
   through the dhaba between the tables, and at "line" it bites its own tail. LINE FULL.
   · 0.00 the snake is already moving      · 0.18 COUNTER lights up, the cashier drops a receipt that never ends
   · 0.64 it eats a bill: +1, +1, +1; the score runs away      · 1.10 head meets tail: the whole board flashes */
G3.scene('s06', 1.44, ({ c }) => {
  const { clamp, lerp, R } = GF;
  const x = c('gl'), U = 6, Z = 72; // one art pixel = 6 px, one cell = 12 art pixels
  x.imageSmoothingEnabled = false;
  const px = (gx, gy, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(gx) * U, Math.round(gy) * U, w * U, h * U); };

  // ------------------------------------------------------------ sprites, 12×12 art pixels each
  const PAL = { s: '#f2b98a', h: '#2a1a3a', w: '#ffffff', k: '#120b2e', r: '#ff5a3c', b: '#3f7cff', g: '#37e08b', y: '#ffd23f', p: '#ff5aa8', o: '#c86a2a' };
  const spr = (rows, gx, gy, map = {}) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(gx + i, gy + j, 1, 1, PAL[map[ch] || ch]); }));
  const man = (a) => [
    '...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '..ssskksss..', '...ssssss...',
    '..cccccccc..', '.sccccccccs.', '.sccccccccs.', a ? '..kkk..kk...' : '..kk..kkk...', a ? '..kk.....k..' : '..k.....kk..'];
  const angry = (a) => { const m = man(a); m[3] = '..kksssskk..'; m[5] = '..sskkkkss..'; return m; };
  const billS = ['..wwwwwwww..', '..wkkkkkkw..', '..wwwwwwww..', '..wkkkwwrw..', '..wwwwwwww..', '..wkkkwwrw..', '..wwwwwwww..', '..wrrrrrrw..', '..wwwwwwww..', '..w.ww.ww...'];

  // ------------------------------------------------------------ the path of the game: it closes on itself
  const path = [[13, 20]];
  const go = (dx, dy, n) => { for (let i = 0; i < n; i++) { const [a, b] = path[path.length - 1]; path.push([a + dx, b + dy]); } };
  go(-1, 0, 12); go(0, -1, 3); go(1, 0, 12); go(0, -1, 3); go(-1, 0, 12); go(0, -1, 3); go(1, 0, 12); go(0, -1, 2); go(-1, 0, 6); go(0, 1, 2);
  const N = path.length, SHIRT = ['r', 'b', 'g', 'y', 'p', 'o'];
  const bills = [16, 24, 33, 41, 48, 54];

  return (lt) => {
    const over = lt > 1.1, t2 = lt - 1.1;
    const head = Math.min(N - 1, Math.floor(lerp(13, N - 1, clamp(lt / 1.1)) + 1e-6)), len = Math.min(head + 1, Math.floor(lerp(9, 47, clamp(lt / 1.08) ** 1.2)));
    const step = Math.floor(lt * 14), q = over ? Math.floor(t2 * 30) : 0;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.translate(over && t2 < 0.2 ? (q % 2 ? 2 : -2) * U : 0, 0);
    // ---- floor: two-tone carpet with tables
    for (let j = 0; j < 27; j++) for (let i = 0; i < 15; i++) px(i * 12, j * 12, 12, 12, (i + j) % 2 ? '#2b2062' : '#221850');
    [[4, 12], [9, 12], [4, 17], [9, 17], [2, 22], [7, 22], [12, 22], [4, 25], [9, 25]].forEach(([i, j], k) => {
      const gx = i * 12 - 4, gy = j * 12 + 8;
      px(gx, gy + 3, 22, 12, '#0d0828');
      px(gx, gy, 22, 12, '#8a4a22');
      px(gx + 1, gy + 1, 20, 3, '#c97a3c');
      px(gx + 4, gy + 4, 5, 4, '#fff');
      px(gx + 13, gy + 4, 5, 4, '#fff');
      px(gx + 5, gy + 5, 3, 2, k % 2 ? '#ff8a2a' : '#37e08b');
    });
    // ---- counter: awning, cashier, a receipt that keeps coming
    px(0, 16, 180, 66, '#3a1638');
    for (let i = 0; i < 15; i++) { px(i * 12, 16, 12, 12, i % 2 ? '#fff' : '#ff5a3c'); px(i * 12 + 1, 28, 10, 3, i % 2 ? '#d9d2e8' : '#c03a22'); }
    const lit = lt > 0.16;
    px(30, 36, 120, 22, '#0d0828');
    px(31, 37, 118, 20, lit ? '#ffd23f' : '#4a3a1a');
    D2.px(x, 'COUNTER', 540, 234, 13, '#2a0d06', { align: 'c', bold: true });
    spr(man(step % 2).map((r) => r.replace(/c/g, 'r')), 84, 60 - (step % 2));
    px(0, 73, 180, 14, '#c97a3c');
    px(0, 73, 180, 3, '#ffb25a');
    px(0, 85, 180, 2, '#6a3414');
    px(112, 62, 20, 12, '#4d5b78');
    px(114, 64, 12, 6, '#37e08b');
    const rl = Math.min(150, Math.floor(lt * 120));
    px(124, 74, 11, rl, '#ffffff');
    for (let k = 4; k < rl - 2; k += 5) px(126, 74 + k, k % 3 ? 7 : 4, 1, '#8b84a8');
    // ---- bills waiting to be eaten
    bills.forEach((b) => { if (b > head) { const [i, j] = path[b]; spr(billS, i * 12, (j + 2) * 12 + 1 - (step % 2)); } });
    // ---- the queue-snake
    for (let k = len - 1; k >= 0; k--) {
      const p = path[head - k];
      if (!p) continue;
      const [i, j] = p, hop = (step + k) % 2, hd = k === 0;
      if (over && t2 > 0.1 && k < (t2 - 0.1) * 160 && (q + k) % 2) continue;
      px(i * 12 + 2, (j + 2) * 12 + 11, 8, 2, '#120b2e');
      spr(hd || over ? angry(hop) : man(hop), i * 12, (j + 2) * 12 - hop, { c: hd ? 'y' : SHIRT[(head - k) % 6], h: ['h', 'o', 'k'][(head - k) % 3] });
      if (hd) { px(i * 12 + 1, (j + 2) * 12 - 3 - hop, 10, 2, '#ffd23f'); [1, 5, 9].forEach((v) => px(i * 12 + v, (j + 2) * 12 - 5 - hop, 2, 3, '#ffd23f')); }
    }
    // ---- "+1" pops where a bill was eaten
    bills.forEach((b) => { const d = head - b; if (d >= 0 && d < 5) { const [i, j] = path[b]; D2.px(x, '+1', i * Z + 36, (j + 2) * Z - 50 - d * 26, 9, '#ffd23f', { align: 'c', shadow: '#2a0d06' }); } });
    // ---- HUD
    x.fillStyle = '#0a0620';
    x.fillRect(0, 0, 1080, 96);
    D2.px(x, 'LINE', 48, 26, 7, '#8fa0ff', {});
    D2.px(x, String(len).padStart(2, '0'), 230, 26, 7, '#fff', {});
    D2.px(x, 'HI 99', 1032, 26, 7, '#ff5aa8', { align: 'r' });
    // ---- LINE FULL
    if (over) {
      if (t2 < 0.05) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(-20, 0, 1120, 1920); }
      const k = Math.min(1, Math.floor(clamp(t2 / 0.12) * 5) / 5), w = 900 * k;
      D2.pxBox(x, 540 - w / 2, 860, w, 300, { bg: '#120b2e', bd: '#ff5a3c', hi: '#ffd23f', b: 12 });
      if (k === 1) { D2.px(x, 'LINE', 540, 900, 17, '#ffd23f', { align: 'c', shadow: '#7a1c10' }); D2.px(x, 'FULL!', 540, 1030, 13, q % 8 < 5 ? '#fff' : '#ff5a3c', { align: 'c' }); }
    }
    // ---- CRT
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = 'rgba(0,0,0,.13)';
    for (let y = 0; y < 1920; y += 6) x.fillRect(0, y, 1080, 2);
    const g = x.createRadialGradient(540, 960, 600, 540, 960, 1200);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(5,0,20,.5)');
    x.fillStyle = g;
    x.fillRect(0, 0, 1080, 1920);
  };
});
