# OpsGen V2 — reference-to-video, Create home, audit and readiness (2026-11-22)

Status in one line: **the core journey works end to end on this machine and is verified with real renders**
(prompt + voiceover + footage + reference → analysis → blueprint → editable timeline → rendered preview → QA →
editor). OpsGen is **not production-ready** yet: see §7 for what blocks that.

## 1. Architecture found (and reused)
| layer | what exists | used by V2 |
|---|---|---|
| Studio server (`packages/openfilm/studio/server`, Node, no framework) | projects, file upload (`PUT projects/<id>/files`), film.html edits, history (git per project), markers, library, renders (`opsgen render`, Chromium), launch key auth (`?key=`/`x-studio-key`) | all new routes sit inside it, same auth |
| Studio UI (React/Vite/Tailwind) | ProjectView (viewer, timeline, inspector), pages added earlier (Project/Edit/Audio/Color/Preview/Structure), Opscode theme + pixel motion | Create home, job panel |
| film.html | the canonical, editable project (tracks = sections, clips with `at`, `#t=`, style, speed, volume, captions `<track>`) | the blueprint is written as it: one source of truth for Agent and Editor |
| Video Mania skill (`.claude/skills/videomania`, Python venv) | `vm dissect` (cuts, dissolves, flashes, optical-flow camera, RapidOCR text, faster-whisper, librosa beats, palette → `recipe.json`), atlas engine, fx_pass, crew agents | reference analysis; new `vm_words.py` (word times) |
| Desktop (Electron) | Studio in a shell + Claude Code chat over ACP, `opsgen`/`vm` CLIs, vm MCP | unchanged; the agent reads `.film/CONTEXT.md`, `blueprint/blueprint.json`, `blueprint/VIDEO.md` |

## 2. What V2 adds
- **Create home** (`components/CreateHome.tsx`) — first screen: prompt composer (multiline, Ctrl+Enter, drop zone),
  **Agent / Editor switch**, attachments with type icon, size, role (voiceover / music / footage / reference / script),
  upload progress and per-file errors; **reference link** field; **reference gallery** of real local films
  (`~/.opsgen/pipeline.json → referenceDirs`, here `video editor/output`, 36 films) with lazy posters, hover playback,
  duration, style tags, tag filters, click-to-select and drag-into-composer; Continue (recent projects).
  `?home=projects` keeps the old Projects window.
- **Production jobs** (`studio/server/create.mjs`): `POST projects/<id>/create`, `GET jobs/<id>`, `GET projects/<id>/jobs`,
  cancel, retry. Real stages, each done only when its output is on disk: Validating → Analysing reference →
  Transcribing → Planning scenes → Building timeline → Rendering preview → QA → Ready. One job at a time; state saved in
  `.film/jobs/` (a restart shows *interrupted* + retry); children run without a shell; errors scrubbed of keys.
- **Blueprint engine** (`studio/server/blueprint.mjs`, pure): recipe + words + assets → scenes (reference beats scaled
  to the narration, each cut snapped to the nearest pause between words), camera moves → CSS keyframes, transitions,
  flash/punch cues, captions (VTT timed word by word), title cards when no footage, clips chosen to be long enough
  (else slowed, recorded as a limitation), provenance (reference times, confidence) and `limitations`.
  Written as `film.html`, `captions/narration.vtt`, `blueprint/blueprint.json`, `blueprint/VIDEO.md`, plus the
  reference's `recipe/dissection/why/sheet` copied into `blueprint/`.
- **Job panel** (`components/JobPanel.tsx`) over the editor: live stages with pixel loaders, details and times,
  cancel/retry, the rendered preview with its QA line; the timeline underneath *is* the generated film.
- **Security**: project paths confined (`..` refused, tested), reference links https + public host only (SSRF test:
  localhost, private ranges, link-local/metadata, IPv6 loopback, credentials, decimal IPs refused), keys scrubbed from
  job errors (tested), reference files served only from configured folders by id.

## 3. REA Video decision
Audited (github.com/JuneYaooo/rea-video, Apache-2.0): shot split by HSV histogram + pixel difference with adaptive
threshold, optical-flow camera (LK + RANSAC similarity), RapidOCR, SenseVoice ASR + pyannote speakers, HPSS/BPM/key,
UVR/BandIt stem separation (models downloaded on first use), optional Gemini/Doubao VLM; output = a VIDEO.md package.
**Decision: adopt its output format, do not install the engine now.** `vm dissect` already measures cuts, camera,
OCR text, words, beats and palette with the same families of methods, so installing it would duplicate the pipeline
and pull ~GB of models and a pip install from GitHub (needs the person's OK). OpsGen now writes `blueprint/VIDEO.md` in
REA Video's shape (front-matter card, verdict, what it's about, story line, remake summary, assets to obtain,
uncertain points, map) so agents that read REA packages read ours. Worth adding from it later: live-action vs
AI/3D/screen-capture shot classification, stem separation, speaker split.

