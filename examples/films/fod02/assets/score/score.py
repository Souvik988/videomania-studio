"""PARCHI sound library 2/4 - THE SCORE. One tune: THE FALL. Ten notes that slip down a staircase in 3-3-2, exactly like the paper does,
   and land on the floor. Every scene plays it on what the scene is made of. It falls thirty-one times. In s32 the slip stops in mid-air,
   and for the first time the tune goes UP; s33 is that tune, whole. The kitchen section (water bowls, griddle, clay pot, ladle,
   tumblers, cooker whistle) runs under everything, so the film has one groove in thirty-three costumes.
   Tempo is elastic: every scene is a whole number of beats, so every cut of the film is a downbeat."""
import numpy as np, subprocess, json
from band import *
P=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import('./../../plan.mjs').then(m=>console.log(JSON.stringify({D:m.D,s:m.scenes.map(x=>[x[0],x[1],x[2]])})))"]))
DUR=P['D']; SC={i:(a,b) for i,a,b in P['s']}; MIX=Tape(DUR+4)
# ---- the tune: (beat, scale degree in semitones)
FALL=[(0,12),(.75,10),(1.5,7),(2,5),(2.75,7),(3.5,3),(4,5),(4.75,3),(5.5,0),(6.5,-2),(7,0)]
RISE=[(0,0),(.75,4),(1.5,7),(2,9),(2.75,7),(3.5,12),(4,9),(4.75,12),(5.5,14),(6.5,16),(7,19)]
MJ={3:4,10:9,-2:-3}
class Sc:
    def __init__(s, id, bpm=108, even=2, maj=False, key=0, t0=0., t1=None):
        s.id=id; s.a,s.b=SC[id]; s.o=t0; s.L=(t1 if t1 is not None else s.b-s.a)-t0; s.nb=max(even,int(round(s.L*bpm/60/even))*even); s.bt=s.L/s.nb; s.y=Tape(s.L+3.5); s.maj=maj; s.k=key
    def n(s,d,o=0): return hz(s.k+(MJ.get(d,d) if s.maj else d)+12*o)
    def p(s,x,b,g=1.,pan=0.,send=None,sg=.25): s.y.add(x,b*s.bt,g,pan,send,sg)
    def w(s,x,t,g=1.,pan=0.,send=None,sg=.25): s.y.add(x,t-s.o,g,pan,send,sg)
    def tune(s,f,o=3,g=.3,pan=0.,send='dhaba',sg=.25,b0=0.,speed=1.,upto=99,M=None,leg=.95):
        M=M or FALL; i=0
        while True:
            r,(b,d)=divmod(i,len(M))[0],M[i%len(M)]; q=b0+(r*8+b)/speed
            if q>=min(s.nb,upto)-.02: break
            nx=M[(i+1)%len(M)][0]+(8 if (i+1)%len(M)==0 else 0); s.p(f(s.n(d,o),max(.06,(nx-b)/speed*s.bt*leg)),q,g,pan,send,sg); i+=1
    def ev(s,fn,step,off=0.,g=.3,pan=0.,send=None,sg=.2,b0=0.,b1=None):
        b=b0+off; i=0
        while b<(s.nb if b1 is None else b1)-.02: x=fn(i) if callable(fn) else fn; s.p(x,b,g,pan(i) if callable(pan) else pan,send,sg) if x is not None else None; b+=step; i+=1
    def kitchen(s,g=1.,b0=0.,b1=None,busy=1,dark=0):
        """the groove everything stands on"""
        e=s.nb if b1 is None else b1; b=b0
        while b<e-.02:
            q=round((b-b0)%4,2)
            if q in (0,1.5,2.75): s.p(matka('dhum'),b,.5*g,0,'dhaba',.12)
            if q in (1,3): s.p(tawa(.25,430,.055),b,.3*g,.18,'tile',.22); s.p(tali(.16,int(b)),b,.16*g,-.2,'dhaba',.3)
            if busy and q%1==.5: s.p(tumbler(3150 if q<2 else 3540),b,.13*g,-.45)
            if busy>1 and q%.5==.25: s.p(matka('tik',.1),b,.1*g,.45)
            if q==3.5: s.p(ladle(2480),b,.11*g,.5,'tile',.35)
            b+=.25
        if not dark: s.ev(lambda i:shk(.07,i%3),.5,.25,.09*g,.55,b0=b0,b1=e)
    def bass(s,f,pat,o=0,g=.5,b0=0.,b1=None,leg=.9):
        """pat: list of (beat, degree, length) repeating every 4"""
        e=s.nb if b1 is None else b1; r=0
        while b0+r*4<e-.02:
            for b,d,l in pat:
                if b0+r*4+b<e-.02: s.p(f(s.n(d,o),max(.08,l*s.bt*leg)),b0+r*4+b,g)
            r+=1
    def chord(s,f,ds,o,b,d,g=.3,send='plate',sg=.3,sec=False):
        for i,q in enumerate(ds): (s.w if sec else s.p)(f(s.n(q,o),d),b,g/len(ds)**.5,-.6+1.2*i/max(1,len(ds)-1),send,sg)
    def done(s,g=1.,ring=.45,cut=None,tail=.05):
        y=s.y.out(); n=int(s.L*SR); f=np.ones(y.shape[1]); k=int(tail*SR); e=int(ring*SR); f[n:]=0; m=min(e,len(f)-n); f[n:n+m]=np.linspace(1,0,m)**2*.5; f[n:n+k]=np.maximum(f[n:n+k],np.linspace(1,.5,k)[:len(f[n:n+k])])
        if cut is not None: c=int((cut-s.o)*SR); f[c:]=0; f[max(0,c-200):c]*=np.linspace(1,0,min(c,200))
        MIX.add(y*f,s.a+s.o,g)
MIN=(0,3,7,12); SUS=(0,5,7,12)

