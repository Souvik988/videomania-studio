# Style DNA: styles learned from reference videos

Each style is a preset made by `vm style learn <video>`: its measured pace, motion events, energy, colour, sound and hook
(`styles/<id>/style.json`) plus the director's notes on what the eye sees. Only numbers and words are kept, never the video.
Use one: drag it from the editor's Templates panel (VM groups) or say its id, then `vm style brief <id> <film>` and build;
`vm montage <film> --voice V --reels DIR --style <id>` takes its pace, energy curve, effect rhythm, hook and loudness.

| id | family | cuts/s | motion events/s | energy | ground | LUFS | name |
|---|---|---|---|---|---|---|---|
| rf-01 | kinetic-collage | 0.504 | 0.448 | 0.114 | mid | -14.5 | Paper collage, word per beat |
| rf-02 | kinetic-collage | 0.232 | 0.322 | 0.16 | mid | -26.0 | Black and red UI story |
| rf-03 | kinetic-collage | 0.056 | 0.168 | 0.156 | light | -13.2 | Grid serif explainer |
| rf-04 | ui-3d | 0.0 | 0.262 | 0.376 | mid | -12.4 | Glass 3D UI counters |
| rf-05 | kinetic-collage | 0.335 | 0.587 | 0.274 | light | -22.5 | Acid-yellow cut-out type |
| rf-06 | kinetic-collage | 0.0 | 0.405 | 0.118 | light | -14.3 | Hero 3D object and bullets |
| rf-07 | ui-3d | 0.363 | 0.311 | 0.253 | light | -16.5 | Silver 3D AI icons |
| rf-08 | showreel | 0.121 | 0.121 | 0.066 | mid | -14.3 | Agency showreel, neon |
| rf-09 | talking-head | 0.291 | 0.238 | 0.168 | dark | -15.4 | Talking head and cinematic inserts |
| rf-10 | kinetic-collage | 0.0 | 0.267 | 0.146 | light | None | Paper cut-outs and doodles |
| rf-11 | dark-neon | 0.091 | 0.272 | 0.16 | dark | -32.7 | Purple neon quote |
| rf-12 | kinetic-collage | 0.52 | 0.455 | 0.559 | mid | -18.4 | Teal quote cut-outs |
| rf-13 | dark-neon | 0.75 | 0.5 | 0.174 | dark | -10.0 | Minimal orb, one line |
| rf-14 | kinetic-collage | 0.471 | 0.262 | 0.271 | light | -14.3 | Purple serif surreal |
| rf-15 | before-after | 0.038 | 0.456 | 0.094 | mid | -15.0 | Raw vs my edit |
| rf-16 | illustration | 0.189 | 0.244 | 0.112 | dark | -14.4 | Flat vector story |
| rf-17 | talking-head | 0.133 | 0.421 | 0.183 | mid | -14.5 | Tutorial, yellow keywords |
| rf-18 | dark-neon | 0.121 | 0.362 | 0.104 | dark | -12.8 | Red and green brand explainer |
| rf-19 | screen-tutorial | 0.054 | 0.509 | 0.111 | dark | -20.0 | Screen tutorial captions |
| rf-20 | poster | 0.05 | 0.702 | 0.0 | dark | -13.5 | Marker-type poster |
| rf-21 | before-after | 0.0 | 0.418 | 0.137 | light | -14.2 | Before and after cards |
| rf-22 | showreel | 0.411 | 0.269 | 0.275 | dark | -15.7 | Editing promo montage |
| rf-23 | talking-head | 0.06 | 0.359 | 0.179 | dark | -19.0 | Big captions, jump cuts |
| rf-24 | before-after | 0.0 | 0.292 | 0.074 | light | -14.2 | Before and after, architecture |
| rf-25 | talking-head | 0.613 | 0.417 | 0.15 | dark | -13.6 | Highlight-word tutorial |

## By family

### before-after

two phone-frame cards (small before, large after) on a light ground; the after card changes treatment on each phrase; handle bottom

