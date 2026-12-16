"""python tools/words.py vo/voice.mp3 [script.txt]   -> assets/js/ng-words.js (word timings that drive captions and cuts)
Needs: pip install faster-whisper. With script.txt the spelling comes from the script, the timing from the voice. Check every brand name and number by eye."""
import sys, json, difflib, re
from faster_whisper import WhisperModel
seg, _ = WhisperModel('medium', compute_type='int8').transcribe(sys.argv[1], word_timestamps=True, language='hi', initial_prompt='Yeh Hinglish hai, Roman script mein likho.')
W = [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3), l=i+1) for i, s in enumerate(seg) for w in s.words]
if len(sys.argv) > 2:
    T = [(w, i+1) for i, l in enumerate(x for x in open(sys.argv[2], encoding='utf8').read().split('\n') if x.strip()) for w in re.sub(r'\[[^\]]*\]', '', l).split()]; n = lambda x: re.sub(r'\W', '', x.lower()); out = []
    for op, a, b, c, d in difflib.SequenceMatcher(None, [n(x['w']) for x in W], [n(t[0]) for t in T], False).get_opcodes():
        if d == c: continue
        s = W[a]['s'] if a < len(W) else W[-1]['e']; e = W[b-1]['e'] if b > a else s+.05*(d-c)
        for k in range(c, d): out.append(dict(w=T[k][0], s=W[a+k-c]['s'], e=W[a+k-c]['e'], l=T[k][1]) if b-a == d-c else dict(w=T[k][0], s=round(s+(e-s)*(k-c)/(d-c), 3), e=round(s+(e-s)*(k-c+1)/(d-c), 3), l=T[k][1]))
    W = out
open('assets/js/ng-words.js', 'w', encoding='utf8').write('window.NGW='+json.dumps(W, ensure_ascii=False)+';'); print(len(W), 'words, last ends at', W[-1]['e'])
