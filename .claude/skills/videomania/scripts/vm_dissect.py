"""Dissect a video the way an engineer reads code: every shot, cut, camera move, effect, caption and sound, with
times, and why it holds attention. Then turn it into a recipe the production line can rebuild.

    vm dissect <video | url> [--id NAME] [--max-seconds 90]        -> <workbench>/dissections/<id>/
          dissection.json   the measured anatomy (shots, transitions, camera, effects, text, audio, alignment)
          why.md            the postmortem: the hook, the retention mechanics, what to copy, what not to
          recipe.json       a buildable recipe: beats, transitions, effects (fx_pass presets), caption style, sound
          sheet.jpg         one strip per shot (first / middle / last frame), for the director's eye
    vm dissect apply <id> <film>        put the recipe on a film: its beats retimed to the film's words, its effects as
                                        storyboard/fx_cues.json, its caption style as storyboard/captions_style.json
    vm dissect show <id>                the postmortem
    vm dissect compare <id> <render>    dissect your render and score it against the reference (what to close before delivery)
    vm dissect note <id> "..."          the director's eye on sheet.jpg (devices, fonts, objects, why): kept with the recipe

How it sees (no cloud, CPU): cuts and dissolves from colour-histogram change; flashes from luma jumps; camera moves
from sparse optical flow fitted to a similarity transform per step (zoom, pan, tilt, roll, handheld jitter, punch-ins);
chromatic splits from red/blue channel misalignment; motion energy; on-screen text with RapidOCR (words, position,
size, how long each card stays); speech words with faster-whisper; music tempo, beats and sound hits with librosa;
loudness with EBU R128. A url is downloaded with yt-dlp to a temporary folder and deleted after: only the anatomy is kept.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

FPS_A = 12.0          # analysis rate for cuts and motion
OCR_EVERY = 0.5       # seconds between text reads
SR = 22050


def sh(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def root() -> Path:
    d = vm_env.workbench() / "dissections"
    d.mkdir(parents=True, exist_ok=True)
    return d


def fetch(url: str, folder: Path, max_seconds: int) -> Path:
    out = folder / "src.mp4"
    r = sh([vm_env.venv_python(), "-m", "yt_dlp", "-q", "--no-warnings", "--no-playlist", "-f", "bv*[height<=720]+ba/b[height<=720]/bv*+ba/b",
            "--merge-output-format", "mp4", "--download-sections", f"*0-{max_seconds}", "-o", str(out), url], timeout=300)
    if r.returncode or not out.exists():
        raise SystemExit(f"could not download {url}: {(r.stderr or '')[-200:]}")
    return out


# ------------------------------------------------------------------------------------------------ picture
def read_frames(path: Path, limit: float):
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / FPS_A)))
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
                yield t, fr
        i += 1
    cap.release()


def hist(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    h = cv2.calcHist([hsv], [0, 1, 2], None, [16, 8, 8], [0, 180, 0, 256, 0, 256])
    return cv2.normalize(h, h).flatten()


def similarity(a, b):
    """scale, rotation (deg), tx, ty (in frame widths) from b to a, or None"""
    pts = cv2.goodFeaturesToTrack(a, 160, 0.01, 8)
    if pts is None or len(pts) < 12:
        return None
    nxt, st, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None, winSize=(21, 21), maxLevel=3)
    good = st.reshape(-1) == 1
    if good.sum() < 10:
        return None
    m, inl = cv2.estimateAffinePartial2D(pts[good], nxt[good], method=cv2.RANSAC, ransacReprojThreshold=2.0)
    if m is None:
        return None
    s = math.hypot(m[0, 0], m[1, 0])
    return {"scale": s, "rot": math.degrees(math.atan2(m[1, 0], m[0, 0])), "tx": m[0, 2] / a.shape[1], "ty": m[1, 2] / a.shape[0],
            "fit": float(inl.mean()) if inl is not None else 0.0}


def chroma_split(fr) -> float:
    """pixels between the red and blue channels (an RGB-split effect shows as several)"""
    b, _, r = cv2.split(cv2.resize(fr, (240, int(240 * fr.shape[0] / fr.shape[1]))).astype(np.float32))
    (dx, dy), resp = cv2.phaseCorrelate(b, r)
    return float(math.hypot(dx, dy)) if resp > 0.05 else 0.0


def analyse_picture(path: Path, limit: float):
    ts, hs, luma, energy, motion, split, thumbs = [], [], [], [], [], [], []
    prev_g = None
    for t, fr in read_frames(path, limit):
        small = cv2.resize(fr, (320, int(320 * fr.shape[0] / fr.shape[1])), interpolation=cv2.INTER_AREA)
        g = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        ts.append(t)
        hs.append(hist(small))
        luma.append(float(g.mean() / 255))
        energy.append(float(np.abs(g.astype(np.float32) - prev_g.astype(np.float32)).mean() / 255) if prev_g is not None else 0.0)
        motion.append(similarity(prev_g, g) if prev_g is not None else None)
        split.append(chroma_split(small))
        thumbs.append(small)
        prev_g = g
    return np.array(ts), hs, np.array(luma), np.array(energy), motion, np.array(split), thumbs


def is_graphic(fr) -> bool:
    """a designed frame (flat fills, type, shapes) vs a photograph: share of pixels with almost no local texture"""
    g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    grad = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
    return float((grad < 6).mean()) > 0.55


def find_cuts(ts, hs, luma):
    d = np.array([0.0] + [1 - float(cv2.compareHist(hs[i - 1], hs[i], cv2.HISTCMP_CORREL)) for i in range(1, len(hs))])
    med = float(np.median(d)); mad = float(np.median(np.abs(d - med))) + 1e-4
    hard = max(0.32, med + 10 * mad)
    cuts, flashes, dissolves = [], [], []
    for i in range(1, len(d)):
        dl = luma[i] - luma[i - 1]
        # a flash: a jump to (near) white or black that comes back within a few frames
        if abs(dl) > 0.22 and i + 4 < len(luma) and abs(luma[min(len(luma) - 1, i + 4)] - luma[i - 1]) < 0.15:
            flashes.append({"t": round(float(ts[i]), 2), "kind": "white" if dl > 0 else "black"})
        if d[i] > hard and (not cuts or ts[i] - cuts[-1]["t"] > 0.15):
            cuts.append({"t": round(float(ts[i]), 2), "strength": round(float(d[i]), 2), "kind": "cut"})
    # dissolves: a run of moderate change with no single hard step
    run = 0
    for i in range(1, len(d)):
        if med + 3 * mad < d[i] <= hard:
            run += 1
        else:
            if 5 <= run <= 24 and not any(abs(c["t"] - ts[i - run // 2]) < 0.5 for c in cuts):
                dissolves.append({"t": round(float(ts[i - run // 2]), 2), "dur": round(run / FPS_A, 2), "kind": "dissolve"})
            run = 0
    return cuts, dissolves, flashes


def shot_camera(motion_slice) -> dict:
    ms = [m for m in motion_slice if m and m["fit"] > 0.4]
    if len(ms) < 2:
        return {"move": "static", "zoom": 1.0, "pan": 0.0, "tilt": 0.0, "roll": 0.0, "jitter": 0.0, "punches": []}
    zoom = float(np.prod([m["scale"] for m in ms]))
    pan = float(sum(m["tx"] for m in ms)); tilt = float(sum(m["ty"] for m in ms)); roll = float(sum(m["rot"] for m in ms))
    tx = np.array([m["tx"] for m in ms]); jitter = float(np.std(np.diff(tx))) if len(tx) > 2 else 0.0
    move = "static"
    if zoom > 1.06:
        move = "push-in"
    elif zoom < 0.94:
        move = "pull-out"
    if abs(pan) > 0.15 and abs(pan) > abs(tilt):
        move = "pan " + ("left" if pan > 0 else "right") if move == "static" else move + " + pan"
    elif abs(tilt) > 0.15:
        move = "tilt " + ("up" if tilt > 0 else "down") if move == "static" else move + " + tilt"
    if abs(roll) > 6:
        move += " + roll"
    if jitter > 0.012:
        move += " (handheld)"
    return {"move": move, "zoom": round(zoom, 3), "pan": round(pan, 3), "tilt": round(tilt, 3), "roll": round(roll, 1), "jitter": round(jitter, 4)}


def punches(ts, motion):
    out = []
    for i, m in enumerate(motion):
        if m and m["fit"] > 0.4 and abs(math.log(max(1e-3, m["scale"]))) > 0.045:
            out.append({"t": round(float(ts[i]), 2), "kind": "zoom-punch" if m["scale"] > 1 else "zoom-out-punch", "amount": round(m["scale"], 3)})
        if m and m["fit"] > 0.4 and math.hypot(m["tx"], m["ty"]) > 0.08:
            out.append({"t": round(float(ts[i]), 2), "kind": "whip", "amount": round(math.hypot(m["tx"], m["ty"]), 3)})
    return out


def palette(thumbs):
    px = np.concatenate([t[::8, ::8].reshape(-1, 3) for t in thumbs[:: max(1, len(thumbs) // 40)]]).astype(np.float32)
    _, lab, cen = cv2.kmeans(px, 5, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    share = np.bincount(lab.flatten(), minlength=5) / len(lab)
    return [{"hex": "#%02x%02x%02x" % (int(c[2]), int(c[1]), int(c[0])), "share": round(float(s), 3)} for c, s in sorted(zip(cen, share), key=lambda x: -x[1])]


# ------------------------------------------------------------------------------------------------ text
def read_text(path: Path, limit: float):
    try:
        from rapidocr_onnxruntime import RapidOCR
    except ImportError:
        return [], "no OCR installed (pip install rapidocr-onnxruntime)"
    ocr = RapidOCR()
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    reads = []
    t = 0.0
    while t <= limit:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, fr = cap.read()
        if not ok:
            break
        h, w = fr.shape[:2]
        sc = 640 / max(h, w)
        small = cv2.resize(fr, (int(w * sc), int(h * sc)))
        res, _ = ocr(small)
        words = []
        for box, txt, conf in res or []:
            if conf < 0.6 or len(txt.strip()) < 2:
                continue
            xs = [p[0] for p in box]; ys = [p[1] for p in box]
            words.append({"text": txt.strip(), "x": round(float(np.mean(xs)) / small.shape[1], 3), "y": round(float(np.mean(ys)) / small.shape[0], 3),
                          "h": round((max(ys) - min(ys)) / small.shape[0], 3)})
        reads.append((round(t, 2), words))
        t += OCR_EVERY
    cap.release()
    # cards: consecutive reads with the same words
    cards = []
    for t, words in reads:
        key = " ".join(w["text"] for w in words)
        if cards and cards[-1]["text"] == key:
            cards[-1]["t1"] = t + OCR_EVERY
            continue
        if key:
            ys = [w["y"] for w in words]; hs_ = [w["h"] for w in words]
            cards.append({"t0": t, "t1": t + OCR_EVERY, "text": key, "words": len(key.split()), "y": round(float(np.mean(ys)), 2),
                          "size": round(float(np.max(hs_)), 3), "upper": sum(c.isupper() for c in key) > 0.6 * sum(c.isalpha() for c in key)})
    return cards, None


def text_techniques(cards) -> dict:
    """what the type does: builds word by word, counts up, holds"""
    builds = counters = 0
    nums = []
    for a, b in zip(cards, cards[1:]):
        aw, bw = a["text"].replace(" ", "").lower(), b["text"].replace(" ", "").lower()
        if len(bw) > len(aw) and bw.startswith(aw[: max(3, len(aw) - 2)]):
            builds += 1
        na = [float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*\.?\d*", a["text"])]
        nb = [float(x.replace(",", "")) for x in re.findall(r"\d[\d,]*\.?\d*", b["text"])]
        if na and nb and nb[0] > na[0] and len(str(int(nb[0]))) >= 3:
            counters += 1
            nums.append(nb[0])
    holds = [round(c["t1"] - c["t0"], 2) for c in cards]
    return {"word_by_word_builds": builds, "counting_numbers": counters, "counter_peak": max(nums) if nums else None,
            "card_hold_median": float(np.median(holds)) if holds else None}


# ------------------------------------------------------------------------------------------------ sound
def analyse_audio(path: Path, limit: float):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-t", str(limit), "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    if len(x) < SR:
        return {"has_audio": False}
    import librosa
    tempo, beats = librosa.beat.beat_track(y=x, sr=SR, units="time")
    on_env = librosa.onset.onset_strength(y=x, sr=SR)
    onsets = librosa.onset.onset_detect(onset_envelope=on_env, sr=SR, units="time", backtrack=False)
    strong = [float(t) for t, e in zip(onsets, on_env[librosa.time_to_frames(onsets, sr=SR)]) if e > np.percentile(on_env, 90)]
    words = []
    try:
        from faster_whisper import WhisperModel
        with tempfile.TemporaryDirectory() as d:
            wav = Path(d) / "a.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-t", str(limit), "-i", str(path), "-ac", "1", "-ar", "16000", str(wav)], check=True)
            segs, info = WhisperModel("small", device="cpu", compute_type="int8").transcribe(str(wav), word_timestamps=True, vad_filter=True, beam_size=1)
            for s_ in segs:
                for w in s_.words or []:
                    words.append({"w": w.word.strip(), "t0": round(w.start, 2), "t1": round(w.end, 2)})
    except Exception as e:                       # noqa: BLE001 - no speech model: the rest still stands
        words = []
        print(f"(speech not read: {e})", file=sys.stderr)
    speech = [(w["t0"], w["t1"]) for w in words]
    hits = [round(t, 2) for t in strong if not any(a - 0.05 <= t <= b + 0.05 for a, b in speech)]
    r = sh(["ffmpeg", "-v", "info", "-t", limit, "-i", path, "-af", "ebur128", "-vn", "-f", "null", "-"])
    m = re.search(r"I:\s+(-?[\d.]+) LUFS", r.stderr.split("Summary:")[-1])
    return {"has_audio": True, "bpm": round(float(np.atleast_1d(tempo)[0]), 1), "beats": [round(float(b), 2) for b in beats], "hits": hits[:200],
            "words": words, "speech_share": round(sum(b - a for a, b in speech) / (len(x) / SR), 3), "lufs": float(m.group(1)) if m else None}


# ------------------------------------------------------------------------------------------------ the postmortem
def near(t, times, tol=1.5 / FPS_A):
    return any(abs(t - x) <= tol for x in times)


def postmortem(d: dict) -> tuple[list[str], dict]:
    """why it holds attention: each claim tied to a measurement (no guessing about view counts)"""
    dur = d["duration"]; shots = d["shots"]; au = d["audio"]; cards = d["text"]["cards"]
    events = sorted([c["t"] for c in d["cuts"]] + [f["t"] for f in d["flashes"]] + [p["t"] for p in d["punches"]] + [c["t0"] for c in cards])
    gaps = np.diff([0.0] + events + [dur]) if events else np.array([dur])
    first = [e for e in events if e <= 1.0]
    m = {
        "asl": round(dur / max(1, len(shots)), 2),
        "interrupt_every": round(float(np.median(gaps)), 2),
        "longest_still": round(float(gaps.max()), 2),
        "first_second_events": len(first),
        "text_on_first_frame": bool(cards and cards[0]["t0"] <= 0.5),
        "sound_hit_at_open": bool(au.get("hits") and au["hits"][0] <= 0.5),
        "cuts_on_beat": round(sum(near(c["t"], au.get("beats", [])) for c in d["cuts"]) / max(1, len(d["cuts"])), 2) if au.get("beats") else None,
        "cuts_on_word": round(sum(near(c["t"], [w["t0"] for w in au.get("words", [])]) for c in d["cuts"]) / max(1, len(d["cuts"])), 2) if au.get("words") else None,
        "caption_cards_per_10s": round(len(cards) / dur * 10, 1),
        "loop": d.get("loop", 0.0),
    }
    why = []
    if m["first_second_events"] >= 2 or m["text_on_first_frame"]:
        why.append(f"HOOK: {m['first_second_events']} visual events in the first second" + (", text on the first frame" if m["text_on_first_frame"] else "") +
                   (", a sound hit at the open" if m["sound_hit_at_open"] else "") + ": the scroll stops before the viewer decides.")
    else:
        why.append(f"HOOK is soft: {m['first_second_events']} events in the first second. Copy the structure, but open harder (vm fx hook on frame 0).")
    why.append(f"PATTERN INTERRUPTS: something changes every {m['interrupt_every']} s (median); the longest unchanged stretch is {m['longest_still']} s." +
               (" That is under the ~3 s attention reset." if m["interrupt_every"] <= 3 else " Slow: it must hold by content, not editing."))
    if m["cuts_on_word"] is not None:
        why.append(f"CUT TO THE VOICE: {int(m['cuts_on_word'] * 100)}% of cuts land on a spoken word" + (f", {int(m['cuts_on_beat'] * 100)}% on a music beat" if m["cuts_on_beat"] is not None else "") + ".")
    if cards:
        why.append(f"WORDS ON SCREEN: {m['caption_cards_per_10s']} text cards per 10 s, {round(np.mean([c['words'] for c in cards]), 1)} words each, around y={round(np.mean([c['y'] for c in cards]), 2)}" +
                   (", UPPERCASE" if np.mean([c['upper'] for c in cards]) > 0.5 else "") + ": the video reads with the sound off.")
    tt = d["text"].get("techniques", {})
    if tt.get("word_by_word_builds", 0) >= 2:
        why.append(f"TYPE BUILDS WORD BY WORD ({tt['word_by_word_builds']} times): each new word is a new reason to keep watching; the sentence completes on the spoken word.")
    if tt.get("counting_numbers", 0) >= 1:
        why.append(f"A NUMBER COUNTS UP (to {int(tt['counter_peak']):,}): motion that carries meaning; the payoff is the final number.")
    moves = [s["camera"]["move"] for s in shots if s["camera"]["move"] != "static"]
    if moves:
        why.append(f"CAMERA: {len(moves)} of {len(shots)} shots move ({', '.join(sorted(set(moves))[:5])}); nothing sits still for long.")
    if d["punches"]:
        why.append(f"EMPHASIS: {len(d['punches'])} punch-ins / whips land the key moments.")
    if d["flashes"] or d["chroma"]:
        why.append(f"EFFECTS: {len(d['flashes'])} flashes, {len(d['chroma'])} RGB-split moments: used as accents, not wallpaper.")
    if m["loop"] > 0.8:
        why.append("LOOP: the last frame matches the first: replays count as watch time.")
    if au.get("lufs") is not None:
        why.append(f"SOUND: {au['lufs']} LUFS, {au.get('bpm')} BPM, {len(au.get('hits', []))} sound hits outside the speech.")
    return why, m


FX_FOR = {"zoom-punch": "zoom_punch", "zoom-out-punch": "zoom_blur", "whip": "whip_blur", "white": "flash_white", "black": "invert_flash", "rgb-split": "rgb_split", "dissolve": None}


def recipe_of(d: dict, m: dict) -> dict:
    dur = d["duration"]
    beats = [{"t0": s["t0"], "t1": s["t1"], "rel": [round(s["t0"] / dur, 4), round(s["t1"] / dur, 4)], "camera": s["camera"]["move"], "kind": s["kind"],
              "transition_in": s.get("transition_in", "cut")} for s in d["shots"]]
    fx = []
    for p in d["punches"]:
        fx.append({"rel": round(p["t"] / dur, 4), "fx": FX_FOR[p["kind"]], "why": f"{p['kind']} at {p['t']}s in the reference"})
    for f in d["flashes"]:
        fx.append({"rel": round(f["t"] / dur, 4), "fx": FX_FOR[f["kind"]], "why": f"{f['kind']} flash at {f['t']}s in the reference"})
    for c in d["chroma"]:
        fx.append({"rel": round(c["t"] / dur, 4), "fx": "rgb_split", "why": f"RGB split at {c['t']}s in the reference"})
    cards = d["text"]["cards"]
    caption = None
    if cards:
        caption = {"position": "top" if np.mean([c["y"] for c in cards]) < 0.33 else "center" if np.mean([c["y"] for c in cards]) < 0.66 else "bottom",
                   "words_per_card": round(float(np.mean([c["words"] for c in cards])), 1), "size": round(float(np.mean([c["size"] for c in cards])), 3),
                   "upper": bool(np.mean([c["upper"] for c in cards]) > 0.5), "cards_per_10s": m["caption_cards_per_10s"],
                   "animation": "word-by-word build" if d["text"].get("techniques", {}).get("word_by_word_builds", 0) >= 2 else "card swap",
                   "counter": bool(d["text"].get("techniques", {}).get("counting_numbers"))}
    return {"source": d["source"], "duration": dur, "format": d["format"], "pace": {"asl": m["asl"], "interrupt_every": m["interrupt_every"]},
            "beats": beats, "fx": sorted(fx, key=lambda x: x["rel"]), "captions": caption, "palette": d["palette"],
            "sound": {"bpm": d["audio"].get("bpm"), "lufs": d["audio"].get("lufs"), "hits_rel": [round(h / dur, 4) for h in d["audio"].get("hits", [])][:80]},
            "hook": {k: m[k] for k in ("first_second_events", "text_on_first_frame", "sound_hit_at_open")}}


def sheet(path: Path, shots, out: Path):
    cap = cv2.VideoCapture(str(path))
    rows = []
    for s in shots[:40]:
        cells = []
        for t in (s["t0"] + 0.05, (s["t0"] + s["t1"]) / 2, max(s["t0"], s["t1"] - 0.08)):
            cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
            ok, fr = cap.read()
            if ok:
                cells.append(cv2.resize(fr, (160, int(160 * fr.shape[0] / fr.shape[1]))))
        if not cells:
            continue
        h = max(c.shape[0] for c in cells)
        row = np.hstack([cv2.copyMakeBorder(c, 0, h - c.shape[0], 0, 0, cv2.BORDER_CONSTANT) for c in cells])
        label = np.zeros((h, 260, 3), np.uint8)
        for k, line in enumerate([f"#{s['i']}  {s['t0']:.2f}-{s['t1']:.2f}s", s["camera"]["move"], s["kind"], f"in: {s.get('transition_in', 'cut')}"]):
            cv2.putText(label, line[:30], (8, 22 + 22 * k), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (230, 230, 230), 1)
        rows.append(np.hstack([label, row]))
    cap.release()
    if rows:
        wmax = max(r.shape[1] for r in rows)
        cv2.imwrite(str(out), np.vstack([cv2.copyMakeBorder(r, 0, 2, 0, wmax - r.shape[1], cv2.BORDER_CONSTANT) for r in rows]), [cv2.IMWRITE_JPEG_QUALITY, 82])


def dissect(src: str, sid: str | None, max_seconds: int) -> Path:
    with tempfile.TemporaryDirectory() as tmp:
        path = fetch(src, Path(tmp), max_seconds) if re.match(r"https?://", src) else Path(src)
        info = vm_env.ffprobe(path)
        v = next(s for s in info["streams"] if s["codec_type"] == "video")
        dur = min(float(info["format"]["duration"]), max_seconds)
        sid = sid or re.sub(r"[^a-z0-9]+", "-", Path(src.split("?")[0]).stem.lower()).strip("-")[:40] or "video"
        out = root() / sid
        out.mkdir(parents=True, exist_ok=True)
        print(f"[1/4] picture: cuts, camera, effects ({dur:.1f}s)", file=sys.stderr)
        ts, hs, luma, energy, motion, split, thumbs = analyse_picture(path, dur)
        cuts, dissolves, flashes = find_cuts(ts, hs, luma)
        bounds = [0.0] + [c["t"] for c in cuts] + [dur]
        shots = []
        for i, (a, b) in enumerate(zip(bounds, bounds[1:])):
            if b - a < 0.05:
                continue
            sel = (ts >= a) & (ts < b)
            idx = np.where(sel)[0]
            cam = shot_camera([motion[j] for j in idx])
            e = float(energy[idx].mean()) if len(idx) else 0.0
            tin = "dissolve" if any(abs(x["t"] - a) < 0.6 for x in dissolves) else ("flash" if any(abs(f["t"] - a) < 0.2 for f in flashes) else "cut")
            shots.append({"i": i, "t0": round(a, 2), "t1": round(b, 2), "dur": round(b - a, 2), "camera": cam, "energy": round(e * 9, 3),
                          "kind": "graphic" if is_graphic(thumbs[idx[len(idx) // 2]] if len(idx) else thumbs[0]) else "photographic", "transition_in": tin if i else "open"})
        chroma = [{"t": round(float(ts[i]), 2), "px": round(float(split[i]), 1)} for i in range(len(split)) if split[i] > 2.5]
        loop = float(cv2.compareHist(hs[0], hs[-1], cv2.HISTCMP_CORREL)) if len(hs) > 2 else 0.0
        print("[2/4] text on screen", file=sys.stderr)
        cards, ocr_note = read_text(path, dur)
        print("[3/4] sound: words, beats, hits", file=sys.stderr)
        audio = analyse_audio(path, dur)
        d = {"id": sid, "source": src, "duration": round(dur, 2), "format": {"w": int(v["width"]), "h": int(v["height"])}, "shots": shots,
             "cuts": cuts, "dissolves": dissolves, "flashes": flashes, "punches": punches(ts, motion), "chroma": chroma[:200],
             "text": {"cards": cards, "note": ocr_note, "techniques": text_techniques(cards)}, "audio": audio, "palette": palette(thumbs), "loop": round(loop, 3)}
        print("[4/4] postmortem and recipe", file=sys.stderr)
        why, metrics = postmortem(d)
        d["metrics"] = metrics
        (out / "dissection.json").write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
        (out / "recipe.json").write_text(json.dumps(recipe_of(d, metrics), indent=1, ensure_ascii=False), encoding="utf-8")
        sheet(path, shots, out / "sheet.jpg")
        md = [f"# Dissection: {sid}", "", f"Source: {src}", f"{dur:.1f}s · {len(shots)} shots · {len(cuts)} cuts · {len(dissolves)} dissolves · {len(flashes)} flashes · "
              f"{len(d['punches'])} punches/whips · {len(cards)} text cards", "", "## Why it holds attention", *[f"- {w}" for w in why], "",
              "## Shot by shot", "| # | time | camera | kind | in | energy |", "|---|---|---|---|---|---|",
              *[f"| {s['i']} | {s['t0']}–{s['t1']}s | {s['camera']['move']} | {s['kind']} | {s['transition_in']} | {s['energy']} |" for s in shots], "",
              "## Text cards", *[f"- {c['t0']}–{c['t1']}s y={c['y']} {'UPPER ' if c['upper'] else ''}“{c['text'][:80]}”" for c in cards[:60]], "",
              "## Rebuild", f"vm dissect apply {sid} <film>   (beats, effects and caption style onto your film), then vm run <film> --from build",
              "The director looks at sheet.jpg before building: the numbers say when and how; the frames say what."]
        (out / "why.md").write_text("\n".join(md), encoding="utf-8")
        try:                                                   # the director's eyes, while the video is still here
            import vm_see
            vm_see.see(sid, path)
            print(f"[+] director's reading: reading.json (vm see {sid} --sheet for the director's look)", file=sys.stderr)
        except Exception as e:                                 # noqa: BLE001 - the dissection stands without it
            print(f"[!] no director's reading: {e}", file=sys.stderr)
    return out


# ------------------------------------------------------------------------------------------------ captions
def _ass_time(t: float) -> str:
    cs = int(round(t * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def _vtt_time(t: float) -> str:
    ms = int(round(max(0.0, t) * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}"


def director_emphasis(pr: Path) -> tuple[set, str]:
    """the director's emphasis words (vm story: storyboard/director_plan.json) by start time, and the accent colour"""
    f = pr / "storyboard" / "director_plan.json"
    if not f.exists():
        return set(), "#ffa530"
    dp = json.loads(f.read_text(encoding="utf-8"))
    return {round(float(e["t0"]), 2) for b in dp.get("beats", []) for e in b.get("emphasis", [])}, dp.get("accent", "#ffa530")


