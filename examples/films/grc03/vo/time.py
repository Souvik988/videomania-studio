# Word times from the measured pauses (silencedetect -38 dB): every script phrase is exactly one voiced chunk, split by letter weight.
import json, re
C = """0.02 2.62 Sasta grocery app bechne wale bahut saare log...
3.20 4.07 app banate hi nahi.
4.56 5.41 Ek raaz bataun?
5.77 7.37 Wo ek baar source code kharidte hain.
7.83 8.17 Kahin se,
8.47 8.83 sasta.
9.40 10.18 Phir logo badla.
10.44 11.06 Rang badla.
11.27 11.96 Naam badla...
12.29 12.83 aur deliver.
13.25 13.94 Agle client ko?
14.35 14.92 Wahi code.
15.26 15.84 Naya logo.
16.19 17.59 Sau client... ek hi app.
17.90 18.92 Sau alag naam se.
19.42 20.35 Ab problem kya hai?
20.82 21.14 Teen.
21.51 21.86 Ek.
22.20 22.62 Play Store.
23.04 24.74 Google ki policy mein ise kehte hain...
25.03 26.19 repetitive content.
26.58 28.76 Ek jaisa design, ek jaisa experience,
28.97 29.76 alag-alag naam se.
30.15 31.20 Aur aise apps pe...
31.51 32.24 action hota hai.
32.70 33.02 Do.
33.46 34.14 Aapki dukaanein.
34.55 36.48 Clone mein dukaandar ka P-O-S hi nahi.
36.77 38.11 Toh stock koi haath se bharega.
38.53 39.73 Aur haath se bhara stock...
39.94 40.66 jhooth bolta hai.
41.06 43.32 Customer ne order kiya... dukaan pe stock hi nahi.
43.76 44.07 Teen.
44.53 45.79 Kal aapko kuch naya chahiye.
46.17 48.30 Naya zone, nayi fee, naya offer.
48.65 50.18 Lekin code toh kisi aur ka hai.
50.51 51.33 Badlega kaun?
51.83 52.93 Isliye sasta app...
53.19 54.47 sabse mehenga padta hai.
54.96 57.25 Customised ka matlab... sirf logo nahi hota.
57.61 59.77 Matlab aapke shehar ke hisaab se zone.
60.04 60.77 Aapki fees.
60.97 61.66 Aapke rules.
61.91 63.50 Aapka design, aapka naam.
63.83 65.30 Aur dukaandar ke P-O-S se...
65.52 66.20 asli stock.
66.56 71.95 User app, vendor app, delivery app, website, master dashboard... sab aapke liye banta hai.
72.30 74.85 Aisa system pehle... lakhon mein banta tha.
75.28 75.63 Aur ab?
76.09 76.48 Sirf...
76.68 77.84 paanch hazaar rupaye mahina.
78.20 79.09 Monthly subscription.
79.59 82.72 Lekin is price pe... sirf pehle pachaas customers ko milega.
83.11 84.88 Sasta code har koi bech raha hai.
85.27 86.15 Sawaal ye hai...
86.45 87.87 aapka app kisi ne banaya...
88.21 89.28 ya bas naam badla?
89.76 90.30 Follow karo,
90.57 91.47 aur comment mein likho...
91.74 92.21 CODE."""
raw = json.load(open('vo/transcription-raw.json', encoding='utf-8'))
out = []
for ln in C.split('\n'):
    a, b, txt = ln.split(' ', 2); a, b = float(a), float(b); ws = txt.split()
    wt = [len(re.sub(r'[^a-zA-Z]', '', w)) + 1.2 + (2.5 if re.search(r'[,.?]$', w) and i < len(ws) - 1 else 0) + (2 if 'P-O-S' in w else 0) for i, w in enumerate(ws)]
    # real whisper word onsets win when the chunk has the same number of words
    seg = [w for s in raw['segments'] for w in s['words'] if w['s'] >= a - 0.22 and w['e'] <= b + 0.25]
    if len(seg) == len(ws) and len(ws) > 1:
        for i, (w, g) in enumerate(zip(ws, seg)): out.append({'w': w, 's': round(max(a, g['s']), 3) if i else a, 'e': round(min(b, g['e']), 3)})
    else:
        t = a; W = sum(wt)
        for w, k in zip(ws, wt): d = (b - a) * k / W; out.append({'w': w, 's': round(t, 3), 'e': round(t + d, 3)}); t += d
assert [w['w'] for w in out] == open('vo/script.txt', encoding='utf-8').read().split(), 'script mismatch'
json.dump({'voice': 'bunty-v4-user', 'dur': 92.447, 'words': out}, open('vo/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
k = 0
for ln in C.split('\n'):
    n = len(ln.split(' ', 2)[2].split()); print(' '.join(f"{w['w']}@{w['s']:.2f}" for w in out[k:k + n])); k += n
