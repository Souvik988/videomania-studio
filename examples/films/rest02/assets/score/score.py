# rest02 score (2026-12-07) — "Shotlin Restaurant OS". Arranged from the VAD-checked CC0 library (no vocals), every
# section level-matched by measurement and snapped onto an onset, cut to the story:
#   ACT 1 · SATIRE HOOK
#   0.00-3.00      Zomato drains the galla — the sly sitcom bounce
#   3.00-3.92      BAND KARO — time freezes: DEAD SILENCE (tape stop in cues), the slide whistle as the pill deflates
#   3.92-7.12      Pet-Pooja's feature bill — clockwork pizzicato ACCELERATING 1.0 → 1.3 as the tape unrolls
#   7.12-7.95      BAND KARO #2 — cut dead, only the hits
#   ACT 2 · ONE TABLE, ONE NIGHT
#   7.95-12.00     the waiter can't be everywhere — mischievous pizzicato, a notch faster
#   12.00-13.04    "Lekin aapka apna…" — heartbeat + a reverse breath
#   13.04-33.44    "APP" — DROP #1: the funky pop groove (QR, menu, photos, spice, offers, ek TAP, kitchen screen)
#   33.44-36.00    "Na parchi, na bhaiya bhool gaye" — the flashback, under water
#   36.00-38.99    back up: kitchen live + timers
#   38.99-40.12    "Intezaar mein?" — a sweet waiting music box
#   40.12-45.36    Wi-Fi, booking, "waiter chahiye?" — bright electro-pop (waiting part muffled)
#   45.36-45.84    "Bas ek…" stutters → "TAP" lands full (desk bell)
#   51.70-57.56    the bill — retro marimba pop
#   57.56-65.70    UPI/card/cash, WhatsApp, 5 stars — the funk returns, sweeps out
#   ACT 3 · THE APP GOES HOME
#   65.70-74.72    "Aur yahi app" — the punchy brand groove (the rainy living room dips to lo-fi for a beat)
#   74.72-75.44    "Commission?" — cut DEAD
#   75.44-81.88    "ZERO." — the brand groove slams back, brighter; birthday auto-pilot
#   81.88-86.60    website / Google — sunny indie
#   86.60-93.08    the dashboard drone flight — electro
#   93.08-95.64    "aur raat ko… report" — rainy lo-fi, crickets
#   ACT 4 · SHOTLIN RESTAURANT OS
#   95.64-96.52    "Ye hai…" — silence, heartbeat, ECG beeps, a reverse breath
#   96.52-103.56   SHOTLIN strikes — triumphant pop finale
#   103.56-107.54  the giants lose — the sly bounce comes back (callback to the hook)
#   107.54-108.10  "BILL" — STOP hand: cut
#   108.10-112.54  "Follow karke… comment mein RESTAURANT" — mischievous pizzicato
#   112.54-113.78  "Nahi toh…" — silence + heartbeat
#   113.78-115.82  "Zomato ko commission dete rahiye" — the mock eulogy (piano + cello, rest01 callback)
#   115.82-117.60  the bolt + end card — the finale again
#   python score.py   (run in rest02/assets/score)
import subprocess, os
import numpy as np

