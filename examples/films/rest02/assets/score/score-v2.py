# rest01 score v2: "Ek minute ka maun... Zomato aur Pet-pooja ke liye" (voice v2, 119.08 s, film 120.6 s).
# User notes on v1: the boom/bam sub hits, braams and doom drones (at the start, around 1:00 and at the end) fought the
# voice. v2 rules: THE VOICE IS PRIME. No sub-booms, no drones, no braams, no siren, no funeral dong. One warm acoustic
# palette (music box, pizzicato, marimba, light indie groove), soothing but catchy, cut to the story:
#   HOOK (0-4.1): a music-box lullaby already in full bloom + a soft singing-bowl tone + a sparkle on frame 0 — the
#     "funeral" is sung as a lullaby, so the irony lands in the first second, sweetly, and makes you stay.
#   ACT 1 SATIRE (4.1-36.4): sly sitcom pizzicato tiptoes around the "bechaare" giants (a comic slide whistle wilts
#     on "Bechaare"); a ticking clockwork pizzicato counts Pet-Pooja's subscriptions; "pet bharna hai" winds down on a
#     soft tape-slow; "system mat banwaiye" = the pizzicato muffled + a soft real heartbeat; a short hush.
#   ACT 2 SHOWTIME (36.4-98): DROP #1 is not a boom: a reversed pad breath, then a warm retro marimba-pop groove opens
#     (the film's motif). The vault spotlight = hush + soft heartbeat; "APNA APP" = a sparkle and the sunny indie groove
#     bursting open; "Commission?" = the groove dips under water; "Zero" = a sparkle chime as it comes back. The
#     waiter's brass desk bell RINGS (modelled struck-brass partials). WhatsApp "ting" is a soft two-note ting.
#   ACT 3 (98-120.6): "Ab socho" brings back the hook's music box; the giants alone = real crickets + a slide whistle;
#     the plea, the "follow mat kijiye" and the comment trick ride a sneaky pizzicato; WARNA = the music slows to a stop
#     + a soft heartbeat; "apna ZOMATO" = the marimba motif returns with a sparkle.
# Music bus: sidechain-ducked hard under the voice. Soft FX bus: after the ducker, at low fixed levels.
#   python score.py   (run in rest01/assets/score)
import subprocess, os

D = 120.6
VOICE = '../audio/voice.mp3'
OUT = '../music/score.mp3'
L = 'lib/'
T = {
    'box': L + 'music-box-wonder-933391.mp3',              # builds 0-12, full 12-24, out 25-30   (the hook / "socho")
    'sly': L + 'sly-pizzicato-sitcom-bounce-8aea59.mp3',   # phrased 0-26 (the satire)
    'clock': L + 'clockwork-pizzicato-pulse-765cbb.mp3',   # soft ticking 0-55 (subscriptions / the sneaky CTA)
    'marimba': L + 'retro-marimba-pop-groove-594790.mp3',  # intro 0-17, FULL 17-51 (the motif)
    'sunny': L + 'sunny-indie-groove-a6927a.mp3',          # FULL 0-34 (the product run)
    'pads': 'awe-filled-space-pads-33a93d.mp3',            # pad tails for reverse breaths / hush beds
    'heart': L + 'heartbeat-pulse-bed-99ce86.mp3',         # real heartbeat bed, 12 s
}
# per-track trim so every section sits at the same musical level before the ducker (measured RMS of the full parts)
TRIM = {'box': 1.25, 'sly': 0.78, 'clock': 3.0, 'marimba': 0.52, 'sunny': 0.55, 'pads': 0.8, 'heart': 0.9}

