// u03 — UltimateMart "Aapka ek din" screen library. Loads after r01-app.js + u01-app.js + u02-app.js, extends window.APP.
// A NEW design language per screen (390x844 logical, mounted edge to edge in APP.phone). Each screen has data-k parts the
// scenes animate (counters, toggles, typed fields, rows that lift out, buttons with ripples).
//   SOCIAL   APP.iInsights()   reel insights (dark IG)          APP.iFlood()   comment flood (dark IG)
//   OWNER    APP.oLive()       go-live console (ink + mint)     APP.oOrders()  today's orders ticker (cream ledger)
//            APP.oListing()    listing editor (white admin)     APP.oSplit()   payout split (navy)
//            APP.oBanner()     banner manager (pink)            APP.oRequests() vendor requests (violet dusk)
//            APP.oEarn()       earnings dashboard (navy glass)  APP.oTheme(o) white-label preview (brand re-skin)
//   CUSTOMER APP.cMorning()    7 AM home (peach)                APP.cBill()    checkout bill (white receipt)
//            APP.cRate()       delivered + rating (mint)        APP.cNight()   11 PM dark-mode order
//            APP.cHomeAd()     home with banner carousel
//   VENDOR   APP.vUpload()     electronics vendor upload (cobalt "Dukaan Partner")
//   PHONE    APP.callIn()      incoming call                    APP.chat()     chat thread
//   helpers  APP.G3(k) asset path · APP.push(o) push-notification element · APP.tap3(tl, btn, t)
(function () {
  const G = 'assets/gen/';
  const G3 = {
    milk: G + 'milk.png', bread: G + 'bread.png', eggs: G + 'eggs.png', fridge: G + 'fridge.png', dumbbell: G + 'dumbbell.png', syrup: G + 'syrup.png',
    key: G + 'key.png', palette: G + 'palette.png', alarm: G + 'alarm.png', sun: G + 'sun.png', moon: G + 'moon.png', gullak: G + 'gullak.png',
    coins: G + 'coinstack.png', notes: G + 'notesfan.png', coin: G + 'coin.png', gymad: G + 'gymad.jpg', india: G + 'india.png', dawn: G + 'dawn.jpg',
    'sh-electronics': G + 'sh-electronics.png', 'sh-gym': G + 'sh-gym.png', 'sh-med24': G + 'sh-med24.png', 'sh-hardware': G + 'sh-hardware.png',
    'sh-saree': G + 'sh-saree.png', 'sh-stationery': G + 'sh-stationery.png', 'sh-kirana': G + 'sh-kirana.png', 'sh-medical': G + 'sh-medical.png',
    bag: G + 'bag.png', scooter: G + 'dd-scooter.png', meds: G + 'meds.png',
  };
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const d2 = (...a) => APP.d2(...a);
  const sb = (col = '#111', time = '7:00') => `<div class="ap-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i>&nbsp;<span class="ap-bat"></span></b></div>`;
  const ic = {
    eye: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M2 12 Q12 2 22 12 Q12 22 2 12 Z" stroke="${c}" stroke-width="2.2" fill="none"/><circle cx="12" cy="12" r="3.6" fill="${c}"/></svg>`,
    heart: (c, f = 'none') => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 21 Q2 14 3 8 Q4 3 8.5 3.5 Q11 4 12 7 Q13 4 15.5 3.5 Q20 3 21 8 Q22 14 12 21 Z" stroke="${c}" stroke-width="2.2" fill="${f}"/></svg>`,
    bubble: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M21 11.5 A9 8.5 0 1 1 17 4.6 L21 3 L20 7.6 A8.4 8.4 0 0 1 21 11.5 Z" stroke="${c}" stroke-width="2.2" fill="none" stroke-linejoin="round"/></svg>`,
    send: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M22 3 L10 14 M22 3 L15 21 L11 13 L3 9 Z" stroke="${c}" stroke-width="2.2" fill="none" stroke-linejoin="round"/></svg>`,
    save: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 3 L19 3 L19 21 L12 16 L5 21 Z" stroke="${c}" stroke-width="2.2" fill="none" stroke-linejoin="round"/></svg>`,
    back: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M15 4 L7 12 L15 20" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    dots: (c) => `<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="${c}"/><circle cx="12" cy="12" r="2" fill="${c}"/><circle cx="19" cy="12" r="2" fill="${c}"/></svg>`,
    phone: (c) => `<svg width="30" height="30" viewBox="0 0 24 24"><path d="M6.6 2.5 L9.4 6.6 Q10 7.6 9.2 8.5 L7.9 9.8 Q9.6 13.6 14.2 16.1 L15.5 14.8 Q16.4 14 17.4 14.6 L21.5 17.4 Q22.3 18.1 21.7 19.2 Q19.9 22 16.9 21.6 Q9.5 20.2 4.4 12.6 Q1.8 8.2 3.2 4.6 Q4.2 2 6.6 2.5 Z" fill="${c}"/></svg>`,
    check: (c, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M4 12.5 L9.5 18 L20 6.5" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    lock: (c) => `<svg width="16" height="16" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="${c}"/><path d="M8 10 V7 Q8 3 12 3 Q16 3 16 7 V10" stroke="${c}" stroke-width="2.6" fill="none"/></svg>`,
    moon: (c) => `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M15 3 Q7 5 7 12.5 Q7 20 15.5 21 Q9.5 23 5.4 18.6 Q1.5 14 3.8 8.4 Q6.6 2.6 15 3 Z" fill="${c}"/></svg>`,
    search: (c) => `<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" stroke="${c}" stroke-width="3" fill="none"/><path d="M15 15 L21 21" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`,
  };
  const css = `
  .u3{font-family:Inter,sans-serif;letter-spacing:-.02em}
  .u3 *{box-sizing:border-box}
  .u3-mono{font-family:'JB Mono','JetBrains Mono',ui-monospace,monospace;letter-spacing:-.02em}
  .u3-cav{font-family:'Caveat',cursive;font-weight:700;letter-spacing:0}
  .u3-row{display:flex;align-items:center;gap:10px}
  .u3-btn{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:16px;font:900 17px Inter,sans-serif;white-space:nowrap;position:relative;overflow:hidden}
  .u3-rip{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:rgba(255,255,255,.55);transform:scale(0);opacity:0;pointer-events:none}
  .u3-pill{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;border-radius:999px;font:800 12px Inter,sans-serif;padding:5px 10px}
  .u3-card{border-radius:22px;background:#fff;box-shadow:0 8px 22px rgba(20,24,60,.1);position:relative;overflow:hidden}
  .u3-sw{width:64px;height:36px;border-radius:18px;background:#3a3f55;position:relative;flex:none}
  .u3-sw i{position:absolute;left:4px;top:4px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}
  .u3-rowi{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;position:relative;overflow:hidden;white-space:nowrap}
  .u3-rowi .t{font:900 15px Inter,sans-serif}
  .u3-rowi .s{font:700 11.5px Inter,sans-serif;opacity:.65;margin-top:2px}
  .u3-rowi .v{margin-left:auto;font:900 16px Inter,sans-serif}
  .u3-av{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;font:900 16px Inter,sans-serif;color:#fff}
  .u3-bub{max-width:280px;padding:10px 14px;border-radius:18px;font:600 15.5px Inter,sans-serif;line-height:1.3;position:relative}
  .u3-pc{border-radius:20px;background:#fff;padding:10px;position:relative;overflow:hidden;box-shadow:0 6px 16px rgba(60,30,0,.1)}
  .u3-pc .im{height:92px;border-radius:14px;display:grid;place-items:center}
  .u3-pc .im img{max-height:86px;max-width:100px;filter:drop-shadow(0 8px 8px rgba(0,0,0,.2))}
  .u3-pc .nm{font:900 13.5px Inter,sans-serif;margin-top:7px;color:#24160a;white-space:nowrap}
  .u3-pc .pr{font:900 16px Inter,sans-serif;color:#24160a;margin-top:2px}
  .u3-add{position:absolute;right:8px;bottom:8px;height:32px;min-width:54px;border-radius:11px;font:900 13px Inter,sans-serif;display:flex;align-items:center;justify-content:center;padding:0 10px;white-space:nowrap;overflow:hidden}
  .u3-push{position:absolute;left:10px;right:10px;top:12px;border-radius:22px;padding:12px 14px;display:flex;gap:12px;align-items:center;background:rgba(245,245,250,.92);backdrop-filter:blur(14px);box-shadow:0 14px 30px rgba(0,0,0,.25);z-index:30;white-space:nowrap}
  .u3-push .ap{width:42px;height:42px;border-radius:11px;display:grid;place-items:center;flex:none}
  .u3-push .t{font:900 15px Inter,sans-serif;color:#111}
  .u3-push .b{font:600 13px Inter,sans-serif;color:#444;margin-top:2px;overflow:hidden;text-overflow:ellipsis}
  .u3-push .w{position:absolute;right:14px;top:10px;font:600 11px Inter,sans-serif;color:#777}
  .u3-key{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
  .u3-key span{height:50px;border-radius:12px;background:#fff;display:grid;place-items:center;font:800 23px Inter,sans-serif;color:#141414;box-shadow:0 2px 0 rgba(0,0,0,.14)}
  .u3-bar{position:absolute;bottom:0;border-radius:8px 8px 3px 3px}
  `;
  const style = () => { if (document.getElementById('u3-css')) return; const s = document.createElement('style'); s.id = 'u3-css'; s.textContent = css; document.head.appendChild(s); };
  const scr = (bg, inner, extra = '') => { style(); return el(`<div class="ap-s u3" style="background:${bg};${extra}">${inner}</div>`); };
  const btn = (k, label, bg, col, h = 54, extra = '') => `<div class="u3-btn" data-k="${k}" style="height:${h}px;background:${bg};color:${col};${extra}"><span data-k="${k}l">${label}</span><i class="u3-rip"></i></div>`;
  const um = (c, a, s) => APP.um2(c, a, s);

  Object.assign(window.APP, {
    G3: (k) => G3[k],

    /** a push notification element (append into a mounted screen) */
    push({ app = 'UltimateMart', title = 'Naya order! 🛒', body = 'Doodh, bread, ande · Sector 14', when = 'abhi', col = '#ff7a1a', glyph = 'shop', dark = false } = {}) {
      style();
      return el(`<div class="u3-push" style="${dark ? 'background:rgba(36,38,52,.94)' : ''}"><div class="ap" style="background:${col}">${d2(glyph, '#fff', 26, 4)}</div><div style="min-width:0"><div class="t" style="${dark ? 'color:#fff' : ''}">${title}</div><div class="b" style="${dark ? 'color:#c9cbe0' : ''}">${app} · ${body}</div></div><div class="w">${when}</div></div>`);
    },

    // ======================================================================= CUSTOMER — the ChatGPT mockup itself, sliced into a live screen
    // mock-cust.png (1024x1536, Codex) is cut in two: the app body (0–1392) under a real status bar, and its cart bar
    // (1396–1536) pinned to the bottom; the gap between them continues the design in HTML. Hotspots sit on its ADD buttons.
    cMock() {
      const k = 390 / 1024, top = 44, bodyH = +(1392 * k).toFixed(1), cartH = +(140 * k).toFixed(1);
      const hs = [[188, 1338], [528, 1338], [853, 1338]].map(([x, y], i) => `<div data-k="hot${i}" style="position:absolute;left:${(x * k - 50).toFixed(1)}px;top:${(top + y * k - 12).toFixed(1)}px;width:100px;height:24px;border-radius:9px;overflow:hidden"><i class="u3-rip" style="background:rgba(255,255,255,.7)"></i></div>`).join('');
      return scr('#fcf5eb', `${sb('#111', '9:41')}
        <div data-k="body" style="position:absolute;left:0;top:${top}px;width:390px;height:${bodyH}px;background:url(assets/gen/mock-cust.png) 0 0/390px auto no-repeat"></div>
        ${hs}
        <div style="position:absolute;left:0;right:0;top:${(top + bodyH + 4).toFixed(1)}px;padding:0 13px">
          <div class="u3-row" style="justify-content:space-between"><b style="font:900 16px Inter;color:#13173a">Paas ki dukaanein</b><span style="font:800 12px Inter;color:#e88a00">View all →</span></div>
          ${[['sh-kirana', 'Sharma Kirana', '300 m · 10 min', '#e9fbf1', '#0c8a45', 'OPEN'], ['sh-medical', 'City Care Medical', '800 m · 24x7', '#e9fbf1', '#0c8a45', 'OPEN']].map(([s, n, d, b, c, t]) => `<div class="u3-row" style="margin-top:7px;padding:7px 10px;border-radius:16px;background:#fff;box-shadow:0 3px 10px rgba(20,30,90,.07)"><div style="width:42px;height:42px;border-radius:12px;background:#fff3e2;display:grid;place-items:center;overflow:hidden"><img src="${G3[s]}" style="width:52px"/></div><div><div style="font:900 13.5px Inter;color:#13173a">${n}</div><div style="font:700 11px Inter;color:#7a7f99">${d}</div></div><span class="u3-pill" style="margin-left:auto;background:${b};color:${c}">${t}</span></div>`).join('')}
        </div>
        <div data-k="cart" style="position:absolute;left:0;bottom:6px;width:390px;height:${cartH}px;background:url(assets/gen/mock-cust.png) 0 ${(-1396 * k).toFixed(1)}px/390px auto no-repeat"></div>`);
    },

    // ======================================================================= SOCIAL — reel insights (the 50,000 views)
    iInsights() {
      const bars = [18, 26, 22, 38, 52, 70, 96, 88, 74, 60, 48, 40];
      return scr('#000', `${sb('#fff', '9:41')}
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px">${ic.back('#fff')}<div style="font:900 18px Inter;margin-left:4px">Reel insights</div><div style="margin-left:auto">${ic.dots('#fff')}</div></div>
          <div class="u3-row" style="margin-top:10px;gap:14px;align-items:flex-start">
            <div data-k="thumb" style="width:112px;height:186px;border-radius:14px;flex:none;position:relative;overflow:hidden;background:linear-gradient(160deg,#ff7a1a,#1d0f3a)">
              <div style="position:absolute;inset:0;background:url(assets/gen/citynight.jpg) center/cover;opacity:.75"></div>
              <div style="position:absolute;left:8px;right:8px;top:62px;font:900 16px Inter;line-height:1;text-shadow:0 2px 6px rgba(0,0,0,.7)">EK APP<br/><span style="color:#ffcf33">POORA SHEHAR</span></div>
              <svg style="position:absolute;left:8px;bottom:8px" width="16" height="16" viewBox="0 0 24 24"><path d="M6 4 L20 12 L6 20 Z" fill="#fff"/></svg>
            </div>
            <div style="flex:1;min-width:0">
              <div style="font:700 13px Inter;color:#a8a8b3">Ek app ke andar, poora shehar 🏙️</div>
              <div style="font:600 12px Inter;color:#6f6f7a;margin-top:4px">shotlin_official · Reel</div>
              <div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px 8px">
                ${[[ic.heart('#fff'), 'likes', '0'], [ic.bubble('#fff'), 'comm', '0'], [ic.send('#fff'), 'shares', '0'], [ic.save('#fff'), 'saves', '0']].map(([i, k, v]) => `<div class="u3-row" style="gap:7px">${i}<b data-k="${k}" class="u3-mono" style="font-size:16px">${v}</b></div>`).join('')}
              </div>
            </div>
          </div>
          <div style="margin-top:18px;height:1px;background:#26262e"></div>
          <div style="margin-top:16px;font:800 14px Inter;color:#a8a8b3" class="u3-row">${ic.eye('#a8a8b3')}<span>Views</span><span class="u3-pill" data-k="up" style="margin-left:auto;background:#123d26;color:#3ddc84">▲ viral</span></div>
          <div data-k="views" class="u3-mono" style="margin-top:6px;font-size:64px;line-height:1;color:#fff;letter-spacing:-.05em">0</div>
          <div style="font:600 12.5px Inter;color:#6f6f7a;margin-top:6px">Accounts reached · last 7 days</div>
          <div data-k="chart" style="position:relative;margin-top:14px;height:150px;border-bottom:1px solid #2a2a33">
            ${bars.map((h, i) => `<i class="u3-bar" data-k="b${i}" style="left:${i * 29 + 2}px;width:22px;height:${h * 1.4}px;background:linear-gradient(180deg,#d62976,#962fbf 60%,#4f5bd5);transform-origin:50% 100%"></i>`).join('')}
          </div>
          <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div style="border-radius:16px;background:#121217;padding:12px 14px"><div style="font:700 12px Inter;color:#a8a8b3">Non-followers</div><div data-k="nf" class="u3-mono" style="font-size:24px;margin-top:4px">0%</div></div>
            <div style="border-radius:16px;background:#121217;padding:12px 14px"><div style="font:700 12px Inter;color:#a8a8b3">Profile visits</div><div data-k="pv" class="u3-mono" style="font-size:24px;margin-top:4px">0</div></div>
          </div>
          <div style="margin-top:12px;border-radius:16px;background:linear-gradient(90deg,#2a1240,#3b1a1a);padding:12px 14px;font:800 13.5px Inter;color:#ffcf33" class="u3-row">${d2('star', '#ffcf33', 22, 3.4)}<span>Aapki ab tak ki sabse badi reel</span></div>
        </div>`);
    },

    // ======================================================================= SOCIAL — the comment flood ("paisa kaise banega?")
    iFlood() {
      const C = [
        ['rahul.mart', 'Bhai idea mast hai… par paisa kaise banega? 🤔', '#ff7a1a'],
        ['sneha_retail', 'Owner ki kamaai kahan se hogi?', '#3b5bff'],
        ['vikas.k', 'Paisa kaise banega isme?', '#2fd27a'],
        ['ankit_shop', 'Commission kitna loge? grocery mein margin hi nahi hai', '#ff3d7f'],
        ['dinesh.patna', 'paisa kaise banega bhai??', '#ffc94a'],
        ['meena.store', 'Revenue model samjhao please 🙏', '#8b45e8'],
        ['arjun.biz', 'Kamaai ka hisaab batao', '#12a26a'],
        ['pooja.k', 'Paisa kaise banega? 💸', '#ff7a1a'],
        ['sahil_09', 'Delivery free di toh kamaoge kaise?', '#3b5bff'],
        ['rohit.ent', 'paisa kaise banega ye bata do bas', '#ff3d4f'],
        ['kavya.m', 'Mere shehar mein chalega? Kamaai?', '#2fd27a'],
        ['tarun.g', 'PAISA KAISE BANEGA 😭', '#ffc94a'],
      ];
      return scr('#0d0d12', `${sb('#fff', '9:44')}
        <div style="position:relative;padding:8px 0;color:#fff">
          <div style="width:44px;height:5px;border-radius:3px;background:#55555f;margin:2px auto 10px"></div>
          <div style="text-align:center;font:900 16px Inter">Comments <span data-k="cc" class="u3-mono" style="color:#a8a8b3;font-size:13px">2,140</span></div>
          <div data-k="list" style="position:absolute;left:0;right:0;top:64px;padding:8px 16px">
            ${C.map(([u, t, c], i) => `<div data-k="c${i}" style="display:flex;gap:11px;margin-bottom:15px;align-items:flex-start"><div class="u3-av" style="width:38px;height:38px;background:${c};font-size:14px">${u[0].toUpperCase()}</div><div style="flex:1;min-width:0"><div style="font:700 12.5px Inter;color:#a8a8b3">${u} · ${1 + (i % 6)}m</div><div style="font:600 15.5px Inter;margin-top:3px;line-height:1.25">${t}</div><div style="font:700 11.5px Inter;color:#6f6f7a;margin-top:5px">Reply · ${(i * 37) % 90 + 12} likes</div></div><div style="padding-top:12px">${ic.heart('#6f6f7a')}</div></div>`).join('')}
          </div>
        </div>
        <div style="position:absolute;left:0;right:0;bottom:0;padding:12px 16px 26px;background:#16161d;display:flex;align-items:center;gap:10px;z-index:3">
          <div class="u3-av" style="width:36px;height:36px;background:#ffc94a;color:#111">S</div>
          <div style="flex:1;height:44px;border-radius:22px;background:#24242e;display:flex;align-items:center;padding:0 16px;font:600 15px Inter;color:#7c7c88">Add a comment…</div>
        </div>`);
    },

    // ======================================================================= OWNER — go-live console
    oLive() {
      const chk = [['Vendors judey', '24 dukaan', '#2fd27a'], ['Riders ready', '6 rider', '#ffc94a'], ['Payments', 'UPI + COD', '#3b5bff'], ['Delivery zone', '5 km', '#ff7a1a']];
      return scr('#0c0f1d', `${sb('#fff', '6:58')}
        <div style="position:absolute;inset:0;${APP.wall2('#ffffff', 0.04, 0.8)}"></div>
        <div style="position:relative;padding:6px 18px;color:#fff">
          <div class="u3-row" style="height:40px"><div style="font:800 12px Inter;letter-spacing:.14em;color:#7d84a8">OWNER CONSOLE</div><div class="u3-pill" data-k="badge" style="margin-left:auto;background:#2a2f45;color:#9aa0bd">● OFFLINE</div></div>
          <div style="margin-top:6px">${um('#fff', '#ff7a1a', 1.25)}</div>
          <div style="font:600 13px Inter;color:#7d84a8;margin-top:4px">Aapka shehar · aapka app</div>
          <div data-k="card" style="margin-top:18px;border-radius:26px;padding:20px;background:linear-gradient(150deg,#1a1f38,#121628);box-shadow:inset 0 0 0 1px #262c4a;position:relative;overflow:hidden">
            <div data-k="glow" style="position:absolute;inset:-40%;background:radial-gradient(circle,rgba(47,210,122,.45),transparent 55%);opacity:0"></div>
            <div style="position:relative;font:800 13px Inter;color:#9aa0bd">App status</div>
            <div class="u3-row" style="position:relative;margin-top:8px;justify-content:space-between">
              <div data-k="st" style="font:900 40px Inter;letter-spacing:-.05em;color:#5b6180">Offline</div>
              <div class="u3-sw" data-k="sw" style="width:96px;height:52px;border-radius:26px"><i data-k="knob" style="left:5px;top:5px;width:42px;height:42px"></i></div>
            </div>
            <div data-k="hint" style="position:relative;margin-top:10px;font:700 13px Inter;color:#7d84a8">Switch on karte hi poora shehar order kar sakta hai</div>
          </div>
          <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
            ${chk.map(([a, b, c], i) => `<div data-k="k${i}" style="border-radius:18px;background:#151a2e;padding:12px 14px;box-shadow:inset 0 0 0 1px #232944"><div class="u3-row" style="gap:7px"><i style="width:9px;height:9px;border-radius:50%;background:${c};display:block"></i><span style="font:800 12px Inter;color:#9aa0bd;white-space:nowrap">${a}</span></div><div style="font:900 18px Inter;margin-top:6px;white-space:nowrap">${b}</div></div>`).join('')}
          </div>
          <div style="margin-top:16px;border-radius:18px;background:#151a2e;padding:14px;box-shadow:inset 0 0 0 1px #232944">
            <div style="font:800 12px Inter;color:#9aa0bd">Aaj ke orders</div>
            <div class="u3-row" style="margin-top:6px"><b data-k="cnt" class="u3-mono" style="font-size:34px">0</b><span style="font:700 12px Inter;color:#5b6180;margin-left:auto">launch day 🚀</span></div>
          </div>
        </div>`);
    },

    // ======================================================================= CUSTOMER — 7 AM home (peach morning)
    cMorning() {
      const items = [['milk', 'Doodh 500 ml', '₹32', '#e8f1ff'], ['bread', 'Bread', '₹45', '#fff0dc'], ['eggs', 'Ande · 6', '₹60', '#fff6e0']];
      return scr('linear-gradient(180deg,#ffd9c2 0%,#fff4e4 38%)', `${sb('#3a1a08', '7:00')}
        <div style="position:absolute;inset:0;${APP.wall2('#ff7a1a', 0.06, 0.8)}"></div>
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="justify-content:space-between">
            <div><div style="font:800 11.5px Inter;color:#a0603a;letter-spacing:.08em">DELIVER TO ▾</div><div style="font:900 18px Inter;color:#3a1a08;white-space:nowrap">Ghar · Sector 14</div></div>
            <div style="width:42px;height:42px;border-radius:50%;background:#3a1a08;display:grid;place-items:center;color:#fff;font:900 16px Inter">A</div>
          </div>
          <div style="margin-top:12px;border-radius:24px;padding:16px 18px;background:linear-gradient(120deg,#ff7a1a,#ff4f6d);color:#fff;position:relative;overflow:hidden;height:132px">
            <div style="position:absolute;inset:0;${APP.wall2('#fff', 0.14, 0.7)}"></div>
            <div style="position:relative;font:800 12px Inter;letter-spacing:.1em;opacity:.9">GOOD MORNING ☀️</div>
            <div style="position:relative;font:900 26px Inter;line-height:1.02;letter-spacing:-.04em;margin-top:4px">Subah ki zaroorat,<br/><span style="color:#fff3b0">10 min mein</span></div>
            <img src="${G3.sun}" style="position:absolute;right:-8px;top:-10px;width:120px"/>
          </div>
          <div class="u3-row" style="margin-top:14px;justify-content:space-between"><b style="font:900 17px Inter;color:#3a1a08">Fresh · bazaar ke rate pe</b><span class="u3-pill" style="background:#e2f8ea;color:#0c8a45">0% commission</span></div>
          <div data-k="grid" style="margin-top:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:9px">
            ${items.map(([k, n, p, bg], i) => `<div class="u3-pc" data-k="p${i}"><div class="im" style="background:${bg}"><img data-k="pi${i}" src="${G3[k]}"/></div><div class="nm">${n}</div><div class="pr">${p}</div><div style="height:34px"></div><div class="u3-add" data-k="add${i}" style="background:#3b5bff;color:#fff"><span data-k="add${i}l">ADD</span><i class="u3-rip"></i></div></div>`).join('')}
          </div>
          <div style="margin-top:14px;font:900 15px Inter;color:#3a1a08">Paas ki dukaan se</div>
          <div class="u3-card u3-row" style="margin-top:8px;padding:10px 12px"><div style="width:50px;height:50px;border-radius:14px;background:#fff0dc;display:grid;place-items:center;overflow:hidden"><img src="${G3['sh-kirana']}" style="width:62px"/></div><div><div style="font:900 15px Inter;color:#24160a">Sharma Kirana</div><div style="font:700 11.5px Inter;color:#9a7a60">300 m · open since 6:30</div></div><span class="u3-pill" style="margin-left:auto;background:#e2f8ea;color:#0c8a45">OPEN</span></div>
        </div>
        <div data-k="cart" style="position:absolute;left:14px;right:14px;bottom:18px;height:64px;border-radius:20px;background:#3b5bff;color:#fff;display:flex;align-items:center;padding:0 16px;gap:12px;box-shadow:0 12px 26px rgba(59,91,255,.4)">
          <div style="width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.18);display:grid;place-items:center;position:relative">${d2('shop', '#fff', 24, 4)}<b data-k="badge" style="position:absolute;right:-7px;top:-7px;min-width:22px;height:22px;border-radius:11px;background:#ff7a1a;font:900 12px Inter;display:grid;place-items:center;opacity:0">0</b></div>
          <div><div data-k="cn" style="font:900 15px Inter">Cart khaali</div><div data-k="ct" class="u3-mono" style="font-size:13px;opacity:.85">₹0</div></div>
          <div data-k="go" style="margin-left:auto;font:900 15px Inter;white-space:nowrap">Checkout →</div>
        </div>`);
    },

    // ======================================================================= CUSTOMER — checkout bill (white receipt)
    cBill() {
      const rows = [['milk', 'Doodh 500 ml', '₹32'], ['bread', 'Bread', '₹45'], ['eggs', 'Ande · 6', '₹60']];
      return scr('#f2f3f7', `${sb('#111', '7:02')}
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="height:40px">${ic.back('#111')}<div style="font:900 18px Inter">Bill details</div></div>
          <div class="u3-card" style="margin-top:8px;padding:6px 14px">
            ${rows.map(([k, n, p], i) => `<div class="u3-row" data-k="r${i}" style="padding:9px 0;border-bottom:1px dashed #e3e4ea"><div style="width:42px;height:42px;border-radius:12px;background:#f5f5f8;display:grid;place-items:center"><img src="${G3[k]}" style="max-width:38px;max-height:38px"/></div><div style="font:800 14.5px Inter;color:#202230">${n}</div><div style="margin-left:auto;text-align:right"><div class="u3-mono" style="font-size:15px;color:#202230">${p}</div><div style="font:700 10.5px Inter;color:#0c8a45">bazaar rate</div></div></div>`).join('')}
            <div class="u3-row" style="padding:10px 0"><div style="font:800 14px Inter;color:#6a6d80">Item total</div><div class="u3-mono" style="margin-left:auto;font-size:15px;color:#202230">₹137</div></div>
          </div>
          <div class="u3-card" style="margin-top:10px;padding:4px 14px">
            <div class="u3-row" data-k="com" style="padding:11px 0;border-bottom:1px dashed #e3e4ea"><div style="font:800 14px Inter;color:#6a6d80">Commission</div><span class="u3-pill" style="background:#e2f8ea;color:#0c8a45;margin-left:8px">grocery pe nahi</span><div class="u3-mono" style="margin-left:auto;font-size:15px;color:#0c8a45">₹0</div></div>
            <div class="u3-row" data-k="del" style="padding:11px 10px;margin:4px -10px;border-radius:14px;position:relative"><div data-k="delbg" style="position:absolute;inset:0;border-radius:14px;background:#fff3d6;box-shadow:inset 0 0 0 2px #ffc94a;opacity:0"></div><div style="position:relative;font:900 14.5px Inter;color:#202230">${d2('scooter', '#ff7a1a', 26, 3.6)}</div><div style="position:relative;font:900 14.5px Inter;color:#202230">Delivery charge</div><div data-k="delv" class="u3-mono" style="position:relative;margin-left:auto;font-size:17px;color:#202230">₹20</div></div>
            <div class="u3-row" style="padding:11px 0;border-top:1px solid #e3e4ea"><div style="font:900 16px Inter;color:#202230">To pay</div><div data-k="tot" class="u3-mono" style="margin-left:auto;font-size:20px;color:#202230">₹157</div></div>
          </div>
          <div class="u3-row" style="margin-top:12px;padding:12px 14px;border-radius:18px;background:#eaf0ff;color:#2a44d6;font:800 13px Inter">${d2('heart', '#2a44d6', 22, 3.6)}<span>Ghar baithe, chuna hua fresh saamaan</span></div>
          <div class="u3-row" style="margin-top:12px;padding:12px 14px;border-radius:18px;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.05)"><div style="font:800 13px Inter;color:#6a6d80">Pay via</div><b style="font:900 14px Inter;margin-left:6px">UPI</b><span style="margin-left:auto;font:800 12px Inter;color:#3b5bff">change</span></div>
        </div>
        <div style="position:absolute;left:16px;right:16px;bottom:22px">${btn('pay', 'Pay ₹157 · Place order', '#3b5bff', '#fff', 58)}</div>`);
    },

    // ======================================================================= CUSTOMER — delivered + rating
    cRate() {
      return scr('linear-gradient(180deg,#0fbf6a 0%,#0a8f50 46%,#f4fbf7 46.1%)', `${sb('#fff', '7:12')}
        <div style="position:relative;padding:8px 18px;color:#fff;text-align:center">
          <div data-k="tick" style="width:96px;height:96px;border-radius:50%;background:#fff;margin:18px auto 0;display:grid;place-items:center;box-shadow:0 0 0 12px rgba(255,255,255,.18)">${ic.check('#0a8f50', 56)}</div>
          <div style="font:900 30px Inter;margin-top:16px;letter-spacing:-.04em">Delivered!</div>
          <div class="u3-mono" style="font-size:15px;opacity:.9;margin-top:2px">12 min · 7:12 AM</div>
          <div style="margin-top:16px;display:inline-flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:30px;background:rgba(255,255,255,.16)"><div class="u3-av" style="width:36px;height:36px;background:#ffc94a;color:#3a2600">R</div><span style="font:800 14px Inter">Raju · aapka rider</span></div>
        </div>
        <div style="position:absolute;left:16px;right:16px;top:408px">
          <div class="u3-card" style="padding:18px;text-align:center">
            <div style="font:900 18px Inter;color:#14261c">Saamaan kaisa tha?</div>
            <div data-k="stars" class="u3-row" style="justify-content:center;gap:8px;margin-top:12px">${[0, 1, 2, 3, 4].map((i) => `<svg data-k="s${i}" width="46" height="46" viewBox="0 0 24 24"><path d="M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z" fill="#e3e8e5" data-k="sf${i}"/></svg>`).join('')}</div>
            <div data-k="fb" class="u3-row" style="justify-content:center;gap:6px;margin-top:14px;flex-wrap:wrap">${['Fresh tha 🥛', 'Jaldi aaya ⚡', 'Ghar baithe 🏠'].map((t, i) => `<span class="u3-pill" data-k="t${i}" style="background:#eef6f1;color:#0a6b3c;font-size:13px;padding:7px 12px">${t}</span>`).join('')}</div>
          </div>
          <div class="u3-card u3-row" style="margin-top:12px;padding:12px 14px"><div style="width:44px;height:44px;border-radius:12px;background:#fff3d6;display:grid;place-items:center">${d2('scooter', '#ff7a1a', 28, 3.6)}</div><div><div style="font:900 14px Inter;color:#14261c">Delivery charge</div><div style="font:700 11.5px Inter;color:#6a8a77">khushi se diya 🙂</div></div><div class="u3-mono" style="margin-left:auto;font-size:18px;color:#0a8f50">₹20</div></div>
        </div>`);
    },

    // ======================================================================= OWNER — today's orders ticker (cream ledger)
    oOrders() {
      return scr('#fbf3e3', `${sb('#2a1a05', '12:00')}
        <div style="position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 37px,rgba(170,120,40,.13) 37px 38px)"></div>
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="height:40px"><div style="font:900 18px Inter;color:#2a1a05">Aaj ke orders</div><span class="u3-pill" data-k="time" style="margin-left:auto;background:#2a1a05;color:#ffc94a" ><span data-k="tm" class="u3-mono">12:00</span></span></div>
          <div style="margin-top:10px;border-radius:26px;background:#2a1a05;color:#fff;padding:18px 18px 16px;position:relative;overflow:hidden">
            <div style="position:absolute;right:-30px;top:-30px;width:160px;height:160px;border-radius:50%;background:radial-gradient(circle,#ffc94a55,transparent 65%)"></div>
            <div style="font:800 12px Inter;letter-spacing:.12em;color:#ffc94a">ORDERS</div>
            <div class="u3-row" style="align-items:flex-end"><b data-k="cnt" class="u3-mono" style="font-size:78px;line-height:.95">0</b><span style="font:800 14px Inter;opacity:.7;margin-bottom:10px">aaj</span></div>
            <div style="margin-top:10px;height:10px;border-radius:5px;background:#4a3a20;overflow:hidden"><i data-k="prog" style="display:block;height:100%;width:0%;border-radius:5px;background:linear-gradient(90deg,#ffc94a,#ff7a1a)"></i></div>
            <div class="u3-row" style="margin-top:12px;justify-content:space-between"><span style="font:700 12.5px Inter;opacity:.75">Delivery charge · ₹20 / order</span><b data-k="sum" class="u3-mono" style="font-size:20px;color:#ffc94a">₹0</b></div>
          </div>
          <div style="margin-top:14px;font:900 14px Inter;color:#7a5a20">Live feed</div>
          <div data-k="feed" style="margin-top:8px;position:relative;height:420px;overflow:hidden">
            ${Array.from({ length: 9 }, (_, i) => { const a = ['Doodh + bread', 'Atta 5 kg', 'Sabzi combo', 'Ande + paneer', 'Chai patti', 'Biscuit + namkeen', 'Doodh 1 L', 'Dahi + bread', 'Fruits'][i]; return `<div class="u3-rowi" data-k="f${i}" style="background:#fff;margin-bottom:8px;box-shadow:0 3px 10px rgba(120,80,20,.08)"><div class="u3-av" style="width:38px;height:38px;background:${['#ff7a1a', '#3b5bff', '#2fd27a', '#ff3d7f', '#8b45e8'][i % 5]};font-size:13px">#${41 - i}</div><div><div class="t" style="color:#2a1a05">${a}</div><div class="s" style="color:#7a5a20">Sector ${7 + i * 3} · delivered</div></div><div class="v u3-mono" style="color:#0a8f50">+₹20</div></div>`; }).join('')}
          </div>
        </div>`);
    },

    // ======================================================================= VENDOR — electronics shop uploads the fridge
    vUpload() {
      return scr('#eef1ff', `${sb('#fff', '2:00')}
        <div style="position:absolute;left:0;right:0;top:0;height:190px;background:linear-gradient(135deg,#2337c9,#3b5bff);border-radius:0 0 32px 32px"></div>
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px">${APP.partner('#fff', '#7fe0ff', 1)}<span class="u3-pill" style="margin-left:auto;background:rgba(255,255,255,.18);color:#fff">Verma Electronics</span></div>
          <div style="font:900 24px Inter;margin-top:12px;letter-spacing:-.03em">Naya product</div>
          <div style="font:600 13px Inter;opacity:.8">Aapka maal, aapki dukaan se</div>
        </div>
        <div style="position:absolute;left:16px;right:16px;top:150px">
          <div class="u3-card" style="padding:14px">
            <div data-k="drop" style="height:250px;border-radius:18px;background:linear-gradient(180deg,#f4f6ff,#e6eaff);display:grid;place-items:center;position:relative;overflow:hidden;box-shadow:inset 0 0 0 2px #cdd5ff">
              <div data-k="ph" style="position:absolute;inset:0;display:grid;place-items:center;color:#7f8ac9;font:800 14px Inter">+ photo</div>
              <img data-k="img" src="${G3.fridge}" style="height:230px;position:relative;filter:drop-shadow(0 14px 14px rgba(20,30,90,.3))"/>
            </div>
            <div style="margin-top:12px;font:800 12px Inter;color:#7f8ac9">Product</div>
            <div style="font:900 18px Inter;color:#141833;margin-top:2px">Double Door Fridge · 340 L</div>
            <div class="u3-row" style="margin-top:6px;gap:6px"><span class="u3-pill" style="background:#eef1ff;color:#2337c9">Electronics</span><span class="u3-pill" style="background:#e2f8ea;color:#0c8a45">In stock · 2</span></div>
            <div style="margin-top:12px;font:800 12px Inter;color:#7f8ac9">Aapka price (vendor)</div>
            <div data-k="vp" style="margin-top:4px;height:58px;border-radius:16px;box-shadow:inset 0 0 0 2px #3b5bff;display:flex;align-items:center;padding:0 14px;gap:6px"><span class="u3-mono" style="font-size:26px;color:#141833">₹</span><span data-k="vpt" class="u3-mono" style="font-size:26px;color:#141833"></span><i class="cr" style="width:3px;height:28px;background:#3b5bff;display:block;opacity:0"></i></div>
          </div>
        </div>
        <div style="position:absolute;left:16px;right:16px;bottom:22px">${btn('sub', 'Submit for listing', '#141833', '#fff', 58)}</div>`);
    },

    // ======================================================================= OWNER — admin listing editor (sets the selling price)
    oListing() {
      return scr('#ffffff', `${sb('#111', '2:03')}
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="height:40px">${ic.back('#111')}<div style="font:900 18px Inter">Listing · approve</div><span class="u3-pill" style="margin-left:auto;background:#fff1e6;color:#d95f00">ADMIN</span></div>
          <div class="u3-row" style="margin-top:10px;padding:12px;border-radius:20px;background:#f6f7fb">
            <div style="width:84px;height:96px;border-radius:14px;background:#fff;display:grid;place-items:center"><img src="${G3.fridge}" style="height:88px"/></div>
            <div><div style="font:900 15.5px Inter;color:#141833">Double Door Fridge 340 L</div><div style="font:700 12px Inter;color:#7a7f99;margin-top:2px">Verma Electronics · Station Rd</div><span class="u3-pill" style="margin-top:6px;background:#eef1ff;color:#2337c9">Electronics</span></div>
          </div>
          <div style="margin-top:16px;font:800 12px Inter;color:#7a7f99">Vendor price</div>
          <div class="u3-row" style="margin-top:4px;height:54px;border-radius:16px;background:#f6f7fb;padding:0 14px"><span class="u3-mono" style="font-size:22px;color:#7a7f99">₹20,000</span><span style="margin-left:auto">${ic.lock('#9aa0b8')}</span></div>
          <div style="margin-top:14px;font:800 12px Inter;color:#141833">Aapka selling price</div>
          <div data-k="sp" style="margin-top:4px;height:66px;border-radius:18px;box-shadow:inset 0 0 0 3px #ff7a1a;display:flex;align-items:center;padding:0 16px;gap:6px;background:#fffaf5"><span class="u3-mono" style="font-size:30px;color:#141833">₹</span><span data-k="spt" class="u3-mono" style="font-size:30px;color:#141833">20,000</span><i class="cr" style="width:3px;height:32px;background:#ff7a1a;display:block;opacity:0"></i></div>
          <div data-k="mg" class="u3-row" style="margin-top:12px;padding:14px 16px;border-radius:18px;background:#e9fbf1;box-shadow:inset 0 0 0 2px #2fd27a;opacity:.35">
            <div style="width:36px;height:36px;border-radius:11px;background:#2fd27a;display:grid;place-items:center">${d2('rupee', '#fff', 24, 4)}</div>
            <div><div style="font:900 14px Inter;color:#0a5a30">Aapka margin</div><div style="font:700 11.5px Inter;color:#3b8a5e">har order pe</div></div>
            <b data-k="mgv" class="u3-mono" style="margin-left:auto;font-size:24px;color:#0a8f50">+₹0</b>
          </div>
          <div class="u3-row" style="margin-top:12px;padding:12px 14px;border-radius:16px;background:#f6f7fb"><div style="font:800 13px Inter;color:#141833">Customer ko dikhega</div><b data-k="cust" class="u3-mono" style="margin-left:auto;font-size:16px;color:#141833">₹20,000</b></div>
          <div data-k="kb" class="u3-key" style="margin-top:12px;padding:8px;border-radius:16px;background:#d9dce6">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((k) => `<span data-k="key${k}">${k}</span>`).join('')}</div>
        </div>
        <div style="position:absolute;left:16px;right:16px;bottom:20px">${btn('pub', 'Publish listing', '#ff7a1a', '#fff', 56)}</div>`);
    },

    // ======================================================================= OWNER — payout split (navy)
    oSplit() {
      return scr('#0b1030', `${sb('#fff', '2:41')}
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px"><div style="font:900 18px Inter">Payment received</div><span class="u3-pill" style="margin-left:auto;background:#123d26;color:#3ddc84">SOLD ✓</span></div>
          <div style="margin-top:10px;border-radius:24px;padding:18px;background:linear-gradient(150deg,#1b2357,#111842);box-shadow:inset 0 0 0 1px #2a3470">
            <div class="u3-row"><img src="${G3.fridge}" style="height:70px"/><div><div style="font:900 15px Inter">Fridge · 340 L</div><div style="font:700 12px Inter;color:#8f98d6">Customer ne pay kiya</div></div></div>
            <div data-k="tot" class="u3-mono" style="font-size:52px;margin-top:10px;letter-spacing:-.05em">₹20,800</div>
          </div>
          <div style="margin-top:14px;font:800 12px Inter;color:#8f98d6;letter-spacing:.1em">AUTO SPLIT</div>
          <div data-k="v" class="u3-rowi" style="margin-top:8px;background:#141b48;box-shadow:inset 0 0 0 1px #2a3470">
            <div style="width:44px;height:44px;border-radius:13px;background:#3b5bff;display:grid;place-items:center">${d2('shop', '#fff', 26, 4)}</div>
            <div><div class="t">Vendor ko</div><div class="s">Verma Electronics · poora</div></div><b data-k="vv" class="v u3-mono" style="font-size:22px">₹20,000</b>
          </div>
          <div data-k="o" class="u3-rowi" style="margin-top:10px;background:linear-gradient(90deg,#0f3d2a,#14472f);box-shadow:inset 0 0 0 2px #2fd27a">
            <div style="width:44px;height:44px;border-radius:13px;background:#2fd27a;display:grid;place-items:center">${d2('rupee', '#05210f', 26, 4.4)}</div>
            <div><div class="t" style="color:#bff5d6">Aapko</div><div class="s" style="color:#7fd9a6">margin · ek order se</div></div><b data-k="ov" class="v u3-mono" style="font-size:26px;color:#3ddc84">₹800</b>
          </div>
          <div style="margin-top:14px;padding:14px;border-radius:18px;background:#141b48;font:700 12.5px Inter;color:#8f98d6;line-height:1.4">Na stock khareeda. Na godown. Vendor ka maal, aapka platform.</div>
        </div>`);
    },

    // ======================================================================= PHONE — incoming call
    callIn({ name = 'IronPulse Gym', sub = 'Shehar ka naya gym', col = '#ff3d7f' } = {}) {
      return scr(`radial-gradient(ellipse at 50% 30%,#5a1a3a 0%,#1a0a14 70%)`, `${sb('#fff', '5:00')}
        <div style="position:absolute;inset:0;background:url(${G3.gymad}) center/cover;opacity:.22;filter:blur(8px)"></div>
        <div style="position:relative;text-align:center;color:#fff;padding-top:70px">
          <div style="font:600 15px Inter;opacity:.75">incoming call…</div>
          <div data-k="av" style="width:120px;height:120px;border-radius:50%;margin:24px auto 0;background:${col};display:grid;place-items:center;position:relative;box-shadow:0 0 0 10px rgba(255,61,127,.18),0 0 0 22px rgba(255,61,127,.08)">${d2('bolt', '#fff', 64, 4)}</div>
          <div style="font:900 32px Inter;margin-top:22px;letter-spacing:-.04em">${name}</div>
          <div style="font:600 15px Inter;opacity:.75;margin-top:4px">${sub}</div>
        </div>
        <div style="position:absolute;left:28px;right:28px;bottom:120px;display:flex;justify-content:space-between">
          <div style="text-align:center;color:#fff;font:700 13px Inter"><div style="width:76px;height:76px;border-radius:50%;background:#ff3b30;display:grid;place-items:center;transform:rotate(135deg)">${ic.phone('#fff')}</div><div style="margin-top:8px">Decline</div></div>
          <div style="text-align:center;color:#fff;font:700 13px Inter"><div data-k="acc" style="width:76px;height:76px;border-radius:50%;background:#34c759;display:grid;place-items:center;position:relative">${ic.phone('#fff')}<i class="u3-rip"></i></div><div style="margin-top:8px">Accept</div></div>
        </div>`);
    },

    // ======================================================================= PHONE — chat thread (gym asks for a banner)
    chat() {
      return scr('#efe7dd', `${sb('#fff', '5:01')}
        <div style="position:absolute;inset:0;top:96px;${APP.wall2('#7a5a3a', 0.07, 0.7)}"></div>
        <div style="position:relative;height:96px;margin-top:-50px;padding:52px 14px 0;background:#1f2c34;color:#fff" class="u3-row">${ic.back('#fff')}<div class="u3-av" style="width:38px;height:38px;background:#ff3d7f">${d2('bolt', '#fff', 22, 4)}</div><div><div style="font:900 16px Inter">IronPulse Gym</div><div style="font:600 11.5px Inter;opacity:.7">online</div></div></div>
        <div data-k="thread" style="position:relative;padding:14px 12px">
          <div style="text-align:center;margin-bottom:12px"><span class="u3-pill" style="background:#e1f2fb;color:#4a6a7a">AAJ</span></div>
          <div data-k="m0" class="u3-bub" style="background:#fff;color:#111;border-top-left-radius:4px;margin-bottom:8px">Namaste! 🙏 Humne shehar mein naya gym khola hai</div>
          <div data-k="m1" class="u3-bub" style="background:#fff;color:#111;border-top-left-radius:4px;margin-bottom:8px;font-weight:800;font-size:17px">Aapke app pe hamara banner lagaoge? 💪</div>
          <div data-k="m2" class="u3-bub" style="background:#fff;color:#111;border-top-left-radius:4px;margin-bottom:12px;padding:6px"><div style="width:250px;height:130px;border-radius:12px;background:url(${G3.gymad}) center/cover"></div><div style="padding:6px 6px 2px;font:700 13px Inter">banner.jpg</div></div>
          <div data-k="m3" class="u3-bub" style="background:#d9fdd3;color:#111;border-top-right-radius:4px;margin-left:auto;margin-bottom:8px;font-weight:800">Bilkul! Home screen pe, poore mahine 👍</div>
        </div>
        <div style="position:absolute;left:8px;right:8px;bottom:18px;display:flex;gap:8px;align-items:center"><div style="flex:1;height:46px;border-radius:23px;background:#fff;padding:0 16px;display:flex;align-items:center;font:600 15px Inter;color:#888">Message</div><div style="width:46px;height:46px;border-radius:50%;background:#00a884;display:grid;place-items:center">${ic.send('#fff')}</div></div>`);
    },

    // ======================================================================= CUSTOMER — home with the banner carousel
    cHomeAd() {
      const tiles = [['sh-kirana', 'Kirana', '#ff7a1a'], ['sh-medical', 'Dawai', '#12a26a'], ['sh-electronics', 'Electronics', '#3b5bff'], ['sh-gym', 'Fitness', '#ff3d7f']];
      return scr('#fff6ea', `${sb('#2a1405', '5:06')}
        <div style="position:absolute;inset:0;${APP.wall2('#ff7a1a', 0.05, 0.8)}"></div>
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="justify-content:space-between">${um('#2a1405', '#ff7a1a', 1)}<div style="width:40px;height:40px;border-radius:13px;background:#2a1405;display:grid;place-items:center">${d2('bell', '#fff', 24, 3.4)}</div></div>
          <div class="u3-row" style="margin-top:12px;height:48px;border-radius:16px;background:#fff;box-shadow:0 5px 14px rgba(60,30,0,.08);padding:0 14px;font:700 14px Inter;color:#a08a76">${ic.search('#ff7a1a')}<span>Search karo…</span></div>
          <div data-k="car" style="margin-top:14px;height:200px;border-radius:24px;position:relative;overflow:hidden;background:#ffe3c4">
            <div data-k="ad0" style="position:absolute;inset:0;background:linear-gradient(120deg,#ff7a1a,#ffb347);padding:18px;color:#fff"><div style="font:800 12px Inter;letter-spacing:.1em">SHAAM KI SABZI</div><div style="font:900 28px Inter;line-height:1;margin-top:6px">Fresh sabzi<br/>10 min mein</div><img src="${G3.bag}" style="position:absolute;right:6px;bottom:-6px;width:150px"/></div>
            <div data-k="ad1" style="position:absolute;inset:0;background:#120610 url(${G3.gymad}) right center/cover;padding:18px;color:#fff">
              <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,6,16,.95) 30%,rgba(18,6,16,0) 75%)"></div>
              <div style="position:relative"><span class="u3-pill" style="background:#ff3d7f;color:#fff">SPONSORED</span><div style="font:900 30px Inter;line-height:.98;margin-top:10px;letter-spacing:-.04em">IRON<br/><span style="color:#ff3d7f">PULSE</span> GYM</div><div style="font:800 13px Inter;margin-top:8px;opacity:.9">Naya gym · aapke shehar mein</div><div style="margin-top:10px;display:inline-block;padding:7px 14px;border-radius:12px;background:#fff;color:#120610;font:900 13px Inter">Join now →</div></div>
            </div>
            <div style="position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:6px;z-index:3"><i data-k="d0" style="width:18px;height:6px;border-radius:3px;background:#fff;display:block"></i><i data-k="d1" style="width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.55);display:block"></i><i style="width:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.55);display:block"></i></div>
          </div>
          <div style="margin-top:16px;font:900 16px Inter;color:#2a1405">Shehar ki dukaanein</div>
          <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px">${tiles.map(([k, n, c]) => `<div style="height:116px;border-radius:20px;background:${c};position:relative;overflow:hidden;padding:12px;color:#fff;font:900 16px Inter">${n}<img src="${G3[k]}" style="position:absolute;right:-10px;bottom:-12px;width:120px"/></div>`).join('')}</div>
        </div>`);
    },

    // ======================================================================= OWNER — banner manager (the invoice lands)
    oBanner() {
      return scr('#fff0f6', `${sb('#3a0a20', '5:09')}
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" style="height:40px">${ic.back('#3a0a20')}<div style="font:900 18px Inter;color:#3a0a20">Banner ads</div><span class="u3-pill" style="margin-left:auto;background:#ff3d7f;color:#fff">1 slot booked</span></div>
          <div style="margin-top:10px;height:170px;border-radius:22px;background:#120610 url(${G3.gymad}) right center/cover;position:relative;overflow:hidden"><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,6,16,.9) 35%,transparent)"></div><div style="position:relative;padding:16px;color:#fff;font:900 24px Inter;line-height:1">IRON<br/><span style="color:#ff3d7f">PULSE</span> GYM</div><span class="u3-pill" style="position:absolute;right:12px;top:12px;background:#2fd27a;color:#05210f">● LIVE</span></div>
          <div class="u3-card" style="margin-top:14px;padding:16px">
            <div class="u3-row"><div style="font:800 12px Inter;color:#9a5a78;letter-spacing:.08em">INVOICE #B-001</div><div data-k="paid" style="margin-left:auto;padding:6px 12px;border-radius:10px;border:3px solid #0a8f50;color:#0a8f50;font:900 16px Inter;transform:rotate(-8deg);opacity:0">PAID</div></div>
            ${[['Placement', 'Home screen · top'], ['Duration', 'Poora mahina'], ['Billing', 'Monthly · auto-renew']].map(([a, b], i) => `<div class="u3-row" data-k="iv${i}" style="padding:10px 0;border-bottom:1px dashed #f0d6e2"><span style="font:800 13px Inter;color:#9a5a78">${a}</span><b style="margin-left:auto;font:900 14px Inter;color:#3a0a20">${b}</b></div>`).join('')}
          </div>
          <div data-k="cal" style="margin-top:14px;border-radius:20px;background:#fff;padding:12px;box-shadow:0 6px 16px rgba(120,20,60,.08)">
            <div style="font:900 13px Inter;color:#3a0a20;margin-bottom:8px">Is mahine banner live</div>
            <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px">${Array.from({ length: 30 }, (_, i) => `<i data-k="day${i}" style="height:26px;border-radius:7px;background:#f6e3ec;display:grid;place-items:center;font:800 10px Inter;color:#9a5a78;font-style:normal">${i + 1}</i>`).join('')}</div>
          </div>
        </div>`);
    },

    // ======================================================================= OWNER — vendor requests at dusk (violet)
    oRequests() {
      const R = [['sh-hardware', 'Gupta Hardware', 'Pipes, tools, paint', '#8a93a6'], ['sh-saree', 'Laxmi Saree Centre', 'Saree, suit, dupatta', '#ff3d4f'], ['sh-stationery', 'Vidya Stationery', 'Copy, pen, books', '#14b8a6']];
      return scr('linear-gradient(180deg,#2a1670 0%,#160b3e 60%)', `${sb('#fff', '7:00')}
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px"><div style="font:900 18px Inter">Vendor requests</div><span data-k="nb" class="u3-pill" style="margin-left:auto;background:#ffc94a;color:#2a1600">3 nayi</span></div>
          <div style="font:600 13px Inter;color:#b9a8ff;margin-top:2px">Dukaanein judna chahti hain</div>
          <div data-k="list" style="margin-top:14px">
            ${R.map(([k, n, s, c], i) => `<div data-k="q${i}" style="border-radius:22px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);padding:12px;margin-bottom:12px;position:relative;overflow:hidden">
              <div class="u3-row"><div style="width:62px;height:62px;border-radius:16px;background:rgba(255,255,255,.1);display:grid;place-items:center;overflow:hidden;flex:none"><img src="${G3[k]}" style="width:78px"/></div><div style="min-width:0"><div style="font:900 16px Inter;white-space:nowrap">${n}</div><div style="font:700 12px Inter;color:#b9a8ff;white-space:nowrap">${s}</div></div></div>
              <div class="u3-row" style="margin-top:10px"><span class="u3-pill" data-k="fee${i}" style="background:rgba(255,201,74,.16);color:#ffc94a">Listing fee · monthly</span><div class="u3-btn" data-k="ap${i}" style="margin-left:auto;height:40px;padding:0 16px;border-radius:13px;background:${c};color:#fff;font-size:14px"><span data-k="ap${i}l">Approve</span><i class="u3-rip"></i></div></div>
            </div>`).join('')}
          </div>
          <div style="margin-top:4px;border-radius:18px;padding:14px;background:rgba(255,255,255,.06)" class="u3-row"><div style="font:800 13px Inter;color:#b9a8ff">Active vendors</div><b data-k="av" class="u3-mono" style="margin-left:auto;font-size:24px">24</b></div>
        </div>`);
    },

    // ======================================================================= CUSTOMER — 11 PM dark mode order (medicine)
    cNight() {
      return scr('#0b0d16', `${sb('#fff', '11:02')}
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px">${ic.back('#fff')}<div style="font:900 17px Inter">Raat ki dawai</div><span class="u3-pill" style="margin-left:auto;background:#1c2340;color:#9fb0ff">${ic.moon('#9fb0ff')} Night</span></div>
          <div class="u3-row" style="margin-top:8px;height:48px;border-radius:16px;background:#161a2a;padding:0 14px;font:700 15px Inter;color:#fff">${ic.search('#9fb0ff')}<span data-k="q"></span><i data-k="cr" style="width:2px;height:22px;background:#9fb0ff;display:block;opacity:0"></i></div>
          <div class="u3-row" style="margin-top:12px;padding:12px;border-radius:20px;background:linear-gradient(90deg,#0e2a1d,#10261c);box-shadow:inset 0 0 0 1px #1f4a33">
            <div style="width:58px;height:58px;border-radius:15px;background:#0b1a12;display:grid;place-items:center;overflow:hidden"><img src="${G3['sh-med24']}" style="width:72px"/></div>
            <div><div style="font:900 15px Inter">City Care 24x7</div><div style="font:700 12px Inter;color:#7fd9a6">800 m · khula hai</div></div><span class="u3-pill" style="margin-left:auto;background:#2fd27a;color:#05210f">24x7</span>
          </div>
          <div data-k="prod" class="u3-row" style="margin-top:12px;padding:12px;border-radius:20px;background:#161a2a">
            <div style="width:84px;height:84px;border-radius:16px;background:#1f2438;display:grid;place-items:center"><img src="${G3.syrup}" style="max-width:76px;max-height:76px"/></div>
            <div><div style="font:900 15px Inter">Cough syrup + tablets</div><div style="font:700 12px Inter;color:#8a90b0">bazaar rate</div><div class="u3-mono" style="font-size:18px;margin-top:4px">₹118</div></div>
            <div class="u3-btn" data-k="add" style="margin-left:auto;height:38px;padding:0 14px;border-radius:12px;background:#9fb0ff;color:#0b0d16;font-size:13px"><span data-k="addl">ADD</span><i class="u3-rip"></i></div>
          </div>
          <div style="margin-top:14px;border-radius:20px;background:#161a2a;padding:4px 14px">
            <div class="u3-row" style="padding:11px 0;border-bottom:1px dashed #2a3048"><span style="font:800 13.5px Inter;color:#8a90b0">Item total</span><b class="u3-mono" style="margin-left:auto;font-size:15px">₹118</b></div>
            <div class="u3-row" style="padding:11px 0;border-bottom:1px dashed #2a3048"><span style="font:800 13.5px Inter;color:#8a90b0">Delivery charge</span><b class="u3-mono" style="margin-left:auto;font-size:15px">₹20</b></div>
            <div class="u3-row" data-k="lnf" style="padding:11px 10px;margin:4px -10px;border-radius:14px;position:relative"><div data-k="lnfbg" style="position:absolute;inset:0;border-radius:14px;background:#231b45;box-shadow:inset 0 0 0 2px #9f7bff;opacity:0"></div><span style="position:relative">${ic.moon('#c9b4ff')}</span><span style="position:relative;font:900 14px Inter;color:#e6dcff">Late night fee</span><b data-k="lnfv" class="u3-mono" style="position:relative;margin-left:auto;font-size:17px;color:#c9b4ff">₹30</b></div>
          </div>
          <div style="margin-top:10px;font:700 12px Inter;color:#6a7090;text-align:center">Raat 11 baje bhi, 15 min mein ghar pe</div>
        </div>
        <div style="position:absolute;left:16px;right:16px;bottom:22px">${btn('pay', 'Order now', '#9fb0ff', '#0b0d16', 56)}</div>`);
    },

    // ======================================================================= OWNER — earnings dashboard (navy glass, five streams)
    oEarn() {
      const S = [['scooter', 'Delivery charge', '₹20 × har order', '#ff7a1a'], ['rupee', 'Margin / commission', 'bade products pe', '#2fd27a'], ['star', 'Banner ads', 'monthly', '#ff3d7f'], ['shop', 'Listing fee', 'har dukaan · monthly', '#ffc94a'], ['moon', 'Late night fee', 'raat ke orders', '#9f7bff']];
      return scr('linear-gradient(180deg,#0d1236 0%,#070a1f 70%)', `${sb('#fff', '11:59')}
        <div style="position:relative;padding:4px 18px;color:#fff">
          <div class="u3-row" style="height:40px"><div style="font:900 18px Inter">Kamaai</div><span class="u3-pill" style="margin-left:auto;background:rgba(255,255,255,.1);color:#c9cdf0">Aaj · 7 AM – 11 PM</span></div>
          <div style="margin-top:10px;border-radius:24px;padding:16px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);position:relative;overflow:hidden">
            <div style="font:800 12px Inter;color:#9aa0d0;letter-spacing:.1em">KAMAAI KE RAASTE</div>
            <div class="u3-row" style="align-items:flex-end"><b data-k="n" class="u3-mono" style="font-size:62px;line-height:1">0</b><span style="font:800 16px Inter;color:#9aa0d0;margin-bottom:8px">/ 5 active</span></div>
            <svg data-k="chart" width="330" height="90" viewBox="0 0 330 90" style="margin-top:6px;display:block"><defs><linearGradient id="u3g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fd27a" stop-opacity=".5"/><stop offset="1" stop-color="#2fd27a" stop-opacity="0"/></linearGradient></defs><path data-k="area" d="M0 84 C40 80 60 70 90 66 S150 50 180 44 S240 30 270 20 S310 10 330 6 L330 90 L0 90 Z" fill="url(#u3g)"/><path data-k="line" d="M0 84 C40 80 60 70 90 66 S150 50 180 44 S240 30 270 20 S310 10 330 6" stroke="#2fd27a" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>
          </div>
          <div data-k="rows" style="margin-top:12px">${S.map(([g, a, b, c], i) => `<div class="u3-rowi" data-k="e${i}" style="background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);margin-bottom:8px"><div style="width:40px;height:40px;border-radius:12px;background:${c};display:grid;place-items:center;flex:none">${d2(g, '#0b0d1e', 24, 4)}</div><div><div class="t">${a}</div><div class="s">${b}</div></div><span class="v" data-k="ev${i}" style="font-size:13px;padding:5px 10px;border-radius:10px;background:rgba(255,255,255,.08);color:#9aa0d0">—</span></div>`).join('')}</div>
          <div style="margin-top:4px;border-radius:16px;padding:12px 14px;background:rgba(47,210,122,.1);font:800 13px Inter;color:#7ff0b0" class="u3-row">${d2('lock', '#7ff0b0', 20, 4)}<span>Stock: ₹0 · Godown: koi nahi</span></div>
        </div>`);
    },

    // ======================================================================= OWNER — white-label: the same app in the owner's brand
    oTheme({ name = 'UltimateMart', a = '#ff7a1a', b = '#3b5bff', bg = '#fff6ea', ink = '#2a1405', glyph = 'shop', tag = 'Poora shehar, 10 min mein' } = {}) {
      const [n1, n2] = name.includes(' ') ? name.split(' ') : [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))];
      return scr(bg, `${sb(ink, '9:00')}
        <div style="position:absolute;inset:0;${APP.wall2(a, 0.06, 0.8)}"></div>
        <div style="position:relative;padding:4px 18px">
          <div class="u3-row" data-k="brand" style="gap:9px"><div style="width:40px;height:40px;border-radius:13px;background:${a};display:grid;place-items:center">${d2(glyph, '#fff', 26, 4)}</div><div style="font:900 23px Inter;color:${ink};letter-spacing:-.04em;white-space:nowrap">${n1}<span style="color:${a}">${n2}</span></div></div>
          <div class="u3-row" style="margin-top:12px;height:48px;border-radius:16px;background:#fff;box-shadow:0 5px 14px rgba(0,0,0,.06);padding:0 14px;font:700 14px Inter;color:#a09a96">${ic.search(a)}<span>Search karo…</span></div>
          <div style="margin-top:14px;height:170px;border-radius:24px;background:linear-gradient(120deg,${a},${b});padding:18px;color:#fff;position:relative;overflow:hidden">
            <div style="position:absolute;inset:0;${APP.wall2('#fff', 0.13, 0.7)}"></div>
            <div style="position:relative;font:800 12px Inter;letter-spacing:.12em;opacity:.9">${name.toUpperCase()}</div>
            <div style="position:relative;font:900 27px Inter;line-height:1.02;margin-top:6px;letter-spacing:-.04em;max-width:220px">${tag}</div>
            <img src="${G3.bag}" style="position:absolute;right:-6px;bottom:-10px;width:150px"/>
          </div>
          <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:9px">${[['milk', '₹32'], ['bread', '₹45'], ['eggs', '₹60']].map(([k, p]) => `<div class="u3-pc"><div class="im" style="background:${bg}"><img src="${G3[k]}"/></div><div class="pr">${p}</div><div style="height:32px"></div><div class="u3-add" style="background:${a};color:#fff">ADD</div></div>`).join('')}</div>
          <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:9px">${[['sh-kirana', 'Kirana'], ['sh-electronics', 'Electronics']].map(([k, nm], i) => `<div style="height:104px;border-radius:20px;background:${i ? b : a};position:relative;overflow:hidden;padding:12px;color:#fff;font:900 15px Inter">${nm}<img src="${G3[k]}" style="position:absolute;right:-10px;bottom:-12px;width:112px"/></div>`).join('')}</div>
        </div>
        <div class="u2-nav" style="background:${ink}">${['shop', 'heart', 'star', 'bell'].map((k, i) => `<i style="background:${i === 0 ? a : 'transparent'}">${d2(k, '#fff', 24, 3.4)}</i>`).join('')}</div>`);
    },
  });

  // tap helper (seek-safe): press-in + ripple + release
  APP.tap3 = (tl, btnEl, t, { scale = 0.92 } = {}) => {
    if (!btnEl) return;
    const rip = btnEl.querySelector('.u3-rip, .u2-rip');
    tl.fromTo(btnEl, { scale: 1 }, { scale, duration: 0.08, ease: 'power2.in', immediateRender: false }, t);
    tl.to(btnEl, { scale: 1, duration: 0.3, ease: 'back.out(3)' }, t + 0.08);
    if (rip) tl.fromTo(rip, { scale: 0, opacity: 0.9 }, { scale: 30, opacity: 0, duration: 0.55, ease: 'power2.out', immediateRender: false }, t + 0.04);
  };
})();
