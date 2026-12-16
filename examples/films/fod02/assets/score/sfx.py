"""PARCHI sound library 3/4 - THE FOLEY. The hero of the film is a sheet of paper, so paper has its own physics here: it flaps, dents, rips,
   is stabbed, burns, and once, stops. Everything else on screen gets a body too. All of it is computed: friction is shaped noise, weight
   is a falling sine, a material is a handful of modes, a crowd of small things is a random number generator with manners."""
import numpy as np
from band import *
from score import SC, DUR
FX=Tape(DUR+4); LOG=[]
def rs(k): return np.random.default_rng(3000+k)
# ================================================================ AIR
def air(d=.3, a=300, b=4200, peak=.6, w=.55, sd=0, side=0):
    """something passing the ear: band follows speed, pan follows position"""
    n=int(d*SR); u=np.arange(n)/n; c=np.where(u<peak,(u/peak)**1.8,((1-u)/(1-peak))**1.2); x=nz(d+.01,100+sd)[:n]; y=np.zeros(n); z=np.zeros(4); B=144
    for s in range(0,n,B): f=a*(b/a)**c[s]; q,r=butter(2,[max(40,f*(1-w))/(SR/2),min(.96,f*(1+w)/(SR/2))],'band'); y[s:s+B],z=lfilter(q,r,x[s:s+B],zi=z)
    y=norm(y*c); p=u if side>=0 else 1-u; return np.stack([y*np.sqrt(1-p*.75),y*np.sqrt(.25+p*.75)])
def suckin(d=.4): x=air(d,180,6500,.96)*1.; return x*np.linspace(.1,1,x.shape[1])**2
def drone_by(d=1., f=92): t=T(d); g=f*(1+.5*np.exp(-((t-d*.5)/(d*.2))**2)); return norm(sat(blit(g,d,30,.5)+blit(g*1.021,d,30,.5),1.4)*np.exp(-((t-d*.55)/(d*.28))**2))
# ================================================================ WEIGHT
def hit(f=70, d=.35, dirt=.6, k=1.9): t=T(d); return sat(np.sin(ph(f*(1+1.8*np.exp(-t/.02))))*np.exp(-t/(d*.32))+bp(nz(d,120),180,2600)*np.exp(-t/.012)*dirt,k)*ar(d,.0004,.04)
def crash_(d=.9, f=44, sd=0):
    q=rs(sd); y=Tape(d+.5); y.add(hit(f,d,1.,2.6),0,1.); y.add(bp(nz(d,121+sd),250,5200)*ex(d,d*.14),0,.55); [y.add(hit(q.uniform(120,460),.12,1.2),q.uniform(.02,d*.7)**1.2,q.uniform(.12,.45),q.uniform(-.9,.9)) for _ in range(22)]; return y.d
def wood(f=240, d=.2): return norm(modes(f,d,((1,1,.04),(1.71,.7,.025),(2.9,.5,.015),(4.4,.3,.008)),.5,122,900,5000)+hit(f*.4,d,.3)*.5)
def crackw(d=.35): q=rs(7); y=Tape(d+.2); [y.add(wood(q.uniform(260,900),.09),q.uniform(0,d*.6)**1.1,q.uniform(.3,1.),q.uniform(-.6,.6)) for _ in range(13)]; y.add(wood(150,.3),0,1.); return y.d
# ================================================================ PAPER
def crk(d=.25, n=60, lo=900, hi=9000, sd=0, shape=1.):
    """crackle: each grain is one fold of the fibre giving way"""
    q=rs(20+sd); y=np.zeros(int(d*SR)+600); src=bp(nz(d+.05,130+sd),lo,hi)
    for p in (np.sort(q.random(n))**shape*(d*SR-400)).astype(int): m=int(q.uniform(.0008,.005)*SR); y[p:p+m]+=src[p:p+m]*np.exp(-np.arange(m)/(m*.3))*q.uniform(.15,1.)
    return norm(y)
def flap(d=.16, sd=0): t=T(d); return norm(bp(nz(d,140+sd),260,3800)*np.sin(np.pi*t/d)**1.5*(1+.7*np.sin(TAU*32*t))+crk(d,18,1500,8000,sd)[:len(t)]*.4)
def flutter(d=.8, rate=17, sd=0): q=rs(40+sd); y=Tape(d+.2); b=0; [y.add(flap(q.uniform(.05,.09),i%9),i/rate+q.uniform(-.01,.01),q.uniform(.35,.9)*(1-.5*i/(d*rate)),np.sin(i*.9)*.6) for i in range(int(d*rate))]; return y.d
def stabp(big=1.):
    """steel through paper: dent, pop of the fibre, hum of the rod"""
    y=Tape(.8); y.add(hit(95-25*big,.24,.8),0,.9*big); y.add(crk(.07,26,700,7000,3),0,.9); y.add(bp(nz(.03,150),1800,9000)*ex(.03,.005),.002,.9); y.add(modes(1870,.6,((1,1,.22),(2.76,.6,.12),(5.4,.35,.05)),.2,151),.004,.16*big,.1); return y.d
