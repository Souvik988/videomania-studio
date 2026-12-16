"""elc01 - THE SCORE of "Khaali Dabba". One tune: the four syllables the market shouts at him, KHA-LI DAB-BA. It starts as a taunt on a
   muted trombone and a hollow cardboard box, and is re-dressed by every turn of the story until the whole city plays it in a major key.
   Every section is an exact number of beats long, so each cut of the film lands on a beat. Key: D. Minor until the city lights up (43.7),
   a short major promise, and major for good once the system works (65.6). Silence is written in: 3.34, 16.4, 60.40, 77.6, 104.75, 141.6, 167.3."""
import numpy as np, sys
from functools import lru_cache
from synth import *
import synth as S
DUR=168.2667; MIX=Bus(DUR+5)
for n in ('brass','strings','spicc','piano','marimba','glock','sitar','upright','pizz','reed','bassoon','choir','b808','super_','vibes','whistle','tubular','toypiano','pad','slap','steel','taiko'):
    f=getattr(S,n)
    if n!='pad': globals()[n]=lru_cache(None)(f)
def pad(fs,d,a=.5,r=.7,bright=1500): return norm(sum(strings(f,d,a,r,.6,bright) for f in fs))
K_,SN,CL,HT,HO,SH,RI=kick(),snare(),clap(),hat(),hat(.22,1),shaker(),rim(); DD,DT=dhol('d'),dhol('t'); NA,TE,TI,GE=[tabla(k) for k in('na','te','tin','ge')]; CR=crash(); 
def box(f=150,d=.22,hard=.6):
    """a hollow cardboard box, hit with the flat of the hand: two air modes, a paper slap"""
    t=T(d); y=np.sin(phase(f*(1+.35*np.exp(-t/.012))))*np.exp(-t/.055)+.55*np.sin(TAU*f*1.83*t)*np.exp(-t/.03)+.3*np.sin(TAU*f*2.7*t)*np.exp(-t/.018); n=bp(noise(d,int(f)),500,3800)*np.exp(-t/.011)*hard; return norm(y+n)
B1,B2,B3=box(118,.26),box(176,.2),box(250,.16,.9)
MIN=dict(hook=(7,8,5,3),tail=(5,3,2,0),sc=(0,2,3,5,7,8,10)); MAJ=dict(hook=(7,9,5,4),tail=(5,7,9,12),sc=(0,2,4,5,7,9,11))
HK=((0,0),(.75,1),(1.5,2),(2.5,3)); TL=((4,0),(4.75,1),(5.5,2),(6.5,3))          # kha . li . dab . ba | answer
class Sec:
    def __init__(s,a,b,beats,maj=0): s.a,s.L,s.nb=a,b-a,beats; s.bt=s.L/beats; s.bus=Bus(s.L+4); s.M=MAJ if maj else MIN
    def p(s,x,b,g=1,pan=0,send=None,sg=.25): s.bus.add(x,b*s.bt,g,pan,send,sg)
    def w(s,x,t,g=1,pan=0,send=None,sg=.25): s.bus.add(x,t-s.a,g,pan,send,sg)      # absolute film time
    def pat(s,x,str_,g=.4,step=.5,pan=0,send=None,sg=.2,b0=0,b1=None,hum=.0):
        b1=b1 or s.nb; n=int(round((b1-b0)/step)); r=np.random.default_rng(len(str_)+int(g*100))
        for i in range(n):
            c=str_[i%len(str_)]
            if c in '.-': continue
            v={'x':1,'X':1.3,'o':.55,',':.3}[c]; s.p(x[i%len(x)] if isinstance(x,list) else x,b0+i*step+r.normal(0,hum),g*v,pan,send,sg)
    def hook(s,f,oct=12,b0=0,g=.35,reps=1,pan=0,send='room',sg=.3,tail=1,len_=.9,step=8,speed=1,M=None):
        M=M or s.M
        for k in range(reps):
            for src,notes in ((HK,M['hook']),)+(((TL,M['tail']),) if tail else ()):
                for j,(b,i) in enumerate(src):
                    nx=src[j+1][0] if j<3 else src[0][0]+4; bb=b0+k*step+b/speed
                    if bb<s.nb-.02: s.p(f(hz(notes[i]+oct),round((nx-b)/speed*s.bt*len_,4)),bb,g,pan,send,sg)
    def bass(s,f,line,g=.5,step=1,oct=-12,len_=.9,b0=0,b1=None):
        b1=b1 or s.nb; n=int((b1-b0)/step+.01)
        for i in range(n):
            q=line[i%len(line)]
            if q is not None: s.p(f(hz(q+oct),round(step*s.bt*len_,4)),b0+i*step,g)
    def chord(s,f,notes,b,beats,g=.3,send='hall',sg=.35,**k): s.p(f([hz(n) for n in notes],beats*s.bt,**k),b,g,0,send,sg)
    def hit(s,t,n=(-12,0,7,12),g=.8,d=.4,big=0):
        s.w(K_,t,.8*g); s.w(taiko(58,1.1),t,.6*g,0,'hall',.2)
        for i,q in enumerate(n): s.w(brass(hz(q),d,.008,1.3),t,.5*g/len(n)**.5,(i/(len(n)-1)-.5) if len(n)>1 else 0,'plate',.35)
        if big: s.w(CR,t,.3*g,0,'hall',.3); s.w(b808(hz(-12),1.3,0),t,.6*g)
    def rise(s,t0,t1,g=.3,f0=0,f1=24):
        d=t1-t0; t=T(d); u=t/d; y=sum(saw(hz(f0)*2**((f1-f0)/12*u**1.5),d,20,k) for k in(-12,9))*u**2; s.w(norm(hp(y+noise(d,77)*.4*u**3,180))*env(d,.02,.006),t0,g,0,'plate',.2)
    def roll(s,t0,t1,g=.4,rate=15):
        n=int((t1-t0)*rate)
        for i in range(n): s.w(SN,t0+i/rate,g*(.15+.85*(i/n)**1.6),.1*(-1)**i)
    def done(s,g=1.,ring=.6,cut=None):
        y=s.bus.out(); n=int(s.L*SR); f=np.zeros(y.shape[1]); f[:n]=1; m=min(int(ring*SR),len(f)-n); f[n:n+m]=np.linspace(1,0,m)**2*.7
        if cut: c=int((cut-s.a)*SR); f[c:]=0; f[c-400:c]*=np.linspace(1,0,400)
        MIX.add(y*f,s.a,g)
        s.f=f
    def after(s,x,t,g,pan=0,send='cave',sg=.6): b=Bus(5); b.add(x,0,g,pan,send,sg); MIX.add(b.out(),t)
