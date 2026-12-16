# u05 UltimateMart score: "Beech wali seat" (57.5 s). Catchy but soft: the bed sits under the voice (sidechain from
# voice.mp3), every section change lands on a picture change, the big hits sit in the voice gaps.
# Arrangement: phonk hook (brand slams) → neon data under "paisa sabse zyada" → ticking pads under the blueprint →
# drone + reverse swell → THE hype DROP on the throne (14.55) → disco under the miniature city + comic strip →
# lounge night groove in the throne room → hype groove (lowpassed) under the kamaai machine → muffled sepia phonk on
# "pehle lakhon" → tape stop on "Ab?" → heartbeat → hype DROP on ₹5,000 → trailer under the 50+ map → ticking clock
# "kab tak" → triumphant finale for follow/comment → riser slam on DUKAAN.
#   python score.py   (run in u05/assets/score) → ../music/score.mp3
import subprocess, os

D = 57.5
VOICE = '../audio/voice.mp3'
OUT = 'score_raw.wav'
T = {
    'hype': 'hype-four-on-the-floor-beat-152d15.mp3',     # intro 0-14, DROP 14-30
    'phonk': 'phonk-shorts-beat-4a363a.mp3',              # intro 0-6, drop 6-35
    'pads': 'awe-filled-space-pads-33a93d.mp3',           # full 13-43
    'techno': 'minimal-techno-groove-d0efe4.mp3',         # build 0-30, drop 30-45
    'night': 'midnight-four-on-floor-beat-04e659.mp3',    # silent 0-8, full 8-56
    'tick': 'urgent-ticking-beat-3df058.mp3',             # build 0-14, full 14-25
    'disco': 'funky-disco-house-126-78f64c.mp3',          # intro 0-7, full 7-41
    'trailer': 'electric-car-techno-trailer-fca5ff.mp3',  # riser 0-11, full 11-35
    'arps': 'driving-electronic-arpeggios-03aefc.mp3',    # soft 0-15, full 15-22
    'neon': 'neon-electro-data-beat-aef7b5.mp3',          # full 0-37
    'riser': 'rising-whoosh-slam-6a6357.mp3',             # builds 0-5, SLAM at ~5.6
    'finale': 'triumphant-pop-finale-cd6ddf.mp3',         # full 8-26
}
def riser(start, beat, g=0.9):
    return (start, beat + 0.5, 'riser', 5.6 - (beat - start), g, None)

S = [
    # ── s01 HOOK 0–5.35: phonk drop, slightly dark ──
    (0.00, 5.35, 'phonk', 6.00, 0.38, ('lp', 5200)),
    # ── s02 5.35–8.15 money vortex ──
    (5.35, 8.15, 'neon', 4.00, 0.6, None),
    # ── s03 8.15–12.55 blueprint ──
    (8.15, 12.55, 'tick', 2.00, 0.55, ('sweep', 900, 3200)),
    (8.15, 12.55, 'pads', 14.00, 0.45, ('lp', 2200)),
    # ── s04 12.55–16.30 the drop ──
    (12.55, 14.45, 'pads', 20.00, 0.55, ('lp', 1400)),
    riser(12.95, 14.55, 0.55),
    (14.55, 16.30, 'hype', 14.00, 0.95, None),
    # ── s05+s06 16.30–26.85 city + comic ──
    (16.30, 17.10, 'disco', 6.20, 0.7, ('lp', 1600)),
    (17.10, 26.60, 'disco', 7.00, 0.8, None),
    # ── s07 26.85–32.15 throne room lounge ──
    (26.85, 32.15, 'night', 10.00, 1.1, ('lp', 3000)),
    # ── s08 32.15–40.35 kamaai machine ──
    (32.15, 40.35, 'arps', 8.00, 1.1, ('sweep', 1800, 9000)),
    # ── s09 40.35–47.40 old film → ₹5,000 ──
    (40.35, 43.00, 'phonk', 10.00, 0.6, ('lp', 1100)),
    ('TAPE', 43.00, 'phonk', 12.65),
    (43.55, 44.12, 'pads', 25.00, 0.45, ('lp', 900)),
    (44.12, 47.40, 'hype', 14.00, 0.45, None),
    # ── s10 47.40–50.70 the map ──
    (47.40, 50.70, 'trailer', 11.00, 0.85, None),
    # ── s11 50.70–53.45 kab tak ──
    (50.70, 53.45, 'tick', 14.00, 0.7, None),
    # ── s12 53.45–57.50 CTA ──
    (53.45, 55.80, 'finale', 8.00, 1.0, ('lp', 2600)),
    riser(54.30, 55.86, 0.6),
    (55.86, D, 'finale', 12.00, 0.9, None),
]
HITS = [(0.02, 0.8), (2.70, 0.4), (14.60, 0.9), (16.05, 0.5), (29.30, 0.5), (44.12, 0.8), (47.42, 0.5), (50.72, 0.5), (55.86, 0.9)]
HEART = [(43.05, 44.10, 80, 120, 0.5), (51.0, 53.4, 70, 100, 0.35)]
DRONE = [(12.55, 14.55, 0.35), (43.00, 44.12, 0.4), (50.70, 53.45, 0.3)]
REV = [(14.55, 1.0, 0.5), (44.12, 1.0, 0.55), (55.86, 0.9, 0.5), (5.35, 0.6, 0.35)]
STUTTERS = [(26.30, 'disco', 30.0, 0.0625, 8, 0.7), (40.05, 'arps', 17.0, 0.0625, 5, 0.6)]
STABS = [(2.70, 0.4, 'phonk', 6.0, 0.8), (29.70, 0.35, 'night', 12.0, 0.6), (30.50, 0.35, 'night', 12.0, 0.6), (31.35, 0.35, 'night', 12.0, 0.6)]

