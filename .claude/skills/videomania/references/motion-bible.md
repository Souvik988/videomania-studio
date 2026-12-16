# The motion bible (user standard since 2026-11-29)

The user watched whatsapp-orders v4 and said it "couldn't be better": that film is the floor for every film from now
on, in every style. Not slop, not "easy motions". Every film must feel like the hardest, most creative animation the
viewer has seen. Think hardest about motion on every beat. This file is the method; `motion-kit` is the code.

- Reference film: `~/video-production-workbench/hf/whatsapp-orders/film3` (HyperFrames; `make_bg.mjs` fields,
  `make_fx.mjs` transitions, `compositions/s1|s2|s14|s15.html` the hardest scenes) → `output/shotlin-v5/whatsapp-orders-v4.mp4`.
- Motion kit (reusable code): `<opsgen>/packages/openfilm/src/motion-kit/` — `motion-kit.js` (window.MK runtime),
  `fields.mjs` (living colour fields), `transitions.mjs` (11 animated transitions), `audio-env.mjs` (loudness,
  onsets, beat grid). Demo/regression film: `~/video-production-workbench/hf/motion-kit-demo` (`node build.mjs`).
- OpsGen Rig (After-Effects scene graph: camera, nulls, parenting, keyframes with bezier tangents, text animators,
  wiggle, osc, trim paths, point tracking): `<opsgen>/packages/openfilm/rig/README.md`.

## 0. THE r01 v2 STANDARD (user order 2026-12-01: "very hardcore, every time")

The user reviewed Shotlin r01 v2 (`~/video-production-workbench/hf/reels/r01`, output
`output/shotlin-v6/r01-checkout-friction-and-forced-account-creation.mp4`) and loved it. It is now the floor
for every film. Before writing ANY scene: listen to the script line by line and ask "what is the bulkiest,
most physical, most creative motion I can code for this exact line?" Then write it. These are hard rules.

### 0.1 Code volume = motion quality
- Every scene HTML is **at least 200–300 lines**. When a beat can be better (hook, stat reveal, the "drop",
  a turning point), write **500–700 lines** for that single animation. A 40-line scene is a draft, not a scene.
- **A hardest-animation idea every 2–3 seconds.** Every 2–3 s of voice there must be a new, strong, creative,
  physical idea (a slam, a break-through, a breakout, a 3D orbit, a reveal, a camera move) — never a hold.
- Bulk means more DISTINCT moves on more spoken words: entrance → reaction → secondary motion → impact →
  aftermath, on every key word. Not padding, not repeated tweens.
- Put reusable power into per-film libraries (r01: `assets/js/r01-app.js` APP, `assets/js/r01-fx.js` FX)
  and still write 200–300+ scene-specific lines on top.

### 0.2 Phone and app screens (never blank, never same-y)
- Any phone shows a REAL, working app screen: a real layout at 390x844 logical size, scaled into the phone
  (`APP.mount` fills the screen edge to edge: width-fit + matching height — NO gaps at the bezel, NO offsets
  or tilts of the screen inside its frame).
- The phone is a real extruded 3D object (`APP.phone`: edge slabs, camera bump, side buttons, glare) with a
  hand-held drift computed from time.
- Every screen in a sequence has its OWN design (colour, layout, components): home / product / dark login
  wall / cart / address with map + keyboard / purple slot picker / navy payment / success. Never 5 copies
  of one card with the title changed.
- Screens DO things: real taps (press + ripple), typing with caret, add-to-cart flights in an arc to the
  cart badge, stepper/badge counters, fee rows dropping in, totals counting, screen-to-screen pushes,
  Face-ID unlock, notifications.
- Real product imagery inside the UI (Codex packshots), real brand marks when named.

### 0.3 Assets first (Codex)
- Generate real assets with the Codex bridge (`OpenMontage/projects/deal-40k/tools/gpt-image`, Terra
  high): transparent 3x2 sticker sheets (packshots, glossy 3D props), real textures (concrete), real
  background plates (night street). Slice with `slice.py`. Run 4 in parallel in the background.

