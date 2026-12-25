// The kept copy: a first visit, then a second one on a throttled network, which should need almost nothing from the network. node tools/sw.mjs
import{chrome}from'./chrome.mjs';const b=await chrome({headless:'new',protocolTimeout:120000});setTimeout(()=>{console.log('TIME');b.process().kill('SIGKILL');process.exit(2)},120000);const p=await b.newPage(),c=await p.createCDPSession();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
await p.setUserAgent('Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/161.0.0.0 Mobile Safari/537.36');await p.setViewport({width:844,height:390,deviceScaleFactor:3,isMobile:true,hasTouch:true});
const URL_=process.env.URL||'http://127.0.0.1:8123/site/';await p.goto(URL_);await p.waitForFunction('window.whole||window.failed',{timeout:60000,polling:50});
const first=await p.evaluate(()=>[Math.round(performance.now()),performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0)]);
// wait for the worker and its cache
const kept=await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration();if(!r||!r.active)return 0;const c=await caches.open('roadster');const k=await c.keys();return k.length>=6?k.length:0},{timeout:40000,polling:500}).then(h=>h.jsonValue()).catch(()=>0);
console.log('first visit: whole at',first[0],'ms, from the network',(first[1]/1e6).toFixed(1),'MB; kept files',kept);
// second visit on a slow, far-away network
await c.send('Network.enable');await c.send('Network.emulateNetworkConditions',{offline:false,latency:400,downloadThroughput:1.5e6/8,uploadThroughput:1e6/8});
await p.goto(URL_);await p.waitForFunction('window.ready||window.failed',{timeout:60000,polling:50});const second=await p.evaluate(()=>[Math.round(performance.now()),performance.getEntriesByType('resource').reduce((s,e)=>s+e.transferSize,0),performance.getEntriesByType('resource').filter(e=>e.transferSize>0).map(e=>e.name.split('/').pop()+' '+Math.round(e.transferSize/1e3)+'k'),window.failed]);
console.log('second visit (1.5 Mbit, 400 ms): ready at',second[0],'ms, from the network',(second[1]/1e6).toFixed(2),'MB',JSON.stringify(second[2]),second[3]||'','| errors',errs.length,errs.slice(0,3).join(' / '));b.process().kill('SIGKILL');process.exit(0);
