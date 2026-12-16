// u01 — UltimateMart (Shotlin) app library. Loads AFTER r01-app.js and extends window.APP with the screens of this film.
// Every screen is a real layout at 390x844 (phones) or 1280x800 / 1600x900 (laptop, control wall), mounted edge to edge.
// Each screen has its OWN design system and hand-drawn DOODLE art inside it (doodle wallpapers, sketched icons,
// marker underlines, scribbled stars) so the mockups read premium + playful, never a flat template.
//   APP.doodleBg(color, op, scale) → css background for a doodle wallpaper     APP.dd(name, color, size, sw) → inline doodle svg
//   APP.dark()          competitor "GodownNow" dark-store app (purple neon, 4.2 km away)
//   APP.umHome()        UltimateMart customer home (cream + saffron, shops near you, Sharma Kirana 200 m)
//   APP.umCheckout()    cart + "Place order" (broadcast to nearby shops)
//   APP.umRadar()       "sending to nearby shops" radar with shop rows that resolve (stock ✓ / ✕)
//   APP.vendor(o)       vendor app NEW ORDER — ACCEPT with a countdown ring (themes: 'sharma' green ledger, 'gupta' indigo)
//   APP.vendorWon(o)    "Order aapka!" stock reserved     APP.vendorLost(o)   "Order went to another shop"
//   APP.rider()         rider app: route map + pickup OTP keypad
//   APP.track()         customer: rider at your door, ETA ring
//   APP.earn()          vendor earnings ledger (orders, kamaai, payout date)
//   APP.comments()      reel comment sheet with a typing field
//   APP.site()          UltimateMart website (1280x800)       APP.control() city control room (1600x900)
//   APP.laptop(host,o) / APP.monitor(host,o) → { el, scr, sw, shh }  real device mockups;  APP.mountW(scr, s, baseW)
(function () {
  const G = 'assets/gen3/';
  const IM = { milk: G + 'milk.png', atta: G + 'atta.png', biscuit: G + 'biscuit.png', eggs: G + 'eggs.png', bread: G + 'bread.png', tea: G + 'tea.png', khata: G + 'khata.png', bell: G + 'bell.png', jar: G + 'jar.png', scale: G + 'scale.png' };
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (col = '#111', time = '11:58') => `<div class="ap-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i>&nbsp;<span class="ap-bat"></span></b></div>`;

  // ------------------------------------------------------------------ doodles (hand-drawn line icons, wobbly on purpose)
  const D = {
    milk: '<path d="M8 10 L32 10 L36 18 L36 50 Q36 54 32 54 L8 54 Q4 54 4 50 L4 18 Z M4 18 L36 18 M12 30 Q20 24 28 32"/>',
    bread: '<path d="M6 26 Q6 10 22 10 Q30 6 38 10 Q54 10 54 26 Q54 32 48 32 L48 52 L12 52 L12 32 Q6 32 6 26 Z M20 22 Q24 18 28 22 M32 22 Q36 18 40 22"/>',
    star: '<path d="M30 4 L37 22 L56 23 L41 35 L46 54 L30 43 L14 54 L19 35 L4 23 L23 22 Z"/>',
    swirl: '<path d="M10 40 Q4 20 22 14 Q42 8 46 26 Q48 40 34 40 Q24 40 26 30 Q28 24 34 26"/>',
    scooter: '<path d="M8 46 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M40 46 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M16 46 L26 30 L40 30 L48 46 M26 30 L22 18 L30 18 M40 30 L42 20 L50 20 L50 30 L40 30"/>',
    bell: '<path d="M30 6 L30 12 M14 44 Q14 16 30 14 Q46 16 46 44 Z M8 44 L52 44 M26 50 Q30 56 34 50"/>',
    leaf: '<path d="M8 52 Q8 12 52 8 Q50 50 8 52 Z M8 52 L36 24"/>',
    heart: '<path d="M30 52 Q4 34 8 18 Q12 6 24 10 Q28 12 30 18 Q32 12 36 10 Q48 6 52 18 Q56 34 30 52 Z"/>',
    cup: '<path d="M8 20 L44 20 L40 50 Q38 54 34 54 L18 54 Q14 54 12 50 Z M44 26 Q56 26 54 36 Q52 42 42 42 M20 6 Q16 12 22 14 M30 4 Q26 10 32 14"/>',
    house: '<path d="M6 30 L30 8 L54 30 M12 26 L12 54 L48 54 L48 26 M24 54 L24 38 L36 38 L36 54"/>',
    shop: '<path d="M6 22 L10 8 L50 8 L54 22 Q54 28 47 28 Q41 28 40 22 Q39 28 30 28 Q21 28 20 22 Q19 28 13 28 Q6 28 6 22 Z M10 28 L10 54 L50 54 L50 28 M22 54 L22 38 L38 38 L38 54"/>',
    arrow: '<path d="M6 46 Q20 10 50 14 M40 6 L52 14 L42 24"/>',
    spark: '<path d="M30 4 L30 22 M30 38 L30 56 M4 30 L22 30 M38 30 L56 30 M12 12 L22 22 M38 38 L48 48 M48 12 L38 22 M22 38 L12 48"/>',
    rupee: '<path d="M14 8 L46 8 M14 20 L46 20 M14 8 Q36 8 36 20 Q36 32 16 32 L44 56"/>',
    crown: '<path d="M6 46 L10 14 L22 30 L30 8 L38 30 L50 14 L54 46 Z M6 54 L54 54"/>',
    pin: '<path d="M30 56 Q8 32 10 20 Q12 4 30 4 Q48 4 50 20 Q52 32 30 56 Z M30 14 a6 6 0 1 0 0.1 0"/>',
    smile: '<path d="M30 4 a26 26 0 1 0 0.1 0 M20 24 L20 26 M40 24 L40 26 M18 36 Q30 48 42 36"/>',
  };
  const dd = (name, color = '#111', size = 40, sw = 3.2) => `<svg width="${size}" height="${size}" viewBox="0 0 60 60" style="overflow:visible"><g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${D[name] || ''}</g></svg>`;
  function doodleBg(color = '#000', op = 0.07, scale = 1) {
    const k = ['milk', 'star', 'bread', 'leaf', 'cup', 'swirl', 'bell', 'heart', 'scooter', 'spark', 'shop', 'rupee'];
    const pos = [[10, 14, -12], [96, 6, 18], [182, 22, -6], [28, 102, 14], [118, 92, -20], [200, 110, 8], [8, 190, 4], [94, 178, -10], [178, 196, 22], [52, 56, 0], [146, 146, 0], [230, 60, -8]];
    const g = pos.map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r} 20 20) scale(${i > 8 ? 0.45 : 0.7})">${D[k[i]]}</g>`).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260' viewBox='0 0 260 260'><g fill='none' stroke='${color}' stroke-opacity='${op}' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'>${g}</g></svg>`;
    return `background-image:url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}");background-size:${260 * scale}px ${260 * scale}px`;
  }
  // a marker underline / circle scribble as inline svg (for highlights inside screens)
  const scrib = (w, color = '#ff7a1a', kind = 'under') => kind === 'under'
    ? `<svg width="${w}" height="14" viewBox="0 0 ${w} 14" style="position:absolute;left:0;bottom:-10px;overflow:visible"><path d="M2 9 Q${w * 0.25} 2 ${w * 0.5} 8 T${w - 2} 6" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
    : `<svg width="${w}" height="${w * 0.5}" viewBox="0 0 100 50" preserveAspectRatio="none" style="position:absolute;left:-8%;top:-20%;width:116%;height:140%;overflow:visible"><path d="M8 26 Q10 4 52 4 Q94 6 94 26 Q92 46 50 46 Q8 46 12 22" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  const umLogo = (c = '#1b1033', acc = '#ff7a1a', s = 1) => `<span style="display:inline-flex;align-items:center;gap:${7 * s}px;font:900 ${20 * s}px Inter,sans-serif;color:${c};letter-spacing:-.03em"><svg width="${30 * s}" height="${30 * s}" viewBox="0 0 60 60"><rect x="4" y="18" width="52" height="38" rx="10" fill="${acc}"/><path d="M4 22 L10 6 L50 6 L56 22 Q56 28 48 28 Q42 28 40 22 Q38 28 30 28 Q22 28 20 22 Q18 28 12 28 Q4 28 4 22 Z" fill="#fff" stroke="${c}" stroke-width="3"/><path d="M12 6 L10 22 M22 6 L21 22 M30 6 L30 22 M38 6 L39 22 M48 6 L50 22" stroke="${acc}" stroke-width="4"/><path d="M18 40 Q30 50 42 40" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>Ultimate<span style="color:${acc}">Mart</span></span>`;

  const css = `
  .um-h{font-family:Inter,sans-serif;letter-spacing:-.025em}
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-700-latin.woff2') format('woff2');font-weight:700}
  @font-face{font-family:'Caveat';src:url('assets/fonts/Caveat-400-latin.woff2') format('woff2');font-weight:400}
  .um-hand{font-family:'Caveat','Kalam',cursive;font-weight:700}
  .um-tag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:13px;font:800 11px Inter,sans-serif;white-space:nowrap}
  .um-shop{position:relative;width:150px;height:186px;border-radius:22px;background:#fff;box-shadow:0 10px 24px rgba(60,30,0,.10);overflow:hidden;flex:none}
  .um-shop .aw{height:26px;background:repeating-linear-gradient(90deg,var(--a) 0 18px,#fff 18px 36px);border-bottom:3px solid rgba(0,0,0,.08);border-radius:0 0 12px 12px}
  .um-shop .ill{height:78px;display:flex;align-items:center;justify-content:center}
  .um-shop .nm{padding:4px 12px 0;font:900 15px Inter,sans-serif;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .um-shop .mt{padding:2px 12px;font:700 11px Inter,sans-serif;color:#8b7d6b}
  .um-row{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:#fff;margin-bottom:10px;box-shadow:0 4px 14px rgba(0,0,0,.05);position:relative;overflow:hidden}
  .um-ring{transform:rotate(-90deg)}
  .um-key{height:54px;border-radius:14px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font:700 24px Inter,sans-serif;color:#fff}
  .um-otp{width:62px;height:72px;border-radius:16px;border:3px solid rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;font:900 34px Inter,sans-serif;color:#fff;background:rgba(255,255,255,.05)}
  .um-kpi{border-radius:20px;padding:14px 16px;position:relative;overflow:hidden}
  .um-dev{position:absolute;transform-style:preserve-3d}
  `;
  function css1() { APP.css(); if (document.getElementById('um-css')) return; const s = document.createElement('style'); s.id = 'um-css'; s.textContent = css; document.head.appendChild(s); }

  Object.assign(window.APP, {
    IM, dd, doodleBg, scrib, umLogo,
    mountW(scr, s, baseW, { w = 0, h = 0, z = 1 } = {}) { const W = w || scr.clientWidth, H = h || scr.clientHeight, k = W / baseW; s.style.width = baseW + 'px'; s.style.height = (H / k).toFixed(1) + 'px'; s.style.transform = `scale(${k})`; s.style.transformOrigin = '0 0'; s.style.position = 'absolute'; s.style.left = '0'; s.style.top = '0'; s.style.zIndex = z; scr.appendChild(s); s.dataset.scale = k; return s; },
    /** a real laptop: lid with bezel + webcam, hinge, keyboard deck in perspective; scr is the display */
    laptop(host, { left = 90, top = 600, w = 900, color = '#c9ccd3' } = {}) {
      css1(); const h = Math.round(w * 0.625), d = document.createElement('div'); d.className = 'um-dev';
      Object.assign(d.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 60 + 'px' });
      d.innerHTML = `<div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:26px 26px 6px 6px;background:#0c0c10;padding:18px 18px 26px;box-sizing:border-box;box-shadow:0 0 0 3px #3a3b42,0 50px 120px rgba(0,0,0,.5)"><i style="position:absolute;left:50%;top:7px;width:7px;height:7px;margin-left:-3px;border-radius:50%;background:#2a2d3a"></i><div class="ap-scr" style="border-radius:8px;background:#fff"><div class="ap-glare"></div></div></div>
        <div style="position:absolute;left:${-w * 0.07}px;top:${h - 2}px;width:${w * 1.14}px;height:34px;border-radius:4px 4px 26px 26px;background:linear-gradient(180deg,${color},#8d9099 70%,#5d6068);box-shadow:0 30px 60px rgba(0,0,0,.45)"><i style="position:absolute;left:50%;top:0;width:${w * 0.16}px;height:10px;margin-left:${-w * 0.08}px;border-radius:0 0 10px 10px;background:#7b7e86"></i></div>`;
      host.appendChild(d); const scr = d.querySelector('.ap-scr'); return { el: d, scr, sw: w - 36, shh: h - 44 };
    },
    /** a wall monitor: thin bezel, stand, LED strip; scr is the display */
    monitor(host, { left = 40, top = 500, w = 1000, ratio = 0.5625 } = {}) {
      css1(); const h = Math.round(w * ratio), d = document.createElement('div'); d.className = 'um-dev';
      Object.assign(d.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 140 + 'px' });
      d.innerHTML = `<div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:18px;background:#07080c;padding:12px;box-sizing:border-box;box-shadow:0 0 0 3px #2b2e38,0 0 80px rgba(80,140,255,.25),0 60px 120px rgba(0,0,0,.6)"><div class="ap-scr" style="border-radius:8px;background:#0b1020"><div class="ap-glare"></div></div><i style="position:absolute;left:50%;bottom:3px;width:40px;height:3px;margin-left:-20px;border-radius:2px;background:#59f0a8;box-shadow:0 0 10px #59f0a8"></i></div>
        <div style="position:absolute;left:${w / 2 - 40}px;top:${h}px;width:80px;height:90px;background:linear-gradient(90deg,#2b2e38,#4a4e5c,#2b2e38)"></div><div style="position:absolute;left:${w / 2 - 190}px;top:${h + 86}px;width:380px;height:22px;border-radius:12px;background:linear-gradient(180deg,#4a4e5c,#20232c)"></div>`;
      host.appendChild(d); const scr = d.querySelector('.ap-scr'); return { el: d, scr, sw: w - 24, shh: h - 24 };
    },

    // ================================================================== SCREENS
    /** competitor dark-store app (fictional "GodownNow"): purple neon, far away, spinner */
    dark({ km = '4.2', eta = '10' } = {}) {
      css1();
      return el(`<div class="ap-s" style="background:#120a24;color:#fff;${doodleBg('#b48cff', 0.05, 0.8)}">${sb('#fff')}
        <div style="padding:8px 20px" class="ap-row"><div style="flex:1"><div style="font:900 22px Inter;letter-spacing:-.03em"><span style="color:#b48cff">Godown</span>Now ⚡</div><div style="font:700 12px Inter;color:#9a8cc4;margin-top:3px">Dark Store #47 · ${km} km door</div></div><div style="width:42px;height:42px;border-radius:21px;background:#2a1a52;display:flex;align-items:center;justify-content:center">${dd('house', '#b48cff', 24, 4)}</div></div>
        <div data-k="eta" style="margin:10px 20px 0;height:150px;border-radius:26px;background:linear-gradient(130deg,#7b3cff,#c04cff);position:relative;overflow:hidden;padding:20px;box-sizing:border-box"><div style="font:900 54px Inter;letter-spacing:-.05em;line-height:1">${eta} min</div><div style="font:800 14px Inter;opacity:.85;margin-top:4px">delivery · 24×7 godown</div><div style="position:absolute;right:-10px;bottom:-14px;opacity:.9">${dd('scooter', '#fff', 120, 3)}</div></div>
        <div style="padding:16px 20px 6px;font:900 17px Inter">Godown se, aapke liye</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 20px">${[['milk', 'Toned Milk', 34], ['bread', 'Bread', 45], ['eggs', 'Eggs ×12', 96], ['tea', 'Chai Patti', 140]].map(([k, n, p]) => `<div style="height:170px;border-radius:20px;background:#1d1238;position:relative;overflow:hidden;border:1px solid #2e1e5a"><img src="${IM[k]}" style="position:absolute;left:50%;top:14px;height:90px;transform:translateX(-50%)"/><div style="position:absolute;left:12px;bottom:34px;font:800 14px Inter">${n}</div><div style="position:absolute;left:12px;bottom:12px;font:900 15px Inter;color:#d6c4ff">₹${p}</div><div style="position:absolute;right:10px;bottom:10px;width:34px;height:34px;border-radius:12px;background:#b48cff;color:#120a24;font:900 22px Inter;display:flex;align-items:center;justify-content:center">+</div></div>`).join('')}</div>
        <div data-k="find" style="position:absolute;left:20px;right:20px;bottom:30px;height:64px;border-radius:20px;background:#2a1a52;display:flex;align-items:center;gap:12px;padding:0 18px;font:800 15px Inter"><svg data-k="spin" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="11" stroke="#b48cff" stroke-width="4" fill="none" stroke-dasharray="40 30" stroke-linecap="round"/></svg>Rider dhoondh rahe hain…</div></div>`);
    },
    /** UltimateMart home: cream doodle wallpaper, saffron header, "dukaanein paas mein" carousel */
    umHome() {
      css1();
      const shops = [['Sharma Kirana', '200 m · 30 saal', '#ff7a1a', 'jar'], ['Gupta General', '350 m', '#3b5bff', 'bell'], ['Verma Dairy', '500 m', '#12b981', 'milk']];
      return el(`<div class="ap-s" style="background:#fff6e8;${doodleBg('#b26a1a', 0.08)}">
        <div style="background:#1b1033;color:#fff;border-radius:0 0 34px 34px;padding-bottom:20px;position:relative;overflow:hidden">${sb('#fff')}
          <div style="position:absolute;right:-20px;top:30px;opacity:.16">${dd('shop', '#ffb36b', 150, 2.6)}</div>
          <div style="padding:6px 20px 0">${umLogo('#fff', '#ff7a1a', 1.05)}<div style="font:700 12px Inter;color:#cbb8ff;margin-top:6px">📍 B-12, Shanti Nagar ▾</div></div>
          <div data-k="search" style="margin:14px 20px 0;height:50px;border-radius:16px;background:#fff;display:flex;align-items:center;gap:10px;padding:0 14px;color:#8b7d6b;font:600 15px Inter"><svg width="18" height="18" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" stroke="#8b7d6b" stroke-width="2.4" fill="none"/><path d="M15 15l6 6" stroke="#8b7d6b" stroke-width="2.4"/></svg><span data-k="q" style="color:#1b1033;font-weight:800"></span><i class="cr" data-k="qcr" style="display:inline-block;width:2px;height:22px;background:#ff7a1a;opacity:0"></i><span data-k="ph">Search "doodh"</span></div></div>
        <div style="padding:16px 20px 8px;display:flex;align-items:center;justify-content:space-between"><span style="font:900 19px Inter;position:relative">Dukaanein paas mein${scrib(150, '#ff7a1a')}</span><span class="um-hand" style="font-size:20px;color:#ff7a1a">sab 1 km ke andar!</span></div>
        <div data-k="shops" style="display:flex;gap:12px;padding:4px 20px 6px">${shops.map(([n, m, a, im], i) => `<div class="um-shop" data-k="shop${i}" style="--a:${a}"><div class="aw"></div><div class="ill"><img src="${IM[im]}" style="max-height:66px;max-width:100px;filter:drop-shadow(0 6px 6px rgba(0,0,0,.2))"/></div><div class="nm">${n}</div><div class="mt">${m}</div><div class="um-tag" style="position:absolute;left:10px;bottom:10px;background:${a}22;color:${a}">● open</div></div>`).join('')}</div>
        <div style="margin:12px 20px 0;height:112px;border-radius:24px;background:#ff7a1a;color:#fff;position:relative;overflow:hidden;padding:16px 18px;box-sizing:border-box"><div style="font:900 22px Inter;line-height:1.05;letter-spacing:-.03em">Mohalle ki dukaan,<br>ab app pe.</div><div class="um-hand" style="font-size:20px;margin-top:4px;color:#1b1033">10 min · no godown</div><img src="${IM.milk}" style="position:absolute;right:66px;bottom:-8px;height:96px;transform:rotate(-10deg)"/><img src="${IM.bread}" style="position:absolute;right:-6px;bottom:-12px;height:96px"/><div style="position:absolute;left:150px;top:12px">${dd('spark', '#fff', 26, 4)}</div></div>
        <div style="padding:14px 20px 6px;font:900 17px Inter">Raat ki zaroorat 🌙</div>
        <div style="display:flex;gap:10px;padding:0 20px">${[['milk', 'Doodh', 34], ['eggs', 'Ande', 96], ['bread', 'Bread', 45]].map(([k, n, p], i) => `<div data-k="it${i}" style="flex:1;height:132px;border-radius:20px;background:#fff;position:relative;box-shadow:0 6px 16px rgba(60,30,0,.08)"><img data-k="it${i}img" src="${IM[k]}" style="position:absolute;left:50%;top:8px;height:66px;transform:translateX(-50%)"/><div style="position:absolute;left:10px;bottom:30px;font:800 13px Inter">${n}</div><div style="position:absolute;left:10px;bottom:10px;font:900 14px Inter">₹${p}</div><div data-k="add${i}" style="position:absolute;right:8px;bottom:8px;width:30px;height:30px;border-radius:10px;background:#1b1033;color:#fff;font:900 20px Inter;display:flex;align-items:center;justify-content:center">+</div></div>`).join('')}</div>
        <div style="position:absolute;left:14px;right:14px;bottom:18px;height:66px;border-radius:24px;background:#1b1033;display:flex;justify-content:space-around;align-items:center;font:800 11px Inter;color:#9c8fc0"><span style="color:#ffb36b">● Home</span><span>Dukaanein</span><span data-k="cartTab" style="position:relative">Cart<b data-k="badge" style="position:absolute;right:-18px;top:-12px;min-width:20px;height:20px;border-radius:10px;background:#ff7a1a;color:#fff;font:900 11px Inter;display:none;align-items:center;justify-content:center">0</b></span><span>Profile</span></div></div>`);
    },
    /** UltimateMart checkout: items + the promise "order paas ki dukaanon ko jaayega" + Place order */
    umCheckout() {
      css1();
      return el(`<div class="ap-s" style="background:#fff;color:#1b1033">${sb()}
        <div style="padding:4px 20px" class="ap-row"><span style="font:900 24px Inter;flex:1;letter-spacing:-.03em">Checkout</span><span class="um-tag" style="background:#fff0e0;color:#ff7a1a">⚡ 10 min</span></div>
        <div style="margin:10px 20px 0;border-radius:22px;background:#fff6e8;padding:6px 14px;${doodleBg('#b26a1a', 0.07, 0.6)}">${[['milk', 'Toned Milk', '1 L × 2', 68], ['bread', 'Brown Bread', '400 g', 45], ['eggs', 'Farm Eggs', '12 pcs', 96]].map(([k, n, s, p], i) => `<div class="ap-li" data-k="li${i}" style="border-bottom:1px dashed #e8d6bd"><img src="${IM[k]}" style="background:#fff"/><div style="flex:1;font:800 15px Inter">${n}<div style="font:600 12px Inter;color:#8b7d6b">${s}</div></div><div style="font:900 15px Inter">₹${p}</div></div>`).join('')}</div>
        <div data-k="promise" style="margin:14px 20px 0;border-radius:22px;background:#1b1033;color:#fff;padding:16px;position:relative;overflow:hidden"><div style="position:absolute;right:-6px;top:-6px;opacity:.25">${dd('bell', '#ffb36b', 80, 3)}</div><div style="font:900 17px Inter">Order jaayega paas ki dukaanon ko</div><div style="font:600 13px Inter;color:#cbb8ff;margin-top:4px">jiske paas saaman hai, wohi accept karega</div><div style="display:flex;gap:8px;margin-top:12px">${['Sharma', 'Gupta', 'Verma', '+3'].map((n, i) => `<span class="um-tag" style="background:${['#ff7a1a', '#3b5bff', '#12b981', '#2e2350'][i]};color:#fff">${n}</span>`).join('')}</div></div>
        <div class="ap-bill" style="margin:12px 20px 0;padding:6px 4px"><div><span>Item total</span><span>₹209</span></div><div><span>Delivery</span><span style="color:#12b981;font-weight:800">FREE · 200 m</span></div><div style="border-top:2px dashed #eee;margin-top:4px;font:900 18px Inter"><span>To pay</span><span>₹209</span></div></div>
        <div data-k="cta" class="ap-btnp" style="position:absolute;left:20px;right:20px;bottom:30px;height:62px;border-radius:20px;background:#ff7a1a;color:#fff;font-size:19px;box-shadow:0 10px 24px rgba(255,122,26,.4)">Place order · ₹209</div></div>`);
    },
    /** radar: order broadcast to shops; rows resolve (✓ has stock / ✕ no stock) */
    umRadar() {
      css1();
      const R = [['Sharma Kirana', '200 m', 1, '#ff7a1a'], ['Gupta General', '350 m', 1, '#3b5bff'], ['Verma Dairy', '500 m', 0, '#12b981'], ['Bansal Store', '700 m', 0, '#c04cff']];
      return el(`<div class="ap-s" style="background:#1b1033;color:#fff">${sb('#fff')}
        <div style="padding:4px 20px;font:900 22px Inter;letter-spacing:-.03em">Order bhej rahe hain…</div><div style="padding:0 20px;font:600 13px Inter;color:#cbb8ff">6 dukaanein · 1 km ke andar</div>
        <div data-k="radar" style="position:relative;height:330px;margin-top:4px">
          <svg width="390" height="330" viewBox="0 0 390 330" style="position:absolute;left:0;top:0"><g fill="none" stroke="#3a2c66" stroke-width="2"><circle cx="195" cy="165" r="50"/><circle cx="195" cy="165" r="100"/><circle cx="195" cy="165" r="150"/></g><path d="M195 15 L195 315 M45 165 L345 165" stroke="#2e2350" stroke-width="2"/></svg>
          <div data-k="sweep" style="position:absolute;left:45px;top:15px;width:300px;height:300px;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,122,26,.55),rgba(255,122,26,0) 70deg,transparent)"></div>
          ${[[195, 165, 'me'], [120, 96, 's0'], [292, 120, 's1'], [256, 262, 's2'], [86, 236, 's3'], [330, 210, 's4'], [150, 300, 's5']].map(([x, y, k]) => k === 'me' ? `<div data-k="me" style="position:absolute;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:22px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 8px rgba(255,255,255,.15)">${dd('house', '#1b1033', 26, 4)}</div>` : `<div data-k="${k}" style="position:absolute;left:${x - 18}px;top:${y - 18}px;width:36px;height:36px;border-radius:12px;background:#ff7a1a;display:flex;align-items:center;justify-content:center;box-shadow:0 0 18px rgba(255,122,26,.7)">${dd('shop', '#fff', 22, 4.5)}</div>`).join('')}
        </div>
        <div style="padding:6px 20px">${R.map(([n, m, ok, a], i) => `<div class="um-row" data-k="r${i}" style="background:#261a47"><div style="width:42px;height:42px;border-radius:14px;background:${a};display:flex;align-items:center;justify-content:center">${dd('shop', '#fff', 26, 4)}</div><div style="flex:1;font:800 15px Inter">${n}<div style="font:600 12px Inter;color:#9c8fc0">${m}</div></div><div data-k="r${i}s" style="font:900 13px Inter;color:#9c8fc0;white-space:nowrap">checking…</div><div data-k="r${i}v" style="display:none;width:30px;height:30px;border-radius:15px;background:${ok ? '#12b981' : '#ff4d4d'};font:900 16px Inter;align-items:center;justify-content:center">${ok ? '✓' : '✕'}</div></div>`).join('')}</div></div>`);
    },
    /** vendor app — NEW ORDER with a countdown ring. theme sharma = deep green ledger; gupta = indigo */
    vendor({ shop = 'Sharma Kirana', theme = 'sharma', secs = 30, earn = 209 } = {}) {
      css1();
      const T = theme === 'sharma' ? { bg: '#0d2a1f', card: '#123a2b', acc: '#3ddc84', ink: '#eafff3', dood: '#3ddc84', btn: '#3ddc84', btnInk: '#062014' } : { bg: '#141a4a', card: '#1d2566', acc: '#ffcf33', ink: '#f2f4ff', dood: '#8fa3ff', btn: '#ffcf33', btnInk: '#1a1400' };
      return el(`<div class="ap-s" style="background:${T.bg};color:${T.ink};${doodleBg(T.dood, 0.07, 0.7)}">${sb(T.ink)}
        <div style="padding:2px 20px" class="ap-row"><div style="flex:1"><div style="font:700 12px Inter;opacity:.7;letter-spacing:.08em">DUKAAN APP</div><div style="font:900 20px Inter;letter-spacing:-.02em">${shop}</div></div><span class="um-tag" style="background:${T.acc};color:${T.btnInk}">● ONLINE</span></div>
        <div data-k="alert" style="margin:12px 20px 0;border-radius:26px;background:${T.card};padding:18px;position:relative;overflow:hidden;border:2px solid ${T.acc}55">
          <div style="font:900 13px Inter;color:${T.acc};letter-spacing:.12em">🔔 NEW ORDER</div>
          <div style="font:900 30px Inter;letter-spacing:-.03em;margin-top:4px">Accept karein?</div>
          <div class="um-hand" style="font-size:22px;color:${T.acc};margin-top:2px">pehle accept = order aapka</div>
          <svg data-k="ring" width="120" height="120" viewBox="0 0 120 120" style="position:absolute;right:14px;top:14px"><circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,.12)" stroke-width="10" fill="none"/><circle data-k="arc" class="um-ring" style="transform-origin:60px 60px" cx="60" cy="60" r="50" stroke="${T.acc}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="0"/></svg>
          <div data-k="secs" style="position:absolute;right:14px;top:14px;width:120px;height:120px;display:flex;align-items:center;justify-content:center;font:900 34px Inter">${secs}</div>
        </div>
        <div style="margin:12px 20px 0;border-radius:22px;background:rgba(255,255,255,.06);padding:6px 14px">${[['milk', 'Toned Milk', '× 2'], ['bread', 'Brown Bread', '× 1'], ['eggs', 'Farm Eggs', '× 12']].map(([k, n, q]) => `<div class="ap-li" style="border-bottom:1px solid rgba(255,255,255,.08)"><img src="${IM[k]}" style="background:rgba(255,255,255,.9)"/><div style="flex:1;font:800 15px Inter">${n}</div><div style="font:900 15px Inter;color:${T.acc}">${q}</div><div style="width:26px;height:26px;border-radius:13px;background:${T.acc};color:${T.btnInk};display:flex;align-items:center;justify-content:center;font:900 14px Inter">✓</div></div>`).join('')}</div>
        <div class="ap-row" style="margin:12px 20px 0;gap:10px"><div class="um-kpi" style="flex:1;background:rgba(255,255,255,.06)"><div style="font:700 11px Inter;opacity:.7">DOORI</div><div style="font:900 22px Inter">200 m</div></div><div class="um-kpi" style="flex:1;background:rgba(255,255,255,.06)"><div style="font:700 11px Inter;opacity:.7">KAMAAI</div><div style="font:900 22px Inter;color:${T.acc}">₹${earn}</div></div></div>
        <div data-k="cta" class="ap-btnp" style="position:absolute;left:20px;right:20px;bottom:30px;height:70px;border-radius:24px;background:${T.btn};color:${T.btnInk};font-size:22px;letter-spacing:-.01em;box-shadow:0 12px 30px ${T.btn}66">ACCEPT ✓</div>
        <div style="position:absolute;left:20px;right:20px;bottom:110px;text-align:center;font:700 12px Inter;opacity:.6">Reject karne ke liye swipe left</div></div>`);
    },
    vendorWon({ shop = 'Sharma Kirana' } = {}) {
      css1();
      return el(`<div class="ap-s" style="background:#3ddc84;color:#062014;${doodleBg('#062014', 0.08, 0.7)}">${sb('#062014')}
        <div style="position:absolute;left:0;right:0;top:110px;text-align:center"><div data-k="crown" style="display:inline-block">${dd('crown', '#062014', 70, 4)}</div><div style="font:900 44px Inter;letter-spacing:-.04em;margin-top:6px">Order aapka!</div><div class="um-hand" style="font-size:26px;margin-top:2px">${shop} ne sabse pehle accept kiya</div></div>
        <div style="position:absolute;left:20px;right:20px;top:330px;border-radius:24px;background:#062014;color:#eafff3;padding:16px">
          <div style="font:900 13px Inter;color:#3ddc84;letter-spacing:.12em">🔒 STOCK RESERVED</div>
          ${[['milk', 'Toned Milk × 2'], ['bread', 'Brown Bread × 1'], ['eggs', 'Farm Eggs × 12']].map(([k, n], i) => `<div class="ap-li" data-k="res${i}" style="border-bottom:1px solid rgba(255,255,255,.08)"><img src="${IM[k]}" style="background:#eafff3"/><div style="flex:1;font:800 15px Inter">${n}</div><div style="font:900 12px Inter;color:#3ddc84">RESERVED</div></div>`).join('')}</div>
        <div style="position:absolute;left:20px;right:20px;bottom:30px;height:66px;border-radius:22px;background:#062014;color:#3ddc84;display:flex;align-items:center;justify-content:center;font:900 18px Inter">Packing shuru karein →</div></div>`);
    },
    vendorLost({ shop = 'Gupta General' } = {}) {
      css1();
      return el(`<div class="ap-s" style="background:#e9ebf5;color:#141a4a">${sb('#141a4a')}
        <div style="position:absolute;left:0;right:0;top:140px;text-align:center"><div style="display:inline-block;transform:rotate(-8deg)">${dd('smile', '#5a63a8', 80, 3.4)}</div><div style="font:900 34px Inter;letter-spacing:-.03em;margin-top:10px">Order doosri dukaan<br>ko mil gaya</div><div class="um-hand" style="font-size:24px;color:#5a63a8;margin-top:8px">koi baat nahi, agla aapka!</div></div>
        <div style="position:absolute;left:20px;right:20px;top:420px;border-radius:22px;background:#fff;padding:16px;box-shadow:0 8px 20px rgba(20,26,74,.08)"><div style="font:900 13px Inter;color:#5a63a8;letter-spacing:.1em">STOCK WAPAS FREE</div><div style="font:700 14px Inter;margin-top:6px;color:#444">Aapka saaman reserve nahi hua — counter pe bechte rahiye.</div></div>
        <div style="position:absolute;left:20px;right:20px;bottom:30px;height:62px;border-radius:20px;background:#141a4a;color:#fff;display:flex;align-items:center;justify-content:center;font:900 17px Inter">Theek hai</div></div>`);
    },
    /** rider app: map route to the shop + pickup OTP keypad */
    rider() {
      css1();
      return el(`<div class="ap-s" style="background:#0b0f1e;color:#fff">
        <div style="height:340px;position:relative;overflow:hidden;background:#e8edf3"><svg width="390" height="340" viewBox="0 0 390 340"><g stroke="#fff" stroke-width="18" fill="none"><path d="M-10 70 L400 110"/><path d="M110 -10 L150 350"/><path d="M-10 250 L400 200"/><path d="M290 -10 L260 350"/></g><g fill="#d6e8dc"><rect x="10" y="130" width="80" height="80" rx="8"/><rect x="170" y="10" width="80" height="70" rx="8"/></g><g fill="#dfe3ec"><rect x="170" y="130" width="70" height="55" rx="6"/><rect x="300" y="230" width="80" height="80" rx="8"/></g><path data-k="route" d="M60 300 L70 240 Q80 200 140 196 L262 186 Q282 184 280 150 L272 92" stroke="#ffcf33" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420"/></svg>
          <div style="position:absolute;left:0;right:0;top:0">${sb('#0b0f1e')}</div>
          <div data-k="bike" style="position:absolute;left:40px;top:280px;width:40px;height:40px;border-radius:20px;background:#0b0f1e;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 6px rgba(255,207,51,.4)">${dd('scooter', '#ffcf33', 26, 4)}</div>
          <div style="position:absolute;left:250px;top:56px;width:44px;height:44px;border-radius:14px;background:#ff7a1a;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(0,0,0,.25)">${dd('shop', '#fff', 28, 4.5)}</div></div>
        <div style="position:absolute;left:0;right:0;top:310px;bottom:0;background:#0b0f1e;border-radius:28px 28px 0 0;padding:18px 20px">
          <div class="ap-row"><div style="flex:1"><div style="font:700 12px Inter;color:#ffcf33;letter-spacing:.1em">PICKUP</div><div style="font:900 21px Inter">Sharma Kirana · 200 m</div></div><span class="um-tag" style="background:#ffcf33;color:#1a1400">#UM2041</span></div>
          <div style="font:700 14px Inter;color:#9aa3c0;margin-top:12px">Dukaan wale ka OTP daalein</div>
          <div style="display:flex;gap:12px;margin-top:10px">${[0, 1, 2, 3].map((i) => `<div class="um-otp" data-k="o${i}"><span data-k="o${i}t"></span></div>`).join('')}</div>
          <div data-k="ok" style="margin-top:12px;height:0;overflow:hidden;font:900 16px Inter;color:#3ddc84">✓ OTP sahi · pickup confirmed</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) => `<div class="um-key" data-k="k${k}" style="${k ? '' : 'background:none'}">${k}</div>`).join('')}</div></div></div>`);
    },
    /** customer tracking: rider at the door */
    track() {
      css1();
      return el(`<div class="ap-s" style="background:#ff7a1a;color:#fff;${doodleBg('#fff', 0.1, 0.8)}">${sb('#fff')}
        <div style="position:absolute;left:0;right:0;top:90px;text-align:center"><svg data-k="eta" width="230" height="230" viewBox="0 0 230 230"><circle cx="115" cy="115" r="100" stroke="rgba(255,255,255,.25)" stroke-width="14" fill="none"/><circle data-k="etaArc" cx="115" cy="115" r="100" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="628.3" stroke-dashoffset="628.3" transform="rotate(-90 115 115)"/></svg>
          <div data-k="t" style="position:absolute;left:0;right:0;top:70px;font:900 64px Inter;letter-spacing:-.05em">9:42</div><div style="position:absolute;left:0;right:0;top:150px;font:800 14px Inter;opacity:.85">minute mein</div></div>
        <div style="position:absolute;left:20px;right:20px;top:360px;border-radius:26px;background:#fff;color:#1b1033;padding:18px;box-shadow:0 14px 30px rgba(0,0,0,.18)"><div class="ap-row" style="gap:12px"><div style="width:54px;height:54px;border-radius:18px;background:#1b1033;display:flex;align-items:center;justify-content:center">${dd('scooter', '#ffcf33', 34, 4)}</div><div style="flex:1;font:900 18px Inter">Rider darwaze pe!<div style="font:600 13px Inter;color:#8b7d6b">Sharma Kirana se · 200 m</div></div><div style="font-size:30px">🔔</div></div></div>
        <div style="position:absolute;left:20px;right:20px;top:500px" class="um-hand"><span style="font-size:34px;color:#1b1033">ghanti baji!</span> <span style="display:inline-block;vertical-align:middle">${dd('spark', '#fff', 30, 4)}</span></div></div>`);
    },
    /** vendor earnings ledger: today's orders, kamaai, payout date — notebook paper with doodles */
    earn() {
      css1();
      const bars = [14, 22, 18, 30, 26, 38, 47];
      return el(`<div class="ap-s" style="background:#fffaf0;color:#1f2a1c;background-image:repeating-linear-gradient(180deg,transparent 0 33px,#e7dcc6 33px 34px);">
        <div style="position:absolute;left:46px;top:0;bottom:0;width:2px;background:#f4a6a6"></div>${sb('#1f2a1c')}
        <div style="padding:2px 20px 0 62px"><div style="font:700 12px Inter;letter-spacing:.1em;color:#8b7d6b">SHARMA KIRANA · AAJ KA HISAAB</div><div class="um-hand" style="font-size:34px;line-height:1;color:#c0392b;margin-top:4px">Aaj, 5 Dec</div></div>
        <div style="display:flex;gap:10px;padding:12px 20px 0 62px">
          <div class="um-kpi" style="flex:1;background:#1f2a1c;color:#fff"><div style="font:700 11px Inter;opacity:.7">ORDERS</div><div data-k="orders" style="font:900 40px Inter;letter-spacing:-.04em">0</div></div>
          <div class="um-kpi" style="flex:1.4;background:#3ddc84;color:#062014"><div style="font:700 11px Inter;opacity:.75">KAMAAI</div><div style="font:900 34px Inter;letter-spacing:-.04em">₹<span data-k="money">0</span></div></div></div>
        <div style="margin:14px 20px 0 62px;height:180px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.06);position:relative;padding:14px">
          <div style="font:800 13px Inter;color:#8b7d6b">Is hafte ke orders</div>
          <div style="position:absolute;left:14px;right:14px;bottom:30px;height:110px;display:flex;align-items:flex-end;gap:10px">${bars.map((v, i) => `<div data-k="b${i}" style="flex:1;height:${(v / 47) * 100}%;border-radius:8px 8px 3px 3px;background:${i === 6 ? '#ff7a1a' : '#1f2a1c'};transform-origin:50% 100%"></div>`).join('')}</div>
          <div style="position:absolute;left:14px;right:14px;bottom:8px;display:flex;justify-content:space-around;font:700 11px Inter;color:#8b7d6b">${['S', 'M', 'T', 'W', 'T', 'F', 'Aaj'].map((d) => `<span>${d}</span>`).join('')}</div>
          <div data-k="circ" style="position:absolute;right:4px;top:22px;width:70px;height:60px">${scrib(70, '#c0392b', 'circle')}</div></div>
        <div data-k="pay" style="margin:14px 20px 0 62px;border-radius:20px;background:#1b1033;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:12px"><div style="width:52px;height:56px;border-radius:12px;background:#fff;color:#1b1033;text-align:center;overflow:hidden"><div style="background:#c0392b;color:#fff;font:900 10px Inter;padding:2px 0">DEC</div><div style="font:900 26px Inter;line-height:1.3">6</div></div><div style="flex:1"><div style="font:700 12px Inter;color:#cbb8ff">PAISA KAB AAYEGA</div><div style="font:900 18px Inter">Kal subah 10 baje</div></div><div style="font:900 16px Inter;color:#3ddc84">₹<span data-k="money2">0</span></div></div>
        <div style="padding:16px 20px 0 62px" class="um-hand"><div style="font-size:26px;color:#1f2a1c">Mrs. Gupta — doodh ✓ paid</div><div style="font-size:26px;color:#1f2a1c">B-12 — atta, ande ✓ paid</div><div style="font-size:26px;color:#c0392b">udhaar: 0 😎</div></div></div>`);
    },
    /** reel comment sheet with a typing field */
    comments() {
      css1();
      const C = [['rahul.k', 'bhai ye toh mere area mein chahiye', '#3b5bff'], ['priya_s', 'Sharma uncle ko bhejti hoon 😂', '#ff7a1a'], ['vikas.store', 'mera bhi kirana hai, kaise?', '#12b981']];
      return el(`<div class="ap-s" style="background:#121214;color:#fff">${sb('#fff')}
        <div style="position:absolute;left:0;right:0;top:120px;bottom:0;background:#1d1d21;border-radius:26px 26px 0 0;padding:12px 18px">
          <div style="width:40px;height:5px;border-radius:3px;background:#444;margin:0 auto 12px"></div><div style="text-align:center;font:800 15px Inter">Comments</div>
          <div style="margin-top:14px">${C.map(([u, t, c]) => `<div style="display:flex;gap:10px;margin-bottom:18px"><div style="width:38px;height:38px;border-radius:19px;background:${c};flex:none;display:flex;align-items:center;justify-content:center">${dd('smile', '#fff', 24, 4)}</div><div><div style="font:700 12px Inter;color:#9a9aa3">${u}</div><div style="font:600 15px Inter;margin-top:2px">${t}</div></div><div style="margin-left:auto;color:#666">♡</div></div>`).join('')}</div>
          <div data-k="mine" style="display:none;gap:10px;margin-bottom:18px;padding:10px;border-radius:16px;background:rgba(255,122,26,.15)"><div style="width:38px;height:38px;border-radius:19px;background:#ff7a1a;flex:none"></div><div><div style="font:700 12px Inter;color:#ffb36b">aap</div><div style="font:900 20px Inter;margin-top:2px">KIRANA</div></div></div>
          <div style="position:absolute;left:14px;right:14px;bottom:24px;height:58px;border-radius:29px;background:#2a2a30;display:flex;align-items:center;padding:0 8px 0 20px;gap:8px"><span data-k="field" style="flex:1;font:800 18px Inter;color:#fff;white-space:nowrap;overflow:hidden"><span data-k="ft"></span><i class="cr" data-k="fcr" style="display:inline-block;width:2px;height:22px;background:#ff7a1a;vertical-align:middle;opacity:0"></i><span data-k="fph" style="color:#777;font-weight:600">Add a comment…</span></span><div data-k="send" style="width:44px;height:44px;border-radius:22px;background:#3a3a42;display:flex;align-items:center;justify-content:center;font:900 18px Inter">➤</div></div></div></div>`);
    },
    /** UltimateMart website, 1280x800 */
    site() {
      css1();
      return el(`<div style="width:1280px;height:800px;background:#fff6e8;color:#1b1033;font-family:Inter,sans-serif;position:relative;overflow:hidden;${doodleBg('#b26a1a', 0.07, 1.2)}">
        <div style="height:74px;display:flex;align-items:center;padding:0 48px;gap:34px;font:700 16px Inter">${umLogo('#1b1033', '#ff7a1a', 1.2)}<span style="margin-left:auto">Dukaanein</span><span>Offers</span><span>Orders</span><span style="padding:12px 22px;border-radius:14px;background:#1b1033;color:#fff">Login</span></div>
        <div style="position:absolute;left:48px;top:130px;width:620px"><div style="font:900 76px Inter;letter-spacing:-.05em;line-height:.95">Mohalle ki dukaan.<br><span style="color:#ff7a1a;position:relative">10 minute.${scrib(380, '#1b1033')}</span></div><div style="font:600 22px Inter;color:#6b5d4b;margin-top:26px;width:520px">Aapka order seedha paas ki dukaanon ko. Jo pehle accept kare, wohi deliver kare.</div>
          <div style="display:flex;gap:14px;margin-top:30px"><div style="height:62px;padding:0 30px;border-radius:18px;background:#ff7a1a;color:#fff;display:flex;align-items:center;font:900 20px Inter">Order karein →</div><div style="height:62px;padding:0 26px;border-radius:18px;border:3px solid #1b1033;display:flex;align-items:center;font:900 20px Inter">Dukaan jodein</div></div></div>
        <div style="position:absolute;right:60px;top:110px;width:500px;height:560px;border-radius:40px;background:#1b1033;overflow:hidden"><img src="${IM.jar}" style="position:absolute;left:40px;top:60px;height:260px;transform:rotate(-8deg)"/><img src="${IM.milk}" style="position:absolute;right:30px;top:80px;height:220px;transform:rotate(10deg)"/><img src="${IM.bread}" style="position:absolute;left:140px;bottom:20px;height:250px"/><div class="um-hand" style="position:absolute;left:30px;bottom:30px;font-size:40px;color:#ffb36b">Sharma uncle approved ✓</div></div></div>`);
    },
    /** city control room, 1600x900: map with live shops/riders, KPI tiles, live order feed */
    control() {
      css1();
      const R = MK.rng(77), dots = Array.from({ length: 46 }, (_, i) => [60 + R() * 820, 70 + R() * 700, R() > 0.82 ? 'r' : 's', i]);
      return el(`<div style="width:1600px;height:900px;background:#070b18;color:#e8ecff;font-family:Inter,sans-serif;position:relative;overflow:hidden">
        <div style="height:64px;display:flex;align-items:center;padding:0 28px;gap:20px;border-bottom:1px solid #1a2140">${umLogo('#fff', '#ff7a1a', 1)}<span style="font:800 15px Inter;color:#7f8ab8;letter-spacing:.14em">CITY CONTROL ROOM · LUCKNOW</span><span class="um-tag" style="margin-left:auto;background:#3ddc8422;color:#3ddc84">● LIVE</span><span style="font:800 15px Inter;color:#7f8ab8">23:58:04</span></div>
        <div data-k="map" style="position:absolute;left:24px;top:84px;width:940px;height:792px;border-radius:22px;background:#0b1226;overflow:hidden;border:1px solid #1a2140">
          <svg width="940" height="792" viewBox="0 0 940 792" style="position:absolute;left:0;top:0"><g stroke="#16203f" stroke-width="10" fill="none"><path d="M0 200 L940 260"/><path d="M0 520 L940 470"/><path d="M260 0 L320 792"/><path d="M640 0 L600 792"/><path d="M0 700 Q400 600 940 720"/></g><path d="M80 0 Q300 380 120 792" stroke="#122a4a" stroke-width="40" fill="none" opacity=".8"/></svg>
          ${dots.map(([x, y, k, i]) => `<i data-k="d${i}" style="position:absolute;left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${k === 'r' ? 14 : 12}px;height:${k === 'r' ? 14 : 12}px;margin:-6px 0 0 -6px;border-radius:${k === 'r' ? '4px' : '50%'};background:${k === 'r' ? '#ffcf33' : '#ff7a1a'};box-shadow:0 0 14px ${k === 'r' ? '#ffcf33' : '#ff7a1a'}"></i>`).join('')}
          <div style="position:absolute;left:20px;bottom:16px;display:flex;gap:16px;font:700 13px Inter;color:#7f8ab8"><span><b style="color:#ff7a1a">●</b> dukaanein</span><span><b style="color:#ffcf33">■</b> riders</span></div></div>
        <div style="position:absolute;left:988px;top:84px;width:588px;display:grid;grid-template-columns:1fr 1fr;gap:14px">${[['DUKAANEIN ONLINE', '312', '#ff7a1a', 'k0'], ['RIDERS', '88', '#ffcf33', 'k1'], ['AAJ KE ORDERS', '4,218', '#3ddc84', 'k2'], ['AVG DELIVERY', '9.4 min', '#8fa3ff', 'k3']].map(([l, v, c, k]) => `<div class="um-kpi" style="background:#0e1630;border:1px solid #1a2140;height:118px"><div style="font:800 12px Inter;color:#7f8ab8;letter-spacing:.12em">${l}</div><div data-k="${k}" style="font:900 46px Inter;letter-spacing:-.04em;color:${c};margin-top:6px">${v}</div></div>`).join('')}</div>
        <div style="position:absolute;left:988px;top:362px;width:588px;height:514px;border-radius:22px;background:#0e1630;border:1px solid #1a2140;padding:18px;box-sizing:border-box;overflow:hidden"><div style="font:800 13px Inter;color:#7f8ab8;letter-spacing:.12em">LIVE ORDERS</div>
          <div data-k="feed" style="margin-top:12px">${[['#UM2041', 'Sharma Kirana', 'accepted · 3s', '#3ddc84'], ['#UM2040', 'Gupta General', 'rider at shop', '#ffcf33'], ['#UM2039', 'Verma Dairy', 'delivered · 8m', '#8fa3ff'], ['#UM2038', 'Bansal Store', 'OTP pickup', '#ffcf33'], ['#UM2037', 'Khan Provisions', 'delivered · 9m', '#8fa3ff'], ['#UM2036', 'Sharma Kirana', 'delivered · 7m', '#8fa3ff']].map(([id, s, st, c], i) => `<div data-k="f${i}" style="display:flex;align-items:center;gap:14px;height:62px;border-bottom:1px solid #1a2140;font:700 16px Inter"><span style="font:900 15px Inter;color:#7f8ab8;width:90px">${id}</span><span style="flex:1">${s}</span><span class="um-tag" style="background:${c}22;color:${c};font-size:13px">${st}</span></div>`).join('')}</div></div></div>`);
    },
  });
})();
