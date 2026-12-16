import numpy as np
from synth import SR
from scipy.signal import stft
from PIL import Image,ImageDraw
m=np.load('music.npy').astype(float); N=int(168.27*SR); m=m[:,:N]
st={k:np.load('stem_%s.npy'%k)[:,:N].mean(0) for k in('keys','pad','lead','low','perc')}
print('stem rms dB',{k:round(20*np.log10(np.sqrt(np.mean(v**2))),1) for k,v in st.items()})
x=m.mean(0)-st['perc']*0
f,t,Z=stft(x,SR,nperseg=16384,noverlap=12288); A=np.abs(Z)**2; NM='D Eb E F F# G Ab A Bb B C C#'.split()
ok=(f>110)&(f<2500); pc=np.round(12*np.log2(f[ok]/73.416)).astype(int)%12
for a,b in((0,3.3),(3.9,6.1),(6.1,9.3),(9.4,17.5),(17.6,25.8),(25.8,29.3),(29.3,32.4),(32.4,35.9),(35.9,43.7),(43.8,45.7),(45.8,51.7),(51.8,55.2),(55.3,59.6),(61.1,65.6),(67.7,72.1),(72.7,76.2),(76.2,77.4),(80.7,85.8),(85.8,89.3),(89.4,93.5),(93.6,100.9),(100.9,104.8),(105,109.2),(109.2,114.2),(114.2,116.4),(116.5,122.5),(122.6,129.7),(129.7,135.5),(135.5,140.1),(140.2,142.9),(142.9,152.7),(152.7,156.2),(156.4,159.6),(159.6,163.3),(163.5,168.2)):
    s=(t>=a)&(t<b); e=np.array([A[ok][pc==k][:,s].sum() for k in range(12)]); e/=e.sum(); o=np.argsort(-e); print('%6.1f'%a,' '.join('%s%d'%(NM[k],100*e[k]) for k in o[:8]))

h=SR//20; r=lambda v:20*np.log10(np.sqrt((v[:len(v)//h*h].reshape(-1,h)**2).mean(1))+1e-5)
W=1680; im=Image.new('RGB',(W,760),'white'); d=ImageDraw.Draw(im); X=lambda i:i/20/168.27*W; C=dict(keys='#1a7',pad='#36c',lead='#d33',low='#850',perc='#999')
y=r(m.mean(0)); d.line([(X(i),10-v*4.5) for i,v in enumerate(y)],fill='black')
for n,v in st.items(): d.line([(X(i),300-max(-60,q)*4.5) for i,q in enumerate(r(v))],fill=C[n]); d.text((10+60*list(st).index(n),285),n,fill=C[n])
for q in range(0,168,10): d.line([(q/168.27*W,0),(q/168.27*W,760)],fill='#ddd'); d.text((q/168.27*W+2,0),str(q),fill='black')
im.save('chk.png')
