// rest02 — "Shotlin Restaurant OS" explainer: the restaurant's OWN app, end to end (window.RB).
// Demo restaurant: TADKA HOUSE (fictional). Every phone screen is a real 390x844 layout (APP.mount scales it edge to
// edge into APP.phone). Tablets / the kitchen TV use RB.device + RB.fit (landscape layouts at their own logical size).
// Every screen has its OWN design language (never the same card twice):
//   RB.welcome()  QR landing: maroon velvet, embossed mark, "Table 5" brass plate, guest chips
//   RB.menu()     photo menu: cream paper, offer banner, category rail, 2-col photo cards with chilli meters, cart bar
//   RB.dish()     dish sheet: charcoal, hero photo, spice SLIDER (5 chillies + knob), Half/Full segmented, Add button
//   RB.sent()     order sent: black + lime, kitchen stage track, ETA ring
//   RB.kds()      kitchen display (1280x720): ticket rail, timers green→amber→red, station tags
//   RB.wifi()     Wi-Fi: deep teal glass, signal arcs, masked → revealed password, Connected pill
//   RB.booking()  table booking: white calendar, weekend highlight, party stepper, time chips, ticket confirm
//   RB.service()  "Kuch chahiye?": tomato red, a giant CALL WAITER button with rings, mini tiles
//   RB.floor()    staff floor map (1180x820): slate, 8 tables with live status, waiter dots, alert banner
//   RB.bill()     split bill: ivory receipt, two avatars + split toggle, tip chips, per-person pay
//   RB.pay()      payment: midnight navy, UPI / Card / Cash cards, processing ring → green tick
//   RB.bank()     owner's bank app: credit row "Tadka House A/c" (sage green)
//   RB.whatsapp() WhatsApp chat: the receipt arrives as a PDF bubble (real WhatsApp look)
//   RB.review()   review: sunrise gradient, 5 big stars, Google review chip
//   RB.store(os)  'android' Play-style listing / 'ios' App-Store-style listing for the Tadka House app
//   RB.home()     delivery home: address bar, "Ghar pe Tadka" hero, dish rail, own-delivery badge
//   RB.track()    live tracking: coded map, route, rider pin, rider card, Commission ₹0 chip
//   RB.bday()     birthday offer: confetti pink, cake, coupon ticket, "Table book karo"
//   RB.google()   Google results for "best biryani near me": map pack with Tadka House on top + website card
//   RB.site()     the restaurant website (presence): hero, hours, "Order on our app" badges
//   RB.dash()     owner dashboard (1180x820): KPIs, live orders, menu/stock toggles, staff, billing
//   RB.report()   night report: indigo, hourly bars, top dish, total, moon
// Helpers: RB.q / RB.qa (find by data-k), RB.tap, RB.count, RB.typeInto, RB.device, RB.fit, RB.qr(svg).
(function () {
  const F = { biryani: 'assets/gen2/biryani.png', butter: 'assets/gen2/butter.png', paneer: 'assets/gen2/paneer.png', dosa: 'assets/gen2/dosa.png', lassi: 'assets/gen2/lassi.png', lava: 'assets/gen2/lava.png' };
  const css = `
  .rb{position:absolute;left:0;top:0;width:390px;height:844px;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif;color:#141414}
  .rb *{box-sizing:border-box}
  .rb .sb{height:48px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 26px 6px;font:700 15px Inter}
  .rb .sb b{display:flex;gap:4px;align-items:flex-end}.rb .sb b i{display:block;width:4px;border-radius:2px;background:currentColor}
  .rb .bat{width:24px;height:11px;border:2px solid currentColor;border-radius:3px;position:relative;margin-left:4px}.rb .bat:after{content:'';position:absolute;left:1px;top:1px;bottom:1px;width:72%;background:currentColor}
  .rb .nw{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rb .row{display:flex;align-items:center}
  .rbx *{box-sizing:border-box}.rbx .row{display:flex;align-items:center}.rbx .nw{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rb .btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:18px;font:800 17px Inter;white-space:nowrap;position:relative;overflow:hidden}
  .rb .rip{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.6);pointer-events:none;opacity:0;z-index:30}
  .rb .chili{display:inline-block;width:14px;height:14px}
  .rb .veg{display:inline-block;width:13px;height:13px;border:2px solid #1a9b4b;border-radius:3px;position:relative;vertical-align:-1px}.rb .veg:after{content:'';position:absolute;left:2px;top:2px;width:5px;height:5px;border-radius:50%;background:#1a9b4b}
  .rb .nv{border-color:#b3261e}.rb .nv:after{background:#b3261e}
  .rbd{position:absolute;transform-style:preserve-3d}
  .rbd-slab{position:absolute;inset:0;border-radius:var(--r);background:linear-gradient(90deg,#3a3a42,#1b1b20 40%,#2c2c33)}
  .rbd-back{position:absolute;inset:0;border-radius:var(--r);transform:translateZ(calc(var(--d)*-1))}
  .rbd-front{position:absolute;inset:0;border-radius:var(--r);background:#0b0b0e;padding:var(--b);box-shadow:0 0 0 3px #4a4a55,0 60px 120px rgba(0,0,0,.55)}
  .rbd-scr{position:relative;width:100%;height:100%;border-radius:calc(var(--r) - var(--b));overflow:hidden;background:#000}
  .rbd-glare{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.13) 45%,rgba(255,255,255,0) 60%);pointer-events:none;z-index:50;mix-blend-mode:screen}
  .rbx{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif}
  .rbx *{box-sizing:border-box}
  `;
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (c = '#111', t = '8:42') => `<div class="sb" style="color:${c}"><span>${t}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i><span class="bat"></span></b></div>`;
  const chili = (on = true, s = 14) => `<svg class="chili" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M15 3c1 1 1.2 2.2.6 3.2C19 7 21 10 19 14c-2 4-8 7-14 7 3-2 7-6 8.5-10.5.6-1.8.6-3.2.5-4.2C14 5.6 14.4 4 15 3z" fill="${on ? '#e5321b' : 'rgba(0,0,0,.14)'}"/><path d="M15 3c.4 1.1 1.4 2.4 3.4 2.9" stroke="${on ? '#2f8f3a' : 'rgba(0,0,0,.18)'}" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
  const mark = (s, c, b) => window.RA ? RA.mark(s, c, b) : '';
  const star = (s, f, st) => window.RA ? RA.star(s, f, st) : '';
  // a believable QR code (seeded modules + three finder squares) — abstract, scans nothing
  function qr(px = 200, seed = 5, fg = '#111', bg = '#fff') {
    let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const N = 25, c = px / N; let r = `<rect width="${px}" height="${px}" fill="${bg}"/>`;
    const finder = (x, y) => `<rect x="${x * c}" y="${y * c}" width="${7 * c}" height="${7 * c}" fill="${fg}"/><rect x="${(x + 1) * c}" y="${(y + 1) * c}" width="${5 * c}" height="${5 * c}" fill="${bg}"/><rect x="${(x + 2) * c}" y="${(y + 2) * c}" width="${3 * c}" height="${3 * c}" fill="${fg}"/>`;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const inF = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16); if (!inF && R() > 0.52) r += `<rect x="${(x * c).toFixed(2)}" y="${(y * c).toFixed(2)}" width="${(c + 0.4).toFixed(2)}" height="${(c + 0.4).toFixed(2)}" fill="${fg}"/>`; }
    r += finder(0, 0) + finder(18, 0) + finder(0, 18);
    return `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">${r}</svg>`;
  }
  const G = `<svg width="22" height="22" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;
  const WA = (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#25D366"/><path d="M8.4 24.2l1.1-4A8.3 8.3 0 1 1 12.7 23zM16 9.3a6.8 6.8 0 0 0-5.8 10.3l.2.3-.6 2.3 2.4-.6.3.2A6.8 6.8 0 1 0 16 9.3z" fill="#fff"/><path d="M13 12.6c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.1.1-.2.3 0 .5.5.8 1.3 1.6 2.3 2 .2.1.4.1.5-.1l.6-.7c.2-.2.3-.2.5-.1l1.5.7c.2.1.4.2.4.3 0 .3 0 .9-.4 1.3-.4.5-1.3.9-2 .9-.8 0-2.2-.4-3.7-1.8-1.5-1.4-2.3-2.9-2.5-3.6-.2-.8.1-1.6.5-2.1z" fill="#fff"/></svg>`;

  window.RB = {
    F, qr, chili, G, WA,
    css() { if (document.getElementById('rb-css')) return; const s = document.createElement('style'); s.id = 'rb-css'; s.textContent = css; document.head.appendChild(s); },
    q: (root, k) => [...root.querySelectorAll('[data-k]')].find((e) => e.getAttribute('data-k') === k) || null,
    qa: (root, pre) => [...root.querySelectorAll('[data-k]')].filter((e) => e.getAttribute('data-k').startsWith(pre)),

    // ------------------------------------------------------------------ devices (landscape tablet / wall TV)
    /** extruded landscape device; returns { el, scr, sw, shh, glare } */
    device(host, { left = 60, top = 600, w = 960, h = 660, r = 46, b = 18, depth = 30, color = '#2c2c33', kind = 'tablet' } = {}) {
      RB.css();
      const d = document.createElement('div'); d.className = 'rbd';
      Object.assign(d.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
      d.style.setProperty('--r', r + 'px'); d.style.setProperty('--b', b + 'px'); d.style.setProperty('--d', depth + 'px');
      let inner = '';
      for (let i = 1; i < 8; i++) inner += `<div class="rbd-slab" style="transform:translateZ(${(-depth * i / 8).toFixed(1)}px)"></div>`;
      inner += `<div class="rbd-back" style="background:linear-gradient(150deg,${color},#111116)"></div>`;
      if (kind === 'tv') inner += `<div style="position:absolute;left:50%;top:-70px;width:40px;height:70px;margin-left:-20px;background:linear-gradient(90deg,#222,#555,#222);transform:translateZ(${-depth}px)"></div>`;
      inner += `<div class="rbd-front"><div class="rbd-scr"><div class="rbd-glare"></div></div></div>`;
      if (kind === 'tablet') inner += `<div style="position:absolute;left:50%;top:5px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:#20232a;box-shadow:inset 0 0 0 2px #333"></div>`;
      d.innerHTML = inner; host.appendChild(d);
      return { el: d, scr: d.querySelector('.rbd-scr'), glare: d.querySelector('.rbd-glare'), sw: w - b * 2, shh: h - b * 2 };
    },
    /** fit a landscape screen of logical size W0 x H0 into a device screen (width-fit, height matched) */
    fit(scr, s, W0, sw, shh) { const k = sw / W0; Object.assign(s.style, { width: W0 + 'px', height: (shh / k).toFixed(1) + 'px', transform: `scale(${k})`, transformOrigin: '0 0', position: 'absolute', left: '0px', top: '0px' }); scr.appendChild(s); s.dataset.scale = k; return s; },
    deviceWith(host, screen, W0, opts) { const d = RB.device(host, opts); const s = RB.fit(d.scr, screen, W0, d.sw, d.shh); return { d, s }; },

    // ------------------------------------------------------------------ 1. QR landing (maroon velvet)
    welcome({ table = 5 } = {}) {
      RB.css();
      return el(`<div class="rb" style="background:radial-gradient(120% 70% at 50% 18%,#8a1a2c 0%,#4a0a16 55%,#22040a 100%);color:#fff3e0">${sb('#fff3e0')}
        <div data-k="glow" style="position:absolute;left:45px;top:120px;width:300px;height:300px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,179,71,.45),transparent)"></div>
        <div data-k="logo" style="position:absolute;left:125px;top:150px;width:140px;height:140px;border-radius:40px;background:linear-gradient(160deg,#fff3e0,#ffd9a8);display:flex;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 -8px 0 rgba(0,0,0,.08)">${mark(96)}</div>
        <div data-k="hi" style="position:absolute;left:0;right:0;top:318px;text-align:center;font:600 18px Inter;letter-spacing:.3em;color:#ffcf8a">NAMASTE 🙏</div>
        <div data-k="name" style="position:absolute;left:0;right:0;top:348px;text-align:center;font:900 44px Inter;letter-spacing:-.03em">Tadka House</div>
        <div data-k="plate" style="position:absolute;left:95px;top:422px;width:200px;height:96px;border-radius:20px;background:linear-gradient(160deg,#f6d27a,#b8862c);color:#3a2300;display:flex;align-items:center;justify-content:center;gap:12px;box-shadow:0 12px 26px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.6)"><span style="font:800 15px Inter;letter-spacing:.18em">TABLE</span><b data-k="tnum" style="font:900 60px Inter;line-height:1">${table}</b></div>
        <div data-k="guests" style="position:absolute;left:0;right:0;top:546px;display:flex;justify-content:center;gap:10px">
          <span style="height:38px;padding:0 16px;border-radius:19px;background:rgba(255,255,255,.12);display:flex;align-items:center;font:700 14px Inter">👥 2 guests</span>
          <span style="height:38px;padding:0 16px;border-radius:19px;background:rgba(255,255,255,.12);display:flex;align-items:center;font:700 14px Inter">📶 Free Wi-Fi</span></div>
        <div style="position:absolute;left:24px;right:24px;top:612px;height:64px;border-radius:18px;background:rgba(0,0,0,.25);display:flex;align-items:center;padding:0 18px;gap:12px;font:600 13px Inter;color:#ffd9a8"><span style="font-size:24px">⏱</span>Avg. food time today: <b style="color:#fff">18 min</b></div>
        <div class="btn" data-k="cta" style="position:absolute;left:24px;right:24px;bottom:64px;background:linear-gradient(90deg,#ffb347,#ff8a1f);color:#3a0a12;font-size:19px">Menu dekho →</div>
        <div style="position:absolute;left:0;right:0;bottom:24px;text-align:center;font:600 11px Inter;color:rgba(255,243,224,.5)">powered by Shotlin Restaurant OS</div></div>`);
    },

    // ------------------------------------------------------------------ 2. photo menu (cream paper)
    menu() {
      RB.css();
      const cards = [['biryani', 'Dum Biryani', 349, 3, 0, 'Bestseller'], ['butter', 'Butter Chicken', 329, 2, 0, ''], ['paneer', 'Paneer Tikka', 279, 2, 1, '20% OFF'], ['dosa', 'Masala Dosa', 149, 1, 1, ''], ['lassi', 'Mango Lassi', 99, 0, 1, ''], ['lava', 'Lava Cake', 179, 0, 1, 'New']];
      return el(`<div class="rb" style="background:#fbf3e4">${sb('#3a1a0a')}
        <div class="row" style="padding:4px 20px 0;gap:10px"><div style="width:40px;height:40px;border-radius:12px;background:#7a1424;display:flex;align-items:center;justify-content:center">${mark(30)}</div><div style="flex:1"><div style="font:900 20px Inter;color:#3a0a12;letter-spacing:-.02em">Tadka House</div><div style="font:600 12px Inter;color:#9a7a5a">Table 5 · Dine-in</div></div><div style="width:40px;height:40px;border-radius:20px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(80,40,0,.12)">🔍</div></div>
        <div data-k="offer" style="margin:14px 20px 0;height:92px;border-radius:20px;background:linear-gradient(110deg,#ff8a1f,#e2590f 60%,#b8320a);position:relative;overflow:hidden;color:#fff;padding:14px 18px"><div style="font:800 11px Inter;letter-spacing:.2em;opacity:.85">AAJ KA OFFER</div><div style="font:900 26px Inter;letter-spacing:-.02em;line-height:1.1;margin-top:4px">20% OFF<br><span style="font-size:15px;font-weight:700">on all Tikkas 🔥</span></div><img src="${F.paneer}" style="position:absolute;right:-6px;top:4px;width:130px;transform:rotate(-8deg);filter:drop-shadow(0 8px 10px rgba(0,0,0,.3))"/><i data-k="shine" style="position:absolute;left:-80px;top:-20px;width:50px;height:140px;background:rgba(255,255,255,.35);transform:rotate(20deg)"></i></div>
        <div class="row" style="gap:8px;padding:14px 20px 0;overflow:hidden">${['Biryani', 'Curries', 'Tikka', 'Dosa', 'Drinks', 'Desserts'].map((c, i) => `<span data-k="cat-${i}" style="flex:none;height:34px;padding:0 14px;border-radius:17px;display:flex;align-items:center;font:800 13px Inter;${i === 0 ? 'background:#3a0a12;color:#ffd9a8' : 'background:#fff;color:#6a4a2a;box-shadow:0 2px 6px rgba(80,40,0,.08)'}">${c}</span>`).join('')}</div>
        <div data-k="grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px 20px 0">${cards.map(([k, n, p, sp, veg, tag], i) => `<div data-k="card-${i}" style="position:relative;height:188px;border-radius:20px;background:#fff;box-shadow:0 6px 16px rgba(80,40,0,.09);overflow:hidden">
            <div style="height:104px;background:radial-gradient(closest-side,#fde7c4,#f6dcb2);display:flex;align-items:center;justify-content:center"><img data-k="img-${i}" src="${F[k]}" style="max-width:128px;max-height:96px;filter:drop-shadow(0 8px 8px rgba(0,0,0,.25))"/></div>
            ${tag ? `<span style="position:absolute;left:8px;top:8px;height:22px;padding:0 8px;border-radius:11px;background:#3a0a12;color:#ffd9a8;font:800 10px Inter;display:flex;align-items:center">${tag}</span>` : ''}
            <div style="padding:8px 12px 0"><div class="nw" style="font:800 14px Inter;color:#2a1408"><span class="veg ${veg ? '' : 'nv'}"></span> ${n}</div><div data-k="spice-${i}" style="margin-top:3px;height:14px">${[0, 1, 2].map((j) => chili(j < sp, 13)).join('')}</div><div style="font:900 15px Inter;color:#2a1408;margin-top:4px">₹${p}</div></div>
            <div data-k="add-${i}" style="position:absolute;right:10px;bottom:10px;width:36px;height:36px;border-radius:12px;background:#e2590f;color:#fff;font:900 22px Inter;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 12px rgba(226,89,15,.35)">+</div></div>`).join('')}</div>
        <div data-k="cartbar" style="position:absolute;left:16px;right:16px;bottom:24px;height:64px;border-radius:20px;background:#3a0a12;color:#fff3e0;display:flex;align-items:center;padding:0 18px;gap:12px;box-shadow:0 14px 30px rgba(58,10,18,.4);transform:translateY(120px)"><span data-k="cartn" style="width:30px;height:30px;border-radius:15px;background:#ffb347;color:#3a0a12;font:900 15px Inter;display:flex;align-items:center;justify-content:center">1</span><span style="flex:1;font:800 15px Inter"><span data-k="cartt">₹349</span> · 1 item</span><span data-k="send" style="height:42px;padding:0 16px;border-radius:14px;background:#ffb347;color:#3a0a12;font:900 14px Inter;display:flex;align-items:center;position:relative;overflow:hidden">Order bhejo →</span></div></div>`);
    },

    // ------------------------------------------------------------------ 3. dish sheet (charcoal)
    dish() {
      RB.css();
      return el(`<div class="rb" style="background:#17120f;color:#fff3e0">${sb('#fff3e0')}
        <div data-k="hero" style="position:absolute;left:0;right:0;top:0;height:360px;background:radial-gradient(70% 70% at 50% 60%,#5a2a10,#17120f 75%);display:flex;align-items:center;justify-content:center"><img data-k="heroimg" src="${F.biryani}" style="width:300px;filter:drop-shadow(0 24px 26px rgba(0,0,0,.6))"/></div>
        <div style="position:absolute;left:20px;top:58px;width:40px;height:40px;border-radius:20px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font:900 18px Inter">←</div>
        <div style="position:absolute;left:24px;right:24px;top:352px"><div class="row" style="gap:8px"><span class="veg nv"></span><span style="font:800 11px Inter;letter-spacing:.18em;color:#ffb347">BESTSELLER · ⭐ 4.8</span></div>
          <div style="font:900 32px Inter;letter-spacing:-.03em;margin-top:6px">Hyderabadi Dum Biryani</div>
          <div style="font:500 13px Inter;color:#c8b49a;margin-top:6px;line-height:1.45">Saffron rice, slow-cooked chicken, fried onions, mint. Served with raita &amp; salan.</div></div>
        <div style="position:absolute;left:24px;right:24px;top:500px"><div class="row" style="justify-content:space-between;font:800 13px Inter;letter-spacing:.12em;color:#c8b49a"><span>SPICE LEVEL</span><span data-k="spname" style="color:#ff6a3d">MEDIUM</span></div>
          <div style="position:relative;height:44px;margin-top:10px"><div style="position:absolute;left:0;right:0;top:19px;height:6px;border-radius:3px;background:rgba(255,255,255,.12)"></div><div data-k="spfill" style="position:absolute;left:0;top:19px;width:50%;height:6px;border-radius:3px;background:linear-gradient(90deg,#ffb347,#e5321b)"></div>
            ${[0, 1, 2, 3, 4].map((j) => `<span data-k="ch-${j}" style="position:absolute;left:${j * 25}%;top:0;margin-left:${j === 0 ? 0 : j === 4 ? -24 : -12}px">${chili(j < 3, 24)}</span>`).join('')}
            <i data-k="knob" style="position:absolute;left:50%;top:10px;width:24px;height:24px;margin-left:-12px;border-radius:50%;background:#fff;box-shadow:0 0 0 5px rgba(229,50,27,.35),0 4px 10px rgba(0,0,0,.5)"></i></div></div>
        <div style="position:absolute;left:24px;right:24px;top:590px"><div style="font:800 13px Inter;letter-spacing:.12em;color:#c8b49a">PORTION</div>
          <div data-k="seg" style="position:relative;margin-top:10px;height:52px;border-radius:16px;background:rgba(255,255,255,.08);display:flex"><i data-k="segpill" style="position:absolute;left:4px;top:4px;width:calc(50% - 4px);height:44px;border-radius:13px;background:#fff3e0"></i>
            <span data-k="half" style="position:relative;flex:1;display:flex;align-items:center;justify-content:center;font:800 15px Inter;color:#17120f">Half · ₹219</span><span data-k="full" style="position:relative;flex:1;display:flex;align-items:center;justify-content:center;font:800 15px Inter;color:#fff3e0">Full · ₹349</span></div></div>
        <div class="btn" data-k="addbtn" style="position:absolute;left:24px;right:24px;bottom:40px;background:linear-gradient(90deg,#ff8a1f,#e5321b);color:#fff">Add to order · <span data-k="price" style="margin-left:6px">₹219</span></div></div>`);
    },

    // ------------------------------------------------------------------ 4. order sent (black + lime)
    sent({ eta = 18 } = {}) {
      RB.css();
      const st = [['Received', '✓'], ['Cooking', '🔥'], ['Ready', '🍽']];
      return el(`<div class="rb" style="background:#0a0b08;color:#eaffd0">${sb('#eaffd0')}
        <div style="position:absolute;left:0;right:0;top:86px;text-align:center;font:800 12px Inter;letter-spacing:.3em;color:#b6ff3b">ORDER #TH-0517</div>
        <div style="position:absolute;left:0;right:0;top:110px;text-align:center;font:900 30px Inter;letter-spacing:-.02em">Kitchen pahunch gaya!</div>
        <svg data-k="ring" style="position:absolute;left:75px;top:190px" width="240" height="240" viewBox="0 0 240 240"><circle cx="120" cy="120" r="104" fill="none" stroke="rgba(182,255,59,.14)" stroke-width="16"/><circle data-k="arc" cx="120" cy="120" r="104" fill="none" stroke="#b6ff3b" stroke-width="16" stroke-linecap="round" stroke-dasharray="653.5" stroke-dashoffset="653.5" transform="rotate(-90 120 120)"/></svg>
        <div style="position:absolute;left:75px;top:256px;width:240px;text-align:center"><div data-k="eta" style="font:900 72px Inter;letter-spacing:-.04em;line-height:1;color:#fff">${eta}</div><div style="font:800 13px Inter;letter-spacing:.2em;color:#b6ff3b">MIN</div></div>
        <div style="position:absolute;left:30px;right:30px;top:470px;height:4px;border-radius:2px;background:rgba(182,255,59,.15)"><i data-k="trk" style="position:absolute;left:0;top:0;bottom:0;width:0;border-radius:2px;background:#b6ff3b"></i></div>
        ${st.map(([n, ic], i) => `<div data-k="st-${i}" style="position:absolute;top:448px;left:${30 + i * 165 - (i === 2 ? 48 : i === 1 ? 24 : 0)}px;width:48px;text-align:center"><div style="width:48px;height:48px;border-radius:24px;background:${i === 0 ? '#b6ff3b' : '#1b1e14'};border:3px solid #b6ff3b;display:flex;align-items:center;justify-content:center;font:900 20px Inter;color:#0a0b08">${ic}</div><div style="margin-top:8px;margin-left:-20px;width:88px;font:800 12px Inter;color:#cfe8a8">${n}</div></div>`).join('')}
        <div style="position:absolute;left:20px;right:20px;top:580px;border-radius:20px;background:#15170f;padding:16px 18px"><div class="row" style="gap:12px"><img src="${F.biryani}" style="width:58px"/><div style="flex:1"><div style="font:800 15px Inter;color:#fff">Dum Biryani · Full</div><div style="font:600 12px Inter;color:#9fb87a">Spice: Hot · Table 5</div></div><b style="font:900 15px Inter;color:#fff">₹349</b></div></div>
        <div style="position:absolute;left:0;right:0;bottom:40px;text-align:center;font:700 13px Inter;color:#9fb87a">Waiter ko bulane ki zaroorat nahi 😉</div></div>`);
    },

    // ------------------------------------------------------------------ 5. kitchen display (1280x720)
    kds() {
      RB.css();
      const T = [[5, 'Dum Biryani (Full)', 'Raita', 'TANDOOR · DUM', 0], [2, 'Butter Chicken', 'Garlic Naan ×2', 'CURRY', 1], [7, 'Masala Dosa ×2', 'Filter Coffee', 'SOUTH', 2], [3, 'Paneer Tikka', 'Mint Chutney', 'TANDOOR', 1], [9, 'Lava Cake', 'Mango Lassi', 'DESSERT', 0]];
      const col = ['#21c26b', '#ffb02e', '#ff3b47'];
      return el(`<div class="rbx" style="width:1280px;height:720px;background:#0d1014;color:#e8edf2">
        <div style="height:70px;display:flex;align-items:center;padding:0 30px;gap:18px;background:#151a20;border-bottom:2px solid #232a33"><span style="font:900 26px Inter;letter-spacing:.04em">KITCHEN · LIVE</span><span data-k="live" style="width:14px;height:14px;border-radius:7px;background:#ff3b47;box-shadow:0 0 12px #ff3b47"></span><span style="flex:1"></span>${['ALL 5', 'TANDOOR 2', 'CURRY 1', 'SOUTH 1', 'DESSERT 1'].map((s, i) => `<span style="height:38px;padding:0 16px;border-radius:19px;display:flex;align-items:center;font:800 15px Inter;${i ? 'background:#1d242c;color:#9aa6b2' : 'background:#e8edf2;color:#0d1014'}">${s}</span>`).join('')}<span data-k="clock" style="font:700 24px 'JB Mono',monospace;color:#9aa6b2;margin-left:12px">20:41:07</span></div>
        <div data-k="rail" style="position:absolute;left:24px;top:94px;right:24px;bottom:24px;display:flex;gap:18px">${T.map(([t, a, b, s, c], i) => `<div data-k="tk-${i}" style="position:relative;flex:none;width:232px;height:100%;border-radius:18px;background:#161b21;overflow:hidden;border-top:8px solid ${col[c]}">
            <div style="padding:16px 18px 10px;display:flex;justify-content:space-between;align-items:center"><span style="font:900 34px Inter">T${t}</span><span data-k="tm-${i}" style="height:36px;padding:0 12px;border-radius:10px;background:${col[c]};color:#0d1014;display:flex;align-items:center;font:800 19px 'JB Mono',monospace">0${c * 4 + 1}:${(17 + i * 9) % 60}</span></div>
            <div style="padding:0 18px;font:800 13px Inter;letter-spacing:.14em;color:#6f7c89">${s}</div>
            <div style="margin:14px 18px 0;padding:14px 0;border-top:1px dashed #2a323c;font:800 21px Inter;line-height:1.35">${a}<div style="font:600 17px Inter;color:#9aa6b2;margin-top:6px">+ ${b}</div></div>
            ${i === 0 ? `<div data-k="note" style="margin:0 18px;padding:10px 12px;border-radius:10px;background:#2a1a12;color:#ffb37a;font:700 15px Inter">🌶 Spice: HOT</div>` : ''}
            <div data-k="bump-${i}" style="position:absolute;left:18px;right:18px;bottom:18px;height:56px;border-radius:14px;background:#1f262e;display:flex;align-items:center;justify-content:center;font:900 18px Inter;color:#cfd8e1">DONE ✓</div></div>`).join('')}</div></div>`);
    },

    // ------------------------------------------------------------------ 6. Wi-Fi (teal glass)
    wifi() {
      RB.css();
      return el(`<div class="rb" style="background:linear-gradient(170deg,#0a4c5a,#06303a 50%,#03171c);color:#e6fbff">${sb('#e6fbff')}
        <div style="position:absolute;left:0;right:0;top:80px;text-align:center;font:800 12px Inter;letter-spacing:.3em;color:#7fe7ff">TADKA HOUSE · GUEST</div>
        <svg data-k="arcs" style="position:absolute;left:95px;top:120px" width="200" height="170" viewBox="0 0 200 170">${[0, 1, 2].map((i) => `<path data-k="arc-${i}" d="M${100 - (40 + i * 32)} ${150 - (40 + i * 32) * 0.86} A ${40 + i * 32} ${40 + i * 32} 0 0 1 ${100 + 40 + i * 32} ${150 - (40 + i * 32) * 0.86}" fill="none" stroke="#7fe7ff" stroke-width="14" stroke-linecap="round"/>`).join('')}<circle data-k="dot" cx="100" cy="150" r="14" fill="#7fe7ff"/></svg>
        <div style="position:absolute;left:24px;right:24px;top:330px;border-radius:24px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);padding:20px 22px">
          <div style="font:700 12px Inter;letter-spacing:.16em;color:#7fe7ff">NETWORK</div><div style="font:900 24px Inter;margin-top:4px">TadkaHouse_Guest</div>
          <div style="font:700 12px Inter;letter-spacing:.16em;color:#7fe7ff;margin-top:18px">PASSWORD</div>
          <div class="row" style="margin-top:6px;gap:12px"><span data-k="pw" style="flex:1;font:700 26px 'JB Mono',monospace;letter-spacing:.06em">••••••••••</span><span data-k="copy" style="height:40px;padding:0 16px;border-radius:12px;background:#7fe7ff;color:#03171c;font:900 14px Inter;display:flex;align-items:center;position:relative;overflow:hidden">Copy</span></div></div>
        <div data-k="conn" style="position:absolute;left:95px;top:540px;width:200px;height:52px;border-radius:26px;background:#1fd18a;color:#03241a;display:flex;align-items:center;justify-content:center;gap:8px;font:900 16px Inter;transform:scale(0)">✓ Connected</div>
        <div style="position:absolute;left:24px;right:24px;bottom:120px;height:74px;border-radius:20px;background:rgba(0,0,0,.25);display:flex;align-items:center;padding:0 18px;gap:14px"><span style="font-size:28px">📅</span><div><div style="font:800 15px Inter">Agli baar ke liye?</div><div style="font:600 12px Inter;color:#9fd8e6">Weekend table abhi book karo</div></div></div>
        <div class="btn" data-k="book" style="position:absolute;left:24px;right:24px;bottom:36px;background:#e6fbff;color:#03171c">Table book karo →</div></div>`);
    },

    // ------------------------------------------------------------------ 7. table booking (white calendar)
    booking() {
      RB.css();
      const days = [['Thu', 18], ['Fri', 19], ['Sat', 20], ['Sun', 21], ['Mon', 22]];
      return el(`<div class="rb" style="background:#ffffff">${sb('#111')}
        <div style="padding:6px 24px 0"><div style="font:800 12px Inter;letter-spacing:.2em;color:#e2590f">TABLE BOOKING</div><div style="font:900 30px Inter;letter-spacing:-.03em;color:#1a1a1a;margin-top:4px">Kab aaoge? 🍽</div></div>
        <div class="row" style="gap:10px;padding:18px 24px 0">${days.map(([d, n], i) => `<div data-k="day-${i}" style="flex:1;height:82px;border-radius:18px;${i === 2 ? 'background:#fff4ea;border:2px solid #ffd2b0' : 'background:#f4f4f6;border:2px solid transparent'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative"><span style="font:700 12px Inter;color:#8a8a92">${d}</span><b style="font:900 24px Inter;color:#1a1a1a">${n}</b>${i === 2 || i === 3 ? '<i style="position:absolute;bottom:8px;width:6px;height:6px;border-radius:3px;background:#e2590f"></i>' : ''}</div>`).join('')}</div>
        <div style="padding:20px 24px 0;font:800 13px Inter;letter-spacing:.12em;color:#8a8a92">KITNE LOG?</div>
        <div class="row" style="margin:10px 24px 0;height:64px;border-radius:18px;background:#f4f4f6;padding:0 10px;justify-content:space-between"><span style="width:46px;height:46px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font:900 24px Inter;box-shadow:0 2px 6px rgba(0,0,0,.08)">−</span><b data-k="ppl" style="font:900 28px Inter">2</b><span data-k="plus" style="width:46px;height:46px;border-radius:14px;background:#1a1a1a;color:#fff;display:flex;align-items:center;justify-content:center;font:900 24px Inter;position:relative;overflow:hidden">+</span></div>
        <div style="padding:20px 24px 0;font:800 13px Inter;letter-spacing:.12em;color:#8a8a92">TIME</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px 24px 0">${['7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM'].map((t, i) => `<span data-k="t-${i}" style="height:48px;border-radius:14px;border:2px solid ${i === 4 ? '#eee' : '#e6e6ea'};display:flex;align-items:center;justify-content:center;font:800 15px Inter;color:${i === 4 ? '#c4c4ca' : '#1a1a1a'};${i === 4 ? 'text-decoration:line-through' : ''}">${t}</span>`).join('')}</div>
        <div class="btn" data-k="confirm" style="position:absolute;left:24px;right:24px;bottom:40px;background:#e2590f;color:#fff">Book · Sat 20 · <span data-k="cft" style="margin-left:6px">8:30 PM</span></div>
        <div data-k="ticket" style="position:absolute;left:30px;right:30px;top:250px;height:300px;border-radius:24px;background:#1a1a1a;color:#fff;padding:26px;opacity:0;box-shadow:0 30px 60px rgba(0,0,0,.35)"><div style="font:800 12px Inter;letter-spacing:.2em;color:#ffb347">CONFIRMED ✓</div><div style="font:900 34px Inter;margin-top:10px;letter-spacing:-.02em">Sat, 20 Dec</div><div style="font:800 22px Inter;color:#ffd9a8;margin-top:4px">8:30 PM · 4 guests</div><div style="position:absolute;left:0;right:0;top:170px;border-top:3px dashed rgba(255,255,255,.18)"></div><div class="row" style="position:absolute;left:26px;bottom:26px;gap:12px">${mark(46)}<div><div style="font:900 18px Inter">Tadka House</div><div style="font:600 12px Inter;color:#aaa">Table 5 hold ho gaya</div></div></div></div></div>`);
    },

    // ------------------------------------------------------------------ 8. "Kuch chahiye?" (tomato red)
    service() {
      RB.css();
      return el(`<div class="rb" style="background:linear-gradient(180deg,#ff5a3c,#d9261c);color:#fff">${sb('#fff')}
        <div style="position:absolute;left:0;right:0;top:84px;text-align:center;font:800 13px Inter;letter-spacing:.28em;opacity:.85">TABLE 5</div>
        <div style="position:absolute;left:0;right:0;top:108px;text-align:center;font:900 36px Inter;letter-spacing:-.03em">Kuch chahiye?</div>
        ${[0, 1, 2].map((i) => `<i data-k="ring-${i}" style="position:absolute;left:195px;top:350px;width:220px;height:220px;margin:-110px 0 0 -110px;border-radius:50%;border:4px solid rgba(255,255,255,.7);opacity:0"></i>`).join('')}
        <div data-k="call" style="position:absolute;left:85px;top:240px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffffff,#ffe3dc);color:#d9261c;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 24px 50px rgba(90,0,0,.45),inset 0 -10px 0 rgba(0,0,0,.06);overflow:hidden"><span style="font-size:64px;line-height:1">🛎</span><b style="font:900 20px Inter;margin-top:8px">CALL WAITER</b></div>
        <div data-k="status" style="position:absolute;left:40px;right:40px;top:500px;height:56px;border-radius:28px;background:rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;gap:10px;font:800 16px Inter;opacity:0"><i style="width:10px;height:10px;border-radius:5px;background:#9effc0;box-shadow:0 0 10px #9effc0"></i><span data-k="stt">Waiter aa raha hai…</span></div>
        <div style="position:absolute;left:20px;right:20px;bottom:40px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">${[['💧', 'Paani'], ['🧻', 'Napkin'], ['🧾', 'Bill']].map(([e, n], i) => `<div data-k="tile-${i}" style="height:96px;border-radius:20px;background:rgba(255,255,255,.16);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font:800 14px Inter"><span style="font-size:30px">${e}</span>${n}</div>`).join('')}</div></div>`);
    },

    // ------------------------------------------------------------------ 9. staff floor map (1180x820 tablet)
    floor() {
      RB.css();
      const tbs = [[1, 120, 150, 'free'], [2, 380, 150, 'eat'], [3, 640, 150, 'eat'], [4, 900, 150, 'free'], [5, 120, 440, 'call'], [6, 380, 440, 'eat'], [7, 640, 440, 'order'], [8, 900, 440, 'free']];
      const C = { free: ['#1d2a22', '#3ddc84', 'Free'], eat: ['#1d2433', '#5b8cff', 'Eating'], order: ['#2e2614', '#ffb02e', 'Ordered'], call: ['#3a1414', '#ff3b47', 'CALLING'] };
      return el(`<div class="rbx" style="width:1180px;height:820px;background:#0f141b;color:#e8edf2">
        <div style="height:74px;display:flex;align-items:center;padding:0 30px;gap:16px;background:#141b24"><span style="font:900 26px Inter">Floor · Live</span><span style="font:700 15px Inter;color:#6f7c89">Tadka House · Dinner</span><span style="flex:1"></span>${Object.values(C).map(([b, c, n]) => `<span style="display:flex;align-items:center;gap:8px;font:700 15px Inter;color:#9aa6b2"><i style="width:12px;height:12px;border-radius:6px;background:${c}"></i>${n}</span>`).join('')}</div>
        <div data-k="map" style="position:absolute;left:0;top:74px;width:1180px;height:746px;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:40px 40px">
          ${tbs.map(([n, x, y, s]) => { const [b, c, lab] = C[s]; return `<div data-k="tb-${n}" style="position:absolute;left:${x}px;top:${y}px;width:170px;height:170px;border-radius:30px;background:${b};border:3px solid ${c};display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font:900 54px Inter;color:#fff">${n}</b><span data-k="tl-${n}" style="font:800 14px Inter;letter-spacing:.12em;color:${c}">${lab}</span>${[0, 1, 2, 3].map((k) => `<i style="position:absolute;width:34px;height:34px;border-radius:12px;background:#1a212b;border:2px solid #2a3440;${['left:-22px;top:68px', 'right:-22px;top:68px', 'left:68px;top:-22px', 'left:68px;bottom:-22px'][k]}"></i>`).join('')}</div>`; }).join('')}
          <div data-k="wtr" style="position:absolute;left:560px;top:660px;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:23px;background:#ffb347;border:4px solid #fff;display:flex;align-items:center;justify-content:center;font:900 18px Inter;color:#3a1a00;box-shadow:0 0 0 8px rgba(255,179,71,.25)">R</div></div>
        <div data-k="alert" style="position:absolute;left:330px;top:96px;width:520px;height:74px;border-radius:22px;background:#ff3b47;display:flex;align-items:center;gap:14px;padding:0 22px;font:900 22px Inter;box-shadow:0 18px 40px rgba(255,59,71,.4);transform:translateY(-200px)"><span style="font-size:30px">🛎</span>Table 5 · Waiter bulaya<span style="flex:1"></span><span data-k="secs" style="font:800 18px 'JB Mono',monospace;opacity:.85">0s</span></div></div>`);
    },

    // ------------------------------------------------------------------ 10. split bill (ivory receipt)
    bill() {
      RB.css();
      const items = [['Dum Biryani (Full)', 349], ['Butter Chicken', 329], ['Garlic Naan ×2', 120], ['Mango Lassi ×2', 198], ['Lava Cake', 179]];
      return el(`<div class="rb" style="background:#efe7da">${sb('#2a1a0a')}
        <div style="position:absolute;left:18px;right:18px;top:58px;bottom:150px;background:#fffdf8;border-radius:20px 20px 0 0;padding:20px 22px;box-shadow:0 10px 30px rgba(80,50,0,.12)">
          <div class="row" style="justify-content:space-between"><div><div style="font:900 22px Inter;color:#1a1208">Your bill</div><div style="font:600 12px Inter;color:#9a8a72">Table 5 · Tadka House</div></div><div data-k="split" style="height:40px;padding:0 6px 0 14px;border-radius:20px;background:#f3ece0;display:flex;align-items:center;gap:10px;font:800 13px Inter;color:#5a4020">Split<span style="width:46px;height:28px;border-radius:14px;background:#d6cbb8;position:relative"><i data-k="knob" style="position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:11px;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2)"></i></span></div></div>
          <div style="margin-top:14px;font:600 14px Inter;color:#3a2a14">${items.map(([n, p], i) => `<div data-k="it-${i}" class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px dashed #eadfcc"><span>${n}</span><b>₹${p}</b></div>`).join('')}</div>
          <div class="row" style="justify-content:space-between;margin-top:10px;font:800 15px Inter;color:#1a1208"><span>Subtotal</span><span>₹1,175</span></div>
          <div style="margin-top:14px;font:800 12px Inter;letter-spacing:.14em;color:#9a8a72">ADD A TIP 💛</div>
          <div class="row" style="gap:8px;margin-top:8px">${['5%', '10%', '15%', 'Custom'].map((t, i) => `<span data-k="tip-${i}" style="flex:1;height:42px;border-radius:12px;border:2px solid #eadfcc;display:flex;align-items:center;justify-content:center;font:800 14px Inter;color:#3a2a14;position:relative;overflow:hidden">${t}</span>`).join('')}</div>
          <div data-k="people" style="margin-top:16px;display:flex;gap:10px;opacity:.25">${[['R', '#e2590f', 'Riya'], ['A', '#3d6bff', 'Aman']].map(([l, c, n], i) => `<div data-k="pp-${i}" style="flex:1;height:70px;border-radius:16px;background:#f7f1e6;display:flex;align-items:center;gap:10px;padding:0 12px"><span style="width:40px;height:40px;border-radius:20px;background:${c};color:#fff;font:900 17px Inter;display:flex;align-items:center;justify-content:center">${l}</span><div><div style="font:800 13px Inter;color:#3a2a14">${n}</div><b data-k="each-${i}" style="font:900 17px Inter;color:#1a1208">₹646</b></div></div>`).join('')}</div></div>
        <svg style="position:absolute;left:18px;bottom:138px" width="354" height="14" viewBox="0 0 354 14"><path d="M0 0 ${Array.from({ length: 30 }, (_, i) => `L${i * 11.8 + 5.9} 12 L${(i + 1) * 11.8} 0`).join(' ')} Z" fill="#fffdf8"/></svg>
        <div class="row" style="position:absolute;left:24px;right:24px;bottom:96px;justify-content:space-between;font:900 18px Inter;color:#1a1208"><span>Total</span><span data-k="total">₹1,175</span></div>
        <div class="btn" data-k="pay" style="position:absolute;left:18px;right:18px;bottom:24px;background:#1a1208;color:#ffe2b0">Table pe hi pay karo →</div></div>`);
    },

    // ------------------------------------------------------------------ 11. payment (midnight navy)
    pay({ amt = '₹646' } = {}) {
      RB.css();
      const opts = [['upi', 'UPI', 'Any UPI app · instant', '#22c55e', '⚡'], ['card', 'Card', 'Debit / Credit', '#60a5fa', '💳'], ['cash', 'Cash', 'Waiter collect karega', '#f59e0b', '💵']];
      return el(`<div class="rb" style="background:linear-gradient(180deg,#0b1430,#060a1a);color:#eaf0ff">${sb('#eaf0ff')}
        <div style="position:absolute;left:0;right:0;top:86px;text-align:center;font:800 12px Inter;letter-spacing:.3em;color:#8ea6ff">PAY · TABLE 5</div>
        <div data-k="amt" style="position:absolute;left:0;right:0;top:112px;text-align:center;font:900 64px Inter;letter-spacing:-.04em">${amt}</div>
        <div style="position:absolute;left:0;right:0;top:190px;text-align:center;font:600 13px Inter;color:#8ea6ff">your share · split 2 ways · tip incl.</div>
        ${opts.map(([k, n, d, c, e], i) => `<div data-k="${k}" style="position:absolute;left:22px;right:22px;top:${250 + i * 100}px;height:84px;border-radius:22px;background:#111c3d;border:2px solid #1e2a52;display:flex;align-items:center;gap:16px;padding:0 18px;overflow:hidden"><span style="width:52px;height:52px;border-radius:16px;background:${c}22;color:${c};display:flex;align-items:center;justify-content:center;font-size:26px">${e}</span><div style="flex:1"><div style="font:900 19px Inter">${n}</div><div style="font:600 12px Inter;color:#8ea6ff">${d}</div></div><span data-k="${k}-r" style="width:26px;height:26px;border-radius:13px;border:3px solid #33437a"></span></div>`).join('')}
        <div class="btn" data-k="paybtn" style="position:absolute;left:22px;right:22px;bottom:40px;background:#22c55e;color:#04210f">Pay ${amt}</div>
        <div data-k="done" style="position:absolute;inset:0;background:#0b1430;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0"><svg width="170" height="170" viewBox="0 0 170 170"><circle data-k="dc" cx="85" cy="85" r="74" fill="none" stroke="#22c55e" stroke-width="12" stroke-dasharray="465" stroke-dashoffset="465" transform="rotate(-90 85 85)"/><path data-k="dt" d="M50 88 L76 112 L122 62" fill="none" stroke="#22c55e" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="110" stroke-dashoffset="110"/></svg><div style="font:900 30px Inter;margin-top:18px">Paid ${amt}</div><div style="font:600 14px Inter;color:#8ea6ff;margin-top:6px">Tadka House · UPI · Ref 4417</div></div></div>`);
    },

    // ------------------------------------------------------------------ 12. owner's bank (sage)
    bank() {
      RB.css();
      return el(`<div class="rb" style="background:#eef3ec">${sb('#14301e')}
        <div style="padding:6px 22px 0"><div style="font:800 12px Inter;letter-spacing:.2em;color:#4a7a5a">CURRENT ACCOUNT</div><div style="font:900 22px Inter;color:#14301e">Tadka House Pvt Ltd</div></div>
        <div style="margin:16px 22px 0;height:150px;border-radius:24px;background:linear-gradient(140deg,#1f6b45,#14301e);color:#eafff1;padding:20px 22px;position:relative;overflow:hidden"><div style="font:700 12px Inter;letter-spacing:.16em;opacity:.8">BALANCE</div><div data-k="bal" style="font:900 42px Inter;letter-spacing:-.03em;margin-top:6px">₹2,48,610</div><div style="font:600 12px Inter;opacity:.7;margin-top:8px">A/c •••• 4417</div><i style="position:absolute;right:-40px;top:-40px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.07)"></i></div>
        <div style="padding:18px 22px 6px;font:800 12px Inter;letter-spacing:.16em;color:#4a7a5a">TODAY</div>
        <div data-k="list" style="margin:0 22px">${[['Table 5 · UPI · Riya', '+ ₹646', 'just now', 1], ['Table 5 · UPI · Aman', '+ ₹646', 'just now', 1], ['Table 2 · Card', '+ ₹1,280', '8:12 PM', 0], ['Online · App', '+ ₹640', '7:55 PM', 0], ['Table 7 · Cash', '+ ₹890', '7:40 PM', 0]].map(([n, a, t, h], i) => `<div data-k="tx-${i}" class="row" style="height:66px;border-radius:16px;background:#fff;margin-bottom:8px;padding:0 14px;gap:12px;${h ? 'box-shadow:0 0 0 2px #22c55e' : ''}"><span style="width:38px;height:38px;border-radius:12px;background:#dff3e5;display:flex;align-items:center;justify-content:center;font:900 16px Inter;color:#1f6b45">↓</span><div style="flex:1"><div style="font:800 14px Inter;color:#14301e">${n}</div><div style="font:600 11px Inter;color:#7a9a84">${t}</div></div><b style="font:900 16px Inter;color:#1f8a4c">${a}</b></div>`).join('')}</div>
        <div style="position:absolute;left:22px;right:22px;bottom:30px;height:52px;border-radius:16px;background:#dff3e5;display:flex;align-items:center;justify-content:center;font:800 13px Inter;color:#1f6b45">Seedha aapke account mein · no middleman</div></div>`);
    },

    // ------------------------------------------------------------------ 13. WhatsApp receipt
    whatsapp() {
      RB.css();
      return el(`<div class="rb" style="background:#efeae2">
        <div style="height:110px;background:#075e54;color:#fff;padding-top:48px">${''}<div class="row" style="padding:0 14px;gap:10px"><span style="font:900 20px Inter">‹</span><span style="width:40px;height:40px;border-radius:20px;background:#fff3e0;display:flex;align-items:center;justify-content:center">${mark(34)}</span><div style="flex:1"><div style="font:800 16px Inter">Tadka House <span style="display:inline-block;width:14px;height:14px;border-radius:7px;background:#25d366;color:#fff;font:900 9px Inter;text-align:center;line-height:14px;vertical-align:1px">✓</span></div><div style="font:500 12px Inter;opacity:.8">Business account</div></div><span style="font:900 18px Inter">⋮</span></div></div>
        <div style="position:absolute;left:0;right:0;top:110px;bottom:64px;background-image:radial-gradient(rgba(0,0,0,.04) 1.5px,transparent 1.5px);background-size:22px 22px;padding:14px 12px">
          <div style="margin:0 auto 12px;width:max-content;padding:5px 12px;border-radius:8px;background:#e1f2fb;font:700 11px Inter;color:#54656f">TODAY</div>
          <div data-k="m1" style="max-width:290px;border-radius:0 12px 12px 12px;background:#fff;padding:10px 12px;font:500 14px Inter;color:#111b21;box-shadow:0 1px 1px rgba(0,0,0,.12)">Shukriya Riya! 🙏 Aapka bill neeche hai.</div>
          <div data-k="rcpt" style="margin-top:8px;width:270px;border-radius:0 12px 12px 12px;background:#fff;padding:6px;box-shadow:0 1px 1px rgba(0,0,0,.12)"><div style="height:120px;border-radius:8px;background:#fffdf8;border:1px solid #eee;padding:10px 12px;font:600 10px Inter;color:#555;line-height:1.6"><b style="font:900 12px Inter;color:#111">TADKA HOUSE · RECEIPT</b><br>Table 5 · 2 guests<br>Subtotal ₹1,175 · Tip ₹117<br><b style="color:#111">PAID ₹1,292 · UPI ✓</b></div><div class="row" style="gap:8px;padding:8px 4px 2px"><span style="width:30px;height:36px;border-radius:4px;background:#e53935;color:#fff;font:900 9px Inter;display:flex;align-items:center;justify-content:center">PDF</span><div style="flex:1"><div style="font:700 13px Inter;color:#111b21">Receipt_TH0517.pdf</div><div style="font:500 11px Inter;color:#667781">1 page · 84 kB</div></div><span style="font:500 11px Inter;color:#667781">9:14 PM ✓✓</span></div></div>
          <div data-k="m2" style="margin-top:8px;max-width:300px;border-radius:0 12px 12px 12px;background:#fff;padding:10px 12px;font:500 14px Inter;color:#111b21;box-shadow:0 1px 1px rgba(0,0,0,.12)">Kaisa laga khaana? Ek tap mein batao ⭐</div></div>
        <div style="position:absolute;left:8px;right:8px;bottom:10px;height:46px;border-radius:23px;background:#fff;display:flex;align-items:center;padding:0 16px;font:500 15px Inter;color:#8696a0">Message</div></div>`);
    },

    // ------------------------------------------------------------------ 14. review (sunrise)
    review() {
      RB.css();
      return el(`<div class="rb" style="background:linear-gradient(170deg,#ffd36b,#ff8a5b 55%,#ff5f7e);color:#2a0a14">${sb('#2a0a14')}
        <div style="position:absolute;left:0;right:0;top:96px;text-align:center;font:900 34px Inter;letter-spacing:-.03em">Kaisa laga? 😋</div>
        <div style="position:absolute;left:0;right:0;top:146px;text-align:center;font:600 14px Inter;opacity:.75">Riya · Table 5 · Dum Biryani</div>
        <img src="${F.biryani}" style="position:absolute;left:105px;top:190px;width:180px;filter:drop-shadow(0 16px 18px rgba(90,0,20,.35))"/>
        <div data-k="stars" style="position:absolute;left:0;right:0;top:390px;display:flex;justify-content:center;gap:6px">${[0, 1, 2, 3, 4].map((i) => `<span data-k="s-${i}" style="display:inline-block;position:relative">${star(60, 'rgba(255,255,255,.5)')}<span data-k="sf-${i}" style="position:absolute;left:0;top:0;transform:scale(0)">${star(60, '#fff', '#b8002e')}</span></span>`).join('')}</div>
        <div data-k="wow" style="position:absolute;left:0;right:0;top:474px;text-align:center;font:900 22px Inter;opacity:0">Ekdum zabardast! 🔥</div>
        <div data-k="gchip" style="position:absolute;left:40px;right:40px;top:540px;height:60px;border-radius:30px;background:#fff;display:flex;align-items:center;justify-content:center;gap:10px;font:800 15px Inter;color:#1a1a1a;box-shadow:0 12px 26px rgba(90,0,20,.25);overflow:hidden">${G}Google pe bhi review do</div>
        <div class="btn" data-k="submit" style="position:absolute;left:24px;right:24px;bottom:40px;background:#2a0a14;color:#ffe9c2">Submit</div></div>`);
    },

    // ------------------------------------------------------------------ 15. store listings
    store(os = 'android') {
      RB.css();
      const ios = os === 'ios';
      const bg = ios ? '#ffffff' : '#f7f9fc', acc = ios ? '#0a84ff' : '#0b8043';
      return el(`<div class="rb" style="background:${bg}">${sb('#111')}
        <div class="row" style="padding:8px 22px 0;gap:16px"><div data-k="icon" style="width:112px;height:112px;border-radius:${ios ? '26px' : '24px'};background:linear-gradient(160deg,#fff3e0,#ffd9a8);display:flex;align-items:center;justify-content:center;box-shadow:0 10px 22px rgba(0,0,0,.16)">${mark(84)}</div>
          <div style="flex:1"><div style="font:900 24px Inter;letter-spacing:-.02em;color:#111">Tadka House</div><div style="font:600 13px Inter;color:${acc};margin-top:2px">Tadka House Pvt Ltd</div><div style="font:500 12px Inter;color:#777;margin-top:2px">${ios ? 'Food & Drink' : 'Contains no ads'}</div></div></div>
        <div class="row" style="margin:18px 22px 0;justify-content:space-around;padding:12px 0;border-top:1px solid #eee;border-bottom:1px solid #eee">${[['4.9 ★', '2.1K reviews'], ['10K+', ios ? 'Ratings' : 'Downloads'], ['12+', 'Age']].map(([a, b]) => `<div style="text-align:center"><div style="font:900 16px Inter;color:#111">${a}</div><div style="font:600 11px Inter;color:#888">${b}</div></div>`).join('')}</div>
        <div data-k="get" style="margin:16px 22px 0;height:${ios ? 44 : 48}px;border-radius:${ios ? '22px' : '12px'};background:${acc};color:#fff;display:flex;align-items:center;justify-content:center;font:900 16px Inter;position:relative;overflow:hidden"><span data-k="gett">${ios ? 'GET' : 'Install'}</span><i data-k="prog" style="position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,255,255,.3)"></i></div>
        <div style="display:flex;gap:10px;padding:18px 22px 0;overflow:hidden">${[['#4a0a16', 'Menu'], ['#0a0b08', 'Track'], ['#ff5a3c', 'Book']].map(([c, n], i) => `<div style="flex:none;width:118px;height:236px;border-radius:16px;background:${c};position:relative;overflow:hidden;color:#fff;padding:10px"><div style="font:900 13px Inter">${n}</div><img src="${[F.biryani, F.butter, F.lava][i]}" style="position:absolute;left:8px;bottom:18px;width:100px"/></div>`).join('')}</div>
        <div style="padding:16px 22px 0;font:800 16px Inter;color:#111">About this app</div><div style="padding:6px 22px 0;font:500 13px Inter;color:#555;line-height:1.45">Order from Tadka House directly. Table booking, live tracking, birthday offers. Built by Shotlin.</div></div>`);
    },

    // ------------------------------------------------------------------ 16. delivery home (own app at home)
    home() {
      RB.css();
      return el(`<div class="rb" style="background:#fff7ee">${sb('#2a0a12')}
        <div class="row" style="padding:4px 20px 0;gap:10px"><span style="font-size:22px">📍</span><div style="flex:1"><div style="font:900 16px Inter;color:#2a0a12">Ghar</div><div class="nw" style="font:600 12px Inter;color:#9a7a5a">B-204, Lakeview Apts, Indiranagar</div></div><span style="width:40px;height:40px;border-radius:20px;background:#7a1424;display:flex;align-items:center;justify-content:center">${mark(30)}</span></div>
        <div data-k="hero" style="margin:14px 20px 0;height:170px;border-radius:24px;background:linear-gradient(120deg,#7a1424,#3a0a12);color:#fff3e0;padding:20px;position:relative;overflow:hidden"><div style="font:800 12px Inter;letter-spacing:.2em;color:#ffb347">DELIVERY · 30 MIN</div><div style="font:900 30px Inter;letter-spacing:-.03em;line-height:1.05;margin-top:8px">Ghar pe<br>Tadka 🔥</div><img src="${F.butter}" style="position:absolute;right:-20px;bottom:-14px;width:190px;filter:drop-shadow(0 14px 16px rgba(0,0,0,.45))"/></div>
        <div class="row" style="margin:14px 20px 0;gap:8px"><span style="height:32px;padding:0 12px;border-radius:16px;background:#e8f7ee;color:#127a3e;font:800 12px Inter;display:flex;align-items:center">🛵 Apni delivery</span><span data-k="zero" style="height:32px;padding:0 12px;border-radius:16px;background:#2a0a12;color:#ffd9a8;font:800 12px Inter;display:flex;align-items:center">Commission ₹0</span></div>
        <div style="padding:16px 20px 8px;font:900 18px Inter;color:#2a0a12">Aaj kya khaoge?</div>
        <div style="display:flex;gap:12px;padding:0 20px;overflow:hidden">${[['biryani', 'Dum Biryani', 349], ['butter', 'Butter Chicken', 329], ['paneer', 'Paneer Tikka', 279]].map(([k, n, p], i) => `<div data-k="hd-${i}" style="flex:none;width:150px;height:196px;border-radius:20px;background:#fff;box-shadow:0 6px 16px rgba(80,40,0,.1);position:relative;overflow:hidden"><div style="height:110px;background:#fde7c4;display:flex;align-items:center;justify-content:center"><img src="${F[k]}" style="max-width:130px;max-height:96px"/></div><div style="padding:8px 12px;font:800 13px Inter;color:#2a0a12">${n}<div style="font:900 15px Inter;margin-top:4px">₹${p}</div></div><span data-k="hadd-${i}" style="position:absolute;right:10px;bottom:10px;width:32px;height:32px;border-radius:10px;background:#e2590f;color:#fff;font:900 20px Inter;display:flex;align-items:center;justify-content:center">+</span></div>`).join('')}</div>
        <div class="btn" data-k="order" style="position:absolute;left:20px;right:20px;bottom:28px;background:#e2590f;color:#fff">Order now · ₹678</div></div>`);
    },

    // ------------------------------------------------------------------ 17. live tracking
    track() {
      RB.css();
      return el(`<div class="rb" style="background:#e9eef2">
        <svg data-k="map" style="position:absolute;left:0;top:0" width="390" height="560" viewBox="0 0 390 560"><rect width="390" height="560" fill="#e6ece8"/>
          ${[[0, 120, 390, 26], [0, 330, 390, 30], [80, 0, 24, 560], [250, 0, 28, 560], [0, 470, 390, 20]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>`).join('')}
          ${[[10, 10, 60, 100], [120, 10, 120, 100], [290, 10, 90, 100], [10, 160, 60, 160], [120, 160, 120, 160], [290, 160, 90, 160], [10, 370, 60, 90], [120, 370, 120, 90], [290, 370, 90, 90]].map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${i % 3 === 1 ? '#d5e6d8' : '#dfe4e8'}"/>`).join('')}
          <path data-k="route" d="M92 520 L92 345 L264 345 L264 133 L330 133" fill="none" stroke="#e2590f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="700" stroke-dashoffset="0"/>
          <g transform="translate(92 520)"><circle r="16" fill="#7a1424"/><text y="5" text-anchor="middle" font-size="14">🍛</text></g><g transform="translate(330 133)"><circle r="16" fill="#127a3e"/><text y="5" text-anchor="middle" font-size="14">🏠</text></g>
          <g data-k="rider" transform="translate(92 520)"><circle r="20" fill="#fff" stroke="#e2590f" stroke-width="4"/><text y="7" text-anchor="middle" font-size="20">🛵</text></g></svg>
        <div style="position:absolute;left:0;right:0;top:0;height:60px;background:linear-gradient(#e9eef2,transparent)"></div>${sb('#111')}
        <div style="position:absolute;left:0;right:0;bottom:0;height:300px;border-radius:28px 28px 0 0;background:#fff;box-shadow:0 -10px 30px rgba(0,0,0,.12);padding:22px 22px">
          <div class="row" style="justify-content:space-between"><div><div style="font:800 12px Inter;letter-spacing:.18em;color:#e2590f">ON THE WAY</div><div style="font:900 28px Inter;letter-spacing:-.03em;color:#111">Arriving in <span data-k="mins">12</span> min</div></div><span style="width:54px;height:54px;border-radius:16px;background:#fff3e0;display:flex;align-items:center;justify-content:center">${mark(42)}</span></div>
          <div class="row" style="margin-top:16px;height:76px;border-radius:20px;background:#f5f6f8;padding:0 14px;gap:12px"><span style="width:48px;height:48px;border-radius:24px;background:#ffd9a8;display:flex;align-items:center;justify-content:center;font-size:24px">🧑🏽</span><div style="flex:1"><div style="font:900 16px Inter;color:#111">Raju</div><div style="font:600 12px Inter;color:#777">Tadka House rider · ⭐ 4.9</div></div><span style="width:44px;height:44px;border-radius:22px;background:#127a3e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">📞</span></div>
          <div class="row" style="margin-top:14px;gap:8px"><span data-k="c0" style="height:40px;padding:0 14px;border-radius:20px;background:#111;color:#fff;font:800 13px Inter;display:flex;align-items:center">Commission: ₹0</span><span style="height:40px;padding:0 14px;border-radius:20px;background:#e8f7ee;color:#127a3e;font:800 13px Inter;display:flex;align-items:center">Customer data: aapka</span></div></div></div>`);
    },

    // ------------------------------------------------------------------ 18. birthday offer (confetti pink)
    bday() {
      RB.css();
      return el(`<div class="rb" style="background:linear-gradient(170deg,#ff7eb6,#c2187a 60%,#6a0a46);color:#fff">${sb('#fff')}
        <div data-k="conf" style="position:absolute;inset:0;background-image:radial-gradient(#ffd21f 3px,transparent 3px),radial-gradient(#7fe7ff 3px,transparent 3px),radial-gradient(#fff 2px,transparent 2px);background-size:60px 70px,90px 80px,40px 50px;background-position:0 0,30px 20px,10px 40px;opacity:.45"></div>
        <div style="position:absolute;left:0;right:0;top:86px;text-align:center;font:800 13px Inter;letter-spacing:.3em;color:#ffe3f1">TADKA HOUSE WISHES</div>
        <div style="position:absolute;left:0;right:0;top:112px;text-align:center;font:900 38px Inter;letter-spacing:-.03em;line-height:1.05">Happy Birthday<br>Riya! 🎂</div>
        <img data-k="cake" src="assets/gen2/lava.png" style="position:absolute;left:115px;top:220px;width:160px;filter:drop-shadow(0 16px 20px rgba(60,0,30,.45))"/>
        <div data-k="coupon" style="position:absolute;left:28px;right:28px;top:420px;height:160px;border-radius:22px;background:#fff;color:#6a0a46;display:flex;overflow:hidden;box-shadow:0 20px 40px rgba(60,0,30,.35)"><div style="flex:1;padding:18px 20px"><div style="font:800 12px Inter;letter-spacing:.18em;color:#c2187a">BIRTHDAY GIFT</div><div style="font:900 32px Inter;letter-spacing:-.03em;margin-top:4px">FREE dessert</div><div style="font:800 17px Inter;margin-top:2px">+ 20% off on bill</div><div style="font:600 12px Inter;color:#a0507a;margin-top:10px">Valid this week · Code RIYA20</div></div><div style="width:74px;border-left:3px dashed #f3c2da;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font:900 16px Inter;letter-spacing:.2em;color:#c2187a">CLAIM</div></div>
        <div class="btn" data-k="bookb" style="position:absolute;left:24px;right:24px;bottom:40px;background:#ffd21f;color:#6a0a46">Table book karo 🎉</div></div>`);
    },

    // ------------------------------------------------------------------ 19. Google results
    google() {
      RB.css();
      const G2 = `<span style="font:600 26px 'Product Sans',Inter;letter-spacing:-.02em"><span style="color:#4285F4">G</span><span style="color:#EA4335">o</span><span style="color:#FBBC05">o</span><span style="color:#4285F4">g</span><span style="color:#34A853">l</span><span style="color:#EA4335">e</span></span>`;
      const pack = [['Tadka House', '4.9', '2,140', 'Biryani · Indiranagar · Open', 1], ['Spice Corner', '4.1', '612', 'North Indian · 1.8 km', 0], ['Royal Dhaba', '3.9', '388', 'Dhaba · 2.4 km', 0]];
      return el(`<div class="rb" style="background:#fff">${sb('#111')}
        <div style="text-align:center;padding-top:6px">${G2}</div>
        <div style="margin:12px 16px 0;height:50px;border-radius:25px;box-shadow:0 1px 6px rgba(32,33,36,.28);display:flex;align-items:center;padding:0 16px;gap:10px;font:500 15px Inter;color:#202124"><span>🔍</span><span data-k="qt" style="flex:1"></span><i data-k="cr" style="width:2px;height:22px;background:#1a73e8"></i></div>
        <div class="row" style="gap:18px;padding:12px 20px 0;font:600 13px Inter;color:#5f6368;border-bottom:1px solid #eee;height:40px"><span style="color:#1a73e8;border-bottom:3px solid #1a73e8;height:100%;display:flex;align-items:center">All</span><span>Maps</span><span>Images</span><span>News</span></div>
        <div data-k="res" style="opacity:0">
        <div style="margin:12px 16px 0;height:130px;border-radius:16px;background:#e8f0e9;position:relative;overflow:hidden">${[[60, 50], [190, 80], [300, 40]].map(([x, y], i) => `<div data-k="pin-${i}" style="position:absolute;left:${x}px;top:${y}px;width:${i ? 26 : 38}px;height:${i ? 26 : 38}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${i ? '#9aa0a6' : '#ea4335'};box-shadow:0 4px 8px rgba(0,0,0,.25)"></div>`).join('')}<div style="position:absolute;inset:0;background-image:linear-gradient(90deg,transparent 48%,#fff 48%,#fff 52%,transparent 52%),linear-gradient(transparent 60%,#fff 60%,#fff 66%,transparent 66%);opacity:.8"></div></div>
        ${pack.map(([n, r, c, d, top], i) => `<div data-k="pk-${i}" style="margin:0 16px;padding:12px 4px;border-bottom:1px solid #eee;display:flex;gap:12px;${top ? 'background:#fff8f0;border-radius:12px;padding:12px;margin-top:8px;box-shadow:0 0 0 2px #ffd2b0' : ''}"><div style="flex:1"><div style="font:700 17px Inter;color:#1a0dab">${n}</div><div style="font:500 13px Inter;color:#70757a;margin-top:2px"><b style="color:#202124">${r}</b> <span style="color:#fbbc04">★★★★${top ? '★' : '☆'}</span> (${c})</div><div style="font:500 13px Inter;color:#70757a">${d}</div></div>${top ? `<div style="display:flex;flex-direction:column;gap:6px"><span style="height:30px;padding:0 12px;border-radius:15px;border:1px solid #dadce0;font:700 12px Inter;color:#1a73e8;display:flex;align-items:center">Website</span><span style="height:30px;padding:0 12px;border-radius:15px;border:1px solid #dadce0;font:700 12px Inter;color:#1a73e8;display:flex;align-items:center">Directions</span></div>` : ''}</div>`).join('')}
        <div data-k="web" style="margin:14px 16px 0"><div style="font:500 12px Inter;color:#202124">tadkahouse.in</div><div style="font:600 18px Inter;color:#1a0dab;margin-top:2px">Tadka House — Best Biryani in Indiranagar</div><div style="font:500 13px Inter;color:#4d5156;margin-top:2px">Menu, photos, timings. Order on our app…</div></div></div></div>`);
    },

    // ------------------------------------------------------------------ 20. the restaurant website (presence)
    site() {
      RB.css();
      return el(`<div class="rb" style="background:#14100c;color:#fff3e0">
        <div style="height:44px;background:#f1f3f4;display:flex;align-items:center;justify-content:center;padding-top:6px"><span style="height:28px;padding:0 16px;border-radius:14px;background:#fff;font:600 13px Inter;color:#333;display:flex;align-items:center">🔒 tadkahouse.in</span></div>
        <div style="position:absolute;left:0;right:0;top:44px;height:380px;background:radial-gradient(80% 80% at 50% 70%,#5a2a10,#14100c);overflow:hidden"><img src="${F.biryani}" style="position:absolute;left:45px;top:110px;width:300px;filter:drop-shadow(0 26px 30px rgba(0,0,0,.6))"/><div class="row" style="position:absolute;left:20px;right:20px;top:18px;justify-content:space-between"><span class="row" style="gap:8px">${mark(30)}<b style="font:900 16px Inter">Tadka House</b></span><span style="font:900 18px Inter">☰</span></div><div style="position:absolute;left:24px;top:62px;font:900 30px Inter;letter-spacing:-.03em;line-height:1.05">Indiranagar ki<br>best biryani.</div></div>
        <div style="position:absolute;left:20px;right:20px;top:440px;display:grid;grid-template-columns:1fr 1fr;gap:10px">${[['⏰', 'Open till 11 PM'], ['📍', 'Indiranagar'], ['⭐', '4.9 on Google'], ['🍽', '120+ dishes']].map(([e, t]) => `<div style="height:64px;border-radius:16px;background:#221a12;display:flex;align-items:center;gap:10px;padding:0 14px;font:800 13px Inter"><span style="font-size:22px">${e}</span>${t}</div>`).join('')}</div>
        <div data-k="badges" style="position:absolute;left:20px;right:20px;bottom:40px;display:flex;gap:10px">${['Get it on Android', 'Download on iPhone'].map((t) => `<div style="flex:1;height:58px;border-radius:14px;background:#000;border:2px solid #555;display:flex;align-items:center;justify-content:center;font:800 13px Inter">${t}</div>`).join('')}</div></div>`);
    },

    // ------------------------------------------------------------------ 21. owner dashboard (1180x820)
    dash() {
      RB.css();
      const kpi = [['Aaj ki sales', '₹48,250', 'k-sales', '#ffb347'], ['Orders', '132', 'k-ord', '#7fe7ff'], ['Avg table time', '41 min', 'k-tt', '#b6ff3b'], ['Online (app)', '38', 'k-on', '#ff7eb6']];
      const menu = [['Dum Biryani', 1, 64], ['Butter Chicken', 1, 40], ['Paneer Tikka', 1, 22], ['Lava Cake', 0, 0]];
      const staff = [['Raju', 'Waiter', '#3ddc84'], ['Meena', 'Chef', '#3ddc84'], ['Arif', 'Rider', '#ffb02e'], ['Sonu', 'Waiter', '#3ddc84']];
      return el(`<div class="rbx" style="width:1180px;height:820px;background:#0e0f13;color:#eef0f5;display:flex">
        <div style="width:96px;background:#15171d;display:flex;flex-direction:column;align-items:center;padding-top:24px;gap:22px">${mark(52)}${['▦', '☰', '🍛', '📦', '👥', '🧾', '📊'].map((e, i) => `<span data-k="nav-${i}" style="width:56px;height:56px;border-radius:16px;${i === 0 ? 'background:#2a2d36' : ''};display:flex;align-items:center;justify-content:center;font-size:24px;color:#9aa0ad">${e}</span>`).join('')}</div>
        <div style="flex:1;padding:26px 30px;position:relative">
          <div class="row" style="justify-content:space-between"><div><div style="font:600 15px Inter;color:#8a8f9c">Good evening 👋</div><div style="font:900 32px Inter;letter-spacing:-.02em">Tadka House · Live</div></div><span style="height:44px;padding:0 18px;border-radius:22px;background:#1e2028;display:flex;align-items:center;gap:10px;font:800 15px Inter"><i style="width:10px;height:10px;border-radius:5px;background:#3ddc84;box-shadow:0 0 10px #3ddc84"></i>All systems live</span></div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:22px">${kpi.map(([n, v, k, c]) => `<div data-k="${k}" style="height:120px;border-radius:22px;background:#171920;padding:18px 20px;position:relative;overflow:hidden"><div style="font:700 14px Inter;color:#8a8f9c">${n}</div><div data-k="${k}-v" style="font:900 36px Inter;letter-spacing:-.03em;margin-top:8px;color:${c}">${v}</div><i style="position:absolute;right:-20px;bottom:-20px;width:90px;height:90px;border-radius:50%;background:${c}14"></i></div>`).join('')}</div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:16px;margin-top:16px">
            <div data-k="live" style="height:300px;border-radius:22px;background:#171920;padding:18px 20px;overflow:hidden"><div class="row" style="justify-content:space-between;font:800 16px Inter"><span>Live orders</span><span style="color:#8a8f9c;font-weight:700">table + app</span></div>
              <div data-k="lo" style="margin-top:12px">${[['T5', 'Dum Biryani · Full', 'Cooking', '#ffb02e'], ['APP', 'Butter Chicken ×2', 'Out for delivery', '#7fe7ff'], ['T2', 'Paneer Tikka', 'Served', '#3ddc84'], ['T7', 'Masala Dosa ×2', 'New', '#ff7eb6']].map(([t, n, s, c], i) => `<div data-k="lo-${i}" class="row" style="height:52px;border-radius:14px;background:#1e2028;margin-bottom:8px;padding:0 14px;gap:12px;font:700 15px Inter"><b style="width:46px;color:${c}">${t}</b><span style="flex:1" class="nw">${n}</span><span style="height:28px;padding:0 10px;border-radius:14px;background:${c}22;color:${c};font:800 12px Inter;display:flex;align-items:center">${s}</span></div>`).join('')}</div></div>
            <div data-k="menu" style="height:300px;border-radius:22px;background:#171920;padding:18px 20px"><div class="row" style="justify-content:space-between;font:800 16px Inter"><span>Menu &amp; stock</span><span style="color:#8a8f9c;font-weight:700">auto</span></div>${menu.map(([n, on, st], i) => `<div data-k="mi-${i}" style="margin-top:14px"><div class="row" style="justify-content:space-between;font:700 15px Inter"><span>${n}</span><span data-k="sw-${i}" style="display:inline-block;flex:none;width:46px;height:26px;border-radius:13px;background:${on ? '#3ddc84' : '#3a3d48'};position:relative"><i style="position:absolute;top:3px;${on ? 'right:3px' : 'left:3px'};width:20px;height:20px;border-radius:10px;background:#fff"></i></span></div><div style="margin-top:6px;height:8px;border-radius:4px;background:#262934"><i data-k="stk-${i}" style="display:block;height:100%;width:${st}%;border-radius:4px;background:${st < 25 ? '#ff3b47' : '#ffb347'}"></i></div></div>`).join('')}</div></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px">
            <div data-k="staff" style="height:150px;border-radius:22px;background:#171920;padding:18px 20px"><div style="font:800 16px Inter">Staff on shift</div><div class="row" style="gap:12px;margin-top:14px">${staff.map(([n, r, c], i) => `<div data-k="sf-${i}" style="flex:1;text-align:center"><div style="width:56px;height:56px;margin:0 auto;border-radius:28px;background:#262934;display:flex;align-items:center;justify-content:center;font:900 20px Inter;box-shadow:0 0 0 3px ${c}">${n[0]}</div><div style="font:800 13px Inter;margin-top:6px">${n}</div><div style="font:600 11px Inter;color:#8a8f9c">${r}</div></div>`).join('')}</div></div>
            <div data-k="billing" style="height:150px;border-radius:22px;background:#171920;padding:18px 20px"><div class="row" style="justify-content:space-between;font:800 16px Inter"><span>Billing</span><span style="color:#3ddc84">● GST ready</span></div><div class="row" style="gap:12px;margin-top:14px">${[['UPI', '62%', '#3ddc84'], ['Card', '24%', '#7fe7ff'], ['Cash', '14%', '#ffb347']].map(([n, v, c]) => `<div style="flex:1;height:70px;border-radius:16px;background:#1e2028;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font:900 22px Inter;color:${c}">${v}</b><span style="font:700 12px Inter;color:#8a8f9c">${n}</span></div>`).join('')}</div></div></div></div></div>`);
    },

    // ------------------------------------------------------------------ 22. night report (indigo)
    report() {
      RB.css();
      const hrs = [12, 18, 30, 22, 14, 26, 48, 72, 96, 84, 58, 30];
      return el(`<div class="rb" style="background:linear-gradient(180deg,#1a1446,#0b0920);color:#ece8ff">${sb('#ece8ff', '11:58')}
        <div data-k="moon" style="position:absolute;right:30px;top:70px;width:70px;height:70px;border-radius:50%;box-shadow:-16px 10px 0 0 #ffe9a8"></div>
        <div style="position:absolute;left:24px;top:84px"><div style="font:800 12px Inter;letter-spacing:.24em;color:#a99cff">DAILY REPORT · SAT</div><div style="font:900 32px Inter;letter-spacing:-.03em;margin-top:6px">Aaj ka hisaab 🌙</div></div>
        <div style="position:absolute;left:24px;right:24px;top:170px;height:120px;border-radius:22px;background:rgba(255,255,255,.06);padding:18px 20px"><div style="font:700 13px Inter;color:#a99cff">TOTAL SALES</div><div data-k="tot" style="font:900 46px Inter;letter-spacing:-.03em;margin-top:4px">₹0</div><div style="font:700 13px Inter;color:#7dffb0;margin-top:2px">▲ 18% vs last Sat</div></div>
        <div data-k="chart" style="position:absolute;left:24px;right:24px;top:310px;height:190px;border-radius:22px;background:rgba(255,255,255,.06);padding:16px 16px 26px;display:flex;align-items:flex-end;gap:8px">${hrs.map((v, i) => `<i data-k="bar-${i}" style="flex:1;height:${v}%;border-radius:6px 6px 2px 2px;background:${i === 8 ? '#ffd36b' : 'linear-gradient(#8f7dff,#5a46d8)'};transform-origin:50% 100%"></i>`).join('')}<span style="position:absolute;left:16px;bottom:6px;font:700 10px Inter;color:#8a80c8">12PM</span><span style="position:absolute;right:16px;bottom:6px;font:700 10px Inter;color:#8a80c8">11PM</span></div>
        <div style="position:absolute;left:24px;right:24px;top:518px;display:grid;grid-template-columns:1fr 1fr;gap:10px">${[['🏆 Top dish', 'Dum Biryani', 'rp-0'], ['🧾 Orders', '132', 'rp-1'], ['📱 App orders', '38 · ₹0 comm.', 'rp-2'], ['⭐ Reviews', '+21 today', 'rp-3']].map(([a, b, k]) => `<div data-k="${k}" style="height:84px;border-radius:18px;background:rgba(255,255,255,.06);padding:14px 16px"><div style="font:700 12px Inter;color:#a99cff">${a}</div><div style="font:900 17px Inter;margin-top:6px" class="nw">${b}</div></div>`).join('')}</div>
        <div style="position:absolute;left:0;right:0;bottom:36px;text-align:center;font:700 13px Inter;color:#8a80c8">Good night, owner saab 😴</div></div>`);
    },

    // ------------------------------------------------------------------ interactions (seek-safe)
    tap(tl, e, t, { color = 'rgba(255,255,255,.65)', press = 0.92 } = {}) {
      if (!e) return; if (getComputedStyle(e).position === 'static') e.style.position = 'relative'; e.style.overflow = 'hidden';
      const r = document.createElement('i'); r.className = 'rip'; r.style.cssText = `position:absolute;left:${e.offsetWidth / 2}px;top:${e.offsetHeight / 2}px;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:${color};opacity:0;pointer-events:none;z-index:30`; e.appendChild(r);
      tl.fromTo(e, { scale: 1 }, { scale: press, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1, immediateRender: false }, t);
      tl.fromTo(r, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: Math.max(6, e.offsetWidth / 12), duration: 0.5, ease: 'power2.out', immediateRender: false }, t);
    },
    typeInto(tl, span, text, t, dur) { MK.drive(tl, t, dur, (lt, p) => { span.textContent = lt > 0 ? text.slice(0, Math.round(p * text.length)) : ''; }); },
    count(tl, span, from, to, t, dur, fmt = (v) => Math.round(v).toLocaleString('en-IN')) { MK.drive(tl, t, dur, (lt, p) => { span.textContent = fmt(from + (to - from) * gsap.parseEase('power3.out')(p)); }); },
    /** a finger cursor (white glove circle) that travels and presses — lives in a host layer */
    finger(host) { const f = document.createElement('div'); f.style.cssText = 'position:absolute;left:0;top:0;width:86px;height:86px;margin:-14px 0 0 -30px;pointer-events:none;z-index:200;opacity:0'; f.innerHTML = `<svg width="86" height="86" viewBox="0 0 86 86"><circle cx="30" cy="14" r="12" fill="rgba(255,255,255,.35)"/><path d="M24 14c0-4 6-4 6 0v26l4-2c0-4 6-4 6 0v2l3-1c1-4 6-3 6 1v2l3-1c1-3 6-3 6 1v14c0 10-6 18-16 18h-6c-7 0-11-4-14-9l-9-14c-2-4 2-7 5-4l6 6z" fill="#ffe2c6" stroke="#5a3a20" stroke-width="2.4" stroke-linejoin="round"/></svg>`; host.appendChild(f); return f; },
  };
})();
