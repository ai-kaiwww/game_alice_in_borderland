import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {flatten,join,weld,simplify,prune,dedup,quantize,resample,meshopt,dequantize,transformMesh} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const OUT=process.env.OUT;if(!OUT)throw new Error('script cũ có ghi đè file: đặt OUT=<thư mục đích>/ rồi chạy lại');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const tris=d=>d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+p.getIndices().getCount()/3,0);
async function car(name,ratio,err,strip){
 const d=await io.read('../dl/CarConcept.glb');const r=d.getRoot();
 const kill=/Wheel(Front|Rear)|Wipers|License|Emblem|Pedal|HoodInterior|HoodUnder|Axles|Engine$|BrakePad|BrakeDisc/;
 for(const n of r.listNodes())if(kill.test(n.getName())||(strip&&/Interior/.test(n.getName())&&!/Seats/.test(n.getName()))){ if(!/InteriorRearHatch|InteriorSteeringCylinder/.test(n.getName())||strip) n.setMesh(null);
   if(/^Wheel(Front|Rear)[LR]$/.test(n.getName()))for(const c of n.listChildren())c.setMesh(null); }
 const map={};
 for(const m of r.listMaterials()){for(const f of ['BaseColor','Normal','MetallicRoughness','Occlusion','Emissive'])m['set'+f+'Texture'](null);for(const e of m.listExtensions())m.setExtension(e.extensionName,null);
  let n=m.getName();n=/Paint 1/.test(n)?'Paint1':/Paint 2/.test(n)?'Paint2':/Glass/.test(n)?'Glass':/Headlight/.test(n)?'Head':/Brakelight/.test(n)?'Brake':/Signal/.test(n)?'Signal':/Interior (1|2)/.test(n)?'Int1':/Interior 3/.test(n)?'Int2':/Dashboard/.test(n)?'Dash':/Mirror|Hardware/.test(n)?'Chrome':'Dark';m.setName(n);map[n]??=m;}
 let dark=map.Dark;for(const me of r.listMeshes())for(const p of me.listPrimitives()){const m=p.getMaterial();p.setMaterial(m?map[m.getName()]:dark);for(const s of p.listSemantics())if(!/POSITION|NORMAL/.test(s))p.setAttribute(s,null);}
 for(const e of r.listExtensionsUsed())e.dispose();
 for(const s of r.listMaterials()){s.setBaseColorFactor([1,1,1,1]);s.setEmissiveFactor([0,0,0]);s.setAlphaMode('OPAQUE')}
 await d.transform(prune(),flatten(),join({keepNamed:false}),weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:err}),prune(),dedup());
 console.log(name,tris(d),r.listMaterials().map(m=>m.getName()).join(),r.listNodes().length);
 await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(OUT+name+'.glb',d);
}
async function ch(name,src,ratio,err,anims,rename={}){
 const d=await io.read('../dl/'+src+'.glb');const r=d.getRoot();
 for(const a of r.listAnimations()){if(!anims.includes(a.getName()))a.dispose();else{for(const c of a.listChannels()){const p=c.getTargetPath(),n=c.getTargetNode()?.getName()||'';if(p=='scale'||(p=='translation'&&!/Hips/.test(n))){const s=c.getSampler();c.dispose();s.dispose()}}}}
 for(const me of r.listMeshes())for(const p of me.listPrimitives())for(const s of p.listSemantics())if(/TEXCOORD_[1-9]/.test(s)||(src=='Xbot'&&/TEXCOORD/.test(s)))p.setAttribute(s,null);
 for(const m of r.listMaterials())for(const e of m.listExtensions())m.setExtension(e.extensionName,null);
 await d.transform(prune(),resample(),weld(),simplify({simplifier:MeshoptSimplifier,ratio,error:err}),prune(),dedup());
 console.log(name,tris(d),r.listAnimations().map(a=>a.getName()).join());
 await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(OUT+name+'.glb',d);
}
await Promise.all([car('car_hi',.45,.0006,false),car('car_lo',.03,.02,true),
 ch('linh','Michelle',.8,.0005,['SambaDance']),ch('linh_lod','Michelle',.22,.01,[]),
 ch('xbot','Xbot',.25,.004,['agree','headShake','idle','run','walk','sad_pose','sneak_pose']),
 ch('soldier','Soldier',.7,.004,['Idle','Run','Walk'])]);
