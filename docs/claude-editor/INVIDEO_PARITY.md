# invideo Editor vs OpsGen / Claude Editor: capability map (2026-11-22)

Source of truth for invideo: their public docs (docs.invideo.io: `reference/edit-operations.md`, `reference/mcp-tools.md`,
`reference/cli.md`, `llms.txt` with ~110 task guides), their product pages and the public `invideoio/cli` repo. Their
editor UI was inspected signed in on 2026-11-22: see `invideo-teardown/TEARDOWN.md` (pages, panels, 97 effects, what
OpsGen built from it). This map is about capabilities and workflow; we build
our own implementation and look, we do not copy their code, branding or assets.

Legend: **have** = works in OpsGen/vm today · **part** = exists but narrower · **gap** = missing.

## 1. Project model
| invideo | OpsGen / vm | status |
|---|---|---|
| Workspaces, projects, pages, threads, sequences | projects (Studio), films, vm projects | part (no workspaces/pages/threads) |
| Context entries + briefs (project knowledge the agents read) | brief/, director brain vault, atlas lessons | part (not in the editor UI) |
| Timeline history: checkpoints, restore, **branches**, tags, edit-from-here, declare final, propose for review | git history with named/auto/agent versions, restore (linear) | **gap: branches, tags, final, review** |
| Several agents + a person in one project, each with a name, live **agent cursor** (`point_at`), messages/inbox | one chat agent (desktop), agent-turn versions | **gap: multi-agent, cursor, messaging** |
| Multiplayer editing, live cursors, in-timeline comments | single user | gap |
| Export pages (playlist / canvas / doc), sharing public/private | — | gap |

## 2. Timeline operations (their `edit_timeline`, ~150 ops) vs `opsgen edit` / Studio
| group | invideo ops | OpsGen | status |
|---|---|---|---|
| placement | insert/place media, move, reorder, duplicate, link/unlink, position, zoom, rotation, anchor, opacity, blend, fit/fill, paste attributes, enable, rename, bin folders | add, move, dup, set (box/style), lock, Studio paste-attributes, media folders | part (no link groups, anchor, fit/fill op) |
| cutting | split, trim (ripple/roll modes), slip, roll, delete (gap/close), clear track, edit gap, edit time range, retime (ramp/freeze/reverse/sections/points) | split, trim, slip, roll, slide, delete ripple, ripple, ramp, freeze, vm reverse, atlas time ops | part (no time-range insert/remove across tracks, section retime) |
| tracks | add/delete/move/hide/lock, **adjustment clip** | track add/remove/lock/mute/hide | **gap: adjustment layers** |
| text + captions | text clips, styles, character ranges, caption slides (split/merge words, trim slides) | text templates, caption tracks + word edits, atlas text (32 families) | part |
| shapes | shape clips with paths, fills/strokes, path keyframes, trim paths, star/ellipse/rect | motion kit, HyperFrames pages | part (not an editor-native shape layer) |
| effects | per-clip effect stacks, track effects, track matte key, effect assets, ~25 built-ins | atlas_fx 134 GPU ops (live pages), CSS looks, masks | have (ours is larger) / part (no per-clip stack UI) |
| transitions | at cuts with in/out frames, edge transitions, custom transition assets | OpenFilm transitions library, gl-transitions 311, xfade | have |
| custom shaders | `add_custom_effect` / `add_custom_transition` (agent-written GLSL on a clip) | `vm atlas invent forge` + live WebGL pages | have |
| color | grades with params, curves, **grade masks**, LUTs, color profiles (log), working space | `opsgen edit grade`, vm grade (296 LUTs), atlas grade ops | part (no curves/masks/log profiles in-timeline) |
| audio | gain, mute, solo, pan, fades + curves, speed/pitch, crossfades, effect chains, **buses, sends, sidechain ducker**, main output | volume, fade, sound_mix (offline ducking, -14 LUFS), atlas sound ops | **gap: live buses/sends/ducker** |
| keyframes | lanes on any property / effect param, bezier easing, hold | `kf` (CSS keyframes) | part |
| markers + guides | markers (ranges, notes, colors), canvas guides | markers (Studio) | part (no guides) |
| nesting | nest timeline, nest clips, unnest, make unique | compound clips | have |
| timelines | create, duplicate, settings, work area | one film per project | part |

## 3. Reading and checking (agent-facing)
| invideo | ours | status |
|---|---|---|
| `get_timeline` (overview/window/inspect), `inspect_objects`, `timeline_catalog`, state tokens | `opsgen tl`, `vm tl` | part (no state token / catalog) |
| `check_timeline` (structural findings) | `opsgen look` warnings, fx_pass check | part |
| `capture` (rendered frames) | `opsgen look` contact sheet | have |

## 4. Media intelligence (`media` ops)
| invideo | ours | status |
|---|---|---|
| frames, waveform, loudness | vm media, ffmpeg | have |
| speech/music/silence map, onsets, tempo/beats/drops, key, sections | dissect, music_map (librosa), vm media beats | part (no key, no content map) |
| transcript with **speakers** | faster-whisper words | part (no diarization) |
| `describe` / `ask` (vision understanding of footage) | vm see (agent looks at sheets) | part |
| stems separation, voice clean | denoise (ffmpeg) | gap (stems) |
| upscale image/video | — | gap (needs models) |
| background removal video/image | **RVM (installed today)**, BiRefNet | have |
| trim, reverse, speed ramp, stitch, scene split | ffmpeg, atlas_edit, dissect | have |

## 5. Generation + libraries
| invideo | ours | status |
|---|---|---|
| 250+ models (Veo, Kling, Seedance, Nano Banana, ElevenLabs…) with credits, dry-run pricing | Google Flow (Omni Flash), ChatGPT image bridge, local TTS, OpsGen providers | part (model breadth needs paid APIs) |
| stock video/image/music, voices search | OpsGen library + `opsgen get` (with keys), Pocket | part |
| AI avatars, lip-sync, dubbing, voice clone | — | gap |

## 6. Agent Two behaviours (their AI editor) vs ours
| invideo | ours | status |
|---|---|---|
| logs every clip, finds moments by description (semantic footage search) | dissect/vm see per reference; no per-project footage index | **gap: footage memory + search** |
| one instruction applied to every shot (cut pauses, match look) | vm run stages, atlas brain | part |
| multicam sync | vm media sync | have |
| remove flubs / ums / retakes | cut_speech.py | have |
| B-roll insertion | vm media broll, montage | have |
| custom role agents (scriptwriter, editor, cinematographer, sound, music, colorist) | crew pages + vm-director/critic/teacher/atlas-director agents | have (not selectable in the UI) |

## 7. Where we are ahead
Atlas engine (2,925 techniques, 134 live GPU effects, inventor, director brain, taste learning), reference replication
(fingerprints + frame-level study), voxel/3D kit, HyperFrames motion graphics, local-first (no credits for edits or AI
cut-outs), OpsGen clean layout with left rail.

## Build order (proposed)
1. Branches + checkpoints + declare final on the git history (`vm branch`, Studio branch picker).
2. Agent cursor on the timeline (`vm point`), agent names, edit-by-agent highlight.
3. Footage memory: index every clip (transcript, frames, captions) and find moments by description.
4. Adjustment layers + per-clip effect stack UI (atlas ops on any clip, live).
5. Live audio buses + sidechain ducker in the timeline.
6. Grade curves/masks/log profiles; canvas guides; caption slide ops.
7. UI pass against invideo's editor: started 2026-11-22 (pages Edit/Audio/Color/Preview/Structure, Color page grade);
   next steps in `invideo-teardown/TEARDOWN.md` section 6.
