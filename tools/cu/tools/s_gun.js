const g=app.game,V=(x,y,z)=>new g.lastSeen.constructor(x,y,z);let cur=null;const N=(v)=>v.clone().normalize();
const mk=(f,cam,look,fov,hr,at)=>{cur=f;return [cam,look,fov,hr,Math.round(at/.033)];};
const CY=[.5,2.8,5.6],VI=[2.6,1.5,7],OR=[6,2,.5];
// hai xe chạy, bắn qua lại
const duel=(night)=>{let A,B;return i=>{if(i===0){for(const v of [...g.vehicles])if(v.tst)v.remove();A=new (g.vehicles[0]?.constructor||window.__V)(g,'gt',0xf2f8ff,-4,.6,420,Math.PI);B=new A.constructor(g,'cop',0xffffff,4.5,.6,402,Math.PI);A.tst=B.tst=true;}
 const a=V(-4,1.1,418),b=V(4.5,1.4,404);if(i>3&&i%3===0){const d=N(b.clone().sub(a));const s=i%6?.6:-.6;const o=V(-4+s,1.05,417.4);g.fx.muzzle(o,d,CY,1.35);const e=b.clone().add(V((Math.random()-.5)*1.4,(Math.random()-.5)*.7,1.2));g.fx.bolt(o,e,CY,{w:.085,len:7,v:120,hit:()=>g.fx.impact(e,-d.x,.2,-d.z,CY,'metal',1)});}
 if(i>3&&i%4===1){const o=V(3.6,1.3,405.6),e=V(-8+Math.random()*6,.18,424+Math.random()*8),d=N(e.clone().sub(o));g.fx.muzzle(o,d,OR,1.2);g.fx.bolt(o,e,OR,{w:.09,len:7,v:120,hit:()=>g.fx.impact(e,0,1,0,OR,'wall',1.2)});}}};
return {views:{
 //@ d1
 d1:()=>mk(duel(),[-9,3,432],[1,1,410],55,9.6,.9),
 //@ d2
 d2:()=>mk(duel(),[-9,3,432],[1,1,410],55,21,.9),
 //@ d3
 d3:()=>mk(duel(),[9.5,1.6,396],[0,1.2,411],50,18.2,.9),
 //@ mz
 mz:()=>mk(i=>{if(i===14){const o=V(0,1.4,400);g.fx.muzzle(o,V(0,0,-1),CY,1,V(1,0,0));g.fx.muzzle(V(1.6,1.4,400),V(0,0,-1),VI,1,V(1,0,0));g.fx.muzzle(V(3.2,1.4,400),V(0,0,-1),OR,1,V(1,0,0));}},[-1.2,2,402.6],[1.6,1.3,399.6],50,9.6,.5),
 //@ im
 im:()=>mk(i=>{if(i===12){const k=['wall','metal','flesh','water'];k.forEach((t,j)=>g.fx.impact(V(-3+j*2.2,t==='wall'?.02:1,400),0,t==='wall'?1:0,t==='wall'?0:1,[CY,VI,OR,CY][j],t,1.2));}},[.4,2.4,405.5],[.4,.8,399.6],50,16,.53),
 //@ rk
 rk:()=>mk(i=>{if(i===3){g.rockets.length=0;const r=g.rocket(V(-14,6,440),N(V(.42,.05,-1)),g.player);r.lock=null;}},[-14,8.5,428],[-1,7,404],60,16,.72),
 //@ rn
 rn:()=>mk(i=>{if(i===3){g.rockets.length=0;const r=g.rocket(V(-12,4,436),N(V(.36,.12,-1)),g.player);r.lock=null;}},[-14,5.5,420],[4,8,385],60,21,.8),
},step(dt,n,i){cur?.(i);}};
