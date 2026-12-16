# Per-word masking check: for every spoken word, voice level vs everything else (music + sfx) in the speech band.
# Words where the bed is within MARGIN dB of the voice are flagged. Run after `node remix.mjs`.
import json, subprocess, sys
import numpy as np

SR = 16000
MARGIN = float(sys.argv[1]) if len(sys.argv) > 1 else 8.0

def load(p):
    # speech band only (300 Hz – 4 kHz): what decides whether a word is understood
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=300,lowpass=f=4000',
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

v, r = load('out/mix-voice.wav'), load('out/mix-rest.wav')
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
words = json.load(open('vo/words.json'))['words']
bad = []
for w in words:
    a, b = int(w['s'] * SR), int(max(w['e'], w['s'] + 0.12) * SR)
    vd, rd = db(v[a:b]), db(r[a:b])
    if vd - rd < MARGIN: bad.append((w['s'], w['w'], vd, rd, vd - rd))
print(f'{len(words)} words, {len(bad)} with voice < {MARGIN} dB over the bed (speech band)')
for s, wd, vd, rd, m in bad:
    print(f'{s:7.2f}  {wd:16s} voice {vd:6.1f}  bed {rd:6.1f}  margin {m:5.1f}')
