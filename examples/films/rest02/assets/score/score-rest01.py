# rest01 score v3 (2026-12-07). User notes on v2: SFX good; the music must be more contextual and CATCHY, go fully
# quiet at times so the voice stands alone, and move faster / slower with the story. v3 = an arranged score from the
# CC0 library (all tracks VAD-checked: no vocals), every section level-matched by measurement, cut on the beat:
#   HOOK 0-4.1      mock funeral: elegiac piano + cello (the joke: a real eulogy for two apps) + singing bowl
#   4.10-5.30       "Bechaare..." — DEAD SILENCE, only the slide whistle wilts
#   5.30-17.16      a bouncy pizzicato tiptoes around the scared giants
#   17.16-22.85     the ads racket — the sitcom bounce, a notch faster (tempo step up)
#   22.85-24.58     "Kitni seva karte hain!" — a sweet music-box (sarcasm)
#   24.58-31.05     Pet-Pooja's bills — clockwork pizzicato that ACCELERATES 1.0 → 1.28 as charges stack
#   31.05-32.20     "pet bharna hai" — winds down (slower, darker)
#   32.20-36.42     "system mat banwaiye" — near-silence: heartbeat only, then 0.4 s of nothing
#   36.42-64.34     SHOWTIME — funky pop groove (128 bpm) drops on the QR; "Bas ek" stutters, "TAP" lands;
#                   "Na parchi, na bhaiya bhool gaye" dips under water; back up for bill + review; sweeps out
#   64.34-66.62     "sabse khatarnaak..." — silence + heartbeat
#   66.68-76.24     "APNA APP" — a bigger, punchier brand groove (the drop)
#   76.24-77.04     "Commission?" — music cut DEAD
#   77.04-88.44     "Zero." — the groove slams back, brighter
#   88.44-95.48     dashboard / live orders / WhatsApp — a slick electro-pop pulse
#   95.48-97.96     "aur raat ko... report" — slows to a rainy lo-fi (70 bpm)
#   97.96-106.04    "Ab socho..." — the hook's eulogy returns for the "bechaare" giants (callback), crickets
#   106.04-108.88   "unki roji-roti ka socho" — a mock-tragic oboe
#   108.90-115.88   "follow mat kijiye / comment mat likhiye" — mischievous pizzicato, speeding up on the dare
#   115.92-117.86   "Warna..." — silence + heartbeat, a reverse breath
#   117.88-120.6    "apna ZOMATO" — triumphant pop finale
#   python score.py   (run in rest01/assets/score)
import subprocess, os
import numpy as np

D = 120.6
VOICE = '../audio/voice.mp3'
OUT = '../music/score.mp3'
L = 'lib/'
T = {
    'eulogy': L + 'elegiac-piano-and-cello-0d4e62.mp3',
    'sly': L + 'sly-pizzicato-sitcom-bounce-8aea59.mp3',
    'bouncy': L + 'playful-pizzicato-groove-8cf74f.mp3',
    'box': L + 'music-box-wonder-933391.mp3',
    'clock': L + 'clockwork-pizzicato-investigation-a2a3d8.mp3',
    'funk': L + 'funky-pop-groove-21253d.mp3',
    'brand': L + 'punchy-brand-groove-be3fd7.mp3',
    'electro': L + 'bright-electro-pop-groove-d9ec8e.mp3',
    'lofi': L + 'rainy-night-lo-fi-66e8e7.mp3',
    'oboe': L + 'bitter-oboe-strings-9bad5a.mp3',
    'mischief': L + 'mischievous-pizzicato-groove-32f7c4.mp3',
    'finale': L + 'triumphant-pop-finale-cd6ddf.mp3',
    'pads': 'awe-filled-space-pads-33a93d.mp3',
    'heart': L + 'heartbeat-pulse-bed-99ce86.mp3',
}
SR = 22050
_cache = {}
def pcm(tr):
    if tr not in _cache:
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', T[tr], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
        x = np.frombuffer(b, dtype=np.float32); hop = 256; n_ = len(x) // hop
        e = np.log1p(200 * np.sqrt((x[:n_ * hop].reshape(n_, hop) ** 2).mean(1)))
        _cache[tr] = (x, np.maximum(0, np.diff(e, prepend=e[0])), SR / hop)
    return _cache[tr]
def snap(tr, ss, win=0.22):
    """move a source start onto the nearest strong onset (so every entry lands on a hit)"""
    x, on, fps = pcm(tr); i0 = max(0, int((ss - win) * fps)); i1 = min(len(on), int((ss + win) * fps))
    if i1 <= i0: return ss
    return max(0.0, (i0 + int(np.argmax(on[i0:i1]))) / fps - 0.012)
def rms_db(tr, ss, ln):
    x, _, _ = pcm(tr); seg = x[int(ss * SR):int((ss + ln) * SR)]
    return 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9) if len(seg) else -60
