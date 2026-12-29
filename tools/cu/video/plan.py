# Bảng thời lượng: mỗi cảnh dài đúng số ô nhịp, làm tròn theo khung 60 hình/giây
import json
B=2.105; T0=10.18
P=[('s01',None,4.9),('s02',None,10.18-4.9)]
BARS='s03:2 s04:1 s05:1 s06:1 s08:1 s09:1 s10:1 s11:2 s12:2 s13:2 s14:1 s15:2 s16:3 s17:4 s18:2 s19:2 s20:2 s21:1 s22:1 s23:2 s24:2 s25:2 s26:2 s27:2 s28:2 v1:.5 v2:.5 v3:.5 v4:.5 v5:.5 v6:.5 v7:.5 v8:.5 s36:2 s37:1 s38:1 s39:1 s40:3 s41:2 s42:2 s45:3 s43:3 s44:2 s46:4 s47:2 s48:3 s49:3 s50:2'
t=0;L={};cur=[]
for a in P: cur.append((a[0],a[2]))
k=0
seq=[(n,float(b)) for n,b in (x.split(':') for x in BARS.split())]
print('so o nhip',sum(b for _,b in seq))
f0=0; ed=0
for n,s in cur: ed+=s; f=round(ed*60); L[n]=f-f0; f0=f
for n,b in seq: ed+=b*B; f=round(ed*60); L[n]=f-f0; f0=f
END=190.6-ed+ .9
L['s51']=round(END*60); print('het phan nhip',ed,'tong',sum(L.values())/60)
json.dump(L,open('len.json','w')); print(L)
