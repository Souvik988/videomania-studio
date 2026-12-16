# invideo teardown: what their editor is, and what OpsGen builds from it (2026-11-22)

Seen signed in to invideo in the built-in browser (a free account, 0 credits: nothing generated, no settings
changed), plus their public docs. We study the product and rebuild the capabilities and workflow in OpsGen with our
own code and look; we do not copy their code, assets or branding. Screenshots: `shots/` (01–12 invideo, `opsgen-*` ours).

## 1. Architecture (what the page is made of)
- **Frontend:** Next.js app (`/pro-frontend-assets/<build>/_next/static/chunks`, one ~2.2 MB main chunk, ~99 script chunks, ~20 MB of JS on the editor page).
- **The editor is drawn on one WebGL2 canvas** (`#timeline-slate-canvas`, 1920×1080): panels, timeline, bins and tools are
  not DOM, so the accessibility tree and DOM capture see almost nothing. Effect names are not in the JS bundles either:
  they come from the API at runtime.
- **GPU tiering:** `detect-gpu@5.0.70` benchmarks (unpkg) pick a quality tier; WebGPU (`navigator.gpu`) is present.
- **Backend:** API shards `pro-api`, `pro-api-1/2/3.invideo.io`; media at `web-assets.invideo.io` (webp stills, webm
  `compressed/sd360/video.webm` proxies); `pro-st.invideo.io/progressive/image` for progressive images.
- **Telemetry:** RudderStack (`a-dp.invideo.io` identify/track/page, `a-config-cache`), Sentry.
- **Fonts:** Inter, JetBrains Mono, IBM Plex Mono, Lora, Changa.
- **URL model:** `/@user/<project>/tree/main/seq-1.1` — projects have **branches** (`tree/main`) and numbered
  sequences/versions; `/edits`, `/media-library`.

## 2. App shell (outside the editor)
- **Left rail:** Home, Library, Explore, You.
- **Home:** one prompt ("Plan a script, storyboard or video") with Attach, **Agent | Editor** toggle, model picker
  ("Agent Two Lite"), mic, send; project picker; chips: MCP & CLI, Timeline Editor, Product Ads, Create AI shots,
  Use my script; Start from scratch / Create a first cut / Use my Premiere Pro or DaVinci Resolve project.
- **Agents & models tab:** ~250 generative models; Agents + New agent; AI tools: Looks, Boards, Angles; text presets
  (Bold Text Behind, Difference Text, Gradient Center Text, Multi Position Text color/plain, Scroll Text, Serif Italic
  Text Behind, Serif / Sans-Serif Text, Subtitle Highlight, Subtitle Scribble Highlight).
- **Workflows:** Casting, Reference Research, Production Design, Storyboarding, Performance Capture, Reframing, Ad KV
  Variations, Localisation, PDP Video, Reference to Campaign, Transitions, Hybrid Production, Trends; top picks: faceless
  videos, UGC ads, ads/marketing, animated, generative films.
- **Explore:** All, Advertisements, Brand Film, Film, Marketing, Microdrama, UGC.
- **Library:** files + search, albums, media All/Images/Videos/Audio, Upload.
- **Project workspace:** tabs **Context | Notebook | Editor | Exports**; Pages (+) and Outline on the left; Notebook =
  canvas with a generation composer (count, aspect, ×n, sketch, model, Generate); **Project crew** on the right
  (Active/Completed agents, New agent). Editor tab lists timelines ("#1 Timeline 1.1, No exports"), "New editor".

## 3. The editor
**Top bar:** agent selector ("Agent two"), version badge, settings, render/jobs, live dot; **pages Edit | Audio | Color |
Preview | Structure** in the centre; EDITING state, undo/redo, Export, window controls. A floating agent window
(Create agent, Show agent, Open invideo, Switch agent, Show jobs, Minimize, Close).

