"""PARCHI sound library 1/4 - A KITCHEN THAT CAN PLAY. Every instrument of this film is worked out here from arithmetic, for this film:
   water bowls, griddle, ladle, rolling pin, clay pot, pressure-cooker whistle, mouth harp, one-string lute, shehnai, gourd pipes, glass
   rims, truck horn, anvil. No samples, no presets, no loops, no library."""
import numpy as np
from functools import lru_cache
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 48000; TAU = 2*np.pi; A1 = 55.0
def T(d): return np.arange(int(d*SR))/SR
def hz(semi): return A1*2**(semi/12)                       # semitones above A1: the film is in A
def nz(d, seed=0): return np.random.default_rng(900+seed).standard_normal(int(d*SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o,[max(20,lo)/(SR/2),min(.98,hi/(SR/2))],'band',output='sos'),x)
def lp(x, f, o=2): return sosfilt(butter(o,min(.98,f/(SR/2)),'low',output='sos'),x)
def hp(x, f, o=2): return sosfilt(butter(o,max(10,f)/(SR/2),'high',output='sos'),x)
def sat(x, k=1.5): return np.tanh(x*k)/np.tanh(k)
def norm(x, p=1.): return np.asarray(x)*(p/(np.max(np.abs(x))+1e-9))
def ph(f): return TAU*np.cumsum(f)/SR
def ex(d, tau): return np.exp(-T(d)/tau)
def ar(d, a=.003, r=.02):
    n=int(d*SR); e=np.ones(n); i=min(n,max(1,int(a*SR))); j=min(n,max(1,int(r*SR))); e[:i]*=.5-.5*np.cos(np.pi*np.linspace(0,1,i)); e[-j:]*=.5+.5*np.cos(np.pi*np.linspace(0,1,j)); return e
def blit(f, d, n=None, tilt=1., odd=False):
    """harmonic series with any slope; f may be a curve"""
    t=T(d); f=np.broadcast_to(np.asarray(f,float),t.shape); p=ph(f); n=n or int(min(34,14000/np.max(f))); y=np.zeros_like(t)
    for k in range(1,n+1,2 if odd else 1): y+=np.sin(k*p)/k**tilt*np.cos(np.pi*k/(2*(n+2)))
    return y*.6
def modes(f, d, M, strike=.3, sd=0, sl=3000, sh=9000):
    """a struck body: list of (ratio, gain, decay) + the noise of the thing that hit it"""
    t=T(d); y=np.zeros_like(t)
    for i,(r,g,tau) in enumerate(M):
        if f*r<SR*.45: y+=g*np.sin(TAU*f*r*t+i*.7)*np.exp(-t/tau)
    m=int(.014*SR); c=bp(nz(.014,sd),sl,sh)[:m]*np.exp(-np.arange(m)/(.0026*SR)); y[:m]+=norm(c)*strike; return norm(y)*ar(d,.0004,.012)
def fsweep(x, f0, f1, tau, res=0.):
    n=len(x); t=np.arange(n)/SR; fc=f1+(f0-f1)*np.exp(-t/tau); y=np.zeros(n); z=np.zeros(2); w=np.zeros(2); B=192
    for s in range(0,n,B):
        f=min(fc[s],18000)/(SR/2); b,a=butter(2,f); seg=x[s:s+B]; q,z=lfilter(b,a,seg,zi=z); y[s:s+B]=q
        if res: b2,a2=butter(1,[f*.85,min(.97,f*1.15)],'band'); q2,w=lfilter(b2,a2,seg,zi=w); y[s:s+B]+=q2*res
    return y
# ================================================================ THE KITCHEN SECTION (the film's signature band)
@lru_cache(None)
def jal(f, d=.9, bend=.0):
    """jaltarang: china bowls with water; the water makes the note sag and wobble"""
    t=T(d); b=1+bend*.03*np.exp(-t/.12)+.003*np.sin(TAU*6.3*t)*np.minimum(1,t/.2); y=np.zeros_like(t)
    for i,(r,g,tau) in enumerate(((1,1,.42),(2.71,.46,.16),(5.15,.22,.07),(8.4,.1,.035))):
        if f*r<20000: y+=g*np.sin(ph(f*r*b)+i)*np.exp(-t/tau)
    c=bp(nz(.01,1),3000,12000)*ex(.01,.0018); y[:len(c)]+=c*.16; return norm(y)*ar(d,.0005,.02)
