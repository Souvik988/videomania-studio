"""The director's plan: the reference's beats mapped onto the meaning of a new script, every decision explained.

    vm story <film> [--ref <dissection id>]     storyboard/director_plan.json + storyboard/plan.md for the film
    vm story --roles "<text>"                     what job each phrase of a text does (hook, problem, proof...)

A beat is one phrase of the voice. Each gets a job (role), from its words and where it falls:
  hook      the opening seconds, a question, a "did you know", a bold claim
  problem   what goes wrong, what it costs (die, fail, lose, mistake, never, struggle)
  proof     a number, a study, a measured fact
  method    how it is done (how, here's, step, first, then, use, with)
  turn      the change of direction (but, however, instead, so, yet)
  payoff    the result, the reveal, the name (this is, that's why, now, result)
  cta       what to do next (follow, save, comment, link, try, subscribe)
Each beat of the new script takes the reference beat that does the same job nearest its place in the film (a beat is
never copied twice in a row when another fits) and inherits what the director read there (vm see): the device, the
framing, where the words sit and how big, the case and weight, the camera move, the hit. The decisions are written
with their reason and the reference's timestamps, so a person can check each against the reference; why it works
stays a hypothesis. The emphasis words (numbers, negations, the strongest noun) light in the accent colour.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

ROLES = ("hook", "problem", "proof", "method", "turn", "payoff", "cta")
CUES = {
    "hook": r"\b(did you know|what if|why|stop|imagine|secret|nobody|everyone|most|never seen)\b|\?",
    "problem": r"\b(die|dies|fail|fails|lose|loses|lost|mistake|wrong|never|struggle|waste|hard|problem|boring|skip|bad)\b",
    "proof": r"\d|%|\b(research|study|studies|data|times|million|billion|thousand|percent|proven)\b",
    "method": r"\b(how|here's|step|first|then|use|using|with|opens|cuts|lands|build|make|add|try this)\b",
    "turn": r"^(but|however|instead|so|yet|until|now)\b",
    "payoff": r"\b(this is|that's why|result|finally|introducing|meet|welcome|now you|zero)\b",
    "cta": r"\b(follow|save|comment|link|subscribe|share|download|sign up|get yours|dm)\b",
}
STOP = set("a an the and or of to in on for with is are was be it this that these those you your we our i my at by as from".split())


def phrases(words: list[dict]) -> list[dict]:
    """the voice cut into phrases: at sentence ends, commas with a pause, or ~3 s"""
    out, cur = [], []
    for k, w in enumerate(words):
        cur.append(w)
        nxt = words[k + 1] if k + 1 < len(words) else None
        gap = (nxt["t0"] - w["t1"]) if nxt else 9
        end = re.search(r"[.!?]$", w["w"]) or (re.search(r"[,;:]$", w["w"]) and gap > 0.12) or gap > 0.45 or (cur[-1]["t1"] - cur[0]["t0"] > 3.0)
        if end or nxt is None:
            out.append({"t0": cur[0]["t0"], "t1": cur[-1]["t1"], "text": " ".join(x["w"] for x in cur), "words": cur})
            cur = []
    return out


def role_of(text: str, pos: float, first: bool, last: bool) -> tuple[str, str]:
    t = text.lower().strip()
    hits = [r for r in ROLES if re.search(CUES[r], t)]
    if last and ("cta" in hits or "payoff" in hits):
        return ("cta" if "cta" in hits else "payoff"), "the closing line" + (", a call to act" if "cta" in hits else ", the reveal")
    if first:
        return "hook", "the opening line: it must stop the scroll"
    for r in ("turn", "proof", "problem", "cta", "payoff", "method", "hook"):
        if r in hits:
            return r, f"its words ({re.search(CUES[r], t).group(0).strip()!r})"
    return ("payoff" if pos > 0.8 else "method"), "no cue words: by its place in the film"


def emphasis(ph: dict, n: int = 2) -> list[dict]:
    """the words a viewer must catch: numbers first, then negations and superlatives, then the longest content word"""
    def score(w):
        x = re.sub(r"[^\w%$]", "", w["w"]).lower()
        if not x or x in STOP:
            return -1
        return (3 if re.search(r"\d", x) else 2 if re.fullmatch(CUES["problem"].replace("\\b", "").strip("()"), x) or x in ("zero", "every", "all", "only", "best", "first") else 0) + len(x) / 20
    ranked = sorted((w for w in ph["words"] if score(w) > 0), key=score, reverse=True)
    return [{"w": w["w"], "t0": w["t0"]} for w in ranked[:n] if score(w) >= 0.3]


# ------------------------------------------------------------------------------------------------ the reference's beats
def ref_beats(sid: str) -> tuple[list[dict], dict, dict]:
    d_dir = vm_env.workbench() / "dissections" / sid
    d = json.loads((d_dir / "dissection.json").read_text(encoding="utf-8"))
    rf = d_dir / "reading.json"
    rd = json.loads(rf.read_text(encoding="utf-8")) if rf.exists() else {"shots": [], "summary": {}}
    reading = {s["i"]: s for s in rd["shots"]}
    dur = d.get("duration") or (d["shots"][-1]["t1"] if d["shots"] else 1)
    words = d.get("audio", {}).get("words", [])
    hits = d.get("audio", {}).get("hits", [])
    # a beat is a spoken phrase of the reference (finer than its shots), read through the shot it falls in;
    # a reference with no voice falls back to its shots
    units = [{"t0": ph["t0"], "t1": ph["t1"], "said": ph["text"]} for ph in phrases(words)] if words else             [{"t0": s["t0"], "t1": s["t1"], "said": ""} for s in d["shots"]]
    # words always on screen (a watermark, a label, a logo) are branding, not what a beat says: seen in most windows
    seen: dict = {}
    for x in rd["shots"]:
        for t in {t["text"].lower() for t in x["measured"]["text"]}:
            seen[t] = seen.get(t, 0) + 1
    static = {t for t, n in seen.items() if len(rd["shots"]) >= 3 and n >= 0.6 * len(rd["shots"])}
    tokens_static = {w for t in static for w in t.split()}
    beats = []
    for k, u in enumerate(units):
        mid = (u["t0"] + u["t1"]) / 2
        s = next((x for x in d["shots"] if x["t0"] <= mid < x["t1"]), d["shots"][-1])
        on_screen = " ".join(w for c in d.get("text", {}).get("cards", []) if u["t0"] - 0.2 <= c["t0"] < u["t1"]
                             for w in c["text"].split() if w.lower() not in tokens_static)
        role, why = role_of(u["said"] or on_screen, mid / dur, k == 0, k == len(units) - 1)
        # the director's reading of the window this beat falls in (long takes are read in ~3 s windows)
        r = next((x for x in rd["shots"] if x["t0"] <= mid < x["t1"]), None) or reading.get(s["i"], {})
        m, j = r.get("measured", {}), r.get("director", {})
        txt = sorted((t for t in m.get("text", []) if t["text"].lower() not in static), key=lambda t: -t["h"])[:1]
        beats.append({"i": s["i"], "k": k, "t0": round(u["t0"], 2), "t1": round(u["t1"], 2), "pos": round(mid / dur, 3), "role": role, "role_why": why,
                      "said": u["said"], "on_screen": on_screen,
                      "device": j.get("device") or m.get("device_guess") or s.get("kind"), "device_by": "director" if j.get("device") else "measured",
                      "shot_size": m.get("shot_size"), "subject": (m.get("subject") or {}).get("zone"),
                      "text": ({"zone": txt[0]["zone"], "h": txt[0]["h"], "case": txt[0]["case"], "weight": txt[0]["weight"]} if txt else None),
                      "type_style": j.get("type_style"), "composition": j.get("composition"), "why": j.get("why"),
                      "camera": s.get("camera", {}).get("move"), "transition_in": s.get("transition_in"),
                      "hit": next((h for h in hits if u["t0"] - 0.05 <= h < u["t1"]), None)})
    return beats, rd.get("summary", {}), d


def accent_of(rd_summary: dict, sid: str) -> str:
    rf = vm_env.workbench() / "dissections" / sid / "reading.json"
    if not rf.exists():
        return "#ffa530"
    best, score = "#ffa530", 0.0
    for s in json.loads(rf.read_text(encoding="utf-8"))["shots"]:
        for c in s["measured"]["palette"]:
            r, g, b = (int(c["hex"][i:i + 2], 16) for i in (1, 3, 5))
            mx, mn = max(r, g, b), min(r, g, b)
            sat, val = ((mx - mn) / mx if mx else 0), mx / 255
            sc = sat * val * min(1.0, c["share"] * 10)          # vivid, bright and really there: what reads on dark and light
            if sat > 0.45 and val > 0.72 and sc > score:
                best, score = c["hex"], sc
    return best


# ------------------------------------------------------------------------------------------------ mapping
def plan(film: str, sid: str | None = None) -> dict:
    p = vm_env.workbench() / "OpenMontage" / "projects" / film
    st = json.loads((p / "vm.json").read_text(encoding="utf-8")) if (p / "vm.json").exists() else {}
    sid = sid or st.get("recipe_from")
    if not sid:
        raise SystemExit("which reference? pass --ref <dissection id> (or build the film with vm run --recipe)")
    wd = json.loads((p / "transcript" / "words.json").read_text(encoding="utf-8"))
    words = [{"w": w["word"].strip(), "t0": float(w["start"]), "t1": float(w["end"])} for w in (wd.get("words", wd) if isinstance(wd, dict) else wd) if str(w.get("word", "")).strip()]
    total = words[-1]["t1"] if words else 1
    beats, summary, d = ref_beats(sid)
    if not beats:
        raise SystemExit(f"{sid} has no shots")
    out, prev = [], None
    phs = phrases(words)
    for k, ph in enumerate(phs):
        pos = (ph["t0"] + ph["t1"]) / 2 / total
        role, role_why = role_of(ph["text"], pos, k == 0, k == len(phs) - 1)
        has_num = bool(re.search(r"\d", ph["text"]))

        def cost(b):
            stat = "number" in str(b["device"]) or "stat" in str(b["device"])
            fit = (-0.3 if stat else 0) if has_num else (0.9 if stat else 0)   # a number card needs a number to show
            return (0 if b["role"] == role else 1.0) + abs(b["pos"] - pos) * 1.5 + (0.6 if prev is not None and b["k"] == prev else 0) + fit
        b = min(beats, key=cost)
        prev = b["k"]
        span = f"{sid} {b['t0']:.1f}-{b['t1']:.1f} s (shot #{b['i']})"
        same = b["role"] == role
        decisions = [
            {"what": "device", "value": b["device"],
             "why": f"{span} does the same job ({b['role']}) with a {b['device']}" if same else f"no {role} beat in {sid}: the nearest beat in the film's arc, {span}, a {b['device']}"},
        ]
        first = next((w for w in ph["words"] if re.sub(r"\W", "", w["w"]).lower() not in STOP), ph["words"][0])
        cow, cuts = d["metrics"].get("cuts_on_word", 0), len(d.get("cuts", []))
        if cuts >= 2 and cow >= 0.3:
            decisions.append({"what": "cut", "value": f"on '{first['w']}' at {first['t0']:.2f} s",
                              "why": f"{sid} cuts on a word {round(100 * cow)}% of the time; the phrase's first strong word keeps the picture in step with the voice"})
        else:
            decisions.append({"what": "cut", "value": f"no hard cut: a punch-in or reframe on '{first['w']}' at {first['t0']:.2f} s",
                              "why": f"{sid} is {'one continuous take' if cuts < 2 else 'cut off the words'} ({cuts} hard cut{'s' if cuts != 1 else ''}); it changes framing inside the take instead"})
        if b["shot_size"] and b["shot_size"] != "no face":
            decisions.append({"what": "framing", "value": f"{b['shot_size']}, subject {b['subject']}", "why": f"{span} frames its speaker so"})
        if b["text"]:
            decisions.append({"what": "words on screen", "value": f"{b['text']['zone']}, {round(b['text']['h'] * 100, 1)}% of the height, {b['text']['case']} case, {b['text']['weight']}"
                              + (f", {b['type_style']}" if b.get("type_style") else ""), "why": f"measured on {span}"})
        if b["camera"] and b["camera"] != "static":
            decisions.append({"what": "camera", "value": b["camera"], "why": f"{span} moves so"})
        if b["hit"] is not None:
            at = ph["t0"] + min(ph["t1"] - ph["t0"], b["hit"] - b["t0"]) * (ph["t1"] - ph["t0"]) / max(0.1, b["t1"] - b["t0"])
            decisions.append({"what": "sound", "value": f"a hit at {at:.2f} s", "why": f"{sid} lands a hit {b['hit'] - b['t0']:.2f} s into this beat ({b['hit']:.2f} s): the same place in ours"})
        emph = emphasis(ph)
        if emph:
            decisions.append({"what": "emphasis", "value": ", ".join(e["w"] for e in emph), "why": "the words to catch: numbers, then negations and absolutes, then the strongest content word"})
        out.append({"t0": round(ph["t0"], 2), "t1": round(ph["t1"], 2), "text": ph["text"], "role": role, "role_why": role_why,
                    "ref": {k_: b[k_] for k_ in ("i", "k", "t0", "t1", "role", "device", "device_by", "said", "on_screen", "why")},
                    "decisions": decisions, "emphasis": emph,
                    "hypothesis": b["why"] or f"the {role} beat holds attention the way {span} does (a hypothesis, not a measured effect)"})
    result = {"film": film, "reference": sid, "accent": accent_of(summary, sid), "reference_summary": summary, "beats": out,
              "arc": " → ".join(x["role"] for x in out)}
    sb = p / "storyboard"
    sb.mkdir(exist_ok=True)
    # the film's own recipe is its active plan (the captions read it); another reference is a treatment beside it
    tag = "" if sid == st.get("recipe_from") or not st.get("recipe_from") else f"-{sid}"
    result["active"] = not tag
    (sb / f"director_plan{tag}.json").write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding="utf-8")
    (sb / f"plan{tag}.md").write_text(plan_md(result, beats), encoding="utf-8")
    result["file"] = str(sb / f"plan{tag}.md")
    return result


def plan_md(r: dict, beats: list[dict]) -> str:
    L = [f"# Director's plan: {r['film']} in the structure of {r['reference']}", "",
         f"Arc of the new script: {r['arc']}", f"Arc of the reference: {' → '.join(b['role'] for b in beats)}", "",
         f"Accent colour (most saturated colour of the reference): `{r['accent']}`. Emphasis words light in it.", "",
         "Every decision names the reference shot it comes from: check it there. Why a beat works is a hypothesis.", ""]
    for k, b in enumerate(r["beats"], 1):
        L.append(f"## {k}. {b['t0']:.2f}–{b['t1']:.2f} s · {b['role']} — \"{b['text']}\"")
        L.append(f"*Role:* {b['role_why']}. *From:* {r['reference']} {b['ref']['t0']:.1f}–{b['ref']['t1']:.1f} s (shot #{b['ref']['i']}, {b['ref']['role']}"
                 + (f", said \"{b['ref']['said'][:60]}\"" if b['ref']['said'] else "") + (f", on screen \"{b['ref']['on_screen'][:40]}\"" if b['ref']['on_screen'] else "") + ")")
        for dcs in b["decisions"]:
            L.append(f"- **{dcs['what']}**: {dcs['value']} — {dcs['why']}")
        L.append(f"- *hypothesis*: {b['hypothesis']}")
        L.append("")
    return "\n".join(L)


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = list(argv if argv is not None else sys.argv[1:])
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    if args[0] == "--roles":
        text = " ".join(args[1:])
        ws, t = [], 0.0
        for w in text.split():
            ws.append({"w": w, "t0": t, "t1": t + 0.3}); t += 0.32
        phs = phrases(ws)
        for k, ph in enumerate(phs):
            print(f"{role_of(ph['text'], (k + 0.5) / len(phs), k == 0, k == len(phs) - 1)[0]:<8} {ph['text']}")
        return
    ref = args[args.index("--ref") + 1] if "--ref" in args else None
    r = plan(args[0], ref)
    print(json.dumps({"plan": r["file"],
                      "arc": r["arc"], "accent": r["accent"], "beats": len(r["beats"])}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
