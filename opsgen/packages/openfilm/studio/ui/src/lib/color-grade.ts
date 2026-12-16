/**
 * The Color page's grade: a primary color correction a clip wears, written into its CSS `filter` as one SVG filter in a
 * data URL (`url("data:image/svg+xml,…#openfilm-grade")`), right after a library look (lib/grade) and before the
 * inspector's adjustments, so a mask's stroke stays last. The numbers the panel shows ride along in the SVG
 * (`data-grade='{…}'`), so the panel reads them back exactly; the film renders the SVG, so an export looks the same.
 *
 * Controls (each 0 = as is):
 *  - basic: exposure (stops), contrast, highlights, shadows, offset, sharpness
 *  - color: saturation, vibrance, temperature, tint
 *  - wheels: lift (shadows), gamma (mids), gain (highlights), global — each a color push (x, y on the wheel) and a
 *    luminance amount (y)
 *
 * Pure: no React, no DOM, so `node --test` runs it.
 */
import { filterParts } from './clip-look.ts';
import { isLookPart } from './grade.ts';

export const GRADE_FILTER_ID = 'openfilm-grade';

/** A wheel: a push toward a hue (x right = red, angle on the wheel; length up to 1) and a luminance amount (-1…1). */
export interface Wheel { x: number; y: number; lum: number }
export type WheelKey = 'lift' | 'gamma' | 'gain' | 'global';
export const WHEEL_KEYS: readonly WheelKey[] = ['lift', 'gamma', 'gain', 'global'];

export type SliderKey = 'exposure' | 'contrast' | 'highlights' | 'shadows' | 'offset' | 'sharpness' | 'saturation' | 'vibrance' | 'temperature' | 'tint' | 'vignette' | 'vignetteSize';
export const BASIC_KEYS: readonly SliderKey[] = ['exposure', 'contrast', 'highlights', 'shadows', 'offset', 'sharpness'];
export const COLOR_KEYS: readonly SliderKey[] = ['saturation', 'vibrance', 'temperature', 'tint'];
export const VIGNETTE_KEYS: readonly SliderKey[] = ['vignette', 'vignetteSize'];

export type ColorGrade = Record<SliderKey, number> & Record<WheelKey, Wheel>;

/** Each slider's range in the panel's numbers. */
export const SLIDER_RANGE: Record<SliderKey, { min: number; max: number; unit: string; step: number }> = {
  exposure: { min: -3, max: 3, unit: ' st', step: 0.05 },
  contrast: { min: -100, max: 100, unit: '', step: 1 },
  highlights: { min: -100, max: 100, unit: '', step: 1 },
  shadows: { min: -100, max: 100, unit: '', step: 1 },
  offset: { min: -100, max: 100, unit: '', step: 1 },
  sharpness: { min: 0, max: 100, unit: '', step: 1 },
  saturation: { min: -100, max: 100, unit: '', step: 1 },
  vibrance: { min: -100, max: 100, unit: '', step: 1 },
  temperature: { min: -100, max: 100, unit: '', step: 1 },
  tint: { min: -100, max: 100, unit: '', step: 1 },
  vignette: { min: 0, max: 100, unit: '', step: 1 },
  vignetteSize: { min: -100, max: 100, unit: '', step: 1 },
};

const ZERO_WHEEL: Wheel = { x: 0, y: 0, lum: 0 };
export const NEUTRAL_GRADE: ColorGrade = {
  exposure: 0, contrast: 0, highlights: 0, shadows: 0, offset: 0, sharpness: 0, saturation: 0, vibrance: 0, temperature: 0, tint: 0, vignette: 0, vignetteSize: 0,
  lift: ZERO_WHEEL, gamma: ZERO_WHEEL, gain: ZERO_WHEEL, global: ZERO_WHEEL,
};

const SAMPLES = 17;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : 0);