def tawa(d=.22, f=410, choke=.05): return modes(f,d,((1,.8,choke),(1.47,1,choke*.9),(2.13,.9,choke*.8),(2.87,.6,choke*.6),(4.02,.5,choke*.45),(6.3,.3,choke*.3)),.5,2,1800,7000)
def ladle(f=2480, d=.5): return modes(f,d,((1,1,.16),(1.52,.5,.1),(2.76,.4,.06),(3.9,.2,.03)),.35,3,5000,14000)
def belan(f=520, d=.12): return modes(f,d,((1,1,.028),(2.41,.5,.014),(4.4,.22,.008)),.35,4,900,4500)
def matka(k='dhum', d=.42):
    """clay pot: mouth resonance that gulps, or the hard shoulder"""
    t=T(d)
    if k=='dhum': return sat(np.sin(ph(96*(1+.55*np.exp(-t/.035)+.10*np.sin(np.pi*np.clip(t/.22,0,1)))))*ex(d,.12)+bp(nz(d,5),300,1600)*ex(d,.006)*.5,1.7)
    return modes(610 if k=='tak' else 880,d,((1,1,.03),(1.83,.8,.02),(3.1,.5,.012),(5.2,.4,.007)),.8,6,1500,8000)
def tumbler(f=3150, d=.16): return modes(f,d,((1,1,.045),(2.32,.5,.02),(3.9,.3,.01)),.25,7,6000,15000)
def seeti(f, d, f0=None, steam=.5):
    """pressure-cooker whistle: a steam jet locked to a tiny pipe"""
    t=T(d); g=f if f0 is None else f+(f0-f)*np.exp(-t/.07); w=g*(1+.011*np.sin(TAU*8.4*t+np.sin(TAU*2.1*t)))*np.ones_like(t); s=np.sin(ph(w))+.22*np.sin(2*ph(w)+.4)+.09*np.sin(3*ph(w)); j=bp(nz(d,8),f*.8,min(18000,f*3.5)); return norm((s*(.85+.15*np.sin(TAU*23*t))+norm(j)*steam*.5))*ar(d,.035,.07)
def steamhit(d=.3): return norm(hp(nz(d,9),3200)*(np.exp(-T(d)/(d*.28))))*ar(d,.002,.03)
# ================================================================ FOLK
def morchang(f, d, vow=(700,1900), sp=1., seed=0):
    """mouth harp: one steel tongue, the mouth moves the formant"""
    t=T(d); x=blit(f,d,int(min(60,9000/f)),.35)*np.exp(-t/(d*.8)); a,b=vow; y=np.zeros_like(x); z=np.zeros(2); B=240
    for s in range(0,len(x),B):
        u=t[s]/d; c=(a+(b-a)*(.5-.5*np.cos(TAU*u*sp)))/(SR/2); q,r=butter(1,[c*.82,min(.95,c*1.2)],'band'); y[s:s+B],z=lfilter(q,r,x[s:s+B],zi=z)
    return norm(y*1.4+lp(x,f*3)*.35)*ar(d,.001,.03)
@lru_cache(None)
def string(f, d, bright=.6, loss=.9965, body=0, seed=1):
    per=SR/f-.5; N=int(per); fr=per-N; e=np.random.default_rng(seed*131+int(f)).uniform(-1,1,N+1); e=np.concatenate([e,np.zeros(32)]); e=lp(e,700+bright*12000,1)[:N+1]
    x=np.zeros(int(d*SR)); m=min(len(x),len(e)); x[:m]=e[:m]; c=max(1,int(N*.21)); x-=.75*np.concatenate([np.zeros(c),x[:-c]]); fb=np.convolve([.5,.5],[1-fr,fr])*loss; a=np.zeros(N+len(fb)); a[0]=1; a[N:]-=fb; y=lfilter([1],a,x)
    if body: y=y+body*(bp(y,160,330)+.7*bp(y,500,850))
    return norm(y)*ar(d,.0004,.03)
