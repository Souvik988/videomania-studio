import numpy as np, subprocess, sys
from PIL import Image, ImageDraw
from scipy.signal import spectrogram
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32)
from score import SC, DUR
rows=[]
for p in sys.argv[1:]:
    f,t,S=spectrogram(load(p),24000,nperseg=2048,noverlap=1024); L=10*np.log10(S+1e-12); fi=np.geomspace(40,11000,220); im=np.stack([L[np.argmin(abs(f-q))] for q in fi])[::-1]; im=np.clip((im+95)/60,0,1); im=Image.fromarray((im*255).astype(np.uint8)).resize((1900,300)); d=ImageDraw.Draw(im); [ (d.line([(a/DUR*1900,0),(a/DUR*1900,300)],fill=255),d.text((a/DUR*1900+3,2),k,fill=255)) for k,(a,b) in SC.items()]; rows.append(np.array(im))
Image.fromarray(np.vstack(rows)).save('spec.png')
