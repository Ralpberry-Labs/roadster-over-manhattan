// opens the finished page in a hidden Chrome and prints how it starts: node tools/boot.mjs ['?q=0']
import{chrome}from'./chrome.mjs';import path from'path';const root=path.resolve(import.meta.dirname,'..');
const b=await chrome({headless:'new'});const p=await b.newPage();const t0=Date.now(),T=()=>((Date.now()-t0)/1000).toFixed(1);
p.on('console',m=>console.log(T(),m.type(),m.text().slice(0,400)));p.on('pageerror',e=>console.log(T(),'PAGEERR',(e.stack||e.message).slice(0,500)));await p.setViewport({width:1280,height:760});
await p.goto('file://'+root+'/dist/index.html'+(process.argv[2]||''));
for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,2500));const s=await Promise.race([p.evaluate(()=>[document.getElementById('lt').textContent,document.body.className,!!window.ready,String(window.failed||''),navigator.userAgent.slice(-60)]),new Promise(r=>setTimeout(()=>r('page busy'),2000))]);console.log(T(),JSON.stringify(s));if(s[2]===true||s[3])break}
b.process().kill('SIGKILL');process.exit(0)
