"""M4 tests: the director's eyes (vm_see) and story map (vm_story), on synthetic frames and a made-up reference."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vm_env  # noqa: E402
import vm_see  # noqa: E402
import vm_story  # noqa: E402


def test_type_contrast_and_weight():
    img = np.zeros((60, 240, 3), np.uint8)
    cv2.putText(img, "BOLD", (8, 50), cv2.FONT_HERSHEY_SIMPLEX, 1.8, (255, 255, 255), 9)
    ys, xs = np.nonzero(img[..., 0])
    img = img[max(0, ys.min() - 3): ys.max() + 4, max(0, xs.min() - 3): xs.max() + 4]   # a tight box, as OCR gives
    ratio, stroke, weight = vm_see.contrast_and_weight(img)
    assert ratio > 15, ratio                                   # white on black: ~21:1
    assert weight in ("bold", "black"), (weight, stroke)
    grey = np.full((60, 240, 3), 120, np.uint8)
    cv2.putText(grey, "thin", (8, 45), cv2.FONT_HERSHEY_SIMPLEX, 1.4, (150, 150, 150), 1)
    ratio2, _, weight2 = vm_see.contrast_and_weight(grey)
    assert ratio2 < 2, ratio2                                  # grey on grey: unreadable
    assert weight2 in ("light", "regular"), weight2


def test_framing_words():
    assert vm_see.shot_size(0.5) == "extreme close-up"
    assert vm_see.shot_size(0.3) == "close-up"
    assert vm_see.shot_size(0.1) == "medium shot"
    assert vm_see.shot_size(None) == "no face"
    assert vm_see.zone(0.2, 0.8) == "bottom left"
    m = {"faces": [{"h": 0.09}], "face_share": 1.0, "text": [], "layout": {"split_seam": False}}
    assert vm_see.device_guess(m, "footage", True) == "talking head"
    m2 = {"faces": [], "text": [{"text": "35,000", "digits": True, "h": 0.09, "w": 0.4, "zone": "middle centre"}], "layout": {"split_seam": False}}
    assert vm_see.device_guess(m2, "graphic", True) == "big number / stat"


def test_roles_and_emphasis():
    ws, t = [], 0.0
    for w in "Did you know? Most edits die fast. But 25 reels change that. Follow for more.".split():
        ws.append({"w": w, "t0": t, "t1": t + 0.3}); t += 0.32
    phs = vm_story.phrases(ws)
    roles = [vm_story.role_of(p["text"], (k + 0.5) / len(phs), k == 0, k == len(phs) - 1)[0] for k, p in enumerate(phs)]
    assert roles[0] == "hook" and roles[-1] == "cta", roles
    assert "turn" in roles, roles                              # "But 25 reels..." turns (turn wins over the number)
    num = next(p for p in phs if "25" in p["text"])
    assert vm_story.emphasis(num)[0]["w"] == "25"


def test_story_maps_jobs_and_explains(tmp_path, monkeypatch):
    monkeypatch.setattr(vm_env, "workbench", lambda: tmp_path)
    ref = tmp_path / "dissections" / "ref"
    ref.mkdir(parents=True)
    words, t = [], 0.0
    for w in "Did you know? Your brain makes 35,000 decisions. Follow for more.".split():
        words.append({"w": w, "t0": round(t, 2), "t1": round(t + 0.3, 2)}); t += 0.35
    shots = [{"i": 0, "t0": 0.0, "t1": 1.2, "kind": "graphic", "camera": {"move": "push-in"}},
             {"i": 1, "t0": 1.2, "t1": 3.2, "kind": "graphic", "camera": {"move": "static"}},
             {"i": 2, "t0": 3.2, "t1": 4.5, "kind": "graphic", "camera": {"move": "static"}}]
    (ref / "dissection.json").write_text(json.dumps({"id": "ref", "duration": 4.5, "shots": shots, "cuts": [{"t": 1.2}, {"t": 3.2}],
                                                     "text": {"cards": []}, "audio": {"words": words, "hits": [1.3]},
                                                     "metrics": {"cuts_on_word": 0.8}}))
    def rd(i, t0, t1, dev, txt):
        return {"i": i, "shot": i, "t0": t0, "t1": t1, "director": {"device": dev, "objects": None, "type_style": "heavy sans", "composition": None, "why": f"{dev} works"},
                "measured": {"text": txt, "shot_size": "no face", "subject": {"zone": "middle centre"}, "device_guess": dev, "palette": [{"hex": "#ff7a00", "share": 0.2}]}}
    (ref / "reading.json").write_text(json.dumps({"shots": [rd(0, 0.0, 1.2, "title card", []),
                                                           rd(1, 1.2, 3.2, "big number / stat", [{"text": "35,000", "h": 0.1, "zone": "middle centre", "case": "mixed", "weight": "bold"}]),
                                                           rd(2, 3.2, 4.5, "end card", [])], "summary": {}}))
    film = tmp_path / "OpenMontage" / "projects" / "f"
    (film / "transcript").mkdir(parents=True)
    fw, t = [], 0.0
    for w in "Most edits die young. Hours opens with a hook. 25 reels, one voice. Follow along.".split():
        fw.append({"word": w, "start": round(t, 2), "end": round(t + 0.3, 2)}); t += 0.35
    (film / "transcript" / "words.json").write_text(json.dumps({"words": fw}))
    r = vm_story.plan("f", "ref")
    by = {b["text"]: b for b in r["beats"]}
    hook = r["beats"][0]
    assert hook["role"] == "hook" and hook["ref"]["device"] == "title card"
    num = next(b for b in r["beats"] if "25" in b["text"])
    assert num["ref"]["device"] == "big number / stat"
    plain = next(b for b in r["beats"] if "Hours" in b["text"])
    assert plain["ref"]["device"] != "big number / stat", "a phrase without a number never gets a number card"
    assert r["accent"] == "#ff7a00"
    md = (film / "storyboard" / "plan.md").read_text(encoding="utf-8")
    assert "ref 1.2" in md or "ref 1." in md and "s (shot #1" in md
    assert all(d_["why"] for b in r["beats"] for d_ in b["decisions"]), "every decision has its reason"
    assert by and "hypothesis" in md


def test_why_section_is_replaced_not_stacked(tmp_path):
    rd = {"id": "x", "shots": [{"i": 0, "t0": 0, "t1": 1, "measured": {"text": [], "shot_size": "no face", "subject": {"zone": "middle centre"}, "device_guess": "graphic scene"},
                                "director": {k: None for k in vm_see.JUDGED}}], "readability": []}
    (tmp_path / "why.md").write_text("# x\n\nintro\n", encoding="utf-8")
    vm_see.update_why(tmp_path, rd)
    vm_see.update_why(tmp_path, rd)
    txt = (tmp_path / "why.md").read_text(encoding="utf-8")
    assert txt.count("<!-- seen -->") == 1 and "intro" in txt and "Not yet judged" in txt


def test_captions_never_vanish_at_a_low_caption_rate(tmp_path, monkeypatch):
    """regression: caption_rate 0.527 made each step 4 words, longer than every 3-word card, and nothing was burned"""
    import vm_dissect
    monkeypatch.setattr(vm_env, "workbench", lambda: tmp_path)
    pr = tmp_path / "OpenMontage" / "projects" / "f"
    for sub in ("storyboard", "transcript", "renders"):
        (pr / sub).mkdir(parents=True)
    (pr / "storyboard" / "captions_style.json").write_text(json.dumps({"from": "ref", "position": "center", "words_per_card": 3, "size": 0.09,
                                                                       "cards_per_10s": 15, "animation": "word-by-word build"}))
    (pr / "vm.json").write_text(json.dumps({"tuning": {"caption_rate": 0.527}}))
    ws, t = [], 0.0
    for w in "Most edits die in the first second, hours open with a hook and cut on the beat every time.".split():
        ws.append({"word": w, "start": round(t, 2), "end": round(t + 0.25, 2)}); t += 0.3
    (pr / "transcript" / "words.json").write_text(json.dumps({"words": ws}))
    video = pr / "renders" / "f_fx.mp4"
    video.write_bytes(b"x")
    monkeypatch.setattr(vm_env, "ffprobe", lambda v: {"streams": [{"codec_type": "video", "width": 1080, "height": 1920}], "format": {"duration": "5.4"}})
    monkeypatch.setattr(vm_dissect, "sh", lambda cmd, **k: type("R", (), {"returncode": 0, "stderr": ""})())
    monkeypatch.setattr(Path, "replace", lambda self, other: None)
    out = vm_dissect.burn_captions("f")
    ass = (pr / "storyboard" / "captions.ass").read_text(encoding="utf-8")
    assert out["captions"] > 0 and ass.count("Dialogue:") >= out["captions"], ass[-400:]
