"""elc01 v2 - THE SCORE of "Khaali Dabba". One heartbeat (about 90 to the minute) runs under the whole film, so nothing jerks from scene to scene.
   One tune: four syllables, KHA-LI DAB-BA. He is mocked with it in D minor; the city sings it back to him in D major. It is first a lonely flute, then a
   guitar, then a street, then an orchestra, and at the end a single felt piano and everybody. The comedy is left to the foley; the music only ever cares about him.
   Silences: 3.34 (nahi hai) · 60.40 (so that one ting is heard) · 77.4 (the fall) · 104.78 (before BIKA) · 156.2 (before the number)."""
import numpy as np, sys, time
from band import *
DUR = 168.2667; N = int((DUR+5)*SR); NAMES = ('keys', 'pad', 'lead', 'low', 'perc'); DRY = {k: np.zeros((2, N), np.float32) for k in NAMES}; WET = np.zeros((2, N), np.float32); KICKS = []; RN = np.random.default_rng(17); T0 = time.time()
def put(x, t, g=1., pan=0., bus='keys', send=.25):
    x = np.atleast_2d(x); i = int(round(t*SR))
    if i < 0: x = x[:, -i:]; i = 0
    m = min(x.shape[1], N-i)
    if m <= 0 or g <= 0: return
    L, R = (x[0], x[0]) if x.shape[0] == 1 else x; a = (pan+1)*np.pi/4; l, r = L[:m]*np.cos(a)*1.414*g, R[:m]*np.sin(a)*1.414*g
    DRY[bus][0, i:i+m] += l; DRY[bus][1, i:i+m] += r
    if send: WET[0, i:i+m] += l*send; WET[1, i:i+m] += r*send
CH = {'Dm9': (0, (12, 15, 19, 22, 28)), 'Dm': (0, (12, 15, 19, 24)), 'Bb': (-4, (8, 15, 19, 24)), 'F': (3, (15, 19, 22, 27)), 'C': (-2, (10, 14, 17, 24)), 'Gm9': (-7, (17, 20, 24, 31)), 'Asus': (-5, (7, 14, 19, 24)), 'A7': (-5, (7, 14, 17, 23)),
      'D': (0, (12, 16, 19, 26)), 'D/F#': (4, (12, 16, 19, 26)), 'A/C#': (-1, (14, 19, 23, 26)), 'Bm7': (-3, (12, 16, 19, 21)), 'G': (-7, (12, 17, 21, 28)), 'Em7': (2, (14, 17, 21, 24)), 'A': (-5, (14, 19, 23, 26)), 'G/A': (-5, (12, 17, 21, 26)), 'F#m7': (4, (16, 19, 23, 26)), 'Dend': (0, (12, 19, 24, 28))}