# (start, end, track, src_start, gain, filter)  — filter: None | ('lp', hz) | ('hp', hz) | ('sweep', hz0, hz1)
S = [
    # ── HOOK ──
    (0.00, 4.10, 'box', 12.00, 1.0, None),
    # ── ACT 1 · satire ──
    (4.10, 24.58, 'sly', 0.00, 0.95, None),                     # Bechaare / Zomato's commission / the ads machine
    (24.58, 29.10, 'clock', 3.00, 1.0, None),                   # Pet-Pooja: har saal subscription, har feature charge
    (29.10, 31.55, 'clock', 7.52, 0.95, ('sweep', 4000, 700)),  # "bechaare software ka bhi toh..." the pity spot
    ('SLOW', 31.55, 'clock', 9.97, 0.8),                         # "pet bharna hai" — a soft wind-down
    (32.20, 36.00, 'clock', 20.0, 0.7, ('lp', 900)),            # "galti se bhi system mat banwaiye" (muffled, sneaky)
    # ── ACT 2 · showtime ──
    (36.42, 50.00, 'marimba', 17.00, 1.0, None),                # DROP #1: QR, menu, order, 18 MIN, waiter bell
    (50.48, 54.30, 'marimba', 31.06, 1.0, None),                # "bas ek TAP" (stutter before) → the kitchen
    (54.30, 55.20, 'marimba', 34.88, 0.85, ('lp', 900)),        # "na bhaiya, bhool gaye" — sags
    (55.20, 63.70, 'marimba', 35.78, 1.0, None),                # READY ✓, the bill, the review
    (63.70, 64.34, 'marimba', 44.28, 0.85, ('sweep', 3000, 400)),  # into the vault spotlight
    (64.34, 66.62, 'pads', 26.00, 0.5, ('lp', 1400)),           # "sabse... KHATARNAAK" — a hush, the lock types
    (66.68, 76.24, 'sunny', 0.00, 1.0, None),                   # "APNA APP" bursts open; Android + iPhone; booking, rider
    (76.24, 77.04, 'sunny', 9.56, 0.7, ('lp', 450)),            # "Commission?" — under water
    (77.04, 94.74, 'sunny', 10.36, 1.0, None),                  # "Zero." birthday, notification, website, dashboard
    (94.86, 95.48, 'sunny', 28.18, 1.0, None),                  # after the TING
    (95.48, 97.96, 'sunny', 28.80, 0.85, ('lp', 1600)),         # night: the report prints
    # ── ACT 3 ──
    (97.96, 101.30, 'box', 13.00, 0.95, None),                  # "Ab socho..." the hook's lullaby returns; city lights
    (101.30, 101.90, 'box', 16.34, 0.7, ('sweep', 3000, 500)),  # "toh bechaare Zomato..." the lights go out
    (103.80, 106.04, 'sly', 14.00, 0.85, None),                 # "aur Pet-Pooja ka bill kaun bharega?"
    (106.04, 115.70, 'clock', 22.00, 1.0, None),                # plea → "follow mat kijiye" → "comment mein RESTAURANT"
    ('SLOW', 115.70, 'clock', 31.66, 0.8),                       # WARNA... the music winds down
    (117.88, D, 'marimba', 17.00, 1.0, None),                   # "apna ZOMATO" — the motif returns
]
# real heartbeat bed (start, end, src, gain)
HEART = [(32.40, 36.02, 0.0, 0.6), (64.40, 66.40, 3.0, 0.6), (115.90, 117.86, 6.0, 0.75)]
# reverse pad breaths landing exactly on the time (len, gain)
REV = [(36.42, 1.0, 0.45), (66.68, 0.7, 0.4), (117.88, 1.0, 0.45)]
# stutter gates: (at, track, src, slice, repeats, gain)
STUTTERS = [(50.00, 'marimba', 30.94, 0.12, 4, 0.85)]

# ── soft FX bus (after the ducker, low fixed levels; real CC0 files where they exist) ──
FILES = [  # (time, file, gain, src_start, length)
    (0.00, L + 'soft-impact-sparkle-7a3d30.mp3', 0.30, 0.0, 2.4),     # frame-0 sparkle (hook)
    (4.98, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.20, 0.0, 2.0),  # "Bechaare..." wilts
    (66.62, L + 'soft-impact-sparkle-7a3d30.mp3', 0.32, 0.0, 2.4),    # vault flash "APNA APP"
    (77.02, L + 'success-chime-sparkle-204d8b.mp3', 0.26, 0.0, 2.4),  # "Zero."
    (101.55, L + 'dusk-garden-crickets-hush-f70a44.mp3', 0.45, 1.0, 2.6),  # the giants, alone
    (102.05, L + 'falling-slide-whistle-tick-2350e6.mp3', 0.16, 0.0, 2.0),
    (117.86, L + 'soft-impact-sparkle-7a3d30.mp3', 0.34, 0.0, 2.4),   # "apna ZOMATO"
]
# soft singing bowl (time, base Hz, gain) — slow attack, long warm decay
BOWL = [(0.02, 392, 0.10), (97.98, 392, 0.07)]
# brass desk bell (time, gain) — the waiter bell rings twice as it shakes
DESK = [(48.40, 0.075), (48.66, 0.05)]
# soft two-note ting (WhatsApp "ting!")
TINGS = [(94.84, 0.13)]
# ECG monitor beeps under the hook's heart trace (very soft, contextual)
ECG = [0.10, 0.52, 0.94]

args, fl, n = ['ffmpeg', '-v', 'error', '-y'], [], 0
labels, fx = [], []
def lab():
    labels.append(f'[s{len(labels)}]'); return labels[-1]
def flab():
    fx.append(f'[f{len(fx)}]'); return fx[-1]
