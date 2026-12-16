"""Atlas Learn: the editor learns from what the person changes by hand in the timeline.

Every time the agent writes the film (vm atlas live/add/rm, vm edit) it keeps `openfilm/.agent-snapshot.html`.
`vm atlas learn FILM` compares the film the person has now against it, clip by clip:
  deleted live effects / titles / time remaps   -> that technique loses weight for that story role (taste.json)
  untouched ones                                -> a small win (they were accepted)
  moved clips                                   -> timing habits (effects/titles land earlier or later)
  trimmed picture clips                         -> pacing (the person cuts tighter or looser): the director's holds follow
  clips the person added                        -> what the agent missed (logged for the teacher)
Corrections are appended to <film>/storyboard/corrections.jsonl and <lab>/corrections.jsonl. Plain-words rule candidates are
printed; the agent shows them and saves the ones the person agrees with as lessons (`vm atlas teach`), the pattern of
cooked.'s taste / skill-improver (nextwork-projects/ai-video-editor-cooked).
"""
import argparse
import datetime
import json
import re
from pathlib import Path

import atlas_web as W


def clips_of(src):
    out = {}
    for s in W.parse(src):
        sec = re.search(r'data-atlas="([^"]*)"', s["attrs"])
        for c in s["clips"]:
            cid = c["attrs"].get("id") or c["src"]
            length = (c["t_out"] - c["t_in"]) / c["speed"] if c["t_out"] is not None else None
            out[cid] = dict(c, section=sec.group(1) if sec else "", length=length)
    return out


def technique(cid):
    m = re.match(r"(fx|title|time)\d+-(.+)", cid or "")
    if not m:
        return None, None
    kind, what = m.groups()
    return kind, ("text:" + what if kind == "title" else "time:" + what if kind == "time" else what)


def learn(p, apply=True):
    import atlas_brain
    of = p / "openfilm"
    snap = of / ".agent-snapshot.html"
    if not snap.exists():
        raise ValueError("No agent snapshot yet: run vm atlas live FILM first")
    before, after = clips_of(snap.read_text(encoding="utf-8")), clips_of((of / "film.html").read_text(encoding="utf-8"))
    plan_path = p / "storyboard/atlas_plan.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8")) if plan_path.exists() else {"beats": []}

    def role_at(t):
        role = "method"
        for b in plan.get("beats", []):
            if b["at"] <= t + 1e-6:
                role = b["role"] if not (b["role"] == "hook" and b["at"] > 0) else "turn"
        return role
    rows, kept, removed, moved, trims, added = [], [], [], [], [], []
    for cid, c in before.items():
        kind, tech = technique(cid)
        if cid not in after:
            rows.append({"change": "deleted", "id": cid, "technique": tech, "at": c["at"], "role": role_at(c["at"])})
            if tech:
                removed.append((tech, role_at(c["at"])))
            continue
        d = after[cid]
        if abs(d["at"] - c["at"]) > 0.04:
            rows.append({"change": "moved", "id": cid, "technique": tech, "by": round(d["at"] - c["at"], 3)})
            moved.append((kind or "picture", d["at"] - c["at"]))
        if c["length"] and d["length"] and abs(d["length"] - c["length"]) > 0.04:
            rows.append({"change": "length", "id": cid, "technique": tech, "from": round(c["length"], 3), "to": round(d["length"], 3)})
            if not kind:
                trims.append(d["length"] / c["length"])
        if tech and abs(d["at"] - c["at"]) <= 0.04:
            kept.append((tech, role_at(c["at"])))
        for attr in ("volume", "style", "speed", "class"):
            if c["attrs"].get(attr) != d["attrs"].get(attr):
                rows.append({"change": attr, "id": cid, "from": c["attrs"].get(attr), "to": d["attrs"].get(attr)})
    for cid, d in after.items():
        if cid not in before:
            rows.append({"change": "added", "id": cid, "src": d["src"], "at": d["at"]})
            added.append(d["src"])
    stamp = datetime.datetime.now().isoformat(timespec="seconds")
    for path in (p / "storyboard/corrections.jsonl", atlas_brain.lab() / "corrections.jsonl"):
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as f:
            for r in rows:
                f.write(json.dumps(dict(r, film=p.name, when=stamp)) + "\n")
    rules = []
    if apply and (removed or kept):
        t = atlas_brain.taste()
        for tech, role in removed:
            for key in (f"{tech}|{role}", tech):
                a, b = t.get(key, [1, 1]); t[key] = [a, b + 1.0]
        for tech, role in kept:
            for key in (f"{tech}|{role}", tech):
                a, b = t.get(key, [1, 1]); t[key] = [a + 0.3, b]
        if trims:
            pace = sum(trims) / len(trims)
            old = t.get("pace", 1.0)
            t["pace"] = round(old * 0.6 + pace * 0.4, 3)
        (atlas_brain.lab() / "taste.json").write_text(json.dumps(t, indent=0), encoding="utf-8")
    if removed:
        fams = {}
        for tech, _ in removed:
            fams[tech] = fams.get(tech, 0) + 1
        rules.append("You removed: " + ", ".join(f"{k} x{v}" for k, v in sorted(fams.items(), key=lambda x: -x[1])) + " -> used less from now on.")
    fx_moves = [d for k, d in moved if k == "fx"]
    if len(fx_moves) >= 2:
        avg = sum(fx_moves) / len(fx_moves)
        rules.append(f"Effects moved {'later' if avg > 0 else 'earlier'} by {abs(avg):.2f} s on average: candidate rule 'effects land {abs(avg):.2f} s {'after' if avg > 0 else 'before'} the word'.")
    if trims:
        avg = sum(trims) / len(trims)
        rules.append(f"Picture clips {'shortened' if avg < 1 else 'lengthened'} to {avg:.0%} of my cut on average -> the director's holds now scale by {atlas_brain.taste().get('pace', 1):.2f}.")
    if added:
        rules.append(f"You added {len(added)} clip(s) I did not place: {', '.join(sorted(set(Path(a).name for a in added)))[:200]} (the teacher should look at why).")
    if apply:
        W.snapshot(of)          # the person's edit is the new baseline
    return {"changes": len(rows), "deleted": len(removed), "kept": len(kept), "moved": len(moved), "trimmed": len(trims),
            "added": len(added), "rule_candidates": rules}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film"); ap.add_argument("--dry", action="store_true", help="report only, do not change taste")
    a = ap.parse_args(argv)
    import vm_run
    print(json.dumps(learn(vm_run.proj(a.film, create=False), apply=not a.dry), indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
