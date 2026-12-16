# slice a cols x rows transparent sticker sheet into trimmed PNGs, one per cell (alpha bbox, small pad)
# usage: python slice.py sheet.png 3 2 name1 name2 ... (names in row-major order)
import sys
from PIL import Image

src, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
im = Image.open(src).convert('RGBA')
W, H = im.size
cw, ch = W // cols, H // rows
for r in range(rows):
    for c in range(cols):
        k = r * cols + c
        if k >= len(names):
            continue
        cell = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        a = cell.split()[3].point(lambda v: 255 if v > 18 else 0)
        box = a.getbbox()
        if not box:
            print('empty', names[k]); continue
        p = 8
        box = (max(0, box[0] - p), max(0, box[1] - p), min(cw, box[2] + p), min(ch, box[3] + p))
        out = cell.crop(box)
        out.save(names[k] + '.png')
        print(names[k], out.size)
