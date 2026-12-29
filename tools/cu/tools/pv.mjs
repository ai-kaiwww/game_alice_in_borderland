import puppeteer from 'puppeteer-core';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:{width:1600,height:900}});const p=await b.newPage();
p.on('console',m=>console.log(m.text().slice(0,1800)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:5173/preview.html');await p.waitForFunction("document.title=='done'",{timeout:40000});
const V=JSON.parse(process.argv[2]);let i=0;for(const v of V){const info=await p.evaluate((v)=>window.view(...v),v);const ms=await p.evaluate(()=>window.bench());console.log(i,JSON.stringify(info),ms.toFixed(1)+'ms');await p.screenshot({path:process.argv[3]+(i++)+'.png'});}
await p.close();b.disconnect();
