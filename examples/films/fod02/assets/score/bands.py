import numpy as np,subprocess
from score import SC
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','m.wav','-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
B=[(30,90),(90,250),(250,800),(800,2500),(2500,6000),(6000,16000)]
for k,(a,b) in SC.items():
    s=x[int(a*48000):int(b*48000)]; S=np.abs(np.fft.rfft(s))**2; f=np.fft.rfftfreq(len(s),1/48000); T=S.sum(); print(k,' '.join('%5.1f'%(10*np.log10(S[(f>=l)&(f<h)].sum()/T+1e-9)) for l,h in B))
