// grc01 — "Aapka Mart" app screens (window.GA). Fictional demo brand for this film: the viewer's own city grocery app.
// Production-grade layouts. Phone screens are true 390x844 layouts mounted edge to edge with APP.mount (r01-app.js).
// Desktop surfaces (master dashboard 1400x880, Google 1200x800) are true desktop layouts scaled into their frames.
// Every screen has its OWN design language:
//   CUSTOMER  (violet + lime, "Aapka Mart")      GA.find  GA.home  GA.search  GA.radar  GA.cart  GA.track  GA.splash
//   VENDOR    (Sharma ji, "Aapka Mart Partner": ink + saffron ledger)   GA.vRing  GA.vPos  GA.vPlan  GA.vBoost
//   RIDER     (turmeric + black)                 GA.rTrip
//   WEB       (Google results 1200x800)          GA.google
//   OWNER     (master dashboard 1400x880, night console)  GA.dash
//   helpers   GA.P(k) packshot path  GA.logo(size, ink)  GA.q(el,k)  GA.at(el,root)
(function () {
  const P = (k) => `assets/gen/${k}.png`;
  const css = `
  .ga{position:absolute;left:0;top:0;width:390px;height:844px;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif;color:#14101f;background:#fff}
  .ga *{box-sizing:border-box}
  .ga-sb{height:48px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 26px 6px;font:700 15px Inter,sans-serif}
  .ga-sb b{display:flex;gap:4px;align-items:flex-end}.ga-sb b i{display:block;width:4px;border-radius:2px;background:currentColor}
  .ga-bat{width:24px;height:11px;border:2px solid currentColor;border-radius:3px;position:relative;margin-left:4px}.ga-bat:after{content:'';position:absolute;left:1px;top:1px;bottom:1px;width:72%;background:currentColor;border-radius:1px}
  .ga-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;font:800 12.5px Inter,sans-serif;white-space:nowrap}
  .ga-btn{display:flex;align-items:center;justify-content:center;height:56px;border-radius:16px;font:800 17px Inter,sans-serif;white-space:nowrap;position:relative;overflow:hidden}
  .ga-in{height:52px;border-radius:14px;display:flex;align-items:center;gap:10px;padding:0 16px;font:600 15.5px Inter,sans-serif;white-space:nowrap;overflow:hidden}
  .ga-cr{display:inline-block;width:2px;height:21px;background:currentColor;margin-left:1px;vertical-align:middle}
  .ga-kb{position:absolute;left:0;right:0;bottom:0;height:268px;background:#d2d5db;padding:10px 4px 30px;display:flex;flex-direction:column;gap:9px;z-index:6}
  .ga-kb div{display:flex;justify-content:center;gap:5px}.ga-kb span{width:33px;height:42px;border-radius:6px;background:#fff;box-shadow:0 1px 0 #898a8d;display:flex;align-items:center;justify-content:center;font:500 18px Inter,sans-serif;color:#111}
  .ga-kb span.on{background:#a7abb3}
  .ga-rip{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.6);pointer-events:none;opacity:0;z-index:9}
  .ga-card{background:#fff;border-radius:18px;box-shadow:0 8px 22px rgba(30,10,60,.10)}
  .ga-pk{display:flex;align-items:center;justify-content:center}.ga-pk img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.18))}
  .ga-tab{position:absolute;left:0;right:0;bottom:0;height:78px;background:#fff;border-top:1px solid #eee;display:flex;justify-content:space-around;align-items:flex-start;padding-top:12px;font:700 11px Inter,sans-serif;color:#9a95a8}
  .ga-tab div{display:flex;flex-direction:column;align-items:center;gap:4px}.ga-tab i{width:24px;height:24px;border-radius:7px;background:#e7e3f0;display:block}
  .ga-tab .on{color:#c2127a}.ga-tab .on i{background:#c2127a}
  .ga-row{display:flex;align-items:center}
  .ga-mono{font-family:'JB Mono',ui-monospace,monospace}
  .ga-badge{position:absolute;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#ff2d6b;color:#fff;font:800 12px Inter;display:flex;align-items:center;justify-content:center}
  .ga-d{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif}
  .ga-d *{box-sizing:border-box}
  `;
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (col = '#14101f', time = '11:47') => `<div class="ga-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i><span class="ga-bat"></span></b></div>`;
  const kb = (accent = '#c2127a') => `<div class="ga-kb" data-k="kb">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => `<div>${[...r].map((c) => `<span data-k="key-${c}">${c}</span>`).join('')}</div>`).join('')}<div><span style="width:66px;font-size:14px">123</span><span style="width:180px;font-size:14px">space</span><span style="width:86px;background:${accent};color:#fff;font-size:14px;font-weight:800">search</span></div></div>`;
  const logo = (s = 22, ink = '#fff', acc = '#c8f53c') => `<span style="display:inline-flex;align-items:center;gap:${s * 0.3}px;font:900 ${s}px Inter,sans-serif;color:${ink};letter-spacing:-.03em;white-space:nowrap"><svg width="${s * 1.25}" height="${s * 1.25}" viewBox="0 0 30 30"><rect x="1" y="1" width="28" height="28" rx="9" fill="${acc}"/><path d="M8 12h14l-1.4 10.5a2 2 0 0 1-2 1.5h-7.2a2 2 0 0 1-2-1.5z" fill="#3b0f5c"/><path d="M11.5 12V10a3.5 3.5 0 0 1 7 0v2" stroke="#3b0f5c" stroke-width="2.4" fill="none"/><path d="M16.2 14.5l-3 4.3h2.4l-1 3.6 3.4-4.8h-2.4z" fill="${acc}"/></svg><span>Aapka<span style="color:${acc}">Mart</span></span></span>`;
  const star = (c = '#f5b301') => `<svg width="13" height="13" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z" fill="${c}"/></svg>`;
  const ico = {
    pin: (c) => `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 22s7-7.2 7-12.4A7 7 0 0 0 5 9.6C5 14.8 12 22 12 22z" fill="${c}"/><circle cx="12" cy="9.6" r="2.6" fill="#fff"/></svg>`,
    search: (c) => `<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" stroke="${c}" stroke-width="2.6" fill="none"/><path d="M15.5 15.5L21 21" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    bolt: (c) => `<svg width="14" height="14" viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="${c}"/></svg>`,
    clock: (c) => `<svg width="14" height="14" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="${c}" stroke-width="2.6" fill="none"/><path d="M12 7v5l3 2" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`,
    wa: (s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3z" fill="#25d366"/><path d="M11.6 9.6c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.7.1-1.1.5S7.6 10.6 7.6 12.4s1.4 3.6 1.6 3.8 2.7 4.3 6.6 5.8c3.3 1.3 3.9 1 4.6 1s2.3-.9 2.6-1.9.3-1.7.2-1.9-.3-.3-.7-.5l-2.4-1.2c-.3-.1-.6-.2-.8.2s-.9 1.2-1.1 1.4-.4.3-.8.1a8.6 8.6 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7a.6.6 0 0 0 0-.6l-1.1-2.7z" fill="#fff"/></svg>`,
    scan: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M7 9v6M10 9v6M13 9v6M16 9v6" stroke="${c}" stroke-width="2"/></svg>`,
  };
  const bars = (n = 34, seed = 7) => { let s = seed, x = ''; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; x += `<i style="display:inline-block;width:${1 + (s % 3)}px;height:100%;background:#111;margin-right:${1 + ((s >> 3) % 3)}px"></i>`; } return x; };

  window.GA = {
    P, logo, ico, star,
    css() { if (document.getElementById('ga-css')) return; const s = document.createElement('style'); s.id = 'ga-css'; s.textContent = css; document.head.appendChild(s); },

    /** a Codex-generated mockup mounted as a true 390x844 screen: status bar + the image (cropped rows of the
        1024-wide original, scaled to 390 wide) + live HTML below it. Overlay keys sit in screen coords. */
    shot({ img, crop = [0, 1536], bg = '#fff', sbCol = '#14101f', below = '', time = '11:47' } = {}) {
      const k = 390 / 1024, h = (crop[1] - crop[0]) * k;
      return el(`<div class="ga" style="background:${bg}">${sb(sbCol, time)}
        <div data-k="shot" style="position:relative;width:390px;height:${h.toFixed(1)}px;overflow:hidden"><img src="${P(img)}" style="position:absolute;left:0;top:${(-crop[0] * k).toFixed(1)}px;width:390px"/></div>
        <div data-k="below" style="position:relative">${below}</div></div>`);
    },
    /** customer home: Codex ui1 + live deals rail + tab bar */
    homeShot() {
      const deals = [['milk', 'Doodh 500ml', 32], ['bread', 'Bread', 45], ['eggs', 'Anda ×12', 84], ['atta', 'Atta 5kg', 245]];
      const below = `<div style="padding:8px 14px 0;font:900 17px Inter;color:#2b0f45">Raat ke deals <span style="color:#c2127a;font-size:12px">· 11 PM tak</span></div>
        <div style="display:flex;gap:10px;padding:10px 14px">${deals.map(([p, n, r], i) => `<div class="ga-card" data-k="deal-${i}" style="width:84px;height:118px;padding:8px;position:relative;flex:none"><div class="ga-pk" style="height:56px"><img src="${P(p)}"/></div><div style="font:700 10.5px Inter;color:#3c3450;margin-top:4px;white-space:nowrap">${n}</div><div style="font:900 13px Inter;color:#2b0f45">₹${r}</div><div data-k="dadd-${i}" style="position:absolute;right:6px;bottom:6px;width:24px;height:24px;border-radius:8px;background:#c2127a;color:#fff;font:900 16px Inter;display:flex;align-items:center;justify-content:center">+</div></div>`).join('')}</div>
        <div class="ga-tab" style="position:absolute;top:150px;bottom:auto"><div class="on"><i></i>Home</div><div><i></i>Categories</div><div><i></i>Orders</div><div><i></i>Profile</div></div>`;
      return GA.shot({ img: 'ui1', crop: [0, 1385], below });
    },
    /** vendor POS: Codex ui2 + live sales strip */
    posShot() {
      const below = `<div style="margin:6px 12px 0;padding:12px 14px;border-radius:16px;background:#0d1b33;border:1.5px solid #1f3355;display:flex;justify-content:space-between;align-items:center;color:#cfe0ff;font:700 13px Inter">
          <div>Aaj ki bikri<div data-k="sales" class="ga-mono" style="font:900 24px 'JB Mono',monospace;color:#c8f53c">₹8,420</div></div>
          <div style="text-align:right">Bills<div data-k="bills" class="ga-mono" style="font:900 24px 'JB Mono',monospace;color:#fff">46</div></div></div>
        <div style="margin:10px 12px 0;padding:10px 14px;border-radius:14px;background:#0a1428;color:#8fa6c8;font:700 12px Inter;display:flex;gap:10px;align-items:center"><span style="width:9px;height:9px;border-radius:50%;background:#2bd66b;box-shadow:0 0 8px #2bd66b"></span><span data-k="sync">Stock synced · Aapka Mart app pe live</span></div>`;
      return GA.shot({ img: 'ui2', crop: [0, 1536], bg: '#061226', sbCol: '#fff', below });
    },
    q: (root, k) => [...root.querySelectorAll('[data-k]')].find((e) => e.getAttribute('data-k') === k) || null,
    at(e, root) { let x = 0, y = 0, n = e; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight, cx: x + e.offsetWidth / 2, cy: y + e.offsetHeight / 2 }; },

    // ------------------------------------------------------------------ "phone pe... kahin nahi hain": a maps search that finds nothing
    find({ q = 'Sharma Kirana Store' } = {}) {
      GA.css();
      const tiles = Array.from({ length: 30 }, (_, i) => `<div style="position:absolute;left:${(i % 5) * 82 - 10}px;top:${Math.floor(i / 5) * 92 + 40}px;width:${60 + (i * 13) % 24}px;height:${64 + (i * 7) % 22}px;border-radius:6px;background:${i % 7 === 3 ? '#cfe8c9' : '#ecebe6'}"></div>`).join('');
      return el(`<div class="ga" style="background:#e8e6df">
        <div style="position:absolute;inset:0;background:#f1efe9">${tiles}
          <svg style="position:absolute;left:0;top:0" width="390" height="844"><path d="M-10 300 C 120 280, 200 380, 400 340" stroke="#fff" stroke-width="22" fill="none"/><path d="M180 -10 C 170 200, 230 500, 200 860" stroke="#fff" stroke-width="18" fill="none"/><path d="M-10 640 L 400 600" stroke="#ffe08a" stroke-width="14" fill="none"/></svg></div>
        <div style="position:absolute;left:0;right:0;top:0;height:150px;background:linear-gradient(#f1efe9 60%,rgba(241,239,233,0))">${sb()}</div>
        <div class="ga-in ga-card" style="position:absolute;left:16px;right:16px;top:58px;height:56px;border-radius:28px;color:#14101f">${ico.search('#5f6368')}<span data-k="q">${q}</span><span class="ga-cr" data-k="cr" style="color:#1a73e8"></span></div>
        <div data-k="sheet" style="position:absolute;left:0;right:0;bottom:0;height:420px;background:#fff;border-radius:26px 26px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.12);padding:14px 22px">
          <div style="width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 22px"></div>
          <div style="display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:20px" data-k="none">
            <svg width="96" height="96" viewBox="0 0 96 96"><circle cx="42" cy="42" r="26" stroke="#c9ccd1" stroke-width="7" fill="none"/><path d="M61 61l20 20" stroke="#c9ccd1" stroke-width="8" stroke-linecap="round"/><path d="M32 32l20 20M52 32L32 52" stroke="#ea4335" stroke-width="6" stroke-linecap="round"/></svg>
            <div style="font:800 22px Inter;margin-top:18px">No results found</div>
            <div style="font:600 15px Inter;color:#70757a;margin-top:8px;line-height:1.45">"${q}" ka koi online<br>store nahi mila</div>
            <div style="margin-top:22px;display:flex;gap:10px"><span class="ga-chip" style="background:#f1f3f4;color:#3c4043">No website</span><span class="ga-chip" style="background:#f1f3f4;color:#3c4043">No delivery</span><span class="ga-chip" style="background:#f1f3f4;color:#3c4043">No app</span></div>
          </div></div></div>`);
    },

    // ------------------------------------------------------------------ CUSTOMER home (violet header, lime accents)
    home({ shops = true } = {}) {
      GA.css();
      const cats = [['milk', 'Doodh &amp;<br>Dairy', '#efe8ff'], ['bread', 'Bread &amp;<br>Bakery', '#fff3dc'], ['eggs', 'Anda &amp;<br>Meat', '#ffe9e4'], ['atta', 'Atta, Rice<br>&amp; Dal', '#eaf7df'], ['oil', 'Oil &amp;<br>Masala', '#fff8cf'], ['veg', 'Sabzi &amp;<br>Phal', '#e3f6ef'], ['chai', 'Chai &amp;<br>Coffee', '#fde6ea'], ['biscuit', 'Snacks &amp;<br>Biscuit', '#e8f0ff']];
      const sh = [['shop-kirana', 'Sharma Kirana', '400 m · 20 min', '#ffd23f'], ['shop-dairy', 'Gupta Dairy', '1.2 km · 35 min', '#5aa8ff'], ['shop-general', 'Verma General', '900 m · 28 min', '#39d98a']];
      return el(`<div class="ga" style="background:#f6f3fc">
        <div style="position:absolute;left:0;right:0;top:0;height:300px;background:radial-gradient(120% 90% at 80% 0%,#7b2cff 0%,#c2127a 45%,#3b0f5c 100%)">
          ${sb('#fff')}
          <div style="padding:6px 20px 0;color:#fff">
            <div class="ga-row" style="justify-content:space-between"><div><div style="font:900 26px Inter;letter-spacing:-.02em;display:flex;align-items:center;gap:6px">${ico.bolt('#c8f53c')} 20 minutes</div>
            <div style="font:600 13.5px Inter;opacity:.85;margin-top:3px;display:flex;align-items:center;gap:4px;white-space:nowrap">Home · Rajendra Nagar, 452001 ▾</div></div>
            <div style="width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font:800 16px Inter">A</div></div>
            <div class="ga-in" data-k="search" style="margin-top:16px;background:#fff;color:#8b86a0">${ico.search('#c2127a')}<span data-k="q" style="color:#14101f"></span><span class="ga-cr" data-k="cr" style="color:#c2127a;opacity:0"></span><span data-k="ph">Search "doodh, atta, anda..."</span></div>
            <div style="display:flex;gap:8px;margin-top:14px">${['All', 'Raat 11 baje bhi', 'Fresh', 'Offers'].map((t, i) => `<span class="ga-chip" style="background:${i ? 'rgba(255,255,255,.14)' : '#c8f53c'};color:${i ? '#fff' : '#3b0f5c'}">${t}</span>`).join('')}</div>
          </div></div>
        <div style="position:absolute;left:14px;right:14px;top:256px;height:104px;border-radius:20px;background:linear-gradient(100deg,#c8f53c,#8ff0a4);display:flex;align-items:center;padding:0 18px;gap:12px;box-shadow:0 12px 26px rgba(194,18,122,.25)" data-k="promo">
          <div style="flex:1;color:#3b0f5c"><div style="font:900 21px Inter;letter-spacing:-.02em;line-height:1.1">Mohalle ki dukaan,<br>ab ghar tak</div><div style="font:700 12.5px Inter;margin-top:5px;opacity:.8">Paas ki dukaan se · 20 min</div></div>
          <div class="ga-pk" style="width:86px;height:86px"><img src="${P('basket')}"/></div></div>
        <div style="position:absolute;left:16px;top:378px;font:900 17px Inter">Shop by category</div>
        <div style="position:absolute;left:12px;right:12px;top:408px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px" data-k="cats">
          ${cats.map(([k, n, bg]) => `<div data-k="cat-${k}" style="height:104px;border-radius:16px;background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:6px 4px 8px;position:relative;overflow:hidden"><div class="ga-pk" style="position:absolute;top:6px;left:8px;right:8px;height:58px"><img src="${P(k)}"/></div><div style="font:800 11px/1.15 Inter;text-align:center">${n}</div></div>`).join('')}</div>
        ${shops ? `<div style="position:absolute;left:16px;top:640px;font:900 17px Inter">Dukaanein paas mein</div>
        <div style="position:absolute;left:12px;top:670px;display:flex;gap:10px" data-k="shops">
          ${sh.map(([img, n, d, c], i) => `<div data-k="shop-${i}" class="ga-card" style="width:160px;height:76px;display:flex;align-items:center;gap:8px;padding:8px;border-left:5px solid ${c}"><div class="ga-pk" style="width:52px;height:56px"><img src="${P(img)}"/></div><div style="min-width:0"><div style="font:800 13px Inter;white-space:nowrap">${n}</div><div style="font:600 11px Inter;color:#7b7690;white-space:nowrap">${d}</div></div></div>`).join('')}</div>` : ''}
        <div class="ga-tab"><div class="on"><i></i>Home</div><div><i></i>Dukaanein</div><div><i></i>Orders</div><div><i></i>Profile</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ CUSTOMER search: "doodh" — nearest in-stock shops ranked
    search({ q = 'doodh', kb: withKb = true } = {}) {
      GA.css();
      const rows = [
        ['shop-kirana', 'Sharma Kirana Store', '400 m', '20 min', 32, 'SABSE FAST', '#c8f53c', '#3b0f5c', 'Stock: 14 packet'],
        ['shop-dairy', 'Gupta Dairy', '1.2 km', '35 min', 30, '₹2 SASTA', '#ffd23f', '#3a2600', 'Stock: 40 packet'],
        ['shop-general', 'Verma General Store', '900 m', '28 min', 33, '', '', '', 'Stock: 6 packet'],
      ];
      return el(`<div class="ga" style="background:#fff">
        ${sb()}
        <div style="padding:4px 16px 0" class="ga-row"><span style="font:900 22px Inter;margin-right:10px;color:#c2127a">‹</span>
          <div class="ga-in" style="flex:1;background:#f2effa;border:2px solid #c2127a;color:#14101f">${ico.search('#c2127a')}<span data-k="q">${q}</span><span class="ga-cr" data-k="cr" style="color:#c2127a"></span></div></div>
        <div style="padding:14px 16px 0;display:flex;gap:8px" data-k="sort">
          <span class="ga-chip" data-k="s-fast" style="background:#c2127a;color:#fff">${ico.bolt('#c8f53c')} Jaldi</span>
          <span class="ga-chip" data-k="s-cheap" style="background:#f2effa;color:#c2127a">₹ Sasta</span>
          <span class="ga-chip" style="background:#f2effa;color:#c2127a">${ico.pin('#c2127a')} 452001</span></div>
        <div style="padding:16px 16px 6px;font:800 13px Inter;color:#7b7690;letter-spacing:.04em" data-k="lab">TONED MILK 500 ML · PAAS KI DUKAANEIN</div>
        <div style="padding:0 12px;display:flex;flex-direction:column;gap:12px" data-k="list">
          ${rows.map(([img, n, d, t, pr, badge, bc, bt, stock], i) => `<div data-k="r${i}" class="ga-card" style="height:${i ? 112 : 138}px;display:flex;align-items:center;gap:12px;padding:12px;position:relative;${i ? '' : 'border:2.5px solid #c2127a;'}">
            <div style="width:${i ? 82 : 96}px;height:${i ? 82 : 100}px;border-radius:14px;background:#f6f3fc;flex:none;position:relative" class="ga-pk"><img src="${P(img)}" style="max-height:92%"/><div class="ga-pk" style="position:absolute;right:-8px;bottom:-6px;width:42px;height:46px"><img src="${P('milk')}"/></div></div>
            <div style="flex:1;min-width:0"><div style="font:900 ${i ? 15.5 : 17}px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n}</div>
              <div style="font:600 12.5px Inter;color:#7b7690;margin-top:4px;display:flex;gap:10px;white-space:nowrap"><span style="display:flex;align-items:center;gap:3px">${ico.pin('#b3adc6')}${d}</span><span style="display:flex;align-items:center;gap:3px">${ico.clock('#b3adc6')}${t}</span></div>
              <div style="font:700 12px Inter;color:#14a05a;margin-top:6px;white-space:nowrap" data-k="st${i}">● ${stock}</div></div>
            <div style="text-align:right;flex:none"><div style="font:900 ${i ? 22 : 26}px Inter" data-k="p${i}">₹${pr}</div><div style="margin-top:8px;height:34px;padding:0 16px;border-radius:10px;background:${i ? '#fff' : '#c2127a'};border:2px solid #c2127a;color:${i ? '#c2127a' : '#fff'};font:800 13px Inter;display:flex;align-items:center" data-k="add${i}">ADD</div></div>
            ${badge ? `<div class="ga-chip" data-k="b${i}" style="position:absolute;left:12px;top:-11px;background:${bc};color:${bt};font-size:11px;padding:5px 10px">${i ? '' : ico.bolt(bt)} ${badge}</div>` : ''}
          </div>`).join('')}
        </div>
        ${withKb ? kb() : ''}
      </div>`);
    },

    // ------------------------------------------------------------------ CUSTOMER radar: pin code scan (dark night map)
    radar() {
      GA.css();
      const blocks = Array.from({ length: 42 }, (_, i) => `<div style="position:absolute;left:${(i % 6) * 68 - 14}px;top:${Math.floor(i / 6) * 112 + 60}px;width:${50 + (i * 11) % 14}px;height:${84 + (i * 5) % 18}px;border-radius:5px;background:#1b1638"></div>`).join('');
      return el(`<div class="ga" style="background:#100c24;color:#fff">
        <div style="position:absolute;inset:0">${blocks}<svg style="position:absolute;left:0;top:0" width="390" height="844"><path d="M-10 330 L 400 300" stroke="#2c2556" stroke-width="16"/><path d="M200 -10 L 214 860" stroke="#2c2556" stroke-width="14"/><path d="M-10 610 C 140 590, 250 660, 400 620" stroke="#2c2556" stroke-width="12" fill="none"/></svg></div>
        <div style="position:absolute;left:0;right:0;top:0">${sb('#fff', '11:52')}
          <div style="margin:4px 16px 0;height:54px;border-radius:16px;background:rgba(32,24,70,.92);border:1.5px solid #4b3a9a;display:flex;align-items:center;gap:10px;padding:0 14px;font:800 15px Inter">${ico.pin('#c8f53c')}<span>Pin code</span><span class="ga-mono" style="margin-left:auto;font-size:19px;color:#c8f53c" data-k="pin">452001</span></div></div>
        <div data-k="panel" style="position:absolute;left:12px;right:12px;bottom:18px;height:178px;border-radius:22px;background:rgba(24,18,54,.95);border:1.5px solid #3d2f86;padding:16px 18px">
          <div style="font:800 12px Inter;letter-spacing:.08em;color:#a99be6">SCANNING · TONED MILK 500 ML</div>
          <div style="display:flex;gap:10px;margin-top:14px">${[['Dukaanein', '23', 'n1'], ['Stock mein', '9', 'n2'], ['Sabse paas', '400 m', 'n3']].map(([a, b, k]) => `<div style="flex:1;border-radius:14px;background:#221a4e;padding:12px"><div style="font:700 11px Inter;color:#a99be6">${a}</div><div class="ga-mono" style="font:800 22px 'JB Mono',monospace;margin-top:6px;color:#fff" data-k="${k}">${b}</div></div>`).join('')}</div>
          <div style="margin-top:14px;height:8px;border-radius:4px;background:#221a4e;overflow:hidden"><div data-k="bar" style="height:100%;width:0%;background:linear-gradient(90deg,#7b2cff,#c8f53c)"></div></div>
        </div></div>`);
    },

    // ------------------------------------------------------------------ CUSTOMER cart: the bill with the founder's fees (white + lime receipt)
    cart({ late = true } = {}) {
      GA.css();
      return el(`<div class="ga" style="background:#f4f2f8">
        ${sb('#14101f', '11:08')}
        <div style="padding:2px 18px 10px" class="ga-row"><span style="font:900 22px Inter;color:#c2127a;margin-right:12px">‹</span><div><div style="font:900 20px Inter">Checkout</div><div style="font:600 12.5px Inter;color:#7b7690">Sharma Kirana Store · 400 m</div></div></div>
        <div class="ga-card" style="margin:6px 14px;padding:14px;display:flex;gap:12px;align-items:center"><div class="ga-pk" style="width:70px;height:70px;border-radius:14px;background:#f6f3fc"><img src="${P('milk')}"/></div><div style="flex:1"><div style="font:800 15px Inter">Toned Milk 500 ml</div><div style="font:600 12px Inter;color:#7b7690;margin-top:3px">1 packet</div></div><div style="font:900 18px Inter">₹32</div></div>
        <div class="ga-card" style="margin:12px 14px;padding:16px 16px 10px" data-k="bill">
          <div style="font:900 15px Inter;margin-bottom:6px">Bill details</div>
          ${[['Item total', '₹32', 'i0', ''], ['Delivery charge', '₹25', 'i1', '#c2127a'], ...(late ? [['Late night fee <span style="font:700 11px Inter;color:#7b7690">(11 PM ke baad)</span>', '₹15', 'i2', '#c2127a']] : []), ['Platform fee', '₹5', 'i3', '']].map(([a, b, k, c]) => `<div data-k="${k}" style="display:flex;justify-content:space-between;padding:9px 0;font:${c ? 800 : 600} 14.5px Inter;color:${c || '#3b3650'};border-bottom:1px dashed #e6e1f0"><span>${a}</span><span data-k="${k}v">${b}</span></div>`).join('')}
          <div style="display:flex;justify-content:space-between;padding:12px 0 4px;font:900 18px Inter"><span>To pay</span><span data-k="tot">₹${late ? 77 : 62}</span></div></div>
        <div style="margin:8px 14px;padding:12px 14px;border-radius:14px;background:#efe8ff;font:700 12.5px Inter;color:#c2127a;display:flex;gap:8px;align-items:center">${ico.clock('#c2127a')} Raat 11:08 · paas ki dukaan khuli hai</div>
        <div style="position:absolute;left:14px;right:14px;bottom:26px"><div class="ga-btn" data-k="pay" style="background:#c2127a;color:#fff;box-shadow:0 12px 24px rgba(194,18,122,.35)">Place order · ₹${late ? 77 : 62}</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ CUSTOMER tracking (map + rider)
    track() {
      GA.css();
      return el(`<div class="ga" style="background:#eef0f4">
        <div style="position:absolute;left:0;right:0;top:0;height:520px;background:#e9edf2;overflow:hidden">
          <svg width="390" height="520" style="position:absolute;left:0;top:0"><rect width="390" height="520" fill="#e8ecf1"/>${Array.from({ length: 24 }, (_, i) => `<rect x="${(i % 4) * 100 + 10}" y="${Math.floor(i / 4) * 90 + 10}" width="80" height="70" rx="6" fill="#dde3ea"/>`).join('')}
          <path d="M70 430 C 110 330, 170 360, 200 260 S 300 150, 320 90" stroke="#c2127a" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="2 14" data-k="route"/></svg>
          <div style="position:absolute;left:44px;top:404px;width:52px;height:52px;border-radius:50%;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.2)" class="ga-pk"><img src="${P('shop-kirana')}" style="max-width:80%"/></div>
          <div style="position:absolute;left:296px;top:64px;width:48px;height:48px;border-radius:50%;background:#c2127a;border:4px solid #fff;box-shadow:0 6px 16px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;color:#fff;font:900 18px Inter">⌂</div>
          <div data-k="rider" style="position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px" class="ga-pk"><img src="${P('rider')}"/></div>
          <div style="position:absolute;left:0;right:0;top:0">${sb('#14101f', '11:12')}</div></div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:350px;background:#fff;border-radius:26px 26px 0 0;padding:20px 20px">
          <div style="font:900 26px Inter;letter-spacing:-.02em" data-k="eta">Arriving in 14 min</div>
          <div style="font:600 13px Inter;color:#7b7690;margin-top:4px">Sharma Kirana Store se · Ravi aa raha hai</div>
          <div style="margin-top:18px;display:flex;gap:6px">${[1, 1, 0, 0].map((on, i) => `<div data-k="st${i}" style="flex:1;height:6px;border-radius:3px;background:${on ? '#c2127a' : '#e6e1f0'}"></div>`).join('')}</div>
          <div style="margin-top:20px;display:flex;align-items:center;gap:12px"><div style="width:52px;height:52px;border-radius:50%;background:#ffe9b8;display:flex;align-items:center;justify-content:center;font:900 20px Inter">R</div><div style="flex:1"><div style="font:800 15px Inter">Ravi · Delivery partner</div><div style="font:600 12px Inter;color:#7b7690">EV scooter · MP09 ⋯ 4471</div></div><div style="width:46px;height:46px;border-radius:50%;background:#efe8ff;display:flex;align-items:center;justify-content:center;color:#c2127a;font:900 18px Inter">✆</div></div>
        </div></div>`);
    },

    // ------------------------------------------------------------------ brand splash (re-skinnable: name, colours)
    splash({ name = 'Aapka', acc = 'Mart', bg1 = '#7b2cff', bg2 = '#3b0f5c', c = '#c8f53c', tag = 'Aapke shehar ka grocery app' } = {}) {
      GA.css();
      return el(`<div class="ga" style="background:radial-gradient(110% 80% at 50% 30%,${bg1},${bg2});color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center">
        <div data-k="mark" style="width:132px;height:132px;border-radius:40px;background:${c};display:flex;align-items:center;justify-content:center;box-shadow:0 26px 50px rgba(0,0,0,.35)"><svg width="80" height="80" viewBox="0 0 30 30"><path d="M8 12h14l-1.4 10.5a2 2 0 0 1-2 1.5h-7.2a2 2 0 0 1-2-1.5z" fill="${bg2}"/><path d="M11.5 12V10a3.5 3.5 0 0 1 7 0v2" stroke="${bg2}" stroke-width="2.4" fill="none"/><path d="M16.2 14.5l-3 4.3h2.4l-1 3.6 3.4-4.8h-2.4z" fill="${c}"/></svg></div>
        <div data-k="name" style="margin-top:30px;font:900 44px Inter;letter-spacing:-.03em;white-space:nowrap">${name}<span style="color:${c}">${acc}</span></div>
        <div style="margin-top:10px;font:700 15px Inter;opacity:.8">${tag}</div></div>`);
    },

    // ------------------------------------------------------------------ VENDOR: incoming order ring (ink + saffron)
    vRing() {
      GA.css();
      return el(`<div class="ga" style="background:#121014;color:#fff">
        <div style="position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 38%,#4a2c06 0%,#121014 70%)" data-k="glow"></div>
        <div style="position:absolute;left:0;right:0;top:0">${sb('#fff', '11:08')}</div>
        <div style="position:absolute;left:0;right:0;top:70px;text-align:center"><div class="ga-chip" style="background:#ff9f1c;color:#1a0f00">● NAYA ORDER</div><div style="font:700 13px Inter;color:#c9b8a0;margin-top:12px">Aapka Mart Partner · Sharma Kirana</div></div>
        <div data-k="bell" style="position:absolute;left:115px;top:150px;width:160px;height:160px;border-radius:50%;background:#ff9f1c;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 18px rgba(255,159,28,.18),0 0 0 40px rgba(255,159,28,.08)"><svg width="80" height="80" viewBox="0 0 24 24"><path d="M12 22a2.4 2.4 0 0 0 2.4-2.4H9.6A2.4 2.4 0 0 0 12 22zm7-5.6V11a7 7 0 0 0-5.4-6.8V3.4a1.6 1.6 0 0 0-3.2 0v.8A7 7 0 0 0 5 11v5.4L3 18.4v1h18v-1z" fill="#1a0f00"/></svg></div>
        <div style="position:absolute;left:16px;right:16px;top:350px;border-radius:22px;background:#1f1b22;border:1.5px solid #3a3138;padding:18px">
          <div style="display:flex;align-items:center;gap:14px"><div class="ga-pk" style="width:74px;height:74px;border-radius:16px;background:#2a2430"><img src="${P('milk')}"/></div><div style="flex:1"><div style="font:900 19px Inter">Toned Milk 500 ml × 1</div><div style="font:600 13px Inter;color:#c9b8a0;margin-top:4px">Rajendra Nagar · 400 m</div></div><div style="font:900 26px Inter;color:#ff9f1c">₹32</div></div>
          <div style="margin-top:16px;display:flex;gap:8px"><span class="ga-chip" style="background:#2a2430;color:#ffd9a3">${ico.clock('#ffd9a3')} Pack in 4 min</span><span class="ga-chip" style="background:#2a2430;color:#ffd9a3">Rider: 6 min</span><span class="ga-chip" style="background:#163a22;color:#7cf0a4">Stock ✓</span></div></div>
        <div style="position:absolute;left:16px;right:16px;bottom:120px;height:74px;border-radius:37px;background:#2a2430;border:1.5px solid #3a3138;overflow:hidden" data-k="slider">
          <div data-k="fill" style="position:absolute;left:0;top:0;bottom:0;width:74px;border-radius:37px;background:linear-gradient(90deg,#ff9f1c,#ffc94d)"></div>
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 18px Inter;color:#ffd9a3;letter-spacing:.02em" data-k="lbl">Slide to ACCEPT  ›››</div>
          <div data-k="knob" style="position:absolute;left:5px;top:5px;width:64px;height:64px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font:900 26px Inter;color:#1a0f00">›</div></div>
        <div style="position:absolute;left:0;right:0;bottom:56px;text-align:center;font:700 13px Inter;color:#8b7f74">Decline</div>
        <div data-k="ok" style="position:absolute;inset:0;background:#0f7a3c;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0"><div style="width:130px;height:130px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font:900 70px Inter;color:#0f7a3c">✓</div><div style="font:900 30px Inter;margin-top:22px">Accepted</div><div style="font:700 15px Inter;margin-top:8px;opacity:.85">Rider ko bhej diya · 6 min</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ VENDOR: POS (camera barcode billing + stock + WhatsApp bill)
    vPos() {
      GA.css();
      const items = [['milk', 'Toned Milk 500 ml', 32], ['bread', 'Brown Bread', 45], ['eggs', 'Eggs × 12', 84]];
      return el(`<div class="ga" style="background:#f7f3ea">
        <div style="background:#16130f;color:#fff;padding-bottom:12px">${sb('#fff', '7:02')}
          <div style="padding:0 18px" class="ga-row"><div style="flex:1"><div style="font:900 19px Inter">Sharma Kirana · POS</div><div style="font:600 12px Inter;color:#c9b8a0">Bill #0418 · Counter 1</div></div><span class="ga-chip" style="background:#ff9f1c;color:#1a0f00">${ico.scan('#1a0f00')} SCAN</span></div></div>
        <div data-k="cam" style="position:relative;margin:12px 14px 0;height:250px;border-radius:20px;overflow:hidden;background:radial-gradient(80% 70% at 50% 50%,#3d3a33,#14120f)">
          <div class="ga-pk" style="position:absolute;left:110px;top:30px;width:170px;height:190px" data-k="camitem"><img data-k="camimg" src="${P('milk')}"/></div>
          <div style="position:absolute;left:70px;top:150px;width:250px;height:56px;border-radius:6px;background:#fff;padding:6px 10px;display:flex;align-items:stretch" data-k="code">${bars(40, 11)}</div>
          ${['left:40px;top:24px;border-width:5px 0 0 5px', 'right:40px;top:24px;border-width:5px 5px 0 0', 'left:40px;bottom:24px;border-width:0 0 5px 5px', 'right:40px;bottom:24px;border-width:0 5px 5px 0'].map((p) => `<div style="position:absolute;width:44px;height:44px;border:0 solid #ff9f1c;${p};border-radius:6px"></div>`).join('')}
          <div data-k="line" style="position:absolute;left:46px;right:46px;top:40px;height:3px;background:#ff3b30;box-shadow:0 0 14px 3px rgba(255,59,48,.7)"></div>
          <div data-k="beep" style="position:absolute;inset:0;background:rgba(124,240,164,.35);opacity:0"></div></div>
        <div style="margin:12px 14px 0" data-k="lines">
          ${items.map(([k, n, p], i) => `<div data-k="l${i}" style="display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:8px 12px;margin-bottom:8px;box-shadow:0 3px 10px rgba(40,30,10,.06)"><div class="ga-pk" style="width:44px;height:44px"><img src="${P(k)}"/></div><div style="flex:1;font:800 14.5px Inter;white-space:nowrap">${n}</div><div style="font:600 11.5px Inter;color:#14a05a;margin-right:6px" data-k="sk${i}">stock −1</div><div style="font:900 16px Inter">₹${p}</div></div>`).join('')}</div>
        <div style="position:absolute;left:14px;right:14px;bottom:96px;display:flex;justify-content:space-between;align-items:baseline;font:900 22px Inter"><span style="font:700 14px Inter;color:#7a6f5c">Total · 3 items</span><span data-k="tot">₹161</span></div>
        <div style="position:absolute;left:14px;right:14px;bottom:24px;display:flex;gap:10px">
          <div class="ga-btn" data-k="wa" style="flex:1.3;background:#25d366;color:#fff;gap:8px">${ico.wa(24)} WhatsApp bill</div>
          <div class="ga-btn" data-k="live" style="flex:1;background:#16130f;color:#ff9f1c">Go live ⚡</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ VENDOR: monthly listing (the founder's fee)
    vPlan() {
      GA.css();
      return el(`<div class="ga" style="background:#fffaf0">
        ${sb('#16130f', '10:15')}
        <div style="padding:6px 20px"><div style="font:900 24px Inter;letter-spacing:-.02em">Aapka Mart pe listing</div><div style="font:600 13px Inter;color:#7a6f5c;margin-top:4px">Sharma Kirana Store · Rajendra Nagar</div></div>
        <div data-k="card" style="margin:14px 16px;border-radius:24px;background:linear-gradient(145deg,#16130f,#3a2a10);color:#fff;padding:22px;position:relative;overflow:hidden">
          <div style="position:absolute;right:-30px;top:-30px;width:160px;height:160px;border-radius:50%;background:rgba(255,159,28,.25)"></div>
          <div class="ga-chip" style="background:#ff9f1c;color:#1a0f00">MONTHLY LISTING</div>
          <div style="font:900 40px Inter;margin-top:16px;letter-spacing:-.02em" data-k="fee">₹499<span style="font:700 16px Inter;opacity:.7"> /mahina</span></div>
          <div style="font:600 13px Inter;opacity:.8;margin-top:6px">Apne shehar ke app pe · har order aapka</div>
          ${['Online dukaan, aapke stock ke saath', 'Har din naye customer', 'Billing + POS free'].map((t) => `<div style="margin-top:12px;font:700 14px Inter;display:flex;gap:8px;align-items:center"><span style="width:22px;height:22px;border-radius:50%;background:#7cf0a4;color:#0b3a1c;display:flex;align-items:center;justify-content:center;font:900 13px Inter">✓</span>${t}</div>`).join('')}
        </div>
        <div style="margin:0 16px;padding:14px;border-radius:16px;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.06);display:flex;align-items:center;gap:12px"><div style="font:800 14px Inter;flex:1">Status</div><span class="ga-chip" data-k="stat" style="background:#e6f8ec;color:#0f7a3c">● Active</span></div>
        <div style="position:absolute;left:16px;right:16px;bottom:28px"><div class="ga-btn" data-k="pay" style="background:#ff9f1c;color:#1a0f00">Renew · ₹499</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ VENDOR: banner boost ("sabse upar dikhna hai?")
    vBoost() {
      GA.css();
      return el(`<div class="ga" style="background:#0f0d14;color:#fff">
        ${sb('#fff', '9:40')}
        <div style="padding:6px 20px"><div style="font:900 24px Inter">Top pe dikhiye ✦</div><div style="font:600 13px Inter;color:#a8a0b8;margin-top:4px">Customer ke home screen pe aapka banner</div></div>
        <div data-k="prev" style="margin:16px;border-radius:22px;background:#f6f3fc;padding:14px;color:#14101f">
          <div style="font:800 11px Inter;color:#7b7690;letter-spacing:.06em">PREVIEW · HOME</div>
          <div data-k="banner" style="margin-top:10px;height:120px;border-radius:18px;background:linear-gradient(100deg,#ffd23f,#ff9f1c);display:flex;align-items:center;padding:0 16px;gap:10px;position:relative;overflow:hidden">
            <div style="flex:1;color:#2b1700"><div class="ga-chip" style="background:#2b1700;color:#ffd23f;font-size:10.5px;padding:4px 8px">SPONSORED</div><div style="font:900 21px/1.1 Inter;margin-top:6px">Sharma Kirana<br>sabse fast · 20 min</div></div>
            <div class="ga-pk" style="width:104px;height:104px"><img src="${P('shop-kirana')}"/></div></div>
          <div style="margin-top:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${['milk', 'bread', 'eggs', 'atta'].map((k) => `<div class="ga-pk" style="height:58px;border-radius:12px;background:#fff"><img src="${P(k)}" style="max-height:46px"/></div>`).join('')}</div></div>
        <div style="margin:0 16px;display:flex;gap:10px">${[['1 din', '₹99'], ['7 din', '₹499'], ['30 din', '₹1,499']].map(([a, b], i) => `<div data-k="pl${i}" style="flex:1;border-radius:16px;border:2px solid ${i === 1 ? '#ffd23f' : '#2e2a3a'};background:${i === 1 ? '#2a2310' : '#1a1724'};padding:12px;text-align:center"><div style="font:700 12px Inter;color:#a8a0b8">${a}</div><div style="font:900 20px Inter;margin-top:4px;color:${i === 1 ? '#ffd23f' : '#fff'}">${b}</div></div>`).join('')}</div>
        <div style="position:absolute;left:16px;right:16px;bottom:28px"><div class="ga-btn" data-k="buy" style="background:#ffd23f;color:#2b1700">Banner lagao · ₹499</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ RIDER trip (turmeric + black)
    rTrip() {
      GA.css();
      return el(`<div class="ga" style="background:#ffd23f">
        ${sb('#1a1400', '11:10')}
        <div style="padding:4px 18px" class="ga-row"><div style="flex:1"><div style="font:900 22px Inter;color:#1a1400">Ravi · Online</div><div style="font:700 12.5px Inter;color:#5c4b00">Aapka Mart Delivery</div></div><div style="padding:8px 14px;border-radius:12px;background:#1a1400;color:#ffd23f;font:900 16px Inter" data-k="earn">₹ 640</div></div>
        <div style="margin:12px 14px 0;height:330px;border-radius:24px;background:#1a1400;overflow:hidden;position:relative" data-k="map">
          <svg width="362" height="330" style="position:absolute;left:0;top:0">${Array.from({ length: 16 }, (_, i) => `<rect x="${(i % 4) * 92 + 6}" y="${Math.floor(i / 4) * 84 + 6}" width="78" height="70" rx="6" fill="#2a2208"/>`).join('')}<path d="M40 290 C 90 200, 150 220, 190 150 S 280 70, 320 40" stroke="#ffd23f" stroke-width="7" fill="none" stroke-linecap="round" data-k="path"/></svg>
          <div style="position:absolute;left:18px;top:262px" class="ga-chip" data-k="pA" ><span style="background:#ffd23f;color:#1a1400;padding:6px 10px;border-radius:999px">A · Sharma Kirana</span></div>
          <div style="position:absolute;right:14px;top:14px" class="ga-chip"><span style="background:#fff;color:#1a1400;padding:6px 10px;border-radius:999px">B · Ghar</span></div>
          <div data-k="dot" style="position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#fff;border:6px solid #ff6b00"></div></div>
        <div style="margin:12px 14px;border-radius:20px;background:#fff;padding:16px;display:flex;gap:12px;align-items:center"><div class="ga-pk" style="width:60px;height:60px;border-radius:14px;background:#fff6cc"><img src="${P('milk')}"/></div><div style="flex:1"><div style="font:900 16px Inter">Pickup · Sharma Kirana</div><div style="font:600 12.5px Inter;color:#7a6c2c;margin-top:3px">400 m · Doodh × 1</div></div><div style="font:900 15px Inter;color:#0f7a3c" data-k="tip">+₹25</div></div>
        <div style="position:absolute;left:14px;right:14px;bottom:26px"><div class="ga-btn" data-k="go" style="background:#1a1400;color:#ffd23f">Picked up · Start ride  ›</div></div>
      </div>`);
    },

    // ------------------------------------------------------------------ WEB: Google results with the founder's website on top (1200x800)
    google() {
      GA.css();
      const res = [['Aapka Mart — Doodh, atta, anda in 20 min', 'aapkamart.in', 'Rajendra Nagar ki dukaanon se · Raat 11 baje bhi · 4.8 ★ (1,240 reviews)', 1], ['Grocery delivery near me', 'maps', 'Sharma Kirana Store · Gupta Dairy · Verma General Store — order on Aapka Mart', 0], ['Aapka Mart Partner — apni dukaan online karo', 'aapkamart.in/partner', 'POS, billing, stock, online orders. Dukaandaron ke liye.', 0]];
      return el(`<div class="ga-d" style="width:1200px;height:800px;background:#fff;color:#202124">
        <div style="height:92px;display:flex;align-items:center;gap:30px;padding:0 34px;border-bottom:1px solid #ebebeb">
          <div style="font:600 34px 'Product Sans',Inter,sans-serif;letter-spacing:-.02em"><span style="color:#4285f4">G</span><span style="color:#ea4335">o</span><span style="color:#fbbc05">o</span><span style="color:#4285f4">g</span><span style="color:#34a853">l</span><span style="color:#ea4335">e</span></div>
          <div style="width:640px;height:50px;border-radius:25px;box-shadow:0 1px 6px rgba(32,33,36,.28);display:flex;align-items:center;padding:0 22px;font:500 19px Inter;gap:12px">${ico.search('#9aa0a6')}<span data-k="q">grocery delivery near me</span><span class="ga-cr" data-k="cr" style="color:#1a73e8"></span></div></div>
        <div style="padding:20px 0 0 184px">
          ${res.map(([t, u, d, top], i) => `<div data-k="g${i}" style="width:720px;margin-bottom:30px;${top ? 'padding:18px 20px;border-radius:18px;background:#f3f0ff;border:2px solid #c2127a;margin-left:-22px' : ''}">
            <div style="display:flex;align-items:center;gap:12px"><div style="width:30px;height:30px;border-radius:50%;background:${top ? '#c2127a' : '#f1f3f4'};display:flex;align-items:center;justify-content:center">${top ? '<span style="width:14px;height:14px;border-radius:4px;background:#c8f53c"></span>' : ''}</div><div style="font:500 15px Inter;color:#4d5156">${u}</div></div>
            <div style="font:500 25px Inter;color:#1a0dab;margin-top:6px;white-space:nowrap">${t}</div>
            <div style="font:500 15.5px/1.5 Inter;color:#4d5156;margin-top:4px">${d}</div></div>`).join('')}
        </div></div>`);
    },

    // ------------------------------------------------------------------ OWNER: master dashboard (1400x880 night console)
    dash() {
      GA.css();
      const kpi = [['Orders aaj', '1,284', 'k0', '#c8f53c'], ['Dukaanein live', '86', 'k1', '#7b9cff'], ['Riders online', '41', 'k2', '#ffd23f'], ['Aaj ki kamaai', '₹38,920', 'k3', '#ff7ab6']];
      const rev = [['Delivery charge', 46, '#c8f53c'], ['Listing fee', 22, '#7b9cff'], ['Banners', 18, '#ffd23f'], ['Late night fee', 14, '#ff7ab6']];
      return el(`<div class="ga-d" style="width:1400px;height:880px;background:#0c0a17;color:#fff">
        <div style="position:absolute;left:0;top:0;bottom:0;width:230px;background:#120f22;border-right:1px solid #221d3d;padding:26px 20px">${logo(22)}
          ${['Overview', 'Live orders', 'Dukaanein', 'Riders', 'Kamaai', 'Banners', 'Settings'].map((t, i) => `<div style="margin-top:${i ? 8 : 34}px;padding:12px 14px;border-radius:12px;font:700 15px Inter;${i ? 'color:#8f88b0' : 'background:#2a2152;color:#fff'}">${t}</div>`).join('')}</div>
        <div style="position:absolute;left:260px;top:24px;right:30px;display:flex;align-items:center"><div style="font:900 28px Inter">Indore · Live</div><span class="ga-chip" style="margin-left:14px;background:#163a22;color:#7cf0a4">● 1,284 orders</span><div style="margin-left:auto;font:700 14px Inter;color:#8f88b0">Master dashboard · aapkamart.in/admin</div></div>
        <div style="position:absolute;left:260px;top:86px;right:30px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
          ${kpi.map(([a, b, k, c]) => `<div style="border-radius:18px;background:#15122a;border:1px solid #252046;padding:18px 20px"><div style="font:700 13px Inter;color:#8f88b0">${a}</div><div style="font:900 34px 'JB Mono',monospace;margin-top:8px;color:${c}" data-k="${k}">${b}</div></div>`).join('')}</div>
        <div style="position:absolute;left:260px;top:226px;width:640px;height:620px;border-radius:20px;background:#120f22;border:1px solid #252046;overflow:hidden" data-k="map">
          <div style="position:absolute;left:20px;top:16px;font:800 15px Inter;color:#c9c2ea">Shehar ka network</div><canvas data-k="mapc" width="640" height="620" style="position:absolute;left:0;top:0"></canvas></div>
        <div style="position:absolute;left:920px;top:226px;right:30px;height:300px;border-radius:20px;background:#120f22;border:1px solid #252046;padding:18px 20px" data-k="rev">
          <div style="font:800 15px Inter;color:#c9c2ea">Kamaai kahaan se</div>
          ${rev.map(([a, p, c], i) => `<div style="margin-top:${i ? 16 : 20}px"><div style="display:flex;justify-content:space-between;font:700 14px Inter"><span>${a}</span><span style="color:${c}" data-k="rv${i}">${p}%</span></div><div style="margin-top:7px;height:10px;border-radius:5px;background:#221d3d;overflow:hidden"><div data-k="rb${i}" style="height:100%;width:${p * 2}%;background:${c};border-radius:5px"></div></div></div>`).join('')}</div>
        <div style="position:absolute;left:920px;top:546px;right:30px;height:300px;border-radius:20px;background:#120f22;border:1px solid #252046;padding:18px 20px;overflow:hidden" data-k="feed">
          <div style="font:800 15px Inter;color:#c9c2ea">Live orders</div>
          ${[['Sharma Kirana', 'Doodh × 1', '₹77'], ['Gupta Dairy', 'Paneer, dahi', '₹146'], ['Verma General', 'Atta 5 kg', '₹312'], ['Sharma Kirana', 'Bread, anda', '₹139']].map(([a, b, c], i) => `<div data-k="f${i}" style="margin-top:12px;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:#191533"><span style="width:10px;height:10px;border-radius:50%;background:#7cf0a4"></span><span style="font:800 14px Inter;flex:1;white-space:nowrap">${a}<span style="font:600 12.5px Inter;color:#8f88b0"> · ${b}</span></span><span style="font:900 14px 'JB Mono',monospace">${c}</span></div>`).join('')}</div>
      </div>`);
    },

    /** tap: press-in on an element + ripple at its centre (seek-safe fromTo on the timeline) */
    tap(tl, root, key, t, { col = 'rgba(255,255,255,.65)' } = {}) {
      const e = GA.q(root, key); if (!e) return;
      const r = document.createElement('div'); r.className = 'ga-rip'; r.style.background = col; e.style.position = e.style.position || 'relative'; e.appendChild(r);
      r.style.left = e.offsetWidth / 2 + 'px'; r.style.top = e.offsetHeight / 2 + 'px';
      tl.fromTo(e, { scale: 1 }, { scale: 0.94, duration: 0.08, ease: 'power2.out', immediateRender: false }, t)
        .to(e, { scale: 1, duration: 0.22, ease: 'back.out(3)' }, t + 0.08)
        .fromTo(r, { opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 9, duration: 0.5, ease: 'power2.out', immediateRender: false }, t);
    },
    /** type text into a [data-k=q] span, with a blinking caret; keys light up on the keyboard if present */
    typeIn(tl, root, text, t, dur, { key = 'q' } = {}) {
      const q = GA.q(root, key), cr = GA.q(root, 'cr'), ph = GA.q(root, 'ph');
      const o = { n: 0 };
      tl.fromTo(o, { n: 0 }, { n: text.length, duration: dur, ease: 'none', immediateRender: false, onUpdate() { const k = Math.round(o.n); q.textContent = text.slice(0, k); if (ph) ph.style.display = k ? 'none' : ''; root.querySelectorAll('.ga-kb span.on').forEach((s) => s.classList.remove('on')); const c = text[k - 1]; const kk = c && GA.q(root, 'key-' + c.toLowerCase()); if (kk && k < text.length) kk.classList.add('on'); } }, t);
      if (cr) tl.fromTo(cr, { opacity: 0 }, { opacity: 1, duration: 0.01, immediateRender: false }, t - 0.2);
    },
  };
})();
