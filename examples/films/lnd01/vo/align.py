# script words -> whisper word times (difflib match, interpolate the rest) -> vo/words.json {words:[{w,s,e}]}
import json, re, difflib
W = json.load(open('vo/whisper.json', encoding='utf-8'))
S = open('vo/B/script.txt', encoding='utf-8').read().split()
n = lambda x: re.sub(r'[^a-z0-9]', '', x.lower().replace('-', ''))
a = [n(x) for x in S]; b = [n(x['w']) for x in W]
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
t = [None] * len(S)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'equal':
        for k in range(i2 - i1): t[i1 + k] = (W[j1 + k]['s'], W[j1 + k]['e'])
    elif op == 'replace':
        ss, ee = W[j1]['s'], W[j2 - 1]['e']; L = i2 - i1
        for k in range(L): t[i1 + k] = (ss + (ee - ss) * k / L, ss + (ee - ss) * (k + 1) / L)
miss = sum(1 for x in t if x is None)
for i in range(len(t)):
    if t[i] is None:
        p = next((t[j][1] for j in range(i - 1, -1, -1) if t[j]), 0); q = next((t[j][0] for j in range(i + 1, len(t)) if t[j]), p + 0.3)
        t[i] = (p, min(q, p + 0.3))
out = [{'w': S[i], 's': round(t[i][0], 3), 'e': round(t[i][1], 3)} for i in range(len(S))]
json.dump({'voice': 'bunty-v4-manual', 'dur': 111.569, 'words': out}, open('vo/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('script', len(S), 'whisper', len(W), 'ratio', round(sm.ratio(), 3), 'interp', miss)
