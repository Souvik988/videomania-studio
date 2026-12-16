"""Video Mania's own shelves inside the OpsGen editor panels (CapCut-style): motion styles, film looks, hook sounds.

    vm library build [--reels <dir>] [--only styles,looks,sounds]
    vm library status

Nothing is written into the OpsGen package. Everything goes to the person's own library
(`~/.opsgen/user-library`, or $OPSGEN_USER_LIBRARY), which Studio reads next to the shipped one
(`studio/server/library.mjs` -> `userRoot()`): `catalogs/videomania-*.json` + the posters, previews and sounds they name.

  styles  the reference motion reels (default: Desktop/video website/pinterest-videos): a poster + short preview of each
          and a template built from the shipped pages (title, glitch, flash ...) matched to the reel's kind. The reels
          themselves stay on this computer (they belong to other people: never commit them).
  looks   the 296 Film-Luts film emulations: a real preview of each LUT on one still. The panel's look is an
          APPROXIMATION of the LUT (per-channel curves + saturation from its grey axis); `vm grade --lut` applies the
          exact .cube in the final render.
  sounds  the 59 CC0 hook sounds + 8 synthesised ones (assets/sfx-hook), grouped by kind.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

SKILL = S.parent
HOME = Path.home()


def user_root() -> Path:
    import os
    return Path(os.environ.get("OPSGEN_USER_LIBRARY") or HOME / ".opsgen" / "user-library")


def shipped_library() -> Path:
    for c in (vm_env.workbench() / "opsgen" / "packages" / "openfilm" / "library",
              SKILL.parent.parent.parent / "opsgen" / "packages" / "openfilm" / "library"):
        if (c / "index.json").exists():
            return c
    raise SystemExit("OpsGen library not found (vm openfilm setup / opsgen-dev.sh sync)")


def ffmpeg(*a) -> None:
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-300:])


def names(en: str) -> dict:
    return {k: en for k in ("en", "zh-CN", "ja", "ko", "es")}


def publish_json(path: Path, payload: dict, indent=None) -> None:
    import tempfile

    path.parent.mkdir(parents=True, exist_ok=True)
    temp = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, suffix=".tmp", delete=False) as handle:
            temp = Path(handle.name)
            json.dump(payload, handle, ensure_ascii=False, indent=indent)
        temp.replace(path)
    finally:
        if temp:
            temp.unlink(missing_ok=True)


def write_catalog(name: str, groups: dict, items: list) -> None:
    publish_json(user_root() / "catalogs" / f"{name}.json", {"version": 1, "groups": groups, "items": items}, indent=1)


# ------------------------------------------------------------------------------------------------------------ styles
# kind of reel -> pages of the shipped library that suit it: (folder, start s, length s or None)
RECIPES = {
    "kinetic": ("Kinetic type", [("text/title-stagger", 0.2, 3.0), ("transitions/shock", 2.6, None), ("effects/glitch", 3.2, 1.6)]),
    "tech": ("3D and AI", [("text/title-neon", 0.2, 3.0), ("effects/scanlines", 0.0, 6.0), ("transitions/rgb-split", 3.0, None), ("effects/lens-flare", 1.4, 2.0)]),
    "talk": ("Talking head", [("text/lower-handle", 0.6, 3.5), ("effects/vignette", 0.0, 6.0), ("text/subtitle-box", 1.0, 4.0)]),
    "brand": ("Brand and promo", [("text/title-bold", 0.2, 3.0), ("transitions/light-leak", 2.8, None), ("effects/light-sweep", 0.4, 2.0)]),
    "editorial": ("Editorial and cinema", [("text/title-serif", 0.2, 3.0), ("effects/film-8mm", 0.0, 6.0), ("effects/letterbox", 0.0, 6.0)]),
    "motion": ("Motion graphics", [("text/title-sweep", 0.2, 3.0), ("effects/speed-lines", 1.0, 1.6), ("transitions/swipe-blur", 3.0, None)]),
}
SHORT = {"kinetic": "Kinetic", "tech": "3D / AI", "talk": "Talking", "brand": "Brand", "editorial": "Editorial", "motion": "Motion"}
RULES = [("kinetic", r"kinetic|typograph|text|type"), ("tech", r"3d|ai|futur|jitter|spring"), ("talk", r"talking|real-estate|caption|editor charge|raw"),
         ("brand", r"brand|promo|stick|story|stories|secret|learn|charge"), ("editorial", r"cinematic|editorial|reel-showcas")]


def kind_of(slug: str) -> str:
    for k, rx in RULES:
        if re.search(rx, slug.lower()):
            return k
    return "motion"


def title_of(file: Path) -> str:
    m = re.match(r"\d+_(.*?)(?:_\d{6,})?$", file.stem)
    t = (m.group(1) if m else file.stem).replace("-", " ").strip()
    t = re.sub(r"\s+", " ", t)
    return (t[:1].upper() + t[1:])[:56] or file.stem


def block(lib: Path, folder: str, at: float, length: float | None, track: int, text: str | None):
    f = lib / folder / "saved.json"
    if not f.exists():
        return None
    d = json.loads(f.read_text(encoding="utf-8"))
    clip = json.loads(json.dumps(d["clip"]))
    base = d.get("durationMs", 1000) / 1000
    if length:
        clip["time"] = [0, round(length, 2)]
    if text and "data-props" in (clip.get("attrs") or {}) and '"at": ".t"' in clip["attrs"]["data-props"]:
        clip["overrides"] = [{"at": ".t", "text": text}]
    return {"track": track, "at": round(at, 2), "clip": clip}, (length or base)


def find_reels(arg: str | None) -> Path:
    cands = [Path(arg)] if arg else [HOME / "OneDrive" / "Desktop" / "video website" / "pinterest-videos", HOME / "Desktop" / "video website" / "pinterest-videos",
                                     HOME / "Downloads" / "amar video"]
    for c in cands:
        if c.exists() and list(c.glob("*.mp4")):
            return c
    raise SystemExit("reels folder not found: pass --reels <dir>")


FAMILY_KIND = {"kinetic-collage": "kinetic", "kinetic-graphics": "kinetic", "dark-neon": "tech", "ui-3d": "tech", "before-after": "brand", "talking-head": "talk",
               "screen-tutorial": "talk", "showreel": "motion", "poster": "editorial", "illustration": "editorial", "fast-edit": "motion", "cinematic-edit": "editorial"}


def learned_styles() -> dict:
    """styles learned by `vm style learn` (the measured numbers), by id"""
    f = SKILL / "styles"
    return {d.name: json.loads((d / "style.json").read_text(encoding="utf-8")) for d in sorted(f.glob("*")) if (d / "style.json").exists()} if f.exists() else {}


def build_styles(reels_dir: Path) -> int:
    lib, root = shipped_library(), user_root()
    learned = learned_styles()
    items, used = [], set()
    files = sorted(reels_dir.glob("*.mp4"))
    for n, f in enumerate(files, 1):
        slug = f.stem
        sid = f"rf-{n:02d}"
        dna = learned.get(sid)
        k = FAMILY_KIND.get(dna["family"], "motion") if dna else kind_of(slug)
        label, recipe = RECIPES[k]
        rid = f"videomania/styles/r{n:02d}"
        out = root / rid
        out.mkdir(parents=True, exist_ok=True)
        if not (out / "preview.mp4").exists():
            ffmpeg("-i", f, "-t", 6, "-vf", "scale=360:-2", "-an", "-c:v", "libx264", "-crf", "32", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out / "preview.mp4")
            ffmpeg("-ss", 1.0, "-i", f, "-frames:v", 1, "-vf", "scale=360:-2", "-q:v", 4, out / "poster.jpg")
        title = dna["name"] if dna else title_of(f)
        clips, end = [], 6.0
        for i, (folder, at, length) in enumerate(recipe):
            b = block(lib, folder, at, length, i % 2, label.upper() if folder.startswith("text/title") else None)
            if b:
                clips.append(b[0])
                end = max(end, at + b[1])
        if clips:                                                    # the drop carries which style was picked: `opsgen tl` shows style=<id>
            clips[0]["clip"].setdefault("attrs", {})["data-style"] = sid
        (out / "saved.json").write_text(json.dumps({"version": 2, "kind": "group", "clips": clips, "durationMs": int(end * 1000)}, indent=1), encoding="utf-8")
        measured = ""
        if dna:
            au = dna.get("audio", {}).get("loudness", {}).get("lufs")
            measured = (f" Measured: {dna['pace']['cuts_per_sec']} cuts/s, {dna['energy'].get('events_per_sec', '?')} motion events/s, {dna['frame']['ground']} ground"
                        f"{f', {au} LUFS' if au is not None else ''}.")
        used.add(k)
        en = dna["energy"]["mean"] if dna else None
        badge = None if en is None else ("E:HIGH" if en >= 0.25 else "E:MED" if en >= 0.13 else "E:LOW")
        items.append({"id": rid, "cat": "template", "group": f"vm-{k}", "name": names(title), "kind": "group", **({"badge": badge, "style": sid} if badge else {}), "durationMs": int(end * 1000), "slots": 0,
                      "about": f"Reference reel #{n:02d} ({label.lower()}): the preview is the reel; dropping it adds a matching set of pages "
                               f"({', '.join(r[0].split('/')[1] for r in recipe)}) you can edit.{measured} Drop it, then tell the chat: build my voice-over in this style (style={sid}).",
                      "tags": ["video-mania", "reference", k, label.lower(), sid] + (dna["tags"] if dna else [])})
    groups = {"template": [{"id": f"vm-{k}", "name": names("VM " + SHORT[k])} for k in RECIPES if k in used]}
    write_catalog("videomania-styles", groups, items)
    return len(items)


# ------------------------------------------------------------------------------------------------------------ looks
def parse_cube(p: Path):
    size, rows, dom = 0, [], ([0, 0, 0], [1, 1, 1])
    for ln in p.read_text(errors="ignore").splitlines():
        t = ln.split()
        if not t or t[0].startswith("#"):
            continue
        if t[0] == "LUT_3D_SIZE":
            size = int(t[1])
        elif t[0] == "DOMAIN_MIN":
            dom = ([float(x) for x in t[1:4]], dom[1])
        elif t[0] == "DOMAIN_MAX":
            dom = (dom[0], [float(x) for x in t[1:4]])
        elif re.match(r"^-?[\d.]", t[0]) and len(t) >= 3:
            rows.append([float(x) for x in t[:3]])
    if not size or len(rows) != size ** 3:
        return None
    lut = np.array(rows).reshape(size, size, size, 3)         # index [b][g][r]
    return lut, size, np.array(dom[0]), np.array(dom[1])


def sample_lut(lut, size, lo, hi, rgb):
    x = (np.clip(np.array(rgb, float), 0, 1) * (hi - lo) + lo)
    x = np.clip((x - lo) / (hi - lo), 0, 1) * (size - 1)
    i0 = np.floor(x).astype(int)
    i1 = np.minimum(i0 + 1, size - 1)
    f = x - i0
    out = 0
    for dr in (0, 1):
        for dg in (0, 1):
            for db in (0, 1):
                w = (f[0] if dr else 1 - f[0]) * (f[1] if dg else 1 - f[1]) * (f[2] if db else 1 - f[2])
                out = out + w * lut[(i1 if db else i0)[2], (i1 if dg else i0)[1], (i1 if dr else i0)[0]]
    return np.clip(out, 0, 1)


def approx_grade(cube) -> dict:
    lut, size, lo, hi = cube
    ramp = np.linspace(0, 1, 17)
    r = [float(sample_lut(lut, size, lo, hi, (v, v, v))[0]) for v in ramp]
    g = [float(sample_lut(lut, size, lo, hi, (v, v, v))[1]) for v in ramp]
    b = [float(sample_lut(lut, size, lo, hi, (v, v, v))[2]) for v in ramp]
    # saturation: colourful probes before/after
    probes = [(0.8, 0.3, 0.2), (0.2, 0.7, 0.3), (0.2, 0.3, 0.8), (0.9, 0.8, 0.2), (0.6, 0.3, 0.7)]

    def sat(c):
        c = np.array(c)
        return (c.max() - c.min()) / (c.max() + 1e-6)
    before = np.mean([sat(p) for p in probes])
    after = np.mean([sat(sample_lut(lut, size, lo, hi, p)) for p in probes])
    s = float(np.clip(after / before, 0.0, 2.0)) if before else 1.0
    grey = [(a + b_ + c) / 3 for a, b_, c in zip(r, g, b)]
    rn = lambda a: [round(float(x), 3) for x in a]
    return {"mix": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], "sat": round(s, 3), "all": rn(grey), "r": rn(r), "g": rn(g), "b": rn(b)}


def build_looks() -> int:
    import vm_presets
    base = shipped_library() / "templates" / "travel-vlog" / "files" / "example-1.jpg"
    luts_dir = vm_presets.research() / "YahiaAngelo_Film-Luts" / "luts"
    meta = json.loads((vm_presets.research() / "YahiaAngelo_Film-Luts" / "film_luts.json").read_text(encoding="utf-8"))["filmLUTs"]
    root = user_root()
    (root / "videomania" / "looks").mkdir(parents=True, exist_ok=True)
    import hashlib
    cats, items, seen = {}, [], set()
    for l in meta:
        rel = l["lut_file"].replace("luts/", "")
        cube = luts_dir / rel
        if not cube.exists():
            continue
        c = parse_cube(cube)
        if not c:
            continue
        slug = re.sub(r"[^a-z0-9]+", "-", rel.replace(".cube", "").lower()).strip("-")
        if slug in seen:
            slug += "-" + hashlib.sha256(rel.encode("utf-8")).hexdigest()[:10]
        if slug in seen:
            continue
        seen.add(slug)
        smp = root / "videomania" / "looks" / f"{slug}.jpg"
        if not smp.exists():
            ffmpeg("-i", base, "-vf", f"lut3d=file='{cube.as_posix().replace(':', chr(92) + ':')}',scale=320:-2", "-q:v", 5, smp)
        gid = "vm-" + re.sub(r"[^a-z0-9]+", "-", str(l.get("category", "film")).lower()).strip("-")
        cats.setdefault(gid, str(l.get("category", "film")).replace("_", " ").title())
        items.append({"id": f"videomania/looks/{slug}", "cat": "filter", "group": gid, "name": names(l["name"]), "kind": "look", "grade": approx_grade(c),
                      "sample": f"videomania/looks/{slug}.jpg",
                      "about": f"Film emulation '{l['name']}' ({l.get('category', '')}). The preview is the exact LUT; the live look is an approximation. "
                               f"For the exact render: vm grade <in> --lut {rel.replace('.cube', '')}.",
                      "tags": ["film", "lut", "video-mania", str(l.get("category", "")).lower()]})
    write_catalog("videomania-looks", {"filter": [{"id": g, "name": names("LUT " + n)} for g, n in sorted(cats.items())]}, items)
    return len(items)


# ------------------------------------------------------------------------------------------------------------ sounds
def build_sounds() -> int:
    hook = SKILL / "assets" / "sfx-hook"
    man = json.loads((hook / "manifest.json").read_text(encoding="utf-8"))
    root = user_root() / "videomania" / "sfx"
    root.mkdir(parents=True, exist_ok=True)
    items, groups = [], {}
    for m in man:
        src = hook / m["file"]
        if not src.exists():
            continue
        dst = root / f"{m['id']}{src.suffix}"
        if not dst.exists():
            shutil.copy2(src, dst)
        gid = "vm-" + re.sub(r"[^a-z0-9]+", "-", m.get("category", "hits").lower()).strip("-")
        groups.setdefault(gid, m.get("category", "hits").replace("-", " ").title())
        items.append({"id": f"videomania/sfx/{m['id']}{src.suffix}", "cat": "sound", "group": gid, "name": names(m["id"].replace("-", " ").replace("_", " ")),
                      "kind": "sound", "durationMs": int(float(m.get("duration", 1)) * 1000),
                      "about": m.get("description", ""), "tags": list(m.get("tags", [])) + ["video-mania", "hook"], "energy": 4})
    write_catalog("videomania-sounds", {"sound": [{"id": g, "name": names("VM " + n)} for g, n in sorted(groups.items())]}, items)
    return len(items)


ME = SKILL / "assets" / "voxel-starter" / "mascot" / "me"
POSE_HTML = '<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>{title}</title>\n<style>\n/* The person\'s own character (made from their likeness): one pose, whole inside its clip\'s box. How it comes in and\n   moves while it shows are CSS variables, the props Studio shows (In, Loop). Personal asset: not for redistribution. */\n:root {{ --in: pop; --in-time: 0.45s; --loop: bob; --loop-time: 1.8s; }}\nhtml, body {{ margin: 0; height: 100%; overflow: hidden; background: transparent; }}\nimg {{\n  position: fixed; inset: 0; width: 100%; height: 100%; object-fit: contain; transform-origin: 50% 100%;\n  animation: var(--in) var(--in-time) cubic-bezier(.2, .8, .2, 1) both, var(--loop) var(--loop-time) ease-in-out var(--in-time) infinite;\n}}\n@keyframes pop {{ 0% {{ opacity: 0; transform: scale(0.3); }} 70% {{ transform: scale(1.08); }} 100% {{ transform: scale(1); }} }}\n@keyframes fade {{ from {{ opacity: 0; }} }}\n@keyframes rise {{ from {{ opacity: 0; transform: translateY(30%); }} }}\n@keyframes bob {{ 50% {{ transform: translateY(-3%); }} }}\n@keyframes wiggle {{ 25% {{ transform: rotate(-4deg); }} 75% {{ transform: rotate(4deg); }} }}\n@keyframes none {{ }}\n</style>\n</head>\n<body>\n<img src="{img}" alt="{title}">\n<script>\nwindow.film = {{ frame() {{}} }};\nif (!window.filmHost) {{\n  const t0 = performance.now();\n  const loop = () => {{ window.film.frame((performance.now() - t0) / 1000); requestAnimationFrame(loop); }};\n  loop();\n}}\n</script>\n</body>\n</html>\n'


def build_me() -> int:
    """the person's own character (assets/voxel-starter/mascot/me, made from their likeness) in Studio's Assets as
    stickers, group "My character": one bundle per pose (saved.json, files/pose.html + the picture, poster.jpg), with
    In and Loop animation as props. Kept for the person's own films; never published anywhere else."""
    from PIL import Image
    poses = json.loads((ME / "poses.json").read_text(encoding="utf-8"))["poses"]
    root = user_root() / "videomania" / "me"
    items = []
    for name, pz in poses.items():
        src = ME / pz["src"]
        if not src.exists():
            continue
        b = root / name
        (b / "files").mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, b / "files" / src.name)
        title = name.replace("_", " ").title()
        (b / "files" / "pose.html").write_text(POSE_HTML.format(title=f"Me: {title}", img=src.name), encoding="utf-8")
        w, h = int(pz.get("w", 300)), int(pz.get("h", 400))
        sc = 400 / max(w, h)
        bw, bh = round(w * sc), round(h * sc)
        (b / "saved.json").write_text(json.dumps({"version": 2, "kind": "clip", "clip": {"src": "pose.html", "time": [0, 3], "attrs": {
            "data-props": json.dumps([{"name": "In", "type": "var", "var": "--in"}, {"name": "Loop", "type": "var", "var": "--loop"}])}},
            "durationMs": 3000, "w": bw, "h": bh}, indent=2), encoding="utf-8")
        im = Image.open(src).convert("RGBA")
        bg = Image.new("RGBA", im.size, (38, 40, 48, 255))
        bg.alpha_composite(im)
        bg.convert("RGB").save(b / "poster.jpg", quality=88)
        items.append({"id": f"videomania/me/{name}", "cat": "sticker", "group": "vm-me", "name": names(f"Me: {title}"), "kind": "page",
                      "durationMs": 3000, "src": "pose.html", "w": bw, "h": bh, "still": True,
                      "about": f"Your own character, {title.lower()} pose (made from your likeness). In and Loop are its props.",
                      "tags": ["me", "mascot", "character", "avatar", "voxel", name.replace("_", " ")]})
    write_catalog("videomania-me", {"sticker": [{"id": "vm-me", "name": names("My character")}]}, items)
    return len(items)


