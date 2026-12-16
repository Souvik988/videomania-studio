"""elc01 - THE FOLEY of Shotlin Nagar. Everything that moves on screen has a body: cardboard, tin shutters, two-stroke scooters, shoes on tar,
   coins, glass, rope, a gavel. All of it is arithmetic (no recordings, so no stray voices). Street air, night air and wind sit underneath."""
import numpy as np
from synth import *
from fxgen import *
DUR = 168.2667
FX = Bus(DUR + 5); AMB = Bus(DUR + 5)
R = np.random.default_rng(41)
def c(x, t, g=.5, pan=0, send=None, sg=.2): FX.add(x, t, g, pan, send, sg)

# ------------------------------------------------------------------ the new bodies this film needs
def box(f=150, d=.22, hard=.7):
    t = T(d); y = np.sin(phase(f*(1+.35*np.exp(-t/.012))))*np.exp(-t/.05)+.55*np.sin(TAU*f*1.83*t)*np.exp(-t/.03)
    return norm(y+bp(noise(d, int(f)), 500, 4200)*np.exp(-t/.012)*hard)
def flap(seed=0): b = Bus(.4); b.add(paper(.09, seed, 200), 0, .7); b.add(box(260+seed % 5*30, .12, 1.), .05, .7); return b.d
def step(seed=0, heavy=0):
    r = np.random.default_rng(seed); b = Bus(.25); f = (150, 85)[heavy]*r.uniform(.9, 1.1)
    b.add(thud(f, .12), 0, .8+.2*heavy); b.add(bp(noise(.05, seed), 900, 5200)*dec(.05, .012), .004, .45); b.add(bp(noise(.07, seed+1), 1500, 7000)*np.sin(np.pi*T(.07)/.07), .05, .12); return b.d
def scooter(d=1.4, f=74, up=1.0, pan0=-1, pan1=1, seed=0):
    """two-stroke: firing pulses through an exhaust pipe, rising revs, doppler drop in the middle of the pass"""
    t = T(d); u = t/d; dop = 1.09-.18/(1+np.exp(-(u-.5)*14)); ff = f*up*dop*(1+.10*u)*(1+.02*np.sin(TAU*7*t+seed)); p = np.cumsum(ff)/SR
    x = np.exp(-((p % 1)/.16))-.16; x = x*(1+.35*noise(d, 31+seed)); y = bp(x, 110, 900)+.5*bp(x, 900, 3400)+.6*lp(x, 180); y = sat(norm(y), 1.6)
    g = np.exp(-((u-.5)/.2)**2); pn = pan0+(pan1-pan0)*u; a = (pn+1)*np.pi/4; return np.stack([y*g*np.cos(a), y*g*np.sin(a)])*1.3
def horn(f=410, d=.16): t = T(d); return norm(bp(square(f, d, .4)+square(f*1.26, d, .4), 350, 4200))*env(d, .006, .02)
def peep(f=410, n=2): b = Bus(.6); [b.add(horn(f, .09), i*.14, .8) for i in range(n)]; return b.d
def shutter_up(d=.55, n=20):
    b = Bus(d+.5); [b.add(steel(260+i*13, .16, i)*.6+steel(820+i*17, .16, i+1)*.4, d*(i/n)**.8, .35+.5*(i/n), -.4+.8*(i % 2)) for i in range(n)]
    b.add(bp(noise(d, 3), 300, 3400)*np.linspace(.3, 1, int(d*SR)), 0, .4); b.add(steel(180, .5), d, .9); b.add(thud(90), d, .8); return b.d
def claps(d=1.2, n=70, seed=0):
    r = np.random.default_rng(seed); b = Bus(d+.3)
    for i in range(n): b.add(bp(noise(.03, i), r.uniform(700, 1300), r.uniform(2200, 4200))*dec(.03, .006), r.uniform(0, d)**.9, r.uniform(.2, .8), r.uniform(-.9, .9))
    return b.d
def plop(f=700): t = T(.12); return np.sin(phase(f*(1+.8*t/.12)))*dec(.12, .025)
def ui(f=1400): b = Bus(.2); b.add(plop(f), 0, .7); b.add(click(3000), 0, .4); return b.d
def ding(f=1319, d=1.8): b = Bus(d); b.add(glass(f, d), 0, .7); b.add(glass(f*1.5, d), .085, .8); b.add(glock(f*2, d), .085, .35); return b.d
def clock(f=1900): return modal(f, .06, ((1, 1, .008), (1.6, .6, .005)), 7, .6)
def wind(d, lo=200, hi=1200, seed=0):
    t = T(d); x = bp(noise(d, 200+seed), lo, hi); m = .5+.5*np.sin(TAU*.31*t+seed)*np.sin(TAU*.13*t+1); return norm(x*(.35+.65*m))*env(d, min(.4, d*.3), min(.5, d*.3))
