"""Atlas VFX: compositing skills the editor needs beyond effects, built for a 7 GB laptop.

  proxy FILM on|off           540p preview copies with a keyframe every 6 frames: scrubbing and live effect pages seek
                              instantly; `off` puts the originals back before export (timing is identical)
  planar CLIP --at S --quad x1,y1,...,x4,y4 [--insert PICTURE_OR_CLIP] -o OUT
                              track a flat surface (phone, screen, sign) with ORB + RANSAC homographies, frame to frame
                              from S both ways; with --insert, corner-pin a picture or clip onto it (screen replacement)
  cutout CLIP -o OUT.webm [--model rvm|birefnet]
                              subject matte -> VP9 with alpha (text behind subject, clone, background swap, silhouette).
                              rvm = Robust Video Matting (needs models/rvm_mobilenetv3_fp32.onnx, ~15 MB, near real time);
                              birefnet = the installed portrait model (~78 s a frame here: stills and keyframes only)
  behind FILM --clip ID --text T [--family slam]
                              text behind the subject: a title page under a cutout of the clip, both live in the timeline
"""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import cv2
import numpy as np

MODELS = Path.home() / "video-production-workbench" / "models"
RVM = MODELS / "rvm_mobilenetv3_fp32.onnx"
BIREFNET = Path.home() / ".rembg" / "models" / "birefnet-portrait" / "birefnet-portrait.onnx"


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-600:])
    return r


def probe(path):
    j = json.loads(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate",
                        "-show_entries", "format=duration", "-of", "json", str(path)]).stdout)
    s = j["streams"][0]
    n, d = (int(x) for x in s["r_frame_rate"].split("/"))
    return int(s["width"]), int(s["height"]), n / d, float(j["format"]["duration"])


# ---------------------------------------------------------------------------------------------- proxies
def proxy(p, mode):
    of = p / "openfilm"
    film = of / "film.html"
    src = film.read_text(encoding="utf-8")
    if mode == "off":
        new = re.sub(r'src="assets/proxy/([^"#]+)', lambda m: 'src="' + json.loads((of / "assets/proxy/map.json").read_text(encoding="utf-8"))[m.group(1)], src)
        film.write_text(new, encoding="utf-8")
        return {"originals": True}
    out = of / "assets" / "proxy"
    out.mkdir(parents=True, exist_ok=True)
    mapping = json.loads((out / "map.json").read_text(encoding="utf-8")) if (out / "map.json").exists() else {}
    made = 0
    for rel in sorted(set(re.findall(r'<video[^>]*src="(assets/(?!proxy/)[^"#]+\.(?:mp4|mov|mkv|webm))', src))):
        name = Path(rel).name
        dst = out / name
        if not dst.exists():
            w, h, fps, _ = probe(of / rel)
            scale = "scale=-2:960" if h > w else "scale=960:-2"
            run(["ffmpeg", "-v", "error", "-y", "-i", str(of / rel), "-vf", scale, "-c:v", "libx264", "-preset", "veryfast", "-crf", "26",
                 "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
                 "-movflags", "+faststart", str(dst)])
            made += 1
        mapping[name] = rel
    (out / "map.json").write_text(json.dumps(mapping, indent=1), encoding="utf-8")
    new = src
    for name, rel in mapping.items():
        new = new.replace(f'src="{rel}', f'src="assets/proxy/{name}')
    film.write_text(new, encoding="utf-8")
    import atlas_web
    if (of / "components" / "live").is_dir():
        atlas_web.sync(p)                       # live effect pages read the proxies too
    return {"proxies": len(mapping), "made": made, "folder": str(out)}


