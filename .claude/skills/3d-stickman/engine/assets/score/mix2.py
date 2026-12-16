"""elc01 - THE DESK. Every section of the score is set against the speaking voice, steps aside only while he speaks, and comes forward where the
   picture carries the story. Writes bed.wav (no voice), full.wav, preview.mp3."""
import numpy as np, subprocess
from synth import *
from scipy.ndimage import maximum_filter1d, uniform_filter1d
V='../../vo/voice.mp3'; DUR=168.2667; N=int(DUR*SR)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
v=load(V); v=np.pad(v,(0,max(0,N-len(v))))[:N]; pad2=lambda x:np.pad(x,((0,0),(0,max(0,N-x.shape[1]))))[:,:N]
mus=pad2(np.load('music.npy').astype(float)); fx=pad2(np.load('sfx.npy').astype(float)); amb=pad2(np.load('amb.npy').astype(float))
def follow(x,a,r):
    h=48; e=np.abs(x[:len(x)//h*h]).reshape(-1,h).max(1); y=np.zeros(len(e)); s=0; ka,kr=np.exp(-1/(a*1000)),np.exp(-1/(r*1000))
    for i,q in enumerate(e): k=ka if q>s else kr; s=k*s+(1-k)*q; y[i]=s
    return np.interp(np.arange(len(x)),np.arange(len(y))*h+h/2,y)
kw=lambda x: hp(x,110,2)+.5*hp(x,1800,1)
vr=np.sqrt(np.maximum(0,uniform_filter1d(kw(v)**2,int(.4*SR)))); vl=20*np.log10(np.sqrt(np.mean(kw(v)[vr>.02]**2))); print('voice active',round(vl,1))
SEC=[(0,3.83,-7),(3.83,6.1,-9),(6.1,9.37,-5.5),(9.37,17.57,-10),(17.57,25.8,-8.5),(25.8,29.3,-9.5),(29.3,32.4,-9.5),(32.4,35.9,-10),(35.9,43.75,-9.5),(43.75,45.76,-4),(45.76,51.72,-8.5),(51.72,55.26,-9.5),(55.26,59.64,-9),(59.64,61.05,-7.5),(61.05,65.64,-7.5),(65.64,72.72,-7.5),(72.72,77.5,-9),(77.5,80.64,-9),(80.64,85.8,-8.5),(85.8,89.34,-9),(89.34,93.54,-8.5),(93.54,100.9,-6.5),(100.9,104.9,-8),(104.9,109.2,-6.5),(109.2,114.2,-8.5),(114.2,116.48,-9.5),(116.48,122.56,-4),(122.56,129.7,-8.5),(129.7,135.5,-7.5),(135.5,140.16,-9.5),(140.16,142.92,-8),(142.92,152.72,-6),(152.72,156.35,-8),(156.35,159.62,-4.5),(159.62,163.4,-8.5),(163.4,168.3,-3)]
g=np.ones(N)
for a,b,rel in SEC:
    i,j=int(a*SR),min(N,int(b*SR)); m=kw(mus[:,i:j].mean(0)); r=np.sqrt(np.maximum(0,uniform_filter1d(m**2,int(.3*SR)))); act=r>r.max()*.12; lv=20*np.log10(np.sqrt(np.mean(m[act]**2))+1e-9); g[i:j]=10**((vl+rel+4.8-lv)/20)
g=uniform_filter1d(g,int(.06*SR)); mus*=g
e=follow(np.abs(mus).max(0),.004,.12); th=10**((vl+5)/20); mus*=np.minimum(1,(np.maximum(e,1e-6)/th)**(-.5))
sp=np.clip((20*np.log10(follow(v,.02,.26)+1e-6)+38)/14,0,1); sp=uniform_filter1d(sp,int(.04*SR))
def carve(x,low,mid,hi): L=np.stack([lp(q,230,2) for q in x]); H=np.stack([hp(q,5200,2) for q in x]); M=x-L-H; d=lambda db:10**(-db*sp/20); return L*d(low)+M*d(mid)+H*d(hi)
mus=carve(mus,1.2,4.4,2.2)
fx=fx*10**((vl+5.4)/20); ce=10**((vl+10)/20); fx=np.tanh(fx/ce)*ce; fx=np.stack([x-.42*hp(x,5200,1) for x in fx]); fx=carve(fx,.5,3.6,2.2)
amb=carve(amb*10**((vl+4)/20),1,3,2)
fe=follow(np.abs(fx).max(0),.002,.14); mus*=1/(1+uniform_filter1d(np.clip(fe/10**((vl+4)/20),0,1.6),int(.03*SR))*.28)
bed=mus+fx+amb; bed=np.stack([hp(q,30,2) for q in bed]); bed[:,-int(.05*SR):]*=np.linspace(1,0,int(.05*SR))
tot=bed+v; m=np.abs(tot).max(0); lim=.84; gr=np.minimum(1,lim/np.maximum(maximum_filter1d(m,int(.006*SR)),1e-6)); gr=uniform_filter1d(gr,int(.006*SR)); bed*=gr; print('bed max reduction dB',round(20*np.log10(gr.min()),1),'time over 3 dB: %.1f%%'%(100*np.mean(gr<.708)))
raw=lambda x:np.clip(x,-1.5,1.5).T.astype(np.float32).tobytes()
def save(x,p,*a): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',*a,p],input=raw(x),check=True)
save(bed,'bed.wav','-c:a','pcm_f32le'); save(bed+v,'full.wav','-c:a','pcm_f32le'); save(bed+v,'preview.mp3','-b:a','256k')
f=lambda x,i,j:20*np.log10(np.sqrt(np.mean(kw(x[i:j])**2))+1e-9)
for a,b,_ in SEC: i,j=int(a*SR),min(N,int(b*SR)); print('%6.2f v %.1f m %.1f fx %.1f amb %.1f | bed-v %.1f'%(a,f(v,i,j),f(mus.mean(0),i,j),f(fx.mean(0),i,j),f(amb.mean(0),i,j),f(bed.mean(0),i,j)-f(v,i,j)))
sm=sp>.6; h=lambda x,lo,hi:20*np.log10(np.sqrt(np.mean(bp(x,lo,hi)[sm]**2)))
for lo,hi in ((100,300),(300,1000),(1000,2000),(2000,4000),(4000,8000)): print('speech SNR %d-%d: %.1f dB'%(lo,hi,h(v,lo,hi)-h(bed.mean(0),lo,hi)))
print('corr',round(float(np.corrcoef(bed[0],bed[1])[0,1]),2))
