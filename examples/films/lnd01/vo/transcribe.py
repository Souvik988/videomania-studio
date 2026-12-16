from pathlib import Path
from faster_whisper import WhisperModel
import json, time
root=Path(__file__).parent
start=time.time()
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=6,local_files_only=True)
segments,info=model.transcribe(str(root/'B'/'voice.mp3'),language='hi',word_timestamps=True,beam_size=5,vad_filter=True,initial_prompt='Shotlin laundry, WhatsApp, P O S, vendor app, customer, delivery, dashboard, OTP, paanch hazaar rupaye mahina.')
result=[]
for s in segments:
    row={'s':s.start,'e':s.end,'text':s.text,'words':[{'w':w.word.strip(),'s':w.start,'e':w.end,'p':w.probability} for w in s.words]}
    result.append(row)
    print(json.dumps(row,ensure_ascii=False),flush=True)
    (root/'transcription-raw.json').write_text(json.dumps({'language':info.language,'segments':result},ensure_ascii=False,indent=2),encoding='utf-8')
print('FINISHED',round(time.time()-start,1),flush=True)
