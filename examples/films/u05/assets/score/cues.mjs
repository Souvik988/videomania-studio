// u05 "Beech wali seat" SFX cue sheet, re-timed to the picture (global seconds). [t, type, gain, len?]
// Rule from u04 v3: under speech every cue stays soft (≤0.45); the big ones (≥0.6) sit in voice gaps or on the drops.
// measured on render 2: SFX ran 0–3 dB over the voice under the NA stamps → per-type trims; the four drop hits keep more punch
const TRIM = { stamp: 0.28, key: 0.45, cash: 0.45, click: 0.5, chime: 0.5, pop: 0.5, drop: 0.45, paper: 0.5, scratch: 0.5, glitch: 0.45, swipe: 0.5, whoosh: 0.5, riser: 0.5, tick: 0.5, braam: 0.5, hit: 0.5 };
const DROPS = [0.0, 14.55, 44.31, 55.86];
const C = (list) => list.map(([t, type, g, len]) => ({ t: +t.toFixed(3), type, g: +(g * (DROPS.includes(t) && type === 'hit' ? 0.75 : (TRIM[type] ?? 0.5))).toFixed(3), ...(len ? { len } : {}) }));
export default C([
  // s01 hook: brand slams, roti shatters, Uber skids in, car pops
  [0.0, 'hit', 0.8], [0.0, 'braam', 0.45], [0.02, 'whoosh', 0.4, 0.3], [1.5, 'whoosh', 0.3, 0.25], [1.85, 'hit', 0.4], [1.87, 'paper', 0.3],
  [2.1, 'stamp', 0.4], [2.55, 'whoosh', 0.45, 0.35], [2.78, 'scratch', 0.35], [3.9, 'glitch', 0.25], [4.7, 'pop', 0.4], [4.9, 'stamp', 0.4],
  // s02 money vortex + bars smash the ceiling
  [5.38, 'riser', 0.3, 1.0], [6.4, 'hit', 0.35], [6.86, 'hit', 0.4], [6.88, 'glitch', 0.2], [7.0, 'cash', 0.3], [7.25, 'cash', 0.25],
  // s03 blueprint
  [8.18, 'swipe', 0.4], [8.35, 'pop', 0.35], [9.0, 'paper', 0.25], [9.86, 'drop', 0.35], [10.05, 'drop', 0.3], [10.7, 'whoosh', 0.3, 0.3],
  [11.45, 'cash', 0.25], [11.95, 'cash', 0.25], [12.3, 'pop', 0.25],
  // s04 the drop: tilt down, throne lands, SEAT, KHAALI neon
  [12.6, 'whoosh', 0.35, 0.6], [14.55, 'hit', 0.85], [14.55, 'braam', 0.5], [14.78, 'stamp', 0.4], [15.62, 'glitch', 0.35], [16.0, 'tick', 0.25, 0.3],
  // s05 miniature city
  [16.4, 'pop', 0.45], [17.25, 'pop', 0.2], [17.4, 'pop', 0.2], [17.55, 'pop', 0.2], [17.7, 'pop', 0.2], [17.85, 'pop', 0.2], [18.0, 'pop', 0.2],
  [18.8, 'whoosh', 0.35, 0.3], [18.95, 'hit', 0.4], [19.82, 'click', 0.35], [20.47, 'click', 0.35], [21.31, 'click', 0.35], [21.75, 'click', 0.35],
  // s06 comic strip
  [22.5, 'swipe', 0.35], [22.9, 'click', 0.4], [23.0, 'chime', 0.3], [23.05, 'pop', 0.3], [23.8, 'swipe', 0.3], [24.05, 'drop', 0.3],
  [24.25, 'pop', 0.2], [24.4, 'pop', 0.2], [24.45, 'scratch', 0.25], [24.55, 'stamp', 0.3], [25.3, 'swipe', 0.3], [25.6, 'whoosh', 0.5, 0.5],
  [26.3, 'stamp', 0.45], [26.35, 'chime', 0.3],
  // s07 throne room: spotlight, AAP?, poof, NA × 3
  [26.95, 'click', 0.5], [27.09, 'hit', 0.45], [27.69, 'pop', 0.5], [27.72, 'chime', 0.25], [28.55, 'whoosh', 0.3, 0.3],
  [29.0, 'cash', 0.15], [29.62, 'cash', 0.15], [29.82, 'stamp', 0.28], [29.95, 'drop', 0.15], [30.55, 'stamp', 0.28], [30.75, 'drop', 0.18],
  [31.42, 'stamp', 0.28], [31.52, 'paper', 0.2],
  // s08 kamaai machine: drop, 4 lever pulls, 4 jackpots, banner, night
  [32.49, 'hit', 0.6], [32.49, 'braam', 0.25], [33.02, 'key', 0.4], [33.05, 'tick', 0.2, 0.7], [33.75, 'chime', 0.35], [33.78, 'cash', 0.35],
  [34.95, 'key', 0.4], [34.98, 'tick', 0.2, 0.95], [35.93, 'chime', 0.35], [35.96, 'cash', 0.35],
  [36.91, 'key', 0.4], [36.94, 'tick', 0.2, 0.65], [37.6, 'chime', 0.35], [37.63, 'cash', 0.35], [37.62, 'paper', 0.3],
  [38.4, 'whoosh', 0.3, 0.5], [38.7, 'key', 0.4], [38.73, 'tick', 0.2, 0.95], [39.67, 'chime', 0.35], [39.7, 'cash', 0.4],
  // s09 old film → burn → slash → ₹5,000 → key → rename
  [40.5, 'paper', 0.3], [40.8, 'key', 0.2], [40.97, 'key', 0.2], [41.14, 'key', 0.2], [41.31, 'key', 0.2], [41.48, 'key', 0.2], [41.65, 'key', 0.2],
  [41.86, 'stamp', 0.35], [42.0, 'hit', 0.45], [42.02, 'drop', 0.3], [43.15, 'scratch', 0.6], [43.2, 'riser', 0.35, 0.55],
  [43.8, 'swipe', 0.6], [44.31, 'hit', 0.8], [44.31, 'braam', 0.4], [44.87, 'pop', 0.35], [45.63, 'whoosh', 0.35, 0.3], [46.33, 'key', 0.5],
  [46.62, 'click', 0.2], [46.75, 'click', 0.2], [46.9, 'click', 0.2], [46.87, 'chime', 0.35], [47.05, 'click', 0.2],
  // s10 the map: rise, pins, +, SEAT TAKEN
  [47.4, 'whoosh', 0.35, 0.5], [47.6, 'pop', 0.15], [47.85, 'pop', 0.15], [48.1, 'pop', 0.15], [48.36, 'stamp', 0.35], [48.6, 'pop', 0.15],
  [48.85, 'pop', 0.15], [49.05, 'pop', 0.15], [49.25, 'pop', 0.15], [49.45, 'pop', 0.15], [50.02, 'stamp', 0.55],
  // s11 kab tak
  [50.7, 'tick', 0.3, 1.0], [51.1, 'pop', 0.3], [52.25, 'riser', 0.35, 1.0], [52.41, 'hit', 0.6], [52.76, 'glitch', 0.3],
  // s12 CTA: follow, flip, type DUKAAN, send, DUKAAN slam, throne, ribbon
  [53.45, 'whoosh', 0.4, 0.4], [53.75, 'click', 0.5], [53.8, 'chime', 0.4], [54.4, 'swipe', 0.45], [54.91, 'key', 0.3], [55.0, 'key', 0.3],
  [55.1, 'key', 0.3], [55.19, 'key', 0.3], [55.28, 'key', 0.3], [55.37, 'key', 0.3], [55.64, 'click', 0.5], [55.66, 'chime', 0.4],
  [55.86, 'hit', 0.9], [55.86, 'braam', 0.5], [56.7, 'hit', 0.6], [56.72, 'drop', 0.4], [56.95, 'stamp', 0.4],
]);
