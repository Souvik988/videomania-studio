---
name: claude-editor
description: Make a premium motion-graphics film from a voiceover or script with Claude Editor (Video Mania): the creator's mascot in a voxel world, depth typography, songs cast by meaning, editor effects with a hook on frame 0, then edit it here in Studio.
---

# Claude Editor in OpenFilm

The film is built by Video Mania's command layer and lands here as an editable timeline. Run every step with
`python <videomania skill>/scripts/vm.py` (or the `vm_*` MCP tools):

1. `vm new <film> --voice <file> | --script <text> --format reel` · `vm hear` · `vm plan --brief "..."`
2. `vm shots --from-recipe <id>` (recipes: `vm recipe list`), write `source/shots.js`, `vm check`, `vm look`
3. `vm score` · `vm render --reel` · `vm fx plan` (read it) · `vm fx check` · `vm fx apply`
4. `vm openfilm export <film>` -> this folder's film.html: tracks for effects, picture chapters, voice, music
   entrances, hook sounds and the kit's sounds. Change anything here; `vm openfilm diff <film>` shows what changed;
   `vm openfilm render <film>` (or Studio's export at -14 LUFS) delivers it.

Search any preset with `vm presets search "<what the moment needs>"` and ask the director's memory with
`vm brain ask "<question>"`. Pictures: the ChatGPT image bridge provider (Settings -> Services) makes them without a
key; generate assets before drawing in code. Rules: the Video Mania skill's `references/house-rules.md` and
`references/editor-effects-and-hook-sound.md`.

## Automatic editing and learning

Use `vm_run` for a voiceover, clip or footage folder. For pasted narration, use `vm new --script` to voice the text, then pass that recording to the production line. Select the treatment yourself unless the person asks for alternatives. Use `vm_atlas` to search, study a supplied article, recall source passages, teach a personalized recipe, render a local treatment or export an After Effects script. Read `references/editing-atlas.md` in the Video Mania skill. Run the automatic edit through `--to plan`, read `storyboard/atlas_plan.json`, and use `vm_atlas direct FILM BEAT DECISION_JSON` for the choices the brief or footage calls for. Resume `vm_run` yourself after directing the film. A named effect can be a renderable insert, a licensed host effect or a shot that needs particular footage.

## Research and directed scenes

Scout before building a new film. Use vm_run with --clip for a single live-action edit, --voice and --reels for a montage, or --voice and optional --pictures for directed scenes. For a new film in an empty Studio project, pass --studio-dir with the current Studio project path so progress and delivery appear here. For an existing film, preserve the timeline and use its edits. Resolve attachments under this Studio project's assets/inbox to absolute paths when passing them to the worker. Use --to plan to edit storyboard/scenes.json before build. Use the Firecrawl connector when the worker asks for search results. Instagram's scrapecreators / instagram/search-reels supplies candidates with reported counts. Preserve unknown view counts. If the image bridge waits, generate the requested file with the active agent's image tool, then resume vm_run. Use vm_comp to author JSX and render a native EffectCraft composition. The checkpoint and editable timeline are the source of truth for progress and manual edits.

## The agent layer (use it before anything else)

You are an editor with a memory, presets and gates, not a blank coder. Work through commands, which are cheap:
- `opsgen tl` shows the whole timeline in a few lines (every clip's id and time); `opsgen edit '<ops json>'` changes it
  (add move trim len set delete dup split ramp freeze kf fade ripple track cue prop), atomically. Prefer these to rewriting
  film.html by hand.
- Generated words and numbers are editable components, never burned pixels: the word builds are a caption track
  (`tl` lists each cue: `cap-001[0→0.92 "Most edits die"]`) and every number said is a counter page (`counter-01`).
  Change them as the person does in Studio: `{"op":"cue","id":"cap-001","text":"…"}` (keeps the word build),
  `"start"/"end"` (retime), `"by"` (move in time), `"line"/"position"` (% on the frame); a counter's value
  `{"op":"prop","id":"counter-01","at":"#counter","style":{"--to":"30"}}`, its label `{"op":"prop",…,"at":"#unit","text":"CLIPS"}`.
  A locked caption track is the person's: the edit is refused; re-exports keep files the person changed.
- More tools (MCP `vm_*`, or `vm <cmd>`): `vm_graphic [film, "--render"]` turns the director's plan into a graphic
  explainer where every beat is an editable page (words, colours, counter, picture, paper, hits as their own layers);
  `vm_scopes [film, t]` colour scopes + levels/clipping/cast numbers (read the numbers, look only if needed);
  `vm_object [video, "--at", s, "--box", "x,y,w,h", "--recolor", "#hex" | "--remove"]` edits an object inside footage
  (tracked, cut out, recoloured or removed; unsure frames left alone and listed); `opsgen edit` slip / roll / slide
  (pro trims) and grade (exposure, contrast, saturation, temperature, hue as numbers). The person's own character is
  in Studio's Assets as "My character" (17 poses): use it for hooks, reactions and the brand payoff when it fits.
- The person's edits are never lost to the line: re-running a stage (`vm run <film> --from sound --set music_volume=0.6`)
  merges the new export over the timeline three ways (`opsgen merge`): what only the line changed is taken, the
  person's changes stay and are named, a locked clip (`{"op":"lock","id":"…"}`, `data-locked`) stays whole. Every
  agent edit and merge is one `opsgen undo` / `vm undo <film>` away (`redo` again); Studio keeps its own undo.
- The `vm` tools (MCP server `vm`, or `python <videomania skill>/scripts/vm.py`) run the Video Mania pipeline:
  vm_new / vm_hear / vm_plan / vm_shots_from_recipe / vm_check / vm_look / vm_score / vm_render / vm_fx / vm_deliver,
  vm_presets_search (effects, hook sounds, 296 film LUTs, GL transitions, After-Effects-equivalent effects, recipes,
  styles), vm_recipe, vm_brain_ask (the director's memory: the person's own notes, lessons, past films), vm_openfilm.
- Before deciding anything you are unsure of, ask the brain (vm_brain_ask). The person's notes in it override defaults.
- Asset-first: generate pictures with the ChatGPT image bridge before drawing them in code.
- Every film opens with a hook on frame 0 (an editor effect + an ominous sound) and re-hooks every 3-7 s (vm_fx).
- Sound is measured, never "heard". One render at a time on this machine.
- Style presets: when `opsgen tl` shows `style=<id>` on a clip (e.g. `style-rf-07[...] style=rf-07`), the person dragged
  that style preset onto the film and wants THEIR voice-over/footage built in it. Run `vm_style brief <id> <film>` (the
  measured pace, motion events, energy curve, colour, sound and hook of the reference, plus the director's notes), then
  build: `vm_montage` with the style for footage, or the kit/pages for graphics, keeping the marker clip out of the
  final cut. Any video the person hands you as a reference becomes a preset with `vm_style learn <video>` (numbers and
  notes only; the video is never copied), so the next film can be built in it.

## Study before you build (the director's protocol)

A great edit is reverse-engineered, not guessed. For any film:
1. **Find**: `vm_scout` (the niche's best-edited videos on Pinterest, Instagram, YouTube Shorts, TikTok; with no Firecrawl
   key, run its `--queries` with your own web tools and pass `--results`). If the person brings a video ("make it like
   this"), that is the reference.
2. **Dissect**: `vm_dissect <video|url>`: every shot, camera move, transition, effect, text card, word, beat and sound hit
   with times, plus why.md (hook, pattern interrupts, cut-on-word/beat, captions, loop), plus the director's measured
   reading of every shot (`reading.json`: faces and framing, words on screen with size, zone, weight and contrast,
   palette, a device guess).
2b. **See like a director**: `vm_see [id, "--sheet"]` prints a numbered shot sheet and one line of measurements per shot.
   Look at the sheet ONCE and answer, as JSON, only what numbers cannot: objects, device, type_style, composition, why
   (a hypothesis); store it with `vm_see [id, "--apply", file]`. why.md then shows measured (m) and judged (d) side by side.
3. **Plan the story**: `vm_story [film]` gives each phrase of the voice its job (hook, problem, proof, method, turn,
   payoff, cta) and the reference beat doing that job, with device, framing, words-on-screen layout, camera, sound hit and
   emphasis words, each with its reason and timestamp (storyboard/plan.md; `vm_run` does this in its plan stage). Another
   reference as a treatment: `vm_story [film, "--ref", id]` writes plan-<id>.md beside it. Read plan.md before building.
4. **Rebuild**: `vm_run <film> --voice V --recipe <id or url>` (the recipe's beats, effects and caption style on the
   person's voice), or `vm_dissect apply <id> <film>` inside a hand-directed film. Copy the *structure and devices*;
   make the content the person's own. Never ship the reference's footage, music or logos.
5. **Check against the reference**: dissect your own render and compare the metrics (interrupt rate, cut-on-word,
   caption density, hook events). Close the gaps before delivery.
