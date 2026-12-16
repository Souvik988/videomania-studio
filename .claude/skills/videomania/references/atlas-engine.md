# Atlas engine: every technique in the editing atlas, built locally, chosen by meaning, grown by invention

The editing atlas (`atlas/Video_Editing_Atlas_Complete.zip`: 2,925 entries in 27 families + 34 personal terms) is not only a
reference. Every entry compiles to something this computer renders, and the director picks from all of it on every film.
Read `editing-atlas.md` for search/show/teach; this page is the engine.

## The five engines

| Engine | What it is | Command |
|---|---|---|
| Atlas FX (`scripts/atlas_fx.py`) | 134 GPU operators (GLSL on ModernGL): blur & focus, light & glow, distortion, grading, stylize, texture, tiling, overlays/particles, time (feedback), 2D camera, hooks. Each has parameters, an envelope, a default sound and a "use when". Operators chain into stacks. | `vm atlas fx list / show ID / gallery -o sheet.jpg [--input clip] / render ID CLIP -o OUT [--param NAME=v]` |
| Atlas Text (`scripts/atlas_text.py`) | 32 kinetic type families x unit (char/word/line) x order (forward/reverse/center/random) x 9 exits: typewriter, decode, karaoke, word highlight, box highlight, counters, 3D cascade, flips, slam, glitch, flicker, wave/wiggle/pulse loops, stroke-to-fill... Rendered as per-unit ASS events through libass. | `vm atlas text families / render FAMILY --text T -i CLIP -o OUT [--exit fade_out] [--words words.json]` |
| Atlas Edit (`scripts/atlas_edit.py`) | Time remaps that keep the film length (freeze, reverse, rewind, speed ramp, ramp to freeze, stutter, ping-pong, step print, instant replay, time-compress reveal, jump-cut punch, cut to black, flash frames) and sound treatments (tape stop, filter sweep, reverse reverb, delay throw, reverb tail, telephone, radio, underwater, silence drop, pitch drop, stutter, riser). Only the edited window is decoded. | `vm atlas edit list / picture OP CLIP -o OUT --at S --dur D / sound OP ...` |
| GL Transitions + FFmpeg | 311 bundled shaders (two clips), 59 xfades, ~300 native FFmpeg filters (exact) | `vm atlas apply ID ...` |
| Compiler (`scripts/atlas_compile.py`) | Maps every one of the 2,959 records to one of the above, or to an editorial rule, with a fidelity label. Output `atlas/compiled.json`. | `vm atlas compile build / show ID`, `vm atlas coverage` |

`vm atlas make ID CLIP -o OUT [--next B] [--text T] [--at S --duration D]` renders ANY entry through its compiled route.
Coverage today: 2,639 of 2,959 render locally; the rest are editorial rules (cut grammar, structures, shot choice: realised
by the director), rig controls (a parameter in this language) and shape graphics (HyperFrames motion kit).

### Fidelity: say it honestly
`exact` = the same documented algorithm (FFmpeg filter, the named shader). `close` = the same construction rebuilt.
`family` = a local member of the same visual family; the host plug-in's exact look (a Sapphire glow's falloff, a Boris
preset's curve) is not claimed. `editorial` / `footage` = a decision or a kind of shot, not a filter. Report it that way.

## The director (`scripts/atlas_brain.py`): what it decides, per beat

Called automatically by the plan stage of `vm run` (`tuning.atlas_brain`, default on). For each spoken line it ranks every
operator and invention by **meaning** (multilingual-e5 similarity, works for English, Hinglish, Hindi), **slot** (what the
story role needs), **energy** (measured intensity vs the beat's energy), **taste** (`vm atlas rate`), **novelty** (never
twice in a film, away from the last 10 films: `atlas-lab/usage.jsonl`) and **surprise** (temperature + planned
"creative leap" beats). Literal looks (rain, snow, embers, thermal, x-ray, globe, VHS...) need trigger words in the line or
brief. Film level: an editing structure from the atlas (escalating rhythm, metric montage, contemplative pacing...) that
shapes cut lengths, one grade look, and a **signature effect invented for this film** that returns at the turn, the payoff
and the end. Per beat it also picks a kinetic title family for hero lines (numbers become counters), a time remap on
turns/payoffs, and a riser into the payoff. Every choice has a `why` and the atlas IDs it realises.

