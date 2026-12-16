# OpsGen: the video editor (our fork of OpenFilm), driven by the agent

OpsGen is Claude Editor's interface: a real timeline editor (Studio) with a Claude Code chat beside it. The person
watches and nudges; the agent edits through commands, which cost a few tokens each. Source: `opsgen/` in the
videomania-studio repo (MIT fork of OpenFilm v0.3.2, rebranded by `opsgen/scripts/rebrand.py`; see `opsgen/NOTICE.md`).
Build tree (outside OneDrive): `~/video-production-workbench/opsgen`, kept in step by `bash opsgen/opsgen-dev.sh`.

## Rule 1: editor first (user's rule, 2026-11-15)

"Every time you start editing, first launch the video editor, so I can see everything visually." So before any edit:

```bash
bash <repo>/opsgen/opsgen-dev.sh desktop        # OpsGen Desktop: Studio + the Claude Code chat (once per session)
vm studio <film>                                # the film opens in it; every later vm stage updates the timeline live
```

`vm studio` exports the film (`<project>/openfilm/film.html`), opens it in the running OpsGen (the desktop app's
Studio when it runs: `~/.opsgen-dev`, port 4757; else the web Studio), and marks the film live: `vm hear`, `vm score`,
`vm render` and `vm fx` re-export when they finish, so the person sees the voice land, then the music, the picture,
the effects. No mouse: everything below is a command.


**2026-11-21:** the default desktop view is the clean editor (viewer + timeline + left rail), not the pixel Agent Lens
(Ctrl+Shift+L shows it). Films arrive with LIVE atlas clips (effects, time remaps, titles), never a baked film_fx.mp4
on the timeline: see `atlas-engine.md` (The editor is the workspace).

## Rule 2: read the timeline cheaply, edit it with operations

```bash
vm tl <film>                        # (= opsgen tl --film <project>/openfilm) one line per track, every clip id and time
vm edit <film> '<op or [ops]>'      # atomic: all apply or none; prints what changed and the new timeline
```

| op | fields | what |
|---|---|---|
| add | src, at, track?, in?, out?, len?, id?, volume?, speed?, style?, class?, box{x,y,w,h,r} | a clip (track: index, "new", "new-top"; else the first free track of its kind) |
| move | id, at? / by?, track? | |
| trim | id, in?, out? | source seconds |
| len | id, dur | length on the film |
| set | id, volume?, speed?, muted?, disabled?, style?, class?, box? | |
| delete | id, ripple? | ripple closes the gap |
| dup | id, at, track? | |
| split | id, t | -> id, id-b |
| ramp | id, speeds [[dur, speed], ...] | speed ramp (slow-mo into normal, etc.) |
| freeze | id, t, dur | hold a frame (the still is made), ripple after |
| kf | id, frames {"0%": "scale: 1", "100%": "scale: 1.1"}, dur?, ease?, delay? | keyframed motion / opacity / rotate (CSS) |
| fade | id, in?, out? | picture and sound fades |
| ripple | track, from, by | shift a track |
| track | add / remove / lock / unlock / mute / unmute / hide / show | |

Everything OpenFilm's format can say still works in film.html (pages with `window.film.frame(t)`, CSS looks, masks,
blend modes, captions); `opsgen look` checks determinism and loudness; `opsgen render` exports.

## Rule 3: footage edits (new pixels or sound)

`vm media -h`: reverse, stabilize (vid.stab), denoise (voice), key (chroma -> VP9 alpha), reframe (16:9 -> 9:16 with
a virtual camera that follows the subject: saliency + motion [+ depth], dead zone, eased), track (CSRT -> keyframes
that pin an overlay), beats (cut points of a song), broll (a picture/clip on a spoken word, faded). Colour: `vm grade`
(296 film LUTs). Editor effects + hook sound: `vm fx`. Silence/retake cuts: `scripts/cut_speech.py`.

## The chat

OpsGen Desktop's chat runs a real Claude Code session (Anthropic's ACP adapter, the person's own login) in the film's
folder. OpsGen gives it the `vm` MCP tools (from `~/.opsgen/agent-mcp.json`, written by `vm openfilm setup`) and the
Claude Editor instructions (`opsgen/apps/desktop/src/agent-prompt.md`). Typing there = typing in Claude Code.

## Can every edit be done?

