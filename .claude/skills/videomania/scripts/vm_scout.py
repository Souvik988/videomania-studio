"""The editor's hands: before building, look at how the best videos in this niche are edited, learn them, then build.

    vm scout <film> [--brief "..."] [--limit 6]               1) read the film's words (transcript or script) -> the niche
                                                                 2) match the presets we already have (styles, recipes, Pocket)
                                                                 3) search the web for the best-edited videos of that niche
                                                                    (Pinterest, Instagram reels, YouTube Shorts, TikTok)
                                                                 4) download each briefly, learn its style (vm style learn),
                                                                    delete the video: only the numbers are kept
                                                                 5) write brief/scout.md + storyboard/scout.json: the pick
    vm scout <film> --queries                                 only print the searches (for an agent to run with its tools)
    vm scout <film> --results results.json                    use search results an agent already found (its Firecrawl tools)

Search runs through the Firecrawl CLI when it has a key (`firecrawl login`); otherwise the agent runs the printed
queries with its own Firecrawl tools and passes the results back (--results). Videos come down with yt-dlp, at most
--max-seconds each, and are deleted after learning: the editor keeps measurements and notes, never other people's videos.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

PLATFORMS = {
    "pinterest": (r"pinterest\.[a-z.]+/pin/\d+", "site:pinterest.com {q} video edit"),
    "instagram": (r"instagram\.com/(reel|reels|p)/[\w-]+", "site:instagram.com/reel {q} edit"),
    "youtube": (r"youtube\.com/shorts/[\w-]+", "site:youtube.com/shorts {q} edit"),
    "tiktok": (r"tiktok\.com/@[\w.-]+/video/\d+", "site:tiktok.com {q} edit"),
}
STOP = set("""a an the and or but if then so to of in on at by for with from as is are was were be been being it its this that these those
i you he she we they me my your our their his her them us do does did done have has had not no yes can could will would should may might
just very really more most much many some any all each every than too also only about into over after before again out up down off
what which who whom when where why how there here get got make made like want need lets let s t don ll ve re m o y""".split())


def sh(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def project(film: str) -> Path:
    p = vm_env.workbench() / "OpenMontage" / "projects" / film
    if not p.exists():
        raise SystemExit(f"no film '{film}'")
    return p


def words_of(p: Path, brief: str | None) -> str:
    parts = [brief or ""]
    for f in (p / "transcript" / "transcript.json", p / "transcript" / "words.json", p / "input" / "script.txt", p / "brief" / "brief.md"):
        if f.exists():
            t = f.read_text(encoding="utf-8", errors="ignore")
            if f.suffix == ".json":
                try:
                    d = json.loads(t)
                    t = " ".join(s_.get("text", "") for s_ in d.get("segments", [])) or " ".join(w.get("word", "") for w in d.get("words", []))
                except Exception:
                    pass
            parts.append(t)
    return " ".join(parts)


NICHES = {
    "video editing tips": ("video editing reel motion graphics", "edit edits editing editor reel reels hook cuts cut capcut premiere after effects transition video videos creator content views retention"),
    "ai and tech": ("AI tech explainer motion graphics", "ai artificial intelligence app apps software code coding developer automation agent agents tech startup saas tool tools"),
    "marketing and business": ("business marketing promo motion graphics", "business brand brands marketing sales sell customers customer offer offers growth agency ads ad clients revenue shop store diwali"),
    "finance": ("finance money explainer motion graphics", "money finance invest investing stock stocks crypto wealth rich income budget saving savings loan"),
    "fitness and health": ("fitness workout reel edit", "fitness workout gym health body muscle diet protein weight training"),
    "food": ("food recipe reel edit", "food recipe cook cooking kitchen restaurant chef taste meal coffee"),
    "travel": ("travel cinematic reel edit", "travel trip city mountains beach hotel journey explore country"),
    "real estate": ("real estate video edit", "house home property real estate apartment villa rent buy agent listing"),
    "motivation": ("motivational quote edit", "life success dream dreams discipline motivation mindset future believe never quit"),
    "education": ("educational explainer animation", "learn learning brain study students school science facts know"),
    "fashion and beauty": ("fashion beauty reel edit", "fashion style outfit makeup beauty skin skincare hair wear"),
}


def niche(text: str, k: int = 6) -> list[str]:
    """the niche label first (from a keyword map), then the film's own most frequent meaningful words"""
    toks = [w.lower() for w in re.findall(r"[A-Za-z][A-Za-z'-]{2,}", text)]
    c = Counter(w for w in toks if w not in STOP)
    scores = {label: sum(c[w] for w in kw.split()) for label, (_, kw) in NICHES.items()}
    best = max(scores, key=scores.get) if scores and max(scores.values()) > 0 else None
    words = [w for w, _ in c.most_common(k)]
    return ([best] if best else []) + words


