"""elc01 v2 - THE BAND. Seven soft instruments, played as lines and not as single notes: a felt piano, a nylon guitar, a bansuri, a string section,
   an electric piano, a round bass and a small hand-percussion kit - and one warm hall they all stand in. Everything is arithmetic, nothing is sampled."""
import numpy as np
from functools import lru_cache
from scipy.signal import fftconvolve
from scipy.ndimage import gaussian_filter1d
from synth import SR, TAU, T, hz, noise, env, dec, bp, lp, hp, sat, norm, phase, modal, pluck, tabla

# ------------------------------------------------------------------ sources
def psaw(f, d, det=0., ph=0.):
    """saw with a band-limited edge; f may be a curve"""
    n = int(d*SR); f = np.broadcast_to(np.asarray(f, float), (n,))*2**(det/1200); dt = f/SR; p = (np.cumsum(dt)+ph) % 1; y = 2*p-1
    a = p < dt; q = p[a]/dt[a]; y[a] -= q+q-q*q-1; b = p > 1-dt; q = (p[b]-1)/dt[b]; y[b] -= q*q+q+q+1; return y
def st(l, r): m = min(len(l), len(r)); return np.stack([l[:m], r[:m]])

@lru_cache(None)
def felt(f, d, v=.6):
    """upright piano with a strip of felt over the strings: soft hammer, two-stage decay, three slightly untuned strings, wood under it"""
    n = int(d*SR); t = np.arange(n)/SR; B = .00035*(1+f/500); L = np.zeros(n); Rr = np.zeros(n); r = np.random.default_rng(int(f*7))
    top = 900+3600*v
    for k in range(1, int(min(26, 11000/f))+1):
        fk = f*k*np.sqrt(1+B*k*k); a = np.exp(-fk/top)*abs(np.sin(np.pi*k/7.7))*1.5/(k**.35); t1 = 1.5/(1+k*.28)*(220/f)**.35; t2 = t1*4.2
        e = .78*np.exp(-t/t1)+.22*np.exp(-t/t2)
        for det, gl, gr in ((-.9, 1, .55), (.15, .8, .8), (1.1, .55, 1)):
            w = np.sin(TAU*fk*2**(det/1200)*t+r.uniform(0, 6.28))*a*e; L += w*gl; Rr += w*gr
    h = lp(noise(.06, int(f)), 900)*dec(.06, .012)*.35; m = min(n, len(h)); pk = max(np.abs(L).max(), np.abs(Rr).max()); L /= pk; Rr /= pk; L[:m] += h[:m]*.5; Rr[:m] += h[:m]*.4
    at = np.minimum(1, t/.0045); pan = np.clip((np.log2(f/220))*.16, -.35, .35); g = at*env(d, .001, min(.25, d*.3)); return np.stack([L*(1-pan), Rr*(1+pan)])*g
BODY = None
def body():
    global BODY
    if BODY is None:
        t = T(.22); BODY = sum(g*np.sin(TAU*f*t+i)*np.exp(-t/q) for i, (f, g, q) in enumerate(((104, 1, .035), (203, .9, .028), (268, .5, .022), (412, .5, .016), (587, .35, .012), (910, .25, .008), (1480, .2, .005)))); BODY /= np.sqrt(np.sum(BODY**2))
    return BODY
@lru_cache(None)
def nylon(f, d, v=.6):
    """classical guitar: a string plucked with the flesh of the finger, the box answering"""
    x = pluck(f, d, .18+.4*v, .9965 if f < 400 else .9945, .24, 0, 5); y = x*.55+.6*fftconvolve(x, body())[:len(x)]; n = bp(noise(.02, 3), 900, 3200)*dec(.02, .004)*.12; y[:len(n)] += n; y = norm(lp(y, 3800+3500*v)); s = int(.0007*SR)
    return st(y, np.concatenate([np.zeros(s), lp(y, 4200)[:-s]]))*env(d, .0015, min(.2, d*.3))
