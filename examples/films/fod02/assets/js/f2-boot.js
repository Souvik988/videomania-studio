// fod02 — boot: pictures decoded before the first captured frame, scenes built lazily and their GPU memory released when they leave
(function () {
  T3.preload(['biryani', 'butter', 'dosa', 'lassi', 'paneer', 'oldmenu', 'plate_floor', 'plate_kitchen', 'plate_night', 'plate_city', 'plate_home', 'table5', 'pos', 'spike', 'standee', 'bell', 'cash', 'crumple', 'printer', 'g-couple', 'g-aman-phone', 'g-riya-phone', 'g-riya-call', 'g-aman-pay', 'receipt', 'magnifier', 'clock', 'ticket', 'menu', 'scooter', 'sharmaji', 'rider', 'ev-board', 'coin', 'notes', 'shotlin-bolt', 'm-wow', 'm-present', 'm-clever', 'm-thumbs']);
  const reg = {};
  let ready = false, lastT = 0;
  const q = (s) => document.querySelector(s);
  const say = (id, w, e) => console.error(`[G3 ${id} ${w}]`, e && e.message, ((e && e.stack) || '').split('\n').slice(1, 4).join(' '));
  const build = (s) => {
    if (s.raw) return;
    const n = T3.stages.length;
    s.raw = () => {};
    try {
      s.raw = s.make({ q, c: (k) => q(`#${s.id}-${k}`).getContext('2d'), el: (k) => q(`#${s.id}-${k}`), tl: s.tl, id: s.id, DUR: s.DUR, T: F2.T(s.id) });
    } catch (e) { say(s.id, 'setup', e); }
    s.stages = T3.stages.slice(n);
    T3.late.splice(0).forEach((f) => f());
  };
  const draw = (s, lt) => {
    if (Math.abs(lt - s.last) < 1e-4) return;
    s.last = lt;
    try { s.raw(lt); } catch (e) { say(s.id, '@' + lt.toFixed(2), e); }
  };
  const free = (s) => {
    (s.stages || []).forEach((st) => st.scene.traverse((m) => {
      if (m.geometry) m.geometry.dispose();
      [].concat(m.material || []).forEach((x) => { ['map', 'bumpMap', 'roughnessMap', 'emissiveMap'].forEach((k) => x[k] && x[k].dispose()); });
    }));
    s.freed = true;
  };
  window.G3 = {
    reg,
    /** G3.scene('s01', DUR, ({ q, c, el, T }) => (lt) => {...}) */
    scene(id, DUR, make) {
      const tl = gsap.timeline({ paused: true }), s = (reg[id] = { id, DUR, make, tl, last: -9, raw: null });
      MK.drive(tl, 0, DUR, (lt) => { if (ready && s.raw && lt > 0 && lt < DUR) draw(s, lt); });
      window.__timelines[id] = tl;
    },
    /** called by the film-long fx composition on every frame: build what is on screen now, free what has gone */
    tick(t) {
      lastT = t;
      if (!ready) return;
      G3DATA.scenes.forEach(({ id, a, b }) => {
        const s = reg[id];
        if (!s) return;
        if (t >= a - 1e-4 && t < b) { build(s); s.freed = false; draw(s, Math.max(0, +(t - a).toFixed(4))); } else if (s.raw && !s.freed && (t > b + 0.6 || t < a - 0.6)) { free(s); s.last = -9; }
      });
    },
  };
  window.__hf.buildReady['g3-boot'] = window.__hf.buildReady['g3-images'].then(() => { ready = true; G3.tick(lastT); });
})();
