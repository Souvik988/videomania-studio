"""Search the supplied editing atlas, resolve host requirements, and teach the director recipes."""
import argparse
import json
import os
import re
import sqlite3
import zipfile
from functools import lru_cache
from pathlib import Path

import vm_env

ARCHIVE = vm_env.SKILL_DIR / "atlas" / "Video_Editing_Atlas_Complete.zip"


@lru_cache(maxsize=1)
def catalogue():
    with zipfile.ZipFile(ARCHIVE) as archive:
        return json.loads(archive.read("Video_Editing_Atlas.json"))


@lru_cache(maxsize=1)
def records():
    data = catalogue()
    return {r["id"]: r for r in data["entries"] + data["user_terms"]}


def record(key):
    key = key.removeprefix("atlas:")
    if key.upper() in records():
        return records()[key.upper()]
    for row in records().values():
        if row.get("stable_key") == key:
            return row
    raise ValueError(f"Unknown atlas ID or stable key: {key}")


def title(r):
    return r.get("name") or r["user_term"]


@lru_cache(maxsize=1)
def index():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED, name, aliases, family, body)")
    for r in records().values():
        db.execute("INSERT INTO docs VALUES(?,?,?,?,?)", (
            r["id"], title(r), " ".join(r.get("aliases", [])) + " " + r.get("normalized_names", ""),
            r.get("category", "") + " " + r.get("software", ""),
            json.dumps(r, ensure_ascii=False)))
    return db


def search(query, limit=8):
    words = re.findall(r"\w+", query.casefold())
    if not words:
        return []
    if query.upper() in records():
        return [records()[query.upper()]]
    exact = [r for r in records().values() if query.casefold() in
             {s.casefold() for s in [title(r), *r.get("aliases", [])]}]
    expr = " OR ".join('"' + w + '"' for w in words[:40])
    hits = index().execute("SELECT id FROM docs WHERE docs MATCH ? ORDER BY bm25(docs,0,12,9,4,1) LIMIT ?",
                           (expr, limit))
    result = {r["id"]: r for r in exact}
    for (key,) in hits:
        result[key] = records()[key]
    return list(result.values())[:limit]


def compact(r):
    return {"id": r["id"], "name": title(r), "family": r.get("category", "Your terms"),
            "purpose": r.get("what_it_does") or r["build_essentials"], "software": r.get("software", "editorial")}


def related_implementations(row):
    """Offer named local alternatives for the editor to inspect. Name similarity does not prove parity."""
    from vm_presets import _rows
    def terms(name):
        name = re.sub(r"^(?:BCC\+?\s*|S_|CC )", "", name, flags=re.I)
        return set(re.findall(r"\w+", re.sub(r"([a-z])([A-Z])", r"\1 \2", name).replace("_", " ").lower()))
    names = [terms(x) for x in (title(row), *row.get("aliases", []))]
    matches = []
    for local in _rows():
        tokens = terms(local["name"])
        score = max(len(n & tokens)/max(1,len(n | tokens)) for n in names)
        if score >= 0.62:
            matches.append((score,local["id"],local))
    return [{k:r[k] for k in ("id","name","engine","use")} for _,_,r in sorted(matches, key=lambda x:(-x[0],x[1]))[:6]]


def library_rows():
    import atlas_compile
    built = atlas_compile.compiled()
    for r in records().values():
        item = compact(r)
        b = built.get(r["id"], {})
        local = f" · local: {b.get('engine')} {b.get('target')} ({b.get('fidelity')})" if b else ""
        yield dict(id="atlas:" + r["id"], kind="reference", name=item["name"], engine=item["software"],
                   summary=item["family"] + " · " + item["purpose"] + local,
                   tags=" ".join([*r.get("aliases", []), *r.get("tags", []), r.get("normalized_names", "")]),
                   use=("vm atlas make " + r["id"] + " CLIP -o OUT") if b.get("engine") not in (None, "edit", "control", "graphic", "tool")
                   else "vm atlas show " + r["id"])


