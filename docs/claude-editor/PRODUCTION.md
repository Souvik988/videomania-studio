# OpsGen production architecture

OpsGen has two editors of the same film: a person using Studio and a director using Codex or Claude Code. Both work on the local project. The agent owns creative decisions and delegates repeatable operations to the Python worker. The desktop chat, MCP tools and CLI share that worker.

## From first input to delivery

| Input | Director's route | Editable material |
|---|---|---|
| Narrated footage | Run with --clip. Extract the original dialogue, transcribe it, split on phrase boundaries and preserve source order. A separate --voice replaces the soundtrack. For a silent clip, supply an edit brief. | Source clip, trim handles, voice, effect windows and sound cues |
| Voice and clips | Run with --voice and --reels. Analyze available ranges and cut to spoken beats. Supply shot-log.json in the footage folder to describe the content of each file. | Original media per beat, score and sound tracks |
| Voice alone | Transcribe, scout, direct timed scenes and request artwork through the ChatGPT image bridge. Code animates the images and the editor assembles the shots. | Editable direction in storyboard/scenes.json, artwork, individual camera shots |
| Voice and pictures | Add --pictures DIR. Stills are assigned in filename order and can be reassigned in the scene plan. A matching NAME-foreground.png moves separately from the background. | Original artwork, camera move and layered scene sources |
| Authored motion or mixed media | Stop after plan. Assign an EffectCraft project or footage to individual scenes, then resume build. Use vm world for a separately authored depth set. | JSX, native .ecproj, footage trims, artwork and rendered inserts |
| Script without a recording | Use the existing vm new --script route and record or synthesize the approved narration before a voice-timed run. | Script, narration and word times |

### Production boundaries

1. **Hear.** Immutable source recording, transcript, word times and phrases. Scene boundaries use integer frames at 30 fps. Alternative audio stays explicit.
2. **Scout.** The director uses the script and brief to choose a niche. Firecrawl searches public candidates. The agent can use the Instagram reel provider and supply its result. The learner measures cuts, energy, colour, hook and sound in temporary downloads. Numeric view counts rank observed candidates. Unknown counts remain unknown. The family recommendation uses agreement and measured similarity. A view count provides no evidence of retention or causality.
3. **Plan.** The director writes brief/plan.md and, for graphics, storyboard/scenes.json. Every scene has an ID, spoken line, frame range, camera direction and asset request. The plan is the handoff between a cloud agent and a workstation. Use --to plan when art direction needs a human pass.
4. **Build.** The editor selects original footage. The designer supplies or generates artwork, authors effects in JSX, or animates image planes. A provider can fail independently. Completed image files are reused on resume. The agent can also use its connected image tool to fulfill the exact path from the waiting stage.
5. **Effects and sound.** Cue sheets drive effects and their synchronized sounds. An optional music track is ducked under the voice. Sound measures the encoded output and applies gain with peak limiting when needed.
6. **QA and deliver.** Check the opening cue, effect gate, integrated loudness, dimensions, duration and full A/V decode before exporting. Keep an independent visual review for creative relevance. Publish the local master at delivery/final.mp4 and the editable timeline at openfilm/film.html. The effects and some motion are baked windows or scene inserts. The editable comp and scene sources retain the underlying construction.

### State and recovery

Use --studio-dir with a new, empty Studio project to view the production in that same tab. The worker writes its read-only display snapshot inside .film/production and exports into the bound folder. The default location for CLI films is openfilm/ inside the workbench project.

Each film owns its vm.json checkpoint and events.jsonl history. The runner takes an OS-held lock per film, saves its arguments, atomically replaces its checkpoints, and stops on wait or failure. A plain rerun resumes from the first incomplete stage. --from invalidates later stages. The desktop projects the checkpoint into the crew, so completed stages from earlier runs remain visible. A failed stage exposes its next action in the editor. A wait is a recoverable handoff, while a worker failure returns a nonzero exit code.

The Studio timeline is the working copy for manual edits. Automatic delivery checks the exported baseline before overwriting a changed timeline. For final output from a hand-edited timeline use Studio Export or vm openfilm render. The generated master and a later manual version can differ.

### Commands

Run these with the project interpreter, or replace vm with python .claude/skills/videomania/scripts/vm.py.

~~~text
vm run launch --voice narration.wav --brief "Explain the product through a close-up demonstration" --to plan
vm scout launch --queries
vm run launch --scout-results found.json --to plan
vm run launch
vm run launch --status
vm openfilm open launch