| page | layout |
|---|---|
| **Edit** | Source monitor (Source/Transcript, Source/Metadata, Fit/Full, in/out timecodes) · Program monitor · Inspector (Inspector/Keyframe: timeline format 24 fps 1920×1080, working space Rec.709, 3D render mode Scene, background, Effects bypass) · bin · vertical tool column · Main Timeline tab (+ more timelines) · audio meters |
| **Audio** | Timeline (top) + Inspector · **Audio Track Mixer**: a strip per track and the MAIN bus: Audio FX, Routing/sends, pan knob, gain, fader, meters, M/S, output |
| **Color** | Monitor + **Color Grading** panel: Grades (+, stack), Qualifier, Mask, **Basic correction** (Brightness, Contrast, Exposure, Highlight, Shadow, Sharpness), **Color control** (Hue, Offset, Saturation, Vibrance), **Temperature & Tint**, **Vignette** (amount, radius, color), Reset all · **Color wheels** Lift/Gamma/Gain/Global with Lum/Sat · **Scopes** (Waveform, R/G/B, Overlay) |
| **Preview** | Program only, Check / Safe / Fit / ¼ resolution, transport, timecode, comment button |
| **Structure** | "the story's shape: shots boxed in their scenes, with the people, places and looks in them wired in"; Reanalyze; a **Rung / Span** strip with runtime |

**Bin tabs:** Media, Timelines, Edit Index, Markers, Effects, Transitions, Fonts, LUTs (grid/list, sort, folders, any
panel can go Full Screen or Close).

**Effects (97, 10 groups):**
- Blur & Sharpen (8): Box, Camera Lens, Directional, Focus, Gaussian, Radial blur, Sharpen, Tilt Shift
- Channel (1): Invert Color
- Color Correction (9): Black & White, Change Color, Change to Color, Colorama, Posterize, Selective Color, Threshold, Tint, Tritone
- Distort (22): Bezier Warp, Camera Shake, Corner Pin, Crop, Dent, Displacement Map, Dynamic Anchor Zoom, Dynamic Zoom, Fit With Blur, Heat Distortion, Kaleidoscope, Magnify, Multi Mirror, Optics Compensation, Polar Coordinates, Ripple, Split, Stabilize, Turbulent Displacement, Wave Warp, Wiggle, Zoom Cut
- Generate (11): 4-Color Gradient, Aurora, Beat Rock, Fill, Grid, Light Burst, Light Rays, Light Sweep, Spotlight, Stroke, Sunburst
- Keying (7): Extract, Fast Chroma Key, Linear Color Key, Matte Choker, Object Mask, Spill Suppressor, Track Matte Key
- Noise & Grain (6): Dust & Scratches, Film Damage, Film Grain, Fractal Noise, HLS Noise, Median
- Perspective (4): Bevel Edges, Drop Shadow, Edge Roundness, Radial Shadow
- Stylize (27): 16bit, 8bit, ASCII Art, Cartoon, CCTV Camera, Chromatic Aberration, Color Emboss, Emboss, Film Burn, Find Edge, Flashback, Gloom, Glow 1, Glow 2, Halation, Halftone, Lens Flare, Mosaic, Night Vision, Pixel Glitch, Sepia, Roughen Edges, Scanlines, Scatter, Strobe Light, Tile, Vignette
- Transform (2): Horizontal Flip, Vertical Flip

**Tools column:** select, track select/ripple, razor, slip, (slide/roll), pen, text, shapes, camera.

## 4. How their agent works (docs + UI)
Agents are project members with names; "Agent Two" edits through the same ~150 `edit_timeline` ops a person uses,
with `expected_state_token` (optimistic concurrency), `check_timeline`, `capture` (rendered frames), timeline history
(checkpoint / restore / **branch** / tag / declare final), a live **agent cursor** (`point_at`), jobs, and media
intelligence (transcript with speakers, describe/ask, beats, sections, separate stems, background removal, upscale).
Full op list and our status: `../INVIDEO_PARITY.md`.

## 5. Built in OpsGen today (this pass)
- **Pages Edit | Audio | Color | Preview | Structure** in Studio's top bar (`components/EditPages.tsx`,
  `lib/edit-pages.ts`; Shift+1…5). Each page is a layout over the Edit page's own, which is kept to come back to.