# ---------------------------------------------------------------- ACT 1 · THE SLIP IS LOST (A minor, the floor is always near)
def s01():   # the spike: every slip is a note of THE FALL, hammered
    s=Sc('s01',118); t=T(s.L); s.w(sat(lp(blit(hz(-12),s.L,44,.6),260),1.4)*ar(s.L,.01,.1),0,.34); s.w(seeti(hz(36),1.2,hz(24),.9)*np.linspace(.05,1,int(1.2*SR))**2,.02,.13,.3,'tile',.4)
    for tt,ds,g in ((.07,(0,7,12,15),1.),(.5,(-2,5,10,14),.9),(1.24,(0,3,7,12,15,19),1.2)): s.chord(lambda f,d:horns(f,d,1.4,1),ds,1,tt,.3,g,sec=True); s.w(nag(55,1.2),tt,.75*g,0,'hall',.25); s.w(bell(hz(24+ds[0]),1.8),tt,.16,.3,'plate',.4)
    for i,(tt,d) in enumerate(zip((.7,.78,.85,.92,.98,1.03,1.08,1.12),(12,10,7,5,7,3,0,-2))): s.w(jal(hz(36+d),.5,1),tt,.42,-.5+i*.14,'tile',.35); s.w(dhol('ta',.14),tt,.22+.02*i,.3-.1*i); s.w(stac(hz(12+d)),tt,.3)
    s.w(crs(1.5),1.24,.2,0,'plate'); s.w(sub(hz(-12),.75,2.2),1.24,.7); s.w(rubber(hz(0),.3),1.55,.4); s.w(shep(.5,2.2,False,60)[::1]*np.linspace(0,1,int(.5*SR)),1.5,.14); s.done(1.,ring=.2)
def s02():   # highway at night: rubber bass, neon arpeggio, then fire
    s=Sc('s02',112); s.bass(rubber,[(b*.5,0 if b%2==0 else 12,.45) for b in range(8)],0,.5)
    ap=(0,7,10,12,15,12,10,7); s.ev(lambda i:saws(s.n(ap[i%8],3),s.bt*.22,5200),.25,0,.16,lambda i:(-1)**i*.5,'plate',.35)
    s.tune(lambda f,d:jal(f,max(d,.5),1),3,.4,-.1,'plate',.45); s.ev(bd(),1,0,.6); s.ev(sn(),2,1,.32,0,'plate',.3); s.ev(ht(),.5,.25,.14,.3)
    s.w(voices(hz(12),.9,'a',.3,.2),.72,.3,0,'hall',.4); s.w(nag(50,1.2),1.04,.8,0,'hall'); s.chord(horns,(0,3,7,10),1,1.04,.6,.8,sec=True); s.done(.95,ring=.25)
def s03():   # the pen: one string, one bowl, breath held
    s=Sc('s03',96); s.tune(lambda f,d:pizz(f,.35),2,.5,-.2,'tile',.3,speed=2); s.tune(lambda f,d:jal(f,.6,.5),4,.14,.35,'plate',.5,speed=2); s.w(rimglass(hz(43),1.4,.5),0,.1,0,'plate',.5); s.ev(belan(),.5,.25,.12,.4); s.ev(matka('tik'),.25,0,.06,-.4); s.w(dbass(hz(0),.5),0,.5); s.w(dbass(hz(-2),.5),.72,.5); s.w(stac(hz(27),.2),1.12,.4); s.done(.9,ring=.1)
def chase(s,b1,g=1.):   # the corridor: used in s04 and, promise kept, in s32
    s.bass(rubber,[(b*.5,(0,0,12,0,3,0,5,7)[b],.4) for b in range(8)],0,.5*g,0,b1); s.ev(bd(.26,190,55,.7,2.,.08),1,0,.6*g,b1=b1); s.ev(sn(.14,230),1,.5,.34*g,0,'tile',.2,b1=b1); s.ev(lambda i:dhol('ta',.1),.25,0,.14*g,lambda i:(-1)**i*.4,b1=b1)
    s.tune(lambda f,d:tumbi(f,max(.16,d)),3,.36*g,-.25,'tile',.25,speed=2,upto=b1); s.ev(lambda i:horns(s.n((12,15,17,15)[i%4],1),.12,1.5),1,.5,.24*g,.3,'plate',b1=b1)
def s04():   # chase → frozen second → down the drain
    s=Sc('s04',164,t1=1.10); chase(s,s.nb,1.); s.done(.95,ring=.04,tail=.01)
    e=Sc('s04'); H,N,D=1.1,1.94,2.4; e.w(rimglass(hz(36),.95,.1),H,.24,-.3,'well',.6); e.w(rimglass(hz(43),.95,.2),H,.18,.3,'well',.6); e.w(voices(hz(24),.95,'u',.15,.1),H,.2,0,'well',.5)
    for i,(d,tt) in enumerate(((12,0),(10,.16),(7,.31),(5,.46),(7,.60),(3,.73))): e.w(jal(hz(36+d),1.1,1.5),H+.05+tt,.36,-.5+i*.2,'well',.7)
    e.w(nag(44,.9),H,.8,0,'hall'); e.w(shep(.3,3,True,80)*np.linspace(0,1,int(.3*SR))**2,N-.3,.3); e.w(nag(60,.5),N+.18,.8); e.w(bone(hz(19),hz(7),.42),N,.4,0,'dhaba')
    for i,d in enumerate((5,3,0,-2,-5)): e.w(pizz(hz(12+d),.4),D+.02+i*.11,.5,0,'well',.8)
    e.w(sub(hz(-17),.6),D+.1,.6); e.done(.95)
def s05():   # forty minutes: a tuba, a clock, a band that falls asleep, a block of concrete
    s=Sc('s05',96,t1=2.2); up=s.nb
    for b in range(up): s.p(tuba(s.n((0,-5,3,-2)[b%4],1),s.bt*.45),b,.5); s.p(harmon(s.n(7,2),.14),b+.5,.12,-.3); s.p(harmon(s.n(12,2),.14),b+.5,.12,.3)
    s.tune(lambda f,d:bone(f*1.02,f*.99,max(.12,d)),2,.28,.1,'dhaba'); s.ev(belan(700),.5,0,.2,.5); s.ev(belan(560),.5,.25,.12,-.5); s.ev(tab('na'),1,.5,.2); s.ev(tab('ghe'),2,0,.5)
    for i in range(26): tt=1.28+(i/26)**.72*.86; s.w(belan(900+i*30,.05),tt,.16+.008*i,(-1)**i*.5,'tile')
    s.done(.95,ring=.03,tail=.01,cut=2.2); e=Sc('s05'); e.w(nag(41,1.6),2.23,1.1,0,'hall',.4); e.chord(lambda f,d:horns(f,d,1.4,5),(0,1,6,7,12),0,2.23,.9,1.1,'hall',.4,sec=True); e.w(sub(hz(-17),1.1,2.5,-5),2.23,.8)
    e.w(nag(52,.8),2.58,.8,0,'hall'); e.w(voices(hz(12),1.,'o',.05,.5),2.62,.22,0,'hall',.5)
    for i,d in enumerate((3,0,-2,-5)): e.w(jal(hz(24+d),.8,2),2.86+i*.17,.3,.3-.2*i,'well',.5)
    e.done(1.)
