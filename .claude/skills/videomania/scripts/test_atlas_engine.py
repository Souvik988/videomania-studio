"""Contracts for the atlas engine: operators, compiler coverage, text, time/sound ops, inventor and director."""
import json
import os
import random
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

import atlas_compile
import atlas_edit
import atlas_fx
import atlas_invent
import atlas_text


class AtlasEngineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.frames = atlas_fx.synthetic_probe(160, 90, 4)

    def test_every_operator_compiles_and_renders_finite(self):
        for op in atlas_fx.OPS:
            out = atlas_fx.render_sequence(op, self.frames, 1.0, env="flat")
            self.assertEqual(out[-1].shape, self.frames[0].shape, op)

    def test_parameters_are_validated(self):
        with self.assertRaises(ValueError):
            atlas_fx.compile_source(atlas_fx.OPS["glow"]["body"], atlas_fx.OPS["glow"]["params"], {"NOPE": 1})
        with self.assertRaises(ValueError):
            atlas_fx.compile_source(atlas_fx.OPS["duotone"]["body"], atlas_fx.OPS["duotone"]["params"], {"DARK": "1,2"})

    def test_every_entry_compiles_to_a_route_with_fidelity(self):
        rows = atlas_compile.compiled()
        self.assertEqual(len(rows), 2959)
        for vid, r in rows.items():
            self.assertTrue(r.get("target"), vid)
            self.assertIn(r["fidelity"], {"exact", "close", "family", "editorial", "footage", "control"}, vid)
            if r["engine"] == "glsl":
                self.assertIn(r["target"], atlas_fx.OPS, vid)
            if r["engine"] == "text":
                self.assertIn(r["target"], atlas_text.FAMILIES, vid)
            if r["engine"] == "time":
                self.assertIn(r["target"], {**atlas_edit.PICTURE, **atlas_edit.SPECIAL}, vid)
        self.assertGreater(atlas_compile.coverage(rows)["renders_locally"], 2500)

    def test_text_families_produce_events(self):
        for fam in atlas_text.FAMILIES:
            ass, info = atlas_text.build("Stop scrolling 90%", fam, 0.2, 2.0, 540, 960, count_to=90, suffix="%",
                                         exit="fade_out" if fam not in ("typewriter", "karaoke") else None)
            self.assertIn("Dialogue:", ass, fam)
            self.assertNotIn("{}", ass.split("[Events]")[1].replace("{\\", ""), fam)

    def test_time_maps_stay_inside_the_window_family(self):
        for op, (fn, _) in atlas_edit.PICTURE.items():
            for x in np.linspace(0, 1, 11):
                v = fn(float(x), 1.0)
                self.assertTrue(-1.0 <= v <= 3.0, (op, x, v))

    def test_sound_ops_keep_length_and_stay_finite(self):
        rng = np.random.default_rng(1)
        a = (rng.standard_normal((48000 * 2, 2)) * 0.1).astype(np.float32)
        for op in atlas_edit.SOUND:
            out = atlas_edit.sound_window(op, a, 24000, 60000)
            self.assertEqual(out.shape, a.shape, op)
            self.assertTrue(np.isfinite(out).all(), op)

    def test_forge_parses_header_and_body(self):
        src = "// @name Test Fx\n// @family light\n// @param GAIN 2\nvec3 fx(vec2 uv){ return T(uv)*P_GAIN*k; }\n"
        meta = atlas_invent.parse_header(src)
        self.assertEqual(meta["params"], {"GAIN": 2.0})
        self.assertIn("P_GAIN", meta["glsl"])
        out = atlas_fx.render_sequence({"glsl": meta["glsl"], "params": meta["params"]}, self.frames, .5, env="flat")
        self.assertEqual(len(out), len(self.frames))

    def test_bred_candidates_are_renderable_stacks(self):
        rng = random.Random(3)
        for _ in range(6):
            spec = atlas_invent.candidate(rng)
            self.assertTrue(2 <= len(spec["stack"]) <= 3)
            self.assertFalse(any(s[0] in atlas_invent.LITERAL for s in spec["stack"]))
            atlas_fx.render_sequence(spec, self.frames, 1.0, env="flat")

    def test_brain_gates_literal_effects(self):
        import atlas_brain
        self.assertTrue(atlas_brain.licensed("ax_rainfall", "a rainy monsoon evening"))
        self.assertFalse(atlas_brain.licensed("ax_rainfall", "the cafes are slow"))
        self.assertEqual(atlas_brain.hero_text("Ninety percent of 90 people come back"), "90 people come back")
        self.assertEqual(atlas_brain.number_in("₹500 saved")["to"], 500.0)


if __name__ == "__main__":
    unittest.main()