def local_recipe_db():
    # A unique key and a single SQLite transaction keep concurrent teaching and repeated imports safe.
    location = os.environ.get("VIDEOMANIA_ATLAS_MEMORY") or vm_env.workbench() / "atlas-lessons.sqlite3"
    db = sqlite3.connect(location, timeout=15)
    db.execute("CREATE TABLE IF NOT EXISTS examples (film TEXT, role TEXT, motif TEXT, layer TEXT, PRIMARY KEY(film,role,motif))")
    db.execute("CREATE TABLE IF NOT EXISTS lessons (name TEXT PRIMARY KEY, body TEXT NOT NULL)")
    return db


def remember_checked(film, plan, cues):
    """Remember actual rendered layers after QA. Technical success does not measure taste."""
    db = local_recipe_db()
    try:
        with db:
            db.execute("DELETE FROM examples WHERE film=?", (film,))
            for c in cues:
                if not c.get("layers"):
                    continue
                b = min(plan["beats"], key=lambda b: abs(b["at"] - c["t"]))
                db.execute("INSERT OR REPLACE INTO examples VALUES(?,?,?,?)",
                           (film, b["role"], b["motif"], c["layers"][0]))
    finally:
        db.close()


def examples(film):
    db = local_recipe_db()
    try:
        return {(role,motif): (layer,source) for role,motif,layer,source in db.execute(
            "SELECT role,motif,layer,film FROM examples WHERE film!=? ORDER BY rowid", (film,))}
    finally:
        db.close()


def validate_lesson(row):
    from vm_atlas_director import PRESETS, ROLES
    def strings(key):
        v = row.get(key)
        if not isinstance(v, list) or not v or not all(isinstance(x, str) and x.strip() for x in v):
            raise ValueError(f"{key} needs a nonempty list of strings")
        return v
    for key in ("name", "source", "why"):
        if not isinstance(row.get(key), str) or not row[key].strip():
            raise ValueError(f"Missing {key}")
    refs = strings("atlas_ids")
    for ref in refs:
        record(ref)
    if row.get("apply_id"):
        from vm_atlas_adapters import route
        if route(record(row["apply_id"]))["adapter"] not in ("recipe", "video-filter"):
            raise ValueError("A lesson insert needs a local visual recipe or video filter")
    layers = strings("layers")
    if len(layers) > 3 or any(x not in PRESETS for x in layers):
        raise ValueError("Use one to three local effect IDs from 'vm atlas parts'")
    roles = strings("roles")
    if set(roles) - set(ROLES):
        raise ValueError("Invalid story role")
    strings("keywords")
    data = {key: row[key] for key in ("name", "source", "why", "atlas_ids", "roles", "keywords", "layers")}
    if row.get("apply_id"):
        data["apply_id"] = row["apply_id"]
    return data


def teach(path):
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    rows = [validate_lesson(r) for r in (data if isinstance(data, list) else [data])]
    db = local_recipe_db()
    try:
        with db:
            db.executemany("INSERT OR REPLACE INTO lessons VALUES (?,?)",
                           [(r["name"], json.dumps(r, ensure_ascii=False)) for r in rows])
    finally:
        db.close()
    return {"saved": [r["name"] for r in rows]}


def lessons():
    db = local_recipe_db()
    try:
        return [json.loads(body) for (body,) in db.execute("SELECT body FROM lessons ORDER BY name")]
    finally:
        db.close()


ENGINE_COMMANDS = {
    "fx": "atlas_fx", "text": "atlas_text", "edit": "atlas_edit", "compile": "atlas_compile", "invent": "atlas_invent",
}


def _source_record(engine, target, entry):
    row = record(entry)
    entries = catalogue()["entries"]
    if engine == "gl-transition" and row.get("research_group") != "gl_transitions":
        return next(x for x in entries if x.get("research_group") == "gl_transitions" and x["name"] == target)
    if engine == "xfade" and row.get("research_group") != "ffmpeg":
        return next(x for x in entries if x.get("name") == "xfade / " + target)
    if engine == "ffmpeg" and row.get("research_group") != "ffmpeg":
        return next(x for x in entries if x.get("research_group") == "ffmpeg" and x["name"] == target)
    return row


