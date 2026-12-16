---
name: openfilm
description: Make videos as web pages with OpsGen. Use when the user asks for a video, motion graphics, an animation, a launch film, an explainer, a music video, to edit, cut, check or render a film (film.html and pages with window.film), or to open OpsGen or its Studio.
---

# OpsGen

Run `opsgen` and follow the manual it prints: a page that names OpsGen's own skills, how a film is
made, its media and its canvas. Read the one a task needs before you start it, and run the manual again whenever you
need it.

## Motion standard (every film)
Every film is held to the motion standard: read `packages/openfilm/src/motion-kit/README.md` and the motion
bible it links before building. No colour on the same colour, no plain cuts (animated transitions from
`transitions.mjs`, carried by one object), living colour fields from `fields.mjs`, and in every scene a rig, physics
easing, secondary motion, a camera move and 3D kinetic type (`motion-kit.js`, window.MK). A surprise every ~10 s.
Snapshot and read 20-40 frames before rendering.
Use `opsgen motion install <film>` to load every motion engine, `opsgen motion list <words>` to find how a technique
is built (328 catalogued), and `opsgen motion tips <category>` for expert timing.