TARGET = -19.0   # every section is measured and matched to this RMS, then scaled by its story level

# (start, end, track, src, level, opts)   opts: lp / sweep=(f0,f1) / rate / accel=(r0,r1) / fin / fout / nosnap
S = [
    (0.00, 4.08, 'eulogy', 15.0, 0.95, dict(fin=0.02, fout=0.25)),          # HOOK: a eulogy for two apps
    (5.30, 14.46, 'bouncy', 11.0, 0.95, {}),                               # "aaj-kal bahut darr mein hain..." (tiptoe)
    (14.46, 17.16, 'bouncy', 20.16, 0.85, dict(lp=2400, nosnap=1)),        # "Commission na mile... ghar kaise chalega?"
    (17.16, 20.00, 'sly', 0.5, 1.0, dict(rate=1.06)),                      # the ads racket — sitcom bounce, faster
    (20.00, 22.85, 'sly', 5.0, 1.0, dict(rate=1.06)),                      #   (phrases stitched: the sting rests skipped)
    (22.85, 24.58, 'box', 15.0, 0.9, dict(fin=0.08)),                      # "Kitni seva karte hain!" (sweet sarcasm)
    (24.58, 31.05, 'clock', 9.0, 0.85, dict(accel=(1.0, 1.28))),            # subscriptions + charges stack up → faster
    ('SLOW', 31.05, 'clock', 18.0, 0.8),                                    # "pet bharna hai" winds down
    (36.42, 50.00, 'funk', 0.0, 1.05, {}),                                  # DROP #1: QR, menu, order, 18 MIN, waiter
    (50.48, 53.10, 'funk', 14.06, 1.1, {}),                                 # "TAP" lands → kitchen screen
    (53.10, 56.04, 'funk', 16.68, 0.8, dict(lp=700)),                       # "Na parchi. Na bhaiya, bhool gaye" (under water)
    (56.04, 63.70, 'funk', 19.62, 1.0, {}),                                 # bill, online / cash / counter, review
    (63.70, 64.34, 'funk', 27.28, 0.85, dict(sweep=(3000, 350), nosnap=1)), # into the vault
    (66.68, 76.24, 'brand', 15.0, 1.12, {}),                                # "APNA APP" — the big drop
    (77.04, 88.44, 'brand', 24.56, 1.1, {}),                                # "Zero." — slams back
    (88.44, 95.46, 'electro', 4.0, 1.0, {}),                                # dashboard / live orders / WhatsApp
    (95.46, 97.96, 'lofi', 6.0, 0.85, dict(fin=0.15)),                      # raat ko... report (slower)
    (97.96, 101.30, 'eulogy', 26.0, 0.9, dict(fin=0.2)),                    # "Ab socho..." the eulogy returns
    (101.30, 106.04, 'eulogy', 29.34, 0.8, dict(lp=3000)),                  # "bechaare Zomato ko order kaun dega?"
    (106.04, 108.88, 'oboe', 18.0, 0.9, dict(fin=0.1)),                     # "unki roji-roti ka socho"
    (108.90, 111.90, 'mischief', 0.0, 0.95, {}),                            # "Bhool ke bhi... follow mat kijiye"
    (111.90, 115.88, 'mischief', 5.0, 1.0, dict(rate=1.1)),                # "comment mein RESTAURANT... mat likhiye" (faster)
    (117.88, D, 'finale', 0.0, 1.15, dict(fout=0.9)),                       # "apna ZOMATO"
]
HEART = [(32.30, 36.00, 0.0, 0.75), (64.36, 66.56, 3.0, 0.7), (115.92, 117.84, 6.0, 0.8)]
REV = [(36.42, 1.0, 0.5), (66.68, 0.7, 0.45), (117.88, 1.0, 0.5)]
# stutter gates: (at, track, src, slice, repeats, gain) — "Bas ek" stutters before "TAP"
STUTTERS = [(50.00, 'funk', 13.58, 0.12, 4, 0.9)]

FILES = [  # (time, file, gain, src_start, length) — soft FX bus, after the ducker
    (0.00, L + 'soft-impact-sparkle-7a3d30.mp3', 0.30, 0.0, 2.4),
    (4.98, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.22, 0.0, 2.0),
    (66.62, L + 'soft-impact-sparkle-7a3d30.mp3', 0.32, 0.0, 2.4),
    (77.02, L + 'success-chime-sparkle-204d8b.mp3', 0.26, 0.0, 2.4),
    (101.55, L + 'dusk-garden-crickets-hush-f70a44.mp3', 0.45, 1.0, 2.6),
    (102.05, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.16, 0.0, 2.0),
    (117.86, L + 'soft-impact-sparkle-7a3d30.mp3', 0.34, 0.0, 2.4),
]
BOWL = [(0.02, 392, 0.10), (97.98, 392, 0.06)]
DESK = [(48.40, 0.075), (48.66, 0.05)]
TINGS = [(94.84, 0.13)]
ECG = [0.10, 0.52, 0.94]