def local_matches(query: str, k: int = 6) -> dict:
    import vm_presets
    hits = vm_presets.search(query, k=k * 2)
    styles = []
    sd = S.parent / "styles" / "index.json"
    if sd.exists():
        q = set(query.lower().split())
        for s_ in json.loads(sd.read_text(encoding="utf-8")):
            score = sum(1 for t in s_.get("tags", []) + s_["family"].split("-") + s_["name"].lower().split() if t.lower() in q)
            styles.append((score, s_))
        styles = [s_ for sc, s_ in sorted(styles, key=lambda x: -x[0]) if sc > 0][:k]
    return {"presets": [{"id": h["id"], "name": h["name"], "kind": h.get("kind")} for h in hits[:k]], "styles": [{"id": s_["id"], "name": s_["name"], "family": s_["family"]} for s_ in styles]}


def queries(topic: list[str], brief: str | None) -> list[dict]:
    label = topic[0] if topic and topic[0] in NICHES else None
    q = NICHES[label][0] if label else (" ".join(topic[:3]) or (brief or "motion graphics reel"))
    if brief:
        q = f"{brief} {q}".strip()
    out = [{"platform": name, "query": tpl.format(q=q)} for name, (_, tpl) in PLATFORMS.items()]
    out.append({"platform": "web", "query": f"best edited {q} viral short video"})
    return out


def firecrawl_search(q: str, limit: int) -> list[dict]:
    exe = shutil.which("firecrawl")
    if not exe:
        return []
    r = sh([exe, "search", q, "--limit", limit, "--json"], timeout=120)
    if r.returncode:
        return []
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        return []
    web = d.get("data", {}).get("web", d.get("web", [])) if isinstance(d, dict) else []
    return [{"url": w.get("url"), "title": w.get("title", "")} for w in web if w.get("url")]


def video_urls(results: list[dict]) -> list[dict]:
    seen, out = set(), []
    for r in results:
        if not isinstance(r, dict):
            continue
        raw = r.get("url") or ""
        try:
            parts = urlsplit(raw)
            host = (parts.hostname or "").lower()
        except ValueError:
            continue
        if parts.scheme not in ("http", "https"):
            continue
        domain = re.sub(r"^(?:www|m|[a-z]{2})\.", "", host)
        for name, (rx, _) in PLATFORMS.items():
            if not re.fullmatch(rx + "/?", domain + parts.path):
                continue
            canonical = "www.pinterest.com" if name == "pinterest" else domain
            url = f"https://{canonical}{parts.path.rstrip('/')}"
            if url in seen:
                continue
            seen.add(url)
            views = r.get("view_count", r.get("video_view_count"))
            out.append({"platform": name, "url": url, "title": (r.get("title") or r.get("caption") or "")[:180],
                        "view_count": views if type(views) is int and views >= 0 else None})
    out.sort(key=lambda ref: ref["view_count"] if ref["view_count"] is not None else -1, reverse=True)
    return out


def fetch_and_learn(film: str, refs: list[dict], limit: int, max_seconds: int) -> list[dict]:
    import vm_style
    py = vm_env.venv_python()
    learned = []
    with tempfile.TemporaryDirectory() as d:
        for n, ref in enumerate(refs, 1):
            if len(learned) >= limit:
                break
            out = Path(d) / f"ref{n}.mp4"
            try:
                r = sh([py, "-m", "yt_dlp", "-q", "--write-info-json", "--no-playlist", "--no-warnings", "-f", "bv*[height<=720]+ba/b[height<=720]/bv*+ba/b", "--merge-output-format", "mp4", "--max-filesize", "80M",
                    "--download-sections", f"*0-{max_seconds}", "--force-keyframes-at-cuts", "-o", str(out), ref["url"]], timeout=240)
            except subprocess.TimeoutExpired:
                ref["error"] = "reference download timed out"
                continue
            if r.returncode or not out.exists():
                ref["error"] = (r.stderr or "download failed").strip()[-160:]
                continue
            info = out.with_suffix(".info.json")
            if info.is_file():
                count = vm_env.read_json(info).get("view_count")
                if type(count) is int and count >= 0:
                    ref["view_count"] = count
            sid = "sc-" + hashlib.sha256(ref["url"].encode()).hexdigest()[:16]
            try:
                vm_style.learn(argparse.Namespace(video=[out], id=sid, name=(ref.get("title") or ref["platform"])[:60],
                                                  notes=f"Reference: {ref['url']}"), keep_preview=False)
            except (SystemExit, RuntimeError, ValueError, OSError) as e:
                ref["error"] = str(e)[:160]
                continue
            st = vm_style.get(sid)
            st["source_url"] = ref["url"]
            (vm_style.STYLES / sid / "style.json").write_text(json.dumps(st, indent=1, ensure_ascii=False), encoding="utf-8")
            ref["style"] = sid
            learned.append({"view_count": ref.get("view_count"), "id": sid, "url": ref["url"], "platform": ref["platform"], "family": st["family"], "cuts_per_sec": st["pace"]["cuts_per_sec"],
                            "events_per_sec": st["energy"].get("events_per_sec"), "energy": st["energy"]["mean"], "ground": st["frame"]["ground"]})
            out.unlink(missing_ok=True)                 # the video itself is not kept
    return learned


