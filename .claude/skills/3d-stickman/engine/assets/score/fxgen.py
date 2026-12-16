"""generators: reused foley bodies"""
import numpy as np
from synth import *
def whoosh(d=.35, lo=300, hi=4200, peak=.6, air=1., seed=0):
    n=int(d*SR); t=np.arange(n)/SR; u=t/d; x=noise(d+.01,50+seed)[:n]; c=np.where(u<peak,(u/peak)**1.6,((1-u)/(1-peak))**1.1); fc=lo*(hi/lo)**c; y=np.zeros(n); z1=z2=0.; B=128; zi=np.zeros(4)
    for s in range(0,n,B):
        f=fc[s]; b,a=butter(2,[max(40,f*.6)/(SR/2),min(.95,f*1.7/(SR/2))],'band'); y[s:s+B],zi=lfilter(b,a,x[s:s+B],zi=zi)
    L=y*c; return norm(np.stack([L*np.sqrt(1-u*.8),L*np.sqrt(.2+u*.8)]))*air
def boom(f=48,d=.9,k=2.2): t=T(d); return sat(np.sin(phase(f*(1+2.4*np.exp(-t/.03))))*np.exp(-t/(d*.33))+bp(noise(d,60),60,900)*np.exp(-t/.03)*.5,k)*env(d,.0005,.08)
def thud(f=85,d=.22): t=T(d); return sat(np.sin(phase(f*(1+.9*np.exp(-t/.015))))*np.exp(-t/.06)+lp(noise(d,61),1400)*np.exp(-t/.014)*.8,1.6)
def slam(d=.6,f=60,met=.0): y=boom(f,d); c=bp(noise(d,62),700,6500)*dec(d,.03); y=y+c*.9; return norm(y+(steel(330,d,2)*met if met else 0))
def click(f=2600,d=.03): return modal(f,d,((1,1,.004),(2.3,.6,.002)),63,.8)
def pop(f=420,d=.09): t=T(d); return np.sin(phase(f*(.45+1.5*np.clip(t/.05,0,1)**2)))*dec(d,.03)*env(d,.001,.01)
def paper(d=.3,seed=0,rate=60): 
    r=np.random.default_rng(70+seed); n=int(d*SR); x=bp(noise(d,71+seed),1200,9500); e=np.zeros(n)
    for p in r.integers(0,n,int(rate*d*4)): m=min(n-p,int(.006*SR)); e[p:p+m]+=r.uniform(.2,1)*np.exp(-np.arange(m)/(.0015*SR))
    return norm(x*e)*env(d,.004,.05)
