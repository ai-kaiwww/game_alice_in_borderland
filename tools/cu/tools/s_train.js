const g=app.game,D=g.decor;const T=()=>D.trains[0][0];
const at=(dx,dy,dz)=>{const o=T(),y=o.rotation.y,p=o.position;return [p.x+Math.cos(y)*dx+Math.sin(y)*dz,p.y+dy,p.z-Math.sin(y)*dx+Math.cos(y)*dz]};
return {views:{
 //@ tfront
 tfront:()=>[at(-9,3.2,16),at(0,1.6,2),46,9.6,1],
 //@ tside
 tside:()=>[at(-13,2.6,-2),at(0,1.8,-9),46,9.6,1],
 //@ thead
 thead:()=>[at(5,2.4,13),at(0,1.4,5),44,16,1],
 //@ tnight
 tnight:()=>[at(-9,3.6,15),at(0,1.6,2),46,21,1],
}};