def s06():   # arcade
    s=Sc('s06',168,4); s.tune(lambda f,d:pulse(f,d,.25),3,.3,-.2,None,speed=2); s.bass(trichip,[(b*.5,(0,12,0,12,-2,10,-5,7)[b],.4) for b in range(8)],1,.46); s.ev(lambda i:pulse(s.n((0,3,7,12)[i%4],3),s.bt*.2,.5),.25,0,.1,.4); s.ev(bitnoise(.1,3600,.03),1,0,.3); s.ev(bitnoise(.12,13000,.045),2,1,.3)
    for i in range(6): s.w(pulse(hz(43+i*2),.05,.5),1.06+i*.045,.22,.1)
    s.done(.8,ring=.02)
def s07():   # the corner: upright bass, breath, and a bell that answers nobody
    s=Sc('s07',70); s.w(lp(blit(hz(-12),s.L,40,.5)+blit(hz(-12)*1.007,s.L,40,.5),190)*ar(s.L,.2,.1),0,.5); s.w(voices(hz(12),1.5,'u',.7,.3),.2,.22,0,'well',.6); s.w(voices(hz(13),.9,'u',.5,.2),.9,.2,.3,'well',.6)
    for i,(tt,d) in enumerate(((.02,0),(.46,-2),(.9,-4),(1.34,-5))): s.w(dbass(hz(12+d),.6),tt,.6,0,'dhaba')
    for i,(tt,d) in enumerate(((.24,12),(.56,10),(.8,7))): s.w(santoor(hz(24+d),1.2),tt,.2,.5-.3*i,'well',.7)
    for tt,g in ((1.71,.8),(2.044,1.1)): s.w(nag(47,.9),tt,.8*g,0,'well',.4); s.chord(lambda f,d:strs(f,d,.004,.2,3800),(0,1,6,13),2,tt,.5,.5*g,'hall',.5,sec=True)
    s.done(1.,ring=.2)
def s08():   # puppet theatre: shehnai, dholak, ankle bells; then the strings go tight
    s=Sc('s08',116,t1=1.12); s.tune(lambda f,d:shehnai(f,d,f*.94,2),3,.4,-.1,'hall',.3);
    for i in range(s.nb*2): s.p(tab(('ghe','na','ti','na')[i%4]),i*.5,.42,(-1)**i*.2,'dhaba'); s.p(ghung(.1,i%4),i*.5,.16,.4)
    s.bass(dbass,[(0,0,.9),(1,7,.9),(2,0,.9),(3,-2,.9)],1,.5); s.done(.95,ring=.06)
    e=Sc('s08'); x=strs(hz(12),1.1,.5,.06,2000); e.w(x*np.linspace(.2,1,len(x)),1.12,.4,-.2,'hall',.4); e.w(strs(hz(13),.9,.6,.05,2400),1.3,.3,.3,'hall',.4); [e.w(nag(50,.4),q,.5,0,'well') for q in (1.12,1.38,1.6)]; e.w(shehnai(hz(30),.36,hz(42)),1.8,.4,0,'hall'); e.w(nag(42,.8),1.82,.9); e.done(.95,ring=.15)
def s09():   # ink, page one: mouth harp swagger
    s=Sc('s09',104); vs=((600,1700),(1700,700),(500,1200),(900,2200)); s.ev(lambda i:morchang(hz(12),s.bt*.45,vs[i%4],1,i),.5,0,.42,0,'dhaba'); s.ev(lambda i:morchang(hz(12),s.bt*.2,(1400,2200)),2,1.75,.3)
    s.tune(lambda f,d:ektara(f,max(d,.3)),3,.36,-.3,'dhaba'); s.ev(tali(.16),2,1,.3,.2,'dhaba',.35); s.ev(tab('ghe'),2,0,.6); s.ev(tab('na'),.5,.25,.16,.4)
    for i,tt in enumerate((1.67,1.9,2.12,2.4)): s.chord(lambda f,d:horns(f,d,1.3,1),(0,7,12,15),1,tt,.16,.75+.1*i,sec=True); s.w(tom_(120-i*14),tt,.5,-.3+.2*i)
    s.w(bone(hz(24),hz(36),.18),2.52,.36,.3); s.done(.95,ring=.12)
def s10():   # ink, page two: the band waits for an eyebrow
    s=Sc('s10',84); s.w(rimglass(hz(31),1.1,.5),.05,.1,0,'plate',.5); s.w(morchang(hz(12),.5,(500,1500),.5),.18,.34); s.w(dbass(hz(12),.5),.3,.5); s.w(bone(hz(19),hz(26),.3),.76,.34,.2,'dhaba')
    for i,(tt,ds) in enumerate(((1.22,(0,7,12)),(1.86,(1,8,13)),(2.02,(3,10,15,18)))): s.chord(lambda f,d:horns(f,d,1.5,0),ds,1,tt,.2,.85,sec=True); s.w(nag(60-i*4,.5),tt,.6); s.w(dhol('ta'),tt,.3)
    for i in range(5): s.w(belan(620+60*(i%2),.09),2.36+i*.095,.22,(-1)**i*.5,'tile'); s.w(pizz(hz(24+(0,-1,-2,-3,-4)[i]),.3),2.36+i*.095,.36)
    s.w(dbass(hz(5),.5),2.84,.6); [s.w(nag(50,.5),q,.8,p,'dhaba') for q,p in ((3.18,-.5),(3.3,.5))]; s.chord(horns,(-5,1,7),1,3.18,.14,.7,sec=True); s.chord(horns,(-5,2,8),1,3.3,.2,.8,sec=True); s.w(bone(hz(14),hz(2),.42),3.5,.42,0,'dhaba'); s.done(.9)
