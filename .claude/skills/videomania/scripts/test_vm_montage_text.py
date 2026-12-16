"""The montage avoids source windows that show words (stock captions, titles, watermarks)."""
from __future__ import annotations

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vm_montage  # noqa: E402


class FakeText:
    """reel a.mp4 shows words everywhere, b.mp4 only after 5 s"""
    def window(self, file, t0, L):
        return 1.0 if file == "a.mp4" or t0 + L > 5 else 0.0


def test_text_light_windows_win():
    bank = [{"reel": "a", "file": "a.mp4", "t0": 0.0, "t1": 8.0, "energy": 0.5, "light": 0.5, "description": ""},
            {"reel": "b", "file": "b.mp4", "t0": 0.0, "t1": 8.0, "energy": 0.5, "light": 0.5, "description": ""}]
    fresh = lambda: [{"i": k, "t0": k * 1.5, "t1": k * 1.5 + 1.5, "long": 0.2, "words": "x"} for k in range(2)]  # noqa: E731
    got = vm_montage.choose(fresh(), bank, ["a", "b"], 3, random.Random(1), soft={"a.mp4": [], "b.mp4": []}, text=FakeText())
    assert got[0]["file"] == "b.mp4" and got[0]["src_out"] <= 5.0, got[0]
    assert got[0]["source_text"] == 0.0
    plain = vm_montage.choose(fresh(), bank, ["a", "b"], 3, random.Random(1), soft={"a.mp4": [], "b.mp4": []})
    assert "source_text" not in plain[0]


def test_text_window_scoring(tmp_path):
    tm = vm_montage.TextMap(tmp_path, tmp_path / "textmap.json")
    tm.data = {"r.mp4": {"0": 0.0, "1": 0.2, "2": 0.0}}
    assert tm.window("r.mp4", 0.0, 0.9) == 0.0
    assert tm.window("r.mp4", 0.5, 1.0) > 0.4             # half its seconds show a lot of words
    tm.dirty = True
    tm.save()
    assert (tmp_path / "textmap.json").exists()
