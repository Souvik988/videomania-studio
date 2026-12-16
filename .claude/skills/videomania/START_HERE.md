# START HERE: for a Claude that has not seen the earlier conversation

You are working with the Video Mania / Claude Editor system on this computer. Everything you need is on disk; read this
file, then do the job. Do not rebuild anything that exists.

## What exists (all local, already installed)
- Skill: `videomania` (this folder; also installed at `~/.claude/skills/videomania`). Read `SKILL.md` first, then
  `templates/openfilm/skill/SKILL.md` (the editor protocol: study, plan, build, check).
- Command layer: `python <this folder>/scripts/vm.py <command>` (also MCP tools `vm_*`). Use the OpenMontage venv python:
  `C:\Users\MSI\video-production-workbench\OpenMontage\.venv\Scripts\python.exe`. Commands you will use:
  `dissect` (take a reference reel apart), `see` (director's eyes), `story` (director's plan), `run --recipe` (build the
  film from the reference's structure on the person's voice/footage), `correct` (score against the reference and
  fix gaps), `graphic` (graphic explainer), `object`, `scopes`, `tl`/`edit`/`undo` (edit the timeline).
- Editor: OpsGen (build tree `~/video-production-workbench/opsgen`; source in this repo under `opsgen/`). Edits by the
  person in Studio are never overwritten: re-runs merge into them. Locked clips stay.
- Plan and status of every capability: `docs/claude-editor/WORKSTATION_PLAN.md`. Production notes: `PRODUCTION.md`.
- The person's own character: Studio Assets > "My character" (17 poses).

- Editing atlas engine: every atlas technique renders locally (`vm atlas make ID CLIP -o OUT`), the plan stage's atlas brain
  chooses effects/type/time/grade/structure per line and invents a signature effect per film; read
  `references/atlas-engine.md`. Agent: `.claude/agents/vm-atlas-director.md`.

## House rules (the person set these; follow them)
- Every film opens with a hook effect and a sound hit on frame 0. Never fade from black.
- Flow video generation: Omni Flash only (never Veo 3.1); the person picks 16:9 or 9:16; one approval per generation.
- Image assets: ChatGPT image bridge (`scripts/gpt_image_ref.sh`) first.
- Never claim to have heard audio: sound is measured (loudness, beats, words), not listened to.
- One render at a time; the machine has 7.4 GB RAM. Close OpsGen Desktop before heavy renders.
- The repo is PUBLIC: no video, song, voice or personal photos in it. The person's email must never appear in it.
- Reference videos are read where they are; keep only the numbers and notes. Commercial songs: private viewing only.
- Commit or push only when the person asks.
- Do not drive desktop apps by screen coordinates.

## The exact job: "make this kind of reel from my footage and audio"
Inputs the person gives: a reference reel (any video or URL), their footage (a folder of clips, or one clip), and an audio
(a voice-over, a song, or both). Do this, in order, and report numbers rather than adjectives:
1. Name the film: `vm new <film>`; put the audio at the film's input as `vo.wav` (vm run does this: see `vm run -h`).
2. Take the reference apart: `vm dissect "<reference>" --id ref`. Read `why.md`. Then `vm see ref --sheet`: look at the
   sheet image ONCE, answer the questions as JSON, store with `vm see ref --apply file.json`.
3. Build: `vm run <film> --voice <audio> --reels "<footage folder>" --recipe ref --format 9:16` (add `--music <song>` if a
   song is separate). It runs hear, scout, plan (writes `storyboard/plan.md`, the director's plan), build, fx, sound, qa,
   deliver. It resumes where it stopped.
4. Close gaps: `vm correct <film> --max 3`. It scores against the reference and patches only what a knob can change; it
   says plainly what it cannot fix (for example, source footage that carries too much text of its own).
5. Look at the result: `opsgen look` contact sheet, `vm scopes <film> <t>` for colour. Report the reference match.
6. Hand the person the editable timeline: the film opens in OpsGen Studio (`vm openfilm open <film>`); every caption,
   counter and effect is an editable layer. Deliverable: `projects/<film>/delivery/final.mp4`.

## If the reference is a fast footage montage (many cuts in the first seconds, then graphics)
The measured shape of that kind of reel: ~0.8 s average shot, a change every 0.5 s, 4+ events in the first second, cuts on
the beat (not on words), few caption cards. Build with the person's footage as the montage bank
(`--reels`), and let the recipe's beat grid drive the cuts; the sound hits come from the library (`assets/sfx-hook`).
