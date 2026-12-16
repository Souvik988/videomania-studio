"""grc03 sound library 3/4 - THE FOLEY. Every object on screen gets its own body: ink, paper, felt, wool, clay, toy plastic, iron, notes,
   glass, pixels. Nothing recorded, nothing borrowed: friction is shaped noise, weight is a falling sine, material is a set of modes."""
import numpy as np
from synth import *
from score import SC, DUR, PL
FX=Bus(DUR+4); LOG=[]
# ---------------------------------------------------------------- generators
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
# ---------------------------------------------------------------- cue sheet
class S1:
    def __init__(s,id): s.id=id; s.a,s.b=SC[id]
    def __call__(s,x,t,g=.5,pan=0,send=None,sg=.25): FX.add(x,s.a+t,g,pan,send,sg); LOG.append((round(s.a+t,3),s.id,round(g,2)))
def cues():
    c=S1('s01'); c(slam(.7,55),0,.95,0,'plate'); c(coin(3600,.7),.07,.4,.3,'plate',.5); c(rev(whoosh(.42,300,7000,.3)),.06,.6); c(thud(80,.3),.52,.9); c(splat(),.52,.35); c(whoosh(.16,800,8000,.8),.78,.5); c(slam(.5,62),.92,.8,0,'plate')
    for i in range(14): c(pop(300+i*38),.94+i*.035,.34,-.8+i*.12); c(whoosh(.18,500,5000,.4,1,i),.95+i*.035,.16,-.8+i*.12)
    for i,t in enumerate((1.68,2.12,2.42)): c(thud(95-i*9,.28),t,.9); c(flutter(.2,12,i),t,.3)
    c(zap(.22,3000,200),3.18,.3); c(whoosh(.34,400,5200,.5),3.3,.55,.2); c(ratchet(7,.16,1800),3.5,.4); c(pop(240,.14),3.80,.8,0,'cave',.7); c(thud(120,.12),3.97,.35,.5,'cave'); c(flutter(.45,9,4),3.86,.14,.3,'cave'); c(slam(.4,90),4.03,.6)
    c=S1('s02'); c(splat(),-.1,.5); c(buzz(.26),.2,.28,-.3); c(keys(11,.34,1),.43,.3); c(whoosh(.5,120,1800,.7),1.2,.55); c(thud(60,.4),1.47,.8,0,'cave'); c(norm(np.sin(phase(180+420*T(.5)/.5)))*env(.5,.3,.1),1.98,.2,0,'cave',.6); c(whoosh(.6,200,3400,.5),2.36,.5,-.6); c(whoosh(.6,200,3400,.5,1,3),2.78,.4,.6); c(paper(.4,1),2.5,.5); c(flutter(.35,22,2),2.56,.5)
    for i in range(5): c(beep(1250,.04),3.53+i*.11,.16,(-1)**i*.7)
    c(beep(620,.16),4.08,.2); c(whoosh(.2,700,5000,.8),4.0,.4); c(paper(.12,3),4.19,.7); c(steel(1300,.5,2),4.19,.18,.2,'room')
    c=S1('s03'); 
    for i in range(16): c(chipnoise(.03,5200,.012),-.12+i*.016,.2,-.8+i*.1)
    c(rail(3.0),.1,.12); 
    for t in (.72,1.54,2.44): c(whoosh(.12,600,4200,.9),t-.13,.4); c(sat(chipnoise(.16,1800,.07)+kick(.16,220,50)*1.4,2),t,.8); c(steel(700,.25,1),t,.16)
    c(np.round(spray(.42)*5)/5,1.56,.25,-.4); c(np.round(spray(.42)*5)/5,1.6,.22,.4); c(ratchet(10,.2,1300),2.3,.4); c(boing(120,.4),3.16,.35); c(thud(100),3.3,.8); c(sat(slam(.3,110),3),3.48,.6); c(np.round(whoosh(.4,200,6000,.9)*6)/6,3.58,.6)
    c=S1('s04'); 
    for i in range(9): c(modal(700+i*60,.08,((1,1,.02),(2.4,.5,.01)),i,.5),-.16+i*.032,.35,-.8+i*.2)
    c(whoosh(.22,1200,400,.9),-.02,.4); c(slam(.4,80),.2,.8); c(boing(190,.4),.3,.3,.2); c(pop(500),.45,.5,-.3); c(whoosh(.2,400,5000,.6),.62,.5,.4); c(whoosh(.3,600,6000,.5,1,2),1.28,.6,-.4); c(pop(360),1.58,.6,.4); c(whoosh(.16,1800,300,.9),2.06,.5); c(boom(62,.5),2.21,.9); c(boing(110,.45),2.23,.25); c(whoosh(.2,400,4000,.5),2.5,.35)
    for i in range(34): c(pop(330+((i*47)%300)),3.14+.02*i,.22,(-1)**i*.1*(i%9))
    c(whoosh(.9,200,2600,.5),3.1,.4); c(stone(.8),4.12,.75); c(boom(46,.8),4.12,.9)
    for i in range(30): c(click(1500+((i*71)%1400),.03),4.85+.022*i,.3,-.9+i*.06); c(paper(.05,i%6),4.86+.022*i,.22,-.9+i*.06)
    c=S1('s05'); 
    for i,t in enumerate((.13,.42,.80)): c(whoosh(.14,700,7000,.9,1,i),t-.13,.5,(-.6,.6,0)[i]); c(slam(.35,75),t,.75,(-.4,.4,0)[i]); 
    c(glassbreak(.6),1.0,.6); c(rev(boom(50,.5,1.5)),1.12,.6); c(slam(1.0,42),1.67,1.1,0,'hall',.3); c(rip(.28),1.69,.6); 
    for i,t in enumerate((1.80,1.89,1.98)): c(whip(),t-.17,.4,(-.5,.6,-.3)[i]); c(stone(.3),t,.25)
    c=S1('s06'); c(shutter(),-.06,.8); c(hp(noise(.3,5),3000)*dec(.3,.1),-.04,.2); c(slam(.35,90,.5),.18,.8,0,'room'); 
    for i,t in enumerate((.80,.94,1.08,1.22)): c(paper(.14,i),t-.06,.5,-.6+i*.4); c(thud(130+i*12,.12),t+.04,.7,-.6+i*.4); c(click(3000,.02),t+.05,.5,-.6+i*.4)
    for i in range(4): c(whip(),1.55+i*.13,.35,-.6+i*.4)
    c(whoosh(.6,200,2800,.5),1.66,.45); c(paper(.5,6),2.12,.6); c(thud(90),2.17,.6); c(whoosh(.35,300,1400,.6),2.78,.3); c(glass(1900,.5),2.95,.1,.2); c(scratch(.16,2,2600),3.70,.6,-.3); c(scratch(.2,3,2400),3.86,.6,.3); c(slam(.6,64),4.37,1.0,0,'room'); c(steel(900,.7,3),4.38,.12,.3,'plate')
    c=S1('s07'); c(zap(.4,200,1400),-.1,.25); c(rail(3.6),.05,.22)
    for t in (.72,1.77,3.0): c(zap(.22,900,3000),t-.14,.2); c(thud(70,.2),t,.7); c(beep(2200,.05),t+.14,.22,.2); c(beep(2950,.09),t+.22,.22,.2)
    for t in (1.1,2.3): c(whoosh(.4,200,3000,.5),t,.4)
    for i in range(6): c(click(2000+200*i,.03),2.62+i*.06,.3)
    c(slam(.4,80,.4),3.77,.7); c(whoosh(.5,150,2200,.5),3.9,.5); c(ratchet(9,.2,900),4.86,.5); c(slam(.5,52,.7),5.13,1.0,0,'cave',.4); c(whoosh(.8,3000,140,.15),5.16,.6,0,'cave',.4)
    for i in range(7): c(thud(170-i*12,.14),5.5+i*.055,.35,-.7+i*.23,'cave',.6)
    c=S1('s08'); 
    for i in range(5): c(scratch(.12,i,1400),-.14+i*.05,.45,(-1)**i*.5)
    c(slam(.4,78),.22,.85,0,'room'); c(coins(5,.15,4),.26,.14); c(whoosh(.2,500,4000,.5),.86,.4)
    for i,t in enumerate((1.02,1.2,1.34)): c(pop(340+i*90),t,.55,(0,-.6,.6)[i]); c(boing(200+i*40,.25),t,.12)
    c(norm(bp(noise(.5,99),500,2400))*env(.5,.05,.2),1.94,.4,-.5); c(glass(1300,.3),2.4,.16,-.3); 
    for i in range(4): c(whoosh(.1,900,5000,.6,1,i),2.66+i*.12,.3,-.3)
    c(click(1600,.05),3.16,.6,.4); c(coin(2600,.7),3.29,.4,.4,'room'); c(pop(260,.16),3.59,.8,.4); c(whoosh(.25,2400,200,.2),3.6,.4,.4); c(thud(140,.2),3.82,.7,.3)
    c=S1('s09'); c(paper(.35,2),-.16,.8); c(whoosh(.3,400,2400,.5),-.16,.3)
    for i in range(24): c(scratch(.06+.03*(i%3),i%8,3600+(i%4)*500),.12+i*.085,.26,-.3+(i%5)*.15)
    for i in range(6): c(scratch(.07,i,1500),1.05+i*.07,.34,.2)
    c(whoosh(.35,250,3000,.7),1.86,.5); c(boing(260,.35),2.2,.3); c(pop(420),2.54,.5); c(pop(520),2.66,.4); c(boing(90,.7),3.32,.5); c(whoosh(.26,400,6000,.7),3.32,.6,.5); c(rip(.16),3.52,.7,.8); c(scratch(.14,1,2600),3.9,.6,-.2); c(scratch(.14,2,2600),4.04,.6,.2)
    c=S1('s10'); c(whoosh(.5,250,2400,.5),-.16,.5); c(lp(noise(2.3,7),260)*.4,0,.35); c(whoosh(.35,300,5200,.6),.1,.45,.4); c(click(2400,.04),.75,.7); c(glass(1568,.8),.80,.3,-.2,'plate'); c(glass(2093,.9),.90,.3,.2,'plate'); c(flutter(.4,18,5),.86,.3); c(whoosh(.45,200,6500,.5),1.3,.7,-.4); c(steel(1500,.5,1),1.86,.14,.2,'cave'); c(buzz(.3),2.1,.4); c(slam(.5,70,.2),2.25,.7,0,'cave',.5); c(glass(700,.6),2.42,.2,0,'cave',.6)
    c=S1('s11'); c(zap(.18,60,3800),-.06,.3); c(whoosh(.3,400,5000,.4),.12,.4); c(coin(1400,.6),.22,.22); c(paper(.2,4),.92,.5); c(rip(.24,2),.98,.75); 
    for i in range(5): c(woodblk(500+i*40,.05),1.30+i*.045,.3,(-1)**i*.2)
    c(pop(200,.15),1.58,.9); c(flutter(.5,26,6),1.62,.4); 
    for j in range(5): c(glock(2093*2**([0,4,7,12,16][j]/12),.6),1.62+j*.04,.16,-.4+j*.2,'plate')
    c(whoosh(.2,1800,200,.9),2.54,.4); c(thud(110),2.74,.7); c(ratchet(12,.3,1500),2.80,.34); c(click(2600,.03),3.16,.5); c(norm(bp(noise(.3,44),900,3200))*env(.3,.02,.05),3.66,.3); c(ratchet(8,.24,1900),3.66,.4); c(coin(2500,.5),3.94,.35); c(whoosh(.24,500,5000,.5),4.08,.4); c(rip(.18,3),4.45,.8,.3); c(whoosh(.2,900,200,.2),4.5,.3,.5)
    c=S1('s12'); c(slam(.3,85,.5),0,.6); c(whoosh(.6,160,1800,.5),.02,.6,0,'cave'); c(keys(16,.4,5),.42,.34); c(chain(.26,16,0),.78,.6,0,'cave',.3); c(slam(.3,90,.5),.97,.6,.3); c(chain(.26,16,3),1.02,.6,0,'cave',.3); c(slam(.3,90,.5),1.21,.6,-.3); c(whoosh(.18,2500,300,.9),1.34,.5); c(lockshut(),1.52,1.,0,'cave',.4)
    c(ring(.36),1.9,.16,-.4,'room'); c(ring(.2),2.36,.12,-.4,'cave',.5); c(zap(.16,3000,400),2.5,.35); c(slam(.7,46),2.53,.95,0,'hall'); c(np.round(buzz(.16)*4)/4,2.55,.4)
    c=S1('s13'); c(splat(),-.1,.6); c(buzz(.08),.05,.3); 
    for i in range(12): c(paper(.05,i%6),.06+i*.085,.32,-.2+.1*(i%5))
    c(whoosh(.18,2200,300,.9),.54,.4); c(thud(120,.2),.72,.8); c(paper(.1,2),.72,.5)
    for i in range(7): c(whoosh(.12-.008*i,500+i*120,4500+i*500,.5,1,i),1.57+i*.055,.4,(-1)**i*.6)
    c(slam(.8,48),1.95,1.1,0,'plate'); c(coins(26,.7,3),1.97,.5); c(glock(4186,1.),2.44,.3,.3,'plate',.6)
    c=S1('s14'); c(rip(.35,4),-.18,.5); c(whoosh(.5,250,3000,.5),.05,.4); c(squish(.14),.88,.45); c(norm(rip(.4,1))*env(.4,.1,.05),1.2,.55,-.3); c(whoosh(.3,600,6000,.4),1.58,.5,.5); c(rip(.12,6),1.7,.4,.5); c(rip(.36,7),1.98,1.0); c(whoosh(.36,300,6500,.6),2.04,.7,-.5); c(gearloop(.68),2.06,.55); c(slam(.4,66,.4),2.06,.6)
    c=S1('s15'); 
    for i in range(10): c(scratch(.2,i%8,3000),-.1+i*.055,.22,-.8+i*.17)
    c(thud(105,.2),.5,.6); c(ratchet(26,.5,2600),.02,.16); c(modal(523,.5,((1,1,.12),(2.76,.4,.05)),2,.3),.5,.2,0,'plate'); c(riser(.36,160,900),.56,.2)
    for i in range(22): c(modal(420+i*36,.12,((1,1,.03),(2.7,.4,.015)),i%6,.4),.86+i*.034,.24,(-1)**i*.04*i)
    c(whoosh(.9,120,1900,.6),.8,.45); c(whoosh(.5,300,3600,.6),1.66,.5)
    for i in range(3): c(zap(.34,300,1500+400*i),1.76+i*.1,.26,(-.6,.6,0)[i]); c(slam(.5,60-i*5),2.88+i*.14,.85,(-.5,.5,0)[i],'room'); c(coin(2200+300*i,.6),2.90+i*.14,.3,(-.5,.5,0)[i])
    c(whoosh(.55,2500,200,.5),3.5,.5); c(whoosh(.2,900,300,.8),3.76,.4); c(slam(.3,95,.5),3.92,.7); 
    for i in range(3): c(thud(150+i*30,.12),3.94+i*.13,.6,.2); c(click(2000+i*300,.03),3.95+i*.13,.5)
    c(riser(.5,200,2600),4.36,.4); c(boom(40,1.1),4.79,1.1,0,'hall'); c(whoosh(.7,300,9000,.25),4.78,.7)
    for i in range(26): c(pop(300+(i*53)%420),4.84+i*.019,.22,-.9+.07*i)
    for i in range(5): c(thud(150-i*8,.18),5.53+i*.035,.65,-.5+i*.25)
    for i in range(4): c(slam(.3,72-i*5),5.84+i*.035,.6,-.5+i*.3)
    c(flutter(.4,22,8),5.9,.4)
    c=S1('s16'); 
    for i in range(8): c(squish(.12,i%4),-.16+i*.045,.5,-.7+i*.2)
    for i in range(9): c(squish(.07,i%4),.36+i*.028,.34,-.6+i*.15); c(thud(220+i*10,.06),.4+i*.028,.3,-.6+i*.15)
    c(beep(2100,.1),1.13,.45,.4); c(beep(2100,.06),1.27,.3,.4); c(squish(.2,1),1.10,.6); c(thud(90),1.16,.6); c(squish(.16,2),1.42,.6); c(pop(480),1.56,.5)
    for i in range(8): c(pop(260+i*55,.06),1.84+i*.026,.4,-.4+i*.1)
    for i in range(4): c(thud(130-i*8,.14),1.94+i*.04,.65,-.4+i*.25)
    for i in range(5): c(thud(115-i*8,.16),2.24+i*.04,.75,-.5+i*.25)
    c=S1('s17'); c(slam(.4,66),.02,.6); c(keys(5,.3,2),.42,.3); c(click(2400,.03),.64,.4)
    for i,t in enumerate((.18,.83,1.59,2.47,3.05)): c(whoosh(.16,600,7000,.85,1,i),t-.17,.5,(-1)**i*.5); c(slam(.35,70+4*i),t,.7); 
    c(splat(),.2,.2); c(coin(2093,.3),.86,.3); c(coin(2637,.4),.96,.3); c(click(2000,.04),1.33,.5); c(np.concatenate([saw(95+22*np.sin(TAU*1.2*T(.8)),.8,18)])*env(.8,.1,.2),1.6,.14,-.5); c(whoosh(.5,200,2400,.5),1.7,.35,.5); c(click(1400,.05),2.41,.5); c(squish(.1),2.44,.1); c(buzz(.1),3.0,.3); c(ratchet(24,.6,2400),3.2,.2)
    for i in range(5): c(whoosh(.24,400,5200,.7,1,i+9),4.02+i*.055,.4,-.8+i*.4); c(thud(120-i*9,.16),4.24+i*.055,.65,-.8+i*.4)
    c(slam(.7,50),5.0,1.,0,'plate'); c(coins(8,.3,8),5.02,.2)
    c=S1('s18'); c(norm(bp(noise(.4,66),600,7000))*env(.4,.1,.2),-.2,.4)
    for i in range(int(2.49*16)): c(click(900,.02),i/16,.14,.1)
    c(click(700,.06),.84,.4); c(thud(120,.1),.86,.3)
    for i in range(22): c(lp(thud(140-i*2,.12),1100),1.36+i*.035,.5,.2+.2*(i%3)); 
    c(lp(flutter(.6,30,3),2400),1.4,.3); c(lp(boing(120,.3),1500),2.0,.3,.4); c(lp(thud(70,.3),900),2.16,.7,.4); c(rev(zap(.3,1400,60)),2.47,.2); c(norm(bp(noise(.5,67),400,5200)*(np.random.default_rng(2).random(int(.5*SR)//300+1).repeat(300)[:int(.5*SR)]))*env(.5,.2,.1),2.5,.4)
    c=S1('s19'); c(click(1200,.08),.38,.8,0,'cave',.8); c(buzz(.07),.40,.3); c(flutter(.3,8,2),.5,.1); c(suck(.58),.99,.6); c(riser(.56,60,1500),1.0,.34)
    c(stone(1.3),1.6,1.0,0,'hall',.3); c(boom(34,1.4,3),1.6,1.25); c(slam(.9,50,.8),1.6,1.0,0,'hall',.3); c(glassbreak(.8),1.62,.4); c(flutter(1.8,110,7),1.66,.6); 
    for i,t in enumerate((1.83,1.89,1.98,2.07)): c(slam(.4,74-5*i,.6),t,.75,-.2+i*.25,'hall',.2)
    c(slam(.7,46,.7),2.18,.95,-.4,'hall',.3)
    for i in range(14): c(whoosh(.14,900,6000,.5,1,i%6),2.4+i*.045,.14,np.sin(i*.7)*.9)
    c(whoosh(.2,300,4000,.8),2.96,.45); c(slam(.35,84),3.16,.6); c(coin(2637,.9),3.44,.35,.2,'hall'); c(coin(3136,.9),3.52,.3,-.2,'hall')
    c=S1('s20'); 
    for i in range(16): c(chipnoise(.03,5200,.012),-.12+i*.016,.2,.8-i*.1)
    for i in range(34): c(chipnoise(.02,1800+(i%3)*500,.008),.3+i*.06,.13,(-1)**i*.5)
    c(chip(1318,.05,.5),.72,.2); c(chip(1760,.2,.5),.78,.24); c(sat(chipnoise(.2,1500,.1)+kick(.2,200,50),2),1.30,.6); c(sat(chipnoise(.4,1100,.15)*1.2+boom(48,.4),3),2.35,1.0); c(steel(420,.5,2),2.35,.3); 
    for i in range(5): c(chipnoise(.05,900,.03),2.24+i*.02,.3)
    c(sat(boing(130,.3),3),2.48,.35); c(chipnoise(.1,1600,.04),2.86,.5)
    c=S1('s21'); c(rip(.4,9),-.16,.9); c(whoosh(.5,5000,300,.3),.06,.7)
    for i,t in enumerate((.46,.78,.99,1.21,1.48)): c(pop(280+i*60,.12),t-.02,.6,(-.5,.5)[i%2]); c(slam(.18,120),t+.03,.4,(-.5,.5)[i%2])
    c(whoosh(.3,600,5000,.5),1.12,.4); c(coins(10,1.4,5),.5,.16)
    c=S1('s22'); c(whoosh(.2,2400,200,.9),.02,.5); c(slam(.8,44),.21,1.,0,'hall',.3); c(stone(.5),.22,.35); c(whoosh(.24,300,5000,.6),1.16,.5,.5); c(slam(.3,80),1.37,.6)
    for i in range(9): c(shutter(),1.29+i*.099,.4,-.6+i*.15)
    c(whoosh(.2,500,6500,.4),2.16,.6)
    for i in range(9): c(click(1700+i*130,.04),2.42+i*.034,.6,-.6+i*.15); c(thud(230-i*10,.06),2.43+i*.034,.4)
    c(lockshut(),2.72,.5); c(glock(2093,.8),2.76,.2,0,'plate')
    for i,t in enumerate((3.14,3.31,3.45,3.75)): c(paper(.08,i),t-.05,.5,.2); c(thud(170,.1),t+.02,.75,.2); c(snare(.07,500,.2),t+.02,.3)
    c(whoosh(.2,500,8000,.7),3.72,.6); c(slam(.7,48),3.87,1.,0,'hall',.3)
    c=S1('s23'); c(zap(.3,200,2600),-.14,.35); c(whoosh(.42,200,4600,.6),.02,.55); c(click(2200,.04),.68,.8); c(glass(1568,.5),.72,.25,-.3); c(glass(2349,.7),.79,.25,.3)
    for i in range(16): c(pop(400+(i*61)%500,.07),.74+i*.03,.24,-.8+i*.1)
    c(whoosh(.3,400,5200,.5),1.12,.5)
    for i in range(4): c(typekey(i),1.74+i*.085,.7)
    c(click(2000,.04),2.2,.5); c(whoosh(.16,900,5200,.5),2.2,.4)
    for i in range(4): c(slam(.4,78-i*7,(0,0,0,.7)[i]),2.23+i*.06,.75,-.6+i*.4,'plate')
    c(suck(.3),2.80,.6); c(stone(.6),3.1,.5); c(boom(36,1.2,3),3.1,1.1,0,'hall'); c(steel(440,1.2,4),3.1,.2,0,'hall'); c(whoosh(.6,9000,400,.2),3.1,.5); c(flutter(.6,30,4),3.14,.3)
    c(pop(380,.1),3.28,.6); c(thud(140),3.34,.4); c(pop(520,.1),3.52,.6); c(glock(2793,.8),3.56,.2,.3,'plate')
    for i in range(5): c(whoosh(.5,300,1800,.5,1,i),3.5+i*.36,.12,np.sin(i*1.8)*.8)
if __name__=='__main__':
    cues(); y=FX.out()[:,:int(DUR*SR)]; np.save('sfx.npy',y.astype(np.float32)); print(len(LOG),'cues  peak',np.max(np.abs(y)))
