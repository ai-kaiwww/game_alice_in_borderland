import numpy as np, scipy.io.wavfile as w, scipy.signal as S
sr,x=w.read('music.wav'); m=x.astype(float).mean(1)/32768
B=0.52625; t0=10.18-B*19  # phách 0
hop=480; f,t,Z=S.stft(m,sr,nperseg=2048,noverlap=2048-hop); M=np.abs(Z)
ed=np.geomspace(40,14000,33); F=np.log1p(100*np.array([M[(f>=a)&(f<b)].mean(0) if ((f>=a)&(f<b)).any() else M[0]*0 for a,b in zip(ed[:-1],ed[1:])])); fps=sr/hop
def seg(a,n): i=int(a*fps); return F[:,i:i+int(n*fps)].ravel()
def sim(a,b,n): u,v=seg(a,n),seg(b,n); L=min(len(u),len(v)); u=u[:L]-u[:L].mean(); v=v[:L]-v[:L].mean(); return float(u@v/np.sqrt((u@u)*(v@v)+1e-9))
bar=4*B; T=[10.18+k*bar for k in range(-4,41)]
R=[]
for i,a in enumerate(T):
    for j,b in enumerate(T):
        if a-b<bar*3 or a<70 or b-2*bar<0 or a+bar>95 : continue
        R.append(((sim(a-2*bar,b-2*bar,2*bar)+sim(a,b,bar))/2,a,b))
R.sort(reverse=True)
for s,a,b in R[:14]: print('%.3f nhay tu %.2f ve %.2f'%(s,a,b))
for a,b in ((94.38,10.18),(94.38,77.54),(92.28,10.18),(94.38,45.97),(90.17,10.18)): print(a,b,'%.3f'%((sim(a-2*bar,b-2*bar,2*bar) if b>2*bar else 0)))