Files: `storyboard/atlas_plan.json` (beats[].layers/text_fx/time, grade, structure, signature, titles, time_ops, risers),
`storyboard/atlas_direction.md` (the readable table: read it, then look at the render).

Knobs: `vm run FILM --set atlas_creativity=0.2..1.0` (0.2 safe, 0.55 default, 0.9 wild), `--set atlas_take=N` (another
take), `--set atlas_brain=false` (classic treatment only). Re-direct without rendering: `vm atlas brain FILM [--take N]
[--creativity 0.8]`, then `vm run FILM --from build`. Your lessons (`vm atlas teach`) and explicit beat direction
(`vm atlas direct`) always win over the brain.

Build order in the fx stage: time remaps are spliced into `renders/<film>_timed.mp4`, then fx_pass applies hook, beat
effects (with their sounds) and the film grade, then kinetic titles and risers are burned into `<film>_fx.mp4`, then captions.

## Creating effects that do not exist yet

1. **Breed** (`vm atlas invent breed --n 12 --input CLIP --sheet out.jpg`): recombines 2-3 general-purpose operators from
   different families with mutated parameters (and crossovers of earlier inventions), renders each on the footage and keeps
   only those that pass the gates: change 0.035-0.5, structure correlation >= 0.12 (still readable), flicker <= 0.09,
   clipped <= 0.55. The director breeds one signature per film automatically.
2. **Forge** (`vm atlas invent forge my_effect.glsl`): write a new effect as GLSL. This is how the agent invents an effect from
   a description, a tutorial or a reference frame:

```glsl
// @name Neon Rain
// @family light          (hook glitch distort camera light texture color time transition)
// @slot overlay          (hook accent cut texture grade camera time overlay frame)
// @env hold              (hit swell hold rise flick slam)
// @dur 1.4
// @job Neon droplets streak down the frame: a cyber night, loneliness in a city.
// @param SPEED 1.2
vec3 fx(vec2 uv){                         // uv y-down; T(p) picture, TP prev frame, TF previous output
  vec3 c = T(uv) * vec3(.55,.7,1.05);     // k strength, u progress, t seconds, frame, seed, res, aspect
  vec2 q = uv*vec2(60.,6.) + vec2(0., t*P_SPEED*6.);
  float drop = step(.9, hash(floor(q))) * smoothstep(0.,.3,fract(q.y)) * smoothstep(1.,.5,fract(q.y));
  return mix(T(uv), c + hsv2rgb(vec3(.85,.8,1.))*drop*1.4, clamp(k,0.,1.));
}
```
   Helpers available: hash hash1 noise fbm mir luma rot sat rgb2hsv hsv2rgb gauss(p,r) sobel(p) screen overlay px().
   The forge compiles it, renders it on footage, measures it, saves it and writes a contact sheet to look at once.
3. Saved effects live in `<workbench>/atlas-lab/effects/` and are immediately `inv_<id>` in cues, the director's pool, the
   preset browser (`vm library build --only presets`) and `vm atlas fx list`. Drop one with `vm atlas invent drop ID`.

## Learning loop (how it gets better on its own)

- `vm atlas rate FILM 1-5 "note"`: every technique used in that film moves up or down for its story role (Beta counts in
  `atlas-lab/taste.json`). The next film's choices shift. Turn the note into a lesson with `vm atlas teach` when it is a rule.
- `vm atlas study URL|file`: a tutorial or article becomes recallable research; the agent turns a described technique into
  a forged shader or a lesson (crew page `crew/10-atlas-teacher.md`, agent `vm-atlas-director`).
