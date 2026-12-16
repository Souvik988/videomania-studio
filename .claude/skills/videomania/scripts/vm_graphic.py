"""A graphic explainer from the director's plan: every beat an editable OpsGen page, nothing baked.

    vm graphic <film> [--ref <id>] [--art mascot|bridge|none] [--render]

From storyboard/director_plan.json (vm story) and the film's own words: each beat becomes a scene page
(templates/openfilm/graphic/scene.html) in the mode its device asks for — title (label box), counter (a number said
counts up), chart (bars grow), object (a picture in a dashed ring), swipe (an arc and a sparkle carry to the next idea),
payoff (stacked words, the last one big, with a picture), words (kinetic words). A phrase with a number always counts;
the same mode never runs three times in a row. Every word is its own element at its spoken time; colours are props from
the reference (paper, ink, accent, box); a paper grid is its own clip under the scenes; the voice, the music bed and the
hits the plan asks for are their own clips. Pictures: the person's own character (My character) for hook and payoff
beats by default (--art mascot), objects from the image bridge with --art bridge (asset-first; 4-6 min each), or none.
Writes <film>/graphic/film.html (merged over the person's edits like every export) and, with --render, the MP4.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

S = Path(__file__).resolve().parent
SKILL = S.parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

TPL = SKILL / "templates" / "openfilm" / "graphic"
ME = SKILL / "assets" / "voxel-starter" / "mascot" / "me"
SFX = SKILL / "assets" / "sfx-hook" / "kit"
STOP = set("a an the and or of to in on for with is are was be it this that these those you your we our i my at by as from".split())


def copy_if_changed(src: Path, dst: Path) -> None:
    """copy unless the same file is already there (an open Studio may hold the old copy: a same-file copy is skipped)"""
    import filecmp
    if dst.exists() and dst.stat().st_size == src.stat().st_size and filecmp.cmp(src, dst, shallow=False):
        return
    shutil.copy2(src, dst)


def mode_of(device: str, text: str, role: str) -> str:
    d = (device or "").lower()
    if re.search(r"\d", text):
        return "counter"                                    # a number said is a number shown
    if "title" in d or (role == "hook" and "card" in d):
        return "title"
    if "chart" in d or "data" in d:
        return "chart"
    if "transition" in d or "swipe" in d:
        return "swipe"
    if role in ("payoff", "cta") or "payoff" in d:
        return "payoff"
    if "object" in d or "reveal" in d or "metaphor" in d or "sticker" in d or "product" in d:
        return "object"
    return "words"


def noun_of(text: str) -> str:
    words = [re.sub(r"[^\w-]", "", w).lower() for w in text.split()]
    words = [w for w in words if w and w not in STOP and not w.isdigit()]
    return max(words, key=len) if words else "idea"


def pose_for(role: str, mode: str) -> str:
    return {"hook": "surprised", "payoff": "cheer", "cta": "wave", "proof": "point"}.get(role, "think" if mode == "object" else "idle")


def bridge_art(prompt: str, out: Path, size: str = "1024x1024") -> bool:
    """an isolated object from the ChatGPT image bridge, its white ground cut away (asset-first). False: not made"""
    bridge = S / "gpt_image_ref.sh"
    if not bridge.exists():
        return False
    raw = out.with_suffix(".raw.png")
    try:
        r = subprocess.run([vm_env.bash(), bridge.as_posix(), prompt, raw.resolve().as_posix(), "--size", size], capture_output=True, text=True, timeout=900)
        if r.returncode or not raw.exists():
            return False
    except (subprocess.TimeoutExpired, OSError):
        return False
    from PIL import Image
    import numpy as np
    im = np.array(Image.open(raw).convert("RGBA"))
    white = (im[..., :3].min(axis=2) > 236)
    import cv2
    m = np.zeros((im.shape[0] + 2, im.shape[1] + 2), np.uint8)
    flood = white.astype(np.uint8) * 255
    for x, y in ((0, 0), (im.shape[1] - 1, 0), (0, im.shape[0] - 1), (im.shape[1] - 1, im.shape[0] - 1)):
        if flood[y, x]:
            cv2.floodFill(flood, m, (x, y), 128)
    im[..., 3] = np.where(flood == 128, 0, 255).astype(np.uint8)
    Image.fromarray(im).save(out)
    raw.unlink(missing_ok=True)
    return True


def colours(sid: str | None, accent: str) -> dict:
    """paper, ink, box from the reference's palette (vm see): the lightest broad colour, the darkest, the deepest vivid"""
    c = {"--accent": accent, "--ink": "#141414", "--box": "#2a22b0", "--paper": "#e9e9e7"}
    rf = vm_env.workbench() / "dissections" / (sid or "") / "reading.json"
    if not sid or not rf.exists():
        return c
    pal = [p for s in json.loads(rf.read_text(encoding="utf-8"))["shots"] for p in s["measured"]["palette"]]
    def hsv(h):
        r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
        mx, mn = max(r, g, b), min(r, g, b)
        return (mx - mn) / mx if mx else 0, mx / 255
    light = [p for p in pal if hsv(p["hex"])[1] > 0.8 and hsv(p["hex"])[0] < 0.12]
    if light:
        c["--paper"] = max(light, key=lambda p: p["share"])["hex"]
    deep = [p for p in pal if hsv(p["hex"])[0] > 0.55 and 0.3 < hsv(p["hex"])[1] < 0.8 and p["share"] > 0.03]
    if deep:
        c["--box"] = max(deep, key=lambda p: hsv(p["hex"])[0] * p["share"])["hex"]
    return c


