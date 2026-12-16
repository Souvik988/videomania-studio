// @ts-check
/**
 * The motion-graphics scene kit: one page per beat of a script, made from what the beat says it is
 * ({ type: "kinetic" | "stat" | "laptop" | "phone" | "list" | "versus" | "quote" | "search" | "chat" | "image", … }).
 * Every page is self-contained (CSS animations + a tiny `window.film.frame(t)` that seeks them, counts numbers up and
 * types text), so Studio seeks and renders it frame-exact. Something new lands every ~1–1.5 s inside a scene; the
 * top 62% of the frame holds the graphics, the lower part is left to the narrator (the mascot) and the captions.
 */

const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
const r2 = (/** @type {number} */ x) => Math.round(x * 100) / 100;

/** Colour sets: one per video keeps a reel coherent and the batch varied. */
export const PALETTES = {
  ember: { bg: '#0b0a0c', ink: '#fff4ea', a: '#ff5a1f', b: '#ffd166', c: '#ff2d55', glow: 'rgba(255,90,31,.45)' },
  electric: { bg: '#05070f', ink: '#eef4ff', a: '#2f7bff', b: '#7fd4ff', c: '#b16cff', glow: 'rgba(47,123,255,.5)' },
  lime: { bg: '#0b0d08', ink: '#f6ffe9', a: '#c6ff3d', b: '#3dffd0', c: '#ff3b6b', glow: 'rgba(198,255,61,.35)' },
  royal: { bg: '#0c0816', ink: '#f7f2ff', a: '#8b5cf6', b: '#ffcf33', c: '#ff5c8a', glow: 'rgba(139,92,246,.5)' },
  mint: { bg: '#06100d', ink: '#ecfff8', a: '#19e3a1', b: '#ffe14d', c: '#ff6a3d', glow: 'rgba(25,227,161,.4)' },
};

/** The page runtime: seek CSS animations; [data-count] count up; [data-type] type out. */
const RUNTIME = `<script>
const clamp=(x)=>Math.max(0,Math.min(1,x)),ease=(x)=>1-Math.pow(1-x,3);
window.film={async frame(t){
await Promise.all([...document.images].map(i=>i.decode?i.decode().catch(()=>{}):0));
for(const a of document.getAnimations()){a.pause();a.currentTime=t*1000}
for(const e of document.querySelectorAll('[data-count]')){const to=+e.dataset.count,at=+e.dataset.at||0,d=+e.dataset.dur||1,dec=+e.dataset.dec||0;const v=to*ease(clamp((t-at)/d));e.textContent=(e.dataset.pre||'')+v.toLocaleString('en-IN',{minimumFractionDigits:dec,maximumFractionDigits:dec})+(e.dataset.suf||'')}
for(const e of document.querySelectorAll('[data-type]')){const at=+e.dataset.at||0,cps=+e.dataset.cps||16,s=e.dataset.type;e.textContent=s.slice(0,Math.max(0,Math.floor((t-at)*cps)));}
}};
</script>`;