### 0.4 Signature moves to use (and invent more like them)
- 3D TEXT ORBITING an object (`FX.orbit`): letters circle the phone/number/button and pass BEHIND it
  (z-index flips), front letters bright, back letters dim and blurred.
- Physical impacts: walls that slam (MK.fall + squash + shake + shockwave + debris + dust), objects that
  break THROUGH walls (grid pieces exploding outward), bricks that grow out of a form field and crumble.
- Breakouts: a product leaves the screen in 3D; a number breaks out of the phone as giant extruded type
  with an odometer; a shopkeeper leaps through a screen-portal.
- Reveals: magnifier lens that reveals hidden text only inside the lens (clip-path), freeze-frame +
  desaturate + glitch on "phir?", swipe-to-delete with velocity and red trails.

### 0.5 The DROP must be clean and concrete
- On the film's peak beat (e.g. "tez audit"): FIRST clear the frame (old phone/labels exit, room dims),
  THEN the hero object drops in (fall + bounce + squash + flash + shockwave + camera kick), does a big
  concrete action (stopwatch hand whips 5 laps with a motion ghost and sparks, brakes, SNAPS on the word),
  THEN the title slams, THEN supporting text. Never stack a HUD, title and checklist over an old screen.

### 0.6 Layout hygiene (things the user caught)
- Text never leaves its box: pills get `white-space:nowrap; overflow:hidden` and a font sized to fit.
- Captions get per-scene zones that avoid every headline and hero (retune zones after every rebuild;
  zone value ≈ caption centre + ~55 px).
- Seek-safety: state tweened for a draw loop lives on its own paused `stl` timeline and the draw loop
  calls `stl.seek(lt, true)` first (GSAP renders children by start time). Drive loops set opacity 0 at lt=0.

### 0.7 Sound engineering (retention)
- Never chain random loops. Write an ARRANGED score per film (`r01/assets/score/score.py`): measure each
  CC0 track's drop points by per-second RMS; cut sections to story beats; a filter-swept hook that DROPS on
  the first impact; music dies on a "switch off"; hard silence before a big number; the hook motif returns
  for "FIX #1" and the CTA; breakdowns on emotional lines; a tape-stop on "kaafi nahi"; muffled-through-
  the-window → open on unlock; sub-boom hits on impacts; sidechain ducking under the voice.
- A full SFX cue sheet re-timed to the NEW visuals (r01: 207 cues in `assets/score/cues.mjs`): every tap,
  key burst, flight, stamp, impact, reveal. Final loudness −14 LUFS, peak ≤ −2 dB (check after render).

## 1. Non-negotiables (fail any = not done)
1. **No colour on the same colour.** Every frame has a contrast-safe field. UI green never on a green field.
2. **No plain cuts.** Every scene change is an animated transition from `transitions.mjs` (or a stronger custom one),
   flooding in the next field's colour, carried by one object (the carrier dot) so the eye never resets.
3. **Coded, story-driven backgrounds.** Living fields that flip on spoken words with a pattern that SAYS the line
   (chat storm for messages, waveform for a voice note, coin rain for money, map for an address, rings for a ping,
   ray burst for a reveal, strike stripes for "no"). AI stills are never wallpaper. Higgsfield/ChatGPT only make
   objects that must look real or illustrated (a character, a product, a phone mockup), never the motion itself.
4. **A bold idea on every beat** (0.5–1.2 s): a giant word, a number, a physical gag, a camera move. Something new on
   every spoken key word; a layout change every bar.
5. **Hand-built motion only.** Claude builds every move scene by scene in HyperFrames/GSAP + the kit. No template
   effect picked by a director script, no random flying objects, no photoreal B-roll, no fake lip-sync.
