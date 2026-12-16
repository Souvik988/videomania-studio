"""grc03 sound library 1/4 - every instrument in this film, built from arithmetic. No samples, no presets, no libraries of loops.
   osc / envelopes / filters, physical strings (Karplus-Strong), modal bars and bells, FM keys, formant choir, reeds, brass, drums,
   tabla and dhol membranes, chip voices, and five synthetic rooms."""
import numpy as np
from functools import lru_cache
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 48000; TAU = 2*np.pi
rng = np.random.default_rng(7)
def T(d): return np.arange(int(d*SR))/SR
def hz(semi): return 73.4162*2**(semi/12)            # semitones above D2
def noise(d, seed=0): return np.random.default_rng(seed).standard_normal(int(d*SR))
def env(d, a=.003, r=.02, curve=1.0):
    n=int(d*SR); e=np.ones(n); na=max(1,int(a*SR)); nr=max(1,int(r*SR)); na=min(na,n); nr=min(nr,n)
    e[:na]*=np.linspace(0,1,na)**curve; e[-nr:]*=np.linspace(1,0,nr)**curve; return e
def dec(d, tau): return np.exp(-T(d)/tau)
def bp(x, lo, hi, o=2): return sosfilt(butter(o,[max(20,lo)/(SR/2),min(.99,hi/(SR/2))],'band',output='sos'),x)
def lp(x, f, o=2): return sosfilt(butter(o,min(.99,f/(SR/2)),'low',output='sos'),x)
def hp(x, f, o=2): return sosfilt(butter(o,max(10,f)/(SR/2),'high',output='sos'),x)
def sat(x, k=1.5): return np.tanh(x*k)/np.tanh(k)
def norm(x, p=1.0): m=np.max(np.abs(x))+1e-9; return x*(p/m)
def phase(f): return TAU*np.cumsum(f)/SR
def saw(f, d, n=None, det=0.0, ph=0.0):
    """band-limited saw by additive synthesis (f may be an array)"""
    t=T(d); f=np.broadcast_to(np.asarray(f,float)*(2**(det/1200)),t.shape); p=phase(f)+ph; top=np.max(f); n=n or int(min(40,15000/top)); k=np.arange(1,n+1)
    out=np.zeros_like(t)
    for i in k: out+=np.sin(i*p)/i*(np.cos(np.pi*i/(2*(n+1))))
    return out*.6
def square(f, d, duty=.5):
    t=T(d); f=np.broadcast_to(np.asarray(f,float),t.shape); p=np.cumsum(f)/SR; x=np.where((p%1)<duty,1.,-1.); return x-np.mean(x)
def sweep_lp(x, f0, f1, tau, q=1):
    """time-varying low-pass: block-wise one-pole pair, coefficients follow an exponential envelope"""
    n=len(x); t=np.arange(n)/SR; fc=f1+(f0-f1)*np.exp(-t/tau); y=np.zeros(n); B=256; zi1=np.zeros(2); zi2=np.zeros(2)
    for s in range(0,n,B):
        f=min(fc[s],20000); b,a=butter(2,f/(SR/2)); seg,zi1=lfilter(b,a,x[s:s+B],zi=zi1); y[s:s+B]=seg
    return y

# ---------------------------------------------------------------- strings
@lru_cache(None)
def pluck(f, d, bright=.6, damp=.996, pos=.18, body=0, seed=1):
    """Karplus-Strong string; pos = pluck point comb, body = wooden box resonance"""
    per=SR/f-.5; N=int(per); fr=per-N; ex=np.random.default_rng(seed+int(f*10)).uniform(-1,1,N+1); ex=lp(np.concatenate([ex,np.zeros(64)]),900+bright*11000,1)[:N+1]
    x=np.zeros(int(d*SR)); m=min(len(x),len(ex)); x[:m]=ex[:m]; c=max(1,int(N*pos)); x=x-np.concatenate([np.zeros(c),x[:-c]])*.8
    fb=np.convolve([.5,.5],[1-fr,fr])*damp; a=np.zeros(N+len(fb)); a[0]=1; a[N:N+len(fb)]-=fb; y=lfilter([1],a,x)
    if body: y=y+.8*bp(y,90,220)+.5*bp(y,380,620)
    return norm(y*env(d,.0005,.03))