class Sec:
    def __init__(s, a, b, beats, ch):
        s.a, s.L, s.nb, s.bt = a, b-a, beats, (b-a)/beats; s.ch = []; q = 0
        for c, l in ch: s.ch.append((q, l, c)); q += l
        if abs(q-beats) > .02: print('chords of', a, 'are', q, 'beats, not', beats)
    def t(s, b): return s.a+b*s.bt
    def b(s, t): return (t-s.a)/s.bt
    def c(s, b): return CH[[c for q, l, c in s.ch if q <= b+1e-6][-1]]
    # ---- harmony
    def pad(s, g=.3, b0=0, b1=None, bright=1900, oct=0, vo=0, a=.4, low=1, send=.5):
        b1 = b1 or s.nb
        for q, l, c in s.ch:
            x, y = max(q, b0), min(q+l, b1)
            if y-x < .05: continue
            d = (y-x)*s.bt+.55; root, v = CH[c]; v = v+((root+12,) if low else ())
            for i, n in enumerate(v): put(section_c(hz(n+oct), round(d, 3), a if x else min(a, .3), .6, bright, i), s.t(x)-.04, g/len(v)**.6, (i/len(v)-.4)*.7, 'pad', send)
            if vo:
                for i, n in enumerate(v[1:4]): put(voices(hz(n+12), round(d, 3), .4, .7), s.t(x)-.04, g*vo/3, (-.5, 0, .5)[i], 'pad', .7)
    def comp(s, f, rh, g=.3, per=2., v=.5, d=1.6, oct=0, strum=.012, b0=0, b1=None, pan=0, send=.3):
        """block chords in a rhythm that repeats every `per` beats"""
        b1 = b1 or s.nb; k = b0
        while k < b1-.02:
            for r in rh:
                b, w = (r, 1) if not isinstance(r, tuple) else r
                if k+b < b1-.02:
                    for i, n in enumerate(s.c(k+b)[1]): put(f(hz(n+oct), d, v), s.t(k+b)+i*strum+RN.normal(0, .004), g*w*RN.uniform(.88, 1.08)/2, pan, 'keys', send)
            k += per
    def arp(s, f, pat, g=.3, step=.5, v=.5, d=1.5, oct=0, b0=0, b1=None, pan=0, send=.3, sw=0.):
        """broken chords: 0-3 voicing, 4-7 an octave up, r the root, . a rest"""
        b1 = b1 or s.nb; n = int(round((b1-b0)/step))
        for i in range(n):
            c = pat[i % len(pat)]; b = b0+i*step+(sw*step if i % 2 else 0)
            if c == '.' or b > b1-.02: continue
            r, vv = s.c(b); m = r+12 if c == 'r' else vv[int(c) % 4]+12*(int(c)//4); put(f(hz(m+oct), d, v), s.t(b)+RN.normal(0, .004), g*(1.12 if i % int(1/step) == 0 else .86)*RN.uniform(.88, 1.1), pan+(int(c) % 4-1.5)*.08 if c != 'r' else pan, 'keys', send)
    def low(s, pat='r...r.5.', g=.55, step=.5, len_=.95, b0=0, b1=None, oct=0):
        """bass line. r root, 5 fifth, 8 octave, a an approach note into the next chord, - hold"""
        b1 = b1 or s.nb; n = int(round((b1-b0)/step)); seq = [pat[i % len(pat)] for i in range(n)]; last = None
        for i, c in enumerate(seq):
            b = b0+i*step; new = any(abs(q-b) < .02 for q, _, _ in s.ch)
            if new: c = 'r'
            if c in '.-': continue
            k = 1
            while i+k < n and seq[i+k] == '-' and not any(abs(q-(b+k*step)) < .02 for q, _, _ in s.ch): k += 1
            r = s.c(b)[0]; m = {'r': r, '5': r+7 if r < 0 else r-5, '8': r+12, 'a': s.c(min(b+step*k+.01, s.nb-.1))[0]-1}[c]; put(bass(hz(m+oct), round(k*step*s.bt*len_, 3)), s.t(b)+RN.normal(0, .003), g*(1 if c != 'a' else .7), 0, 'low', .03)
    # ---- rhythm: one letter per quarter of a beat. x full, o soft, , a ghost
    def dr(s, x, pat, g=.3, pan=0, send=.12, b0=0, b1=None, sw=.10, step=.25, kick=0):
        b1 = b1 or s.nb; n = int(round((b1-b0)/step))
        for i in range(n):
            c = pat[i % len(pat)]
            if c in '. ': continue
            t = s.t(b0+i*step+(sw*step if i % 2 else 0))+RN.normal(0, .0035); w = {'x': 1, 'o': .6, ',': .32}[c]*RN.uniform(.88, 1.1); put(x[i % len(x)] if isinstance(x, list) else x, t, g*w, pan, 'perc', send)
            if kick: KICKS.append((t, w))
    def groove(s, lv=1., b0=0, b1=None, kick='x.....o.x.o.....', back='....x.......x..,', sh='o,x,o,x,', tab=None, clap=0, frame_=0):
        k = dict(b0=b0, b1=b1); s.dr(KK, kick, .62*lv, 0, .03, kick=1, **k); s.dr(BR, back, .22*lv, .08, .25, **k); s.dr(SHK, sh, .085*lv, -.35, .1, **k)
        if tab: s.dr([NA, TE, TI, TE], tab, .17*lv, .32, .22, **k); s.dr(GE, 'x.....x...o.....', .2*lv, -.15, .12, **k)
        if clap: s.dr(CL, '....x.......x...', .20*clap, 0, .35, **k)
        if frame_: s.dr(FR, 'x..o..x.x..o..o.', .34*frame_, .1, .2, **k)
    # ---- voices
    def sing(s, notes, g=.4, oct=24, pan=0, send=.55, b0=0, air=1.): notes = [(q[0]+b0,)+tuple(q[1:]) for q in notes]; d = (max(q[0]+q[1] for q in notes)+.2)*s.bt+.4; put(bansuri(notes, s.bt, d, oct, int(s.a), air), s.a, g, pan, 'lead', send)
    def bow(s, notes, g=.4, oct=12, pan=0, send=.5, b0=0, bright=2600): notes = [(q[0]+b0,)+tuple(q[1:]) for q in notes]; d = (max(q[0]+q[1] for q in notes)+.2)*s.bt+.6; put(bowed(notes, s.bt, d, oct, int(s.a), bright), s.a, g, pan, 'lead', send)
    def play(s, f, notes, g=.35, oct=24, v=.6, d=1.4, pan=0, send=.35, b0=0, oct2=0):
        for q in notes:
            t = s.t(q[0]+b0)+RN.normal(0, .003); w = g*(q[3] if len(q) > 3 else 1); put(f(hz(q[2]+oct), d, v), t, w, pan, 'keys', send)
            if oct2: put(f(hz(q[2]+oct+12), d, v), t+.006, w*oct2, pan, 'keys', send)
def at(x, t, g=.4, pan=0, bus='keys', send=.35): put(x, t, g, pan, bus, send)
def chord(t, c, g=.4, f=felt, v=.7, d=2.6, strum=.014, oct=0, bassn=1):
    r, vv = CH[c]; [put(f(hz(n+oct), d, v), t+i*strum, g/2, (i-1.5)*.12, 'keys', .4) for i, n in enumerate(vv)]
    if bassn: put(bass(hz(r), min(1.4, d)), t, g*1.1, 0, 'low', .05)
def land(t, c, g=.5, cym=1, dp=1):
    """the orchestra arrives: deep drum, low strings, a piano chord, air"""
    put(KK, t, .7*g, 0, 'perc', .1); KICKS.append((t, 1)); put(FR, t, .6*g, 0, 'perc', .4); chord(t, c, g*.9, v=.9)
    if dp: put(deep(1.6, CH[c][0]-12 if CH[c][0] > -4 else CH[c][0]), t, .5*g, 0, 'low', .1)
    if cym: put(SPL, t, .34*g, 0, 'perc', .4)
def lift(t, g=.3, d=1.6): put(SWC if d == 1.6 else swellcym(d), t-d, g, 0, 'perc', .25)
KK, BR, SD, SHK, CL, FR, SPL, SWC = soft_kick(), brushhit(), side(), [shake(.09, i) for i in range(4)], palmclap(), frame(), splash(), swellcym(); NA, TE, TI, GE = [lp(tabla(k), 6500) for k in ('na', 'te', 'tin', 'ge')]
# ------------------------------------------------------------------ the tune, eight bars of it. semitones above D
A1 = [(0, .75, 7), (.75, .75, 9), (1.5, .5, 5), (2, 2, 4)]; A1s = [(0, .75, 7), (.75, .75, 9), (1.5, .5, 5), (2, 1.5, 4)]            # kha-li dab-ba
THEME = [(0, .75, 7), (.75, .75, 9), (1.5, .5, 5), (2, 1.25, 4), (3.25, .25, 4), (3.5, .5, 5), (4, .75, 7), (4.75, .75, 9), (5.5, .5, 12), (6, 1.5, 14), (7.5, .5, 12), (8, 1, 16), (9, .5, 14), (9.5, .5, 12), (10, 1.5, 14), (11.5, .5, 9), (12, 1, 12), (13, .5, 11), (13.5, .5, 9), (14, 2.4, 12)]
M1 = [(0, .75, 7), (.75, .75, 8), (1.5, .5, 5), (2, 1.75, 3)]
def cutm(m, b): return [(q[0], min(q[1], b-q[0]), q[2]) for q in m if q[0] < b-.1]

# ============ 0 · the biggest shop, and a question
s = Sec(0, 3.83, 6, [('Dm9', 2), ('Bb', 2), ('C', 1), ('Dm', 1)]); at(deep(2.2, 0), 0, .75, 0, 'low'); at(SPL, 0, .2, 0, 'perc'); s.pad(.42, a=.12, b1=5.2); s.arp(nylon, 'r.1320.1', .34, .5, b1=5); s.arp(kalimba, '5764', .13, .5, oct=12, pan=.4, b1=5); s.low('r-.rr-5-', .6, b1=5); s.groove(.95, 0, 5, 'x..o..x.', '....x...', 'o,x,'); s.bow(M1, .40, 12, -.1); s.sing(M1, .20, 24, .2); lift(3.34, .22, 1.2)
at(felt(hz(31), 1.6, .4), 3.42, .34); at(felt(hz(27), 1.8, .35), 3.62, .28)
# ============ 1 · only boxes on the shelf
s = Sec(3.83, 6.1, 3, [('Bb', 1.5), ('C', 1.5)]); s.arp(kalimba, '01234567', .24, .25, oct=12, b1=2.9); s.arp(nylon, 'r213', .3, .5); s.pad(.22, bright=1500); lift(6.1, .34); at(TI, 4.95, .3, 0, 'perc'); at(TI, 5.3, .3, 0, 'perc')
# ============ 2 · and yet, three hundred a day
s = Sec(6.1, 9.37, 5, [('Bb', 1.8), ('F', 1.6), ('C', 1.6)]); land(6.1, 'Bb', .6); land(7.28, 'F', .75); s.pad(.5, bright=2600, vo=.5, a=.1); s.groove(1.05, tab='x.xx.xx.', frame_=.7); s.low('r-rr-58-', .62); s.arp(nylon, 'r1324231', .3, .25, d=.9); m = [(0, .5, 7), (.5, .5, 8), (1, .5, 10), (1.8, .75, 12), (2.55, .5, 10), (3.05, .5, 8), (3.4, 1.5, 7)]; s.bow(m, .5, 12, -.15, bright=3200); s.sing(m, .28, 24, .2)
# ============ 3 · two years back: a room, a flute, no money
s = Sec(9.37, 17.57, 12, [('Dm9', 4), ('Bb', 3), ('F', 1), ('Gm9', 2), ('Asus', 1), ('A7', 1)]); s.arp(felt, 'r213.2.1', .30, .5, v=.4, d=2.4); s.pad(.15, bright=1200, send=.7); s.sing([(0, 1.5, 7), (1.5, .5, 8), (2, 1, 5), (3, 2.2, 3), (6.4, .5, 2), (6.9, .5, 3), (7.4, 1.4, 5), (9, .75, 8), (9.75, .75, 7), (10.5, 1.2, 4)], .34, 24, .12, .75); s.arp(nylon, '0123', .18, .25, oct=12, b0=3.6, b1=6.6, pan=-.35, d=.8); at(chime(hz(36)), 10.62, .16, .2); s.low('r---', .34, 1, b0=4)
for t in (16.62, 17.02): at(side(), t, .5, -.2, 'perc')
# ============ 4 · running: the street under his feet
s = Sec(17.57, 25.8, 12, [('Dm9', 2), ('F', 2), ('C', 2), ('Bb', 2), ('Dm9', 2), ('Gm9', 1), ('A7', 1)]); s.arp(nylon, 'r132r231', .34, .25, .6, .7); s.groove(.95, tab='x.xxx.x.', kick='x..o..x...x.o...'); s.low('r.r5r.8a', .58, .5, .7); s.pad(.2, bright=1500); m = cutm(THEME, 8); mn = {9: 8, 4: 3, 16: 15}; s.play(kalimba, [(b, l, mn.get(n, n)) for b, l, n in m], .26, 24, d=.9, pan=.25, oct2=.3); s.bow([(3.7, .5, 12), (4.2, .5, 10), (4.7, .5, 8), (5.2, 1.2, 7), (6.9, .5, 8), (7.4, .5, 7), (7.9, .5, 5), (8.4, 1.6, 3), (10.2, .7, 2), (10.9, .9, 1)], .30, 12, -.2)
# ============ 5 · three notes on the counter; Papa
s = Sec(25.8, 29.3, 5, [('Gm9', 1.6), ('Bb', 1.4), ('Dm9', 2)])
for t, n in ((25.92, 24), (26.1, 22), (26.28, 19)): at(felt(hz(n), 2.6, .5), t, .5)
s.pad(.26, .9, bright=1300, send=.7); s.sing([(1.6, .6, 7), (2.2, .6, 8), (2.8, .5, 5), (3.3, 1.5, 3)], .36, 24, 0, .75); s.arp(felt, '.0.1.2.1', .2, .5, .35, 2.2, b0=1.5); s.low('r---', .36, 1, b0=1.6)
# ============ 6 · a new box, and tired legs
s = Sec(29.3, 32.4, 5, [('Bb', 2), ('C', 1.5), ('Dm9', 1.5)]); s.arp(nylon, 'r132', .32, .25, d=.8); s.groove(.8, kick='x..o..x.', tab='x..xx.x.'); s.low('r-.r', .55, .5); s.pad(.22, bright=1600); s.play(kalimba, [(0, 0, 7), (.75, 0, 8), (1.5, 0, 5), (2, 0, 3), (3.5, 0, 7), (3.75, 0, 12), (4, 0, 15)], .28, 24); lift(32.4, .16, 1.2)
# ============ 7 · nobody there any more
s = Sec(32.4, 35.9, 5, [('Gm9', 2.5), ('Asus', 1.25), ('A7', 1.25)]); at(deep(2.4, -5), 32.46, .5, 0, 'low'); s.pad(.2, .3, bright=1000, send=.9); at(section(hz(43), 3.2, 1.2, 1.2, 3000), 32.5, .05, .3, 'pad', .9)
for t, n in ((33.3, 31), (33.72, 29), (34.14, 27), (34.62, 24), (35.2, 23)): at(felt(hz(n), 2.4, .35), t, .34, 0, 'keys', .6)
# ============ 8 · night. he counts, and then he thinks
s = Sec(35.9, 43.75, 12, [('Dm9', 3), ('Bb', 3), ('Gm9', 2), ('C', 2), ('A7', 2)]); s.comp(tines, [0, (.75, .6), (1.5, .7)], .30, 2., .45, 1.5, send=.4, b1=6); s.dr(SD, 'x...o...', .26, .3, .3, b1=6); s.dr(SHK, '..o.', .07, -.3, b1=6); s.low('r--.5-r-', .5, .5, b1=6); s.dr(KK, 'x.......o.......', .5, b1=6, kick=1); s.pad(.24, 3, bright=1500, vo=.4); s.arp(kalimba, '01234543', .17, .5, oct=12, b0=6, pan=.2, send=.6); s.arp(felt, 'r..2..1.', .24, .25, .35, 2.4, b0=6, send=.5)
s.sing([(6.2, .6, 5), (6.8, .6, 7), (7.4, 1.6, 8), (9.2, .5, 7), (9.7, .5, 10), (10.2, 1.3, 9)], .24, 24, -.1, .8); lift(43.75, .2); land(37.72, 'Bb', .42, 0); land(38.78, 'Gm9', .4, 0)
# ============ 9 · the city has everything: the first major chord of the film
s = Sec(43.75, 45.76, 3, [('G', 1.06), ('D', 1.94)]); s.pad(.55, bright=3000, vo=1, a=.5); land(44.46, 'D', .75); s.bow([(0, .5, 7), (.5, .5, 9), (1, .5, 12), (1.5, 1.4, 16)], .45, 12, -.1, bright=3400); s.arp(chime, '01234567', .11, .125, oct=24, b0=1.06, b1=2.4, pan=.3, send=.7); s.sing([(1.06, .44, 14), (1.5, 1.3, 16)], .2, 24, .2)
# ============ 10 · work starts: guitar, hands, hope
s = Sec(45.76, 51.72, 9, [('D', 2), ('A/C#', 2), ('Bm7', 2), ('G', 3)]); s.arp(nylon, 'r1323132', .36, .25, .55, .9); s.groove(.85, tab='x.xx.xx.'); s.low('r--r5-8-', .56, .5); s.pad(.2, bright=1700, b0=2); s.sing(cutm(THEME, 8.6), .34, 24, .12); s.play(kalimba, [(b+4, 0, n) for b, l, n in A1], .18, 24, pan=-.35); s.comp(tines, [(0, 1), (1.5, .5)], .14, d=1.4)
# ============ 11 · the showroom laughs; one empty box
s = Sec(51.72, 55.26, 5, [('Gm9', 1.7), ('Bb', 1.3), ('Dm9', 2)]); s.pad(.3, bright=1200, send=.7); s.low('r---', .5, .5); s.dr(SD, 'x...', .2, .2, .4, b1=2); s.play(felt, [(0, 0, 8), (.5, 0, 7), (1, 0, 5), (1.7, 0, 3)], .34, 24, .5, 2.); [at(nylon(hz(n), 1.2, .5), t, .4, 0) for t, n in ((53.7, 19), (54.0, 15), (54.2, 14), (54.5, 12))]; s.sing([(3.3, .5, 3), (3.8, 1.1, 5)], .22, 24, 0, .8)
# ============ 12 · one man says yes; dust
s = Sec(55.26, 59.64, 6, [('G', 1.5), ('D', 1), ('Em7', 1.5), ('Bm7', 1), ('A', 1)]); s.arp(nylon, 'r213', .3, .5, d=1.8); s.sing([(0, .75, 7), (.75, .75, 9), (1.5, .5, 5), (2, 1.4, 4), (4.1, .5, 2), (4.6, .5, 4), (5.1, .85, 7)], .34, 24, .1, .65); s.pad(.22, bright=1500, send=.6); s.low('r---', .42, .5); [at(felt(hz(n), 1.4, .35), 57.28+i*.15, .22, -.3+i*.1) for i, n in enumerate((36, 33, 31, 28, 26, 24))]; at(chime(hz(43)), 59.1, .12, .3, send=.7)
# ============ 13 · three days, then nothing at all
for i, c in enumerate(('D', 'Em7', 'F#m7')): chord(59.66+i*.24, c, .5, d=.8); at(section_c(hz((24, 26, 28)[i]), .3, .03, .1, 3000), 59.66+i*.24, .22, 0, 'pad')
# ============ 14 · the first order: everyone runs, and this time there is a tune
s = Sec(61.1, 65.64, 7, [('D', 2), ('A/C#', 2), ('Bm7', 1), ('G', 2)]); s.arp(nylon, 'r1324231', .36, .25, .65, .8); s.groove(1, tab='x.xxx.xx', clap=.6); s.low('r.r58.r5', .6, .5, .8); s.pad(.3, bright=2100); s.sing(cutm(THEME, 6.9), .36, 24, .12); s.bow([(b, l, n) for b, l, n in cutm(THEME, 6.9) if b >= 4], .3, 12, -.2); at(chime(hz(40)), 64.95, .2, .2); lift(65.64, .2, 1.2)
# ============ 15 · eleven shops, one instrument after the other, then the whole street plays
s = Sec(65.64, 72.72, 11, [('D', 2), ('A/C#', 1.23), ('Bm7', 2), ('G', 2), ('Em7', 1), ('A', 1.9), ('D', .87)]); SC = (0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24)
for i in range(11): t = 65.9+i*.168; at((nylon, kalimba, felt)[i % 3](hz(12+SC[i]), 1.6, .6), t, .34, -.7+i*.14); at((GE, TE, NA, TI)[i % 4], t, .22, .6-i*.12, 'perc')
s.pad(.2, 0, 3.2, 1500); land(67.72, 'Bm7', .75); s.pad(.46, 3.23, 10.1, 2700, vo=.5); s.groove(1.1, 3.23, 10.1, tab='x.xx.xxx', clap=.9, frame_=.6); s.low('r.r58.5r', .62, .5, b0=3.23, b1=10.1); s.arp(nylon, '1324', .28, .25, d=.8, b0=3.23, b1=10.1); m = [(0, .75, 7), (.75, .75, 9), (1.5, .5, 12), (2, 1.5, 14), (3.5, .5, 12), (4, 1, 16), (5, .5, 14), (5.5, .5, 12), (6, .8, 14)]; s.bow(m, .5, 12, -.15, b0=3.23, bright=3300); s.sing(m, .28, 24, .2, b0=3.23); lift(72.14, .3); at(deep(1.6), 72.16, .6, 0, 'low'); chord(72.16, 'D', .5)
# ============ 16 · scan, bill, done
s = Sec(72.72, 76.2, 5, [('G', 2), ('A', 2), ('D', 1)]); s.comp(tines, [0, (.75, .55), (1.5, .75)], .30, 2., .5, 1.1); s.groove(.7, kick='x.....x.', back='....x...', sh='..x.'); s.low('r--.5-r-', .52, .5); [at(chime(hz(n)), t, .18, 0) for t, n in ((74.66, 43), (75.48, 45), (76.02, 48))]; s.play(kalimba, [(0, 0, 4), (.5, 0, 7), (1, 0, 9), (2.5, 0, 9), (3, 0, 7), (4, 0, 12)], .2, 24, pan=.25)
# ============ 17 · one hand, one shoulder
s = Sec(76.2, 77.62, 2, [('Em7', 1), ('A', 1)]); s.arp(nylon, 'r132', .26, .25, d=.6, b1=1.6); s.pad(.24, b1=1.6, bright=1500); s.low('r-', .42, .5, b1=1.5)
# ============ 18 · it falls
at(section(hz(40), 1.6, 1.3, .06, 2600)[:, ::1], 77.5, .12, -.2, 'pad', .8); at(section(hz(39), 1.6, 1.3, .06, 2600), 77.5, .10, .2, 'pad', .8); [at(FR, t, g, 0, 'perc', .4) for t, g in ((77.8, .34), (77.95, .2), (78.35, .36), (78.5, .22), (78.82, .4))]; at(deep(2.6, -5), 79.06, .85, 0, 'low', .2); at(felt(hz(-5), 3.4, .8), 79.06, .55); [at(felt(hz(n), 2.8, .35), t, .38, 0, 'keys', .6) for t, n in ((79.5, 20), (79.85, 19), (80.2, 15))]; at(section_c(hz(12), 2., .6, .7, 1100), 79.2, .16, 0, 'pad', .7); at(section_c(hz(17), 2., .6, .7, 1100), 79.2, .12, .2, 'pad', .7)
# ============ 19 · she sells it: three offers, each one higher
s = Sec(80.64, 85.8, 8, [('D', 2), ('G', 1.6), ('Em7', 1), ('A', .95), ('D', 2.45)]); s.arp(nylon, 'r213', .32, .25, .5, .9); s.groove(.8, 2.4, tab='x..xx.x.'); s.low('r--r5-r-', .52, .5); s.pad(.2, bright=1700, b0=1.5); [(at(felt(hz(n+12), 1.6, .7), t, .34, (-.3, .3, 0)[i]), at(felt(hz(n+24), 1.6, .6), t, .2, (-.3, .3, 0)[i])) for i, (t, n) in enumerate(((82.3, 16), (82.72, 19), (83.14, 23)))]; land(84.22, 'D', .55); s.sing([(0, .75, 4), (.75, .75, 5), (1.5, .5, 7), (2, .5, 9)], .24, 24, .1); m = [(0, .5, 7), (.5, .5, 9), (1, .5, 5), (1.5, .95, 4)]; s.sing(m, .34, 24, .1, b0=5.55); s.bow(m, .3, 12, -.2, b0=5.55)
# ============ 20 · he cannot repair it; one press
s = Sec(85.8, 89.34, 5, [('Bm7', 1.6), ('Em7', 1.4), ('G', 1.2), ('A', .8)]); s.arp(nylon, 'r.1.2.1.', .34, .25, .5, .5, b1=1.6); s.dr(SD, 'x..o', .2, .2, .25, b1=2); s.low('r.', .46, .5, .6, b1=1.5); s.pad(.2, 1.6, bright=1500); s.arp(kalimba, '01234567', .2, .25, oct=12, b0=2, pan=.2); s.low('r-', .5, .5, b0=1.6); s.dr(KK, 'x...o...', .5, b0=1.6, kick=1); at(chime(hz(48)), 88.82, .18); lift(89.34, .14, 1.2)
# ============ 21 · the request climbs the crooked house; the man nobody finds
s = Sec(89.34, 93.54, 6, [('Bm7', 1.55), ('A', 1.55), ('Em7', 2.9)]); UP = (9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36, 38, 40, 43)
for i, n in enumerate(UP): at(nylon(hz(n), 1., .6), 89.36+i*.135, .3, -.4+(i % 5)*.2); at(kalimba(hz(n+12)), 89.42+i*.135, .12, .4-(i % 5)*.2, send=.5)
s.pad(.22, bright=1800, b1=3.1); s.low('r-', .5, .5, b1=3); s.dr(KK, 'x.......', .5, b1=3, kick=1); s.pad(.18, 3.1, bright=1000, send=.9); s.sing([(3.15, .6, 14), (3.75, .5, 12), (4.25, 1.4, 9)], .3, 24, 0, .85); lift(93.54, .22, 1.2)
# ============ 22 · he has work
s = Sec(93.54, 100.9, 11, [('D', 2), ('A/C#', 2), ('Bm7', 2), ('G', 2), ('Em7', 1), ('A', .55), ('D', 1.45)]); land(93.54, 'D', .7); s.arp(nylon, 'r1324231', .34, .25, .6, .8); s.groove(1.05, 0, 9.4, tab='x.xxx.xx', clap=.8, frame_=.5); s.low('r.r58.5r', .6, .5, .85, b1=9.4); s.pad(.38, bright=2400); s.sing(cutm(THEME, 9.4), .34, 24, .15); s.bow(cutm(THEME, 9.4), .36, 12, -.2, bright=3000); s.play(felt, [(b, l, n) for b, l, n in THEME if 4 <= b < 8], .16, 24, d=1.2, oct2=.5); land(99.94, 'D', .5, 1, 0); [at(chime(hz(24+(0, 4, 7, 12, 16, 19, 24, 28)[i])), 100.02+i*.06, .12, -.6+i*.17, send=.7) for i in range(8)]
# ============ 23 · the auction: one step up with every bid
s = Sec(100.9, 105.04, 6, [('Bm7', 1.5), ('Bm7', 1.4), ('F#m7', 1.15), ('G', .7), ('A', 1.25)]); s.dr(KK, 'x...', .5, b1=5.55, kick=1); s.low('rr', .46, .5, .6, b1=5.55); s.pad(.3, b1=5.6, bright=1900, a=.2); n = int(5.5/.25)
for i in range(n): b = i*.25; vv = s.c(b)[1]; at(nylon(hz(vv[(0, 2, 1, 3)[i % 4]]+12), .5, .6), s.t(b), .16+.012*i, (-1)**i*.25); at(section_c(hz(vv[(1, 3)[i % 2]]+12), .16, .02, .07, 3600), s.t(b), .06+.008*i, (-1)**i*.4, 'pad', .3)
[(at(felt(hz(q), 1.4, .8), t, .4), at(felt(hz(q+12), 1.4, .8), t, .28), at(FR, t, .5, 0, 'perc', .3)) for t, q in ((102.8, 21), (103.6, 23), (104.26, 24))]; lift(104.78, .26, 1.2)
# ============ 24 · sold. now count: three coins
s = Sec(105.04, 109.2, 6, [('D', 2.4), ('G', 1.6), ('A', .9), ('D', 1.1)]); land(105.04, 'D', .95); s.pad(.4, bright=2400, vo=.5, a=.1); s.groove(.85, 0, 6, tab='x..xx.x.'); s.low('r--r5-r-', .54, .5); s.arp(nylon, 'r213', .28, .25, d=.9, b0=1); [(at(chime(hz(n)), t, .2, p), at(felt(hz(n-12), 1.6, .6), t, .3, p)) for t, n, p in ((107.82, 36, -.4), (108.16, 40, 0), (108.5, 43, .4))]; s.sing([(4.0, .5, 7), (4.5, .5, 9), (5, .9, 12)], .28, 24)
# ============ 25 · clean hands, hot chai
s = Sec(109.2, 114.2, 8, [('G', 2), ('F#m7', 1), ('Bm7', 1), ('Em7', 1.5), ('A', 1.5), ('D', 1)]); s.comp(tines, [0, (.66, .5), (1.66, .7)], .32, 2., .45, 1.4, send=.35); s.dr(BR, '....x...', .16, .1, .3); s.dr(SHK, 'o..o', .06, -.3, sw=.3); s.dr(KK, 'x.....o.', .42, kick=1); s.low('r--5r-8-', .54, .5); s.sing([(0, .66, 9), (.66, .34, 7), (1, 1.4, 4), (2.66, .34, 7), (3, .66, 9), (3.66, 1.2, 12), (5, .66, 11), (5.66, .34, 9), (6, 1.8, 7)], .32, 24, .1, .5); [at(chime(hz(n)), 112.2+i*.36, .13, -.3+i*.15) for i, n in enumerate((36, 40, 43, 48, 52))]
# ============ 26 · remember the three notes? the wind takes them
for t, n in ((114.5, 24), (115.3, 22), (115.52, 19)): at(felt(hz(n), 2.4, .5), t, .48, 0, 'keys', .5)
s = Sec(114.2, 116.5, 3, [('Gm9', 1.8), ('A', 1.2)]); s.pad(.24, bright=1400, send=.6); lift(116.5, .42); at(SWC, 115.0, .14, 0, 'perc'); s.bow([(1.9, .35, 7), (2.25, .35, 9), (2.6, .35, 11)], .34, 12)
# ============ 27 · three hundred: the whole city sings it
s = Sec(116.5, 122.56, 9, [('D', 2), ('A/C#', 1.6), ('Bm7', 1.2), ('G', 1.32), ('D', 2.88)]); land(116.5, 'D', .95); s.pad(.6, bright=3000, vo=.9, a=.06); s.groove(1.2, tab='x.xxx.xx', clap=1.1, frame_=.9, kick='x.....x.x..x....'); s.low('r.rr8.5r', .66, .5, .85); s.arp(nylon, 'r1324231', .32, .25, .7, .8); m = cutm(THEME, 6)+[(6.12, 1, 16), (7.12, .4, 14), (7.52, .5, 12), (8, .95, 14)]; s.bow(m, .62, 12, -.12, bright=3600); s.bow(m, .28, 24, .25, bright=3800); s.sing(m, .28, 24, .15); s.play(felt, m, .24, 24, .8, 1.3, oct2=.6); land(120.62, 'D', .9); land(121.76, 'A', .6)
# ============ 28 · he does not run any more
s = Sec(122.56, 129.7, 11, [('G', 2), ('A', 2), ('F#m7', 1), ('Bm7', 2), ('G', 1.2), ('A', 1.3), ('D', 1.5)]); s.comp(tines, [0, (.75, .5), (1.25, .4), (1.75, .65)], .30, 2., .5, 1.1); s.groove(.85, kick='x.....x...x.....', sh='o,x,'); s.low('r--r.58-', .58, .5); s.pad(.2, bright=1600); s.play(nylon, [(b, l, n) for b, l, n in cutm(THEME, 9)], .34, 24, .6, 1.2, pan=.2, oct2=.2); [at(chime(hz(n)), t, .16, p) for t, n, p in ((125.68, 40, -.3), (126.34, 43, .3), (127.07, 45, -.3), (127.83, 48, .3))]; land(128.72, 'D', .42, 1, 0)
# ============ 29 · Papa. the lonely flute again, and this time it goes home
s = Sec(129.7, 135.5, 8, [('D', 1.6), ('A/C#', 1.6), ('Bm7', 1.4), ('G', 1.4), ('D', 2)]); s.arp(felt, 'r213.2.1', .30, .5, .45, 2.2, b1=6); s.pad(.28, bright=1600, send=.6, b1=6); s.sing([(0, .75, 7), (.75, .75, 9), (1.5, .5, 5), (2, 1.2, 4), (3.2, .6, 7), (3.8, .6, 9), (4.4, 1.1, 12), (5.5, .5, 14), (6, 1.8, 16)], .40, 24, .08, .7); s.low('r---', .46, .5); s.dr(FR, 'x.o.', .20, 0, .3, b0=3.24, b1=6); s.pad(.55, 6, bright=2900, vo=.8, a=.35); s.bow([(4.4, 1.1, 9), (5.5, .5, 11), (6, 1.9, 12)], .5, 12, -.15); land(134.5, 'D', .5, 1, 1); lift(134.5, .16, 1.2)
# ============ 30 · heavy shoes
s = Sec(135.5, 140.16, 7, [('Gm9', 2), ('Dm9', 1.5), ('Bb', 2), ('A7', 1.5)]); [(at(FR, t, .5, 0, 'perc', .4), at(bass(hz(n), .5), t, .5, 0, 'low')) for t, n in ((135.95, -5), (136.4, -7), (136.85, -9), (137.3, -12))]; s.pad(.28, bright=1200, send=.6); s.arp(nylon, 'r.2.', .22, .5, d=1.4); s.sing([(3.1, .6, 7), (3.7, .6, 8), (4.3, .5, 5), (4.8, 1.8, 3)], .28, 24, 0, .75); s.arp(felt, '0.1.2.1.', .18, .25, .35, 2., b0=3.5); s.low('r---', .36, .5, b0=3.5)
# ============ 31 · do minute ruko
s = Sec(140.16, 142.92, 4, [('G', 1.2), ('A', 1.9), ('D', .9)]); s.low('r--5', .52, .5, b1=2.3); s.comp(tines, [0, (.75, .5)], .28, 1.2, b1=2.3, d=1.); [at(side(), t, .42, 0, 'perc') for t in (140.6, 141.05, 141.5)]; land(141.88, 'A', .55, 0, 0); land(142.3, 'D', .8)
# ============ 32 · the whole system: widescreen
s = Sec(142.92, 152.72, 15, [('D', 2), ('A/C#', 1.65), ('Bm7', 2), ('G', 1.6), ('Em7', 1.35), ('A', 1.35), ('G', 2), ('D', 3.05)]); land(142.92, 'D', .6); s.pad(.5, bright=2700, vo=.7, a=.2); s.groove(1., 2, 15, tab='x.xx.xx.', clap=.8, frame_=.7); s.low('r.r58.5r', .6, .5, .85); s.arp(nylon, 'r1324231', .3, .25, .6, .8); m = cutm(THEME, 11.5)+[(11.94, .75, 16), (12.69, .5, 14), (13.19, .5, 12), (13.69, 1.2, 12)]; s.bow(m, .52, 12, -.15, bright=3300); s.sing(m, .3, 24, .2); s.play(felt, [q for q in m if q[0] >= 4], .18, 24, .7, 1.2, oct2=.5); [land(t, c, .62, i == 3, 1) for i, (t, c) in enumerate(((146.62, 'Bm7'), (147.64, 'G'), (148.45, 'Em7'), (149.4, 'A')))]; lift(150.7, .24, 1.2); land(150.7, 'D', .85)
# ============ 33 · it used to cost lakhs
s = Sec(152.72, 156.42, 5, [('Dm9', 2), ('Bb', 1.5), ('A7', 1.5)]); s.pad(.4, bright=1500, b1=4.7, a=.2); s.low('r---', .6, .5, b1=4.6); s.dr(FR, 'x...o...', .5, 0, .35, b1=4.6); s.bow([(0, 1, 0), (1, 1, 2), (2, .8, 3), (2.8, .7, 5), (3.5, .6, 7), (4.1, .55, 8)], .42, 0, 0, bright=1900); s.arp(felt, '0.', .26, .25, .5, 1., b1=4.6); lift(156.25, .34)
# ============ 34 · one number lands on it
s = Sec(156.42, 159.62, 5, [('D', 1.8), ('G', 1.6), ('A', 1.6)]); land(156.42, 'D', 1.05); s.pad(.52, bright=2900, vo=.7, a=.06); s.groove(1.15, tab='x.xxx.xx', clap=1., frame_=.8); s.low('r.r58.5r', .64, .5); s.arp(nylon, 'r1324231', .32, .25, .6, .8); m = [(0, .75, 7), (.75, .75, 9), (1.5, .5, 12), (2, 1, 14), (3, .5, 12), (3.5, 1.4, 11)]; s.bow(m, .52, 12, -.15, bright=3300); s.sing(m, .28, 24, .2); land(158.2, 'G', .5, 1, 0)
# ============ 35 · the same wall, still empty
s = Sec(159.62, 163.4, 6, [('G', 1.6), ('D/F#', 1.4), ('Em7', 1.2), ('G/A', 1.8)]); s.arp(felt, 'r213', .22, .5, .35, 2.4, b1=5); s.play(felt, [(0, 0, 7), (.75, 0, 9), (1.5, 0, 5), (2, 0, 4), (3.2, 0, 7), (3.7, 0, 9), (4.3, 0, 12), (5, 0, 14)], .46, 24, .55, 2.6, send=.5); s.pad(.3, 1, bright=1500, send=.7, vo=.5); s.low('r---', .36, .5, b0=1.6); lift(163.4, .5)
# ============ 36 · the whole city is his store room · follow
s = Sec(163.4, 168.2667, 7, [('D', 1.38), ('A/C#', 1.38), ('G', 1.5), ('A', 1.68), ('Dend', 1.06)]); land(163.45, 'D', 1.05); s.pad(.62, bright=3200, vo=1, a=.06); s.groove(1.1, 0, 5.9, tab='x.xxx.xx', clap=1., frame_=.8); s.low('r.r58.5r', .64, .5, b1=5.9); s.arp(nylon, 'r1324231', .3, .25, .6, .8, b1=5.9); m = [(0, .75, 7), (.75, .5, 9), (1.38, .5, 12), (1.88, .88, 16), (2.76, .5, 14), (3.26, .5, 12), (3.76, .5, 9), (4.26, .6, 11), (4.86, .5, 14), (5.36, .5, 11), (5.95, 1, 12)]; s.bow(m, .6, 12, -.12, bright=3600); s.sing(m, .3, 24, .15); s.play(felt, m, .22, 24, .8, 1.3, oct2=.6); land(167.54, 'Dend', .9); [at(chime(hz(24+q)), 167.56+i*.05, .12, -.5+i*.15, send=.6) for i, q in enumerate((0, 4, 7, 12, 16, 19, 24))]
print('played %.0fs' % (time.time()-T0))

# ------------------------------------------------------------------ the desk of the music: breathing with the kick, glue, tape, silences
t = np.arange(N)/SR; duck = np.ones(N)
for k, w in KICKS: i = max(0, int(k*SR)); m = min(int(.32*SR), N-i); duck[i:i+m] = np.minimum(duck[i:i+m], 1-.24*min(1, w)*np.exp(-np.arange(m)/SR/.11)*np.minimum(1, np.arange(m)/(.006*SR)+.2))
W = wet(WET); W = np.stack([hp(x, 170) for x in W]); G = dict(keys=1.05, pad=1.6, lead=1.08, low=.5, perc=.8); parts = {k: DRY[k].astype(float)*G[k] for k in NAMES}
parts['pad'] *= duck; parts['low'] *= .4+.6*duck; parts['perc'] = np.stack([np.tanh(x*1.25)/1.15 for x in parts['perc']]); parts['pad'] = np.stack([hp(x, 150) for x in parts['pad']]); parts['keys'] = np.stack([hp(x, 75) for x in parts['keys']])
if 'stems' in sys.argv: [np.save('stem_%s.npy' % k, v.astype(np.float32)) for k, v in parts.items()]
mus = sum(parts.values())+W*.62*(.6+.4*duck)
sil = np.ones(N)
for a, b, fl in ((3.34, 3.83, .0), (60.40, 61.08, 0.), (77.42, 77.6, .35), (104.80, 105.035, 0.), (156.24, 156.415, .05)):
    i, j = int(a*SR), int(b*SR); r = int(.05*SR); sil[i:j] = fl; sil[i:i+r] = np.maximum(fl, np.cos(np.linspace(0, np.pi/2, r))); k = int(.012*SR); sil[j-k:j] = np.linspace(fl, 1, k)
keep = np.zeros((2, N))
for tt, n in ((3.42, 31), (3.62, 27)): x = felt(hz(n), 1.6 if n == 31 else 1.8, .4 if n == 31 else .35); i = int(tt*SR); m = int((3.83-tt)*SR); keep[:, i:i+m] += x[:, :m]*.34*np.linspace(1, .6, m)
mus = mus*sil+keep+wet(keep)*.3*(sil < .5)
rms = np.sqrt(np.maximum(1e-12, gaussian_filter1d((mus**2).mean(0), .03*SR))); th = np.percentile(rms, 72); gr = np.minimum(1, (np.maximum(rms, 1e-6)/th)**(-.42)); mus *= gaussian_filter1d(gr, .02*SR)
mus = np.stack([sat(x/np.abs(mus).max()*1.1, 1.15) for x in mus]); M, S_ = mus.mean(0), (mus[0]-mus[1])/2; S_ = hp(S_, 160, 1)*1.12; mus = np.stack([M+S_, M-S_]); mus = np.stack([lp(x+.12*hp(x, 2600, 1)+.16*hp(x, 6500, 1), 15500, 2) for x in mus])
np.save('music.npy', (mus/np.abs(mus).max()*.9).astype(np.float32)); print('score peak', round(float(np.abs(mus).max()), 2), 'kicks', len(KICKS), '%.0fs' % (time.time()-T0))
