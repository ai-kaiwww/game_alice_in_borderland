const g=app.game,M=()=>g.decor.marks,c=g.city,[px,py,pz]=c.portAt;const I=[[-420,130,1290,58,.5],[180,190,1480,74,.9]];const at=(k,x,z)=>{const [X,,Z,R,a]=I[k],s=R/60,C=Math.cos(a),S=Math.sin(a);return [X+(x*C+z*S)*s,Z+(-x*S+z*C)*s];};const p=(k,a,r,y)=>{const [x,z]=at(k,Math.cos(a)*r,Math.sin(a)*r);return [x,I[k][1]+y,z];};
let lt=null;const L=(t,cam,look,fov,h)=>{const v=[cam,look,fov,h,12];v.lt=t;return v;};
return {views:{
 //@ whn
 whn:()=>[[62,14,1066],[0,34,1140],62,21],
 //@ whb
 whb:()=>[[-16,5,1100],[0,18,1140],72,17.6],
 //@ sta
 sta:()=>[[-17,8.6,1155],[0,8.4,1140],60,9.6],
 //@ pier
 pier:()=>[[3,4,900],[0,8,1040],55,17.2],
 //@ cab
 cab:()=>[[34,34,1150],[37.5,34,1140],50,9.6],
 //@ kin
 kin:()=>[[-20.5,3.2,1127.5],[-26,3.4,1122],70,20.5],
 //@ hut2
 hut2:()=>{const h=c.huts[1];return [[h[0]+9,3.2,h[2]+12],[h[0],3.4,h[2]],50,9.6];},
 //@ dome
 dome:()=>[p(0,.62,33,4),p(0,.62,0,8),62,9.6],
 //@ domei
 domei:()=>[p(0,.35,9,2.4),p(0,3.5,6,6),75,20.6],
 //@ tow
 tow:()=>[p(1,1.2,40,4),p(1,1.2,0,18),65,17],
 //@ vil
 vil:()=>[p(1,3.95,40,3.6),p(1,3.72,41,3.4),65,20.4],
 //@ rim
 rim:()=>{const a=p(0,.1,92,6);return [a,p(0,.25,52,-9),52,9.6];},
 //@ fall
 fall:()=>[[-392,3,1205],[-405,60,1262],62,9.6],
 //@ base
 base:()=>[[px-24,5,pz+30],[px,24,pz],66,20.8],
 //@ l1
 l1:()=>L(-1.5,[px+61,3,pz+150],[px,40,pz],62,17.4),
 //@ l2
 l2:()=>L(4.2,[px+62,5,pz+210],[px,70,pz],66,17.4),
 //@ l3
 l3:()=>L(9,[px+200,60,pz+320],[px,190,pz],66,20.6),
 //@ l4
 l4:()=>L(75.6,[px+61,4,pz+165],[px,60,pz],62,9.6),
 //@ l5
 l5:()=>L(2.6,[px+140,150,pz+230],[px,50,pz],50,9.6),
 //@ sh0
 sh0:()=>{const v=[[52,16,1062],[0,46,1140],60,21,6];v.ut=6;return v;},
 //@ sh1
 sh1:()=>{const v=[[52,16,1062],[0,46,1140],60,21,6];v.ut=19;return v;},
 //@ sh2
 sh2:()=>{const v=[[52,16,1062],[0,46,1140],60,21,6];v.ut=33;return v;},
 //@ sh3
 sh3:()=>{const v=[[230,40,960],[0,40,1140],50,20.4,6];v.ut=6;return v;},
 //@ rktn
 rktn:()=>[[px+61,4,pz+150],[px,52,pz],62,21],
 //@ cry
 cry:()=>[p(0,.4,95,-44),p(0,.4,20,-36),50,9.6],
 //@ sand
 sand:()=>[[-260,3.2,935],[-230,1.4,905],55,9.6],
 //@ sandw
 sandw:()=>[[-560,5,935],[-540,4,912],50,9.6],
 //@ rim2
 rim2:()=>[p(0,3.6,100,2),p(0,3.6,52,-7),50,17],
},step(dt,n,i){if(i===0){const v=this.views[n]();if(v.ut!=null){const u=M().steam.material.uniforms.uTime;u.value=v.ut;g.time=v.ut;}if(v.lt!=null){const m=M();m.lt=v.lt-.033*12;m.after=undefined;}}}};