def sitar(f, d, bend=0): 
    """plucked string through a curved-bridge nonlinearity (jawari) with sympathetic strings ringing behind"""
    x=pluck(f,d,.95,.9985,.11,0,3); y=np.sin(x*3.2+.6*np.abs(x))*.6+x*.4; y=hp(y,200); s=sum(pluck(f*k,d,.5,.9988,.3,0,9+i) for i,k in enumerate((1,1.5,2)))*.16; b=bp(y,1400,4200)*dec(d,.35)*.9
    return norm((y+b+s)*env(d,.001,.06))
def pizz(f, d=.35): return pluck(f,d,.35,.985,.25,1,5)
def upright(f, d=.5): x=pluck(f,d,.22,.9945,.35,1,6); n=bp(noise(.03,4),900,2500)*dec(.03,.006); x=lp(x,1500); x[:len(n)]+=n*.25; return sat(x,1.4)
def slap(f, d=.28):
    x=pluck(f,d,1.0,.992,.07,0,8); return norm(sat(x+bp(x,1800,5200)*1.3,2)*env(d,.0004,.03))
def strings(f, d, a=.12, r=.2, vib=1.0, bright=2600):
    t=T(d); out=0
    for i,det in enumerate((-11,-6,0,5,12)):
        v=1+.0032*vib*np.sin(TAU*(5.1+i*.23)*t+i)*np.minimum(1,t/.35); out=out+saw(f*v,d,24,det,i*1.3)
    y=lp(out/5,bright); y=y+.35*bp(y,400,700)+.2*bp(y,1100,1500); return norm(y)*env(d,a,r)
def spicc(f, d=.16): x=strings(f,d,.004,.09,0,4200); n=bp(noise(d,3),1500,6000)*dec(d,.015)*.3; return norm(x*dec(d,.06)+n)
# ---------------------------------------------------------------- winds, brass, reeds, voices
def brass(f, d, a=.025, bright=1.0, mute=0, fall=0):
    t=T(d); ff=f*(1-.03*np.exp(-t/.02)); 
    if fall: ff=ff*2**(-fall/12*np.clip((t-d*.45)/(d*.55),0,1)**1.5)
    x=saw(ff*(1+.004*np.sin(TAU*5.4*t)*np.minimum(1,t/.25)),d,30)+.5*saw(ff*1.004,d,30,4); fe=1-np.exp(-t/.03); B=512; y=np.zeros_like(x); zi=np.zeros(2)
    for s in range(0,len(x),B):
        b,A=butter(2,min(.95,(500+fe[s]*bright*4200*np.exp(-t[s]/.9))/(SR/2))); y[s:s+B],zi=lfilter(b,A,x[s:s+B],zi=zi)
    if mute: w=1100+700*np.sin(TAU*mute*t-1.2); y=bp(y,700,2600)*.8+np.sin(phase(w))*0+bp(y,1200,1900)*1.2*(.6+.4*np.sin(TAU*mute*t-1.2))
    return norm(sat(y,1.6))*env(d,a,min(.08,d*.4))
def wahbone(f0, f1, d):
    """trombone laugh: gliding saw behind a plunger mute"""
    t=T(d); f=f0*(f1/f0)**(t/d); f=f*(1+.012*np.sin(TAU*6*t)); x=saw(f,d,28); w=.5-.5*np.cos(TAU*t/d*1); return norm(lp(x,600)*(1-w)+bp(x,500,2400)*w)*env(d,.02,.06)
def reed(f, d, kind='harm', a=.04):
    t=T(d); out=0
    for det,g in ((0,1),(7,.7),(1203,.45),(-1200,.5)):
        p=phase(np.full_like(t,f*2**(det/1200))); out=out+g*sum(np.sin(k*p)/k**(.75 if k%2 else 1.15) for k in range(1,int(min(18,9000/f))))
    y=bp(out,180,3800); trem=1+.06*np.sin(TAU*5.2*t) if kind=='harm' else 1; return norm(y*trem)*env(d,a,.07)