def creak(d=.4, f=240): t = T(d); return norm(bp(saw(f*(1+.18*np.sin(TAU*2.2*t)), d, 20)*(np.sin(TAU*37*t) > .2), 400, 2600))*env(d, .04, .08)
def scribble(n=5, d=.6): b = Bus(d+.2); [b.add(scratch(.08, i, 3600), i*d/n, .6) for i in range(n)]; return b.d
def spark_(d=.5, f0=900, f1=3600): t = T(d); f = f0*(f1/f0)**(t/d); return norm(np.sin(phase(f)+3*np.sin(phase(f*1.5)))+.3*hp(noise(d, 7), 5000))*env(d, .02, .1)
def shing(d=.7): return norm(hp(noise(d, 12), 5200)*np.sin(np.pi*T(d)/d)**2*.5+sum(np.sin(TAU*f*T(d)) for f in (5230, 6890, 8410))*dec(d, .2)*.4)
def pluck_(): return modal(740, .16, ((1, 1, .03), (2.1, .4, .02)), 5, .2)
def cash(d=.35, seed=0): b = Bus(d+.2); [b.add(paper(.04, seed+i, 160), i*d/9, .8, -.3+.07*i) for i in range(9)]; return b.d
def steps(t0, t1, n, g=.4, p0=0, p1=0, heavy=0):
    for i in range(n): u = i/max(1, n-1); c(step(i, heavy), t0+(t1-t0)*u, g*R.uniform(.8, 1.1), p0+(p1-p0)*u)
def wh(t, d=.3, g=.4, lo=300, hi=5200, pk=.7, pan=0, seed=0): c(whoosh(d, lo, hi, pk, 1, seed), t-d*pk, g, pan)

# ------------------------------------------------------------------ air: the street, the night, the shop
def bed(a, b, kind, g):
    d = b-a+.3; t = T(d)
    if kind == 'street':
        x = norm(bp(noise(d, 301), 120, 900)*.7+lp(noise(d, 302), 160)*1.2)*.5; y = norm(bp(noise(d, 303), 120, 900)*.7+lp(noise(d, 304), 160)*1.2)*.5; s = Bus(d+1); s.add(np.stack([x, y])*env(d, .12, .2), 0, 1)
        r = np.random.default_rng(int(a*10)); k = r.uniform(.2, 1.5)
        while k < d-.5: s.add(peep(r.choice([360, 430, 510]), r.integers(1, 3)), k, .07, r.uniform(-.9, .9), 'hall', .5); k += r.uniform(1.4, 3.6)
        k = r.uniform(.3, 1.2)
        while k < d-.4:
            for j in range(r.integers(2, 5)): s.add(np.sin(phase(np.linspace(r.uniform(3000, 3800), r.uniform(2500, 4400), int(.06*SR))))*env(.06, .01, .02), k+j*.1, .05, r.uniform(-.8, .8), 'room', .4)
            k += r.uniform(1.2, 2.6)
        AMB.add(s.out(), a-.1, g)
    if kind == 'night':
        cr = sum(np.sin(TAU*f*t)*(np.sin(TAU*r*t) > .2)*(np.sin(TAU*.7*t+i) > -.3) for i, (f, r) in enumerate(((4300, 23), (4750, 27), (3900, 21))))/3; AMB.add(np.stack([cr*.10+.22*norm(lp(noise(d, 5), 220)), np.roll(cr, 900)*.10+.22*norm(lp(noise(d, 6), 220))])*env(d, .15, .25), a-.1, g)
    if kind == 'shop':
        h = norm(lp(noise(d, 9), 320))*.5+.12*np.sin(TAU*100*t)+.1*norm(bp(noise(d, 11), 300, 900))*(.6+.4*np.sin(TAU*2.6*t)); AMB.add(np.stack([h, np.roll(h, 700)])*env(d, .1, .2), a-.1, g)
    if kind == 'high': AMB.add(np.stack([wind(d, 150, 900, 1), wind(d, 150, 900, 4)])*env(d, .2, .3), a-.1, g)
for a, b, k, g in ((0, 1.9, 'street', .5), (1.9, 3.83, 'shop', .4), (3.83, 6.0, 'shop', .5), (6.0, 8.28, 'street', .6), (8.28, 9.37, 'high', .5), (9.37, 14.45, 'shop', .5), (14.45, 17.6, 'shop', .35), (17.6, 25.78, 'street', .6), (25.78, 29.3, 'street', .35), (29.3, 32.4, 'street', .5), (32.4, 35.9, 'high', .5), (35.9, 41.25, 'night', .9), (41.25, 43.7, 'shop', .4), (43.7, 45.76, 'night', .7), (45.76, 51.72, 'street', .5), (51.72, 55.26, 'street', .45), (55.26, 59.64, 'shop', .5), (61.44, 65.64, 'street', .55), (65.64, 68.42, 'high', .35), (72.72, 76.4, 'shop', .4), (76.4, 77.62, 'street', .9), (79.04, 81, 'street', .4), (82, 88.8, 'street', .4), (88.8, 91.5, 'high', .5), (91.5, 93.48, 'shop', .5), (95, 98.9, 'shop', .35), (98.9, 99.9, 'high', .5), (100.9, 105.7, 'street', .5), (109.2, 112, 'street', .4), (114.2, 116.4, 'night', .5), (122.5, 129.7, 'shop', .4), (129.7, 135.5, 'street', .45), (135.5, 142.9, 'street', .4), (142.9, 146.5, 'high', .5), (152.7, 155.4, 'high', .4), (159.6, 162.4, 'shop', .5), (162.5, 165.3, 'high', .45)): bed(a, b, k, g)

