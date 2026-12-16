# OpsGen workstation plan

The persistent plan for turning OpsGen into a professional workstation (timeline editing, compositing, motion graphics,
color, audio, agent control). Every agent session reads this first and updates it at the end. Status words:
**implemented** (code exists), **integrated** (reachable from the line, the UI or MCP), **tested** (an automated test or a
recorded demonstration passed), **incomplete** (missing or partial; the gap is named).

Hardware for every number here: Windows 11, 7.4 GB RAM (often under 1.5 GB free), CPU only (no CUDA GPU). Heavy models
(video segmentation, inpainting, 3D) are sized for this machine first and marked when a GPU would be needed.

## 1. Starting point (audited 2026-11-19)

| Capability | Status | Evidence / gap |
|---|---|---|
| Eight-stage line (hear, scout, plan, build, fx, sound, qa, deliver), checkpoints, lock, resume | tested | line-test, recipe-test 8/8; `test_vm_production.py` 4/4 |
| Scout: niche, local presets, web references (Firecrawl agent tools or CLI key), yt-dlp, style learning | tested | reel-mix-15: 5 of 7 references learned; one Pinterest pin unreadable by yt-dlp |
| Dissection (`vm dissect`): shots, camera (optical flow), cuts/dissolves/flashes, punches, RGB split, OCR text cards, word builds, counters, words, beats, hits, loudness, why.md, recipe, sheet | tested | rf-03; `test_vm_dissect.py` (known cuts, flash, push-in) |
| Recipe → film (`--recipe`, `dissect apply`, captions burner, `dissect compare`) | integrated, tested | recipe-test: first score 0.5 (gaps: internal source cuts, cuts off words, dense captions) |
| Gap repair: cut-free source windows, word snapping, caption rate, graphic-only recipe beats, correction loop (`vm correct`) | integrated, tested 2026-11-19 | recipe-test 0.5 → see section 4: the first 1.0 was **invalid** (a caption bug burned no captions; found in M4, fixed, regression test); graphic-only beats not yet exercised on a film |
| EffectCraft compositions (`vm comp author/render`) | tested (other session) | keyframed composition rendered; editing its parameters inside Studio is not round-tripped |
| Effects browser: 21,073 entries (timeline 9,124 / production 1,008 / references 10,941) | integrated | native timeline items apply with Studio undo; production items are sent to the crew; references are metadata only |
| Shared project model | partial | film.html (tracks, clips, trims, speed, volume, fades, CSS keyframes, overrides, compound clips) + Studio history/undo + `opsgen edit` (14 ops) + MCP `vm_edit`. **Missing:** masks, particle systems, color adjustments as editable parameters, audio automation lanes, locked properties, stable IDs for generated text components |
| Human/agent equivalence | partial (locks + merge integrated, tested 2026-11-19) | Studio UI and `opsgen edit` act on the same files; captions share one reword function; `prop` = Studio overrides; clip locks (`lock` op, `data-locked`) and locked tracks refused by `opsgen edit`; vm re-exports merged three ways with Studio's own `merge3` (`opsgen merge`), caption tracks kept, locked clips whole; agent undo/redo (`opsgen undo|redo`, `vm undo|redo`, MCP `vm_undo`) also restores the export record. **Missing:** Studio does not yet lock a clip when the person touches it (lock is explicit); caption files merge at file level (person's file wins whole), not by lines; Studio's own undo stack does not include agent writes (they are in its version history only when Studio is running); per-control MCP schema |
| Director's understanding: per-shot reading (measured + judged), story mapping, plan.md with timestamped decisions, emphasis | integrated, tested 2026-11-19 | `vm see` (YuNet faces → shot size/thirds; OCR boxes → zone, size, case, stroke weight, WCAG contrast, reading speed; palette, empty space, saliency, symmetry, device guess; long takes in ~3 s windows; director layer from one sheet look, validated JSON); `vm story` (roles hook/problem/proof/method/turn/payoff/cta, reference phrases mapped by job + place, number cards only for numbers, static watermark text ignored, cut vs reframe from the reference's cut style, hits at the same offset, emphasis words, accent colour); vm run plan stage writes storyboard/plan.md; captions light emphasis words in the accent (VTT + burn); MCP vm_see / vm_story; 6 tests. **Missing:** objects/fonts need the agent's look (no local vision model fits 1 GB RAM); the plan steers captions, not yet scene choice in vm_scenes/montage |
| Graphic explainer from a recipe (M5) | integrated, tested 2026-11-19 | `vm graphic`: director's plan → scene pages (title, counter, chart, object, swipe, payoff, words) from templates/openfilm/graphic/scene.html, paper grid clip, voice/music/hits clips; every word an element at its spoken time, colours as props from the reference palette, My character for hook/payoff art (image-bridge objects with --art bridge); counters for any number said; no mode three times running; frame 0 never empty; merged over the person's edits; render 11.5 s 1080x1920 in ~43 s at −14.1 LUFS; 2 tests |
| Object editing inside footage (M6, CPU) | implemented, tested 2026-11-19 | `vm object`: box once → OpenCV ViT tracker → GrabCut shape per frame (feathered) → recolour (hue/colour keeping shading) or remove (Telea inpaint on a padded crop); confidence = tracker score × shape steadiness × looks-the-same (HS histogram) × size; unsure frames left untouched and listed; original never written; ~1.1 s/frame at 720x1280. Real footage: top recoloured through motion and a mic occlusion, 14/73 frames left unresolved where the tracker briefly drifted. **Missing:** SAM 2 quality masks, temporal inpainting, re-detection after loss, a Studio control (CLI/MCP only) |
| Pro edit ops + colour tools (M7, part) | integrated, tested 2026-11-19 | `opsgen edit` slip / roll / slide (neighbours kept whole, locks respected) and grade (numbers in data-grade, drawn as CSS filter, reset); `vm scopes` (waveform, RGB parade, vectorscope, histogram + levels, clipping, cast, hints). **Missing (format work in Studio's player):** audio automation lanes, EQ, compressor, proxies, Bézier keyframe editor, HSL qualifiers, shot match |
| The person's character in Studio's Assets | integrated 2026-11-19 | `vm library build --only me` (also on every `vm openfilm setup`): 17 poses as stickers in "My character", In/Loop animation props |
| Caption files merged by lines | integrated, tested 2026-11-19 | `opsgen merge --file`: a re-generated caption track is merged into the person's edited one line by line (their lines stand), undoable |
| Captions / word builds / counters | integrated, tested 2026-11-19 | word builds are an OpsGen caption track (`cap-001`…, cqmin sizes, pop animation per word); numbers said become counter pages (`counter-01`, props as CSS custom properties); `opsgen edit` cue/prop = Studio's edits (shared `rewordCue`); re-export keeps person-edited files. **Missing:** titles/lower thirds as components; the burned `_fx.mp4` master still exists for scoring |
| Pro editing: trim, ripple, speed ramps, freeze, keyframes, multicam sync, nested (compound) clips | partial | in Studio or `opsgen edit`; **missing:** roll/slip/slide as named operations, proxies, Bézier easing editor |
| Color: LUTs (exact via `vm grade`), approximate looks in Studio | partial | **missing:** scopes, curves UI, selective (HSL) adjustments, shot matching, color management |
| Audio: loudness to −14 LUFS, ducking, denoise (`vm media denoise`), hooks/SFX | partial | **missing:** EQ, compressor, automation lanes in the timeline |
| Localized editing of footage (Miracle-like: select, segment, track, recolor, remove/replace, reconstruct) | **not started** | plan in section 3 |
| Benchmark set and measured baseline | integrated 2026-11-19 | `vm bench`: 10 references in 5 categories + production steps, time and peak memory (section 5); per-category rebuild scores still to add |

## 2. Milestones (in priority order)

Each milestone ends in working software, an example project, a test, and an update to this file.

**M1. Editable generated components (done 2026-11-19 for captions and counters).** Word builds, counters and titles become Studio pages with props
(text, timing, colors, position), not burned pixels. The line writes them as clips with stable IDs (`cap-0007`,
`counter-01`); render and Studio preview draw the same page.
*Accept:* rebuild recipe-test; in Studio drag a caption, change its wording, retime it; re-render; the MP4 shows the edit.

**M2. Property locks and AI-safe edits (done 2026-11-19 on the command line; Studio-side auto-lock open).** A clip or property the person touched is locked (`data-locked="text,box"`);
`opsgen edit` and every `vm` stage refuse to change locked values and say so; revision conflicts are reported, not merged
silently. *Accept:* drag + reword a caption, then "AI: change only the audio" re-runs sound; the caption edit survives,
undo/redo and save/reopen keep both.

**M3. Recipe repair and corrective QA (done for recipe-test 2026-11-19; graphic-only path untested).** Cut-free windows, word snapping, caption rate, graphic-only beats,
`vm correct` with rollback. *Accept:* recipe-test reaches ≥ 0.84 reference match or the remaining gaps are explained
with timestamps.

**M4. Director's understanding (built 2026-11-19: `vm see` + `vm story`; person review of the two plans pending).** Per-shot visual reading by the director model stored with the recipe (objects, fonts,
devices, composition, readability), narrative mapping of the reference's beats to the new script's meaning, and
creative decisions explained with timestamps. Engagement claims stay hypotheses. *Accept:* why.md + plan.md for a
talking head and a graphic explainer reviewed by a person.

