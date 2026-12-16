"""Atlas Brain: the director that chooses from the whole atlas by the meaning of each line.

For every beat of the voiceover (line, story role, motif, energy) it ranks every operator, saved invention, text family,
time op and editing structure by:
  meaning   multilingual-e5 similarity between the line (+ brief) and what the technique is for
  slot      what the story role needs (hook, accent, cut, texture, grade, overlay, camera, time)
  energy    measured intensity of the effect vs the energy the beat wants
  taste     what the person rated well before (vm atlas rate), per technique and role
  novelty   never twice in a film (except the signature), and away from what the last films used
  surprise  temperature sampling and planned "creative leap" beats where a distant technique is chosen on purpose
Every film also gets a signature effect invented for it (a new stack bred and tested on the spot) that returns at the
turn, the payoff and the end: repetition with variation. Each decision carries its reason and the atlas IDs it realises.

Output goes into storyboard/atlas_plan.json (beats[].layers, text, time, why) plus film-level grade, structure, titles,
time ops and risers, and a readable storyboard/atlas_direction.md.
"""
import datetime
import hashlib
import json
import math
import random
import re
from functools import lru_cache
from pathlib import Path

import numpy as np

import atlas_fx as F
import atlas_text as TX
import atlas_edit as ED
import vm_env

ROLE_SLOTS = {  # (primary slots, companion slots, energy 0..1)
    "hook": (("hook",), ("texture", "grade", "overlay"), 1.0),
    "problem": (("accent", "grade", "time"), ("texture", "grade"), .55),
    "proof": (("accent", "camera", "overlay"), ("texture", "overlay"), .6),
    "method": (("accent", "camera", "frame"), ("overlay", "texture"), .6),
    "turn": (("cut", "accent"), ("overlay", "texture"), .85),
    "payoff": (("accent", "overlay", "cut"), ("overlay", "grade"), .95),
    "cta": (("accent", "camera", "frame"), ("overlay",), .75),
}
QUIET = {"memory", "intimate"}
# Effects that depict something concrete (weather, a sensor view, a globe): only when the words mean it.
LITERAL = {"ax_snowfall", "ax_rainfall", "ax_embers", "ax_aurora", "ax_caustics", "ax_lightning_bolt", "ax_night_vision", "ax_thermal",
           "ax_x_ray", "ax_infrared", "ax_sphere_wrap", "ax_ascii_glyphs", "ax_led_matrix", "ax_grid_overlay", "ax_zebra", "ax_motion_glow",
           "ax_day_for_night", "ax_burn_edges", "ax_crt_tube", "ax_vhs_tape", "ax_signal_lock", "ax_film_damage", "ax_sepia_vintage", "ax_old_film"}
TRIGGERS = {  # words (English, Hinglish, Hindi) that license a literal effect
    "ax_snowfall": "snow winter cold christmas freeze frozen ice बर्फ ठंड barf thand", "ax_rainfall": "rain storm monsoon wet drizzle tears cry बारिश barish",
    "ax_embers": "fire burn burning flame war ash spark passion hot heat आग aag", "ax_aurora": "aurora northern sky stars wonder magic cosmic",
    "ax_caustics": "water river sea ocean pool swim lake underwater नदी पानी paani nadi", "ax_lightning_bolt": "lightning thunder electric power shock zap energy bijli",
    "ax_night_vision": "night dark spy secret covert surveillance", "ax_thermal": "heat thermal hot temperature body sensor",
    "ax_x_ray": "inside hidden secret bones xray x-ray truth beneath", "ax_infrared": "surreal dream infrared alien",
    "ax_sphere_wrap": "world planet globe earth everywhere duniya", "ax_ascii_glyphs": "code hacker terminal computer data matrix ai software",
    "ax_led_matrix": "screen stadium display billboard led", "ax_grid_overlay": "data grid measure plan design analysis numbers",
    "ax_zebra": "overexposed camera exposure", "ax_motion_glow": "motion movement sensor detect", "ax_day_for_night": "night moon dark sleep",
    "ax_burn_edges": "burn memory ending end fire film", "ax_crt_tube": "tv television retro 80s 90s old screen broadcast",
    "ax_vhs_tape": "vhs tape retro childhood old home video 90s past", "ax_signal_lock": "signal tv channel broadcast connect",
    "ax_film_damage": "old archive history years ago vintage past", "ax_sepia_vintage": "old history years ago grandfather vintage past purana",
    "ax_old_film": "old archive history vintage"}