D = 117.6
VOICE = '../audio/voice.mp3'
OUT = '../music/score.mp3'
L = 'lib/'
T = {
    'eulogy': L + 'elegiac-piano-and-cello-0d4e62.mp3',
    'sly': L + 'sly-pizzicato-sitcom-bounce-8aea59.mp3',
    'box': L + 'music-box-wonder-933391.mp3',
    'clock': L + 'clockwork-pizzicato-investigation-a2a3d8.mp3',
    'funk': L + 'funky-pop-groove-21253d.mp3',
    'brand': L + 'punchy-brand-groove-be3fd7.mp3',
    'electro': L + 'bright-electro-pop-groove-d9ec8e.mp3',
    'marimba': L + 'retro-marimba-pop-groove-594790.mp3',
    'sunny': L + 'sunny-indie-groove-a6927a.mp3',
    'lofi': L + 'rainy-night-lo-fi-66e8e7.mp3',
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
    (0.00, 3.00, 'sly', 0.5, 0.95, dict(fin=0.02, fout=0.06)),              # HOOK: Zomato drains the galla
    (3.92, 7.12, 'clock', 9.0, 0.85, dict(accel=(1.0, 1.3), fout=0.05)),    # Pet-Pooja's bill stacks → faster
    (7.95, 12.00, 'mischief', 0.0, 0.95, dict(rate=1.1, fout=0.08)),        # the waiter sprints table to table
    (13.04, 33.44, 'funk', 0.0, 1.05, {}),                                  # DROP #1 "APP" → QR, menu, spice, ek TAP, KDS
    (33.44, 36.00, 'funk', 20.4, 0.8, dict(lp=700, nosnap=1)),              # "na parchi, na bhaiya bhool gaye" (under water)
    (36.00, 38.99, 'funk', 22.96, 1.0, dict(nosnap=1)),                     # kitchen live + timers
    (38.99, 40.12, 'box', 15.0, 0.85, dict(fin=0.08)),                      # "Intezaar mein?"
    (40.12, 44.12, 'electro', 0.0, 1.0, {}),                                # app se hi Wi-Fi / booking
    (44.12, 45.36, 'electro', 4.0, 0.75, dict(lp=1600, nosnap=1)),          # "waiter chahiye?" (nobody comes)
    (45.84, 51.70, 'electro', 6.0, 1.05, {}),                               # "TAP" → floor map → waiter in 8 sec
    (51.70, 57.56, 'marimba', 0.0, 1.0, {}),                                # khaana khatam, bill, split, tip, pay
    (57.56, 65.10, 'funk', 26.0, 1.05, {}),                                 # UPI/card/cash, WhatsApp, 5 stars
    (65.10, 65.70, 'funk', 33.54, 0.85, dict(sweep=(3000, 400), nosnap=1)), # sweeps out into act 3
    (65.70, 66.76, 'brand', 0.0, 0.55, {}),                                 # "Aur yahi app"
    (66.76, 67.76, 'lofi', 6.0, 0.85, dict(fin=0.1)),                       # "ghar pe bhi" — the rainy living room
    (67.76, 74.72, 'brand', 2.0, 0.6, {}),                                 # Android / iPhone / naam / online / rider / tracking
    (75.44, 81.88, 'brand', 15.0, 1.15, {}),                                # "ZERO." slams back + birthday auto-pilot
    (81.88, 86.60, 'sunny', 4.0, 1.0, {}),                                  # website + Google #1
    (86.60, 93.08, 'electro', 16.0, 1.05, {}),                              # dashboard drone flight
    (93.08, 95.64, 'lofi', 10.0, 0.85, dict(fin=0.15, fout=0.3)),           # raat ko… report
    (96.52, 103.56, 'finale', 0.0, 1.15, {}),                               # SHOTLIN strikes
    (103.56, 107.54, 'sly', 10.0, 1.0, dict(rate=1.06, fout=0.05)),         # Na Zomato… na Pet-Pooja (callback)
    (108.10, 112.54, 'mischief', 5.0, 0.95, dict(rate=1.05, fout=0.08)),    # follow karke… comment RESTAURANT
    (113.78, 115.82, 'eulogy', 15.0, 0.9, dict(fin=0.1, fout=0.06)),        # "Zomato ko commission dete rahiye" (mock grief)
    (115.82, D, 'finale', 16.0, 1.15, dict(fout=0.5)),                      # the bolt + end card
]
HEART = [(12.02, 13.00, 0.0, 0.6), (95.62, 96.50, 3.0, 0.8), (112.56, 113.76, 6.0, 0.8)]
REV = [(13.04, 1.0, 0.5), (75.44, 0.6, 0.4), (96.52, 0.85, 0.55), (115.82, 0.9, 0.5)]
# stutter gates: (at, track, src, slice, repeats, gain) — "Bas ek…" stutters before "TAP"
STUTTERS = [(45.36, 'electro', 5.0, 0.12, 4, 0.9)]

FILES = [  # (time, file, gain, src_start, length) — soft FX bus, after the ducker
    (3.30, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.2, 0.0, 2.0),
    (13.04, L + 'soft-impact-sparkle-7a3d30.mp3', 0.14, 0.0, 2.4),
    (75.44, L + 'success-chime-sparkle-204d8b.mp3', 0.28, 0.0, 2.4),
    (93.30, L + 'dusk-garden-crickets-hush-f70a44.mp3', 0.35, 1.0, 2.3),
    (96.52, L + 'soft-impact-sparkle-7a3d30.mp3', 0.34, 0.0, 2.4),
    (105.08, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.18, 0.0, 2.0),
    (115.84, L + 'soft-impact-sparkle-7a3d30.mp3', 0.34, 0.0, 1.7),
]
BOWL = []
DESK = [(45.86, 0.075), (46.10, 0.05)]
TINGS = [(62.46, 0.13)]
ECG = [95.70, 95.92, 96.20]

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
