"""A natural, slightly open mouth made locally from a pose's closed and wide-open states (no image model needed).

python mouth_slight.py MASCOT_DIR [--amount 0.42]

For each pose with <pose>.open.png and <pose>.closed.png (mouth_states.py): the region where open and closed differ
is the mouth; the open mouth's patch is squashed to `amount` of its height, anchored at the upper lip, and laid over
the closed pose with a feathered edge. Writes <pose>.slight.png and adds it to mouths.json.
"""
import argparse, json, pathlib

import numpy as np
from PIL import Image
from scipy import ndimage


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("mascot"); ap.add_argument("--amount", type=float, default=0.42)
    a = ap.parse_args()
    M = pathlib.Path(a.mascot)
    mj = json.loads((M / "mouths.json").read_text("utf8"))
    for pose, st in mj.items():
        if not st.get("open") or not st.get("closed"): continue
        op = np.asarray(Image.open(M / st["open"]).convert("RGBA")).astype(np.float32)
        cl = np.asarray(Image.open(M / st["closed"]).convert("RGBA")).astype(np.float32)
        h = op.shape[0]
        diff = np.abs(op[..., :3] - cl[..., :3]).mean(2)
        diff[int(h * 0.45):] = 0
        m = ndimage.binary_opening(diff > 26, iterations=1)
        lab, n = ndimage.label(ndimage.binary_closing(m, iterations=3))
        if not n: continue
        k = int(np.argmax(ndimage.sum(m, lab, range(1, n + 1)))) + 1
        ys, xs = np.where(lab == k)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        patch = Image.fromarray(op[y0:y1, x0:x1].clip(0, 255).astype(np.uint8), "RGBA")
        nh = max(2, round((y1 - y0) * a.amount))
        sq = np.asarray(patch.resize((x1 - x0, nh), Image.LANCZOS)).astype(np.float32)
        out = cl.copy()
        mask = np.zeros(cl.shape[:2], np.float32)
        top = y0 + round((y1 - y0) * 0.12)  # the upper lip barely moves; the jaw closes up to it
        mask[top:top + nh, x0:x1] = 1
        mask = ndimage.gaussian_filter(mask, 1.6)
        layer = cl.copy(); layer[top:top + nh, x0:x1] = sq
        out[..., :3] = cl[..., :3] * (1 - mask[..., None]) + layer[..., :3] * mask[..., None]
        name = f"{pose}.slight.png"
        Image.fromarray(out.clip(0, 255).astype(np.uint8), "RGBA").save(M / name)
        st["slight"] = name
        print(pose, "slight", (x1 - x0, y1 - y0), "->", nh)
    (M / "mouths.json").write_text(json.dumps(mj, indent=1), "utf8")


if __name__ == "__main__":
    main()
