"""Translate dialogue, music, the reference library and personal lessons into editable scene and effect cues."""
import hashlib
import json
import random
import re
import sqlite3
import sys
from functools import lru_cache
from pathlib import Path

import vm_atlas as atlas
import vm_env
from vm_story import ROLES, role_of

PLAN = "storyboard/atlas_plan.json"
PRESETS = {r["id"]: r for r in vm_env.read_json(vm_env.SKILL_DIR / "engines/fx_presets.json")}
try:  # atlas GPU operators and saved inventions are always valid layers, even before fx_presets.json is re-exported
    import atlas_fx as _afx
    PRESETS.update({"ax_" + k: {"id": "ax_" + k, "family": o["family"]} for k, o in _afx.OPS.items()})
    PRESETS.update({"inv_" + k: {"id": "inv_" + k, "family": s_.get("family", "distort")} for k, s_ in _afx.inventions().items()})
except Exception:  # noqa: BLE001
    pass
# Each treatment combines a story/camera principle, a picture accent, and a separate texture or colour pass.
# Only in-house implementations are selected here. The source record remains identifiable in the plan.
TREATMENTS = {
    "memory": ("Flashback structure", "Establishing shot", "pull", "Keep depth behind the subject; reveal its surroundings.",
               ["film_burn", "light_leak", "vhs"], ["film_grain", "bw_hit"], "calm_reflective"),
    "intimate": ("Contemplative pacing", "Close-up", "push", "Stay at eye level, with one subject and breathing room.",
                 ["zoom_punch", "bloom_pulse"], ["film_grain", "light_leak"], "cinematic_minimal"),
    "digital": ("Discontinuity editing", "Frame within a frame", "slide", "Use the screen edge to frame the point of attention.",
                ["glitch_cut", "pixel_cut", "frame_stutter"], ["rgb_split", "crt"], "upbeat_tech"),
    "momentum": ("Escalating cut rhythm", "Tracking shot", "slide", "Leave space in front of the movement; carry its direction across the cut.",
                 ["whip_cut", "zoom_cut", "zoom_blur"], ["chromatic", "echo_trails"], "tension_to_release"),
    "explain": ("Process montage", "Negative-space composition", "push", "Frame the detail being explained and reserve negative space for the label.",
                ["zoom_punch", "freeze_hold"], ["film_grain", "color_pop"], "warm_corporate"),
    "reveal": ("Reveal cut", "Wide shot", "pull", "Start on the detail and widen to reveal the relationship.",
               ["light_leak", "flare_streak", "zoom_cut"], ["color_pop", "bloom_pulse"], "warm_corporate"),
}
MOTIFS = {
    "memory": "memory memories nostalgic nostalgia archival archive childhood vintage yesterday remembered past flashback याद पुरानी",
    "intimate": "quiet slow tender love soft calm intimate reflective wedding grief breath silence शांति प्यार",
    "digital": "glitch digital signal pixel computer software code interface data cyber screen game error टेक्नोलॉजी",
    "momentum": "speed fast urgent sprint race run rush dance action kinetic chase दौड़ तेज",
    "explain": "explain lesson science demo tutorial proof product step measure सीखो",
    "reveal": "unveil reveal surprise finally dawn arrival खुलासा",
}
ROLE_MOTIF = dict(hook="momentum", problem="intimate", proof="explain", method="explain", turn="digital", payoff="reveal", cta="reveal")
QUIET = {"memory", "intimate"}


def words(text):
    return set(re.findall(r"[\w\u0900-\u097f]+", text.casefold()))


def motif(text, brief, role):
    line, direction = words(text), words(brief)
    scores = {m: 3 * len(line & words(keys)) + 2 * len(direction & words(keys)) for m, keys in MOTIFS.items()}
    return max(scores, key=scores.get) if max(scores.values()) else ROLE_MOTIF[role]


@lru_cache(maxsize=64)
def source_id(name):
    matches = [r for r in atlas.records().values() if r.get("name") == name]
    return next((r["id"] for r in matches if r.get("research_group") == "editorial"), matches[0]["id"])