# ---------------------------------------------------------------------------------------------- planar tracking
def planar(clip, at, quad, out, insert=None):
    w, h, fps, dur = probe(clip)
    raw = run(["ffmpeg", "-v", "error", "-i", str(clip), "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]) if False else None
    cap = cv2.VideoCapture(str(clip))
    frames = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        frames.append(f)
    cap.release()
    k0 = min(len(frames) - 1, int(round(at * fps)))
    q0 = np.float32(quad).reshape(4, 2)
    orb = cv2.ORB_create(1500)
    mask0 = np.zeros((h, w), np.uint8)
    cv2.fillConvexPoly(mask0, q0.astype(np.int32), 255)
    mask0 = cv2.dilate(mask0, np.ones((25, 25), np.uint8))
    quads = {k0: q0}

    def step(src_i, dst_i, q):
        g1, g2 = cv2.cvtColor(frames[src_i], cv2.COLOR_BGR2GRAY), cv2.cvtColor(frames[dst_i], cv2.COLOR_BGR2GRAY)
        m = np.zeros((h, w), np.uint8)
        cv2.fillConvexPoly(m, q.astype(np.int32), 255)
        m = cv2.dilate(m, np.ones((25, 25), np.uint8))
        k1, d1 = orb.detectAndCompute(g1, m)
        k2, d2 = orb.detectAndCompute(g2, None)
        if d1 is None or d2 is None or len(k1) < 12:
            return q
        matches = cv2.BFMatcher(cv2.NORM_HAMMING).knnMatch(d1, d2, k=2)
        good = [a for a, b in (x for x in matches if len(x) == 2) if a.distance < 0.75 * b.distance]
        if len(good) < 10:
            return q
        p1 = np.float32([k1[m_.queryIdx].pt for m_ in good]); p2 = np.float32([k2[m_.trainIdx].pt for m_ in good])
        H, inl = cv2.findHomography(p1, p2, cv2.RANSAC, 4.0)
        if H is None or inl.sum() < 8:
            return q
        return cv2.perspectiveTransform(q.reshape(1, 4, 2), H).reshape(4, 2)
    q = q0
    for i in range(k0 + 1, len(frames)):
        q = step(i - 1, i, q); quads[i] = q
    q = q0
    for i in range(k0 - 1, -1, -1):
        q = step(i + 1, i, q); quads[i] = q
    track = {"fps": fps, "size": [w, h], "quads": {str(i): quads[i].round(2).tolist() for i in sorted(quads)}}
    Path(out).with_suffix(".track.json").write_text(json.dumps(track), encoding="utf-8")
    if insert:
        cap2 = cv2.VideoCapture(str(insert))
        still = None if cap2.get(cv2.CAP_PROP_FRAME_COUNT) > 1 else cv2.imread(str(insert))
        vw = cv2.VideoWriter(str(Path(out).with_suffix(".tmp.mp4")), cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
        for i, f in enumerate(frames):
            if still is None:
                ok, ins = cap2.read()
                if not ok:
                    cap2.set(cv2.CAP_PROP_POS_FRAMES, 0); ok, ins = cap2.read()
            else:
                ins = still
            ih, iw = ins.shape[:2]
            H = cv2.getPerspectiveTransform(np.float32([[0, 0], [iw, 0], [iw, ih], [0, ih]]), np.float32(quads[i]))
            warped = cv2.warpPerspective(ins, H, (w, h))
            m = cv2.warpPerspective(np.full((ih, iw), 255, np.uint8), H, (w, h))
            m = cv2.GaussianBlur(m, (3, 3), 0)[..., None] / 255.0
            vw.write((f * (1 - m) + warped * m).astype(np.uint8))
        vw.release()
        run(["ffmpeg", "-v", "error", "-y", "-i", str(Path(out).with_suffix(".tmp.mp4")), "-i", str(clip), "-map", "0:v", "-map", "1:a?",
             "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", str(out)])
        Path(out).with_suffix(".tmp.mp4").unlink(missing_ok=True)
    return {"frames": len(frames), "track": str(Path(out).with_suffix(".track.json")), "render": str(out) if insert else None}


# ---------------------------------------------------------------------------------------------- cutout
def _rvm_session():
    import onnxruntime as ort
    if not RVM.exists():
        raise FileNotFoundError(f"Robust Video Matting model missing: {RVM}. It is ~15 MB from "
                                "https://github.com/PeterL1n/RobustVideoMatting/releases (rvm_mobilenetv3_fp32.onnx); ask the person before downloading.")
    return ort.InferenceSession(str(RVM), providers=["CPUExecutionProvider"])


def cutout(clip, out, model="rvm", downsample=0.4):
    w, h, fps, dur = probe(clip)
    cap = cv2.VideoCapture(str(clip))
    tmp = Path(tempfile.mkdtemp())
    n = 0
    if model == "rvm":
        sess = _rvm_session()
        rec = [np.zeros([1, 1, 1, 1], np.float32)] * 4
        ds = np.array([downsample], np.float32)
    else:
        import onnxruntime as ort
        sess = ort.InferenceSession(str(BIREFNET), providers=["CPUExecutionProvider"])
    prev = None
    while True:
        ok, f = cap.read()
        if not ok:
            break
        rgb = cv2.cvtColor(f, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
        if model == "rvm":
            src = rgb.transpose(2, 0, 1)[None]
            fgr, pha, *rec = sess.run(None, {"src": src, "r1i": rec[0], "r2i": rec[1], "r3i": rec[2], "r4i": rec[3], "downsample_ratio": ds})
            a = pha[0, 0]
        else:
            x = cv2.resize(rgb, (1024, 1024))
            x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32)
            a = 1 / (1 + np.exp(-sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]))
            a = cv2.resize(a, (w, h))
        if prev is not None:
            a = 0.7 * a + 0.3 * prev                  # temporal steadiness against edge flicker
        prev = a
        rgba = np.dstack([f, (np.clip(a, 0, 1) * 255).astype(np.uint8)])
        cv2.imwrite(str(tmp / f"{n:05d}.png"), rgba)
        n += 1
    cap.release()
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", str(tmp / "%05d.png"), "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p",
         "-b:v", "0", "-crf", "30", "-row-mt", "1", "-deadline", "realtime", "-cpu-used", "8", str(out)])
    shutil.rmtree(tmp, ignore_errors=True)
    return {"frames": n, "matte": str(out), "model": model}


