import CUES from './assets/score/cues.mjs';
// lnd01 — Shotlin Laundry · "Har gali mein laundry" (a new laundry in every lane, all on a paper register;
// the city's biggest laundry business isn't built yet → one system: POS, partner network, rider loops, customer app,
// website, dashboard, your brand, ₹5,000/mo → whose app will all those laundries run on?)
// Every scene its own style: 3D night lane → glossy product stage → chat storm → spotlight throne → iso city → the drop
// → blueprint → POS counter → wash/press/ready line → night map → split vendor app → comic strip → arcade route map →
// 3D phone app journey → doorstep OTP → Google browser → command-centre dashboard → tailor re-skin → India pins →
// price tag drop → lane callback → spotlight CTA.
const palette = { ink: '#070a12', night: '#0a1430', aqua: '#14c8c0', teal: '#0a6f78', foam: '#eef9fb', yellow: '#ffd23f', coral: '#ff5a4e', violet: '#3b22b8', cream: '#f6efe3', black: '#050507', blue: '#1747ff', paper: '#efe6d2' };
const S = [[0, 3.3], [3.3, 7.8], [7.8, 14.9], [14.9, 19.92], [19.92, 22.8], [22.8, 26.92], [26.92, 28.6], [28.6, 34.25], [34.25, 39.92], [39.92, 46.62], [46.62, 51.4], [51.4, 59.08], [59.08, 68.35], [68.35, 74.2], [74.2, 78.55], [78.55, 82.35], [82.35, 90.58], [90.58, 94.42], [94.42, 98.72], [98.72, 101.75], [101.75, 107.05], [107.05, 112.8]];
const scenes = S.map(([a, b], i) => ({ id: 's' + String(i + 1).padStart(2, '0'), a, b }));
const F = ['night', 'ink', 'black', 'black', 'night', 'ink', 'blue', 'cream', 'foam', 'night', 'ink', 'yellow', 'violet', 'foam', 'night', 'cream', 'ink', 'cream', 'night', 'black', 'night', 'black'];
const fields = scenes.map((s, i) => ({ a: s.a, g: F[i], p: 'none' }));
const TR = ['slice', 'glitch', 'iris', 'tiles', 'zoomword', 'radial', 'swipe', 'bars', 'goo', 'shatter', 'fold', 'swipe', 'iris', 'slice', 'tiles', 'glitch', 'goo', 'bars', 'iris', 'radial', 'shatter'];
const at = { 4: { word: 'APP', ink: '#111' }, 19: { word: 'AAPKA', ink: '#111' }, 2: { x: 540, y: 1300 } };
const transitions = TR.map((type, i) => ({ at: scenes[i + 1].a, type, to: palette[fields[i + 1].g], dot: i < 5 ? '#ffd23f' : '#14c8c0', ...(at[i + 1] || {}) })).filter((t) => t.type !== 'cut');
export default {
  dur: 112.8, voiceLen: 111.57, palette, scenes, fields, transitions,
  scripts: ['r01-app.js', 'r01-fx.js', 'u01-app.js', 'u01-fx.js', 'u02-app.js', 'u02-fx.js', 'u03-app.js', 'u03-fx.js', 'u05-fx.js', 'lnd-fx.js', 'lnd-app.js'],
  words: [],
  caps: {
    skip: [[5.4, 6.3], [12.85, 14.9]],
    accent: /laundry|register|whatsapp|kapde|kahaan|shehar|sabse|bada|business|sau|app|system|p-o-s|tag|invoice|screen|band|customer|vendor|accept|delivery|rider|network|pickup|drop|round|ek-tihaai|kam|tracking|o-t-p|google|bulk|dashboard|late|commission|brand|customised|tees|live|paanch|hazaar|mahina|aapka|follow|comment/i,
    zones: [[14.9, 19.92, 420, 'c', 900], [30.4, 34.25, 1770, 'c', 900], [109.3, 112.8, 1790, 'c', 900], [55.6, 59.08, 1790, 'c', 900], [0, 112.8, 1640, 'c', 900]],
  },
  mascot: [],
  musicFile: 'assets/music/score.mp3', musicVolume: 0.75,
  cues: CUES,
};
