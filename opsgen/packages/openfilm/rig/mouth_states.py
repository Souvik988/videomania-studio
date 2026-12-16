"""Mouth states for a picture mascot: blend only the mouth of an edited pose back onto the original.

python mouth_states.py MASCOT_DIR --edits EDIT_DIR [--poses talk,present,...]

EDIT_DIR holds <pose>_open.png / <pose>_closed.png: ChatGPT edits of the pose drawn 1400 px tall, centred on a
1024x1536 magenta canvas 68 px from the top (heavy-test/mouths.sh). For each edit this:
  1. undoes that placement (crop + resize to the original pose size),
  2. refines the alignment by phase correlation on the head,
  3. finds where the edit differs from the original inside the lower face (the mouth), feathers that region,
  4. blends only that region over the original (body, hands and outline stay pixel-identical, so nothing jitters),
and writes <pose>.open.png / <pose>.closed.png next to the poses, and mouths.json ({pose: {open, closed}}).
"""
import argparse, json, pathlib

import numpy as np
from PIL import Image
from scipy import ndimage


def load(p):
    return np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mascot"); ap.add_argument("--edits", required=True); ap.add_argument("--poses", default=None)
    a = ap.parse_args()
    M = pathlib.Path(a.mascot); E = pathlib.Path(a.edits)
    meta = json.loads((M / "poses.json").read_text("utf8"))
    poses = a.poses.split(",") if a.poses else list(meta["poses"])
    out = json.loads((M / "mouths.json").read_text("utf8")) if (M / "mouths.json").exists() else {}
    for pose in poses:
        src = M / meta["poses"][pose]["src"]
        if not src.exists(): continue
        orig = load(src); h, w = orig.shape[:2]
        s = 1400 / h; ew, eh = round(w * s), 1400; ox, oy = (1024 - ew) // 2, 68
        for state in ("open", "closed", "slight"):
            f = E / f"{pose}_{state}.png"
            if not f.exists(): continue
            ed = Image.open(f).convert("RGB")
            if ed.size != (1024, 1536): ed = ed.resize((1024, 1536), Image.LANCZOS)
            crop = ed.crop((ox, oy, ox + ew, oy + eh)).resize((w, h), Image.LANCZOS)
            e = np.asarray(crop).astype(np.float32)
            # head region: the top 45 % where the original is opaque
            head = np.zeros((h, w), bool); head[: int(h * 0.45)] = True
            head &= orig[..., 3] > 200
            g0 = orig[..., :3].mean(2) * head; g1 = e.mean(2) * head
            F = np.fft.fft2(g0) * np.conj(np.fft.fft2(g1)); F /= np.abs(F) + 1e-6
            r = np.fft.ifft2(F).real; dy, dx = np.unravel_index(np.argmax(r), r.shape)
            if dy > h / 2: dy -= h
            if dx > w / 2: dx -= w
            if abs(dx) > 12 or abs(dy) > 12: dx = dy = 0
            e = ndimage.shift(e, (dy, dx, 0), order=1, mode="nearest")
            # where the face changed: the mouth (lower half of the head box)
            ys, xs = np.where(head)
            if not len(ys): continue
            y0, y1 = ys.min(), ys.max(); x0, x1 = xs.min(), xs.max()
            face = np.zeros((h, w), bool)
            face[int(y0 + (y1 - y0) * 0.45): int(y1 + (y1 - y0) * 0.08), int(x0 + (x1 - x0) * 0.2): int(x1 - (x1 - x0) * 0.2)] = True
            diff = np.abs(e - orig[..., :3]).mean(2) * face * (orig[..., 3] > 200)
            m = diff > 28
            m = ndimage.binary_opening(m, iterations=1)
            lab, n = ndimage.label(ndimage.binary_closing(m, iterations=3))
            if n == 0: continue
            sizes = ndimage.sum(m, lab, range(1, n + 1)); keep = lab == (int(np.argmax(sizes)) + 1)
            keep = ndimage.binary_dilation(keep, iterations=3)
            soft = ndimage.gaussian_filter(keep.astype(np.float32), 2.0)[..., None]
            rgb = orig[..., :3] * (1 - soft) + e * soft
            res = np.dstack([rgb, orig[..., 3:4]]).clip(0, 255).astype(np.uint8)
            name = f"{pose}.{state}.png"
            Image.fromarray(res, "RGBA").save(M / name)
            out.setdefault(pose, {})[state] = name
            print(f"{pose} {state}: shift {dx},{dy}, mouth {int(keep.sum())} px")
    (M / "mouths.json").write_text(json.dumps(out, indent=1), "utf8")


if __name__ == "__main__":
    main()
