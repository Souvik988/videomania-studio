// @ts-check
/**
 * App mockups as motion graphics: a phone or a browser whose screen plays a real flow (CSS keyframes, seeked by the
 * rig per frame: rig layer `anim: true`). Flows: store (scroll, tap, add to cart, badge), signup (fields typed one by
 * one, submit, error shake), fee (cart total, a delivery fee slides in, the total jumps), guest (continue as guest,
 * tap, a tick draws itself), success (order placed, confetti), chat (messages arrive). Products are the reel's
 * generated 3D objects when there are any.
 */
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
let n = 0;

/** the flow a line calls for @param {string} text */
export function flowFor(text) {
  const t = text.toLowerCase();
  if (/account|password|sign ?up|login|register|deewar|wall|exam/.test(t)) return 'signup';
  if (/deliver|charge|fee|total|price|surprise|cost|kharcha/.test(t)) return 'fee';
  if (/guest|fix|option|faisla|choose/.test(t)) return 'guest';
  if (/complete|placed|success|done|ho jaaye/.test(t)) return 'success';
  if (/chat|whatsapp|message|reply|poochho/.test(t)) return 'chat';
  return 'store';
}

/**
 * @param {'store' | 'signup' | 'fee' | 'guest' | 'success' | 'chat'} flow
 * @param {{ accent: string, ink?: string, brand?: string, products?: { src: string, name: string }[], dur?: number, wide?: boolean, lines?: string[] }} o
 */
