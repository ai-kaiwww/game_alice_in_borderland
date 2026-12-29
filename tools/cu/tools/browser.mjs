import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',userDataDir:process.argv[2],
 args:['--remote-debugging-port=9333','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--window-size=1600,900','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'],defaultViewport:{width:1600,height:900}});
console.log('up'); await new Promise(()=>{});
