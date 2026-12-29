# So từng chỗ cắt: khung 30 h/g có phải là trộn của hai cảnh không. cuts.py <len.json> <goc60.mp4> <ban30.mp4>
import json,subprocess,sys
import numpy as np
L=json.load(open(sys.argv[1])); w,h=54,96; q=0; cuts=[]
for k,n in L.items():
    q+=n; cuts.append((k,q))
cuts=cuts[:-1]
def rd(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(b,np.uint8).reshape(-1,h,w,3).astype(np.float32)
from concurrent.futures import ThreadPoolExecutor as T
with T(2) as t: a,b=t.map(rd,sys.argv[2:4])
bad=[]
for k,c in cuts:
    A,B=a[c-1],a[c]; d=np.abs(A-B).mean()
    if d<3: continue
    for j in range(max(0,c//2-2),min(len(b),c//2+3)):
        s=((b[j]-A)*(B-A)).sum()/((B-A)**2).sum()
        if .2<s<.8 and np.abs(b[j]-(A+(B-A)*s)).mean()<.35*d: bad.append((k,c,j,round(float(s),2)))
print(len(a),len(b),'chỗ cắt',len(cuts),'bị trộn',len(bad),bad)
