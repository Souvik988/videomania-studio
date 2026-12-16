"""Claude Editor <-> OpenFilm Studio (milestone 2): a Video Mania film as an editable OpenFilm timeline.

    vm openfilm setup                 install the image-bridge provider + the claude-editor skill into OpenFilm
    vm openfilm export <film>         <project>/openfilm/film.html + assets (every layer its own clip)
    vm openfilm open <film>           start Studio on it (prints the address; open it in the browser pane)
    vm openfilm render <film>         render the (possibly hand-edited) timeline -> renders/<film>_studio.mp4
    vm openfilm diff <film>           what the person changed in Studio since the export

Tracks, top first (film.html sections):
  1 effects   each editor-effect window: a muted trim of renders/<film>_fx.mp4 laid exactly over its moment
              (delete or trim it in Studio and that effect is gone)
  2 picture   one clip per chapter (shot), trims of the clean render renders/<film>.mp4
  3 voice     the voiceover
  4 music     one clip per song entrance: trims of audio/stems/music_bed.wav (exact levels and ducking)
  5 hook      one clip per hook sound, at its sync point (assets/sfx-hook)
  6 kit sfx   audio/stems/sfx_custom.wav (the kit's own sound effects)
Studio's render (`openfilm render --loudness=-14`) is then the delivery of the edited film.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

S = Path(__file__).resolve().parent
SKILL = S.parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

OPSGEN = Path(os.environ.get("OPSGEN_BUILD", str(Path.home() / "video-production-workbench" / "opsgen")))
OPSGEN_CLI = OPSGEN / "packages" / "openfilm" / "bin" / "opsgen.mjs"
OF = ["node", str(OPSGEN_CLI)] if OPSGEN_CLI.exists() else ["npx", "-y", "openfilm@latest"]
SHARED = Path(os.environ.get("OPSGEN_SHARED_HOME", str(Path.home() / ".opsgen")))


def editor_folder(p: Path) -> Path:
    state_file = p / "vm.json"
    bound = vm_env.read_json(state_file).get("studio_dir") if state_file.exists() else None
    return Path(bound) if bound else p / "openfilm"


def studio_env() -> dict:
    """the OpsGen Studio to talk to: the desktop app's (dev build: ~/.opsgen-dev) when it is running, else the web one"""
    home = os.environ.get("OPSGEN_HOME")
    if not home:
        dev = Path.home() / ".opsgen-dev"
        home = str(dev) if (dev / "run.json").exists() else str(SHARED)
    return dict(os.environ, OPSGEN_HOME=home, OPSGEN_NO_BROWSER="1")


def _run(cmd, cwd=None, check=True, timeout=None):
    exe = shutil.which(cmd[0]) or cmd[0]
    r = subprocess.run([exe, *map(str, cmd[1:])], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout, env=studio_env())
    if check and r.returncode:
        raise SystemExit(f"FAILED: {' '.join(map(str, cmd[:4]))}\n{(r.stderr or r.stdout)[-2000:]}")
    return r


def put(src: Path, dst: Path):
    """copy unless dst is already the same file (Studio keeps open media locked on Windows)"""
    src, dst = Path(src), Path(dst)
    if dst.exists() and dst.stat().st_size == src.stat().st_size and dst.stat().st_mtime >= src.stat().st_mtime:
        return
    try:
        shutil.copy2(src, dst)
    except PermissionError:
        print(f"(kept {dst.name}: open in Studio)", file=sys.stderr)


def setup() -> dict:
    """OpsGen: the image-bridge provider, the claude-editor skill, and the vm MCP server for every agent session"""
    home = SHARED / "providers" / "gpt-image-bridge"
    home.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SKILL / "templates" / "openfilm" / "providers" / "gpt-image-bridge" / "provider.mjs", home / "provider.mjs")
    sk = SKILL / "templates" / "openfilm" / "skill"
    r = _run([*OF, "skill", "add", sk], check=False, timeout=300)
    mcp = {"servers": [{"name": "vm", "command": str(vm_env.venv_python()), "args": [str(S / "vm.py"), "mcp"], "env": {}}]}
    (SHARED / "agent-mcp.json").write_text(json.dumps(mcp, indent=1), encoding="utf-8")
    # the editor's mic: Studio runs this on a recording and puts the words in the composer
    (SHARED / "dictate.json").write_text(json.dumps({"command": [str(vm_env.venv_python()), str(S / "vm.py"), "dictate"]}, indent=1), encoding="utf-8")
    # the person's own character in Studio's Assets (My character), every setup, so it is always there
    try:
        import vm_library
        me = vm_library.build_me()
    except Exception as e:                                    # noqa: BLE001 - setup goes on without it
        me = f"not published: {e}"
    return {"provider": str(home / "provider.mjs"), "agent_mcp": str(SHARED / "agent-mcp.json"),
            "skill_add": (r.stdout + r.stderr).strip()[-300:], "my_character": me}