def tumbi(f, d=.2): y=string(f,d,1.,.988,.3,2); return norm(sat(y+bp(y,1800,4800)*1.2,2.2))*ar(d,.0004,.03)
def ektara(f, d=.5):
    y=string(f,d,.5,.995,1.1,3); n=len(y); t=np.arange(n)/SR; idx=np.clip(np.arange(n)+ (np.sin(np.pi*np.clip(t/.16,0,1))*-.0016*SR),0,n-1); return norm(np.interp(idx,np.arange(n),y))
def santoor(f, d=.7): a=string(f,d,.9,.9975,.2,4); b=string(f*1.0035,d,.8,.9975,.2,5); g=np.zeros_like(a); k=int(.052*SR); g[k:]=b[:-k]*.55; return norm(a+b*.6+g+modes(f*4,d,((1,.12,.05),),.3,10))
def pizz(f, d=.3): return string(f,d,.28,.984,.9,6)
def harpsi(f, d=.5): return norm(string(f,d,1.,.9975,.4,7)+.6*string(f*2,d,1.,.996,.2,8)+bp(nz(d,11),2500,7000)*ex(d,.004)*.4)
def dbass(f, d=.4): x=string(f,d,.16,.996,1.2,9); return sat(norm(lp(x,900)+bp(nz(d,12),700,2200)*ex(d,.005)*.12),1.6)
def shehnai(f, d, f0=None, orn=0):
    t=T(d); g=np.full_like(t,f) if f0 is None else f+(f0-f)*np.exp(-t/.05)
    if orn: g=g*2**(orn/12*((np.sin(TAU*11*t)>0)*(t<.18)))
    g=g*(1+.010*np.sin(TAU*5.7*t)*np.minimum(1,t/.14)); x=blit(g,d,26,.35); return norm(bp(x,900,1500)*1.1+bp(x,2400,3600)*.8+x*.25+bp(nz(d,13),1500,5000)*.03)*ar(d,.02,.05)
def tarpa(f, d):
    """Warli gourd pipe: two free reeds a hair apart through a palm-leaf horn"""
    t=T(d); b=1+.014*np.sin(TAU*3.1*t)*np.sin(TAU*.7*t); x=blit(f*b,d,30,.6)+blit(f*1.011*b,d,30,.6)+.6*blit(f*1.5*b,d,22,.8); return norm(sat(bp(x,220,2100),1.6)*(.85+.15*np.sin(TAU*6*t)))*ar(d,.05,.08)
def bansuri(f, d, f0=None):
    t=T(d); g=(f if f0 is None else f+(f0-f)*np.exp(-t/.06))*(1+.008*np.sin(TAU*5.2*t)*np.minimum(1,t/.2)); p=ph(g*np.ones_like(t)); b=bp(nz(d,14),f*.9,min(18000,f*4)); return norm(np.sin(p)+.3*np.sin(2*p)+.08*np.sin(3*p)+norm(b)*(.1+.35*np.exp(-t/.03)))*ar(d,.03,.06)
def harmon(f, d, a=.03):
    t=T(d); y=sum(g*blit(f*2**(c/1200),d,18,.75) for c,g in ((-4,1),(5,.9),(1200,.4))); return norm(bp(y,200,3200)*(1+.1*np.sin(TAU*5*t)))*ar(d,a,.05)
def hook(f, d):                                            # cloth horn of a painted lorry: three reeds in a brass bell
    t=T(d); y=sum(blit(f*2**(c/1200)*(1-.02*np.exp(-t/.02)),d,24,.2) for c in (-7,0,6)); return norm(sat(bp(y,350,3600),2.2))*ar(d,.008,.03)