def bassoon(f, d): x=saw(f,d,26); return norm(bp(x,380,620)*1.4+bp(x,1050,1350)*.7+lp(x,300)*.6)*env(d,.015,.05)
def whistle(f, d, slide=0):
    t=T(d); ff=f*2**(slide/12*np.exp(-t/.05))*(1+.009*np.sin(TAU*5.8*t)*np.minimum(1,t/.15)); return (np.sin(phase(ff))+.06*np.sin(2*phase(ff))+bp(noise(d,5),f*.9,f*1.1)*.5*.2)*env(d,.03,.05)
def theremin(f, d, f_from=None):
    t=T(d); ff=np.full_like(t,f) if f_from is None else f+(f_from-f)*np.exp(-t/.12); ff=ff*(1+.016*np.sin(TAU*6.1*t)*np.minimum(1,t/.2)); p=phase(ff); return (np.sin(p)+.28*np.sin(2*p)+.09*np.sin(3*p))*env(d,.07,.1)*.7
def choir(f, d, vowel='a', a=.25, r=.4):
    F={'a':(730,1090,2440),'o':(570,840,2410),'u':(300,870,2240)}[vowel]; t=T(d); out=0
    for i,det in enumerate((-14,-7,0,6,13)): out=out+saw(f*(1+.005*np.sin(TAU*(4.6+i*.3)*t+i*2)),d,36,det,i)
    out=out+bp(noise(d,2),600,5000)*.12; y=sum(g*bp(out,c*.9,c*1.1) for c,g in zip(F,(1,.7,.35))); return norm(y+.2*lp(out,300))*env(d,a,r)
# ---------------------------------------------------------------- keys, bars, bells
def piano(f, d, hard=.7, tack=0):
    t=T(d); B=.0004*(1+f/400); y=0
    for s,det in enumerate((-1.2,0,1.4) if not tack else (-14,0,11)):
        for k in range(1,int(min(22,14000/f))): fk=f*2**(det/1200)*k*np.sqrt(1+B*k*k); y=y+np.sin(TAU*fk*t+s*k)*k**(-1.25+hard*.4)*np.exp(-t*(1.2+k*.55)*(1 if not tack else 2.2))
    h=bp(noise(.02,9),1500,6000 if tack else 4000)*dec(.02,.004)*(1.8 if tack else .7); y[:len(h)]+=h; return norm(y)*env(d,.001,.05)
def fm(f, d, ratio=3.5, idx=2.2, tau=.25, tau2=.06): t=T(d); return np.sin(TAU*f*t+idx*np.exp(-t/tau2)*np.sin(TAU*f*ratio*t))*np.exp(-t/tau)*env(d,.001,.01)
def modal(f, d, ms, seed=0, click=.2):
    t=T(d); y=sum(g*np.sin(TAU*f*r*t+i)*np.exp(-t/tau) for i,(r,g,tau) in enumerate(ms)); c=bp(noise(.012,seed),2000,9000)*dec(.012,.003); y[:len(c)]+=c*click; return norm(y)*env(d,.0005,.01)