# ---------------------------------------------------------------- ACT 2 · THE SYSTEM (still minor, but now it dances)
def s11():   # the press
    s=Sc('s11',92); s.bass(lambda f,d:growl(f,d,7),[(0,0,1.4),(1.5,0,.5),(2,-2,1.4),(3.5,-5,.5)],0,.5,b1=None); s.ev(iron(300,.4),1,.5,.12,.5,'hall'); s.ev(lambda i:bitnoise(.05,15000,.012),.25,0,.08)
    x=shep(.62,2.6,True,70); s.w(x*np.linspace(.1,1,len(x)),.8,.3); s.w(nag(40,1.2),1.4,1.,0,'hall'); s.w(crs(1.),1.4,.16)
    for i,d in enumerate((12,10,7,5,7,3)): s.w(saws(hz(24+d),.12,7000),1.52+i*.085,.22,-.4+i*.16,'plate')
    s.w(voices(hz(12),.6,'a',.4,.05),1.95,.34,0,'hall',.4); s.w(voices(hz(19),.6,'a',.4,.05),1.95,.24,0,'hall',.4); s.w(nag(36,1.6),2.55,1.2,0,'hall',.4); s.chord(lambda f,d:horns(f,d,1.6),(0,7,12,15,19),0,2.55,.8,1.2,'hall',.4,sec=True); s.w(bell(hz(12),2.2),2.55,.3,0,'hall'); [s.w(dhol('dha'),2.82+i*.08,.4,(-1)**i*.4) for i in range(7)]; s.done(1.)
def s12():   # the QR: cubes = a water-bowl sequencer, light as a feather
    s=Sc('s12',114,maj=False); sq=(12,7,15,10,12,19,15,10); s.ev(lambda i:jal(s.n(sq[i%8],3),.4,.4),.25,0,.26,lambda i:np.sin(i*.9)*.7,'plate',.35); s.bass(rubber,[(0,-4,.7),(.75,-4,.5),(1.5,-4,.4),(2,-2,.7),(2.75,-2,.5),(3.5,-2,.4)],1,.42); s.ev(bd(),1,0,.5,b0=1); s.ev(tali(.14),2,1,.26,0,'plate',.3); s.ev(shk(),.5,.25,.12,.5)
    s.chord(lambda f,d:strs(f,d,.3,.3,2200),(-4,3,7,10),2,0,s.bt*2,.28); s.chord(lambda f,d:strs(f,d,.1,.3,2600),(-2,5,10,14),2,2,s.bt*(s.nb-2),.3); s.tune(lambda f,d:bansuri(f,d,f*.94),3,.2,.15,'plate',.4); s.done(.85)
def s13():   # THE KITCHEN SECTION arrives, all of it
    s=Sc('s13',112,t1=3.02); s.kitchen(1.15,busy=2); s.bass(rubber,[(0,0,.6),(.75,0,.4),(1.5,12,.4),(2,-2,.6),(2.75,-2,.4),(3.5,-5,.4)],0,.55); s.ev(bd(),1,0,.55); s.tune(lambda f,d:jal(f,max(.5,d),1),3,.44,-.15,'tile',.35); s.tune(lambda f,d:tumbi(f,max(.14,d)),2,.22,.3,'dhaba'); s.ev(lambda i:horns(s.n((0,0,-2,-5)[i%4]+7,1),.16,1.3),2,1.5,.26,.4,'plate')
    s.w(seeti(hz(48),.5,hz(43)),1.93,.14,.4,'tile',.4); s.done(1.,ring=.2,tail=.02)
    e=Sc('s13');
    for i,(tt,d) in enumerate(((3.04,12),(3.2,10),(3.36,7),(3.5,5),(3.65,0))): e.w(jal(hz(36+d),1.,2),tt,.34,-.3+.15*i,'well',.7)
    e.w(rimglass(hz(31),.9,.3),3.05,.14,0,'well',.6); e.w(sub(hz(-12),.8),3.65,.6); e.chord(lambda f,d:voices(f,d,'a',.1,.5),(0,7,10,15),2,3.68,.9,.4,'hall',.5,sec=True); e.done(1.)
def s14():   # 16-bit factory: chips with a real kitchen behind them
    s=Sc('s14',120,4); s.tune(lambda f,d:pulse(f,d,.125),4,.2,-.25,None); s.tune(lambda f,d:pulse(f,d,.5),3,.16,.25,None); s.bass(trichip,[(b*.5,(0,0,12,0,-4,-4,-2,-2)[b],.42) for b in range(8)],1,.5); s.ev(lambda i:pulse(s.n((0,7,12,15)[i%4],3),s.bt*.2,.25),.25,0,.08,.5); s.kitchen(.75); s.ev(bd(.2,200,60),1,0,.5)
    s.w(nag(50,.6),.963,.8); [s.w(pulse(hz(36+d),.07,.5),q+i*.05,.22,p) for q,p in ((1.64,-.6),(2.256,.6)) for i,d in enumerate((0,4,7,12))]; [s.w(pulse(hz(36+i*3),.05,.25),3.04+i*.04,.2) for i in range(8)]; s.done(.82,ring=.04)
def s15():   # folding paper: koto-like plucks, three strokes and a landing
    s=Sc('s15',128); [s.p(santoor(s.n(d,3),.5),i*.25,.36,-.6+i*.11,'plate',.35) for i,d in enumerate((0,5,7,12,15,12,17,19,22,24,27))]; s.bass(dbass,[(0,-4,.9),(1,-2,.9),(2,0,.9)],1,.5); s.ev(shk(),.25,0,.1,.4); s.chord(keys_,(0,7,12,16),3,.78,.7,.5,sec=True); s.done(.85)
