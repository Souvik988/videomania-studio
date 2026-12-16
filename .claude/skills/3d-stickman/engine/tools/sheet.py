import sys,glob
from PIL import Image
d,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sorted(glob.glob(d+'/*.jpg')); 
if len(sys.argv)>5: fs=[f for f in fs if any(abs(float(f.replace('\\','/').split('/')[-1][:-4])-float(t))<.006 for t in sys.argv[5].split(','))]
h=w*16//9; rows=-(-len(fs)//cols); s=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((w,h)),((i%cols)*w,(i//cols)*h))
s.save(sys.argv[4],quality=90)
