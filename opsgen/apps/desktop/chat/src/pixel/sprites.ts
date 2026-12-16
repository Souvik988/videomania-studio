/**
 * The crew, as pixel art drawn in code (no image files, nothing to generate or license): a 12 x 12 character at a desk,
 * each of the six with their own cap, hair and one prop. A sprite is rows of letters; a letter names a palette color.
 */
export type Role = 'director' | 'designer' | 'editor' | 'sound' | 'colorist' | 'qa' | 'you';

export const ROLES: Role[] = ['director', 'designer', 'editor', 'sound', 'colorist', 'qa', 'you'];

/** C hair or cap, S skin, E eye, M mouth, B shirt, D desk, . nothing */
const BASE = [
  '...CCCCCC...',
  '..CCCCCCCC..',
  '..CSSSSSSC..',
  '..SSESSESS..',
  '..SSSSSSSS..',
  '...SSMMSS...',
  '....SSSS....',
  '..BBBBBBBB..',
  '.BBBBBBBBBB.',
  '.BBBBBBBBBB.',
  'DDDDDDDDDDDD',
  '..DDDDDDDD..',
];

/** [x, y, palette key] drawn over the base */
type Dot = [number, number, string];

const HEADPHONES: Dot[] = [[1, 2, 'H'], [1, 3, 'H'], [1, 4, 'H'], [10, 2, 'H'], [10, 3, 'H'], [10, 4, 'H'], [2, 1, 'H'], [9, 1, 'H']];
const GLASSES: Dot[] = [[3, 3, 'G'], [4, 3, 'G'], [5, 3, 'G'], [6, 3, 'G'], [7, 3, 'G'], [8, 3, 'G'], [3, 4, 'G'], [8, 4, 'G']];
const MEGAPHONE: Dot[] = [[9, 7, 'X'], [10, 6, 'X'], [10, 7, 'X'], [11, 5, 'X'], [11, 6, 'X'], [11, 7, 'X'], [11, 8, 'X']];
const SCREEN: Dot[] = [[8, 6, 'W'], [9, 6, 'W'], [10, 6, 'W'], [8, 7, 'W'], [9, 7, 'k'], [10, 7, 'W'], [8, 8, 'W'], [9, 8, 'W'], [10, 8, 'W']];
const PALETTE_BOARD: Dot[] = [[0, 8, 'r'], [0, 9, 'g'], [1, 9, 'b']];
const LAPTOP: Dot[] = [[8, 8, 'L'], [9, 8, 'L'], [10, 8, 'L'], [9, 9, 'L']];

export interface Look { cap: string; shirt: string; extra: Dot[]; hair?: string }

const SKIN = '#f1c9a0';
export const LOOKS: Record<Role, Look> = {
  director: { cap: '#d4483b', shirt: '#7a6a5a', extra: MEGAPHONE },
  designer: { cap: '#42c3ae', shirt: '#375b58', extra: PALETTE_BOARD },
  editor: { cap: '#3f7fd9', shirt: '#3b3a52', extra: SCREEN },
  sound: { cap: '#e5b84b', shirt: '#5a4a3a', extra: HEADPHONES },
  colorist: { cap: '#8e5bd1', shirt: '#4a5a4a', extra: PALETTE_BOARD },
  qa: { cap: '#4fb273', shirt: '#4a4a5a', extra: GLASSES },
  you: { cap: '#7a4a2a', shirt: '#c9b08a', extra: LAPTOP },
};

const COLORS: Record<string, string> = {
  S: SKIN, E: '#1b1612', M: '#a8573f', D: '#8a6a4a', H: '#2b2a30', G: '#1b1612', X: '#e8833a', W: '#8fe0ff', k: '#17323a',
  r: '#e84a4a', g: '#58d27a', b: '#4a8ae8', L: '#c9c9d0',
};

export const SPRITE_SIZE = 12;

/** The pixels of one character, as [x, y, color] (the base, then the prop over it). */
export function spritePixels(role: Role): Array<[number, number, string]> {
  const look = LOOKS[role];
  const out: Array<[number, number, string]> = [];
  BASE.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      if (ch === '.') continue;
      out.push([x, y, ch === 'C' ? look.cap : ch === 'B' ? look.shirt : (COLORS[ch] ?? '#ff00ff')]);
    }
  });
  for (const [x, y, key] of look.extra) {
    const at = out.findIndex(([px, py]) => px === x && py === y);
    const color = COLORS[key] ?? '#ff00ff';
    if (at >= 0) out[at] = [x, y, color]; else out.push([x, y, color]);
  }
  return out;
}
