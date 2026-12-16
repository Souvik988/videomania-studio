"""The production line: one command from a voice-over (or a script) to a delivered, editable film, in stages a crew owns.

    vm run <film> --voice <file> [--reels <dir>] [--brief "..."] [--format 9:16] [--scout-results found.json]
    vm run <film> --from build          resume from a stage (finished stages are kept: checkpoints in vm.json)
    vm run <film> --status              the stages and who owns them

Stages (owner):  hear (Director) -> scout (Director) -> plan (Director) -> build (Editor) -> fx (Colorist)
                 -> sound (Sound) -> qa (QA Critic) -> deliver (Editor)
Every stage start/end/failure is one line in <film>/events.jsonl ({"kind": "stage", ...}); the editor's crew stage reads
them, so what the person sees is the production's real state. A stage that needs the agent (web search without a
Firecrawl key, a graphics film to direct) stops with status "wait" and says exactly what to do; `--from` resumes.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import time
import math
import os
import shutil
from contextlib import contextmanager
import subprocess
import sys
import uuid
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

STAGES = [("hear", "director"), ("scout", "director"), ("plan", "director"), ("build", "editor"), ("fx", "colorist"),
          ("sound", "sound"), ("qa", "qa"), ("deliver", "editor")]


class Wait(Exception):
    """the stage needs the agent or the person: the message says what"""


def now() -> str:
    return dt.datetime.now().isoformat(timespec="seconds")


def proj(film: str, *, create=True) -> Path:
    if not film or Path(film).name != film or film in (".", ".."):
        raise SystemExit("Use a film name, not a path")
    p = vm_env.workbench() / "OpenMontage" / "projects" / film
    if create:
        p.mkdir(parents=True, exist_ok=True)
    return p


def state(p: Path) -> dict:
    f = p / "vm.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}


def save(p: Path, st: dict) -> None:
    tmp = p / ".vm-run.tmp"
    tmp.write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")
    for attempt in range(8):                                  # Windows: an antivirus or indexer may hold vm.json a moment
        try:
            tmp.replace(p / "vm.json")
            break
        except PermissionError:
            if attempt == 7:
                raise
            time.sleep(0.25 * (attempt + 1))
    if st.get("studio_dir"):
        folder = Path(st["studio_dir"]) / ".film/production"
        folder.mkdir(parents=True, exist_ok=True)
        inputs = st.get("run_inputs", {})
        snapshot = {"film": p.name, "line": st.get("line", {}), "footage": bool(inputs.get("reels") or inputs.get("clip"))}
        for key, rel in (("scout", "storyboard/scout.json"), ("scenes", "storyboard/scenes.json")):
            if (p / rel).exists():
                snapshot[key] = vm_env.read_json(p / rel)
        temp = folder / "snapshot.tmp"
        vm_env.write_json(temp, snapshot)
        temp.replace(folder / "snapshot.json")


@contextmanager
def run_lock(p):
    # The OS releases this advisory lock if a worker exits during a stage.
    with (p / ".vm-run.lock").open("a+b") as handle:
        handle.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise SystemExit("Another production run is active for this film") from exc
        yield


def event(p: Path, run: str, stage: str, role: str, status: str, detail: str = "") -> None:
    with (p / "events.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps({"ts": now(), "kind": "stage", "run": run, "stage": stage, "role": role, "status": status, "detail": detail[:300]}, ensure_ascii=False) + "\n")


def py(*args, timeout=3600) -> subprocess.CompletedProcess:
    return subprocess.run([str(vm_env.venv_python()), str(S / "vm.py"), *map(str, args)], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)


def ok(r: subprocess.CompletedProcess, what: str) -> str:
    if r.returncode:
        raise RuntimeError(f"{what}: {(r.stderr or r.stdout)[-400:]}")
    return r.stdout


# ------------------------------------------------------------------------------------------------ stages
def st_hear(p, a, st):
    voice = Path(a.voice) if a.voice else (p / st.get("voice", "input/vo.wav"))
    if a.music and not (a.voice or a.clip) and (st.get("music_only") or not st.get("voice")):
        music = Path(a.music)
        duration = float(vm_env.ffprobe(music)["format"]["duration"])
        guide = p / "input/atlas-timing.wav"
        guide.parent.mkdir(parents=True, exist_ok=True)
        vm_env.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                    "-t", str(duration), "-c:a", "pcm_s16le", str(guide)])
        st.update(voice=guide.relative_to(p).as_posix(), music_only=True)
        vm_env.write_json(p / "transcript/words.json", {"words":[]})
        vm_env.write_json(p / "transcript/phrases.json", [])
        vm_env.write_json(p / "transcript/transcript.json", {"segments":[]})
        return "Music is the timing master"
    st.pop("music_only", None)
    if a.clip and not a.voice:
        source = Path(a.clip)
        probe = vm_env.ffprobe(source)
        if not any(stream["codec_type"] == "video" for stream in probe["streams"]):
            raise ValueError("The source clip has no video stream")
        folder = p / "input"
        folder.mkdir(exist_ok=True)
        voice = folder / (vm_env.sha256(source)[:16] + "-audio.wav")
        if not any(stream["codec_type"] == "audio" for stream in probe["streams"]):
            if not a.brief:
                raise Wait("This clip has no dialogue. Add --brief with the intended edit, or supply --voice.")
            vm_env.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
                        "-t", str(probe["format"]["duration"]), str(voice)])
            st["voice"] = str(voice.relative_to(p))
            vm_env.write_json(p / "transcript/words.json", {"words": []})
            vm_env.write_json(p / "transcript/phrases.json", [])
            vm_env.write_json(p / "transcript/transcript.json", {"segments": []})
            return "Silent footage; direction comes from the edit brief"
        if not voice.exists():
            vm_env.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(source), "-vn", "-ar", "48000", str(voice)])

    if (p / "transcript/words.json").is_file() and (not (a.voice or a.clip) or (
            voice.is_file() and (p / st.get("voice", "input/vo.wav")).is_file()
            and vm_env.sha256(voice) == vm_env.sha256(p / st.get("voice", "input/vo.wav")))):
        st.setdefault("voice", "input/vo.wav")
        return "transcript already there"
    if not voice.is_file():
        raise Wait("no voice-over: pass --voice <file> (or add one with + in the editor)")
    dst = p / "input" / voice.name
    dst.parent.mkdir(parents=True, exist_ok=True)
    if voice.resolve() != dst.resolve():
        if dst.exists() and vm_env.sha256(dst) != vm_env.sha256(voice):
            dst = dst.with_name(vm_env.sha256(voice)[:12] + "-" + dst.name)
        shutil.copy2(voice, dst)
    r = subprocess.run([str(vm_env.venv_python()), str(S / "ingest.py"), "--project", p.name, "--audio", str(dst)], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1800)
    ok(r, "transcribe")
    st["voice"] = str(dst.relative_to(p))
    return f"transcribed {dst.name}"


def st_scout(p, a, st):
    if getattr(a, "recipe", None):                          # the person named the video to build like
        src = a.recipe
        import vm_dissect
        if (vm_dissect.root() / src / "recipe.json").exists():
            st["recipe_from"] = src
        else:
            sid = "rx-" + p.name[:24]
            ok(py("dissect", src, "--id", sid, timeout=1800), "dissect the reference")
            st["recipe_from"] = sid
        return f"reference dissected: {st['recipe_from']} (vm dissect show {st['recipe_from']})"
    if getattr(a, "local_research", False):
        import vm_scout
        topic = vm_scout.niche(vm_scout.words_of(p, a.brief))
        local = vm_scout.local_matches(" ".join(topic + [a.brief or ""]))
        choice = vm_scout.pick([], local)
        st["scouted_style"] = st["style"] = choice["style"]
        st.pop("recipe_from", None)
        vm_env.write_json(p / "storyboard/scout.json", {"source":"local", "niche":topic, "pick":choice, "local":local})
        return "Researched the local preset and GitHub libraries"
    args = ["scout", p.name] + (["--brief", a.brief] if a.brief else []) + (["--results", a.scout_results] if a.scout_results else [])
    out = ok(py(*args, timeout=3600), "scout")
    rep = json.loads(out)
    if "pick" not in rep:
        qs = f"vm scout {p.name} --queries"
        raise Wait(f"web search needs the agent's tools (no Firecrawl key here). Run: {qs} -> save [{{url,title}}] -> vm run {p.name} --from scout --scout-results <file>")
    st["scouted_style"] = st["style"] = rep["pick"]["style"]
    note = ""
    if rep["pick"]["style"] and not st.get("recipe_from"):  # dissect the selected reference when one exists
        try:
            import vm_style
            src = vm_style.get(rep["pick"]["style"]).get("source_url")
            if src:
                ok(py("dissect", src, "--id", rep["pick"]["style"], timeout=1800), "dissect the pick")
                st["recipe_from"] = rep["pick"]["style"]
                note = f"; dissected {rep['pick']['style']}"
        except Exception as e:                              # noqa: BLE001 - the style still guides the build
            note = f"; dissection skipped ({str(e)[:80]})"
    return f"{len(rep.get('learned', []))} references learned; pick {rep['pick']['style']} ({rep['pick']['why']}){note}"


def st_plan(p, a, st):
    sid = a.style or st.get("scouted_style") or st.get("style")
    st["style"] = sid
    out = ok(py("style", "brief", sid, p.name), "style brief") if sid else "Director selects the treatment from the brief."
    (p / "brief").mkdir(exist_ok=True)
    (p / "brief" / "plan.md").write_text(f"# Plan for {p.name}\n\nStyle: {sid}\n\n```\n{out}\n```\n", encoding="utf-8")
    if st.get("recipe_from"):                               # the dissected reference's beats, effects and caption style, on this voice
        ok(py("dissect", "apply", st["recipe_from"], p.name), "apply the recipe")
        with (p / "brief" / "plan.md").open("a", encoding="utf-8") as f:
            f.write(f"\nRecipe: {st['recipe_from']} (beats, effects, caption style). Postmortem: vm dissect show {st['recipe_from']}\n")
        try:                                                 # the director's plan: the reference's beats on this script's meaning
            story = ok(py("story", p.name, "--ref", st["recipe_from"]), "director's plan")
            with (p / "brief" / "plan.md").open("a", encoding="utf-8") as f:
                f.write(f"\nDirector's plan (every decision with the reference timestamp): storyboard/plan.md\n{story}\n")
        except RuntimeError as e:                            # the line goes on without it, and says so
            st.setdefault("warnings", []).append(f"director's plan: {str(e)[-200:]}")
    import vm_atlas_director as director
    treatment = director.create(p, a, st)
    if not a.reels and not a.clip:
        import vm_scenes
        vm_scenes.plan(p, a, st, treatment)
    return f"brief/plan.md from {sid or 'the brief'}"


def st_build(p, a, st):
    import vm_atlas_director as director
    if not (p / director.PLAN).exists():  # Projects planned before the atlas upgrade.
        return build_picture(p, a, st)
    plan = vm_env.read_json(p / director.PLAN)
    build_args = argparse.Namespace(**vars(a))
    build_args.music = director.score(p, plan)
    vm_env.write_json(p / "storyboard/atlas_cuts.json", director.cut_grid(plan))
    result = build_picture(p, build_args, st)
    st["atlas_music_active"] = bool(build_args.music)
    if st.get("recipe_from") and (a.clip or not a.reels):
        ok(py("dissect", "apply", st["recipe_from"], p.name), "restore directed reference cues")
    from vm_atlas_inserts import materialize
    materialize(p, plan)
    director.install_cues(p, plan, bool(st.get("recipe_from")))
    return result + "; atlas direction applied"


def build_picture(p, a, st):
    if a.clip:
        import vm_scenes
        return vm_scenes.cut_source(p, a, st)
    reels = a.reels
    if not reels:
        import vm_scenes
        return vm_scenes.build(p, a, st)
    st["reels"] = reels
    voice = p / st.get("voice", "input/vo.wav")
    args = ["montage", p.name, "--voice", voice, "--reels", reels, "--words", p / "transcript" / "words.json", "--format", a.format, "--no-fx"]
    if st.get("style"):
        args += ["--style", st["style"]]
    if a.music:
        args += ["--music", a.music]
    if st.get("recipe_from") and (p / "storyboard" / "recipe_beats.json").exists():
        args += ["--beats", p / "storyboard" / "recipe_beats.json"]
    elif (p / "storyboard/atlas_cuts.json").exists() and not st.get("style"):
        args += ["--beats", p / "storyboard/atlas_cuts.json"]
    ok(py(*args), "montage")
    if st.get("recipe_from"):                               # the montage writes its own effects plan: the recipe's wins
        ok(py("dissect", "apply", st["recipe_from"], p.name), "re-apply the recipe effects")
    st.update({k: v for k, v in state(p).items() if k in ("duration", "format", "voice", "recipe")})
    return f"cut from {reels}" + (f" in style {st['style']}" if st.get("style") else "")


def st_fx(p, a, st):
    film = p / "renders" / f"{p.name}.mp4"
    if not film.exists():
        raise Wait("nothing rendered yet to put effects on")
    cues = p / "storyboard" / "fx_cues.json"
    if not cues.exists():
        ok(subprocess.run([str(vm_env.venv_python()), str(S / "fx_pass.py"), "plan", str(p)], capture_output=True, text=True, encoding="utf-8", errors="replace"), "fx plan")
    atlas_plan = vm_env.read_json(p / "storyboard/atlas_plan.json") if (p / "storyboard/atlas_plan.json").exists() else {}
    source, notes = film, []
    if atlas_plan.get("time_ops"):                          # speed ramps, freezes, rewinds: spliced into a copy, never twice
        import atlas_edit
        source = p / "renders" / f"{p.name}_timed.mp4"
        atlas_edit.apply_many(film, source, atlas_plan["time_ops"])
        notes.append(f"{len(atlas_plan['time_ops'])} time remaps")
    fx_out = p / "renders" / f"{p.name}_fx.mp4"
    ok(subprocess.run([str(vm_env.venv_python()), str(S / "fx_pass.py"), "apply", str(source), str(cues), "-o", str(fx_out)],
                      capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=3600), "fx apply")
    if atlas_plan.get("titles") or atlas_plan.get("risers"):
        import atlas_brain
        n_titles = atlas_brain.apply_titles(p, atlas_plan, fx_out)
        n_risers = atlas_brain.apply_risers(p, atlas_plan, fx_out)
        notes += [f"{n_titles} kinetic titles"] if n_titles else []
        notes += [f"{n_risers} risers"] if n_risers else []
    cap = ("; " + ", ".join(notes)) if notes else ""
    if not st.get("music_only") and (p / "storyboard" / "captions_style.json").exists():  # burn the reference's captions style on the voice's own words
        out = json.loads(ok(py("dissect", "captions", p.name), "captions"))
        cap += f"; {out.get('captions')} caption cards ({out.get('style')})"
    return f"{len(json.loads(cues.read_text(encoding='utf-8'))['cues'])} effects with their sounds{cap}"


def st_sound(p, a, st):
    fx = p / "renders" / f"{p.name}_fx.mp4"
    level = vm_env.loudness(fx)
    lufs = level.get("integrated_lufs")
    if lufs is None or not math.isfinite(lufs) or lufs <= -70:
        raise ValueError("Final mix has no measurable programme audio")
    if abs(lufs + 14) > 1 or level.get("true_peak_dbtp", 0) > -1:
        # loudnorm can undershoot on short transients. Correct the measured mix without re-encoding picture.
        temp = fx.with_suffix(".mastering.mp4")
        gain = max(-18, min(18, -14 - lufs))
        try:
            vm_env.run(["ffmpeg", "-v", "error", "-y", "-i", str(fx), "-map", "0:v:0", "-map", "0:a:0",
                        "-c:v", "copy", "-af", f"volume={gain:.3f}dB,aresample=192000,alimiter=limit=0.81:level=0:latency=1,aresample=48000",
                        "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(temp)])
            level = vm_env.loudness(temp)
            temp.replace(fx)
        finally:
            temp.unlink(missing_ok=True)
    return f"Final mix {level['integrated_lufs']} LUFS, {level['true_peak_dbtp']} dBTP"


def st_qa(p, a, st):
    fx = p / "renders" / f"{p.name}_fx.mp4"
    problems = []
    r = subprocess.run([str(vm_env.venv_python()), str(S / "fx_pass.py"), "check", str(p / "storyboard" / "fx_cues.json")], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode or "PASS" not in r.stdout:
        problems.append("effects gate: " + (r.stdout or r.stderr)[-200:].strip())
    lufs = vm_env.loudness(fx).get("integrated_lufs") if fx.exists() else None
    if lufs is None or not (-17 <= lufs <= -11):
        problems.append(f"loudness {lufs} LUFS (want -14 +/- 3)")
    cues = json.loads((p / "storyboard" / "fx_cues.json").read_text(encoding="utf-8"))["cues"] if (p / "storyboard" / "fx_cues.json").exists() else []
    if not any(c["t"] <= 0.05 for c in cues):
        problems.append("no hook on frame 0")
    probe = vm_env.ffprobe(fx)
    video = next((x for x in probe["streams"] if x["codec_type"] == "video"), {})
    expected_size = [1920, 1080] if a.format == "16:9" else [1080, 1920]
    if [video.get("width"), video.get("height")] != expected_size:
        problems.append(f"Picture does not match {a.format}")
    if abs(float(probe["format"]["duration"]) - float(st.get("duration", 0))) > 0.20:
        problems.append("Render duration differs from the planned timeline")
    if not problems:
        vm_env.run(["ffmpeg", "-xerror", "-v", "error", "-i", str(fx), "-map", "0:v:0", "-map", "0:a:0", "-f", "null", "-"])
    if st.get("recipe_from") and fx.exists():               # compare against the reference it copies (advice, not a gate)
        try:
            clean = p / "renders" / f"{p.name}_fx_clean.mp4"
            cmp_ = json.loads(ok(py("dissect", "compare", st["recipe_from"], fx, *(["--picture", clean] if clean.exists() else []), "--words", p / "transcript" / "words.json", timeout=1800), "compare against the reference"))
            st["reference_match"] = {"score": cmp_["score"], "gaps": cmp_["gaps"]}
        except Exception as e:                              # noqa: BLE001
            st["reference_match"] = {"error": str(e)[:160]}
    if problems:
        raise RuntimeError("; ".join(problems))
    from vm_atlas_director import PLAN
    if (p / PLAN).is_file():
        from vm_atlas import remember_checked
        remember_checked(p.name, vm_env.read_json(p / PLAN), cues)
    return f"hook on frame 0, effects gate PASS, {lufs} LUFS"


def st_deliver(p, a, st):
    from vm_openfilm import editor_folder
    folder = editor_folder(p)
    baseline = folder / ".vm-export.json"
    timeline = folder / "film.html"
    if st.get("studio_dir") and not baseline.is_file() and timeline.is_file() and vm_env.sha256(timeline) != st.get("initial_timeline"):
        raise Wait("The Studio timeline changed during production. Save a version before explicitly re-exporting.")
    # a timeline the person changed is not refused any more: the export is merged over it (vm_openfilm.write_timeline),
    # their changes and locked clips stay, and the merge is one `opsgen undo` away
    out = ok(py("openfilm", "export", p.name), "export to the editor")
    merged = next(([ln[len("merge: "):].strip("[]")] for ln in out.splitlines() if ln.startswith("merge: [")), None)
    master = p / "delivery" / "final.mp4"
    master.parent.mkdir(exist_ok=True)
    tmp = master.with_suffix(".partial")
    shutil.copy2(p / "renders" / f"{p.name}_fx.mp4", tmp)
    tmp.replace(master)
    live_note = ""
    if (p / "storyboard/atlas_plan.json").exists() and st.get("tuning", {}).get("atlas_live", True) is not False:
        try:  # the editor shows live atlas clips (effects, time remaps, titles), not the baked render: every one stays editable
            import atlas_web
            r = atlas_web.live(p)
            live_note = f"; live in the editor: {r['fx']} effects, {r['time']} time remaps, {r['titles']} titles"
        except Exception as exc:  # noqa: BLE001 - the baked timeline still works
            live_note = f"; live clips skipped ({exc})"
    return f"delivery/final.mp4 and {timeline}" + (f"; merged over the person's edits: {' / '.join(merged)}" if merged else "") + live_note


FN = {"hear": st_hear, "scout": st_scout, "plan": st_plan, "build": st_build, "fx": st_fx, "sound": st_sound, "qa": st_qa, "deliver": st_deliver}


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--voice"); ap.add_argument("--reels"); ap.add_argument("--brief"); ap.add_argument("--music")
    ap.add_argument("--format", choices=["9:16", "16:9", "reel"])
    ap.add_argument("--style", help="explicit style preset to use after scouting")
    ap.add_argument("--studio-dir", help="bind this run to the currently open, empty Studio project")
    ap.add_argument("--clip", help="edit one live-action clip with its original sound or a separate voice")
    ap.add_argument("--pictures", help="directory of scene stills, in filename order")
    ap.add_argument("--art", choices=["bridge", "supplied"], help="generate missing scene art locally or wait for supplied art")
    ap.add_argument("--scout-results")
    ap.add_argument("--local-research", action=argparse.BooleanOptionalAction, default=None,
                    help="research the installed libraries and previously learned styles offline")
    ap.add_argument("--recipe", help="build like this video: a file, a url, or a dissection id (vm dissect)")
    ap.add_argument("--from", dest="start", choices=[s for s, _ in STAGES])
    ap.add_argument("--to", dest="stop", choices=[s for s, _ in STAGES])
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--set", action="append", default=[], metavar="KEY=VALUE",
                    help="a tuning value kept in vm.json (music_volume=0.6, voice_volume=1.1, snap, caption_rate...): "
                         "with --from sound, only the audio changes and the person's timeline edits are merged, not lost")
    a = ap.parse_args(argv)
    p = proj(a.film, create=not a.status)
    if a.status:
        return execute(p, a)
    with run_lock(p):
        return execute(p, a)


def execute(p, a):
    st = state(p)
    st.setdefault("film", a.film)
    atlas_settings_changed = False
    for kv in getattr(a, "set", None) or []:                 # vm run --set music_volume=0.6
        k, _, v = kv.partition("=")
        if not k or not v:
            raise SystemExit(f"--set wants KEY=VALUE, not {kv!r}")
        try:
            val = json.loads(v)
        except ValueError:
            val = v
        if k.strip() in ("atlas_take", "atlas_music") and st.get("tuning", {}).get(k.strip()) != val:
            atlas_settings_changed = True
        st.setdefault("tuning", {})[k.strip()] = val
    if getattr(a, "set", None):
        save(p, st)
    stages = st.setdefault("line", {})
    if a.status:
        print(json.dumps({"film": a.film, "stages": [{"stage": s, "owner": r, **stages.get(s, {"status": "todo"})} for s, r in STAGES]}, indent=1, ensure_ascii=False))
        return
    run = uuid.uuid4().hex[:8]
    names = [s for s, _ in STAGES]
    first = names.index(a.start) if a.start else 0
    last = names.index(a.stop) if a.stop else len(names) - 1
    if a.studio_dir:
        folder = Path(a.studio_dir).resolve()
        if not folder.is_dir():
            raise SystemExit("The Studio project folder must already exist")
        owner = folder / ".film/production/snapshot.json"
        if owner.exists() and vm_env.read_json(owner).get("film") != p.name:
            raise SystemExit("This Studio project already belongs to another production")
        if st.get("studio_dir") and Path(st["studio_dir"]) != folder:
            raise SystemExit("This production is already bound to another Studio project")
        if "studio_dir" not in st and not owner.exists() and (folder / "film.html").exists():
            from html.parser import HTMLParser
            class MediaCheck(HTMLParser):
                has_media = False
                def handle_starttag(self, tag, attrs):
                    if tag in ("audio", "video", "iframe", "img"):
                        self.has_media = True
            check = MediaCheck()
            check.feed((folder / "film.html").read_text(encoding="utf-8"))
            if check.has_media and folder != p / "openfilm":
                raise SystemExit("Use an empty Studio project for a new production, or edit this timeline with vm edit")
        if not st.get("studio_dir") and (folder / "film.html").is_file():
            st["initial_timeline"] = vm_env.sha256(folder / "film.html")
        if not st.get("studio_dir") and stages.get("deliver", {}).get("status") == "done":
            stages.pop("deliver")
        st["studio_dir"] = str(folder)
    options = st.setdefault("run_inputs", {})
    defaults = {"format": st.get("format", "9:16"), "reels": st.get("reels"), "art": "bridge"}
    starts = {"voice": "hear", "brief": "scout", "scout_results": "scout", "format": "plan",
              "reels": "plan", "pictures": "plan", "art": "plan", "music": "plan"}
    if st.get("music_only") or not st.get("voice"):
        starts["music"] = "hear"
    starts["clip"] = "hear"
    starts["local_research"] = "scout"
    starts["style"] = "plan"
    starts["recipe"] = "scout"          # a new reference video re-runs from the scout stage
    if a.reels and a.clip:
        raise SystemExit("Choose one footage folder or one source clip")
    if a.clip:
        options["reels"] = None
    if a.reels:
        options["clip"] = None
    changed = [names.index("plan")] if atlas_settings_changed and stages.get("plan", {}).get("status") == "done" else []
    for key, origin in starts.items():
        supplied = getattr(a, key)
        if supplied and key in ("voice", "scout_results", "reels", "clip", "pictures", "music"):
            supplied = str(Path(supplied).resolve())
        if supplied is not None:
            if options.get(key) != supplied and stages.get(origin, {}).get("status") == "done":
                changed.append(names.index(origin))
            options[key] = supplied
        setattr(a, key, options.get(key, defaults.get(key)))
    if changed:
        first = min(changed + ([first] if a.start else []))
    if first > last:
        raise SystemExit("The start stage must precede the stop stage")
    if any(stages.get(s, {}).get("status") != "done" for s in names[:first]):
        raise SystemExit("An earlier stage is incomplete. Resume without --from.")
    if a.start or changed:
        for s in names[first:]:
            stages.pop(s, None)
    save(p, st)
    result = {"film": a.film, "run": run, "stages": []}
    for stage, role in STAGES[first:last + 1]:
        if stage == "build" and not (a.reels or a.clip):
            role = "designer"
        if stages.get(stage, {}).get("status") == "done":
            result["stages"].append({"stage": stage, "status": "done", "detail": stages[stage].get("detail", ""), "kept": True})
            continue
        stages[stage] = {"status": "start", "owner": role, "at": now(), "detail": ""}
        save(p, st)
        event(p, run, stage, role, "start")
        try:
            detail = FN[stage](p, a, st)
            stages[stage] = {"status": "done", "owner": role, "detail": detail, "at": now()}
            event(p, run, stage, role, "done", detail)
            result["stages"].append({"stage": stage, "status": "done", "detail": detail})
        except Wait as w:
            stages[stage] = {"status": "wait", "owner": role, "detail": str(w), "at": now()}
            event(p, run, stage, role, "wait", str(w))
            result["stages"].append({"stage": stage, "status": "wait", "detail": str(w)})
            save(p, st)
            break
        except (SystemExit, Exception) as e:                              # noqa: BLE001 - a failed stage is reported, the line stops there
            stages[stage] = {"status": "fail", "owner": role, "detail": str(e)[:400], "at": now()}
            event(p, run, stage, role, "fail", str(e))
            result["stages"].append({"stage": stage, "status": "fail", "detail": str(e)[:400]})
            save(p, st)
            break
        save(p, st)
    print(json.dumps(result, indent=1, ensure_ascii=False))
    if any(row["status"] == "fail" for row in result["stages"]):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
