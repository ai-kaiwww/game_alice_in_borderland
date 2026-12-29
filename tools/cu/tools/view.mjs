import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:{width:1600,height:900}});const p=await b.newPage();
p.on('console',m=>console.log(m.text().slice(0,1500)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(process.argv[2]);await p.waitForFunction("document.title=='done'",{timeout:30000});
console.log(await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
await p.screenshot({path:process.argv[3]});await p.close();b.disconnect();
