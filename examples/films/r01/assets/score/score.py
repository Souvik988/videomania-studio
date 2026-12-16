# r01 score: an ARRANGED music bed cut to the story (not chained loops).
# Each section pulls a measured slice of a CC0 library track (drop points found by per-second RMS), with its own
# filter / gain, short fades at the joins, hard stops before reveals, a tape-stop, sub-boom hits on the big
# visual impacts, and sidechain ducking under the voice. Output: assets/music/score.mp3
#   python score.py   (run in r01/assets/score)
import subprocess, os

D = 122.5
VOICE = '../audio/voice.mp3'
OUT = '../music/score.mp3'
T = {
    'hype': 'hype-four-on-the-floor-beat-152d15.mp3',     # intro 0-14, DROP 14-30  (the hook motif)
    'phonk': 'phonk-shorts-beat-4a363a.mp3',              # intro 0-6, drop 6-35
    'neon': 'neon-electro-data-beat-aef7b5.mp3',          # steady 0-30
    'pads': 'awe-filled-space-pads-33a93d.mp3',           # full 13-43
    'techno': 'minimal-techno-groove-d0efe4.mp3',         # build 0-30, drop 30-45
    'night': 'midnight-four-on-floor-beat-04e659.mp3',    # silent 0-8, full 8-56
    'tick': 'urgent-ticking-beat-3df058.mp3',             # build 0-14, full 14-25
    'disco': 'funky-disco-house-126-78f64c.mp3',          # intro 0-7, full 7-41
    'trailer': 'electric-car-techno-trailer-fca5ff.mp3',  # riser 0-11, full 11-35
}
# (start, end, track, src_start, gain, filter)  — filter: None | ('lp', hz) | ('hp', hz)
S = [
    # HOOK: filtered hype intro sweeping open, then the DROP lands exactly on the wall slam (1.24)
    (0.00, 0.31, 'hype', 10.00, 0.7, ('lp', 350)),
    (0.31, 0.62, 'hype', 10.31, 0.75, ('lp', 700)),
    (0.62, 0.93, 'hype', 10.62, 0.8, ('lp', 1400)),
    (0.93, 1.24, 'hype', 10.93, 0.85, ('lp', 3000)),
    (1.24, 3.48, 'hype', 14.00, 1.0, None),
    # "ads band karo": the switch flips at 3.48 — the music DIES with the ads; a filtered phonk pulse creeps in
    (3.75, 4.65, 'phonk', 3.80, 0.6, ('lp', 500)),
    # "pehle CHECKOUT": phonk drop on the CHECKOUT slam (4.65), carries product → account → exam
    (4.65, 19.80, 'phonk', 6.00, 1.0, None),
    # data section: Baymard; a hard stop right before "18%" (23.46) then it slams back
    (19.80, 23.30, 'neon', 0.00, 0.95, None),
    (23.46, 27.30, 'neon', 3.66, 1.0, None),
    # FIX #1: the hype drop returns (hook motif)
    (27.30, 32.90, 'hype', 15.00, 1.0, None),
    # "niyat thi": emotional — pads + a muffled pulse; the flatline (38.2) leaves only silence
    (32.90, 38.20, 'pads', 15.00, 0.9, None),
    (32.90, 38.20, 'techno', 10.00, 0.45, ('lp', 300)),
    # guest checkout ≠ anonymous … order complete: techno drop
    (39.60, 53.30, 'techno', 30.00, 1.0, None),
    # "kaafi nahi" — TAPE STOP (slowed slices) then silence
    ('TAPE', 53.30, 'techno', 43.70),
    # night: muffled through the window until the phone unlocks (58.9), then it opens up
    (55.80, 58.90, 'night', 8.00, 0.85, ('lp', 900)),
    (58.90, 61.80, 'night', 11.10, 1.0, None),
    # five screens / detective / total: urgent ticking tension (build → full)
    (61.80, 73.50, 'tick', 12.40, 1.0, None),
    # "delivery charge last mein": phonk; drop-out before "total badh gaya" (78.11) and back on the hit
    (73.50, 77.90, 'phonk', 21.00, 1.0, None),
    (78.11, 79.40, 'phonk', 25.61, 1.0, None),
    # solutions: bright disco house
    (79.40, 99.50, 'disco', 7.00, 0.95, None),
    # audit → hatao → counter: trailer build into full at ~105.5
    (99.50, 117.60, 'trailer', 5.00, 0.95, None),
    # CTA: the hook motif one last time
    (117.60, D, 'hype', 14.00, 1.0, None),
]
HITS = [1.24, 4.65, 23.46, 27.95, 59.0, 66.35, 78.11, 105.5, 117.6]

args, fl, n = ['ffmpeg', '-v', 'error', '-y'], [], 0
labels = []
def add(src_file, ss, dur):
    global n
    args.extend(['-ss', f'{ss:.3f}', '-t', f'{dur + 0.2:.3f}', '-i', src_file]); n += 1; return n - 1
for sec in S:
    if sec[0] == 'TAPE':
        _, at, tr, ss = sec
        # three slices, each slower and quieter — a tape-stop
        for k, (rate, dur, g) in enumerate([(0.85, 0.14, 0.9), (0.62, 0.17, 0.7), (0.4, 0.24, 0.45)]):
            i = add(T[tr], ss + k * 0.12, dur * rate)
            st = at + sum([0.14, 0.17, 0.24][:k])
            fl.append(f'[{i}:a]aformat=sample_rates=44100:channel_layouts=stereo,asetrate={int(44100 * rate)},aresample=44100,atrim=0:{dur:.3f},afade=t=out:st={dur - 0.04:.3f}:d=0.04,volume={g},adelay={int(st * 1000)}|{int(st * 1000)}[s{len(labels)}]')
            labels.append(f'[s{len(labels)}]')
        continue
    a, b, tr, ss, g, flt = sec
    dur = b - a
    i = add(T[tr], ss, dur)
    f = f'[{i}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:{dur:.3f}'
    if flt: f += f",{'lowpass' if flt[0] == 'lp' else 'highpass'}=f={flt[1]}"
    f += f',afade=t=in:st=0:d=0.02,afade=t=out:st={max(0, dur - 0.05):.3f}:d=0.05,volume={g},adelay={int(a * 1000)}|{int(a * 1000)}'
    fl.append(f + f'[s{len(labels)}]'); labels.append(f'[s{len(labels)}]')
# sub-boom hits (a falling sine with fast decay) on the big visual impacts
for h in HITS:
    fl.append(f"aevalsrc='0.9*sin(2*PI*(62-30*t)*t)*exp(-5*t)|0.9*sin(2*PI*(62-30*t)*t)*exp(-5*t)':d=0.9:s=44100,adelay={int(h * 1000)}|{int(h * 1000)}[s{len(labels)}]")
    labels.append(f'[s{len(labels)}]')
vi = n; args.extend(['-i', VOICE])
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,atrim=0:{D:.2f},afade=t=out:st={D - 0.8:.2f}:d=0.8,volume=0.85[m]")
fl.append(f'[{vi}:a]aformat=sample_rates=44100:channel_layouts=stereo[v]')
fl.append('[m][v]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300:makeup=1[out]')
args += ['-filter_complex', ';'.join(fl), '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '256k', OUT]
os.makedirs('../music', exist_ok=True)
subprocess.run(args, check=True)
print('wrote', OUT, len(labels), 'layers')
