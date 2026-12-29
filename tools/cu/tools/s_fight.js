const g=app.game,V=(x,y,z)=>new g.lastSeen.constructor(x,y,z);const [ex,ez]=g.city.elevatorAt;let b,J,cfg;
const set=(o)=>{cfg=o;return [o.cam,o.look,o.fov||55,o.hr||16,Math.round(o.t/.033)];};
const init=()=>{g.god=true;const P=g.player;for(const v of [...g.vehicles])v.remove();J=new __V(g,'jet',0x2f9bff,ex+120,60,ez+60,-Math.PI/2);J.driver='player';P.vehicle=J;P.pos.copy(J.pos);P.dead=false;P.hp=100;b=new __foes.Boss(g,V(ex+70,64,ez+50));g.targets=[b];b.yaw=Math.PI/2;b.a=Math.PI;cfg.init?.();};
const C=(x,y,z)=>[ex+x,y,ez+z];
return {views:{
 //@ beam
 beam:()=>set({cam:C(142,66,82),look:C(84,62,54),t:2.35,hr:16,init(){b.bm=0;b.cd=9;b.rk=9}}),
 //@ beamn
 beamn:()=>set({cam:C(66,70,100),look:C(92,61,55),t:2.2,hr:21,init(){b.bm=0;b.cd=9;b.rk=9}}),
 //@ charge
 charge:()=>set({cam:C(96,64,68),look:C(76,64,53),fov:50,t:1.1,hr:18.2,init(){b.bm=0;b.cd=9;b.rk=9}}),
 //@ volley
 volley:()=>set({cam:C(140,65,78),look:C(84,62,54),t:.95,hr:16,init(){b.cd=0;b.vol=0;b.rk=9;b.bm=99}}),
 //@ salvo
 salvo:()=>set({cam:C(130,72,96),look:C(88,63,54),t:.95,hr:9.6,init(){b.rk=0;b.hp=900;b.ph=1;b.cd=9;b.bm=99}}),
 //@ hurt
 hurt:()=>set({cam:C(100,68,82),look:C(72,63,52),t:1.6,hr:16,init(){b.hp=600;b.cd=9;b.rk=9;b.bm=99}}),
 //@ die1
 die1:()=>set({cam:C(120,66,96),look:C(72,60,52),t:2.6,hr:18.2,init(){b.damage(5000,g.player)}}),
 //@ die2
 die2:()=>set({cam:C(150,60,130),look:C(72,46,52),t:4.15,hr:18.2,init(){b.damage(5000,g.player)}}),
 //@ jam
 jam:()=>set({cam:[-51,152,-44],look:[-60,150,-60],t:1,hr:21,init(){}}),
},step(dt,n,i){if(i===0){init();if(n==='jam'){b.remove();b=null;const p=g.city.pads.find(p=>p[1]>60&&p[1]<200&&Math.abs(p[0])<500&&Math.abs(p[2])<500);const t=new __foes.Target(g,p[0],p[1]+3.2,p[2],100);g.targets=[t];window.__T=t;g.cine=[V(p[0]+8,p[1]+6.5,p[2]+10),V(p[0],p[1]+3.4,p[2])];}}
 if(b){b.update(dt);} if(n==='jam'){__T.update(g.time);} g.player.pos.copy(J.pos);}};