# ================================================================ BRASS, VOICES, GLASS, STRINGS
def tuba(f, d): t=T(d); return norm(fsweep(blit(f*(1-.04*np.exp(-t/.02)),d,30,.7),1500,420,.12))*ar(d,.015,.05)
def horns(f, d, bite=1., fall=0):
    t=T(d); g=f*(1-.035*np.exp(-t/.018))*2**(-fall/12*np.clip((t-d*.4)/(d*.6),0,1)**1.4); x=blit(g,d,30,.55)+.7*blit(g*1.005,d,30,.55); x=fsweep(x,900+5200*bite,900,.16); return norm(sat(x,1.7))*ar(d,.012,min(.08,d*.35))
def bone(f0, f1, d): t=T(d); f=f0*(f1/f0)**((t/d)**1.3)*(1+.014*np.sin(TAU*6*t)); x=blit(f,d,24,.5); return norm(fsweep(x,2600,700,d*.6))*ar(d,.02,.05)
def strs(f, d, a=.1, r=.2, cut=2600):
    t=T(d); y=0
    for i,c in enumerate((-12,-5,0,6,13)): y=y+blit(f*2**(c/1200)*(1+.0035*np.sin(TAU*(5+i*.27)*t+i)*np.minimum(1,t/.3)),d,22,.85)
    return norm(lp(y,cut)+.4*bp(y,900,1700))*ar(d,a,r)
def stac(f, d=.14): return norm(strs(f,d,.003,.06,4600)*ex(d,.05)+bp(nz(d,15),1800,7000)*ex(d,.01)*.25)
def voices(f, d, v='a', a=.2, r=.35):
    F={'a':(740,1120,2500),'o':(480,820,2400),'u':(310,760,2250),'e':(430,2000,2750)}[v]; t=T(d); x=0
    for i,c in enumerate((-16,-8,0,7,15)): x=x+blit(f*2**(c/1200)*(1+.006*np.sin(TAU*(4.4+i*.35)*t+i*1.7)),d,32,.55)
    x=x+nz(d,16)*.06; return norm(sum(g*bp(x,q*.88,q*1.12) for q,g in zip(F,(1,.75,.4)))+.15*lp(x,260))*ar(d,a,r)
def hey(d=.2, f=180, seed=0):
    """a room of men on one beat: breath, glottis and formants, no words"""
    t=T(d); x=0; q=np.random.default_rng(40+seed)
    for i in range(7): x=x+blit(f*q.uniform(.8,1.35)*(1+.12*np.exp(-t/.05)-.25*t/d),d,30,.4)
    x=x+nz(d,17+seed)*.8; return norm(bp(x,480,760)+.9*bp(x,1650,2250)+.4*bp(x,2500,3200))*ar(d,.006,.09)
