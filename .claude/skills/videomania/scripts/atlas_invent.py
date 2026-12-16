"""Atlas Inventor: the editor makes effects that exist nowhere in the catalogue, tests them and keeps the good ones.

Two ways to invent:
  breed  - recombine 2-3 operators from different families with mutated parameters (and crossovers of earlier
           inventions). Every candidate is rendered on real footage and measured; only candidates that change the
           picture enough, stay readable, do not flicker and do not clip are saved.
  forge  - the agent (or the person) writes a brand-new GLSL `vec3 fx(vec2 uv)` body. It is compiled, rendered,
           measured and saved the same way. Header comments set metadata:
               // @name Neon Rain   // @family light   // @slot overlay   // @env hold   // @dur 1.2
               // @job Neon droplets streak down the frame: a cyber night.
               // @param SPEED 1.0
Saved effects live in <workbench>/atlas-lab/effects/*.json, appear in fx_pass as inv_<id>, in `vm atlas fx list`, in
the director's candidate pool and in the OpsGen library. `vm atlas rate` teaches the director which ones work.

  python atlas_invent.py breed --n 16 --input clip.mp4 --sheet inventions.jpg
  python atlas_invent.py forge my_effect.glsl
  python atlas_invent.py list | drop ID
"""
import argparse
import datetime
import json
import random
import re
from pathlib import Path

import atlas_fx as F

STRUCT = ("distort", "camera", "glitch", "time")
SURFACE = ("light", "color", "texture")
WORDS = {"distort": ["warp", "melt", "bend", "twist"], "camera": ["rush", "drift", "punch", "orbit"], "glitch": ["static", "byte", "fracture", "tear"],
         "time": ["echo", "ghost", "loop", "trail"], "light": ["glow", "flare", "halo", "beam"], "color": ["tint", "dye", "chroma", "tone"],
         "texture": ["grain", "print", "dust", "weave"], "hook": ["shock", "rift", "snap"]}
GATES = {"change": (0.035, 0.5), "structure": (0.12, 1.0), "flicker": (0.0, 0.09), "clipped": (0.0, 0.55)}


def jitter(params, rng, spread=0.45):
    out = {}
    for k, v in params.items():
        if isinstance(v, (list, tuple)):
            out[k] = [round(min(1, max(0, x + rng.uniform(-.35, .35))), 3) for x in v] if rng.random() < .5 else list(v)
        elif rng.random() < .7:
            out[k] = round(v * (1 + rng.uniform(-spread, spread)) if v else rng.uniform(-.3, .3), 4)
    return out


LITERAL = {"snowfall", "rainfall", "embers", "aurora", "caustics", "lightning_bolt", "night_vision", "thermal", "x_ray", "infrared",
           "sphere_wrap", "ascii_glyphs", "led_matrix", "grid_overlay", "zebra", "day_for_night", "crt_tube", "vhs_tape", "signal_lock",
           "sepia_vintage", "film_damage", "burn_edges", "strobe", "invert", "threshold"}


def pick(rng, families, exclude=()):
    """Breed from general-purpose operators: literal looks (weather, sensors) stay single-purpose."""
    pool = [k for k, o in F.OPS.items() if o["family"] in families and o["slot"] not in ("hook", "frame") and k not in exclude
            and k not in LITERAL]
    return rng.choice(pool)


def candidate(rng, parents=None):
    if parents and rng.random() < .35:          # crossover of two saved inventions
        a, b = rng.sample(parents, 2)
        stack = [a["stack"][0], b["stack"][-1]]
        stack = [[s[0], jitter(F.OPS[s[0]]["params"], rng, .25) or s[1], round(rng.uniform(.6, 1.0), 2)] for s in stack]
        return {"stack": stack, "parents": [a["id"], b["id"]]}
    first = pick(rng, STRUCT)
    second = pick(rng, SURFACE)
    stack = [[first, jitter(F.OPS[first]["params"], rng), round(rng.uniform(.7, 1.0), 2)],
             [second, jitter(F.OPS[second]["params"], rng), round(rng.uniform(.45, .9), 2)]]
    if rng.random() < .3:
        third = pick(rng, ("texture", "light", "color"), exclude={first, second})
        stack.append([third, jitter(F.OPS[third]["params"], rng), round(rng.uniform(.3, .6), 2)])
    return {"stack": stack}


def passes(m):
    return all(lo <= m[k] <= hi for k, (lo, hi) in GATES.items())


def name_for(spec, rng):
    fams = [F.OPS[s[0]]["family"] for s in spec["stack"]]
    return "-".join([rng.choice(WORDS.get(fams[0], ["flux"])), rng.choice(WORDS.get(fams[-1], ["glow"]))]) + f"-{rng.randint(10, 99)}"


def describe(spec):
    jobs = [F.OPS[s[0]]["job"].split(":")[0].rstrip(".") for s in spec["stack"]]
    return "Invented: " + " + ".join(j[0].lower() + j[1:] for j in jobs) + "."


def save(spec, origin):
    spec = dict(spec)
    spec.setdefault("born", datetime.date.today().isoformat())
    spec["origin"] = origin
    path = F.lab_dir() / f"{spec['id']}.json"
    path.write_text(json.dumps(spec, indent=1, ensure_ascii=False), encoding="utf-8")
    return path


