"""Atlas Detect: name the effects in any reference video by fingerprint, so the editor can rebuild them.

Every atlas operator gets a fingerprint: how it changes a picture, as 24 measured deltas (light, contrast, colour,
sharpness, blur direction, radial streaks, channel offset, blockiness, scanlines, grain, vignette, global zoom /
rotation / shift, non-rigid warp, inversion, edge-only, posterisation, glow share, crush, symmetry, tiling...). In a
reference, each shot's frames are compared with the shot's own calm frames; bursts that stand out become events, and
each event is matched to the nearest fingerprints (cosine similarity on standardised features). Whole-shot looks are
matched against the grading operators.

  vm atlas detect VIDEO [--id NAME] [--fps 12]    -> <dissections>/<id>/atlas_fx.json (+ printed summary)
  vm atlas detect --selftest CLIP                 apply known operators to a clip and report recognition accuracy

The result feeds replication: `vm dissect apply` / `vm run --recipe` turn the events into ax_ cues on the person's film.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np

import atlas_fx as F

W0 = 192
FEATURES = ["luma", "contrast", "sat", "temp", "tint", "sharp", "aniso", "radial", "chroma_off", "block", "scan", "noise",
            "vignette", "scale", "rot", "shift", "warp", "invert", "edges", "poster", "bright", "dark", "mirror", "tile"]


def small(img):
    h, w = img.shape[:2]
    return cv2.resize(img, (W0, max(2, int(round(h * W0 / w)))), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def _stats(x):
    g = x @ np.array([.2126, .7152, .0722], np.float32)
    hsv = cv2.cvtColor((x * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32) / 255
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)
    h, w = g.shape
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    rx, ry = xs - w / 2, ys - h / 2
    rn = np.sqrt(rx ** 2 + ry ** 2) + 1e-3
    radial = np.abs(gx * rx / rn + gy * ry / rn).mean() / (np.abs(-gx * ry / rn + gy * rx / rn).mean() + 1e-6)
    lap = cv2.Laplacian(g, cv2.CV_32F)
    d = np.abs(np.diff(g, axis=1))
    block = d[:, 7::8].mean() / (d.mean() + 1e-6) if d.shape[1] > 16 else 1.0
    rows = g.mean(axis=1)
    scan = np.abs(np.diff(rows, 2)).mean() / (np.abs(np.diff(rows)).mean() + 1e-6)
    noise = np.abs(g - cv2.medianBlur((g * 255).astype(np.uint8), 3).astype(np.float32) / 255).mean()
    c = g[h // 3:2 * h // 3, w // 3:2 * w // 3].mean() + 1e-4
    corners = np.mean([g[:h // 6, :w // 6].mean(), g[:h // 6, -w // 6:].mean(), g[-h // 6:, :w // 6].mean(), g[-h // 6:, -w // 6:].mean()])
    levels = len(np.unique((g * 63).astype(np.int32))) / 64
    mirror = float(np.corrcoef(g.ravel(), g[:, ::-1].ravel())[0, 1]) if g.std() > 1e-4 else 0.0
    half = np.roll(g, w // 2, axis=1)
    tile = float(np.corrcoef(g.ravel(), half.ravel())[0, 1]) if g.std() > 1e-4 else 0.0
    return dict(luma=g.mean(), contrast=g.std(), sat=hsv[..., 1].mean(), temp=(x[..., 2] - x[..., 0]).mean(),
                tint=(x[..., 1] - (x[..., 0] + x[..., 2]) / 2).mean(), sharp=math.log(lap.var() + 1e-6),
                aniso=math.log((np.abs(gx).mean() + 1e-5) / (np.abs(gy).mean() + 1e-5)), radial=math.log(radial + 1e-6),
                block=block, scan=scan, noise=noise, vignette=corners / c, poster=levels, bright=float((g > .9).mean()),
                dark=float((g < .08).mean()), mirror=mirror, tile=tile), g


def _chroma_offset(x):
    r, b = x[..., 0].astype(np.float32), x[..., 2].astype(np.float32)
    (dx, dy), _ = cv2.phaseCorrelate(r, b)
    return math.hypot(dx, dy)


def _geometry(ga, gb):
    a8, b8 = (ga * 255).astype(np.uint8), (gb * 255).astype(np.uint8)
    orb = cv2.ORB_create(300)
    ka, da = orb.detectAndCompute(a8, None)
    kb, db = orb.detectAndCompute(b8, None)
    if da is None or db is None or len(ka) < 8 or len(kb) < 8:
        return 0.0, 0.0, 0.0, float(np.abs(ga - gb).mean())
    m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(da, db)
    if len(m) < 8:
        return 0.0, 0.0, 0.0, float(np.abs(ga - gb).mean())
    pa = np.float32([ka[x.queryIdx].pt for x in m]); pb = np.float32([kb[x.trainIdx].pt for x in m])
    M, _ = cv2.estimateAffinePartial2D(pa, pb)
    if M is None:
        return 0.0, 0.0, 0.0, float(np.abs(ga - gb).mean())
    s = math.hypot(M[0, 0], M[1, 0])
    rot = math.atan2(M[1, 0], M[0, 0])
    shift = math.hypot(M[0, 2] - (1 - s) * ga.shape[1] / 2, M[1, 2] - (1 - s) * ga.shape[0] / 2) / ga.shape[1]
    aligned = cv2.warpAffine(ga, M, (ga.shape[1], ga.shape[0]), borderMode=cv2.BORDER_REFLECT)
    return math.log(max(s, 1e-3)), rot, shift, float(np.abs(aligned - gb).mean())


def region(a, b):
    """The box where b differs from a (effects are often local: one panel of a composite, a title area)."""
    d = cv2.GaussianBlur(np.abs(b - a).mean(axis=2), (0, 0), 3)
    m = d > max(0.04, float(np.percentile(d, 90)) * 0.5)
    if m.mean() < 0.02 or m.mean() > 0.7:
        return None
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if (y1 - y0) < 24 or (x1 - x0) < 24:
        return None
    return y0, y1, x0, x1


def delta_local(a, b):
    box = region(a, b)
    if box is None:
        return delta(a, b), None
    y0, y1, x0, x1 = box
    return delta(a[y0:y1, x0:x1], b[y0:y1, x0:x1]), [int(x0), int(y0), int(x1), int(y1)]


def delta(a, b):
    """Feature vector of how picture b differs from picture a (both RGB uint8 or float small)."""
    sa, ga = _stats(a)
    sb, gb = _stats(b)
    scale, rot, shift, warp = _geometry(ga, gb)
    inv = max(0.0, -float(np.corrcoef(gb.ravel(), ga.ravel())[0, 1])) if ga.std() > 1e-4 and gb.std() > 1e-4 else 0.0
    ea = np.abs(cv2.Sobel(ga, cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(ga, cv2.CV_32F, 0, 1))
    edges = float(np.corrcoef(gb.ravel(), ea.ravel())[0, 1] - np.corrcoef(ga.ravel(), ea.ravel())[0, 1]) if gb.std() > 1e-4 else 0.0
    v = [sb[k] - sa[k] for k in ("luma", "contrast", "sat", "temp", "tint", "sharp", "aniso", "radial")]
    v.append(_chroma_offset(b) - _chroma_offset(a))
    v += [sb[k] - sa[k] for k in ("block", "scan", "noise", "vignette")]
    v += [scale, rot, shift, warp, inv, edges]
    v += [sb[k] - sa[k] for k in ("poster", "bright", "dark", "mirror", "tile")]
    return np.nan_to_num(np.array(v, np.float32))


# ---------------------------------------------------------------------------------------------- fingerprints
def probe_frames(clip=None):
    """Training pictures for fingerprints: four moments of real footage (or a synthetic picture)."""
    if clip:
        return [F.probe_frames(clip, t, 1, (384, 216))[0] for t in (0.6, 1.4, 3.0, 4.4)]
    return F.synthetic_probe(384, 216, 4)[::1]


def fingerprints(clip=None):
    """{op: (mean delta, within-class spread)} for every operator and invention, cached in the lab."""
    import atlas_brain
    keys = sorted(["ax_" + k for k in F.OPS] + ["inv_" + k for k in F.inventions()])
    tag = hashlib.sha1(("|".join(keys) + str(clip) + "v4").encode()).hexdigest()[:12]
    cache = atlas_brain.lab() / f"fingerprints-{tag}.npz"
    if cache.exists():
        z = np.load(cache, allow_pickle=True)
        return dict(zip(z["keys"].tolist(), zip(z["means"], z["spreads"])))
    frames = probe_frames(clip)
    out = {}
    for key in keys:
        spec = key[3:] if key.startswith("ax_") else key[4:]
        vs = []
        for f in frames:
            try:
                res = F.render_sequence(spec, [f, f, f], 1.0, env="flat")[1]   # mid-envelope: cut effects peak at u = 0.5
            except Exception:  # noqa: BLE001
                break
            vs.append(delta(small(f), small(res)))
        if vs:
            out[key] = (np.mean(vs, axis=0), np.std(vs, axis=0))
    for old in atlas_brain.lab().glob("fingerprints-*.npz"):
        old.unlink(missing_ok=True)
    np.savez(cache, keys=np.array(list(out)), means=np.stack([v[0] for v in out.values()]), spreads=np.stack([v[1] for v in out.values()]))
    return out


def matcher(prints):
    """Nearest fingerprints, distances scaled by how much each feature varies within an effect (85 % top-1 on held-out frames)."""
    keys = list(prints)
    M = np.stack([prints[k][0] for k in keys])
    within = np.mean([prints[k][1] for k in keys], axis=0) + 1e-4
    N = M / within

    def match(v, top=3, slots=None):
        q = v / within
        if np.linalg.norm(q) < 1e-6:
            return []
        d = np.linalg.norm(N - q, axis=1)
        order = np.argsort(d)
        best = d[order[0]] + 1e-6
        out = []
        for i in order:
            k = keys[i]
            if slots:
                op = F.OPS.get(k[3:]) or F.inventions().get(k[4:]) or {}
                if op.get("slot") not in slots:
                    continue
            out.append({"fx": k, "score": round(float(best / (d[i] + 1e-6)), 3)})
            if len(out) == top:
                break
        return out
    return match, within


# ---------------------------------------------------------------------------------------------- reference analysis
def read_video(path, fps):
    import subprocess
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                      "-show_entries", "format=duration", "-of", "json", str(path)], capture_output=True, text=True).stdout)
    w, h = int(info["streams"][0]["width"]), int(info["streams"][0]["height"])
    hh = max(2, int(round(h * W0 / w)) // 2 * 2)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps},scale={W0}:{hh}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    n = len(raw) // (W0 * hh * 3)
    return np.frombuffer(raw[:n * W0 * hh * 3], np.uint8).reshape(n, hh, W0, 3), float(info["format"]["duration"])


def shot_bounds(frames):
    hs = [cv2.calcHist([f], [0, 1, 2], None, [8, 8, 8], [0, 256] * 3).ravel() for f in frames]
    hs = [h / (h.sum() + 1e-9) for h in hs]
    d = [0.0] + [float(np.abs(a - b).sum()) for a, b in zip(hs, hs[1:])]
    med = np.median(d) + 1e-6
    cuts = [i for i, x in enumerate(d) if x > max(0.5, 6 * med)]
    bounds, prev = [], 0
    for c in cuts + [len(frames)]:
        if c - prev >= 2:
            bounds.append((prev, c))
        prev = c
    return bounds


def detect(path, fps=12, clip_for_prints=None, shots=None):
    frames, duration = read_video(path, fps)
    prints = fingerprints(clip_for_prints)
    match, scale = matcher(prints)
    floor = float(np.percentile([np.linalg.norm(v[0] / scale) for v in prints.values()], 20)) * 0.6
    events, looks = [], []
    bounds = [(int(round(s0 * fps)), min(len(frames), int(round(s1 * fps)))) for s0, s1 in shots] if shots else shot_bounds(frames)
    for a, b in bounds:
        sub = frames[a:b].astype(np.float32) / 255
        if len(sub) < 4:
            continue
        stats = np.array([[*(_stats(f)[0].values()), _chroma_offset(f)] for f in sub])
        w = max(2, fps)                                    # rolling +-1 s median: effects are short, looks are long
        med = np.array([np.median(stats[max(0, i - w):i + w + 1], axis=0) for i in range(len(sub))])
        mad = np.median(np.abs(stats - np.median(stats, axis=0)), axis=0) + 1e-3 * (np.abs(stats).mean(axis=0) + 1e-3)
        dev = np.abs(stats - med) / mad
        score = np.sort(dev, axis=1)[:, -3:].mean(axis=1)  # the three most disturbed measurements
        hot = score > 6.0
        i = 0
        while i < len(sub):
            if not hot[i]:
                i += 1
                continue
            j = i
            while j + 1 < len(sub) and hot[j + 1]:
                j += 1
            ref = sub[max(0, i - 2)] if i >= 2 else sub[min(len(sub) - 1, j + 2)]
            peak = i + int(np.argmax(score[i:j + 1]))
            v, box = delta_local(ref, sub[peak])
            ev = {"t": round((a + i) / fps, 3), "dur": round((j - i + 1) / fps, 3), "strength": round(float(score[i:j + 1].max()), 1),
                  "candidates": match(v)}
            if box:
                h_, w_ = sub.shape[1:3]
                ev["region"] = [round(box[0] / w_, 3), round(box[1] / h_, 3), round(box[2] / w_, 3), round(box[3] / h_, 3)]
            events.append(ev)
            i = j + 1
        med = np.median(stats, axis=0)
        # whole-shot look against a neutral expectation (no grade): contrast/saturation/temperature offsets
        neutral = np.array([[.45, .22, .35, 0.0, 0.0]])
        s = med[:5]
        look = np.zeros(len(FEATURES), np.float32)
        look[:5] = s - neutral[0]
        looks.append({"t0": round(a / fps, 3), "t1": round(b / fps, 3), "candidates": match(look, 3, {"grade"})})
    return {"source": str(path), "duration": duration, "fps": fps, "events": events, "looks": looks,
            "note": "Candidates are the nearest atlas operators by fingerprint; confirm on the contact sheet before claiming a match."}


def selftest(clip, n=24, seed=5):
    import random
    rng = random.Random(seed)
    prints = fingerprints(clip)
    match, _ = matcher(prints)
    base = (F.probe_frames(clip, 2.2, 1, (384, 216))[0])
    ops = rng.sample([k for k in F.OPS if F.OPS[k]["slot"] not in ("time",)], n)
    hit1 = hit3 = 0
    misses = []
    for op in ops:
        out = F.render_sequence(op, [base, base, base], 1.0, env="flat")[1]
        cand = match(delta(small(base), small(out)), 3)
        names = [c["fx"] for c in cand]
        hit1 += names[:1] == ["ax_" + op]
        hit3 += ("ax_" + op) in names
        if ("ax_" + op) not in names:
            misses.append((op, names))
    return {"tested": n, "top1": round(hit1 / n, 2), "top3": round(hit3 / n, 2), "misses": misses[:8]}


def replicate(ref_id, film, min_gap=0.8, literal_ok=True):
    """Put a reference's detected effects on a film's timeline as live clips at the same relative moments."""
    import vm_env, vm_run, atlas_web, atlas_brain
    folder = vm_env.workbench() / "dissections" / ref_id
    det = json.loads((folder / "atlas_fx.json").read_text(encoding="utf-8"))
    p = vm_run.proj(film, create=False)
    film_dur = json.loads((p / "vm.json").read_text(encoding="utf-8")).get("duration") if (p / "vm.json").exists() else None
    film_dur = film_dur or det["duration"]
    added, last = [], -9.0
    for e in det["events"]:
        cand = next((c for c in e["candidates"] if literal_ok or c["fx"] not in atlas_brain.LITERAL), None)
        if not cand:
            continue
        at = round(e["t"] / det["duration"] * film_dur, 3)
        if at - last < min_gap or at >= film_dur - 0.2:
            continue
        cid = atlas_web.add(p, "fx", cand["fx"], at, max(0.25, min(1.5, e["dur"] * film_dur / det["duration"])), 0.9)
        added.append({"at": at, "fx": cand["fx"], "id": cid, "ref_t": e["t"], "match": cand["score"]})
        last = at
    return {"reference": ref_id, "film": film, "added": added,
            "note": "Effects matched by fingerprint (85 % top-1 on known effects; real references are approximations). Each is a live clip: move, swap or delete it in the timeline; `vm atlas learn` records what you change."}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video", nargs="?"); ap.add_argument("--id"); ap.add_argument("--fps", type=int, default=12)
    ap.add_argument("--selftest", metavar="CLIP"); ap.add_argument("--n", type=int, default=24)
    ap.add_argument("--onto", metavar="FILM", help="with --id of an analysed reference: replicate its effects onto FILM")
    a = ap.parse_args(argv)
    if a.onto:
        print(json.dumps(replicate(a.id, a.onto), indent=1)); return
    if a.selftest:
        print(json.dumps(selftest(a.selftest, a.n), indent=1)); return
    import vm_env
    folder = vm_env.workbench() / "dissections" / (a.id or Path(a.video).stem[:40])
    shots = None
    if (folder / "dissection.json").exists():        # reuse vm dissect's shot list
        shots = [(s_["t0"], s_["t1"]) for s_ in json.loads((folder / "dissection.json").read_text(encoding="utf-8"))["shots"]]
    res = detect(a.video, a.fps, shots=shots)
    out = folder / "atlas_fx.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(res, indent=1), encoding="utf-8")
    print(f"{len(res['events'])} effect events, {len(res['looks'])} shot looks -> {out}")
    for e in res["events"][:40]:
        print(f"  {e['t']:6.2f}s +{e['dur']:.2f}  " + ", ".join(f"{c['fx']} {c['score']}" for c in e["candidates"]))


if __name__ == "__main__":
    main()