def marimba(f, d=.5): return modal(f,d,((1,1,.28),(3.93,.35,.07),(9.2,.12,.03)))
def glock(f, d=.9): return modal(f,d,((1,1,.5),(2.76,.5,.25),(5.4,.3,.12),(8.9,.15,.06)),1,.1)
def vibes(f, d=1.2): t=T(d); return modal(f,d,((1,1,.8),(4,.3,.25),(10,.08,.06)))*(1+.25*np.sin(TAU*5.5*t))/1.25
def toypiano(f, d=.6): return modal(f,d,((1,1,.2),(2.02,.5,.3),(3.46,.6,.16),(6.1,.4,.08)),2,.5)
def tubular(f, d=2.5): return modal(f,d,((.5,.35,2.4),(1,1,1.6),(1.19,.6,1.2),(1.56,.4,.8),(2,.5,.7),(2.66,.25,.4),(3.76,.2,.2)),3,.3)
def steel(f, d=1.2, seed=0): return modal(f,d,((1,.8,.5),(1.41,1,.42),(2.21,.8,.3),(2.97,.7,.24),(4.13,.6,.16),(5.87,.5,.1),(8.11,.4,.06)),seed,.7)
def glass(f, d=1.2): return modal(f,d,((1,1,.7),(2.32,.6,.4),(4.25,.4,.2),(6.63,.25,.1)),4,.25)
# ---------------------------------------------------------------- drums
def kick(d=.4, f0=160, f1=46, click=.6, drive=1.8, tau=.16): t=T(d); p=phase(f1+(f0-f1)*np.exp(-t/.028)); y=np.sin(p)*np.exp(-t/tau); c=hp(noise(.006,1),2500)*dec(.006,.0016); y[:len(c)]+=c*click; return sat(y,drive)*env(d,.0004,.03)
def b808(f, d=.8, glide=0, drive=2.4): t=T(d); ff=f*(1+2.2*np.exp(-t/.014))*2**(glide/12*np.clip(t/d,0,1)); return sat(np.sin(phase(ff))*np.exp(-t/(d*.55)),drive)*env(d,.0006,.05)
def snare(d=.22, f=190, tone=.5, snap=1): t=T(d); return norm(np.sin(phase(f*(1+.5*np.exp(-t/.012))))*dec(d,.05)*tone+hp(noise(d,2),1600)*dec(d,.07)*snap*.6)
def clap(d=.25): n=bp(noise(d,3),900,3200); t=T(d); e=sum(np.exp(-np.clip(t-o,0,9)/.007)*(t>=o) for o in (0,.011,.023))*.6+np.exp(-np.clip(t-.034,0,9)/.07)*(t>=.034); return norm(n*e)
def hat(d=.06, o=0): x=sum(square(f,d) for f in (3271,4411,5209,6143,7919,9001))/6; return norm(hp(x*.6+noise(d,6)*.5,7500))*dec(d,.12 if o else .018)
def brush(d=.2): return norm(bp(noise(d,8),2200,9500)*np.sin(np.pi*np.clip(T(d)/d,0,1))**1.5)
def ride(d=.8): x=sum(np.sin(TAU*f*T(d)+i) for i,f in enumerate((3120,3877,4621,5443,6710,8123,9517))); return norm(hp(x*dec(d,.28)+noise(d,9)*dec(d,.04)*2,2500))
def crash(d=2.4): n=noise(d,10); x=sum(np.sin(TAU*f*T(d)+i*2) for i,f in enumerate((2211,3107,3999,5127,6311,7433,8819,10111)))*.4; return norm(hp(n+x,1800)*(dec(d,.55)+.5*dec(d,.06)))*env(d,.001,.2)
def tom(f, d=.45): t=T(d); return sat(np.sin(phase(f*(1+.7*np.exp(-t/.03))))*dec(d,.14)+bp(noise(d,11),200,2400)*dec(d,.012)*.5,1.6)
def taiko(f=62, d=1.2): t=T(d); return sat(np.sin(phase(f*(1+.6*np.exp(-t/.04))))*dec(d,.34)+.4*np.sin(TAU*f*1.59*t)*dec(d,.14)+bp(noise(d,12),120,1800)*dec(d,.02),2)
def tabla(kind='na', d=.5):
    t=T(d)
    if kind=='ge': return sat(np.sin(phase(88*(1+.45*(1-np.exp(-t/.09)))*(1+.4*np.exp(-t/.01))))*dec(d,.2)+bp(noise(d,13),80,600)*dec(d,.01)*.4,1.5)
    f=294; m={'na':((1,.3,.1),(2,1,.16),(3,.9,.12),(4,.5,.07),(5,.3,.04)),'tin':((1,1,.35),(2,.6,.2),(3,.25,.1)),'te':((1,.2,.02),(2.4,.5,.02),(4.1,.5,.015))}[kind]; return modal(f,d,m,14,.6 if kind!='tin' else .2)