# ================================================================== ACT 1
c(shutter_up(.5), -.18, .75); c(slam(.6, 58), .3, .8); wh(.55, .5, .5, 200, 4200); [c(scooter(1.1, 78+i*9, 1.1, -.9 if i % 2 else .9, .9 if i % 2 else -.9, i), .1+i*.16, .28) for i in range(3)]
wh(1.36, .35, .5); c(box(130), 1.5, .45); c(paper(.2, 3), 2.55, .4); c(flap(1), 2.84, .8); c(norm(wind(.8, 300, 1600, 3)), 2.95, .22); c(box(95, .3), 3.36, .6, 0, 'cave', .7)
for i in range(9): c(flap(i), 4.15+i*.12, .42, -.8+i*.2, 'room')
wh(4.0, .4, .35); [c(box(120+i*30), t, .7, (-.3, .3)[i], 'room') for i, t in enumerate((4.95, 5.3))]; [c(flap(i+3), 5.2+i*.09, .3, .8-i*.2) for i in range(8)]
wh(6.1, .4, .6, 200, 6000); [c(scooter(1.2, 72+i*7, 1.2, (-1)**i, -(-1)**i, i), 5.95+i*.17, .42) for i in range(6)]; c(peep(430), 6.35, .16, -.6); c(peep(380), 6.8, .16, .6)
wh(7.26, .4, .55, 200, 3000, .92); c(slam(1., 44, .15), 7.28, 1.15, 0, 'plate', .25); c(stone(.6), 7.3, .5); [c(scooter(1., 80+i*11, 1.2, -(-1)**i, (-1)**i, i+4), 7.35+i*.2, .35) for i in range(4)]
wh(8.3, .5, .6, 200, 4200); [c(plop(500+i*60), 8.42+i*.06, .3, -.8+i*.16, 'plate') for i in range(11)]; c(spark_(.6, 500, 2400), 8.35, .14)
wh(9.37, .5, .35, 900, 160, .2); c(creak(.5, 190), 9.9, .18, .4, 'room'); c(cash(.15), 10.3, .3); c(coin(2500, .7), 10.62, .55, 0, 'room', .5); c(coin(2500, .4), 10.92, .35, .1, 'room', .5); c(coin(2600, .3), 11.1, .2, .2, 'room', .5); c(ratchet(8, .25, 2600), 11.2, .12)
for i in range(9): t = 11.82+i*.236; wh(t, .16, .3, 500, 4000, .9, -.5+i*.12, i); c(box(110+i*14, .2), t, .55, -.5+i*.12, 'room'); c(paper(.07, i), t+.01, .2, -.5+i*.12)
c(slam(.25, 90), 13.95, .55); [c(thud(130), 13.98+i*.14, .35, (-.4, .4)[i]) for i in range(2)]; c(ui(900), 14.28, .2)
c(step(1), 14.48, .4, .4); wh(14.62, .25, .3, 500, 4000); c(box(170), 14.72, .3); c(creak(.25, 300), 15.3, .12)
wh(16.6, .3, .5, 400, 7000); c(pop(520), 16.62, .55); c(slam(.22, 110), 16.66, .4); c(pop(660), 17.02, .5); wh(17.5, .25, .4)
steps(17.62, 18.74, 9, .6, -.5, .5); c(scooter(1., 90, 1, 1, -1, 2), 17.75, .4); c(peep(460), 18.0, .2, .5); wh(18.1, .3, .4); c(coins(4, .2, 3), 18.12, .12, .5); steps(18.8, 19.2, 4, .6); wh(18.95, .2, .5); c(cash(.15), 19.0, .4); c(box(160), 18.98, .5); steps(19.28, 20.08, 8, .65, .2, 0); wh(20.05, .4, .55, 200, 5000)
wh(20.14, .25, .35); [c(thud(120+i*10, .1), 20.3+i*.2, .25, (-1)**i*.5) for i in range(6)]; c(claps(1.2, 26, 2), 20.4, .25, 0, 'room')
wh(21.92, .3, .5, 300, 3000, .95); c(box(88, .35, 1.), 21.94, .9, 0, 'plate'); c(steel(900, .3, 2), 21.95, .35); c(box(100, .3, 1.), 22.3, .85, 0, 'plate'); c(steel(1050, .3, 3), 22.3, .35); c(creak(.5, 210), 22.5, .25); c(creak(.4, 180), 22.85, .16)
wh(23.2, .5, .45); steps(23.2, 25.6, 24, .42, -.6, .6); [c(scooter(.8, 76+i*12, 1.1, (-1)**i, -(-1)**i, i), 23.3+i*.5, .25) for i in range(4)]; [c(clock(1500+i*40), 23.2+i*.11, .16, -.6+i*.055) for i in range(22)]; wh(25.7, .6, .35, 1600, 160, .2)
[c(paper(.12, i, 90), (25.92, 26.1, 26.28)[i], .6, (i-1)*.3) for i in range(3)]; [c(thud(150-i*10, .1), (25.92, 26.1, 26.28)[i], .4) for i in range(3)]
c(paper(.4, 7, 40), 26.95, .35, -.2); [c(thud(125, .14), t, .5, .15) for t in (28.1, 28.36)]; [c(norm(bp(noise(.1, 81+i), 500, 2600)*dec(.1, .03)), t, .14, .15) for i, t in enumerate((28.1, 28.36))]; c(paper(.45, 8, 46), 28.44, .42, -.2)
steps(29.4, 31.0, 8, .5, -.5, .3); [c(norm(bp(noise(.28, 60+i), 500, 2200)*np.sin(np.pi*T(.28)/.28)), 29.6+i*.42, .09) for i in range(7)]; c(scooter(1.3, 70, 1, -1, 1, 3), 29.7, .25); steps(31.15, 31.44, 2, .5); wh(31.56, .22, .35); c(box(175, .2, .8), 31.58, .75); c(thud(105), 31.59, .4); c(norm(bp(noise(.22, 33), 700, 4200)*np.sin(np.pi*T(.22)/.22)), 31.8, .22); c(box(230, .12, .5), 31.98, .3); c(shing(.5), 31.94, .16)
wh(32.5, .8, .4, 1500, 110, .25); wh(33.2, .3, .3); wh(34.62, .3, .34); c(ui(1250), 33.52, .6); c(ui(1500), 34.02, .6); c(ding(1568, 1.1), 34.16, .42, 0, 'plate'); c(rev(whoosh(.5, 200, 2200, .3)), 32.3, .3); steps(34.74, 35.4, 4, .36, .1, .8); c(creak(.4, 170), 35.0, .12, -.3, 'cave'); wh(35.85, .4, .25, 900, 200, .4)
[c(clock(1700 if i % 2 else 1400), 36.0+i*.24, .2, (-1)**i*.3, 'room') for i in range(7)]; c(scribble(4, .4), 36.6, .3)
wh(37.68, .4, .5, 200, 4000, .95); c(spark_(1., 300, 1900), 37.6, .16); c(slam(.7, 50), 37.72, .95, 0, 'plate'); wh(38.74, .4, .5, 200, 4000, .95); c(slam(.7, 46), 38.78, .95, 0, 'plate'); [c(plop(420+i*70), 38.85+i*.07, .3, -.8+i*.16, 'plate') for i in range(11)]
c(shing(.8), 40.1, .14, .3, 'cave'); c(ui(1600), 40.5, .16); c(creak(.3, 260), 40.75, .1)
for t in (41.4, 42.1, 42.86): c(box(150, .2), t, .5, 0, 'room'); wh(t, .2, .25); [c(box(90, .18, .3), t+.16+k*.07, .28, (k-1)*.5, 'cave', .5) for k in range(3)]
wh(44.4, .8, .55, 150, 5000, .9); c(boom(42, 1.4), 44.46, .8, 0, 'hall', .3); [c(click(2200+i*60), 44.46+i*.03, .3, R.uniform(-.9, .9), 'plate') for i in range(34)]; [wh(44.6+i*.1, .5, .16, 400, 5200, .5, -.8+i*.2, i) for i in range(9)]