6. **Hook = visual pattern interrupt in frame 0** (light, a dot, a slice, a flash), sound hit on frame 0, the first
   spoken words become kinetic 3D type, a payoff burst inside 4 s.
7. **Everything contextual, and EXACT.** Every element comes from what the line says. If a viewer can't say why it's
   there, cut it. When the voice names a real thing, show THAT thing, not a generic stand-in: "WhatsApp" = the real
   WhatsApp mark (green bubble, white outline, handset; coded as `assets/gen/whatsapp.svg`), never a generic chat
   bubble; a named app, brand, product, place, coin, document or device = its exact recognisable form (colour, shape,
   logo, UI). Draw brand marks in code (SVG) when they are simple, or generate them; ask before downloading any file.
   Generic icons are allowed only for unnamed, generic ideas ("a message", "an order"). (User rule 2026-11-29.)
8. **Mascot/character at 3–4 key beats only**, each with one strong take (anticipation → pose → overshoot → settle).
9. **Captions are motion design, not a fixed card.** Kinetic 3D block type: each word a solid slab (white on dark
   fields, black on light fields, the key word on a brand-colour slab) that flips up on its spoken time, tilted,
   with an extruded edge; the phrase breathes while it holds and flips away when it ends. The position moves per scene
   into the space the scene leaves free (middle, lower third, beside the action), never the same spot every time and
   never over the scene's key content; keep the block above y≈1500 (Reels/TikTok UI) and below y≈300. Captions are
   skipped where the scene's own type already says the line. Generator: `film3/make_caps.mjs`.
10. Keep the user's approved voice, script, music and SFX untouched when upgrading; upgrades happen on the existing
   film, not by rebuilding it.

## 2. The scene gate: "is this the hardest motion?" (check every scene before render)
A scene passes only with ALL of these layers moving, each with its own timing:
- [ ] **Primary action** that tells the line (the thing flies, cracks, unfolds, counts, rewinds).
- [ ] **A rig**: something parented and driven (pendulum tag on a pin, door on a hinge, IK arm, walk cycle on a
      body, coin flip, phone with a back plate turning in 3D, awning swinging, child elements following a parent).
- [ ] **Physics in the easing**: springs, pendulum settle, gravity + bounces, squash on impact, inertia. Never a
      linear move; never only `power2` everywhere.
- [ ] **Secondary + follow-through**: shards, trails, ripples, rings, dust, shine sweeps, overlapping action.
- [ ] **Camera**: a push, a lean, a follow, a crash zoom, a shake on impact, rack focus (blur what is not the subject).
- [ ] **Typography in 3D**: per-character flips with extrusion (`MK.type3D`, `MK.extrude`), slams, scrambles,
      odometers — never a plain fade-in label for a key word.
- [ ] **A living background** behind it (field + pattern + giant tone-on-tone word).
- [ ] **A surprise** at least every ~10 s (the rewind, the seal cracking on its own crack line, the 47 burst).
- [ ] **Sound sync**: every move lands on an existing cue (whoosh, pop, hit, chime) or a word onset.
- [ ] **Exact visuals**: every named thing on screen is the real thing (WhatsApp = the WhatsApp mark).
- [ ] **Readable**: text ≥ 28 px, contrast ≥ 4.5:1 on reading text, one idea per frame, nothing cropped.

## 3. The method (the order that produced v4)
1. **Study first.** Words with timings (`vo/words*.json`), the music's beat grid (`audio-env.mjs`), the existing
   SFX cues. Reference reels: extract frames at 6 fps and write what changes every 0.5 s.
2. **Colour script.** A field per beat with contrast rules (black / navy / cobalt / ember / yellow / cream / red),
   flipping on spoken words (`fields.mjs`). Decide the carrier (a dot, one colour per act: green → brand ember after
   the reveal).
3. **Transition plan.** One per cut, never the same twice in a row: iris (from the carrier), goo ink, slice (dot →
   light line), swipe, tiles (calendar/grid moments), bars, radial (clock/time), shatter (a break), glitch (tech
   failure), fold (a page/story), zoomword (crash through the key word).
