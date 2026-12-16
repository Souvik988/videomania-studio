"""Edit an object inside footage: select it once, it is followed, cut out each frame, then recoloured or removed.

    vm object <video> --at <s> --box x,y,w,h [--until <s>] (--recolor <#hex|hue:+deg> | --remove) [--id name]

A CPU pipeline for this machine (no GPU, ~1 GB free): the box (pixels of the source frame at --at) is followed with
OpenCV's ViT tracker (MIL when its model is missing); each frame GrabCut cuts the object's shape inside the tracked
box; the mask is feathered and checked against the frame before (IoU) for a confidence per frame. Recolour shifts the
object's hue toward a colour (keeping its shading); remove fills it from around (Telea inpainting on a padded crop).
Nothing is overwritten: <workbench>/edits/<id>/ keeps edit.mp4 (the edited stretch, to lay over the original on a track
above), mask.mp4, and edit.json (source, times, box, operation, per-frame confidence, frames that need a look). The
reconstructed pixels are marked as reconstructed in edit.json. Quality is CPU-grade: thin or fast objects, large
occlusions and big removals are listed as unresolved rather than hidden; SAM 2 / ProPainter would do better on a GPU.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

VIT = vm_env.workbench() / "models" / "object_tracking_vittrack_2023sep.onnx"


def tracker():
    if VIT.exists():
        p = cv2.TrackerVit_Params()
        p.net = str(VIT)
        return cv2.TrackerVit_create(p), "vit"
    return cv2.TrackerMIL_create(), "mil"


def cut(frame, box) -> np.ndarray:
    """the object's shape inside its box (GrabCut seeded by the box), 0..1 float, feathered"""
    h, w = frame.shape[:2]
    x, y, bw, bh = [int(round(v)) for v in box]
    pad = max(12, int(0.25 * max(bw, bh)))                 # GrabCut learns the background from this margin
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(w, x + bw + pad), min(h, y + bh + pad)
    crop = frame[y0:y1, x0:x1]
    m = np.zeros(crop.shape[:2], np.uint8)
    rect = (min(pad, x - x0) + 1, min(pad, y - y0) + 1, max(2, bw - 2), max(2, bh - 2))
    try:
        cv2.grabCut(crop, m, rect, np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64), 3, cv2.GC_INIT_WITH_RECT)
        fg = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 1, 0).astype(np.uint8)
    except cv2.error:
        fg = np.zeros(crop.shape[:2], np.uint8)
        fg[rect[1]:rect[1] + rect[3], rect[0]:rect[0] + rect[2]] = 1
    if fg.sum() < 0.05 * bw * bh:                             # an empty cut: the tracked box's ellipse instead
        fg = np.zeros(crop.shape[:2], np.uint8)
        cv2.ellipse(fg, (rect[0] + rect[2] // 2, rect[1] + rect[3] // 2), (rect[2] // 2, rect[3] // 2), 0, 0, 360, 1, -1)
    full = np.zeros((h, w), np.float32)
    k = max(3, (max(bw, bh) // 40) | 1)
    full[y0:y1, x0:x1] = cv2.GaussianBlur(fg.astype(np.float32), (k, k), 0)
    return full


def recolor(frame, mask, target: str) -> np.ndarray:
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV).astype(np.float32)
    if target.startswith("hue:"):
        hsv[..., 0] = (hsv[..., 0] + float(target[4:]) / 2) % 180
    else:
        r, g, b = (int(target.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
        th, ts, _ = cv2.cvtColor(np.uint8([[[b, g, r]]]), cv2.COLOR_BGR2HSV)[0, 0].astype(np.float32)
        hsv[..., 0] = th
        hsv[..., 1] = np.maximum(hsv[..., 1], ts * 0.85)            # a grey object takes the colour too
    out = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    a = mask[..., None]
    return (out * a + frame.astype(np.float32) * (1 - a)).astype(np.uint8)


def remove(frame, mask) -> np.ndarray:
    hard = (mask > 0.3).astype(np.uint8) * 255
    if not hard.any():
        return frame
    hard = cv2.dilate(hard, np.ones((7, 7), np.uint8))
    ys, xs = np.nonzero(hard)
    pad = 40
    y0, y1, x0, x1 = max(0, ys.min() - pad), min(frame.shape[0], ys.max() + pad), max(0, xs.min() - pad), min(frame.shape[1], xs.max() + pad)
    out = frame.copy()
    out[y0:y1, x0:x1] = cv2.inpaint(frame[y0:y1, x0:x1], hard[y0:y1, x0:x1], 6, cv2.INPAINT_TELEA)
    return out


def look_of(frame, mask):
    """the object's colours (hue x saturation histogram inside its mask): what it looks like"""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    m = (mask > 0.5).astype(np.uint8)
    if m.sum() < 20:
        return None
    hist = cv2.calcHist([hsv], [0, 1], m, [24, 16], [0, 180, 0, 256])
    return cv2.normalize(hist, hist).flatten()


def iou(a, b) -> float:
    a, b = a > 0.5, b > 0.5
    u = (a | b).sum()
    return float((a & b).sum() / u) if u else 0.0


def run(video: Path, at: float, box: tuple, until: float | None, op: str, target: str | None, eid: str) -> dict:
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = cap.get(cv2.CAP_PROP_FRAME_COUNT) / fps
    until = min(total, until if until else at + 5.0)
    cap.set(cv2.CAP_PROP_POS_MSEC, at * 1000)
    ok, first = cap.read()
    if not ok:
        raise SystemExit(f"no frame at {at}s")
    H, W = first.shape[:2]
    out_dir = vm_env.workbench() / "edits" / eid
    out_dir.mkdir(parents=True, exist_ok=True)
    four = cv2.VideoWriter_fourcc(*"mp4v")
    ev = cv2.VideoWriter(str(out_dir / "edit.raw.mp4"), four, fps, (W, H))
    mv = cv2.VideoWriter(str(out_dir / "mask.raw.mp4"), four, fps, (W, H), isColor=False)
    tr, kind = tracker()
    tr.init(first, tuple(int(v) for v in box))
    frames, prev, fr, t, cur = [], None, first, at, tuple(box)
    while fr is not None and t <= until + 1e-6:
        if frames:
            ok_t, nb = tr.update(fr)
            score = float(tr.getTrackingScore()) if kind == "vit" else (1.0 if ok_t else 0.0)
            if ok_t and nb[2] > 2 and nb[3] > 2:
                cur = nb
        else:
            score = 1.0
        mask = cut(fr, cur)
        steady = iou(mask, prev) if prev is not None else 1.0
        lk = look_of(fr, mask)
        if not frames:
            ref_look, ref_area = lk, max(1e-4, float((mask > 0.5).mean()))
        same = float(cv2.compareHist(ref_look, lk, cv2.HISTCMP_CORREL)) if lk is not None and ref_look is not None else 0.0
        size = float((mask > 0.5).mean()) / ref_area
        # confidence: the tracker's score, the shape's steadiness, and still looking like the object it was (a drift onto
        # something else changes its colours or its size)
        conf = 1.0 if not frames else round(max(0.0, min(score, 0.5 + 0.5 * steady, same, 1.0 if 0.4 < size < 2.5 else 0.3)), 3)
        if conf < 0.45:
            edited = fr                                       # unsure: leave the frame as it was (listed as unresolved)
        else:
            edited = recolor(fr, mask, target) if op == "recolor" else remove(fr, mask)
        ev.write(edited)
        mv.write((np.clip(mask, 0, 1) * 255).astype(np.uint8))
        frames.append({"t": round(t, 3), "box": [int(v) for v in cur], "confidence": conf, "area": round(float((mask > 0.5).mean()), 4),
                       "looks_same": round(same, 2), "edited": conf >= 0.45})
        prev = mask
        ok, fr = cap.read()
        fr = fr if ok else None
        t += 1 / fps
    cap.release(); ev.release(); mv.release()
    for name in ("edit", "mask"):                                 # browser-playable H.264
        vm_env.run(["ffmpeg", "-v", "error", "-y", "-i", str(out_dir / f"{name}.raw.mp4"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", "16", "-preset", "veryfast", str(out_dir / f"{name}.mp4")])
        (out_dir / f"{name}.raw.mp4").unlink(missing_ok=True)
    weak = [f["t"] for f in frames if not f["edited"]]
    info = {"id": eid, "source": str(video), "at": at, "until": round(t - 1 / fps, 3), "fps": fps, "box": list(box), "operation": op,
            "target": target, "tracker": kind, "frames": len(frames), "confidence_mean": round(float(np.mean([f["confidence"] for f in frames])), 3),
            "unresolved": weak, "reconstructed": op == "remove", "per_frame": frames,
            "lay_over": f'{{"op":"add","src":"assets/edits/{eid}.mp4","at":<film time of {at}s>,"track":"new-top"}} (copy edit.mp4 to assets/edits/)',
            "files": {"edit": str(out_dir / "edit.mp4"), "mask": str(out_dir / "mask.mp4")}}
    (out_dir / "edit.json").write_text(json.dumps(info, indent=1), encoding="utf-8")
    return info


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--at", type=float, required=True)
    ap.add_argument("--box", required=True, help="x,y,w,h in source pixels at --at")
    ap.add_argument("--until", type=float)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--recolor", help="#rrggbb or hue:+deg")
    g.add_argument("--remove", action="store_true")
    ap.add_argument("--id")
    a = ap.parse_args(argv)
    box = tuple(float(v) for v in a.box.split(","))
    eid = a.id or re.sub(r"[^a-z0-9]+", "-", f"{Path(a.video).stem[:24]}-{a.at:g}-{'remove' if a.remove else 'recolor'}".lower()).strip("-")
    info = run(Path(a.video), a.at, box, a.until, "remove" if a.remove else "recolor", a.recolor, eid)
    print(json.dumps({k: v for k, v in info.items() if k != "per_frame"}, indent=1))


if __name__ == "__main__":
    main()