def dhol(side='d', d=.4): t=T(d); return sat(np.sin(phase(78*(1+.9*np.exp(-t/.02))))*dec(d,.13)*1.2+bp(noise(d,15),150,900)*dec(d,.018),2.2) if side=='d' else norm(bp(noise(d,16),900,5200)*dec(d,.022)+np.sin(TAU*410*t)*dec(d,.035)*.7)
def shaker(d=.07): return norm(hp(noise(d,17),5200)*np.sin(np.pi*T(d)/d)**2)
def rim(d=.08): return modal(1650,d,((1,1,.012),(1.7,.6,.01),(2.9,.3,.006)),18,.8)
def woodblk(f=900, d=.14): return modal(f,d,((1,1,.03),(2.6,.5,.015)),19,.4)
def snap(d=.12): return norm(bp(noise(d,20),1500,3600)*dec(d,.012)+np.sin(TAU*1900*T(d))*dec(d,.008)*.5)
# ---------------------------------------------------------------- synths
def chip(f, d, duty=.25, vib=0, a=.001): t=T(d); return np.round(square(f*(1+.01*vib*np.sin(TAU*7*t)),d,duty)*env(d,a,.01)*dec(d,max(.05,d*.9))*7)/7
def chiptri(f, d): p=(np.cumsum(np.full(int(d*SR),f))/SR)%1; return np.round((4*np.abs(p-.5)-1)*7)/7*env(d,.001,.01)
def chipnoise(d, rate=8000, tau=.05): n=int(d*SR); s=max(1,int(SR/rate)); x=np.repeat(np.sign(np.random.default_rng(21).standard_normal(n//s+2)),s)[:n]; return x*dec(d,tau)*env(d,.0005,.004)
def super_(f, d, cut=5200, a=.01, r=.08, env_t=None): x=sum(saw(f,d,30,det,i*2.1) for i,det in enumerate((-19,-11,-4,0,5,12,20)))/7; x=sweep_lp(x,cut,cut*.35,env_t or d*.6); return norm(x)*env(d,a,r)
def reese(f, d, cut=700): x=saw(f,d,40,-14)+saw(f,d,40,13)+saw(f*.5,d,40); t=T(d); return norm(sat(lp(x,cut)*(1+.3*np.sin(TAU*2*t)),2))*env(d,.01,.04)
def acid(f, d, cut=3000, res=1): x=square(f,d,.5)*.5+saw(f,d,36)*.5; y=sweep_lp(x,cut,220,.07); return norm(sat(y+bp(y,400,1500)*.6*res,2))*env(d,.002,.02)
def pad(fs, d, a=.5, r=.7, bright=1500): return norm(sum(strings(f,d,a,r,.6,bright) for f in fs))
# ---------------------------------------------------------------- rooms
@lru_cache(None)
def room(kind):
    L,tau,lo,hi,pre={'room':(.4,.05,200,7000,.004),'plate':(1.3,.17,300,9000,.008),'hall':(2.4,.31,120,6000,.025),'cave':(3.2,.44,90,3200,.04),'box':(.16,.03,350,5200,.001)}[kind]
    out=[]
    for ch in (0,1):
        n=noise(L,100+ch+len(kind)); t=T(L); x=n*np.exp(-t/tau); x=x+bp(n,lo,900)*np.exp(-t/(tau*1.2))*.5; x=bp(x,lo,hi); p=int(pre*SR); x=np.concatenate([np.zeros(p),x]); 
        for k,(o,g) in enumerate(((.011,.7),(.019,.5),(.031,.4),(.043,.3))): x[int((o+ch*.003)*SR)]+=g*np.max(np.abs(x))
        out.append(x/np.sqrt(np.sum(x**2)))
    m=min(map(len,out)); return np.stack([o[:m] for o in out])
class Bus:
    """stereo tape: place mono or stereo clips at a time, gain and pan; optional reverb sends are summed per room"""
    def __init__(s, dur): s.n=int(dur*SR); s.d=np.zeros((2,s.n)); s.s={}
    def add(s, x, t, g=1., pan=0., send=None, sg=.25):
        i=int(round(t*SR)); x=np.atleast_2d(x); 
        if i<0: x=x[:,-i:]; i=0
        m=min(x.shape[1],s.n-i)
        if m<=0: return
        a=(pan+1)*np.pi/4; L,R=(x[0],x[0]) if x.shape[0]==1 else (x[0],x[1]); gl,gr=np.cos(a)*1.414*g,np.sin(a)*1.414*g
        s.d[0,i:i+m]+=L[:m]*gl; s.d[1,i:i+m]+=R[:m]*gr
        if send:
            b=s.s.setdefault(send,np.zeros((2,s.n))); b[0,i:i+m]+=L[:m]*gl*sg; b[1,i:i+m]+=R[:m]*gr*sg
    def out(s):
        y=s.d.copy()
        for k,b in s.s.items():
            ir=room(k)
            for ch in (0,1): y[ch]+=fftconvolve(b[ch],ir[ch])[:s.n]
        return y