LOOKS = {"ax_grade", "ax_teal_orange", "ax_bleach_bypass", "ax_cross_process", "ax_film_print", "ax_vibrance_pop", "ax_vignette", "ax_halation",
         "ax_bloom_soft", "ax_two_strip", "ax_duotone", "ax_tritone", "ax_color_wash", "ax_sharpen", "ax_glow_darks", "ax_tilt_shift",
         "ax_sepia_vintage", "ax_day_for_night", "ax_mono_punch", "ax_film_grain", "ax_paper_texture"}
STRUCTURES = {  # editing style (atlas name) -> hold multiplier as a function of film progress p
    "Escalating cut rhythm": lambda p: 1.35 - 0.75 * p, "De-escalating cut rhythm": lambda p: 0.7 + 0.7 * p,
    "Rhythmic montage": lambda p: 0.85, "Rapid montage": lambda p: 0.6, "Contemplative pacing": lambda p: 1.6,
    "Metric montage": lambda p: 1.0, "Musical montage": lambda p: 0.9, "Tonal montage": lambda p: 1.15,
    "Associative montage": lambda p: 1.0, "Intellectual montage": lambda p: 1.1, "Episodic montage": lambda p: 1.0,
    "Process montage": lambda p: 0.8, "Repetition with variation": lambda p: 1.0, "Essay-film style": lambda p: 1.25,
    "Subjective editing": lambda p: 1.1, "Discontinuity editing": lambda p: 0.75, "Training montage": lambda p: 1.2 - 0.6 * p,
    "Hook–demonstration–payoff edit": lambda p: 0.8 if p < .2 else 1.0, "Expository documentary style": lambda p: 1.2,
}
STOP = set("a an the and or but if then so to of in on at for with from by is are was were be been it this that these those i you he she we they "
           "my your our their me him her us them not no yes do does did just very really can will would should could have has had "
           "hai hain ka ki ke ko se mein aur ye wo kya bhi to".split())


def licensed(key, text):
    words = _words(text)
    return bool(words & set(TRIGGERS.get(key, "").split()))


def lab():
    return F.lab_dir().parent


# ---------------------------------------------------------------------------------------------- meaning
@lru_cache(maxsize=1)
def embedder():
    try:
        import pocket
        return pocket.Embedder()
    except Exception:  # noqa: BLE001 - offline / no model: fall back to word overlap
        return None


def _words(s):
    return {w for w in re.findall(r"[\wऀ-ॿ]+", s.lower()) if w not in STOP}


def pool():
    """Every candidate visual technique: operators + inventions (+ passage text for meaning)."""
    items = {}
    for k, o in F.OPS.items():
        items["ax_" + k] = dict(kind="op", id=k, slot=o["slot"], family=o["family"], text=f"{o['job']} {o['keys']}")
    for k, s in F.inventions().items():
        items["inv_" + k] = dict(kind="inv", id=k, slot=s.get("slot", "accent"), family=s.get("family", "distort"),
                                 text=f"{s.get('job', '')} {s.get('name', '')}")
    return items


def vectors(texts, kind):
    """Cached e5 passage vectors for a list of texts."""
    emb = embedder()
    if emb is None:
        return None
    key = hashlib.sha1(("\n".join(texts) + kind).encode()).hexdigest()[:16]
    cache = lab() / f"vec-{kind}-{key}.npy"
    if cache.exists():
        return np.load(cache)
    v = emb.embed(texts, "passage: ")
    for old in lab().glob(f"vec-{kind}-*.npy"):
        old.unlink(missing_ok=True)
    np.save(cache, v)
    return v