**M5. Graphic-only production from a recipe (built 2026-11-19: `vm graphic`).** vm_scenes uses recipe beats (done), text techniques (M1 components) and
image-bridge art. *Accept:* the 11.5 s voice rebuilt as a graphic explainer in rf-03's structure, all layers editable.

**M6. Localized footage editing (CPU version built 2026-11-19: `vm object`; GPU-quality path still open).** See section 3. *Accept:* on real footage, select an object, recolor it and remove a
second object across motion and an occlusion; masks and results are reversible project elements; confidence shown;
original kept.

**M7. Pro depth (part built 2026-11-19: slip/roll/slide, grade, scopes).** Roll/slip/slide ops, proxies, scopes and curves, HSL qualifiers, shot match, EQ/compressor/automation,
Bézier keyframes. *Accept:* each op has a Studio control, an `opsgen edit` op and a test.

**M8. Benchmark and performance (first baseline 2026-11-19: `vm bench`).** Section 5. *Accept:* numbers recorded here; render speed and memory on this machine.

## 3. Localized editing (M6) design

Public behavior studied: Higgsfield Miracle selects a subject in footage and changes or removes it while keeping the
rest. Pipeline, each step a reversible project element under `assets/edits/<edit-id>/`:
1. **Select:** a click or box on a frame → SAM 2 (Apache-2.0) mask; manual add/subtract strokes.
2. **Propagate:** SAM 2 video predictor across the shot; per-frame confidence (mask IoU between neighbours) stored.
3. **Matte:** edge refinement with the BiRefNet cutout Studio already ships (local) or a matting model.
4. **Depth/occlusion:** Depth Anything (already used by vm_depth) to order layers; occluders keep their own masks.
5. **Edit:** recolor (masked grade in the composite), remove (inpaint with LaMa, Apache-2.0, frame by frame plus
   temporal blending; ProPainter is better but its license is non-commercial: personal use only, flagged), replace
   (generated plate through the image bridge, tracked to the mask).
