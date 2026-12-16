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
SEC=[(0,3.83,-6.5),(3.83,6.1,-9.5),(6.1,9.37,-5),(9.37,14.45,-11.5),(14.45,17.57,-11),(17.57,20.11,-6.5),(20.11,23.14,-9),(23.14,25.8,-9.5),(25.8,29.3,-12),(29.3,32.4,-10.5),(32.4,35.9,-11.5),(35.9,39.72,-10),(39.72,43.75,-11.5),(43.75,45.76,-3.5),(45.76,51.72,-9.5),(51.72,55.26,-9.5),(55.26,59.64,-11.5),(59.64,60.8,-8),(60.8,65.64,-8.5),(65.64,72.72,-8.5),(72.72,76.2,-10.5),(76.2,77.62,-9),(77.62,80.64,-11),(80.64,85.8,-9.5),(85.8,89.34,-10.5),(89.34,91.5,-8.5),(91.5,93.54,-11.5),(93.54,100.9,-7),(100.9,104.9,-9),(104.9,105.76,-2.5),(105.76,109.2,-11),(109.2,114.2,-11),(114.2,116.5,-12),(116.5,122.56,-4.5),(122.56,129.7,-9.5),(129.7,135.5,-10),(135.5,140.16,-11.5),(140.16,142.92,-8.5),(142.92,152.72,-6.5),(152.72,156.35,-9),(156.35,159.62,-4.5),(159.62,163.4,-11.5),(163.4,165.32,-1.5),(165.32,168.3,-5)]
g=np.ones(N)
for a,b,rel in SEC:
    i,j=int(a*SR),min(N,int(b*SR)); m=kw(mus[:,i:j].mean(0)); r=np.sqrt(np.maximum(0,uniform_filter1d(m**2,int(.3*SR)))); act=r>r.max()*.12; lv=20*np.log10(np.sqrt(np.mean(m[act]**2))+1e-9); g[i:j]=10**((vl+rel+4.8-lv)/20)
g=uniform_filter1d(g,int(.012*SR)); mus*=g
e=follow(np.abs(mus).max(0),.004,.12); th=10**((vl+5)/20); mus*=np.minimum(1,(np.maximum(e,1e-6)/th)**(-.5))
sp=np.clip((20*np.log10(follow(v,.02,.26)+1e-6)+38)/14,0,1); sp=uniform_filter1d(sp,int(.04*SR))
def carve(x,low,mid,hi): L=np.stack([lp(q,230,2) for q in x]); H=np.stack([hp(q,5200,2) for q in x]); M=x-L-H; d=lambda db:10**(-db*sp/20); return L*d(low)+M*d(mid)+H*d(hi)
mus=carve(mus,1.2,4.4,2.2)
fx=fx*10**((vl+6.4)/20); ce=10**((vl+11.5)/20); fx=np.tanh(fx/ce)*ce; fx=carve(fx,.5,3.6,2.2)
amb=carve(amb*10**((vl+4)/20),1,3,2)
# every action the story depends on must be heard: measure each one against voice + music in its best band, lift only the ones that are lost
LOG=[]
KEY=[(2.84,.4,'empty phone opens'),(10.62,.5,'coins'),(21.94,.5,'board slap'),(25.92,.6,'three notes'),(26.95,.4,'newspaper'),(28.08,.5,'shoulder pats'),(31.56,.2,'box on palm'),(31.8,.35,'box slides open'),(33.5,.16,'tap product'),(34.0,.14,'tap buy'),(34.15,.5,'order placed'),(34.74,.66,'walks away'),(36.0,1.6,'counting'),(46.2,.3,'app opens'),(53.2,1.5,'box thrown'),(57.26,.95,'calendar'),(58.58,.45,'blows dust'),(59.1,.4,'phone shines'),(62.82,.3,'parcel'),(64.4,.8,'door, parcel'),(73.72,.2,'tap'),(74.64,.25,'scan'),(75.2,.9,'bill'),(81.18,.25,'upload'),(82.28,1.1,'offers'),(84.82,.3,'cash'),(85.44,.2,'phone handed'),(85.98,.5,'screwdriver'),(86.82,.3,'phone put down'),(87.98,.2,'tap'),(88.78,.3,'sent'),(93.5,.4,'request'),(94.53,.6,'screws'),(96.48,.6,'parts'),(97.48,.2,'tap'),(98.1,.35,'paid'),(99.92,.5,'phone on'),(101.48,.5,'gavel'),(102.78,.3,'bid'),(103.58,.3,'bid'),(104.24,.3,'bid'),(107.8,1.1,'three coins'),(109.43,.5,'sip'),(110.3,.25,'glass down'),(112.14,1.9,'commission'),(114.48,.2,'note'),(115.28,.4,'notes'),(115.93,.5,'notes fly'),(125.66,.3,'shop'),(126.32,.3,'order'),(127.05,.3,'repair'),(127.81,.3,'auction'),(129.98,.4,'paper'),(131.34,.3,'paper down'),(132.04,1.95,'salutes'),(134.18,.35,'paper folds'),(134.96,.45,'pats'),(137.53,.3,'box'),(138.95,.2,'folded hands'),(165.7,.4,'follow'),(166.48,.45,'typing'),(167.44,.1,'send')]
BD=((90,250),(250,700),(700,1800),(1800,4500),(4500,11000)); lift=np.zeros(N); FB=[bp(fx.mean(0),*b) for b in BD]; OB=[bp((mus.mean(0)+v),*b) for b in BD]; pk=lambda x:np.percentile(np.sqrt(np.maximum(0,uniform_filter1d(x**2,int(.02*SR)))),92)+1e-7
for a,d,nm in KEY:
    i,j=int(a*SR),int((a+d)*SR); r=max(20*np.log10(pk(f[i:j])/pk(o[i:j])) for f,o in zip(FB,OB)); up=float(np.clip(1-r,0,10)); lift[i:j]=np.maximum(lift[i:j],up); LOG.append((a,d,nm,r))
lift=uniform_filter1d(lift,int(.03*SR)); fx*=10**(lift/20); fx=np.tanh(fx/(1.15*ce))*1.15*ce; mus*=10**(-np.minimum(2,lift*.25)/20)
fe=follow(np.abs(fx).max(0),.002,.14); mus*=1/(1+np.clip(fe/10**((vl+4)/20),0,1.6)*.7)
FB=[bp(fx.mean(0),*b) for b in BD]; OB=[bp((mus.mean(0)+v),*b) for b in BD]
for a,d,nm,r0 in LOG: i,j=int(a*SR),int((a+d)*SR); print('KEY %7.2f %-18s %+6.1f -> %+5.1f dB'%(a,nm,r0,max(20*np.log10(pk(f[i:j])/pk(o[i:j])) for f,o in zip(FB,OB))))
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
