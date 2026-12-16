"""Script-correct offline ASR timestamps; split merged lexical tokens explicitly.
No voice resynthesis or retiming. Empty fields merge a model-split token.
"""
from pathlib import Path
import json,re
root=Path(__file__).parent
MAP=[
 'Aajkal|har|gali|mein...|ek|nayi|laundry|khul|rahi|hai.',
 'Nayi|machine.|Naya|board.|Aur|hisaab?|Wahi|purana|register.',
 'Order|WhatsApp|pe.|Pickup|phone pe.',
 'Aur|din|bhar|ek|hi|sawaal...',
 'bhaiya,|mere|kapde|kahaan|hain?',
 'Sach|bataun?|',
 'Aapke|shehar|ka|sabse|bada|laundry|business...|abhi|bana hi|nahi|hai.',
 'Kyunki|sau|dukaanein...|sau|alag|register.',
 'Ab|socho.|Ye|sau|dukaanein...|ek|app|mein.|Aapke|app|mein.',
 'Ye|system...|hum|bana ke|dete hain.',
 'Shuruaat|aapki|dukaan|se.',
 'Counter|pe|P-O-S.',
 'Har|kapde|pe|tag,|invoice||print.',
 'Kaunsa|dhul raha|hai,|kaunsa|press|mein,|kaunsa|ready...|sab screen|pe.',
 'Register,|band.',
 'Phir...|baaki|laundry.',
 'Ab|aap|sochoge,|wo|mere|saath|kyun|judenge?',
 'Kyunki|aap|unhe|dete|ho...|naye|customer.',
 'Dukaan|unki,|order|aapke|app|se.',
 'Unke|vendor|app|mein|order|aaya...|accept.',
 'Aur|delivery?',
 'Naye|ladke|rakhne|hi|nahi.',
]

def main():
 raw=json.loads((root/'transcription-raw.json').read_text(encoding='utf8'))
 output=[];notes=[]
 for i,seg in enumerate(raw['segments']):
  if i>=len(MAP): break
  refs=MAP[i].split('|'); rec=seg['words']
  if len(refs)!=len(rec): raise ValueError((i,len(refs),len(rec),refs,rec))
  for label,word in zip(refs,rec):
   if not label:
    output[-1]['e']=word['e']; continue
   units=label.split(); a,b=word['s'],word['e']; total=sum(len(x.strip('.,?!')) for x in units)
   for unit in units:
    ratio=len(unit.strip('.,?!'))/max(1,total); end=a+(b-word['s'])*ratio
    output.append({'w':unit,'s':round(a,3),'e':round(end,3)})
    a=end
   if len(units)>1:notes.append({'segment':i,'raw':word['w'],'corrected':label,'method':'ASR merged token span split proportionally'})
 if len(MAP)<len(raw['segments']): print('PARTIAL',len(MAP),len(raw['segments']))
 (root/'words.json').write_text(json.dumps({'source':'B/voice.mp3','method':'Offline faster-whisper small/int8, Hindi ASR; lexical correction against locked Roman script; model-merged tokens subdivided within measured spans','words':output},ensure_ascii=False,indent=2),encoding='utf8')
 (root/'alignment-notes.json').write_text(json.dumps(notes,ensure_ascii=False,indent=2),encoding='utf8')
 print('WROTE',len(output),'words through',output[-1]['e'])

if __name__=='__main__': main()