args, fl, n = ['ffmpeg', '-v', 'warning', '-y'], [], 0
labels = []
def lab():
    labels.append(f'[s{len(labels)}]'); return labels[-1]
def add(src_file, ss, dur):
    global n
    args.extend(['-ss', f'{max(0, ss):.3f}', '-t', f'{dur + 0.2:.3f}', '-i', src_file]); n += 1; return n - 1
def ms(t): return int(round(t * 1000))
FMT = 'aformat=sample_rates=44100:channel_layouts=stereo'

for sec in S:
    if sec[0] == 'TAPE':
        _, at, tr, ss = sec
        # three slices, each slower and quieter — a tape-stop
        st = at
        for k, (rate, dur, g) in enumerate([(0.85, 0.14, 0.9), (0.62, 0.17, 0.7), (0.4, 0.24, 0.45)]):
            i = add(T[tr], ss + k * 0.12, dur * rate)
            fl.append(f'[{i}:a]{FMT},asetrate={int(44100 * rate)},aresample=44100,atrim=0:{dur:.3f},afade=t=out:st={dur - 0.04:.3f}:d=0.04,volume={g},adelay={ms(st)}|{ms(st)}' + lab())
            st += dur
        continue
    a, b, tr, ss, g, flt = sec
    dur = b - a
    i = add(T[tr], ss, dur)
    f = f'[{i}:a]{FMT},atrim=0:{dur:.3f}'
    if flt and flt[0] == 'sweep':
        # a moving lowpass made of 6 stepped bands crossfaded — ffmpeg's lowpass has no automation, so split + join
        f0, f1 = flt[1], flt[2]; steps = 6; seg = dur / steps; parts = []
        f += f',asplit={steps}' + ''.join(f'[sw{len(labels)}_{k}]' for k in range(steps))
        fl.append(f)
        for k in range(steps):
            hz = f0 * (f1 / f0) ** (k / (steps - 1)); s0 = k * seg
            fl.append(f'[sw{len(labels)}_{k}]atrim={s0:.3f}:{s0 + seg + 0.03:.3f},asetpts=PTS-STARTPTS,lowpass=f={hz:.0f},afade=t=in:d=0.03,afade=t=out:st={seg:.3f}:d=0.03,adelay={ms(a + s0)}|{ms(a + s0)},volume={g}[sw{len(labels)}_{k}o]')
            parts.append(f'[sw{len(labels)}_{k}o]')
        fl.append(f"{''.join(parts)}amix=inputs={steps}:normalize=0:duration=longest" + lab())
        continue
    if flt: f += f",{'lowpass' if flt[0] == 'lp' else 'highpass'}=f={flt[1]}"
    fade_in = 0.02 if tr != 'pads' else 0.25
    f += f',afade=t=in:st=0:d={fade_in},afade=t=out:st={max(0, dur - 0.05):.3f}:d=0.05,volume={g},adelay={ms(a)}|{ms(a)}'
    fl.append(f + lab())