def build(film: str, ref: str | None = None, art: str = "mascot") -> dict:
    p = vm_env.workbench() / "OpenMontage" / "projects" / film
    st = json.loads((p / "vm.json").read_text(encoding="utf-8"))
    plan_f = p / "storyboard" / ("director_plan.json" if not ref or ref == st.get("recipe_from") else f"director_plan-{ref}.json")
    if not plan_f.exists():
        import vm_story
        vm_story.plan(film, ref)
    plan = json.loads(plan_f.read_text(encoding="utf-8"))
    wd = json.loads((p / "transcript" / "words.json").read_text(encoding="utf-8"))
    words = [{"w": w["word"].strip(), "t0": float(w["start"]), "t1": float(w["end"])} for w in (wd.get("words", wd) if isinstance(wd, dict) else wd) if str(w.get("word", "")).strip()]
    voice = p / st.get("voice", "input/vo.wav")
    total = round(float(vm_env.ffprobe(voice)["format"]["duration"]), 3)
    from vm_montage import SIZES
    W, H = SIZES.get(st.get("format", "9:16"), (1080, 1920))
    g = p / "graphic"
    for sub in ("scenes", "art", "assets/sfx"):
        (g / sub).mkdir(parents=True, exist_ok=True)
    col = colours(plan.get("reference"), plan.get("accent", "#e9a541"))
    tpl = (TPL / "scene.html").read_text(encoding="utf-8")
    paper = (TPL / "paper.html").read_text(encoding="utf-8").replace("--paper: #e9e9e7", f"--paper: {col['--paper']}")
    (g / "scenes" / "paper.html").write_text(paper, encoding="utf-8")
    beats = plan["beats"]
    scenes, modes, art_log, hits = [], [], [], []
    for k, b in enumerate(beats):
        t0 = 0.0 if k == 0 else b["t0"]
        t1 = beats[k + 1]["t0"] if k + 1 < len(beats) else total
        mode = mode_of(b["ref"]["device"], b["text"], b["role"])
        if len(modes) >= 2 and modes[-1] == modes[-2] == mode and mode != "counter":
            mode = "words"                                   # never the same device three times running
        modes.append(mode)
        em = {round(e["t0"], 2) for e in b.get("emphasis", [])}
        ws = [{"text": w["w"], "at": round(max(0.0, w["t0"] - t0), 3), "em": round(w["t0"], 2) in em} for w in words if b["t0"] - 0.01 <= w["t0"] < (beats[k + 1]["t0"] if k + 1 < len(beats) else total + 1)]
        number = None
        if mode == "counter":
            m = re.search(r"\d[\d,.]*", b["text"])
            number = float(m.group(0).replace(",", "")) if m else 0
            ws = [w for w in ws if not re.fullmatch(r"[\d,.]+[,.]?", w["text"])]   # the number is #num, the rest its caption
        img = None
        if mode in ("object", "payoff"):
            if art == "bridge" and mode == "object":
                noun = noun_of(b["text"])
                out = g / "art" / f"{noun}.png"
                prompt = (f"A single photoreal 3D object that stands for '{noun}' ({b['text']}), isolated, centred, soft studio light, "
                          "subtle shadow, on a pure white background, no text, no lettering")
                if out.exists() or bridge_art(prompt, out):
                    img = f"../art/{out.name}"
                    art_log.append({"beat": k + 1, "art": out.name, "by": "image bridge", "prompt": prompt})
            if img is None and art != "none":
                pose = pose_for(b["role"], mode)
                src = ME / f"{pose}.png"
                if src.exists():
                    copy_if_changed(src, g / "art" / f"me-{pose}.png")
                    img = f"../art/me-{pose}.png"
                    art_log.append({"beat": k + 1, "art": f"me-{pose}.png", "by": "My character"})
        cfg = {"mode": mode, "dur": round(t1 - t0, 3), "words": ws, "number": number, "img": img, "seed": k + 3, "first": k == 0}
        page = tpl.replace('{"mode": "words", "dur": 2, "words": [{"text": "Hello", "at": 0}], "number": null, "img": null, "seed": 1}', json.dumps(cfg, ensure_ascii=False))
        for var, val in col.items():
            if var != "--paper":
                page = re.sub(rf"{var}: [^;]+;", f"{var}: {val};", page, count=1)
        sid = f"beat-{k + 1:02d}"
        (g / "scenes" / f"{sid}.html").write_text(page, encoding="utf-8")
        scenes.append({"id": sid, "at": round(t0, 3), "dur": round(t1 - t0, 3), "mode": mode, "text": b["text"], "role": b["role"]})
        # the hits the plan asks for, plus a whoosh into every scene after the first and a landing hit on a counter
        for d in b["decisions"]:
            if d["what"] == "sound":
                at = float(re.search(r"[\d.]+", d["value"]).group(0))
                hits.append(("boom-hit-medium", at, 0.8))
        if k > 0:
            hits.append(("whoosh-fast-medium" if mode != "swipe" else "whoosh-medium-medium", max(0.0, t0 - 0.12), 0.55))
        if mode == "counter":
            hits.append(("bass-808-short", t0 + 0.8, 0.9))
    hits.insert(0, ("cinematic-drum-big", 0.0, 1.0))           # frame 0 hook hit (house rule)
    # assets: voice, music bed, sounds
    copy_if_changed(voice, g / "assets" / f"voice{voice.suffix}")
    music = p / "audio" / "stems" / "music_bed.wav"
    if music.exists():
        copy_if_changed(music, g / "assets" / "music_bed.wav")
    used = {}
    for name, _, _ in hits:
        src = SFX / f"{name}.ogg"
        if src.exists():
            copy_if_changed(src, g / "assets" / "sfx" / src.name)
            used[name] = src.name
    tune = st.get("tuning", {})
    mv = float(tune.get("music_volume", 1.0))
    vids = [f'<iframe id="{s_["id"]}" src="scenes/{s_["id"]}.html#t=0,{s_["dur"]}" at="{s_["at"]}" '
            f'data-props=\'[{{"name":"Accent","type":"var","var":"--accent"}},{{"name":"Ink","type":"var","var":"--ink"}},{{"name":"Box","type":"var","var":"--box"}}]\'></iframe>' for s_ in scenes]
    secs = [vids,
            [f'<iframe id="paper" src="scenes/paper.html#t=0,{total}" at="0" data-props=\'[{{"name":"Paper","type":"var","var":"--paper"}}]\'></iframe>'],
            [f'<audio id="voice" src="assets/voice{voice.suffix}" at="0"></audio>'],
            *([[f'<audio id="music" src="assets/music_bed.wav" at="0"' + (f' volume="{mv:g}"' if mv != 1 else "") + "></audio>"]] if music.exists() else []),
            [f'<audio id="hit-{i:02d}-{n}" src="assets/sfx/{used[n]}" at="{max(0.0, a):.2f}" volume="{v}"></audio>' for i, (n, a, v) in enumerate(hits) if n in used]]
    # sounds on one track may not overlap: spread hits over lanes
    lanes: list[list[str]] = []
    ends: list[float] = []
    for i, (n, a, v) in enumerate(sorted(hits, key=lambda h: h[1])):
        if n not in used:
            continue
        dur = {"cinematic-drum-big": 2.18, "boom-hit-medium": 1.3, "bass-808-short": 0.68, "whoosh-fast-medium": 0.25, "whoosh-medium-medium": 0.52}.get(n, 1.0)
        lane = next((j for j, e in enumerate(ends) if e <= a), None)
        if lane is None:
            lanes.append([]); ends.append(0.0); lane = len(lanes) - 1
        lanes[lane].append(f'<audio id="hit-{i:02d}-{n}" src="assets/sfx/{used[n]}" at="{max(0.0, a):.2f}" volume="{v}"></audio>')
        ends[lane] = a + dur
    secs = secs[:-1] + lanes
    body = "\n".join("<section>\n  " + "\n  ".join(c) + "\n</section>" for c in secs if c)
    html = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width={W}, height={H}">
