# OpsGen Rig

An After-Effects-style scene graph for film pages. A rig is a JSON document; `rig.js` poses it as a pure function of
time (`window.film.frame(t)`), so OpsGen renders it like any other page clip and can seek anywhere.

```
opsgen rig new  scene.rig.json            a starter rig (camera, controller null, 3D title) + its page
opsgen rig edit scene.rig.json            the visual editor at http://127.0.0.1:4790/
opsgen rig page scene.rig.json            write scene.html (rig.js inlined, self-contained)
opsgen rig track clip.mp4 --box x,y,w,h --comp 1080,1920 --out track.json    follow a thing in a video
```

Every reel made by `opsgen make` in a look (`src/formats.mjs`) is one rig: `<project>/cards/reel.rig.json`. Studio's
run card has **Edit motion (rig)**; saving in the editor rewrites `cards/reel.html`, then render again.

## The document

```jsonc
{ "w": 1080, "h": 1920, "dur": 6, "fps": 30, "bg": "#0d0d0f", "css": "@font-face…",
  "layers": [            // the first layer is the top one (After Effects order)
    { "id": "cam", "type": "camera", "props": { "position": [540, 960, -1700], "poi": [540, 960, 0], "zoom": 1700, "focus": 1700, "aperture": 2 } },
    { "id": "ctrl", "type": "null", "props": { "position": [540, 960, 0], "rotation": { "k": [{ "t": 0, "v": [0, -18, 0], "e": "easy" }, { "t": 6, "v": [0, 18, 0] }] } } },
    { "id": "title", "type": "text", "parent": "ctrl", "threeD": true, "text": "HELLO", "style": { "fontSize": "120px" },
      "animator": { "by": "char", "from": { "y": 80, "opacity": 0, "rotX": -70, "blur": 12 }, "stagger": 0.04, "dur": 0.6 } }
  ] }
```

**Layer types:** `null`, `camera`, `image` (`src`, or `frames: [{t, src}]` for a sprite that changes pose), `video`
(`src`, `speed`, `offset`), `text` (`animator`, `mark`, `count`, `typeOn`), `shape` (`shape: {kind: rect|ellipse|path,
d, fill, stroke, width}`, `trimStart`/`trimEnd` props), `solid` (`color`), `html` (any markup).

**Every layer:** `parent` (an id: its transform is relative to the parent's; parents chain), `threeD`, `start`/`end`
(comp seconds), `size [w,h]`, `blend`, `filter`, `style`, `autoOrient`, `osc: [{prop, axis, amp, freq, phase}]`
(sway, breathe, bob), `wiggle: [{prop, freq, amp, axes}]`, `track: {src, from, offset}` (position from tracked points).

**Props** (`anchor`, `position`, `scale` (%), `rotation` (x,y,z degrees, or one number for z), `opacity` (%), `blur`):
a constant, or `{ "k": [{ "t", "v", "e", "hold", "to", "ti" }], "loop": "cycle" | "pingpong" }` — keyframes in **layer
time** (seconds from the layer's `start`), `e` the ease out of that key (a name from `Rig.EASE` — easy, expoOut, backOut,
snap, whip… — or a cubic-bezier array), `hold` for a hold key, `to`/`ti` the spatial tangents of a position key (a
curved motion path; the motion keeps its easing along the curve's length).

**Text animator:** `by` char | word | line, `from` {x, y, scale, rot, rotX, opacity, blur}, `stagger`, `dur`, `e`,
`order` (reverse, center, random), `times` (each unit's own start: captions land on the spoken word), `out`/`outDur`.

**Camera:** two-node (`poi`) or one-node (rotation), `zoom` in px (the perspective distance), `focus` + `aperture`
for depth of field (3D layers blur by their distance from the focus plane). Parent the camera to a null for a camera
rig (orbit = rotate the null; dolly = move it). `poiParent` makes the point of interest follow a layer.

**Stacking:** 2D layers by list order; each unbroken run of 3D layers is sorted by depth (After Effects rules).

## The editor

Viewport with the rig at the playhead; **V** select/move (drag; Alt-drag moves a 3D layer in depth), **W** rotate
(the ring; Shift snaps 15°), **Y** anchor point (moves the pivot, the picture stays), **C** orbit the camera (drag;
wheel dollies). Click, Shift/Ctrl-click or drag a marquee to select several: a group bounding box, and moving/rotating
acts on all of them (children of a selected parent are moved by it). Layer tree with depth; drag a layer onto another
to parent it (pick whip) — it stays where it is on screen. Properties with stopwatches (animate a property; edits at
the playhead then set keys), parent menu, 3D switch, auto-orient, in/out. Timeline with every keyframe as a diamond
(drag to retime, Shift to add to the selection), **◆ Key** keys position/scale/rotation/opacity of the selection,
ease menu, hold, delete. Motion paths are drawn for the selected layers: drag the key squares to move a key in space,
the round handles to bend the path (Alt breaks the tangents). Space plays, ←/→ steps a frame, J/K jump between keys,
Ctrl+D duplicates, Delete removes, Ctrl+Z/Ctrl+Shift+Z undo/redo, Ctrl+S saves (the page is rewritten).
