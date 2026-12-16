"""Learn a style from any video and save it as a preset (a "style recipe"): measure it, remember it, build in it.

    vm style learn <video...> [--id rf-07] [--name "Kinetic type hits"] [--notes "..."]
    vm style list
    vm style show <id>
    vm style brief <id> <film>          the build brief for a film in that style (targets + steps), cheap to read
    vm style note <id> "<what the eye sees>"     the director's own words (typography, devices, colour use)
    vm style docs                       rewrite references/style-dna.md from all learned styles

What is measured (deterministic, CPU only, no model): pace (shot lengths, cuts per second, first cut), energy curve,
flash and glitch events, graphic density (how much of the frame is type and shapes), face share, colour (palette,
saturation, contrast, dark or light ground), audio (loudness, speech share, hit density, tempo) and the first
second (the hook). `style.json` holds the numbers and the notes; the video itself is never copied into the skill.

A style is not a template to paste: `vm montage --style <id>` takes its pace, energy and effect rhythm; the graphic
layers (type, shapes, devices) are built by the director from the notes, with the pages and effects the editor has.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

SKILL = S.parent
STYLES = SKILL / "styles"
MAX_SECONDS = 90.0
SR = 16000


def sh(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


# ------------------------------------------------------------------------------------------------------------ video
def probe(path: Path) -> dict:
    r = sh(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path])
    d = json.loads(r.stdout)
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    num, den = (v.get("r_frame_rate") or "30/1").split("/")
    return {"w": int(v["width"]), "h": int(v["height"]), "fps": round(float(num) / max(1.0, float(den)), 2),
            "duration": float(d["format"]["duration"]), "audio": any(s["codec_type"] == "audio" for s in d["streams"])}


def scene_cuts(path: Path, limit: float) -> list[float]:
    r = sh(["ffmpeg", "-v", "info", "-t", limit, "-i", path, "-vf", "select='gt(scene,0.30)',showinfo", "-an", "-f", "null", "-"])
    return sorted({round(float(m.group(1)), 3) for m in re.finditer(r"pts_time:([\d.]+)", r.stderr)})


def frames(path: Path, limit: float, rate: float = 10.0):
    """(t, small BGR) at ~`rate` per second"""
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / rate)))
    i = 0
    while True:
        if not cap.grab():
            break
        if i % step == 0:
            t = i / fps
            if t > limit:
                break
            ok, fr = cap.retrieve()
            if ok:
                h, w = fr.shape[:2]
                yield t, cv2.resize(fr, (96, max(8, int(96 * h / w))), interpolation=cv2.INTER_AREA)
        i += 1
    cap.release()


def palette(samples: np.ndarray, k: int = 5) -> list[dict]:
    data = samples.reshape(-1, 3).astype(np.float32)
    if len(data) > 20000:
        data = data[np.random.default_rng(1).choice(len(data), 20000, replace=False)]
    _, labels, centers = cv2.kmeans(data, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(labels.flatten(), minlength=k) / len(labels)
    out = []
    for c, s in sorted(zip(centers, share), key=lambda x: -x[1]):
        b, g, r = (int(x) for x in c)
        out.append({"hex": f"#{r:02x}{g:02x}{b:02x}", "share": round(float(s), 3)})
    return out


def person_blob(bgr: np.ndarray) -> bool:
    """A person on screen, estimated without a model: a large skin-tone blob in the upper two thirds of the frame."""
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    m = cv2.inRange(ycc, (40, 140, 85), (240, 172, 125))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    h, w = m.shape
    for c in range(1, n):
        x, y, bw, bh, area = st[c]
        if area > 0.022 * h * w and y < h * 0.66 and 0.4 < bw / max(1, bh) < 1.6:
            return True
    return False


def analyse_video(path: Path, limit: float) -> dict:
    info = probe(path)
    cuts = [c for c in scene_cuts(path, limit) if c > 0.2]
    ts, lum, diff, sat, edge, faces, pix = [], [], [], [], [], [], []
    prev = None
    for n, (t, fr) in enumerate(frames(path, limit)):
        g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
        gf = g.astype(np.float32) / 255
        hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
        ts.append(t)
        lum.append(float(gf.mean()))
        diff.append(float(np.abs(gf - prev).mean()) if prev is not None else 0.0)
        sat.append(float(hsv[:, :, 1].mean() / 255))
        edge.append(float((cv2.Canny(g, 80, 160) > 0).mean()))
        if n % 5 == 0:
            faces.append(1.0 if person_blob(fr) else 0.0)
            pix.append(fr[::6, ::6])
        prev = gf
    ts, lum, diff = np.array(ts), np.array(lum), np.array(diff)
    if len(ts) < 5:
        raise SystemExit(f"{path.name}: too short to learn from")
    dur = float(min(info["duration"], limit))
    cut_t = np.array(cuts)
    near_cut = np.array([bool(len(cut_t) and np.min(np.abs(cut_t - t)) < 0.25) for t in ts])
    # per-second energy (motion not caused by a cut)
    sec = int(np.ceil(dur))
    energy = []
    for s_ in range(sec):
        m = (ts >= s_) & (ts < s_ + 1) & ~near_cut
        energy.append(round(float(np.clip(diff[m].mean() * 9, 0, 1)), 3) if m.any() else 0.0)
    # flashes: a quick bright jump away from a cut; glitches/punches: big diff spikes away from a cut
    dl = np.abs(np.diff(lum, prepend=lum[0]))
    flashes = int(np.sum((dl > 0.14) & ~near_cut))
    spikes = int(np.sum((diff > max(0.10, float(np.median(diff)) * 4)) & ~near_cut))
    # motion events: the beats of change inside a shot (type landing, a shape snapping, a punch), away from the cuts
    sm = np.convolve(np.where(near_cut, 0.0, diff), np.ones(3) / 3, mode="same")
    thr = float(sm.mean() + 0.8 * sm.std())
    ev = [float(ts[i]) for i in range(1, len(sm) - 1) if sm[i] > thr and sm[i] >= sm[i - 1] and sm[i] > sm[i + 1]]
    keep = []
    for t_ in ev:
        if not keep or t_ - keep[-1] >= 0.25:
            keep.append(t_)
    gaps = np.diff(keep) if len(keep) > 1 else np.array([dur])
    lens = np.diff([0.0] + cuts + [dur])
    lens = lens[lens > 0.15]
    first_s = (ts < 1.0)
    pal = palette(np.concatenate(pix)) if pix else []
    out = {
        "format": {"w": info["w"], "h": info["h"], "fps": info["fps"], "duration": round(dur, 2), "aspect": "9:16" if info["h"] > info["w"] * 1.5 else ("16:9" if info["w"] > info["h"] * 1.5 else "other")},
        "pace": {"cuts": len(cuts), "cuts_per_sec": round(len(cuts) / dur, 3), "asl": round(float(lens.mean()), 3), "p10": round(float(np.percentile(lens, 10)), 3),
                 "p50": round(float(np.percentile(lens, 50)), 3), "p90": round(float(np.percentile(lens, 90)), 3), "first_cut": cuts[0] if cuts else None},
        "energy": {"mean": round(float(np.mean(energy)), 3), "events_per_sec": round(len(keep) / dur, 3), "event_gap_p50": round(float(np.median(gaps)), 3), "curve": energy[:90], "flashes": flashes, "flashes_per_10s": round(flashes / dur * 10, 2),
                   "spikes": spikes, "spikes_per_10s": round(spikes / dur * 10, 2)},
        "frame": {"graphic_density": round(float(np.mean(edge)), 4), "face_share": round(float(np.mean(faces)) if faces else 0.0, 3),
                  "luma": round(float(lum.mean()), 3), "contrast": round(float(np.std(lum)), 3), "saturation": round(float(np.mean(sat)), 3),
                  "ground": "dark" if lum.mean() < 0.38 else ("light" if lum.mean() > 0.62 else "mid"), "palette": pal},
        "hook": {"energy_first_s": round(float(np.clip(diff[first_s].mean() * 9, 0, 1)), 3) if first_s.any() else 0.0,
                 "flash_in_first_s": bool(np.any((dl > 0.14) & first_s)), "cut_in_first_2s": bool(cuts and cuts[0] < 2.0)},
        "_has_audio": info["audio"],
    }
    return out


# ------------------------------------------------------------------------------------------------------------ audio
def analyse_audio(path: Path, limit: float) -> dict:
    r = sh(["ffmpeg", "-v", "info", "-t", limit, "-i", path, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"])
    t = r.stderr.split("Summary:")[-1]
    num = lambda rx: float(m.group(1)) if (m := re.search(rx, t)) else None
    loud = {"lufs": num(r"I:\s+(-?[\d.]+) LUFS"), "lra": num(r"LRA:\s+([\d.]+) LU"), "true_peak": num(r"Peak:\s+(-?[\d.]+) dBFS")}
    raw = subprocess.run(["ffmpeg", "-v", "error", "-t", str(limit), "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    if len(x) < SR:
        return {"loudness": loud}
    n_fft, hop = 1024, 512
    frames_ = np.lib.stride_tricks.sliding_window_view(x, n_fft)[::hop] * np.hanning(n_fft)
    mag = np.abs(np.fft.rfft(frames_, axis=1))
    flux = np.maximum(0, np.diff(mag, axis=0)).sum(axis=1)
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)
    fr_rate = SR / hop
    peaks = np.where((flux[1:-1] > flux[:-2]) & (flux[1:-1] >= flux[2:]) & (flux[1:-1] > 2.0))[0] + 1
    secs = len(x) / SR
    # loudness over time: quiet share = silence between speech/music
    win = SR // 4
    rms = np.sqrt(np.convolve(x * x, np.ones(win) / win, mode="same"))
    db = 20 * np.log10(rms + 1e-9)
    ac = np.correlate(flux - flux.mean(), flux - flux.mean(), mode="full")[len(flux) - 1:]
    lo, hi = int(fr_rate * 60 / 180), int(fr_rate * 60 / 70)
    bpm = float(60 * fr_rate / (lo + int(np.argmax(ac[lo:hi])))) if hi < len(ac) else None
    return {"loudness": loud, "hits_per_10s": round(len(peaks) / secs * 10, 1), "silence_share": round(float(np.mean(db < -45)), 3),
            "bpm": round(bpm, 0) if bpm else None, "dynamics_db": round(float(np.percentile(db, 95) - np.percentile(db, 20)), 1)}


# ------------------------------------------------------------------------------------------------------------ family
def family_of(d: dict) -> tuple[str, list[str]]:
    f, p, e = d["frame"], d["pace"], d["energy"]
    tags = []
    if f["face_share"] > 0.35:
        tags.append("talking-head")
    if f["graphic_density"] > 0.06 and f["face_share"] < 0.25:
        tags.append("graphic-heavy")
    if f["ground"] == "dark":
        tags.append("dark-ground")
    elif f["ground"] == "light":
        tags.append("light-ground")
    if p["cuts_per_sec"] > 0.9:
        tags.append("fast-cut")
    elif p["cuts_per_sec"] < 0.3:
        tags.append("slow-cut")
    if e["spikes_per_10s"] > 6 or e["flashes_per_10s"] > 3:
        tags.append("effect-driven")
    if f["saturation"] > 0.45:
        tags.append("saturated")
    if f["saturation"] < 0.18:
        tags.append("muted")
    kinetic = f["face_share"] < 0.25 and p["cuts_per_sec"] < 0.6 and (e["events_per_sec"] > 0.7 or f["graphic_density"] > 0.05)
    if kinetic and "graphic-heavy" not in tags:
        tags.append("graphic-heavy")
    fam = "talking-head" if "talking-head" in tags else ("kinetic-graphics" if kinetic else ("fast-edit" if "fast-cut" in tags else "cinematic-edit"))
    return fam, tags


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40]


def title_of(p: Path) -> str:
    m = re.match(r"\d+_(.*?)(?:_\d{6,})?$", p.stem)
    t = (m.group(1) if m else p.stem).replace("-", " ").strip()
    return (t[:1].upper() + t[1:])[:64]


# ------------------------------------------------------------------------------------------------------------ commands
def contact_sheet(path: Path, out: Path, dur: float) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(str(path))
    n = 8
    tiles = []
    for i in range(n):
        cap.set(cv2.CAP_PROP_POS_MSEC, (0.04 + 0.92 * i / (n - 1)) * min(dur, 60) * 1000)
        ok, fr = cap.read()
        if ok:
            h, w = fr.shape[:2]
            tiles.append(cv2.resize(fr, (180, int(180 * h / w))))
    cap.release()
    if tiles:
        hmax = max(t.shape[0] for t in tiles)
        tiles = [cv2.copyMakeBorder(t, 0, hmax - t.shape[0], 0, 0, cv2.BORDER_CONSTANT) for t in tiles]
        cv2.imwrite(str(out), np.vstack([np.hstack(tiles[:4]), np.hstack(tiles[4:8])]) if len(tiles) == 8 else np.hstack(tiles))


def learn(a, *, keep_preview=True) -> list[dict]:
    STYLES.mkdir(exist_ok=True)
    sheets = vm_env.workbench() / "styles"
    done = []
    for k, v in enumerate(a.video):
        p = Path(v)
        num = re.match(r"(\d+)_", p.name)
        sid = a.id if (a.id and len(a.video) == 1) else (f"rf-{int(num.group(1)):02d}" if num else f"rf-{slug(p.stem)[:16]}")
        d = analyse_video(p, MAX_SECONDS)
        if d.pop("_has_audio"):
            d["audio"] = analyse_audio(p, MAX_SECONDS)
        fam, tags = family_of(d)
        d.update(id=sid, name=a.name or title_of(p), family=fam, tags=tags, source=p.name, notes=a.notes or "")
        old = STYLES / sid / "style.json"
        if old.exists() and not a.notes:
            d["notes"] = json.loads(old.read_text(encoding="utf-8")).get("notes", "")
        (STYLES / sid).mkdir(exist_ok=True)
        old.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
        if keep_preview:
            contact_sheet(p, sheets / sid / "contact.jpg", d["format"]["duration"])
        done.append({"id": sid, "name": d["name"], "family": fam, "asl": d["pace"]["asl"], "cuts_per_sec": d["pace"]["cuts_per_sec"], "energy": d["energy"]["mean"], "tags": tags})
        print(f"[{k + 1}/{len(a.video)}] {sid} {fam} asl={d['pace']['asl']}s", file=sys.stderr)
    write_index()
    return done


def all_styles() -> list[dict]:
    return [json.loads(f.read_text(encoding="utf-8")) for f in sorted(STYLES.glob("*/style.json"))]


def write_index() -> None:
    rows = [{"id": s["id"], "name": s["name"], "family": s["family"], "tags": s["tags"], "asl": s["pace"]["asl"], "cuts_per_sec": s["pace"]["cuts_per_sec"],
             "energy": s["energy"]["mean"], "aspect": s["format"]["aspect"], "duration": s["format"]["duration"], "notes": bool(s.get("notes"))} for s in all_styles()]
    (STYLES / "index.json").write_text(json.dumps(rows, indent=1, ensure_ascii=False), encoding="utf-8")


def write_doc() -> Path:
    """references/style-dna.md: every learned style, its numbers and the director's notes (rebuilt by `vm style docs`)"""
    rows = all_styles()
    out = ["# Style DNA: styles learned from reference videos", "",
           "Each style is a preset made by `vm style learn <video>`: its measured pace, motion events, energy, colour, sound and hook",
           "(`styles/<id>/style.json`) plus the director's notes on what the eye sees. Only numbers and words are kept, never the video.",
           "Use one: drag it from the editor's Templates panel (VM groups) or say its id, then `vm style brief <id> <film>` and build;",
           "`vm montage <film> --voice V --reels DIR --style <id>` takes its pace, energy curve, effect rhythm, hook and loudness.", "",
           "| id | family | cuts/s | motion events/s | energy | ground | LUFS | name |", "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        out.append(f"| {r['id']} | {r['family']} | {r['pace']['cuts_per_sec']} | {r['energy'].get('events_per_sec')} | {r['energy']['mean']} | {r['frame']['ground']} | "
                   f"{r.get('audio', {}).get('loudness', {}).get('lufs')} | {r['name']} |")
    fams: dict[str, list] = {}
    for r in rows:
        fams.setdefault(r["family"], []).append(r)
    out += ["", "## By family", ""]
    for fam, items in sorted(fams.items()):
        out += [f"### {fam}", "", BUILD_HINT.get(fam, ""), ""]
        for r in items:
            out.append(f"- **{r['id']}** ({', '.join(r.get('look', []))}): {r.get('notes', '')}")
        out.append("")
    out += ["## What the numbers mean", "",
            "- cuts/s: scene cuts per second; kinetic reels have almost none, so their rhythm is the **motion events** (a type landing, a shape snapping).",
            "- energy: mean motion away from cuts, 0-1; the per-second curve is in style.json.",
            "- people share is an approximation (skin-tone blob); the families above were checked by eye.", ""]
    f = SKILL / "references" / "style-dna.md"
    f.write_text(chr(10).join(out), encoding="utf-8")
    return f