def similarity(query, texts, kind):
    v = vectors(texts, kind)
    if v is None:
        q = _words(query)
        return np.array([len(q & _words(t)) / (1 + len(_words(t)) ** .5) for t in texts], np.float32)
    qv = embedder().embed([query], "query: ")[0]
    s = v @ qv
    return (s - s.mean()) / (s.std() + 1e-6)


# ---------------------------------------------------------------------------------------------- measured energy
def intensities(items):
    """How strongly each technique changes a picture (0..1), measured once on a test picture and cached."""
    path = lab() / "intensity.json"
    known = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    missing = [k for k in items if k not in known]
    if missing:
        frames = F.synthetic_probe(192, 108, 4)
        for k in missing:
            it = items[k]
            try:
                out = F.render_sequence(it["id"], frames, 1.0, env="flat")
                known[k] = F.metrics(frames, out)["change"]
            except Exception:  # noqa: BLE001
                known[k] = 0.1
        path.write_text(json.dumps(known), encoding="utf-8")
    vals = np.array([known[k] for k in items], np.float32)
    ranks = vals.argsort().argsort() / max(1, len(vals) - 1)
    return dict(zip(items, ranks.tolist()))


# ---------------------------------------------------------------------------------------------- taste + history
def taste():
    path = lab() / "taste.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def taste_bonus(t, key, role):
    a, b = t.get(f"{key}|{role}", t.get(key, [1, 1]))
    return (a / (a + b) - 0.5) * 1.2


def history(film, last=10):
    path = lab() / "usage.jsonl"
    if not path.exists():
        return {}
    rows = [json.loads(l) for l in path.read_text(encoding="utf-8").splitlines() if l.strip()]
    rows = [r for r in rows if r["film"] != film][-last:]
    counts = {}
    for r in rows:
        for k in set(r["used"]):
            counts[k] = counts.get(k, 0) + 1
    return counts


def record_usage(film, used, signature):
    path = lab() / "usage.jsonl"
    rows = [json.loads(l) for l in path.read_text(encoding="utf-8").splitlines() if l.strip()] if path.exists() else []
    rows = [r for r in rows if r["film"] != film]
    rows.append({"film": film, "date": datetime.date.today().isoformat(), "used": sorted(set(used)), "signature": signature})
    path.write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")