def write_vtt(cards, style: dict, size: int, H: int, path: Path, ref: str, W: int | None = None, em: set | None = None, accent: str = "#ffa530") -> None:
    """the same cards as an editable OpsGen caption track (SPEC: Captions): one cue per card, each word after its own
    timestamp, hidden until spoken (:future), popping in orange and settling to white (an animation from its timestamp)"""
    line = {"top": "16%", "center": "50%", "bottom": "80%"}[style.get("position", "bottom")]
    up = style.get("upper", False)
    out = ["WEBVTT", "", "STYLE",
           f"::cue {{ font-family: 'Arial Black', 'Inter', sans-serif; font-weight: 900; font-size: {round(size / min(W or H, H) * 100, 2)}cqmin; color: #ffffff;"
           " background: transparent; text-shadow: 0 0.4cqmin 1.2cqmin rgba(0,0,0,0.85); }",
           "::cue(:future) { opacity: 0; }",
           "::cue(c.w) { animation: vm-pop 0.45s ease-out both; }",
           f"@keyframes vm-pop {{ 0% {{ color: {accent}; transform: scale(1.12); }} 60% {{ color: {accent}; }} 100% {{ color: #ffffff; transform: scale(1); }} }}",
           f"::cue(c.w.em) {{ animation: vm-pop-em 0.5s ease-out both; }}",
           f"@keyframes vm-pop-em {{ 0% {{ color: #ffffff; transform: scale(1.25); }} 100% {{ color: {accent}; transform: scale(1); }} }}",
           "", f"NOTE built by vm dissect captions in the style of {ref}: edit the words, times and settings here or in Studio", ""]
    for i, card in enumerate(cards):
        end = cards[i + 1][0]["t0"] if i + 1 < len(cards) else card[-1]["t1"] + 0.4
        words = []
        for k, w in enumerate(card):
            txt = (w["w"].upper() if up else w["w"]).replace("<", "").replace(">", "")
            cls = "c.w.em" if em and round(w["t0"], 2) in em else "c.w"          # the director's emphasis: stays in the accent
            words.append(f"<{cls}>{txt}</c>" if k == 0 else f"<{_vtt_time(w['t0'])}><{cls}>{txt}</c>")
        out += [f"cap-{i + 1:03d}", f"{_vtt_time(card[0]['t0'])} --> {_vtt_time(end)} line:{line} position:50% align:center size:84%", " ".join(words), ""]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(out), encoding="utf-8")


