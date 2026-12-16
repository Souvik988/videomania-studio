"""grc03 sound library 2/4 - THE SCORE. One eight-note tune (the "code"), never rewritten, only re-skinned: the music plays the same
   trick on the ear that the clone sellers play on the client. Every scene has its own band, its own room and its own tempo: the beat is
   elastic, each scene is an exact number of beats long, so every cut of the film is a downbeat. The tune turns from D minor to D major
   exactly once: at "aapke shehar ke hisaab se" (s15), and stays there."""
import numpy as np, subprocess, json, sys
from synth import *
import synth as S
PL=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import('./../../plan.mjs').then(m=>console.log(JSON.stringify({D:m.D,s:m.scenes.map(x=>[x[0],x[1],x[2]])})))"]))
DUR=PL['D']; SC={i:(a,b) for i,a,b in PL['s']}; MIX=Bus(DUR+4); R0=None
MIN=[0,None,3,5,7,None,3,8, 7,None,5,3,5,None,2,0]; MAJ=[0,None,4,5,7,None,4,9, 7,None,5,4,5,None,2,0]
class Scene:
    def __init__(s, id, bpm=122, tail=.05, even=2):
        s.id=id; s.a,s.b=SC[id]; s.L=s.b-s.a; s.nb=max(even,int(round(s.L*bpm/60/even))*even); s.bt=s.L/s.nb; s.bus=Bus(s.L+3.2); s.tail=tail; s.major=id>='s15' and id not in('s18',)
        s.M=MAJ if s.major else MIN
    def t(s,b): return b*s.bt
    def p(s,x,b,g=1,pan=0,send=None,sg=.25): s.bus.add(x,s.t(b),g,pan,send,sg)      # at beat
    def w(s,x,t,g=1,pan=0,send=None,sg=.25): s.bus.add(x,t,g,pan,send,sg)            # at local second (a spoken word)
    def tune(s,f,oct=12,b0=0,n=16,step=.5,g=.3,pan=0,send='room',sg=.25,len_=.9,skip=0,M=None):
        M=M or s.M
        for i in range(n):
            b=b0+i*step
            if b>=s.nb-.01: break
            m=M[(i+skip)%len(M)]
            if m is None: continue
            s.p(f(hz(m+oct),s.bt*step*len_*(2 if M[(i+skip+1)%len(M)] is None else 1)),b,g,pan,send,sg)
    def every(s,fn,step,off=0,g=.3,pan=0,send=None,sg=.2,b0=0,b1=None):
        b=b0+off
        while b<(b1 or s.nb)-.01: x=fn(b) if callable(fn) else fn; s.p(x,b,g,pan,send,sg) if x is not None else None; b+=step
    def done(s,g=1.,ring=.5,cut=None):
        y=s.bus.out(); n=int(s.L*SR); f=np.ones(y.shape[1]); k=int(s.tail*SR); e=int(ring*SR); f[n:]=0; m=min(e,len(f)-n); f[n:n+m]=np.linspace(1,0,m)**2*.55; f[n:n+k]=np.maximum(f[n:n+k],np.linspace(1,.55,k)[:len(f[n:n+k])])
        if cut is not None: c=int(cut*SR); f[c:]*=0; f[max(0,c-240):c]*=np.linspace(1,0,min(c,240))
        MIX.add(y*f,s.a,g)
def ch(o,*q): return [hz(o+k) for k in q]
def stab(s,t,notes,g,d=.28,**k):
    for i,n in enumerate(notes): s.w(brass(hz(n),d,bright=1.3,fall=k.get('fall',0)),t,g/len(notes)**.5,(-.5+i/max(1,len(notes)-1)),'plate',.3)

# ================================================================= s01 INK: crime jazz, brushes, a muted trumpet that is up to something
def s01():
    s=Scene('s01',124); walk=[0,3,5,6,7,6,5,3]
    stab(s,0,(0,12,15,18,21),.9,.35); s.w(crash(1.6),0,.22,0,'plate'); s.w(kick(.4),0,.7)
    for b in range(1,s.nb-1): s.p(upright(hz(walk[b%8]),s.bt*.95),b,.62); s.p(upright(hz(walk[b%8]+ (1 if b%2 else 0)),.1),b+.66,.2)
    s.every(ride(.6),1,0,.16,.35); s.every(ride(.3),2,1.66,.11,.35); s.every(brush(.22),2,1,.4,-.2,'room'); s.every(hat(.05),2,1,.22,.3)
    s.tune(lambda f,d:brass(f,d,mute=3.1),24,1,7,.5,.34,-.25,'plate',.35)
    for t,n in ((.92,(12,15,19,22,26)),(1.68,(12,17,20)),(2.12,(14,19,22)),(2.42,(15,21,24,27))): stab(s,t,n,.75,.22 if t>1 else .42,fall=2 if t>2.4 else 0); s.w(kick(),t,.6); s.w(snare(.2),t,.35,0,'plate')
    s.w(tom(120),2.75,.4,-.4); s.w(tom(95),2.9,.45,0); s.w(tom(70),3.05,.5,.4); s.done(.9,ring=.2,cut=3.34)
    e=Scene('s01'); 
    for i,(t,n) in enumerate(((3.40,12),(3.62,11),(3.80,10))): e.w(pizz(hz(n),.5),t,.5,0,'cave',.7)
    e.w(steel(310,1.2),3.96,.12,0,'cave',.8); e.done(.9)