- **rf-15** (raw-vs-edit, lime, phone-cards): 'Raw vs My edit': lime-to-grey gradient with grid, two phone-frame cards (raw small, edit large), green kinetic captions and overlay effects, brand mark bottom-right, white flash transitions. Build: two cards side by side, the edit card changes treatment each beat.
- **rf-21** (template, orange-blobs): Before/after template: white ground with orange blobs, a small 'Before' card and a large 'After' card, the After changes treatment per word (dark, spotlight, B/W, golden script), handle at the bottom. Build: two cards, treatment swap on each word.
- **rf-24** (template, orange-blobs, architecture): Same template as rf-21 with an older presenter; the After card swaps between an architectural sketch and render, staircases and a London clock tower with a serif caption. Build: as rf-21 with a themed After scene per phrase.

### dark-neon

black ground, glow type (title-neon), chromatic split and bloom on the payoff, orbs or glass cards; restraint: little on screen

- **rf-11** (purple, chromatic, calendar): Black with purple neon. Glowing italic type with a highlight bar, a stopwatch icon, an Instagram post card on grey, calendar dates defocusing into 'you start now' with chromatic fringe. Slow dolly feel. Build: neon italic type, chromatic split on the payoff, defocus transition.
- **rf-13** (minimal, orb, restraint): Extreme restraint: black, small white sans, 'Don't be perfect.' swaps word by word, one glowing pink orb and hollow circles drifting; the key word goes bold. Build: almost nothing on screen, one orb, weight change on the key word.
- **rf-18** (brand-explainer, red-green, glass): Dark brand explainer: black with red or green split lighting (red = problem, green = fix), thin white sans captions, glass line charts, glowing figures, a counter (721,196), a green 'BREAK' block with a streak. Build: red/green mood switch, glass chart cards, one counter.

### illustration

illustrated plates from the image bridge with parallax and one big numeral; warm palette

- **rf-16** (vector, narrative, sideways): Flat vector narrative (1946) in a warm palette with big red numerals; a landscape film rotated sideways inside the vertical frame; cinematic camera moves. Build: illustrated plates with parallax and a big numeral; keep the palette warm.

### kinetic-collage

graphics film: one hero object per beat as a transparent cut-out from the image bridge (asset-first), type from title-stagger / title-split / serif pages, ONE accent colour, objects scale-in with a soft shadow; cut at the motion-event gap

- **rf-01** (editorial, paper, word-per-beat): Cream paper ground with a faint grid. Small black headline words land one at a time next to a single hero object (lightbulb, clown emoji, sticky note, keyboard); exactly ONE accent word in coral/red. Halftone suit cut-out with a glowing round head on black for the pain beat. Objects slide/scale in with a soft drop shadow. Build: title-stagger words timed to the voice, one object per beat, one accent colour.
- **rf-02** (dark, ui-mockup, red-accent): Black ground, red accent only. Story told with UI mockups (phone with feed, falling chart card), money, a red-duotone statue in an ornate frame, thin circle and grid lines. Type mixes italic serif and bold sans, blur-in. Build: duotone red objects, one UI card per beat, mixed serif/sans lines.
- **rf-03** (editorial, serif-italic, grid): Pale grey grid ground. Serif-italic plus sans headline pairs; photo/3D objects (brain, target) with dotted callout rings; gradient bar charts rising; purple and amber shapes (stars, puzzle). Opens on 'Did You Know?' in a blue rounded tag. Build: grid ground, serif+sans pairing, one object per idea, charts that grow.
- **rf-05** (acid-yellow, cutout, collage): Grey ground with an acid-yellow block. Black-and-white cut-out people with TV heads, a halftone vintage computer, an anatomical heart. Huge overlapping condensed type that blurs in; scale-through transitions; a script signature end card. Build: yellow block + B/W cut-outs, oversized overlapping type, blur-scale transitions.
- **rf-06** (white, 3d-object, bullets): White ground, ONE large 3D red brain as hero. Bullets animate in italic (Fast / Automatic / Unconscious, then Slow / Conscious / Effortful), thin line pointers, big pale arcs, tiny brand tag top-right. The object scales and re-poses while text swaps. Build: hero object that moves between two states, bullet reveal with italic type.
- **rf-10** (paper, doodle, sticker): Paper-texture ground. Engraved cut-out collage (building, car, books) over pastel blobs (yellow, purple, pink), then flat line-icon doodles orbiting a phone. Hand-made sticker feel, no hard cuts, elements pop in with squash. Build: paper texture, cut-out layers on pastel blobs, doodle icons.
- **rf-12** (quote, teal, cutout): Motivational quote edit: bold sans with a teal highlight, cut-out people on white with teal circles, type masked behind the subject; then cosmic dark scenes with glowing type and a silhouette. Alternates white and black scenes. Build: teal accent on white scenes, type behind subject, dark glow scenes for the turn.
- **rf-14** (purple, serif-italic, 3d-objects): Purple and white editorial: serif italic plus bold sans, 3D objects (brain, eyeball, diamond on a column, retro TV), flat illustrations, big ghost type behind, sparkle shapes, a cursor icon. Build: purple/white alternating scenes, ghost type, one surreal object per beat.