- **Color page:** the inspector shows **Color wheels** (Lift, Gamma, Gain, Global, each with luminance) and **Basic
  correction** (Exposure, Contrast, Highlights, Shadows, Offset, Sharpness) and **Color control** (Saturation,
  Vibrance, Temperature, Tint), then the library look and Brightness/Hue (`components/ColorGradePanel.tsx`). The grade
  is written into the clip's CSS `filter` as one inline SVG filter (`#openfilm-grade`, tone curves per channel,
  temperature/tint matrix, saturation, sharpen kernel) with its numbers carried in `data-grade`, so the panel reads
  it back and **exports render it**. Verified in Studio: a Gain push wrote the grade into film.html; Ctrl+Z took it out.
- **Audio page:** tall timeline, inspector shows only fades, timing and sound.
- **Preview page:** viewer alone.
- **Structure page:** every track's shots boxed into scenes (a gap ≥1 s starts a new scene), times and lengths; a
  click seeks and selects (Kasol film: 9 tracks, 154 shots).
- Tests: `lib/color-grade.test.ts` (5) + workspace tests pass; `tsc -p studio/ui` clean apart from an older BrandLogo warning.

## 6. Still to build (in order)
1. **Audio Track Mixer** strips (per-track gain, pan, M/S, meters, MAIN bus) — needs track-level gain in film.html.
2. **Scopes** (waveform/parade) and **vignette**, **qualifier**, **grade masks**, **grade stack** on the Color page.
3. **Bin tabs** like theirs: Timelines, Edit Index, Markers, Effects (map our 134 atlas ops + CSS effects into their 10 groups), Transitions, Fonts, LUTs.
4. Source monitor beside the program monitor; Inspector **Keyframe** tab; vertical **tool column**.
5. Branches + checkpoints + declare final; agent cursor; footage memory (see INVIDEO_PARITY build order).
6. Structure page: people / places / looks per shot (needs footage memory).

7. **Store / packs** (STORE.md): themed bundles over our library with preview, tags, one-click add.
8. **Project knowledge** like their Context page, read by the agent before every edit.
9. **Semantic editor** (edit by transcript) and editable-project export (FCP7 XML, FCPXML 1.9, OpenTimelineIO).

## 7. Second pass (2026-11-22, signed in again: a new workspace in the newer invideo layout, 0 credits)
Screenshots 13–27. Nothing generated, no pack added, no agent created, no setting changed; one empty project
("opsgen teardown") was created in the new workspace to open the editor.

**Shell (new layout):** rail Home, Projects, Library, You, **Store**. Home tabs: Store, Models, Projects, Workflows.
**Store** = invideo's templates and collections: 51 free packs (kits, intros, captions, effects, transitions, LUTs),
full list in `STORE.md`.

**Workspace** (`/@workspace/projects`): All projects, **Agents**, **Members**, Archived, Create section, an **Active**
list ("No agent is working"), project sections; grid/list, sort by last modified, New project (name only).

**Project** (top: Project | Edit | Audio | Color | Preview; left: Overview, Context, Briefs, Agents, Notebook, Edits,
Exports, Pages, Outline):
- **Overview:** sequences count, Briefs / Agents / Exports counters, Notebook, cards for Briefs, Context, Exports.
- **Context** = what the agents read: About this project (+ Project settings: *Follow agents* on), **invideo rules**
  (default tone, pacing, audience, format; overridable per prompt), **Review Agents** (add your own), **World
  Building**, **Inspiration**, **Visual language & Brand guidelines**, **Knowledge bank** (uploaded docs/sheets).
- **Briefs:** "break your project into briefs — a scene, an episode — each capturing what to make so the agent can
  pick up right where it left off".
- **Agents:** per project; **New agent** is a conversational onboarding in a canvas window ("Hello, I am here…" →
  "Who am I? Give me a name and a color"; its menu has *Enable Early Access*). Not completed: it creates an identity.
- **Edits:** editors (timelines) in the project, "+ Editor". **Exports:** export pages made from Notebook selections.