def get(sid: str) -> dict:
    f = STYLES / sid.replace("style:", "") / "style.json"
    if not f.exists():
        raise SystemExit(f"no style '{sid}' (vm style list)")
    return json.loads(f.read_text(encoding="utf-8"))


BUILD_HINT = {
    "kinetic-collage": "graphics film: one hero object per beat as a transparent cut-out from the image bridge (asset-first), type from title-stagger / title-split / serif pages, ONE accent colour, objects scale-in with a soft shadow; cut at the motion-event gap",
    "dark-neon": "black ground, glow type (title-neon), chromatic split and bloom on the payoff, orbs or glass cards; restraint: little on screen",
    "ui-3d": "depth glass cards (voxel-kit reliefs or generated plates), counters that tick, flash-white transitions, a single accent colour",
    "before-after": "two phone-frame cards (small before, large after) on a light ground; the after card changes treatment on each phrase; handle bottom",
    "talking-head": "the person's footage + a caption track bottom-centre (one highlighted word), designed insert scenes or screen recordings; jump cuts at the pace above",
    "screen-tutorial": "screen recordings with a caption bar and a highlight box per step; zoom to the control being used",
    "showreel": "vm montage on the footage bank with a different colour world per scene and a few graphic inserts",
    "poster": "one designed poster frame from the image bridge, held, with tiny motion on the type",
    "illustration": "illustrated plates from the image bridge with parallax and one big numeral; warm palette",
}


