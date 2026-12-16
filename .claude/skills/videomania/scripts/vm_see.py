"""The director's eyes: what each shot of a reference shows, measured, then judged.

    vm see <id> [--video <file>]        measure every shot of a dissection (faces, framing, text, palette, devices)
    vm see <id> --sheet                 the numbered shot sheet + the few questions only a director's eye can answer
    vm see <id> --apply <judgement.json>  store the director's answers with the measurements (validated)
    vm see <id> --show                  the reading as a table

Two layers, so it runs on this machine (no GPU, ~1 GB free) and still reads like a director:
  measured  (automatic, every shot): faces (OpenCV YuNet) -> shot size and where the subject sits on the thirds; the
            words on screen (RapidOCR boxes) -> size, zone, case, stroke weight, WCAG contrast, reading speed; palette,
            empty space, symmetry, saliency centre; a device guess (talking head, text card, stat, UI mockup, b-roll...)
  director  (one look by the agent at sheet.jpg, ~1 image): objects, the device by name, the type's style, the
            composition idea and why the shot is there. Stored beside the numbers in reading.json; never invented by
            code, and engagement claims stay hypotheses.
reading.json feeds vm story (the reference's beats mapped to a new script) and why.md.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

MODEL = vm_env.workbench() / "models" / "face_detection_yunet_2023mar.onnx"
JUDGED = ("objects", "device", "type_style", "composition", "why")
DEVICES = ("talking head", "talking head + captions", "text card", "big number / stat", "ui mockup", "b-roll footage",
           "graphic scene", "split screen", "product shot", "meme / caption over image", "transition frame")


def root() -> Path:
    return vm_env.workbench() / "dissections"


# ------------------------------------------------------------------------------------------------ measuring
def grab(cap, t: float):
    cap.set(cv2.CAP_PROP_POS_MSEC, max(0.0, t) * 1000)
    ok, fr = cap.read()
    return fr if ok else None


_face = None


def faces(fr) -> list[dict]:
    """faces as share of the frame: x, y (centre), h (height), score"""
    global _face
    if not MODEL.exists():
        return []
    h, w = fr.shape[:2]
    sc = 640 / max(h, w)
    small = cv2.resize(fr, (int(w * sc), int(h * sc)))
    if _face is None:
        _face = cv2.FaceDetectorYN.create(str(MODEL), "", (small.shape[1], small.shape[0]), 0.7, 0.3, 50)
    _face.setInputSize((small.shape[1], small.shape[0]))
    _, found = _face.detect(small)
    out = []
    for f in found if found is not None else []:
        x, y, fw, fh = f[:4]
        out.append({"x": round(float((x + fw / 2) / small.shape[1]), 3), "y": round(float((y + fh / 2) / small.shape[0]), 3),
                    "h": round(float(fh / small.shape[0]), 3), "score": round(float(f[-1]), 2)})
    return sorted(out, key=lambda f: -f["h"])


def shot_size(face_h: float | None) -> str:
    """the framing a director names, from the face's share of the frame height"""
    if not face_h:
        return "no face"
    return ("extreme close-up" if face_h > 0.45 else "close-up" if face_h > 0.25 else "medium close-up" if face_h > 0.15
            else "medium shot" if face_h > 0.07 else "wide shot")


def zone(x: float, y: float) -> str:
    v = "top" if y < 0.34 else "bottom" if y > 0.66 else "middle"
    hz = "left" if x < 0.34 else "right" if x > 0.66 else "centre"
    return f"{v} {hz}"


def _lum(rgb) -> float:
    c = np.asarray(rgb, dtype=np.float64) / 255
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return float(0.2126 * c[2] + 0.7152 * c[1] + 0.0722 * c[0])          # BGR in