def burn_captions(film: str, video: Path | None = None) -> dict:
    """the reference's caption style on this film's own words: cards of N words that build word by word (the newest word
    in the accent colour), at the reference's position and size; burned into the render in place"""
    pr = vm_env.workbench() / "OpenMontage" / "projects" / film
    style_f = pr / "storyboard" / "captions_style.json"
    if not style_f.exists():
        return {"captions": "no caption style for this film"}
    st = json.loads(style_f.read_text(encoding="utf-8"))
    d = json.loads((pr / "transcript" / "words.json").read_text(encoding="utf-8"))
    words = [{"w": w["word"].strip(), "t0": float(w["start"]), "t1": float(w["end"])} for w in (d.get("words", d) if isinstance(d, dict) else d) if w.get("word", "").strip()]
    video = video or pr / "renders" / f"{film}_fx.mp4"
    info = vm_env.ffprobe(video)
    v = next(x for x in info["streams"] if x["codec_type"] == "video")
    W, H = int(v["width"]), int(v["height"])
    n = max(1, min(5, round(st.get("words_per_card", 3))))
    dur_v = float(vm_env.ffprobe(pr / "renders" / f"{film}_fx.mp4")["format"]["duration"]) if (pr / "renders" / f"{film}_fx.mp4").exists() else max(1.0, words[-1]["t1"] if words else 1.0)
    tuning = json.loads((pr / "vm.json").read_text(encoding="utf-8")).get("tuning", {}) if (pr / "vm.json").exists() else {}
    # the reference's text-change rate (each build step is a change): reveal several words per step when the voice is faster
    target = float(st.get("cards_per_10s", 12)) * float(tuning.get("caption_rate", 1.0))
    step_words = max(1, round((len(words) / dur_v * 10) / max(1.0, target))) if st.get("animation") == "word-by-word build" else 1
    # fewer changes means larger reveals, and a card must hold at least two of them (else every card is one change and
    # the rate cannot fall below the card count): cards grow up to 6 words when the rate asks for it
    n = max(n, min(6, 2 * step_words if step_words > 1 else n))
    cards, cur = [], []
    for w in words:                                       # a card ends at n words or at a pause
        if cur and (len(cur) >= n or w["t0"] - cur[-1]["t1"] > 0.35):
            cards.append(cur); cur = []
        cur.append(w)
    if cur:
        cards.append(cur)
    size = int(max(0.035, min(0.075, st.get("size", 0.06) * 0.8)) * H)
    align, margin = {"top": (8, int(H * 0.16)), "center": (5, 0), "bottom": (2, int(H * 0.18))}[st.get("position", "bottom")]
    up = st.get("upper", False)
    build = st.get("animation") == "word-by-word build"
    lines = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "", "[V4+ Styles]",
             "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
             f"Style: Cap,Arial Black,{size},&H00FFFFFF,&H00FFFFFF,&H00101010,&H64000000,1,0,0,0,100,100,0,0,1,{max(2, size // 14)},{max(1, size // 28)},{align},{int(W * 0.08)},{int(W * 0.08)},{margin},1",
             "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    em, accent_hex = director_emphasis(pr)
    accent = "&H00%s%s%s&" % (accent_hex[5:7], accent_hex[3:5], accent_hex[1:3])   # ASS colours are BGR
    for ci, card in enumerate(cards):
        end = cards[ci + 1][0]["t0"] if ci + 1 < len(cards) else card[-1]["t1"] + 0.4
        steps = list(range(step_words - 1, len(card), step_words)) if build else [len(card) - 1]
        # a card shorter than one step still shows (it used to vanish: a lower caption rate burned nothing at all)
        if build and (not steps or steps[-1] != len(card) - 1):
            steps.append(len(card) - 1)
        for si, k in enumerate(steps):
            first = 0 if si == 0 else steps[si - 1] + 1
            t0 = card[first]["t0"] if build else card[0]["t0"]
            t1 = card[steps[si + 1] - (steps[si + 1] - k) + 1]["t0"] if build and si + 1 < len(steps) else end
            shown = [x["w"].upper() if up else x["w"] for x in card[: k + 1]]
            shown = ["{\\c" + accent + "}" + w_ + "{\\c&H00FFFFFF&}" if round(x["t0"], 2) in em else w_ for w_, x in zip(shown, card)]
            if build:
                shown[-1] = "{\\c" + accent + "\\fscx112\\fscy112\\t(0,120,\\fscx100\\fscy100)}" + shown[-1] + "{\\c&H00FFFFFF&}"
            lines.append(f"Dialogue: 0,{_ass_time(t0)},{_ass_time(max(t1, t0 + 0.08))},Cap,,0,0,0,,{' '.join(shown)}")
    if cards and not any(ln.startswith("Dialogue:") for ln in lines):
        raise SystemExit(f"captions: {len(cards)} cards but nothing to burn (step of {step_words} words): refusing a silent caption-less render")
    write_vtt(cards, st, size, H, pr / "storyboard" / "captions.vtt", st.get("from", "the reference"), W, em, accent_hex)
    clean = video.with_name(video.stem + "_clean.mp4")      # the editor gets the picture without burned words
    shutil.copy2(video, clean)
    ass = pr / "storyboard" / "captions.ass"
    ass.write_text("\n".join(lines) + "\n", encoding="utf-8")
    tmp = video.with_name(video.stem + ".captioned.mp4")
    esc = ass.as_posix().replace(":", "\\:")
    r = sh(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"ass='{esc}'", "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", tmp])
    if r.returncode:
        raise SystemExit("captions: " + r.stderr[-300:])
    tmp.replace(video)
    return {"captions": len(cards), "words": len(words), "style": st.get("animation"), "position": st.get("position"), "file": str(ass)}


