import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const d=await io.read('../dl/CarConcept.glb');
for(const n of d.getRoot().listNodes()){const m=n.getMesh();let t=0;if(m)for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;
console.log([n.getName(),m?m.listPrimitives().map(p=>p.getMaterial()?.getName()).join('|'):'-',t,n.getTranslation().map(v=>v.toFixed(2)).join(','),n.getParentNode()?.getName()||''].join(' ; '))}
for(const t of d.getRoot().listTextures())console.log(t.getName()||t.getURI(),t.getSize(),t.getImage().length);
