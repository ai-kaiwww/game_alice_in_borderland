const g=app.game;const [ex,ez]=g.city.elevatorAt;const P=new g.lastSeen.constructor(-420,150,1150);
return {views:{
 //@ bfront
 bfront:()=>[[-438,154,1178],[-420,151,1152],48,9.6],
 //@ bside
 bside:()=>[[-456,157,1150],[-420,150,1148],46,9.6],
 //@ bhead
 bhead:()=>[[-428,153.5,1170],[-420,151.4,1160],46,16],
 //@ brear
 brear:()=>[[-399,162,1120],[-420,150,1146],50,20.5],
},step(dt,n,i){const m=window.__boss;m.position.copy(P);m.rotation.set(0,0,0);m.userData.pose(3.2,n==='bhead'?.9:.5,.2);}};