def rate(film, score, note=""):
    """The person's verdict on a film (1-5) teaches the director which techniques work, per story role."""
    p = Path(film) if Path(film).is_dir() else (__import__("vm_run").proj(film, create=False))
    plan_path = p / "storyboard/atlas_plan.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    reward = (float(score) - 1) / 4
    t = taste()
    for b in plan["beats"]:
        for key in [*b.get("layers", []), "text:" + (b.get("text_fx") or {}).get("family", ""), "time:" + (b.get("time") or {}).get("op", "")]:
            if key.endswith(":"):
                continue
            for k in (f"{key}|{b['role']}", key):
                a, bb = t.get(k, [1, 1])
                t[k] = [a + reward, bb + (1 - reward)]
    (lab() / "taste.json").write_text(json.dumps(t, indent=0), encoding="utf-8")
    with (lab() / "ratings.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps({"film": str(film), "score": score, "note": note, "date": datetime.date.today().isoformat()}) + "\n")
    return {"film": str(film), "score": score, "techniques_updated": len(t)}


# ---------------------------------------------------------------------------------------------- atlas provenance
@lru_cache(maxsize=1)
def reverse_index():
    import atlas_compile
    rows = atlas_compile.compiled()
    rank = {"exact": 0, "close": 1, "family": 2}
    idx = {}
    for vid, r in rows.items():
        if r["engine"] in ("glsl", "text", "time", "sound") and r.get("target"):
            idx.setdefault(f"{r['engine']}:{r['target']}", []).append((rank.get(r["fidelity"], 3), vid))
    return {k: [v for _, v in sorted(vs)[:4]] for k, vs in idx.items()}


def atlas_ids_for(key):
    if key.startswith("ax_"):
        return reverse_index().get("glsl:" + key[3:], [])
    return reverse_index().get(key, [])


def structure_id(name):
    import vm_atlas
    return next((r["id"] for r in vm_atlas.catalogue()["entries"] if r["name"] == name), None)


# ---------------------------------------------------------------------------------------------- choosing
def choose(rng, scored, temperature):
    keys = list(scored)
    s = np.array([scored[k] for k in keys], np.float64)
    if temperature <= 0:
        return keys[int(s.argmax())]
    g = -np.log(-np.log(np.array([rng.random() for _ in keys]) + 1e-12) + 1e-12)
    return keys[int((s / temperature + g).argmax())]


def hero_text(line, max_words=4):
    words = line.replace("—", " ").split()
    num = next((i for i, w in enumerate(words) if re.search(r"\d", w)), None)
    if len(words) <= max_words:
        return " ".join(words).strip(" ,.;:!?")
    if num is not None:
        return " ".join(words[num:num + max_words]).strip(" ,.;:!?")
    content = [(len(w), i) for i, w in enumerate(words) if w.lower().strip(",.!?") not in STOP]
    keep = sorted(i for _, i in sorted(content, reverse=True)[:max_words])
    return " ".join(words[i] for i in keep).strip(" ,.;:!?")


def number_in(text):
    m = re.search(r"([₹$€£]?)\s?(\d[\d,]*\.?\d*)\s?(%|k|K|x|X|\+)?", text)
    if not m:
        return None
    val = float(m.group(2).replace(",", ""))
    return {"to": val, "prefix": m.group(1) or "", "suffix": m.group(3) or ""}


def signature_for(film, rng, input_clip=None):
    """Breed one new effect for this film (kept only if it passes the gates)."""
    import atlas_invent
    for old_id, spec in F.inventions().items():   # a re-planned film replaces its earlier, unrated signature
        if spec.get("film") == film and spec.get("origin") == "breed" and not taste().get("inv_" + old_id):
            (F.lab_dir() / f"{old_id}.json").unlink(missing_ok=True)
    try:
        res = atlas_invent.breed(n=1, input_=input_clip, seed=rng.randint(0, 10 ** 6), film=film, keep=1, slot="accent")
        if res["kept"]:
            return "inv_" + res["kept"][0]["id"], res["kept"][0]["job"]
    except Exception:  # noqa: BLE001 - a film never fails because invention failed
        pass
    return None, None


def direct(plan, p, st, a=None, creativity=None):
    """Enrich an atlas plan in place: layers, text, time ops, grade, structure, titles, risers."""
    film = p.name
    tuning = st.get("tuning", {})
    creativity = float(creativity if creativity is not None else tuning.get("atlas_creativity", 0.55))
    rng = random.Random(plan["seed"] ^ 0x5A17)
    items = pool()
    keys = list(items)
    texts = [items[k]["text"] for k in keys]
    energy = intensities(items)
    hist = history(film)
    t = taste()
    brief = plan.get("brief", "") + " " + plan.get("style", "")
    beats = plan["beats"]
    n = len(beats)
    used, explain = [], []

    # film-level: editing structure and grade from the whole script
    script = " ".join(b["text"] for b in beats)
    snames = list(STRUCTURES)
    import vm_atlas
    sdesc = {r["name"]: r.get("what_it_does", "") for r in vm_atlas.catalogue()["entries"] if r["name"] in STRUCTURES}
    ssim = similarity(brief + " " + script[:500], [f"{s}. {sdesc.get(s, '')}" for s in snames], "structures")
    sscore = {s: float(ssim[i]) - 0.6 * hist.get("structure:" + s, 0) for i, s in enumerate(snames)}
    structure = choose(rng, sscore, 0.35 + creativity * 0.6)
    quiet_share = sum(b["motif"] in QUIET for b in beats) / max(1, n)
    gsim = similarity(brief + " " + script[:400], texts, "pool")
    grades = {k: 1.4 * float(gsim[i]) - 0.8 * hist.get(k, 0) + taste_bonus(t, k, "grade") for i, k in enumerate(keys)
              if k in LOOKS and (k not in LITERAL or licensed(k, brief + " " + script))}
    grade = choose(rng, grades, 0.3 + creativity * 0.5)
    used += [grade, "structure:" + structure]

    sig, sig_job = (None, None)
    if creativity >= 0.3 and n >= 3:
        clip = None
        try:
            reels = st.get("reels")
            if reels and Path(reels).is_dir():
                clip = next((str(x) for x in sorted(Path(reels).glob("*.mp4"))), None)
        except OSError:
            clip = None
        sig, sig_job = signature_for(film, rng, clip)
        if sig:
            items = pool(); keys = list(items); texts = [items[k]["text"] for k in keys]
            energy = intensities(items)
    sig_beats = {i for i, b in enumerate(beats) if b["role"] in ("turn", "payoff")} | ({n - 1} if n > 2 else set())
    leap_every = max(3, int(round(6 - 4 * creativity)))
    titles, time_ops, risers = [], [], []
    last_title, last_time = -9.0, -9.0
    text_used = set()
    fam_names = list(TX.FAMILIES)
    fam_texts = [TX.FAMILIES[f]["job"] for f in fam_names]

    for i, b in enumerate(beats):
        if b.get("lesson") or b.get("directed"):
            used += b.get("layers", [])
            continue                                   # the person's lessons and explicit direction win
        role = b["role"] if not (b["role"] == "hook" and i > 0) else "turn"   # only the first beat is the hook
        prim_slots, comp_slots, want = ROLE_SLOTS.get(role, ROLE_SLOTS["method"])
        if b["motif"] in QUIET:
            want *= 0.6
        want = min(1.0, want * float(b.get("amount", 1.0)) + 0.1)
        query = f"{b['text']} ({role}, {b['motif']}) {brief}"
        sim = similarity(query, texts, "pool")
        leap = i > 0 and i % leap_every == 0 and role not in ("hook", "cta")

        def score(slots, comp=False):
            out = {}
            for j, k in enumerate(keys):
                it = items[k]
                if it["slot"] not in slots:
                    continue
                if k in LITERAL and not licensed(k, b["text"] + " " + brief):
                    continue                                   # weather, sensors, globes only when the words mean them
                s = (0.5 if leap else 1.6) * float(sim[j])
                s -= 1.3 * abs(energy[k] - (want * (0.45 if comp else 1.0)))
                s += taste_bonus(t, k, role)
                s -= 0.5 * hist.get(k, 0) - (0.9 if leap and hist.get(k, 0) == 0 else 0)
                if k in used:
                    s -= 2.5
                out[k] = s
            return out

        if role == "hook" and i == 0:
            hooks = score(("hook",))
            hooks.update({k: v for k, v in score(("accent",)).items() if energy[k] > .85})
            primary = choose(rng, hooks, 0.25 + 0.4 * creativity)
        elif sig and i in sig_beats:
            primary = sig
        else:
            primary = choose(rng, score(prim_slots), 0.25 + 0.5 * creativity)
        companion = choose(rng, score(comp_slots, True), 0.3 + 0.5 * creativity)
        layers = [primary, companion] if companion != primary else [primary]
        label = items[primary]["text"].replace("Invented: ", "invented: ")
        why = (f"{role} / {b['motif']}: '{label.split(':')[0][:70] if not label.startswith('invented') else label[:90]}'"
               + (" [creative leap: a deliberately distant technique]" if leap else "")
               + (" [film signature]" if primary == sig else ""))
        b["layers"] = layers
        b["why"] = (b.get("why", "") + " | atlas: " + why).strip(" |")
        b["atlas_ids"] = list(dict.fromkeys([*b.get("atlas_ids", []), *atlas_ids_for(primary)[:2], *atlas_ids_for(companion)[:1]]))
        b["amount"] = round(min(1.0, max(0.35, want + rng.uniform(-.08, .08))), 3)
        used += layers

        # typography: hero words on key beats, numbers become counters
        end = beats[i + 1]["at"] if i + 1 < n else plan["duration"]
        span = end - b["at"]
        hero = role in ("hook", "turn", "payoff", "cta") or number_in(b["text"]) or len(b["text"].split()) <= 4
        if hero and span >= 1.0 and b["at"] - last_title >= 4.5 - 2.0 * creativity:
            num = number_in(b["text"])
            if num:
                fam = "counter"
            else:
                fs = similarity(f"{b['text']} ({role}, {b['motif']})", fam_texts, "textfams")
                fscore = {f: float(fs[j]) - (2.0 if f in text_used else 0) + taste_bonus(t, "text:" + f, role)
                          for j, f in enumerate(fam_names) if f not in ("counter", "karaoke", "word_highlight")}
                fam = choose(rng, fscore, 0.3 + 0.5 * creativity)
            text_used.add(fam)
            exit_ = rng.choice(list(TX.EXITS)) if rng.random() < 0.5 + 0.3 * creativity else None
            title = {"t": round(b["at"] + 0.08, 3), "dur": round(min(span - 0.1, 2.8), 3), "text": hero_text(b["text"]).upper() if fam != "counter" else "",
                     "family": fam, "exit": exit_, "y": 0.34 if b["motif"] not in QUIET else 0.42, "role": role}
            if num:
                title.update(count_to=num["to"], prefix=num["prefix"], suffix=num["suffix"])
            titles.append(title)
            b["text_fx"] = {"family": fam, "text": title["text"] or f"{num['prefix']}{num['to']:g}{num['suffix']}", "exit": exit_}
            b["atlas_ids"] += atlas_ids_for("text:" + fam)[:1]
            last_title = b["at"]
            used.append("text:" + fam)

        # time: a remap on turns, payoffs and momentum, never in the first second
        if b["at"] > 1.0 and span > 1.2 and b["at"] - last_time >= 7 - 3 * creativity and (role in ("turn", "payoff") or b["motif"] == "momentum" or leap):
            ops = {"turn": ["ramp_to_freeze", "freeze", "rewind", "stutter"], "payoff": ["speed_ramp", "instant_replay", "time_compress_reveal"]}.get(
                role, ["speed_ramp", "step_print", "ping_pong", "slow_motion"])
            tscore = {o: taste_bonus(t, "time:" + o, role) - (1.5 if "time:" + o in used else 0) + rng.random() * creativity for o in ops}
            op = max(tscore, key=tscore.get)
            dur = round(min(span * 0.6, {"freeze": .7, "ramp_to_freeze": 1.0, "stutter": .6}.get(op, 1.2)), 3)
            time_ops.append({"op": op, "at": round(b["at"] + 0.15, 3), "dur": dur, "why": f"{role}: {ED.PICTURE.get(op, ('', ''))[1] if op in ED.PICTURE else op}"})
            b["time"] = {"op": op, "dur": dur}
            b["atlas_ids"] += atlas_ids_for("time:" + op)[:1]
            last_time = b["at"]
            used.append("time:" + op)
        if role == "payoff" and b["at"] > 3.0 and not risers:
            risers.append({"at": round(b["at"] - 1.2, 3), "dur": 1.2, "why": "build anticipation into the payoff"})
        explain.append((b, layers, why))

    plan["grade"] = {"fx": grade, "amount": round(0.45 + 0.25 * (1 - quiet_share), 3), "atlas_ids": atlas_ids_for(grade)[:2]}
    plan["structure"] = {"name": structure, "atlas_id": structure_id(structure)}
    plan["signature"] = {"fx": sig, "job": sig_job} if sig else None
    plan["titles"], plan["time_ops"], plan["risers"] = titles, time_ops, risers
    plan["creativity"] = creativity
    record_usage(film, used, sig)
    write_direction(p, plan, explain)
    return plan


def hold_factor(plan, t):
    s = (plan.get("structure") or {}).get("name")
    fn = STRUCTURES.get(s)
    pace = float(taste().get("pace", 1.0))            # learned from the person's trims (atlas_learn)
    return (fn(t / max(1e-6, plan["duration"])) if fn else 1.0) * min(1.6, max(0.5, pace))


def write_direction(p, plan, explain):
    lines = [f"# Atlas direction: {p.name}", "", f"Structure: **{plan['structure']['name']}** ({plan['structure']['atlas_id']})",
             f"Grade: `{plan['grade']['fx']}` at {plan['grade']['amount']}", f"Creativity: {plan['creativity']}"]
    if plan.get("signature"):
        lines.append(f"Signature (invented for this film): `{plan['signature']['fx']}`: {plan['signature']['job']}")
    lines += ["", "| t | role | line | layers | text | time | why |", "|---|---|---|---|---|---|---|"]
    for b, layers, why in explain:
        tx = (b.get("text_fx") or {}).get("family", "")
        tm = (b.get("time") or {}).get("op", "")
        lines.append(f"| {b['at']:.2f} | {b['role']} | {b['text'][:48]} | {' + '.join(layers)} | {tx} | {tm} | {why[:90]} |")
    (p / "storyboard").mkdir(exist_ok=True)
    (p / "storyboard/atlas_direction.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------------------------- build-time passes
def apply_time_ops(p, plan, film):
    ops = plan.get("time_ops") or []
    if not ops:
        return None
    out = film.with_name(film.stem + "_timed.mp4")
    ED.apply_many(film, out, ops)
    out.replace(film)
    return len(ops)


def apply_titles(p, plan, film):
    titles = plan.get("titles") or []
    if not titles:
        return None
    W, H = TX.probe_size(film)
    blocks, header = [], None
    for k, ti in enumerate(titles):
        ass, _ = TX.build(ti["text"] or "0", ti["family"], ti["t"], ti["dur"], W, H, exit=ti.get("exit"), cy=ti.get("y", .34),
                          seed=k + 3, count_to=ti.get("count_to", 100), prefix=ti.get("prefix", ""), suffix=ti.get("suffix", ""))
        head, _, events = ass.partition("[Events]\n")
        header = header or head
        blocks.append(events.split("\n", 1)[1])
    merged = header + "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n" + "".join(blocks)
    out = film.with_name(film.stem + "_titled.mp4")
    TX.render(merged, film, out)
    out.replace(film)
    return len(titles)


def apply_risers(p, plan, film):
    rs = plan.get("risers") or []
    if not rs:
        return None
    for r in rs:
        out = film.with_name(film.stem + "_riser.mp4")
        ED.sound("riser", film, out, r["at"], r["dur"])
        out.replace(film)
    return len(rs)


def plan_film(film, creativity=None, take=None):
    """Re-direct an existing film's atlas plan (no render) and return the direction table."""
    p = Path(film) if Path(film).is_dir() else (__import__("vm_run").proj(film, create=False))
    plan = vm_env.read_json(p / "storyboard/atlas_plan.json")
    state = vm_env.read_json(p / "vm.json") if (p / "vm.json").exists() else {}
    if take is not None:
        plan["seed"] = (plan["seed"] * 1000003 + int(take)) & 0xFFFFFFFF
    for b in plan["beats"]:
        if not b.get("lesson") and not b.get("directed"):
            b.pop("text_fx", None); b.pop("time", None)
    direct(plan, p, state, None, creativity)
    vm_env.write_json(p / "storyboard/atlas_plan.json", plan)
    return (p / "storyboard/atlas_direction.md").read_text(encoding="utf-8")