args, fl, n = ['ffmpeg', '-v', 'error', '-y'], [], 0
labels, fx = [], []
def lab():
    labels.append(f'[s{len(labels)}]'); return labels[-1]
def flab():
    fx.append(f'[f{len(fx)}]'); return fx[-1]
def add(src_file, ss, dur):
    global n
    args.extend(['-ss', f'{max(0, ss):.3f}', '-t', f'{dur + 0.3:.3f}', '-i', src_file]); n += 1; return n - 1
def ms(t): return int(round(t * 1000))
FMT = 'aformat=sample_rates=44100:channel_layouts=stereo'
def synth(expr, d, at, out, post=''):
    fl.append(f"aevalsrc='{expr}|{expr}':d={d:.3f}:s=44100{post},adelay={ms(at)}|{ms(at)}" + out())
def tempo(r): return f',atempo={r:.4f}' if abs(r - 1) > 1e-3 else ''

for sec in S:
    if sec[0] == 'SLOW':
        _, at, tr, ss, g = sec; st = at
        g *= 10 ** ((TARGET - rms_db(tr, ss, 1.0)) / 20)
        for k, (rate, dur, gg, hz) in enumerate([(0.9, 0.18, 0.9, 6000), (0.75, 0.2, 0.7, 3000), (0.6, 0.24, 0.5, 1800), (0.45, 0.3, 0.3, 900)]):
            i = add(T[tr], ss + k * 0.16, dur * rate)
            fl.append(f'[{i}:a]{FMT},asetrate={int(44100 * rate)},aresample=44100,atrim=0:{dur:.3f},lowpass=f={hz},afade=t=in:d=0.02,afade=t=out:st={dur - 0.05:.3f}:d=0.05,volume={g * gg:.3f},adelay={ms(st)}|{ms(st)}' + lab())
            st += dur
        continue
    a, b, tr, ss, lvl, o = sec
    dur = b - a
    if not o.get('nosnap'): ss = snap(tr, ss)
    r = o.get('rate', 1.0); acc = o.get('accel')
    g = lvl * 10 ** ((TARGET - rms_db(tr, ss, dur * (acc[1] if acc else r))) / 20)
    fin, fout = o.get('fin', 0.03), o.get('fout', 0.1)
    if acc:
        K = 6; seg = dur / K; src = ss; parts = []
        for k in range(K):
            rk = acc[0] + (acc[1] - acc[0]) * k / (K - 1); i = add(T[tr], src, seg * rk + 0.1)
            t0 = a + k * seg; xf = 0.03
            fl.append(f'[{i}:a]{FMT}{tempo(rk)},atrim=0:{seg + xf:.3f},afade=t=in:d={fin if k == 0 else xf},afade=t=out:st={seg - (fout if k == K - 1 else 0):.3f}:d={fout if k == K - 1 else xf},volume={g:.3f},adelay={ms(t0)}|{ms(t0)}' + lab())
            src += seg * rk
        continue
    i = add(T[tr], ss, dur * r + 0.2)
    f = f'[{i}:a]{FMT}{tempo(r)},atrim=0:{dur:.3f}'
    if 'sweep' in o:
        f0, f1 = o['sweep']; steps = 6; sg = dur / steps; parts = []; key = len(labels)
        fl.append(f + f',asplit={steps}' + ''.join(f'[sw{key}_{k}]' for k in range(steps)))
        for k in range(steps):
            hz = f0 * (f1 / f0) ** (k / (steps - 1)); s0 = k * sg
            fl.append(f'[sw{key}_{k}]atrim={s0:.3f}:{s0 + sg + 0.03:.3f},asetpts=PTS-STARTPTS,lowpass=f={hz:.0f},afade=t=in:d=0.03,afade=t=out:st={sg:.3f}:d=0.03,adelay={ms(a + s0)}|{ms(a + s0)},volume={g:.3f}[sw{key}_{k}o]')
            parts.append(f'[sw{key}_{k}o]')
        fl.append(f"{''.join(parts)}amix=inputs={steps}:normalize=0" + lab())
        continue
    if 'lp' in o: f += f",lowpass=f={o['lp']}"
    f += f',afade=t=in:st=0:d={fin},afade=t=out:st={max(0, dur - fout):.3f}:d={fout},volume={g:.3f},adelay={ms(a)}|{ms(a)}'
    fl.append(f + lab())
    print(f'{a:7.2f}-{b:7.2f} {tr:9s} src {ss:6.2f} gain {g:5.2f}')

