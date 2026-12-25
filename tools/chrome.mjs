// Starts the hidden Chrome every tool here uses, with a cut-off: if the Mac runs low on memory, or this Chrome takes too much, it is killed at once.
import puppeteer from'puppeteer-core';import fs from'fs';import{execFile,execFileSync}from'child_process';
const sh=(c,a)=>new Promise(r=>execFile(c,a,{timeout:4000},(e,o)=>r(e?'':String(o))));
export const LIMIT={free:26,gb:7.5};
// One 3D test at a time on this Mac, whoever starts it: a second one waits for the first to finish.
const LOCK=(process.env.TMPDIR||'/tmp').replace(/\/$/,'')+'/roadster-3d.lock';
async function turn(){for(let i=0;;i++){try{fs.writeFileSync(LOCK,String(process.pid),{flag:'wx'});break}catch{let q=0;try{q=+fs.readFileSync(LOCK,'utf8')}catch{}let alive=false;try{if(q)process.kill(q,0),alive=true}catch{}if(!alive){try{fs.unlinkSync(LOCK)}catch{}continue}if(!i)console.log('waiting for the other 3D test to finish');if(i>600)throw new Error('another 3D test has been running for 5 minutes');await new Promise(r=>setTimeout(r,500))}}
 process.on('exit',()=>{try{if(+fs.readFileSync(LOCK,'utf8')===process.pid)fs.unlinkSync(LOCK)}catch{}});for(const k of['SIGINT','SIGTERM'])process.on(k,()=>process.exit(1))}
let had=false;
export async function chrome(o={}){if(!had){had=true;await turn()}const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',...o,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--no-first-run',...(o.args||[])]});
  const pid=b.process().pid;let gpu=0,busy=false,peak=0,low=100;b.stats=()=>({peakGB:+peak.toFixed(2),lowestFree:low});
  const stop=w=>{console.log('STOPPED TO PROTECT THE MAC:',w);b.process()?.kill('SIGKILL');process.exit(3)};let n=0,short=0;
  const t=setInterval(async()=>{if(busy)return;busy=true;try{const f=+((await sh('/usr/bin/memory_pressure',['-Q'])).match(/percentage: (\d+)/)||[])[1];if(f){low=Math.min(low,f);if(process.env.VERBOSE&&n%4===0)console.log('  free',f+'%','graphics',peak.toFixed(2),'GB');/* a blink is no shortage: it has to last for more than a second, unless it is a deep one */short=f<LIMIT.free?short+1:0;if(short>=3||f<20)stop('only '+f+'% memory free')}
    if(!gpu){const l=(await sh('/bin/ps',['-axo','pid,ppid,command'])).split('\n').map(l=>l.trim().match(/^(\d+)\s+(\d+)\s+(.*)/)).find(m=>m&&+m[2]===pid&&/type=gpu-process/.test(m[3]));gpu=l?+l[1]:0}
    if(gpu&&n++%4===0){const m=(await sh('/usr/bin/footprint',[String(gpu)])).match(/Footprint: ([\d.]+) (\w+)/);if(m){const g=+m[1]/(m[2]==='GB'?1:m[2]==='MB'?1024:1048576);peak=Math.max(peak,g);if(g>LIMIT.gb)stop('graphics use reached '+g.toFixed(1)+' GB')}}}finally{busy=false}},450);t.unref();return b}
