// node g.mjs new|keep outPrefix 'json steps'  — steps: {ev:"js"} | {w:ms} | {shot:"name"} | {key:"KeyW",ms} 
import puppeteer from 'puppeteer-core';import fs from 'fs';
const [,,mode,out,file]=process.argv;const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:null});
let p=(await b.pages()).find(x=>x.url().includes('5173/')&&!x.url().includes('preview'));const T0=Date.now();
if(mode==='new'||!p){if(p)await p.close();p=await b.newPage();}
await p.setViewport({width:+process.env.W||1600,height:+process.env.H||900,deviceScaleFactor:+process.env.D||1,isMobile:!!process.env.M,hasTouch:!!process.env.M});await p.bringToFront();
const seen=new Map();const L=(t)=>{t=t.slice(0,900);if(t.includes('[vite]'))return;const n=(seen.get(t)||0)+1;seen.set(t,n);if(n<3)console.log(t)};
p.on('console',m=>L(m.type()+': '+m.text()));p.on('pageerror',e=>L('PAGEERR '+(e.stack||e.message)));
if(mode==='new'){await p.goto('http://127.0.0.1:5173/');await p.waitForFunction("window.app&&(app.last||app.dead)",{timeout:90000});console.log('boot',Date.now()-T0,'ms');}
const S=(0,eval)('('+fs.readFileSync(file,'utf8')+')');
for(const s of S){if(s.ev){const r=await p.evaluate(s.ev);if(r!==undefined&&r!==null)console.log('=>',typeof r==='string'?r:JSON.stringify(r));}if(s.key){await p.keyboard.down(s.key);await new Promise(r=>setTimeout(r,s.ms||60));await p.keyboard.up(s.key);}if(s.down)await p.keyboard.down(s.down);if(s.up)await p.keyboard.up(s.up);if(s.click)await p.mouse.click(...s.click);if(s.sel)await p.click(s.sel);if(s.w)await new Promise(r=>setTimeout(r,s.w));if(s.shot)await p.screenshot({path:out+s.shot+'.png'});}
b.disconnect();