def drone(d,n=-12,g=1): return norm(lp(saw(hz(n),d,40,-7)+saw(hz(n),d,40,8)+.5*saw(hz(n+7),d,30,3),260))*env(d,.4,.4)*g
def bowed(n,d): t=T(d); return norm(sum(np.sin(TAU*hz(n)*r*t)*q for r,q in((1,1),(1.42,.6),(2.31,.5),(3.83,.3))))*env(d,d*.55,d*.3)
wah=lru_cache(None)(lambda f,d: brass(f,d,.02,1.1,mute=3.4))

# ========================= 0 : 0.00-3.83  the biggest shop, and a question: pulse, low strings, boxes; stops dead on "nahi hai"
s=Sec(0,3.83,8); s.hit(0,(-12,0,12,15,19),1,.9,1); s.pat(B1,'x..x..x.',.7); s.pat(B2,'..x..x.x',.45,pan=.3); s.pat(B3,'.o.o.o.o',.3,pan=-.3); s.bass(b808,[0,None,0,None,-2,None,-4,None],.6,.5)
s.hook(wah,12,0,.5,1,-.15,'plate'); s.pat([spicc(hz(q+12),.14) for q in(0,0,3,0,0,5,0,7)],'xoxoxoxo',.26,.25,.25,'room'); s.pat(HT,'.x.x',.22,.5,.3); s.rise(2.0,3.3,.22); s.done(.9,cut=3.34); s.after(pizz(hz(12),.6),3.42,.55); s.after(pizz(hz(11),.6),3.6,.5)
# ========================= 1 : 3.83-6.10  only boxes on the shelf: an orchestra of cardboard
s=Sec(3.83,6.1,6); s.pat(B1,'x..x..',.8,send='room'); s.pat(B2,'.x..xx',.55,pan=-.4,send='room'); s.pat(B3,'oxoxox',.35,.25,.4,'room'); s.hook(lambda f,d:pizz(f,.4),12,0,.6,1,0,'room',tail=0,speed=1.2); s.hook(lambda f,d:marimba(f*2,.4),12,0,.3,1,.3,'room',tail=0,speed=1.2); s.w(tubular(hz(12),2),5.3,.22,0,'cave',.5); s.rise(5.2,6.1,.35); s.done(.95)
# ========================= 2 : 6.10-9.37  and yet, three hundred a day: the film opens its chest
s=Sec(6.1,9.37,8); s.hit(6.1,(-12,0,7,12,15),.9,.3,1); s.pat(DD,'x..x..x.',.75); s.pat(DT,'..xx.x.x',.45,pan=.3); s.pat(K_,'x...x...',.6); s.pat(CL,'..x...x.',.45,send='plate'); s.pat(HT,'xxxx',.2,.25,.3); s.bass(b808,[0,0,None,3,5,None,3,-2],.6,.5)
s.hook(lambda f,d:brass(f,d,.01,1.3),12,0,.55,1,-.2,'plate'); s.hook(lambda f,d:strings(f*2,d,.02,.1,1,5000),12,0,.4,1,.3,'hall'); s.hit(7.28,(-24,-12,0,7),1.1,.7,1); s.p(pad([hz(q) for q in(0,7,12,15)],s.bt*4),4,.3,0,'hall'); s.done(.95,ring=.25)
# ========================= 3 : 9.37-14.45  two years back: a harmonium with no money
s=Sec(9.37,14.45,10); s.p(drone(5.2),0,.35); 
for b,n,l in((0,7,1.4),(1.5,8,.5),(2,5,1),(3,3,1.6)): s.p(reed(hz(n+12),l*s.bt),b,.36,-.1,'room',.4)
for i,t in enumerate((10.62,)): s.w(glock(hz(36),1),t,.2,0,'cave',.6)
for i in range(9): s.w([B1,B3,B2][i%3],11.82+i*.236,.35+.03*i,-.5+i*.12,'room'); s.w(pizz(hz(MIN['sc'][i%7]+12+12*(i//7)),.35),11.82+i*.236,.42,.2,'room')
s.hit(13.95,(0,7,12),.35,.2); s.w(wah(hz(3+12),.45),14.05,.25,.2,'room'); s.done(.85)
# ========================= 4 : 14.45-17.57  comic: bassoon on tiptoe, two fingers, a hold
s=Sec(14.45,17.57,6); s.bass(lambda f,d:bassoon(f*2,.2),[0,None,7,None,0,None,7,6],.55,.5,0,b1=4); s.pat(TE,'.x.x',.3,.5,b1=4); s.hook(lambda f,d:pizz(f,.3),24,0,.35,1,.3,'room',tail=0,speed=1.15); s.w(snap(),16.62,.6,-.3,'room'); s.w(snap(),17.02,.6,.3,'room'); s.w(whistle(hz(31),.35,-5),17.08,.16,0,'room'); s.done(.85,ring=.15)
# ========================= 5 : 17.57-20.11  the run: dhol, sitar, 168 bpm
s=Sec(17.57,20.11,8); s.pat(DD,'x..x..x.',.85); s.pat(DT,'.xx.xx.x',.5,pan=.3); s.pat(K_,'x.x.',.6); s.pat(SH,'xxxx',.25,.25,-.3); s.bass(slap,[0,0,12,0,3,3,5,7],.5,.5); s.hook(lambda f,d:sitar(f,min(.5,d+.1)),24,0,.5,1,.2,'room'); s.pat([spicc(hz(q),.12) for q in(12,19,15,19,17,20,19,15)],'xxxx',.3,.25,-.3,'room'); s.done(.95,ring=.1)
# ========================= 6 : 20.11-23.14  the taunt: the tune, sung by a trombone that is laughing
s=Sec(20.11,23.14,6); s.bass(lambda f,d:brass(f,.2,.01,.7),[0,-5,0,-5,0,-5],.45,1,0); s.pat(B2,'.x.x',.5,.5,b1=3.4); s.pat(B1,'x.x.',.5,.5,b1=3.4)
for i in range(6): s.w(S.wahbone(hz(19-i%3),hz(15-i%3),.17),20.25+i*.22,.4,(-1)**i*.5,'room')
for t,a in((21.87,(7,8)),(22.24,(5,3))): s.w(wah(hz(a[0]+12),.18),t,.6,-.1,'plate'); s.w(wah(hz(a[1]+12),.3),t+.18,.6,.1,'plate')
s.hit(21.94,(-12,0,6),.8,.25); s.hit(22.3,(-13,-1,5),.8,.3); s.w(S.wahbone(hz(12),hz(6),.6),22.5,.35,0,'room'); s.done(.95,ring=.2)
# ========================= 7 : 23.14-25.80  a whole day in two seconds: the run again, winding down like a toy
s=Sec(23.14,25.8,8)
for i in range(26): t=23.14+2.5*(i/26)**1.35; s.w([DD,DT,B2,DT][i%4],t,.55*(1-i/60),.2*(-1)**i); s.w(sitar(hz([0,3,5,7,8,7,5,3][i%8]+24-(i//9)*2),.3),t,.34*(1-i/50),-.2,'room')
s.p(drone(2.7),0,.3); s.done(.9,ring=.2)
# ========================= 8 : 25.80-29.30  three plucks for three notes; Papa
s=Sec(25.8,29.3,6)
for i,t in enumerate((25.92,26.1,26.28)): s.w(pluck(hz((12,10,7)[i]),1.2,.5),t,.6,0,'cave',.5)
s.w(strings(hz(0),2.6,.6,.8),26.8,.3,-.3,'hall',.5); s.w(strings(hz(7),2.6,.7,.8),26.8,.22,.3,'hall',.5)
for t,n,d in((26.97,7,.8),(27.85,8,.45),(28.35,5,.5),(28.9,3,.7)): s.w(reed(hz(n+12),d),t,.32,.1,'hall',.5)
s.done(.85,ring=.8)
# ========================= 9 : 29.30-32.40  tired legs: the chase with a limp
s=Sec(29.3,32.4,6); s.pat(DD,'x..x.o..',.5); s.pat(DT,'...o..o.',.3); s.pat(TE,'.o.o',.25); s.bass(upright,[0,None,0,-2,-4,None],.6,1,0); s.hook(lambda f,d:sitar(f,d+.15),12,0,.35,1,0,'room',tail=0,speed=.9); s.w(theremin(hz(14),.9,hz(26)),31.5,.2,.2,'room'); s.done(.85,ring=.1)
# ========================= 10 : 32.40-35.90  nobody there: the floor goes
s=Sec(32.4,35.9,6); s.w(bowed(13,2.4),32.4,.4,-.4,'cave',.7); s.w(bowed(6,2.6),32.5,.4,.4,'cave',.7); s.w(b808(hz(-12),2.0,-3),32.45,.7); s.w(taiko(44,1.5),32.45,.7,0,'cave',.5); s.w(drone(3.4,-13),32.4,.4)
for t,n in((33.72,19),(34.1,15),(34.62,20),(35.1,14),(35.45,12)): s.w(piano(hz(n),1.6,.2),t,.34,0,'cave',.6)
s.done(.9,ring=1.2)
# ========================= 11 : 35.90-39.72  he counts: a clock, then the pulse of an idea
s=Sec(35.9,39.72,8); s.pat(RI,'x.o.',.3,.5,.4,'room'); s.pat([spicc(hz(q+12),.12) for q in(0,3,7,3,0,3,8,3)],'xoxo',.3,.25,-.2,'room',b0=2); s.bass(b808,[0,None,0,0,-4,None,-2,-2],.5,1); s.pat(K_,'x.o.x.o.',.4,.25,b0=3); s.hit(37.72,(-12,0,7,12),.9,.5); s.hit(38.78,(-8,-4,3,8),.9,.5); s.p(pad([hz(q) for q in(3,8,12)],s.bt*4),4.2,.25,0,'hall'); s.done(.9,ring=.3)
# ========================= 12 : 39.72-43.75  one strange thing: celesta and held breath
s=Sec(39.72,43.75,8); s.p(pad([hz(q) for q in(0,7,10,14)],4.2,1,1),0,.28,0,'hall',.5)
for i,n in enumerate((19,20,17,15,17,15,14,12)): s.p(glock(hz(n+12),1.2),i*.5+.2,.2,-.4+.1*i,'cave',.5); s.p(vibes(hz(n+12),1),i*.5+.2,.18,.4-.1*i,'cave',.4)
for i,t in enumerate((41.4,42.1,42.86)): s.w(B1,t,.45,0,'cave',.4); s.w(pizz(hz((0,-2,-4)[i]),.6),t,.55,0,'room')
s.rise(42.9,43.75,.3,0,12); s.done(.9,ring=.3)
# ========================= 13 : 43.75-45.76  the city has everything: first major chord of the film
s=Sec(43.75,45.76,4,1); s.p(pad([hz(q) for q in(-12,0,7,12,16,19)],2.6,.25,.6,3600),0,.6,0,'hall',.5); s.p(choir(hz(12),2.4,'a',.3,.6),0,.28,-.3,'hall',.6); s.p(choir(hz(16),2.4,'a',.3,.6),0,.24,.3,'hall',.6); s.hit(44.46,(-12,0,4,7,12),.8,1.1,1)
for i in range(16): s.w(glock(hz((24,28,31,36)[i%4]+12*(i//8)),.6),44.46+i*.07,.13,-.8+i*.1,'plate',.4)
for j,(b,i) in enumerate(HK): s.p(brass(hz(MAJ['hook'][i]+12),.5),b*.95,.4,0,'hall',.4)
s.done(.95,ring=.5)
# ========================= 14 : 45.76-51.72  work starts: light feet, tabla, sitar, hope in the bass
s=Sec(45.76,51.72,12,1); s.pat(K_,'x..x..x.',.55); s.pat(SN,'..x.',.24,1,0,'room',b0=0); s.pat([NA,TE,TI,TE],'x.xx.xx.',.42,.5,.3,'room'); s.pat(GE,'x...x.x.',.45,.5,-.2); s.pat(SH,'oxox',.2,.25,-.4); s.bass(upright,[0,0,7,5,-5,-5,0,2],.6,.5,0,.85); s.hook(lambda f,d:sitar(f,d+.15),24,0,.42,1,.15,'room'); s.hook(lambda f,d:marimba(f,.4),24,0,.25,2,-.4,'room')
s.hook(lambda f,d:strings(f,d,.06,.12),24,8,.34,1,0,'hall'); s.p(pad([hz(q) for q in(0,4,7,14)],s.bt*4),8,.22,0,'hall'); s.w(glock(hz(36),.8),46.22,.22,.2,'plate'); s.hit(48.46,(-12,0,7),.4,.2); s.hit(49.68,(0,4,7,12),.45,.25); s.roll(51.1,51.7,.3); s.done(.9,ring=.1)
# ========================= 15 : 51.72-55.26  the showroom laughs in a minor oom-pah; then one box, alone
s=Sec(51.72,55.26,8); s.bass(lambda f,d:brass(f,.22,.01,.8),[-12,None,-5,None],.6,.5,0,b1=3.2); s.pat(strings(hz(15),.16,.005,.06),'.x.x',.3,.5,b1=3.2)
for i in range(5): s.w(S.wahbone(hz(12-i),hz(7-i),.2),52.2+i*.15,.42,(-1)**i*.4,'hall')
for t,n,d in((52.94,7,.16),(53.1,8,.2),(53.3,5,.2),(53.5,3,.45)): s.w(wah(hz(n+12),d),t,.6,0,'plate')
for i,t in enumerate((53.7,54.0,54.2,54.5)): s.w([B1,B2,B3,B1][i],t,.6-.1*i,.3-.2*i,'cave',.5)
s.w(drone(1.6,-12),53.8,.3); s.w(reed(hz(12),.9),54.4,.22,0,'hall',.5); s.done(.95,ring=.6)
# ========================= 16 : 55.26-59.64  one man says yes; dust
s=Sec(55.26,59.64,8,1); s.p(pad([hz(q) for q in(0,4,9)],2.2),0,.28,0,'hall')
for i,(b,n) in enumerate(((0,7),(.75,9),(1.5,5),(2.5,4))): s.p(reed(hz(n+12),s.bt*(.9 if i<3 else 1.3)),b,.36,.1,'room',.3)
s.pat(RI,'x.o.',.22,.5,.5,'cave',b0=3); s.p(pad([hz(q) for q in(-3,0,4)],3.2,.8,.8),3.5,.24,0,'hall'); 
for i in range(6): s.w(upright(hz((0,0,-3,-3,-5,-5)[i]),.4),57.05+i*.42,.45)
s.w(whistle(hz(28),.5,3),58.6,.12,.3,'hall'); s.w(glock(hz(31),1),59.1,.18,0,'cave',.5); s.done(.85,ring=.4)
# ========================= 17 : 59.64-60.45  three suns, then nothing at all, so that one ting can be heard
s=Sec(59.64,60.44,3)
for i in range(3): s.p(taiko(60+i*8,.5),i,.6+.15*i,0,'hall'); s.p(strings(hz(12+i*4),.25,.02,.05),i,.4,0,'hall'); s.p(vibes(hz(24+i*4),.5),i,.3,0,'hall')
s.done(1.,ring=.03,cut=60.40)
# ========================= 18 : 61.10-65.64  the first order: everyone runs, this time with a tune
s=Sec(61.1,65.64,12,1); s.pat(DD,'x..x..x.',.75); s.pat(DT,'.xx.x.xx',.45,pan=.3); s.pat(K_,'x.x.',.6); s.pat(CL,'.x.x',.4,1,0,'plate'); s.pat(HT,'oxoX',.22,.25,.3); s.bass(b808,[0,0,None,-3,-3,None,-7,-5],.6,.5); s.hook(lambda f,d:sitar(f,d+.1),24,0,.45,1,.2,'room'); s.hook(lambda f,d:strings(f,d,.03,.1,1,4200),24,0,.35,1,-.3,'hall')
s.hook(lambda f,d:brass(f,d,.01,1.2),12,8,.5,1,0,'plate',tail=0); s.w(glock(hz(36),1),64.95,.2,.2,'plate'); s.p(pad([hz(q) for q in(0,4,7)],s.bt*4),8,.25,0,'hall'); s.done(.9,ring=.15)
# ========================= 19 : 65.64-72.72  eleven shops: one instrument joins per shop, then four things, then the gulp
s=Sec(65.64,72.72,14,1); TH=[65.9+i*.168 for i in range(11)]
I=[lambda q,d:taiko(60,.6),lambda q,d:upright(hz(0),.5),lambda q,d:pizz(hz(12),.4),lambda q,d:marimba(hz(16),.5),lambda q,d:sitar(hz(19),.5),lambda q,d:reed(hz(12),.3),lambda q,d:brass(hz(7),.25),lambda q,d:strings(hz(24),.3,.02,.1),lambda q,d:glock(hz(31),.6),lambda q,d:choir(hz(12),.4,'a',.03,.1),lambda q,d:brass(hz(12),.5,.008,1.4)]
for i,t in enumerate(TH): s.w(I[i](0,0),t,.5,-.8+i*.16,'room'); s.w(K_,t,.4+.04*i); s.w(pluck(hz(MAJ['sc'][i%7]+12*(i//7)+12),.4),t,.35,.6-i*.12,'room')
s.hit(67.72,(-12,0,4,7,12),.9,.6,1); s.pat(K_,'x...',.7,.5,b0=5,b1=12.5); s.pat(CL,'..x.',.45,.5,0,'plate',b0=5,b1=12.5); s.pat(HT,'.x.X',.25,.25,.3,b0=5,b1=12.5); s.pat([NA,TE,TI,TE],'xx.xxxx.',.3,.5,.3,'room',b0=5,b1=12.5); s.bass(b808,[0,None,0,4,5,None,5,7],.6,.5,b0=5,b1=12.5)
for i,t in enumerate((68.58,69.12,69.72,70.24)): s.w(brass(hz((7,9,5,4)[i]+12),.35,.01,1.2),t,.55,-.3+i*.2,'plate'); s.w(glock(hz((7,9,5,4)[i]+24),.7),t,.25,.3-i*.2,'plate'); s.w(super_(hz((7,9,5,4)[i]+12),.4),t,.3,0,'plate')
s.rise(71.2,72.14,.4,0,24); s.roll(71.4,72.12,.35,18); s.w(b808(hz(0),.5,-12),72.16,.9); s.w(box(90,.4),72.16,.9,0,'cave',.3); s.done(.95,ring=.2)
# ========================= 20 : 72.72-76.40  scan, bill, done: lounge for thirteen beats, then a held door
s=Sec(72.72,76.4,8,1); s.pat(K_,'x..x..x.',.5,b1=6.6); s.pat(RI,'..x...x.',.4,.5,.2,'room',b1=6.6); s.pat(SH,'oxox',.2,.25,-.3,b1=6.6); s.bass(upright,[0,4,5,7,-3,0,2,None],.6,1,0,b1=6.6); s.hook(lambda f,d:vibes(f,d+.3),24,0,.35,1,.2,'room',tail=0)
for b in(.5,1.5,2.5,3.5,4.5,5.5): s.p(pizz(hz(16),.2),b,.25,-.4,'room'); s.p(pizz(hz(19),.2),b,.25,.4,'room')
for t,n in((74.66,31),(75.48,35),(76.02,36)): s.w(glock(hz(n),.8),t,.25,0,'plate')
s.done(.9,ring=.2,cut=76.2)
# ========================= 21 : 76.30-77.62  but the real game...: the crowd pulse
s=Sec(76.2,77.62,4); s.w(drone(1.5,-12),76.2,.5); s.pat(K_,'x.x.x.x.',.5,.25); s.pat([spicc(hz(q+12),.1) for q in(0,1,0,1)],'xxxx',.4,.125,0,'room'); s.rise(76.4,77.36,.45,-12,18); s.hit(77.36,(-12,-11,1,6),.8,.12); s.done(1.,ring=.04)
# ========================= 22 : 77.62-80.64  it falls: one bowed note and a heart; the glass is the music
s=Sec(77.62,80.64,4); s.w(bowed(25,1.7),77.62,.28,0,'cave',.8); 
for t in(77.8,78.35,78.84): s.w(taiko(46,.5),t,.55); s.w(taiko(43,.4),t+.13,.35)
s.w(norm(noise(.4,5)*np.linspace(0,1,int(.4*SR))**3)*env(.4,.01,.003),78.64,.3); s.w(sat(np.sin(phase(hz(-17)*(1+2*np.exp(-T(2.2)/.03))))*np.exp(-T(2.2)/.6),2),79.06,1.); s.w(piano(hz(-12),2,.9),79.06,.5,0,'cave',.5); s.w(piano(hz(-11),2,.9),79.06,.5,0,'cave',.5)
for t,n in((79.6,15),(79.95,14),(80.3,8)): s.w(piano(hz(n),1.4,.2),t,.3,0,'cave',.6)
s.done(1.,ring=.6)
# ========================= 23 : 80.64-85.80  she sells it: three offers climb, the tune climbs with them
s=Sec(80.64,85.8,10,1); s.pat(TI,'x..x..x.',.35,.5,.2,'room'); s.pat(GE,'x...x...',.5,.5,-.1); s.bass(upright,[0,None,0,2,4,4,5,5,7,7],.6,1,0); s.pat(K_,'x.x.',.5,b0=2.8); s.pat(HT,'.x.x',.25,.25,.3,b0=2.8); s.w(glock(hz(31),.8),81.2,.2,0,'plate'); s.rise(82.1,84.1,.22,0,12)
for i,t in enumerate((82.3,82.72,83.14)): s.hit(t,((0,4,7),(2,5,9),(4,7,11))[i],.55,.22); s.w(box(130+i*40),t,.6,(-.5,.5,0)[i])
s.hit(84.22,(-12,0,4,7,12),.95,.5,1); s.hook(lambda f,d:brass(f,d,.01,1.2),12,7,.5,1,0,'plate',tail=0,speed=1.1); s.pat(DD,'x..x..x.',.6,b0=7); s.pat(DT,'..x.xx.x',.4,pan=.3,b0=7); s.done(.9,ring=.12)
# ========================= 24 : 85.80-89.34  Gupta ji and a screwdriver: a tuba with no idea
s=Sec(85.8,89.34,8); s.bass(lambda f,d:brass(f,.2,.01,.6),[0,-5,0,-5],.5,1,0,b1=3.4); s.pat(TE,'.x.x',.35,b1=3.4)
for t,n in((86.4,18),(86.6,17),(86.75,18),(86.96,11)): s.w(bassoon(hz(n),.16 if n>12 else .4),t,.5,.1,'room')
s.pat([spicc(hz(q+12),.12) for q in(0,3,5,7,8,7,5,3)],'xoxo',.32,.25,0,'room',b0=4); s.pat(K_,'x.x.',.45,b0=4); s.rise(88.0,88.8,.3); s.w(super_(hz(12),.5),88.82,.45,0,'plate',.4); s.w(glock(hz(36),.8),88.82,.25,0,'plate'); s.done(.9,ring=.12)
# ========================= 25 : 89.34-91.50  the request runs up the crooked building
s=Sec(89.34,91.5,6); s.pat(K_,'x.x.',.65); s.pat(DT,'xoxxoxxo',.35,.25,.3); s.bass(b808,[0,None,3,None,5,7],.6,1)
for i in range(22): s.w(super_(hz(MIN['sc'][i%7]+12*(i//7)+0),.16,4200),89.36+i*.094,.3,-.5+(i%5)*.25,'plate',.3); s.w(pizz(hz(MIN['sc'][i%7]+12*(i//7)+12),.16),89.36+i*.094,.22,.4-(i%5)*.2,'room')
s.done(.9,ring=.15)
# ========================= 26 : 91.50-93.54  the man nobody finds
s=Sec(91.5,93.54,4); s.w(drone(2.2,-12),91.5,.45); 
for t,n in((91.58,12),(92.0,19),(92.4,20),(92.8,15)): s.w(sitar(hz(n),1.1),t,.42,0,'cave',.5)
s.w(GE,92.82,.4,0,'cave'); s.rise(93.0,93.5,.25); s.done(.9,ring=.05)
# ========================= 27 : 93.54-100.90  he has work: dhol, full band, then hands at work
s=Sec(93.54,100.9,16,1); s.hit(93.54,(-12,0,4,7,12),1,.6,1); s.pat(DD,'x..x..x.',.75,b1=14); s.pat(DT,'.xx.x.xx',.45,pan=.3,b1=14); s.pat(K_,'x.x.',.55,b1=14); s.pat(CL,'.x',.4,1,0,'plate',b1=14); s.pat(SH,'oxox',.22,.25,-.3); s.bass(slap,[0,0,7,9,5,5,7,-5],.5,.5); s.hook(lambda f,d:sitar(f,d+.1),24,0,.5,2,.2,'room'); s.hook(lambda f,d:strings(f,d,.03,.1,1,4200),24,0,.36,2,-.3,'hall'); s.hook(lambda f,d:brass(f,d,.01,1.1),12,8,.4,1,0,'plate')
for i,t in enumerate((95.04,98.16)): s.hit(t,(0,7,12),.5,.2)
for i in range(5): s.w(marimba(hz(12+i*3),.3),96.5+i*.12,.35,-.4+i*.2,'room')
for i in range(9): s.w(pizz(hz(MAJ['sc'][i%7]+12*(i//7)+12),.2),98.94+i*.1,.35,0,'room')
for i in range(12): s.w(glock(hz(MAJ['sc'][i%7]+24+12*(i//7)),.7),100.02+i*.045,.16,-.7+i*.12,'plate',.5)
s.done(.88,ring=.12)
# ========================= 28 : 100.90-105.04  live auction: a snare that cannot sit down, each bid a semitone up
s=Sec(100.9,105.04,10); s.hit(101.5,(-12,0,7),.8,.2); s.hit(101.75,(-12,0,7,12),.9,.3)
for a,b,q in((102.0,102.85,0),(102.95,103.75,1),(103.8,104.28,2)):
    n=int((b-a)*14); [s.w(SN,a+i/14,.13+.06*(i%4==0)+.1*i/n,.1*(-1)**i) for i in range(n)]; [s.w(spicc(hz(12+q+(0,7,3,7)[i%4]),.1),a+i/14,.3,-.2,'room') for i in range(n)]; [s.w(taiko(50+4*q,.35),a+i*.28,.5) for i in range(int((b-a)/.28))]
for i,t in enumerate((102.8,103.6,104.26)): s.hit(t,tuple(x+i*2 for x in(-12,0,3,7)),.75+.1*i,.3)
s.w(bowed(27,.5),104.32,.35,0,'hall',.5); s.done(.95,ring=.02,cut=104.8)
# ========================= 29 : 105.04-105.74  BIKA
s=Sec(105.04,105.76,2,1); s.hit(105.04,(-12,0,4,7,12,16),1.15,.5,1); s.pat(DD,'x.xx',.7,.25); s.w(tubular(hz(12),1.5),105.06,.25,0,'plate'); s.done(1.,ring=.5)
# ========================= 30 : 105.76-109.20  now count: three plucks, three coins
s=Sec(105.76,109.2,8,1); s.pat(RI,'x.o.',.25,.5,.3,'room'); s.bass(upright,[0,None,0,None,5,None,7,None],.6,1,0)
for i,t in enumerate((107.82,108.16,108.5)): s.w(glock(hz((24,28,31)[i]),1.2),t,.3,(-.5,0,.5)[i],'plate',.5); s.w(pizz(hz((12,16,19)[i]),.5),t,.5,(-.5,0,.5)[i],'room'); s.w(strings(hz((12,16,19)[i]),109.2-t,.15,.3),t,.22,(-.5,0,.5)[i],'hall')
s.hit(108.5,(0,4,7,12,16),.6,.5); s.done(.85,ring=.3)
# ========================= 31 : 109.20-114.20  clean hands, hot chai: the laziest swing in the bazaar
s=Sec(109.2,114.2,12,1); s.bass(upright,[0,4,7,9,10,9,7,4,5,9,7,-5],.65,1,0); s.pat(brush(),'.x',.4,1,-.2,'room'); s.pat(ride(.5),'x..xx..x',.14,.333 if 0 else .5,.35); s.hook(lambda f,d:whistle(f,d),24,0,.2,1,.1,'room'); 
for b in(1.66,3.66,5.66): s.p(piano(hz(16),.2,.6),b,.25,-.2,'room'); s.p(piano(hz(21),.2,.6),b,.25,-.2,'room')
for i in range(4): s.w(glock(hz((24,28,31,36)[i]),1),112.5+i*.4,.25,0,'plate')
s.done(.85,ring=.25)
# ========================= 32 : 114.20-116.50  remember the three notes? (same three plucks); the wind takes them
s=Sec(114.2,116.5,4); 
for i,t in enumerate((114.5,115.3,115.52)): s.w(pluck(hz((12,10,7)[i]),1.3,.5),t,.6,0,'cave',.5)
s.w(drone(1.9,-12),114.2,.35); s.w(reed(hz(7),1.4),114.4,.22,0,'hall',.5); s.rise(115.9,116.5,.5,0,24); s.roll(115.95,116.48,.4,20); s.done(.95,ring=.04)
# ========================= 33 : 116.50-122.56  three hundred: the drop
s=Sec(116.5,122.56,14,1); s.hit(116.5,(-12,0,4,7,12,16),1.1,.7,1); s.pat(K_,'x...x..x',.8,.5); s.pat(CL,'..x...x.',.55,.5,0,'plate'); s.pat(HT,'xoXo',.25,.25,.3); s.pat(DD,'x..x..x.',.6); s.pat(DT,'.xx.x.xx',.4,pan=-.3); s.bass(b808,[0,None,0,0,-3,None,-3,-3,-7,None,-7,-7,-5,None,-5,-5],.65,.5); s.hook(lambda f,d:brass(f,d,.008,1.4),12,0,.6,2,-.15,'plate'); s.hook(lambda f,d:strings(f,d,.02,.1,1,5200),24,0,.45,2,.25,'hall'); s.hook(lambda f,d:super_(f,d),12,0,.28,2,0,'plate')
for q,(b,n) in enumerate(((0,(0,4,7)),(4,(-3,0,4)),(8,(-7,-3,0)),(12,(-5,-1,2)))): s.p(pad([hz(x+12) for x in n],s.bt*min(4,14-b),.02,.2,3400),b,.3,0,'hall')
for t,g in((118.92,.6),(119.52,.5),(119.74,.6),(120.62,1.1),(121.76,1.1)): s.hit(t,(-12,0,4,7,12),g,.35,g>1)
s.done(.95,ring=.12)
# ========================= 34 : 122.56-129.70  he does not run any more: the groove sits down
s=Sec(122.56,129.7,14,1); s.pat(K_,'x.....x.',.65,.5); s.pat(SN,'..x.',.3,1,0,'plate'); s.pat(CL,'..x.',.28,1,0,'plate'); s.pat(HT,'x.xo',.22,.25,.3); s.pat([NA,TE,TI,TE],'..x..xx.',.28,.5,-.3,'room'); s.bass(b808,[0,None,None,0,4,None,5,None,-3,None,None,-3,0,None,-5,None],.62,.5); s.hook(lambda f,d:vibes(f,d+.4),24,0,.38,2,.2,'room'); s.hook(lambda f,d:brass(f,d,.03,.5),0,0,.3,2,-.2,'hall')
for q,(t,n) in enumerate(((125.68,(0,4,7)),(126.34,(2,5,9)),(127.07,(4,7,12)),(127.83,(5,9,14)))): s.hit(t,n,.5,.3); s.w(glock(hz(n[2]+24),.9),t,.25,(-1)**q*.4,'plate')
s.hit(128.72,(-12,0,4,7,12),.75,.8); s.done(.9,ring=.3)
# ========================= 35 : 129.70-135.50  Papa: the same harmonium, now in major; twelve salutes; the paper is folded
s=Sec(129.7,135.5,12,1); 
for b,n,l in((0,7,.7),(.75,9,.7),(1.5,5,.9),(2.5,4,1.6)): s.p(reed(hz(n+12),l*s.bt),b,.34,0,'hall',.45)
s.p(pad([hz(q) for q in(-12,0,7)],s.bt*4.6,.5,.5),0,.26,0,'hall')
for i in range(12): s.w(SN,132.05+i*.165,.22+.02*i,.1*(-1)**i,'room'); s.w(pizz(hz(MAJ['sc'][i%7]+12*(i//7)+12),.3),132.1+i*.165,.45,-.7+i*.12,'room'); s.w(DT,132.13+i*.165,.3,.7-i*.12)
s.bass(upright,[0,0,5,5,7,7,-5],.6,1,0,b0=5); s.w(pad([hz(q) for q in(-7,0,5,9,12)],1.6,.1,.5,3200),134.1,.5,0,'hall',.4); s.w(brass(hz(16),1.1,.06,.8),134.3,.4,0,'hall',.4); s.hit(134.5,(-12,0,4,7,12),.75,.8,1); s.done(.9,ring=.4)
# ========================= 36 : 135.50-140.16  heavy shoes: the taunt, upside down, on his own trombone
s=Sec(135.5,140.16,8)
for i,t in enumerate((135.95,136.4,136.85,137.3)): s.w(taiko(48,.8),t,.75,0,'hall'); s.w(brass(hz((-5,-7,-8,-12)[i]),.35,.02,.5),t,.5,0,'hall')
for t,n,d in((137.5,3,.3),(137.8,5,.3),(138.1,8,.35),(138.5,7,.9)): s.w(wah(hz(n+12),d),t,.36,.2,'room')
s.w(pad([hz(q) for q in(0,3,8)],2.4,.4,.7),137.9,.28,0,'hall'); s.w(reed(hz(3),1.2),139.0,.24,0,'room'); s.done(.9,ring=.3)
# ========================= 37 : 140.16-142.92  he smiles; breath; DO MINUTE RUKO
s=Sec(140.16,142.92,6,1); s.bass(upright,[0,None,4,None],.6,.75,0,b1=3); s.p(snap(),1,.45,0,'room'); s.p(snap(),2,.45,0,'room'); s.w(glock(hz(31),.8),141.1,.2,.2,'plate'); s.w(CL,141.88,.5,0,'plate'); s.hit(141.86,(-12,0,7,12),.95,.2); s.hit(142.04,(-12,0,7,12),.7,.15); s.hit(142.3,(-12,0,4,7,16),1.05,.45,1); s.w(sitar(hz(24),.7),142.3,.4,0,'plate'); s.done(1.,ring=.25)
# ========================= 38 : 142.92-152.72  the whole system: widescreen, four slams, your name on it
s=Sec(142.92,152.72,20,1); s.pat(K_,'x...x...',.65,.5); s.pat(CL,'..x.',.4,.5,0,'plate',b0=4); s.pat(HT,'oxoX',.22,.25,.3,b0=2); s.pat(DD,'x..x..x.',.45,b0=7); s.pat(DT,'.xx.x.xx',.3,pan=-.3,b0=7); s.bass(b808,[0,None,0,None,-3,None,-3,None,-7,None,-7,None,-5,None,-5,-1],.6,.5)
for b in range(0,20,4): n=((0,4,7,12),(-3,0,4,9),(-7,-3,0,5),(-5,-1,2,7))[(b//4)%4]; s.p(pad([hz(x+12) for x in n],s.bt*4.1,.05,.3,3000),b,.32,0,'hall')
s.hook(lambda f,d:strings(f,d,.04,.15,1,4600),24,0,.42,2,.2,'hall'); s.hook(lambda f,d:brass(f,d,.02,1.),12,8,.4,1,-.2,'plate'); s.pat([pluck(hz(q+24),.25) for q in(0,7,4,7,12,7,4,7)],'xoxo',.22,.25,-.4,'plate')
for i,t in enumerate((146.62,147.64,148.45,149.4)): s.hit(t,((-12,0,4,7),(-12,2,5,9),(-12,4,7,12),(-12,5,9,14))[i],.95,.4,i==3)
s.rise(150.0,150.66,.3); s.hit(150.7,(-12,0,4,7,12,16),1.1,.9,1); s.p(choir(hz(12),2,'a',.1,.6),15.9,.3,-.2,'hall',.5); s.p(choir(hz(19),2,'a',.1,.6),15.9,.26,.2,'hall',.5); s.done(.92,ring=.1)
# ========================= 39 : 152.72-156.28  it used to cost lakhs: the old villain of this film
s=Sec(152.72,156.28,8); s.w(drone(3.6,-12),152.72,.55); s.pat(taiko(46,.9),'x.x.',.7,1,0,'hall'); 
for i,n in enumerate((0,1,3,4,6,7,9,10)): s.p(brass(hz(n-12),s.bt*.9,.02,.8),i*.55,.42,0,'hall'); s.p(spicc(hz(n+12),.12),i*.55,.35,.2,'room')
s.hit(154.02,(-12,-6,0,6),.95,.8); s.rise(155.4,156.24,.5,-12,24); s.roll(155.7,156.24,.4,20); s.done(.95,ring=.02,cut=156.26)
# ========================= 40 : 156.42-159.62  five thousand: crash, and the groove comes back grinning
s=Sec(156.42,159.62,8,1); s.hit(156.42,(-12,0,4,7,12,16),1.25,.8,1); s.pat(K_,'x..xx..x',.75,.5); s.pat(CL,'..x.',.5,.5,0,'plate'); s.pat(HT,'xoXo',.25,.25,.3); s.pat(DD,'x..x..x.',.55); s.pat(DT,'.xx.x.xx',.38,pan=.3); s.bass(b808,[0,0,None,0,-3,-3,-5,-5],.62,.5); s.hook(lambda f,d:brass(f,d,.008,1.3),12,0,.55,1,-.15,'plate'); s.hook(lambda f,d:sitar(f,d+.1),24,0,.4,1,.2,'room'); s.hit(158.2,(0,4,7,12),.6,.25); s.hit(158.72,(0,5,9,14),.6,.3); s.done(.95,ring=.2)
# ========================= 41 : 159.62-165.32  the shelf is still empty; the city is not: celesta alone, then everybody
s=Sec(159.62,165.32,12,1); s.p(pad([hz(q) for q in(0,7,16)],s.bt*6,.8,.6),0,.26,0,'hall',.5); s.hook(lambda f,d:glock(f,1.2),36,.3,.22,1,.1,'cave',.5); s.hook(lambda f,d:piano(f,d+.6,.3),24,.3,.32,1,-.1,'hall',.4)
for i in range(9): s.w([B3,B2,B1][i%3],161.12+i*.062,.28,-.7+i*.17,'room')
s.rise(162.5,163.44,.45,-12,24); s.roll(162.8,163.42,.35,18); s.hit(163.45,(-12,0,4,7,12,16),1.2,1.2,1); s.w(pad([hz(q) for q in(-12,0,7,12,16,24)],2.2,.03,.4,5000),163.45,.65,0,'hall',.5); s.w(choir(hz(12),2.1,'a',.06,.4),163.45,.36,-.3,'hall',.6); s.w(choir(hz(16),2.1,'a',.06,.4),163.45,.32,.3,'hall',.6)
for j,(b,i) in enumerate(HK): s.w(brass(hz(MAJ['hook'][i]+12),.42,.02,1.3),163.45+b*.48,.55,0,'hall',.4); s.w(strings(hz(MAJ['hook'][i]+24),.45,.03,.1,1,5000),163.45+b*.48,.4,0,'hall',.4)
for i in range(6): s.w(DD,163.45+i*.31,.6); s.w(DT,163.6+i*.31,.4,.3)
s.done(1.,ring=.15)
# ========================= 42 : 165.32-168.27  follow, comment: four notes, and the last one is yours
s=Sec(165.46,168.2667,6,1); s.hit(165.46,(-12,0,4,7),.8,.3); s.pat(K_,'x..x..x.',.6,b1=4); s.pat(CL,'..x.',.45,.5,0,'plate',b1=4); s.pat(HT,'oxoX',.22,.25,.3,b1=4); s.bass(b808,[0,None,0,4,5,None,7,None],.6,.5,b1=4)
for i,t in enumerate((165.74,166.2,166.6,167.0)): s.w(sitar(hz(MAJ['hook'][i]+24),.5),t,.42,0,'room'); s.w(glock(hz(MAJ['hook'][i]+36),.6),t,.15,.3,'plate')
s.hit(167.54,(-24,-12,0,4,7,12),1.15,.6,1); s.w(box(118,.3),167.54,.8); s.done(.95,ring=.02)
y=MIX.out()[:,:int(DUR*SR)]; np.save('music.npy',y.astype(np.float32)); print('music',y.shape,'peak',round(float(np.abs(y).max()),2))
