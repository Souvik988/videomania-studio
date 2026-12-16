import CUES from './assets/score/cues.mjs';
// rest02 — "Shotlin Restaurant OS" explainer (2026-12-07). Voice: vo/final (t1 v4 Bunty + t2 CTA pickup "Follow karke…").
// Style: SATIRE HOOK → ONE TABLE, ONE NIGHT → THE APP GOES HOME → THE OS. One customer journey at TABLE 5 (Riya + Aman,
// Codex guests), told through the restaurant's OWN app (rest02-app.js RB screens, each its own design), the mascot plays
// the roles the line needs (the overworked waiter, the STOP hand, the own rider, the birthday guy, the relaxed owner,
// the "follow" pointer). Act 1 (0–7.95) two "band karo" slams on the spoof giants. Act 2 (7.95–65.7) table 5, start to
// finish. Act 3 (65.7–95.6) the same app at home + the owner's side. Act 4 (95.6–117.6) Shotlin Restaurant OS + CTA.
// v3 sound rule (rest01): stamps play the light stamp hits, never the voiced openverse clips.
const HEAVY = /Guillotine|Head_Land|Thump|stamp_\d|3de84e51|24cf50ed|2b41f0b4|622292b5|6d1c9ace/i;
const LIGHT = ['stamp-light-1.wav', 'stamp-light-2.wav', 'stamp-light-3.wav'];
function sfxFix(clips) {
  let k = 0;
  return clips.map((c) => {
    if (c.type !== 'stamp' || !HEAVY.test(c.src)) return c;
    return { ...c, src: 'assets/sfx/' + LIGHT[k++ % LIGHT.length], len: Math.min(c.len, 0.55), from: 0, volume: Math.min(c.volume, 0.4) };
  });
}
const palette = { black: '#0a0708', maroon: '#3a0a12', red: '#c8102e', saffron: '#ffb347', ember: '#e2590f', cream: '#fbf3e4', mint: '#3ddc84', plum: '#1b0b2b', navy: '#0b1430', gold: '#ffcf33', wine: '#7a1424', kitchen: '#14100c', teal: '#06303a', tomato: '#d9261c', ivory: '#efe7da', sage: '#eef3ec', pink: '#c2187a', white: '#f6f7f9', indigo: '#1a1446', slate: '#0f141b' };
export const S = [
  [0, 7.95], [7.95, 14.68], [14.68, 22.44], [22.44, 29.24], [29.24, 38.99], [38.99, 44.12], [44.12, 51.70], [51.70, 57.56], [57.56, 65.70],
  [65.70, 70.58], [70.58, 76.26], [76.26, 81.88], [81.88, 86.60], [86.60, 95.64], [95.64, 103.56], [103.56, 108.10], [108.10, 117.6],
];
const scenes = S.map(([a, b], i) => ({ id: 's' + String(i + 1).padStart(2, '0'), a, b }));
const F = ['black', 'kitchen', 'kitchen', 'cream', 'kitchen', 'teal', 'slate', 'ivory', 'navy', 'wine', 'cream', 'pink', 'white', 'indigo', 'black', 'black', 'plum'];
const fields = scenes.map((s, i) => ({ a: s.a, g: F[i], p: 'none' }));
const TR = ['shatter', 'iris', 'zoomword', 'swipe', 'tiles', 'slice', 'fold', 'bars', 'radial', 'goo', 'glitch', 'swipe', 'tiles', 'zoomword', 'shatter', 'iris'];
const at = { 2: { x: 540, y: 1100 }, 3: { word: 'MENU', ink: '#3a0a12' }, 9: { x: 540, y: 980 }, 13: { word: 'DASHBOARD', ink: '#fff' }, 14: { word: 'SHOTLIN', ink: '#fff' }, 16: { x: 540, y: 960 } };
const transitions = TR.map((type, i) => ({ at: scenes[i + 1].a, type, to: palette[fields[i + 1].g], dot: scenes[i + 1].a < 65.7 ? '#ffb347' : scenes[i + 1].a < 95.6 ? '#7fe7ff' : '#ff4b5c', ...(at[i + 1] || {}) }));
export default {
  dur: 117.6, voiceLen: 116.14, palette, scenes, fields, transitions,
  scripts: ['r01-app.js', 'r01-fx.js', 'u02-fx.js', 'rest-app.js', 'rest-fx.js', 'rest-rig.js', 'rest02-app.js', 'rest02-fx.js'],
  words: [],
  caps: {
    // skipped where the scene's own type already says the line (retuned after every build)
    skip: [[0, 117.6]],
    accent: /zomato|pet-pooja|commission|feature|paisa|band|waiter|app|table|q-r|menu|spice|portion|offers|tap|kitchen|parchi|live|timer|wi-fi|booking|floor|bill|split|tip|pay|u-p-i|card|cash|account|receipt|whatsapp|review|android|iphone|naam|online|rider|tracking|zero|birthday|offer|website|google|biryani|dashboard|orders|stock|staff|billing|report|shotlin|restaurant|system|demo|follow|comment/i,
    zones: [],
  },
  mascot: [],
  musicFile: 'assets/music/score.mp3', musicVolume: 0.8,
  cues: CUES, sfxFix,
};