def brief(a) -> None:
    s = get(a.id)
    p, e, fr, au, hk = s["pace"], s["energy"], s["frame"], s.get("audio", {}), s["hook"]
    pal = " ".join(c["hex"] for c in fr["palette"][:4])
    curve = s["energy"]["curve"]
    lines = [
        f"STYLE {s['id']} · {s['name']} · {s['family']} · {' '.join(s['tags'])}",
        f"reference: {s['source']} {s['format']['aspect']} {s['format']['duration']}s {s['format']['fps']}fps  (only its numbers are kept)",
        (f"PACE   shots {p['p10']}-{p['p90']}s (median {p['p50']}s) = {p['cuts_per_sec']} cuts/s; first cut {p['first_cut']}s" if p["cuts_per_sec"] >= 0.1
         else f"PACE   one continuous shot: the rhythm is the motion events, one every ~{e['event_gap_p50']}s ({e['events_per_sec']}/s)"),
        f"ENERGY mean {e['mean']}; motion events {e['events_per_sec']}/s (median gap {e['event_gap_p50']}s); flashes {e['flashes_per_10s']}/10s; punches+glitches {e['spikes_per_10s']}/10s; curve/s {curve[:12]}{'…' if len(curve) > 12 else ''}",
        f"FRAME  {fr['ground']} ground, sat {fr['saturation']}, contrast {fr['contrast']}, graphic density {fr['graphic_density']}, people {fr['face_share']} (approx.); palette {pal}",
        f"HOOK   energy in 1st s {hk['energy_first_s']}; flash {hk['flash_in_first_s']}; cut in first 2s {hk['cut_in_first_2s']}",
        f"SOUND  {au.get('loudness', {}).get('lufs')} LUFS, hits {au.get('hits_per_10s')}/10s, tempo {au.get('bpm')}, silence {au.get('silence_share')}, dynamics {au.get('dynamics_db')} dB",
    ]
    if s.get("notes"):
        lines.append("DIRECTOR'S NOTES: " + s["notes"])
    lines += [
        f"FAMILY {s['family']}: {BUILD_HINT.get(s['family'], '')}",
        "BUILD  1) cut/beat grid at the pace above on the new voice (vm montage --style %s) or build the kit film with these shot lengths" % s["id"],
        "       2) energy curve = the targets above; hook = what HOOK says; effects: rhythm of flashes/punches above, with sounds (fx_pass)",
        "       3) palette + ground as above (vm grade / the pages' colours); graphic layers from the notes with the editor's pages and the kit",
        "       4) sound: loudness and hit density above; vm check before delivery",
    ]
    if a.film:
        lines.insert(1, f"film: {a.film}")
    print("\n".join(lines))


