"""grc03 sound library 4/4 - THE DESK. Levels every band to its scene, carves a hole for the voice only while the voice is speaking, lets hits
   punch through the music, glues, limits. Writes ../music/bed.mp3 (everything but the voice) and a preview mix."""
import numpy as np, subprocess, os, json
from synth import *
from score import SC, DUR
from scipy.ndimage import maximum_filter1d, uniform_filter1d
V='../audio/voice.mp3'; N=int(DUR*SR)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
v=load(V); v=np.pad(v,(0,max(0,N-len(v))))[:N]; mus=np.load('music.npy').astype(float); fx=np.load('sfx.npy').astype(float)
def follow(x,a,r):
    """peak follower at 1 kHz control rate"""
    h=48; e=np.abs(x[:len(x)//h*h]).reshape(-1,h).max(1); y=np.zeros(len(e)); s=0; ka,kr=np.exp(-1/(a*1000)),np.exp(-1/(r*1000))
    for i,q in enumerate(e): k=ka if q>s else kr; s=k*s+(1-k)*q; y[i]=s
    return np.interp(np.arange(len(x)),np.arange(len(y))*h+h/2,y)
kw=lambda x: hp(x,110,2)+.5*hp(x,1800,1)
vr=np.sqrt(np.maximum(0,uniform_filter1d(kw(v)**2,int(.4*SR)))); vl=20*np.log10(np.sqrt(np.mean(kw(v)[vr>.02]**2))); print('voice active level',round(vl,1))
# scene levels relative to the speaking voice (dB)
REL=dict(s01=-9.5,s02=-11,s03=-11,s04=-10.5,s05=-9,s06=-11,s07=-10.5,s08=-11,s09=-11.5,s10=-11.5,s11=-10.5,s12=-10.5,s13=-9.5,s14=-11.5,s15=-8.8,s16=-11,s17=-9.8,s18=-11,s19=-7.0,s20=-11,s21=-10,s22=-9.5,s23=-8.5)
g=np.ones(N)
for k,(a,b) in SC.items():
    i,j=int(a*SR),min(N,int(b*SR)); m=kw(mus[:,i:j].mean(0)); r=np.sqrt(np.maximum(0,uniform_filter1d(m**2,int(.3*SR)))); act=r>r.max()*.12; lv=20*np.log10(np.sqrt(np.mean(m[act]**2))+1e-9); g[i:j]=10**((vl+REL[k]+4.6+(1.5 if k in('s01','s15','s19','s23') else 0)-lv)/20)
g=uniform_filter1d(g,int(.012*SR)); mus=mus*g
# soft-knee compressor on the music so loud bands do not poke
e=follow(np.abs(mus).max(0),.004,.12); th=10**((vl+2)/20); mus*=np.minimum(1,(np.maximum(e,1e-6)/th)**(-.55))
# speech gate → dynamic dip; mids dip most, lows and air stay
env_=follow(v,.02,.26); sp=np.clip((20*np.log10(env_+1e-6)+38)/14,0,1); sp=uniform_filter1d(sp,int(.04*SR))
def carve(x,low,mid,hi):
    L=np.stack([lp(c,230,2) for c in x]); H=np.stack([hp(c,5200,2) for c in x]); M=x-L-H; d=lambda db:10**(-db*sp/20); return L*d(low)+M*d(mid)+H*d(hi)
mus=carve(mus,1.,4.8,2.5)
# foley: level, tame, let it dip a little under words
fx=fx*10**((vl+4.8)/20); p=np.abs(fx).max(0); pe=maximum_filter1d(p,int(.004*SR)); ce=10**((vl+10.5)/20); fx=np.tanh(fx/ce)*ce; fx=carve(fx,.5,3.2,2.)
fe=follow(np.abs(fx).max(0),.002,.14); mus*=1/(1+np.clip(fe/10**((vl+3)/20),0,1.6)*.75)
bed=mus+fx; bed=np.stack([hp(c,28,2) for c in bed]); bed[:,-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))
# true-ish peak safety against the voice
tot=bed+v; m=np.abs(tot).max(0); lim=.89; gr=np.minimum(1,lim/np.maximum(maximum_filter1d(m,int(.006*SR)),1e-6)); gr=uniform_filter1d(gr,int(.006*SR)); bed=bed*gr; print('max gain reduction dB',round(20*np.log10(gr.min()),1))
os.makedirs('../music',exist_ok=True); raw=lambda x:np.clip(x,-1,1).T.astype(np.float32).tobytes()
def save(x,p,*a): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',*a,p],input=raw(x),check=True)
save(bed,'../music/bed.mp3','-b:a','320k'); save(bed+v,'preview.mp3','-b:a','256k'); save(bed+v,'full.wav','-c:a','pcm_f32le'); save(mus,'m.wav'); save(fx,'f.wav')
for k,(a,b) in SC.items():
    i,j=int(a*SR),min(N,int(b*SR)); f=lambda x:20*np.log10(np.sqrt(np.mean(kw(x[i:j])**2))+1e-9); print(k,'voice %.1f  music %.1f  foley %.1f  bed-voice %.1f'%(f(v),f(mus.mean(0)),f(fx.mean(0)),f(bed.mean(0))-f(v)))

sm=sp>.6; f=lambda x,lo,hi:20*np.log10(np.sqrt(np.mean(bp(x,lo,hi)[sm]**2)))
for lo,hi in ((100,300),(300,1000),(1000,2000),(2000,4000),(4000,8000)): print('speech-time SNR %d-%d Hz: %.1f dB'%(lo,hi,f(v,lo,hi)-f(bed.mean(0),lo,hi)))
print('stereo corr',round(float(np.corrcoef(bed[0],bed[1])[0,1]),2))
