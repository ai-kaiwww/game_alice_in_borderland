// node map.mjs <out> [cảnh,csv] : chụp bản đồ nhỏ / lớn trong lúc chơi thật
import puppeteer from 'puppeteer-core';import fs from 'fs';const SH=t=>/VALIDATE/.test(t)?'SHADER '+t.split('\n').filter(l=>/^ERROR|Material Name|^>/.test(l)).map(l=>l.slice(0,260)).join(' | '):t.slice(0,500);
const [,,out,only]=process.argv;fs.mkdirSync(out,{recursive:true});const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:null});const er=new Set();
const S={
 street:`const v=g.myCar;P.enter(v);v.pos.set(3.6,.6,500);v.yaw=Math.PI;P.cy=Math.PI;g.markers.setUser(new V(-243,0,130));g.player.armor=70;P.hp=82;`,
 walk:`P.teleport(-11,.2,846,0);P.cy=2.6;P.armor=30;`,
 air:`const v=g.myCar;P.enter(v);v.pos.set(60,118,420);v.flying=true;v.yaw=Math.PI*.85;P.cy=v.yaw;g.markers.setUser(new V(480,0,-300));P.armor=100;`,
 chase:`const v=g.myCar;P.enter(v);v.pos.set(123.6,.6,300);v.yaw=Math.PI;P.cy=Math.PI;g.setWanted(4);g.missions.start&&0;P.hp=24;P.armor=0;for(let i=0;i<3;i++){}`,
 big:`P.teleport(-11,.2,846,0);g.markers.setUser(new V(-480,0,-240));`,
};
const names=only?only.split(','):Object.keys(S);
const one=async n=>{const c=await b.createBrowserContext(),p=await c.newPage();await p.setViewport({width:1280,height:720,deviceScaleFactor:2});p.on('pageerror',e=>er.add((e.stack||e.message).slice(0,900)));p.on('console',m=>{if(['error','warn'].includes(m.type()))er.add(SH(m.text()))});
try{await p.goto('http://127.0.0.1:5173/');await p.waitForFunction("window.app&&(app.last||app.dead)",{timeout:60000,polling:200});
const r=await p.evaluate(async(n,code)=>{const A=app,g=A.game,P=g.player,V=g.lastSeen.constructor;A.dead=true;A.setTier('high');A.new();g.god=true;g.fadeV=undefined;A.pipe.fx.fade=0;A.held=false;await new Function('g','P','V',code)(g,P,V);const N=n==='chase'?300:60;for(let i=0;i<N;i++){g.update(1/60,A.input);A.hud.frame(1/60);A.input.end();}A.pipe.fx.fade=0;if(n==='big'){A.toggleMap(true);for(let i=0;i<30;i++)A.hud.map.tick(1/30);}A.pipe.render();const m=A.hud.map;if(n==='big')m.tick(.01);else m.draw(.01);const t0=performance.now();for(let i=0;i<60;i++)n==='big'?m.tick(.01):m.draw(.01);return 'cpu '+((performance.now()-t0)/60).toFixed(2)+'ms tris '+m.r.info.render.triangles+' calls '+m.r.info.render.calls;},n,S[n]);
await new Promise(r=>setTimeout(r,120));await p.evaluate(n=>{const m=app.hud.map;n==='big'?m.tick(.001):m.draw(.001)},n);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:93,...(n==='big'||process.env.FULL?{}:{clip:{x:0,y:400,width:480,height:320}})});console.log(n,r);}catch(e){console.log('FAIL',n,e.message)}await c.close();};
await Promise.all(names.map(one));if(er.size)console.log('!!',[...er].join('\n!! '));b.disconnect();