def research_notes(query):
    """Read the existing index of the user's checked-out GitHub libraries, without running reference code."""
    import pocket
    path = vm_env.workbench() / "pocket/pocket.db"
    expr = pocket.fts_query(query) if path.is_file() else ""
    if not expr:
        return []
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    try:
        return [dict(r) for r in db.execute(
            "SELECT items.id,items.name,items.engine,items.path,items.summary FROM items JOIN fts ON items.n=fts.rowid "
            "WHERE fts MATCH ? ORDER BY bm25(fts,6,2,4,3,1) LIMIT 3", (expr,))]
    finally:
        db.close()


def fingerprint(text):
    return int.from_bytes(hashlib.sha256(text.encode("utf-8")).digest()[:4], "big")


def choose_lesson(saved, text, brief, role):
    candidates = []
    for row in saved:
        if role not in row["roles"]:
            continue
        score = sum((3 if words(k) <= words(text) else 1 if words(k) <= words(brief) else 0)
                    for k in row["keywords"] if words(k))
        if score:
            candidates.append((score, row["name"], row))
    return max(candidates)[2] if candidates else None


def music_features(path):
    from music_map import analyse
    duration = float(vm_env.ffprobe(path)["format"]["duration"])
    if duration >= 4:
        try:
            return analyse(Path(path))
        except (ValueError, IndexError, ZeroDivisionError) as exc:
            reason = str(exc)
    else:
        reason = "track shorter than four seconds"
    # An unreliable beat grid must never move the voice or fabricate musical accents.
    return {"bpm": None, "beat_times": [], "character": "unmeasured tempo", "sections": [], "analysis_note": reason}