def s16():   # half-time: sizzle, 808, nine shutters are nine drums
    s=Sc('s16',78); s.w(sub(hz(-5),.7,2.3),0,.8); s.w(sub(hz(-12),.6,2.3),.86,.7); s.ev(lambda i:ht(.04),.25,0,.12,.3,b1=3); s.w(sn(.22),.38,.4,0,'plate'); s.tune(lambda f,d:morchang(f,max(.2,d),(700,2000)),1,.3,-.2,'dhaba',upto=2); s.chord(stac,(0,3,7,12),3,1.219,.2,.9,sec=True); s.w(sub(hz(-12),1.,2.4,-2),1.22,.9)
    s.chord(lambda f,d:strs(f,d,.4,.1,2600),(0,3,7,14),2,1.62,1.,.34,'hall',sec=True); s.w(shep(.9,1.6,True,60)*np.linspace(0,1,int(.9*SR)),1.72,.18)
    for i in range(8): s.w(tom_(170-i*12,.25),2.62+i*.035,.4+.03*i,-.7+i*.2,'hall')
    s.w(nag(40,1.3),2.9,1.1,0,'hall',.35); s.chord(lambda f,d:horns(f,d,1.4),(0,7,12),0,2.9,.4,1.,sec=True); s.done(1.,ring=.2)