# ================================================================== ACT 2
wh(46.15, .35, .45); c(ui(1100), 46.22, .5); c(shing(.5), 46.25, .12); wh(47.05, .3, .5); [wh(t, .25, .55, 500, 7500, .6, (-.4, .4, 0)[i], i) for i, t in enumerate((47.16, 47.52, 47.93))]; [c(slam(.15, 130), t, .25) for t in (47.2, 47.55, 47.97)]
wh(48.42, .35, .5, 200, 3000, .95); c(slam(.8, 52, .2), 48.46, .85, 0, 'plate'); [(wh(48.6+i*.07, .22, .16, 700, 6000, .8, -.6+i*.13, i), c(plop(600+i*50), 48.7+i*.07, .28, -.5+i*.1)) for i in range(10)]
c(glass(1100, .5), 49.68, .3, 0, 'plate'); wh(49.8, .5, .5); steps(49.9, 51.6, 18, .34, -.5, .5); steps(49.95, 51.6, 13, .3, .6, -.4); c(scooter(1.5, 80, 1.1, -1, 1, 1), 50.2, .3); c(claps(1.2, 40, 5), 50.3, .22)
wh(51.8, .5, .4, 200, 2000); [c(thud(70, .2), 52.2+i*.15, .4, 0, 'hall') for i in range(5)]; wh(53.12, .2, .5); c(snap(), 53.1, .5); c(box(150, .25, 1), 53.22, .6); [c(box(130+i*15, .2, 1), t, .65-.11*i, -.2+.15*i, 'hall') for i, t in enumerate((53.7, 54.0, 54.2, 54.5))]; c(flap(2), 54.9, .4, .3, 'cave')
c(creak(.35, 280), 55.9, .12); wh(56.2, .4, .2, 300, 1800); [c(paper(.18, i, 60), 57.28+i*.15, .42, -.3+.1*i) for i in range(6)]; c(norm(bp(noise(.24, 19), 900, 4200)*np.linspace(0, 1, int(.24*SR))**1.6), 58.32, .16); c(norm(bp(noise(.6, 9), 500, 5000)*np.sin(np.pi*T(.6)/.6)**1.5), 58.6, .46, 0, 'room'); c(pluck_(), 58.66, .22); c(wind(.8, 400, 3000, 5), 58.6, .2); c(shing(.5), 59.1, .2)
[wh(59.72+i*.24, .24, .45, 300, 4200, .7, (i-1)*.5, i) for i in range(3)]; c(shutter_up(.22, 9), 60.1, .25)
c(ding(1319, 2.4), 60.45, 1.05, 0, 'hall', .5); c(buzz(.22), 60.5, .22); c(pop(700), 60.62, .3); c(step(2), 61.0, .35)
wh(61.5, .35, .5); c(spark_(.5), 61.62, .2); c(thud(80), 61.66, .4); wh(62.5, .3, .4); c(scooter(1.5, 84, 1.2, -1, .6, 2), 62.2, .6); c(box(150), 62.84, .65); c(thud(100), 62.86, .4); c(scooter(1.2, 96, 1.2, -.4, .4, 5), 63.0, .55); [c(scooter(.7, 66+i*9, 1, (-1)**i, -(-1)**i, i), 63.2+i*.22, .3) for i in range(4)]; c(peep(400), 63.4, .2, -.7); c(peep(500), 63.85, .2, .7); wh(63.7, .3, .4)
c(rail(.35), 64.2, .35); c(creak(.35, 320), 64.42, .25); c(thud(95), 64.6, .4); c(box(160), 64.95, .5); c(shing(.5), 65.0, .16); c(claps(.4, 8, 3), 65.1, .2)
for i in range(11): t = 65.9+i*.168; c(slam(.22, 70+i*4, .25), t, .6, -.8+i*.16); c(zap(.14, 2400, 500), t+.02, .14, -.8+i*.16)
wh(67.66, .5, .45, 200, 4000, .95); c(slam(.8, 48), 67.72, .85, 0, 'plate')
for i, t in enumerate((68.58, 69.12, 69.72, 70.24)): wh(t, .24, .4, 400, 5000, .95, -.4+.27*i, i); c(glass(900+i*150, .5), t, .4, -.4+.27*i, 'plate'); c(thud(110), t, .55)
wh(71.6, 1., .5, 200, 4200, .85); c(suck(.4), 71.76, .55); c(boom(50, .7), 72.16, .85); c(plop(300), 72.18, .7); c(S_ := norm(np.sin(phase(np.linspace(260, 90, int(.2*SR))))*env(.2, .01, .08)), 72.2, .5)
steps(72.8, 73.6, 4, .4, .6, .1); c(ui(1500), 73.74, .22); c(beep(2100, .11), 74.66, .55); c(zap(.25, 900, 2600), 74.5, .12); c(ratchet(16, .42, 2300), 75.2, .3); c(paper(.35, 4, 120), 75.2, .3); c(rip(.16), 75.9, .5); c(thud(140, .1), 76.02, .45); c(coin(2900, .6), 76.04, .3)

