import CUES from './assets/score/cues.mjs';
// r01 — "Checkout friction & forced account creation" · style: BRUTALIST "THE WALL"
// concrete grey, signal red, bone, black type; a checkout wall is literally built, slammed, smashed. Red carrier dot.
const palette = { black: '#0a0a0b', concrete: '#2c2c30', red: '#e3261d', bone: '#efebe3', yellow: '#ffd21f', navy: '#0b1533', cobalt: '#2a4bff', green: '#1fbf5b' };
const S = [[0, 3.3], [3.3, 6.2], [6.2, 10.8], [10.8, 15.6], [15.6, 19.8], [19.8, 27.3], [27.3, 32.9], [32.9, 39.6], [39.6, 47.4], [47.4, 53.3], [53.3, 55.8], [55.8, 61.8], [61.8, 67.5], [67.5, 73.5], [73.5, 79.4], [79.4, 83.8], [83.8, 92.3], [92.3, 99.5], [99.5, 105.8], [105.8, 111.3], [111.3, 117.6], [117.6, 122.5]];
const scenes = S.map(([a, b], i) => ({ id: 's' + String(i + 1).padStart(2, '0'), a, b }));
// one field per scene (+ in-scene flips on words), contrast-checked against each scene's content
const F = ['black/none', 'red/strike', 'bone/dots', 'concrete/lines', 'yellow/plus', 'navy/dots', 'red/burst', 'bone/rings', 'cobalt/dots', 'bone/burst', 'black/strike', 'navy/dots', 'black/none', 'bone/plus', 'red/coins', 'cobalt/rings', 'yellow/map', 'navy/map', 'black/dots', 'bone/lines', 'concrete/none', 'black/burst'];
const fields = scenes.map((s, i) => { const [g, p] = F[i].split('/'); return { a: s.a, g, p }; });
const TR = ['slice', 'iris', 'goo', 'swipe', 'tiles', 'shatter', 'fold', 'iris', 'bars', 'glitch', 'radial', 'slice', 'swipe', 'iris', 'slice', 'tiles', 'goo', 'glitch', 'bars', 'shatter', 'zoomword'];
const at = { 1: { y: 960 }, 2: { x: 540, y: 1500 }, 7: { x: 540, y: 450 }, 11: { word: 'CHECKOUT', ink: '#111' }, 12: { dir: -1 }, 13: { x: 540, y: 1200 }, 14: { y: 1100 }, 15: { from: [9, 5] }, 4: { from: [5, 3] }, 20: { word: 'ZAROORI?', ink: '#111' }, 3: { dir: 1 } };
const transitions = TR.map((type, i) => ({ at: scenes[i + 1].a, type, to: palette[fields[i + 1].g], dot: '#e3261d', ...(at[i + 1] || {}) }));
const C = (t, type, x = {}) => ({ t, type, ...x });
export default {
  dur: 122.5, voiceLen: 122.48, palette, scenes, fields, transitions, scripts: ['r01-app.js', 'r01-fx.js'],
  words: [[3.4, 'ADS'], [11.2, 'ACCOUNT'], [12.1, 'PASSWORD'], [13.8, 'ADDRESS'], [20.1, 'BAYMARD'], [29.0, 'GUEST'], [37.5, 'MAANG\nLIYA'], [41.0, 'ANONYMOUS'], [45.7, 'DEEWAR'], [48.4, 'COMPLETE'], [51.6, 'FAISLA'], [58.0, 'RAAT'], [60.2, 'BREAD'], [64.0, 'DELIVERY'], [68.5, 'DETECTIVE'], [72.0, 'DECISION'], [76.1, 'LAST'], [81.3, 'COST'], [86.4, 'KHUD'], [90.8, 'SURPRISE'], [94.1, 'HOMEPAGE'], [96.0, 'CART'], [97.7, 'PAYMENT'], [105.0, 'AUDIT'], [108.5, 'HATAO'], [110.3, 'SAAMNE'], [113.1, 'COUNTER'], [114.7, 'DEEWAR']],
  caps: {
    skip: [[0, 3.3], [53.3, 55.8], [117.6, 123]],
    accent: /checkout|account|guest|password|deewar|customer|delivery|total|surprise|18%|counter|audit|zaroori|exam/i,
    zones: [[3.3, 6.2, 1760, 'c', 900], [6.2, 10.8, 265, 'c', 900], [10.8, 15.6, 365, 'c', 900], [15.6, 19.8, 1590, 'l', 560], [19.8, 27.3, 1780, 'c', 900], [27.3, 32.9, 445, 'c', 900], [32.9, 39.6, 1720, 'c', 900], [39.6, 47.4, 1790, 'c', 900], [47.4, 53.3, 335, 'c', 900], [55.8, 61.8, 1790, 'c', 900], [61.8, 67.5, 1850, 'c', 900], [67.5, 73.5, 400, 'c', 900], [73.5, 79.4, 1640, 'l', 560], [79.4, 83.8, 1760, 'c', 900], [83.8, 92.3, 1530, 'c', 900], [92.3, 99.5, 1720, 'c', 900], [99.5, 105.8, 1720, 'c', 900], [105.8, 111.3, 1740, 'c', 900], [111.3, 117.6, 120, 'c', 900]],
  },
  mascot: [{ in: 15.8, out: 19.65, poses: [[15.8, 'shrug'], [17.4, 'talk']] }, { in: 73.8, out: 79.3, poses: [[73.8, 'talk'], [78.0, 'surprised']] }, { in: 118.0, out: 99999, poses: [[118.0, 'point'], [121.0, 'cheer']] }],
  musicMood: 'presenter-ui', musicSeed: 11, musicFile: 'assets/music/score.mp3', musicVolume: 0.42,
  cues: CUES,
};
