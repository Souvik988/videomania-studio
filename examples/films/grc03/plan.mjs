// grc03 — Har Business · Grocery · "Ek code, sau logo" (the source-code myth). User-voiced Bunty v4 take, 92.45 s.
// THE IDEA: the film does to itself what the clone sellers do to an app. Every 4 s the whole world is re-skinned (ink comic, noir
// mannequin, pixel machine, blocky toys, evidence board, x-ray, stickman, notebook doodle, photoreal, mascot explainer, blueprint,
// clay, silent film, arcade) but the SAME green clone app is always underneath. "Bas naam badla?" lands because we did it 20 times.
export const D = 95.0, VOICE = 92.447;
// id, start, end, caption style, caption centre y, transition INTO the scene
export const scenes = [
  ['s01', 0.00, 4.30, 'ink', 1640, null],
  ['s02', 4.30, 9.12, 'noir', 1640, 'inkflood'],
  ['s03', 9.12, 13.05, 'pixel', 1640, 'pixels'],
  ['s04', 13.05, 19.15, 'toy', 1640, 'bricks'],
  ['s05', 19.15, 21.33, 'comic', 1640, 'impact'],
  ['s06', 21.33, 26.38, 'type', 1700, 'flashbulb'],
  ['s07', 26.38, 32.48, 'xray', 1660, 'scanbar'],
  ['s08', 32.48, 36.62, 'stick', 1660, 'paint'],
  ['s09', 36.62, 40.86, 'pencil', 1660, 'page'],
  ['s10', 40.86, 43.55, 'photo', 1660, 'door'],
  ['s11', 43.55, 48.48, 'select', 330, 'crt'],
  ['s12', 48.48, 51.58, 'noir', 1660, 'shutter'],
  ['s13', 51.58, 54.72, 'ink', 1660, 'inkflood'],
  ['s14', 54.72, 57.42, 'clean', 1660, 'peel'],
  ['s15', 57.42, 63.66, 'blue', 1700, 'grid'],
  ['s16', 63.66, 66.38, 'clay', 1790, 'clay'],
  ['s17', 66.38, 72.12, 'photo', 1770, 'flash'],
  ['s18', 72.12, 75.10, 'title', 1660, 'burn'],
  ['s19', 75.10, 79.35, 'none', 1660, 'iris'],
  ['s20', 79.35, 82.92, 'pixel', 1660, 'pixels'],
  ['s21', 82.92, 85.08, 'ink', 1660, 'tear'],
  ['s22', 85.08, 89.50, 'comic', 1790, 'impact'],
  ['s23', 89.50, 95.00, 'photo', 1780, 'bolt'],
];
export const key = /sasta|code|logo|rang|naam|deliver|client|ek$|sau|teen|problem|play|store|repetitive|content|design|experience|action|dukaanein|P-O-S|haath|stock|jhooth|order|naya|zone|fee|offer|kisi|badlega|kaun|mehenga|customised|shehar|fees|rules|asli|app|website|dashboard|aapke|lakhon|paanch|hazaar|pachaas|banaya|badla|CODE|bazaar|nahi/i;