/** Shared look: background glow, grid, grain, the label pill, the pop and slide moves. @param {any} p @param {{ w: number, h: number }} st */
const base = (p, st) => `
*{box-sizing:border-box}
html,body{margin:0;width:${st.w}px;height:${st.h}px;overflow:hidden;background:${p.bg};color:${p.ink};font-family:'Poppins','Montserrat','Inter','Arial Black',sans-serif}
.bg{position:absolute;inset:0;background:radial-gradient(60% 40% at 30% 22%,${p.glow},transparent 70%),radial-gradient(50% 35% at 80% 60%,${p.glow.replace(/[\d.]+\)$/, '.18)')},transparent 70%),${p.bg};animation:drift 9s linear both}
.grid{position:absolute;inset:-10%;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:${Math.round(st.w / 12)}px ${Math.round(st.w / 12)}px;mask-image:radial-gradient(70% 55% at 50% 35%,#000,transparent);animation:gridmove 12s linear both}
.grain{position:absolute;inset:0;opacity:.09;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.stage{position:absolute;left:6%;right:6%;top:9%;height:56%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(st.h * 0.02)}px;text-align:center}
.pill{display:inline-block;padding:.45em 1.1em;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);font:700 ${Math.round(st.w * 0.028)}px/1 'Inter',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:${p.b};backdrop-filter:blur(6px)}
.big{font-weight:900;font-size:${Math.round(st.w * 0.115)}px;line-height:.98;letter-spacing:-.03em;text-transform:uppercase}
.mid{font-weight:800;font-size:${Math.round(st.w * 0.07)}px;line-height:1.05;letter-spacing:-.02em}
.small{font-weight:600;font-size:${Math.round(st.w * 0.04)}px;line-height:1.25;opacity:.85}
.acc{color:${p.a};text-shadow:0 0 28px ${p.glow},0 6px 0 rgba(0,0,0,.35)}
.acc2{color:${p.b}}
.hot{color:${p.c}}
.pop{animation:pop .5s cubic-bezier(.2,1.6,.4,1) both}
.rise{animation:rise .55s cubic-bezier(.22,1,.36,1) both}
.slideL{animation:slideL .6s cubic-bezier(.22,1,.36,1) both}
.slideR{animation:slideR .6s cubic-bezier(.22,1,.36,1) both}
.sweep{position:relative;display:inline-block}
.sweep::after{content:"";position:absolute;left:-2%;right:-2%;bottom:.06em;height:.22em;background:${p.a};z-index:-1;transform-origin:left;animation:sweep .5s ease-out both;animation-delay:inherit}
@keyframes pop{0%{opacity:0;transform:scale(.55) rotate(-4deg)}60%{opacity:1;transform:scale(1.08) rotate(1deg)}100%{transform:scale(1) rotate(0)}}
@keyframes rise{from{opacity:0;transform:translateY(40px);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
@keyframes slideL{from{opacity:0;transform:translateX(-120px)}to{opacity:1;transform:none}}
@keyframes slideR{from{opacity:0;transform:translateX(120px)}to{opacity:1;transform:none}}
@keyframes sweep{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes drift{from{transform:scale(1)}to{transform:scale(1.12)}}
@keyframes gridmove{from{transform:translateY(0)}to{transform:translateY(${Math.round(st.w / 12)}px)}}
@keyframes flash{0%{opacity:.9}100%{opacity:0}}
@keyframes scrollUp{from{transform:translateY(0)}to{transform:translateY(var(--scroll,-30%))}}
@keyframes zoomIn{from{transform:scale(1.0)}to{transform:scale(1.15)}}
.flash{position:absolute;inset:0;background:#fff;mix-blend-mode:overlay;animation:flash .25s ease-out both;pointer-events:none}
`;