<title>{film}: graphic explainer</title>
</head>
<body>
{body}
</body>
</html>
"""
    import vm_openfilm
    merged = vm_openfilm.write_timeline(g, html)
    out = {"film": film, "folder": str(g), "scenes": [{k_: s_[k_] for k_ in ("id", "at", "mode", "text")} for s_ in scenes],
           "art": art_log, "hits": len(hits), "colours": col, **({"merge": merged} if merged else {})}
    vm_env.write_json(g / "graphic.json", out)
    return out


def render(film: str) -> Path:
    g = vm_env.workbench() / "OpenMontage" / "projects" / film / "graphic"
    import vm_openfilm
    r = subprocess.run([*vm_openfilm.OF, "render", "--loudness=-14"], cwd=g, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=3600)
    if r.returncode:
        raise SystemExit("render failed: " + (r.stderr or r.stdout)[-600:])
    mp4 = max(g.glob("*.mp4"), key=lambda f: f.stat().st_mtime)
    return mp4


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--ref")
    ap.add_argument("--art", choices=["mascot", "bridge", "none"], default="mascot")
    ap.add_argument("--render", action="store_true")
    a = ap.parse_args(argv)
    out = build(a.film, a.ref, a.art)
    if a.render:
        out["render"] = str(render(a.film))
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
