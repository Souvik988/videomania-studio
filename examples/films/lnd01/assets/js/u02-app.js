// u02 — UltimateMart "Ek app ke andar, poora shehar" screen library. Loads after r01-app.js + u01-app.js, extends window.APP.
// A NEW design language for this film (not u01's): every screen is a real 390x844 layout (1600x900 for the owner wall),
// each with its own colour system, real Codex packshots/shopfronts and Codex doodle stickers + hand-drawn svg doodles.
//   CUSTOMER (cobalt + cream, "UltimateMart")       APP.uHome()  APP.uKirana()  APP.uRadar()  APP.uBoot()
//   VENDOR   ("Dukaan Partner", ledger green / indigo / pink) APP.vHome(o)  APP.vList(o)  APP.vOrder(o)  APP.vWon(o)  APP.vLost(o)  APP.vEarn(o)
//   RIDER    (turmeric + ink)                        APP.rOtp()
//   OWNER    (1600x900 night console)               APP.oWall()
//   SOCIAL   (reel profile + comment sheet)         APP.sProfile()  APP.sComments()
//   helpers  APP.P(k) packshot   APP.SH(k) shopfront   APP.ST(k) doodle sticker   APP.d2(name,col,size) inline doodle
(function () {
  const G = 'assets/gen/';
  const P = { milk: G + 'milk.png', bread: G + 'bread.png', meds: G + 'meds.png', charger: G + 'charger.png', cake: G + 'cake.png', bag: G + 'bag.png', coin: G + 'coin.png', notes: G + 'notes.png', cartons: G + 'cartons.png', padlock: G + 'padlock.png', sourmilk: G + 'sourmilk.png', mould: G + 'mouldbread.png' };
  const SH = { kirana: G + 'sh-kirana.png', medical: G + 'sh-medical.png', mobile: G + 'sh-mobile.png', bakery: G + 'sh-bakery.png', mithai: G + 'sh-mithai.png', fashion: G + 'sh-fashion.png' };
  const ST = { scooter: G + 'dd-scooter.png', shop: G + 'dd-shop.png', phone: G + 'dd-phone.png', pin: G + 'dd-pin.png', hug: G + 'dd-hug.png', coin: G + 'dd-coin.png' };
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (col = '#111', time = '11:02') => `<div class="ap-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i>&nbsp;<span class="ap-bat"></span></b></div>`;
  // hand-drawn doodles (wobbly line art) reused from u01 + new ones for this film
  const D2 = {
    pill: '<path d="M14 40 L40 14 Q48 6 54 14 Q60 22 52 28 L26 54 Q18 60 10 52 Q4 46 14 40 Z M27 27 L41 41"/>',
    plug: '<path d="M22 6 L22 18 M38 6 L38 18 M14 18 L46 18 L46 30 Q46 42 30 42 Q14 42 14 30 Z M30 42 L30 56"/>',
    cake: '<path d="M8 54 L52 54 L52 34 L8 34 Z M12 34 L12 24 L48 24 L48 34 M20 24 L20 14 M30 24 L30 12 M40 24 L40 14 M20 10 Q22 6 20 4 M30 8 Q32 4 30 2 M40 10 Q42 6 40 4 M8 42 Q18 48 30 42 Q42 36 52 42"/>',
    bolt: '<path d="M34 4 L12 34 L28 34 L24 56 L48 24 L32 24 Z"/>',
    chart: '<path d="M6 54 L54 54 M12 46 L12 34 M24 46 L24 22 M36 46 L36 28 M48 46 L48 10"/>',
    check: '<path d="M8 32 L24 48 L54 12"/>',
    clock: '<path d="M30 4 a26 26 0 1 0 0.1 0 M30 14 L30 30 L42 38"/>',
    lock: '<path d="M14 28 L46 28 L46 54 L14 54 Z M20 28 L20 18 Q20 6 30 6 Q40 6 40 18 L40 28 M30 38 L30 46"/>',
    wave: '<path d="M4 30 Q14 18 24 30 T44 30 T64 30"/>',
    moon: '<path d="M40 8 Q18 12 18 32 Q18 52 42 54 Q24 58 12 46 Q2 32 10 18 Q20 4 40 8 Z"/>',
    city: '<path d="M4 54 L56 54 M8 54 L8 30 L18 30 L18 54 M18 54 L18 16 L30 16 L30 54 M30 54 L30 26 L40 26 L40 54 M40 54 L40 8 L52 8 L52 54 M22 22 L26 22 M22 30 L26 30 M44 14 L48 14 M44 22 L48 22"/>',
    heart: '<path d="M30 52 Q4 34 8 18 Q12 6 24 10 Q28 12 30 18 Q32 12 36 10 Q48 6 52 18 Q56 34 30 52 Z"/>',
    star: '<path d="M30 4 L37 22 L56 23 L41 35 L46 54 L30 43 L14 54 L19 35 L4 23 L23 22 Z"/>',
    spark: '<path d="M30 4 L30 22 M30 38 L30 56 M4 30 L22 30 M38 30 L56 30 M12 12 L22 22 M38 38 L48 48 M48 12 L38 22 M22 38 L12 48"/>',
    arrow: '<path d="M6 46 Q20 10 50 14 M40 6 L52 14 L42 24"/>',
    rupee: '<path d="M14 8 L46 8 M14 20 L46 20 M14 8 Q36 8 36 20 Q36 32 16 32 L44 56"/>',
    swirl: '<path d="M10 40 Q4 20 22 14 Q42 8 46 26 Q48 40 34 40 Q24 40 26 30 Q28 24 34 26"/>',
    scooter: '<path d="M8 46 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M40 46 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M16 46 L26 30 L40 30 L48 46 M26 30 L22 18 L30 18 M40 30 L42 20 L50 20 L50 30 L40 30"/>',
    bell: '<path d="M30 6 L30 12 M14 44 Q14 16 30 14 Q46 16 46 44 Z M8 44 L52 44 M26 50 Q30 56 34 50"/>',
    pin: '<path d="M30 56 Q8 32 10 20 Q12 4 30 4 Q48 4 50 20 Q52 32 30 56 Z M30 14 a6 6 0 1 0 0.1 0"/>',
    shop: '<path d="M6 22 L10 8 L50 8 L54 22 Q54 28 47 28 Q41 28 40 22 Q39 28 30 28 Q21 28 20 22 Q19 28 13 28 Q6 28 6 22 Z M10 28 L10 54 L50 54 L50 28 M22 54 L22 38 L38 38 L38 54"/>',
    milk: '<path d="M8 10 L32 10 L36 18 L36 50 Q36 54 32 54 L8 54 Q4 54 4 50 L4 18 Z M4 18 L36 18 M12 30 Q20 24 28 32"/>',
  };
  const d2 = (name, color = '#111', size = 40, sw = 3.2) => `<svg width="${size}" height="${size}" viewBox="0 0 60 60" style="overflow:visible;flex:none"><g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${D2[name] || ''}</g></svg>`;
  const wall = (color, op = 0.08, s = 1, keys = ['pill', 'cake', 'plug', 'star', 'milk', 'swirl', 'heart', 'scooter', 'spark', 'shop', 'rupee', 'moon']) => {
    const pos = [[10, 14, -12], [96, 6, 18], [182, 22, -6], [28, 102, 14], [118, 92, -20], [200, 110, 8], [8, 190, 4], [94, 178, -10], [178, 196, 22], [52, 56, 0], [146, 146, 0], [230, 60, -8]];
    const g = pos.map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r} 20 20) scale(${i > 8 ? 0.45 : 0.62})">${D2[keys[i % keys.length]]}</g>`).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260' viewBox='0 0 260 260'><g fill='none' stroke='${color}' stroke-opacity='${op}' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'>${g}</g></svg>`;
    return `background-image:url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}");background-size:${260 * s}px ${260 * s}px`;
  };
  const mark = (w, color = '#ff7a1a') => `<svg width="${w}" height="14" viewBox="0 0 ${w} 14" style="position:absolute;left:0;bottom:-9px;overflow:visible"><path d="M2 9 Q${w * 0.25} 2 ${w * 0.5} 8 T${w - 2} 6" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  const um = (c = '#fff', acc = '#ff7a1a', s = 1) => `<span style="display:inline-flex;align-items:center;gap:${7 * s}px;font:900 ${20 * s}px Inter,sans-serif;color:${c};letter-spacing:-.03em;white-space:nowrap"><svg width="${30 * s}" height="${30 * s}" viewBox="0 0 60 60"><rect x="4" y="18" width="52" height="38" rx="10" fill="${acc}"/><path d="M4 22 L10 6 L50 6 L56 22 Q56 28 48 28 Q42 28 40 22 Q38 28 30 28 Q22 28 20 22 Q18 28 12 28 Q4 28 4 22 Z" fill="#fff" stroke="#1b1033" stroke-width="3"/><path d="M12 6 L10 22 M22 6 L21 22 M30 6 L30 22 M38 6 L39 22 M48 6 L50 22" stroke="${acc}" stroke-width="4"/><path d="M18 40 Q30 50 42 40" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>Ultimate<span style="color:${acc}">Mart</span></span>`;
  const partner = (c = '#fff', acc = '#3ddc84', s = 1) => `<span style="display:inline-flex;align-items:center;gap:${6 * s}px;font:900 ${18 * s}px Inter,sans-serif;color:${c};letter-spacing:-.02em;white-space:nowrap"><span style="width:${28 * s}px;height:${28 * s}px;border-radius:${9 * s}px;background:${acc};display:grid;place-items:center">${d2('shop', '#0b1a12', 20 * s, 4)}</span>Dukaan<b style="color:${acc};font-weight:900">Partner</b></span>`;

  const css = `
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-700-latin.woff2') format('woff2');font-weight:700}
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-400-latin.woff2') format('woff2');font-weight:400}
  @font-face{font-family:'Instrument Serif';src:url('assets/fonts/InstrumentSerif-Italic.ttf');font-style:italic}
  @font-face{font-family:'JB Mono';src:url('assets/fonts/JetBrainsMono-Bold.ttf');font-weight:700}
  .u2{font-family:Inter,sans-serif;letter-spacing:-.02em}
  .u2 *{box-sizing:border-box}
  .u2-cav{font-family:'Caveat',cursive;font-weight:700;letter-spacing:0}
  .u2-mono{font-family:'JB Mono','JetBrains Mono',ui-monospace,monospace;letter-spacing:-.02em}
  .u2-pill{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;border-radius:999px;font:800 13px Inter,sans-serif;padding:6px 12px}
  .u2-card{border-radius:22px;background:#fff;box-shadow:0 8px 22px rgba(20,24,60,.12)}
  .u2-btn{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:18px;font:900 18px Inter,sans-serif;white-space:nowrap;position:relative;overflow:hidden}
  .u2-rip{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:rgba(255,255,255,.55);transform:scale(0);opacity:0;pointer-events:none}
  .u2-mod{position:relative;border-radius:20px;overflow:hidden;height:118px;padding:10px 12px;color:#fff;font:900 16px Inter,sans-serif}
  .u2-mod img{position:absolute;right:-14px;bottom:-12px;width:118px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))}
  .u2-mod small{display:block;font:700 11px Inter,sans-serif;opacity:.85;margin-top:2px}
  .u2-row{display:flex;align-items:center;gap:12px}
  .u2-shoprow{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:18px;background:#fff;box-shadow:0 4px 14px rgba(20,24,60,.08);margin-bottom:9px;position:relative;overflow:hidden}
  .u2-shoprow .th{width:54px;height:54px;border-radius:14px;background:#f3eee6;display:grid;place-items:center;overflow:hidden;flex:none}
  .u2-shoprow .th img{width:64px}
  .u2-shoprow .nm{font:900 15px Inter,sans-serif;color:#141833;white-space:nowrap}
  .u2-shoprow .sub{font:700 11.5px Inter,sans-serif;color:#7a7f99;margin-top:2px;white-space:nowrap}
  .u2-shoprow .st{margin-left:auto;font:900 12px Inter,sans-serif;padding:5px 10px;border-radius:10px;white-space:nowrap}
  .u2-pc{position:relative;border-radius:22px;background:#fff;padding:10px;box-shadow:0 6px 18px rgba(20,24,60,.1);overflow:hidden}
  .u2-pc .im{height:116px;border-radius:16px;display:grid;place-items:center}
  .u2-pc .im img{max-height:108px;max-width:130px;filter:drop-shadow(0 8px 10px rgba(0,0,0,.18))}
  .u2-pc .nm{font:900 15px Inter,sans-serif;margin-top:8px;color:#141833;white-space:nowrap}
  .u2-pc .sub{font:700 11px Inter,sans-serif;color:#8a8fa8}
  .u2-pc .pr{font:900 17px Inter,sans-serif;color:#141833;margin-top:4px}
  .u2-add{position:absolute;right:10px;bottom:10px;height:36px;min-width:64px;border-radius:12px;background:#3b5bff;color:#fff;font:900 14px Inter,sans-serif;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 10px;white-space:nowrap}
  .u2-nav{position:absolute;left:14px;right:14px;bottom:16px;height:66px;border-radius:24px;display:flex;justify-content:space-around;align-items:center}
  .u2-nav i{display:grid;place-items:center;width:46px;height:46px;border-radius:15px}
  .u2-key{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .u2-key span{height:58px;border-radius:14px;background:#fff;display:grid;place-items:center;font:800 26px Inter,sans-serif;color:#141414;box-shadow:0 2px 0 rgba(0,0,0,.12)}
  .u2-otp{display:flex;gap:10px;justify-content:center}
  .u2-otp b{width:62px;height:74px;border-radius:16px;border:3px solid #141414;display:grid;place-items:center;font:900 38px 'JB Mono',monospace;background:#fff;color:#141414;position:relative}
  .u2-bar{position:absolute;bottom:0;width:30px;border-radius:9px 9px 4px 4px}
  .u2-tile{border-radius:18px;padding:14px 16px;position:relative;overflow:hidden}
  `;
  const style = () => { if (document.getElementById('u2-css')) return; const s = document.createElement('style'); s.id = 'u2-css'; s.textContent = css; document.head.appendChild(s); };
  const scr = (bg, inner, extra = '') => { style(); return el(`<div class="ap-s u2" style="background:${bg};${extra}">${inner}</div>`); };

  Object.assign(window.APP, {
    P: (k) => P[k], SH: (k) => SH[k], ST: (k) => ST[k], d2, wall2: wall, um2: um, partner, mark2: mark,

    // ---------------------------------------------------------------- CUSTOMER — boot splash (the app "builds itself")
    uBoot() {
      return scr('#3b5bff', `${sb('#fff', '11:00')}
        <div style="position:absolute;inset:0;${wall('#ffffff', 0.12, 0.9)}"></div>
        <div data-k="logo" style="position:absolute;left:0;right:0;top:300px;display:flex;justify-content:center">${um('#fff', '#ff7a1a', 1.7)}</div>
        <div data-k="tag" class="u2-cav" style="position:absolute;left:0;right:0;top:372px;text-align:center;color:#ffe9c9;font-size:34px">poora shehar, ek app mein</div>
        <div data-k="ring" style="position:absolute;left:155px;top:470px;width:80px;height:80px;border-radius:50%;border:7px solid rgba(255,255,255,.25);border-top-color:#ff7a1a"></div>
        <img data-k="dd" src="${ST.phone}" style="position:absolute;left:20px;bottom:60px;width:150px;transform:rotate(-10deg)"/>
        <img data-k="dd2" src="${ST.scooter}" style="position:absolute;right:16px;bottom:90px;width:170px;transform:rotate(8deg)"/>`);
    },

    // ---------------------------------------------------------------- CUSTOMER — home: every shop of the city in one app
    uHome() {
      const mods = [['kirana', 'Kirana', '1,240 dukaan', '#ff7a1a'], ['medical', 'Dawai', '318 medical', '#12a26a'], ['mobile', 'Mobile', '204 dukaan', '#3b5bff'], ['bakery', 'Bakery', '156 bakery', '#ff4f8b'], ['mithai', 'Mithai', '97 halwai', '#f2b400'], ['fashion', 'Fashion', '410 boutique', '#8b45e8']];
      return scr('#f6f1e8', `${sb('#141833')}
        <div style="position:absolute;inset:0;${wall('#3b5bff', 0.07, 0.8)}"></div>
        <div style="position:relative;padding:6px 18px 0">
          <div class="u2-row" style="justify-content:space-between">
            <div><div style="font:800 12px Inter;color:#7a7f99;letter-spacing:.06em">DELIVER TO ▾</div><div style="font:900 19px Inter;color:#141833;white-space:nowrap">Ghar · Sector 14</div></div>
            <div style="width:44px;height:44px;border-radius:15px;background:#141833;display:grid;place-items:center">${d2('bell', '#fff', 26, 3.4)}</div>
          </div>
          <div data-k="search" style="margin-top:12px;height:52px;border-radius:18px;background:#fff;box-shadow:0 6px 18px rgba(20,24,60,.1);display:flex;align-items:center;gap:10px;padding:0 14px;font:700 15px Inter;color:#9aa0b8;white-space:nowrap;overflow:hidden">
            <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" stroke="#3b5bff" stroke-width="3" fill="none"/><path d="M15 15 L21 21" stroke="#3b5bff" stroke-width="3" stroke-linecap="round"/></svg><span data-k="q">Doodh, dawai, charger, cake…</span></div>
          <div data-k="hero" style="margin-top:14px;height:150px;border-radius:24px;background:linear-gradient(120deg,#3b5bff,#6a3bff);position:relative;overflow:hidden;padding:16px 18px;color:#fff">
            <div style="position:absolute;inset:0;${wall('#fff', 0.12, 0.7)}"></div>
            <div style="position:relative;font:900 26px Inter;line-height:1.02;letter-spacing:-.04em">Poora shehar<br/><span style="color:#ffcf33">10 min</span> mein</div>
            <div class="u2-cav" style="position:relative;font-size:22px;color:#ffe9c9;margin-top:6px">har dukaan · har saamaan</div>
            <img src="${ST.hug}" style="position:absolute;right:-6px;bottom:-14px;width:150px"/>
          </div>
          <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:baseline"><b style="font:900 18px Inter;color:#141833;position:relative">Har dukaan, ek jagah${mark(170, '#ff7a1a')}</b><span style="font:800 12px Inter;color:#3b5bff">sab dekho →</span></div>
          <div data-k="mods" style="margin-top:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:9px">
            ${mods.map(([k, n, c, col]) => `<div class="u2-mod" data-k="m-${k}" style="background:${col}"><div style="position:relative;z-index:2">${n}<small>${c}</small></div><img src="${SH[k]}"/></div>`).join('')}
          </div>
          <div style="margin-top:14px;font:900 16px Inter;color:#141833">Paas ki dukaanein · open now</div>
          <div data-k="near" style="margin-top:8px">
            ${[['kirana', 'Sharma Kirana', '200 m · doodh, bread, atta', '#e8fff1', '#0c9b52', 'OPEN'], ['medical', 'Apollo-wala Medical', '450 m · 24x7', '#e8fff1', '#0c9b52', 'OPEN']].map(([k, n, s, b, c, t]) => `<div class="u2-shoprow"><div class="th"><img src="${SH[k]}"/></div><div><div class="nm">${n}</div><div class="sub">${s}</div></div><div class="st" style="background:${b};color:${c}">${t}</div></div>`).join('')}
          </div>
        </div>
        <div class="u2-nav" style="background:#141833">${['house', 'shop', 'heart', 'smile'].map((k, i) => `<i style="background:${i === 0 ? '#3b5bff' : 'transparent'}">${d2(k === 'house' ? 'shop' : k === 'smile' ? 'star' : k, '#fff', 24, 3.4)}</i>`).join('')}</div>`);
    },

    // ---------------------------------------------------------------- CUSTOMER — kirana aisle at 11 PM: milk + bread + cart bar
    uKirana() {
      const prod = (k, n, s, p, bg) => `<div class="u2-pc" data-k="p-${k}"><div class="im" style="background:${bg}"><img src="${P[k]}" data-k="${k}-img"/></div><div class="nm">${n}</div><div class="sub">${s}</div><div class="pr">₹${p}</div><div class="u2-add" data-k="${k}-add"><span data-k="${k}-lbl">ADD</span><div class="u2-rip"></div></div></div>`;
      return scr('#0f1430', `${sb('#fff', '23:00')}
        <div style="position:absolute;inset:0;${wall('#ffffff', 0.06, 0.8, ['moon', 'star', 'milk', 'spark', 'heart', 'swirl'])}"></div>
        <div style="position:relative;padding:4px 18px 0;color:#fff">
          <div class="u2-row" style="justify-content:space-between"><div style="font:900 24px Inter;letter-spacing:-.04em">Raat ka<br/><span style="color:#ffcf33">kirana</span> ${d2('moon', '#ffcf33', 26, 3.4)}</div>
            <div style="text-align:right"><div class="u2-pill" style="background:#3ddc84;color:#06240f">● 5 dukaan open</div><div class="u2-mono" style="font-size:13px;color:#9aa6d8;margin-top:6px">delivery · 10 min</div></div></div>
          <div style="margin-top:14px;display:flex;gap:8px">${['Doodh', 'Bread', 'Anda', 'Maggi', 'Chai'].map((t, i) => `<span class="u2-pill" style="background:${i < 2 ? '#3b5bff' : 'rgba(255,255,255,.08)'};color:#fff;padding:8px 13px">${t}</span>`).join('')}</div>
          <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px">
            ${prod('milk', 'Doodh 1L', 'full cream pouch', '66', '#e8efff')}${prod('bread', 'Bread', 'white · 400 g', '45', '#fff2df')}
          </div>
          <div class="u2-cav" style="margin-top:14px;font-size:26px;color:#ffcf33;display:flex;align-items:center;gap:8px">${d2('arrow', '#ffcf33', 34, 3.6)} paas ki dukaan se, abhi</div>
          <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:12px;opacity:.55">
            <div class="u2-card" style="height:92px;background:rgba(255,255,255,.06)"></div><div class="u2-card" style="height:92px;background:rgba(255,255,255,.06)"></div>
          </div>
        </div>
        <div data-k="cartbar" style="position:absolute;left:14px;right:14px;bottom:18px;height:84px;border-radius:24px;background:#ff7a1a;display:flex;align-items:center;padding:0 12px 0 18px;color:#fff;overflow:hidden">
          <div style="position:relative;width:46px;height:46px;border-radius:14px;background:rgba(0,0,0,.18);display:grid;place-items:center"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M3 4h3l2.4 10h10l2-7H7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linejoin="round"/><circle cx="10" cy="19" r="1.8" fill="#fff"/><circle cx="17" cy="19" r="1.8" fill="#fff"/></svg><b data-k="badge" style="position:absolute;right:-8px;top:-8px;width:26px;height:26px;border-radius:50%;background:#141833;font:900 14px Inter;display:grid;place-items:center">0</b></div>
          <div style="margin-left:12px"><div style="font:800 12px Inter;opacity:.85">CART</div><div class="u2-mono" style="font-size:22px" data-k="total">₹0</div></div>
          <div class="u2-btn" data-k="place" style="margin-left:auto;height:60px;padding:0 18px;background:#141833;color:#fff">Order karo →<div class="u2-rip"></div></div>
        </div>`);
    },

    // ---------------------------------------------------------------- CUSTOMER — "bhej rahe hain": nearby shops resolving
    uRadar() {
      const rows = [['kirana', 'Sharma Kirana', '200 m', 1], ['kirana', 'Gupta General', '350 m', 1], ['medical', 'Nanda Medical', '420 m', 0], ['kirana', 'Bansal Store', '600 m', 1], ['bakery', 'Fresh Bakes', '700 m', 0]];
      return scr('#fff6ea', `${sb('#141833', '23:00')}
        <div style="position:absolute;inset:0;${wall('#ff7a1a', 0.07, 0.8)}"></div>
        <div style="position:relative;padding:4px 18px 0">
          <div style="font:900 22px Inter;color:#141833;letter-spacing:-.035em;position:relative;display:inline-block">Paas ki dukaanon ko<br/>bhej rahe hain…${mark(200, '#3b5bff')}</div>
          <div data-k="map" style="margin-top:18px;height:280px;border-radius:26px;background:#1d2350;position:relative;overflow:hidden"></div>
          <div style="margin-top:14px" data-k="rows">
            ${rows.map(([k, n, d, ok], i) => `<div class="u2-shoprow" data-k="r${i}"><div class="th"><img src="${SH[k]}"/></div><div><div class="nm">${n}</div><div class="sub">${d} · doodh + bread</div></div><div class="st" data-k="s${i}" style="background:#eef0f8;color:#6a6f88">checking…</div></div>`).join('')}
          </div>
        </div>`);
    },

    // ---------------------------------------------------------------- VENDOR — Dukaan Partner home (online toggle, today, catalog)
    vHome({ shop = 'Sharma Kirana', k = 'kirana', acc = '#3ddc84', bg = '#0d1f17' } = {}) {
      return scr(bg, `${sb('#fff', '09:12')}
        <div style="position:absolute;inset:0;${wall('#ffffff', 0.05, 0.8)}"></div>
        <div style="position:relative;padding:6px 18px;color:#fff">
          <div class="u2-row" style="justify-content:space-between">${partner('#fff', acc)}<div style="width:40px;height:40px;border-radius:50%;background:${acc};color:#0b1a12;display:grid;place-items:center;font:900 16px Inter">${shop[0]}</div></div>
          <div style="margin-top:16px;border-radius:24px;overflow:hidden;position:relative;height:170px;background:#fff2df">
            <img src="${SH[k]}" style="position:absolute;right:-10px;bottom:-24px;width:220px"/>
            <div style="position:absolute;left:16px;top:16px;color:#141833"><div style="font:800 12px Inter;color:#7a6a55;letter-spacing:.08em">AAPKI DUKAAN</div><div style="font:900 24px Inter;letter-spacing:-.04em;white-space:nowrap">${shop}</div><div class="u2-cav" style="font-size:22px;color:#e8590c">maal aapka, dukaan aapki</div></div>
          </div>
          <div data-k="toggle" style="margin-top:14px;height:74px;border-radius:22px;background:rgba(255,255,255,.07);display:flex;align-items:center;padding:0 16px;gap:12px">
            <div style="font:900 18px Inter">Online orders</div><div data-k="tgl" style="margin-left:auto;width:78px;height:42px;border-radius:21px;background:#3a4440;position:relative"><i data-k="knob" style="position:absolute;left:4px;top:4px;width:34px;height:34px;border-radius:50%;background:#fff;display:block"></i></div>
          </div>
          <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="u2-tile" style="background:${acc};color:#0b1a12"><div style="font:800 12px Inter">AAJ KE ORDER</div><div class="u2-mono" style="font-size:34px" data-k="ord">0</div></div>
            <div class="u2-tile" style="background:#ffcf33;color:#1a1400"><div style="font:800 12px Inter">CATALOG</div><div class="u2-mono" style="font-size:34px" data-k="cat">0</div></div>
          </div>
          <div style="margin-top:14px;font:900 16px Inter">Shelf se app tak</div>
          <div data-k="list" style="margin-top:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            ${['milk', 'bread', 'bag'].map((p) => `<div style="height:96px;border-radius:18px;background:rgba(255,255,255,.08);display:grid;place-items:center"><img src="${P[p]}" style="max-height:78px;max-width:86px"/></div>`).join('')}
          </div>
        </div>`);
    },

    // ---------------------------------------------------------------- VENDOR — "naya product listed" (catches a breakout product)
    vList({ shop = 'Nanda Medical', k = 'medical', prod = 'meds', name = 'Dolo 650 · 15 tab', price = '32', acc = '#12a26a', bg = '#effaf4' } = {}) {
      return scr(bg, `${sb('#141833', '10:30')}
        <div style="position:absolute;inset:0;${wall(acc, 0.09, 0.8)}"></div>
        <div style="position:relative;padding:6px 18px">
          <div class="u2-row" style="justify-content:space-between">${partner('#141833', acc)}<span class="u2-pill" style="background:${acc};color:#fff">● ONLINE</span></div>
          <div style="margin-top:12px;font:900 13px Inter;color:#7a7f99;letter-spacing:.08em;white-space:nowrap">${shop.toUpperCase()}</div>
          <div style="font:900 28px Inter;color:#141833;letter-spacing:-.04em;position:relative;display:inline-block">Naya product${mark(170, acc)}</div>
          <div data-k="slot" style="margin-top:18px;height:300px;border-radius:28px;border:4px dashed ${acc};display:grid;place-items:center;position:relative;background:rgba(255,255,255,.7)">
            <img data-k="pimg" src="${P[prod]}" style="max-height:250px;max-width:300px;filter:drop-shadow(0 14px 18px rgba(0,0,0,.2))"/>
            <img src="${SH[k]}" style="position:absolute;left:-10px;top:-24px;width:96px;transform:rotate(-10deg)"/>
          </div>
          <div style="margin-top:14px" class="u2-card"><div style="padding:14px 16px"><div style="font:900 18px Inter;color:#141833;white-space:nowrap">${name}</div><div class="u2-row" style="margin-top:6px"><div class="u2-mono" style="font-size:24px;color:#141833">₹${price}</div><span class="u2-pill" style="margin-left:auto;background:#eef0f8;color:#141833">stock: shelf pe ✓</span></div></div></div>
          <div class="u2-btn" data-k="go" style="margin-top:14px;height:64px;background:${acc};color:#fff"><span data-k="golbl">Listed ✓</span><div class="u2-rip"></div></div>
        </div>`);
    },

    // ---------------------------------------------------------------- VENDOR — NEW ORDER with ACCEPT + countdown ring
    vOrder({ shop = 'Sharma Kirana', acc = '#3ddc84', bg = '#0d1f17', ink = '#06240f', secs = 30 } = {}) {
      return scr(bg, `${sb('#fff', '23:00')}
        <div style="position:absolute;inset:0;${wall('#ffffff', 0.05, 0.8)}"></div>
        <div style="position:relative;padding:6px 18px;color:#fff">
          <div class="u2-row" style="justify-content:space-between">${partner('#fff', acc, 0.9)}<span class="u2-mono" style="font-size:13px;color:${acc}">${shop}</span></div>
          <div data-k="flash" style="margin-top:14px;border-radius:26px;background:${acc};color:${ink};padding:16px 18px;position:relative;overflow:hidden">
            <div style="font:900 13px Inter;letter-spacing:.12em">NAYA ORDER · 200 m</div>
            <div style="font:900 34px Inter;letter-spacing:-.05em;line-height:1">Doodh + Bread</div>
            <div class="u2-cav" style="font-size:24px">Sector 14 · ghar no. 27</div>
            <img src="${ST.scooter}" style="position:absolute;right:-12px;bottom:-16px;width:120px"/>
          </div>
          <div style="margin-top:14px;display:flex;gap:10px">${['milk', 'bread'].map((p) => `<div style="flex:1;height:110px;border-radius:20px;background:rgba(255,255,255,.08);display:flex;align-items:center;gap:8px;padding:8px"><img src="${P[p]}" style="height:88px"/><div style="font:900 15px Inter">${p === 'milk' ? 'Doodh 1L' : 'Bread'}<div class="u2-mono" style="font-size:14px;color:${acc}">✓ shelf</div></div></div>`).join('')}</div>
          <div style="margin-top:18px;display:grid;place-items:center;position:relative;height:190px">
            <svg width="190" height="190" viewBox="0 0 190 190" style="position:absolute"><circle cx="95" cy="95" r="82" stroke="rgba(255,255,255,.12)" stroke-width="14" fill="none"/><circle data-k="ring" cx="95" cy="95" r="82" stroke="${acc}" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="515" stroke-dashoffset="0" transform="rotate(-90 95 95)"/></svg>
            <div style="text-align:center"><div class="u2-mono" style="font-size:54px;line-height:1" data-k="secs">${secs}</div><div style="font:800 12px Inter;opacity:.7;letter-spacing:.1em">SECONDS</div></div>
          </div>
          <div class="u2-btn" data-k="accept" style="margin-top:16px;height:78px;background:#fff;color:${ink};font-size:26px">ACCEPT<div class="u2-rip"></div></div>
        </div>`);
    },
    vWon({ shop = 'Sharma Kirana', acc = '#3ddc84' } = {}) {
      return scr(acc, `${sb('#06240f', '23:00')}
        <div style="position:absolute;inset:0;${wall('#06240f', 0.1, 0.8)}"></div>
        <div style="position:relative;padding:40px 22px;color:#06240f;text-align:center">
          <div data-k="badge" style="margin:30px auto 0;width:170px;height:170px;border-radius:50%;background:#06240f;display:grid;place-items:center">${d2('check', acc, 110, 7)}</div>
          <div style="margin-top:24px;font:900 44px Inter;letter-spacing:-.05em;line-height:1">Order aapka!</div>
          <div class="u2-cav" style="font-size:30px;margin-top:8px">${shop} ne pehle dabaya</div>
          <div style="margin-top:26px;border-radius:24px;background:#fff;padding:16px;text-align:left;display:flex;align-items:center;gap:12px">${d2('lock', '#141833', 44, 4)}<div><div style="font:900 18px Inter;color:#141833">Saamaan reserved</div><div class="u2-mono" style="font-size:13px;color:#7a7f99">doodh x1 · bread x1 · rider aa raha hai</div></div></div>
        </div>`);
    },
    vLost({ shop = 'Gupta General' } = {}) {
      return scr('#1b1f3a', `${sb('#fff', '23:00')}
        <div style="position:relative;padding:60px 24px;color:#fff;text-align:center">
          <div style="margin:20px auto 0;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center">${d2('lock', '#9aa6d8', 84, 5)}</div>
          <div style="margin-top:24px;font:900 30px Inter;letter-spacing:-.04em;line-height:1.05">Ye order kisi aur<br/>dukaan ko gaya</div>
          <div class="u2-cav" style="font-size:28px;color:#ffcf33;margin-top:10px">koi baat nahi, agla aapka!</div>
          <div class="u2-mono" style="margin-top:22px;font-size:14px;color:#9aa6d8">${shop} · 6 ms late</div>
        </div>`);
    },

    // ---------------------------------------------------------------- VENDOR — earnings: orders, kamaai, payout date
    vEarn({ shop = 'Sharma Kirana' } = {}) {
      const h = [38, 52, 44, 70, 58, 86, 120];
      return scr('#fff8ee', `${sb('#141833', '21:40')}
        <div style="position:absolute;inset:0;${wall('#0c9b52', 0.07, 0.8, ['rupee', 'chart', 'star', 'check', 'coin', 'heart'])}"></div>
        <div style="position:relative;padding:6px 18px">
          <div class="u2-row" style="justify-content:space-between">${partner('#141833', '#0c9b52')}<span class="u2-pill" style="background:#141833;color:#fff">AAJ</span></div>
          <div style="margin-top:10px;font:900 26px Inter;color:#141833;letter-spacing:-.04em">Namaste, ${shop.split(' ')[0]} ji ${d2('spark', '#ff7a1a', 28, 3.6)}</div>
          <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="u2-tile" data-k="t-ord" style="background:#141833;color:#fff"><div style="font:800 12px Inter;opacity:.7;letter-spacing:.08em">AAJ KE ORDER</div><div class="u2-mono" style="font-size:44px;line-height:1.05" data-k="ord">0</div></div>
            <div class="u2-tile" data-k="t-earn" style="background:#3ddc84;color:#06240f"><div style="font:800 12px Inter;letter-spacing:.08em">KAMAAYA</div><div class="u2-mono" style="font-size:36px;line-height:1.15;white-space:nowrap" data-k="earn">₹0</div></div>
          </div>
          <div class="u2-card" style="margin-top:12px;padding:14px 16px;position:relative;height:210px">
            <div style="font:900 15px Inter;color:#141833">Is hafte</div>
            <div data-k="bars" style="position:absolute;left:18px;right:18px;bottom:36px;height:140px">${h.map((v, i) => `<div class="u2-bar" data-k="b${i}" style="left:${i * 46}px;height:${v}px;background:${i === 6 ? '#ff7a1a' : '#3b5bff'}"></div>`).join('')}</div>
            <div style="position:absolute;left:18px;right:18px;bottom:12px;display:flex;justify-content:space-between;font:800 11px Inter;color:#9aa0b8">${['S', 'M', 'T', 'W', 'T', 'F', 'AAJ'].map((d) => `<span style="width:30px;text-align:center">${d}</span>`).join('')}</div>
          </div>
          <div data-k="payout" style="margin-top:12px;border-radius:24px;background:#141833;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:14px">
            <div style="width:70px;height:78px;border-radius:14px;background:#fff;color:#141833;text-align:center;overflow:hidden;flex:none"><div style="background:#ff3d5a;color:#fff;font:900 12px Inter;padding:3px 0">DEC</div><div class="u2-mono" style="font-size:34px" data-k="day">06</div></div>
            <div><div style="font:800 12px Inter;opacity:.7;letter-spacing:.08em">PAYMENT KAB AAYEGA</div><div style="font:900 22px Inter;white-space:nowrap" data-k="when">Kal, subah 10 baje</div><div class="u2-mono" style="font-size:14px;color:#3ddc84">seedha bank mein ✓</div></div>
          </div>
        </div>`);
    },

    // ---------------------------------------------------------------- RIDER — pickup with OTP
    rOtp() {
      return scr('#ffcf33', `${sb('#141414', '23:03')}
        <div style="position:absolute;inset:0;${wall('#141414', 0.08, 0.8, ['scooter', 'pin', 'bolt', 'star', 'milk', 'swirl'])}"></div>
        <div style="position:relative;padding:4px 18px;color:#141414">
          <div class="u2-row" style="justify-content:space-between"><div style="font:900 20px Inter;letter-spacing:-.03em">Rider · Pickup</div><span class="u2-pill" style="background:#141414;color:#ffcf33">● LIVE</span></div>
          <div data-k="map" style="margin-top:12px;height:250px;border-radius:24px;background:#141414;position:relative;overflow:hidden"></div>
          <div style="margin-top:12px;border-radius:20px;background:#fff;padding:12px 14px;display:flex;align-items:center;gap:12px"><img src="${SH.kirana}" style="width:62px"/><div><div style="font:900 17px Inter">Sharma Kirana</div><div class="u2-mono" style="font-size:13px;color:#6a6a6a">doodh x1 · bread x1 · reserved</div></div></div>
          <div style="margin-top:14px;font:900 16px Inter;text-align:center">Dukaan wale ko OTP batao</div>
          <div class="u2-otp" style="margin-top:10px">${[0, 1, 2, 3].map((i) => `<b data-k="o${i}"><span data-k="ov${i}"></span></b>`).join('')}</div>
          <div class="u2-key" style="margin-top:14px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((d) => `<span data-k="k${d}" style="${d ? '' : 'background:transparent;box-shadow:none'}">${d}</span>`).join('')}</div>
        </div>`);
    },

    // ---------------------------------------------------------------- OWNER — the city wall (1600x900)
    oWall() {
      style();
      const shops = [['Sharma Kirana', '6 min', 96], ['Nanda Medical', '7 min', 88], ['Fresh Bakes', '8 min', 80], ['Gupta General', '9 min', 71], ['Bansal Store', '11 min', 60]];
      return el(`<div class="u2" style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#070a16;color:#fff;overflow:hidden">
        <div style="position:absolute;inset:0;${wall('#3b5bff', 0.05, 1.2)}"></div>
        <div style="position:absolute;left:28px;top:22px;display:flex;align-items:center;gap:18px">${um('#fff', '#ff7a1a', 1.2)}<span class="u2-pill" style="background:#ff3d5a;color:#fff;font-size:15px">● LIVE · poora shehar</span></div>
        <div class="u2-mono" style="position:absolute;right:30px;top:30px;font-size:22px;color:#9aa6d8" data-k="clock">23:04:12</div>
        <div data-k="map" style="position:absolute;left:28px;top:90px;width:930px;height:780px;border-radius:26px;background:#0d1230;overflow:hidden"></div>
        <div style="position:absolute;left:980px;top:90px;width:592px;height:380px;border-radius:26px;background:#0d1230;padding:20px 22px">
          <div style="font:900 22px Inter;display:flex;align-items:center;gap:10px">${d2('bolt', '#3ddc84', 30, 4)} Sabse fast dukaan</div>
          <div data-k="lead" style="margin-top:14px">${shops.map(([n, m, v], i) => `<div style="display:flex;align-items:center;gap:12px;height:56px"><b class="u2-mono" style="width:30px;color:${i === 0 ? '#ffcf33' : '#9aa6d8'};font-size:20px">#${i + 1}</b><div style="width:190px;font:800 17px Inter;white-space:nowrap">${n}</div><div style="flex:1;height:16px;border-radius:8px;background:rgba(255,255,255,.07);overflow:hidden"><i data-k="lb${i}" style="display:block;height:100%;width:${v}%;border-radius:8px;background:${i === 0 ? '#3ddc84' : '#3b5bff'}"></i></div><span class="u2-mono" style="width:76px;text-align:right;font-size:16px;color:#cfd6ff">${m}</span></div>`).join('')}</div>
        </div>
        <div data-k="slow" style="position:absolute;left:980px;top:490px;width:286px;height:380px;border-radius:26px;background:#2a0f1c;padding:20px">
          <div style="font:900 20px Inter;color:#ff8aa0">${d2('clock', '#ff8aa0', 26, 4)} Slow area</div>
          <div style="margin-top:12px;font:900 40px Inter;letter-spacing:-.04em;line-height:1">Sector<br/>22</div>
          <div class="u2-mono" style="margin-top:10px;font-size:18px;color:#ff8aa0">avg 23 min ▲</div>
          <svg width="246" height="90" viewBox="0 0 246 90" style="margin-top:16px"><path data-k="spark" d="M0 70 L30 64 L60 66 L90 50 L120 54 L150 34 L180 40 L210 18 L246 10" stroke="#ff3d5a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>
        </div>
        <div data-k="riders" style="position:absolute;left:1286px;top:490px;width:286px;height:380px;border-radius:26px;background:#2b2307;padding:20px">
          <div style="font:900 20px Inter;color:#ffcf33">${d2('scooter', '#ffcf33', 28, 4)} Rider kam</div>
          <div style="margin-top:12px;font:900 40px Inter;letter-spacing:-.04em;line-height:1">Old<br/>Market</div>
          <div class="u2-mono" style="margin-top:10px;font-size:18px;color:#ffcf33" data-k="rc">2 / 9 riders</div>
          <div data-k="rdots" style="margin-top:18px;display:flex;flex-wrap:wrap;gap:10px">${Array.from({ length: 9 }, (_, i) => `<i data-k="rd${i}" style="width:40px;height:40px;border-radius:12px;background:${i < 2 ? '#ffcf33' : 'rgba(255,207,51,.15)'};display:grid;place-items:center">${d2('scooter', i < 2 ? '#2b2307' : 'rgba(255,207,51,.4)', 26, 4)}</i>`).join('')}</div>
        </div>
      </div>`);
    },

    // ---------------------------------------------------------------- SOCIAL — reel profile header with FOLLOW, comment sheet
    sProfile() {
      // the real @shotlin_official profile: the black bolt PFP (traced from the user's screenshot as a vector),
      // handle header, display name, category, bio and link, laid out like the Instagram profile
      const bolt = (w, col = '#0b0b10') => `<svg width="${w}" height="${w * 630 / 330}" viewBox="60 40 330 630"><path d="M318 58 L268 290 L218 318 L368 326 L140 650 L183 410 L240 385 L78 360 Z" fill="${col}"/></svg>`;
      return scr('#0b0b10', `${sb('#fff', '11:11')}
        <div style="position:relative;padding:6px 18px;color:#fff">
          <div class="u2-row" style="gap:6px;height:34px;align-items:center">
            <div style="font:900 21px Inter;letter-spacing:-.01em">shotlin_official</div>
            <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 5 L7 9 L11 5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>
            <i style="width:8px;height:8px;border-radius:50%;background:#ff3040;display:inline-block"></i>
            <div style="margin-left:auto;display:flex;gap:16px;align-items:center">
              <svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>
              <svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>
            </div>
          </div>
          <div class="u2-row" style="gap:16px;margin-top:10px">
            <div data-k="pfp" style="width:92px;height:92px;border-radius:50%;padding:4px;background:conic-gradient(#ff7a1a,#ff3d5a,#8b45e8,#ff7a1a);flex:none"><div style="width:100%;height:100%;border-radius:50%;background:#0b0b10;padding:3px;box-sizing:border-box"><div style="width:100%;height:100%;border-radius:50%;background:#fbf7f8;display:grid;place-items:center">${bolt(26)}</div></div></div>
            <div style="flex:1;display:flex;justify-content:space-around;text-align:center">${[['248', 'posts'], ['31.2K', 'followers'], ['180', 'following']].map(([a, b]) => `<div><div style="font:900 20px Inter" ${b === 'followers' ? 'data-k="fol"' : ''}>${a}</div><div style="font:600 13px Inter;opacity:.7">${b}</div></div>`).join('')}</div>
          </div>
          <div style="margin-top:10px;font:900 16px Inter;display:flex;align-items:center;gap:6px">Shotlin_Official</div>
          <div style="font:600 13px Inter;color:#a8a8b3;margin-top:1px">Software company</div>
          <div style="font:600 14px Inter;margin-top:2px;line-height:1.3">Where creativity meets code 🔥<br/><span style="color:#8fa8ff">#You</span> dream it, <span style="color:#8fa8ff">#we</span> build it ❤️</div>
          <div style="font:800 14px Inter;color:#8fa8ff;margin-top:3px;display:flex;align-items:center;gap:5px"><svg width="14" height="14" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke="#8fa8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>shotlin.in</div>
          <div style="margin-top:12px;display:flex;gap:8px"><div class="u2-btn" data-k="follow" style="flex:1;height:46px;border-radius:12px;background:#3b5bff;color:#fff;font-size:17px"><span data-k="flbl">Follow</span><div class="u2-rip"></div></div><div class="u2-btn" style="flex:1;height:46px;border-radius:12px;background:#26262e;color:#fff;font-size:17px">Message</div></div>
          <div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${Array.from({ length: 9 }, (_, i) => `<div style="aspect-ratio:9/14;background:${['#ff7a1a', '#3b5bff', '#1d0f3a', '#3ddc84', '#ff3d5a', '#ffcf33', '#141833', '#8b45e8', '#12a26a'][i]};display:grid;place-items:center">${d2(['shop', 'scooter', 'city', 'check', 'heart', 'bolt', 'pin', 'star', 'rupee'][i], 'rgba(255,255,255,.75)', 44, 4)}</div>`).join('')}</div>
        </div>`);
    },
    sComments() {
      const C = [['ravi.k', 'Mere shehar mein chahiye! 🔥', '2m'], ['anita_store', 'DUKAAN', '3m'], ['meerut.mart', 'Ye idea 🔥 bina godown ke', '5m']];
      return scr('#14141a', `${sb('#fff', '11:12')}
        <div style="position:relative;padding:10px 0;color:#fff">
          <div style="width:44px;height:5px;border-radius:3px;background:#55555f;margin:2px auto 10px"></div>
          <div style="text-align:center;font:900 16px Inter">Comments</div>
          <div data-k="list" style="padding:12px 18px">${C.map(([u, t, a], i) => `<div data-k="c${i}" style="display:flex;gap:12px;margin-bottom:18px"><div style="width:40px;height:40px;border-radius:50%;background:${['#ff7a1a', '#3ddc84', '#3b5bff'][i]};flex:none"></div><div><div style="font:700 13px Inter;opacity:.7">${u} · ${a}</div><div style="font:600 16px Inter;margin-top:3px">${t}</div></div><div style="margin-left:auto">${d2('heart', '#8a8a96', 22, 3)}</div></div>`).join('')}</div>
          <div data-k="mine" style="padding:0 18px;opacity:0"><div style="display:flex;gap:12px"><div style="width:40px;height:40px;border-radius:50%;background:#ffcf33;flex:none"></div><div><div style="font:700 13px Inter;opacity:.7">aap · abhi</div><div style="font:900 20px Inter;margin-top:3px;color:#ffcf33">DUKAAN</div></div></div></div>
        </div>
        <div style="position:absolute;left:0;right:0;bottom:0;padding:14px 16px 26px;background:#1c1c24;display:flex;align-items:center;gap:10px">
          <div style="width:40px;height:40px;border-radius:50%;background:#ffcf33;flex:none"></div>
          <div data-k="field" style="flex:1;height:48px;border-radius:24px;background:#2a2a34;display:flex;align-items:center;padding:0 16px;font:800 19px Inter;color:#fff;white-space:nowrap;overflow:hidden"><span data-k="typed"></span><i data-k="caret" style="display:inline-block;width:3px;height:24px;background:#3b5bff;margin-left:2px"></i></div>
          <div data-k="send" style="width:48px;height:48px;border-radius:50%;background:#3b5bff;display:grid;place-items:center;flex:none">${d2('arrow', '#fff', 26, 4)}</div>
        </div>`);
    },
  });

  // tap helper for u2 buttons: press-in + ripple + release (seek-safe fromTo)
  APP.tap2 = (tl, btn, t, { scale = 0.93 } = {}) => {
    const rip = btn.querySelector('.u2-rip');
    tl.fromTo(btn, { scale: 1 }, { scale, duration: 0.08, ease: 'power2.in', immediateRender: false }, t);
    tl.to(btn, { scale: 1, duration: 0.3, ease: 'back.out(3)' }, t + 0.08);
    if (rip) { tl.fromTo(rip, { scale: 0, opacity: 0.9 }, { scale: 30, opacity: 0, duration: 0.55, ease: 'power2.out', immediateRender: false }, t + 0.04); }
  };
})();
