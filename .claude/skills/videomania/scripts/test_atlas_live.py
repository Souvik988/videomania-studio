"""Contracts for the live editor layer: film rewrite, agent verbs, learning from hand edits, effect detection."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

import atlas_detect as D
import atlas_fx as F
import atlas_learn as L
import atlas_web as W

FILM = """<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080, height=1920">
</head>
<body>
<section>
  <video id="fx-0-ax_glow" src="assets/film_fx.mp4#t=0,1" at="0" muted></video>
</section>
<section>
  <video id="beat-00" src="assets/reels/a.mp4#t=1,4" at="0" muted></video>
  <video id="beat-01" src="assets/reels/b.mp4#t=0,3" at="3" muted></video>
</section>
<section>
  <audio id="voice" src="assets/voice.wav" at="0"></audio>
</section>
</body>
</html>
"""


class LiveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.p = self.tmp / "film"
        (self.p / "openfilm").mkdir(parents=True)
        (self.p / "storyboard").mkdir()
        (self.p / "openfilm/film.html").write_text(FILM, encoding="utf-8")
        plan = {"duration": 6, "beats": [{"at": 0, "role": "hook"}, {"at": 3, "role": "payoff"}],
                "grade": {"fx": "ax_teal_orange"}, "titles": [{"t": 0.1, "dur": 1.5, "text": "HELLO", "family": "pop_scale", "y": .3}],
                "time_ops": [{"op": "freeze", "at": 3.5, "dur": 0.6}]}
        (self.p / "storyboard/atlas_plan.json").write_text(json.dumps(plan), encoding="utf-8")
        cues = {"cues": [{"t": 0, "fx": "ax_reality_tear", "amount": 1}, {"t": 3, "fx": "ax_glow", "amount": .8, "layers": ["ax_film_grain"]}]}
        (self.p / "storyboard/fx_cues.json").write_text(json.dumps(cues), encoding="utf-8")
        lab = self.tmp / "lab" / "effects"
        lab.mkdir(parents=True)
        self.lab = patch.object(F, "lab_dir", lambda: lab)
        self.lab.start()
        self.addCleanup(self.lab.stop)

    def test_live_replaces_baked_render_with_live_tracks(self):
        r = W.live(self.p)
        html = (self.p / "openfilm/film.html").read_text(encoding="utf-8")
        self.assertNotIn("film_fx.mp4", html)
        self.assertEqual((r["fx"], r["time"], r["titles"]), (2, 1, 1))
        self.assertIn('data-atlas="fx"', html)
        self.assertIn("filter: ", html)                      # the grade, live, on the picture clips
        js = (self.p / "openfilm/components/atlas/atlas-runtime.js").read_text(encoding="utf-8")
        self.assertIn("#version 300 es", js)
        call, cfg = W.read_cfg(self.p / "openfilm/components/live/fx01-ax_glow.html")
        self.assertEqual(call, "AtlasFX")
        self.assertTrue(cfg["segments"][0]["src"].startswith("../../assets/reels/"))

    def test_add_remove_sync_and_learning(self):
        W.live(self.p)
        cid = W.add(self.p, "fx", "ax_god_rays", 1.0, 0.8)
        self.assertIn(f'id="{cid}"', (self.p / "openfilm/film.html").read_text(encoding="utf-8"))
        film = self.p / "openfilm/film.html"
        src = film.read_text(encoding="utf-8")
        src = src.replace(f'<iframe id="fx00-ax_reality_tear"', '<iframe id="gone"', 1)          # the person deletes one ...
        src = src.replace('id="gone"', 'id="gone" data-x="1"')
        import re
        src = re.sub(r'\s*<iframe id="gone"[^>]*></iframe>', "", src)
        src = src.replace(f'id="{cid}" src="components/live/{cid}.html#t=0,0.800" at="1.000"',
                          f'id="{cid}" src="components/live/{cid}.html#t=0,0.800" at="1.400"')   # ... and moves another
        film.write_text(src, encoding="utf-8")
        with patch("atlas_brain.lab", lambda: self.tmp / "lab"):
            res = L.learn(self.p)
            taste = json.loads((self.tmp / "lab/taste.json").read_text(encoding="utf-8"))
        self.assertEqual(res["deleted"], 1)
        self.assertGreaterEqual(res["moved"], 1)
        self.assertGreater(taste["ax_reality_tear"][1], taste["ax_reality_tear"][0])
        self.assertEqual(W.sync(self.p)["synced"] >= 3, True)
        call, cfg = W.read_cfg(self.p / f"openfilm/components/live/{cid}.html")
        self.assertAlmostEqual(cfg["window"][0], 1.4, places=3)
        W.remove(self.p, cid)
        self.assertNotIn(cid, film.read_text(encoding="utf-8"))


class DetectTests(unittest.TestCase):
    def test_identity_has_no_delta_and_effects_differ(self):
        f = F.synthetic_probe(192, 108, 1)[0]
        a = D.small(f)
        self.assertLess(np.abs(D.delta(a, a)).max(), 1e-3)
        blur = D.small(F.render_sequence("gauss_blur", [f, f, f], 1.0, env="flat")[1])
        inv = D.small(F.render_sequence("invert", [f, f, f], 1.0, env="flat")[1])
        self.assertLess(D.delta(a, blur)[D.FEATURES.index("sharp")], -0.5)
        self.assertGreater(D.delta(a, inv)[D.FEATURES.index("invert")], 0.5)


if __name__ == "__main__":
    unittest.main()
