import puppeteer from 'puppeteer-core';import fs from 'fs';
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9333',defaultViewport:null});const c=await b.createBrowserContext(),p=await c.newPage();const s=await p.createCDPSession();
await p.setViewport({width:1536,height:864,deviceScaleFactor:1.25});await p.goto('http://127.0.0.1:5173/');await p.waitForFunction('window.app&&(app.last||app.dead)',{timeout:60000});
const sz=(d)=>{const B=Buffer.from(d,'base64');fs.writeFileSync('t.jpg',B);for(let i=2;i<B.length;){if(B[i+1]>=0xc0&&B[i+1]<=0xc2)return B.readUInt16BE(i+7)+'x'+B.readUInt16BE(i+5);i+=2+B.readUInt16BE(i+2)}};
console.log('dpr',await p.evaluate('devicePixelRatio+" canvas "+document.querySelector("canvas").width'));
for(const [n,o] of Object.entries({plain:{},surf:{fromSurface:true},clip1:{clip:{x:0,y:0,width:1536,height:864,scale:1}},clip125:{clip:{x:0,y:0,width:1536,height:864,scale:1.25}},speed:{optimizeForSpeed:true}})){const t=Date.now();const r=await s.send('Page.captureScreenshot',{format:'jpeg',quality:95,...o});console.log(n,sz(r.data),Date.now()-t+'ms')}
await s.send('Emulation.setDeviceMetricsOverride',{width:1536,height:864,deviceScaleFactor:1.25,mobile:false,screenWidth:1920,screenHeight:1080});console.log('ovr',sz((await s.send('Page.captureScreenshot',{format:'jpeg',quality:95})).data));
const j=(await p.screenshot({type:'jpeg',quality:95,encoding:'base64'}));console.log('pptr',sz(j));await c.close();b.disconnect();