- `vm dissect REFERENCE`: a real video's cuts, effects and type become a recipe; techniques found there map back to atlas
  operators (`vm atlas search` the effect name), and anything missing is forged.
- Usage history keeps films different from each other; inventions that win ratings stay and get crossed with new ones.

## Safety rails kept from the house rules
Frame 0 hook with a sound (fx_pass check), flash-type effects >= 1 s apart (ax_exposure_flash, ax_strobe, ax_invert are
flash-type), one render at a time (GPU context is shared per process; renders stream frames), never claim to have heard audio.

## The editor is the workspace (2026-11-21, user's rule)

Every edit happens IN OpsGen, where the person watches; nothing is baked on the laptop until export.

1. Open the editor first: `bash <repo>/opsgen/opsgen-dev.sh desktop` (OpsGen Desktop: clean layout = viewer + timeline,
   left rail; each panel opens on one click; the pixel crew view is Ctrl+Shift+L) and `vm studio FILM`.
2. `vm run ... ` delivers the timeline with LIVE atlas clips (`vm atlas live FILM`): an FX track (each effect is a
   WebGL page re-reading the picture under it), a Time track (ramps, freezes, rewinds replayed live, film length
   unchanged) and a Titles track (the 32 kinetic families as DOM pages). The grade is a CSS filter on picture clips.
3. Agent verbs (a few tokens each, the editor updates at once):
   `vm atlas add FILM fx ax_glow --at 3.2 [--dur .6 --amount .8 --layer ax_film_grain]`,
   `vm atlas add FILM title slam --text "TEN DAYS" --at 4 --dur 1.6 [--exit fade_out]`,
   `vm atlas add FILM title counter --count-to 90 --suffix % --at 10 --dur 2`,
   `vm atlas add FILM time freeze --at 8.2 --dur .6`, `vm atlas rm FILM ID`, `vm tl FILM` (read), `vm edit FILM '<ops>'`
   (move/trim/delete: live pages re-sync themselves), `vm atlas sync FILM` after the person moves clips.
4. Smooth playback: `vm atlas proxy FILM on` (960p, keyframe every 6 frames; `off` before export).
5. Learn from the person: `vm atlas learn FILM` diffs their timeline against `.agent-snapshot.html` (what the agent
   last wrote): deleted techniques lose weight per story role, trims set the pace the director cuts at, moves become
   timing rule candidates; show the candidates, save agreed ones with `vm atlas teach`. Agent edits refresh the
   snapshot, so only the person's hand edits are learned.

## Replicate a reference: every cut and effect

1. `vm dissect REF --id R` (cuts, dissolves, flashes, punches, camera, OCR type, words, beats, pace).
2. `vm atlas detect REF --id R`: effect bursts in each shot, localised to the region that changed, named by fingerprint
   against all 134 operators + inventions (self-test on held-out frames: 85 % top-1, 93 % top-3; real references
   are approximations: confirm on frames before claiming). Whole-shot looks are matched to grade operators.
3. `vm run FILM --recipe R ...` (structure) and `vm atlas detect --id R --onto FILM` (the detected effects as live clips
   at the same relative moments). Missing look: forge it.
Self-test: `vm atlas detect --selftest CLIP --n 60`.

## Compositing skills
`vm atlas planar CLIP --at S --quad x1,y1,..,x4,y4 [--insert PIC] -o OUT` (planar track + corner pin: screen
replacement), `vm atlas cutout CLIP -o OUT.webm` (subject matte; Robust Video Matting model needs a one-time ~15 MB
download the person approves; BiRefNet is installed but ~78 s per frame here), `vm atlas behind FILM --clip ID --text T`
(text behind the subject). The full map of editing skills, how each is detected and done, with status:
`atlas/skills_map.json` (78 have, 21 partial, 2 missing: 3D camera solve, sky replacement).