# ================================================================= s02 NOIR: heartbeat, bowed metal, prepared piano whispering the tune
def s02():
    s=Scene('s02',72,even=2); t=T(s.L)
    s.w(lp(saw(hz(-12),s.L,40,-6)+saw(hz(-12),s.L,40,7),170)*env(s.L,.3,.3),0,.5); s.w(bp(noise(s.L,31),240,520)*(.5+.5*np.sin(TAU*.4*t))*env(s.L,1,.5),0,.05,.3,'cave',.6)
    for k in range(5): b=.35+k*.95; s.w(taiko(52,.5),b,.5); s.w(taiko(48,.5),b+.21,.34)
    for i,m in enumerate([0,3,5,7,3,8,7,5]): s.w(piano(hz(m+12),1.1,.2,0),.3+i*.55,.34,-.3+.08*i,'cave',.55)
    for i,(tt,n) in enumerate(((.26,24),(1.98,23),(3.53,18))): x=norm(sum(np.sin(TAU*hz(n)*r*T(1.5)*(1+.002*i))*g for r,g in ((1,1),(1.42,.6),(2.31,.5),(3.83,.3))))*env(1.5,.9,.4); s.w(x,tt,.16,.4-.4*i,'cave',.8)
    for k in range(int(s.L/.2375)): s.w(rim(),k*.2375,.05+.05*(k%4==0),.5 if k%2 else -.5,'room')
    s.w(pad(ch(0,0,3,10),2.2,1.2,.6,900),2.5,.3,0,'cave',.4); s.w(b808(hz(-12),1.2,0),2.38,.55); s.w(b808(hz(-13),.7,0),4.17,.6); s.done(1.0)