def behind(p, clip_id, text, family="slam", y=0.38, model="rvm"):
    """Text behind the subject: cut the clip's subject out and stack it above a live title."""
    import atlas_web as W
    of = p / "openfilm"
    film = of / "film.html"
    src = film.read_text(encoding="utf-8")
    m = re.search(rf'<video id="{re.escape(clip_id)}" src="([^"#]+)#t=([\d.]+),([\d.]+)" at="([\d.]+)"', src)
    if not m:
        raise ValueError(f"No video clip {clip_id}")
    rel, t_in, t_out, at = m.group(1), float(m.group(2)), float(m.group(3)), float(m.group(4))
    seg = of / "assets" / "vfx" / f"{clip_id}-seg.mp4"
    seg.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(t_in), "-i", str(of / rel), "-t", str(t_out - t_in), "-an", "-c:v", "libx264", "-crf", "16", str(seg)])
    matte = seg.with_name(f"{clip_id}-cutout.webm")
    cutout(seg, matte, model)
    tid = W.add(p, "title", family, at, t_out - t_in, text=text, y=y)
    src = film.read_text(encoding="utf-8")
    tag = f'  <video id="{clip_id}-cutout" src="assets/vfx/{matte.name}#t=0,{t_out - t_in:.3f}" at="{at:.3f}" muted></video>'
    src = src.replace("<body>\n", f'<body>\n<section data-atlas="cutout">\n{tag}\n</section>\n', 1)
    film.write_text(src, encoding="utf-8")
    W.snapshot(of)
    return {"title": tid, "cutout": f"{clip_id}-cutout", "matte": str(matte)}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    px = sp.add_parser("proxy"); px.add_argument("film"); px.add_argument("mode", choices=["on", "off"])
    pl = sp.add_parser("planar"); pl.add_argument("clip"); pl.add_argument("--at", type=float, required=True)
    pl.add_argument("--quad", required=True, help="x1,y1,x2,y2,x3,y3,x4,y4 in pixels, clockwise from top-left")
    pl.add_argument("--insert"); pl.add_argument("-o", "--output", required=True)
    co = sp.add_parser("cutout"); co.add_argument("clip"); co.add_argument("-o", "--output", required=True)
    co.add_argument("--model", choices=["rvm", "birefnet"], default="rvm")
    be = sp.add_parser("behind"); be.add_argument("film"); be.add_argument("--clip", required=True); be.add_argument("--text", required=True)
    be.add_argument("--family", default="slam"); be.add_argument("--y", type=float, default=0.38); be.add_argument("--model", default="rvm")
    a = ap.parse_args(argv)
    if a.cmd in ("proxy", "behind"):
        import vm_run
        p = vm_run.proj(a.film, create=False)
        res = proxy(p, a.mode) if a.cmd == "proxy" else behind(p, a.clip, a.text, a.family, a.y, a.model)
    elif a.cmd == "planar":
        res = planar(a.clip, a.at, [float(x) for x in a.quad.split(",")], a.output, a.insert)
    else:
        res = cutout(a.clip, a.output, a.model)
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