def add(src_file, ss, dur):
    global n
    args.extend(['-ss', f'{max(0, ss):.3f}', '-t', f'{dur + 0.2:.3f}', '-i', src_file]); n += 1; return n - 1
def ms(t): return int(round(t * 1000))
FMT = 'aformat=sample_rates=44100:channel_layouts=stereo'
def synth(expr, d, at, out, post=''):
    fl.append(f"aevalsrc='{expr}|{expr}':d={d:.3f}:s=44100{post},adelay={ms(at)}|{ms(at)}" + out())

for sec in S:
    if sec[0] == 'SLOW':
        # a gentle wind-down (not a tape-stop screech): four slices, each slower, softer and darker
        _, at, tr, ss, g = sec
        st = at
        for k, (rate, dur, gg, hz) in enumerate([(0.9, 0.16, 0.9, 6000), (0.75, 0.18, 0.7, 3000), (0.6, 0.2, 0.5, 1800), (0.45, 0.26, 0.3, 900)]):
            i = add(T[tr], ss + k * 0.14, dur * rate)
            fl.append(f'[{i}:a]{FMT},asetrate={int(44100 * rate)},aresample=44100,atrim=0:{dur:.3f},lowpass=f={hz},afade=t=in:d=0.02,afade=t=out:st={dur - 0.05:.3f}:d=0.05,volume={g * gg * TRIM[tr]:.3f},adelay={ms(st)}|{ms(st)}' + lab())
            st += dur
        continue
    a, b, tr, ss, g, flt = sec
    g = g * TRIM[tr]
    dur = b - a
    i = add(T[tr], ss, dur)
    f = f'[{i}:a]{FMT},atrim=0:{dur:.3f}'
    if flt and flt[0] == 'sweep':
        f0, f1 = flt[1], flt[2]; steps = 6; seg = dur / steps; parts = []; key = len(labels)
        f += f',asplit={steps}' + ''.join(f'[sw{key}_{k}]' for k in range(steps))
        fl.append(f)
        for k in range(steps):
            hz = f0 * (f1 / f0) ** (k / (steps - 1)); s0 = k * seg
            fl.append(f'[sw{key}_{k}]atrim={s0:.3f}:{s0 + seg + 0.03:.3f},asetpts=PTS-STARTPTS,lowpass=f={hz:.0f},afade=t=in:d=0.03,afade=t=out:st={seg:.3f}:d=0.03,adelay={ms(a + s0)}|{ms(a + s0)},volume={g:.3f}[sw{key}_{k}o]')
            parts.append(f'[sw{key}_{k}o]')
        fl.append(f"{''.join(parts)}amix=inputs={steps}:normalize=0" + lab())
        continue
    if flt: f += f",{'lowpass' if flt[0] == 'lp' else 'highpass'}=f={flt[1]}"
    fade_in = 0.25 if tr in ('pads', 'box') else 0.04
    f += f',afade=t=in:st=0:d={fade_in},afade=t=out:st={max(0, dur - 0.12):.3f}:d=0.12,volume={g:.3f},adelay={ms(a)}|{ms(a)}'
    fl.append(f + lab())

for a, b, ss, g in HEART:
    d = b - a; i = add(T['heart'], ss, d)
    # the heartbeat rides the soft FX bus (un-ducked), so it is felt under the words instead of vanishing
    fl.append(f'[{i}:a]{FMT},atrim=0:{d:.3f},lowpass=f=700,afade=t=in:d=0.3,afade=t=out:st={d - 0.3:.3f}:d=0.3,volume={g * TRIM["heart"]:.3f},adelay={ms(a)}|{ms(a)}' + flab())
for at, ln, g in REV:
    i = add(T['pads'], 20.0, ln + 0.4)
    fl.append(f'[{i}:a]{FMT},atrim=0:{ln:.3f},afade=t=out:st={ln - 0.5 if ln > 0.7 else 0:.3f}:d={min(0.5, ln):.2f},areverse,highpass=f=300,volume={g},adelay={ms(at - ln)}|{ms(at - ln)}' + lab())
for at, tr, ss, sl, reps, g in STUTTERS:
    for r in range(reps):
        i = add(T[tr], ss, sl)
        gg = g * TRIM[tr] * (0.55 + 0.45 * r / max(1, reps - 1))
        fl.append(f'[{i}:a]{FMT},atrim=0:{sl * 0.92:.4f},afade=t=out:st={sl * 0.8:.4f}:d={sl * 0.12:.4f},volume={gg:.3f},adelay={ms(at + r * sl)}|{ms(at + r * sl)}' + lab())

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
          "highpass=f=70,equalizer=f=2600:t=q:w=1.3:g=-6,equalizer=f=1000:t=q:w=1.1:g=-3,equalizer=f=250:t=q:w=1:g=-2,volume=0.8[m]")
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
