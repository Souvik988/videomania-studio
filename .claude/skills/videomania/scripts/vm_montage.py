"""Footage montage from a voice-over: a folder of clips, cut to the words, with editor effects and sound design.

    vm montage <film> --voice <wav|mp3> --reels <dir> [--words <words.json>] [--music <song>] [--format 9:16|16:9]
                      [--seed N] [--no-fx] [--max-uses 3] [--allow-text]
    (python vm_montage.py ... works too)

What it does (all deterministic, no GPU):
  1. footage bank: every clip split at its scene cuts, each piece scored for motion energy;
  2. beat grid: cuts land on the voice (pauses first, then word onsets), 0.8-2.3 s apart, tighter on emphasis;
  3. picks a piece for every beat: energy matched to the beat (hook and punch words hot, setup calm), no clip twice in a
     row, no piece reused, a clip used at most --max-uses times; 9:16 or 16:9 cover crop; never across a visible change
     inside a clip, and text-light: windows showing someone else's words (stock captions, titles, watermarks) lose to
     clean ones (--allow-text to keep them);
  4. renders renders/<film>.mp4 (voice + a ducked music bed), writes source/shots.json and storyboard/montage.json
     (the beat plan, which `vm openfilm export` turns into one editable clip per beat);
  5. plans the editor-effects pass (hook on frame 0, a pattern interrupt on most cuts, hits on long words) and applies it
     with its sounds (fx_pass.py) -> renders/<film>_fx.mp4.
The footage stays where it is: nobody else's reels are copied into the repo, and `.gitignore` keeps media out.
"""
from __future__ import annotations

import argparse
import json
import math
import random
import re
import shutil
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402

SIZES = {"9:16": (1080, 1920), "16:9": (1920, 1080), "reel": (1080, 1920)}
FPS = 30


def sh(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def dur_of(path: Path) -> float:
    r = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path])
    return float(r.stdout.strip() or 0)


# ------------------------------------------------------------------------------------------------ footage bank
def scene_cuts(path: Path) -> list[float]:
    r = sh(["ffmpeg", "-v", "info", "-i", path, "-vf", "select='gt(scene,0.32)',showinfo", "-an", "-f", "null", "-"])
    return [float(m.group(1)) for m in re.finditer(r"pts_time:([\d.]+)", r.stderr)]


