"""MCP server for Claude Editor: every `vm` command as a tool, over stdio (JSON-RPC 2.0, one message per line).

    python vm.py mcp            (or: python vm_mcp.py)
Register in a project with .mcp.json:
    {"mcpServers": {"vm": {"command": "<workbench venv python>", "args": ["<skill>/scripts/vm.py", "mcp"]}}}

Each tool runs `vm --json <command>` in a child process, so a crash in one command never kills the server, and
returns its JSON. Long renders can outlast a client's tool timeout: for those, run `vm render` in a terminal.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

S = Path(__file__).resolve().parent
PROTOCOL = "2025-06-18"

F = {"type": "string", "description": "film id (folder under OpenMontage/projects)"}
TOOLS = [
    ("vm_status", "Where a film stands: stages done, renders, gates, the next step.", {"film": F}, ["film"], lambda a: ["status", a["film"]]),
    ("vm_new", "Start a film from a voiceover file or a script (local TTS). Format: 16:9, reel (4:5 in 9:16) or 9:16.",
     {"film": F, "voice": {"type": "string"}, "script": {"type": "string"}, "format": {"type": "string", "enum": ["16:9", "reel", "9:16"]}, "recipe": {"type": "string"}},
     ["film"], lambda a: ["new", a["film"]] + (["--voice", a["voice"]] if a.get("voice") else []) + (["--script", a["script"]] if a.get("script") else [])
     + (["--format", a["format"]] if a.get("format") else []) + (["--recipe", a["recipe"]] if a.get("recipe") else [])),
    ("vm_hear", "Word times from the voiceover (faster-whisper, local).", {"film": F, "language": {"type": "string"}}, ["film"],
     lambda a: ["hear", a["film"], "--language", a.get("language", "en")]),
    ("vm_plan", "Director's brain: recall past films, constraint card, Pocket draws, preset suggestions.", {"film": F, "brief": {"type": "string"}}, ["film", "brief"],
     lambda a: ["plan", a["film"], "--brief", a["brief"]]),
    ("vm_research", "Reference brief: local Opus motion references + the web/Pinterest queries to run.", {"film": F, "topic": {"type": "string"}}, ["film", "topic"],
     lambda a: ["research", a["film"], "--topic", a["topic"]]),
    ("vm_assets", "Asset pass: list storyboard/assets.json, reuse the starter set, or generate missing pictures with the ChatGPT image bridge (3 at a time).",
     {"film": F, "action": {"type": "string", "enum": ["list", "reuse", "gen"]}}, ["film", "action"], lambda a: ["assets", a["action"], a["film"]]),
    ("vm_shots_from_recipe", "Copy a recipe's shot list into the film and write a retime sheet for the new words.", {"film": F, "recipe": {"type": "string"}}, ["film", "recipe"],
     lambda a: ["shots", a["film"], "--from-recipe", a["recipe"]]),
    ("vm_check", "Run every gate (brain: rhythm/novelty/asset-first/why; fx: hook/flash/density; hyperframes) and return the scorecard.",
     {"film": F, "fast": {"type": "boolean"}}, ["film"], lambda a: ["check", a["film"]] + (["--fast"] if a.get("fast") else [])),
    ("vm_look", "Snapshots at given seconds + a contact sheet (read the image files it returns).", {"film": F, "at": {"type": "string", "description": "e.g. 0.2,1,3.5"}}, ["film"],
     lambda a: ["look", a["film"], "--at", a.get("at", "0.2,1,3")]),
    ("vm_score", "Mix the sound: run audio/score.sh (songs cast by meaning) -> source/mix.wav with the measured spread.", {"film": F}, ["film"], lambda a: ["score", a["film"]]),
    ("vm_render", "Render the film (16:9) and/or the reel (4:5, padded later). Slow: minutes per 10 s.", {"film": F, "reel": {"type": "boolean"}, "reel_only": {"type": "boolean"}}, ["film"],
     lambda a: ["render", a["film"]] + (["--reel"] if a.get("reel") else []) + (["--reel-only"] if a.get("reel_only") else [])),
    ("vm_fx", "Editor effects + hook sound: plan (from the shot list), check (gates), apply (to the render and the reel).",
     {"film": F, "action": {"type": "string", "enum": ["plan", "check", "apply"]}, "hook": {"type": "string", "enum": ["warp", "glitch", "shock", "flashzoom"]}}, ["film", "action"],
     lambda a: ["fx", a["action"], a["film"], "--hook", a.get("hook", "warp")]),
    ("vm_grade", "Film-emulation colour grade with a LUT (vm_presets_search kind=grade).", {"input": {"type": "string"}, "lut": {"type": "string"}, "output": {"type": "string"}, "mix": {"type": "number"}},
     ["input", "lut", "output"], lambda a: ["grade", a["input"], "--lut", a["lut"], "-o", a["output"], "--mix", str(a.get("mix", 1.0))]),
    ("vm_deliver", "Copy the finished film(s), captions, shot list, score and fx cues to output/<film>/ with a measured report.", {"film": F}, ["film"], lambda a: ["deliver", a["film"]]),
    ("vm_presets_search", "Search EVERY preset by meaning and keywords: effects, hook sounds, 296 film LUTs, 238 GL transitions, 308 After-Effects-equivalent effects, WebGPU nodes, recipes, and the Pocket's 10,625 styles/moves/moments.",
     {"query": {"type": "string"}, "kind": {"type": "string", "description": "effect,sound,grade,transition,ae-effect,node,recipe (comma list)"}, "k": {"type": "integer"}}, ["query"],
     lambda a: ["presets", "search", a["query"], "-k", str(a.get("k", 12))] + (["--kind", a["kind"]] if a.get("kind") else [])),
    ("vm_preset_show", "One preset in full, with how to use it.", {"id": {"type": "string"}}, ["id"], lambda a: ["presets", "show", a["id"]]),
    ("vm_recipe", "Whole-film presets: list, show <id>, save <film> <id>, use <id> <film>.", {"action": {"type": "string", "enum": ["list", "show", "save", "use"]},
     "args": {"type": "array", "items": {"type": "string"}}, "title": {"type": "string"}, "about": {"type": "string"}}, ["action"],
     lambda a: ["recipe", a["action"], *a.get("args", [])] + (["--title", a["title"]] if a.get("title") else []) + (["--about", a["about"]] if a.get("about") else [])),
    ("vm_brain_ask", "Ask the director's memory (lessons, the user's own notes, past films, effects, doctrine) a question.", {"question": {"type": "string"}, "k": {"type": "integer"}}, ["question"],
     lambda a: ["brain", "ask", a["question"], "-k", str(a.get("k", 8))]),
    ("vm_brain_log", "After a film: log it in the ledger and the vault, with the user's verdict.", {"film": F, "verdict": {"type": "string"}, "good": {"type": "boolean"}, "bad": {"type": "boolean"}}, ["film"],
     lambda a: ["brain", "log", a["film"]] + (["--verdict", a["verdict"]] if a.get("verdict") else []) + (["--good"] if a.get("good") else []) + (["--bad"] if a.get("bad") else [])),
    ("vm_brain_sync", "Rebuild the director's vault and its index from the skill and the ledger.", {}, [], lambda a: ["brain", "sync"]),
    ("vm_openfilm", "The editable timeline in OpenFilm Studio: setup (image-bridge provider + skill), export <film> (every effect, chapter, voice, music entrance and hook sound its own clip), open <film> (prints Studio's address), render <film> (the hand-edited timeline at -14 LUFS), diff <film> (what the person changed), sync <film> (effects moved/trimmed/deleted in Studio are re-applied with their sounds).",
     {"action": {"type": "string", "enum": ["setup", "export", "open", "render", "diff", "studio", "sync"]}, "film": F}, ["action"],
     lambda a: ["openfilm", a["action"]] + ([a["film"]] if a.get("film") else [])),
    ("vm_studio", "EDITOR FIRST: open the film in OpsGen (the person watches); every later vm stage updates the timeline live.", {"film": F}, ["film"], lambda a: ["studio", a["film"]]),
    ("vm_tl", "The OpsGen timeline in a few lines (every clip id and time): cheap to read before editing.", {"film": F}, ["film"], lambda a: ["tl", a["film"]]),
    ("vm_edit", "Edit the OpsGen timeline with JSON operations (add move trim len set delete dup split ramp freeze kf fade ripple track cue prop lock slip roll slide grade), atomically. slip/roll/slide are the pro trims; grade sets exposure/contrast/saturation/temperature/hue as numbers. cue edits a caption (text keeps its word build, start/end, by, line/position); prop sets a component prop (a counter's --to); lock keeps a clip the person's. Locked clips and tracks are refused.", {"film": F, "ops": {"type": "string", "description": "JSON op or list of ops"}}, ["film", "ops"], lambda a: ["edit", a["film"], a["ops"]]),
    ("vm_undo", "Put back the last agent edit or merge on the OpsGen timeline (redo: true does it again). Studio keeps its own undo for the person.", {"film": F, "redo": {"type": "boolean"}}, ["film"], lambda a: ["redo" if a.get("redo") else "undo", a["film"]]),
    ("vm_media", "Footage edits that need new pixels or sound: reverse, stabilize, denoise, key (chroma -> alpha webm), reframe (auto 16:9 -> 9:16 following the subject), track (CSRT motion tracking -> keyframes to pin an overlay), beats (cut points of a song), broll (a picture/clip on a spoken word). args: the op's command-line arguments, e.g. [\"reframe\", \"in.mp4\", \"-o\", \"out.mp4\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["media", *a["args"]]),
    ("vm_montage", "A footage montage from a voice-over: scene-splits a folder of clips, cuts them to the words (pauses and long words first), matches motion energy to each beat, renders with a ducked music bed, then plans and applies the editor-effects pass (hook on frame 0, cut effects, hits, sounds). Output: renders/<film>.mp4 and _fx.mp4, storyboard/montage.json (opens in the editor as one editable clip per beat via vm_openfilm export).",
     {"film": F, "voice": {"type": "string"}, "reels": {"type": "string", "description": "folder of .mp4 clips"}, "words": {"type": "string", "description": "words.json from vm hear"}, "music": {"type": "string"}, "format": {"type": "string", "enum": ["9:16", "16:9"]}}, ["film", "voice", "reels"],
     lambda a: ["montage", a["film"], "--voice", a["voice"], "--reels", a["reels"]] + (["--words", a["words"]] if a.get("words") else []) + (["--music", a["music"]] if a.get("music") else []) + (["--format", a["format"]] if a.get("format") else [])),
    ("vm_correct", "Close the gaps between a recipe-built film and its reference: compare (vm dissect compare), map each gap to one tuning value (snap to words, minimum beat, caption rate, hook), rebuild from plan, compare again, keep the best attempt and roll back worse ones. Bounded rounds and time. args e.g. [\"my-film\"], [\"my-film\", \"--max\", \"2\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["correct", *a["args"]]),
    ("vm_dissect", "Take any video apart like code (a file or a url): every shot with its time, camera move (push-in, pan, roll, handheld), transition (cut, dissolve, flash), effect (punch-in, whip, RGB split), on-screen text cards (what, where, how big, word-by-word builds, counters), speech words, music tempo/beats, sound hits, loudness, and a postmortem of why it holds attention (hook, pattern interrupts, cut-on-word/beat, captions, loop). Writes dissection.json, why.md, sheet.jpg (LOOK at it) and recipe.json. Then [\"apply\", id, film] puts the recipe on a film; [\"note\", id, text] keeps your own observations. args e.g. [\"https://.../reel\"], [\"show\", \"rf-03\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["dissect", *a["args"]]),
    ("vm_see", "The director's eyes on a dissected reference. [id] measures every shot (faces -> shot size, subject on the thirds; words on screen -> zone, size, case, weight, WCAG contrast, reading speed; palette, empty space; a device guess) into reading.json and why.md. [id, \"--sheet\"] prints a compact numbered shot sheet path + one line per shot: LOOK at the sheet once and answer objects/device/type_style/composition/why as JSON, then [id, \"--apply\", file]. [id, \"--show\"] the table.",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["see", *a["args"]]),
    ("vm_story", "The director's plan for a film: each phrase of its voice gets a job (hook, problem, proof, method, turn, payoff, cta) and the reference beat doing the same job, with device, framing, words-on-screen layout, camera, sound hit and emphasis words, each with its reason and the reference timestamp. Writes storyboard/plan.md + director_plan.json (emphasis words then light in the accent colour in the captions). args: [film] or [film, \"--ref\", id]; [\"--roles\", text] tags a text.",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["story", *a["args"]]),
    ("vm_graphic", "A graphic explainer from the director's plan (vm story): every beat an editable OpsGen page (title box, counter, chart, object in a ring, swipe, payoff with the person's own character, kinetic words), a paper grid clip, voice, music and hits as clips; every word its own element, colours as props. args: [film] or [film, \"--render\"], [film, \"--art\", \"bridge\"] for image-bridge objects.",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["graphic", *a["args"]]),
    ("vm_scopes", "Colour scopes of one frame (waveform, RGB parade, vectorscope, histogram) as a PNG, and the numbers: black/white level, crushed and clipped share, average luma, saturation, colour cast, and what to fix. Read the numbers first; look at the PNG only when needed. args: [film_or_video, seconds].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["scopes", *a["args"]]),
    ("vm_object", "Edit an object inside footage (CPU): give the box around it at one time; it is tracked (OpenCV ViT), cut out each frame (GrabCut), then recoloured (--recolor #hex or hue:+deg) or removed (--remove, inpainted). Writes <workbench>/edits/<id>/edit.mp4 + mask.mp4 + edit.json with per-frame confidence; unsure frames are left untouched and listed as unresolved; the original is never written. args e.g. [video, \"--at\", \"9.5\", \"--box\", \"330,620,270,250\", \"--until\", \"12.5\", \"--recolor\", \"#2a7fff\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["object", *a["args"]]),
    ("vm_run", "THE PRODUCTION LINE. From a voice-over to a delivered, editable film in stages with checkpoints: hear (transcribe), scout (research the niche's best edits), plan (style brief), build (footage montage or directed scenes with supplied pictures, ChatGPT bridge artwork and optional EffectCraft comps), fx, sound, qa (hook, effects gate, loudness), deliver (into the editor). Stops with status wait when it needs you, and says how to resume (--from <stage>). args e.g. [\"my-film\", \"--voice\", \"vo.wav\", \"--reels\", \"clips/\"], [\"my-film\", \"--status\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["run", *a["args"]]),
    ("vm_atlas", "Editing Atlas: search every technique by name, aliases, purpose or controls; show an ID for its full recipe and local/host route. Study a URL or document with study SOURCE, recall QUERY, teach personal recipes, render native recipes, GL shaders and FFmpeg filters/transitions, or export After Effects JSX. Commands include coverage, guide, parts, teach FILE, lessons, apply ID INPUT -o OUTPUT, jsx ID -o FILE. Atlas engine: make ID CLIP -o OUT renders ANY entry locally; fx list|show|gallery|render (134 GPU operators + inventions); text families|render (32 kinetic type families); edit list|picture|sound (time remaps, sound treatments); invent breed|forge FILE.glsl|list (new effects); compile build|show ID; brain FILM [--creativity 0-1] [--take N] re-directs a film; rate FILM 1-5 NOTE teaches taste.",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["atlas", *a["args"]]),
    ("vm_comp", "Author an editable EffectCraft project from JSX or render a comp to a movie insert. args: [author, script.jsx, movie.ecproj] or [render, movie.ecproj, --comp, Main, -o, insert.mp4].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["comp", *a["args"]]),
    ("vm_scout", "RESEARCH BEFORE BUILDING. Reads the film's words for its niche, matches our presets, searches the web for the best-edited videos of that niche (Pinterest, Instagram reels, YouTube Shorts, TikTok), downloads each briefly, learns its style (numbers only, video deleted) and picks the style to build in -> brief/scout.md. args e.g. [\"my-film\"], [\"my-film\", \"--queries\"] (just the searches, to run with your own web tools), [\"my-film\", \"--results\", \"found.json\"].",
     {"args": {"type": "array", "items": {"type": "string"}}}, ["args"], lambda a: ["scout", *a["args"]]),
    ("vm_style", "Style presets learned from videos: learn <video...> (measures pace, motion events, energy, colour, sound and the hook; saves styles/<id>), list, show <id>, brief <id> <film> (the build brief with targets and steps), note <id> <text> (the director's words). When the timeline shows a clip with style=<id>, the person picked that preset: run brief, then build their voice-over in it (vm_montage with style).",
     {"args": {"type": "array", "items": {"type": "string"}, "description": "e.g. [\"brief\", \"rf-07\", \"my-film\"]"}}, ["args"], lambda a: ["style", *a["args"]]),
    ("vm_library", "Put Video Mania's motion styles (reference reels), 296 film looks and the hook sounds into the editor's own panels (Templates, Filters, Sounds). action: build | status.", {"action": {"type": "string", "enum": ["build", "status"]}}, ["action"], lambda a: ["library", a["action"]]),
    ("vm_world", "A layered 3D world for the voxel kit from the ChatGPT image bridge (a clean background plate + a transparent object sheet, 4-6 min, in parallel) -> sets/<name>.json; use it as `set: \"<name>\"` in a shot and move the camera 40-70 voxels.",
     {"film": F, "name": {"type": "string"}, "prompt": {"type": "string", "description": "the place"}, "objects": {"type": "string", "description": "comma-separated things in it"}}, ["film", "name", "prompt", "objects"],
     lambda a: ["world", a["film"], "--name", a["name"], "--prompt", a["prompt"], "--objects", a["objects"]]),
    ("vm_doctor", "What this machine has (tools, image bridge, 3D, disk).", {}, [], lambda a: ["doctor"]),
]
BY = {t[0]: t for t in TOOLS}


def call(name: str, args: dict) -> tuple[str, bool]:
    t = BY.get(name)
    if not t:
        return f"unknown tool {name}", True
    missing = [k for k in t[3] if k not in args]
    if missing:
        return f"missing arguments: {missing}", True
    cmd = [sys.executable, str(S / "vm.py"), "--json", *map(str, t[4](args))]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=7200)
    text = r.stdout.strip() or r.stderr.strip()
    if r.returncode != 0:
        return (text + "\n" + r.stderr.strip())[-6000:], True
    return text[-60000:], False


def reply(mid, result=None, error=None):
    msg = {"jsonrpc": "2.0", "id": mid}
    if error:
        msg["error"] = error
    else:
        msg["result"] = result
    sys.stdout.write(json.dumps(msg) + "\n")
    sys.stdout.flush()


def serve():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            m = json.loads(line)
        except json.JSONDecodeError:
            reply(None, error={"code": -32700, "message": "parse error"})
            continue
        method, mid = m.get("method"), m.get("id")
        if mid is None:          # a notification
            continue
        if method == "initialize":
            reply(mid, {"protocolVersion": m.get("params", {}).get("protocolVersion", PROTOCOL),
                        "capabilities": {"tools": {"listChanged": False}},
                        "serverInfo": {"name": "claude-editor-vm", "version": "1.0.0"},
                        "instructions": "Claude Editor (Video Mania). Start with vm_status or vm_new. Rules: references/editor-effects-and-hook-sound.md, house-rules.md. "
                                        "Asset-first: generate pictures before drawing in code. Every film gets vm_fx (hook on frame 0)."})
        elif method == "ping":
            reply(mid, {})
        elif method == "tools/list":
            reply(mid, {"tools": [{"name": n, "description": d, "inputSchema": {"type": "object", "properties": props, "required": req}}
                                  for n, d, props, req, _ in TOOLS]})
        elif method == "tools/call":
            p = m.get("params", {})
            try:
                text, err = call(p.get("name"), p.get("arguments") or {})
            except Exception as ex:
                text, err = f"{type(ex).__name__}: {ex}", True
            reply(mid, {"content": [{"type": "text", "text": text}], "isError": err})
        else:
            reply(mid, error={"code": -32601, "message": f"method not found: {method}"})


if __name__ == "__main__":
    serve()
