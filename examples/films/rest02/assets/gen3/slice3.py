# slice a cols x rows sticker sheet; harden the alpha (drop the soft colour halo the model paints), trim, save
import sys
from PIL import Image
src, cols, rows, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
im = Image.open(src).convert('RGBA'); W, H = im.size; cw, ch = W // cols, H // rows
for r in range(rows):
    for c in range(cols):
        k = r * cols + c
        if k >= len(names) or names[k] == '-': continue
        cell = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        R, G, B, A = cell.split()
        A = A.point(lambda v: 0 if v < 150 else min(255, int((v - 150) * 255 / 80)))
        cell = Image.merge('RGBA', (R, G, B, A))
        box = A.point(lambda v: 255 if v > 30 else 0).getbbox()
        if not box: print('empty', names[k]); continue
        p = 6; box = (max(0, box[0]-p), max(0, box[1]-p), min(cw, box[2]+p), min(ch, box[3]+p))
        cell.crop(box).save(names[k] + '.png'); print(names[k], box[2]-box[0], box[3]-box[1])