def energy_of(path: Path, t0: float, t1: float) -> tuple[float, float]:
    """(motion energy 0-1, brightness 0-1) of a piece, sampled at 6 fps at 90 px wide."""
    cap = cv2.VideoCapture(str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    step = max(1, int(round(fps / 6)))
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(t0 * fps))
    prev, diffs, lum, i = None, [], [], 0
    end = int(t1 * fps)
    while cap.get(cv2.CAP_PROP_POS_FRAMES) < end:
        ok, fr = cap.read()
        if not ok:
            break
        i += 1
        if i % step:
            continue
        g = cv2.cvtColor(cv2.resize(fr, (90, int(90 * fr.shape[0] / fr.shape[1]))), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        lum.append(float(g.mean()))
        if prev is not None:
            diffs.append(float(np.abs(g - prev).mean()))
        prev = g
    cap.release()
    return (float(np.clip(np.mean(diffs) * 9, 0, 1)) if diffs else 0.0), (float(np.mean(lum)) if lum else 0.0)


def soft_cuts(reels: list[Path], cache: Path) -> dict:
    """every visible change inside each clip (a finer threshold than the bank's cuts, plus flashes): a beat must not
    straddle one, or the render shows a cut the edit did not make (the gap `vm dissect compare` measured)"""
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    import vm_dissect                                         # the same detector `vm dissect compare` measures with
    out = {}
    for f in reels:
        dur = min(120.0, dur_of(f))
        ts, hs, luma, *_ = vm_dissect.analyse_picture(f, dur)
        cuts, dissolves, flashes = vm_dissect.find_cuts(ts, hs, luma)
        out[f.name] = sorted({c["t"] for c in cuts} | {x["t"] for x in dissolves} | {x["t"] for x in flashes})
    cache.write_text(json.dumps(out), encoding="utf-8")
    return out


class TextMap:
    """how much of the picture is words, per reel second (text detection only, no reading), cached in
    storyboard/textmap.json: stock footage's words are someone else's (a caption, a watermark, a title) and they add
    to the film's own text changes, so the montage takes text-light windows (the gap `vm dissect compare` measured)"""

    def __init__(self, reels_dir: Path, cache: Path):
        self.dir, self.cache = reels_dir, cache
        self.data = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else {}
        self.ocr, self.dirty = None, False

    def at(self, file: str, sec: int) -> float:
        got = self.data.setdefault(file, {})
        if str(sec) in got:
            return got[str(sec)]
        if self.ocr is None:
            try:
                from rapidocr_onnxruntime import RapidOCR
                self.ocr = RapidOCR()
            except ImportError:
                self.ocr = False
        share = 0.0
        if self.ocr:
            cap = cv2.VideoCapture(str(self.dir / file))
            cap.set(cv2.CAP_PROP_POS_MSEC, (sec + 0.5) * 1000)
            ok, fr = cap.read()
            cap.release()
            if ok:
                h, w = fr.shape[:2]
                small = cv2.resize(fr, (int(w * 480 / max(h, w)), int(h * 480 / max(h, w))))
                boxes, _ = self.ocr(small, use_det=True, use_cls=False, use_rec=False)
                area = sum((max(p[0] for p in b) - min(p[0] for p in b)) * (max(p[1] for p in b) - min(p[1] for p in b)) for b in boxes or [])
                share = round(min(1.0, area / (small.shape[0] * small.shape[1])), 4)
        got[str(sec)] = share
        self.dirty = True
        return share

    def window(self, file: str, t0: float, L: float) -> float:
        """the text in [t0, t0+L]: the share of its seconds that show words, weighted by how much"""
        secs = range(int(t0), int(t0 + L) + 1)
        vals = [self.at(file, s_) for s_ in secs]
        return sum((v > 0.004) * (0.6 + min(0.4, v * 8)) for v in vals) / max(1, len(vals))

    def save(self):
        if self.dirty:
            self.cache.write_text(json.dumps(self.data), encoding="utf-8")


def free_window(piece: dict, L: float, cuts: list[float], rng) -> float | None:
    """an in-point inside the piece whose [in, in+L] crosses none of the clip's visible changes"""
    edges = [piece["t0"]] + [c for c in cuts if piece["t0"] + 0.05 < c < piece["t1"] - 0.05] + [piece["t1"]]
    spans = [(a + 0.06, b - 0.06) for a, b in zip(edges, edges[1:]) if (b - 0.06) - (a + 0.06) >= L]
    if not spans:
        return None
    a, b = max(spans, key=lambda x: x[1] - x[0])
    return round(a + rng.random() * max(0.0, (b - a) - L), 3)


def build_bank(reels: list[Path], cache: Path) -> list[dict]:
    fingerprint = [[str(f.resolve()), f.stat().st_size, f.stat().st_mtime_ns] for f in reels]
    if cache.exists():
        saved = json.loads(cache.read_text(encoding="utf-8"))
        if isinstance(saved, dict) and saved.get("files") == fingerprint:
            return saved["bank"]
    bank = []
    for ri, f in enumerate(reels):
        d = dur_of(f)
        cuts = [0.0] + [c for c in scene_cuts(f) if 0.3 < c < d - 0.3] + [d]
        for a, b in zip(cuts, cuts[1:]):
            if b - a < 0.7:
                continue
            en, lu = energy_of(f, a, min(b, a + 4.0))
            bank.append({"reel": ri, "file": f.name, "t0": round(a, 3), "t1": round(b, 3), "energy": round(en, 3), "light": round(lu, 3)})
    cache.write_text(json.dumps({"files": fingerprint, "bank": bank}), encoding="utf-8")
    return bank


# ------------------------------------------------------------------------------------------------ beat grid
def load_words(p: Path) -> list[dict]:
    d = json.loads(p.read_text(encoding="utf-8"))
    w = d["words"] if isinstance(d, dict) and "words" in d else [w for s in d["segments"] for w in s["words"]]
    return [{"w": x["word"].strip(), "t0": float(x["start"]), "t1": float(x["end"])} for x in w if x.get("word", "").strip()]


def beat_grid(words: list[dict], total: float, rng: random.Random, lo_len: float = 0.8, hi_len: float = 2.3) -> list[dict]:
    """Cut points: a pause, else the onset of a long (emphasised) word, 0.8-2.3 s apart."""
    cand = []
    for i, w in enumerate(words[1:], 1):
        gap = w["t0"] - words[i - 1]["t1"]
        long_w = (w["t1"] - w["t0"]) >= 0.34
        cand.append({"t": w["t0"], "score": (3.0 if gap > 0.12 else 0) + (1.2 if long_w else 0) + (0.6 if len(w["w"]) > 5 else 0), "word": w["w"]})
    cuts, t = [0.0], 0.0
    while t < total - lo_len:
        lo, hi = t + lo_len, min(t + hi_len, total - 0.5)
        pool = [c for c in cand if lo <= c["t"] <= hi]
        if pool:
            c = max(pool, key=lambda c: (c["score"] + rng.random() * 0.6, -abs(c["t"] - (t + (lo_len + hi_len) / 2))))
            t = c["t"]
        else:
            t = min(t + (lo_len + hi_len) / 2, total)
        cuts.append(round(t, 3))
    if cuts[-1] < total - 0.4:
        cuts.append(round(total, 3))
    else:
        cuts[-1] = round(total, 3)
    out = []
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        inside = [w for w in words if a - 0.01 <= w["t0"] < b]
        out.append({"i": i, "t0": a, "t1": b, "words": " ".join(w["w"] for w in inside), "long": max([w["t1"] - w["t0"] for w in inside] or [0])})
    return out


# ------------------------------------------------------------------------------------------------ choosing
def choose(beats, bank, reels, max_uses, rng, curve=None, soft=None, text=None, text_weight=1.5):
    from vm_scout import STOP
    uses, used_ranges, last = {}, [], []
    n = len(beats)
    for b in beats:
        i, L = b["i"], b["t1"] - b["t0"]
        target = 0.95 if i == 0 else (0.35 + 0.45 * (0.5 + 0.5 * math.sin(i * 1.7)) + (0.2 if b["long"] > 0.5 else 0))
        if curve:                                                     # the learned style's energy at this second
            target = 0.5 * target + 0.5 * float(min(1.0, max(0.1, curve[min(int(b['t0']), len(curve) - 1)])))
        if i >= n - 1:
            target = 0.4
        terms = set(re.findall(r"\w+", b["words"].casefold())) - STOP
        def relevance(piece):
            labels = set(re.findall(r"\w+", str(piece.get("description", "")).casefold()))
            return min(2, len(terms & labels))
        best, best_s, scored = None, 1e9, []
        for k, p in enumerate(bank):
            if p["t1"] - p["t0"] < L + 0.05 or uses.get(p["reel"], 0) >= max_uses or p["reel"] in last[-4:]:
                continue
            if any(r == p["reel"] and not (p["t1"] <= a or p["t0"] >= z) for r, a, z in used_ranges):
                continue
            if soft is not None and free_window(p, L, soft.get(p["file"], []), rng) is None:
                continue                                      # every window of this piece crosses a visible change
            s = abs(p["energy"] - target) - relevance(p) + rng.random() * 0.25 + (0.3 if p["light"] < 0.05 else 0)
            scored.append((s, p))
            if s < best_s:
                best, best_s = p, s
        best_in = None
        if text is not None and scored:                     # the 8 best by fit, re-ranked with the words they show
            ranked = []
            for s, p in sorted(scored, key=lambda x: x[0])[:8]:
                cands = [free_window(p, L, soft.get(p["file"], []), rng) if soft is not None else None for _ in range(3)]
                cands = [c for c in cands if c is not None] or [round(p["t0"] + 0.1, 3)]
                inn = min(cands, key=lambda c: text.window(p["file"], c, L))
                ranked.append((s + text_weight * text.window(p["file"], inn, L), p, inn))
            _, best, best_in = min(ranked, key=lambda x: x[0])
        if best is None:
            # A long take may cover several beats. Only its previously used intervals are occupied.
            for piece in bank:
                cursor = piece["t0"]
                occupied = sorted((a, z) for reel, a, z in used_ranges
                                  if reel == piece["reel"] and z > cursor and a < piece["t1"])
                for a, z in [*occupied, (piece["t1"], piece["t1"])]:
                    if a-cursor >= L:
                        span = dict(piece, t0=cursor, t1=min(a, piece["t1"]))
                        inn = free_window(span, L, (soft or {}).get(piece["file"], []), rng)
                        if inn is not None:
                            score = abs(piece["energy"]-target) - relevance(piece) + rng.random()*0.25
                            if score < best_s:
                                best, best_s, best_in = piece, score, inn
                    cursor = max(cursor, z)
        if best is None:
            raise SystemExit(f"no footage long enough for beat {i} ({L:.2f}s): add more clips")
        room = (best["t1"] - best["t0"]) - L
        inn = best_in if best_in is not None else (free_window(best, L, soft.get(best["file"], []), rng) if soft is not None else None)
        if inn is None:
            inn = round(best["t0"] + min(room, 0.1) + rng.random() * max(0.0, room - 0.1), 3)
        b.update(reel=best["reel"], file=best["file"], src_in=inn, src_out=round(inn + L, 3), energy=best["energy"],
                 **({"source_text": round(text.window(best["file"], inn, L), 2)} if text is not None else {}))
        uses[best["reel"]] = uses.get(best["reel"], 0) + 1
        used_ranges.append((best["reel"], inn, inn + L))
        last.append(best["reel"])
    return beats


# ------------------------------------------------------------------------------------------------ render
def render(beats, reels_dir: Path, voice: Path, music: Path | None, out: Path, size, total: float):
    W, H = size
    ins, flt = [], []
    for k, b in enumerate(beats):
        ins += ["-ss", b["src_in"], "-t", round(b["t1"] - b["t0"] + 0.04, 3), "-i", reels_dir / b["file"]]
        flt.append(f"[{k}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1,trim=duration={b['t1'] - b['t0']:.3f},setpts=PTS-STARTPTS[v{k}]")
    n = len(beats)
    flt.append("".join(f"[v{k}]" for k in range(n)) + f"concat=n={n}:v=1:a=0[vid]")
    a = n
    ins += ["-i", voice]
    afl = f"[{a}:a]aresample=48000,volume=1.0,apad=whole_dur={total:.3f},atrim=0:{total:.3f}[vo]"
    if music:
        afl += ";[vo]asplit[side][voice_mix]"
        ins += ["-ss", 0, "-i", music]
        afl += (f";[{a + 1}:a]aresample=48000,atrim=0:{total:.3f},volume=0.55,afade=t=in:d=0.4,afade=t=out:st={total - 1.2:.2f}:d=1.2[m0];"
                f"[m0][side]sidechaincompress=threshold=0.04:ratio=9:attack=15:release=420[md];[voice_mix][md]amix=inputs=2:normalize=0:duration=first[aud]")
    else:
        afl += ";[vo]anull[aud]"
    cmd = ["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(flt) + ";" + afl, "-map", "[vid]", "-map", "[aud]", "-c:v", "libx264", "-crf", "17",
           "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", FPS, "-c:a", "aac", "-b:a", "256k", "-t", f"{total:.3f}", "-movflags", "+faststart", out]
    r = sh(cmd)
    if r.returncode:
        raise SystemExit("render failed: " + r.stderr[-800:])


def music_stem(voice: Path, music: Path, out: Path, total: float):
    """the ducked music alone (the editor shows it as its own track)"""
    f = (f"[1:a]aresample=48000,atrim=0:{total:.3f},volume=0.55,afade=t=in:d=0.4,afade=t=out:st={total - 1.2:.2f}:d=1.2[m0];"
         f"[0:a]aresample=48000,apad=whole_dur={total:.3f},atrim=0:{total:.3f}[vo];[m0][vo]sidechaincompress=threshold=0.04:ratio=9:attack=15:release=420[md]")
    r = sh(["ffmpeg", "-v", "error", "-y", "-i", voice, "-i", music, "-filter_complex", f, "-map", "[md]", "-ar", 48000, "-ac", 2, out])
    if r.returncode:
        raise SystemExit("music stem: " + r.stderr[-300:])


# ------------------------------------------------------------------------------------------------ effects plan
HOOKS = ["universe_warp", "glitch_hook", "flash_zoom_hook", "shockwave"]
# families, so two neighbouring effects never feel the same; the harsh flashes are rationed
CUT_FX = [("camera", "whip_blur"), ("glitch", "rgb_split"), ("light", "flash_white"), ("glitch", "glitch_slices"), ("camera", "zoom_blur"),
          ("glitch", "static_burst"), ("distort", "lens_bulge"), ("glitch", "block_corrupt"), ("light", "flare_streak"), ("glitch", "frame_stutter"),
          ("distort", "wave_warp"), ("light", "bloom_pulse")]
HIT_FX = [("camera", "zoom_punch"), ("camera", "shake"), ("distort", "chromatic"), ("camera", "zoom_punch")]
RARE = {"invert_flash": 1, "flash_color": 1, "film_burn": 1, "light_leak": 1}      # at most once per film


def plan_fx(beats, rng, hook=None, gap=1.7):
    cues = [{"t": 0.0, "fx": hook or rng.choice(HOOKS[:2]), "amount": 1.0, "why": "hook on frame 0 (first-second rule)"}]
    last_t, last_fam, used, pool_i = 0.0, "", {}, 0
    for b in beats[1:-1]:
        t = b["t0"]
        if t - last_t < gap:                                           # room to breathe between effects
            continue
        hot = b["energy"] > 0.7 or b["long"] > 0.55
        pool = HIT_FX if hot else CUT_FX
        for _ in range(len(pool)):
            fam, fx = pool[pool_i % len(pool)]
            pool_i += 1
            if fam != last_fam and used.get(fx, 0) < RARE.get(fx, 2):
                break
        used[fx] = used.get(fx, 0) + 1
        cues.append({"t": round(t, 3), "fx": fx, "amount": 0.9, "why": f"cut {b['i']}: {'hit' if hot else 'turn'} ({b['words'][:24].encode('ascii', 'replace').decode()})"})
        last_t, last_fam = t, fam
    end = beats[-1]["t1"]
    cues.append({"t": round(max(last_t + 1.0, end - 1.3), 3), "fx": "light_leak", "amount": 0.8, "why": "ending accent"})
    return cues


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("film")
    ap.add_argument("--voice", required=True)
    ap.add_argument("--reels", required=True)
    ap.add_argument("--words")
    ap.add_argument("--music")
    ap.add_argument("--format", default="9:16", choices=list(SIZES))
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--max-uses", type=int, default=3)
    ap.add_argument("--hook")
    ap.add_argument("--style", help="a learned style (vm style list): its pace, energy curve, effect rhythm, hook and loudness")
    ap.add_argument("--no-fx", action="store_true")
    ap.add_argument("--beats", help="storyboard/recipe_beats.json from vm dissect apply: cut exactly on these beats")
    ap.add_argument("--replan", action="store_true", help="keep the render and the beats, redo only the effects plan + pass")
    ap.add_argument("--allow-text", action="store_true", help="do not avoid source windows that show words (stock captions, titles, watermarks)")
    a = ap.parse_args(argv)
    rng = random.Random(a.seed)
    style = None
    lo_len, hi_len, curve, gap, lufs = 0.8, 2.3, None, 1.7, -14.0
    if a.style:
        import vm_style
        style = vm_style.get(a.style)
        pc, en = style["pace"], style["energy"]
        beat = en["event_gap_p50"] if pc["cuts_per_sec"] < 0.6 else pc["p50"]       # kinetic reels pace by motion events, edits by cuts
        beat = min(3.0, max(0.6, float(beat)))
        lo_len, hi_len = max(0.5, beat * 0.65), min(3.4, max(lo_len, beat * 1.6))
        curve = en["curve"]
        rate = en["spikes_per_10s"] + en["flashes_per_10s"]
        gap = min(3.5, max(1.0, 10.0 / max(2.0, rate)))
        l = style.get("audio", {}).get("loudness", {}).get("lufs")
        lufs = l if l is not None and -20 <= l <= -9 else -14.0
        if not a.hook:
            hk = style["hook"]
            a.hook = "flash_zoom_hook" if hk["flash_in_first_s"] else ("universe_warp" if hk["energy_first_s"] > 0.6 else "glitch_hook")
    p = vm_env.workbench() / "OpenMontage" / "projects" / a.film
    for d in ("input", "renders", "source", "storyboard", "audio/stems", "transcript"):
        (p / d).mkdir(parents=True, exist_ok=True)
    voice_src = Path(a.voice)
    voice = p / "input" / "vo.wav"
    if voice_src.resolve() != voice.resolve():                      # the voice may already be input/vo.wav
        r = sh(["ffmpeg", "-v", "error", "-y", "-i", voice_src, "-ac", "1", "-ar", "48000", voice])
        if r.returncode:
            raise SystemExit("voice: " + r.stderr[-300:])
    total = round(dur_of(voice) + 0.02, 2)
    if a.words and Path(a.words).resolve() != (p / "transcript" / "words.json").resolve():
        shutil.copy2(a.words, p / "transcript" / "words.json")
    if not (p / "transcript" / "words.json").exists():
        raise SystemExit("no words.json: pass --words <file> (from `vm hear`) or run `vm hear` first")
    words = load_words(p / "transcript" / "words.json")
    reels_dir = Path(a.reels)
    reels = sorted(reels_dir.glob("*.mp4"))
    if not reels:
        raise SystemExit("no .mp4 in " + str(reels_dir))
    if a.replan and (p / "storyboard" / "montage.json").exists():
        beats = json.loads((p / "storyboard" / "montage.json").read_text(encoding="utf-8"))["beats"]
        cues = plan_fx(beats, rng, a.hook, gap)
        (p / "storyboard" / "fx_cues.json").write_text(json.dumps({"cues": cues}, indent=1), encoding="utf-8")
        import fx_pass
        fx_pass.apply(str(p / "renders" / f"{a.film}.mp4"), str(p / "storyboard" / "fx_cues.json"), str(p / "renders" / f"{a.film}_fx.mp4"), lufs)
        print(json.dumps({"replanned": len(cues)}))
        return
    bank = build_bank(reels, p / "storyboard" / "bank.json")
    # The director can log what's actually on screen. Labels never become on-screen copy.
    log_file = reels_dir / "shot-log.json"
    labels = vm_env.read_json(log_file) if log_file.exists() else {}
    for clip in bank:
        clip["description"] = labels.get(clip["file"], "")
    grid = beat_grid(words, total, rng, lo_len, hi_len)
    if a.beats and Path(a.beats).exists():                    # a dissected reference's beats, retimed to this voice
        rb = [b for b in json.loads(Path(a.beats).read_text(encoding="utf-8"))["beats"] if b["t1"] - b["t0"] >= 0.3]
        if rb:
            edges = sorted({0.0, total, *[min(total, max(0.0, b["t0"])) for b in rb]})
            edges = [e for k, e in enumerate(edges) if k == 0 or e - edges[k - 1] >= 0.3]
            if edges[-1] < total:
                edges.append(total)
            grid = [{"i": k, "t0": round(x, 3), "t1": round(y, 3), "words": " ".join(w["w"] for w in words if x - 0.01 <= w["t0"] < y),
                     "long": max([w["t1"] - w["t0"] for w in words if x - 0.01 <= w["t0"] < y] or [0])} for k, (x, y) in enumerate(zip(edges, edges[1:]))]
    soft = soft_cuts(reels, p / "storyboard" / "softcuts.json")
    text = None if a.allow_text else TextMap(reels_dir, p / "storyboard" / "textmap.json")
    beats = choose(grid, bank, reels, a.max_uses, rng, curve, soft, text)
    if text is not None:
        text.save()
    size = SIZES[a.format]
    film = p / "renders" / f"{a.film}.mp4"
    render(beats, reels_dir, voice, Path(a.music) if a.music else None, film, size, total)
    if a.music:
        music_stem(voice, Path(a.music), p / "audio" / "stems" / "music_bed.wav", total)
    # the plan other tools read
    (p / "storyboard" / "montage.json").write_text(json.dumps({"reels_dir": str(reels_dir), "size": size, "voice": "input/vo.wav", "music": a.music, "beats": beats}, indent=1, ensure_ascii=False), encoding="utf-8")
    shots = [{"id": f"B{b['i']:02d}", "t0": b["t0"], "t1": b["t1"], "out": "cut", "lines": [], "why": f"{b['file'][:24]} @{b['src_in']}"} for b in beats]
    (p / "source" / "shots.json").write_text(json.dumps({"size": list(size), "duration": total, "shots": shots}), encoding="utf-8")
    vmj = p / "vm.json"                                       # merged: the production line keeps its checkpoints here
    keep = json.loads(vmj.read_text(encoding="utf-8")) if vmj.exists() else {}
    keep.update({"film": a.film, "voice": "input/vo.wav", "duration": total, "format": a.format, "recipe": "montage"})
    vmj.write_text(json.dumps(keep, indent=1, ensure_ascii=False), encoding="utf-8")
    cues = plan_fx(beats, rng, a.hook, gap)
    (p / "storyboard" / "fx_cues.json").write_text(json.dumps({"cues": cues}, indent=1), encoding="utf-8")
    out = {"film": str(film), "beats": len(beats), "reels_used": len({b['reel'] for b in beats}), "seconds": total, "cues": len(cues), **({"style": a.style, "beat_len": [round(lo_len, 2), round(hi_len, 2)], "fx_gap": round(gap, 2)} if style else {})}
    if not a.no_fx:
        import fx_pass
        fx_out = p / "renders" / f"{a.film}_fx.mp4"
        fx_pass.apply(str(film), str(p / "storyboard" / "fx_cues.json"), str(fx_out), lufs)
        out["fx"] = str(fx_out)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
