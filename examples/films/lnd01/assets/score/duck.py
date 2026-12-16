# lnd01 bed levelling: per-scene gain so the bed sits ~10 dB under the voice while it speaks, +6 dB lift in voice gaps
# (gaps ≥ 0.35 s from vo/words.json), smooth 80 ms ramps.  python duck.py  → ../music/score.mp3
import json, subprocess, numpy as np
SR = 44100; D = 112.8; MV = 0.75            # plan.musicVolume
VOICE_LUFS = -21.6; TARGET = VOICE_LUFS - 10.5
S = [[0,3.3],[3.3,7.8],[7.8,14.9],[14.9,19.92],[19.92,22.8],[22.8,26.92],[26.92,28.6],[28.6,34.25],[34.25,39.92],[39.92,46.62],[46.62,51.4],[51.4,59.08],[59.08,68.35],[68.35,74.2],[74.2,78.55],[78.55,82.35],[82.35,90.58],[90.58,94.42],[94.42,98.72],[98.72,101.75],[101.75,107.05],[107.05,112.8]]
raw = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','score_raw.wav','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout, np.float32).reshape(-1,2).copy()
def lufs(x):  # quick K-weighted-ish loudness via ffmpeg
    p = subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-af','ebur128','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True)
    for l in p.stderr.decode().splitlines()[::-1]:
        if l.strip().startswith('I:'): return float(l.split()[1])
W = json.load(open('../../vo/words.json'))
W = W.get('words', W) if isinstance(W, dict) else W
spans = [(w['s'], w['e']) for w in W]
speech = np.zeros(len(raw), bool)
for a, b in spans: speech[int(a*SR):int((b+0.12)*SR)] = True
# close sub-0.35 s gaps (keep them "speech")
idx = np.flatnonzero(np.diff(speech.astype(np.int8)))
on = speech.copy(); k = 0
st = None
for i in range(1, len(speech)):
    if speech[i-1] and not speech[i]: st = i
    if not speech[i-1] and speech[i] and st is not None and (i - st) < 0.35*SR: on[st:i] = True
gain = np.ones(len(raw))
for a, b in S:
    i0, i1 = int(a*SR), min(len(raw), int(b*SR))
    seg = raw[i0:i1] * MV; m = on[i0:i1]
    L = lufs(seg[m]) if m.sum() > SR*0.4 else lufs(seg)
    g = 10 ** ((TARGET - L) / 20) if L and L > -70 else 1
    g = min(g, 4.0)
    gain[i0:i1] = np.where(m, g, g * 2.0)          # +6 dB in the gaps
    print(f'{a:6.2f}-{b:6.2f}  bed {L:6.1f} LUFS under speech -> gain {20*np.log10(g):+5.1f} dB')
# smooth: 80 ms moving average
k = int(0.08*SR); ker = np.ones(k)/k
gain = np.convolve(gain, ker, mode='same')
out = raw * gain[:, None]
out *= np.minimum(1, np.linspace(D, 0, len(out)) / 1.5)[:, None] ** 1  # 1.5 s tail fade
pk = np.abs(out).max(); out = out / max(1, pk / 0.95)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a','256k','../music/score.mp3'],input=out.astype(np.float32).tobytes(),check=True)
print('wrote ../music/score.mp3, peak', round(float(pk),3))
