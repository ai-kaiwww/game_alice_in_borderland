import numpy as np, scipy.io.wavfile as w, scipy.signal as S
sr,x=w.read('music.wav'); x=x.astype(float).mean(1)/32768
hop=240; f,t,Z=S.stft(x,sr,nperseg=1024,noverlap=1024-hop); M=np.abs(Z); fps=sr/hop
b=M[(f>=30)&(f<150)].sum(0); L=np.log1p(300*b); d=np.maximum(0,L[2:]-L[:-2]); d=np.r_[0,d,0]
pk,_=S.find_peaks(d,height=d.max()*.22,distance=int(.09*fps)); T=pk/fps
print('kicks 9.5-24:',' '.join('%.2f'%v for v in T[(T>9.4)&(T<24)]))
print('46-60:',' '.join('%.2f'%v for v in T[(T>45)&(T<60)]))
print('77-95:',' '.join('%.2f'%v for v in T[(T>72)&(T<96)]))
on=np.load('on.npy'); q=100.
for a,bb in ((10,36),(46,60),(78,94)):
    s=on[int(a*q):int(bb*q)]; s=s-s.mean(); ac=np.correlate(s,s,'full')[len(s)-1:]; ac/=ac[0]; n=np.arange(len(ac),0,-1)/len(ac); ac=ac/n
    p,_=S.find_peaks(ac[:1300],height=.12,distance=8); p=p[np.argsort(-ac[p])][:14]; print(a,bb,' '.join('%.2f:%.2f'%(k/q,ac[k]) for k in p))
