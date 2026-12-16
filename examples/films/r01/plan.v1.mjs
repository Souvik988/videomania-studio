// r01 — "Checkout friction & forced account creation" · style: BRUTALIST "THE WALL"
// concrete grey, signal red, bone, black type; a checkout wall is literally built, slammed, smashed. Red carrier dot.
const palette = { black: '#0a0a0b', concrete: '#2c2c30', red: '#e3261d', bone: '#efebe3', yellow: '#ffd21f', navy: '#0b1533', cobalt: '#2a4bff', green: '#1fbf5b' };
const S = [[0, 3.3], [3.3, 6.2], [6.2, 10.8], [10.8, 15.6], [15.6, 19.8], [19.8, 27.3], [27.3, 32.9], [32.9, 39.6], [39.6, 47.4], [47.4, 53.3], [53.3, 55.8], [55.8, 61.8], [61.8, 67.5], [67.5, 73.5], [73.5, 79.4], [79.4, 83.8], [83.8, 92.3], [92.3, 99.5], [99.5, 105.8], [105.8, 111.3], [111.3, 117.6], [117.6, 122.5]];
const scenes = S.map(([a, b], i) => ({ id: 's' + String(i + 1).padStart(2, '0'), a, b }));
// one field per scene (+ in-scene flips on words), contrast-checked against each scene's content
const F = ['black/none', 'red/strike', 'bone/dots', 'concrete/lines', 'yellow/plus', 'navy/dots', 'red/burst', 'bone/rings', 'cobalt/dots', 'bone/burst', 'black/strike', 'navy/dots', 'black/none', 'bone/plus', 'red/coins', 'cobalt/rings', 'yellow/map', 'navy/map', 'black/dots', 'bone/lines', 'concrete/none', 'black/burst'];
const fields = scenes.map((s, i) => { const [g, p] = F[i].split('/'); return { a: s.a, g, p }; });
const TR = ['slice', 'iris', 'goo', 'swipe', 'tiles', 'shatter', 'fold', 'iris', 'bars', 'glitch', 'radial', 'zoomword', 'swipe', 'iris', 'slice', 'tiles', 'goo', 'glitch', 'bars', 'shatter', 'zoomword'];
const at = { 1: { y: 960 }, 2: { x: 540, y: 1500 }, 7: { x: 540, y: 450 }, 11: { word: 'CHECKOUT', ink: '#111' }, 12: { dir: -1 }, 13: { x: 540, y: 1200 }, 14: { y: 1100 }, 15: { from: [9, 5] }, 4: { from: [5, 3] }, 20: { word: 'ZAROORI?', ink: '#111' }, 3: { dir: 1 } };
const transitions = TR.map((type, i) => ({ at: scenes[i + 1].a, type, to: palette[fields[i + 1].g], dot: '#e3261d', ...(at[i + 1] || {}) }));
const C = (t, type, x = {}) => ({ t, type, ...x });
export default {
  dur: 122.5, voiceLen: 122.48, palette, scenes, fields, transitions,
  words: [[3.4, 'ADS'], [11.2, 'ACCOUNT'], [12.1, 'PASSWORD'], [13.8, 'ADDRESS'], [20.1, 'BAYMARD'], [29.0, 'GUEST'], [37.5, 'MAANG\nLIYA'], [41.0, 'ANONYMOUS'], [45.7, 'DEEWAR'], [48.4, 'COMPLETE'], [51.6, 'FAISLA'], [58.0, 'RAAT'], [60.2, 'BREAD'], [64.0, 'DELIVERY'], [68.5, 'DETECTIVE'], [72.0, 'DECISION'], [76.1, 'LAST'], [81.3, 'COST'], [86.4, 'KHUD'], [90.8, 'SURPRISE'], [94.1, 'HOMEPAGE'], [96.0, 'CART'], [97.7, 'PAYMENT'], [105.0, 'AUDIT'], [108.5, 'HATAO'], [110.3, 'SAAMNE'], [113.1, 'COUNTER'], [114.7, 'DEEWAR']],
  caps: {
    skip: [[0, 3.3], [53.3, 55.8], [78.0, 79.4], [117.6, 123]],
    accent: /checkout|account|guest|password|deewar|customer|delivery|total|surprise|18%|counter|audit|zaroori|exam/i,
    zones: [[3.3, 6.2, 1500, 'c', 900], [6.2, 10.8, 290, 'c', 900], [10.8, 15.6, 290, 'c', 900], [15.6, 19.8, 760, 'r', 360], [19.8, 27.3, 860, 'c', 900], [27.3, 32.9, 560, 'c', 900], [32.9, 39.6, 580, 'c', 900], [39.6, 47.4, 680, 'c', 900], [47.4, 53.3, 800, 'c', 900], [55.8, 61.8, 470, 'c', 900], [61.8, 67.5, 1490, 'c', 900], [67.5, 73.5, 290, 'c', 900], [73.5, 79.4, 640, 'c', 900], [79.4, 83.8, 290, 'c', 900], [83.8, 92.3, 540, 'c', 900], [92.3, 99.5, 960, 'c', 900], [99.5, 105.8, 1240, 'c', 900], [105.8, 111.3, 1450, 'c', 900], [111.3, 117.6, 1500, 'c', 900]],
  },
  mascot: [{ in: 15.8, out: 19.65, poses: [[15.8, 'shrug'], [17.4, 'talk']] }, { in: 73.8, out: 79.3, poses: [[73.8, 'talk'], [78.0, 'surprised']] }, { in: 118.0, out: 99999, poses: [[118.0, 'point'], [121.0, 'cheer']] }],
  musicMood: 'presenter-ui', musicSeed: 11,
  cues: [
    C(0.02, 'hit', { g: 0.55 }), C(0.05, 'whoosh', { len: 0.5, g: 0.5 }), C(1.31, 'hit', { g: 1.0 }), C(1.55, 'whoosh', { len: 0.5 }), C(1.8, 'swipe', { g: 0.6 }), C(2.55, 'glitch', { g: 0.6 }),
    C(3.32, 'whoosh', { len: 0.4, g: 0.6 }), C(3.38, 'pop', { g: 0.6 }), C(3.52, 'click', { g: 0.9 }), C(3.75, 'whoosh', { len: 0.6, g: 0.5 }), C(4.4, 'hit', { g: 0.8 }),
    C(6.3, 'swipe', { g: 0.6 }), C(7.2, 'pop', { g: 0.8 }), C(8.95, 'whoosh', { len: 0.5, g: 0.7 }), C(9.45, 'hit', { g: 0.4 }), C(9.8, 'whoosh', { len: 0.3, g: 0.5 }),
    C(11.05, 'hit', { g: 0.6 }), C(12.05, 'hit', { g: 0.6 }), C(12.4, 'key', { len: 0.8, n: 13 }), C(13.75, 'hit', { g: 0.7 }), C(14.3, 'tick', { len: 1.0, g: 0.6 }),
    C(15.9, 'paper', { g: 0.7 }), C(16.5, 'tick', { len: 1.6, g: 0.5 }), C(18.05, 'stamp', { g: 1.0 }),
    C(20.0, 'whoosh', { len: 0.4, g: 0.6 }), C(20.2, 'tick', { len: 0.8, g: 0.5 }), C(21.9, 'swipe', { g: 0.5 }), C(23.42, 'hit', { g: 0.8 }), C(25.9, 'whoosh', { len: 0.8, g: 0.6 }),
    C(27.5, 'pop', { g: 0.6 }), C(28.8, 'hit', { g: 1.0 }), C(29.0, 'whoosh', { len: 0.5 }), C(29.8, 'click', { g: 0.9 }), C(30.7, 'whoosh', { len: 0.4, g: 0.6 }),
    C(33.2, 'pop', { g: 0.6 }), C(34.2, 'chime', { g: 0.6 }), C(36.5, 'whoosh', { len: 0.5, g: 0.6 }), C(37.4, 'click', { g: 0.8 }), C(37.6, 'pop', { g: 0.6 }), C(38.4, 'hit', { g: 0.5 }),
    C(39.9, 'whoosh', { len: 0.5, g: 0.6 }), C(41.8, 'paper', { g: 0.7 }), C(42.3, 'whoosh', { len: 0.5 }), C(43.1, 'tick', { len: 0.3, g: 0.7 }), C(43.55, 'tick', { len: 0.3, g: 0.7 }), C(44.8, 'stamp', { g: 0.6 }), C(46.05, 'whoosh', { len: 0.6, g: 0.6 }), C(46.1, 'hit', { g: 0.4 }),
    C(47.9, 'pop', { g: 0.7 }), C(48.4, 'chime', { g: 0.8 }), C(49.5, 'whoosh', { len: 0.5, g: 0.6 }), C(50.4, 'tick', { len: 0.3, g: 0.6 }), C(51.4, 'tick', { len: 0.3, g: 0.6 }),
    C(53.6, 'whoosh', { len: 0.4, g: 0.6 }), C(54.0, 'hit', { g: 0.7 }), C(54.8, 'glitch', { g: 0.6 }), C(55.2, 'glitch', { g: 0.5 }),
    C(55.9, 'whoosh', { len: 1.0, g: 0.5 }), C(58.2, 'chime', { g: 0.6 }), C(59.7, 'pop', { g: 0.7 }), C(60.1, 'pop', { g: 0.7 }),
    C(62.0, 'whoosh', { len: 0.5, g: 0.6 }), C(63.2, 'whoosh', { len: 0.4, g: 0.5 }), C(64.05, 'whoosh', { len: 0.4, g: 0.5 }), C(64.9, 'whoosh', { len: 0.4, g: 0.5 }), C(65.75, 'whoosh', { len: 0.4, g: 0.5 }), C(66.7, 'error', { g: 0.7 }),
    C(67.6, 'paper', { g: 0.6 }), C(68.1, 'whoosh', { len: 1.2, g: 0.4 }), C(68.5, 'pop', { g: 0.5 }), C(69.1, 'pop', { g: 0.5 }), C(69.7, 'pop', { g: 0.5 }), C(70.1, 'whoosh', { len: 0.4, g: 0.6 }), C(70.35, 'cash', { g: 0.8 }),
    C(76.1, 'swipe', { g: 0.6 }), C(76.9, 'whoosh', { len: 0.4, g: 0.5 }), C(77.3, 'tick', { len: 0.6, g: 0.6 }), C(78.02, 'pop', { g: 1.0 }), C(78.05, 'hit', { g: 0.7 }), C(78.25, 'cash', { g: 0.8 }),
    C(79.5, 'swipe', { g: 0.6 }), C(80.8, 'whoosh', { len: 0.5, g: 0.6 }), C(82.25, 'chime', { g: 0.6 }),
    C(84.2, 'hit', { g: 0.5 }), C(85.2, 'pop', { g: 0.6 }), C(86.75, 'click', { g: 0.8 }), C(87.75, 'click', { g: 0.8 }), C(88.75, 'click', { g: 0.8 }), C(89.4, 'pop', { g: 0.7 }), C(89.65, 'click', { g: 0.8 }), C(90.35, 'pop', { g: 0.7 }),
    C(92.5, 'whoosh', { len: 0.5, g: 0.6 }), C(94.0, 'paper', { g: 0.7 }), C(94.9, 'whoosh', { len: 0.5, g: 0.6 }), C(95.3, 'swipe', { g: 0.5 }),
    C(99.7, 'whoosh', { len: 0.5, g: 0.6 }), C(102.0, 'whoosh', { len: 0.6, g: 0.6 }), C(103.7, 'tick', { len: 1.2, g: 0.5 }),
    C(106.0, 'swipe', { g: 0.6 }), C(108.15, 'whoosh', { len: 0.4, g: 0.6 }), C(108.3, 'whoosh', { len: 0.4, g: 0.5 }), C(109.2, 'pop', { g: 0.8 }), C(110.2, 'chime', { g: 0.6 }),
    C(111.9, 'pop', { g: 0.6 }), C(112.3, 'pop', { g: 0.6 }), C(114.95, 'hit', { g: 1.0 }), C(115.0, 'whoosh', { len: 0.5, g: 0.6 }),
    C(117.7, 'whoosh', { len: 0.4, g: 0.6 }), C(119.3, 'whoosh', { len: 0.5, g: 0.6 }), C(121.0, 'whoosh', { len: 0.5, g: 0.6 }), C(121.2, 'hit', { g: 0.6 }), C(121.9, 'pop', { g: 0.7 }),
  ],
};