vm run interview --clip interview.mp4 --format 16:9
vm run city --voice story.wav --reels rushes --music bed.wav
vm run product --voice narration.wav --pictures stills --art supplied
vm comp author source/title.jsx source/title.ecproj
vm comp render source/title.ecproj --comp Main -o renders/title.mp4
~~~

A scene can specify image and optional foreground, footage and optional source_in in seconds, or composition and optional comp name. Paths are relative to the film directory. Composition and footage scenes must cover their requested frame range. To change scenes without regenerating the direction, edit storyboard/scenes.json and run --from build.

For Firecrawl connectors, use scrapecreators / instagram/search-reels with a niche query. Pass the returned reels array under a reels key to --scout-results. Plain lists of {url, title, view_count} and Firecrawl data.web results also work. Pass original post URLs. Keep reference media out of the production assets unless the person explicitly supplies it for use.

The bridge uses the local Codex login. VM_IMAGE_MODEL selects the coding model for an individual launcher invocation. GPT_IMAGE_BRIDGE can select a different compatible launcher. A cloud worker without that login prepares prompts and waits for artwork. For Google Flow, use the project's completed-delivery protocol. EffectCraft uses EFFECTCRAFT_CLI, a command on PATH, or the installed workbench binary.

### Effects and preset library

Open Effects in the OpsGen toolbar. Timeline contains native overlays, transitions, looks, titles, stickers, audio and templates. Preview a preset, then apply it at the playhead using Studio's own editing and history path. Transitions use the nearest eligible cut. Production lists the installed effect and scene engines, LUTs and learned styles. Select one to give the crew its exact identifier and target time. References contains indexed techniques, examples and prompt material for the crew.

Update the installed metadata with vm library build --only presets. Studio serves the native and production catalogs through one paginated search endpoint. The native editor remains the owner of clip placement and undo. Preview files load on selection and the reference index contains metadata only.


## Dissection: reading a video like code

`vm dissect <video|url>` takes any video apart into a measured anatomy, a postmortem and a buildable recipe
(`<workbench>/dissections/<id>/`): shots with times, camera move per shot (sparse optical flow fitted to a similarity
transform: push-in, pull-out, pan, tilt, roll, handheld), transitions (cut, dissolve, flash), effects (punch-ins, whips,
RGB splits), on-screen text cards from RapidOCR (words, position, size, word-by-word builds, counting numbers), speech
words (faster-whisper), music tempo and beats and sound hits (librosa), loudness (EBU R128), palette and loop.
`why.md` explains why it holds attention, each claim tied to a measurement: hook events in the first second, pattern
interrupt interval, cuts on words and beats, caption density, camera movement, emphasis, loop. `sheet.jpg` is one strip
per shot for the director's eye; `vm dissect note` keeps what the numbers cannot see.

The line uses it end to end: `vm run <film> --recipe <video|url|id>` dissects the reference (or scout dissects its pick),
`plan` applies the recipe (its beats retimed and snapped to the new voice's words, its effects as fx_pass cues, its
caption style), `build` cuts on those beats, `fx` burns the caption style on the film's own words (word-by-word builds,
accent on the newest word), and `qa` runs `vm dissect compare` to score the render against the reference and record
the gaps in vm.json (`reference_match`). Copy structure and devices, never the reference's footage, music or logos.

Tested: rf-03 dissected (6 graphic shots, 27 text cards, 14 word-by-word builds, a counter to 35,000, 60% cuts on words);
a voice-over built with `--recipe rf-03` passed all eight stages with captions in the reference's style; the compare
step reported its real gaps (shorter shots, denser cards, fewer cuts on words). `test_vm_dissect.py` checks cuts, a
white flash and a push-in on a synthetic video with known anatomy.

Next gates for dissection: per-shot visual description by the director model (objects, fonts, devices) stored with the
recipe; graphic rebuilds (vm_scenes) taking the recipe's beats and text techniques; closing compare gaps automatically
(re-cut on words when cuts-on-word is low).

### Next architectural gates

| Priority | Work | Acceptance test |
|---|---|---|
| 1 | Visual shot logging and editorial selection | Find the correct action among equal-energy clips and explain the choice with a source timecode. The current matcher uses director-supplied descriptions. |
| 2 | Round-trip editable animation properties | Change a keyframe, effect parameter or type layer inside Studio, render the edited native comp, and preserve unrelated human timeline edits. |
| 3 | Long productions and cloud collaboration | Proxy media, content-addressed scene caches, bounded render workers and versioned project transfer. Recover after a worker dies during a long export. |
| 4 | Full 3D sequence editing | Edit camera, lights, occlusion and character animation across shots in the timeline, with scene-specific validation. Current image-plane parallax, voxel worlds and authored comps cover narrower workflows. |