| an editor does | OpsGen / vm |
|---|---|
| cut, trim, split, ripple, move, duplicate, tracks | `vm edit` |
| speed, ramps, freeze, reverse | `vm edit` (speed, ramp, freeze), `vm media reverse` |
| keyframes: position, scale, rotation, opacity | `vm edit kf` |
| transitions, effects, glitch / warp / shake / flashes, LUTs | `vm fx`, OpsGen library transitions/effects, `vm grade` |
| titles, kinetic type, captions | pages / the voxel kit, OpsGen text templates, caption tracks |
| masks, blend modes, picture-in-picture, split screen | CSS on the clip (`set style`), `vm media broll --mode pip/split` |
| chroma key, background removal | `vm media key`, `greenscreen_key.py`, OpsGen cutout (local BiRefNet) |
| stabilisation, reframing, motion tracking | `vm media stabilize / reframe / track` |
| audio: volume, fades, ducking, denoise, music by meaning, beats | `vm edit set/fade`, `sound_mix.py`, `vm media denoise / beats` |
| B-roll from words, generated stills, stock | `vm media broll`, image bridge provider, OpsGen get (with keys) |
| export: 16:9, 9:16, 4:5 reel, stems, subtitles, NLE timelines | `vm render --reel`, `opsgen render`, Studio's export (FCP / Premiere / Resolve) |
| multicam | `vm media sync <ref> <other> [--film F --ref-id A --other-id B]` (audio cross-correlation, GCC-PHAT; tested: exact offset) |
| reframe 16:9 -> 9:16 | `vm media reframe` follows the subject's whole bounding box (cut-aware, eased), not the centre of mass |
| 3D world from one command | `vm world <film> --name N --prompt "the place" --objects "a, b, c"` (image bridge: far plate + transparent object sheet, parallax layers) |
Not yet: nested sequences, macOS packaging, recipes as OpsGen templates.

## Movable effects, live 3D page

- `vm openfilm sync <film>`: reads what you changed in Studio (moved or deleted `fx-N-name` clips), updates
  `storyboard/fx_cues.json`, re-applies the effects pass on the film and the 4:5 reel, re-exports. Effects are no longer delete-only.
- `vm openfilm export <film> --live`: the voxel-kit film becomes a live OpsGen page (`openfilm/kit-live/page.html`,
  `window.film = {frame(t)}`), so camera, text and shots stay editable and re-render inside Studio; baked chapters stay as a disabled fallback.
- Shell: always call bash through `vm_env.bash()` (plain `bash` on Windows is WSL). Close OpsGen Desktop before heavy renders (RAM).

## Test status (2026-11-18)

- `opsgen tl` / `opsgen edit`: 11 new tests, all pass (found and fixed a real bug: default track).
- Package suite: 1,176 tests; subtitle/captions/skills/layer-selection fixed or pass alone. Still failing alone:
  `studio/canvas-video.test.mjs` (reduced-motion pulse visibility), not compared with upstream yet.
- Chat round trip: the chat box accepted the request and started a Claude Code session, but the workspace returned
  "out of credits" (external; same as the image bridge). Re-run once credits are back:
  "Run opsgen tl on this film and tell me how long it is and how many tracks it has."
- `vm world` real generation: also blocked by credits; the pipeline was verified with `--reuse` (existing plate + sheet).
- EffectCraft is available through `vm comp author|render` and the `vm_comp` MCP tool. A local native composition with a fill effect and animated position rendered successfully on 2026-11-19.

## Shelves in the editor panels (CapCut-style) and footage montages

- `vm library build` puts Video Mania's own things in OpsGen's panels, with nothing written into the package: the
  person's library (`~/.opsgen/user-library`, or `$OPSGEN_USER_LIBRARY`; `studio/server/library.mjs` -> `userRoot()`):
  **Templates** (the reference reels as "VM Kinetic / 3D / AI / Talking / Brand / Editorial / Motion", each a poster +
  6 s preview + a set of shipped pages matched to its kind), **Filters** (296 film LUTs, a real preview each; the live
  look is an approximation, `vm grade --lut` is exact), **Sounds** (the 59 hook sounds). Reload the Studio page after a build.
  The reels belong to other people: only previews are made, in the person's folder, never in the repo.
- `vm montage <film> --voice V --reels DIR [--words W] [--music M] [--format 9:16]`: a footage montage from a voice-over
  (scene-split bank, cuts on pauses and long words, energy-matched pieces, ducked music, then the effects pass with hook
  on frame 0 and sounds). `vm openfilm export <film>` opens it as one editable clip per beat (swap/trim in Studio).
- What the panels do NOT hold: Pocket's 10,625 rows, the 238 gl-transitions, the 308 AE-equivalents and the 41 render
  effects are searchable (`vm presets search`, MCP `vm_presets_search`) and applied by the agent, not drag-and-drop yet.

## The pixel skin, the crew floor, the Agent Lens (2026-11-19)