/** A grade read from anything (missing or broken numbers are 0, everything kept in range). */
export function cleanGrade(v: unknown): ColorGrade {
  const d = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { ...NEUTRAL_GRADE } as ColorGrade;
  for (const k of Object.keys(SLIDER_RANGE) as SliderKey[]) out[k] = num(d[k], SLIDER_RANGE[k].min, SLIDER_RANGE[k].max);
  for (const k of WHEEL_KEYS) {
    const w = (d[k] && typeof d[k] === 'object' ? d[k] : {}) as Record<string, unknown>;
    let x = num(w.x, -1, 1), y = num(w.y, -1, 1);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    out[k] = { x: r3(x), y: r3(y), lum: num(w.lum, -1, 1) };
  }
  return out;
}

export const isNeutralGrade = (g: ColorGrade) => JSON.stringify(cleanGrade(g)) === JSON.stringify(NEUTRAL_GRADE);

/** A wheel's push as an RGB offset (-1…1 each): the wheel's angle is the hue, red to the right, as color wheels do. */
export function wheelRgb(w: Wheel): [number, number, number] {
  const len = Math.hypot(w.x, w.y);
  if (!len) return [0, 0, 0];
  const a = Math.atan2(w.y, w.x);
  /* three channels 120° apart; the mean taken out so a push only shifts the color, not the brightness */
  const rgb = [0, 1, 2].map((i) => Math.cos(a - (i * 2 * Math.PI) / 3) * len) as [number, number, number];
  const mean = (rgb[0] + rgb[1] + rgb[2]) / 3;
  return rgb.map((c) => c - mean) as [number, number, number];
}

/** One channel's tone curve (`c` 0 red, 1 green, 2 blue), sampled evenly over 0–1. */
export function channelCurve(g: ColorGrade, c: 0 | 1 | 2): number[] {
  const lift = wheelRgb(g.lift)[c] * 0.25 + g.lift.lum * 0.25 + wheelRgb(g.global)[c] * 0.1;
  const gamma = wheelRgb(g.gamma)[c] * 0.6 + g.gamma.lum * 0.6;
  const gain = wheelRgb(g.gain)[c] * 0.4 + g.gain.lum * 0.5 + g.global.lum * 0.3;
  const offset = g.offset / 400 + wheelRgb(g.global)[c] * 0.08;
  const exposure = 2 ** g.exposure;
  const k = 1 + g.contrast / 100;
  return Array.from({ length: SAMPLES }, (_, i) => {
    let x = i / (SAMPLES - 1);
    x = x * exposure;
    x = clamp(x + lift * (1 - x));                     // lift: moves the blacks, leaves white
    x = x ** (1 / Math.max(0.2, 1 + gamma));            // gamma: bends the mids
    x = x * (1 + gain);                                  // gain: scales toward the whites
    x = (x - 0.5) * k + 0.5;                             // contrast around mid grey
    x = x + (g.shadows / 100) * 0.3 * (1 - clamp(x)) ** 3;   // shadows: lift or crush the dark end
    x = x + (g.highlights / 100) * 0.3 * clamp(x) ** 3;      // highlights: push or pull the bright end
    return r3(clamp(x + offset));
  });
}

const svgData = (svg: string) => `data:image/svg+xml,${svg.replace(/[%#<>"]/g, (ch) => encodeURIComponent(ch))}`;