### poster

one designed poster frame from the image bridge, held, with tiny motion on the type

- **rf-20** (static, marker-type): Almost one held frame: black poster 'How much do you charge for a reel edit?' in handwritten marker type with a purple script accent, emoji and clapperboard props, tiny motion. Build: a poster layout with hand-drawn type; hold it.

### screen-tutorial

screen recordings with a caption bar and a highlight box per step; zoom to the control being used

- **rf-19** (capcut, yellow-captions): Phone screen-recording tutorial: UI recordings with bold yellow captions, a rolling-word effect on the food footage, white boxes highlighting each tool. Build: screen recording plus yellow caption bar, highlight box per step.

### showreel

vm montage on the footage bank with a different colour world per scene and a few graphic inserts

- **rf-08** (agency, neon, montage): Agency showreel: every scene a different look. Red glow type, navy with light-beam rays and cursor, orange gradient circles with pill labels (Discover and Planning, Client, Editor), glass chat bubbles. Fast scene changes. Build: a montage of 3-4 looks, each with its own colour world.
- **rf-22** (editing-promo, montage, green-screen): Editing-service promo: stock edit-room footage, a green-screen presenter, After Effects UI, line-shape graphics, a social feed collage; fast cuts with grain. Build: footage montage cut on the voice with a few graphic inserts.

### talking-head

the person's footage + a caption track bottom-centre (one highlighted word), designed insert scenes or screen recordings; jump cuts at the pace above

- **rf-09** (captions, cinematic-inserts): Presenter in a dark room with heavy white bottom captions (word groups), cut with cinematic inserts: dark halftone text-message scene, cream paper scene with an orange scribble line, chrome '2025' type. Build: talking head with caption lines bottom-centre and 3 designed insert scenes.
- **rf-17** (tutorial, yellow-keywords, screen-inserts): Bedroom talking head (cap, lapel mic). Key words in bold yellow italic above the head (ANIMATIONS, HEY!), small white captions at the bottom, full-bleed screen recordings, hand-drawn arrows and scribbles. Build: caption lines bottom, yellow hero words on top, screen-recording inserts.
- **rf-23** (big-captions, jump-cuts, gear): Creator to camera with big cream bold captions ('crisp high quality videos'), CapCut screen recordings over the head, gear held to camera, a jump cut about every second, logo pops. Build: big caption words, jump cuts, B-roll icons.
- **rf-25** (caption-highlight, screen-recording, chrome-type): Warm-room talking head with white word captions and ONE highlighted colour word, full-bleed screen recordings (Google, Claude), an overhead desk shot, chrome 'LINK IN BIO' end type; bottom-centre captions; jump cuts. Build: caption words with one highlight, screen recording inserts, chrome end card.

### ui-3d

depth glass cards (voxel-kit reliefs or generated plates), counters that tick, flash-white transitions, a single accent colour

- **rf-04** (monochrome, glass, counters): Greyscale 3D glass phone-UI cards floating in depth under a spotlight; coin stacks; numbers counting up (421,053 Views); white-out flashes between scenes; one yellow lightbulb as the only colour. Build: depth cards, counters, flash-white transitions, a single accent.
- **rf-07** (silver, icons, ai): Silver/greyscale 3D icons and light UI (phone, robot, clipboard, ChatGPT mark); big serif plus italic words ('AI is EVERYWHERE', 'ART'); one hero object per beat on soft circles; news-clipping card; creator pill bottom-left. Build: monochrome 3D objects, serif+italic type, one idea per beat.

## What the numbers mean

- cuts/s: scene cuts per second; kinetic reels have almost none, so their rhythm is the **motion events** (a type landing, a shape snapping).
- energy: mean motion away from cuts, 0-1; the per-second curve is in style.json.
- people share is an approximation (skin-tone blob); the families above were checked by eye.