def ripp(d=.3, sd=0): t=T(d); return norm(crk(d,int(420*d),900,11000,60+sd,.85)[:len(t)]*(.5+.5*t/d)+bp(nz(d,160+sd),2200,12000)*(.15+.45*(t/d)**2)*(1+.6*np.sign(np.sin(ph(60+70*t/d)))))*ar(d,.006,.025)
def crumple(d=.45, sd=0): return norm(crk(d,90,500,6500,80+sd)+.6*crk(d,40,300,2000,90+sd))*np.interp(np.arange(int(d*SR)+600)/SR,[0,.01,d-.06,d+600/SR],[0,1,1,0])
def nib(d=.08, f=3300, sd=0): t=T(d); v=np.sin(np.pi*t/d)**.6; return norm(bp(nz(d,170+sd),f*.55,f*1.9)*v*(1+.5*np.sin(TAU*210*t))+.3*lp(nz(d,171+sd),500)*v)
def burnp(d=.7): return norm(bp(nz(d,180),400,3000)*np.sin(np.pi*T(d)/d)*.5+crk(d,120,1500,9000,181)[:int(d*SR)]*.9)
def stampit(): y=Tape(.6); y.add(hit(82,.3,.9),0,1.); y.add(wood(310,.16),.001,.5); y.add(bp(nz(.08,182),300,1500)*ex(.08,.02),.0,.5); y.add(crk(.06,12,900,5000,183),.03,.3); return y.d
# ================================================================ METAL, GLASS, COINS
def tik(f=2700, d=.025): return modes(f,d,((1,1,.0035),(2.2,.6,.002)),.8,190)
def clinkc(f=2500, d=.45, sd=0): q=rs(100+sd); return modes(f*q.uniform(.94,1.07),d,((1,1,.12),(1.46,.8,.15),(2.31,.7,.09),(3.6,.5,.05),(5.1,.3,.03)),.4,191)
def coins(n=14, d=.7, sd=1): q=rs(sd); y=Tape(d+.5); [y.add(clinkc(q.uniform(1900,3700),.3,i),q.random()**1.3*d,q.uniform(.15,.6),q.uniform(-.9,.9)) for i in range(n)]; return y.d
def shards(d=.8, n=40, lo=1700, hi=7000, sd=2): q=rs(sd); y=Tape(d+.4); y.add(hp(nz(.12,192),2600)*ex(.12,.025),0,.8); [y.add(modes(q.uniform(lo,hi),.25,((1,1,.06),(2.3,.6,.03),(4.1,.3,.014)),.4,193),q.random()**1.8*d,q.uniform(.1,.4),q.uniform(-.95,.95)) for _ in range(n)]; return y.d
def plates(d=.9): q=rs(8); y=Tape(d+.5); [y.add(modes(q.uniform(700,1500),.3,((1,1,.05),(1.58,.8,.04),(2.6,.6,.03),(4.3,.4,.015)),.6,194),q.random()**1.2*d,q.uniform(.25,.8),q.uniform(-.8,.8)) for _ in range(13)]; y.add(shards(d,24,1500,6000,9),.04,.5); return y.d
def clang(f=410, d=1.2): return norm(iron(f,d))
def chain(d=.4, n=20, sd=0): q=rs(120+sd); y=Tape(d+.3); [y.add(modes(q.uniform(1100,3200),.12,((1,1,.03),(1.6,.8,.02),(2.9,.5,.012)),.5,195),i*d/n+q.uniform(0,.006),q.uniform(.25,.8),-.5+i/n) for i in range(n)]; return y.d
def rattle(d=.3, rate=34, f=330): y=Tape(d+.1); [y.add(wood(f*(1+.1*(i%3)),.05),i/rate,.5+.4*(i%2),(-1)**i*.3) for i in range(int(d*rate))]; return y.d
def shutdown_(f=90): y=Tape(.6); y.add(hit(f,.3,1.2),0,.9); y.add(modes(260,.4,((1,1,.08),(1.37,.9,.07),(2.2,.8,.05),(3.4,.6,.03),(5.2,.5,.02)),.9,196),0,.8); y.add(rattle(.12,60,420),.02,.35); return y.d
# ================================================================ MACHINES
def servo(d=.3, a=300, b=620): t=T(d); f=a+(b-a)*np.sin(np.pi*t/d/2); return norm(bp(blit(f,d,20,.2),500,5000)+.2*bp(nz(d,200),1500,6000))*ar(d,.01,.02)
def step_(d=.2, rate=150, f=880): t=T(d); g=(np.sin(TAU*rate*t)>0)*1.; return norm(bp(g*blit(f,d,10,.3)+nz(d,201)*.25*g,400,6500))*ar(d,.003,.008)
def printer(d=.25, sd=0): return norm(step_(d,118,740+sd*60)+.5*step_(d,236,1480)+.35*crk(d,50,2000,9000,210+sd)[:int(d*SR)])
def cutter(): y=Tape(.4); y.add(servo(.07,700,1500),0,.4); y.add(hit(120,.12,1.4),.06,.9); y.add(modes(2100,.3,((1,1,.07),(1.7,.8,.05),(3.1,.6,.03)),.7,211),.062,.5); y.add(ripp(.07,4),.05,.8); return y.d
def hydra(d=.7, a=60, b=130): t=T(d); return norm(blit(a+(b-a)*t/d,d,26,.6)*.8+bp(nz(d,212),900,4200)*(.1+.5*t/d))*ar(d,.05,.03)
def psst(d=.35): return norm(hp(nz(d,213),2400))*ex(d,d*.3)*ar(d,.003,.05)
def buzzn(d=.3): t=T(d); g=(rs(5).random(int(d*SR)//700+2).repeat(700)[:len(t)]>.38); return norm(bp(blit(100,d,40,.1)*g,200,5200))*ar(d,.001,.02)
def motor(d=.8, a=60, b=150): t=T(d); f=a+(b-a)*np.sin(np.pi*t/d)**.7; x=blit(f,d,26,.4)*(.6+.4*(np.sin(ph(f*.5))>0)); return norm(sat(bp(x,90,2400),2))*np.sin(np.pi*t/d)**.6
def horn2(f=430, d=.16): return norm(bp(blit(f,d,18,.2)+blit(f*1.26,d,18,.2),350,3600))*ar(d,.004,.02)
# ================================================================ SCREENS
def ting(hi=0):
    """the sound this film is about: a tablet nobody wants. two struck glass notes, too clean"""
    y=Tape(1.2); [y.add(modes(f,.9,((1,1,.24),(2.01,.35,.1),(3.02,.2,.05),(5.4,.1,.02)),.15,220),o,g) for f,o,g in ((1568*(1.06 if hi else 1),0,1.),(2093*(1.06 if hi else 1),.085,.9))]; return y.d
def blip(f=1200, d=.05): return np.sin(TAU*f*T(d))*ar(d,.002,.02)
def ok_(f=880): y=Tape(.6); [y.add(keys_(f*r,.35,.8),i*.06,.7) for i,r in enumerate((1,1.26,1.5))]; return y.d
def pop_(f=520, d=.07): t=T(d); return np.sin(ph(f*(.5+1.4*np.clip(t/.035,0,1)**1.5)))*ex(d,.022)*ar(d,.001,.01)
def key_(sd=0): q=rs(140+sd); y=np.zeros(int(.06*SR)); a=tik(q.uniform(1500,2300),.04); y[:len(a)]+=a; b=hit(q.uniform(170,220),.05,.2); y[160:160+len(b)]+=b[:len(y)-160]*.5; return norm(y)
def shimmer(d=.5, n=26, lo=1800, hi=7200, up=1): q=rs(9); y=Tape(d+.5); [y.add(modes(lo*(hi/lo)**((i/n) if up else 1-i/n)*q.uniform(.96,1.04),.3,((1,1,.09),(2.7,.2,.03)),.05,221),i/n*d,.3,q.uniform(-.9,.9)) for i in range(n)]; return y.d
def zip_(d=.18, a=300, b=3400): t=T(d); return np.sin(ph(a*(b/a)**(t/d)))*np.sin(np.pi*t/d)**.7
def bits(x, n=6): return np.round(np.asarray(x)*n)/n
# ================================================================ WET, SOFT, RUBBER
def squeak(d=.12, a=900, b=2300): t=T(d); return norm(np.sin(ph(a+(b-a)*(t/d)**.5+60*np.sin(TAU*70*t)))+.3*bp(nz(d,230),1500,5000))*np.sin(np.pi*t/d)
def splat(d=.35, sd=0): t=T(d); return norm(lp(nz(d,231+sd),2400)*np.exp(-t/.035)+np.sin(ph(75+280*np.exp(-t/.05)))*np.exp(-t/.07)*.8+bp(nz(d,232+sd),500,3500)*np.exp(-((t-.07)/.03)**2)*.3)
def plop(f=300, d=.2): t=T(d); return np.sin(ph(f*(1+1.6*(t/d)**1.4)))*np.exp(-t/.05)*ar(d,.002,.04)
def spring(f=120, d=.6): t=T(d); return norm(blit(f*(1+.35*np.exp(-t/.14)*np.sin(TAU*15*t)),d,18,.3))*np.exp(-t/.17)*ar(d,.001,.06)
def clayp(d=.12, sd=0): t=T(d); return norm(bp(nz(d,240+sd),220,1500)*np.sin(np.pi*t/d)*(1+np.sin(TAU*48*t))+np.sin(ph(150+120*t/d))*np.sin(np.pi*t/d)*.6)
def sizzle(d=1.): q=rs(11); t=T(d); g=.6+.4*lp(nz(d,250),14)/.02; return norm(hp(nz(d,251),3000)*np.clip(g,.2,1.6)*.5+crk(d,int(170*d),2200,12000,252)[:len(t)])*ar(d,.02,.1)
def whoomp(d=.8): t=T(d); return norm(lp(nz(d,253),240+0)*np.exp(-((t-.12)/.14)**2)*2+bp(nz(d,254),200,2600)*np.exp(-((t-.16)/.13)**2)+np.sin(ph(44+50*np.exp(-t/.1)))*np.exp(-t/.2)*.6)
def snore(d=.8): t=T(d); return norm(bp(blit(64+14*np.sin(np.pi*t/d),d,40,.1)*(.5+.5*(np.sin(TAU*27*t)>0))+nz(d,255)*.3,180,1400))*np.sin(np.pi*t/d)
def beads(d=.5): q=rs(12); y=Tape(d+.2); [y.add(modes(q.uniform(1900,4200),.05,((1,1,.012),(2.1,.5,.007)),.5,256),abs(q.normal(d*.35,d*.18)),q.uniform(.15,.6),q.uniform(-1,1)) for _ in range(70)]; return y.d
def steps(n, rate, g=.5): y=Tape(n/rate+.3); [(y.add(hit(110 if i%2 else 125,.1,1.),i/rate,g*(.6+.4*i/n),(-1)**i*.25),y.add(bp(nz(.05,257+i%4),900,4200)*ex(.05,.01),i/rate+.012,g*.5)) for i in range(n)]; return y.d
def stone(d=1.): return crash_(d,36,3)
# ---------------------------------------------------------------- the cue sheet: local seconds
class At:
    def __init__(s,id): s.id=id; s.a,s.b=SC[id]
    def __call__(s,x,t,g=.5,pan=0.,send=None,sg=.25): FX.add(x,s.a+t,g,pan,send,sg); LOG.append((round(s.a+t,3),s.id,round(g,2)))
def swing(i): return -.6+1.2*((i*.618)%1)
def cues():
    c=At('s01'); c(stabp(1.2),.07,1.,0,'tile',.35); c(crk(.12,30,800,8000,1),0,.4); c(air(.17,600,7500,.9),.34,.5); c(stabp(1.1),.5,.95,.1,'tile',.35); c(flap(.2,2),.52,.5); c(whoomp(.6),.5,.35)
    for i,t in enumerate((.7,.78,.85,.92,.98,1.03,1.08,1.12)): c(stabp(.5),t,.55+.03*i,swing(i),'tile',.3); c(flap(.07,i),t-.03,.3,-swing(i))
    c(suckin(.14),1.1,.5); c(stabp(1.6),1.24,1.2,0,'hall',.3); c(crash_(.6,50),1.24,.7); c(coins(10,.4,3),1.27,.25,.2,'tile'); c(whoomp(.8),1.26,.5); c(air(.4,250,6000,.85),1.64,.6)
    c=At('s02'); c(stabp(1.),0,.5); c(buzzn(.2),.03,.4,-.3,'tin'); c(buzzn(.16),.24,.34,.3,'tin'); c(drone_by(1.1,96),.1,.32); c(air(.5,160,3200,.8),.3,.5); c(beads(.55),.6,.75,0,'tile'); c(hit(60,.5),.72,.8); c(whoomp(1.),.98,1.,0,'dhaba'); c(crk(.6,90,1200,9000,5),1.1,.4,.2); c(air(.3,300,5000,.6),1.45,.45)
    c=At('s03'); c(flap(.16,3),-.08,.6); c(hit(90,.14,.5),.1,.6); c(tik(1600,.03),.1,.5)
    for i in range(15): c(nib(.05+.03*(i%3),2600+(i*337)%1400,i%9),.17+i*.061,.5,-.3+.04*i)
    c(air(.12,900,6000,.5),1.05,.35,.4); c(ripp(.22,1),1.12,.9,.1,'tile'); c(flap(.2,5),1.26,.6)
    c=At('s04'); c(rattle(.14,50,300),-.04,.4,0,'tile'); c(wood(150,.25),0,.6); c(steps(8,7.2,.8),.06,.8,0,'tile',.3); c(flutter(1.,22,1),.05,.35,.3); [c(modes(900+90*i,.1,((1,1,.02),(1.6,.7,.015)),.4),.2+i*.17,.16,-.3) for i in range(5)]
    c(squeak(.16),1.06,.6,-.2,'tile'); c(splat(.25),1.08,.5); c(suckin(.2),.92,.4); c(air(.8,120,900,.5),1.16,.35,0,'well',.5); c(shimmer(.6,12,2400,5200,0),1.2,.1,0,'well',.6)
    c(hit(52,.5,1.2),2.1,1.,0,'dhaba'); c(plates(.6),2.08,.8,0,'tile',.35); c(flutter(.45,26,4),1.95,.6,.3); c(modes(1200,.2,((1,1,.03),(1.8,.7,.02)),.6),2.38,.35,0,'well',.6); c(flutter(.3,24,6),2.42,.4,0,'well',.6); c(plop(260),2.78,.8,0,'well',.8); c(hit(120,.14),2.64,.4,0,'well',.5); c(modes(340,.5,((1,1,.14),(1.6,.8,.1),(2.7,.6,.06)),.6),2.64,.24,0,'well',.6)
    c=At('s05'); [c(wood(500+60*i,.08),-.14+i*.026,.3,swing(i)) for i in range(9)]; c(wood(170,.3),.21,.9,0,'dhaba'); c(hit(85,.25),.21,.7)
    for i in range(8): c(modes(1500+200*(i%3),.12,((1,1,.025),(2.3,.6,.015)),.4),.4+i*.115,.3,(-1)**i*.6); c(wood(330,.07),.4+i*.115,.35,(-1)**i*.5)
    [c(tik(2100+((i%2)*500),.02),1.28+(i/30)**.75*.86,.34,.35) for i in range(30)]; c(air(.9,200,2400,.8),1.28,.4); c(suckin(.2),2.02,.6); c(stone(1.1),2.23,1.3,0,'hall',.25); c(crackw(.4),2.24,.9); c(plates(.5),2.3,.5); c(wood(210,.2),2.52,.4,-.5); c(crash_(.5,58,5),2.58,.9,0,'dhaba')
    [c(wood(300+50*i,.1),2.8+i*.13,.3-.05*i,swing(i)) for i in range(4)]; c(modes(2350,.9,((1,1,.35),(2.3,.4,.2)),.2),3.1,.24,.1,'plate',.5)
    c=At('s06'); [c(bitnoise(.03,5000+i*500,.01),-.1+i*.015,.24,-.8+i*.1) for i in range(16)]; c(pulse(hz(36),.05,.5),.18,.3); c(pulse(hz(43),.08,.5),.23,.3); [c(pulse(hz(31+(i%2)*3),.03,.5),.3+i*.09,.15,-.4) for i in range(8)]
    [(c(pulse(hz(48),.04,.25),.64+i*.12,.28,.4),c(pulse(hz(53),.07,.25),.68+i*.12,.28,.4)) for i in range(3)]; c(bits(hit(80,.3,1.2),5),1.1,.9); [c(pulse(hz(40-i*3),.05,.5),1.12+i*.045,.26) for i in range(6)]
    c=At('s07'); c(servo(.2,900,120),-.12,.3); c(hit(70,.3),.1,.4); c(wood(260,.2),.18,.8,-.1,'well',.4); c(modes(3400,.8,((1,1,.2),(1.5,.6,.14)),.3),.18,.2,-.1,'well',.6); c(crk(.4,18,300,1400,6),.56,.6,-.1,'well',.5); c(squeak(.3,140,210),.58,.34,-.1,'well',.6); c(air(.9,90,700,.6),.8,.4,0,'well',.5)
    c(ting(),1.71,.85,.35,'well',.5); c(air(.5,400,3600,.15),1.72,.4); c(ting(1),2.044,1.1,-.1,'hall',.5); c(hit(40,.7),2.05,.8,0,'well'); [c(modes(1500+i*170,.4,((1,1,.1),(1.7,.6,.07)),.2),2.1+i*.03,.12,swing(i),'well',.5) for i in range(6)]; c(wood(420,.1),2.28,.4,-.4,'well')
    c=At('s08'); c(air(.4,200,1600,.5,sd=3),-.2,.5); c(chain(.3,16,1)*.6,-.15,.4); c(flap(.25,6),.13,.5); [c(wood(700+80*(i%3),.07),.06+i*.12,.3,(-1)**i*.3,'dhaba') for i in range(8)]
    c(string(hz(31),.5,.8,.99,.5,12),.94,.4,-.4); c(string(hz(34),.5,.8,.99,.5,13),.98,.4,.4); c(air(.5,200,2600,.6),.98,.5); c(squeak(.4,170,260),1.2,.2,0,'well',.5); c(string(hz(26),.5,.9,.99,.6,14),1.78,.7,0,'hall'); c(air(.14,500,5000,.8),1.7,.4); c(crackw(.22),1.84,.6,0,'hall',.3)
    c=At('s09'); c(splat(.4,1),-.1,.6); c(air(.35,250,2600,.5),-.06,.4); c(modes(4200,.6,((1,1,.2),(1.5,.5,.1)),.1),.1,.25,.3,'plate',.5); c(air(.2,400,5200,.85),.22,.5); c(hit(100,.16),.36,.5); c(air(.26,300,7000,.6),1.24,.8)
    for i,t in enumerate((1.67,1.9,2.12,2.4)): c(air(.12,500,5000,.9,sd=i),t-.1,.4,-.6); c(hit(88-i*6,.26,1.),t,.9,-.1); c(splat(.18,i+2),t+.01,.3); c(spring(170+i*25,.35),t+.05,.4,.3)
    c(spring(85,.6),2.5,.6); c(air(.24,400,7000,.6),2.54,.6,.5)
    c=At('s10'); c(air(.5,120,900,.75,sd=5),.02,.4); c(string(hz(43),.25,.8,.98,0,15),.76,.34,.2); c(squeak(.2,500,1300),.78,.26,.2)
    for i,t in enumerate((1.22,1.86,2.02)): c(air(.12,600,7500,.9,sd=i),t-.11,.5,(-1)**i*.5); c(hit(84-i*10,.3,1.1),t,1.,0,'dhaba'); c(splat(.16,i),t,.3)
    [c(tik(1500+300*(i%2),.03),2.4+i*.19,.4,(-1)**i*.5) for i in range(3)]; [(c(crash_(.5,60-6*i,6+i),t,1.,(-.5,.5)[i],'dhaba'),c(ting(i),t+.03,.42,(-.6,.6)[i],'tin')) for i,t in enumerate((3.18,3.3))]; c(blip(700,.18),3.7,.1); c(pop_(330,.1),3.62,.3)
    c=At('s11'); c(crash_(.6,52,9),-.02,.8,0,'hall'); c(chain(.2,9,2),.05,.3); c(hydra(.66,70,110),.16,.34); c(modes(1100,.4,((1,1,.1),(2.1,.5,.05)),.3),.3,.2); c(hydra(.62,60,170),.8,.7); c(squeak(.5,500,1900),.92,.4,0,'hall'); [c(modes(2500+400*i,.08,((1,1,.015),),.8),1.02+i*.1,.4,swing(i)) for i in range(4)]
    c(shards(.9,70,1800,8200,4),1.4,1.,0,'hall',.25); c(hit(46,.6,1.),1.4,1.); c(psst(.5),1.56,.45,.4); c(servo(.5,160,90),1.6,.3); c(rattle(.36,26,180),1.66,.45); c(hit(64,.4),2.1,.6); c(air(.18,300,5000,.95),2.36,.6); c(clang(330,1.6),2.55,1.1,0,'hall',.4); c(crash_(.8,38,2),2.55,1.2)
    c(crackw(.3),2.82,.5); [(c(modes(2000+i*310,.3,((1,1,.06),(1.6,.7,.04)),.7),2.84+i*.06,.4,swing(i)),c(zip_(.1,3600-i*200,1200),2.85+i*.06,.15,swing(i))) for i in range(8)]; c(psst(.6),2.84,.8,-.4); c(psst(.5),2.95,.7,.5); c(buzzn(.3),2.9,.4)
    c=At('s12'); [c(blip(1300+i*120,.02),-.14+i*.02,.14,swing(i)) for i in range(9)]; c(wood(330,.2),.34,.7,0,'dhaba'); c(hit(100,.16),.34,.5); [c(modes(1900+((i*377)%1800),.06,((1,1,.012),(2.2,.5,.006)),.4),.12+i*.021,.18,swing(i)) for i in range(34)]
    [c(modes(900+i*55,.08,((1,1,.02),(2.4,.4,.01)),.3),.95+i*.019,.17,np.sin(i*.7)*.9) for i in range(36)]; c(air(.8,160,2400,.6),.92,.4); c(suckin(.32),1.66,.6); c(hit(90,.2),1.98,.6); c(blip(1960,.07),1.82,.34); c(blip(2610,.1),1.9,.34); [c(pop_(440+i*90),t,.45) for i,t in enumerate((2.2,2.34))]; c(ok_(990),2.5,.34,0,'plate'); c(air(.3,500,6500,.6),2.5,.55)
    c=At('s13'); c(sizzle(3.),0,.1,-.3); c(air(.7,200,4600,.85),.06,.5); [c(modes(800+i*130,.3,((1,1,.08),(1.6,.7,.05)),.2),.2+i*.13,.16,(-1)**i*.7,'tile') for i in range(5)]; c(hit(80,.3),.8,.7); c(modes(2600,.7,((1,1,.18),(2.3,.5,.1)),.2),.8,.24,0,'tile'); c(crash_(.4,66,4),.98,.7); c(ok_(1180),1.,.3); [c(flap(.1,i),t,.5,(.0,.5)[i]) or c(hit(100,.14),t+.03,.5,(.0,.5)[i]) for i,t in enumerate((1.34,1.6))]
    c(crackw(.16),1.9,.3); c(clang(720,.8),1.93,.28,0,'tile'); c(air(.3,300,3800,.4),1.93,.5); [c(tik(2500+(i%2)*400,.025),2.0+i*.062,.42,np.sin(i*.8)*.6) for i in range(16)]; c(flutter(.6,9,7),3.02,.8,-.2,'tile'); c(burnp(.55),3.62,.9,0,'tile'); c(whoomp(.5),3.64,.5); c(shimmer(.5,20,1500,6800),3.7,.24,0,'plate')
    c=At('s14'); [c(bitnoise(.03,4500+i*400,.01),-.1+i*.015,.2,.8-i*.1) for i in range(16)]; c(bits(hit(130,.1)),.14,.4); c(bits(air(.2,300,2500,.9)[0],6),.76,.4); c(bits(crash_(.5,56,1)[0],5),.963,1.1); [c(pulse(hz(40+i*4),.04,.5),1.0+i*.04,.2) for i in range(4)]
    for t,p in ((1.64,-.6),(2.256,.6)): c(bits(tik(1200,.05),4),t,.6,p); c(buzzn(.12),t,.25,p); [c(bits(wood(300+30*i,.05),5),t+.12+i*.1,.3,p) for i in range(9)]
    [c(pulse(hz(52+(i%2)*5),.035,.25),3.04+i*.05,.2,(-1)**i*.5) for i in range(10)]; c(bits(clinkc(2300,.4),8),3.22,.5); c(bits(printer(.26),6),3.24,.5)
    c=At('s15'); c(printer(.16,1),0,.4); [c(crk(.06,20,900,8000,i),.17+i*.07,.65,(-1)**i*.3) or c(flap(.05,i),.18+i*.07,.3) for i in range(5)]; c(air(.4,500,6500,.5),.46,.7,0); c(flutter(.3,30,8),.48,.25,.4); c(hit(120,.14),.78,.5); c(pop_(620,.09),.79,.6); c(ok_(1320),.84,.34,0,'plate')
    c=At('s16'); c(sizzle(.95),-.06,.9,0,'dhaba'); c(steamhit(.4),.0,.4); c(modes(2900,.5,((1,1,.14),(1.6,.6,.08)),.5),.38,.5,.2,'tile'); c(clayp(.12),.38,.6); c(air(.18,300,4000,.5),.46,.4,.4); c(air(.2,500,5000,.6),.82,.4); c(hit(150,.1,.3),1.219,.7); c(tik(1900,.04),1.225,.8); c(hit(50,.5),1.23,.6); c(blip(520,.08),1.28,.3); c(blip(390,.12),1.36,.3)
    c(air(.5,200,3400,.5),1.6,.5); [c(pop_(380+i*50),1.66+i*.05,.25,swing(i)) for i in range(8)]; [(c(rattle(.07,70,500),2.56+i*.035,.35,swing(i)),c(shutdown_(120+i*9),2.62+i*.035,.55,swing(i),'hall',.2)) for i in range(8)]; c(rattle(.2,60,380),2.72,.6); c(shutdown_(62),2.9,1.3,0,'hall',.4); c(crash_(.6,44,8),2.9,.8)
    c=At('s17'); c(tik(900,.04),0,.4); [c(norm(bp(blit(150,.13,12,.2),120,900))*ar(.13,.01,.02),q,.4,.1,'tin') for q in (.12,.32,.52)]; c(air(.3,200,3000,.6),.92,.4); c(ok_(740),1.0,.3); [c(blip(900+i*140,.025),1.25+i*.05,.14,.2) for i in range(9)]; c(hit(90,.16),1.74,.4); c(norm(bp(blit(110,1.3,30,.2)*(1+.4*np.sin(TAU*13*T(1.3))),300,3500))*ar(1.3,.2,.3),1.8,.12); c(shimmer(.6,24,900,5200),1.82,.26,0,'plate')
    [c(clinkc(1700+i*70,.2,i),2.62+i*.032,.12+.012*i,swing(i)) for i in range(20)]; c(clang(1240,.9),3.262,.4,0,'plate'); c(hit(66,.4),3.262,.8); c(coins(46,.8,6),3.28,.7,0,'plate'); c(modes(3140,1.2,((1,1,.4),(1.5,.5,.2)),.1),3.5,.2,.3,'plate',.6)
    c=At('s18'); c(pop_(300,.12),-.04,.6); c(snore(.7),.05,.5,0); c(pop_(520),.62,.2,.2); c(snore(.5),.86,.4); c(squeak(.28,300,700),1.541,.4); c(crackw(.12),1.56,.3); [c(pop_(360+120*i),1.62+i*.06,.4,(-.6,.6)[i%2]) for i in range(3)]; c(wood(200,.25),1.844,.9); c(spring(70,.2),1.86,.3); c(tik(700,.05),2.04,.6); c(spring(105,.5),2.12,.7); c(hit(62,.3,1.2),2.15,1.2,0,'dhaba'); c(splat(.2,3),2.15,.5); c(air(.36,300,5200,.6),2.17,.8)
    c=At('s19'); c(air(.38,900,180,.5),-.02,.6); c(ripp(.12,5),.3,.6); c(hit(58,.4),.34,.9); c(crk(.2,40,1800,9000,8),.6,.4); c(ripp(.18,6),.7,.8); c(ting(1),.78,.75,0,'hall',.5); c(crk(.5,70,600,5000,9),1.1,.7); c(air(.5,200,4200,.6),1.08,.8); c(crash_(.6,46,7),1.1,.9,0,'hall'); c(ripp(.16,7),1.46,.5)
    c=At('s20'); roll=lambda d,f:norm(bp(nz(d,300),f*.5,f*2)*(1+.5*np.sin(TAU*31*T(d)))+lp(nz(d,301),300)*.5)*ar(d,.05,.05); c(roll(1.05,900),0,.45,-.2); c(roll(.6,600),.9,.4,.3); [c(modes(1400+i*110,.1,((1,1,.025),(2.6,.4,.01)),.3),.16+i*.15,.3,np.sin(i)*.7) for i in range(7)]; [c(modes(700-i*40,.12,((1,1,.03),(2.2,.5,.015)),.3),1.04+i*.055,.32,np.cos(i*1.6)*.7) for i in range(8)]
    for i,t in enumerate((1.44,1.78,2.06,2.34)): c(plop(420,.12),t,.5); c(tik(2000,.03),t+.02,.4); c(flap(.1,i),t+.18,.4,-.5+i*.33); c(hit(110,.13),t+.22,.6,-.5+i*.33); c(blip(1320*(1,1.12,1.26,1.5)[i],.07),t+.24,.28,-.5+i*.33)
    c(ting(),2.84,.4,.6); c(ting(1),3.02,.4,.6); c(ting(),3.18,.45,.6); c(chain(.4,18,4),3.06,.5,.5); c(air(.4,120,3200,.92),3.1,.8,.5); c(crash_(.8,44,3),3.48,1.2,.3,'hall',.3); c(shards(.8,56,1500,7600,5),3.48,1.,.4,'hall',.25); c(ting(1)[:,:int(.12*SR)],3.5,.4,.7)
    c=At('s21'); c(clayp(.2),-.05,.6); c(sizzle(2.4),.05,.22); [c(clayp(.1,i%7),t,.5,p) for i,(t,p) in enumerate(((.3,0),(.62,.5),(.8,.5),(.96,.5),(1.3,.4),(1.5,.5),(1.7,.4),(2.1,0)))]; [c(pop_(440+i*70),.74+i*.2,.28,.6) for i in range(6)]; c(air(.3,200,1800,.5),.5,.4); c(splat(.14,1),1.0,.4)
    for i,t in enumerate((2.5,2.8,3.1)): c(air(.22,250,2200,.5,sd=i),t,.5,(-.5,0,.5)[i]); c(splat(.14,i),t+.36,.55,(-.5,0,.5)[i]); c(steamhit(.16),t+.37,.25)
    [c(clayp(.09,i%7),3.7+i*.045,.5,swing(i)) or c(pop_(300+((i*83)%380)),3.72+i*.045,.24,swing(i)) for i in range(17)]; c(spring(230,.3),4.3,.3)
    c=At('s22'); c(air(.3,300,3000,.5),-.1,.5); c(hit(84,.25),.19,.7); c(chain(.4,20,6),.2,.25); c(buzzn(.1),.88,.3,-.5); [c(tik(1800,.03),.9+i*.05,.3,-.5) for i in range(6)]
    for t,p in ((1.42,-.5),(2.78,.5)): c(shutdown_(80),t,.9,p,'dhaba'); c(rattle(.2,50,420),t-.1,.5,p); c(motor(.9,70,170),t,.6,p); c(horn2(430),t+.22,.4,p); c(horn2(430,.2),t+.42,.4,p)
    c(buzzn(.1),1.98,.3,.5); c(motor(.6,90,200),3.0,.4,.2); c(air(.35,300,4800,.6),3.28,.6); c(chain(.3,14,7),2.8,.3,.4)
    c=At('s23'); c(whoomp(.3),-.02,.5); c(tik(2600,.03),0,.8); c(zip_(.5,3000,9000),.02,.04); c(tik(1500,.05),.1,.7,0,'well'); c(tik(1700,.04),.18,.6,0,'well'); [c(key_(i),.02+i*.038,.24,-.5) for i in range(16)]; [c(key_(i+5),.42+i*.038,.2,-.5) for i in range(14)]; c(air(.4,90,600,.5),.3,.3)
    for i,t in enumerate((.74,.95,1.16,1.36)): c(flap(.16,i),t,.8,(-.5,.5,-.4,.5)[i],'dhaba'); c(hit(120,.1),t+.22,.5,(-.5,.5,-.4,.5)[i]); c(tik(2400,.03),t+.23,.6,(-.5,.5,-.4,.5)[i])
    for i in range(4): c(squeak(.1,600+i*80,1300),1.78+i*.04,.16,swing(i)); c(string(hz(34+i*3),.6,.7,.99,.4,20+i),1.98+i*.08,.42,(-.5,.5,-.4,.5)[i],'hall')
    c(air(.45,160,1800,.6),2.5,.45); c(nib(.3,1800,3),2.3,.3)
    for i,t in enumerate((3.08,3.5,3.64)): c(air(.12,400,3600,.95,sd=i),t-.12,.4); c(stampit(),t,1.1+.1*i,.1,'hall',.25); c(rattle(.14,40,260),t+.03,.3)
    c=At('s24'); [c(wood(500+60*i,.08),-.12+i*.026,.28,swing(i)) for i in range(9)]; c(flap(.2,1),.1,.4,.4); [c(wood(420+((i*97)%200),.06),.15+i*.14,.2,.3) for i in range(8)]; c(hit(90,.16),.94,.5,-.3); c(air(.2,300,2500,.6),1.36,.5,.4); c(squeak(.1,700,1500),1.4,.3); c(air(.5,1800,300,.3),1.5,.4,.5); c(crash_(.3,90,2),1.98,.4,.6,'well',.5); [c(wood(210,.1),1.85+i*.075,.4) for i in range(5)]
    c(suckin(.2),2.38,.5); [c(norm(bp(air(.3,400+i*60,1800,.3,sd=i)[0],300,3000)),2.56+i*.05,.3,-.6+i*.11) for i in range(10)]; c(motor(.6,80,120),2.6,.3,.1); c(horn2(520,.12),2.72,.2,-.2); c(zip_(.6,220,900),2.6,.12); c(hit(70,.3,1.),3.24,1.,.1,'dhaba'); c(pop_(260,.14),3.24,.8); c(flutter(.8,30,2),3.28,.3); [c(tik(1800+(i%4)*200,.02),3.26+i*.04,.14,swing(i)) for i in range(18)]; [c(hit(130,.1),3.34+i*.26,.35,.1) for i in range(3)]
    c=At('s25'); c(whoomp(1.),-.06,.5); c(norm(lp(nz(2.04,330),420))*ar(2.04,.1,.2),0,.16); [(c(air(.14,250,3000,.95,sd=i),t-.14,.5),c(clang(470+50*i,1.3),t,1.,0,'hall',.35),c(hit(58,.4,1.),t,1.),c(crk(.4,70,2500,12000,10+i),t+.02,.5,swing(i))) for i,t in enumerate((.26,.58,1.02))]
    c(steamhit(.7),1.32,1.,0,'tile',.3); c(splat(.3,2),1.32,.6); c(crk(.5,90,700,5000,14),1.34,.5); c(air(.3,300,5000,.6),1.42,.6); c(modes(2090,1.,((1,1,.3),(1.5,.6,.2),(2.8,.4,.1)),.1),1.6,.3,.2,'plate',.6); [c(hit(120+i*12,.1),1.62+i*.018,.3,-.6+i*.2) for i in range(7)]
    c=At('s26'); c(air(.24,300,5200,.9),.06,.6); c(hit(74,.3),.3,.9); c(wood(260,.14),.3,.4); [c(pop_(420+i*90),.42+i*.05,.45,swing(i)) for i in range(4)]; c(air(.4,250,2600,.5),.5,.3)
    for t in (.8,2.64,3.5,4.31): c(air(.3,300,7800,.5,sd=int(t*10)),t,.95)
    c(hit(84,.24),1.12,.6); c(blip(1480,.06),1.2,.25); c(crash_(.45,56,6),1.9,.95,.3,'dhaba'); c(tik(1400,.05),2.28,.5,.3); c(tik(1600,.05),2.53,.5,.3); c(printer(.42,2),2.1,.6,.4); c(motor(1.,90,170),2.8,.6); c(horn2(470,.1),3.3,.24); [c(tik(2600,.02),2.9+i*.035,.14,np.sin(i*.35)) for i in range(22)]
    c(hit(90,.22),3.74,.7); c(wood(400,.08),3.82,.5); c(air(.2,400,3500,.5),3.8,.4); c(pop_(340,.12),4.0,.6); c(crash_(.7,46,5),4.67,1.1,0,'hall'); [c(hit(110+i*10,.14),4.82+i*.05,.5,(-.5,.5,-.6,.6,0)[i]) for i in range(5)]; c(air(.4,300,4500,.5),4.6,.5); c(flutter(.6,22,5),4.9,.2)
    c=At('s27'); [(c(air(.24,250,5200,.85,side=(-1,1,1)[i]),t-.1,.8,(-.5,.5,0)[i]),c(splat(.5,i+3),t+.16,1.2,(-.3,.3,0)[i],'dhaba'),c(hit(64-i*4,.35),t+.16,.9),[c(splat(.12,j),t+.2+j*.035,.3,swing(j+i)) for j in range(7)],c(ok_((880,990,1175)[i]),t+.26,.3,0,'plate'),[c(tik(2400,.02),t+.14+j*.016,.3,swing(j)) for j in range(6)]) for i,t in enumerate((.42,.78,1.28))]; [c(air(.2,400,3000,.5,sd=i),1.42+i*.05,.3,(-.5,0,.5)[i]) for i in range(3)]
    c=At('s28'); [c(nib(.1,4200+i*130,i%8),-.06+i*.05,.34,swing(i)) for i in range(13)]; [c(flap(.04,i%9),.72+i*.024,.35,swing(i)) for i in range(26)]; [c(tik(1800+i*60,.02),.8+i*.028,.2) for i in range(15)]; c(stampit(),1.22,1.,0,'hall'); c(coins(16,.5,8),1.26,.35); c(nib(.3,3000,2),1.5,.25); c(stone(.4),2.2,1.2,0,'hall',.1); c(crackw(.3),2.2,.6); c(ripp(.22,3),2.34,1.)
    c=At('s29'); c(tik(900,.06),0,.7,0,'well',.6); [c(blip(1860,.05),q,.16,.4,'well',.5) for q in (.39,.61)]; c(tik(500,.08),.81,.9,0,'hall',.5); c(norm(blit(100,.5,12,.1))*ar(.5,.02,.3),.84,.07); c(suckin(.26),1.16,.55); c(crash_(.4,50,4),1.46,.9,0,'hall',.3)
    for i,(t,d) in enumerate(((1.47,.14),(1.66,.05),(1.94,.14),(2.12,.08),(2.25,.1),(2.4,.06),(2.6,.06),(2.7,.1),(2.83,.2))): c(printer(d,i%4),t,.85,0,'tile',.15)
    [c(hit(130,.1),t,.4) for t in (2.1,2.36,2.82)]; c(cutter(),3.0,1.2,0,'hall',.3); c(flap(.3,4),3.1,.7); c(crk(.3,24,1500,8000,15),3.1,.3); c(air(.9,160,1600,.5),3.1,.35); [(c(air(.16,200,3000,.96),t-.16,.5),c(stampit(),t,1.2,0,'hall',.25)) for t in (3.53,3.76)]; c(flutter(.5,10,3),3.9,.2)
    c=At('s30'); c(whoomp(.3),-.04,.4); c(wood(200,.2),0,.4); c(air(.4,200,2500,.6),.3,.4); c(coins(26,.7,11),.46,.4); [(c(clinkc(2000+((i*191)%1400),.3,i),.98+(i/49)**.82*1.16,.3,-.8+(i%5)*.4,'tile',.2),c(tik(1300,.03),.982+(i/49)**.82*1.16,.18,-.8+(i%5)*.4)) for i in range(50)]
    c(ok_(1175),2.16,.3,0,'plate'); c(air(.3,300,3000,.9),2.3,.5); c(clang(900,.7),2.58,.5,0,'dhaba'); c(modes(310,.3,((1,1,.06),(1.4,.8,.05)),.6),2.58,.6); c(air(.35,400,5200,.5),2.62,.6); c(chain(.22,16,9),2.72,.7); c(crash_(.8,42,5),2.96,1.2,0,'hall',.3); c(clang(260,1.),2.96,.6); [c(clinkc(2300+i*40,.12,i),3.0+i*.02,.14,swing(i)) for i in range(14)]
    c=At('s31'); c(splat(.3,4),-.08,.5); [c(norm(bp(nz(.14,340+i),300,2100))*np.sin(np.pi*T(.14)/.14),.08+i*.09,.3,swing(i)) for i in range(11)]; [c(hit(100,.08),.3+i*.125,.22,swing(i)) for i in range(7)]; c(norm(bp(nz(.16,350),250,2600))*np.sin(np.pi*T(.16)/.16),1.08,.8,-.2); c(norm(bp(nz(.16,351),250,2600))*np.sin(np.pi*T(.16)/.16),1.2,.8,.2); [c(wood(340+i*40,.08),1.3+i*.05,.4,swing(i)) for i in range(5)]; c(crk(.4,60,600,4000,16),1.45,.4)
    c(whoomp(.5),1.98,.5); [c(hit(96,.1,1.),2.0+i*.12,.5,(-1)**i*.3,'dhaba') for i in range(8)]; [c(wood(260+i*18,.09),2.2+i*.022,.26,-.7+i*.17) for i in range(9)]; c(air(.6,200,2000,.6),2.2,.4)
    c=At('s32'); c(wood(150,.25),0,.6); c(steps(8,7.4,.8),.04,.8,0,'tile',.3); c(flutter(.9,22,1),.05,.35,.3); c(squeak(.16),1.02,.6,-.2,'tile'); c(splat(.25),1.04,.5); c(plates(.7),1.12,.45,0,'tile',.4); c(flutter(.9,15,9),1.12,.7,.2,'tile'); c(hit(60,.4),1.53,.7,0,'dhaba')
    # 2.03: it stops. Air folds into the paper
    c(suckin(.16),1.87,.6); c(tik(3600,.04),2.03,.7,0,'well',.9); c(shimmer(.3,26,1600,7600),2.06,.34,0,'plate',.5); [c(blip(1400+((i*271)%2600),.02),2.06+i*.013,.12,swing(i)) for i in range(15)]; c(air(.36,300,8800,.8),2.26,1.); c(zip_(.34,240,3600),2.26,.2); [c(modes(800+i*220,.2,((1,1,.05),),.2),2.3+i*.06,.25,(-1)**i*.7,'tile') for i in range(5)]
    c(crash_(.5,54,3),2.59,.9,0,'hall'); c(ting(),2.6,.24,0,'plate'); c(ok_(1109),2.66,.5,0,'plate',.4); c(shimmer(.5,18,2200,8000,0),2.62,.2,0,'plate')
    c=At('s33'); c(air(.2,250,6500,.85),-.02,.8); c(stabp(1.5),.18,1.1,0,'hall',.3); c(flutter(1.6,14,2),.2,.2); c(hit(170,.07,.3),.5,.8); c(tik(1900,.04),.5,.9); c(ok_(932),.58,.45,0,'plate'); [c(pop_(380+i*55),.62+i*.04,.22,swing(i)) for i in range(10)]; c(air(.3,300,5200,.5),.86,.7); [c(key_(i),1.42+i*.082,.7,(-1)**i*.15) for i in range(6)]; c(hit(170,.07,.3),1.97,.7); c(zip_(.16,500,2400),2.0,.24); c(pop_(600,.09),2.12,.5)
    [(c(stabp(.9),2.0+i*.055,.8,-.5+i*.2,'dhaba'),c(flap(.1,i),2.02+i*.055,.4,-.5+i*.2)) for i in range(6)]; c(flutter(.5,20,6),2.4,.25); c(suckin(.34),2.94,.7); c(crumple(.3,1),2.98,1.); c(crash_(.8,42,9),3.3,1.2,0,'hall',.3); c(flutter(1.2,26,7),3.34,.4); c(air(.6,300,6000,.2),3.3,.6); c(pop_(340,.12),3.48,.7); c(pop_(430,.12),3.72,.7); c(clang(1480,.8),3.34,.22,0,'plate'); [c(air(.3,300,1800,.5,sd=i),3.9+i*.32,.16,(-1)**i*.7) for i in range(3)]; c(flutter(.44,13,3),4.53,.7,.3); c(tik(3600,.04),4.98,.6,.2,'plate',.8)
def build(): cues(); return FX.out()[:,:int(DUR*SR)]
if __name__=='__main__':
    y=build(); np.save('sfx.npy',y.astype(np.float32)); print('foley',y.shape,'peak',round(float(np.abs(y).max()),2),'cues',len(LOG)); g=np.diff(sorted(q[0] for q in LOG)); print('longest gap between cues %.2f s'%g.max())