export function appScreen(flow, o) {
  const c = `m${++n}`;
  const A = o.accent, brand = esc(o.brand ?? 'Shotlin');
  const D = Math.max(2.4, o.dur ?? 3.6);
  const at = (/** @type {number} */ f) => `${(f * D).toFixed(2)}s`; // a moment as a share of the scene
  const prods = (o.products?.length ? o.products : [{ src: '', name: 'Milk' }, { src: '', name: 'Bread' }, { src: '', name: 'Eggs' }, { src: '', name: 'Rice' }]).slice(0, 6);
  const W = o.wide ? 860 : 430;
  const base = `.${c}{position:relative;width:100%;height:100%;overflow:hidden;background:#0f0f12;color:#f4f1ea;font-family:Inter,Geist,system-ui,sans-serif}
.${c} *{box-sizing:border-box}
.${c} .bar{height:${o.wide ? 70 : 96}px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 24px 14px;font:700 26px Inter,sans-serif;border-bottom:1px solid #26262c}
.${c} .pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#1c1c22;font:600 18px Inter,sans-serif}
.${c} .btn{height:72px;border-radius:18px;background:${A};color:#160806;display:grid;place-items:center;font:800 26px Inter,sans-serif}
.${c} .field{height:74px;border-radius:14px;background:#18181d;border:1.5px solid #2c2c33;margin:0 0 14px;padding:0 20px;display:flex;align-items:center;font:500 24px Inter,sans-serif;color:#8c8a85;position:relative;overflow:hidden}
.${c} .tap{position:absolute;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;border:4px solid #fff;opacity:0;animation:${c}tap .7s ease-out both}
.${c} .finger{position:absolute;width:64px;height:64px;margin:-10px 0 0 -18px;border-radius:50% 50% 50% 8px;background:rgba(255,255,255,.92);box-shadow:0 8px 20px rgba(0,0,0,.5);transform:rotate(-20deg);opacity:0}
@keyframes ${c}tap{0%{opacity:.9;transform:scale(.3)}100%{opacity:0;transform:scale(1.6)}}
@keyframes ${c}in{from{opacity:0;transform:translateY(40px) scale(.96)}to{opacity:1;transform:none}}
@keyframes ${c}pop{0%{opacity:0;transform:scale(.4)}70%{opacity:1;transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}
@keyframes ${c}type{from{width:0}to{width:var(--w)}}
@keyframes ${c}shake{0%,100%{transform:none}20%{transform:translateX(-16px)}40%{transform:translateX(14px)}60%{transform:translateX(-10px)}80%{transform:translateX(6px)}}
@keyframes ${c}scroll{from{transform:translateY(0)}to{transform:translateY(var(--dy))}}
@keyframes ${c}draw{from{stroke-dashoffset:300}to{stroke-dashoffset:0}}
@keyframes ${c}fade{from{opacity:0}to{opacity:1}}
@keyframes ${c}out{from{opacity:1}to{opacity:0}}
@keyframes ${c}fall{from{transform:translateY(-80px) rotate(0)}to{transform:translateY(900px) rotate(540deg)}}
@keyframes ${c}fing{0%{opacity:0;transform:translate(120px,160px) rotate(-20deg)}30%{opacity:1}80%{opacity:1;transform:translate(0,0) rotate(-20deg)}90%{transform:translate(0,0) scale(.9) rotate(-20deg)}100%{opacity:1;transform:translate(0,0) rotate(-20deg)}}`;
  const finger = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ when) => `<div class="finger" style="left:${x}px;top:${y}px;animation:${c}fing ${(0.7).toFixed(2)}s ease-out ${at(when - 0.18)} both"></div><div class="tap" style="left:${x}px;top:${y}px;animation-delay:${at(when)}"></div>`;
  const img = (/** @type {{ src: string, name: string }} */ p, /** @type {number} */ s) => (p.src ? `<img src="${esc(p.src)}" style="width:${s}px;height:${s}px;object-fit:contain">` : `<div style="width:${s}px;height:${s}px;border-radius:16px;background:${A}33"></div>`);
  let body = '';
  if (flow === 'store') {
    const cols = o.wide ? 3 : 2, cw = (W - 24 * 2 - 16 * (cols - 1)) / cols;
    const grid = prods.map((p, i) => `<div style="width:${cw}px;height:${cw + 92}px;border-radius:20px;background:#17171c;border:1px solid #27272d;padding:14px;animation:${c}in .5s cubic-bezier(.16,1,.3,1) ${at(0.05 + i * 0.05)} both;position:relative">
      <div style="display:grid;place-items:center;height:${cw - 28}px">${img(p, cw - 50)}</div><div style="font:700 21px Inter,sans-serif;margin-top:8px">${esc(p.name)}</div><div style="font:600 19px Inter,sans-serif;color:${A}">₹${(i + 2) * 29}</div>
      ${i === 1 ? `<div style="position:absolute;right:10px;bottom:10px;width:46px;height:46px;border-radius:50%;background:${A};color:#160806;display:grid;place-items:center;font:900 30px Inter,sans-serif;animation:${c}pop .4s ${at(0.62)} both">+</div>` : ''}</div>`).join('');
    body = `<div class="bar"><span>${brand}</span><span class="pill">🛒 <b style="display:inline-block;min-width:16px;animation:${c}pop .35s ${at(0.66)} both">1</b></span></div>
      <div style="padding:18px 24px"><div class="field" style="height:60px;margin:0 0 18px">⌕ Search groceries</div>
      <div style="display:flex;flex-wrap:wrap;gap:16px;--dy:-${o.wide ? 0 : 160}px;animation:${c}scroll ${at(0.4)} cubic-bezier(.45,0,.2,1) ${at(0.15)} both">${grid}</div></div>
      ${finger(o.wide ? 400 : 340, o.wide ? 390 : 520, 0.6)}`;
  } else if (flow === 'signup') {
    const fields = [['Full name', 'Ramesh Kumar'], ['Email', 'ramesh@mail.com'], ['Password', '••••••••'], ['Confirm password', '•••••••']];
    body = `<div class="bar"><span>Checkout</span><span class="pill">Step 1 of 4</span></div>
      <div style="padding:26px 24px;animation:${c}shake .5s ${at(0.86)} both">
      <div style="font:800 34px Inter,sans-serif;margin-bottom:6px">Create an account</div><div style="font:500 20px Inter,sans-serif;color:#8c8a85;margin-bottom:22px">to continue your order</div>
      ${fields.map(([l, v], i) => `<div class="field" style="animation:${c}in .4s ${at(0.04 + i * 0.05)} both"><span style="position:absolute;left:20px;top:8px;font-size:15px">${l}</span>
        <span style="margin-top:20px;color:#f4f1ea;white-space:nowrap;overflow:hidden;display:inline-block;--w:${v.length * 14}px;animation:${c}type ${at(0.12)} steps(${v.length}) ${at(0.2 + i * 0.14)} both">${v}</span></div>`).join('')}
      <div style="height:0;overflow:visible"><div style="color:#ff4a3d;font:600 20px Inter,sans-serif;margin:-4px 0 12px;animation:${c}fade .2s ${at(0.86)} both">✕ Password must have 8 characters</div></div>
      <div class="btn" style="margin-top:30px">Create account</div></div>${finger(o.wide ? 430 : 215, 690, 0.8)}`;
  } else if (flow === 'fee') {
    const items = prods.slice(0, 3);
    body = `<div class="bar"><span>Your cart</span><span class="pill">${items.length} items</span></div>
      <div style="padding:22px 24px">${items.map((p, i) => `<div style="display:flex;align-items:center;gap:16px;height:110px;border-bottom:1px solid #222228;animation:${c}in .4s ${at(0.03 + i * 0.06)} both">${img(p, 80)}<div style="flex:1;font:600 24px Inter,sans-serif">${esc(p.name)}</div><div style="font:700 24px Inter,sans-serif">₹${(i + 2) * 29}</div></div>`).join('')}
      <div style="display:flex;justify-content:space-between;font:500 22px Inter,sans-serif;color:#8c8a85;margin-top:24px"><span>Subtotal</span><span>₹261</span></div>
      <div style="display:flex;justify-content:space-between;font:700 24px Inter,sans-serif;color:#ff4a3d;margin-top:12px;animation:${c}in .45s cubic-bezier(.34,1.56,.64,1) ${at(0.5)} both"><span>Delivery fee</span><span>+ ₹49</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:22px;padding-top:18px;border-top:1px dashed #333"><span style="font:800 30px Inter,sans-serif">Total</span>
        <span style="position:relative;font:900 44px Inter,sans-serif;width:150px;height:56px;text-align:right"><span style="position:absolute;right:0;animation:${c}out .1s ${at(0.62)} both">₹261</span><span style="position:absolute;right:0;color:${A};animation:${c}pop .35s ${at(0.63)} both">₹310</span></span></div>
      <div style="animation:${c}shake .5s ${at(0.64)} both"><div class="btn" style="margin-top:28px">Pay ₹310</div></div></div>`;
  } else if (flow === 'guest') {
    body = `<div class="bar"><span>Checkout</span><span class="pill">1 step</span></div>
      <div style="padding:30px 24px"><div style="font:800 34px Inter,sans-serif;margin-bottom:24px">How do you want to order?</div>
      <div class="btn" style="animation:${c}pop .45s ${at(0.1)} both;box-shadow:0 0 40px ${A}66">Continue as guest</div>
      <div style="height:72px;border-radius:18px;border:1.5px solid #2c2c33;display:grid;place-items:center;font:700 24px Inter,sans-serif;color:#8c8a85;margin-top:16px;animation:${c}in .4s ${at(0.18)} both">Sign in (optional)</div>
      <div style="display:grid;place-items:center;margin-top:60px;animation:${c}fade .2s ${at(0.62)} both"><svg width="170" height="170" viewBox="0 0 170 170"><circle cx="85" cy="85" r="76" fill="none" stroke="${A}" stroke-width="9" stroke-dasharray="300" style="animation:${c}draw .6s ease-out ${at(0.62)} both"/><path d="M52 88 l22 22 l44 -48" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="300" style="animation:${c}draw .5s ease-out ${at(0.72)} both"/></svg>
      <div style="font:800 30px Inter,sans-serif;margin-top:14px">Order placed</div></div></div>${finger(o.wide ? 430 : 215, 270, 0.5)}`;
  } else if (flow === 'success') {
    const conf = Array.from({ length: 22 }, (_, i) => `<i style="position:absolute;left:${(i * 37) % W}px;top:-40px;width:14px;height:22px;border-radius:3px;background:${['#ff6a2b', '#ffd166', '#4ade80', '#60a5fa'][i % 4]};animation:${c}fall ${(1.4 + (i % 5) * 0.2).toFixed(2)}s linear ${at(0.3 + (i % 7) * 0.03)} both"></i>`).join('');
    body = `<div class="bar"><span>${brand}</span><span class="pill">✓ Paid</span></div>
      <div style="display:grid;place-items:center;height:70%;text-align:center"><div><svg width="200" height="200" viewBox="0 0 170 170"><circle cx="85" cy="85" r="76" fill="${A}22" stroke="${A}" stroke-width="9" stroke-dasharray="300" style="animation:${c}draw .6s ease-out ${at(0.1)} both"/><path d="M52 88 l22 22 l44 -48" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="300" style="animation:${c}draw .5s ease-out ${at(0.25)} both"/></svg>
      <div style="font:900 40px Inter,sans-serif;margin-top:16px;animation:${c}in .4s ${at(0.3)} both">Order placed!</div><div style="font:500 22px Inter,sans-serif;color:#8c8a85;margin-top:8px;animation:${c}in .4s ${at(0.38)} both">Arriving in 25 min</div></div></div>${conf}`;
  } else { // chat
    const lines = (o.lines?.length ? o.lines : ['Order kaise karu?', 'Website pe account banana padega', 'Rehne do bhai']).slice(0, 4);
    body = `<div class="bar" style="background:#0b3b2e"><span>Customer</span><span class="pill" style="background:#ffffff22">online</span></div>
      <div style="padding:22px 20px;display:flex;flex-direction:column;gap:14px">${lines.map((l, i) => `<div style="align-self:${i % 2 ? 'flex-end' : 'flex-start'};max-width:80%;padding:16px 20px;border-radius:22px;${i % 2 ? `background:${A};color:#160806;border-bottom-right-radius:6px` : 'background:#1d1d23;border-bottom-left-radius:6px'};font:600 24px Inter,sans-serif;animation:${c}pop .35s ${at(0.08 + i * 0.22)} both">${esc(l)}</div>`).join('')}</div>`;
  }
  return `<style>${base}</style><div class="${c}">${body}</div>`;
}

