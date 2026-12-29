import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:{width:1600,height:900}});const p=await b.newPage();const seen=new Set();p.on('console',m=>{const t=m.text().slice(0,1400);if(!seen.has(t)&&!t.includes('vite')){seen.add(t);console.log(t)}});p.on('pageerror',e=>console.log('ERR',e.stack));
await p.goto('http://127.0.0.1:5173/preview.html');await p.waitForFunction("window.rigs",{timeout:40000});await p.evaluate(()=>window.rigs());
await p.evaluate(()=>window.view(16.5,[0,1.7,741.5],[1.2,1.0,733]));await p.screenshot({path:'../r0.png'});await p.evaluate(()=>window.view(21,[-6.5,1.9,729.2],[-3.5,1.1,733]));await p.screenshot({path:'../r1.png'});await p.close();b.disconnect();
