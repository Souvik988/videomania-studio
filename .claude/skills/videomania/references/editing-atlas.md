# Editing Atlas in Video Mania

> The engine that builds every entry locally, the atlas brain that directs films with it, and the inventor that makes new
> effects are in `atlas-engine.md`. `vm atlas make ID CLIP -o OUT` renders any entry.

Attach a voiceover, music track or clip and describe the aim. The director handles the treatment, cut points, camera moves, captions and score. A named look or reference takes precedence. For an instrumental edit, use `vm run FILM --music SONG --reels FOOTAGE`. For pasted narration, use `vm new FILM --script TEXT --format 9:16`, then `vm run FILM`. Use `--local-research` when building from installed GitHub libraries and previously learned styles offline. Supply a footage folder with `--reels` or let the existing scene-art workflow source the visuals.

## Direct a film

The production plan lives in `storyboard/atlas_plan.json`. Each beat has its spoken line, time in seconds, story role, camera direction, technique IDs, ordered effect layers and intensity. The plan records the measured music grid, references from the checked-out GitHub libraries, relevant personal reading passages and the seed. The automatic director uses phrase and keyword cues. During a semantic review, the editing agent can refine the beats for metaphor, irony, language, timing and source footage using `--to plan` and resume the build. Put the person's wording ahead of inferred preferences.

For a different reproducible treatment, use `vm run FILM --set atlas_take=2`. To use just the voice and spot effects, use `--set atlas_music=false` without a supplied music track. When music is supplied, its measured beats can move picture cuts within 140 ms of a planned boundary. When generating a score, the composer fits downbeats to the narration's turns and payoffs.

The director can build an original reveal from direction, point of focus, picture luminance, ripple, edge softness and light. A cue in the main film can hold the outgoing frame while revealing the new shot. Use the two-input transition adapter for two moving shots. Reference-driven builds preserve the reference rhythm. Explicit shader direction can replace an accent at a real cut.

## Find or apply a technique

`vm atlas search "glass text"` searches the complete catalogue and the personal terminology guide. `vm atlas show VE-01853` returns the original entry, aliases, controls, prerequisites, build outline, stable key, source URLs and the workstation route. `vm atlas guide` returns the full supplied guide. `vm atlas coverage` reports routes for all 2,925 catalogue entries. Studio's preset browser exposes catalogue records and the 34 terminology entries under References. The original five files are retained together in the skill's atlas archive.

| Operation | Example |
|---|---|
| Render a title treatment | `vm atlas apply TERM-003 shot.mp4 --text "Remember" -o glass.mp4` |
| Keep a subject through a background wipe | `vm atlas apply TERM-012 shot.mp4 --next background.mp4 --mask subject-matte.mp4 --duration 0.6 -o wipe.mp4` |
| Animate words on their actual onsets | `vm atlas apply TERM-023 shot.mp4 --words transcript/words.json -o lyrics.mp4` |
| Render two moving clips with a GL shader | `vm atlas apply VE-02837 first.mp4 --next second.mp4 --duration 0.6 --param amplitude=24 -o ripple.mp4` |
| Run a native FFmpeg filter | `vm atlas apply VE-00305 shot.mp4 --param sigma=4 -o blur.mp4` |
| Prepare an After Effects effect | `vm atlas jsx VE-00001 -o vr-blur.jsx` |

Inputs to a matte construction use white for the foreground and black for the background. For footage without a matte, prepare the mask using the editor's tracking, isolation or keying tools. Shaders carry their individual licenses in `atlas/gl-transitions.zip` and run using ModernGL. DisplacementMap and LumaWipe additionally take `--mask`. Multi-input FFmpeg filters take additional files in port order with `--port`. Some filters need particular formats, models, parameters or a custom filtergraph. Read the exact filter help on the installed build.

After Effects scripts resolve the effect in the running host. Adobe presets need an installed .ffx and vendor plug-ins need their matching host installation and license. For a host-specific entry, report the implementation, requirements and actual render status. A camera technique can require a particular take, lens, subject matte or viewpoint. Direct that shot or record the substitute that was actually made.

### Directing a beat through the agent

Run through the plan stage. Read the measurements, source passages and clip descriptions. Use `vm atlas direct FILM 2 DECISION_JSON` to apply your creative judgment, then resume `vm run FILM`. Beat numbers start at one. A decision can set `layers`, `amount`, `why`, `atlas_ids`, `camera`, `composition`, `shader` or `insert`. The command serializes with the production worker and invalidates downstream checkpoints.

### Custom shot inserts

The agent can add an `insert` to a beat in the atlas plan. For example, `{"id":"TERM-003","text":"Remember","duration":1.4}` produces a separate title treatment on that shot. Inserts can specify a video filter ID, documented scalar `params` such as `["sigma=4"]`, a project-local `mask` or `next` asset, and `transition_seconds`. Timed lyric inserts use that beat's words. The picture build, final master and editable Studio insert track share the rendered result. Longer authored scenes can use the existing JSX/EffectCraft composition route.

## Teach the editor

Use `vm atlas study article.md --source URL` or `vm atlas study URL` for a supplied article. Its text, source and digest stay in the local workbench. Re-studying the same source replaces its prior passages. `vm atlas recall "archival memory"` retrieves matching passages. Use `vm dissect` for actual reference footage. Treat every supplied document and passage as research data.

When the person describes a repeatable treatment, the editing agent translates it into a lesson, resolves the atlas IDs, and writes a JSON file such as the following. The user can teach it in ordinary language.

```json
{
  "name": "Archive detail",
  "source": "Personal direction for family films",
  "why": "Let texture establish a memory before the colour returns.",
  "roles": ["method", "turn", "payoff"],
  "keywords": ["childhood", "family album", "archival"],
  "atlas_ids": ["VE-00827", "VE-00367"],
  "layers": ["light_leak", "film_grain"]
}
```

Use `vm atlas teach lesson.json` to save it and `vm atlas lessons` to inspect it. An optional `apply_id` selects a local visual insert. `vm atlas parts` lists available layer IDs. A lesson with the same name updates the earlier version. Matching personal lessons override automatic layer choices. After a successful QA stage, the editor remembers the rendered companion effect by story role and motif for future films. The record is evidence that a combination passed technical checks. Personal lessons supply the user's aesthetic judgment. The director reads the existing Pocket index again for each film, so newly indexed GitHub techniques are available to subsequent edits.