**Editor (new):** top-left **branch picker** (`main` → "Switch branches/tags", Branches | Tags, default branch, View
all branches) and **timeline version picker** (Timeline 1.1); live sync dot ("Connected, Synced, confirmed through
seq 1, session activity is recorded"); hidden **Checkpoints** and **Queues** panels; unsaved-changes counter.
- **Bin:** Media · Timelines (list of timelines) · Edit Index (every clip on the timeline) · Markers (M adds one) ·
  Effects (97) · **Transitions (72)** · **Fonts (2,049, Google Fonts as sample tiles)** · **LUTs (46 + Add LUT)**.
- **Transitions:** Fades (Cut, Dissolve, Fade, Smooth Cut) · Wipes (Barn Doors, Big Reveal, Curtain Call, Dots, Hole,
  Iris, Wipe, Wipe X/Y Axis, Wiper) · Slides (Slide, Slide Blur/Fade/Stretch/Warp, Stack) · 3D (3D Rotation, Back
  Flip, Curl In, Film Roll In, Film Strip, Flippin, Hinge, Page Turn, Roll, Roll 3D, Rotation, Slide Cube) · Zoom
  (Cross Zoom, Cross Zoom Blur, Mirror, Pixelate, Radial Blur, Rotation Zoom, Zoom) · Light & Blur (Blink, Blur, Burn
  Away, Flash, Lens Flare, Light Leak, Light Leak Bokeh/Flicker/Flare, Light Sweep, Shake Flash) · Glitch (Block
  Displacement, Dot Glitch, Glitch, Glitch Displace, Glitch Slide, Granularity, Threshold, VHS Damage) · Warp (Swirl,
  Lens Distortion, Slit Scan, Twist, Wave, Wobble Slide, Zoom Twirl RGB) · Impact (Bold And Powerful, Bounce Back,
  Impact, Rewind, Shake Slide, Shake Zoom, Showtime).
- **Tools:** Selection (V), Ripple Edit (T), Blade (C), Track Select Forward (A), Slip (Y), Pen (P), Insert Text,
  Insert Shape, Insert Adjustment Clip, camera, Pin comment.
- **Inspector → Keyframe:** "select a clip to edit its keyframes".
- **⋮ menu:** Editing / **Semantic Editing** (the timeline becomes a transcript document: Transcript only, Insert
  Text), Panels, Reset / Save / Save as new / Duplicate layout, Keyboard shortcuts, Editor settings, Project usage,
  Project settings.
- **Keyboard shortcuts:** a drawn keyboard with presets, app-wide vs panel shortcuts, searchable command list by group
  (Playback: Space, Home, End…), each rebindable.
- **Export:** H.264 MP4 (range, resolution, frame rate, quality, **loudness target −14 LUFS**), Audio only (WAV · AAC ·
  Opus), Still frame (PNG at playhead), **Editable project** (invideo Editor, Premiere Pro FCP7 XML, Final Cut Pro
  FCPXML 1.9, DaVinci Resolve via OpenTimelineIO), Subtitles (SRT · WebVTT · TTML, per caption track).

**How their agentic system fits together:** the workspace lists which agents are working; each project carries its
own knowledge (Context: rules, world, brand, inspiration, knowledge bank, review agents) and its plan (Briefs);
agents are named project members created by talking to them; they edit timelines that live on branches with
checkpoints and a sync sequence, the same ops a person uses, and their output lands in Edits / Exports.

## 8. Built in OpsGen, second batch (2026-11-22), in the Opscode design system
The person's design skill `opscode-design` (installed at `~/.claude/skills/opscode-design`) is now Studio's UI system:
`studio/ui/src/opscode.css` remaps every Studio theme variable to its tokens (graphite dark / cool paper light,
hairlines, 6–12px radii, ink primary, no hue on chrome, light-mode hover and selection = black with white inside) and
adds its pieces (`oc-btn/tab/seg/row/tag/card`, pixel loader, pixel bar, pixel meters, signal box). `lib/opscode-fx.ts`
ports its notch pixel wave (hover/press) and the signal-box pixel field. Screenshots `shots/opsgen-oc-*`.

| # | invideo piece | OpsGen | real edits |
|---|---|---|---|
| 1 | Audio Track Mixer | Audio page: timeline on top, strips per track + MAIN, dB fader, pixel meters, M/S, FX + routing slots | fader scales the track's clip volumes (one undo step), M = track muted, S = solo; pan/FX shown, not in film.html yet |
| 2 | Scopes, Vignette | Color page: Waveform / Parade / Vector of the frame under the playhead (server frame, footage before overlays); Vignette + size in the grade | vignette is part of the `#openfilm-grade` SVG filter, renders on export |
| 3 | Bin tabs | Rail → Bin: Media · Timelines · Edit Index · Markers · Effects · Transitions · Fonts · LUTs, search, grid/list, count | drag to timeline (library drag), click to seek/select |
| 4 | Tool column | Selection V, Blade C, ripple trim Q/W, select forward ], split, Insert Text/Shape/Adjustment, Pin comment | wired to the timeline's own commands (new `setMode`) |
| 5 | Branches / tags / checkpoints | `⑂ main` + `1.N` + saved dot; popover with Branches, Tags (named versions), Checkpoints (save, restore with confirm, branch into a new project) | on the project's git history |
| 7 | Store | Project → Store: library as packs (kits, titles & captions, LUT, transitions, effects, elements, sounds), top 10, shelves, pack card, Open in Bin | read only |
| 8 | Context + Briefs | Project page (Overview, Context, Briefs, Store, Edits, Exports); `studio/server/context.mjs` keeps `.film/context.json` + `.film/CONTEXT.md` for the agent | saves as you type |