const d = (/** @type {number} */ s) => `style="animation-delay:${r2(s)}s"`;
/** Times for n things across a scene: the first at .1 s, then evenly over the first ~65%. */
const beatsOf = (/** @type {number} */ n, /** @type {number} */ dur) => Array.from({ length: n }, (_, i) => r2(0.1 + (n > 1 ? i * Math.min(1.4, (dur * 0.65) / (n - 1)) : 0)));
/** A phrase with *stars* marked as accent words. */
const marked = (/** @type {string} */ s, cls = 'acc') => esc(s).replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`);

/**
 * One scene page. @param {any} sc the beat's scene @param {{ w: number, h: number, dur: number, palette: keyof PALETTES | string,
 *   asset?: (src: string) => string }} o  asset: the path the page uses for a file of the film (relative to the page)
 */
export function scenePage(sc, o) {
  const p = PALETTES[/** @type {keyof PALETTES} */ (o.palette)] ?? PALETTES.ember;
  const st = { w: o.w, h: o.h }, dur = Math.max(1, o.dur);
  const A = o.asset ?? ((/** @type {string} */ s) => s);
  const type = String(sc?.type ?? 'kinetic');
  const pill = sc?.pill ? `<div class="pill rise" ${d(0.05)}>${esc(sc.pill)}</div>` : '';
  let body = '', extra = '';
  if (type === 'stat') {
    const v = Number(String(sc.value ?? 0).replace(/[^\d.]/g, '')) || 0;
    const dec = String(sc.value ?? '').includes('.') ? 1 : 0;
    body = `${pill}<div class="big acc pop" ${d(0.2)} style="font-size:${Math.round(o.w * 0.24)}px;animation-delay:.2s"><span data-count="${v}" data-at="0.25" data-dur="1.2" data-dec="${dec}" data-pre="${esc(sc.prefix ?? '')}" data-suf="${esc(sc.suffix ?? '')}">0</span></div>
      <div class="mid rise" ${d(1.3)}>${marked(sc.label ?? '', 'acc2')}</div>${sc.source ? `<div class="small rise" ${d(1.8)} style="opacity:.5;font-size:${Math.round(o.w * 0.026)}px">${esc(sc.source)}</div>` : ''}`;
  } else if (type === 'laptop' || type === 'phone') {
    const img = sc.src ? A(sc.src) : '';
    const phone = type === 'phone';
    const fw = phone ? o.w * 0.42 : o.w * 0.84, fh = phone ? fw * 2.05 : fw * 0.62;
    extra = `.dev{position:relative;width:${fw}px;height:${fh}px;border-radius:${phone ? fw * 0.13 : 18}px;background:#111;border:${phone ? 12 : 14}px solid #1d1d22;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px ${p.glow};overflow:hidden;animation:devIn .8s cubic-bezier(.22,1,.36,1) both}
      .dev img{width:100%;display:block;animation:scrollUp ${r2(dur)}s linear both;--scroll:${phone ? '-28%' : '-18%'}}
      .base{width:${o.w * 0.94}px;height:${Math.round(o.w * 0.03)}px;border-radius:0 0 30px 30px;background:linear-gradient(#2a2a30,#141417);margin-top:-4px;animation:rise .8s both}
      .tag{position:absolute;padding:.5em .9em;border-radius:14px;background:${p.a};color:#111;font:800 ${Math.round(o.w * 0.034)}px/1.1 'Inter',sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4)}
      @keyframes devIn{from{opacity:0;transform:perspective(1400px) rotateX(18deg) translateY(80px) scale(.9)}to{opacity:1;transform:perspective(1400px) rotateX(0) scale(1)}}`;
    const tags = (Array.isArray(sc.tags) ? sc.tags : []).slice(0, 3).map((/** @type {string} */ t, /** @type {number} */ i) => `<div class="tag pop" style="animation-delay:${r2(1 + i * 1.1)}s;${i % 2 ? 'right' : 'left'}:${4 + i * 3}%;top:${18 + i * 22}%">${esc(t)}</div>`).join('');
    body = `${pill}${sc.title ? `<div class="mid rise" ${d(0.15)}>${marked(sc.title)}</div>` : ''}<div style="position:relative;display:flex;flex-direction:column;align-items:center"><div class="dev">${img ? `<img src="${esc(img)}">` : ''}</div>${phone ? '' : '<div class="base"></div>'}</div>${tags}`;
  } else if (type === 'list') {
    const items = (Array.isArray(sc.items) ? sc.items : []).slice(0, 5);
    const t = beatsOf(items.length, dur);
    const mark = sc.mark === 'x' ? `<b class="hot">✕</b>` : `<b class="acc">✓</b>`;
    extra = `.li{display:flex;align-items:center;gap:.6em;width:100%;padding:.55em .8em;border-radius:18px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);text-align:left}`;
    body = `${pill}${sc.title ? `<div class="mid rise" ${d(0.05)}>${marked(sc.title)}</div>` : ''}<div style="display:flex;flex-direction:column;gap:${Math.round(o.h * 0.014)}px;width:100%">${items.map((/** @type {string} */ it, /** @type {number} */ i) => `<div class="li mid slideL" style="font-size:${Math.round(o.w * 0.05)}px;animation-delay:${t[i] + 0.4}s">${mark}<span>${marked(it, 'acc2')}</span></div>`).join('')}</div>`;
  } else if (type === 'versus') {
    const L = sc.left ?? {}, R = sc.right ?? {};
    extra = `.vs{display:grid;grid-template-columns:1fr 1fr;gap:4%;width:100%}.card{padding:1em .7em;border-radius:26px;min-height:${Math.round(o.h * 0.3)}px;display:flex;flex-direction:column;gap:.5em;justify-content:center}.card.l{background:rgba(255,45,85,.12);border:2px solid ${p.c}}.card.r{background:rgba(255,255,255,.06);border:2px solid ${p.a};box-shadow:0 0 40px ${p.glow}}.vsb{position:absolute;left:50%;top:58%;translate:-50% -50%;width:${Math.round(o.w * 0.14)}px;height:${Math.round(o.w * 0.14)}px;border-radius:50%;background:${p.b};color:#111;display:grid;place-items:center;font:900 ${Math.round(o.w * 0.05)}px/1 'Inter';box-shadow:0 0 30px ${p.glow}}`;
    body = `${pill}<div class="vs"><div class="card l slideL" ${d(0.2)}><div class="mid hot">${esc(L.title ?? 'Myth')}</div><div class="small">${marked(L.text ?? '')}</div></div><div class="card r slideR" ${d(1.4)}><div class="mid acc">${esc(R.title ?? 'Sach')}</div><div class="small">${marked(R.text ?? '', 'acc2')}</div></div></div><div class="vsb pop" ${d(0.9)}>VS</div>`;
  } else if (type === 'search') {
    const res = (Array.isArray(sc.results) ? sc.results : []).slice(0, 3);
    extra = `.sbar{width:100%;display:flex;align-items:center;gap:.6em;padding:.7em 1em;border-radius:999px;background:#fff;color:#222;font:600 ${Math.round(o.w * 0.045)}px/1.2 'Inter',sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5),0 0 50px ${p.glow};text-align:left}.res{width:100%;padding:.7em 1em;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);text-align:left;font:600 ${Math.round(o.w * 0.036)}px/1.3 'Inter',sans-serif}.res b{display:block;color:${p.b};font-size:1.05em}.cur{display:inline-block;width:3px;height:1.1em;background:#222;animation:blink .8s steps(2) infinite;vertical-align:middle}@keyframes blink{50%{opacity:0}}`;
    const q = String(sc.query ?? '');
    const qEnd = 0.4 + q.length / 16;
    body = `${pill}<div class="sbar rise" ${d(0.1)}>🔍 <span data-type="${esc(q)}" data-at="0.4" data-cps="16"></span><span class="cur"></span></div>${res.map((/** @type {any} */ r, /** @type {number} */ i) => `<div class="res rise" style="animation-delay:${r2(qEnd + 0.3 + i * 0.7)}s"><b>${esc(r.title ?? r)}</b>${esc(r.note ?? '')}</div>`).join('')}`;
  } else if (type === 'chat') {
    const msgs = (Array.isArray(sc.messages) ? sc.messages : []).slice(0, 5);
    const t = beatsOf(msgs.length, dur);
    extra = `.msgs{width:100%;display:flex;flex-direction:column;gap:.5em}.m{max-width:78%;padding:.6em .9em;border-radius:22px;font:600 ${Math.round(o.w * 0.04)}px/1.3 'Inter',sans-serif;text-align:left}.m.them{align-self:flex-start;background:#20232b;border-bottom-left-radius:6px}.m.me{align-self:flex-end;background:${p.a};color:#111;border-bottom-right-radius:6px}`;
    body = `${pill}${sc.title ? `<div class="mid rise" ${d(0.05)}>${marked(sc.title)}</div>` : ''}<div class="msgs">${msgs.map((/** @type {any} */ m, /** @type {number} */ i) => `<div class="m ${m.from === 'me' ? 'me slideR' : 'them slideL'}" style="animation-delay:${t[i] + 0.3}s">${esc(m.text)}</div>`).join('')}</div>`;
  } else if (type === 'image') {
    extra = `.ph{position:absolute;inset:0;overflow:hidden}.ph img{width:100%;height:100%;object-fit:cover;animation:zoomIn ${r2(dur)}s linear both}.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15) 0%,rgba(0,0,0,.05) 45%,${p.bg} 92%)}`;
    body = `${pill}${sc.title ? `<div class="big rise" ${d(0.3)} style="text-shadow:0 8px 30px rgba(0,0,0,.7)">${marked(sc.title)}</div>` : ''}`;
    if (sc.overlay) return page(p, st, `${extra}html,body{background:transparent!important}.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,rgba(0,0,0,0) 40%,rgba(0,0,0,0) 60%,rgba(0,0,0,.55) 100%)}`, `<div class="shade"></div><div class="stage">${body}</div><div class="flash"></div>`);
    return page(p, st, extra, `${sc.src ? `<div class="ph"><img src="${esc(A(sc.src))}"></div>` : ''}<div class="grain"></div><div class="stage">${body}</div><div class="flash"></div>`);
  } else if (type === 'quote') {
    body = `${pill}<div class="mid pop" style="font-size:${Math.round(o.w * 0.2)}px;line-height:.6;color:${p.a};opacity:.9">“</div><div class="mid rise" ${d(0.25)} style="font-size:${Math.round(o.w * 0.068)}px">${marked(sc.text ?? '')}</div>${sc.by ? `<div class="small rise" ${d(1.2)}>— ${esc(sc.by)}</div>` : ''}`;
  } else {
    /* kinetic: the words punch in one by one, *stars* in the accent colour, a hard last word */
    const words = (Array.isArray(sc.words) ? sc.words : String(sc.text ?? '').split(/\s+/)).filter(Boolean).slice(0, 9);
    const t = beatsOf(words.length, Math.min(dur, 4.5));
    const size = words.length <= 3 ? 0.16 : words.length <= 5 ? 0.12 : 0.095;
    body = `${pill}<div class="big" style="font-size:${Math.round(o.w * size)}px;display:flex;flex-wrap:wrap;justify-content:center;gap:0 .25em">${words.map((/** @type {string} */ w, /** @type {number} */ i) => `<span class="pop ${/^\*.*\*$/.test(w) ? 'acc' : i === words.length - 1 ? 'acc2' : ''}" style="animation-delay:${t[i]}s">${esc(w.replace(/^\*|\*$/g, ''))}</span>`).join('')}</div>${sc.sub ? `<div class="small rise" ${d(t[t.length - 1] + 0.5)}>${marked(sc.sub, 'acc2')}</div>` : ''}`;
  }
  return page(p, st, extra, `<div class="bg"></div><div class="grid"></div><div class="grain"></div><div class="stage">${body}</div><div class="flash"></div>`);
}

/** @param {any} p @param {{ w: number, h: number }} st @param {string} extra @param {string} inner */
function page(p, st, extra, inner) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${base(p, st)}${extra}</style></head><body>${inner}${RUNTIME}</body></html>\n`;
}
