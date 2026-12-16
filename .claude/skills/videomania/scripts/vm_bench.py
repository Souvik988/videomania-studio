"""The benchmark: how fast and how heavy every part of the editor is on this machine, by video category.

    vm bench [--quick] [--refs <dir>]

Five categories, two references each (kinetic typography, talking head, graphic explainer, showcase/product, motion
design): each is dissected and read by the director's eyes (vm dissect, vm see), timed with its peak memory (the whole
process tree, sampled). Then the production parts on the test film: the director's plan (vm story), the graphic
explainer render (vm graphic --render), colour scopes (vm scopes), an object edit (vm object, synthetic clip), and the
reference match the film reaches. Results: <workbench>/bench/results.json and a table in markdown (printed).
--quick runs one reference per category. Reference videos are read where they are, never copied.
"""
from __future__ import annotations

import argparse
import json
import platform
import subprocess
import sys
import threading
import time
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

CATEGORIES = {
    "kinetic typography": ["03", "06"],
    "talking head": ["15", "25"],
    "graphic explainer": ["14", "07"],
    "showcase / product": ["21", "10"],
    "motion design": ["13", "18"],
}
REFS = Path(r"C:/Users/MSI/OneDrive/Desktop/video website/pinterest-videos")


def measure(cmd: list[str], timeout: int = 3600) -> dict:
    """run a command, sampling the peak memory of its whole process tree every 0.2 s"""
    import psutil
    t0 = time.time()
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    peak = [0]

    def sample():
        try:
            root = psutil.Process(proc.pid)
            while proc.poll() is None:
                rss = 0
                for p in [root, *root.children(recursive=True)]:
                    try:
                        rss += p.memory_info().rss
                    except psutil.Error:
                        pass
                peak[0] = max(peak[0], rss)
                time.sleep(0.2)
        except psutil.Error:
            pass
    th = threading.Thread(target=sample, daemon=True)
    th.start()
    out, err = proc.communicate(timeout=timeout)
    th.join(timeout=1)
    return {"seconds": round(time.time() - t0, 1), "peak_mb": round(peak[0] / 2**20), "ok": proc.returncode == 0,
            "tail": (err or out)[-200:] if proc.returncode else ""}


def vm(*args) -> list[str]:
    return [str(vm_env.venv_python()), str(S / "vm.py"), *map(str, args)]


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--refs", default=str(REFS))
    ap.add_argument("--film", default="recipe-test")
    a = ap.parse_args(argv)
    import psutil
    refs = Path(a.refs)
    (vm_env.workbench() / "bench").mkdir(parents=True, exist_ok=True)
    rows, prod = [], []
    for cat, nums in CATEGORIES.items():
        for n in nums[:1] if a.quick else nums:
            f = next(iter(sorted(refs.glob(f"{n}_*.mp4"))), None)
            if f is None:
                rows.append({"category": cat, "ref": f"rf-{n}", "missing": True})
                continue
            dur = float(vm_env.ffprobe(f)["format"]["duration"])
            sid = f"bench-rf-{n}"
            d = measure(vm("dissect", f, "--id", sid))
            rd = json.loads((vm_env.workbench() / "dissections" / sid / "reading.json").read_text(encoding="utf-8")) if d["ok"] else {}
            m = json.loads((vm_env.workbench() / "dissections" / sid / "dissection.json").read_text(encoding="utf-8"))["metrics"] if d["ok"] else {}
            rows.append({"category": cat, "ref": f"rf-{n}", "video_s": round(dur, 1), "dissect_and_see": d,
                         "x_realtime": round(d["seconds"] / max(0.1, min(dur, 90)), 2),
                         "devices": (rd.get("summary") or {}).get("devices"), "asl": m.get("asl"), "cuts_on_word": m.get("cuts_on_word")})
            print(f"[bench] {cat} rf-{n}: {d['seconds']} s, {d['peak_mb']} MB", file=sys.stderr)
    film = a.film
    prod.append({"step": "director's plan (vm story)", **measure(vm("story", film))})
    prod.append({"step": "graphic explainer build + render (vm graphic --render)", **measure(vm("graphic", film, "--render"))})
    prod.append({"step": "colour scopes (vm scopes)", **measure(vm("scopes", film, "2.5", "--out", str(vm_env.workbench() / "bench" / "scopes.png")))})
    # an object edit on a synthetic 3 s clip (no one's footage)
    syn = vm_env.workbench() / "bench" / "object-clip.mp4"
    syn.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:d=3:r=24", "-f", "lavfi", "-i", "color=c=red:s=160x160:d=3:r=24",
                    "-filter_complex", "[0][1]overlay=x='100+t*120':y=500", "-pix_fmt", "yuv420p", str(syn)], check=True)
    prod.append({"step": "object recolour, 3 s at 720x1280 (vm object)", **measure(vm("object", syn, "--at", "0", "--box", "100,500,160,160", "--until", "3", "--recolor", "#2040ff", "--id", "bench-object"))})
    st = json.loads((vm_env.workbench() / "OpenMontage" / "projects" / film / "vm.json").read_text(encoding="utf-8"))
    vmem = psutil.virtual_memory()
    out = {"machine": {"os": platform.platform(), "cpu": platform.processor(), "cores": psutil.cpu_count(), "ram_gb": round(vmem.total / 2**30, 1),
                       "free_gb_at_start": round(vmem.available / 2**30, 1)},
           "references": rows, "production": prod, "reference_match": st.get("reference_match")}
    (vm_env.workbench() / "bench").mkdir(exist_ok=True)
    (vm_env.workbench() / "bench" / "results.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    md = ["| category | ref | video | dissect + see | peak memory | × real time | devices measured |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        if r.get("missing"):
            md.append(f"| {r['category']} | {r['ref']} | missing | | | | |")
            continue
        dv = ", ".join(f"{k} {round(v * 100)}%" for k, v in sorted((r["devices"] or {}).items(), key=lambda x: -x[1])[:2])
        md.append(f"| {r['category']} | {r['ref']} | {r['video_s']} s | {r['dissect_and_see']['seconds']} s{'' if r['dissect_and_see']['ok'] else ' FAILED'} | {r['dissect_and_see']['peak_mb']} MB | {r['x_realtime']} | {dv} |")
    md += ["", "| production step | time | peak memory |", "|---|---|---|"] + [f"| {p['step']} | {p['seconds']} s{'' if p['ok'] else ' FAILED'} | {p['peak_mb']} MB |" for p in prod]
    print("\n".join(md))


if __name__ == "__main__":
    main()
