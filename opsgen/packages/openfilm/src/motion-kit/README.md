# OpsGen motion kit

Hand-built motion, made reusable. Every film made with OpsGen / HyperFrames is held to the **motion standard**:
no colour on the same colour, no plain cuts, coded story-driven backgrounds, a bold idea on every beat, rigs and
physics in every scene, 3D kinetic type, a surprise every ~10 s, everything contextual. The full method and the
technique map (how every motion-design technique is built with these tools) is `~/.claude/skills/reel-motion/references/motion-bible.md`.

Quick start: `opsgen motion install <film>` · `opsgen motion list <words>` · `opsgen motion tips <category>` ·
`opsgen motion audio <file>` · `opsgen motion stats`. The full module table and the 328-technique map are in the
motion bible §5 and `catalogue.mjs`; expert timing rules in `knowledge/expert-motion.md`.
Extended runtime (load after motion-kit.js): `mk-type.js`, `mk-shape.js`, `mk-camera.js`, `mk-physics.js`,
`mk-data.js`, `mk-ui.js`, `mk-vfx.js` (window.MK) and `mk-three.mjs` (ES module, needs the import map).

| file | what | use |
|---|---|---|
| `motion-kit.js` | browser runtime `window.MK` (seek-safe) | copy to `<film>/assets/js/`, load after GSAP in `index.html` |
| `fields.mjs` | `fieldsComposition({fields, words, cuts, duration})` → `compositions/bg.html` | living colour fields + giant words |
| `transitions.mjs` | `transitionsComposition({cuts})` → `compositions/fx.html` | 11 animated transitions, carrier dot |
| `audio-env.mjs` | `node audio-env.mjs voice.mp3` → `voice.env.json` | loudness per frame, onsets, bpm, beat grid |

## MK (motion-kit.js)
- **determinism** `rng(seed)`, `noise(x, seed)`, `drive(tl, start, dur, fn(localT, p))` — anything that is not a
  plain tween is re-posed from time inside `drive`.
- **eases with physics** `springEase(zeta, freq)`, `pendulumEase(decay, swings)`, `inertiaEase(k)`.
- **secondary** `squash(tl, el, t)`, `shake(tl, el, t)` (decaying noise), `wiggle(tl, el, t, dur, {props, freq})`.
- **rigs** `ik2(l1, l2, dx, dy)`, `ikArm(tl, {upper, lower, l1, l2, root}, t, dur, target)`, `walk(tl, body, t, dur)`.
- **paths** `bezier(points)` (arc-length: `at(f)`, `angle(f)`), `followPath(tl, el, path, t, dur, {orient, scale,
  trail})`, `trimPath(tl, svgPath, t, dur, {start, end})`.
- **type** `splitChars`, `type3D(tl, el, t, {from, stagger, swing, out})`, `extrude(a, b, n)`, `scramble`,
  `odometer`, `typeOn`.
- **physics** `emitter(canvas, {count, origin, speed, angle, gravity, drag, turb, life, size, colors, shape,
  attract})` + `play(tl, emitter, t, dur)`, `fall(tl, el, t, {from, floor, bounces})`.
- **camera** `parallax(tl, [{el, depth}], t, dur, {x, y})`, `rackFocus(tl, sharp, soft, t)`.
- **audio** `envAt(env, t)`, `beatsIn(env, a, b)`, `react(tl, el, env, t, dur, map)`.

## Transitions (transitions.mjs)
`iris` · `goo` · `slice` · `swipe` (dir ±1) · `tiles` (from [row, col]) · `bars` · `radial` · `shatter` ·
`glitch` · `fold` · `zoomword` (word). Each: `{ at, type, to: '<next field colour>', dot: '<carrier colour>', x, y }`.
Cover ~0.32 s before `at`, reveal ~0.4 s after. Never the same type twice in a row.

## Fields (fields.mjs)
Patterns: `dots` (3D dot floor), `storm` (chat bubbles at the camera), `wave` (voice note), `lines` (scroll),
`plus` (calculator), `alarm` (red rings), `coins`, `grid52` (a year of weeks), `rings`, `map`, `strike`, `burst`.
A field with `from: [x, y]` floods in radially on a spoken word; without it, it flips under a cut.

Regression film: `~/video-production-workbench/hf/motion-kit-demo` (`node build.mjs`, then snapshot/render).
Rules learned: no CSS transform on GSAP-tweened elements; `immediateRender: false` + CSS `opacity:0` for anything
hidden until its moment; no `Math.random`; `data-layout-ignore` on texture layers.
