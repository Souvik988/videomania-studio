"""Regression coverage for scout output, resume inputs, and project isolation."""
import argparse
import contextlib
import io
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import vm_run
import vm_scout


class ProductionTests(unittest.TestCase):
    def test_reference_urls_counts_and_domains(self):
        rows = vm_scout.video_urls([
            {"url":"https://www.instagram.com/reel/motion/", "caption":"A", "video_view_count":80},
            {"url":"https://m.youtube.com/shorts/timing"},
            {"url":"https://in.pinterest.com/pin/71/", "view_count":200},
            {"url":"https://www.pinterest.com/pin/71/?tracking=test"},
            {"url":"https://example.com/?target=instagram.com/reel/invalid"},
        ])
        self.assertEqual([(x["platform"], x["view_count"]) for x in rows],
                         [("pinterest", 200), ("instagram", 80), ("youtube", None)])

    def test_same_project_lock_releases(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            with vm_run.run_lock(folder):
                with self.assertRaises(SystemExit), vm_run.run_lock(folder):
                    pass
            with vm_run.run_lock(folder):
                pass

    def test_resume_keeps_inputs_and_checks_dependencies(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            seen = []
            def stage(p, a, st):
                seen.append((a.brief, a.format, a.music))
                return "ok"
            handlers = dict.fromkeys(vm_run.FN, stage)
            with patch.object(vm_run, "proj", return_value=folder), patch.dict(vm_run.FN, handlers), contextlib.redirect_stdout(io.StringIO()):
                vm_run.main(["demo", "--brief", "Product demo", "--format", "16:9", "--music", "score.wav", "--to", "plan"])
                with self.assertRaises(SystemExit):
                    vm_run.main(["demo", "--from", "qa"])
                vm_run.main(["demo"])
                self.assertEqual(len(seen), 8)
                self.assertEqual(set(seen), {("Product demo", "16:9", str(Path("score.wav").resolve()))})
                vm_run.main(["demo", "--from", "build", "--to", "build"])
                self.assertEqual(list(vm_run.state(folder)["line"]), ["hear", "scout", "plan", "build"])

    def test_scout_learner_diagnostics_do_not_pollute_stdout(self):
        import vm_style
        with tempfile.TemporaryDirectory() as tmp:
            style = Path(tmp)
            def downloader(argv, **kw):
                Path(argv[argv.index("-o") + 1]).touch()
                return subprocess.CompletedProcess(argv, 0, "", "")
            def learn(args, *, keep_preview):
                self.assertFalse(keep_preview)
                (style / args.id).mkdir()
                return [{"id": args.id}]
            measured = {"family":"kinetic", "pace":{"cuts_per_sec":1}, "energy":{"mean":0.5},
                        "frame":{"ground":"dark"}}
            with patch.object(vm_scout, "sh", side_effect=downloader), patch.object(vm_style, "learn", side_effect=learn), \
                 patch.object(vm_style, "STYLES", style), patch.object(vm_style, "get", return_value=measured), \
                 patch.object(vm_scout.vm_env, "venv_python", return_value=Path("python")), \
                 contextlib.redirect_stdout(io.StringIO()) as output:
                rows = vm_scout.fetch_and_learn("demo", [{"url":"https://instagram.com/reel/test","platform":"instagram"}], 1, 1)
            self.assertEqual(output.getvalue(), "")
            self.assertEqual(rows[0]["family"], "kinetic")


if __name__ == "__main__":
    unittest.main()

