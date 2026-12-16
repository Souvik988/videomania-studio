import numpy as np, subprocess
from scipy.signal import welch
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
G='../../../grc03/assets/score/'
for p in ('bed.wav',G+'../music/bed.mp3','../../vo/voice.mp3'):
    x=load(p); f,P=welch(x,48000,nperseg=8192); e=[(30,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]; print(p[-22:],' '.join('%d:%.0f'%(a,10*np.log10(P[(f>=a)&(f<b)].sum()*(f[1]))) for a,b in e))
