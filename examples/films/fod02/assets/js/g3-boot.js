// grc03 film library 4/4 — boot: every image a canvas or a texture draws, decoded before the first captured frame
(function () {
  T3.preload(['milk', 'bread', 'eggs', 'atta', 'oil', 'veg', 'ink-open', 'ink-closed', 'ink-face', 'ink-boss', 'ink-bazaar', 'ink-alley', 'man-desk', 'man-vault', 'man-call', 'ev-board', 'ev-photos', 'fridge', 'clay', 'stick-wall', 'paper', 'coin', 'shotlin-bolt', 'noodles', 'biscuit', 'chai', 'rice', 'butter', 'paneer', 'm-think', 'm-shrug', 'm-wow', 'm-present', 'ms-wag', 'm-type', 'ms-point', 'm-cashfan', 'm-pointyou', 'm-shock', 'm-clever', 'm-thumbs', 'rider', 'basket']);
  /** one-line scene boot: canvases by id, timeline, seek-safe drive.  G3.scene('s01', DUR, ({ q, c }) => (lt) => {...}) */
  window.G3 = {
    W: (word, n = 0) => { const w = G3DATA.ph.flatMap((p) => p.w).filter((x) => x[0].toLowerCase().replace(/[^a-z-]/g, '') === word.toLowerCase()); return w[n] ? w[n][1] : 0; },
    scene(id, DUR, make) {
      const root = document; const q = (s) => document.querySelector(s); const c = (s) => q(s).getContext('2d');
      const tl = gsap.timeline({ paused: true }); let raw; try { raw = make({ q, c, tl, root }); } catch (e) { console.error('[G3 ' + id + ' setup]', e && e.message, (e && e.stack || '').split('\n').slice(1, 3).join(' ')); raw = () => {}; } const draw = (lt) => { try { raw(lt); } catch (e) { console.error('[G3 ' + id + ' @' + lt.toFixed(2) + ']', e && e.message, (e && e.stack || '').split('\n')[1]); } }; MK.drive(tl, 0, DUR, draw); window.__hf.buildReady['g3-' + id] = window.__hf.buildReady['g3-images'].then(() => { T3.late.splice(0).forEach((f) => f()); draw(Math.max(0, tl.time())); }); window.__timelines[id] = tl;
    },
  };
})();