def rimglass(f, d, a=.25): t=T(d); w=1+.2*np.sin(TAU*4.7*t); return (np.sin(TAU*f*t)+.12*np.sin(TAU*f*2.32*t)+.04*np.sin(TAU*f*4.2*t))*w*ar(d,a,min(.5,d*.5))/1.4
def bell(f, d=2.2): return modes(f,d,((.5,.3,1.9),(1,1,1.3),(1.183,.7,1.),(1.506,.5,.7),(2,.6,.6),(2.514,.3,.35),(3.01,.2,.2)),.2,18)
def glocks(f, d=.8): return modes(f,d,((1,1,.36),(2.756,.45,.16),(5.404,.25,.08)),.12,19)
def vib(f, d=.9): return modes(f,d,((1,1,.6),(4,.28,.2),(9.7,.08,.05)),.08,20)*(1+.22*np.sin(TAU*5.2*T(d)))/1.22
def keys_(f, d, idx=1.8): t=T(d); return norm(np.sin(TAU*f*t+idx*np.exp(-t/.14)*np.sin(TAU*f*t))+.25*np.sin(TAU*f*14*t)*np.exp(-t/.03))*np.exp(-t/(d*.6))*ar(d,.002,.04)
# ================================================================ ELECTRIC
def sub(f, d, dr=1.6, gl=0): t=T(d); return sat(np.sin(ph(f*(1+1.6*np.exp(-t/.012))*2**(gl/12*np.clip(t/d,0,1))))*np.exp(-t/(d*.7)),dr)*ar(d,.001,.04)
def rubber(f, d, cut=1600, res=1.4): return norm(sat(fsweep(blit(f,d,40,.75)+.6*blit(f*.5,d,40,.8),cut,160,.09,res),1.8))*ar(d,.002,.03)
def growl(f, d, rate=6): t=T(d); x=blit(f*1.006,d,44,.7)+blit(f*.994,d,44,.7); w=.5-.5*np.cos(TAU*rate*t); return norm(sat(bp(x,180,700)*(1-w)+bp(x,600,2400)*w+lp(x,160),2))*ar(d,.008,.04)
def saws(f, d, cut=6000, a=.004, r=.06, tau=None): x=sum(blit(f*2**(c/1200),d,28,.95) for c in (-17,-9,-3,4,10,18)); return norm(fsweep(x,cut,cut*.3,tau or d*.7))*ar(d,a,r)
def pulse(f, d, w=.25, lev=7): t=T(d); p=np.cumsum(np.broadcast_to(np.asarray(f,float),t.shape))/SR; return np.round(np.where((p%1)<w,1.,-1.)*ex(d,max(.05,d))*lev)/lev*ar(d,.001,.006)*.7
def trichip(f, d): p=(np.cumsum(np.full(int(d*SR),f))/SR)%1; return np.round((4*np.abs(p-.5)-1)*8)/8*ar(d,.001,.006)
def bitnoise(d, rate=9000, tau=.04, sd=0): n=int(d*SR); s=max(1,int(SR/rate)); return np.repeat(np.sign(nz(n/SR/s+.01,21+sd)),s)[:n]*ex(d,tau)[:n]*ar(d,.0005,.003)[:n]
def shep(d, rate=.5, up=True, base=55):
    """a staircase that never arrives"""
    t=T(d); y=np.zeros_like(t)
    for k in range(8): q=(k+(1 if up else -1)*t*rate)%8; y+=np.sin(ph(base*2**q))*np.exp(-((q-4)/1.7)**2)
    return norm(y)*ar(d,.05,.05)
# ================================================================ DRUMS
def bd(d=.36, a=170, b=49, click=.5, dr=1.9, tau=.13): t=T(d); y=np.sin(ph(b+(a-b)*np.exp(-t/.022)))*np.exp(-t/tau); c=hp(nz(.007,22),2200)*ex(.007,.0015); y[:len(c)]+=c*click; return sat(y,dr)*ar(d,.0004,.03)
def sn(d=.2, f=205, w=1.): return norm(np.sin(ph(f*(1+.6*np.exp(-T(d)/.01))))*ex(d,.04)*.6+bp(nz(d,23),1500,9500)*ex(d,.06)*w*.8)
def tali(d=.2, sd=0):
    """qawwali claps: five pairs of hands that never agree"""
    q=np.random.default_rng(50+sd); y=np.zeros(int(d*SR))
    for _ in range(5): i=int(q.uniform(0,.016)*SR); m=len(y)-i; x=bp(nz(d,60+int(q.integers(40))),q.uniform(700,1100),q.uniform(2400,3800))[:m]; y[i:]+=x*np.exp(-np.arange(m)/(q.uniform(.008,.02)*SR))
    return norm(y)
def ht(d=.05, o=0): x=sum(np.sign(np.sin(TAU*f*T(d))) for f in (3427,4583,5391,6271,8017)); return norm(hp(x*.4+nz(d,24)*.7,8200))*ex(d,.1 if o else .014)
def shk(d=.075, sd=0): return norm(hp(nz(d,25+sd),4800))*np.sin(np.pi*T(d)/d)**2.4
def crs(d=2.): n=nz(d,26); return norm(hp(n+.5*sum(np.sin(TAU*f*T(d)) for f in (2437,3391,4177,5519,6883,8431)),2300)*(ex(d,.5)+.6*ex(d,.05)))*ar(d,.001,.2)
def dhol(k='dha', d=.36): t=T(d); lo=np.sin(ph(74*(1+1.1*np.exp(-t/.018))))*ex(d,.12); hi=bp(nz(d,27),1100,5600)*ex(d,.018); return sat(lo*1.2+hi*.5,2.1) if k=='dha' else (norm(hi+np.sin(TAU*455*t)*ex(d,.028)*.6) if k=='ta' else sat(lo,2))
def tab(k='na', d=.34):
    t=T(d)
    if k=='ghe': return sat(np.sin(ph(82*(1+.5*(1-np.exp(-t/.07)))*(1+.5*np.exp(-t/.008))))*ex(d,.15),1.5)
    return modes(330,d,{'na':((1,.2,.08),(2,1,.13),(3,.9,.1),(4,.45,.05)),'tin':((1,1,.26),(2,.5,.14),(3,.2,.07)),'ti':((1.1,.4,.015),(2.6,.5,.013),(4.3,.4,.01))}[k],.5,28,1500,6000)