def _cues(score: Path):
    """--cue file@offset:t0-t1[...] lines of a score.sh -> [(file, offset, t0, t1)]"""
    out = []
    if score.exists():
        for m in re.finditer(r"--cue\s+(\S+?)@([\d.]+):([\d.]+)-([\d.]+)", score.read_text(encoding="utf-8")):
            out.append((m[1], float(m[2]), float(m[3]), float(m[4])))
    return out


def _hook_sounds(cues_path: Path, film_lufs: float):
    import fx_pass
    man = {s["id"]: s for s in json.loads((SKILL / "assets" / "sfx-hook" / "manifest.json").read_text(encoding="utf-8"))}
    placed = []
    for c in json.loads(cues_path.read_text(encoding="utf-8"))["cues"]:
        p = fx_pass.PRESETS[c["fx"]]
        t0, t1, d = fx_pass.window(c)
        peak_t = t0 + (d / 2 if c.get("env", p["env"]) == "swell" else 0.0)
        sfx = c.get("sfx")
        if sfx is None:
            sfx = [{"id": a, "at": b, "gain_db": g} for a, b, g in p["sfx"]]
        for s in sfx:
            m = man.get(s["id"])
            if not m:
                continue
            anchor = {"start": t0, "peak": peak_t, "end": t1}[s.get("at", "start")]
            if p["centre"] == "around" and s.get("at", "peak") == "peak":
                anchor = c["t"]
            start = anchor - m["sync_at"]
            trim = max(0.0, -start)
            tier = {"hard": -2.0, "medium": -4.0, "soft": -7.0}.get(m.get("tier") or "medium", -4.0)
            gain_db = film_lufs + tier - (m.get("lufs") or -18.0) + s.get("gain_db", 0)
            placed.append(dict(id=s["id"], file=m["file"], at=max(0.0, start), trim=trim, dur=m["duration"],
                               volume=round(min(4.0, 10 ** (gain_db / 20)), 3), why=c.get("why", "")[:60]))
    return placed