## 9. Third batch (2026-11-22): the rest, and pixel motion everywhere
| piece | OpsGen |
|---|---|
| 6 Structure | people / places / looks / things tagged per source file (every shot cut from it), a cast strip with shot counts, pick a tag to light its shots (signal box) and dim the rest; kept in `context.json` `tags` and written into CONTEXT.md for the agent |
| 9a Semantic editing | tool column → the timeline becomes the transcript (caption tracks): click a word to go there, drag / ⇧-click to pick, Delete cuts (same cut as the captions inspector), "Remove N pauses" over a length you set (`lib/semantic.ts`) |
| 9b Editable project | Project → Exports: Final Cut Pro FCPXML 1.9, Premiere Pro FCP7 XML, DaVinci Resolve OTIO (`lib/interchange.ts`), media clips with places and in points, pages counted as kept in OpsGen |
| Source monitor | Bin → double-click media: plays it, pixel scrubber, In (I) / Out (O), Insert at playhead on a new top track |
| Keyframe tab | tool column → the selected clip's CSS animations as lanes with pixel diamonds at each keyframe; click to seek (`lib/keyframe-lanes.ts`) |

**Pixel motion** (`lib/opscode-motion.ts` + the motion block of `opscode.css`), each part its own: page switch = a band
of pixels wiping across from the page button; panels materialize out of cells (`data-px-reveal`: bin, mixer, scopes,
structure, project, branch popover, pack card, source, keyframes, semantic); lists rise in one after another
(`oc-stagger`); numbers roll up in steps (`oc-count`); saves rain ember pixels (`pxRain`: context save, checkpoint, export);
pressed controls land with a spring; rows grow a pixel caret; the page switcher fills a pixel underline in steps; the
rail lights a blinking pixel; equalizer bars while the mixer plays; scan line on scopes and source; inputs type an
ember underline; cards light a corner pixel; tags pop. Project → Overview → **Pixel experiments**: page wipe (on),
pixel cursor trail, ambient edge field (off by default). All of it stops for reduced motion.

Fixed: a page's layout (Project hides the timeline) was saved as the workspace, so a reload on another page showed
Edit without its timeline; the Edit layout is now kept aside (`opsgen.page.edit-layout.v1`) and restored.
Tests: 725 pass. The running Studio (4747) needs a restart for the `/context` route (Context, Briefs, tags).