def make(entry, src, dest, args):
    """Render ANY atlas entry locally through its compiled route (operator, shader, text, time, sound, FFmpeg, recipe)."""
    import atlas_compile
    r = atlas_compile.compiled()[entry.upper()]
    e, t = r["engine"], r["target"]
    if e == "glsl":
        import atlas_fx
        argv = ["render", t, str(src), "-o", str(dest), "--amount", str(args.amount)]
        if args.at is not None:
            argv += ["--start", str(args.at), "--dur", str(args.duration)]
        atlas_fx.main(argv + [x for p in args.param for x in ("--param", p)])
    elif e == "text":
        import atlas_text
        argv = ["render", t, "--text", args.text or "MAKE IT MOVE", "-i", str(src), "-o", str(dest), "--start", str(args.at or 0.3),
                "--dur", str(max(args.duration, 1.5))]
        atlas_text.main(argv + (["--exit", r["exit"]] if r.get("exit") else []))
    elif e in ("time", "sound"):
        import atlas_edit
        atlas_edit.main(["picture" if e == "time" else "sound", t, str(src), "-o", str(dest), "--at", str(args.at or 0.5), "--dur", str(args.duration)])
    elif e in ("gl-transition", "xfade", "ffmpeg", "recipe"):
        import vm_atlas_adapters as adapters
        ns = argparse.Namespace(input=Path(src), output=Path(dest), next=args.next, port=None, text=args.text, words=None, mask=args.mask,
                                duration=args.duration, param=args.param)
        return dict(adapters.apply(_source_record(e, t, entry), ns), fidelity=r["fidelity"])
    else:
        return {"entry": entry, "engine": e, "target": t, "status": "not a single-clip render", "how": r.get("rule") or r["how"]}
    return {"entry": entry, "engine": e, "target": t, "fidelity": r["fidelity"], "render": str(dest)}


