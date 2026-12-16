import sys
from PIL import Image
w=1500;o=[]
for n in sys.argv[1:]:
    i=Image.open(f'snaps/{n}.jpg');o.append(i.resize((w,int(i.height*w/i.width))))
c=Image.new('RGB',(w,sum(i.height for i in o)));y=0
for i in o:c.paste(i,(0,y));y+=i.height
c.save('C:/Users/MSI/AppData/Local/Temp/claude/s/692856712931/scratchpad/a.jpg',quality=86)