/**
 * The device around the screen. @param {string} screen @param {{ wide?: boolean, accent: string }} o
 * @returns {{ html: string, w: number, h: number }}
 */
export function device(screen, o) {
  if (o.wide) {
    const w = 900, h = 620;
    return { w, h, html: `<div style="width:${w}px;height:${h}px;border-radius:22px;background:#0f0f12;border:1.5px solid #34343b;box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 60px ${o.accent}22;overflow:hidden;display:flex;flex-direction:column">
      <div style="height:46px;display:flex;align-items:center;gap:9px;padding:0 18px;background:#18181d;border-bottom:1px solid #2a2a30"><i style="width:13px;height:13px;border-radius:50%;background:#ff5f57"></i><i style="width:13px;height:13px;border-radius:50%;background:#febc2e"></i><i style="width:13px;height:13px;border-radius:50%;background:#28c840"></i><span style="margin-left:16px;flex:1;height:28px;border-radius:8px;background:#0f0f12;font:500 16px Inter,sans-serif;color:#77757a;display:flex;align-items:center;padding:0 12px">shotlin.com/checkout</span></div>
      <div style="flex:1;position:relative">${screen}</div></div>` };
  }
  const w = 470, h = 960;
  return { w, h, html: `<div style="width:${w}px;height:${h}px;border-radius:64px;background:#060607;padding:14px;box-shadow:0 0 0 2px #3a3a42,0 50px 100px rgba(0,0,0,.65),0 0 70px ${o.accent}26">
    <div style="position:relative;width:100%;height:100%;border-radius:52px;overflow:hidden">${screen}<div style="position:absolute;left:50%;top:14px;width:120px;height:34px;margin-left:-60px;border-radius:20px;background:#000"></div></div></div>` };
}
