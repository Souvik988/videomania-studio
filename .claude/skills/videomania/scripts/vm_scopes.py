"""Colour scopes for a frame: what a colourist reads before touching a grade.

    vm scopes <video|film> <t> [--out scopes.png]

One image: the frame, luma waveform, RGB parade, vectorscope and histogram (ffmpeg's own scope filters), and the
numbers an agent can act on without looking: black and white levels, crushed / clipped share, average luma and
saturation, colour cast (mean R, G, B). A film name reads its delivered render (delivery/final.mp4).
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402


def source_of(arg: str) -> Path:
    p = Path(arg)
    if p.exists():
        return p
    pr = vm_env.workbench() / "OpenMontage" / "projects" / arg
    for c in (pr / "delivery" / "final.mp4", pr / "renders" / f"{arg}_fx.mp4"):
        if c.exists():
            return c
    raise SystemExit(f"no video {arg}")


def numbers(video: Path, t: float) -> dict:
    r = subprocess.run(["ffmpeg", "-v", "info", "-ss", str(t), "-i", str(video), "-frames:v", "1",
                        "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    vals = {k: float(v) for k, v in re.findall(r"lavfi\.signalstats\.(\w+)=([-\d.]+)", r.stdout + r.stderr)}
    import cv2
    import numpy as np
    cap = cv2.VideoCapture(str(video))
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, fr = cap.read()
    cap.release()
    out = {"black_level": vals.get("YMIN"), "white_level": vals.get("YMAX"), "average_luma": vals.get("YAVG"),
           "saturation_avg": vals.get("SATAVG"), "hue_avg": vals.get("HUEAVG")}
    if ok:
        g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
        b, gg, r_ = (float(fr[..., i].mean()) for i in range(3))
        out.update(crushed=round(float((g <= 4).mean()), 4), clipped=round(float((g >= 251).mean()), 4),
                   mean_rgb=[round(r_, 1), round(gg, 1), round(b, 1)],
                   cast=("warm" if r_ - b > 12 else "cool" if b - r_ > 12 else "neutral"))
        hints = []
        if out["clipped"] > 0.02:
            hints.append(f"{out['clipped']:.1%} of the frame is clipped white: lower exposure or highlights")
        if out["crushed"] > 0.05:
            hints.append(f"{out['crushed']:.1%} is crushed black: lift the shadows")
        if out["average_luma"] is not None and out["average_luma"] < 60:
            hints.append("dark overall (average luma under 60): raise exposure")
        out["hints"] = hints
    return out


def picture(video: Path, t: float, out: Path) -> Path:
    vf = ("[0:v]scale=480:-2,split=5[f][a][b][c][d];"
          "[a]waveform=mode=column:intensity=0.12:graticule=green:flags=numbers,scale=480:270[w];"
          "[b]waveform=mode=column:components=7:display=parade:intensity=0.12:graticule=green,scale=480:270[p];"
          "[c]format=yuv444p,vectorscope=mode=color3:graticule=green,scale=270:270,pad=480:270:105:0[v];"
          "[d]histogram=display_mode=overlay:level_height=120,scale=480:270[h];"
          "[f]scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2[fr];"
          "[fr][w]hstack[r1];[p][v]hstack[r2];[h]pad=960:270[r3];[r1][r2][r3]vstack=inputs=3")
    vm_env.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(video), "-frames:v", "1", "-filter_complex", vf, str(out)])
    return out


def main(argv=None):
    args = list(argv if argv is not None else sys.argv[1:])
    if len(args) < 2 or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    video, t = source_of(args[0]), float(args[1])
    out = Path(args[args.index("--out") + 1]) if "--out" in args else video.with_name(f"scopes_{t:.2f}.png")
    res = {"video": str(video), "t": t, "scopes": str(picture(video, t, out)), **numbers(video, t)}
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