def create(p, a, st):
    voice = p / st["voice"]
    duration = float(vm_env.ffprobe(voice)["format"]["duration"])
    measured = music_features(a.music) if a.music else None
    phrases = vm_env.read_json(p / "transcript/phrases.json")
    if not phrases and st.get("music_only") and measured:
        phrases = [{"start": r["start"], "end": r["end"], "text": f"{a.brief or 'Instrumental sequence'} — {r['label']} musical energy"}
                   for r in measured.get("sections", [])]
    if not phrases:
        phrases = [{"start": 0, "end": duration, "text": a.brief or "Instrumental opening"}]
    brief = a.brief or ""
    style = st.get("style") or ""
    if style:
        import vm_style
        style += " " + str(vm_style.get(style).get("family", ""))
    direction = brief + " " + style
    project_seed = fingerprint(p.name + direction + str(st.get("tuning", {}).get("atlas_take", 1)))
    saved = atlas.lessons()
    examples = atlas.examples(p.name)
    from vm_atlas_study import recall
    topic = " ".join([direction, *[ph["text"] for ph in phrases]])[:600]
    research = research_notes(topic)
    readings = recall(topic)
    from vm_atlas_adapters import shaders
    shader_names = shaders()
    def normalized(name):
        return re.sub(r"[^a-z0-9]+", " ", re.sub(r"(?<=[a-z])(?=[A-Z])", " ", name).casefold()).strip()
    requested_shader = next((name for name in sorted(shader_names, key=lambda n: (-len(n), n))
                             if name not in ("DisplacementMap", "LumaWipe") and
                             (f" {normalized(name)} transition " in f" {normalized(brief)} " or
                              f" {name.casefold()} shader " in f" {brief.casefold()} ")), None)
    beats = []
    for i, ph in enumerate(phrases):
        line = ph["text"]
        t = min(duration, max(0., float(ph["start"])))
        if t >= duration:
            continue
        role, reason = role_of(line, t / duration, i == 0, i == len(phrases) - 1)
        mode = motif(line, direction, role)
        edit, composition, camera, framing, primary, secondary, _ = TREATMENTS[mode]
        rng = random.Random(project_seed ^ fingerprint(line) ^ i)
        lesson = choose_lesson(saved, line, brief, role)
        fx = rng.choice(primary)
        if beats and fx == beats[-1]["layers"][0] and len(primary) > 1:
            fx = rng.choice([x for x in primary if x != fx])
        if role == "hook":
            fx = {"digital": "glitch_hook", "momentum": "universe_warp", "reveal": "shockwave"}.get(mode, "zoom_punch")
        # A reference technique can bias the accent when it shares a usable local primitive.
        cues = words(" ".join(row["name"] for row in research))
        informed = [x for x in secondary if words(x.replace("_", " ")) <= cues]
        recalled = examples.get((role, mode))
        counterpart = recalled[0] if recalled and recalled[0] in secondary else rng.choice(informed or secondary)
        layers = [fx, counterpart]
        ids = [source_id(edit), source_id(composition)]
        if lesson:
            layers = list(lesson["layers"])
            if role == "hook" and layers[0] not in ("zoom_punch", "shake", "digital_glitch") and PRESETS[layers[0]]["family"] != "hook":
                layers = [fx, *layers[:2]]
            ids.extend(lesson["atlas_ids"])
        beat = {"at": round(t if beats else 0., 3), "speech_at": t, "text": line, "role": role, "why": reason,
                "motif": mode, "edit": edit, "camera": camera, "composition": framing, "atlas_ids": ids,
                "layers": list(dict.fromkeys(layers)), "amount": round(rng.uniform(0.40, 0.64) if mode in QUIET else rng.uniform(0.74, 1.0), 3)}
        if recalled and counterpart == recalled[0] and not lesson:
            beat["prior_render"] = recalled[1]
        if lesson and lesson.get("apply_id"):
            beat["insert"] = {"id": lesson["apply_id"], "text": line}
        if lesson:
            beat["lesson"] = {"name": lesson["name"], "source": lesson["source"], "why": lesson["why"]}
        if i and not lesson and (role in ("turn", "payoff") or i == 1):
            from atlas_reveal import recipe
            beat["reveal"] = recipe(mode, rng)
            shader_pool = {"memory": ["FilmBurn", "Dreamy"], "intimate": ["CrossZoom", "WaterDrop"],
                           "digital": ["GlitchMemories", "Pixelize"], "momentum": ["DirectionalWarp", "WhipSpin"],
                           "explain": ["WindowSlices", "Cube"], "reveal": ["CircleOpen", "ApertureWipe"]}
            if requested_shader or (i > 1 and i % 2 == 0):
                available = [n for n in shader_pool[mode] if n in shader_names]
                if available or requested_shader:
                    shader = requested_shader or rng.choice(available)
                    beat["reveal"] = {"shader": shader}
                    beat["atlas_ids"].append(next(r["id"] for r in atlas.catalogue()["entries"]
                                                  if r["research_group"] == "gl_transitions" and r["name"] == shader))
        beats.append(beat)
    if not beats:
        raise ValueError("No usable dialogue or brief within the media duration")
    from vm_atlas_inserts import requested_title
    title = requested_title(brief, beats[0]["text"])
    if title:
        beats[0]["insert"] = title
    mode = motif(" ".join(ph["text"] for ph in phrases), direction, "method")
    music = {"kind": "source-audio" if a.clip else "procedural", "mood": TREATMENTS[mode][-1], "beat_times": []}
    if measured:
        music.update(kind="supplied", path=str(a.music), bpm=measured["bpm"], beat_times=measured["beat_times"],
                     character=measured["character"])
    elif st.get("tuning", {}).get("atlas_music") is False or re.search(r"\b(no music|without music|voice only|a cappella)\b", brief, re.I):
        music["kind"] = "none"
    captions = {"from": "atlas", "words_per_card": 4 if mode in QUIET else 3, "position": "bottom",
                "animation": "phrase" if mode in QUIET else "word-by-word build", "size": 0.06}
    result = {"version": 1, "seed": project_seed, "duration": duration, "brief": brief, "style": style,
              "reference": st.get("recipe_from"), "research": research, "readings": readings, "music": music, "captions": captions, "beats": beats,
              "brief_matches": [atlas.compact(r) for r in atlas.search(brief, 5)] if brief else []}
    if st.get("tuning", {}).get("atlas_brain", True) is not False:
        try:  # the atlas brain: every technique in the atlas, chosen by meaning, energy, taste and novelty
            import atlas_brain
            atlas_brain.direct(result, p, st, a)
        except Exception as exc:  # noqa: BLE001 - the classic treatment still stands
            result.setdefault("warnings", []).append(f"atlas brain: {exc}")
    vm_env.write_json(p / PLAN, result)
    return result