def note(a) -> None:
    s = get(a.id)
    s["notes"] = (s.get("notes", "") + " " + a.text).strip()
    (STYLES / a.id / "style.json").write_text(json.dumps(s, indent=1, ensure_ascii=False), encoding="utf-8")
    write_index()
    print(json.dumps({"id": a.id, "notes": s["notes"]}, ensure_ascii=False))


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    x = sp.add_parser("learn"); x.add_argument("video", nargs="+"); x.add_argument("--id"); x.add_argument("--name"); x.add_argument("--notes"); x.set_defaults(fn=lambda a: print(json.dumps(learn(a), indent=1, ensure_ascii=False)))
    x = sp.add_parser("list"); x.set_defaults(fn=lambda a: print(json.dumps(json.loads((STYLES / "index.json").read_text(encoding="utf-8")) if (STYLES / "index.json").exists() else [], indent=1, ensure_ascii=False)))
    x = sp.add_parser("show"); x.add_argument("id"); x.set_defaults(fn=lambda a: print(json.dumps(get(a.id), indent=1, ensure_ascii=False)))
    x = sp.add_parser("brief"); x.add_argument("id"); x.add_argument("film", nargs="?"); x.set_defaults(fn=brief)
    x = sp.add_parser("docs"); x.set_defaults(fn=lambda a: print(write_doc()))
    x = sp.add_parser("note"); x.add_argument("id"); x.add_argument("text"); x.set_defaults(fn=note)
    a = ap.parse_args(argv)
    a.fn(a)


if __name__ == "__main__":
    main()