def rip(d=.4,seed=0): x=paper(d,seed,320); t=T(d); return norm(x*(.4+.6*t/d)+bp(noise(d,75),2000,11000)*(.2+.5*(t/d)**2)*(.6+.4*np.sign(np.sin(TAU*(70+60*t/d)*t))))*env(d,.01,.03)
def scratch(d=.12,seed=0,f=4200): x=bp(noise(d,80+seed),f*.5,f*1.8); return norm(x*np.sin(np.pi*T(d)/d)**.7*(1+.5*np.sin(TAU*140*T(d))))
def coin(f=2350,d=.6,seed=0): return modal(f,d,((1,1,.16),(1.51,.8,.2),(2.43,.7,.11),(3.37,.5,.07),(4.6,.3,.04)),seed,.6)
def coins(n=12,d=.8,seed=1): r=np.random.default_rng(seed); b=Bus(d+.6); [b.add(coin(r.uniform(1900,3600),.35,i),r.uniform(0,d)**1.2,r.uniform(.2,.7),r.uniform(-.8,.8)) for i in range(n)]; return b.d
def typekey(seed=0): r=np.random.default_rng(seed); y=np.zeros(int(.07*SR)); a=click(1500+r.uniform(-300,300),.05); b=thud(190,.06); y[:len(a)]+=a*.8; y[200:200+len(b)]+=b[:len(y)-200][:len(b)]*.5; return y
def keys(n,d,seed=0): b=Bus(d+.15); r=np.random.default_rng(seed); [b.add(typekey(seed+i),i*d/n+r.uniform(0,.012),r.uniform(.5,1),r.uniform(-.2,.2)) for i in range(n)]; return b.d
def zap(d=.3,f0=2400,f1=90): t=T(d); f=f1+(f0-f1)*np.exp(-t/(d*.2)); return norm(sat(saw(f,d,20)+noise(d,90)*.2*np.exp(-t/.04),2))*env(d,.001,.05)
def riser(d=.8,f0=110,f1=1800): t=T(d); u=t/d; f=f0*(f1/f0)**(u**1.4); x=saw(f,d,16,-9)+saw(f,d,16,8)+noise(d,91)*.6*u; return norm(hp(x,200)*u**2)*env(d,.01,.008)
def suck(d=.5): return boom(55,d,1.5)[::-1]*.6+norm(whoosh(d,200,6000,.95)[0])[:int(d*SR)]*.8
def chain(d=.32,n=16,seed=0): r=np.random.default_rng(seed+5); b=Bus(d+.4); [b.add(steel(r.uniform(900,2600),.16,i),i*d/n,r.uniform(.3,.8),-.6+1.2*i/n) for i in range(n)]; return b.d
def lockshut(): b=Bus(.9); b.add(slam(.5,75,.5),0,.8); b.add(steel(520,.7,1),.0,.5); b.add(click(1800,.03),.065,1); b.add(click(2400,.03),.085,.9); return b.d
def beep(f=1800,d=.09): return np.sin(TAU*f*T(d))*env(d,.002,.004)*.8+.2*square(f,d)*env(d,.002,.004)
def ring(d=.5): t=T(d); return (np.sin(TAU*440*t)+np.sin(TAU*480*t))*.5*(.5+.5*np.sign(np.sin(TAU*20*t)))*env(d,.01,.02)
def buzz(d=.3): t=T(d); return norm(bp(square(100,d)+noise(d,92)*.2,90,2600))*(np.random.default_rng(3).random(int(d*SR)//400+1).repeat(400)[:int(d*SR)]>.35)*env(d,.001,.02)
def splat(d=.4): t=T(d); return norm(lp(noise(d,93),900+3000*0+1600)*np.exp(-t/.05)+np.sin(phase(260*np.exp(-t/.08)+70))*np.exp(-t/.09)*.8+sum(np.roll(pop(300+60*k,.4),int(.03*k*SR))*0 for k in range(1)))
def spray(d=.45): return norm(bp(noise(d,94),3500,13000))*env(d,.02,.08)
def ratchet(n=12,d=.3,f=1500): b=Bus(d+.1); [b.add(click(f+i*25,.025),i*d/n,.7) for i in range(n)]; return b.d
def gearloop(d): b=Bus(d+.1); [b.add(modal(3100+(i%4)*260,.04,((1,1,.006),(1.9,.5,.004)),i%5,.6),i*.045,.35+.3*(i%4==0),(-1)**i*.5) for i in range(int(d/.045))]; return b.d
def shutter(): b=Bus(.2); b.add(click(3200,.02),0,1); b.add(scratch(.04,1,6000),.012,.5); b.add(click(2200,.03),.07,.9); return b.d
def flutter(d=1.,n=40,seed=0): r=np.random.default_rng(seed+9); b=Bus(d+.2); [b.add(bp(noise(.03,i),700,5200)*dec(.03,.008),r.uniform(0,d),r.uniform(.2,.7),r.uniform(-.9,.9)) for i in range(n)]; return b.d
def glassbreak(d=.9): r=np.random.default_rng(6); b=Bus(d+.4); b.add(hp(noise(.2,95),2500)*dec(.2,.04),0,.9); [b.add(glass(r.uniform(1800,6800),.3),r.uniform(0,.35)**1.3,r.uniform(.1,.35),r.uniform(-.9,.9)) for _ in range(34)]; return b.d
def stone(d=1.1): r=np.random.default_rng(8); b=Bus(d+.3); b.add(boom(38,d,3),0,1); [b.add(thud(r.uniform(110,420),.12),r.uniform(.02,d*.7)**1.2,r.uniform(.2,.6),r.uniform(-.9,.9)) for _ in range(26)]; b.add(bp(noise(d,96),150,2400)*dec(d,.2),0,.5); return b.d
def rail(d=.5): return norm(bp(noise(d,97),250,1500)*(1+.6*np.sin(TAU*38*T(d))))*env(d,.04,.08)
def boing(f=150,d=.5): t=T(d); return norm(saw(f*(1+.5*np.exp(-t/.1)*np.sin(TAU*13*t)),d,14))*np.exp(-t/.16)
def squish(d=.16,seed=0): t=T(d); return norm(bp(noise(d,98+seed),260,1700)*np.sin(np.pi*t/d)*(1+.8*np.sin(TAU*64*t))+np.sin(phase(190+170*t/d))*.4*np.sin(np.pi*t/d))
def whip(): b=Bus(.4); b.add(whoosh(.2,900,9000,.85),0,.7); b.add(snare(.08,700,.1),.17,.9); return b.d
def rev(x): return np.atleast_2d(x)[:,::-1]
def tada(): return None