4. **Scene by scene, by hand.** Write each scene as a small rigged animation: what is the parent, what hangs from
   it, what is the camera doing, what has physics, what is the 3D type, what is the surprise. Use the kit helpers.
5. **Check.** `hyperframes check --json` (0 errors, 0 runtime errors); fix overlapping tweens and lint.
6. **Look.** Snapshot 20–40 frames across the film and READ them: contrast, stray elements, things visible before
   their moment, crops, text over text. Fix, snapshot again.
7. **Render** delivery quality, one render at a time; normalise to -14 LUFS, true peak ≤ -1 dB; contact strip.
8. Report plainly what changed and what was only checked in stills (never claim to have watched or heard it).

## 4. Seek-safety gotchas (learned the hard way)
- A CSS `transform` on an element GSAP also tweens breaks it (bars stuck covering the film). Position with
  left/top, start states in the first `fromTo`, never `translateY(-100%)` + `yPercent`.
- `fromTo` renders its FROM state immediately at build: rings, scanlines and shards showed from frame 0. Anything
  that must be invisible until its moment: CSS `opacity:0` and `immediateRender: false` on the reveal tween.
- Never `Math.random`/`Date`; use `MK.rng(seed)`. Canvas, particles and paths are drawn from time via `MK.drive`.
- Captions on a `.clip` animate opacity only. Texture layers (giant words, transition floods) get
  `data-layout-ignore`. A sub-composition needs `window.__timelines['<id>']`; the root needs `main`.
- 3D flips: cap `rotationX` at about ±75° for small elements with `transformPerspective` (past 90° a slab crosses the
  camera plane and smears across the frame for a frame), never put per-word 3D inside a `preserve-3d` parent, and
  never let an exit tween start before the same element's entrance has finished.
- Clip-path halves of a raster image leave a visible seam: break things along a drawn crack (SVG clipPaths that
  share the crack polyline) and swap whole → halves on the frame the crack completes.

## 5. The engines and the technique catalogue (2026-11-30)
Every technique in the professional vocabulary (328 of them: motion graphics, transitions, typography,
illustration, camera, character, UI, data, particles/physics, VFX/compositing, 3D, time, audio-reactive,
interpolation, styles) is mapped to how the editor builds it in `<opsgen>/packages/openfilm/src/motion-kit/catalogue.mjs`:
246 have a real engine, 41 are exact recipes, 41 are written approximations (no fake claims). Look one up:
`opsgen motion list <words>` (e.g. `opsgen motion list dolly zoom`). Expert timing rules per category:
`opsgen motion tips <category>` (knowledge/expert-motion.md, distilled from scraped craft sources).
Install the whole kit into a film: `opsgen motion install <film>` (copies the runtime, adds script tags + the
Three.js import map). Audio: `opsgen motion audio voice.mp3` (rms, onsets, beats, bass/mid/treble, 16-band spectrum).