def main(argv=None):
    import sys
    argv = list(sys.argv[1:] if argv is None else argv)
    if argv[:1] and argv[0] in ("live", "sync", "add", "rm"):
        import atlas_web
        return atlas_web.main(argv)
    if argv[:1] and argv[0] in ("proxy", "planar", "cutout", "behind"):
        import atlas_vfx
        return atlas_vfx.main(argv)
    if argv[:1] == ["detect"]:
        import atlas_detect
        return atlas_detect.main(argv[1:])
    if argv[:1] == ["learn"]:
        import atlas_learn
        return atlas_learn.main(argv[1:])
    if argv[:1] and argv[0] in ENGINE_COMMANDS:
        import importlib
        return importlib.import_module(ENGINE_COMMANDS[argv[0]]).main(argv[1:])
    if argv[:1] == ["rate"]:
        import atlas_brain
        print(json.dumps(atlas_brain.rate(argv[1], float(argv[2]), " ".join(argv[3:])), indent=2))
        return
    if argv[:1] == ["brain"]:
        import atlas_brain
        rest = argv[1:]
        cr = float(rest[rest.index("--creativity") + 1]) if "--creativity" in rest else None
        take = int(rest[rest.index("--take") + 1]) if "--take" in rest else None
        print(atlas_brain.plan_film(rest[0], cr, take))
        return
    if argv[:1] == ["make"]:
        mp = argparse.ArgumentParser(prog="vm atlas make", description=make.__doc__)
        mp.add_argument("id"); mp.add_argument("input", type=Path); mp.add_argument("-o", "--output", type=Path, required=True)
        mp.add_argument("--next", type=Path); mp.add_argument("--mask", type=Path); mp.add_argument("--text"); mp.add_argument("--at", type=float)
        mp.add_argument("--duration", type=float, default=0.5); mp.add_argument("--amount", type=float, default=1.0)
        mp.add_argument("--param", action="append", default=[])
        m = mp.parse_args(argv[1:])
        print(json.dumps(make(m.id, m.input, m.output, m), indent=2, ensure_ascii=False))
        return
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("stats")
    sub.add_parser("coverage", help="Count the entries for each adapter on this machine")
    direct = sub.add_parser("direct", help="Write a story-driven beat decision and invalidate downstream renders")
    direct.add_argument("film")
    direct.add_argument("beat", type=int)
    direct.add_argument("decision", help="inline JSON object of layers, insert, shader, camera, composition, why or amount")
    sub.add_parser("guide", help="Read the complete guide supplied in the archive")
    sub.add_parser("source").add_argument("url")
    sub.add_parser("parts")
    sub.add_parser("lessons")
    reading = sub.add_parser("study", help="Read an article URL or local text file into the personal reference library")
    reading.add_argument("location")
    reading.add_argument("--source", help="Original URL or reference name for a supplied file")
    sub.add_parser("recall").add_argument("query")
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--limit", type=int, default=8, choices=range(1, 51), metavar="1..50")
    sub.add_parser("show").add_argument("id")
    sub.add_parser("teach").add_argument("file", type=Path)
    f = sub.add_parser("apply", help="Render a single-input FFmpeg filter or a named two-clip transition")
    f.add_argument("id")
    f.add_argument("input", type=Path)
    f.add_argument("-o", "--output", type=Path, required=True)
    f.add_argument("--next", type=Path)
    f.add_argument("--port", action="append", type=Path, help="additional input for a multi-input filter, in port order")
    f.add_argument("--text", help="title copy for a text construction")
    f.add_argument("--words", type=Path, help="timed transcript JSON for lyric animation")
    f.add_argument("--mask", type=Path, help="image used by a displacement or luma shader")
    f.add_argument("--duration", type=float, default=0.5)
    f.add_argument("--param", action="append", default=[], help="documented FFmpeg option=value")
    host = sub.add_parser("jsx", help="Create a host-side After Effects script for a selected layer")
    host.add_argument("id")
    host.add_argument("--preset-file", type=Path, help="Installed After Effects .ffx for disambiguation")
    host.add_argument("-o", "--output", type=Path, required=True)
    a = parser.parse_args(argv)
    import vm_atlas_adapters as adapters
    if a.action == "stats":
        data = catalogue()
        result = {"edition": data["metadata"]["edition"], "counts": data["metadata"]["counts"],
                  "terms": len(data["user_terms"]), "sources": len(data["sources"])}
    elif a.action == "direct":
        from vm_atlas_direction import direct
        result = direct(a.film, a.beat, json.loads(a.decision))
    elif a.action == "guide":
        with zipfile.ZipFile(ARCHIVE) as archive:
            print(archive.read("Video_Editing_Atlas_Guide.md").decode("utf-8-sig"))
        return
    elif a.action == "source":
        result = next((r for r in catalogue()["sources"] if r["url"] == a.url), None)
        if result is None:
            raise ValueError("Unknown atlas source")
    elif a.action == "coverage":
        from collections import Counter
        import atlas_compile
        result = {"host_adapters": Counter(adapters.route(r)["adapter"] for r in catalogue()["entries"]),
                  "local_build": atlas_compile.coverage()}
    elif a.action == "parts":
        from vm_atlas_director import PRESETS
        result = list(PRESETS)
    elif a.action == "show":
        row = record(a.id)
        import atlas_compile
        result = dict(row, route=adapters.route(row), local_build=atlas_compile.compiled().get(row["id"]),
                      related_implementations=related_implementations(row))
    elif a.action == "search":
        result = [compact(r) for r in search(a.query, a.limit)]
    elif a.action == "teach":
        result = teach(a.file)
    elif a.action in ("study","recall"):
        import vm_atlas_study
        result = vm_atlas_study.study(a.location, a.source) if a.action == "study" else vm_atlas_study.recall(a.query)
    elif a.action == "lessons":
        result = lessons()
    elif a.action == "jsx":
        result = adapters.export_jsx(record(a.id), a.output, a.preset_file)
    else:
        result = adapters.apply(record(a.id), a)
    print(json.dumps(result, ensure_ascii=False, indent=2))