# ================================================================== ACT 3
steps(76.42, 77.3, 11, .38, -.7, .5); steps(76.46, 77.3, 8, .34, .7, -.4, 1); c(thud(75, .25), 77.36, .9); wh(77.4, .3, .5); c(rev(whoosh(1.3, 120, 2600, .12)), 77.66, .4); [wh(77.9+i*.36, .3, .2, 500, 2600, .5, (-1)**i*.5, i) for i in range(3)]
c(glassbreak(1.1), 79.05, 1.1, 0, 'plate', .3); c(slam(.8, 46), 79.06, 1.1, 0, 'cave', .25); [c(glass(2600+i*431 % 3000, .3), 79.3+i*.09, .2, (-1)**i*.6, 'room') for i in range(8)]; c(step(3), 79.62, .3); c(step(4), 80.1, .25)
c(ui(1000), 81.2, .5); wh(81.5, .3, .35); c(spark_(.5), 81.5, .22); [(wh(t, .28, .45, 300, 4000, .95, (-.5, .5, 0)[i], i), c(box(95+i*10, .3, 1), t, .85, (-.5, .5, 0)[i], 'plate'), c(creak(.2, 260+i*40), t+.08, .15, (-.5, .5, 0)[i])) for i, t in enumerate((82.3, 82.72, 83.14))]
wh(84.16, .3, .5, 300, 4000, .95); c(slam(.5, 60), 84.22, .85, 0, 'plate'); c(cash(.3), 84.84, .6); c(thud(130, .12), 85.04, .35); c(box(240, .12, .4), 85.46, .35); wh(85.56, .2, .2); c(claps(.7, 20, 8), 84.9, .2)
[c(ratchet(4, .1, 2000), t, .35, .2) for t in (86.0, 86.2)]; c(boing(210, .4), 86.42, .5, .2); c(thud(120, .14), 86.84, .4, .2); c(steel(1300, .3, 2), 86.85, .24, .2, 'room'); c(box(260, .1, .5), 86.95, .2, .2); c(step(5), 87.0, .2)
wh(87.5, .25, .35); c(ui(1200), 88.0, .3); c(ui(900), 88.8, .6); c(zap(.3, 3000, 300), 88.82, .35); c(boom(60, .5), 88.82, .5); wh(89.0, .4, .5)
c(spark_(2.0, 500, 3800), 89.4, .2, 0, 'cave'); [wh(89.4+i*.4, .34, .42, 200+60*i, 4200, .6, (-1)**i*.5, i) for i in range(5)]; [c(steel(500+i*130, .25, i), 89.8+i*.35, .18, (-1)**i*.5, 'cave') for i in range(5)]
c(creak(.5, 150), 91.6, .22, -.3, 'room'); c(clock(), 91.9, .16, .5, 'cave'); c(clock(1500), 92.4, .16, .5, 'cave'); c(wind(1.2, 300, 1500, 6), 92.2, .1); c(scratch(.2, 3, 2400), 92.6, .18)
c(ding(1568, 1.4), 93.52, .6, 0, 'plate'); c(slam(.4, 70), 93.54, .55); c(box(120), 93.76, .4)
[c(ratchet(5, .12, 1900), 94.55+i*.14, .3, (-1)**i*.3) for i in range(3)]; [c(click(2400+i*200), 94.7+i*.07, .4, -.6+i*.2) for i in range(7)]; c(glass(1500, .4), 95.04, .45, 0, 'plate'); c(boing(260, .3), 95.1, .2); wh(95.5, .3, .25)
[(c(rail(.1), 96.5+i*.12, .4, -.4+i*.2), c(box(190+i*20, .12), 96.58+i*.12, .5, -.4+i*.2)) for i in range(4)]; c(ui(1300), 97.5, .4); c(ui(1000), 98.12, .4); c(cash(.2), 98.2, .3); c(coin(2700, .5), 98.16, .4, 0, 'plate'); c(creak(.3, 200), 98.75, .35); c(creak(.9, 170), 98.98, .3, .1, 'cave'); [c(ratchet(3, .08, 900), 99.0+i*.16, .25) for i in range(5)]; wh(99.6, .5, .3)
c(shing(.9), 100.02, .6, 0, 'plate'); c(click(1800, .05), 99.94, .6); c(glass(2100, 1.), 100.06, .25, 0, 'hall')
[c(box(75, .35, 1), t, .85, 0, 'plate') for t in (101.5, 101.75)]; [c(modal(620, .25, ((1, 1, .06), (2.4, .6, .03), (4.1, .3, .015)), 3, .8), t, .8, 0, 'plate') for t in (101.5, 101.75)]; c(claps(.8, 24, 9), 101.9, .22); steps(101.0, 102.6, 12, .22, -.8, .8)
[(wh(t, .26, .45, 300, 4200, .95, (-.5, .5, 0)[i], i), c(box(100+i*14, .3, 1), t, .9, (-.5, .5, 0)[i], 'plate')) for i, t in enumerate((102.8, 103.6, 104.26))]
wh(105.0, .22, .6, 300, 3000, .97); c(modal(540, .4, ((1, 1, .09), (2.4, .6, .04), (4.1, .3, .02)), 4, 1.), 105.04, 1.2, 0, 'hall', .4); c(slam(.8, 48), 105.04, 1.05, 0, 'plate'); c(claps(1.1, 110, 11), 105.1, .5, 0, 'room'); c(peep(440, 2), 105.3, .12, -.7)
wh(105.85, .4, .3); c(rev(glass(1200, .6)), 106.2, .2); [(c(coin(2100+i*330, .9), (107.82, 108.16, 108.5)[i], .5, (-.5, 0, .5)[i], 'plate', .4), c(plop(500+i*150), (107.82, 108.16, 108.5)[i], .35, (-.5, 0, .5)[i])) for i in range(3)]; c(coins(9, .5, 4), 108.52, .22)
c(creak(.35, 190), 109.45, .18); wh(109.65, .3, .2); c(norm(bp(noise(.5, 70), 900, 4200)*np.sin(np.pi*T(.5)/.5)), 109.45, .14); c(glass(1700, .25), 110.33, .28); c(thud(160, .08), 110.33, .2); c(norm(lp(noise(.6, 72), 900)*np.sin(np.pi*T(.6)/.6)), 111.35, .14)
[c(coin(2300+i*140, .7), 112.16+i*.3, .5, (-1)**i*.2, 'room') for i in range(6)]; [c(glass(1400+i*90, .25), 112.18+i*.3, .3) for i in range(6)]; c(ding(1760, .8), 113.0, .25)

