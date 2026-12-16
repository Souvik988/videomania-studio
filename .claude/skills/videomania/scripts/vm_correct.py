"""The correction loop: render -> inspect -> diagnose -> targeted patch -> verify, bounded, with rollback.

    vm correct <film> [--max 3] [--target 0.84]

The film must have been built from a recipe (vm run --recipe). Each round:
  1. inspect   `vm dissect compare <recipe> <render>`: the metrics the reference is measured on, side by side
  2. diagnose  each gap maps to one cause it can change (a tuning value in vm.json), never to "start again"
  3. patch     only that value; then re-run the stages it feeds (plan -> build -> fx -> sound -> qa -> deliver)
  4. verify    compare again; keep the attempt if it scored higher, else roll back to the best one
Every attempt is kept in versions/attempt-N (render, storyboard, tuning); the best is restored at the end.
The person's hand edits in Studio are never touched: this only rebuilds the generated master, and `deliver` refuses to
overwrite a timeline the person changed (vm run's own protection).
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

# gap label (vm_dissect.KEYS) -> (tuning key, how to move it)
PATCHES = {
    "cuts on a word": ("snap", lambda v, ref, got: min(1.2, (v or 0.6) + 0.3)),
    "s average shot": ("min_beat", lambda v, ref, got: round(max(v or 0.0, ref * 0.7), 2) if got < ref else max(0.0, (v or 0.0) - 0.4)),
    "text cards / 10 s": ("caption_rate", lambda v, ref, got: round((v or 1.0) * max(0.5, min(1.6, ref / max(0.1, got))), 3)),
    "events in the 1st second": ("hook_boost", lambda v, ref, got: True),
}


def vm(*args, timeout=3600):
    r = subprocess.run([str(vm_env.venv_python()), str(S / "vm.py"), *map(str, args)], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    if r.returncode:
        raise RuntimeError((r.stderr or r.stdout)[-400:])
    return r.stdout


def snapshot(p: Path, n: int) -> Path:
    d = p / "versions" / f"attempt-{n}"
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    for rel in ("delivery/final.mp4", f"renders/{p.name}_fx.mp4", "vm.json"):
        if (p / rel).exists():
            (d / Path(rel).name).write_bytes((p / rel).read_bytes())
    if (p / "storyboard").exists():
        shutil.copytree(p / "storyboard", d / "storyboard", ignore=shutil.ignore_patterns("bank.json", "softcuts.json"))
    return d


def restore(p: Path, d: Path) -> None:
    for name, rel in (("final.mp4", "delivery/final.mp4"), (f"{p.name}_fx.mp4", f"renders/{p.name}_fx.mp4"), ("vm.json", "vm.json")):
        if (d / name).exists():
            (p / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(d / name, p / rel)
    for f in (d / "storyboard").glob("*"):
        if f.is_file():
            shutil.copy2(f, p / "storyboard" / f.name)


def score(p: Path, ref: str, n: int) -> dict:
    render = p / "delivery" / "final.mp4"
    if not render.exists():
        render = p / "renders" / f"{p.name}_fx.mp4"
    clean = p / "renders" / f"{p.name}_fx_clean.mp4"
    extra = (["--picture", clean] if clean.exists() else []) + ["--words", p / "transcript" / "words.json"]
    return json.loads(vm("dissect", "compare", ref, render, *extra, timeout=1800))


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--max", type=int, default=3, help="patch rounds at most")
    ap.add_argument("--target", type=float, default=0.84, help="stop when the reference match reaches this")
    ap.add_argument("--budget-min", type=float, default=40, help="stop after this many minutes")
    a = ap.parse_args(argv)
    p = vm_env.workbench() / "OpenMontage" / "projects" / a.film
    st = json.loads((p / "vm.json").read_text(encoding="utf-8"))
    ref = st.get("recipe_from")
    if not ref:
        raise SystemExit("no recipe on this film: build it with vm run <film> --recipe <video|url|id>")
    t_start = time.time()
    first = score(p, ref, 0)
    best = {"n": 0, "score": first["score"], "gaps": first["gaps"], "dir": snapshot(p, 0), "rows": first["rows"],
            "picture_text_per_10s": first.get("picture_text_per_10s")}
    log = [{"round": 0, "score": first["score"], "gaps": first["gaps"], "patch": None, "rows": first["rows"]}]
    tried: dict = {}
    print(f"[0] score {first['score']} gaps {first['gaps']}", file=sys.stderr)
    for n in range(1, a.max + 1):
        if best["score"] >= a.target or not best["gaps"] or (time.time() - t_start) / 60 > a.budget_min:
            break
        rows = {r["metric"]: r for r in score_rows(best)}
        patch = {}
        st = json.loads((p / "vm.json").read_text(encoding="utf-8"))
        tuning = st.setdefault("tuning", {})
        notes = []
        for label, (key, move) in PATCHES.items():
            r = rows.get(label)
            own = best.get("picture_text_per_10s")
            if label == "text cards / 10 s" and r and not r["ok"] and own is not None and own >= r["reference"]:
                # the footage alone already shows more text than the reference: captions cannot close this gap
                notes.append(f"text cards / 10 s: the source footage alone carries {own} (reference {r['reference']}): "
                             "pick text-light source windows or reels; the caption rate cannot fix it")
                continue
            if r and not r["ok"]:
                # step from the last value tried for this key, so a rolled-back patch is escalated, never repeated
                value = move(tried.get(key, tuning.get(key)), r["reference"], r["yours"])
                if value != tried.get(key):
                    patch[key] = value
                    tried[key] = value
        if not patch:
            log.append({"round": n, "score": best["score"], "patch": None, "note": "; ".join(notes) or "no gap this loop can change: the director decides"})
            break
        tuning.update(patch)
        (p / "vm.json").write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"[{n}] patch {patch}", file=sys.stderr)
        try:
            vm("run", a.film, "--from", "plan", timeout=3600)
            res = score(p, ref, n)
        except Exception as e:                            # noqa: BLE001 - a failed attempt rolls back
            log.append({"round": n, "patch": patch, "error": str(e)[:200]})
            restore(p, best["dir"])
            continue
        d = snapshot(p, n)
        log.append({"round": n, "score": res["score"], "gaps": res["gaps"], "patch": patch, "rows": res["rows"]})
        print(f"[{n}] score {res['score']} gaps {res['gaps']}", file=sys.stderr)
        if res["score"] > best["score"]:
            best = {"n": n, "score": res["score"], "gaps": res["gaps"], "dir": d, "rows": res["rows"],
                    "picture_text_per_10s": res.get("picture_text_per_10s")}
        else:
            restore(p, best["dir"])                       # worse or equal: back to the best attempt
    if "rows" not in best:
        best["rows"] = first["rows"]
    st = json.loads((p / "vm.json").read_text(encoding="utf-8"))
    st["reference_match"] = {"score": best["score"], "gaps": best["gaps"], "attempt": best["n"],
                             "explained": [x.get("note") for x in log if x.get("note")]}
    st["correction_log"] = log
    (p / "vm.json").write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"film": a.film, "reference": ref, "start": first["score"], "best": best["score"], "best_attempt": best["n"],
                      "remaining_gaps": best["gaps"], "rounds": log}, indent=1, ensure_ascii=False))


def score_rows(best: dict) -> list[dict]:
    if "rows" in best:
        return best["rows"]
    return json.loads((best["dir"] / "vm.json").read_text(encoding="utf-8")).get("reference_match", {}).get("rows", []) or []


if __name__ == "__main__":
    main()