def contrast_and_weight(crop) -> tuple[float, float, str]:
    """WCAG contrast of the type against what is behind it, and the stroke weight relative to the letter height"""
    if crop is None or crop.size == 0 or min(crop.shape[:2]) < 6:
        return 1.0, 0.0, "?"
    g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    _, m = cv2.threshold(g, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    ink = m > 0 if (m > 0).mean() < 0.5 else m == 0                       # the type is the smaller group
    if ink.sum() < 10 or (~ink).sum() < 10:
        return 1.0, 0.0, "?"
    a, b = _lum(crop[ink].mean(axis=0)), _lum(crop[~ink].mean(axis=0))
    ratio = (max(a, b) + 0.05) / (min(a, b) + 0.05)
    dist = cv2.distanceTransform(ink.astype(np.uint8), cv2.DIST_L2, 3)
    stroke = 2 * float(np.percentile(dist[ink], 90)) / crop.shape[0]
    weight = "black" if stroke > 0.2 else "bold" if stroke > 0.13 else "regular" if stroke > 0.07 else "light"
    return round(ratio, 1), round(stroke, 3), weight


def text_boxes(fr, ocr) -> list[dict]:
    if ocr is None:
        return []
    h, w = fr.shape[:2]
    sc = 960 / max(h, w)
    small = cv2.resize(fr, (int(w * sc), int(h * sc)))
    res, _ = ocr(small)
    out = []
    for box, txt, conf in res or []:
        if conf < 0.6 or len(txt.strip()) < 2:
            continue
        xs = [p[0] for p in box]; ys = [p[1] for p in box]
        x0, x1, y0, y1 = int(max(0, min(xs))), int(min(small.shape[1], max(xs))), int(max(0, min(ys))), int(min(small.shape[0], max(ys)))
        ratio, stroke, weight = contrast_and_weight(small[y0:y1, x0:x1])
        t = txt.strip()
        letters = [c for c in t if c.isalpha()]
        out.append({"text": t, "x": round((x0 + x1) / 2 / small.shape[1], 3), "y": round((y0 + y1) / 2 / small.shape[0], 3),
                    "h": round((y1 - y0) / small.shape[0], 3), "w": round((x1 - x0) / small.shape[1], 3),
                    "zone": zone((x0 + x1) / 2 / small.shape[1], (y0 + y1) / 2 / small.shape[0]),
                    "case": "upper" if letters and all(c.isupper() for c in letters) else "mixed",
                    "digits": any(c.isdigit() for c in t), "contrast": ratio, "weight": weight, "stroke": stroke})
    return out


def palette(fr, k=4) -> list[dict]:
    small = cv2.resize(fr, (64, int(64 * fr.shape[0] / fr.shape[1]))).reshape(-1, 3).astype(np.float32)
    _, lab, cen = cv2.kmeans(small, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 2, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(lab.ravel(), minlength=k) / len(lab)
    order = np.argsort(-share)
    return [{"hex": "#%02x%02x%02x" % tuple(int(c) for c in cen[i][::-1]), "share": round(float(share[i]), 2)} for i in order]


def saliency_centre(fr) -> tuple[float, float]:
    """spectral residual saliency (Hou & Zhang 2007): where the eye goes first"""
    g = cv2.resize(cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY), (64, 64)).astype(np.float32)
    f = np.fft.fft2(g)
    la = np.log(np.abs(f) + 1e-6)
    sr = la - cv2.blur(la, (3, 3))
    sal = np.abs(np.fft.ifft2(np.exp(sr + 1j * np.angle(f)))) ** 2
    sal = cv2.GaussianBlur(sal, (9, 9), 2.5)
    m = sal >= np.percentile(sal, 95)
    ys, xs = np.nonzero(m)
    return round(float(xs.mean() / 64), 3), round(float(ys.mean() / 64), 3)


def layout(fr) -> dict:
    g = cv2.cvtColor(cv2.resize(fr, (180, int(180 * fr.shape[0] / fr.shape[1]))), cv2.COLOR_BGR2GRAY).astype(np.float32)
    grad = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
    half = g.shape[1] // 2
    sym = float(np.corrcoef(g[:, :half].ravel(), np.fliplr(g[:, -half:]).ravel())[0, 1]) if g.std() > 1 else 1.0
    hsv = cv2.cvtColor(cv2.resize(fr, (96, 96)), cv2.COLOR_BGR2HSV)
    # a split screen: one straight seam across the frame, at the middle, far sharper than the rest
    row, col = np.abs(np.diff(g, axis=0)).mean(axis=1), np.abs(np.diff(g, axis=1)).mean(axis=0)
    mid_r, mid_c = row[len(row) // 3: 2 * len(row) // 3], col[len(col) // 3: 2 * len(col) // 3]
    split = bool(max(mid_r.max() / (np.median(row) + 1e-3), mid_c.max() / (np.median(col) + 1e-3)) > 12)
    return {"empty_space": round(float((grad < 6).mean()), 2), "symmetry": round(sym, 2), "split_seam": split,
            "saturation": round(float(hsv[..., 1].mean() / 255), 2), "brightness": round(float(hsv[..., 2].mean() / 255), 2)}


def device_guess(m: dict, kind: str, speech: bool) -> str:
    big = m["faces"][0]["h"] if m["faces"] else 0
    texts = m["text"]
    cover = sum(t["w"] * t["h"] for t in texts)
    if m["layout"]["split_seam"] and big:
        return "split screen"
    if big >= 0.05 and speech and m.get("face_share", 1) >= 0.5:   # a face held through the window while someone speaks
        return "talking head + captions" if texts else "talking head"
    if any(t["digits"] and t["h"] > 0.06 for t in texts):
        return "big number / stat"
    if len(texts) >= 6 and max((t["h"] for t in texts), default=0) < 0.04:
        return "ui mockup"
    if texts and cover > 0.04 and kind == "graphic":
        return "text card"
    if texts and kind != "graphic" and any(t["zone"].startswith("top") for t in texts):
        return "meme / caption over image"
    return "graphic scene" if kind == "graphic" else "b-roll footage"


def measure(d: dict, video: Path) -> dict:
    try:
        from rapidocr_onnxruntime import RapidOCR
        ocr = RapidOCR()
    except ImportError:
        ocr = None
    words = d.get("audio", {}).get("words", [])
    cap = cv2.VideoCapture(str(video))
    shots = []
    # a long take is read in windows of ~3 s (a talking head or a continuous move changes inside one shot); each window
    # keeps the shot it belongs to (`shot`), `i` numbers the windows for the director's sheet
    windows = []
    for s0 in d["shots"]:
        n = max(1, round((s0["t1"] - s0["t0"]) / 3.0)) if s0["t1"] - s0["t0"] > 4.0 else 1
        step = (s0["t1"] - s0["t0"]) / n
        windows += [{**s0, "shot": s0["i"], "t0": round(s0["t0"] + k * step, 2), "t1": round(s0["t0"] + (k + 1) * step, 2)} for k in range(n)]
    for wi, s in enumerate(windows):
        s["i"] = wi
        dur = s["t1"] - s["t0"]
        ts = [s["t0"] + dur * f for f in ((0.5,) if dur < 0.8 else (0.25, 0.5, 0.75))]
        frames = [f for f in (grab(cap, t) for t in ts) if f is not None]
        if not frames:
            continue
        mid = frames[len(frames) // 2]
        fs = [faces(f) for f in frames]
        main = max((x[0] for x in fs if x), key=lambda f: f["h"], default=None)
        m = {"faces": fs[len(fs) // 2] or ([main] if main else []), "face_share": round(sum(1 for x in fs if x) / len(fs), 2),
             "shot_size": shot_size(main["h"] if main else None),
             "subject": None, "text": text_boxes(mid, ocr), "palette": palette(mid), "layout": layout(mid)}
        sx, sy = (main["x"], main["y"]) if main else saliency_centre(mid)
        m["subject"] = {"x": sx, "y": sy, "zone": zone(sx, sy), "by": "face" if main else "saliency"}
        speech = any(s["t0"] <= w["t0"] < s["t1"] for w in words)
        m["device_guess"] = device_guess(m, s.get("kind", ""), speech)
        m["said"] = " ".join(w["w"] for w in words if s["t0"] <= w["t0"] < s["t1"])
        shots.append({"i": s["i"], "shot": s["shot"], "t0": s["t0"], "t1": s["t1"], "measured": m, "director": {k: None for k in JUDGED}})
    cap.release()
    return {"id": d["id"], "shots": shots, "readability": readability(d), "summary": summary(shots)}


def readability(d: dict) -> list[dict]:
    """each text card: can it be read in the time it is on screen? (~4 words/s is the limit for a short line)"""
    out = []
    for c in d.get("text", {}).get("cards", []):
        on = max(0.2, c["t1"] - c["t0"])
        wps = c["words"] / on
        flags = (["too fast to read"] if c["words"] > 2 and wps > 4.5 else []) + (["small type"] if c.get("size", 1) < 0.035 else [])
        out.append({"t0": c["t0"], "t1": c["t1"], "text": c["text"], "words_per_s": round(wps, 1), "flags": flags})
    return out


def summary(shots: list[dict]) -> dict:
    if not shots:
        return {}
    dur = sum(s["t1"] - s["t0"] for s in shots) or 1
    by = lambda key: {k: round(sum(s["t1"] - s["t0"] for s in shots if key(s) == k) / dur, 2) for k in {key(s) for s in shots}}  # noqa: E731
    texts = [t for s in shots for t in s["measured"]["text"]]
    zones = {}
    for t in texts:
        zones[t["zone"]] = zones.get(t["zone"], 0) + 1
    return {"devices": by(lambda s: s["measured"]["device_guess"]), "shot_sizes": by(lambda s: s["measured"]["shot_size"]),
            "subject_zones": by(lambda s: s["measured"]["subject"]["zone"]),
            "text_zone": max(zones, key=zones.get) if zones else None,
            "text_height_median": round(float(np.median([t["h"] for t in texts])), 3) if texts else None,
            "text_case": ("upper" if texts and sum(t["case"] == "upper" for t in texts) > len(texts) / 2 else "mixed") if texts else None,
            "text_weight": max({t["weight"] for t in texts}, key=lambda w: sum(t["weight"] == w for t in texts)) if texts else None,
            "contrast_min": min((t["contrast"] for t in texts), default=None),
            "talking_head_share": round(sum(s["t1"] - s["t0"] for s in shots if "talking head" in s["measured"]["device_guess"]) / dur, 2)}


# ------------------------------------------------------------------------------------------------ the director's look
def director_sheet(rd: dict, video: Path, out: Path) -> Path:
    cap = cv2.VideoCapture(str(video))
    tiles = []
    for s in rd["shots"]:
        fr = grab(cap, (s["t0"] + s["t1"]) / 2)
        if fr is None:
            continue
        w = 220
        t = cv2.resize(fr, (w, int(w * fr.shape[0] / fr.shape[1])))
        cv2.rectangle(t, (0, 0), (w, 26), (0, 0, 0), -1)
        cv2.putText(t, f"#{s['i']}  {s['t0']:.1f}-{s['t1']:.1f}s", (6, 19), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1, cv2.LINE_AA)
        tiles.append(t)
    cap.release()
    if not tiles:
        raise SystemExit("no frames to draw")
    cols = 6 if tiles[0].shape[0] > tiles[0].shape[1] else 4
    h = max(t.shape[0] for t in tiles)
    tiles = [cv2.copyMakeBorder(t, 0, h - t.shape[0], 0, 0, cv2.BORDER_CONSTANT) for t in tiles]
    while len(tiles) % cols:
        tiles.append(np.zeros_like(tiles[0]))
    grid = np.vstack([np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)])
    cv2.imwrite(str(out), grid, [cv2.IMWRITE_JPEG_QUALITY, 82])
    return out


def ask(rd: dict, sheet: Path) -> str:
    """the director's questions, short: one line of measurements per shot, the five answers it needs"""
    lines = [f"Look at {sheet} (shots numbered). For each shot answer only what the numbers cannot: objects (what is in it),",
             f"device (one of: {', '.join(DEVICES)}, or your own words), type_style (font look: e.g. condensed bold sans, serif italic),",
             "composition (the idea: e.g. subject left third, ghost type behind), why (what this shot does for the viewer, a hypothesis).",
             'Write JSON {"shots": {"<i>": {' + ", ".join(f'"{k}": ...' for k in JUDGED) + "}}}"
             + f" and run vm see {rd['id']} --apply <file>.", ""]
    for s in rd["shots"]:
        m = s["measured"]
        tx = "; ".join(f"'{t['text'][:24]}' {t['zone']} h{t['h']} {t['weight']} c{t['contrast']}" for t in m["text"][:3])
        lines.append(f"#{s['i']} {s['t0']:.1f}-{s['t1']:.1f}s {m['device_guess']} | {m['shot_size']} | subject {m['subject']['zone']}"
                     + (f" | text {tx}" if tx else "") + (f" | said \"{m['said'][:60]}\"" if m["said"] else ""))
    return "\n".join(lines)


def apply_judgement(rd: dict, data: dict) -> list[str]:
    got = data.get("shots", data)
    by_i = {str(s["i"]): s for s in rd["shots"]}
    done, bad = [], []
    for i, ans in got.items():
        s = by_i.get(str(i))
        if s is None or not isinstance(ans, dict):
            bad.append(str(i))
            continue
        for k in JUDGED:
            if k in ans and ans[k] not in (None, ""):
                v = ans[k]
                s["director"][k] = [str(x) for x in v] if k == "objects" and isinstance(v, list) else str(v)
        done.append(str(i))
    if bad:
        raise SystemExit(f"no shot {', '.join(bad)} in {rd['id']} (shots: {', '.join(by_i)})")
    return done


def update_why(d_dir: Path, rd: dict) -> None:
    """why.md gets (or refreshes) a section with what the director sees, shot by shot: measured (m) or judged (d)"""
    f = d_dir / "why.md"
    NL = chr(10)
    old = f.read_text(encoding="utf-8") if f.exists() else f"# {rd['id']}" + NL
    a, b = "<!-- seen -->", "<!-- /seen -->"
    if a in old:
        old = old[:old.index(a)].rstrip() + NL + (old[old.index(b) + len(b):] if b in old else "")
    L = [a, "## What the director sees", "",
         "Measured (m) by vm see; judged (d) by the director's look at director_sheet.jpg. *Why* is a hypothesis.", "",
         "| shot | device | framing | words on screen | type | composition | why (hypothesis) |", "|---|---|---|---|---|---|---|"]
    for s_ in rd["shots"]:
        m, j = s_["measured"], s_["director"]
        t = sorted(m["text"], key=lambda x: -x["h"])[:1]
        words = f"{t[0]['zone']}, {round(t[0]['h'] * 100)}% h, {t[0]['weight']}, contrast {t[0]['contrast']}" if t else "none"
        L.append(f"| #{s_['i']} {s_['t0']:.1f}–{s_['t1']:.1f}s | {j['device'] + ' (d)' if j['device'] else m['device_guess'] + ' (m)'} | "
                 f"{m['shot_size']}, subject {m['subject']['zone']} | {words} | {j['type_style'] or '–'} | {j['composition'] or '–'} | {j['why'] or '–'} |")
    flags = [r for r in rd.get("readability", []) if r["flags"]]
    if flags:
        L += ["", "Readability: " + "; ".join(f"{r['t0']}s '{r['text'][:30]}' {', '.join(r['flags'])} ({r['words_per_s']} w/s)" for r in flags[:8])]
    open_ = [str(s_["i"]) for s_ in rd["shots"] if not s_["director"]["device"]]
    if open_:
        L += ["", f"Not yet judged: shots {', '.join(open_)}: vm see {rd['id']} --sheet"]
    L.append(b)
    f.write_text(old.rstrip() + NL + NL + NL.join(L) + NL, encoding="utf-8")


# ------------------------------------------------------------------------------------------------ cli
def see(sid: str, video: Path) -> dict:
    """measure a dissection's shots (keeping any director's answers) and refresh why.md: what vm dissect calls"""
    d_dir = root() / sid
    d = json.loads((d_dir / "dissection.json").read_text(encoding="utf-8"))
    rd = measure(d, video)
    rfile = d_dir / "reading.json"
    if rfile.exists():
        old = {(s_["t0"], s_["t1"]): s_["director"] for s_ in json.loads(rfile.read_text(encoding="utf-8"))["shots"]}
        for s_ in rd["shots"]:
            s_["director"] = old.get((s_["t0"], s_["t1"]), s_["director"])
    rfile.write_text(json.dumps(rd, indent=1, ensure_ascii=False), encoding="utf-8")
    update_why(d_dir, rd)
    return rd


def source_video(d: dict, given: str | None) -> Path:
    v = Path(given) if given else Path(str(d.get("source", "")))
    if not v.exists():
        raise SystemExit(f"the reference video is not on this computer ({v}): pass --video <file> (it is read, then not kept)")
    return v


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = list(argv if argv is not None else sys.argv[1:])
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    sid = args[0]
    d_dir = root() / sid
    d = json.loads((d_dir / "dissection.json").read_text(encoding="utf-8"))
    rfile = d_dir / "reading.json"
    opt = lambda k: args[args.index(k) + 1] if k in args else None  # noqa: E731
    if "--apply" in args:
        rd = json.loads(rfile.read_text(encoding="utf-8"))
        done = apply_judgement(rd, json.loads(Path(opt("--apply")).read_text(encoding="utf-8")))
        rfile.write_text(json.dumps(rd, indent=1, ensure_ascii=False), encoding="utf-8")
        update_why(d_dir, rd)
        print(json.dumps({"reading": str(rfile), "judged": done, "still_open": [s["i"] for s in rd["shots"] if not s["director"]["device"]]}))
        return
    if "--show" in args:
        rd = json.loads(rfile.read_text(encoding="utf-8"))
        for s in rd["shots"]:
            m, j = s["measured"], s["director"]
            print(f"#{s['i']:>2} {s['t0']:5.1f}-{s['t1']:5.1f}  {j['device'] or m['device_guess']:<26} {m['shot_size']:<17} {m['subject']['zone']:<14} {(j['why'] or '')[:60]}")
        print(json.dumps(rd["summary"], ensure_ascii=False))
        return
    if "--sheet" in args:
        rd = json.loads(rfile.read_text(encoding="utf-8")) if rfile.exists() else measure(d, source_video(d, opt("--video")))
        rfile.write_text(json.dumps(rd, indent=1, ensure_ascii=False), encoding="utf-8")
        print(ask(rd, director_sheet(rd, source_video(d, opt("--video")), d_dir / "director_sheet.jpg")))
        return
    rd = measure(d, source_video(d, opt("--video")))
    if rfile.exists():                                        # keep the director's answers over a re-measure
        old = {(s["t0"], s["t1"]): s["director"] for s in json.loads(rfile.read_text(encoding="utf-8"))["shots"]}
        for s in rd["shots"]:
            s["director"] = old.get((s["t0"], s["t1"]), s["director"])
    rfile.write_text(json.dumps(rd, indent=1, ensure_ascii=False), encoding="utf-8")
    update_why(d_dir, rd)
    print(json.dumps({"reading": str(rfile), "shots": len(rd["shots"]), "summary": rd["summary"]}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
