# fod02 word times: every voiced chunk (silencedetect -38 dB) carries a known piece of the script; whisper onsets refine inside it.
import json, re
raw = json.load(open('vo/transcription-raw.json', encoding='utf-8'))
out = []
for ln in open('vo/chunks.txt', encoding='utf-8').read().strip().split('\n'):
    a, b, txt = ln.split(' ', 2); a, b = float(a), float(b); ws = txt.split()
    wt = [len(re.sub(r'[^a-zA-Z]', '', w)) + 1.2 + (2.5 if re.search(r'[,.?]$', w) and i < len(ws) - 1 else 0) + (2 if re.search('P-O-S|Q-R', w) else 0) for i, w in enumerate(ws)]
    seg = [w for w in raw if a - 0.12 <= (w['s'] + w['e']) / 2 <= b + 0.12]
    tag = '  '
    if len(seg) == len(ws) and len(ws) > 1:
        tag = 'W '
        for i, (w, g) in enumerate(zip(ws, seg)): out.append({'w': w, 's': round(max(a, g['s']), 3) if i else a, 'e': round(min(b, g['e']), 3)})
    else:
        t = a; W = sum(wt)
        for w, k in zip(ws, wt): d = (b - a) * k / W; out.append({'w': w, 's': round(t, 3), 'e': round(t + d, 3)}); t += d
    print(tag + ' '.join(f"{w['w']}@{w['s']:.2f}" for w in out[-len(ws):]))
sc = open('vo/script.txt', encoding='utf-8').read().split()
assert [w['w'] for w in out] == sc, [(a['w'], b) for a, b in zip(out, sc) if a['w'] != b][:4]
json.dump({'voice': 'bunty-v4-user', 'dur': 102.191, 'words': out}, open('vo/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