def tom_(f, d=.4): t=T(d); return sat(np.sin(ph(f*(1+.8*np.exp(-t/.025))))*ex(d,.12)+bp(nz(d,29),200,2600)*ex(d,.01)*.5,1.7)
def nag(f=58, d=1.1): t=T(d); return sat(np.sin(ph(f*(1+.7*np.exp(-t/.035))))*ex(d,.3)+.45*np.sin(TAU*f*1.63*t)*ex(d,.12)+bp(nz(d,30),150,1500)*ex(d,.018),2.1)
def ghung(d=.16, sd=0): q=np.random.default_rng(70+sd); y=np.zeros(int(d*SR)+9000); [y.__setitem__(slice(i,i+3000),y[i:i+3000]+modes(q.uniform(3800,6800),.0625,((1,1,.02),(1.6,.6,.012)),.2)[:3000]*q.uniform(.3,1)) for i in (q.uniform(0,d*.7,9)*SR).astype(int)]; return norm(y)
def iron(f=640, d=1.1): return modes(f,d,((1,.9,.5),(1.58,1,.42),(2.39,.8,.3),(3.21,.8,.22),(4.6,.6,.14),(6.4,.4,.08)),.9,31,2500,11000)
# ================================================================ ROOMS + TAPE
@lru_cache(None)
def room(k):
    L,tau,lo,hi,pre={'dhaba':(.5,.07,220,6500,.006),'tile':(.8,.13,500,9500,.004),'plate':(1.5,.24,320,9000,.010),'hall':(2.6,.42,130,5600,.024),'well':(3.4,.55,90,2600,.035),'tin':(.14,.024,600,4600,.001)}[k]; o=[]
    for c in (0,1):
        t=T(L); n=nz(L,200+c+len(k)*3); x=bp(n*np.exp(-t/tau),lo,hi); p=int(pre*SR); x=np.concatenate([np.zeros(p),x])[:len(t)]; q=np.max(np.abs(x))
        for i,(u,g) in enumerate(((.007,.8),(.013,.55),(.023,.45),(.037,.35),(.053,.25))): x[int((u+c*.0037+i*.0005*c)*SR)]+=g*q
        o.append(x/np.sqrt(np.sum(x**2)))
    return np.stack(o)
class Tape:
    def __init__(s, dur): s.n=int(dur*SR); s.d=np.zeros((2,s.n)); s.s={}
    def add(s, x, t, g=1., pan=0., send=None, sg=.25):
        i=int(round(t*SR)); x=np.atleast_2d(x)
        if i<0: x=x[:,-i:]; i=0
        m=min(x.shape[1],s.n-i)
        if m<=0: return
        a=(np.clip(pan,-1,1)+1)*np.pi/4; L,Q=(x[0],x[0]) if x.shape[0]==1 else (x[0],x[1]); gl,gr=np.cos(a)*1.414*g,np.sin(a)*1.414*g; s.d[0,i:i+m]+=L[:m]*gl; s.d[1,i:i+m]+=Q[:m]*gr
        if send: b=s.s.setdefault(send,np.zeros((2,s.n))); b[0,i:i+m]+=L[:m]*gl*sg; b[1,i:i+m]+=Q[:m]*gr*sg
    def out(s):
        y=s.d.copy()
        for k,b in s.s.items():
            ir=room(k)
            for c in (0,1): y[c]+=fftconvolve(b[c],ir[c])[:s.n]
        return y