# ================================================================= s03 PIXEL: two pulses, a triangle and a noise channel. That is the whole band.
def s03():
    s=Scene('s03',138,even=4); s.tune(lambda f,d:chip(f,d,.25,.4),24,0,16,.5,.3,-.2,None); s.tune(lambda f,d:chip(f,d,.125),24,.25,16,.5,.11,.5,None)
    ar=[0,3,7,12]; i=0
    for b in np.arange(0,s.nb,.25): r=[0,0,-4,-2][int(b//2)%4]; s.p(chip(hz(12+r+ar[i%4]),s.bt*.22,.5),b,.1,.35); i+=1
    for b in np.arange(0,s.nb,.5): r=[0,0,-4,-2][int(b//2)%4]; s.p(chiptri(hz(r+(12 if b%1 else 0)),s.bt*.42),b,.42)
    s.every(chipnoise(.09,3000,.03),1,0,.3); s.every(chipnoise(.14,11000,.05),2,1,.34); s.every(chipnoise(.03,20000,.01),.5,.25,.14)
    for k,(t) in enumerate((.72,1.54,2.44)): 
        for j,n in enumerate((0,4,7,12)): s.w(chip(hz(24+n+k*2),.06,.5),t+j*.04,.22,.2)
    for j in range(10): s.w(chip(hz(12+j*2),.05,.5),3.17+j*.035,.2)
    s.done(.82,ring=.03)
# ================================================================= s04 TOYS: toy piano, uke, claps, a tuba, and a key change when there are a hundred of them
def s04():
    s=Scene('s04',126,even=4); up=lambda b:2 if s.t(b)>=3.12 else 0
    for i in range(24):
        b=i*.5; m=MIN[i%16]; m={3:4,8:9}.get(m,m)
        if m is None or b>=s.nb: continue
        s.p(toypiano(hz(24+m+up(b))),b,.4,-.2,'room',.3); s.p(glock(hz(36+m+up(b))),b,.1,.4,'room',.3)
        if up(b): s.p(whistle(hz(36+m+2),s.bt*.45),b,.14,.1,'room',.4)
    for b in np.arange(0,s.nb):
        r=[0,0,5,7][int(b//2)%4]+up(b); s.p(bassoon(hz(r if b%2==0 else r-5),s.bt*.5),b,.4); 
        for k,q in enumerate((0,4,7,12)): s.p(pluck(hz(24+r+q-5),.35,.7,.988,.2,1,9),b+.5+k*.02,.17,.3,'room')
    s.every(clap(),2,1,.35,0,'room',.4); s.every(shaker(),.5,.25,.2,.5); s.every(kick(.25,120,62,.3),2,0,.6); s.every(woodblk(1100),1,.75,.16,-.5)
    for j,t in enumerate((3.14,3.25,3.36,3.47,3.58,3.69)): s.w(tom(90+j*18,.25),t,.4,-.6+j*.24)
    stab(s,4.12,(2,14,18,21),.9,.5); s.w(crash(1.4),4.12,.25,0,'plate'); s.w(kick(.5,170,44),4.12,.8)
    for j in range(8): s.w(glock(hz(38+[0,4,7,12,16,19,24,28][j])),4.85+j*.06,.16,-.7+j*.2,'plate',.4)
    s.done(.86)
# ================================================================= s05 MANGA: taiko and panic, then a hole, then THREE
def s05():
    s=Scene('s05',150); 
    for t,f,g in ((.13,70,.7),(.42,62,.8),(.8,56,.9),(1.0,52,1.)): s.w(taiko(f,.7),t,g,0,'hall',.3)
    for i in range(14): s.w(tom(160-i*5,.12),.13+i*.072,.16+.02*i,(-1)**i*.6)
    for i,n in enumerate((24,25,27,31,32,36)): s.w(sitar(hz(n),.3),.14+i*.14,.3,.4,'plate')
    y=strings(220,.62,.3,.02,2,5000); tt=T(.62); s.w(norm(saw(hz(12)*2**(tt*1.6),.62,30))*env(.62,.5,.01),.38,.2,0,'plate'); s.done(.95,cut=1.06)
    e=Scene('s05'); 
    for n in (-12,0,7,12,18): e.w(brass(hz(n),.45,bright=1.6),1.67,.42,(n/18)-.2,'hall',.3)
    e.w(taiko(44,1.2),1.67,1.0,0,'hall',.3); e.w(crash(1.2),1.67,.35); e.done(1.)
# ================================================================= s06 DETECTIVE: pizzicato tiptoe, low reed, hi-hat, one swinging vibraphone
def s06():
    s=Scene('s06',112); s.tune(lambda f,d:pizz(f,.4),12,0,16,.5,.52,-.35,'room',.3); s.tune(lambda f,d:pizz(f*1.5,.3),12,.25,16,.5,.16,.5,'room',.3)
    for b in range(s.nb): s.p(upright(hz([0,-1,-2,-3,-4,-3,-2,-1][b%8]),s.bt*.8),b,.5)
    s.every(hat(.04),.5,0,.1,.4); s.every(hat(.2,1),2,1.5,.1,.4); s.every(rim(),2,1,.3,-.2,'room'); s.every(brush(.16),1,.5,.2)
    for b,n in ((1,22),(3,20),(5,18),(7,17)): s.p(vibes(hz(n),1.4),b,.22,.3,'plate',.4); s.p(vibes(hz(n+4),1.4),b,.15,.5,'plate',.4)
    s.w(reed(hz(0),1.5,'cl',.3),2.17,.3); s.w(reed(hz(-1),1.1,'cl',.2),3.70,.3); stab(s,4.37,(0,6,12,15,21),.8,.5); s.w(taiko(50),4.37,.7); s.done(.95)
# ================================================================= s07 X-RAY: pulse-wave laboratory, theremin, then the floor opens
def s07():
    s=Scene('s07',128,even=4); cutb=3.77/s.bt
    for b in np.arange(0,cutb,.25): s.p(acid(hz([0,12,0,10,0,12,15,7][int(b*4)%8]),s.bt*.2,900+260*b),b,.26,-.15 if int(b*4)%2 else .15,'plate',.12)
    for b in np.arange(0,cutb,1): s.p(kick(.3),b,.62); s.p(hat(.05),b+.5,.18,.3); 
    for b in np.arange(1,cutb,2): s.p(snare(.16,220,.3),b,.25,0,'plate')
    prev=None
    for i,m in enumerate([0,3,5,7,3,8,7]): s.w(theremin(hz(24+m),.56,prev),.2+i*.5,.2,.2,'hall',.6); prev=hz(24+m)
    for t in (.72,1.77,3.0): 
        for j,n in enumerate((0,7,12,15)): s.w(glass(hz(24+n),1.2),t+j*.03,.2,-.4+j*.27,'plate',.5)
    tt=T(1.36); s.w(lp(saw(hz(0)*2**(.5*np.sin(TAU*1.47*tt-1.57)+.5),1.36,30),2400)*env(1.36,.02,.01),3.77,.27,0,'hall',.3); s.w(reese(hz(-12),1.36,500),3.77,.5)
    for k in range(8): s.w(kick(.15,130,50),3.77+k*.17,.5+.05*k); s.w(snare(.1),3.77+k*.17+.085,.1+.04*k)
    d=T(1.0); s.w(norm(saw(hz(12)*2**(-3.2*d),1.,40))*env(1.,.002,.3),5.13,.4,0,'cave',.4); s.w(b808(hz(-9),1.0,-12),5.13,.85); s.w(crash(1.5),5.13,.26); s.done(.9)
# ================================================================= s08 KIRANA: harmonium, tabla, sitar; the raga stops when the POS is gone
def s08():
    s=Scene('s08',116,even=4); Sa=12
    s.w(reed(hz(Sa-12),3.6,'harm',.2),0,.2,-.3,'room'); s.w(reed(hz(Sa-5),3.6,'harm',.2),0,.13,-.3,'room'); s.tune(lambda f,d:reed(f,d),24,0,8,.5,.24,-.35,'room',.3,M=[0,None,4,5,7,None,4,9])
    s.tune(lambda f,d:sitar(f,max(d,.35)),12,.5,8,.5,.36,.35,'plate',.25,M=[0,1,4,5,7,8,7,5])
    th=['ge','na','te','na','ge','te','tin','na']
    for i,b in enumerate(np.arange(0,s.nb,.5)): s.p(tabla(th[i%8]),b,.48 if th[i%8]=='ge' else .34,.1,'room',.25)
    s.every(steel(2093,.3,2),2,1,.1,.5,'room'); s.w(dhol(),.22,.8); s.w(dhol('t'),.22,.4); s.done(.95,cut=3.62)
    e=Scene('s08'); e.w(sitar(hz(13),.9),3.75,.4,.3,'cave',.5); t=T(.5); e.w(whistle(hz(24),.5,0)*0+np.sin(phase(hz(30)*2**(-1.2*t/.5)))*env(.5,.02,.1),3.60,.16,0,'room'); e.done(.95)
# ================================================================= s09 NOTEBOOK: somebody whistling at a desk, a uke, finger snaps, and a wrong note on the lie
def s09():
    s=Scene('s09',118,even=4); U=[(0,4,7,9),(5,9,12,14),(7,11,14,17),(0,4,7,9)]
    for b in np.arange(0,s.nb,.5):
        c=U[int(b//2)%4]; 
        for k,q in enumerate(c if b%1==0 else c[::-1]): s.p(pluck(hz(17+q),.4,.75,.987,.2,1,9+k),b+k*.018,.2 if b%1==0 else .12,.35,'room')
    s.tune(lambda f,d:whistle(f,d,.8),29,0,14,.5,.3,-.2,'room',.4,M=[0,None,4,5,7,None,4,9,7,None,5,4,5,None,2,0]); s.every(snap(),2,1,.4,.2,'room',.4); s.every(pizz(hz(5),.3),2,0,.5); s.every(pizz(hz(0),.3),2,1,.45); s.done(.95,cut=3.32)
    e=Scene('s09'); t=T(.5); e.w(wahbone(hz(14),hz(21),.42),3.32,.42,0,'room'); e.w(wahbone(hz(12),hz(6),.5),3.76,.45,0,'room'); e.w(pizz(hz(-1),.5),4.02,.6); e.done(.95)
# ================================================================= s10 COLD: glass, air and a sub; the mains fail on "nahi"
def s10():
    s=Scene('s10',96); s.w(pad(ch(12,0,7,14,15),2.2,.25,.1,2600),0,.34,0,'hall',.5); s.w(np.sin(TAU*hz(-12)*T(2.2))*env(2.2,.1,.05),0,.45)
    for i,m in enumerate([0,3,5,7,3,8,7,5]): s.w(glass(hz(36+m),1.1),.1+i*.26,.2,-.6+i*.17,'hall',.6)
    for k in range(8): s.w(hat(.03),.1+k*.27,.07,.5)
    s.w(kick(.4,90,44,.2),.75,.6); s.w(kick(.4,90,44,.2),1.36,.6); s.done(1.,cut=2.23)
    e=Scene('s10'); t=T(.46); e.w(norm(saw(hz(12)*2**(-2.6*t/.46),.46,24))*env(.46,.001,.2),2.23,.2,0,'cave',.5); e.w(b808(hz(-10),.45),2.23,.6); e.done(1.)
# ================================================================= s11 MASCOT: slap bass and clavinet, three chords climbing for three new demands
def s11():
    s=Scene('s11',116,even=2); riff=[0,None,0,12,None,10,12,None, 3,None,5,None,6,5,3,None]
    for i,b in enumerate(np.arange(0,s.nb,.25)):
        tr=0 if s.t(b)<2.6 else 2 if s.t(b)<3.46 else 4 if s.t(b)<4.14 else 7; m=riff[i%16]
        if m is not None: s.p(slap(hz(m+tr),s.bt*.23),b,.5)
        if i%4 in (2,3): s.p(norm(bp(pluck(hz(24+tr+(10 if i%8<4 else 7)),.14,1,.97,.08,0,4),700,4500))*env(.14,.001,.02),b,.22,.4,'room')
    s.every(kick(.3,150,52),2,0,.75); s.every(kick(.3,150,52),2,.75,.5); s.every(snare(.2,200),2,1,.5,0,'room',.3); s.every(clap(),2,1,.25,.2,'room'); s.every(hat(.04),.25,0,.12,.35)
    s.tune(lambda f,d:brass(f,min(d,.2),bright=1.2),24,0,10,.5,.2,-.4,'plate',.2)
    for t,n in ((2.85,14),(3.77,16),(4.45,19)): stab(s,t,(n,n+4,n+7,n+12),.6,.16)
    s.done(.9)
# ================================================================= s12 NOIR TRAP: 808, choir, an unanswered phone
def s12():
    s=Scene('s12',140,even=2); s.w(choir(hz(0),1.7,'o',.15,.1),0,.26,-.3,'hall',.4); s.w(choir(hz(3),1.7,'o',.15,.1),0,.2,.3,'hall',.4); s.w(choir(hz(7),1.7,'u',.15,.1),0,.17,0,'hall',.4)
    for t,n,d in ((.02,-12,.7),(.91,-12,.22),(1.15,-9,.2),(1.5,-13,.34)): s.w(b808(hz(n),d),t,.75)
    k=0
    while k*.0555<1.8: s.w(hat(.03),k*.0555*(2 if k<14 else 1) if k<14 else .777+(k-14)*.0555,.1+.07*(k%4==0),.3); k+=1
    s.w(snare(.25,170),.71,.55,0,'plate'); s.w(snare(.25,170),1.5,.6,0,'plate')
    for i,m in enumerate([0,3,5,7,3]): s.w(piano(hz(24+m),.5,.5),.1+i*.3,.22,.4,'hall',.5)
    s.done(.95,cut=1.84); e=Scene('s12'); e.w(np.sin(TAU*hz(-12)*T(1.2))*env(1.2,.2,.1),1.86,.42); e.w(strings(hz(24),1.25,.8,.02,.3,3600),1.86,.15,0,'cave',.5); e.w(strings(hz(25),1.25,.9,.02,.3,3600),1.86,.13,.3,'cave',.5)
    e.w(choir(hz(-12),.6,'a',.01,.3),2.53,.5,0,'hall',.4); e.w(b808(hz(-13),.6),2.53,.8); e.done(.95)
# ================================================================= s13 INK again: the same crime jazz, now the whole big band, now HE is laughing
def s13():
    s=Scene('s13',150,even=2); walk=[0,3,5,6,7,10,12,10]
    for b in range(s.nb): s.p(upright(hz(walk[b%8]),s.bt*.9),b,.62)
    s.every(ride(.4),1,0,.17,.35); s.every(ride(.3),2,1.66,.12,.35); s.every(snare(.12,200,.3),2,1,.28,0,'room'); s.tune(lambda f,d:brass(f,d*.8,bright=.9),12,0,8,.5,.4,-.3,'plate',.3); s.tune(lambda f,d:brass(f,d*.8,bright=.9),19,0,8,.5,.22,.3,'plate',.3)
    stab(s,.70,(12,15,19),.7,.2); 
    for j in range(5): stab(s,1.61+j*.07,(12+j,16+j,19+j),.34+.05*j,.07)
    stab(s,1.95,(-12,0,12,16,22,27),1.15,.5); s.w(crash(1.6),1.95,.35,0,'plate'); s.w(kick(.5),1.95,.8); s.done(.92,cut=2.3)
    e=Scene('s13')
    for j in range(5): e.w(wahbone(hz(17-j),hz(13-j),.13),2.32+j*.142,.5-.03*j,(-1)**j*.3,'plate',.3); e.w(tom(110-j*9,.15),2.32+j*.142,.3)
    e.done(.95)
# ================================================================= s14 WATCHMAKER: ticking jewels, marimba, then the machine is exposed
def s14():
    s=Scene('s14',128,even=2)
    for k in range(int(s.L/.0586)): s.w(rim(.05)*.6+steel(5200+300*(k%3),.05,k%5)*.3,k*.0586,.05+.06*(k%4==0)+(.07 if k*.0586>2.04 else 0),(-1)**k*.5)
    s.tune(lambda f,d:marimba(f),24,0,16,.5,.42,-.2,'room',.3); s.tune(lambda f,d:marimba(f),12,.25,16,.5,.18,.4,'room',.3); s.every(kick(.25,110,50,.3),2,0,.55); s.w(pad(ch(12,0,7,10),1.9,1.2,.1,1800),.1,.2)
    for j in range(12): s.w(steel(hz(24+[0,3,7,10,12,15,19,22,24,27,31,34][j]),.7,j%4),2.04+j*.036,.15,-.8+j*.145,'plate',.5)
    s.w(b808(hz(-12),.6),2.06,.7); s.done(.95)
# ================================================================= s15 THE TURN: minor becomes major. Pencil arpeggio, then strings, horns, choir, drums: one layer per phrase
def s15():
    s=Scene('s15',124,even=4); W=dict(mat=.19,sh=.92,z=2.06,f=2.98,r=3.90,d=4.85,n=5.78); pr=[(0,0),(1.6,5),(3.2,-3),(4.6,0)]
    root=lambda t:[r for q,r in pr if t>=q][-1]
    for i,b in enumerate(np.arange(0,s.nb,.25)): 
        t=s.t(b); r=root(t); third=3 if r==-3 else 4; q=(0,7,12,12+third,19,12+third,12,7)[i%8]; g=.13+.16*min(1,t/4.5); s.p(pluck(hz(12+r+q),.5,.7,.994,.2,0,2),b,g,-.5+.125*(i%8),'plate',.3); 
        if t>2: s.p(super_(hz(24+r+q),s.bt*.22,2000+900*t),b,.05+.02*t,.5-.125*(i%8),'plate',.3)
    for (a,r),e in zip(pr,(1.6,3.2,4.6,6.24)):
        th=3 if r==-3 else 4
        if a>=1: 
            for q in (0,7,12+th,19): s.w(strings(hz(r+q+12),e-a,.15,.12,1,1800+700*a),a,.16+.03*a,(q-9)/14,'hall',.35)
        s.w(upright(hz(r-12 if r>0 else r),1.0),a,.6); 
        if a>=3: s.w(reese(hz(r-12 if r>=0 else r-0),e-a,420),a,.25)
    for t0 in (W['z'],W['f'],W['r']): s.w(taiko(60,.9),t0,.75,0,'hall',.3); s.w(tubular(hz(24),2.),t0,.16,.3,'hall',.5)
    s.tune(lambda f,d:brass(f,d,.03,.8),12,4,8,.5,.36,-.2,'hall',.35); 
    for b in np.arange(round(W['z']/s.bt),W['d']/s.bt,.5): s.p(shaker(),b,.2,.4); s.p(tom(80 if b%1==0 else 120,.2),b,.25,-.3)
    for k in range(9): s.w(snare(.1),4.30+k*.061,.1+.05*k,0,'plate')
    stab(s,W['d'],(0,12,16,19,24,28),1.2,.9); s.w(crash(2),W['d'],.42,0,'hall'); s.w(b808(hz(-12),.9),W['d'],.85)
    for q,v in ((12,'a'),(16,'a'),(19,'a'),(24,'o')): s.w(choir(hz(q),1.35,v,.05,.1),W['d'],.24,(q-18)/10,'hall',.4)
    for b in np.arange(round(W['d']/s.bt*2)/2,s.nb,1): s.p(kick(),b,.8); s.p(clap(),b+.5,.25,0,'plate')
    for j,m in enumerate((24,28,31,36)): s.w(brass(hz(m-12),.3,.01,1.4),5.42+j*.12,.4,-.3+.2*j,'hall',.3)
    s.w(crash(1.5),5.88,.35); s.w(taiko(48),5.88,.9); s.done(.95)
# ================================================================= s16 CLAY: marimba with thumbs, mouth pops, a bassoon walking badly
def s16():
    s=Scene('s16',132,even=2); s.tune(lambda f,d:marimba(f,.35),24,0,12,.5,.5,-.2,'room',.3)
    for b in range(s.nb): s.p(bassoon(hz([0,7,5,7,9,7][b%6]),s.bt*.55),b,.42,.2,'room')
    pop=lambda f:norm(np.sin(phase(f*(.5+1.6*np.clip(T(.06)/.06,0,1)**2)))*env(.06,.002,.01)); s.every(lambda b:pop(340 if b%2<1 else 480),.5,.5,.32,-.3,'room'); s.every(woodblk(820),1,.5,.28,.4,'room'); s.every(brush(.1),1,0,.25)
    s.w(chip(hz(48),.09,.5),1.13,.16); s.w(glock(hz(40)),1.86,.3,0,'room'); s.w(glock(hz(43)),2.0,.3,0,'room'); s.w(glock(hz(48)),2.16,.34,0,'room'); s.done(.95)
# ================================================================= s17 FIVE BANDS IN FIVE BEATS over one four-on-the-floor; "sab" = all five at once
def s17():
    s=Scene('s17',126,even=4); cut=[0,.76,1.52,2.39,2.99,4.04]; 
    for b in np.arange(0,s.nb,1): s.p(kick(),b,.75); s.p(hat(.18,1),b+.5,.14,.2)
    s.every(clap(),2,1,.35,0,'plate'); prog=[0,5,-3,7]
    for b in np.arange(0,s.nb,.5): s.p(sat(lp(saw(hz(prog[int(b//2)%4]-12 if prog[int(b//2)%4]>2 else prog[int(b//2)%4]),s.bt*.4,40),500+60*b),2),b,.4 if b%1 else .22)
    V=[lambda f,d:brass(f,d*.8,mute=3),lambda f,d:sitar(f,.4),lambda f,d:toypiano(f),lambda f,d:marimba(f),lambda f,d:super_(f,d,4200)]; O=[24,12,24,24,24]; G=[.4,.5,.5,.5,.42]
    for i in range(int(s.nb*2)):
        b=i*.5; t=s.t(b); m=MAJ[i%16]
        if m is None: continue
        k=[j for j,c in enumerate(cut) if t>=c-.02][-1]
        for j in ([k] if k<5 else range(5)): s.p(V[j](hz(O[j]+m),s.bt*.45),b,G[j]*(1 if k<5 else .5),(-.6+.3*j) if k==5 else 0,'plate',.22)
    for j,t in enumerate((.18,.83,1.59,2.47,3.05)): stab(s,t,(12+[0,2,4,5,7][j],16+[0,2,4,5,7][j],19+[0,2,4,5,7][j]),.5,.14)
    for t,q in ((4.14,(0,12,16,19)),(4.72,(5,17,21,24)),(5.0,(7,19,23,26)),(5.34,(0,12,16,19,24))): stab(s,t,q,.85,.26); s.w(kick(),t,.6)
    s.w(crash(1.5),4.14,.3,0,'plate'); s.w(crash(1.5),5.0,.35,0,'plate'); s.done(.88)
# ================================================================= s18 SILENT FILM: tack piano from a cracked cylinder; the film jams, then melts
def s18():
    s=Scene('s18',172,even=2); prog=[(0,3,7),(0,3,7),(-5,-1,2),(0,3,7)]
    for b in range(s.nb):
        c=prog[(b//2)%4]
        if b%2==0: s.p(piano(hz(c[0]),.3,.8,1),b,.5)
        else:
            for q in c: s.p(piano(hz(q+12),.2,.8,1),b,.24)
    s.tune(lambda f,d:piano(f,.35,.9,1),24,0,17,.5,.42,0,None); y=s.bus.out()[:,:int(s.L*SR)]
    n=y.shape[1]; t=np.arange(n)/SR; stick=2.49; tt=np.where(t<stick,t+.0022*np.sin(TAU*1.15*t)+.0006*np.sin(TAU*9*t),stick-.11+((t-stick)%.11)*np.clip(1-(t-stick)*1.3,.3,1)); idx=np.clip(tt*SR,0,n-1); m=np.interp(idx,np.arange(n),y.mean(0)); m=bp(m,320,3000,2); m=sat(norm(m),2.2)*.55
    r=np.random.default_rng(4); cr=np.zeros(n); 
    for p in r.integers(0,n-80,170): cr[p:p+12]+=r.uniform(-1,1)*np.hanning(12)
    hiss=bp(noise(s.L+.01,41)[:n],1800,6500)*.018; rot=np.sin(TAU*1.15*t)*.5+.5; m=(m+cr*.2+hiss*(1+rot))*np.concatenate([np.linspace(0,1,6000),np.ones(n-12000),np.linspace(1,0,6000)]); MIX.add(m,s.a,.8)
# ================================================================= s19 THE DROP: nothing... a heart... the air leaves the room... and the whole orchestra
def s19():
    s=Scene('s19',90); H=1.60
    for t0 in (.18,.62,1.06): s.w(taiko(46,.4),t0,.42); s.w(taiko(42,.4),t0+.17,.28)
    s.w(np.sin(TAU*hz(24)*T(1.2))*env(1.2,.9,.02)*.5,.36,.1,0,'cave',.6); s.w(piano(hz(24),1.2,.3),.38,.3,0,'cave',.7); s.done(1.,cut=H-.2)
    e=Scene('s19',100,tail=.05); 
    for n,g in ((-24,.7),(-12,.9),(0,.8),(4,.5),(7,.5),(12,.6),(16,.4)): e.w(brass(hz(n),1.15,.008,1.5),H,g*.62,(n%12)/12-.3,'hall',.35)
    e.w(b808(hz(-24)*2,1.8,0,3),H,1.0); e.w(taiko(40,1.6),H,1.2,0,'hall',.4); e.w(crash(2.4),H,.5,0,'hall'); 
    for q,v in ((0,'a'),(7,'a'),(12,'a'),(16,'a'),(24,'o')): e.w(choir(hz(q),2.6,v,.02,.5),H,.3,(q-12)/14,'hall',.45)
    for j,t in enumerate((1.83,1.89,1.98,2.07)): e.w(taiko(58-4*j,.5),t,.6,-.5+.33*j,'hall',.3); e.w(brass(hz((4,5,7,9)[j]+12),.16,.004,1.4),t,.4,0,'hall',.3)
    e.w(taiko(44,1.),2.18,1.,0,'hall',.35); stab(e,2.18,(-12,0,12,16,19,24),1.1,.5)
    for i,m in enumerate([0,None,4,5,7,None,4,9,7,None,5,4]):
        t=2.45+i*.15
        if m is None or t>4.1: continue
        e.w(brass(hz(12+m),.17,.005,1.1),t,.42,-.3,'hall',.35); e.w(super_(hz(24+m),.17,6000),t,.2,.3,'hall',.35); e.w(tubular(hz(24+m),1.4),t,.1,0,'hall',.4)
    for k,t in enumerate(np.arange(2.45,4.2,.3)): e.w(kick(.4,170,44),t,.9); e.w(taiko(70,.3),t+.15,.35,.4); e.w(reese(hz([0,0,5,5,7,7][k%6]-12),.28,700),t,.34)
    e.w(crash(1.5),3.10,.3,0,'plate'); stab(e,3.44,(0,12,16,19,24),.8,.6); e.done(1.0)
# ================================================================= s20 ARCADE: bonus round. The counter is a drum roll; the shutter is the last snare
def s20():
    s=Scene('s20',150,even=2); s.tune(lambda f,d:chip(f,d,.25,.3),24,0,12,.5,.28,-.2,None)
    for i,b in enumerate(np.arange(0,2.3/s.bt,.25)): s.p(chip(hz(12+(0,4,7,12)[i%4]+[0,5,7,0][int(b//2)%4]),s.bt*.22,.5),b,.12,.4)
    for b in np.arange(0,2.3/s.bt,.5): s.p(chiptri(hz([0,5,7,0][int(b//2)%4]),s.bt*.42),b,.45)
    s.every(chipnoise(.08,3000,.03),1,0,.3,b1=2.3/s.bt); s.every(chipnoise(.12,11000,.05),2,1,.32,b1=2.3/s.bt)
    for k in range(50): s.w(chip(hz(24+k*.5),.02,.5),1.59+.67*np.sqrt((k+1)/50*1.0),.12,-.4+k*.016)
    for t,n in ((.72,36),(.78,43)): s.w(chip(hz(n),.09 if n<40 else .35,.5),t,.28)
    for j,n in enumerate((12,10,9,7,5)): s.w(chip(hz(n),.1,.5,1),2.48+j*.09,.26)
    for j,n in enumerate((24,28,31,36)): s.w(chip(hz(n),.09 if j<3 else .3,.25,.6),3.0+j*.08,.28,.1)
    s.done(.8,ring=.03)
# ================================================================= s21 BAZAAR: a wedding band that learnt one tune: dhol, cheap brass, bells
def s21():
    s=Scene('s21',140,even=2); pat=['d','t','t','d','t','d','t','t']
    for i,b in enumerate(np.arange(0,s.nb,.25)): s.p(dhol(pat[i%8],.22),b,.62 if pat[i%8]=='d' else .34,-.2 if i%2 else .2,'room',.2)
    for det in (0,.18,-.22): s.tune(lambda f,d,k=det:brass(f*2**(k/12),d*.85,.015,1.5),12+(12 if det==.18 else 0),0,12,.5,.28,det*3,'room',.3)
    s.every(steel(2400,.14,3),.5,.25,.12,.6); s.every(crash(.35),1,0,.12,-.4); s.done(.9)
# ================================================================= s22 THE QUESTION: nine notes, nine instruments, one per world; then "built" vs "renamed"
def s22():
    s=Scene('s22',124); s.w(taiko(44,1.2),.21,1.0,0,'hall',.4); stab(s,.21,(0,6,12,18),.9,.5); 
    for b,t in enumerate((.62,.82,1.0,1.15)): s.w(pizz(hz((12,11,10,9)[b]),.4),t,.5,0,'hall',.4)
    V=[lambda f:brass(f,.2,mute=3),lambda f:piano(f/2,.5,.4),lambda f:chip(f,.1,.25),lambda f:toypiano(f),lambda f:whistle(f,.14),lambda f:glass(f),lambda f:marimba(f),lambda f:pluck(f,.4,.7),lambda f:tubular(f,1.)]
    for i,m in enumerate([0,3,5,7,3,8,7,5,12]): s.w(V[i](hz(24+m)),1.29+i*.099,.42,-.6+i*.15,'room',.3); s.w(kick(.15,130,60),1.29+i*.099,.4)
    for j,n in enumerate((0,4,7,12,16,19,24)): s.w(strings(hz(12+n),.8-.06*j,.05,.06,1,3800),2.22+j*.06,.24,-.5+j*.16,'hall',.3)
    stab(s,2.74,(0,12,16,19,24),.95,.36); s.w(kick(),2.74,.8); s.w(crash(.8),2.74,.25)
    for t in (3.13,3.31,3.45,3.75): s.w(wahbone(hz(16 if t<3.4 else 14),hz(11),.15),t,.42,.2,'room'); s.w(clap(),t,.3)
    s.w(taiko(42,1.),3.87,1.,0,'hall',.4); stab(s,3.87,(0,6,12,18,24),.9,.5); s.w(choir(hz(12),.55,'a',.02,.05),3.87,.3); s.done(.95)
# ================================================================= s23 HOME: every band plays the tune together, in major; the bolt; the last bell
def s23():
    s=Scene('s23',128,even=2); E1=3.1; prog=[0,7,-3,5]
    for b in np.arange(0,E1/s.bt,.5):
        if b%1==0: s.p(kick(),b,.75)
        r=prog[int(b//2)%4]; s.p(sat(lp(saw(hz(r-12 if r>2 else r),s.bt*.42,40),900),2),b,.4 if b%1 else .2); s.p(hat(.16 if b%1 else .04,1 if b%1 else 0),b,.14,.25)
        if int(b*2)%4==2: s.p(clap(),b,.36,0,'plate'); s.p(snare(),b,.3)
    for f,o,g,pn in ((lambda f,d:brass(f,d*.85,.01,1.1),12,.34,-.4),(lambda f,d:chip(f,d*.8,.25),24,.1,.5),(lambda f,d:marimba(f),24,.3,.2),(lambda f,d:super_(f,d,5000),24,.16,0)): s.tune(f,o,0,13,.5,g,pn,'plate',.25)
    for j in range(4): s.w(chip(hz(36+(0,4,7,12)[j]),.06,.5),1.74+j*.09,.2)
    for j,t in enumerate((2.23,2.29,2.35,2.41)): stab(s,t,(12+(0,4,7,12)[j],19+(0,4,7,12)[j]),.6,.12)
    s.w(crash(1.),2.24,.3,0,'plate'); s.done(.92,cut=E1-.2)
    e=Scene('s23',128); e.w(taiko(42,1.4),E1,1.1,0,'hall',.4); e.w(b808(hz(-12),1.6),E1,.9); e.w(crash(2.4),E1,.42,0,'hall'); stab(e,E1,(-12,0,12,16,19,24,28),1.2,.9)
    for q,v in ((0,'a'),(12,'a'),(16,'a'),(19,'a')): e.w(choir(hz(q),2.1,v,.03,.9),E1,.28,(q-10)/12,'hall',.5)
    for i,m in enumerate([0,4,5,7,4,9,7,12]): e.w(glock(hz(36+m),1.2),3.5+i*.17,.2,-.5+i*.14,'hall',.5); e.w(pluck(hz(24+m),.8,.7),3.5+i*.17,.2,.4-i*.1,'hall',.4)
    e.w(tubular(hz(12),2.4),5.0,.4,0,'hall',.5); e.w(taiko(46,.8),5.0,.6,0,'hall',.4); e.w(upright(hz(0),.9),5.0,.5); MIX.add(e.bus.out()*np.concatenate([np.ones(int(5.1*SR)),np.linspace(1,0,int(.4*SR)),np.zeros(e.bus.n-int(5.1*SR)-int(.4*SR))]),e.a,.95)
if __name__=='__main__':
    import time
    for f in (s01,s02,s03,s04,s05,s06,s07,s08,s09,s10,s11,s12,s13,s14,s15,s16,s17,s18,s19,s20,s21,s22,s23):
        t=time.time(); f(); a,b=SC[f.__name__]; y=MIX.d[:,int(a*SR):int(b*SR)]; print(f.__name__,round(time.time()-t,1),'s  rms',round(20*np.log10(np.sqrt(np.mean(y**2))+1e-9),1),'peak',round(float(np.max(np.abs(y))),2),flush=True)
    np.save('music.npy',MIX.d[:,:int(DUR*SR)].astype(np.float32))