def score(p, plan):
    music = plan["music"]
    if music["kind"] == "supplied":
        return music["path"]
    if music["kind"] != "procedural":
        return None
    sys.path.insert(0, str(vm_env.openmontage()))
    from tools.audio.procedural_score import ProceduralScore
    destination = p / "audio/atlas-score.wav"
    destination.parent.mkdir(parents=True, exist_ok=True)
    beats = plan["beats"]
    roles = dict(hook="intro", problem="problem", turn="reveal", payoff="resolve", method="build", proof="build", cta="outro")
    sections = [{"start": b["at"], "end": beats[i+1]["at"] if i+1 < len(beats) else plan["duration"],
                 "role": roles[b["role"]], "energy": b["amount"]} for i, b in enumerate(beats)]
    inputs = dict(mood=music["mood"], seed=plan["seed"], duration_seconds=max(2., plan["duration"]), sections=sections,
                  anchors=[b["at"] for b in beats if b["role"] in ("turn", "payoff")])
    import tempfile
    receipt = destination.with_suffix(".json")
    if destination.is_file() and receipt.is_file():
        cached = vm_env.read_json(receipt)
        if (cached.get("provenance", {}).get("seed") == inputs["seed"] and cached.get("mood") == inputs["mood"]
                and cached.get("duration_seconds") == inputs["duration_seconds"] and cached.get("atlas_sections", cached.get("sections")) == sections
                and cached.get("anchors") == [v for v in inputs["anchors"] if 0.5 < v < inputs["duration_seconds"]]):
            music.update(bpm=cached["bpm"], beat_times=cached["beats"], provenance=cached["provenance"])
            vm_env.write_json(p / PLAN, plan)
            return str(destination)
    with tempfile.TemporaryDirectory(dir=destination.parent) as folder:
        staged = Path(folder) / destination.name
        result = ProceduralScore().execute(dict(inputs, output_path=str(staged)))
        if result.success:
            staged.replace(destination)
            vm_env.write_json(receipt, dict(result.data, output=str(destination), atlas_sections=sections))
    if not result.success:
        raise ValueError(result.error)
    music.update(bpm=result.data["bpm"], beat_times=result.data["beats"], provenance=result.data["provenance"])
    vm_env.write_json(p / PLAN, plan)
    return str(destination)


def nearest(times, t, tolerance):
    from bisect import bisect_left
    i = bisect_left(times, t)
    best = min(times[max(0, i-1):i+1], key=lambda s: abs(s-t), default=t)
    return best if abs(best-t) <= tolerance else t


def cut_grid(plan):
    duration = plan["duration"]
    bounds = [0.]
    for i, b in enumerate(plan["beats"]):
        start = b["at"]
        end = plan["beats"][i+1]["at"] if i+1 < len(plan["beats"]) else duration
        # Longer holds for reflection, shorter coverage for momentum. Music moves picture cuts only.
        hold = {"intimate": 3.8, "memory": 3.1, "momentum": 0.95, "digital": 1.25}.get(b["motif"], 2.3)
        if plan.get("structure"):
            import atlas_brain
            hold *= atlas_brain.hold_factor(plan, start)
        count = max(1, round((end-start)/hold))
        for n in range(count):
            edge = nearest(plan["music"]["beat_times"], start + (end-start)*n/count, 0.14)
            if bounds[-1]+0.4 <= edge <= duration-0.4:
                bounds.append(round(edge*30)/30)
    bounds.append(duration)
    return {"beats": [{"t0": x, "t1": y} for x, y in zip(bounds, bounds[1:])]}