## 4. The user journey now
Open OpsGen → Create home → type the idea, attach voiceover + footage (+ script), click or drag a reference (or paste
a link) → **Create** → the project opens on the editor with the job panel → stages run → preview plays in the panel →
edit in the timeline (or Project → Context/Briefs, or the desktop chat agent, which reads the blueprint) → Export
(MP4 / audio / still / subtitles / FCPXML / FCP7 XML / OTIO). Editor mode does the same without a job.

## 5. Test evidence
| test | command / method | result |
|---|---|---|
| Unit + integration (UI libs, components, context, blueprint, markers) | `node --test studio/ui/src/lib/*.test.ts studio/ui/src/components/*.test.ts studio/server/{context,blueprint,markers}*.test.mjs` | **734 pass, 0 fail** |
| Blueprint film parses as an OpsGen film | `blueprint.test.mjs` runs `agent-edit timeline()` on the written film.html | pass |
| Type check | `tsc -p studio/ui` | clean (one old BrandLogo warning) |
| **E2E via API (Scenario B)** | `docs/claude-editor/opsgen-v2/e2e_create.mjs` against a Studio on :4767 — reference `clip10_fx_reel_9x16.mp4`, voiceover `first-second/voice.wav`, 5 Kasol clips | run 1: **failed at render** (`girl.mp4` 2 s shorter than a 3.85 s scene) → fixed (clip choice + slow-down limitation, test added); run 2: **done in 76 s**, 1080×1920, 8.5 s, audio, QA clean; frames inspected (`shots/opsgen-v2-e2e-render-frames.jpg`): footage, push-ins, word-by-word captions, a flash |
| Security in E2E | same script posts `voice: ../../etc/passwd` | 400 "not inside the project" |
| **E2E via the UI (Scenario B-lite)** | browser: drop reference on composer, drop 2 clips, prompt, Create | project opened, job ran, render 98 s, **1080×1920 · 10.2 s · QA clean**, preview playable, film editable in the timeline (`shots/opsgen-v2-*.jpg`) |
| Failure surfacing | run 1 above | failed stage shown red with the cause; key-bearing URL in the error found and scrubbed (regression test) |

## 6. InVideo comparison (verified observations from `invideo-teardown/`, 2026-11-22)
| area | invideo (seen) | OpsGen now | gap / status |
|---|---|---|---|
| First screen | prompt + Agent/Editor + chips + Store/Models/Projects/Workflows | prompt + Agent/Editor + attachments + reference gallery + Continue | met; no model picker (OpsGen uses local tools + Claude) |
| Attachments | Attach (+) | typed chips, roles, progress, errors, drop | met |
| Voiceover workflow | via agent (not exercised: 0 credits) | uploaded voice = authority, word-timed captions, cuts on pauses | OpsGen verified; invideo unverified |
| Reference video → style | not offered as such (Workflows "Reference to Campaign" seen, not run) | measured recipe → blueprint → film | OpsGen ahead (verified) |
| Generation progress | job states seen only as "Active / No agent is working" | real stage list, times, cancel/retry, preview, QA | met |
| Conversational editing | Agent Two in the editor (not exercised) | desktop chat agent (Claude Code) on the same film; **no chat in the browser** | **gap (P1)** |
| Timeline / manual editing | full NLE (canvas) | full NLE (Studio) + pages + bins + mixer + color | met |
| Project knowledge | Context, Briefs, Agents | Context, Briefs, CONTEXT.md, blueprint | met (agents-as-members not built) |
| Branches / checkpoints | branches, tags, checkpoints, sync seq | checkpoints, tags, branch-to-project | partial (no in-project branches) |
| Export | MP4, audio, still, editable (Premiere/FCP/Resolve), subtitles | same set | met |
| Templates / Store | 51 packs | library as packs | met (local library) |
| Generative models | ~250 (paid) | Google Flow / image bridge via vm, no in-app model picker | gap (needs paid APIs) |

## 7. Production-readiness
| subsystem | status |
|---|---|
| Create home (composer, attachments, references, mode switch) | **implemented, verified in browser** (desktop width) |
| Reference ingestion: local file / gallery | **verified ready** |
| Reference ingestion: link | implemented (https + public host); **not verified** with a real site (yt-dlp download, rights) |
| Analysis (vm dissect) + cache | **verified** (cached by file path/size/time) |
| Transcription (faster-whisper small, local) | **verified** |
| Blueprint → film.html | **verified** (parser + render) |
| Render + QA | **verified** (two real renders, ffprobe + blackdetect) |
| Job reliability (cancel, retry, interrupted) | implemented; **cancel/interrupted not exercised end to end** |
| Agent/Editor same state | by construction (one film.html); switching modes inside a project = pages; **browser chat agent missing** |
| Electron | **not re-verified this pass** (Studio is the same build) |
| Auth / multi-tenant | single-user local Studio with launch key; **no accounts, no tenant isolation** — fine locally, a blocker for a hosted product |
| Generated narration (TTS) in the flow | **not built** in Create (vm has Kokoro TTS) |
| Performance / 60 FPS, memory, hundreds-of-edits and token benchmarks | **not measured** |
| Mobile layout of Create | not checked |

