"""A layered 3D world from the ChatGPT image bridge, one command (asset-first, no Blender, no GPU).

    python world_layers.py --name <world> -o <project>/source --prompt "a quiet mountain lake at sunrise" \\
           --objects "a wooden rowboat, a tall pine tree, a lantern post, a stack of crates"
    (or: vm world <film> --name ... --prompt ... --objects ...)

Why this and not one photo split by depth (world_build.py): every layer is a WHOLE picture, so nothing stretches or
shows seams when the camera moves 40-70 voxels. Steps:
  1. two bridge calls in parallel (4-6 min): the FAR PLATE (the place with no foreground objects) and a transparent
     OBJECT SHEET (the objects, same place, same light, fully separated);
  2. the far plate becomes a depth relief (Depth Anything, CPU);
  3. the sheet is cut into objects (alpha blobs), each gets a rounded depth from its own silhouette;
  4. every object is placed at its own distance, scaled to a believable height, standing on the ground line;
  5. writes source/sets/<world>.json (marks, camera, lights, reliefs with `cutout`) and prints a camera move to try.
Re-run with --reuse to rebuild the set from the pictures already made (no new generation).
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import threading
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parent
sys.path.insert(0, str(S))
import vm_env  # noqa: E402
GEN = Path.home() / ".claude" / "skills" / "gpt-image-bridge" / "bin" / "gpt-image-2"


def bridge(prompt: str, out: Path, size="1536x1024"):
    r = subprocess.run([vm_env.bash(), str(GEN), prompt, str(out), "--size", size], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode or not out.exists():
        raise SystemExit(f"image bridge failed for {out.name}: {(r.stderr or r.stdout)[-600:]}")


def cut_objects(sheet: Path, outdir: Path, limit: int) -> list[dict]:
    im = cv2.imread(str(sheet), cv2.IMREAD_UNCHANGED)
    if im is None or im.ndim < 3 or im.shape[2] < 4:
        raise SystemExit("the object sheet has no transparency: regenerate it (the bridge must return a transparent PNG)")
    a = im[:, :, 3]
    mask = (a > 24).astype(np.uint8)
    glue = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=14)           # join an object's own loose parts
    n, cc, st, _ = cv2.connectedComponentsWithStats(glue)
    big = sorted(range(1, n), key=lambda c: -st[c, cv2.CC_STAT_AREA])
    big = [c for c in big if st[c, cv2.CC_STAT_AREA] > 0.004 * mask.size][:limit]
    outdir.mkdir(parents=True, exist_ok=True)
    objs = []
    for i, c in enumerate(sorted(big, key=lambda c: st[c, cv2.CC_STAT_LEFT])):   # left to right
        x, y, w, h = st[c, 0], st[c, 1], st[c, 2], st[c, 3]
        m = 8
        x0, y0, x1, y1 = max(0, x - m), max(0, y - m), min(im.shape[1], x + w + m), min(im.shape[0], y + h + m)
        crop = im[y0:y1, x0:x1].copy()
        keep = (cc[y0:y1, x0:x1] == c).astype(np.uint8)
        crop[:, :, 3] = (crop[:, :, 3] * cv2.dilate(keep, np.ones((3, 3), np.uint8)).clip(0, 1)).astype(np.uint8)
        cv2.imwrite(str(outdir / f"obj{i}.png"), crop)
        sil = (crop[:, :, 3] > 24).astype(np.uint8)
        dist = cv2.distanceTransform(sil, cv2.DIST_L2, 5)
        dep = np.clip(dist / (dist.max() + 1e-6), 0, 1) ** 0.6                  # rounded: the middle comes forward
        cv2.imwrite(str(outdir / f"obj{i}_depth.png"), (dep * 255).astype(np.uint8))
        objs.append({"file": f"obj{i}", "w": int(crop.shape[1]), "h": int(crop.shape[0])})
    return objs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--name", required=True)
    ap.add_argument("-o", "--source", required=True)
    ap.add_argument("--prompt", help="the place, e.g. 'a quiet mountain lake at sunrise'")
    ap.add_argument("--objects", help="comma-separated things standing in it")
    ap.add_argument("--max-objects", type=int, default=8)
    ap.add_argument("--reuse", action="store_true")
    ap.add_argument("--far-z", type=float, default=-72)
    ap.add_argument("--view", type=float, default=115)
    a = ap.parse_args()
    src = Path(a.source)
    wd = src / "assets" / "worlds" / a.name
    wd.mkdir(parents=True, exist_ok=True)
    far, sheet = wd / "far.png", wd / "objects_sheet.png"

    if not a.reuse:
        if not (a.prompt and a.objects):
            raise SystemExit("give --prompt and --objects (or --reuse)")
        style = "Photoreal, cinematic, one consistent style and lighting, no text, no watermark."
        p_far = (f"{a.prompt}. A wide establishing shot of the empty place: only the far scenery (sky, horizon, hills, water or walls) "
                 f"and open ground in the lower half. NO objects, NO furniture, NO people, NO buildings in the foreground or middle ground. {style}")
        p_obj = (f"A sticker sheet on a fully TRANSPARENT background of objects that belong in this place: {a.objects}. "
                 f"Each object complete, fully separated from the others by wide empty space, shown from the front with a slight angle, "
                 f"same light as '{a.prompt}', no ground, no shadows, no labels. {style}")
        errs = []

        def run(prompt, out):
            try:
                bridge(prompt, out)
            except SystemExit as e:
                errs.append(str(e))
        th = [threading.Thread(target=run, args=(p_far, far)), threading.Thread(target=run, args=(p_obj, sheet))]
        [t.start() for t in th]
        [t.join() for t in th]
        if errs:
            raise SystemExit("\n".join(errs))

    # far plate depth
    subprocess.run([sys.executable, str(S / "vm_depth.py"), str(far), "-o", str(wd / "far_depth.png")], check=True, capture_output=True)
    objs = cut_objects(sheet, wd / "objects", a.max_objects)
    if not objs:
        raise SystemExit("no objects found on the sheet: ask for fewer, larger objects")

    cam_z = a.far_z + a.view
    EYE = 12.0
    W, H = 1536, 1024
    w0, h0 = 186.0 * 1.12, 186.0 * 1.12 * H / W
    items = [{"relief": {"src": f"assets/worlds/{a.name}/far.png", "depth": f"assets/worlds/{a.name}/far_depth.png",
                         "at": [0, 24, a.far_z], "w": round(w0, 2), "h": round(h0, 2), "amount": 40, "view": a.view, "seg": 300}}]
    k = len(objs)
    from math import gcd
    step = next((q for q in range(2, k + 1) if gcd(q, k) == 1), 1)            # a step that visits every distance once
    for i, o in enumerate(objs):
        t = (i + 0.5) / k
        D = a.view * (0.34 + 0.30 * ((i * step) % k) / max(1, k - 1))           # spread the distances, not left-to-right
        z = cam_z - D
        frac = 0.30 + 0.12 * (i % 3) / 2                                        # height as a share of the frame
        hw = frac * 0.728 * D
        ww = hw * o["w"] / o["h"]
        x = (2 * t - 1) * 0.62 * 0.647 * D
        y_base = EYE - 0.26 * D
        items.append({"relief": {"src": f"assets/worlds/{a.name}/objects/{o['file']}.png", "depth": f"assets/worlds/{a.name}/objects/{o['file']}_depth.png",
                                 "at": [round(x, 2), round(y_base + hw / 2, 2), round(z, 2)], "w": round(ww, 2), "h": round(hw, 2),
                                 "amount": 6, "view": round(D, 1), "seg": 120, "cutout": True, "order": 2 + i}})
    items.append({"prefab": "dust", "box": [-40, 0, -30, 80, 30, 60], "count": 100, "color": "#fff3c0"})
    items.append({"light": {"kind": "hemi", "color": "#fff3e0", "ground": "#3a3a3a", "intensity": 1.0}})
    st = {"name": a.name, "about": f"Layered world (far plate + {k} objects) from the image bridge: {a.prompt or ''}",
          "marks": {"stage": [0, 0, round(cam_z - a.view * 0.2, 1)]},
          "cams": {"wide": {"from": [-30, 12, round(cam_z, 1)], "to": [30, 14, round(cam_z - 20, 1)], "look": [0, 16, a.far_z], "fov": 40}},
          "castLight": {"key": "#fff3d6", "keySide": -1, "rim": "#ffe2a0", "rimSide": -1, "shade": 0.25}, "items": items}
    (src / "sets").mkdir(exist_ok=True)
    (src / "sets" / f"{a.name}.json").write_text(json.dumps(st, indent=1), encoding="utf-8")
    print(json.dumps({"world": a.name, "objects": k, "set": str(src / "sets" / f"{a.name}.json"),
                      "try": f'{{ set: "{a.name}", cam: {{ keys: [{{ t: 0, from: [-30, 12, {cam_z:.0f}], look: [0, 16, {a.far_z:.0f}], fov: 40 }}, '
                             f'{{ t: 4, from: [30, 14, {cam_z - 20:.0f}], look: [0, 16, {a.far_z:.0f}], fov: 40 }}] }} }}'}, indent=1))


if __name__ == "__main__":
    main()
