---
name: reel-motion
description: The motion standard for EVERY video, reel, animation or motion graphic (read references/motion-bible.md first; whatsapp-orders v4 is the floor). Build contextual, motion-graphics-heavy vertical reels (1080x1920) for the user's brands with OpsGen — coded motion effects chosen per line (orbit phone, dolly-zoom corridor, zoom-through, headline wall, paper letterpress, bar charts, phone with live app flows and rings, frame break, crane pullback, departure board, before/after slider, lock-screen notifications, slam type, typewriter), the 3D mascot presenter with lip-sync, real SFX on every move. Use when the user asks for a reel, a motion graphic, an animated scene, UI mockups with clicks, or to make a video "not generic", "like the reference", "heavy motion", "contextual".
---

> **THINK HARDEST, EVERY TIME (any model).** For every line: the hardest, most creative, most physical, most realistic motion you can code. Discard the first idea, build the strongest, check your own frames, improve. If the user says "3D stickman", use the `3d-stickman` skill. User corrections: `../3d-stickman/references/user-taste.md`.


# Reel motion (OpsGen)


## MOTION STANDARD (user rule 2026-11-29, overrides any older, lighter motion guidance)
whatsapp-orders v4 is the floor for EVERY film, in every style: think hardest about motion on every beat, no slop.
Before building, read `references/motion-bible.md` (the method, the per-scene "hardest motion" gate and the map of
every motion-design technique to the tool that builds it) and use the motion kit
(`<opsgen>/packages/openfilm/src/motion-kit/`: `motion-kit.js` window.MK rigs/physics/paths/3D type/particles,
`fields.mjs` living colour fields, `transitions.mjs` 11 animated transitions, `audio-env.mjs` beat grid).
Non-negotiables: no colour on the same colour · no plain cuts (every cut an animated transition carried by one
object) · coded story-driven backgrounds that flip on spoken words · a bold idea every beat · every scene has a rig,
physics easing, secondary motion, a camera move and 3D kinetic type · a surprise every ~10 s · hook = visual pattern
interrupt on frame 0 · everything contextual · mascot at 3-4 key beats only · snapshot and read 20-40 frames before
every render.
Kit engines (2026-11-30): `opsgen motion install <film>` loads every engine (type, shape/morph/puppet, 3D camera,
physics, data, UI, VFX, Three.js); `opsgen motion list <words>` finds how any of 328 techniques is built;
`opsgen motion tips <category>` gives the expert timing rules. Combine 3-5 techniques per scene.

The user's bar: every element on screen comes from what the line SAYS. Motion is built in code (OpsGen Rig), not
pasted stock pictures. Photoreal pictures and random flying objects were rejected ("uncontextual", "a 2-year-old
made that"). The v1 sound design was loved: keep it (see Sound).

## Make a reel
```
opsgen make --brand shotlin --look presenter-ui --yes      # script (Codex) → voice (ElevenLabs v3) → assets → film → render
opsgen rig edit <project>/cards/reel.rig.json             # change any motion by hand: nulls, parenting, 3D camera, keys
```
`make` runs `src/heavy-assets.mjs` (Codex plans 27 icons + 4 dark plates from the script, ChatGPT bridge draws them,
`rig/cut_sheet.py` cuts them) and `src/formats.mjs` with `heavy`, which calls the effects director in `src/effects.mjs`.

## The effects (src/effects.mjs) — when the director uses each
| effect | for a line that… |
|---|---|
| orbit | opens the reel (hook): phone flies up, feed scrolls at blur speed, label on top |
| chart | has a number / growth / % (bars in a staggered wave + counter + source) |
| slider | is a real before/after or myth/truth (scene `versus` with left+right) |
| board | lists 2+ items (split-flap departure board) |
| rings | is about an app/site/checkout/order: phone plays a LIVE flow (`src/mockups.mjs`: store, signup, fee, guest, success, chat) with rings + side labels |
| lock | has messages (scene `chat`): lock screen, notifications drop in |
| headlines | says "everyone / log kehte / trending" (tilted 3D wall, columns scrolling opposite) |
| framebreak / vertigo | is a shock, a turn or a reveal (poster cracks into 25 tiles then the line slams; dolly-zoom corridor) |
| pullback | is the big picture / payoff (camera cranes from one row to the whole board) |
| paper | is a story / imagine line (cream paper slaps, words press on with the voice) |
| typewriter | is the CTA or a search/build line |
| slam, zoomthru | fillers between ideas (key words slam with shake; crash through a grid tile) |
Never the same effect twice in a row, none over three times a reel. Icons inside effects come from the reel's
generated objects matched by their trigger words — never decoration.

## Prompts the user gave (Downloads/11-free-video-effects): the 11 effects
Orbit, Vertigo, Zoom-through, Headlines, Paper Cut, Charts, Phone Screens, Frame Break, Pullback, Glitch, Typewriter —
see `references/11-video-effects.md`. ultra-skills.com lists 30 more (3D clay maps, globes, holograms, product
turntables, paper receipt, iceberg; self-setting front page, Swiss poster, one-line blueprint, flipbook, ink
painting; stat chart outgrowing its axis, swarm of helpers, 30-day calendar; departure board, before/after slider,
lock screen, slammed type, dust word, terminal → landing page). Their full prompts are behind the site's sign-up;
build new ones in `src/effects.mjs` the same way (spec: stack, look, palette, camera move, frame timing).

## Design brief (references/design.md)
Fill the brief per brand: one accent used once per frame, 2 font families, a real margin, ≤3 elements per frame,
named layout patterns, contrast ≥ 4.5:1, banned: stock photos of people, decorative blobs, text on busy photos.

## Mascot
`~/.opsgen/mascot/souvik3d`: 16 poses + mouths.json (closed / slight per pose; `rig/mouth_states.py`,
`rig/mouth_slight.py`). Lip-sync: inside a word the mouth opens slightly on syllable peaks, closes between, rests on
the pose's own face in pauses. NEVER the wide-open mouth (the user: "normal person doesn't talk like that").

## Sound (keep it as the user approved it)
The look's own cues only (~135 per 2-min reel): whoosh on entrances, pop on small items, key/tick/chime/cash on UI
events, hit on stats and slams. Short sounds (whoosh < 1 s) unless a length is asked; risers at 0.3 and play their
END; no ominous/braam sounds in the riser pool; music pinned or matched per look, sidechain-ducked under the voice.

## Blocked / needs the user
- ChatGPT bridge: when Codex says "workspace is out of credits", no new icons, plates or mouths can be drawn.
- Higgsfield via Codex app: refuses while 8 old jobs sit "waiting" on the account (max 8 concurrent).
- ultra-skills prompts: behind the site's sign-up (the user's verified browser can read them).