def build_brain() -> int:
    """the director's lessons, for the editor's Brain tab: user-library/brain.json (title + one line each)"""
    import re as _re
    vault = vm_env.workbench() / "brain" / "vault" / "lessons"
    rows = []
    for f in sorted(vault.glob("L-*.md"), key=lambda f: int(_re.sub(r"\D", "", f.stem) or 0)):
        t = f.read_text(encoding="utf-8")
        m = _re.search(r'^title:\s*"?(.*?)"?\s*$', t, _re.M)
        body = t.split("---", 2)[-1].strip().split("\n\n")
        line = next((b for b in body if b and not b.startswith("#")), "")
        rows.append({"id": f.stem, "title": (m.group(1) if m else f.stem), "line": line[:220]})
    (user_root()).mkdir(parents=True, exist_ok=True)
    (user_root() / "brain.json").write_text(json.dumps({"lessons": rows}, ensure_ascii=False, indent=1), encoding="utf-8")
    return len(rows)


def build_preset_browser() -> dict:
    """Publish compact metadata for Studio without importing reference media or building embeddings."""
    import sqlite3
    import vm_presets

    rows = []
    for item in vm_presets._rows():
        if item["kind"] == "sound":
            continue  # The same hook sounds are installed as native audio clips.
        rows.append({k: item[k] for k in ("id", "kind", "name", "engine", "summary", "tags", "use")})
    for path in sorted((SKILL / "styles").glob("*/style.json")):
        item = vm_env.read_json(path)
        rows.append(dict(id="style:" + item["id"], kind="style", name=item["name"], engine="Video Mania Style",
                         summary=item["family"], tags=" ".join(item.get("tags", [])),
                         use="vm run --style " + item["id"]))
    try:  # the atlas engine: GPU operators, saved inventions, kinetic type families, time and sound treatments
        import atlas_fx, atlas_text, atlas_edit
        for key, o in {**{"ax_" + k: v for k, v in atlas_fx.OPS.items()}, **{"inv_" + k: v for k, v in atlas_fx.inventions().items()}}.items():
            rows.append(dict(id="atlas-fx:" + key, kind="effect", name=key.split("_", 1)[1].replace("_", " ").replace("-", " ").title(),
                             engine="Atlas FX" if key.startswith("ax_") else "Atlas invention", summary=o.get("job", ""),
                             tags=" ".join([o.get("family", ""), o.get("slot", ""), o.get("keys", "")]).strip(),
                             use=f"vm atlas fx render {key[key.index('_') + 1:]} CLIP -o OUT  (cue fx: {key})"))
        for fam, f in atlas_text.FAMILIES.items():
            rows.append(dict(id="atlas-text:" + fam, kind="text", name=fam.replace("_", " ").title(), engine="Atlas Text",
                             summary=f["job"], tags="text typography kinetic", use=f"vm atlas text render {fam} --text TEXT -i CLIP -o OUT"))
        for op, (fn, job) in atlas_edit.PICTURE.items():
            rows.append(dict(id="atlas-time:" + op, kind="effect", name=op.replace("_", " ").title(), engine="Atlas Time", summary=job,
                             tags="time retime speed", use=f"vm atlas edit picture {op} CLIP -o OUT --at S --dur D"))
        for op, job in atlas_edit.SOUND.items():
            rows.append(dict(id="atlas-sound:" + op, kind="sound-fx", name=op.replace("_", " ").title(), engine="Atlas Sound", summary=job,
                             tags="audio sound treatment", use=f"vm atlas edit sound {op} CLIP -o OUT --at S --dur D"))
    except Exception as exc:  # noqa: BLE001 - the browser still lists everything else
        print("atlas engine rows skipped:", exc, file=sys.stderr)
    found = len(rows)
    from vm_atlas import library_rows
    rows.extend(library_rows())
    index = vm_env.workbench() / "pocket" / "pocket.db"
    if index.exists():
        with sqlite3.connect(index.resolve().as_uri() + "?mode=ro", uri=True) as db:
            db.row_factory = sqlite3.Row
            for item in db.execute("SELECT id, name, kind, engine, summary, tags FROM items ORDER BY n"):
                rows.append(dict(item) | {"id": "pocket:" + item["id"], "kind": "reference",
                                          "use": "pocket.py show " + item["id"]})
    publish_json(user_root() / "preset-browser.json", {"version": 1, "items": rows})
    return {"engine_presets": found, "references": len(rows) - found}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("action", choices=["build", "status"])
    ap.add_argument("--reels")
    ap.add_argument("--only", default="styles,looks,sounds,presets,brain,me")
    a = ap.parse_args(argv)
    if a.action == "status":
        d = user_root() / "catalogs"
        print(json.dumps({"root": str(user_root()), "catalogs": {f.name: len(json.loads(f.read_text(encoding='utf-8'))["items"]) for f in sorted(d.glob("*.json"))} if d.exists() else {}}, indent=1))
        return
    todo, out = a.only.split(","), {}
    if "styles" in todo:
        out["styles"] = build_styles(find_reels(a.reels))
    if "looks" in todo:
        out["looks"] = build_looks()
    if "sounds" in todo:
        out["sounds"] = build_sounds()
    if "presets" in todo:
        out["presets"] = build_preset_browser()
    if "me" in todo:
        out["me"] = build_me()
    if "brain" in todo:
        out["brain"] = build_brain()
    out["root"] = str(user_root())
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
