# Trộn: nhạc đã cắt + tiếng gốc của game từng cảnh, đặt đúng khung hình; nhạc hơi nhường khi tiếng game mạnh
import json,numpy as np,os
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
sr=48000; L=json.load(open('len.json')); N=sum(L.values()); T=int(round(N/60*sr)); fx=np.zeros((T+sr,2),np.float32)
# mức tiếng game (dB) cộng thêm theo loại cảnh
G={'s01':4,'s02':3,'s51':2}
pos=0; rep=[]
for i,(k,n) in enumerate(L.items()):
    a=int(round(pos/60*sr)); pos+=n; b=int(round(pos/60*sr)); p='shots/%s.wav'%k
    if not os.path.exists(p): rep.append((k,'THIEU')); continue
    x=wavfile.read(p)[1].astype(np.float32)/32768; tail=min(len(x),b-a+int(.25*sr)); x=x[:tail].copy(); m=b-a
    r=float(np.sqrt((x[:m]**2).mean())+1e-9); db=20*np.log10(r); g=np.clip(-19.8-db,-5,13)+G.get(k,0); x*=10**(g/20)
    f=int(.006*sr); x[:f]*=np.linspace(0,1,f)[:,None]; q=tail-m
    if q>0: x[m:]*=(np.linspace(1,0,q)**2)[:,None]
    fx[a:a+tail]+=x; rep.append((k,round(db,1),round(float(g),1)))
print(rep)
mu=wavfile.read('edit.wav')[1].astype(np.float32)/32768; mu=mu[int(.370*sr):].copy(); q0=int(.25*sr); mu[:q0]*=np.linspace(0,1,q0)[:,None]; m=np.zeros_like(fx); n=min(len(mu),len(fx)); m[:n]=mu[:n]*10**(-5.0/20)
e=np.abs(fx).max(1); env=gaussian_filter1d(maximum_filter1d(e[::48],25),18); duck=1-.34*np.clip((env-.10)/.35,0,1); duck=np.interp(np.arange(len(fx)),np.arange(len(duck))*48,duck)[:,None]
y=(m*duck+fx*.95)[:T]; fo=int(1.0*sr); y[-fo:]*=np.linspace(1,0,fo)[:,None]
# chặn đỉnh nhìn trước 4 ms
pk=maximum_filter1d(np.abs(y).max(1),385); g=np.minimum(1,.84/np.maximum(pk,1e-6)); g=gaussian_filter1d(g,96); y*=g[:,None]; print('dinh',np.abs(y).max(),'giam toi da dB',20*np.log10(g.min()))
wavfile.write('mix.wav',sr,(np.clip(y,-1,1)*32767).astype(np.int16)); print('dai',len(y)/sr,'khung',N)