# sub-booms (a falling sine with fast decay)
for h, hg in HITS:
    fl.append(f"aevalsrc='{hg}*sin(2*PI*(62-30*t)*t)*exp(-5*t)|{hg}*sin(2*PI*(62-30*t)*t)*exp(-5*t)':d=0.9:s=44100,adelay={ms(h)}|{ms(h)}" + lab())
# heartbeat: lub (52 Hz) + dub (44 Hz) 0.16 s later, the tempo accelerating across the window
for a, b, b0, b1, g in HEART:
    t = a
    while t < b - 0.2:
        k = (t - a) / (b - a); bpm = b0 + (b1 - b0) * k
        for off, hz, gg in ((0.0, 52, g), (0.17, 44, g * 0.7)):
            fl.append(f"aevalsrc='{gg}*sin(2*PI*{hz}*t)*exp(-14*t)|{gg}*sin(2*PI*{hz}*t)*exp(-14*t)':d=0.35:s=44100,adelay={ms(t + off)}|{ms(t + off)}" + lab())
        t += 60.0 / bpm
# drone: two detuned low sines + a fifth, slow 0.23 Hz swell, faded in/out
for a, b, g in DRONE:
    d = b - a
    expr = f"{g}*(0.5*sin(2*PI*41*t)+0.45*sin(2*PI*41.6*t)+0.18*sin(2*PI*61.7*t))*(0.75+0.25*sin(2*PI*0.23*t))"
    fl.append(f"aevalsrc='{expr}|{expr}':d={d:.3f}:s=44100,afade=t=in:d={min(1.5, d / 3):.2f},afade=t=out:st={d - min(0.8, d / 3):.3f}:d={min(0.8, d / 3):.2f},adelay={ms(a)}|{ms(a)}" + lab())
# reverse swells: a pad tail reversed, so it sucks INTO the moment
for at, ln, g in REV:
    i = add(T['pads'], 20.0, ln + 0.4)
    fl.append(f'[{i}:a]{FMT},atrim=0:{ln:.3f},afade=t=out:st={ln - 0.6 if ln > 0.8 else 0:.3f}:d={min(0.6, ln):.2f},areverse,highpass=f=300,volume={g},adelay={ms(at - ln)}|{ms(at - ln)}' + lab())
# stutter gates
for at, tr, ss, sl, reps, g in STUTTERS:
    for r in range(reps):
        i = add(T[tr], ss, sl)
        gg = g * (0.55 + 0.45 * r / max(1, reps - 1))
        fl.append(f'[{i}:a]{FMT},atrim=0:{sl * 0.92:.4f},afade=t=out:st={sl * 0.8:.4f}:d={sl * 0.12:.4f},volume={gg:.3f},adelay={ms(at + r * sl)}|{ms(at + r * sl)}' + lab())
# stabs
for at, ln, tr, ss, g in STABS:
    i = add(T[tr], ss, ln)
    fl.append(f'[{i}:a]{FMT},atrim=0:{ln:.3f},afade=t=in:d=0.005,afade=t=out:st={ln - 0.12:.3f}:d=0.12,volume={g},adelay={ms(at)}|{ms(at)}' + lab())

vi = n; args.extend(['-i', VOICE])
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=longest:dropout_transition=0,atrim=0:{D:.2f},afade=t=out:st={D - 0.8:.2f}:d=0.8,equalizer=f=2800:t=q:w=1.4:g=-5,equalizer=f=1100:t=q:w=1.2:g=-2,volume=0.62[m]")
fl.append(f'[{vi}:a]{FMT},volume=4,apad=whole_dur={D}[v]')
fl.append('[m][v]amix=inputs=2:weights=1 0:normalize=0:duration=first[out]')
fc = ';'.join(fl)
open('score.filter.txt', 'w').write(fc)
args += ['-/filter_complex', 'score.filter.txt', '-map', '[out]', '-c:a', 'pcm_f32le', OUT]
os.makedirs('../music', exist_ok=True)
subprocess.run(args, check=True)
print('wrote', OUT, len(labels), 'layers')