# ------------------------------------------------------------------------------------------------ compare
KEYS = [("interrupt_every", "s between changes", "lower"), ("asl", "s average shot", "near"), ("first_second_events", "events in the 1st second", "higher"),
        ("caption_cards_per_10s", "text cards / 10 s", "near"), ("cuts_on_word", "cuts on a word", "higher"), ("text_on_first_frame", "text on frame 0", "same")]


PICTURE_KEYS = {"asl", "interrupt_every", "first_second_events", "cuts_on_word"}


def compare(ref_id: str, video: str, out_id: str | None = None, picture: str | None = None, words_file: str | None = None) -> dict:
    """dissect a render and score it against the reference it copies: each gap with what to change. `picture` is the
    same render without its burned captions: the edit (cuts, shot lengths, cuts on words) is measured there, so our own
    caption pops are not counted as cuts; the words on screen are measured on the captioned render"""
    ref = json.loads((root() / ref_id / "dissection.json").read_text(encoding="utf-8"))["metrics"]
    got_dir = dissect(video, out_id or f"{ref_id}-check", 90)
    got = json.loads((got_dir / "dissection.json").read_text(encoding="utf-8"))["metrics"]
    if picture and Path(picture).exists():
        pic = json.loads((dissect(picture, (out_id or f"{ref_id}-check") + "-picture", 90) / "dissection.json").read_text(encoding="utf-8"))["metrics"]
        got.update({k: pic[k] for k in PICTURE_KEYS if k in pic})
        got["picture_text_per_10s"] = pic.get("caption_cards_per_10s")   # text the footage carries before our captions
    if words_file and Path(words_file).exists():            # the film's own transcript: exact, unlike re-hearing the mix
        wd = json.loads(Path(words_file).read_text(encoding="utf-8"))
        starts = [float(w["start"]) for w in (wd.get("words", wd) if isinstance(wd, dict) else wd)]
        src = json.loads(((root() / ((out_id or f"{ref_id}-check") + ("-picture" if picture and Path(picture).exists() else ""))) / "dissection.json").read_text(encoding="utf-8"))
        cuts = [c["t"] for c in src["cuts"]]
        if cuts and starts:
            got["cuts_on_word"] = round(sum(near(c, starts) for c in cuts) / len(cuts), 2)
    rows, gaps = [], []
    for k, label, want in KEYS:
        a, b = ref.get(k), got.get(k)
        if a is None or b is None:
            continue
        fine = (b <= a * 1.25 if want == "lower" else b >= a * 0.8 if want == "higher" else bool(a) == bool(b) if want == "same" else abs(b - a) <= max(0.25 * abs(a), 0.3))
        rows.append({"metric": label, "reference": a, "yours": b, "ok": bool(fine)})
        if not fine:
            gaps.append(f"{label}: reference {a}, yours {b}")
    score = round(sum(r["ok"] for r in rows) / max(1, len(rows)), 2)
    return {"reference": ref_id, "render": str(video), "picture": picture, "score": score, "rows": rows, "gaps": gaps,
            "picture_text_per_10s": got.get("picture_text_per_10s")}


