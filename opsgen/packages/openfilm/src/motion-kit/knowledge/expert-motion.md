# Expert motion playbook

How a senior motion designer decides timing, easing and choreography. Distilled from the sources listed at the end
(Adobe, School of Motion, Material Design, Motion Design School, Flourish, JangaFX, Cornell boids notes and others)
plus production practice on OpsGen films. Every rule names the kit call that applies it. At 30 fps one frame is
33 ms.

## Principles (the 12, applied to motion graphics)
- **Easing first.** Easing is most of what reads as "professional". Never linear for anything that starts or
  stops on screen; linear is for constant drift (backgrounds, conveyor belts, the camera's slow push).
- **Timing = weight.** The same move over 10 frames feels light and snappy, over 30 frames heavy and dramatic.
  Small UI: 6–12 frames. Hero object: 15–24. Camera moves: 30–90.
- **Anticipation.** Before a big move, a small move the other way (scale 0.94, y +12) for 3–5 frames.
- **Follow-through and overlapping action.** Parts that hang off the main body (tags, hair, antennas, awnings,
  labels) stop 80–200 ms after it, overshoot and settle (MK.pendulumEase, MK.springEase).
- **Arcs.** Things that travel go on curves, not straight lines (MK.bezier + MK.followPath). A straight line only
  for mechanical or UI motion.
- **Slow in, slow out**, but asymmetric. Enter with deceleration (expo.out / emphasized-decelerate), exit with
  acceleration (power3.in / emphasized-accelerate) and make exits faster than entrances.
- **Squash and stretch.** Keep the volume: scaleX 1+a ⇔ scaleY 1−a (MK.squash). The origin sits at the contact point.
- **Secondary action.** One main action at a time; secondary actions (particles, ripples, rings) support it at
  lower contrast and never steal the eye.
- **Staging.** One thing demands attention per moment. Dim, blur or shrink everything else (MK.rackFocus).
- **Exaggeration.** Push the key beat further than looks "correct" (scale 1.3 punch, 20–30 px shake).
- **Solid drawing.** Depth cues: shadows that move with height, parallax, extrusion.
- **Appeal.** Clear silhouettes, a consistent personality of motion per film.

## Graph editor thinking (value and speed graphs)
- Shape the **value graph**: a steep middle and flat ends gives fast motion with soft starts and stops. Separate
  dimensions so x and y can ease differently (a throw: x linear-ish, y gravity).
- The **speed graph** shows velocity. A spike means a snap, a plateau means constant speed. Influence above 70%
  on both handles is the "expo" look: sudden, then a long settle.
- **Velocity matching**: when one move hands over to the next, outgoing speed equals incoming speed (expo.in into
  expo.out), or the hand-off reads as a stall.
- Custom curves come from `MK.EASE` (a cubic-bezier solver) and Material's emphasized `[0.2, 0, 0, 1]`.

## Durations and eases (UI and SaaS)
- Material defaults:

  | Move | Ease | Duration |
  |---|---|---|
  | On-screen | emphasized | 500 ms |
  | Enter | emphasized-decelerate | 400 ms |
  | Exit | emphasized-accelerate | 200 ms |
  | Small utility move | standard | 300 / 250 / 200 ms |

- An exit that ends at peak speed says "gone for good". One that ends at rest just off screen says it can come back.
- Choreography: stagger siblings 40–80 ms. The parent container leads and its children follow. The hero element
  moves last and furthest.
- Micro-interactions: press 80 ms down and 80 ms up, with a ripple of 0.5 s. Then the state changes (MK.press).

## Kinetic typography
- The words support the voice rather than repeat it. Give one key word per beat a real treatment (3D flip, slab,
  scale punch). Supporting words stay quieter.
- A per-character stagger of 20–40 ms reads as a cascade. Above 60 ms per letter it reads as typing.
- Keep 3D flips under about 75° of rotationX at small sizes, or the slab passes the camera plane.
- Extrusion depth is 6–12 px on 150–300 px type, darker toward the back (MK.extrude).
- Text on a busy field needs a slab, a stroke or extrusion. Contrast is at least 4.5:1, size at least 28 px at 1080 wide.

## Smears, trails and speed
- A move faster than about 1/3 of the screen per frame needs smear (MK.smear) or a trail (followPath trail /
  MK.echo), or it strobes.
- The smear is 1–2 frames long along the velocity; scaleX ≈ 1 + v·k and scaleY ≈ 1/√scaleX.
- Motion blur (`data-motion-blur="on"`) samples sub-frames for real blur. Use smear frames for a stylised look.

## Camera
- Every scene has a camera intent: push (tension), pull (reveal context), orbit (show dimension), crane (scale
  and arrival), roll (chaos), handheld (documentary).
- Camera moves are slow (1–3 s) with power2.inOut. Snap moves (whip, crash) last 0.15–0.3 s with motion blur.
- Dolly zoom: the subject keeps its size while the background stretches. Use it for realisation moments
  (cam.dollyZoom).
- Rack focus moves attention without cutting: the blurred layer loses the eye (cam.rackFocus).
- Parallax: farther layers move less. Three or more depth planes read as 3D (MK.camera layers).

## Transitions
- Choose by meaning: an iris for focus, ink or goo for organic or liquid ideas, a slice for a hard turn, tiles
  for time or calendars, shatter for a break, fold for a page in a story, glitch for tech failure, zoomword for
  the key word.
- Cover in 0.25–0.35 s, reveal in 0.35–0.45 s, and do the cut while the frame is covered.
- Match cuts beat effects: end on a shape, start on the same shape (graphic match) or carry the motion
  vector (motion match).
- Never the same transition twice in a row. Carry one object (the carrier dot) through them.

## Physics and particles
- Gravity looks right at about 1800–2400 px/s² at 1080 px wide (MK.bodies, MK.fall). Restitution is 0.3–0.5 for
  objects and 0.7 for rubber.
- Pendulum settle: 3–4 visible swings decaying over 1–1.5 s (MK.pendulumEase).
- Boids: separation keeps them apart, alignment matches heading, cohesion pulls toward the group's centre. Add a
  goal to steer the flock into a composition (MK.boids goal).
- Curl noise gives a divergence-free, fluid-looking flow, with no sinks or sources. Advect particles through it
  for smoke, ink or magic (MK.curl, MK.forceParticles curl).
- Bake simulations once, at a fixed step; that keeps the render seek-safe.

## Data visualisation
- Reveal the story in the order the voice tells it: slow-reveal charts, one series at a time, with annotations
  on the key point.
- Bars grow from the baseline with a 60–100 ms stagger, and the counter rides the bar's top (MK.bars).
- The key bar gets a colour and a punch; the axes stay quiet.
- Lines draw left to right with the value dot riding the head (MK.lineChart). Bar races keep object constancy:
  the same colour per entity, smooth re-ranking (MK.barRace).
- Numbers count with power3.out so they land softly; the final digit lands on the voice.

## Liquid, morph and deformation
- Morphing needs equal point counts and aligned start points: resample both shapes by arc length (MK.morph).
- Gooey looks come from blur plus an alpha-threshold filter on separate circles (transitions goo).
- Puppet pins: anchor the parts that should stay, move the pins of the parts that act. Falloff comes from distance
  (MK.puppet stiffness).

## VFX looks
- Light leaks, flares and god rays use `screen` or `lighter` blending, warm colours and soft edges. They breathe
  (noise) rather than sitting static.
- Chromatic aberration is a hit, not a state: 2–4 frames decaying (MK.rgbSplit env hit).
- Glitch on beats: slices in steps(10–15 fps), RGB offset, a scan band (MK.sliceGlitch, MK.vhs).
- Grain at 8–12% overlay ties CG layers to a cinematic look (MK.grain).

## Audio-reactive
- Map bass to scale or impact, mids to rotation or position, treble to sparkle and particles (MK.bandsAt).
- Smooth envelopes: attack fast (1–2 frames), release slow (6–10 frames), or the motion jitters.
- Cut and flip fields on beats; land hits on onsets (audio-env.mjs).

## Sources
Adobe "12 principles of animation"; motioncircles.com "12 principles applied to motion design"; Pluralsight
"Understanding the 12 principles"; School of Motion "Intro to the graph editor" and "Character rigging tools";
mtmograph "Graph editor"; Material Design 3 "Easing and duration"; Motion Design School "Smear and trails";
Angie Taylor "Kinetic typography techniques"; Flourish "Animated charts"; JangaFX "Curl noise"; Wikipedia and
Cornell ECE "Boids"; CSS-Tricks "SVG shape morphing"; Adobe Help "Puppet tools" and "Time remapping"; three.js
examples and post-processing docs. Scraped 2026-11-30 to `~/video-production-workbench/motion-research/md/`.