def pick(learned: list[dict], local: dict) -> dict:
    """the style to build in: the family most of the best references share, its closest learned reference, else a local preset"""
    if learned:
        fam = Counter(x["family"] for x in learned).most_common(1)[0][0]
        same = [x for x in learned if x["family"] == fam]
        mean = {k: sum(x[k] or 0 for x in same) / len(same) for k in ("cuts_per_sec", "energy")}
        best = min(same, key=lambda x: abs(x["cuts_per_sec"] - mean["cuts_per_sec"]) + abs(x["energy"] - mean["energy"]))
        return {"style": best["id"], "family": fam, "why": f"{len(same)} of {len(learned)} references are {fam}; {best['id']} is closest to their average pace and energy"}
    if local["styles"]:
        s_ = local["styles"][0]
        return {"style": s_["id"], "family": s_["family"], "why": "no web reference could be learned: the closest local style preset"}
    return {"style": None, "family": None, "why": "nothing matched: the director chooses"}


def main(argv=None):
    for s_ in (sys.stdout, sys.stderr):
        try:
            s_.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--brief")
    ap.add_argument("--limit", type=int, default=6, help="references to learn")
    ap.add_argument("--max-seconds", type=int, default=60)
    ap.add_argument("--queries", action="store_true", help="only print the web searches to run")
    ap.add_argument("--results", help="a JSON list of {url, title} an agent found with its own search tools")
    a = ap.parse_args(argv)
    p = project(a.film)
    text = words_of(p, a.brief)
    topic = niche(text)
    qs = queries(topic, a.brief)
    if a.queries:
        print(json.dumps({"film": a.film, "niche": topic, "queries": qs, "next": f"run them, save the results as JSON [{{url, title}}], then vm scout {a.film} --results <file>"}, indent=1, ensure_ascii=False))
        return
    local = local_matches(" ".join(topic + ([a.brief] if a.brief else [])))
    results: list[dict] = []
    source = "agent"
    if a.results:
        results = json.loads(Path(a.results).read_text(encoding="utf-8"))
        if isinstance(results, dict):
            results = results.get("reels", results.get("results", results.get("data", {}).get("web", [])))
        if not isinstance(results, list):
            raise SystemExit("Expected a list of search results or an Instagram reels object")
    else:
        source = "firecrawl-cli"
        for q in qs:
            results += firecrawl_search(q["query"], 8)
    refs = video_urls(results)
    if not refs and not a.results:
        print(json.dumps({"film": a.film, "niche": topic, "local": local, "web": "no search results (the Firecrawl CLI needs a key: `firecrawl login`)",
                          "queries": qs, "next": f"run the queries with your Firecrawl tools, save [{{url, title}}] as JSON, then vm scout {a.film} --results <file>"}, indent=1, ensure_ascii=False))
        return
    learned = fetch_and_learn(a.film, refs, a.limit, a.max_seconds)
    learned.sort(key=lambda row: row.get("view_count") if row.get("view_count") is not None else -1, reverse=True)
    choice = pick(learned, local)
    rep = {"film": a.film, "niche": topic, "source": source, "local": local, "references": refs[: a.limit * 2], "learned": learned, "pick": choice}
    (p / "storyboard").mkdir(exist_ok=True)
    (p / "storyboard" / "scout.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False), encoding="utf-8")
    md = [f"# Scout: {a.film}", "", f"Niche: {', '.join(topic) or '(from the brief)'}", "",
          "## What we already have", *[f"- {x['id']} — {x['name']}" for x in local["styles"] + local["presets"]], "",
          "## Learned references (reported views first)",
          *[f"- {x['id']} ({x['platform']}, {x['family']}, {x['view_count'] if x['view_count'] is not None else 'unknown'} views): {x['cuts_per_sec']} cuts/s, {x['events_per_sec']} motion events/s, energy {x['energy']}, {x['ground']} ground — {x['url']}" for x in learned],
          *[f"- not learned: {r['url']} ({r['error']})" for r in refs if r.get("error")], "",
          f"## Pick: {choice['style']}", choice["why"], "", f"Next: vm style brief {choice['style']} {a.film}" if choice["style"] else "Next: the director chooses a style"]
    (p / "brief").mkdir(exist_ok=True)
    (p / "brief" / "scout.md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({k: rep[k] for k in ("film", "niche", "learned", "pick")} | {"report": str(p / "brief" / "scout.md")}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
