// r01 shared: a real grocery app ("Dukaan Express", fictional) inside a real 3D phone (window.APP)
// Every screen is built at iPhone logical size 390x844 and scaled into the phone, so layouts are true app layouts.
//   APP.phone(host, opts)         → { el, body, scr, glare, setTilt(rx, ry) }   extruded 3D phone (edge slabs, camera bump, buttons)
//   APP.mount(scr, screenEl)      → scales a 390x844 screen into the phone screen
//   APP.home/product/login/cart/address/slot/payment/success(opts) → screen element; APP.q(el, key) finds a part
//   APP.tap(tl, el, t)  APP.type(tl, el, text, t, dur)  APP.fly(tl, img, from, to, t)  APP.slide(tl, a, b, t, dir)
//   APP.img(name) → product image path (Codex packshots in assets/gen2)
(function () {
  const IMG = { milk: 'assets/gen2/milk.png', bread: 'assets/gen2/bread.png', eggs: 'assets/gen2/eggs.png', tomato: 'assets/gen2/tomato.png', rice: 'assets/gen2/rice.png', juice: 'assets/gen2/juice.png', atta: 'assets/gen2/atta.png', butter: 'assets/gen2/butter.png', banana: 'assets/gen2/banana.png', onion: 'assets/gen2/onion.png', biscuit: 'assets/gen2/biscuit.png', can: 'assets/gen2/can.png' };
  const css = `
  .ap-ph{position:absolute;transform-style:preserve-3d}
  .ap-slab{position:absolute;inset:0;border-radius:var(--r);background:linear-gradient(90deg,#3a3a42,#1b1b20 40%,#2c2c33)}
  .ap-back{position:absolute;inset:0;border-radius:var(--r);background:linear-gradient(150deg,#34343c,#151519);transform:translateZ(calc(var(--d)*-1))}
  .ap-cam{position:absolute;left:8%;top:4%;width:42%;aspect-ratio:1;border-radius:26%;background:#1f1f25;box-shadow:inset 0 0 0 3px #3b3b44;transform:translateZ(calc(var(--d)*-1 - 6px)) rotateY(180deg)}
  .ap-cam i{position:absolute;width:40%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 35%,#5b6b8a,#0b0d14 60%);box-shadow:0 0 0 5px #2b2b33}
  .ap-btn{position:absolute;width:8px;border-radius:4px;background:#2a2a31}
  .ap-front{position:absolute;inset:0;border-radius:var(--r);background:#0b0b0e;padding:var(--b);box-sizing:border-box;box-shadow:0 0 0 3px #50505c,0 70px 140px rgba(0,0,0,.55)}
  .ap-scr{position:relative;width:100%;height:100%;border-radius:calc(var(--r) - var(--b));overflow:hidden;background:#fff}
  .ap-isl{position:absolute;left:50%;top:1.6%;width:30%;height:3.4%;transform:translateX(-50%);border-radius:40px;background:#000;z-index:9}
  .ap-glare{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.16) 45%,rgba(255,255,255,0) 60%);pointer-events:none;z-index:10;mix-blend-mode:screen}
  .ap-s{position:absolute;left:0;top:0;width:390px;height:844px;transform-origin:0 0;overflow:hidden;font-family:Inter,sans-serif;color:#111;background:#fff}
  .ap-sb{height:50px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 6px;font:700 15px Inter,sans-serif;box-sizing:border-box}
  .ap-sb b{display:flex;gap:5px;align-items:center}.ap-sb b i{display:block;width:4px;border-radius:2px;background:currentColor}
  .ap-bat{width:24px;height:11px;border:2px solid currentColor;border-radius:3px;position:relative}.ap-bat:after{content:'';position:absolute;left:1px;top:1px;bottom:1px;width:70%;background:currentColor;border-radius:1px}
  .ap-row{display:flex;align-items:center}
  .ap-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;font:700 13px Inter,sans-serif}
  .ap-btnp{display:flex;align-items:center;justify-content:center;height:54px;border-radius:16px;font:800 17px Inter,sans-serif}
  .ap-card{background:#fff;border-radius:18px;box-shadow:0 6px 18px rgba(20,30,20,.08)}
  .ap-pc{width:168px;height:236px;border-radius:18px;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.07);position:relative;overflow:hidden}
  .ap-pc .im{height:126px;background:#f3f6f0;display:flex;align-items:center;justify-content:center}
  .ap-pc .im img{max-height:104px;max-width:130px;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.18))}
  .ap-pc .tx{padding:10px 12px;font:700 14px Inter,sans-serif;line-height:1.25}
  .ap-pc .tx small{display:block;font:600 12px Inter,sans-serif;color:#8a8f86;margin-top:2px}
  .ap-pc .pr{position:absolute;left:12px;bottom:14px;font:800 16px Inter,sans-serif}
  .ap-add{position:absolute;right:10px;bottom:10px;height:34px;padding:0 14px;border-radius:10px;border:2px solid #0c9b52;color:#0c9b52;background:#fff;display:flex;align-items:center;font:800 13px Inter,sans-serif}
  .ap-in{height:56px;border-radius:14px;background:#f2f3f5;display:flex;align-items:center;padding:0 16px;font:600 16px Inter,sans-serif;color:#9aa0a6;position:relative;box-sizing:border-box;border:2px solid transparent}
  .ap-in span{color:#111}.ap-in .cr{display:inline-block;width:2px;height:22px;background:#0c9b52;margin-left:2px;opacity:0}
  .ap-lab{font:700 12px Inter,sans-serif;color:#8a8f96;letter-spacing:.06em;text-transform:uppercase;margin:16px 0 6px}
  .ap-li{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #eee}
  .ap-li img{width:58px;height:58px;object-fit:contain;background:#f5f2ea;border-radius:12px;padding:4px;box-sizing:border-box}
  .ap-step{display:flex;align-items:center;gap:0;border-radius:10px;background:#0c9b52;color:#fff;font:800 15px Inter,sans-serif;height:32px}
  .ap-step i{width:30px;text-align:center;font-style:normal}.ap-step b{width:22px;text-align:center}
  .ap-bill{font:600 14px Inter,sans-serif}.ap-bill div{display:flex;justify-content:space-between;padding:6px 0}
  .ap-rip{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;opacity:0;z-index:8}
  .ap-kb{position:absolute;left:0;right:0;bottom:0;height:260px;background:#d3d6dc;padding:10px 4px;box-sizing:border-box;display:flex;flex-direction:column;gap:9px}
  .ap-kb div{display:flex;justify-content:center;gap:5px}.ap-kb span{width:33px;height:42px;border-radius:6px;background:#fff;box-shadow:0 1px 0 #898a8d;display:flex;align-items:center;justify-content:center;font:500 18px Inter,sans-serif}
  `;
  const h = (tag, cls, html = '', style = '') => `<${tag}${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}>${html}</${tag}>`;
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const sb = (col = '#111', time = '11:47') => `<div class="ap-sb" style="color:${col}"><span>${time}</span><b><i style="height:5px"></i><i style="height:8px"></i><i style="height:11px"></i><i style="height:13px"></i>&nbsp;<span class="ap-bat"></span></b></div>`;
  const kb = () => `<div class="ap-kb" data-k="kb">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => `<div>${[...r].map((c) => `<span>${c}</span>`).join('')}</div>`).join('')}<div><span style="width:200px">space</span><span style="width:80px;background:#0c9b52;color:#fff;font-size:14px">done</span></div></div>`;
  const pcard = (k, name, sub, price, key = '') => `<div class="ap-pc" ${key ? `data-k="${key}"` : ''}><div class="im"><img src="${IMG[k]}" data-k="${key}-img"/></div><div class="tx">${name}<small>${sub}</small></div><div class="pr">₹${price}</div><div class="ap-add" data-k="${key}-add">ADD</div></div>`;
  const logo = (c = '#fff') => `<span style="display:inline-flex;align-items:center;gap:6px;font:900 19px Inter,sans-serif;color:${c};letter-spacing:-.02em"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 9h16l-1.6 11H5.6z" fill="#ffd21f"/><path d="M8 9V7a4 4 0 0 1 8 0v2" stroke="${c}" stroke-width="2.4" fill="none"/></svg>Dukaan<span style="color:#ffd21f">Express</span></span>`;
  window.APP = {
    IMG, img: (k) => IMG[k],
    css() { if (document.getElementById('ap-css')) return; const s = document.createElement('style'); s.id = 'ap-css'; s.textContent = css; document.head.appendChild(s); },
    q: (root, k) => [...root.querySelectorAll('[data-k]')].find((e) => e.getAttribute('data-k') === k) || null,
    /** extruded 3D phone; w/h in px; depth = edge thickness */
    phone(host, { left = 250, top = 420, w = 580, h = 1180, r = 84, b = 16, depth = 34, color = '#2c2c33' } = {}) {
      APP.css();
      const ph = document.createElement('div'); ph.className = 'ap-ph';
      Object.assign(ph.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
      ph.style.setProperty('--r', r + 'px'); ph.style.setProperty('--b', b + 'px'); ph.style.setProperty('--d', depth + 'px');
      let inner = '';
      for (let i = 1; i < 10; i++) inner += `<div class="ap-slab" style="transform:translateZ(${(-depth * i / 10).toFixed(1)}px)"></div>`;
      inner += `<div class="ap-back" style="background:linear-gradient(150deg,${color},#111116)"></div><div class="ap-cam"><i style="left:10%;top:10%"></i><i style="left:52%;top:10%"></i><i style="left:10%;top:52%"></i></div>`;
      inner += `<div class="ap-btn" style="right:-5px;top:24%;height:9%;transform:translateZ(${-depth / 2}px)"></div><div class="ap-btn" style="left:-5px;top:20%;height:6%;transform:translateZ(${-depth / 2}px)"></div><div class="ap-btn" style="left:-5px;top:28%;height:6%;transform:translateZ(${-depth / 2}px)"></div>`;
      inner += `<div class="ap-front"><div class="ap-scr"><div class="ap-isl"></div><div class="ap-glare"></div></div></div>`;
      ph.innerHTML = inner; host.appendChild(ph);
      const scr = ph.querySelector('.ap-scr'), glare = ph.querySelector('.ap-glare');
      return { el: ph, scr, glare, w, h, sw: w - b * 2, shh: h - b * 2,
        setTilt(rx, ry, rz = 0) { gsap.set(ph, { rotationX: rx, rotationY: ry, rotationZ: rz }); gsap.set(glare, { backgroundPosition: `${ry * 6}px 0` }); glare.style.opacity = String(0.6 + Math.abs(ry) / 60); } };
    },
    /** scale a 390x844 screen into a phone screen (or any box) */
    mount(scr, s, { z = 1, w = 0, h = 0 } = {}) { const W = w || scr.clientWidth || parseFloat(getComputedStyle(scr).width), H = h || scr.clientHeight || parseFloat(getComputedStyle(scr).height); const k = W / 390; s.style.height = (H / k).toFixed(1) + 'px'; s.style.width = '390px'; s.style.position = 'absolute'; s.style.left = '0px'; s.style.top = '0px'; s.style.transformOrigin = '0 0'; s.style.transform = `scale(${k})`; s.style.zIndex = z; scr.appendChild(s); s.dataset.scale = k; return s; },
    /** an element's position (top-left) and size inside a screen, in the screen's 390x844 units */
    pos(e, root) { let x = 0, y = 0, n = e; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight, cx: x + e.offsetWidth / 2, cy: y + e.offsetHeight / 2 }; },
    /** mount a phone + a screen in one go: returns { ph, s } */
    phoneWith(host, screen, opts = {}) { const ph = APP.phone(host, opts); const s = APP.mount(ph.scr, screen, { w: ph.sw, h: ph.shh }); return { ph, s }; },
    // ------------------------------------------------------------------ screens
    home({ items = [['milk', 'Fresh Toned Milk', '1 L', 60], ['bread', 'Brown Bread', '400 g', 50], ['eggs', 'Farm Eggs', '6 pcs', 54], ['tomato', 'Tomato Hybrid', '500 g', 28]], cart = 0 } = {}) {
      const cats = [['milk', 'Dairy'], ['bread', 'Bakery'], ['tomato', 'Veggies'], ['rice', 'Atta & Rice'], ['juice', 'Drinks']];
      return el(`<div class="ap-s" style="background:#f4f6f1">
        <div style="background:linear-gradient(160deg,#0a7d43,#13b064);color:#fff;padding-bottom:18px">${sb('#fff')}
          <div style="padding:6px 20px 0" class="ap-row"><div style="flex:1">${logo()}<div style="font:700 13px Inter;opacity:.9;margin-top:4px">⚡ 10 min · B-12, 3rd floor ▾</div></div><div data-k="cart" style="position:relative;width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 4h3l2.4 11h10.2L21 7H7" stroke="#fff" stroke-width="2.2" fill="none"/><circle cx="10" cy="19" r="1.7" fill="#fff"/><circle cx="17" cy="19" r="1.7" fill="#fff"/></svg><b data-k="badge" style="position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;border-radius:11px;background:#ffd21f;color:#111;font:900 12px Inter;display:${cart ? 'flex' : 'none'};align-items:center;justify-content:center">${cart}</b></div></div>
          <div style="margin:14px 20px 0;height:48px;border-radius:14px;background:#fff;display:flex;align-items:center;gap:10px;padding:0 14px;color:#8a8f86;font:600 15px Inter"><svg width="18" height="18" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" stroke="#8a8f86" stroke-width="2.4" fill="none"/><path d="M15 15l6 6" stroke="#8a8f86" stroke-width="2.4"/></svg><span data-k="search">Search "doodh"</span></div></div>
        <div data-k="scroll" style="position:absolute;left:0;right:0;top:214px">
          <div data-k="banner" style="margin:16px 20px 0;height:132px;border-radius:20px;background:linear-gradient(120deg,#ffd21f,#ff9f1c);position:relative;overflow:hidden;padding:18px"><div style="font:900 24px Inter;line-height:1.05;color:#3b2300">Raat ko bhi<br>10 min delivery</div><div class="ap-chip" style="background:#3b2300;color:#ffd21f;margin-top:10px">Order now →</div><img src="${IMG.milk}" style="position:absolute;right:86px;bottom:-6px;height:110px"/><img src="${IMG.bread}" style="position:absolute;right:-10px;bottom:-10px;height:100px"/></div>
          <div style="display:flex;gap:12px;padding:16px 20px 4px">${cats.map(([k, n]) => `<div style="width:62px;text-align:center;font:700 11px Inter"><div style="height:62px;border-radius:18px;background:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:6px;box-shadow:0 3px 10px rgba(0,0,0,.05)"><img src="${IMG[k]}" style="max-height:46px;max-width:48px"/></div>${n}</div>`).join('')}</div>
          <div style="padding:10px 20px 6px;font:900 19px Inter">Raat ki zaroorat 🌙</div>
          <div style="display:grid;grid-template-columns:168px 168px;gap:14px;padding:0 20px">${items.map(([k, n, s, p], i) => pcard(k, n, s, p, 'p' + i)).join('')}</div></div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:76px;background:#fff;display:flex;justify-content:space-around;align-items:center;font:700 11px Inter;color:#8a8f86;box-shadow:0 -4px 14px rgba(0,0,0,.05)"><span style="color:#0c9b52">● Home</span><span>Categories</span><span>Orders</span><span>Profile</span></div></div>`);
    },
    product({ k = 'milk', name = 'Fresh Toned Milk', size = '1 L pouch', price = 60, mrp = 68, delivery = false } = {}) {
      return el(`<div class="ap-s" style="background:#fff">
        <div style="height:400px;background:radial-gradient(circle at 50% 60%,#e6f7ec,#cfeedd);position:relative">${sb()}
          <div style="position:absolute;left:18px;top:58px;width:40px;height:40px;border-radius:20px;background:#fff;display:flex;align-items:center;justify-content:center;font:900 20px Inter">‹</div>
          <div style="position:absolute;right:18px;top:58px;width:40px;height:40px;border-radius:20px;background:#fff;display:flex;align-items:center;justify-content:center" data-k="heart"><svg width="20" height="20" viewBox="0 0 24 24"><path data-k="heartp" d="M12 21s-8-5.4-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.6-8 11-8 11z" fill="none" stroke="#e3261d" stroke-width="2.2"/></svg></div>
          <img data-k="hero" src="${IMG[k]}" style="position:absolute;left:50%;top:84px;height:280px;transform:translateX(-50%);filter:drop-shadow(0 24px 22px rgba(0,60,20,.25))"/>
          <div style="position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:6px"><i style="width:18px;height:6px;border-radius:3px;background:#0c9b52"></i><i style="width:6px;height:6px;border-radius:3px;background:#a9d8bd"></i><i style="width:6px;height:6px;border-radius:3px;background:#a9d8bd"></i></div></div>
        <div style="padding:18px 20px">
          <div class="ap-chip" style="background:#fff4cc;color:#7a5a00">⚡ 10 MINS</div>
          <div style="font:900 26px Inter;margin-top:10px;letter-spacing:-.02em">${name}</div>
          <div style="font:600 15px Inter;color:#8a8f86;margin-top:4px">${size} · ★ 4.6 (2.1k)</div>
          <div class="ap-row" style="gap:10px;margin-top:14px"><span style="font:900 28px Inter">₹${price}</span><span style="font:600 16px Inter;color:#9aa0a6;text-decoration:line-through">₹${mrp}</span><span class="ap-chip" style="background:#e6f7ec;color:#0a7d43">${Math.round((1 - price / mrp) * 100)}% OFF</span></div>
          <div data-k="deliv" style="margin-top:16px;border-radius:16px;border:2px solid ${delivery ? '#0c9b52' : '#eee'};background:${delivery ? '#f0fbf4' : '#fafafa'};padding:12px 14px;display:${delivery ? 'flex' : 'none'};align-items:center;gap:12px"><div style="width:44px;height:44px;border-radius:12px;background:#0c9b52;display:flex;align-items:center;justify-content:center;font-size:22px">🛵</div><div style="flex:1;font:800 15px Inter">Delivery ₹25 · FREE above ₹199<div style="font:600 13px Inter;color:#0a7d43;margin-top:2px">Aaj raat 11:58 tak pahunchega</div></div></div>
          <div style="margin-top:16px;font:800 15px Inter">Product details</div><div style="height:10px;border-radius:5px;background:#f0f0f0;margin-top:10px;width:92%"></div><div style="height:10px;border-radius:5px;background:#f0f0f0;margin-top:8px;width:70%"></div></div>
        <div style="position:absolute;left:0;right:0;bottom:0;padding:14px 20px 26px;background:#fff;box-shadow:0 -6px 20px rgba(0,0,0,.06);display:flex;gap:12px;align-items:center"><div style="font:800 15px Inter;color:#8a8f86">₹${price}<div style="font:600 11px Inter">incl. taxes</div></div><div data-k="cta" class="ap-btnp" style="flex:1;background:#0c9b52;color:#fff">Add to cart</div></div></div>`);
    },
    login({ title = 'Pehle account banao', steps = 4 } = {}) {
      return el(`<div class="ap-s" style="background:#0d0d10;color:#fff">${sb('#fff')}
        <div style="padding:10px 22px"><div class="ap-row" style="justify-content:space-between"><span style="font:900 20px Inter">‹</span><span style="font:700 13px Inter;color:#ff6b62" data-k="stepn">STEP 1 / ${steps}</span></div>
          <div style="height:6px;border-radius:3px;background:#2a2a30;margin-top:14px;overflow:hidden"><div data-k="prog" style="height:100%;width:25%;background:#e3261d"></div></div>
          <div style="font:900 30px Inter;margin-top:22px;letter-spacing:-.02em;line-height:1.05">${title}</div><div style="font:600 14px Inter;color:#8a8a95;margin-top:8px">Order karne ke liye sign up zaroori hai</div>
          <div class="ap-lab" style="color:#777">Email</div><div class="ap-in" data-k="email" style="background:#1b1b21;color:#666"><span data-k="emailt" style="color:#fff"></span><i class="cr"></i></div>
          <div class="ap-lab" style="color:#777">Password (8+ chars, 1 symbol)</div><div class="ap-in" data-k="pass" style="background:#1b1b21;color:#666"><span data-k="passt" style="color:#fff;letter-spacing:.2em"></span><i class="cr"></i></div>
          <div class="ap-lab" style="color:#777">Confirm password</div><div class="ap-in" data-k="pass2" style="background:#1b1b21"><span data-k="pass2t" style="color:#fff;letter-spacing:.2em"></span></div>
          <div data-k="err" style="margin-top:10px;font:700 13px Inter;color:#ff6b62;opacity:0">✕ Password must contain a symbol</div>
          <div class="ap-lab" style="color:#777">Verify you're human</div><div data-k="cap" style="height:64px;border-radius:14px;background:repeating-linear-gradient(115deg,#26262d 0 8px,#1b1b21 8px 16px);display:flex;align-items:center;justify-content:center;font:italic 900 26px Georgia;color:#8a8a95;letter-spacing:.3em">x7Gq2</div></div>
        <div data-k="cta" class="ap-btnp" style="position:absolute;left:22px;right:22px;bottom:30px;background:#e3261d;color:#fff">Create account →</div></div>`);
    },
    cart({ items = [['milk', 'Fresh Toned Milk', '1 L', 60], ['bread', 'Brown Bread', '400 g', 50]], hideFees = true } = {}) {
      const tot = items.reduce((a, x) => a + x[3], 0);
      return el(`<div class="ap-s" style="background:#faf7f0">${sb()}
        <div style="padding:6px 20px" class="ap-row"><span style="font:900 22px Inter;flex:1">My Cart</span><span class="ap-chip" style="background:#e6f7ec;color:#0a7d43">⚡ 10 min</span></div>
        <div data-k="coupon" style="margin:8px 20px 0;border-radius:14px;background:repeating-linear-gradient(90deg,#ffd21f 0 14px,#ffcc00 14px 28px);padding:12px 14px;font:800 14px Inter;color:#3b2300">🏷️ ₹30 OFF on orders above ₹199</div>
        <div class="ap-card" style="margin:12px 20px 0;padding:4px 14px">${items.map(([k, n, s, p], i) => `<div class="ap-li" data-k="it${i}"><img src="${IMG[k]}"/><div style="flex:1;font:800 15px Inter">${n}<div style="font:600 12px Inter;color:#8a8f86">${s}</div></div><div style="text-align:right"><div class="ap-step"><i>−</i><b data-k="q${i}">1</b><i>+</i></div><div style="font:800 14px Inter;margin-top:6px">₹${p}</div></div></div>`).join('')}</div>
        <div class="ap-card ap-bill" style="margin:12px 20px 0;padding:10px 16px"><div style="font:800 15px Inter">Bill details</div><div><span>Item total</span><span data-k="itot">₹${tot}</span></div><div data-k="fees" style="color:#b0b0b0;${hideFees ? '' : ''}"><span>Delivery & fees</span><span data-k="feev">${hideFees ? 'calculated later' : '₹75'}</span></div><div style="border-top:1px dashed #ddd;margin-top:4px;font:900 17px Inter"><span>To pay</span><span data-k="topay">₹${tot}</span></div></div>
        <div style="position:absolute;left:0;right:0;bottom:0;padding:14px 20px 28px;background:#fff;box-shadow:0 -6px 20px rgba(0,0,0,.06)"><div data-k="cta" class="ap-btnp" style="background:#0c9b52;color:#fff">Proceed to checkout · ₹${tot}</div></div></div>`);
    },
    address() {
      return el(`<div class="ap-s" style="background:#fff">
        <div style="height:330px;position:relative;background:#e9eef2;overflow:hidden"><svg width="390" height="330" viewBox="0 0 390 330"><g stroke="#fff" stroke-width="16" fill="none"><path d="M-10 90 L400 130"/><path d="M120 -10 L160 340"/><path d="M-10 250 L400 210"/><path d="M290 -10 L250 340"/></g><g fill="#cfe8d6"><rect x="10" y="150" width="90" height="60" rx="6"/><rect x="180" y="20" width="60" height="70" rx="6"/></g><g fill="#dfe3ea"><rect x="185" y="150" width="50" height="45" rx="5"/><rect x="300" y="240" width="80" height="70" rx="6"/></g></svg>
          <div style="position:absolute;left:0;right:0;top:0">${sb()}</div>
          <svg data-k="pin" style="position:absolute;left:174px;top:110px" width="42" height="56" viewBox="0 0 42 56"><path d="M21 55C21 55 2 32 2 20a19 19 0 0 1 38 0c0 12-19 35-19 35z" fill="#e3261d"/><circle cx="21" cy="20" r="7" fill="#fff"/></svg>
          <div data-k="pulse" style="position:absolute;left:175px;top:150px;width:40px;height:16px;border-radius:50%;background:rgba(227,38,29,.3)"></div></div>
        <div style="position:absolute;left:0;right:0;top:300px;bottom:0;background:#fff;border-radius:26px 26px 0 0;padding:20px;box-shadow:0 -8px 24px rgba(0,0,0,.08)">
          <div style="font:900 22px Inter">Delivery address</div>
          <div class="ap-row" style="gap:8px;margin-top:10px"><span class="ap-chip" style="background:#111;color:#fff">🏠 Home</span><span class="ap-chip" style="background:#f2f3f5">💼 Work</span><span class="ap-chip" style="background:#f2f3f5">+ New</span></div>
          <div class="ap-lab">Flat / House no.</div><div class="ap-in" data-k="flat"><span data-k="flatt"></span><i class="cr"></i></div>
          <div class="ap-lab">Area / Street</div><div class="ap-in" data-k="area"><span data-k="areat"></span><i class="cr"></i></div>
          <div class="ap-lab">Pincode</div><div class="ap-in" data-k="pin2"><span data-k="pint"></span><i class="cr"></i></div></div>
        ${kb()}</div>`);
    },
    slot() {
      const D = ['Aaj', 'Kal', 'Sat', 'Sun'], T = ['9–11 pm', '11 pm–1 am', '7–9 am', '9–11 am'];
      return el(`<div class="ap-s" style="background:#f4f1ff">${sb()}
        <div style="padding:6px 20px"><div style="font:900 24px Inter;color:#2b1a8a">Delivery slot</div><div style="font:600 14px Inter;color:#6f62b8;margin-top:4px">Kab chahiye?</div>
          <div class="ap-row" style="gap:10px;margin-top:16px">${D.map((d, i) => `<div data-k="d${i}" style="width:76px;height:84px;border-radius:18px;background:${i === 1 ? '#5b3df5' : '#fff'};color:${i === 1 ? '#fff' : '#2b1a8a'};display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 18px Inter;box-shadow:0 4px 12px rgba(91,61,245,.12)">${d}<small style="font:600 12px Inter;opacity:.8">${12 + i} Dec</small></div>`).join('')}</div>
          <div style="margin-top:18px">${T.map((t, i) => `<div data-k="t${i}" style="height:62px;border-radius:16px;background:#fff;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font:800 16px Inter;color:#2b1a8a;border:2px solid ${i === 2 ? '#5b3df5' : 'transparent'}">${t}<span style="width:22px;height:22px;border-radius:11px;border:3px solid #5b3df5;box-sizing:border-box;background:${i === 2 ? '#5b3df5' : '#fff'}"></span></div>`).join('')}</div></div>
        <div data-k="cta" class="ap-btnp" style="position:absolute;left:20px;right:20px;bottom:30px;background:#5b3df5;color:#fff">Confirm slot</div></div>`);
    },
    payment({ itemTotal = 110, fees = [['Delivery fee', 40], ['Handling fee', 15], ['Small cart fee', 20]] } = {}) {
      const tot = itemTotal + fees.reduce((a, f) => a + f[1], 0);
      const upi = [['#5f259f', 'UPI A'], ['#1a73e8', 'UPI B'], ['#00baf2', 'UPI C'], ['#111', 'Card']];
      return el(`<div class="ap-s" style="background:#eef1f8">
        <div style="background:#0b1533;color:#fff;padding-bottom:22px">${sb('#fff')}<div style="padding:8px 20px"><div style="font:700 13px Inter;opacity:.7">PAYMENT · STEP 5 / 5</div><div class="ap-row" style="margin-top:6px"><span style="font:900 26px Inter;flex:1">To pay</span><span data-k="total" style="font:900 34px Inter">₹${itemTotal}</span></div></div></div>
        <div class="ap-card" style="margin:-12px 20px 0;padding:16px"><div style="font:800 15px Inter;margin-bottom:12px">Pay using</div><div class="ap-row" style="gap:10px">${upi.map(([c, n]) => `<div style="flex:1;text-align:center;font:700 11px Inter"><div style="height:52px;border-radius:14px;background:${c};margin-bottom:6px;display:flex;align-items:center;justify-content:center;color:#fff;font:900 16px Inter">${n.split(' ')[0] === 'Card' ? '💳' : '◆'}</div>${n}</div>`).join('')}</div></div>
        <div class="ap-card ap-bill" style="margin:12px 20px 0;padding:12px 16px"><div style="font:800 15px Inter">Bill details</div><div><span>Item total</span><span>₹${itemTotal}</span></div>${fees.map(([n, v], i) => `<div data-k="f${i}" style="color:#e3261d;font-weight:800;opacity:0"><span>+ ${n}</span><span>₹${v}</span></div>`).join('')}<div style="border-top:1px dashed #ccd;margin-top:4px;font:900 18px Inter"><span>Grand total</span><span data-k="grand">₹${itemTotal}</span></div></div>
        <div data-k="cta" class="ap-btnp" style="position:absolute;left:20px;right:20px;bottom:30px;background:#0b1533;color:#fff">Pay ₹<span data-k="paytot">${itemTotal}</span></div><b data-k="fin" style="display:none">${tot}</b></div>`);
    },
    success() {
      return el(`<div class="ap-s" style="background:#0c9b52;color:#fff">${sb('#fff')}
        <div style="position:absolute;left:0;right:0;top:120px;text-align:center"><svg data-k="tick" width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="68" fill="#fff"/><path data-k="tickp" d="M42 78 L66 102 L110 52" stroke="#0c9b52" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
          <div style="font:900 30px Inter;margin-top:18px">Order placed!</div><div style="font:600 15px Inter;opacity:.85;margin-top:6px">Arriving in 9 min · #DX4821</div></div>
        <div style="position:absolute;left:20px;right:20px;top:420px;height:120px;border-radius:20px;background:rgba(255,255,255,.14);overflow:hidden"><svg width="350" height="120"><path d="M20 90 C100 20 220 120 330 40" stroke="rgba(255,255,255,.6)" stroke-width="4" stroke-dasharray="8 8" fill="none"/></svg><span data-k="rider" style="position:absolute;left:10px;top:62px;font-size:34px">🛵</span><span style="position:absolute;right:14px;top:18px;font-size:28px">🏠</span></div>
        <div data-k="sheet" style="position:absolute;left:0;right:0;bottom:0;height:290px;background:#fff;color:#111;border-radius:28px 28px 0 0;padding:22px;box-sizing:border-box">
          <div style="width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 16px"></div><div style="font:900 21px Inter">Agli baar fast checkout?</div><div style="font:600 14px Inter;color:#777;margin-top:6px">Account banao — address aur cart yaad rahega.</div>
          <div class="ap-row" style="gap:10px;margin-top:20px"><div data-k="yes" class="ap-btnp" style="flex:1;background:#0c9b52;color:#fff">Haan, banao</div><div data-k="no" class="ap-btnp" style="flex:1;background:#f2f3f5;color:#111">Abhi nahi</div></div></div></div>`);
    },
    // ------------------------------------------------------------------ interactions (all seek-safe: built from tweens)
    /** a finger tap: press scale + ripple at the element's centre (ripple lives in `layer`, defaults to the element) */
    tap(tl, target, t, { layer = null, color = 'rgba(255,255,255,.6)' } = {}) {
      const e = typeof target === 'string' ? document.querySelector(target) : target; if (!e) return;
      const host = layer || e; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const r = document.createElement('i'); r.className = 'ap-rip'; r.style.background = color; host.appendChild(r);
      const x = layer ? e.offsetLeft + e.offsetWidth / 2 : e.offsetWidth / 2, y = layer ? e.offsetTop + e.offsetHeight / 2 : e.offsetHeight / 2;
      gsap.set(r, { left: x, top: y });
      tl.fromTo(e, { scale: 1 }, { scale: 0.93, duration: 0.07, ease: 'power2.out', yoyo: true, repeat: 1 }, t);
      tl.fromTo(r, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: 7, duration: 0.45, ease: 'power2.out' }, t);
    },
    /** type text into an input part (text span + caret) */
    type(tl, root, key, text, t, dur, { mask = false } = {}) {
      const s = APP.q(root, key + 't') || APP.q(root, key), box = APP.q(root, key), cr = box && box.querySelector('.cr');
      if (cr) tl.to(cr, { opacity: 1, duration: 0.01, repeat: Math.max(1, Math.round(dur / 0.2)), yoyo: true, repeatDelay: 0.1 }, t);
      if (box) tl.fromTo(box, { borderColor: 'rgba(12,155,82,0)' }, { borderColor: 'rgba(12,155,82,1)', duration: 0.1 }, t);
      MK.drive(tl, t, dur, (lt, p) => { const n = Math.round(p * text.length); s.textContent = mask ? '•'.repeat(n) : text.slice(0, n); });
    },
    /** fly an image along an arc from (x0,y0) to (x1,y1) in its parent's coordinates */
    fly(tl, img, [x0, y0], [x1, y1], t, { dur = 0.6, lift = 220, s0 = 1, s1 = 0.25, spin = 0 } = {}) {
      MK.drive(tl, t, dur, (lt, p) => { const e = gsap.parseEase('power2.in')(p), x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * e - Math.sin(p * Math.PI) * lift; gsap.set(img, { x, y, scale: s0 + (s1 - s0) * p, rotation: spin * p, opacity: p <= 0 || p > 0.97 ? 0 : 1 }); });
    },
    /** push transition between two mounted screens */
    slide(tl, a, b, t, { dir = 1, dur = 0.45 } = {}) {
      const W = 390 * (+b.dataset.scale || 1) + 4;
      tl.fromTo(b, { x: W * dir }, { x: 0, duration: dur, ease: 'power3.inOut' }, t);
      tl.fromTo(a, { x: 0, filter: 'brightness(1)' }, { x: -W * 0.3 * dir, filter: 'brightness(.7)', duration: dur, ease: 'power3.inOut' }, t);
    },
  };
})();
