"""M6 (CPU): a moving object is followed, recoloured and removed; the original is untouched; confidence is kept."""
from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vm_env  # noqa: E402
import vm_objects  # noqa: E402


def clip(path: Path):
    rng = np.random.default_rng(3)
    bg = cv2.GaussianBlur((rng.random((240, 320, 3)) * 255).astype(np.uint8), (0, 0), 3)
    bg = cv2.addWeighted(bg, 0.6, np.full_like(bg, (90, 140, 70)), 0.4, 0)
    w = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"mp4v"), 25, (320, 240))
    for k in range(40):
        f = bg.copy()
        x = 40 + 3 * k
        cv2.rectangle(f, (x, 90), (x + 50, 140), (30, 30, 220), -1)
        w.write(f)
    w.release()
    return bg


def frame(path: Path, i: int):
    cap = cv2.VideoCapture(str(path))
    cap.set(cv2.CAP_PROP_POS_FRAMES, i)
    ok, f = cap.read()
    cap.release()
    return f


def test_follow_recolor_and_remove(tmp_path, monkeypatch):
    monkeypatch.setattr(vm_env, "workbench", lambda: tmp_path)
    src = tmp_path / "src.mp4"
    bg = clip(src)
    before = src.read_bytes()
    info = vm_objects.run(src, 0.0, (40, 90, 50, 50), 1.4, "recolor", "#2040ff", "rec")
    assert info["frames"] >= 30 and info["confidence_mean"] > 0.6, info["confidence_mean"]
    k = 30
    f = frame(Path(info["files"]["edit"]), k)
    x = 40 + 3 * k
    patch = f[100:130, x + 10:x + 40].reshape(-1, 3).mean(axis=0)
    assert patch[0] > patch[2] + 40, patch                       # blue (BGR) now, not red
    outside = np.abs(f[10:60, 10:60].astype(int) - bg[10:60, 10:60].astype(int)).mean()
    assert outside < 12, outside                                  # the rest of the picture is untouched
    info2 = vm_objects.run(src, 0.0, (40, 90, 50, 50), 1.4, "remove", None, "rem")
    g = frame(Path(info2["files"]["edit"]), k)
    hole = g[100:130, x + 10:x + 40].astype(int)
    assert np.abs(hole - bg[100:130, x + 10:x + 40].astype(int)).mean() < 45   # filled from around, no red square
    assert hole[..., 2].mean() < 160
    assert info2["reconstructed"] is True
    assert src.read_bytes() == before                             # the original is never written
