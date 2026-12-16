"""vm dissect on a video whose anatomy is known: two hard cuts, a white flash and a fast push-in.

    python test_vm_dissect.py      (ffmpeg on PATH; no network, no speech model needed)
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))


def make(folder: Path) -> Path:
    """0-2 s a still test card; 2-4 s a different pattern; 4-6 s a fast zoom into a third; a white frame burst at 5.0 s"""
    a = folder / "a.mp4"; b = folder / "b.mp4"; c = folder / "c.mp4"; out = folder / "known.mp4"
    run = lambda *x: subprocess.run(["ffmpeg", "-v", "error", "-y", *x], check=True)
    run("-f", "lavfi", "-i", "testsrc2=s=640x360:d=2:r=30", "-pix_fmt", "yuv420p", str(a))
    run("-f", "lavfi", "-i", "mandelbrot=s=640x360:r=30", "-t", "2", "-pix_fmt", "yuv420p", str(b))
    run("-f", "lavfi", "-i", "testsrc=s=640x360:d=2:r=30", "-vf",
        "zoompan=z='1+0.03*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=640x360:fps=30,"
        "drawbox=c=white:t=fill:enable='between(t,1.0,1.08)'", "-pix_fmt", "yuv420p", str(c))
    lst = folder / "l.txt"
    lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in (a, b, c)), encoding="utf-8")
    run("-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out))
    return out


def main():
    import vm_dissect
    with tempfile.TemporaryDirectory() as d:
        src = make(Path(d))
        vm_dissect.root = lambda: Path(d) / "out"                     # keep the test out of the workbench
        out = vm_dissect.dissect(str(src), "known", 30)
        dd = json.loads((out / "dissection.json").read_text(encoding="utf-8"))
        cuts = [c["t"] for c in dd["cuts"]]
        assert any(abs(t - 2.0) < 0.2 for t in cuts), f"cut at 2 s: {cuts}"
        assert any(abs(t - 4.0) < 0.2 for t in cuts), f"cut at 4 s: {cuts}"
        assert any(abs(f["t"] - 5.0) < 0.2 and f["kind"] == "white" for f in dd["flashes"]), f"white flash at 5 s: {dd['flashes']}"
        last = next(s_ for s_ in dd["shots"] if s_["t0"] <= 4.3 < s_["t1"])      # the zoom shot (the flash at 5 s may split it)
        assert last["camera"]["move"].startswith("push-in"), f"the zoom shot pushes in: {last['camera']}"
        assert (out / "why.md").exists() and (out / "recipe.json").exists() and (out / "sheet.jpg").exists()
        rec = json.loads((out / "recipe.json").read_text(encoding="utf-8"))
        assert any(f["fx"] == "flash_white" for f in rec["fx"]), rec["fx"]
        print(f"ok: cuts {cuts}, flash {[f['t'] for f in dd['flashes']]}, last shot {last['camera']['move']}")


if __name__ == "__main__":
    main()
