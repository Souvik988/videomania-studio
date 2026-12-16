import sys,glob,re
from PIL import Image
d=sys.argv[1]
fs=sorted(glob.glob(f'snaps/{d}/frame-*.png'))
n=int(sys.argv[2]) if len(sys.argv)>2 else 6
w=300;h=533
rows=(len(fs)+n-1)//n
S=Image.new('RGB',(n*w,rows*h))
for i,f in enumerate(fs): S.paste(Image.open(f).convert('RGB').resize((w,h)),((i%n)*w,(i//n)*h))
S.save(f'snaps/{d}.jpg',quality=88)
