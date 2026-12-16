import CUES from './assets/score/cues.mjs';
// u05 — UltimateMart · "Beech wali seat" (Zomato makes no roti, Uber owns no car — the middle seat in your city is empty)
// Style changes on purpose: 3D product stage → neon data → blueprint diagram → night-city drop → miniature app → comic strip
// → mascot throne → arcade kamaai machine → price scale → map → spotlight → CTA.
const palette = { ink: '#0a0b12', night: '#0b1030', cream: '#fff4e4', saffron: '#ff7a1a', red: '#e23744', gold: '#ffc94a', blue: '#0e2a6b', plum: '#2a0f2e', mint: '#2fd27a', violet: '#3a1f8f', black: '#050507', paper: '#f4ecd8' };
const S = [[0, 5.35], [5.35, 8.15], [8.15, 12.55], [12.55, 16.3], [16.3, 22.5], [22.5, 26.85], [26.85, 32.15], [32.15, 40.35], [40.35, 47.4], [47.4, 50.7], [50.7, 53.45], [53.45, 57.5]];
const scenes = S.map(([a, b], i) => ({ id: 's' + String(i + 1).padStart(2, '0'), a, b }));
const F = ['ink', 'black', 'blue', 'night', 'cream', 'paper', 'plum', 'ink', 'paper', 'cream', 'night', 'saffron'];
const fields = scenes.map((s, i) => ({ a: s.a, g: F[i], p: 'none' }));
const TR = ['swipe', 'glitch', 'iris', 'zoomword', 'tiles', 'slice', 'bars', 'radial', 'fold', 'goo', 'iris'];
const at = { 4: { word: 'SOCHO', ink: '#111' }, 3: { x: 540, y: 980 } };
const transitions = TR.map((type, i) => ({ at: scenes[i + 1].a, type, to: palette[fields[i + 1].g], dot: '#ff7a1a', ...(at[i + 1] || {}) })).filter((t) => t.type !== 'cut');
export default {
  dur: 57.5, voiceLen: 56.3, palette, scenes, fields, transitions,
  scripts: ['r01-app.js', 'r01-fx.js', 'u01-app.js', 'u01-fx.js', 'u02-app.js', 'u02-fx.js', 'u03-app.js', 'u03-fx.js', 'u05-fx.js'],
  words: [],
  caps: {
    skip: [],
    accent: /zomato|roti|uber|gaadi|paisa|zyada|kyun|beech|dukaan|customer|seat|khaali|socho|app|kirana|sabzi|medical|kapde|order|pack|delivery|aap|stock|godown|rent|kamaai|bees|listing|banner|late|night|lakhon|paanch|hazaar|naam|pachaas|log|follow|comment|dukaan/i,
    zones: [[0, 57.5, 1760, 'c', 900]],
  },
  mascot: [],
  musicFile: 'assets/music/score.mp3', musicVolume: 0.75,
  cues: CUES,
};