**Blockers to calling it production-ready:** browser chat agent for conversational revisions; link ingestion
verification; cancel/interrupt E2E; Electron pass; TTS in the flow; benchmarks; the running Studio (:4747) still
needs a restart to serve `/context`, `/references`, `/jobs`, `/create`.

## 8. Next, in order
1. Chat panel in the browser (Agent mode) driving `opsgen edit` ops on the same film, revisions as history steps.
2. TTS narration option in Create (vm Kokoro), voice preview.
3. Link ingestion test on a permitted public video; cancel/retry/interrupt E2E tests.
4. Electron smoke test; token and edit-accuracy benchmarks for agent ops.
5. From REA Video: shot-type classification and stems (with the person's OK to install).

## 9. Agent mode: chat, Octo, starfall (2026-11-22, later)
- **Analysis:** the desktop app's chat is an ACP client (`apps/desktop/src/agents.mjs`) running the person's Claude Code
  through Anthropic's official adapter; the browser had no chat and Studio's server does not carry those packages.
- **Browser chat** (`studio/server/chat.mjs` + `components/AgentChat.tsx`): the person's own `claude` (native binary,
  unmodified, its own sign-in) run headless in the project folder with stream-json; tools limited to `opsgen` (via a
  PATH shim) and reading files, everything else denied (`--permission-mode dontAsk`); edits go through `opsgen edit`
  ops (each a history step, locked clips kept); the session resumes (`--resume`), the conversation is kept in
  `.film/chat.json`; replies stream, tool steps show as chips, stop works; errors explained (sign-in → `claude auth
  login`), keys scrubbed, this session's own `CLAUDE_CODE_*` variables stripped.
- **Agent | Editor toggle** in the title bar (kept per viewer): Agent shows the chat column over the viewer and the
  living background; Editor hides both.
- **Octo** (`lib/octo.ts` + `components/Mascot.tsx`): reddish-black pixel octopus drawn from a body mask in code, six
  moods tied to the agent (idle, think, cut, drag, celebrate, error); sheet: `mascot/octo-poses.png`.
- **Starfall** (`components/Starfall.tsx`): slanted ember pixel stars with trails, drifting film frames, a playhead that
  sweeps and throws cut sparks; faster and hotter while the agent works; on the Create home and in Agent mode.
- **Blocked:** the Codex image bridge (your Codex config's model is refused for a ChatGPT sign-in; every Codex model
  probed was refused) and ChatGPT in the pane is signed out, so no generated reference image; Octo was drawn to the
  brief in code instead. The standalone Claude Code CLI is **not signed in** on this computer (`claude auth status`:
  loggedIn false): the chat streams and shows that, and works after `claude auth login` once. A real chat edit is
  therefore **not yet verified**.
- Tests: 739 pass (chat chips/system prompt/sign-in message, Octo poses differ and animate).

## 10. Chat verified, two modes, Octo after the ChatGPT reference (2026-11-23)
- **Sign-in:** `claude auth login` started in the person's terminal; they approved it in the browser: *Login successful*.
- **Real chat edit verified** (test project `create-e2e-mws2505m`): "make the first scene fade in from black over 0.4 s".
  Octo found that the film could not be saved at all (flash cues overlapping on their track: a bug in the blueprint
  generator) and asked before changing more than asked; after "yes", it fixed all six overlaps and added the fade in
  one batch. Checked in film.html (`opsgen tl`): every flash ends where the next starts, `scene-1 … f0.4/0`.
- **Fixed from that run:** the blueprint no longer writes overlapping flash cues (regression test); `opsgen edit` now
  lists every overlap with its size in one error so an agent fixes them in one edit (test); Octo's instructions carry
  the op cheat sheet (ids, fields, batching), so it stops exploring `--help` and skills; text after a tool step starts
  a new paragraph. Octo's claim that `len` "had a bug" is not borne out: a batched `len` works (checked on a copy).
- **Agent mode** is chat-first for people who do not edit: the timeline, inspector, layers and library fold away (the
  editor's own layout is kept and comes back on Editor), a scene strip under the film (frame, number, length, "Ask
  about this scene" fills the chat). **Editor mode** keeps the full editor with a floating **Ask Octo** button opening
  the same chat as a side panel. A finished job folds to one line.
- **Octo** redrawn after a ChatGPT character sheet (`mascot/octo-chatgpt-reference.png`): glossy red head, black outline,
  big eyes, eight curling tentacles with peach suckers, and the personality from `mascot/PERSONALITY.md` (half-lidded
  side-eye, raised brow and lopsided smirk now and then, sly squint thinking, smug grin done, flat unimpressed stare on
  error). Sheet: `mascot/octo-poses.png`.
- Tests: 755 pass.
