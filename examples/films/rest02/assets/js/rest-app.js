// rest01 — the restaurant's OWN system ("Tadka House", fictional demo restaurant) + the two SPOOF giants.
// Every phone screen is a real 390x844 layout (APP.mount scales it edge to edge into APP.phone from r01-app.js).
// Every screen has its own design language:
//   RA.feed()        spoof delivery-app feed (hot red, sponsored rows, "Ad" chips)          — the villain's app
//   RA.menu()        QR digital menu (cream paper + saffron, photo dishes, category rail)
//   RA.status()      order placed: black + lime ETA ring, kitchen stages
//   RA.service()     table service sheet: frosted glass, Call waiter / Wi-Fi / Water tiles
//   RA.bill()        bill: receipt-white with zig-zag edge, 3 payment cards
//   RA.review()      review: deep plum, 5 big stars, "Google review" link card
//   RA.splash()      own app splash (Tadka House maroon, embossed logo)
//   RA.booking()     table booking: dark floor-plan, seats, time chips
//   RA.track()       live tracking: map, route, rider card
//   RA.crm()         customers + birthdays (mint list)
//   RA.lock()        a customer's lock screen with notification slot
//   RA.search()      neutral search engine results ("best biryani near me")
//   RA.comments()    reel comment sheet with keyboard
//   RA.zomaato(px) / RA.petpooja(px) → spoof logo SVG strings (parody marks, never the real ones)
(function () {
  const F = { biryani: 'assets/gen2/biryani.png', butter: 'assets/gen2/butter.png', paneer: 'assets/gen2/paneer.png', dosa: 'assets/gen2/dosa.png', lassi: 'assets/gen2/lassi.png', lava: 'assets/gen2/lava.png' };
  const css = `
  .ra{position:absolute;left:0;top:0;width:390px;height:844px;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif;color:#141414}
  .ra *{box-sizing:border-box}
  .ra .sb{height:48px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 26px 6px;font:700 15px Inter}
  .ra .sb b{display:flex;gap:4px;align-items:flex-end}.ra .sb b i{display:block;width:4px;border-radius:2px;background:currentColor}
  .ra .bat{width:24px;height:11px;border:2px solid currentColor;border-radius:3px;position:relative;margin-left:4px}.ra .bat:after{content:'';position:absolute;left:1px;top:1px;bottom:1px;width:72%;background:currentColor}
  .ra .row{display:flex;align-items:center}
  .ra .nw{white-space:nowrap;overflow:hidden}
  .ra .btn{display:flex;align-items:center;justify-content:center;height:54px;border-radius:16px;font:800 17px Inter;white-space:nowrap}
  .ra .dish{display:flex;gap:12px;padding:12px 0;border-bottom:1px dashed rgba(60,40,20,.18);position:relative}
  .ra .dish .ph{width:96px;height:84px;border-radius:16px;background:#f3e6cf;display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden}
  .ra .dish .ph img{width:92px;height:80px;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.22))}
  .ra .dish .nm{font:800 16px Inter;line-height:1.2}.ra .dish .ds{font:500 12px Inter;color:#8a7a66;margin-top:3px;line-height:1.3}
  .ra .dish .pr{font:800 15px Inter;margin-top:6px}
  .ra .veg{display:inline-block;width:13px;height:13px;border:2px solid #1a9b4b;border-radius:3px;position:relative;margin-right:6px;vertical-align:-1px}.ra .veg:after{content:'';position:absolute;left:2px;top:2px;width:5px;height:5px;border-radius:50%;background:#1a9b4b}
  .ra .nv{border-color:#b3261e}.ra .nv:after{background:#b3261e}
  .ra .add{position:absolute;right:0;bottom:14px;height:34px;padding:0 16px;border-radius:10px;background:#fff;border:2px solid #e2590f;color:#e2590f;display:flex;align-items:center;font:900 13px Inter;box-shadow:0 4px 10px rgba(226,89,15,.18)}
  .ra .chip{display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:17px;font:800 13px Inter;white-space:nowrap}
  .ra .rip{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.6);pointer-events:none;opacity:0;z-index:30}
  .ra .kb{position:absolute;left:0;right:0;bottom:0;height:250px;background:#d1d4da;padding:10px 4px;display:flex;flex-direction:column;gap:9px}
  .ra .kb div{display:flex;justify-content:center;gap:5px}.ra .kb span{width:33px;height:42px;border-radius:6px;background:#fff;box-shadow:0 1px 0 #898a8d;display:flex;align-items:center;justify-content:center;font:500 18px Inter;color:#111}
  `;
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (c = '#111', t = '8:42') => `<div class="sb" style="color:${c}"><span>${t}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i><span class="bat"></span></b></div>`;
  const kb = (accent = '#e2590f') => `<div class="kb" data-k="kb">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => `<div>${[...r].map((c) => `<span data-k="key-${c}">${c}</span>`).join('')}</div>`).join('')}<div><span style="width:200px">space</span><span style="width:80px;background:${accent};color:#fff;font-size:14px">send</span></div></div>`;
  // Tadka House mark: a flame in a handi
  const mark = (s = 40, c = '#ffb347', b = '#7a1424') => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="${b}"/><path d="M9 21h22l-2.2 9.5a3 3 0 0 1-2.9 2.3H14.1a3 3 0 0 1-2.9-2.3z" fill="${c}"/><rect x="7" y="18.5" width="26" height="3.4" rx="1.7" fill="${c}"/><path d="M20 6c3.6 4 5 6.6 2.6 9.6 1.2-2.4-.6-3.8-2.6-5.2-1.8 2.2-3.6 3.4-2.2 6.4C14.6 14 16 9.6 20 6z" fill="#fff3e0"/></svg>`;
  const star = (s = 30, f = '#ffc531', st = 'none') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3l-6 3.3 1.3-6.7-5-4.7 6.8-.8z" fill="${f}" stroke="${st}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

  window.RA = {
    F, mark, star,
    css() { if (document.getElementById('ra-css')) return; const s = document.createElement('style'); s.id = 'ra-css'; s.textContent = css; document.head.appendChild(s); },
    q: (root, k) => [...root.querySelectorAll('[data-k]')].find((e) => e.getAttribute('data-k') === k) || null,
    qa: (root, pre) => [...root.querySelectorAll('[data-k]')].filter((e) => e.getAttribute('data-k').startsWith(pre)),
    // ------------------------------------------------------------------ SPOOF MARKS (parody, deliberately not the real logos)
    /** "zomaato": a fat red pill, lowercase wordmark, the second "a" is a crying face, and a "%" bites the end */
    zomaato(w = 420, { cry = true, id = 'zm' } = {}) {
      return `<svg width="${w}" height="${(w * 0.36).toFixed(0)}" viewBox="0 0 420 150" data-k="${id}"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4b5c"/><stop offset="1" stop-color="#c8102e"/></linearGradient></defs>
        <rect x="4" y="10" width="412" height="130" rx="65" fill="url(#${id}g)"/><rect x="4" y="10" width="412" height="64" rx="32" fill="rgba(255,255,255,.14)"/>
        <text x="40" y="104" font-family="Inter" font-weight="900" font-style="italic" font-size="78" fill="#fff" letter-spacing="-3">zom</text>
        <g transform="translate(206 78)"><circle r="27" fill="#fff"/><circle cx="-9" cy="-5" r="4.2" fill="#c8102e"/><circle cx="9" cy="-5" r="4.2" fill="#c8102e"/>
          <path d="M-10 13 Q0 ${cry ? 4 : 20} 10 13" stroke="#c8102e" stroke-width="4" fill="none" stroke-linecap="round"/>${cry ? '<path d="M-9 0 q-3 8 0 11 q3-3 0-11z" fill="#6fd3ff"/>' : ''}</g>
        <text x="236" y="104" font-family="Inter" font-weight="900" font-style="italic" font-size="78" fill="#fff" letter-spacing="-3">ato</text>
        <g transform="translate(376 38) rotate(14)"><circle r="25" fill="#ffd21f" stroke="#7a0010" stroke-width="4"/><text x="0" y="12" text-anchor="middle" font-family="Inter" font-weight="900" font-size="32" fill="#7a0010">%</text></g></svg>`;
    },
    /** "Pet-Pooja": a POS machine with a round belly ("pet") — receipt tongue, coin slot mouth */
    petpooja(w = 420, { id = 'pp', belly = 1 } = {}) {
      return `<svg width="${w}" height="${(w * 0.36).toFixed(0)}" viewBox="0 0 420 150" data-k="${id}"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb02e"/><stop offset="1" stop-color="#f07b00"/></linearGradient></defs>
        <g transform="translate(70 75)"><ellipse rx="${(56 * belly).toFixed(1)}" ry="${(52 * belly).toFixed(1)}" cy="8" fill="url(#${id}g)" stroke="#5a2a00" stroke-width="5"/><rect x="-38" y="-62" width="76" height="40" rx="9" fill="#2b2016" stroke="#5a2a00" stroke-width="5"/><rect x="-30" y="-55" width="60" height="26" rx="5" fill="#9cf0a8"/><text x="0" y="-36" text-anchor="middle" font-family="JB Mono, monospace" font-weight="700" font-size="16" fill="#0b3b14">₹₹₹</text>
          <circle cx="-16" cy="2" r="6" fill="#5a2a00"/><circle cx="16" cy="2" r="6" fill="#5a2a00"/><rect x="-16" y="20" width="32" height="7" rx="3.5" fill="#5a2a00"/><circle cx="0" cy="44" r="5" fill="#5a2a00" opacity=".55"/></g>
        <text x="142" y="70" font-family="Inter" font-weight="900" font-size="58" fill="#fff" letter-spacing="-2">Pet</text><text x="142" y="128" font-family="Inter" font-weight="900" font-size="58" fill="#ffb02e" letter-spacing="-2">Pooja</text>
        </svg>`;
    },
    // ------------------------------------------------------------------ villain's app feed
    feed() {
      const card = (name, sub, img, k, ad, rating) => `<div data-k="${k}" style="margin:0 16px 14px;border-radius:20px;background:#fff;box-shadow:0 8px 22px rgba(80,0,10,.12);overflow:hidden;position:relative">
        <div style="height:118px;background:#2a1013;display:flex;align-items:center;justify-content:center;position:relative"><img src="${img}" style="height:112px;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.4))"/>${ad ? `<span data-k="${k}-ad" class="chip" style="position:absolute;left:10px;top:10px;height:26px;background:#ffd21f;color:#111;font-size:11px">Ad · Sponsored</span>` : ''}<span class="chip" style="position:absolute;right:10px;bottom:10px;height:26px;background:#1a7f37;color:#fff;font-size:12px">${rating} ★</span></div>
        <div style="padding:10px 14px 12px"><div class="nw" style="font:900 17px Inter">${name}</div><div class="nw" style="font:600 12px Inter;color:#8a8a8a;margin-top:3px">${sub}</div></div></div>`;
      return el(`<div class="ra" style="background:#fff3f3">${sb('#111')}
        <div style="padding:6px 16px 0" class="row"><div style="flex:1"><div style="font:900 13px Inter;color:#c8102e">📍 Home</div><div class="nw" style="font:600 12px Inter;color:#777">MG Road, Sector 14</div></div><div style="width:38px;height:38px;border-radius:50%;background:#c8102e"></div></div>
        <div style="margin:12px 16px;height:50px;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.08);display:flex;align-items:center;padding:0 16px;font:600 15px Inter;color:#999">🔍 Search "biryani"</div>
        <div data-k="banner" style="margin:0 16px 14px;height:110px;border-radius:20px;background:linear-gradient(120deg,#c8102e,#ff4b5c);color:#fff;padding:16px;position:relative;overflow:hidden"><div style="font:900 24px Inter;line-height:1.05">FLAT 60% OFF*</div><div style="font:600 12px Inter;opacity:.85;margin-top:6px">*discount restaurant ke paise se 😇</div><div style="position:absolute;right:-20px;bottom:-30px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.14)"></div></div>
        <div style="font:900 15px Inter;margin:0 16px 10px;letter-spacing:.02em">RECOMMENDED FOR YOU</div>
        ${card('Tadka House', 'Biryani · North Indian · 1.2 km', F.biryani, 'mine', true, '4.6')}
        ${card('Spice Junction', 'Mughlai · 2.8 km', F.butter, 'c2', true, '4.1')}
        ${card('Dosa Point', 'South Indian · 3.1 km', F.dosa, 'c3', false, '4.0')}
      </div>`);
    },
    // ------------------------------------------------------------------ QR digital menu
    menu({ table = 7 } = {}) {
      const d = (k, n, ds, p, img, veg) => `<div class="dish" data-k="d-${k}"><div class="ph"><img data-k="d-${k}-img" src="${img}"/></div><div style="flex:1;min-width:0"><div class="nm nw"><span class="veg ${veg ? '' : 'nv'}"></span>${n}</div><div class="ds">${ds}</div><div class="pr">₹${p}</div></div><div class="add" data-k="d-${k}-add">ADD +</div></div>`;
      return el(`<div class="ra" style="background:#fbf3e4">${sb('#fff')}
        <div style="position:absolute;left:0;top:0;right:0;height:210px;background:linear-gradient(160deg,#7a1424,#3a0a12);z-index:0"></div>
        <div style="position:relative;z-index:1;padding:6px 20px 0;color:#fff"><div class="row" style="gap:10px">${mark(44)}<div><div style="font:900 22px Inter;letter-spacing:-.02em">Tadka House</div><div style="font:600 12px Inter;opacity:.75">Dine-in menu · Table ${table}</div></div><span data-k="tbl" class="chip" style="margin-left:auto;background:#ffb347;color:#3a0a12">T-${table}</span></div>
          <div class="row" style="gap:8px;margin-top:16px"><span class="chip" style="background:rgba(255,255,255,.16);color:#fff">⭐ 4.8</span><span class="chip" style="background:rgba(255,255,255,.16);color:#fff">⏱ 18 min</span><span class="chip" style="background:rgba(255,255,255,.16);color:#fff">Wi-Fi free</span></div></div>
        <div data-k="cats" class="row" style="position:relative;z-index:1;gap:8px;margin:18px 0 0;padding:0 16px;overflow:hidden"><span class="chip" style="background:#e2590f;color:#fff">Biryani</span><span class="chip" style="background:#fff;color:#3a0a12">Curries</span><span class="chip" style="background:#fff;color:#3a0a12">Tandoor</span><span class="chip" style="background:#fff;color:#3a0a12">Desserts</span></div>
        <div data-k="list" style="position:relative;z-index:1;margin:14px 16px 0;padding:4px 14px;border-radius:22px;background:#fff;box-shadow:0 10px 30px rgba(60,20,0,.1)">
          ${d('biryani', 'Dum Biryani', 'Handi, saffron rice, 24h marinade', 349, F.biryani, false)}
          ${d('butter', 'Butter Chicken', 'Makhani gravy, cream swirl', 299, F.butter, false)}
          ${d('paneer', 'Paneer Tikka', 'Tandoor charred, mint chutney', 249, F.paneer, true)}
          ${d('lassi', 'Mango Lassi', 'Alphonso, thick, chilled', 129, F.lassi, true)}
        </div>
        <div data-k="cart" style="position:absolute;left:16px;right:16px;bottom:24px;height:64px;border-radius:20px;background:#1a7f37;color:#fff;display:flex;align-items:center;padding:0 18px;box-shadow:0 14px 30px rgba(26,127,55,.35);z-index:5"><div><div style="font:800 12px Inter;opacity:.85"><span data-k="cartn">0</span> items</div><div style="font:900 18px Inter">₹<span data-k="cartt">0</span></div></div><div data-k="send" style="margin-left:auto;font:900 16px Inter" class="nw">Send order ➜</div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ order placed + ETA
    status({ eta = 18 } = {}) {
      const st = (k, n, i) => `<div class="row" data-k="st-${k}" style="gap:12px;padding:12px 0"><div data-k="st-${k}-dot" style="width:30px;height:30px;border-radius:50%;border:3px solid #333;display:flex;align-items:center;justify-content:center;font:900 13px Inter;color:#000">${i}</div><div style="font:800 15px Inter;color:#e8e8e8">${n}</div></div>`;
      return el(`<div class="ra" style="background:#0c0d0f;color:#fff">${sb('#fff')}
        <div style="text-align:center;margin-top:20px;font:800 13px Inter;letter-spacing:.2em;color:#c6ff3d">ORDER CONFIRMED · T-7</div>
        <div style="position:relative;width:250px;height:250px;margin:26px auto 0"><svg width="250" height="250" viewBox="0 0 250 250" style="position:absolute;inset:0;transform:rotate(-90deg)"><circle cx="125" cy="125" r="108" stroke="#222" stroke-width="18" fill="none"/><circle data-k="ring" cx="125" cy="125" r="108" stroke="#c6ff3d" stroke-width="18" fill="none" stroke-linecap="round" stroke-dasharray="678.6" stroke-dashoffset="678.6"/></svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font:900 84px Inter;letter-spacing:-.05em;line-height:1"><span data-k="eta">${eta}</span></div><div style="font:800 14px Inter;color:#9a9a9a;letter-spacing:.1em">MIN MEIN KHAANA</div></div></div>
        <div style="margin:26px 30px 0">${st('rec', 'Order kitchen mein pahuncha', 1)}${st('cook', 'Chef ne banana shuru kiya', 2)}${st('plate', 'Plating · table pe aa raha hai', 3)}</div>
        <div class="row" style="position:absolute;left:20px;right:20px;bottom:30px;gap:10px"><div data-k="bw" class="btn" style="flex:1;background:#1c1d21;color:#fff">🛎 Waiter</div><div data-k="bf" class="btn" style="flex:1;background:#1c1d21;color:#fff">📶 Wi-Fi</div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ table service sheet
    service() {
      const tile = (k, ic, n, s, bg) => `<div data-k="${k}" style="height:150px;border-radius:24px;background:${bg};padding:16px;position:relative;overflow:hidden"><div style="font-size:40px">${ic}</div><div style="font:900 18px Inter;margin-top:14px">${n}</div><div class="nw" style="font:600 12px Inter;opacity:.7;margin-top:3px">${s}</div></div>`;
      return el(`<div class="ra" style="background:linear-gradient(180deg,#26324a,#0e1220);color:#fff">${sb('#fff')}
        <div style="padding:14px 22px 0"><div style="font:800 13px Inter;letter-spacing:.18em;color:#8fb4ff">TABLE 7 · SERVICE</div><div style="font:900 30px Inter;letter-spacing:-.02em;margin-top:6px">Kya chahiye?</div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:20px 18px 0">
          ${tile('t-waiter', '🛎️', 'Call waiter', 'Ek tap, waiter aa raha', 'rgba(255,255,255,.1)')}${tile('t-wifi', '📶', 'Wi-Fi', 'Password turant', 'rgba(255,255,255,.1)')}
          ${tile('t-water', '💧', 'Paani', 'Bottle ya jug', 'rgba(255,255,255,.1)')}${tile('t-bill', '🧾', 'Bill', 'Phone pe hi', 'rgba(255,255,255,.1)')}</div>
        <div data-k="wifi" style="position:absolute;left:18px;right:18px;bottom:28px;height:170px;border-radius:26px;background:#fff;color:#111;padding:20px;opacity:0"><div style="font:800 12px Inter;color:#888;letter-spacing:.14em">WI-FI · TADKA_HOUSE</div><div style="font:900 30px 'JB Mono',monospace;margin-top:12px;letter-spacing:.02em" data-k="pw">biryani@349</div><div class="btn" style="height:44px;margin-top:16px;background:#2f6bff;color:#fff;font-size:15px">Connect ✓</div></div>
        <div data-k="ping" style="position:absolute;left:18px;right:18px;top:410px;height:60px;border-radius:18px;background:#1a7f37;display:flex;align-items:center;justify-content:center;font:900 16px Inter;opacity:0" class="nw">✓ Rahul aa raha hai · 30 sec</div>
      </div>`);
    },
    // ------------------------------------------------------------------ bill + payment choice
    bill() {
      const li = (n, q, p) => `<div class="row" style="justify-content:space-between;padding:7px 0;font:600 14px Inter"><span class="nw">${q} × ${n}</span><span>₹${p}</span></div>`;
      const pay = (k, ic, n, s, c) => `<div data-k="${k}" class="row" style="gap:12px;height:66px;border-radius:18px;background:#fff;border:2px solid #ececec;padding:0 16px;margin-top:10px;position:relative"><div style="width:42px;height:42px;border-radius:12px;background:${c};display:flex;align-items:center;justify-content:center;font-size:22px">${ic}</div><div><div style="font:900 15px Inter">${n}</div><div style="font:600 11px Inter;color:#888">${s}</div></div><div data-k="${k}-r" style="margin-left:auto;width:22px;height:22px;border-radius:50%;border:2px solid #ccc"></div></div>`;
      return el(`<div class="ra" style="background:#efe9df">${sb('#111')}
        <div style="margin:10px 18px 0;background:#fff;border-radius:18px 18px 0 0;padding:18px 18px 10px;position:relative">
          <div class="row" style="gap:10px">${mark(36)}<div><div style="font:900 17px Inter">Tadka House</div><div style="font:600 11px Inter;color:#999">Bill · Table 7 · #T7-0418</div></div></div>
          <div style="border-top:2px dashed #e4e0d8;margin:14px 0 6px"></div>
          ${li('Dum Biryani', 1, 349)}${li('Butter Chicken', 1, 299)}${li('Mango Lassi', 2, 258)}
          <div style="border-top:2px dashed #e4e0d8;margin:8px 0"></div>
          <div class="row" style="justify-content:space-between;font:600 13px Inter;color:#888;padding:3px 0"><span>GST 5%</span><span>₹45</span></div>
          <div class="row" style="justify-content:space-between;font:900 24px Inter;padding:8px 0 4px"><span>Total</span><span>₹<span data-k="tot">951</span></span></div></div>
        <svg width="354" height="14" style="display:block;margin:0 18px"><path d="M0 0 ${Array.from({ length: 30 }, (_, i) => `L${i * 12 + 6} 12 L${i * 12 + 12} 0`).join(' ')} L354 0Z" fill="#fff"/></svg>
        <div style="padding:6px 18px 0"><div style="font:800 12px Inter;color:#888;letter-spacing:.14em;margin:6px 0 0">KAISE PAY KAROGE?</div>
          ${pay('p-upi', '⚡', 'Online · UPI / Card', 'Phone se, abhi', '#e8f0ff')}${pay('p-cash', '💵', 'Cash at table', 'Waiter le jayega', '#e9f8ee')}${pay('p-counter', '🏪', 'Pay at counter', 'Jaate waqt', '#fff1e0')}</div>
        <div data-k="paid" style="position:absolute;inset:0;background:#1a7f37;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0"><svg width="140" height="140" viewBox="0 0 140 140"><circle cx="70" cy="70" r="64" fill="#fff"/><path data-k="tick" d="M40 72 L62 94 L102 48" stroke="#1a7f37" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="110" stroke-dashoffset="110"/></svg><div style="font:900 30px Inter;margin-top:18px">₹951 paid</div><div style="font:600 14px Inter;opacity:.85;margin-top:6px">Shukriya! Phir aana 🙏</div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ review
    review() {
      return el(`<div class="ra" style="background:radial-gradient(ellipse at 50% 20%,#4a1f6b,#1b0b2b 70%);color:#fff">${sb('#fff')}
        <div style="text-align:center;margin-top:34px"><div style="width:84px;height:84px;margin:0 auto;border-radius:24px;background:#fff;display:flex;align-items:center;justify-content:center">${mark(64)}</div><div style="font:900 26px Inter;margin-top:18px">Khaana kaisa laga?</div><div style="font:600 14px Inter;opacity:.7;margin-top:6px">Tadka House · Table 7</div></div>
        <div data-k="stars" class="row" style="justify-content:center;gap:8px;margin-top:30px">${[0, 1, 2, 3, 4].map((i) => `<span data-k="s${i}" style="position:relative;display:inline-block">${star(56, 'rgba(255,255,255,.14)')}<span data-k="sf${i}" style="position:absolute;left:0;top:0;transform:scale(0)">${star(56, '#ffc531')}</span></span>`).join('')}</div>
        <div data-k="txt" style="margin:30px 22px 0;min-height:86px;border-radius:18px;background:rgba(255,255,255,.08);padding:14px 16px;font:600 15px Inter;line-height:1.4"><span data-k="txtt"></span><span style="display:inline-block;width:2px;height:18px;background:#ffc531;vertical-align:-3px"></span></div>
        <div data-k="glink" class="row" style="margin:20px 22px 0;height:72px;border-radius:20px;background:#fff;color:#111;padding:0 16px;gap:12px"><svg width="34" height="34" viewBox="0 0 48 48"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8a10 10 0 0 1-4.4 6.6v5.5h7.1c4.2-3.8 6.5-9.5 6.5-16.1z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7A22 22 0 0 0 24 46z"/><path fill="#FBBC05" d="M11.8 28.2a13 13 0 0 1 0-8.4v-5.7H4.5a22 22 0 0 0 0 19.8z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3A22 22 0 0 0 4.5 14.1l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg><div><div style="font:900 15px Inter">Google pe bhi review do</div><div style="font:600 11px Inter;color:#888">1 tap · link ready</div></div><div style="margin-left:auto;font:900 20px Inter;color:#4285F4">➜</div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ own app: splash
    splash() {
      return el(`<div class="ra" style="background:radial-gradient(ellipse at 50% 40%,#9b1c30,#4a0a16 70%,#2a050c);color:#fff">
        <div data-k="sp-mark" style="position:absolute;left:95px;top:250px;width:200px;height:200px;border-radius:52px;background:linear-gradient(160deg,#fff3e0,#ffd9a8);display:flex;align-items:center;justify-content:center;box-shadow:0 30px 60px rgba(0,0,0,.45),inset 0 -8px 0 rgba(0,0,0,.08)">${mark(150, '#e2590f', '#7a1424')}</div>
        <div data-k="sp-name" style="position:absolute;left:0;right:0;top:500px;text-align:center;font:900 40px Inter;letter-spacing:-.03em" class="nw">Tadka House</div>
        <div data-k="sp-sub" style="position:absolute;left:0;right:0;top:552px;text-align:center;font:700 14px Inter;letter-spacing:.3em;color:#ffb347">APNA APP · APNA NAAM</div>
        <div style="position:absolute;left:150px;right:150px;bottom:90px;height:5px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden"><div data-k="sp-bar" style="width:100%;height:100%;background:#ffb347;transform-origin:0 0;transform:scaleX(0)"></div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ own app: table booking (floor plan)
    booking() {
      const tb = (k, x, y, w, h, n, taken) => `<div data-k="bt-${k}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:14px;background:${taken ? '#3a2a2a' : '#1f3b2c'};border:2px solid ${taken ? '#6b3b3b' : '#3ddc84'};display:flex;align-items:center;justify-content:center;font:900 14px Inter;color:${taken ? '#a77' : '#bff5d4'}">${n}</div>`;
      const tc = (k, t, on) => `<span data-k="tc-${k}" class="chip" style="background:${on ? '#ffb347' : 'rgba(255,255,255,.08)'};color:${on ? '#2a050c' : '#fff'}">${t}</span>`;
      return el(`<div class="ra" style="background:#15110f;color:#fff">${sb('#fff')}
        <div style="padding:8px 20px 0" class="row"><div>${mark(34)}</div><div style="margin-left:10px"><div style="font:900 20px Inter">Table book karo</div><div style="font:600 12px Inter;color:#aaa">Sat, 14 Dec · 4 log</div></div></div>
        <div class="row" style="gap:8px;padding:16px 16px 0;overflow:hidden">${tc('7', '7:00', false)}${tc('730', '7:30', false)}${tc('8', '8:00 PM', false)}${tc('830', '8:30', false)}${tc('9', '9:00', false)}</div>
        <div data-k="plan" style="position:relative;margin:18px 16px 0;height:440px;border-radius:24px;background:repeating-linear-gradient(45deg,#1c1714 0 12px,#1a1512 12px 24px);border:2px solid #2c241f">
          <div style="position:absolute;left:14px;top:12px;font:800 11px Inter;letter-spacing:.2em;color:#776">WINDOW SIDE</div>
          ${tb('1', 20, 40, 90, 70, 'T1', true)}${tb('2', 140, 40, 90, 70, 'T2', false)}${tb('3', 260, 40, 80, 70, 'T3', true)}
          ${tb('4', 20, 150, 140, 90, 'T4 · 4', false)}${tb('5', 190, 150, 150, 90, 'T5', true)}
          ${tb('6', 20, 280, 90, 70, 'T6', false)}${tb('7', 140, 280, 90, 70, 'T7', true)}${tb('8', 260, 280, 80, 70, 'T8', false)}
          <div style="position:absolute;left:14px;bottom:12px;font:800 11px Inter;letter-spacing:.2em;color:#776">KITCHEN ➜</div></div>
        <div data-k="book" class="btn" style="position:absolute;left:16px;right:16px;bottom:26px;background:#ffb347;color:#2a050c">Book T4 · 8:00 PM</div>
        <div data-k="booked" style="position:absolute;inset:0;background:#1a7f37;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0"><div style="font-size:70px">🎉</div><div style="font:900 30px Inter;margin-top:10px">Table booked!</div><div style="font:600 14px Inter;opacity:.85;margin-top:6px">T4 · 8:00 PM · 4 log</div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ own app: live tracking
    track() {
      return el(`<div class="ra" style="background:#e9eef2">
        <svg data-k="map" width="390" height="560" viewBox="0 0 390 560" style="position:absolute;left:0;top:0"><rect width="390" height="560" fill="#e4ebe6"/>
          ${Array.from({ length: 9 }, (_, i) => `<rect x="${(i % 3) * 130 + 14}" y="${Math.floor(i / 3) * 180 + 60}" width="102" height="150" rx="10" fill="${i % 4 === 0 ? '#cfe6c8' : '#f6f7f3'}"/>`).join('')}
          <path d="M0 40H390M0 225H390M0 405H390M0 540H390M0 0" stroke="#fff" stroke-width="16"/><path d="M127 0V560M257 0V560" stroke="#fff" stroke-width="16"/>
          <path data-k="route" d="M60 120 L127 120 L127 225 L257 225 L257 405 L330 405 L330 470" stroke="#e2590f" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 0"/>
          <g transform="translate(60 120)"><circle r="16" fill="#7a1424"/><path d="M-7 -1h14l-1.6 7h-10.8z" fill="#ffb347"/></g><g transform="translate(330 470)"><circle r="16" fill="#111"/><path d="M-6 3v-6l6-5 6 5v6z" fill="#fff"/></g>
          <g data-k="rider"><circle r="20" fill="#fff" stroke="#e2590f" stroke-width="4"/><text y="7" text-anchor="middle" font-size="20">🛵</text></g></svg>
        <div style="position:absolute;left:0;right:0;top:0;padding:0">${sb('#111')}</div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:300px;background:#fff;border-radius:30px 30px 0 0;padding:20px;box-shadow:0 -10px 30px rgba(0,0,0,.1)">
          <div style="width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 16px"></div>
          <div class="row" style="justify-content:space-between"><div><div style="font:800 12px Inter;color:#888;letter-spacing:.12em">ARRIVING IN</div><div style="font:900 34px Inter;letter-spacing:-.03em"><span data-k="tm">12</span> min</div></div><span class="chip" style="background:#e9f8ee;color:#1a7f37">● LIVE</span></div>
          <div class="row" style="gap:12px;margin-top:16px;padding:12px;border-radius:18px;background:#f6f3ef"><div style="width:52px;height:52px;border-radius:50%;background:#ffb347;display:flex;align-items:center;justify-content:center;font-size:26px">🛵</div><div><div style="font:900 16px Inter">Imran · Tadka House rider</div><div style="font:600 12px Inter;color:#888">Apna rider · KA 01 4821</div></div><div style="margin-left:auto;width:44px;height:44px;border-radius:50%;background:#1a7f37;color:#fff;display:flex;align-items:center;justify-content:center">📞</div></div>
          <div class="row" style="justify-content:space-between;margin-top:14px;font:700 13px Inter;color:#666"><span>Commission</span><span data-k="comm" style="font:900 18px Inter;color:#1a7f37">₹0</span></div></div>
      </div>`);
    },
    // ------------------------------------------------------------------ own app: customers & birthdays (CRM)
    crm() {
      const r = (k, n, ph, b, v, c) => `<div data-k="cr-${k}" class="row" style="gap:12px;padding:12px 14px;border-radius:18px;background:#fff;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,60,40,.06)"><div style="width:44px;height:44px;border-radius:50%;background:${c};display:flex;align-items:center;justify-content:center;font:900 17px Inter;color:#fff">${n[0]}</div><div style="min-width:0"><div class="nw" style="font:900 15px Inter">${n}</div><div class="nw" style="font:600 11px Inter;color:#888">${ph} · ${v} visits</div></div><span data-k="cr-${k}-b" class="chip" style="margin-left:auto;background:#eafff2;color:#0d7a43;height:28px;font-size:11px">🎂 ${b}</span></div>`;
      return el(`<div class="ra" style="background:#dff5ea">${sb('#0b3b24')}
        <div style="padding:8px 18px 0;color:#0b3b24"><div style="font:800 12px Inter;letter-spacing:.16em;opacity:.7">TADKA HOUSE · CUSTOMERS</div><div style="font:900 30px Inter;letter-spacing:-.02em;margin-top:4px"><span data-k="cnt">2,418</span> customers</div><div style="font:600 13px Inter;opacity:.7">sabka number · sab aapke paas</div></div>
        <div style="padding:16px 16px 0">${r('riya', 'Riya Sharma', '98xxxx2210', '14 Dec', 23, '#e2590f')}${r('aman', 'Aman Verma', '99xxxx0921', '02 Jan', 11, '#2f6bff')}${r('sana', 'Sana Khan', '97xxxx7781', '19 Feb', 8, '#9b1c30')}${r('vikram', 'Vikram Rao', '90xxxx1123', '30 Mar', 15, '#1a7f37')}${r('neha', 'Neha Joshi', '93xxxx6640', '11 Apr', 6, '#7c4dff')}</div>
        <div data-k="send" class="btn" style="position:absolute;left:16px;right:16px;bottom:26px;background:#0b3b24;color:#fff">🎂 Birthday offer bhejo</div></div>`);
    },
    // ------------------------------------------------------------------ a customer's lock screen
    lock() {
      return el(`<div class="ra" style="background:linear-gradient(170deg,#3b4a7a,#1a1530 60%,#0b0a14);color:#fff">
        <div style="text-align:center;padding-top:70px"><div style="font:600 17px Inter;opacity:.8">Saturday, 14 December</div><div style="font:200 96px Inter;letter-spacing:-.04em;line-height:1.05" data-k="clock">12:00</div></div>
        <div data-k="n" style="position:absolute;left:14px;right:14px;top:300px;border-radius:24px;background:rgba(255,255,255,.88);color:#111;padding:14px 16px;opacity:0;backdrop-filter:blur(10px)"><div class="row" style="gap:8px">${mark(22)}<div style="font:800 12px Inter;color:#666">TADKA HOUSE</div><div style="margin-left:auto;font:600 11px Inter;color:#999">now</div></div><div style="font:900 16px Inter;margin-top:8px">Happy Birthday, Riya! 🎂</div><div style="font:600 14px Inter;color:#444;margin-top:3px;line-height:1.35">Aaj dinner pe aao — dessert humari taraf se free. Table book karein?</div></div>
        <div style="position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:space-between;padding:0 50px"><div style="width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.15)"></div><div style="width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.15)"></div></div></div>`);
    },
    // ------------------------------------------------------------------ neutral search results
    search() {
      const res = (k, n, r, d, own) => `<div data-k="sr-${k}" style="margin:0 14px 10px;padding:14px;border-radius:16px;background:${own ? '#fff7ec' : '#fff'};border:2px solid ${own ? '#ffb347' : '#eee'};position:relative"><div class="row" style="gap:10px">${own ? mark(30) : `<div style="width:30px;height:30px;border-radius:50%;background:#ddd"></div>`}<div style="min-width:0"><div class="nw" style="font:900 16px Inter;color:${own ? '#7a1424' : '#1a3fb0'}">${n}</div><div class="nw" style="font:600 12px Inter;color:#888">${r} ★ · ${d}</div></div>${own ? '<span class="chip" style="margin-left:auto;height:26px;background:#1a7f37;color:#fff;font-size:11px">Order online</span>' : ''}</div></div>`;
      return el(`<div class="ra" style="background:#f4f5f7">${sb('#111')}
        <div data-k="bar" class="row" style="margin:10px 14px 16px;height:54px;border-radius:27px;background:#fff;box-shadow:0 3px 12px rgba(0,0,0,.1);padding:0 18px;gap:10px;font:600 16px Inter"><span style="font-size:18px">🔍</span><span data-k="qt" style="color:#111"></span><span style="display:inline-block;width:2px;height:20px;background:#2f6bff"></span></div>
        <div data-k="list" style="position:relative">${res('a', 'Biryani Mahal', '4.2', '2.1 km', false)}${res('b', 'Royal Dum Pukht', '4.0', '3.4 km', false)}${res('own', 'Tadka House — tadkahouse.in', '4.8', '1.2 km · website', true)}${res('c', 'Paradise Corner', '3.9', '4.0 km', false)}</div></div>`);
    },
    // ------------------------------------------------------------------ reel-app profile (the page they must NOT follow)
    // the Instagram profile from the UltimateMart reel (u02 sProfile), ported and re-branded as Tadka House:
    // handle header, story-ring PFP with the Tadka mark, stats, display name, category, bio, link, Follow / Message,
    // and the 9:14 reel grid. Keys kept for s18: fbtn (Follow), ft (its label), fc (followers), pc, fg.
    profile() {
      // the real @shotlin_official Instagram profile (ported from u02 sProfile, user order 2026-12-07): the Shotlin
      // bolt logo PFP, handle, Software company, bio + shotlin.in; the grid = Shotlin's own reels (this restaurant work)
      const bolt = (h) => `<img src="assets/gen2/shotlin-bolt.png" style="height:${h}px;width:auto;display:block"/>`;
      const pics = [null, 'biryani', 'butter', 'paneer', null, 'lassi', 'dosa', null, 'lava'];
      const tiles = ['#ff7a1a', '#7a1424', '#3a0a12', '#3ddc84', '#3b5bff', '#ffb347', '#1b0b2b', '#8b45e8', '#12a26a'];
      const caps = ['RESTAURANT OS', '', '', '', 'APNA APP', '', '', '0% COMMISSION', ''];
      const icon = (d) => `<svg width="24" height="24" viewBox="0 0 24 24"><path d="${d}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;
      const tile = (p, i) => p
        ? `<img src="${F[p]}" style="width:92%;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))"/>`
        : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:64px;height:64px;border-radius:50%;background:#fbf7f8;display:grid;place-items:center;box-shadow:0 6px 14px rgba(0,0,0,.35)">${bolt(46)}</div><div style="font:900 11px Inter;letter-spacing:.04em;color:#fff;text-align:center;line-height:1.1;padding:0 6px">${caps[i]}</div></div>`;
      return el(`<div class="ra" style="background:#0b0b10;color:#fff">${sb('#fff')}
        <div style="position:relative;padding:6px 18px;color:#fff">
          <div class="row" style="gap:6px;height:34px;align-items:center">
            <div style="font:900 21px Inter;letter-spacing:-.01em">shotlin_official</div>
            <span style="display:inline-flex;width:17px;height:17px;border-radius:50%;background:#3897f0;font:900 10px Inter;align-items:center;justify-content:center">✓</span>
            <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 5 L7 9 L11 5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>
            <i style="width:8px;height:8px;border-radius:50%;background:#ff3040;display:inline-block"></i>
            <div style="margin-left:auto;display:flex;gap:16px;align-items:center">${icon('M12 4v16M4 12h16')}${icon('M4 6h16M4 12h16M4 18h16')}</div>
          </div>
          <div class="row" style="gap:16px;margin-top:10px">
            <div data-k="pfp" style="width:92px;height:92px;border-radius:50%;padding:4px;background:conic-gradient(#ff7a1a,#ff3d5a,#8b45e8,#ff7a1a);flex:none"><div style="width:100%;height:100%;border-radius:50%;background:#0b0b10;padding:3px;box-sizing:border-box"><div style="width:100%;height:100%;border-radius:50%;background:#fbf7f8;display:grid;place-items:center">${bolt(58)}</div></div></div>
            <div style="flex:1;display:flex;justify-content:space-around;text-align:center">${[['pc', '248', 'posts'], ['fc', '31.2K', 'followers'], ['fg', '180', 'following']].map(([k, a, b]) => `<div><div style="font:900 20px Inter" data-k="${k}">${a}</div><div style="font:600 13px Inter;opacity:.7">${b}</div></div>`).join('')}</div>
          </div>
          <div style="margin-top:10px;font:900 16px Inter">Shotlin_Official</div>
          <div style="font:600 13px Inter;color:#a8a8b3;margin-top:1px">Software company</div>
          <div style="font:600 14px Inter;margin-top:2px;line-height:1.3">Where creativity meets code 🔥<br/><span style="color:#8fa8ff">#You</span> dream it, <span style="color:#8fa8ff">#we</span> build it ❤️</div>
          <div style="font:800 14px Inter;color:#8fa8ff;margin-top:3px;display:flex;align-items:center;gap:5px"><svg width="14" height="14" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke="#8fa8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>shotlin.in</div>
          <div style="margin-top:12px;display:flex;gap:8px;position:relative">
            <div data-k="fbtn" class="btn" style="flex:1;height:46px;border-radius:12px;background:#3b5bff;color:#fff;font:800 17px Inter;position:relative;z-index:5"><span data-k="ft">Follow</span></div>
            <div class="btn" style="flex:1;height:46px;border-radius:12px;background:#26262e;color:#fff;font:800 17px Inter">Message</div></div>
          <div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${pics.map((p, i) => `<div style="aspect-ratio:9/14;background:radial-gradient(circle at 50% 42%, ${tiles[i]}, #0b0b10 92%);display:grid;place-items:center;overflow:hidden;position:relative">${tile(p, i)}<span style="position:absolute;left:6px;bottom:5px;font:800 11px Inter;color:#fff;opacity:.85">▶ ${['124K', '9.1K', '51K', '3.3K', '212K', '88K', '7.4K', '61K', '6.6K'][i]}</span></div>`).join('')}</div>
        </div></div>`);
    },
    // ------------------------------------------------------------------ comment sheet
    comments() {
      const c = (n, t, col) => `<div class="row" style="gap:10px;padding:9px 0;align-items:flex-start"><div style="width:34px;height:34px;border-radius:50%;background:${col};flex:none"></div><div><div style="font:800 12px Inter;color:#999">${n}</div><div style="font:600 14px Inter;color:#eee;margin-top:2px">${t}</div></div></div>`;
      return el(`<div class="ra" style="background:#121212;color:#fff">${sb('#fff')}
        <div style="text-align:center;font:900 15px Inter;padding:10px 0;border-bottom:1px solid #222">Comments</div>
        <div style="padding:6px 18px">${c('chef_arjun', 'bhai zomato wale ro rahe honge 😂', '#e2590f')}${c('cafe.mocha.blr', 'humein bhi chahiye apna app', '#2f6bff')}${c('dhaba_on_nh48', 'RESTAURANT ✋', '#1a7f37')}</div>
        <div class="row" style="position:absolute;left:0;right:0;bottom:250px;height:66px;background:#1c1c1c;padding:0 14px;gap:10px;border-top:1px solid #2a2a2a"><div style="width:36px;height:36px;border-radius:50%;background:#7a1424"></div><div data-k="in" class="row" style="flex:1;height:44px;border-radius:22px;border:1.5px solid #444;padding:0 14px;font:800 16px Inter"><span data-k="it"></span><span style="display:inline-block;width:2px;height:20px;background:#ffb347;margin-left:2px"></span></div><div data-k="post" style="font:900 15px Inter;color:#4c8dff">Post</div></div>
        ${kb('#4c8dff')}</div>`);
    },
    // ------------------------------------------------------------------ interactions
    tap(tl, e, t, { color = 'rgba(255,255,255,.65)' } = {}) {
      if (!e) return; if (getComputedStyle(e).position === 'static') e.style.position = 'relative';
      const r = document.createElement('i'); r.className = 'rip'; r.style.background = color; e.appendChild(r);
      gsap.set(r, { left: e.offsetWidth / 2, top: e.offsetHeight / 2 });
      tl.fromTo(e, { scale: 1 }, { scale: 0.92, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1, immediateRender: false }, t);
      tl.fromTo(r, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: 8, duration: 0.45, ease: 'power2.out', immediateRender: false }, t);
    },
    typeInto(tl, span, text, t, dur) { MK.drive(tl, t, dur, (lt, p) => { span.textContent = text.slice(0, Math.round(p * text.length)); }); },
    count(tl, span, from, to, t, dur, fmt = (v) => Math.round(v).toLocaleString('en-IN')) { MK.drive(tl, t, dur, (lt, p) => { span.textContent = fmt(from + (to - from) * gsap.parseEase('power3.out')(p)); }); },
  };
  RA.css();
})();