for a, b, ss, g in HEART:
    d = b - a; i = add(T['heart'], ss, d)
    fl.append(f'[{i}:a]{FMT},atrim=0:{d:.3f},lowpass=f=700,afade=t=in:d=0.3,afade=t=out:st={d - 0.3:.3f}:d=0.3,volume={g * 0.9:.3f},adelay={ms(a)}|{ms(a)}' + flab())
for at, ln, g in REV:
    i = add(T['pads'], 20.0, ln + 0.4)
    fl.append(f'[{i}:a]{FMT},atrim=0:{ln:.3f},afade=t=out:st={ln - 0.5 if ln > 0.7 else 0:.3f}:d={min(0.5, ln):.2f},areverse,highpass=f=300,volume={g},adelay={ms(at - ln)}|{ms(at - ln)}' + lab())
for at, tr, ss, sl, reps, g in STUTTERS:
    ss = snap(tr, ss); gs = 10 ** ((TARGET - rms_db(tr, ss, 1.0)) / 20)
    for r_ in range(reps):
        i = add(T[tr], ss, sl)
        gg = g * gs * (0.55 + 0.45 * r_ / max(1, reps - 1))
        fl.append(f'[{i}:a]{FMT},atrim=0:{sl * 0.92:.4f},afade=t=out:st={sl * 0.8:.4f}:d={sl * 0.12:.4f},volume={gg:.3f},adelay={ms(at + r_ * sl)}|{ms(at + r_ * sl)}' + lab())

# ── FX bus ──
for at, f, g, ss, ln in FILES:
    i = add(f, ss, ln)
    fx_l = flab()
    fl.append(f'[{i}:a]{FMT},atrim=0:{ln:.3f},afade=t=out:st={ln - 0.4:.3f}:d=0.4,volume={g},adelay={ms(at)}|{ms(at)}' + fx_l)
for at, f0, g in BOWL:
    parts = [(1.0, 1.0, 0.55), (2.71, 0.45, 0.9), (5.15, 0.18, 1.6)]
    expr = '+'.join(f'{amp:.2f}*sin(2*PI*{f0 * r:.2f}*t)*exp(-{dk:.2f}*t)' for r, amp, dk in parts)
    synth(f"{g}*({expr})*min(1,t/0.06)*(0.85+0.15*sin(2*PI*4.2*t))", 4.0, at, flab, ',afade=t=out:st=3.4:d=0.6')
for at, g in DESK:
    # struck brass: a bright main partial with a slightly detuned twin (the shimmer), upper inharmonic partials that
    # die fast, and a tiny metallic strike click
    parts = [(2093.0, 1.0, 1.9), (2099.0, 0.55, 2.1), (5348.0, 0.42, 4.5), (8512.0, 0.22, 8.0), (1046.0, 0.12, 3.0)]
    body = '+'.join(f'{a_:.2f}*sin(2*PI*{fq:.1f}*t)*exp(-{dk:.2f}*t)' for fq, a_, dk in parts)
    synth(f"{g}*(({body})*min(1,t/0.002)+0.5*sin(2*PI*6200*t)*exp(-180*t))", 1.6, at, flab, ',highpass=f=500,afade=t=out:st=1.3:d=0.3')
for at, g in TINGS:
    synth(f"{g}*(0.7*sin(2*PI*1568*t)*exp(-7*t)+0.5*sin(2*PI*2093*t)*exp(-9*t)*gte(t,0.09))", 1.0, at, flab)
for at in ECG:
    synth("0.045*sin(2*PI*988*t)*min(1,t/0.006)*gt(0.07,t)", 0.09, at, flab)

vi = n; args.extend(['-i', VOICE])
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,atrim=0:{D:.2f},afade=t=out:st={D - 0.9:.2f}:d=0.9,"
          "highpass=f=70,equalizer=f=2600:t=q:w=1.3:g=-6,equalizer=f=1000:t=q:w=1.1:g=-3,equalizer=f=250:t=q:w=1:g=-2,volume=0.9[m]")
fl.append(f'[{vi}:a]{FMT},apad=whole_dur={D}[v]')
# a deeper, smoother duck than v1: the music sits back whenever a word is spoken, breathes up in the gaps
fl.append('[m][v]sidechaincompress=threshold=0.02:ratio=7:attack=12:release=420:makeup=1[duck]')
fl.append(f"{''.join(fx)}amix=inputs={len(fx)}:normalize=0:dropout_transition=0,atrim=0:{D:.2f}[fxb]")
fl.append('[duck][fxb]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.9[out]')
fc = ';'.join(fl)
open('score.filter.txt', 'w').write(fc)
args += ['-/filter_complex', 'score.filter.txt', '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '256k', OUT]
os.makedirs('../music', exist_ok=True)
subprocess.run(args, check=True)
print('wrote', OUT, len(labels), 'music layers +', len(fx), 'fx layers')
