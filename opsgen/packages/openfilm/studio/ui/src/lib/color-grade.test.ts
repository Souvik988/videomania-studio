import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEUTRAL_GRADE, channelCurve, cleanGrade, colorGradeFilter, colorGradeOf, wheelRgb, withColorGrade } from './color-grade.ts';
import { gradeFilter, gradeOf } from './grade.ts';
import { pageLayout } from './edit-pages.ts';
import { DEFAULT_WORKSPACE } from './workspaces.ts';

test('a neutral grade writes nothing and reads back as neutral', () => {
  assert.equal(colorGradeFilter(NEUTRAL_GRADE), null);
  assert.equal(withColorGrade('brightness(1.1)', NEUTRAL_GRADE), 'brightness(1.1)');
  assert.deepEqual(colorGradeOf(undefined), NEUTRAL_GRADE);
  assert.deepEqual(colorGradeOf('brightness(1.1)'), NEUTRAL_GRADE);
});

test('a grade round-trips through the clip filter, after a library look and before the adjustments', () => {
  const g = cleanGrade({ ...NEUTRAL_GRADE, exposure: 0.5, contrast: 20, temperature: -30, sharpness: 40, lift: { x: 0.3, y: -0.2, lum: 0.1 } });
  const look = gradeFilter('filters/teal', { sat: 0.8 }, 1);
  const f = withColorGrade(`${look} contrast(1.2) blur(2px)`, g)!;
  assert.deepEqual(colorGradeOf(f), g);
  assert.equal(gradeOf(f)?.id, 'filters/teal');
  assert.ok(f.indexOf('openfilm-look') < f.indexOf('openfilm-grade'));
  assert.ok(f.trimEnd().endsWith('contrast(1.2) blur(2px)'));
  /* replaced, not stacked; taken off at neutral */
  const again = withColorGrade(f, { ...g, contrast: -10 })!;
  assert.equal(again.split('openfilm-grade').length, 3);
  assert.equal(colorGradeOf(again)?.contrast, -10);
  assert.equal(withColorGrade(again, NEUTRAL_GRADE), `${look} contrast(1.2) blur(2px)`);
});

test('grade numbers are kept in range; wheel pushes keep brightness', () => {
  const g = cleanGrade({ exposure: 9, contrast: -500, gain: { x: 3, y: 4, lum: 7 } });
  assert.equal(g.exposure, 3);
  assert.equal(g.contrast, -100);
  assert.ok(Math.hypot(g.gain.x, g.gain.y) <= 1.0001);
  assert.equal(g.gain.lum, 1);
  const [r, gg, b] = wheelRgb({ x: 1, y: 0, lum: 0 });
  assert.ok(r > 0 && gg < 0 && b < 0);
  assert.ok(Math.abs(r + gg + b) < 1e-9);
});

test('the tone curves: neutral is straight, exposure brightens, lift raises black, highlights stay in range', () => {
  const straight = channelCurve(NEUTRAL_GRADE, 0);
  straight.forEach((v, i) => assert.ok(Math.abs(v - i / 16) < 1e-3));
  const up = channelCurve({ ...NEUTRAL_GRADE, exposure: 1 }, 1);
  assert.ok(up[4]! > straight[4]!);
  const lifted = channelCurve({ ...NEUTRAL_GRADE, lift: { x: 0, y: 0, lum: 1 } }, 2);
  assert.ok(lifted[0]! > 0.2);
  for (const v of channelCurve({ ...NEUTRAL_GRADE, highlights: 100, exposure: 3 }, 0)) assert.ok(v >= 0 && v <= 1);
});

test('pages lay out over the Edit page layout', () => {
  const edit = { ...DEFAULT_WORKSPACE, assets: true, layers: true, inspector: false, timelineHeight: 200 };
  assert.equal(pageLayout('edit', edit), edit);
  const color = pageLayout('color', edit);
  assert.equal(color.inspector, true);
  assert.equal(color.assets, false);
  const audio = pageLayout('audio', edit);
  assert.equal(audio.timeline, true);
  assert.ok((audio.timelineHeight ?? 0) >= 300);
  assert.equal(audio.timelineEdge, 'top');
  const preview = pageLayout('preview', edit);
  assert.deepEqual([preview.timeline, preview.inspector, preview.assets, preview.layers], [false, false, false, false]);
});

test('a vignette multiplies a radial falloff and reads back', () => {
  const g = cleanGrade({ ...NEUTRAL_GRADE, vignette: 60, vignetteSize: -20 });
  const f = colorGradeFilter(g)!;
  const svg = decodeURIComponent(f.replace(/^url\("data:image\/svg\+xml,/, '').replace(/#openfilm-grade"\)$/, ''));
  assert.ok(svg.includes('feImage') && svg.includes("operator='arithmetic'") && svg.includes("primitiveUnits='objectBoundingBox'"));
  assert.deepEqual(colorGradeOf(f), g);
});
