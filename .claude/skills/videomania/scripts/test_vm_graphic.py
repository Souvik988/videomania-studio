"""M5: the graphic explainer picks a scene mode per beat from the director's device and the words."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vm_graphic  # noqa: E402


def test_modes_from_devices_and_words():
    m = vm_graphic.mode_of
    assert m("title card (hook question)", "Most edits die", "hook") == "title"
    assert m("object reveal", "25 reels,", "proof") == "counter"          # a number said is a number shown
    assert m("mini chart (data metaphor)", "cuts on the beat", "method") == "chart"
    assert m("transition frame (swipe with sparkle)", "one voice", "method") == "swipe"
    assert m("text card", "This is Video Mania.", "payoff") == "payoff"
    assert m("graphic scene", "and lands every sound", "method") == "words"


def test_template_holds_every_mode():
    page = (vm_graphic.TPL / "scene.html").read_text(encoding="utf-8")
    for mode in ("title", "counter", "chart", "object", "payoff", "swipe"):
        assert f"S.mode === '{mode}'" in page, mode
    assert "window.film" in page and "frameReadsOverrides" in page
    assert vm_graphic.pose_for("payoff", "payoff") == "cheer"
    assert (vm_graphic.ME / "cheer.png").exists()