# ------------------------------------------------------------------------------------------------ apply
def apply(sid: str, film: str) -> dict:
    rec = json.loads((root() / sid / "recipe.json").read_text(encoding="utf-8"))
    p = vm_env.workbench() / "OpenMontage" / "projects" / film
    words = []
    wj = p / "transcript" / "words.json"
    if wj.exists():
        d = json.loads(wj.read_text(encoding="utf-8"))
        words = [float(w["start"]) for w in (d.get("words", d) if isinstance(d, dict) else d)]
    voice = p / json.loads((p / "vm.json").read_text(encoding="utf-8")).get("voice", "input/vo.wav") if (p / "vm.json").exists() else None
    dur = float(vm_env.ffprobe(voice)["format"]["duration"]) if voice and voice.exists() else rec["duration"]
    tuning = json.loads((p / "vm.json").read_text(encoding="utf-8")).get("tuning", {}) if (p / "vm.json").exists() else {}
    tol = float(tuning.get("snap", 0.6))
    snap = lambda t: min(words, key=lambda w: abs(w - t)) if words and min(abs(w - t) for w in words) < tol else t
    beats = [{"t0": round(snap(b["rel"][0] * dur), 2), "t1": round(snap(b["rel"][1] * dur), 2), "camera": b["camera"], "transition_in": b["transition_in"]} for b in rec["beats"]]
    min_beat = float(tuning.get("min_beat", 0.0))
    if min_beat:                                          # merge beats shorter than the tuned minimum into the next
        merged = []
        for b in beats:
            if merged and merged[-1]["t1"] - merged[-1]["t0"] < min_beat:
                merged[-1]["t1"] = b["t1"]
            else:
                merged.append(dict(b))
        beats = merged
    cues = [{"t": 0.0, "fx": "glitch_hook" if not rec["hook"]["sound_hit_at_open"] else "flash_zoom_hook", "amount": 1.0, "why": f"hook (the reference had {rec['hook']['first_second_events']} events in its first second)"}]
    last = 0.0
    if tuning.get("hook_boost"):                          # the correction loop asked for a harder open
        cues.append({"t": 0.45, "fx": "zoom_punch", "amount": 1.0, "why": "second hook event in the first second (correction loop)"})
        last = 0.45
    for f in rec["fx"]:
        t = round(snap(f["rel"] * dur), 3)
        if f["fx"] and t - last >= 0.9 and 0.3 < t < dur - 0.4:
            cues.append({"t": t, "fx": f["fx"], "amount": 0.9, "why": f["why"]})
            last = t
    (p / "storyboard").mkdir(parents=True, exist_ok=True)
    (p / "storyboard" / "fx_cues.json").write_text(json.dumps({"cues": cues, "from_recipe": sid}, indent=1), encoding="utf-8")
    (p / "storyboard" / "recipe_beats.json").write_text(json.dumps({"from": sid, "beats": beats}, indent=1), encoding="utf-8")
    if rec.get("captions"):
        (p / "storyboard" / "captions_style.json").write_text(json.dumps({"from": sid, **rec["captions"]}, indent=1), encoding="utf-8")
    return {"film": film, "recipe": sid, "beats": len(beats), "effects": len(cues), "captions": rec.get("captions"), "files": ["storyboard/fx_cues.json", "storyboard/recipe_beats.json"]}


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = list(sys.argv[1:] if argv is None else argv)
    if args[:1] == ["apply"]:
        if len(args) < 3:
            raise SystemExit("usage: vm dissect apply <id> <film>")
        print(json.dumps(apply(args[1], args[2]), indent=1, ensure_ascii=False))
        return
    if args[:1] == ["captions"]:
        print(json.dumps(burn_captions(args[1]), indent=1, ensure_ascii=False))
        return
    if args[:1] == ["compare"]:
        if len(args) < 3:
            raise SystemExit("usage: vm dissect compare <reference id> <your render.mp4> [--picture <same render without captions>]")
        pic = args[args.index("--picture") + 1] if "--picture" in args else None
        wf = args[args.index("--words") + 1] if "--words" in args else None
        print(json.dumps(compare(args[1], args[2], picture=pic, words_file=wf), indent=1, ensure_ascii=False))
        return
    if args[:1] == ["note"]:
        if len(args) < 3:
            raise SystemExit('usage: vm dissect note <id> "what the eye sees (devices, fonts, objects, why it works)"')
        folder = root() / args[1]
        rec = json.loads((folder / "recipe.json").read_text(encoding="utf-8"))
        rec.setdefault("director_notes", []).append(args[2])
        (folder / "recipe.json").write_text(json.dumps(rec, indent=1, ensure_ascii=False), encoding="utf-8")
        with (folder / "why.md").open("a", encoding="utf-8") as f:
            f.write(f"\n- DIRECTOR: {args[2]}\n")
        print(json.dumps({"id": args[1], "notes": rec["director_notes"]}, ensure_ascii=False))
        return
    if args[:1] == ["show"]:
        print((root() / args[1] / "why.md").read_text(encoding="utf-8"))
        return
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source", help="a video file or a url")
    ap.add_argument("--id")
    ap.add_argument("--max-seconds", type=int, default=90)
    a = ap.parse_args(args)
    out = dissect(a.source, a.id, a.max_seconds)
    d = json.loads((out / "dissection.json").read_text(encoding="utf-8"))
    print(json.dumps({"id": d["id"], "folder": str(out), "shots": len(d["shots"]), "cuts": len(d["cuts"]), "text_cards": len(d["text"]["cards"]),
                      "words": len(d["audio"].get("words", [])), "metrics": d["metrics"], "why": str(out / "why.md"), "sheet": str(out / "sheet.jpg")}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