The editor wears the pixel skin by default (`apps/desktop/shell/pixel/pixel-skin.css`, `<html data-skin="pixel">`; "Classic" is one
click away in the top switch). It is only the design system's tokens: warm near-black, cream, one coral accent, square corners,
Silkscreen titles and JetBrains Mono text (both SIL OFL 1.1, see `opsgen/NOTICE.md`).
- **Crew floor** (top of the chat column, `chat/src/pixel/AgentCrew.tsx`): six pixel characters drawn in code (Director, Editor,
  Sound, Colorist, QA Critic, You) with a one-line job, status (idle / working / done), current command and an estimated token
  count, the agent's checklist, a 24-cell token budget, the last commands as receipts, and "Agent driving | You driving".
  It reads the conversation the agent is already having: `crew-model.ts` maps each command's verb (`vm fx` -> Colorist) to a desk. Tokens are estimates (`~`).
- **Agent Lens** (top bar: Human view | Agent view): the timeline exactly as the agent reads it (`opsgen tl`, route
  `GET /api/projects/<id>/lens`), with each line's token cost and "a screenshot ~1600 tok" for comparison. The agent never needs the screen.
- Not yet: the per-panel "every panel = a command" footers beyond the crew footer, an Undo button per receipt, crew history across turns.

## Style presets: learn from any video, build in it (2026-11-19)

- `vm style learn <video...>` measures a video (pace, **motion events** for kinetic reels that barely cut, energy curve, flashes/glitches,
  graphic density, colour, loudness, hit density, hook) into `styles/<id>/style.json`; `vm style note <id> "..."` adds the director's words;
  `vm style brief <id> <film>` prints the build brief; `vm style docs` rewrites `references/style-dna.md`. Only numbers and words are kept.
- The 25 Pinterest reels are learned as `rf-01..rf-25` with notes and curated families (kinetic-collage, dark-neon, ui-3d, before-after,
  talking-head, screen-tutorial, showreel, poster, illustration). They appear in the editor's Templates panel (VM groups, short names).
- Dropping one adds a title clip carrying `data-style=<id>`: `opsgen tl` shows `style=<id>`, and the agent (skill `claude-editor`) then runs
  `vm style brief` and builds the person's voice-over in it; `vm montage ... --style <id>` applies pace, energy curve, effect rhythm, hook, loudness.
  Graphic layers (type, shapes, objects) are built by the director from the notes: a style is measured and described, not pasted.

## The Agent Lens workspace (default view, 2026-11-19; simplified after the user's review)

One view now: no Human/Agent toggle, no driving switch. The crew stage is empty until a job arrives; the Director walks on first, the
others join in production order as commands reach their jobs (Stage.tsx: walk-in, spotlight, hand-off packet, ticks, QA APPROVED stamp).
The composer (Composer.tsx) has + (voice-over / footage / reference video / pictures -> assets/inbox/<kind>/, named in the message)
and a mic (MediaRecorder -> POST /api/projects/<id>/dictate -> `vm dictate`, faster-whisper small on CPU, ~20 s; falls back to a voice
note). It sends through the chat's own composer (`registerSender` in chat App.tsx). EDIT BY HAND opens Studio's classic editor.


The editor opens on the full-window Agent Lens workspace (mockup F2, `apps/desktop/shell/pixel/lens/`): agent column (pixel crew from
the image bridge, `shell/pixel/sprites/`, with live bubbles; activity; checklist; token budget with screenshot-loop vs command-loop
bars; command line that sends through the chat's own composer), Program (plays `film_fx.mp4`/`film.mp4`, else server frames),
Human/Agent view (storyboard frames | `opsgen tl` with token costs + command receipts whose Undo asks the agent), Project, Effects
(library groups), Script/Assets/References/Brain (`openfilm/script.json`, style presets with energy badges, `user-library/brain.json`),
and the timeline (real clips, real waveforms, playhead synced to the program). All data from Studio's API; nothing here edits the film.
"You driving" (or FILE/EDIT/SEQUENCE) gives the person Studio's full editor and chat; the pill at the top returns. Live crew state
covers the current turn only.

## Keeping the fork current

Upstream changes: copy a newer OpenFilm into `opsgen/` (keep our files: `scripts/rebrand.py`, `opsgen-dev.sh`,
`NOTICE.md`, `TRADEMARK.md`, `UPSTREAM_COMMIT.txt`, the logos, `packages/openfilm/src/agent-edit.mjs`, the agent prompt
and MCP patch), run `python scripts/rebrand.py`, then `bash opsgen-dev.sh install` and the tests.
Gotchas met: never rename identifiers by plain text (property names, object keys); rename module paths, visible text,
env vars, the data folder; files named after the brand must follow their imports; Git Bash rewrites `/MIR`-style
arguments (MSYS_NO_PATHCONV); OneDrive must never hold node_modules.