def s17():   # night report: electric keys, then the podium, then a crown
    s=Sc('s17',88,t1=3.262); s.chord(keys_,(0,7,10,15),2,.02,1.4,.34,'plate',.4,sec=True); s.chord(keys_,(-4,3,7,12),2,.99,1.2,.36,'plate',.4,sec=True); s.chord(keys_,(-2,5,10,14),2,2.0,1.2,.36,'plate',.4,sec=True); s.bass(sub,[(0,0,1.),(1.5,-4,1.4),(3,-2,1.)],0,.6)
    s.tune(lambda f,d:vib(f,max(.7,d)),3,.3,-.2,'plate',.45); s.ev(ht(.04),.5,.25,.1,.4); s.ev(belan(1500,.04),1,.5,.12,-.4,'tile',.4)
    for i in range(16): s.w(glocks(hz(36+(0,3,7,10,12,15,19,22)[i%8]+12*(i//8)),.3),2.62+i*.038,.1+.012*i,-.7+i*.09,'plate',.35)
    s.done(.95,ring=.1,tail=.02); e=Sc('s17',maj=True); e.chord(lambda f,d:horns(f,d,1.4),(0,4,7,12,16),1,3.262,.5,1.1,'hall',.35,sec=True); e.w(nag(50,1.2),3.262,.9,0,'hall'); e.w(crs(1.4),3.262,.2); [e.w(glocks(hz(48+d),.8),3.3+i*.06,.2,-.6+i*.2,'plate',.5) for i,d in enumerate((0,4,7,12,16,19,24))]; e.done(1.)
def s18():   # the freeloader: tuba, whistle, and a spring
    s=Sc('s18',100,t1=2.15); [s.p(tuba(s.n((0,-5,0,3)[b%4],1),s.bt*.5),b,.5) for b in range(s.nb)]; s.ev(lambda i:pizz(s.n((7,12)[i%2],2),.2),1,.5,.3,.3); s.tune(lambda f,d:bansuri(f,d,f*1.12),3,.3,-.1,'dhaba',b0=0); s.ev(belan(800),.5,.25,.14,.5); s.ev(tab('na'),2,1,.3)
    s.w(bone(hz(12),hz(24),.28),1.541,.4); s.w(bansuri(hz(31),.28,hz(48)),1.85,.36); s.done(.92,ring=.03,tail=.01); e=Sc('s18'); e.w(nag(54,.7),2.15,1.,0,'dhaba'); e.chord(horns,(0,6,12),1,2.15,.2,.9,sec=True); e.w(bansuri(hz(24),.4,hz(52)),2.18,.34,.3,'plate'); e.done(.95,ring=.2)
def s19():   # vertigo
    s=Sc('s19',120); s.w(shep(.36,3.,False,70),0,.5,0,'hall'); s.ev(lambda i:stac(hz(12+(0,3,6,9)[i%4])),.25,0,.3,lambda i:(-1)**i*.6,b1=.8); s.w(nag(48,.8),.34,.9,0,'hall'); s.chord(lambda f,d:strs(f,d,.01,.2,4200),(0,1,6,11,12),2,.34,.3,.6,sec=True); s.w(rimglass(hz(47),.4,.1),.7,.16,0,'well'); s.w(nag(55,.5),.7,.6)
    s.w(shep(.62,3.4,True,60),1.1,.55,0,'hall'); s.chord(lambda f,d:horns(f,d,1.6,-3),(0,6,11,15),1,1.1,.55,1.,'hall',sec=True); s.w(nag(40,1.),1.1,1.,0,'hall'); s.ev(lambda i:stac(hz(24+(0,6,1,7)[i%4])),.25,0,.3,lambda i:(-1)**i*.7,b0=2.2); s.done(1.05,ring=.06)
def s20():   # marble run: an ostinato that rolls downhill by itself
    s=Sc('s20',126,4); m=(12,7,10,5,7,3,5,0); s.ev(lambda i:modes(s.n(m[i%8],3),.35,((1,1,.12),(3.93,.35,.04),(9.2,.1,.015)),.2,3),.25,0,.3,lambda i:np.sin(i*.8)*.7,'tile',.3); s.tune(lambda f,d:jal(f,max(.5,d),.6),3,.3,0,'plate',.35); s.bass(rubber,[(0,0,.6),(.75,0,.4),(1.5,0,.4),(2,-4,.6),(2.75,-4,.4),(3.5,-2,.4)],1,.45,b0=2); s.kitchen(.8,b0=2); s.ev(bd(),1,0,.5,b0=2)
    s.w(nag(50,.8),1.44,.5); e=s.y; s.w(nag(40,1.2),3.48,1.1,0,'hall'); s.chord(horns,(0,7,12),0,3.48,.35,1.,'hall',sec=True); s.done(.95,ring=.25)
def s21():   # clay: harmonium and handclaps, he is in no hurry
    s=Sc('s21',100,4); k=((0,7,12,15),(-4,3,8,12),(-2,5,10,14),(0,7,12,15)); [s.chord(lambda f,d:harmon(f,d,.04),k[int(b//2)%4],2,b,s.bt*1.8,.36,'dhaba') for b in range(0,s.nb,2)]; s.tune(lambda f,d:harmon(f,d,.02),3,.34,-.15,'dhaba'); s.bass(dbass,[(0,0,.9),(1.5,0,.5),(2,-4,.9),(3.5,-2,.5)],1,.55)
    [s.p(tab(('ghe','na','tin','na','ti','ghe','na','tin')[i%8]),i*.5,.4,(-1)**i*.2,'dhaba') for i in range(s.nb*2)]; s.ev(lambda i:tali(.16,i),1,.5,.3,.3,'dhaba',.35); s.ev(lambda i:tali(.16,i+5),2,1.75,.2,-.3,'dhaba',.35); [s.w(seeti(hz(48+d),.14),3.7+i*.11,.13,.4,'tile',.4) for i,d in enumerate((0,3,7,12))]; s.done(.95)
def s22():   # painted lorry: full bhangra
    s=Sc('s22',104,maj=False);
    for b in np.arange(0,s.nb,1.): [s.p(dhol(h),b+o,g,p,'dhaba',.18) for o,h,g,p in ((0,'dha',.7,0),(.33,'ta',.3,.3),(.67,'ta',.4,.3))]
    s.tune(lambda f,d:tumbi(f,max(.16,d)),4,.4,-.2,'tile',.25); s.tune(lambda f,d:shehnai(f,d,f*.95),3,.2,.3,'hall'); s.bass(sub,[(0,0,.8),(1,0,.6),(2,-2,.8),(3,3,.6)],0,.7); s.ev(lambda i:hey(.22,180,i),2,1,.3,0,'hall',.3); s.ev(lambda i:tali(.15,i),1,.67,.22,-.3)
    for q in (1.42,2.78): [s.w(hook(hz(36+d),.1),q+i*.1,.3,.2,'plate') for i,d in enumerate((0,7,12))]; s.w(crs(.8),q,.16)
    s.done(1.)
def s23():   # dossier: piano-wire pulse, a question, three stamps
    s=Sc('s23',92); s.ev(lambda i:string(hz(12+(0,0,3,0,-2,0,1,0)[i%8]),.3,.35,.99,.6,11),.5,0,.4,0,'dhaba'); s.w(lp(blit(hz(-12),3.,40,.5),220)*ar(3.,.4,.3),0,.36); s.w(strs(hz(31),1.5,.9,.4,2600),.3,.14,.4,'hall',.5); s.w(strs(hz(32),1.4,.7,.3,2600),1.4,.14,-.4,'hall',.5)
    for i,(q,d) in enumerate(zip((.74,.95,1.16,1.36),(12,10,7,5))): s.w(santoor(hz(24+d),1.),q,.36,-.5+i*.3,'hall',.5); s.w(nag(56,.4),q,.4)
    [s.w(santoor(hz(24+d),.9),q,.26,.2,'well',.5) for q,d in ((2.24,3),(2.5,5),(2.78,0))]; [(s.w(nag(50-i*4,1.),q,1.+.1*i,0,'hall',.35),s.chord(lambda f,d:horns(f,d,1.4),((0,7,12),(-2,5,10),(-5,1,7,13))[i],0,q,.16 if i<2 else .5,.9,'hall',sec=True)) for i,q in enumerate((3.08,3.50,3.64))]; s.done(1.)
def s24():   # rooftops: off-beat organ and brass, sunshine
    s=Sc('s24',132,4,maj=True); s.ev(lambda i:harmon(s.n(((0,4,7),(-3,0,4),(5,9,12),(7,11,14))[int(i//4)%4][1],2),.1),1,.5,.22,-.3); s.ev(lambda i:harmon(s.n(((0,4,7),(-3,0,4),(5,9,12),(7,11,14))[int(i//4)%4][2],2),.1),1,.5,.22,.3); s.bass(rubber,[(0,0,.5),(1,4,.5),(2,7,.5),(3,9,.5)],1,.46); s.tune(lambda f,d:horns(f,d,1.1),3,.26,.1,'dhaba'); s.ev(bd(),2,0,.55); s.ev(sn(),2,1,.36,0,'dhaba'); s.ev(ht(),.5,0,.12,.4)
    s.w(shep(.7,2.6,True,90)*np.linspace(0,1,int(.7*SR)),2.5,.2); s.chord(lambda f,d:horns(f,d,1.5),(0,4,7,12,16),1,3.24,.6,1.1,'hall',sec=True); s.w(crs(1.2),3.24,.22); s.w(nag(52,.9),3.24,.8); [s.w(glocks(hz(48+d),.4),3.3+i*.055,.16,(-1)**i*.5,'plate') for i,d in enumerate((0,4,7,9,12,16,19,21,24))]; s.done(.95)
# ---------------------------------------------------------------- ACT 3 · WE BUILD IT (A major; the tune still falls, but on gold)
def s25():   # forge: anvil, men, steam
    s=Sc('s25',118,maj=True); [(s.w(iron(520+60*i,1.2),q,.5,.2,'hall',.35),s.w(nag(52,1.),q,1.,0,'hall'),s.w(hey(.22,165,i),q,.34,0,'hall',.4)) for i,q in enumerate((.26,.58,1.02))]; s.ev(lambda i:growl(hz((0,0,3,5)[i%4]),s.bt*.9,5),1,0,.4,b1=2.6); s.chord(lambda f,d:voices(f,d,'a',.06,.4),(0,4,7,12,16),2,1.5,.9,.7,'hall',.5,sec=True); s.chord(lambda f,d:horns(f,d,1.3),(0,7,12,16),1,1.5,.5,.9,'hall',sec=True); s.w(nag(46,1.2),1.5,.9,0,'hall'); s.w(bell(hz(36),2.),1.5,.24,.2,'plate'); s.done(1.)
def s26():   # parade: the groove in its best clothes
    s=Sc('s26',116,4,maj=True); ks=((0,7,11,16),(-3,4,7,12),(5,9,12,16),(7,11,14,17)); s.kitchen(.95,busy=2); s.ev(bd(),1,0,.62)
    for b in np.arange(0,s.nb,4.): [s.chord(lambda f,d:saws(f,d,6500),ks[int(b/4+(o>=2))%4] if o<4 else ks[0],2,b+o,s.bt*.3,.42,'plate',.25) for o in (0,.75,1.5,2,2.75,3.5) if b+o<s.nb-.02]
    s.bass(rubber,[(0,0,.6),(.75,0,.5),(1.5,0,.4),(2,-3,.6),(2.75,-3,.5),(3.5,-3,.4),],1,.5); s.tune(lambda f,d:jal(f,max(.5,d),.6),4,.34,-.1,'plate',.35); s.tune(lambda f,d:hook(f,d),2,.14,.3,'dhaba'); [(s.w(crs(.9),q,.16),s.w(nag(52,.6),q,.6)) for q in (.3,1.0,1.9,2.86,3.74,4.67)]; s.chord(lambda f,d:voices(f,d,'a',.05,.3),(0,4,7,12),2,4.67,.8,.45,'hall',sec=True); s.done(.95,ring=.1,tail=.02)
def s27():   # paint: one step up for every brand
    for i,(a,b,k) in enumerate(((0,.42,0),(.42,.78,2),(.78,1.28,4),(1.28,2.34,7))):
        s=Sc('s27',116 if i else 140,1,True,k,a,b); s.nb=max(1,s.nb); s.chord(lambda f,d:saws(f,d,7500),(0,4,7,12),2,a,min(.5,b-a),.6,'plate',sec=True); s.w(nag(54,.6),a,.8 if i else .2); s.w(bd(),a,.6); s.w(sub(hz(k),min(.6,b-a+.1)),a,.6); s.ev(lambda j:jal(s.n((12,9,7,4,7,4)[j%6],3),.4,1),.5,0,.34,lambda j:(-1)**j*.5,'plate'); s.ev(shk(),.5,.25,.12); s.ev(tali(.14),1,.5,.26,0,'plate'); s.done(.95,ring=.12,tail=.02)
def s28():   # the banknote: harpsichord, powdered wig, collapse
    s=Sc('s28',150,3,t1=2.2); [s.p(harpsi(s.n(d,2),.4),i*.5,.34,-.4+.1*(i%8),'hall',.35) for i,d in enumerate((0,7,12,15,12,7,-4,3,8,12,8,3,5,8,14,17))]; s.ev(lambda i:strs(s.n((0,-4,5)[i%3],1),s.bt*2.6,.02,.1,1800),3,0,.34,0,'hall'); s.ev(lambda i:pizz(s.n((7,12)[i%2],2),.2),1,1,.2)
    [s.w(stac(hz(24+i)),.8+i*.032,.12+.012*i,(-1)**i*.4) for i in range(13)]; s.chord(lambda f,d:horns(f,d,1.1),(0,3,7,12),1,1.22,.5,1.,'hall',.4,sec=True); s.w(nag(46,1.),1.22,.9,0,'hall'); s.w(bell(hz(24),1.5),1.22,.26,0,'hall'); s.done(.92,ring=.05,tail=.01); e=Sc('s28'); e.w(nag(38,1.2),2.2,1.1,0,'hall'); e.w(bone(hz(24),hz(5),.36),2.2,.4,0,'hall'); [e.w(harpsi(hz(36-i*2),.25),2.2+i*.03,.3,(-1)**i*.5,'hall') for i in range(11)]; e.done(1.,ring=.04,cut=2.58)
def s29():   # THE DROP: silence, one light, one machine. The printer is the drummer
    s=Sc('s29',maj=True); [s.w(sub(hz(-17),.4,1.2),q,.34) for q in (.39,.78,1.14)]; s.w(rimglass(hz(48),1.,.5),.42,.04,0,'well',.8)
    x=shep(.3,3,True,90); s.w(x*np.linspace(0,1,len(x))**2,1.12,.24); s.w(nag(40,1.4),1.46,1.,0,'hall',.4); s.w(sub(hz(-12),.9,2.2),1.46,.8)
    for i,(q,d) in enumerate(((2.04,0),(2.14,4),(2.24,7),(2.34,12),(2.6,9),(2.76,16))): s.w(jal(hz(36+d),.9,.6),q,.5,-.4+.16*i,'plate',.4); s.w(bd(.24,190,52),q,.6)
    [s.w(sub(hz(d),.4,2),q,.7) for q,d in ((2.04,0),(2.24,-3),(2.6,5),(2.76,7))]
    s.chord(lambda f,d:voices(f,d,'a',.08,.6),(0,4,7,12,16),2,3.06,1.3,.75,'hall',.5,sec=True); s.chord(lambda f,d:saws(f,d,5200,.01,.3),(0,7,12,16,19),1,3.06,.8,.7,'plate',sec=True); s.w(nag(44,1.4),3.06,1.1,0,'hall',.4); s.w(crs(1.6),3.06,.24,0,'plate'); s.w(bell(hz(36),2.2),3.06,.26,.3,'plate')
    [(s.w(nag(52,.7),q,.9,0,'hall'),s.chord(lambda f,d:horns(f,d,1.4),ds,1,q,.2,.8,sec=True)) for q,ds in ((3.53,(5,9,12)),(3.76,(7,11,14,19)))]; [s.w(jal(hz(48+d),.6,.4),3.86+i*.075,.26,(-1)**i*.5,'plate',.4) for i,d in enumerate((12,9,7,4,7,12,16,19))]; s.done(1.05)
def s30():   # fifty tokens: the tune poured out of a bucket
    s=Sc('s30',126,2,maj=True,t1=2.56); s.kitchen(.8,b0=2); s.ev(bd(),1,0,.5,b0=2); s.bass(rubber,[(0,0,.6),(1.5,0,.4),(2,5,.6),(3,7,.6)],1,.5,b0=2); s.chord(keys_,(0,7,11,16),2,.02,.9,.4,'plate',sec=True)
    M=(0,4,7,9,12,16,19,21,24); [s.w(glocks(hz(36+M[(i*4)%9]+(i//18)*2),.35),.98+(i/49)**.82*1.16,.1+.003*i,-.8+(i%5)*.4,'plate',.3) for i in range(50)]; s.chord(lambda f,d:horns(f,d,1.3),(0,4,7,12,16),1,2.14,.35,1.,'hall',sec=True); s.w(crs(1.),2.14,.18); s.done(.95,ring=.03,tail=.01)
    e=Sc('s30'); e.chord(horns,(1,6,7),1,2.58,.14,.7,'dhaba',sec=True); e.w(bone(hz(26),hz(13),.24),2.6,.34); e.w(nag(40,1.2),2.96,1.2,0,'hall',.4); e.chord(lambda f,d:horns(f,d,1.4),(0,7,12,16),0,2.96,.4,1.1,'hall',sec=True); e.done(1.)
def s31():   # Warli: gourd pipes, frame drum, feet
    s=Sc('s31',120,2,maj=False); s.w(tarpa(hz(12),2.94),0,.3,-.2,'dhaba',.3); s.w(tarpa(hz(19),2.9),.1,.16,.3,'dhaba',.3); s.tune(lambda f,d:tarpa(f,max(.1,d)),2,.32,.1,'dhaba'); [(s.p(dhol('dh',.3),b,.5,0,'dhaba'),s.p(matka('tak',.12),b+.5,.24,.3),s.p(ghung(.1,int(b)%4),b+.5,.16,-.3)) for b in range(s.nb)]; s.w(nag(48,.8),1.12,.8)
    s.ev(lambda i:tali(.16,i),1,.5,.34,.2,'hall',.3,b0=4); [(s.w(hey(.2,200+i*12,i),q,.26,(-1)**i*.4,'hall',.4)) for i,q in enumerate((2.0,2.21,2.62))]; s.chord(lambda f,d:voices(f,d,'a',.05,.2),(0,7,12,16),2,2.21,.75,.5,'hall',sec=True); s.done(.98)
def s32():   # the corridor again. It falls … it stops … it goes up
    s=Sc('s32',164,t1=1.05); chase(s,s.nb,1.); s.done(.95,ring=.04,tail=.01); e=Sc('s32',maj=True); H=1.05; e.w(nag(44,.9),H,.8,0,'hall'); [e.w(jal(hz(36+d),.9,1.5),H+.06+i*.15,.36,-.5+.2*i,'well',.6) for i,d in enumerate((12,10,7,5,3,1))]; e.w(shep(.95,1.6,False,70),H,.2)
    # the missing last note: a glass rim holds it in the air
    e.w(rimglass(hz(36),.5,.01),2.03,.3,0,'well',.9); e.w(rimglass(hz(48),.5,.05),2.06,.14,0,'well',.9); x=nag(50,.5)[::-1]; e.w(x,2.26-.5,.4)
    [e.w(jal(hz(36+d),.8,-.6),2.26+i*.055,.42,-.6+i*.2,'plate',.5) for i,d in enumerate((0,4,7,12,16,19))]; e.w(shep(.34,4.5,True,80),2.26,.34); e.w(nag(42,1.4),2.6,1.1,0,'hall',.4); e.chord(lambda f,d:horns(f,d,1.4),(0,7,12,16,19),1,2.6,.5,1.1,'hall',sec=True); e.chord(lambda f,d:voices(f,d,'a',.03,.3),(0,4,7,12,16),2,2.6,.8,.7,'hall',sec=True); e.w(bell(hz(48),1.6),2.6,.3,0,'plate',.5); e.done(1.05)
def s33():   # THE RISE: everyone
    s=Sc('s33',118,2,maj=True,t1=3.28); ks=((0,4,7,12),(5,9,12,16),(-3,0,4,9),(7,11,14,17)); s.kitchen(1.05,busy=2); s.ev(bd(),1,0,.6); s.bass(rubber,[(0,0,.6),(.75,0,.4),(1.5,0,.4),(2,5,.6),(2.75,5,.4),(3.5,7,.4)],1,.5)
    [s.chord(lambda f,d:saws(f,d,6000),ks[int(b//2)%4],2,b+o,s.bt*.3,.34,'plate') for b in range(0,s.nb,2) for o in (0,.75,1.5) if b+o<s.nb-.02]; s.tune(lambda f,d:jal(f,max(.5,d),.4),3,.36,-.1,'plate',.35,M=RISE); s.tune(lambda f,d:tumbi(f,max(.14,d)),3,.2,.3,'dhaba',M=RISE)
    [(s.w(tom_(110+i*22,.3),2.0+i*.055,.5,-.6+i*.24,'dhaba'),s.w(horns(hz(24+d),.12,1.5),2.0+i*.055,.34,-.5+i*.2,'plate')) for i,d in enumerate((0,4,7,9,12,16))]; s.w(shep(.34,3.4,True,90)*np.linspace(0,1,int(.34*SR)),2.94,.34); s.done(1.,ring=.03,tail=.01,cut=3.26)
    e=Sc('s33',116,4,maj=True,t0=3.3); e.chord(lambda f,d:voices(f,d,'a',.03,.6),(0,4,7,12,16),2,3.3,1.6,.8,'hall',.4,sec=True); e.chord(lambda f,d:horns(f,d,1.4),(0,4,7,12,16),1,3.3,.6,1.1,'hall',sec=True); e.w(nag(42,1.6),3.3,1.1,0,'hall',.4); e.w(crs(1.8),3.3,.26,0,'plate'); e.kitchen(1.,b1=3.2,busy=2); e.ev(bd(),1,0,.6,b1=3.2); e.bass(rubber,[(0,0,.6),(.75,0,.4),(1.5,5,.4),(2,7,.6),(2.75,7,.4)],1,.5,b1=3.2); e.tune(lambda f,d:jal(f,max(.6,d),.4),3,.44,0,'plate',.4,speed=2.2,upto=3.3,M=RISE); e.tune(lambda f,d:shehnai(f,d,f*.95),3,.16,.3,'hall',speed=2.2,upto=3.3,M=RISE)
    # last slip stops in the air: the same glass note, unresolved, so the loop wants to start again
    e.w(rimglass(hz(36),.36,.01),4.98,.34,0,'plate',.8); e.w(jal(hz(48),.36,0),4.98,.34,0,'plate',.6); e.done(1.05,ring=.01)
def build():
    for k in SC: globals()[k]()
    return MIX.out()[:,:int(DUR*SR)]
if __name__=='__main__':
    y=build(); np.save('music.npy',y.astype(np.float32)); print('music',y.shape,'peak',round(float(np.abs(y).max()),2))