@lru_cache(None)
def tines(f, d, v=.6):
    """electric piano: a tine, a tone bar, a slow tremolo walking from ear to ear"""
    t = T(d); y = np.sin(TAU*f*t+(1.1*v+.25)*np.exp(-t/.5)*np.sin(TAU*f*t)+.5*v*np.exp(-t/.045)*np.sin(TAU*f*14*t)); y = (y+.16*np.sin(TAU*f*2*t)*np.exp(-t/.7))*np.exp(-t/1.5); y = sat(y, 1.25)*env(d, .003, min(.25, d*.3)); m = .22*np.sin(TAU*3.1*t); return np.stack([y*(1+m), y*(1-m)])
@lru_cache(None)
def kalimba(f, d=1.1, v=.6): y = modal(f, d, ((1, 1, .42), (2.0, .12, .2), (5.4, .22*v, .05), (8.2, .1*v, .02)), 4, .12); return lp(y, 6500)
@lru_cache(None)
def chime(f, d=1.8, v=.6): return modal(f, d, ((1, 1, .8), (2.0, .25, .5), (2.76, .25, .3), (5.4, .1, .1)), 1, .03)
def section(f, d, a=.35, r=.6, bright=2100, seed=0):
    """nine players on nine chairs, every one with his own vibrato and his own idea of the pitch"""
    n = int(d*SR); t = np.arange(n)/SR; rr = np.random.default_rng(int(f*11)+seed); L = np.zeros(n); Rr = np.zeros(n)
    for i in range(9):
        det = rr.normal(0, 6.5); vb = .0034*np.sin(TAU*rr.uniform(4.7, 5.9)*t+rr.uniform(0, 6))*np.minimum(1, t/.5); dr = gaussian_filter1d(rr.normal(0, 1, n//2400+4), 2).repeat(2400)[:n]*.0016
        s = psaw(f*(1+vb+dr), d, det, rr.uniform()); p = -1+2*i/8; L += s*np.sqrt((1-p*.75)/2); Rr += s*np.sqrt((1+p*.75)/2)
    out = []
    for x in (L, Rr): x = lp(x, bright, 2); x = x+.35*bp(x, 320, 620)+.18*bp(x, 900, 1400); out.append(lp(x, bright*2.2, 1))
    y = np.stack(out); return y/np.abs(y).max()*env(d, min(a, d*.6), min(r, d*.6), 1.6)
section_c = lru_cache(None)(section)
@lru_cache(None)
def voices(f, d, a=.5, r=.9):
    """people far away singing 'oo'"""
    n = int(d*SR); t = np.arange(n)/SR; rr = np.random.default_rng(int(f)); ch = [np.zeros(n), np.zeros(n)]
    for i in range(8): s = psaw(f*(1+.005*np.sin(TAU*rr.uniform(4.4, 5.6)*t+i)*np.minimum(1, t/.6)), d, rr.normal(0, 8), rr.uniform()); ch[i % 2] += s; ch[1-i % 2] += s*.35
    y = np.stack([sum(g*bp(c, q*.86, q*1.14) for q, g in ((360, 1), (820, .5), (2500, .07)))+bp(noise(d, 5), 700, 3500)*.05 for c in ch]); return y/np.abs(y).max()*env(d, min(a, d*.5), min(r, d*.5), 1.5)
@lru_cache(None)
def bass(f, d, v=.7):
    """a round finger bass: it has to be felt on headphones and still be heard on a phone"""
    t = T(d); y = np.sin(phase(f*(1+.05*np.exp(-t/.018))))+.42*np.sin(TAU*2*f*t+.4)*np.exp(-t/.55)+.16*np.sin(TAU*3*f*t)*np.exp(-t/.28)+.06*np.sin(TAU*4*f*t)*np.exp(-t/.16); n = lp(noise(.025, 2), 1100)*dec(.025, .006)*.2; y[:len(n)] += n; return sat(y*np.exp(-t/(1.1+.4/v))*.8, 1.5)*env(d, .004, min(.07, d*.3))

# ------------------------------------------------------------------ lines: one breath, one bow
def curve(notes, d, bt, glide=.045, up=None):
    """(beat, beats, semitone[, velocity]) → pitch and loudness of one continuous voice. Long notes are reached from a neighbour (kan), like a singer does"""
    n = int(d*SR); st_ = np.zeros(n); am = np.zeros(n); on = np.zeros(n); N = [(q+(1.,))[:4] for q in notes]; i0 = 0; cur = N[0][2]
    for j, (b, l, s, v) in enumerate(N):
        i = int(b*bt*SR); e = int((b+l)*bt*SR); nx = int(N[j+1][0]*bt*SR) if j+1 < len(N) else n; i, e = min(i, n), min(e, n); st_[i:] = s
        if l >= 1.4 and j and up: k = int(.085*SR); st_[i:i+k] = s+up(s)
        leg = j+1 < len(N) and nx-e < .06*SR; w = e-i
        if w <= 0: continue
        u = np.arange(w)/w; sh = (.82+.18*np.sin(np.pi*np.minimum(1, u*1.15)))*v; a = min(w, int((.05 if j and N[j-1][0]+N[j-1][1] >= b-.03 else .09)*SR)); sh[:a] *= (.45 if a < .07*SR else 0)+(1-(.45 if a < .07*SR else 0))*np.linspace(0, 1, a)**.8
        z = min(w, int((.03 if leg else .22)*SR)); sh[-z:] *= np.linspace(1, .5 if leg else 0, z)**1.2; am[i:e] = sh; on[i:min(n, i+int(.05*SR))] = np.linspace(1, 0, min(n, i+int(.05*SR))-i)*v
    g = gaussian_filter1d(st_, glide*SR*.45); am = gaussian_filter1d(am, .006*SR); return g, am, on
def since(notes, d, bt):
    n = int(d*SR); x = np.arange(n)/SR; y = np.full(n, 0.)
    for q in notes: i = int(q[0]*bt*SR); y[i:] = x[:max(0, n-i)]
    return y
def bansuri(notes, bt, d, oct=24, seed=0, air=1.):
    """bamboo flute: sine, a few soft partials that open with the breath, air in the pitch, vibrato that only arrives on held notes"""
    s, am, on = curve(notes, d, bt, .05, lambda q: 2); n = len(s); t = np.arange(n)/SR; ag = since(notes, d, bt); vb = np.clip((ag-.22)/.4, 0, 1); r = np.random.default_rng(seed+3); wob = gaussian_filter1d(r.normal(0, 1, n//960+8), 3).repeat(960)[:n]
    f = hz(s+oct)*(1+vb*.0075*np.sin(TAU*(5.1+.25*wob)*t)+.0015*wob-.02*on*.5); p = phase(f); a = am*(1+.10*vb*np.sin(TAU*5.1*t+.6))
    y = np.sin(p)*a+.22*np.sin(2*p+.3)*a**1.6+.10*np.sin(3*p+.8)*a**2.2+.03*np.sin(4*p)*a**3
    nz = noise(d, seed+7)[:n]; nz = np.pad(nz, (0, n-len(nz))); ring = bp(nz, 500, 5200); car = np.sin(p+1.1*lp(nz, 260)*9); y = y+air*(.05*ring*a+.075*car*a+.16*bp(nz, 1200, 6500)*on*.35); return lp(y, 7500)*.8
def bowed(notes, bt, d, oct=12, seed=0, bright=2600):
    """the string section on one melody, sliding a little between notes"""
    s, am, on = curve(notes, d, bt, .07); n = len(s); t = np.arange(n)/SR; vb = np.clip((since(notes, d, bt)-.12)/.35, 0, 1); rr = np.random.default_rng(seed+21); ch = [np.zeros(n), np.zeros(n)]; f0 = hz(s+oct)
    for i in range(8): x = psaw(f0*(1+vb*.0042*np.sin(TAU*rr.uniform(4.9, 6)*t+rr.uniform(0, 6))), d, rr.normal(0, 7), rr.uniform()); p = -1+2*i/7; ch[0] += x*np.sqrt((1-p*.7)/2); ch[1] += x*np.sqrt((1+p*.7)/2)
    out = []
    for x in ch: x = lp(x, bright, 2); x = x+.4*bp(x, 350, 650)+.22*bp(x, 1000, 1500); out.append(x*gaussian_filter1d(am, .018*SR))
    y = np.stack(out); return y/(np.abs(y).max()+1e-9)

# ------------------------------------------------------------------ hands
def soft_kick(d=.38): t = T(d); y = np.sin(phase(49*(1+1.5*np.exp(-t/.02))))*np.exp(-t/.13); c = lp(noise(.02, 1), 1800)*dec(.02, .004)*.25; y[:len(c)] += c; return lp(sat(y, 1.5), 3200)*env(d, .002, .05)
def side(d=.14): return lp(modal(820, d, ((1, 1, .018), (1.62, .7, .014), (2.9, .35, .008)), 18, .5), 5200)
def brushhit(d=.26): t = T(d); x = bp(noise(d, 8), 1400, 7200)*(np.exp(-t/.055)+.25*np.exp(-t/.13)); return norm(x+.35*np.sin(phase(185*(1+.3*np.exp(-t/.02))))*np.exp(-t/.05))*env(d, .004, .05)
def shake(d=.09, s=0): return norm(bp(noise(d, 40+s), 4200, 11500)*np.sin(np.pi*np.clip(T(d)/d, 0, 1)**.7)**2)
def palmclap(d=.3): n = [bp(noise(d, 60+i), 900, 4200) for i in (0, 1)]; t = T(d); r = np.random.default_rng(4); o = [sum(np.exp(-np.clip(t-q, 0, 9)/.009)*(t >= q)*g for q, g in zip(r.uniform(0, .022, 6), r.uniform(.5, 1, 6))) for _ in (0, 1)]; y = st(n[0]*o[0], n[1]*o[1]); return y/np.abs(y).max()
def frame(d=.6, f=74): t = T(d); return sat(np.sin(phase(f*(1+.35*np.exp(-t/.03))))*np.exp(-t/.17)+.3*np.sin(TAU*f*1.6*t)*np.exp(-t/.09)+bp(noise(d, 12), 200, 1800)*np.exp(-t/.016)*.35, 1.4)*env(d, .0015, .08)
def swellcym(d=1.6): x = noise(d, 10); y = hp(x, 3600)*np.linspace(0, 1, int(d*SR))**3.2; return st(y, hp(noise(d, 11), 3600)*np.linspace(0, 1, int(d*SR))**3.2)/3*env(d, .01, .04)
def splash(d=2.6): return np.stack([lp(hp(noise(d, 14+i), 2600), 11000)*(np.exp(-T(d)/.55)*.8+.5*np.exp(-T(d)/.05)) for i in (0, 1)])/3
def deep(d=1.8, n=-12): t = T(d); f = hz(n); return sat(np.sin(phase(f*(1+.9*np.exp(-t/.035))))*np.exp(-t/.5), 1.5)*env(d, .003, .3)

# ------------------------------------------------------------------ the room: a wooden hall, bass rings longest, treble is eaten by the chairs
@lru_cache(None)
def hall():
    L = 3.4; out = []
    for ch in (0, 1):
        n = np.random.default_rng(700+ch).standard_normal(int(L*SR)); t = T(L); x = sum(g*bp(n, lo, hi)*np.exp(-6.9*t/rt) for lo, hi, rt, g in ((130, 420, 2.5, .8), (420, 1600, 2.2, 1), (1600, 4200, 1.45, .85), (4200, 9000, .75, .6)))
        x *= np.minimum(1, t/.03); p = int(.024*SR); x = np.concatenate([np.zeros(p), x]); r = np.random.default_rng(9+ch)
        for k in range(9): x[int(r.uniform(.009, .07)*SR)] += r.choice([-1, 1])*np.abs(x).max()*(1-k*.08)*1.1
        out.append(x/np.sqrt(np.sum(x**2)))
    return np.stack(out)
def wet(x): ir = hall(); return np.stack([fftconvolve(x[c], ir[c])[:x.shape[1]] for c in (0, 1)])
