"""Contracts for the editor's private library, automatic direction and render dispatch."""
import json
import os
import random
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import vm_atlas as atlas
import vm_atlas_adapters as adapters
import vm_atlas_director as director
import vm_atlas_study as study
from vm_atlas_inserts import requested_title


class AtlasTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        env = patch.dict(os.environ, VIDEOMANIA_ATLAS_MEMORY=str(self.folder / "lessons.db"))
        env.start()
        self.addCleanup(env.stop)

    def test_archive_identity_and_retrieval(self):
        data = atlas.catalogue()
        self.assertEqual((len(data["entries"]),len(data["user_terms"]),len(data["sources"])),(2925,34,1303))
        self.assertEqual(len({r["stable_key"] for r in data["entries"]}),2925)
        self.assertEqual(len(atlas.records()),2959)
        self.assertEqual(atlas.search("Glass text",1)[0]["id"],"VE-01853")
        self.assertEqual(atlas.record(data["entries"][0]["stable_key"]),data["entries"][0])
        self.assertIn("TERM-003",[r["id"] for r in atlas.search("Glass text effect")])

    def test_shader_pack_covers_every_identifier(self):
        expected = {r["name"] for r in atlas.catalogue()["entries"] if r["research_group"]=="gl_transitions"}
        self.assertEqual(expected,adapters.shaders())
        self.assertEqual(len(expected),311)
        self.assertEqual(adapters.route(atlas.record("TERM-003"))["recipe"],"glass-title")
        self.assertEqual(adapters.route(atlas.record("VE-00001"))["adapter"],"after-effects-jsx")

    def test_lesson_batch_is_atomic_and_has_priority(self):
        f=self.folder/"lesson.json"
        row=dict(name="Personal memory",source="owner",why="Reveal the texture",roles=["turn"],
                 keywords=["family album"],atlas_ids=["VE-00827"],layers=["vhs","film_grain"])
        f.write_text(json.dumps([row,dict(row,name="unknown",layers=["not-an-effect"])]))
        with self.assertRaises(ValueError):
            atlas.teach(f)
        self.assertEqual(atlas.lessons(),[])
        f.write_text(json.dumps(row))
        atlas.teach(f)
        atlas.teach(f)
        self.assertEqual(len(atlas.lessons()),1)
        self.assertEqual(director.choose_lesson(atlas.lessons(),"My family album","", "turn")["layers"],row["layers"])
        self.assertIsNone(director.choose_lesson(atlas.lessons(),"My family album","", "proof"))

    def test_reading_refresh_replaces_old_passages(self):
        article=self.folder/"article.html"
        article.write_text("<p>Archive montage</p><script>ignored script</script>")
        study.study(str(article),"my reference")
        self.assertEqual(study.recall("montage")[0]["passage"],"Archive montage")
        self.assertFalse(study.recall("ignored"))
        article.write_text("<p>Quiet typography</p>")
        study.study(str(article),"my reference")
        self.assertFalse(study.recall("montage"))
        self.assertEqual(study.recall("typography")[0]["source"],"my reference")

    def test_source_aware_direction_and_cut_timing(self):
        self.assertEqual(director.motif("the signal failed","", "turn"),"digital")
        self.assertEqual(director.motif("childhood memories","", "turn"),"memory")
        self.assertEqual(requested_title('Opening with glass text "Home".',"Line")["text"],"Home")
        self.assertIsNone(requested_title("avoid glass text","Line"))
        grid=director.cut_grid({"duration":4,"beats":[{"at":0,"motif":"intimate"},{"at":2,"motif":"intimate"}],
                                "music":{"beat_times":[2.1]}})
        self.assertEqual(grid["beats"],[{"t0":0.,"t1":2.1},{"t0":2.1,"t1":4}])

    def test_procedural_reveal_is_reproducible_and_uses_both_pictures(self):
        import atlas_reveal
        import numpy as np
        previous=np.zeros((40,80,3),np.uint8)
        current=np.full_like(previous,220)
        recipe=atlas_reveal.recipe("memory",random.Random(4))
        self.assertEqual(recipe,atlas_reveal.recipe("memory",random.Random(4)))
        ctx=dict(recipe,buf=[previous])
        mid=atlas_reveal.render(current,1,0.5,4,None,ctx)
        self.assertLess(mid.min(),10)
        self.assertGreater(mid.max(),200)
        self.assertTrue(np.array_equal(atlas_reveal.render(current,1,1.,9,None,ctx),current))

    def test_directed_reference_shader_lands_on_real_cut(self):
        sb=self.folder/"storyboard"
        sb.mkdir()
        (sb/"fx_cues.json").write_text(json.dumps({"cues":[{"t":0,"fx":"glitch_hook"},{"t":2,"fx":"zoom_cut"}]}))
        (sb/"montage.json").write_text(json.dumps({"beats":[{"t0":0},{"t0":2.1}]}))
        beats=[dict(at=0,layers=["glitch_hook"],atlas_ids=[]),dict(at=2,layers=["zoom_cut"],atlas_ids=["VE-02837"],
               reveal={"shader":"WaterDrop"},why="a ripple across the cut",amount=.8)]
        director.install_cues(self.folder,dict(duration=4,beats=beats,captions={}),True)
        cues=json.loads((sb/"fx_cues.json").read_text())["cues"]
        self.assertEqual((cues[1]["t"],cues[1]["params"]["shader"]),(2.1,"WaterDrop"))
        director.install_cues(self.folder,dict(duration=4,beats=beats,captions={}),True)
        self.assertEqual(len(json.loads((sb/"fx_cues.json").read_text())["cues"]),2)

    def test_archive_is_kept_in_full(self):
        with zipfile.ZipFile(atlas.ARCHIVE) as archive:
            self.assertEqual(len(archive.namelist()),5)
            self.assertIsNone(archive.testzip())


if __name__ == "__main__":
    unittest.main()
