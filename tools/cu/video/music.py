import numpy as np
from scipy.io import wavfile
sr,x=wavfile.read('music.wav'); x=x.astype(np.float32)/(32768 if x.dtype==np.int16 else 1)
B=2.105; J=[(90.17,81.75),(90.17,22.81),(90.17,81.75),(90.17,81.75)]
m=x.mean(1); S=lambda t:int(round(t*sr))
def fine(a,b):
    w=S(.6); A=m[S(a)-w:S(a)+w]; best=(-9,0)
    for l in range(-S(.03),S(.03),4):
        C=m[S(b)-w+l:S(b)+w+l]; n=min(len(A),len(C)); c=float(np.dot(A[:n],C[:n])/(np.linalg.norm(A[:n])*np.linalg.norm(C[:n])+1e-9)); best=max(best,(c,l))
    return best
segs=[]; st=0
for a,b in J:
    c,l=fine(a,b); print(a,'->',b,'corr %.3f lech %.1fms'%(c,l/sr*1000)); segs.append((st,S(a))); st=S(b)+l
segs.append((st,len(x)))
f=S(.012); out=np.zeros((0,2),np.float32)
for i,(a,b) in enumerate(segs):
    p=x[max(0,a-f):b].copy() if i else x[a:b].copy()
    if i:
        k=np.linspace(0,np.pi/2,f)[:,None]; out[-f:]=out[-f:]*np.cos(k)+p[:f]*np.sin(k); p=p[f:]
    out=np.concatenate([out,p]); print('%.3f'%(len(out)/sr))
wavfile.write('edit.wav',sr,(np.clip(out,-1,1)*32767).astype(np.int16)); print('dai',len(out)/sr)
