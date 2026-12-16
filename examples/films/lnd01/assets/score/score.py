"""lnd01: one authored score, cut to the supplied Bunty recording.

Sources are existing OpsGen CC0 music recordings. No API calls, voice generation,
synthetic impact oscillators, or randomly chained loops. The motif returns in
the callback; suspense, functional demo and price each have a different density.
"""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy.signal import butter,sosfilt

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
SR=48000
# scene starts, same as plan.mjs S (22 hand-built scenes)
SC=[0,3.3,7.8,14.9,19.92,22.8,26.92,28.6,34.25,39.92,46.62,51.4,59.08,68.35,74.2,78.55,82.35,90.58,94.42,98.72,101.75,107.05]
D=112.8
A=lambda n:SC[n-1]
T={
 'phonk':'phonk-shorts-beat-4a363a.mp3',
 'pads':'awe-filled-space-pads-33a93d.mp3',
 'hype':'hype-four-on-the-floor-beat-152d15.mp3',
 'disco':'funky-disco-house-126-78f64c.mp3',
 'neon':'neon-electro-data-beat-aef7b5.mp3',
 'arps':'driving-electronic-arpeggios-03aefc.mp3',
 'tick':'urgent-ticking-beat-3df058.mp3',
 'finale':'triumphant-pop-finale-cd6ddf.mp3',
}

def decode(path):
 p=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
 return np.frombuffer(p.stdout,np.float32).reshape(-1,2).copy()

def write(path,x):
 subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_f32le',str(path)],input=x.astype(np.float32).tobytes(),check=True)

# Lowpass brightens from the tactile dark lane into the clean client platform.
# Source offsets are measured in the source files, never guessed from filenames.
# (start, end, source, source_offset, gain, lowpass_Hz, description)
S=[
 (0,A(3),'phonk',6.0,.65,4200,'hook lane + washer drop: the opening motif'),
 (A(3),A(4),'tick',4.0,.55,3200,'WhatsApp storm, ringing phone, clock: pressure'),
 (A(4),A(5),'pads',18.0,.70,1800,'whisper + empty trophy: percussion removed'),
 (A(5),A(6),'tick',12.0,.55,2800,'100 disconnected shops'),
 (A(6),24.95,'pads',30.0,.55,2400,'ab socho: the breath before the drop'),
 (24.95,A(8),'hype',14.0,.72,6500,'THE DROP: shops pour into one app'),
 (A(8),A(10),'disco',7.0,.75,6500,'POS taps + conveyor: tactile groove'),
 (A(10),A(11),'neon',4.0,.62,4800,'partner network lights up'),
 (A(11),A(12),'arps',5.0,.66,5600,'order handoff'),
 (A(12),A(13),'disco',20.0,.70,6500,'delivery comic panels'),
 (A(13),A(14),'arps',10.0,.68,5800,'route maths, rising calculation'),
 (A(14),A(16),'disco',28.0,.68,6800,'customer app + OTP door'),
 (A(16),A(18),'neon',13.0,.68,6000,'website, Google, dashboard: one data motif'),
 (A(18),A(19),'hype',2.0,.62,5500,'re-skin + crush'),
 (A(19),A(20),'hype',18.0,.70,7000,'30+ cities proof'),
 (A(20),A(21),'hype',24.0,.70,7000,'price: clean vacuum, then the number'),
 (A(21),A(22),'phonk',6.0,.55,3600,'callback: the opening motif returns to the lane'),
 (A(22),D,'finale',8.0,.65,6500,'the choice, follow, LAUNDRY close'),
]

raw=np.zeros((round(D*SR),2),np.float32)
source_cache={k:decode(HERE/v) for k,v in T.items()}
sections=[]
for a,b,key,ss,g,hz,label in S:
 count=round((b-a)*SR)
 data=source_cache[key][round(ss*SR):round(ss*SR)+count].copy()
 if len(data)<count:
  raise ValueError(f'Section {label} overruns source {key}: {len(data)/SR:.3f} available, {count/SR:.3f} needed')
 data=sosfilt(butter(2,hz,fs=SR,btype='lowpass',output='sos'),data,axis=0).astype(np.float32)
 # 35 ms transient-safe splice; pads use a softer 200 ms breath.
 fade=min(round((.2 if key=='pads' else .035)*SR),len(data)//3)
 data[:fade]*=np.linspace(0,1,fade,dtype=np.float32)[:,None]
 data[-fade:]*=np.linspace(1,0,fade,dtype=np.float32)[:,None]
 data*=g
 i=round(a*SR);raw[i:i+len(data)]+=data
 sections.append(dict(a=a,b=b,source=T[key],sourceOffset=ss,gain=g,lowpass=hz,intention=label))

# Designed silent pockets leave the voice and the physical SFX alone.
# Price vacuum ends on the measured 'paanch' word; nothing shifts the voice.
words=json.loads((ROOT/'vo/words.json').read_text(encoding='utf8'))['words']
price=next((w['s'] for w in words if w['s']>=A(20) and w['w'].lower().startswith('paanch')),A(20)+1.6)
# s02 freeze, the breath before the drop, 'ab nahi aata', the price vacuum, the callback freeze
vacuum=[(5.4,6.2),(24.35,24.93),(77.8,78.2),(A(20)+.15,price-.025),(103.6,104.0)]
for a,b in vacuum:
 i,j=round(a*SR),round(b*SR)
 raw[i:j]*=0.05
 # A small cosine edge prevents clicks at the deliberate near-silence.
 n=min(round(.035*SR),(j-i)//4)
 if n>0:
  raw[max(0,i-n):i]*=np.linspace(1,.05,n)[:,None]
  raw[j:j+n]*=np.linspace(.05,1,n)[:,None]
tail=round(1.0*SR);raw[-tail:]*=np.linspace(1,0,tail)[:,None]
write(HERE/'score-arranged.wav',raw)

# Speech-band carve is independent of gain ducking. A genuine sidechain then
# responds to the voice envelope; duck.py sets the measured per-scene balance.
graph=(f'[0:a]highpass=f=55,equalizer=f=1100:t=q:w=1.2:g=-2,'
       f'equalizer=f=2800:t=q:w=1.4:g=-5[bed];'
       f'[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,'
       f'apad=whole_dur={D}[key];'
       '[bed][key]sidechaincompress=threshold=0.025:ratio=3:attack=8:release=180:makeup=1[out]')
subprocess.run(['ffmpeg','-v','error','-y','-i',str(HERE/'score-arranged.wav'),'-i',str(ROOT/'assets/audio/voice.mp3'),'-filter_complex',graph,'-map','[out]','-t',str(D),'-c:a','pcm_f32le',str(HERE/'score_raw.wav')],check=True)
(HERE/'arrangement.json').write_text(json.dumps({'duration':D,'sections':sections,'vacuum':vacuum,'processing':'55Hz HP; speech carve 1100Hz -2dB and 2800Hz -5dB; voice keyed sidechain 3:1, 8ms attack,180ms release'},indent=2),encoding='utf8')
print('Score arranged',D,'seconds;',len(S),'story sections;',len(T),'existing CC0 sources.')
