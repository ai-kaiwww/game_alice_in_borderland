import numpy as np, scipy.io.wavfile as w, scipy.signal as S
sr,x=w.read('music.wav'); x=x.astype(float).mean(1)/32768; print('dur',len(x)/sr)
hop=480; f,t,Z=S.stft(x,sr,nperseg=2048,noverlap=2048-hop); M=np.abs(Z); fps=sr/hop
def flux(lo,hi):
    b=M[(f>=lo)&(f<hi)]; L=np.log1p(200*b); d=np.maximum(0,np.diff(L,axis=1)).sum(0); return d/(d.std()+1e-9)
low=flux(30,130); mid=flux(200,2000); hi=flux(4000,12000); on=low+mid*.6+hi*.6; on-=S.medfilt(on,51)
on=np.maximum(on,0)
ac=np.correlate(on,on,'full')[len(on)-1:]
best=[]
for bpm in np.arange(70,170,.05):
    p=60/bpm*fps; s=sum(np.interp(p*k,np.arange(len(ac)),ac)/k**.5 for k in (1,2,4,8,16,32)); best.append((s,bpm))
best.sort(reverse=True); seen=[]
for s,b in best:
    if all(abs(b-q)>1.5 for q in seen): seen.append(b); print('bpm %.2f %.0f'%(b,s))
    if len(seen)>5: break
# năng lượng theo từng 0.5 giây
e=lambda lo,hi:[20*np.log10(np.sqrt((M[(f>=lo)&(f<hi)][:,int(a*fps):int((a+1)*fps)]**2).sum(0).mean())+1e-6) for a in range(0,int(len(x)/sr)-1)]
for a,(l,m,h) in enumerate(zip(e(30,130),e(200,2000),e(4000,12000))): print(a,'%.0f %.0f %.0f'%(l,m,h),end=' | ' if a%6!=5 else '\n')
np.save('on.npy',on)
