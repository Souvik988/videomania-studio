// lnd01 — "Shotlin Laundry" app screens (window.LA). Fictional demo brand made for this film.
// Phone screens are true 390x844 layouts, mounted edge to edge with APP.mount (r01-app.js). Desktop surfaces
// (POS 1280x800, dashboard 1400x880, Google 1200x800) are true desktop layouts scaled into their monitors.
//   LA.logo(size, ink)                    Shotlin Laundry mark (bubble drop + wordmark) as html
//   LA.home / slot / pay / track / otp    customer app (every screen its own design)
//   LA.vQueue / vDelivery                 vendor (partner) app
//   LA.pos / dash / google / splash       POS desktop, master dashboard, Google results, brand splash
//   LA.q(el, key)                         find a [data-k] part   LA.at(el, root) position inside a screen
(function () {
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (col = '#111', time = '9:41') => `<div class="la-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i>&nbsp;<span class="la-bat"></span></b></div>`;
  const css = `
  .la-s{position:absolute;left:0;top:0;width:390px;height:844px;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif;color:#0d1b24;background:#fff}
  .la-sb{height:50px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 6px;font:700 15px Inter,sans-serif;box-sizing:border-box}
  .la-sb b{display:flex;gap:4px;align-items:center}.la-sb b i{display:block;width:4px;border-radius:2px;background:currentColor}
  .la-bat{width:24px;height:11px;border:2px solid currentColor;border-radius:3px;position:relative;display:inline-block}.la-bat:after{content:'';position:absolute;left:1px;top:1px;bottom:1px;width:70%;background:currentColor;border-radius:1px}
  .la-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;font:800 12px Inter,sans-serif;white-space:nowrap}
  .la-btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:18px;font:900 17px Inter,sans-serif;white-space:nowrap}
  .la-card{background:#fff;border-radius:20px;box-shadow:0 8px 22px rgba(10,40,60,.09)}
  .la-rip{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.6);pointer-events:none;opacity:0;z-index:30}
  .la-lr{display:flex;gap:12px;align-items:center;padding:12px;margin:0 18px 12px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(10,40,60,.08)}
  .la-lr .th{width:64px;height:64px;border-radius:16px;display:grid;place-items:center;font:900 26px Inter;color:#fff;flex:none}
  .la-lr .nm{font:900 16px Inter;white-space:nowrap}.la-lr .sub{font:700 12px Inter;color:#6b8290;margin-top:3px;white-space:nowrap}
  .la-lr .pr{margin-left:auto;text-align:right;font:900 15px Inter;white-space:nowrap}.la-lr .pr small{display:block;font:700 11px Inter;color:#6b8290}
  .la-kpi{border-radius:16px;padding:12px 14px;color:#fff}
  .la-kpi b{display:block;font:900 26px Inter;letter-spacing:-.02em}.la-kpi span{font:800 11px Inter;opacity:.85;letter-spacing:.06em;text-transform:uppercase}
  .la-d{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif}
  `;
  const IC = {
    shirt: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M16 6l8 5 8-5 11 7-5 9-5-3v23H15V19l-5 3-5-9z" fill="currentColor"/></svg>',
    trouser: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M13 5h22l3 38h-9l-5-25-5 25h-9z" fill="currentColor"/></svg>',
    saree: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M10 8h28v8H10zM12 18h24l4 24H8z" fill="currentColor"/><path d="M10 38h30" stroke="#ffd23f" stroke-width="4"/></svg>',
    sheet: '<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="6" y="10" width="36" height="28" rx="4" fill="currentColor"/><path d="M6 18h36" stroke="rgba(255,255,255,.6)" stroke-width="3"/></svg>',
    blanket: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M6 14q18-8 36 0v22q-18-8-36 0z" fill="currentColor"/></svg>',
    jeans: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M12 5h24l2 38h-9l-5-24-5 24h-9z" fill="currentColor"/><path d="M12 11h24" stroke="#ffd23f" stroke-width="2.5" stroke-dasharray="3 3"/></svg>',
    bag: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M10 16h28l-3 26H13z" fill="currentColor"/><path d="M17 16v-4a7 7 0 0 1 14 0v4" stroke="currentColor" stroke-width="4" fill="none"/></svg>',
    scooter: '<svg viewBox="0 0 48 48" width="100%" height="100%"><circle cx="11" cy="36" r="6" fill="currentColor"/><circle cx="37" cy="36" r="6" fill="currentColor"/><path d="M11 30h16l6-14h5" stroke="currentColor" stroke-width="4" fill="none"/><rect x="13" y="20" width="12" height="9" rx="2" fill="currentColor"/></svg>',
    iron: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M6 34q2-14 22-14h14v14z" fill="currentColor"/><path d="M18 20q2-8 12-8h8" stroke="currentColor" stroke-width="4" fill="none"/></svg>',
    drum: '<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="8" y="5" width="32" height="38" rx="5" fill="currentColor"/><circle cx="24" cy="27" r="10" fill="rgba(255,255,255,.85)"/><circle cx="24" cy="27" r="6" fill="currentColor" opacity=".5"/></svg>',
    hanger: '<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M24 10a4 4 0 1 1 4 4l-4 4L6 32h36L24 18" stroke="currentColor" stroke-width="4" fill="none" stroke-linejoin="round"/></svg>',
  };
  const logo = (s = 1, ink = '#0d1b24', name = 'Shotlin', sub = 'Laundry') => `<span class="la-logo" style="display:inline-flex;align-items:center;gap:${8 * s}px;white-space:nowrap"><svg width="${34 * s}" height="${34 * s}" viewBox="0 0 40 40"><defs><linearGradient id="lag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fe3d9"/><stop offset="1" stop-color="#0a8a93"/></linearGradient></defs><path d="M20 3C12 13 7 19 7 25a13 13 0 0 0 26 0C33 19 28 13 20 3z" fill="url(#lag)"/><path d="M14 26c3 4 9 4 12 0" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="15" cy="17" r="3" fill="#fff" opacity=".9"/></svg><span style="font:900 ${22 * s}px Inter,sans-serif;letter-spacing:-.03em;color:${ink}">${name}<span style="color:#14c8c0">${sub ? ' ' + sub : ''}</span></span></span>`;
  const LAUNDRIES = [
    ['Shotlin Laundry', '#14c8c0', 'S', '4.9', '1.2 km', '₹79/kg', 'FLAGSHIP'],
    ['Fresh Fold', '#ff7a45', 'F', '4.7', '1.8 km', '₹69/kg', ''],
    ['Sparkle Wash', '#5b5bff', 'W', '4.6', '2.3 km', '₹75/kg', ''],
    ['Press Point', '#e0457b', 'P', '4.8', '2.9 km', '₹15/pc', ''],
    ['Clean Bay', '#22a35b', 'C', '4.5', '3.4 km', '₹65/kg', ''],
    ['Steam & Co.', '#f0a800', 'St', '4.7', '3.9 km', '₹89/kg', ''],
  ];
  window.LA = {
    IC, LAUNDRIES, logo,
    css() { if (document.getElementById('la-css')) return; const s = document.createElement('style'); s.id = 'la-css'; s.textContent = css; document.head.appendChild(s); },
    q: (root, k) => root.querySelector(`[data-k="${k}"]`),
    at(e, root) { let x = 0, y = 0, n = e; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight, cx: x + e.offsetWidth / 2, cy: y + e.offsetHeight / 2 }; },
    // ---------------------------------------------------------------- customer app
    splash({ name = 'Shotlin', sub = 'Laundry', bg = 'linear-gradient(165deg,#0b2a3a,#0a6f78 55%,#14c8c0)', tag = 'Pickup · Wash · Press · Drop' } = {}) {
      LA.css();
      return el(`<div class="la-s" style="background:${bg};color:#fff">${sb('#fff')}
        <div data-k="bub" style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.22) 2px,transparent 3px),radial-gradient(rgba(255,255,255,.12) 6px,transparent 7px);background-size:44px 44px,120px 120px;background-position:0 0,30px 50px"></div>
        <div data-k="icon" style="position:absolute;left:115px;top:250px;width:160px;height:160px;border-radius:46px;background:#fff;display:grid;place-items:center;box-shadow:0 20px 0 rgba(0,0,0,.18),0 40px 60px rgba(0,0,0,.25)">${logo(3.1, '#0d1b24', '', '').replace(/<span style="font[^>]*>.*<\/span><\/span>$/, '</span>')}</div>
        <div data-k="name" style="position:absolute;left:0;right:0;top:450px;text-align:center;font:900 44px Inter;letter-spacing:-.03em;white-space:nowrap">${name} <span style="color:#bff7f2">${sub}</span></div>
        <div style="position:absolute;left:0;right:0;top:508px;text-align:center;font:800 15px Inter;opacity:.85;letter-spacing:.08em">${tag}</div>
        <div data-k="cta" style="position:absolute;left:40px;right:40px;top:720px;height:58px;border-radius:29px;background:#fff;color:#0a6f78;font:900 18px/58px Inter;text-align:center">Book a pickup →</div></div>`);
    },
    home({ brand = ['Shotlin', 'Laundry'], accent = '#14c8c0', hdr = 'linear-gradient(160deg,#0b2a3a,#0a6f78)', list = LAUNDRIES } = {}) {
      LA.css();
      return el(`<div class="la-s" style="background:#f2f7f8">
        <div style="background:${hdr};color:#fff;padding-bottom:20px;border-radius:0 0 28px 28px">${sb('#fff')}
          <div style="padding:8px 20px 0;display:flex;align-items:center"><div style="flex:1">${logo(1, '#fff', brand[0], brand[1])}<div style="font:700 13px Inter;opacity:.85;margin-top:6px">📍 Sector 12, Gali no. 4 ▾</div></div><div data-k="bell" style="width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:20px">🔔</div></div>
          <div style="margin:16px 20px 0;height:50px;border-radius:16px;background:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;color:#7b8f99;font:700 15px Inter"><span>🔍</span><span data-k="search">Search laundry, dry clean…</span></div></div>
        <div data-k="svc" style="display:flex;gap:10px;padding:16px 18px 6px">${[['shirt', 'Wash & Fold'], ['iron', 'Press'], ['saree', 'Dry Clean'], ['blanket', 'Blanket']].map(([k, n], i) => `<div style="flex:1;text-align:center;font:800 11px Inter;color:#22343d"><div data-k="svc${i}" style="height:62px;border-radius:18px;background:#fff;display:grid;place-items:center;margin-bottom:6px;box-shadow:0 4px 12px rgba(0,0,0,.05);color:${accent}"><div style="width:34px;height:34px">${IC[k]}</div></div>${n}</div>`).join('')}</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;padding:10px 20px 10px"><b style="font:900 19px Inter">Laundries near you</b><span class="la-chip" data-k="count" style="background:#dff7f5;color:#0a6f78">${list.length} open</span></div>
        <div data-k="list">${list.map(([n, c, ini, r, d, p, f], i) => `<div class="la-lr" data-k="l${i}"><div class="th" style="background:${c}">${ini}</div><div style="min-width:0"><div class="nm">${n}${f ? ` <span class="la-chip" style="background:#0d1b24;color:#3fe3d9;padding:3px 7px;font-size:9px">${f}</span>` : ''}</div><div class="sub">★ ${r} · ${d} · pickup today</div></div><div class="pr">${p}<small>from</small></div></div>`).join('')}</div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:78px;background:#fff;display:flex;justify-content:space-around;align-items:center;font:800 11px Inter;color:#8aa0aa;box-shadow:0 -4px 16px rgba(0,0,0,.06)"><span style="color:${accent}">● Home</span><span>Orders</span><span>Offers</span><span>Profile</span></div></div>`);
    },
    slot() {
      LA.css();
      const days = [['Today', '13'], ['Mon', '14'], ['Tue', '15'], ['Wed', '16'], ['Thu', '17']];
      const slots = ['7–9 AM', '9–11 AM', '11–1 PM', '4–6 PM', '6–8 PM', '8–10 PM'];
      return el(`<div class="la-s" style="background:linear-gradient(180deg,#2a1385,#4b2bd6 50%,#6a4dff);color:#fff">${sb('#fff')}
        <div style="padding:8px 22px"><div style="font:900 15px Inter;opacity:.8">‹ Fresh Fold · Wash & Fold</div>
          <div style="font:900 30px Inter;letter-spacing:-.02em;margin-top:14px;line-height:1.05">Pickup kab<br>karein? 🧺</div>
          <div data-k="days" style="display:flex;gap:9px;margin-top:20px">${days.map(([d, n], i) => `<div data-k="d${i}" style="flex:1;height:76px;border-radius:18px;background:${i === 0 ? '#ffd23f' : 'rgba(255,255,255,.12)'};color:${i === 0 ? '#2a1385' : '#fff'};text-align:center;padding-top:12px;box-sizing:border-box"><div style="font:800 12px Inter;opacity:.85">${d}</div><div style="font:900 24px Inter">${n}</div></div>`).join('')}</div>
          <div style="font:800 12px Inter;letter-spacing:.1em;opacity:.7;margin-top:24px">TIME SLOT</div>
          <div data-k="slots" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">${slots.map((s, i) => `<div data-k="s${i}" style="height:58px;border-radius:16px;border:2px solid rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;font:900 16px Inter;${i === 2 ? 'opacity:.35;text-decoration:line-through' : ''}">${s}</div>`).join('')}</div>
          <div data-k="note" style="margin-top:16px;border-radius:16px;background:rgba(255,255,255,.12);padding:12px 14px;font:700 13px Inter">🛵 Rider aapke ghar aayega · bag free</div></div>
        <div data-k="cta" class="la-btn" style="position:absolute;left:22px;right:22px;bottom:30px;background:#ffd23f;color:#2a1385">Confirm pickup · 6–8 PM</div></div>`);
    },
    pay({ total = 420 } = {}) {
      LA.css();
      const rows = [['Shirt × 4', '₹120'], ['Jeans × 2', '₹80'], ['Saree (dry clean)', '₹180'], ['Pickup + drop', '₹40']];
      return el(`<div class="la-s" style="background:#0b1430;color:#fff">${sb('#fff')}
        <div style="padding:8px 22px"><div style="font:900 15px Inter;opacity:.7">‹ Checkout</div>
          <div style="margin-top:16px;border-radius:22px;background:linear-gradient(135deg,#16245a,#1d3a8a);padding:18px">
            ${rows.map(([a, b], i) => `<div data-k="r${i}" style="display:flex;justify-content:space-between;font:700 15px Inter;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.08)"><span>${a}</span><span>${b}</span></div>`).join('')}
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:12px"><span style="font:800 13px Inter;opacity:.7;letter-spacing:.08em">TOTAL</span><b data-k="tot" style="font:900 34px Inter">₹${total}</b></div></div>
          <div style="font:800 12px Inter;letter-spacing:.1em;opacity:.6;margin-top:22px">PAY WITH</div>
          ${[['UPI', '⚡ GPay · PhonePe · Paytm', '#ffd23f'], ['Card', '💳 Visa · RuPay', '#3fe3d9'], ['Cash on delivery', '💵 Rider ko de dena', '#ff8a7a']].map(([a, b, c], i) => `<div data-k="m${i}" style="margin-top:10px;height:66px;border-radius:18px;background:rgba(255,255,255,.06);border:2px solid ${i === 0 ? c : 'transparent'};display:flex;align-items:center;gap:14px;padding:0 16px"><i style="width:22px;height:22px;border-radius:50%;border:3px solid ${c};${i === 0 ? `background:${c}` : ''}"></i><div><div style="font:900 16px Inter">${a}</div><div style="font:700 12px Inter;opacity:.65">${b}</div></div></div>`).join('')}</div>
        <div data-k="cta" class="la-btn" style="position:absolute;left:22px;right:22px;bottom:30px;background:#ffd23f;color:#0b1430">Pay ₹${total}</div>
        <div data-k="ok" style="position:absolute;inset:0;background:#14c8c0;display:grid;place-items:center;opacity:0"><div style="text-align:center"><div data-k="okc" style="width:130px;height:130px;margin:0 auto;border-radius:50%;background:#fff;display:grid;place-items:center;font:900 70px Inter;color:#14c8c0">✓</div><div style="font:900 30px Inter;margin-top:20px">Paid · ₹${total}</div></div></div></div>`);
    },
    track() {
      LA.css();
      const st = [['Picked up', '6:42 PM', 'bag'], ['Washing', 'Machine #3', 'drum'], ['Pressing', 'Steam press', 'iron'], ['Out for delivery', 'Ravi · 8 min', 'scooter']];
      return el(`<div class="la-s" style="background:#fff">
        <div data-k="map" style="position:absolute;left:0;top:0;right:0;height:380px;background:#e8f1ee;overflow:hidden">
          <svg width="390" height="380" style="position:absolute;inset:0"><path d="M-10 80h420M-10 200h420M-10 320h420M70-10v400M200-10v400M320-10v400" stroke="#fff" stroke-width="16"/><path d="M-10 140h420M130-10v400M260-10v400" stroke="#f7fbf9" stroke-width="7"/><rect x="85" y="95" width="100" height="90" rx="10" fill="#d4e7df"/><rect x="215" y="215" width="90" height="90" rx="10" fill="#d4e7df"/><path data-k="route" d="M60 330 L60 200 L200 200 L200 80 L330 80" stroke="#14c8c0" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="10 9"/></svg>
          <div data-k="rider" style="position:absolute;left:42px;top:312px;width:38px;height:38px;border-radius:50%;background:#0d1b24;color:#3fe3d9;padding:7px;box-sizing:border-box;box-shadow:0 0 0 6px rgba(20,200,192,.35)">${IC.scooter}</div>
          <div style="position:absolute;left:312px;top:58px;width:40px;height:40px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#ff5a4e"></div>
          ${sb('#0d1b24')}</div>
        <div style="position:absolute;left:0;right:0;top:340px;bottom:0;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.08);padding:22px 22px 0">
          <div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font:900 22px Inter">Order #LND-2041</div><div style="font:700 13px Inter;color:#6b8290;margin-top:3px">Fresh Fold · 4 items</div></div><span class="la-chip" data-k="live" style="background:#ffe9e7;color:#e8402f">● LIVE</span></div>
          <div data-k="steps" style="margin-top:18px;position:relative">
            <div style="position:absolute;left:23px;top:20px;bottom:30px;width:4px;background:#e4eef0;border-radius:2px"></div><div data-k="bar" style="position:absolute;left:23px;top:20px;height:0;width:4px;background:#14c8c0;border-radius:2px"></div>
            ${st.map(([a, b, k], i) => `<div data-k="st${i}" style="display:flex;align-items:center;gap:14px;height:72px;position:relative"><div data-k="sd${i}" style="width:50px;height:50px;border-radius:16px;background:#eef4f5;color:#9fb3bb;padding:12px;box-sizing:border-box;flex:none">${IC[k]}</div><div><div style="font:900 16px Inter">${a}</div><div style="font:700 12px Inter;color:#6b8290">${b}</div></div><div data-k="ck${i}" style="margin-left:auto;font:900 15px Inter;color:#14c8c0;opacity:0">✓</div></div>`).join('')}</div></div></div>`);
    },
    otp({ code = '4827' } = {}) {
      LA.css();
      return el(`<div class="la-s" style="background:linear-gradient(180deg,#e9fbf9,#fff)">${sb('#0d1b24')}
        <div style="padding:10px 22px"><div class="la-chip" style="background:#0d1b24;color:#3fe3d9">🛵 Ravi aapke darwaze pe hai</div>
          <div style="font:900 30px Inter;letter-spacing:-.02em;margin-top:18px;line-height:1.05">Handover OTP<br>batayiye 🔐</div>
          <div style="font:700 14px Inter;color:#6b8290;margin-top:8px">Bina OTP ke kapde handover nahi honge</div>
          <div data-k="boxes" style="display:flex;gap:12px;margin-top:30px">${[...code].map((d, i) => `<div data-k="b${i}" style="flex:1;height:84px;border-radius:20px;background:#fff;border:3px solid #cfe7ea;display:grid;place-items:center;font:900 40px Inter;color:#0d1b24"><span data-k="dg${i}" style="opacity:0">${d}</span></div>`).join('')}</div>
          <div class="la-card" style="margin-top:26px;padding:16px;display:flex;align-items:center;gap:14px"><div style="width:56px;height:56px;border-radius:50%;background:#14c8c0;color:#fff;display:grid;place-items:center;font:900 22px Inter">R</div><div><div style="font:900 16px Inter">Ravi · Fresh Fold</div><div style="font:700 12px Inter;color:#6b8290">4 items · bag sealed ✓</div></div><div style="margin-left:auto;font:900 14px Inter;color:#14c8c0">★ 4.9</div></div></div>
        <div data-k="done" style="position:absolute;inset:0;background:#0d1b24;color:#fff;display:grid;place-items:center;opacity:0"><div style="text-align:center"><div data-k="donec" style="width:140px;height:140px;margin:0 auto;border-radius:50%;background:#14c8c0;display:grid;place-items:center;font:900 76px Inter">✓</div><div style="font:900 30px Inter;margin-top:22px">Handover done</div><div style="font:700 15px Inter;opacity:.7;margin-top:6px">Kapde ghar pahunch gaye 👕</div></div></div></div>`);
    },
    // ---------------------------------------------------------------- vendor (partner) app
    vQueue({ shop = 'Fresh Fold' } = {}) {
      LA.css();
      return el(`<div class="la-s" style="background:#0f1a14;color:#eafff3">${sb('#eafff3')}
        <div style="padding:8px 20px;display:flex;align-items:center;justify-content:space-between"><div><div style="font:800 12px Inter;color:#7fe0a8;letter-spacing:.1em">PARTNER APP</div><div style="font:900 24px Inter">${shop}</div></div><span class="la-chip" style="background:#1f3a2a;color:#7fe0a8">● Online</span></div>
        <div style="display:flex;gap:10px;padding:10px 20px"><div class="la-kpi" style="flex:1;background:#1b2c22"><b data-k="k1">₹8,420</b><span>Aaj ki kamaai</span></div><div class="la-kpi" style="flex:1;background:#1b2c22"><b data-k="k2">23</b><span>Orders</span></div></div>
        <div style="display:flex;gap:8px;padding:8px 20px">${['Orders', 'Counter', 'Delivery'].map((t, i) => `<span data-k="tab${i}" class="la-chip" style="background:${i === 0 ? '#7fe0a8' : '#1b2c22'};color:${i === 0 ? '#0f1a14' : '#cfe'};font-size:13px;padding:9px 16px">${t}</span>`).join('')}</div>
        <div data-k="inc" style="margin:14px 20px 0;border-radius:24px;background:#fff;color:#0d1b24;padding:18px;box-shadow:0 0 0 4px #7fe0a8,0 20px 40px rgba(0,0,0,.4)">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="la-chip" style="background:#ffeadf;color:#e8602f">🔔 NEW ORDER · via Shotlin</span><b data-k="timer" style="font:900 18px Inter;color:#e8602f">0:45</b></div>
          <div style="font:900 22px Inter;margin-top:12px">Wash & Fold · 6 kg</div><div style="font:700 13px Inter;color:#6b8290;margin-top:4px">Pickup 6–8 PM · Sector 12 · 1.1 km</div>
          <div style="display:flex;gap:8px;margin-top:12px">${['👕 ×6', '👖 ×2', '🛏 ×1'].map((x) => `<span class="la-chip" style="background:#eef4f5;color:#22343d">${x}</span>`).join('')}</div>
          <div style="display:flex;justify-content:space-between;margin-top:14px;font:900 20px Inter"><span>Payout</span><span style="color:#16a35b">₹486</span></div>
          <div style="display:flex;gap:10px;margin-top:14px"><div data-k="rej" class="la-btn" style="flex:1;height:52px;background:#f1f3f4;color:#6b8290">Reject</div><div data-k="acc" class="la-btn" style="flex:2;height:52px;background:#16c46b;color:#fff">Accept ✓</div></div></div>
        <div style="margin:14px 20px 0;font:800 12px Inter;color:#7fe0a8;letter-spacing:.1em">QUEUE</div>
        ${[['#2039 · Dry clean', 'Washing'], ['#2036 · Press 12 pcs', 'Ready']].map(([a, b], i) => `<div style="margin:8px 20px 0;height:56px;border-radius:16px;background:#1b2c22;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font:800 14px Inter"><span>${a}</span><span class="la-chip" style="background:#264a35;color:#7fe0a8">${b}</span></div>`).join('')}
        <div data-k="okv" style="position:absolute;inset:0;background:#16c46b;display:grid;place-items:center;opacity:0;color:#fff"><div style="text-align:center"><div style="font:900 90px Inter">✓</div><div style="font:900 28px Inter">Order accepted</div><div style="font:700 14px Inter;opacity:.85;margin-top:6px">Rider assign karo →</div></div></div></div>`);
    },
    vDelivery() {
      LA.css();
      const riders = [['Ravi', 'Fresh Fold', '#14c8c0'], ['Aman', 'Fresh Fold', '#ffd23f'], ['Sonu', 'Press Point', '#ff8a7a']];
      return el(`<div class="la-s" style="background:#0f1a14;color:#eafff3">${sb('#eafff3')}
        <div style="padding:8px 20px"><div style="font:800 12px Inter;color:#7fe0a8;letter-spacing:.1em">PARTNER APP › DELIVERY</div><div style="font:900 26px Inter">Apne riders</div><div style="font:700 13px Inter;opacity:.6;margin-top:4px">Dukaan ke ladke · ab network ke rider</div></div>
        <div style="display:flex;gap:8px;padding:6px 20px">${['Orders', 'Counter', 'Delivery'].map((t, i) => `<span class="la-chip" style="background:${i === 2 ? '#7fe0a8' : '#1b2c22'};color:${i === 2 ? '#0f1a14' : '#cfe'};font-size:13px;padding:9px 16px">${t}</span>`).join('')}</div>
        ${riders.map(([n, s, c], i) => `<div data-k="rd${i}" style="margin:12px 20px 0;border-radius:20px;background:#1b2c22;padding:14px;display:flex;align-items:center;gap:12px"><div style="width:52px;height:52px;border-radius:50%;background:${c};color:#0f1a14;display:grid;place-items:center;font:900 22px Inter">${n[0]}</div><div><div style="font:900 17px Inter">${n} <span data-k="badge${i}" class="la-chip" style="background:#7fe0a8;color:#0f1a14;padding:3px 8px;font-size:10px;opacity:0">RIDER ✓</span></div><div style="font:700 12px Inter;opacity:.6">${s}</div></div><div data-k="as${i}" class="la-chip" style="margin-left:auto;background:#264a35;color:#7fe0a8">Assign</div></div>`).join('')}
        <div style="margin:18px 20px 0;border-radius:22px;background:#fff;color:#0d1b24;padding:16px"><div style="font:900 16px Inter">Aaj ka loop · Ravi</div><div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">${['↑ Pick', '↓ Drop', '↑ Pick', '↓ Drop', '↑ Pick', '↓ Drop', '↑ Pick', '↓ Drop'].map((x, i) => `<span data-k="lp${i}" class="la-chip" style="background:${x[0] === '↑' ? '#dff7f5' : '#ffe9e7'};color:${x[0] === '↑' ? '#0a6f78' : '#e8402f'}">${x}</span>`).join('')}</div><div style="margin-top:12px;font:900 14px Inter;color:#16a35b">8 orders · 2 rounds</div></div></div>`);
    },
    // ---------------------------------------------------------------- desktop POS (1280x800)
    pos({ store = 'Shotlin Laundry · Sector 12' } = {}) {
      LA.css();
      const items = [['shirt', 'Shirt', '₹30', '#14c8c0'], ['trouser', 'Trouser', '₹35', '#5b5bff'], ['saree', 'Saree', '₹180', '#e0457b'], ['sheet', 'Bedsheet', '₹60', '#f0a800'], ['blanket', 'Blanket', '₹220', '#ff7a45'], ['jeans', 'Jeans', '₹40', '#1747ff']];
      return el(`<div class="la-d" style="width:1280px;height:800px;background:#f3f6f8;color:#0d1b24">
        <div style="height:74px;background:#0d1b24;color:#fff;display:flex;align-items:center;padding:0 28px;gap:24px">${logo(1.15, '#fff')}<span style="font:800 15px Inter;opacity:.6">${store}</span><span style="margin-left:auto" class="la-chip" data-k="sync">● SYNCED · online + counter</span><span style="font:900 18px 'JB Mono',monospace" data-k="clock">10:14</span></div>
        <div style="position:absolute;left:28px;top:98px;width:740px">
          <div style="display:flex;gap:10px">${['All', 'Wash', 'Press', 'Dry clean', 'Express'].map((t, i) => `<span class="la-chip" style="font-size:15px;padding:10px 18px;background:${i === 0 ? '#0d1b24' : '#fff'};color:${i === 0 ? '#fff' : '#22343d'}">${t}</span>`).join('')}</div>
          <div data-k="grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:18px">${items.map(([k, n, p, c], i) => `<div data-k="it${i}" style="height:170px;border-radius:22px;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.05);padding:18px;box-sizing:border-box;position:relative"><div style="width:64px;height:64px;color:${c}">${IC[k]}</div><div style="font:900 22px Inter;margin-top:14px">${n}</div><div style="font:800 16px Inter;color:#6b8290">${p}</div><div data-k="qb${i}" style="position:absolute;right:16px;top:16px;min-width:40px;height:40px;border-radius:20px;background:${c};color:#fff;font:900 18px/40px Inter;text-align:center;opacity:0">0</div></div>`).join('')}</div></div>
        <div style="position:absolute;right:28px;top:98px;width:448px;bottom:28px;border-radius:26px;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.08);padding:22px;box-sizing:border-box">
          <div style="display:flex;justify-content:space-between;align-items:center"><b style="font:900 22px Inter">Counter order</b><span class="la-chip" style="background:#dff7f5;color:#0a6f78">#C-0912</span></div>
          <div style="margin-top:10px;height:50px;border-radius:14px;background:#f3f6f8;display:flex;align-items:center;padding:0 14px;font:800 16px Inter;color:#22343d">👤 <span data-k="cust" style="margin-left:8px"></span><i data-k="cr" style="display:inline-block;width:2px;height:22px;background:#14c8c0;margin-left:2px"></i></div>
          <div data-k="lines" style="margin-top:12px">${items.slice(0, 4).map(([k, n, p, c], i) => `<div data-k="ln${i}" style="display:flex;align-items:center;gap:12px;height:56px;border-bottom:1px solid #eef2f4;opacity:0"><div style="width:32px;height:32px;color:${c}">${IC[k]}</div><b style="font:800 17px Inter">${n}</b><span data-k="lq${i}" style="font:900 16px Inter;color:#6b8290">× 1</span><span style="margin-left:auto;font:900 17px Inter" data-k="lp${i}">${p}</span></div>`).join('')}</div>
          <div style="position:absolute;left:22px;right:22px;bottom:140px;display:flex;justify-content:space-between;align-items:baseline"><span style="font:800 15px Inter;color:#6b8290;letter-spacing:.08em">TOTAL</span><b data-k="tot" style="font:900 44px Inter">₹0</b></div>
          <div style="position:absolute;left:22px;right:22px;bottom:22px;display:flex;gap:12px"><div data-k="ptag" class="la-btn" style="flex:1;height:96px;background:#0d1b24;color:#3fe3d9;font-size:19px;flex-direction:column;gap:4px"><span style="font-size:26px">🏷</span>Print tags</div><div data-k="pinv" class="la-btn" style="flex:1;height:96px;background:#14c8c0;color:#fff;font-size:19px;flex-direction:column;gap:4px"><span style="font-size:26px">🧾</span>Print invoice</div></div></div></div>`);
    },
    // ---------------------------------------------------------------- master dashboard (1400x880)
    dash() {
      LA.css();
      const areas = [['Sector 12', 0.95], ['Civil Lines', 0.7], ['Model Town', 0.82], ['Station Rd', 0.45], ['Old City', 0.62], ['Green Park', 0.3]];
      return el(`<div class="la-d" style="width:1400px;height:880px;background:#0a1220;color:#e8f3f7">
        <div style="height:70px;display:flex;align-items:center;gap:22px;padding:0 30px;border-bottom:1px solid #1a2840">${logo(1.1, '#fff')}<span style="font:800 15px Inter;opacity:.5">MASTER DASHBOARD</span><span class="la-chip" style="margin-left:auto;background:#12303a;color:#3fe3d9">● LIVE · 31 laundries</span></div>
        <div style="display:flex;gap:18px;padding:22px 30px 0">${[['Dukaan', 'k0', '#14c8c0', '142'], ['Online', 'k1', '#ffd23f', '386'], ['Network', 'k2', '#a78bff', '1,204'], ['Aaj ka GMV', 'k3', '#7fe0a8', '₹3.8L']].map(([a, k, c, v]) => `<div style="flex:1;border-radius:22px;background:#111c30;padding:20px 22px;border-top:4px solid ${c}"><div style="font:800 14px Inter;opacity:.6;letter-spacing:.1em;text-transform:uppercase">${a} orders</div><div data-k="${k}" style="font:900 52px Inter;letter-spacing:-.03em;color:${c};margin-top:6px">${v}</div></div>`).join('')}</div>
        <div style="display:flex;gap:18px;padding:18px 30px">
          <div style="flex:1.2;border-radius:22px;background:#111c30;padding:18px 20px"><div style="display:flex;justify-content:space-between"><b style="font:900 19px Inter">Kaun late? ⏰</b><span class="la-chip" style="background:#3a1a1f;color:#ff7a6e" data-k="latec">3 late</span></div>
            ${[['#2031 · Sparkle Wash', '42 min late', 1], ['#2044 · Clean Bay', '18 min late', 1], ['#2052 · Press Point', 'on time', 0], ['#2060 · Fresh Fold', '25 min late', 1], ['#2063 · Steam & Co.', 'on time', 0]].map(([a, b, l], i) => `<div data-k="lt${i}" style="display:flex;justify-content:space-between;align-items:center;height:54px;border-bottom:1px solid #1a2840;font:800 16px Inter;border-radius:10px;padding:0 10px"><span>${a}</span><span style="color:${l ? '#ff7a6e' : '#7fe0a8'}">${b}</span></div>`).join('')}</div>
          <div style="flex:1;border-radius:22px;background:#111c30;padding:18px 20px"><b style="font:900 19px Inter">Kaunsa area hit? 🔥</b>
            ${areas.map(([a, v], i) => `<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;font:800 14px Inter;opacity:.8"><span>${a}</span><span data-k="av${i}">${Math.round(v * 100)}</span></div><div style="height:12px;border-radius:6px;background:#1a2840;margin-top:6px;overflow:hidden"><div data-k="ab${i}" style="height:100%;width:${v * 100}%;border-radius:6px;background:linear-gradient(90deg,#ffd23f,#ff5a4e)"></div></div></div>`).join('')}</div>
          <div style="flex:1;border-radius:22px;background:#111c30;padding:18px 20px"><b style="font:900 19px Inter">Commission 💸</b>
            ${LAUNDRIES.slice(1).map(([n, c], i) => `<div data-k="cm${i}" style="display:flex;justify-content:space-between;align-items:center;height:56px;border-bottom:1px solid #1a2840;font:800 15px Inter"><span style="display:flex;align-items:center;gap:10px"><i style="width:12px;height:12px;border-radius:50%;background:${c}"></i>${n}</span><b data-k="cv${i}" style="color:#7fe0a8">₹${[4210, 3880, 2950, 2410, 1990][i].toLocaleString('en-IN')}</b></div>`).join('')}</div></div></div>`);
    },
    // ---------------------------------------------------------------- Google results (1200x800)
    google({ q = 'laundry near me' } = {}) {
      LA.css();
      const res = [['Shotlin Laundry — Pickup in 30 min', 'shotlinlaundry.in', '★ 4.9 (2,140) · Open now · Wash, press, dry clean · Hostel & hotel bulk', 1], ['City Dhulai Centre', 'maps.google', '★ 4.1 · Closes 8 PM', 0], ['Quick Press Laundry', 'justdial', '★ 3.9 · Call for pickup', 0]];
      return el(`<div class="la-d" style="width:1200px;height:800px;background:#fff;color:#202124">
        <div style="height:58px;background:#f1f3f4;display:flex;align-items:center;gap:10px;padding:0 20px"><i style="width:14px;height:14px;border-radius:50%;background:#ff5f57"></i><i style="width:14px;height:14px;border-radius:50%;background:#febc2e"></i><i style="width:14px;height:14px;border-radius:50%;background:#28c840"></i><div style="margin-left:24px;flex:1;height:36px;border-radius:18px;background:#fff;font:600 15px Inter;color:#5f6368;display:flex;align-items:center;padding:0 16px">google.com/search</div></div>
        <div style="display:flex;align-items:center;gap:28px;padding:26px 40px"><span style="font:700 38px 'Product Sans',Inter;letter-spacing:-.02em"><span style="color:#4285f4">G</span><span style="color:#ea4335">o</span><span style="color:#fbbc05">o</span><span style="color:#4285f4">g</span><span style="color:#34a853">l</span><span style="color:#ea4335">e</span></span>
          <div style="flex:1;height:56px;border-radius:28px;box-shadow:0 1px 6px rgba(32,33,36,.28);display:flex;align-items:center;padding:0 22px;font:500 21px Inter"><span data-k="q"></span><i data-k="qc" style="display:inline-block;width:2px;height:26px;background:#202124;margin-left:2px"></i></div></div>
        <div data-k="res" style="padding:0 40px 0 172px">${res.map(([t, u, d, top], i) => `<div data-k="r${i}" style="margin-top:${i ? 26 : 6}px;padding:${top ? '18px 22px' : '0 22px'};border-radius:20px;${top ? 'background:#e9fbf9;box-shadow:0 0 0 3px #14c8c0' : ''};opacity:0"><div style="font:500 15px Inter;color:#4d5156">${u}</div><div style="font:500 26px Inter;color:#1a0dab;margin-top:4px">${t}</div><div style="font:500 16px Inter;color:#4d5156;margin-top:6px">${d}</div></div>`).join('')}</div></div>`);
    },
  };
})();