def keep_person_edit(generated: Path, dst: Path, od: Path) -> bool:
    """copy a generated file into the editor unless the person changed the copy there since the last export (the last
    generated copy is kept in .vm/): then the new generation is merged into the person's file by lines (opsgen merge
    --file: their lines stand, undoable). True: replaced whole"""
    last = od / ".vm" / (dst.name + ".generated")
    if dst.exists() and last.exists() and dst.read_bytes() != last.read_bytes():
        # the person changed it: merge the new generation in by lines (their lines stand), never replace it
        if generated.read_bytes() != last.read_bytes():
            r = subprocess.run([*OF, "merge", str(last), str(generated), "--file", dst.relative_to(od).as_posix(), "--film", str(od),
                                "--keep", (last.relative_to(od)).as_posix()], capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode == 0:
                last.write_bytes(generated.read_bytes())
        return False
    put(generated, dst)
    last.parent.mkdir(parents=True, exist_ok=True)
    last.write_bytes(generated.read_bytes())
    return True


def keep_person_edit_text(dst: Path, text: str, od: Path) -> bool:
    """keep_person_edit for generated text: True when dst may be (re)written"""
    last = od / ".vm" / (dst.name + ".generated")
    if dst.exists() and last.exists() and dst.read_bytes() != last.read_bytes():
        return False
    last.parent.mkdir(parents=True, exist_ok=True)
    last.write_text(text, encoding="utf-8")
    return True


def counters(p: Path, od: Path, W: int, H: int) -> list[str]:
    """every number said in the voice becomes an editable counter component (templates/openfilm/components/counter.html)
    on its own clip, counting up as it is said: counter-01, counter-02 (stable ids); its defaults are in its own page
    (components/counter-01.html), the person's changes are Studio overrides (`opsgen edit` prop for an agent)"""
    wf = p / "transcript" / "words.json"
    if not wf.exists():
        return []
    wd = json.loads(wf.read_text(encoding="utf-8"))
    words = wd.get("words", wd) if isinstance(wd, dict) else wd
    out = []
    for i, w in enumerate(words):
        txt = str(w.get("word", w.get("text", ""))).strip()
        num = re.sub(r"[^\d.]", "", txt)
        if not re.fullmatch(r"\d+(\.\d+)?", num or "-") or float(num) < 2:
            continue
        nxt = str(words[i + 1].get("word", words[i + 1].get("text", ""))).strip() if i + 1 < len(words) else ""
        unit = re.sub(r"[^\w%$-]", "", nxt).upper() if nxt and not re.search(r"\d", nxt) else ""
        t0 = float(w["start"])
        dur = 1.6
        k = len(out) + 1
        comp = od / "components" / f"counter-{k:02d}.html"       # its own page, the generated defaults inside
        comp.parent.mkdir(parents=True, exist_ok=True)
        page = (S.parent / "templates" / "openfilm" / "components" / "counter.html").read_text(encoding="utf-8")
        page = page.replace("--from: 0; --to: 25; --dur: 0.8;", f"--from: 0; --to: {num}; --dur: {min(0.9, max(0.3, float(w['end']) - t0 + 0.2)):.2f};", 1)
        page = page.replace('<span id="unit"></span>', f'<span id="unit">{unit}</span>', 1)
        if keep_person_edit_text(comp, page, od):
            comp.write_text(page, encoding="utf-8")
        bw, bh = round(W * 0.8), round(min(W, H) * 0.62)
        out.append(f'<iframe id="counter-{k:02d}" src="components/counter-{k:02d}.html#t=0,{dur}" at="{t0:.2f}" '
                   f'style="left: {round((W - bw) / 2)}px; top: {round(H * 0.12)}px; width: {bw}px; height: {bh}px"></iframe>')
        if k >= 3:
            break
    return out


def export(p: Path, captions: bool = False, live: bool = False) -> dict:
    import brain
    import fx_pass
    od = editor_folder(p)
    (od / "assets").mkdir(parents=True, exist_ok=True)
    st = json.loads((p / "vm.json").read_text(encoding="utf-8")) if (p / "vm.json").exists() else {}
    S_ = brain.load_shots(str(p / "source" / ("shots.json" if (p / "source" / "shots.json").exists() else "shots.js")))
    W, H = S_.get("size", [1920, 1080])
    film_len = float(S_.get("duration") or S_["shots"][-1]["t1"])
    film = p / "renders" / f"{p.name}.mp4"
    fx = p / "renders" / f"{p.name}_fx.mp4"
    fx_len = float(vm_env.ffprobe(fx)["format"]["duration"]) - 0.01 if fx.exists() else film_len
    A = od / "assets"
    if film.exists():
        put(film, A / "film.mp4")
    if fx.exists():
        clean = fx.with_name(fx.stem + "_clean.mp4")         # the captions are a caption track here, not pixels
        put(clean if clean.exists() and not st.get("music_only") else fx, A / "film_fx.mp4")
    voice = p / st.get("voice", "input/vo.wav")
    put(voice, A / f"voice{voice.suffix}")
    tj = p / "transcript" / "transcript.json"
    if tj.exists():                                  # the Script tab of the editor: the voice's lines with their times
        segs = json.loads(tj.read_text(encoding="utf-8")).get("segments", [])
        (od / "script.json").write_text(json.dumps({"lines": [{"start": round(s_["start"], 2), "end": round(s_["end"], 2), "text": s_["text"].strip()} for s_ in segs]}, ensure_ascii=False), encoding="utf-8")
    vtt = p / "transcript" / "captions.vtt"
    # no subtitle track by default: the film's own kinetic type IS the captions (house rule 2026-10-22: nothing
    # outside the picture); captions=True copies the word times so Studio can make a caption track
    if captions and vtt.exists():
        put(vtt, A / "voice.vtt")
    elif (A / "voice.vtt").exists():
        (A / "voice.vtt").unlink()
    for stem in ("music_bed", "sfx_custom"):
        f = p / "audio" / "stems" / f"{stem}.wav"
        if f.exists():
            put(f, A / f"{stem}.wav")
    f2 = lambda x: f"{x:.3f}".rstrip("0").rstrip(".")
    tracks = {"effects": [], "picture": [], "voice": [], "music": [], "hook": [], "kitsfx": []}
    # picture: one clip per chapter
    mont = p / "storyboard" / "montage.json"
    if mont.exists():
        # a footage montage: one editable clip per beat, straight from the source clips (swap, trim or move them in Studio)
        m = json.loads(mont.read_text(encoding="utf-8"))
        (A / "reels").mkdir(exist_ok=True)
        for b in m["beats"]:
            put(Path(m["reels_dir"]) / b["file"], A / "reels" / b["file"])
            tracks["picture"].append(f'<video id="beat-{b["i"]:02d}" src="assets/reels/{b["file"]}#t={f2(b["src_in"])},{f2(b["src_out"])}" at="{f2(b["t0"])}" muted></video>')
    else:
        for s in (S_["shots"] if film.exists() else []):
            tracks["picture"].append(f'<video id="shot-{s.get("id")}" src="assets/film.mp4#t={f2(s["t0"])},{f2(s["t1"])}" at="{f2(s["t0"])}" muted></video>')
    # effects: the fx render over each cue's window
    cues_path = p / "storyboard" / "fx_cues.json"
    hooks = []
    if fx.exists() and cues_path.exists():
        last = -1.0
        for n, c in enumerate(json.loads(cues_path.read_text(encoding="utf-8"))["cues"]):
            t0, t1, d = fx_pass.window(c)
            t0 = max(t0, last)          # clips on one track may not overlap
            t1 = min(t1, film_len, fx_len)   # a window may not end past the file (Studio refuses the film)
            if t1 - t0 < 0.05:
                continue
            tracks["effects"].append(f'<video id="fx-{n}-{c["fx"]}" src="assets/film_fx.mp4#t={f2(t0)},{f2(t1)}" at="{f2(t0)}" muted></video>')
            last = t1
        film_lufs = vm_env.loudness(fx).get("integrated_lufs", -14.0)
        hooks = _hook_sounds(cues_path, film_lufs)
    inserts = p / "storyboard/atlas_inserts.json"
    if inserts.is_file():
        tracks["inserts"] = []
        for i, item in enumerate(vm_env.read_json(inserts)):
            src = p / item["file"]
            put(src, A / src.name)
            tracks["inserts"].append(f'<video id="atlas-insert-{i}" src="assets/{src.name}#t=0,{f2(item["duration"])}" at="{f2(item["at"])}" muted></video>')
    # voice
    tune = st.get("tuning", {})
    vol = lambda k: f' volume="{float(tune[k]):g}"' if k in tune and float(tune[k]) != 1 else ""   # noqa: E731 - vm run --set
    tracks["voice"].append(f'<audio id="voice" src="assets/voice{voice.suffix}" at="0"{vol("voice_volume")}></audio>')
    # music: one clip per entrance, trims of the phrased bed
    if st.get("atlas_music_active", True) and (A / "music_bed.wav").exists():
        for i, (song, off, t0, t1) in enumerate(_cues(p / "audio" / "score.sh")):
            tracks["music"].append(f'<audio id="music-{i}-{Path(song).stem}" src="assets/music_bed.wav#t={f2(t0)},{f2(t1)}" at="{f2(t0)}"{vol("music_volume")}></audio>')
        if not tracks["music"]:
            tracks["music"].append(f'<audio id="music" src="assets/music_bed.wav" at="0"{vol("music_volume")}></audio>')
    # hook sounds: one clip each, on as many lanes as overlaps need
    lanes: list[list] = []
    (A / "sfx").mkdir(exist_ok=True)
    for h in sorted(hooks, key=lambda x: x["at"]):
        src = SKILL / "assets" / "sfx-hook" / h["file"]
        put(src, A / "sfx" / src.name)
        end = h["at"] + h["dur"] - h["trim"]
        for lane in lanes:
            if lane[-1][0] <= h["at"]:
                lane.append((end, h)); break
        else:
            lanes.append([(end, h)])
    hook_sections = []
    for li, lane in enumerate(lanes):
        clips = []
        for _, h in lane:
            end_in = min(h["dur"], h["trim"] + max(0.05, film_len - h["at"]))      # never past the film's end
            tt = f'#t={f2(h["trim"])},{f2(end_in)}'
            clips.append(f'<audio id="hook-{h["id"]}-{f2(h["at"])}" src="assets/sfx/{Path(h["file"]).name}{tt}" at="{f2(h["at"])}" volume="{h["volume"]}"></audio>')
        hook_sections.append(clips)
    if (A / "sfx_custom.wav").exists():
        tracks["kitsfx"].append('<audio id="kit-sfx" src="assets/sfx_custom.wav" at="0"></audio>')
    if live:
        lp = live_page(p)
        tracks["picture"] = [c.replace("muted>", "muted disabled>") for c in tracks["picture"]]
        tracks["live"] = [f'<iframe id="kit-live" src="{lp["page"]}" at="0"></iframe>']
    build_vtt = p / "storyboard" / "captions.vtt"
    if build_vtt.exists() and not st.get("music_only"):                                   # editable word-by-word captions (vm dissect captions)
        (od / "captions").mkdir(exist_ok=True)
        keep_person_edit(build_vtt, od / "captions" / "build.vtt", od)
        tracks["captions"] = ['<track kind="captions" src="captions/build.vtt" srclang="en" label="Word builds">']
    tracks["components"] = counters(p, od, W, H)
    secs = [tracks.get("captions", []), tracks["components"], tracks.get("live", []), tracks["effects"], tracks.get("inserts", []), tracks["picture"], tracks["voice"], tracks["music"], *hook_sections, tracks["kitsfx"]]
    body = "\n".join("<section>\n  " + "\n  ".join(c) + "\n</section>" for c in secs if c)
    html = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width={W}, height={H}">
<title>{p.name}</title>
<!-- Exported by Claude Editor (vm openfilm export). Tracks: effects / picture chapters / voice / music entrances / hook sounds / kit sfx. -->
</head>
<body>
{body}
</body>
</html>
"""
    merged = write_timeline(od, html)
    return {"film": p.name, "folder": str(od), "tracks": {k: len(v) for k, v in tracks.items()} | {"hook_lanes": len(hook_sections)},
            **({"merge": merged} if merged else {}), "next": f"vm openfilm open {p.name}"}


def write_timeline(od: Path, html: str) -> list[str] | None:
    """film.html written, or merged over the person's: when the timeline differs from the last export the person (or
    Studio) changed it, so the new export is merged three ways (opsgen merge: what only the line changed is taken,
    the person's changes and locked clips stay, undoable with `opsgen undo`). Returns the merge's report, None when
    nothing of the person's was there"""
    timeline, base_file = od / "film.html", od / ".vm-export.json"
    now = timeline.read_text(encoding="utf-8") if timeline.exists() else None
    base = json.loads(base_file.read_text(encoding="utf-8"))["film.html"] if base_file.exists() else None
    report = None
    if now is None or base is None or now == base:
        timeline.write_text(html, encoding="utf-8")
    else:
        work = od / ".vm"
        work.mkdir(exist_ok=True)
        (work / "base.html").write_text(base, encoding="utf-8")
        (work / "new.html").write_text(html, encoding="utf-8")
        r = subprocess.run([*OF, "merge", str(work / "base.html"), str(work / "new.html"), "--film", str(od), "--keep", str(base_file)],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        report = [ln for ln in (r.stdout + r.stderr).splitlines() if ln.strip() and "is out (this is an older one)" not in ln]
        if r.returncode:
            raise RuntimeError("could not merge the new export over the person's timeline (nothing written): " + " ".join(report)[-400:])
    base_file.write_text(json.dumps({"film.html": html}), encoding="utf-8")
    return report


def live_page(p: Path) -> dict:
    """The voxel kit as an OpsGen page: <project>/openfilm/kit-live/page.html with `window.film = { frame(t) }`, built from
    the project's OWN source/index.html (so it is the same film the render draws). A page is a pure function of t, so
    OpsGen draws it live: text, camera and shots stay editable and re-render inside Studio."""
    src, dst = p / "source", editor_folder(p) / "kit-live"
    if not (src / "index.html").exists() or not (src / "shots.js").exists():
        raise SystemExit("no source/index.html + shots.js: this film is not a voxel-kit film")
    ignore = shutil.ignore_patterns("mix.wav", "*.mp4", ".hyperframes", "node_modules", "index_*.html", "examples")
    shutil.copytree(src, dst, dirs_exist_ok=True, ignore=ignore)
    html = (src / "index.html").read_text(encoding="utf-8")
    html = re.sub(r"\s*<audio[^>]*></audio>", "", html)
    a = html.index("      // A paused GSAP timeline carries the film's clock")
    b = html.index("window.__timelines[\"main\"] = tl;") + len("window.__timelines[\"main\"] = tl;")
    host = """      // OpsGen page contract: the picture depends only on t (the kit draws every frame as a pure function of time)
      window.film = { width: W, height: H, duration: film.duration, ready: window.__hf.buildReady["voxel-diorama"], frame(t) { film.renderAt(t); } };"""
    html = html[:a] + host + html[b:]
    (dst / "page.html").write_text(html, encoding="utf-8")
    import brain
    S_ = brain.load_shots(str(src / "shots.js"))
    return {"page": "kit-live/page.html", "duration": S_.get("duration"), "size": S_.get("size", [1920, 1080])}


def _fx_clips(html: str) -> dict:
    """fx clips of a film.html: {id: {"at": s, "in": s, "out": s}}"""
    out = {}
    for m in re.finditer(r'<video[^>]*\bid="(fx-\d+-[\w-]+)"[^>]*>', html):
        tag = m.group(0)
        at = re.search(r'\bat="([\d.]+)"', tag)
        t = re.search(r'#t=([\d.]+),([\d.]+)', tag)
        out[m.group(1)] = {"at": float(at.group(1)) if at else 0.0, "in": float(t.group(1)) if t else 0.0, "out": float(t.group(2)) if t else 0.0}
    return out


def sync(p: Path) -> dict:
    """Studio -> project: what the person did to the EFFECT clips (moved, trimmed, deleted) becomes the effect plan;
    the effects and their sounds are re-applied at the new times and the timeline is exported again.
    Sounds and pictures moved by hand are real clips: Studio renders them as they are, nothing to sync."""
    od = editor_folder(p)
    was = json.loads((od / ".vm-export.json").read_text(encoding="utf-8"))["film.html"]
    now = (od / "film.html").read_text(encoding="utf-8")
    a, b = _fx_clips(was), _fx_clips(now)
    cues_path = p / "storyboard" / "fx_cues.json"
    cues_doc = json.loads(cues_path.read_text(encoding="utf-8"))
    cues = cues_doc["cues"]
    changes, keep = [], []
    for n, c in enumerate(cues):
        cid = next((k for k in a if k.startswith(f"fx-{n}-")), None)
        if cid is None:                     # a cue that had no clip (clamped away): unchanged
            keep.append(c)
            continue
        if cid not in b:
            changes.append(f"removed {c['fx']} at {c['t']}")
            continue
        d_at = round(b[cid]["at"] - a[cid]["at"], 3)
        d_len = round((b[cid]["out"] - b[cid]["in"]) - (a[cid]["out"] - a[cid]["in"]), 3)
        if abs(d_at) > 1e-3 or abs(d_len) > 1e-3:
            import fx_pass
            old_dur = c.get("dur", fx_pass.PRESETS[c["fx"]]["dur"])
            c = dict(c, t=round(max(0.0, c["t"] + d_at), 3))
            if abs(d_len) > 1e-3:
                c["dur"] = round(max(0.1, old_dur + d_len), 3)
            changes.append(f"{c['fx']}: moved {d_at:+g}s" + (f", length {d_len:+g}s" if abs(d_len) > 1e-3 else ""))
        keep.append(c)
    if not changes:
        return {"film": p.name, "changes": [], "note": "no effect clip changed in Studio"}
    cues_doc["cues"] = sorted(keep, key=lambda c: c["t"])
    cues_path.write_text(json.dumps(cues_doc, indent=1), encoding="utf-8")
    chk = _run([vm_env.venv_python(), S / "fx_pass.py", "check", cues_path], check=False)
    ok = chk.returncode == 0
    made = []
    main = p / "renders" / f"{p.name}.mp4"
    if ok and main.exists():
        f = p / "renders" / f"{p.name}_fx.mp4"
        _run([vm_env.venv_python(), S / "fx_pass.py", "apply", main, cues_path, "-o", f], timeout=1800)
        made.append(str(f))
        m4 = p / "renders" / f"{p.name}_4x5.mp4"
        if m4.exists():
            f4 = p / "renders" / f"{p.name}_fx_4x5.mp4"
            _run([vm_env.venv_python(), S / "fx_pass.py", "apply", m4, cues_path, "-o", f4], timeout=1800)
            _run([vm_env.venv_python(), S / "reel_frame.py", "pad", f4, p / "renders" / f"{p.name}_fx_reel_9x16.mp4"])
            made.append(str(p / "renders" / f"{p.name}_fx_reel_9x16.mp4"))
    ex = export(p)
    return {"film": p.name, "changes": changes, "fx_check": "PASS" if ok else chk.stdout.strip()[-300:], "re_applied": made, "timeline": ex["tracks"]}


def studio(p: Path) -> dict:
    """editor first: export, open in OpsGen, and mark the film live (every vm stage re-exports after it)"""
    st_file = p / "vm.json"
    st = json.loads(st_file.read_text(encoding="utf-8")) if st_file.exists() else {}
    st["studio"] = True
    st_file.write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")
    folder = editor_folder(p)
    folder.mkdir(exist_ok=True)
    ex = {"film": p.name, "folder": str(folder)}
    if not (folder / "film.html").exists() and any((p / "source" / f).is_file() for f in ("shots.json", "shots.js")):
        ex.update(export(p))
    r = _run([*OF, "open", editor_folder(p)], check=False, timeout=120)
    url = next((l.split()[-1] for l in r.stdout.splitlines() if l.startswith("Studio")), None)
    return {**ex, "studio": url, "said": r.stdout.strip()[-300:], "home": studio_env()["OPSGEN_HOME"]}


def live(p: Path):
    """re-export after a stage when the film is open in OpsGen (vm studio)"""
    st_file = p / "vm.json"
    try:
        if json.loads(st_file.read_text(encoding="utf-8")).get("studio"):
            export(p)
    except Exception as ex:   # never break a stage over the live view
        print(f"(OpsGen live update skipped: {ex})", file=sys.stderr)


def open_(p: Path) -> dict:
    od = editor_folder(p)
    od.mkdir(exist_ok=True)
    if not (od / "film.html").exists() and any((p / "source" / f).is_file() for f in ("shots.json", "shots.js")):
        export(p)
    r = _run([*OF, "open", od], timeout=120)
    return {"film": p.name, "studio": r.stdout.strip()}


def render(p: Path) -> dict:
    od = editor_folder(p)
    r = _run([*OF, "render", "--loudness=-14"], cwd=od, timeout=7200, check=False)
    if r.returncode:
        raise SystemExit("Studio render failed:\\n" + (r.stdout + r.stderr)[-1500:])
    made = sorted(od.rglob("*.mp4"), key=lambda f: f.stat().st_mtime)
    made = [f for f in made if "assets" not in f.parts]
    if not made:
        raise SystemExit("OpenFilm render made no file:\n" + (r.stdout + r.stderr)[-1500:])
    dst = p / "renders" / f"{p.name}_studio.mp4"
    shutil.copy2(made[-1], dst)
    return {"film": p.name, "rendered": str(dst), "loudness": vm_env.loudness(dst)}


def diff(p: Path) -> dict:
    od = editor_folder(p)
    now = (od / "film.html").read_text(encoding="utf-8")
    was = json.loads((od / ".vm-export.json").read_text(encoding="utf-8"))["film.html"]
    clips = lambda h: {m[2]: m[1] for m in re.finditer(r'(<(?:video|audio|img|iframe)[^>]*id="([^"]+)"[^>]*>)', h)}
    a, b = clips(was), clips(now)
    return {"film": p.name, "removed": sorted(set(a) - set(b)), "added": sorted(set(b) - set(a)),
            "changed": sorted(k for k in set(a) & set(b) if a[k] != b[k])}


if __name__ == "__main__":
    print(__doc__)