def probe(input_=None, at=1.0):
    return F.probe_frames(input_, at, 10, (480, 270)) if input_ else F.synthetic_probe(480, 270, 10)


def breed(n=12, input_=None, seed=None, film=None, keep=None, sheet=None, slot=None):
    rng = random.Random(seed)
    frames = probe(input_)
    parents = [s for s in F.inventions().values() if "stack" in s]
    kept, tried, tiles, labels = [], 0, [frames[-1]], ["(source)"]
    while len(kept) < (keep or n) and tried < n * 4:
        tried += 1
        spec = candidate(rng, parents if len(parents) >= 2 else None)
        try:
            out = F.render_sequence(spec, frames, 1.0, env="swell")
        except Exception:  # noqa: BLE001 - a broken combination is simply not kept
            continue
        m = F.metrics(frames, out)
        if not passes(m):
            continue
        first = F.OPS[spec["stack"][0][0]]
        name = name_for(spec, rng)
        spec.update(id=re.sub(r"[^a-z0-9-]", "", name.lower()), name=name, family=first["family"], slot=slot or first["slot"],
                    env=first["env"], dur=max(F.OPS[s[0]]["dur"] for s in spec["stack"]), centre=first["centre"],
                    job=describe(spec), metrics=m, film=film, sfx=first["sfx"])
        save(spec, "breed")
        kept.append(spec)
        tiles.append(out[len(out) // 2]); labels.append(spec["id"])
    if sheet and kept:
        F.contact_sheet(tiles, labels, sheet, cols=4)
    return {"tried": tried, "kept": [{"id": s["id"], "job": s["job"], "metrics": s["metrics"]} for s in kept], "sheet": sheet}


def parse_header(src):
    meta = {"params": {}}
    for key, val in re.findall(r"//\s*@(\w+)\s+(.+)", src):
        if key == "param":
            pname, default = val.split()[:2]
            meta["params"][pname.upper()] = float(default)
        elif key == "dur":
            meta["dur"] = float(val)
        else:
            meta[key] = val.strip()
    body = "\n".join(l for l in src.splitlines() if not l.strip().startswith("// @"))
    m = re.search(r"vec3\s+fx\s*\(\s*vec2\s+uv\s*\)\s*\{(.*)\}\s*$", body, re.S)
    if not m:
        raise ValueError("Write the effect as: vec3 fx(vec2 uv){ ... return colour; }")
    meta["glsl"] = m.group(1).strip()
    return meta


def forge(path, input_=None, name=None):
    meta = parse_header(Path(path).read_text(encoding="utf-8"))
    name = name or meta.get("name") or Path(path).stem
    spec = {"id": re.sub(r"[^a-z0-9-]+", "-", name.lower()).strip("-"), "name": name, "glsl": meta["glsl"], "params": meta["params"],
            "family": meta.get("family", "distort"), "slot": meta.get("slot", "accent"), "env": meta.get("env", "hit"),
            "dur": meta.get("dur", .6), "centre": meta.get("centre", "start"), "job": meta.get("job", name), "blend": False,
            "feedback": "TF(" in meta["glsl"]}
    frames = probe(input_)
    out = F.render_sequence(spec, frames, 1.0, env="swell")          # raises with the GLSL compiler log if it fails
    m = F.metrics(frames, out)
    spec["metrics"] = m
    verdict = "kept" if passes(m) else "kept with warnings"
    warnings = [f"{k}={m[k]} outside {GATES[k]}" for k in GATES if not GATES[k][0] <= m[k] <= GATES[k][1]]
    save(spec, "forge")
    sheet = F.lab_dir().parent / f"forge-{spec['id']}.jpg"
    F.contact_sheet([frames[len(frames) // 2], out[len(out) // 2], out[-1]], ["source", spec["id"] + " mid", "end"], sheet, cols=3)
    return {"id": spec["id"], "preset": "inv_" + spec["id"], "verdict": verdict, "warnings": warnings, "metrics": m, "sheet": str(sheet)}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    b = sp.add_parser("breed"); b.add_argument("--n", type=int, default=12); b.add_argument("--input"); b.add_argument("--seed", type=int)
    b.add_argument("--sheet"); b.add_argument("--film"); b.add_argument("--slot")
    f = sp.add_parser("forge"); f.add_argument("file"); f.add_argument("--input"); f.add_argument("--name")
    sp.add_parser("list"); sp.add_parser("drop").add_argument("id")
    a = ap.parse_args(argv)
    if a.cmd == "breed":
        print(json.dumps(breed(a.n, a.input, a.seed, a.film, sheet=a.sheet, slot=a.slot), indent=1))
    elif a.cmd == "forge":
        print(json.dumps(forge(a.file, a.input, a.name), indent=1))
    elif a.cmd == "list":
        for k, s in F.inventions().items():
            print(f"inv_{k:28s} {s.get('origin', ''):6s} {s.get('job', '')}")
    else:
        path = F.lab_dir() / f"{a.id}.json"
        path.unlink()
        print("removed", path)


if __name__ == "__main__":
    main()