| module | what it builds |
|---|---|
| `motion-kit.js` | core: drive/noise/rng, spring/pendulum/inertia eases, squash, shake, wiggle, IK, walk, bezier paths + trails, trim paths, 3D type + extrusion, scramble, odometer, emitter, fall, parallax, rack focus, audio react, cloneStyled |
| `mk-type.js` | text on path, stroke reveal → fill, karaoke, 3D word carousel, fragmentation, replication, particle assembly, variable-font axes, stretch, wave, handwriting, mask reveal, glyph melt |
| `mk-shape.js` | path morph (arc-length resampled), smear, repeater, isometric stage, exploded view, liquid ripple / wave warp / turbulence, puppet-pin mesh deformation, brush stroke, stop-motion, finite loops, doodles |
| `mk-camera.js` | 3D camera rig: dolly, truck, pedestal, pan/tilt, roll, orbit, arc, crane, seek-safe dolly zoom, rack focus with depth blur, handheld, impact shake |
| `mk-physics.js` | verlet ropes/cloth/soft bodies, rigid bodies with collisions, boids flocking, force-field particles (attract/repel/vortex/curl-noise advection), smoke, fractal growth (all baked deterministic) |
| `mk-data.js` | bars, bar-chart race, line + area reveal, donut, radial, heatmap, sankey, network graph with packets, timeline, map route |
| `mk-ui.js` | Material eases, card stack, bento, glass, neumorphic, HUD, terminal, code typing, pipeline, skeleton, cursor choreography, shared element, floating UI, press |
| `mk-vfx.js` | RGB split, VHS, light leak, film burn, lens flare, god rays, flash, light wrap, grain, corner pin (homography), chroma key, luma/track matte, pixel sort, datamosh, slice glitch, time remap + speed ramp, echo, spectrum bars |
| `mk-three.mjs` | real 3D: studio lights + PBR, extruded 3D text, cloner + effector, vertex blob, shader background, turntable, exploded view, spline camera, material animation, depth of field |
| `fields.mjs` / `transitions.mjs` | living colour fields; 11 animated transitions |

Regression films (prove the kit renders before trusting it): `~/video-production-workbench/hf/motion-kit-demo`
and `~/video-production-workbench/hf/motion-kit-demo2` (8 categories, 41 s). When a kit function changes, re-snapshot
them.

**Choosing like a 20-year editor:** for every beat ask (1) what is the ONE idea, (2) which technique family says it
literally (catalogue), (3) what is the rig/physics/camera layer on top, (4) the timing from the playbook, (5) how
it hands over to the next beat (velocity matching, carrier object). Combine 3–5 techniques per scene, never one.

## 6. Styles
Any style the user asks for (Swiss, brutalist, Bauhaus, editorial/Vox, cyberpunk, Y2K, pixel, clay, hand-drawn,
monochrome, maximalist, generative) gets the SAME gate: fields that contrast, animated transitions, rigs, physics,
3D type, camera, a surprise per ~10 s. Change the palette, shapes and textures, never the depth of the motion.

### 6.1 ONE UNIVERSE: 3D stickman (default look for every reel, user order 2026-12-16)
Evidence: `Desktop/video editor/scripts/VIRAL-STORY-STUDY.md`. One film = one 3D place, one cast, one light plan, one
palette. Sections 0–5 still apply in full; only the mix of art styles inside one film is gone.

- **Cast:** head about 1/3 of body height, thin dark limbs with real elbows and knees, inverted-hull outline (constant
  on-screen width), one identity object each. Cloth, hats and props carry real texture.
- **Faces:** canvas-texture rig with at least 6 states plus blinks; eyes move 2–4 frames before the head; brows do the
  acting. Never a frozen face for more than 1 s.
- **Body:** anticipation → action → overshoot → settle. Weight shifts, foot contact without sliding, breathing in holds,
  hands that really grip (parent the prop to the hand).
- **World:** modelled set with wear (stains, posters, wires, shutters), PBR materials, soft shadows, fog, particles that
  belong (rain, steam, dust). Facts live on signboards, bills, calendars and phones in the set.
- **Light:** one warm key against cool shadow, rim light on every character, lamps that really light what is near them.
  State the time of day for every shot.
- **Lens:** change size or side on every cut; foreground object in wides; depth of field with rack focus; low angles for
  power, high for trouble; handheld drift in panic, locked-off for jokes.
- **Cutting:** 1.2–1.8 s typical shot, cut on the verb; one 4–6 s breath at the emotional beat (still alive inside).
- **Numbers become physical** in the same world: crowds, stacks, weather, rows of shutters. No floating infographics.
- **Inside the story:** at least two point-of-view shots and one move that travels *into* something (phone, fridge,
  barcode, bill).
- **Test before building all scenes:** one finished 3 s hero shot (cast + set + light) must look good as a still at full
  size. If it doesn't, fix the engine first.
