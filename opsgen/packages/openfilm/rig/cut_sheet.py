"""Cut a sheet of objects on flat magenta into separate transparent PNGs (3D icons, props, cut-outs).

python cut_sheet.py SHEET.png --names cart,padlock,... --out DIR [--min 0.004]

Keys out the magenta and its pink fringe (with despill), finds each object as a connected blob (small parts merged
into the nearest big one), reads them in rows (top to bottom, then left to right), names them in that order, trims
each with a small margin and writes <name>.png plus objects.json ({name: {src, w, h}}) in DIR (merged with what is
there). The objects keep their full resolution.
"""
import argparse, json, pathlib

import numpy as np
from PIL import Image
from scipy import ndimage


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sheet"); ap.add_argument("--names", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--min", type=float, default=0.004, help="smallest object, as a share of the sheet's area")
    a = ap.parse_args()
    im = Image.open(a.sheet).convert("RGB")
    rgb = np.asarray(im).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # magenta: red and blue high, green low; distance from (255,0,255) in a hue-aware way
    mag = (r - g) / 255.0 * (b - g) / 255.0
    bgness = np.clip((mag - 0.18) / 0.35, 0, 1)
    alpha = 1.0 - bgness
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    solid = alpha > 0.5
    solid = ndimage.binary_opening(solid, iterations=2)
    lab, n = ndimage.label(ndimage.binary_closing(solid, iterations=6))
    H, W = solid.shape
    sizes = ndimage.sum(solid, lab, range(1, n + 1))
    big = [i + 1 for i, s in enumerate(sizes) if s >= a.min * H * W]
    boxes = {i: ndimage.find_objects((lab == i).astype(int))[0] for i in big}
    # rows: group by vertical centre
    items = sorted(big, key=lambda i: (boxes[i][0].start + boxes[i][0].stop) / 2)
    rows, cur, first = [], [], None
    for i in items:
        cy = (boxes[i][0].start + boxes[i][0].stop) / 2
        if first is not None and cy - first > H * 0.12:
            rows.append(cur); cur = []; first = None
        if first is None: first = cy
        cur.append(i)
    if cur: rows.append(cur)
    order = [i for row in rows for i in sorted(row, key=lambda i: (boxes[i][1].start + boxes[i][1].stop) / 2)]
    names = [x.strip() for x in a.names.split(",") if x.strip()]
    out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    manifest_p = out / "objects.json"
    manifest = json.loads(manifest_p.read_text("utf8")) if manifest_p.exists() else {}
    # despill: pull magenta out of the edge colours
    spill = np.minimum(r, b) - g
    fix = rgb.copy()
    m = spill > 0
    fix[..., 0][m] -= spill[m] * 0.5 * bgness[m]
    fix[..., 2][m] -= spill[m] * 0.5 * bgness[m]
    # soft shadows and fringes that kept a magenta tint become neutral dark (their green channel is the true value)
    tint = (alpha < 0.97) & (spill > 8)
    for c in (0, 2): fix[..., c][tint] = np.minimum(fix[..., c][tint], g[tint] + 6)
    for k, i in enumerate(order[: len(names)]):
        ys, xs = boxes[i]
        pad = 12
        y0, y1 = max(0, ys.start - pad), min(H, ys.stop + pad)
        x0, x1 = max(0, xs.start - pad), min(W, xs.stop + pad)
        mask = ndimage.binary_dilation(lab[y0:y1, x0:x1] == i, iterations=pad)
        a8 = (alpha[y0:y1, x0:x1] * mask * 255).clip(0, 255).astype(np.uint8)
        rgba = np.dstack([fix[y0:y1, x0:x1].clip(0, 255).astype(np.uint8), a8])
        name = names[k]
        Image.fromarray(rgba, "RGBA").save(out / f"{name}.png")
        manifest[name] = {"src": f"{name}.png", "w": int(x1 - x0), "h": int(y1 - y0)}
    manifest_p.write_text(json.dumps(manifest, indent=1), "utf8")
    print(f"{min(len(order), len(names))} objects ({len(order)} found, {len(names)} named) -> {out}")


if __name__ == "__main__":
    main()