def install_cues(p, plan, keep_reference):
    cues_path = p / "storyboard/fx_cues.json"
    existing = vm_env.read_json(cues_path) if cues_path.exists() else {"cues": []}
    montage = p / "storyboard/montage.json"
    cuts = [row["t0"] for row in vm_env.read_json(montage)["beats"][1:]] if montage.is_file() else []
    if keep_reference and existing["cues"]:
        # Reference timing, sounds and principal effect stay in control.
        cues = existing["cues"]
        for c in cues:
            b = next((b for b in reversed(plan["beats"]) if b["at"] <= c["t"]), plan["beats"][0])
            if b.get("directed"):
                c.update(fx=b["layers"][0], amount=b["amount"], why=b["why"])
            c["layers"] = [x for x in b["layers"][1:] if x != c["fx"] and x not in FLASHES]
            c["atlas_ids"] = b["atlas_ids"]
        # An explicitly directed shader has priority over a scouted reference's generic accent.
        for b in plan["beats"]:
            if not cuts or "shader" not in b.get("reveal", {}):
                continue
            cut = min(cuts, key=lambda t: abs(t-b["at"]))
            if cut < 0.7 or cut >= plan["duration"]-0.1:
                continue
            cues = [c for c in cues if c["t"] < 0.3 or abs(c["t"]-cut) > 0.55]
            cues.append(dict(t=cut, fx="atlas_reveal", dur=min(0.48, plan["duration"]-cut), params=b["reveal"],
                             layers=[], amount=b["amount"], atlas_ids=b["atlas_ids"], why=b["why"]))
        cues.sort(key=lambda c: c["t"])
    else:
        cues = []
        for b in plan["beats"]:
            t = nearest(plan["music"]["beat_times"], b["at"], 0.12) if cues else 0.
            if cues and t - cues[-1]["t"] < (2.7 if b["motif"] in QUIET else 1.35):
                continue
            parts = b["layers"]
            if not parts or len(parts) > 3 or any(x not in PRESETS for x in parts):
                raise ValueError(f"Unknown or oversized effect stack at {t}")
            c = {"t": round(t, 3), "fx": parts[0], "layers": [x for x in parts[1:] if x not in FLASHES],
                 "amount": b["amount"], "why": f"{b['role']}: {b['edit']}. {b['why']}", "atlas_ids": b["atlas_ids"]}
            if cues and "reveal" in b and cuts:
                boundary = min(cuts, key=lambda x: abs(x-t))
                if abs(boundary-t) <= 0.18 and boundary >= cues[-1]["t"]+1.0:
                    c.update(t=round(boundary, 3), fx="atlas_reveal", params=b["reveal"],
                             layers=parts[1:2], dur=min(0.52, plan["duration"]-boundary),
                             why=c["why"] + " Hold the outgoing frame and reveal the incoming shot through its luminance.")
                    if "shader" not in b["reveal"]:
                        c["atlas_ids"] = [*c["atlas_ids"], source_id("Luma reveal")]
            if b["motif"] in QUIET:
                c["sfx"] = [{"id": "impact-medium-soft" if not cues else "shimmer-short-soft", "at": "start", "gain_db": -9}]
            cues.append(c)
    grade = plan.get("grade")
    if grade and grade.get("fx") in PRESETS and not any(c.get("film_grade") for c in cues):
        cues.append({"t": 0.0, "fx": grade["fx"], "dur": round(plan["duration"], 3), "env": "hold", "amount": grade["amount"], "sfx": [],
                     "film_grade": True, "atlas_ids": grade.get("atlas_ids", []), "why": "film grade chosen by the atlas brain"})
        cues.sort(key=lambda c: (c["t"], bool(c.get("film_grade"))))
    vm_env.write_json(cues_path, dict(existing, duration=plan["duration"], cues=cues))
    path = p / "storyboard/captions_style.json"
    if not path.exists() or vm_env.read_json(path).get("from") == "atlas":
        vm_env.write_json(path, plan["captions"])
    title_ids = {"TERM-001", "TERM-003", "TERM-024", "VE-01326", "VE-01853"}
    if any((b.get("insert") or {}).get("id") in title_ids for b in plan["beats"]):
        style = vm_env.read_json(path)
        if style.get("position") == "center":
            style.update(position="bottom", placement_reason="Keep the central title clear of spoken captions")
            vm_env.write_json(path, style)


FLASHES = {"flash_white", "flash_color", "flash_cut", "invert_flash", "negative", "flash_zoom_hook", "ax_exposure_flash", "ax_strobe", "ax_invert"}