6. **Keep:** original footage untouched; the edit is a clip on a track above it with its mask; reconstructed pixels are
   tagged as reconstructed in the clip's attributes; unresolved frames listed.
Hardware: SAM 2 tiny on CPU ≈ 1–2 s per frame at 512 px; a 5 s shot is minutes. Proxies at 512 px first, full
resolution only for the final.

## 4. Results log

| Date | Change | Measure |
|---|---|---|
| 2026-11-19 | recipe-test, first build with rf-03 | reference match 0.5 (ASL 1.92 vs 2.98; cards/10 s 19.9 vs 15.1; cuts on word 0.2 vs 0.6) |
| 2026-11-19 | cut-free windows, word snap 0.6, caption rate, picture measured without burned captions | 0.67; loop rounds stuck at 0.67 |
| 2026-11-19 | diagnosis: cuts on word were scored against a faulty re-transcription of the mixed render (6 words heard); 3 extra cuts inside reels (2.13, 4.87, 5.07 s) missed by ffmpeg `scene>0.12` | — |
| 2026-11-19 | `compare --words transcript/words.json` (the film's own words); montage soft cuts use the dissection detector (cuts + dissolves + flashes) | rebuild 0.83 (ASL 2.31 vs 2.98 ok; cuts on word 1.0 vs 0.6); only gap cards/10 s 20.8 vs 15.1 |
| 2026-11-19 | `vm correct` round 1 caption_rate 0.726 → 0.83 (19.9, rolled back); round 2 caption_rate 0.527 | **1.0, no gaps** (cards/10 s 18.2, within tolerance; 4 events in 1st second vs 1) |
| 2026-11-19 | M1: recipe-test captions as caption track + counter-01 ("25 reels"); edits by `opsgen edit`: cap-001 line 22%, "Most clips die", retimed 0.1→0.92; counter --to 30, unit CLIPS; `opsgen render` | MP4 frames at 0.7 s / 7.7 s / 8.6 s show every edit, word build intact; render 346 frames in 95 s (1 worker, 1080×1920); tests: 27 OpsGen (3 new) + Studio caption-edits, vm 4 + dissect |
| 2026-11-19 | M2: person edits (cap-001 moved/reworded/retimed, cap-003 "second!", counter-01 moved to 6.9 s, 30 CLIPS, locked); AI: `vm run recipe-test --from sound --set music_volume=0.6` | merge changed exactly one line (music volume 0.6); captions file byte-identical; counter kept whole (locked); `vm undo` restored the person's film.html byte for byte and the export record, `vm redo` the AI's; fresh-process `opsgen tl` + render: every edit in the MP4, loudness −16.5 → −17.5 LUFS (unmastered render); bug found and fixed: merge3 dropped clip-less caption tracks |
| 2026-11-19 | M4: `vm see` on rf-03 (6 shots, 7 s), rf-14 (9), rf-15 (26 s take read in 9 windows: 59% talking head + captions), rf-21 (before/after showcase: measured as split screen + face, named by the director's look); director layer applied for rf-03 and rf-15 from one sheet each; `vm story recipe-test` (rf-03, active) and `--ref rf-15` (talking-head treatment) | plan.md: 8 beats each with device, cut or reframe, framing, words-on-screen layout, camera, hit offset, emphasis and reason with reference timestamps; emphasis words lit in accent #e9a541 in captions (VTT + burn) |
| 2026-11-19 | **correction**: the earlier 1.0 was invalid: caption_rate 0.527 made 4-word steps for 3-word cards and the burner burned **no captions**; the density "match" was the reels' own text | fixed (cards grow to hold two steps; a burn with cards but no lines now fails), regression test; honest score **0.83**: cards/10 s 20.8 vs 15.1, of which the footage alone carries 17.3: `vm correct` now says so and stops instead of turning a knob that cannot work. Next lever: text-light source windows in the montage |
| 2026-11-19 | montage picks text-light source windows (`TextMap`: text detection per reel second, cached in storyboard/textmap.json; the 8 best candidates per beat re-ranked with the words they show, 3 in-points each; `--allow-text` turns it off); rebuild from build + `vm correct` | footage text 17.3 → 15.6 cards/10 s; score 0.67 after rebuild → **0.83** after one round (min_beat 2.09, caption_rate 0.791); remaining gap 19.9 vs 15.1 explained: only 10% of the 25 reels' sampled seconds are free of words (typography reels), so the footage alone fills the reference's text budget; closing it needs text-free b-roll in the pool. 2 tests |

## 5. Benchmark (to freeze)

Five categories, two references each, all with measured dissections kept in `<workbench>/dissections/bench-*`:
kinetic typography (rf-03, rf-06), talking head (rf-25, rf-17), product ad (to source), cinematic footage (rf-22, to
source), graphic explainer (rf-14, rf-07). For each: rebuild time, reference match, human review notes, render
speed (frames/s), peak memory.

### Baseline 2026-11-19 (`vm bench`; Windows 11, AMD 12 cores, 7.4 GB RAM, 1.0 GB free at start, CPU only)

| category | ref | video | dissect + see | peak memory | × real time | devices measured |
|---|---|---|---|---|---|---|
| kinetic typography | rf-03 | 17.9 s | 64.4 s | 718 MB | 3.6 | text card 55%, graphic scene 22% |
| kinetic typography | rf-06 | 9.9 s | 38.5 s | 765 MB | 3.9 | text card 100% |
| talking head | rf-15 | 26.3 s | 68.9 s | 700 MB | 2.6 | talking head + captions 59%, split screen 35% |
| talking head | rf-25 | 40.8 s | 125.4 s | 760 MB | 3.1 | talking head + captions 56%, text card 13% |
| graphic explainer | rf-14 | 19.1 s | 53.9 s | 870 MB | 2.8 | text card 65%, graphic scene 35% |
| graphic explainer | rf-07 | 19.3 s | 68.5 s | 877 MB | 3.6 | text card 50%, split screen 33% |
| showcase / product | rf-21 | 19.1 s | 49.5 s | 795 MB | 2.6 | split screen 67%, talking head + captions 33% |
| showcase / product | rf-10 | 15.0 s | 26.0 s | 452 MB | 1.7 | graphic scene 100% |
| motion design | rf-13 | 4.0 s | 27.3 s | 1078 MB | 6.8 | graphic scene 100% |
| motion design | rf-18 | 16.6 s | 56.6 s (first run 7130 s: machine asleep or swapping, re-timed) | 733 MB | 3.4 | graphic scene 56%, text card 44% |

| production step | time | peak memory |
|---|---|---|
| director's plan (vm story) | 0.4 s | 24 MB |
| graphic explainer build + render, 11.5 s 1080x1920 (vm graphic --render) | 47.7 s | 1197 MB |
| colour scopes (vm scopes) | 1.5 s | 134 MB |
| object recolour, 3 s at 720x1280 (vm object) | 28.7 s | 365 MB |
| montage rebuild from build stage (vm run --from build, recipe-test) | ~4 min | (not sampled) |
| reference match (recipe-test vs rf-03) | 0.83 | gap explained: footage text 15.6 vs 15.1 |

Reading: a reference is read at ~3× its length and under 1.1 GB, so it fits beside a running editor on this machine;
the heaviest step is the graphic render (1.2 GB): close OpsGen Desktop before rendering. Still to add: a rebuild per
category with its reference match, and a product-ad and a cinematic reference sourced for those categories.