/** The filter function for a grade; null when it leaves the picture as it is. */
export function colorGradeFilter(grade: ColorGrade): string | null {
  const g = cleanGrade(grade);
  if (isNeutralGrade(g)) return null;
  const parts: string[] = [];
  /* vignette first: the picture multiplied by a radial falloff (white in the middle, darker to the corners) */
  if (g.vignette > 0) {
    const inner = r3(Math.min(0.95, Math.max(0.05, 0.5 + g.vignetteSize / 200)));
    const edge = Math.round(255 * (1 - g.vignette / 100));
    const ring = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'><radialGradient id='v' cx='.5' cy='.5' r='.71'><stop offset='${inner}' stop-color='#fff'/><stop offset='1' stop-color='rgb(${edge},${edge},${edge})'/></radialGradient><rect width='1' height='1' fill='url(#v)'/></svg>`;
    parts.push(`<feImage href='data:image/svg+xml,${encodeURIComponent(ring)}' x='0' y='0' width='1' height='1' preserveAspectRatio='none' result='vig'/>`);
    parts.push(`<feComposite in='SourceGraphic' in2='vig' operator='arithmetic' k1='1' k2='0' k3='0' k4='0'/>`);
  }
  /* temperature (blue ↔ amber) and tint (green ↔ magenta) as channel gains */
  const t = g.temperature / 100, n = g.tint / 100;
  if (t || n) {
    const rr = r3(1 + t * 0.18 + n * 0.06), gg = r3(1 - n * 0.14), bb = r3(1 - t * 0.22 + n * 0.06);
    parts.push(`<feColorMatrix type='matrix' values='${rr} 0 0 0 0 0 ${gg} 0 0 0 0 0 ${bb} 0 0 0 0 0 1 0'/>`);
  }
  const curves = ([0, 1, 2] as const).map((c) => channelCurve(g, c));
  const straight = curves.every((tbl) => tbl.every((v, i) => Math.abs(v - i / (SAMPLES - 1)) < 1e-3));
  if (!straight) {
    const fn = (c: 'R' | 'G' | 'B', tbl: number[]) => `<feFunc${c} type='table' tableValues='${tbl.join(' ')}'/>`;
    parts.push(`<feComponentTransfer>${fn('R', curves[0])}${fn('G', curves[1])}${fn('B', curves[2])}</feComponentTransfer>`);
  }
  /* saturation everywhere, plus half the vibrance (an SVG filter cannot weigh by how saturated a pixel already is) */
  const sat = 1 + g.saturation / 100 + g.vibrance / 200;
  if (Math.abs(sat - 1) > 1e-3) parts.push(`<feColorMatrix type='saturate' values='${r3(Math.max(0, sat))}'/>`);
  if (g.sharpness > 0) {
    const a = r3((g.sharpness / 100) * 0.9);
    parts.push(`<feConvolveMatrix order='3' preserveAlpha='true' kernelMatrix='0 ${-a} 0 ${-a} ${r3(1 + 4 * a)} ${-a} 0 ${-a} 0'/>`);
  }
  const data = JSON.stringify(g).replace(/'/g, '');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg'><filter id='${GRADE_FILTER_ID}' x='0' y='0' width='1' height='1' color-interpolation-filters='sRGB'${g.vignette > 0 ? " primitiveUnits='objectBoundingBox'" : ''} data-grade='${data}'>${parts.join('')}</filter></svg>`;
  return `url("${svgData(svg)}#${GRADE_FILTER_ID}")`;
}

/** Whether a filter function is the Color page's grade. */
export const isGradePart = (p: { name: string; args: string }) => p.name === 'url'
  && /^["']?data:image\/svg\+xml,/.test(p.args) && new RegExp(`#${GRADE_FILTER_ID}["']?$`).test(p.args);

/** The grade a clip's `filter` carries (neutral when it has none); null when the filter cannot be read. */
export function colorGradeOf(filter: string | undefined): ColorGrade | null {
  const parts = filterParts(filter);
  if (!parts) return null;
  const part = parts.find(isGradePart);
  if (!part) return { ...NEUTRAL_GRADE };
  let svg: string;
  try { svg = decodeURIComponent(part.args.replace(/^["']?data:image\/svg\+xml,/, '')); } catch { return null; }
  const m = /data-grade='([^']*)'/.exec(svg);
  if (!m) return null;
  try { return cleanGrade(JSON.parse(m[1]!)); } catch { return null; }
}

/**
 * A clip's `filter` with `grade` in place of the one it has: after a library look, before everything else. A neutral
 * grade takes it off. Null: no filter left.
 */
export function withColorGrade(filter: string | undefined, grade: ColorGrade): string | null {
  const parts = filterParts(filter);
  const kept = parts ? parts.filter((p) => !isGradePart(p)) : [];
  const fn = colorGradeFilter(grade);
  const looks = kept.filter(isLookPart).map((p) => `${p.name}(${p.args})`);
  const rest = kept.filter((p) => !isLookPart(p)).map((p) => `${p.name}(${p.args})`);
  const out = [...looks, ...(fn ? [fn] : []), ...rest].join(' ');
  return out || null;
}