# ================================================================== ACT 4
[c(paper(.12, i, 90), t, .4) for i, t in enumerate((114.5, 115.3, 115.52))]; wh(116.2, .7, .65, 200, 3600, .6); c(wind(1., 300, 2600, 8), 115.8, .4); c(flutter(.6, 30, 2), 115.95, .55)
for i in range(46): t = 116.52+i*.032; c(box(90+(i*37) % 150, .16, .9), t, .30+.2*(i % 4 == 0), R.uniform(-.8, .8), 'room' if i % 3 == 0 else None)
c(slam(.8, 44), 116.75, .6); c(boom(44, 1.2), 117.95, .75, 0, 'plate'); [c(scooter(1.1, 78+i*8, 1.1, -(-1)**i, (-1)**i, i), 116.9+i*.5, .25) for i in range(4)]; c(ratchet(22, 1.2, 1500), 116.65, .18)
wh(118.8, .3, .45); [(wh(t-.01, .2, .4, 300, 3000, .96), c(slam(.5, 62+i*6, .2), t, .75, (0, -.4, .2)[i], 'plate')) for i, t in enumerate((118.92, 119.52, 119.74))]; wh(120.6, .4, .6, 150, 3000, .96); c(slam(1.2, 40, .2), 120.62, 1.2, 0, 'plate', .3); c(coins(34, 1.3, 7), 120.66, .6); wh(121.74, .25, .6, 400, 6000, .97); c(slam(.7, 52), 121.76, 1.05, 0, 'plate'); c(rip(.12), 121.77, .3)
[c(thud(140, .12), 122.62+i*.24, .3, (-.4, -.3)[i % 2], 'room') for i in range(3)]; c(creak(.4, 210), 122.6, .12, -.4); wh(123.2, .6, .35, 250, 2400, .5); c(ratchet(10, .7, 800), 123.0, .2); c(thud(80), 123.95, .45); c(creak(.4, 150), 124.0, .2)
wh(124.4, .4, .3); c(ui(800), 124.85, .25); c(keys(4, .4, 3), 125.0, .25)
for i, t in enumerate((125.68, 126.34, 127.07, 127.83)): wh(t+.05, .35, .42, 400, 6000, .5, (-.4, .4)[i % 2], i); c(ui(900+i*140), t, .55); c((coin(2300, .5), box(150), ratchet(5, .12, 1900), modal(620, .25, ((1, 1, .06), (2.4, .6, .03)), 3, .8))[i], t+.06, .55, (-.3, .3)[i % 2], 'room')
wh(128.65, .5, .45); c(slam(.4, 66), 128.72, .5); [c(plop(600+i*120), 128.74+i*.06, .4, -.4+i*.27) for i in range(4)]
c(paper(.35, 9, 60), 130.0, .4); c(paper(.2, 10, 90), 131.36, .45); steps(130.8, 131.4, 2, .2)
wh(132.1, .4, .3); [(c(step(i, 1), 132.06+i*.165, .55, -.6+i*.11), c(snap(), 132.14+i*.165, .22, -.6+i*.11)) for i in range(12)]
c(paper(.3, 11, 150), 134.2, .65, .2); [c(thud(125, .14), t, .5, .15) for t in (134.98, 135.24)]; c(claps(1.4, 110, 12), 134.45, .5, 0, 'room')
for i, t in enumerate((135.95, 136.4, 136.85, 137.3)): c(step(40+i, 1), t, 1., 0, 'hall', .3); c(thud(60, .25), t, .55); c(creak(.14, 200), t+.1, .08)
c(box(130), 137.55, .45, .2); c(creak(.3, 170), 138.0, .1); c(claps(.02, 1, 2), 138.97, .6); c(thud(150, .1), 138.97, .3)
wh(140.5, .4, .2); wh(141.85, .3, .6, 400, 8000, .95); c(pop(520), 141.9, .6); c(slam(.35, 90), 141.88, .5); c(pop(700), 142.02, .5); c(slam(.5, 58), 142.3, .7, 0, 'plate')
wh(143.2, .9, .55, 150, 4200, .5); [c(plop(500+i*70), 143.5+i*.12, .4, -.7+i*.2, 'plate') for i in range(8)]; wh(143.7, .35, .5, 300, 5000, .9); c(glass(800, .7), 143.74, .4, 0, 'plate'); c(slam(.5, 60), 143.74, .5); c(spark_(1.2, 300, 1600), 143.2, .13); wh(146.4, .5, .4)
for i, t in enumerate((146.62, 147.64, 148.45, 149.4)): wh(t-.01, .32, .6, 150, 3200, .96); c(slam(.9, 46+i*3, .25), t, 1.1, 0, 'plate'); c(glass(700+i*120, .6), t+.01, .4, 0, 'plate'); c(stone(.35), t, .3); [c(ui(1000+k*200), t+.35+k*.16, .16) for k in range(2)]
[wh(150.62+i*.07, .4, .4, 300, 6000, .5, (-.6, 0, .6, 0)[i], i) for i in range(4)]; c(steel(700, .6, 2), 150.72, .4, 0, 'plate'); c(slam(.7, 52), 150.72, .75, 0, 'plate'); c(shing(.9), 150.76, .4, 0, 'plate'); [(wh(151.75+i*.24, .2, .3, 600, 7000, .6, (-1)**i*.4, i), c(ui(1000+i*160), 151.75+i*.24, .4)) for i in range(4)]
[c(thud(120+(i*31) % 70, .12), 152.75+i*.033, .22+.006*i, R.uniform(-.5, .5)) for i in range(38)]; [c(cash(.1, i), 152.8+i*.16, .3, R.uniform(-.5, .5)) for i in range(8)]; wh(153.98, .3, .4, 300, 3000, .95); c(slam(.8, 50), 154.02, .85, 0, 'plate'); c(creak(.8, 110), 154.5, .22, 0, 'cave')
wh(156.38, .55, .8, 120, 3600, .96); c(slam(1.5, 36, .2), 156.42, 1.4, 0, 'plate', .35); c(stone(1.2), 156.44, .8); [c(thud(100+(i*37) % 120, .14), 156.55+.9*(i/26)**.8, .35, R.uniform(-.8, .8)) for i in range(26)]; c(flutter(1., 60, 5), 156.5, .4); wh(157.2, .3, .4); c(box(120, .3, 1), 157.24, .7, 0, 'plate')
[c(plop(380+i*14), 157.86+i*.016, .16, -.8+(i % 5)*.4) for i in range(50)]; wh(158.15, .4, .45); c(slam(.6, 58), 158.2, .75, 0, 'plate'); c(slam(.4, 70), 158.72, .6, 0, 'plate'); c(coins(10, .5, 9), 158.74, .25)
wh(160.2, .7, .22, 250, 1600, .5); steps(160.72, 161.15, 2, .3, .5, .3); [c(flap(i), 161.1+(i % 9+.7*(i//9))*.06+.02, .3, -.8+(i % 9)*.2, 'room') for i in range(0, 36, 2)]; c(shing(1.), 161.7, .16, 0, 'cave')
wh(163.4, 1., .8, 120, 4600, .9); c(boom(38, 2.), 163.45, 1.1, 0, 'hall', .3); [c(click(2200+i*50), 163.5+i*.025, .25, R.uniform(-.9, .9), 'plate') for i in range(40)]; [wh(163.6+i*.11, .6, .18, 300, 5000, .5, -.8+i*.16, i) for i in range(10)]; [c(plop(500+i*60), 163.5+i*.06, .25, -.8+i*.16, 'plate') for i in range(11)]
wh(165.42, .3, .6, 200, 3600, .96); c(slam(.7, 54, .2), 165.46, .85, 0, 'plate'); c(ui(1100), 165.72, .75); c(ding(1568, .9), 165.76, .35, 0, 'plate'); wh(166.36, .4, .45); c(keys(4, .36, 5), 166.5, .6); c(ui(900), 167.46, .5); wh(167.5, .26, .6, 200, 3600, .97); c(slam(.9, 44, .15), 167.54, 1.15, 0, 'plate', .2); c(shing(.6), 167.56, .3)
n = int(DUR*SR); y = FX.out()[:, :n]; a = AMB.out()[:, :n]
np.save('sfx.npy', y.astype(np.float32)); np.save('amb.npy', a.astype(np.float32)); print('sfx peak', round(float(np.abs(y).max()), 2), 'amb peak', round(float(np.abs(a).max()), 2))
