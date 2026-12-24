// Graphics time used by one process, in milliseconds, as macOS counts it: other programs drawing at the same moment do not disturb it.
import{execFile}from'child_process';
export const gpuTime=pids=>new Promise(r=>execFile('/usr/sbin/ioreg',['-r','-c','AGXDeviceUserClient','-l','-w0'],{maxBuffer:1<<26},(e,o='')=>{let t=0;for(const b of o.split(/\+-o AGXDeviceUserClient/)){const p=b.match(/"IOUserClientCreator" = "pid (\d+),/);if(!p||!pids.includes(+p[1]))continue;for(const m of b.matchAll(/"accumulatedGPUTime"=(\d+)/g))t+=+m[1]/1e6}r(t)}));
export const kids=pid=>new Promise(r=>execFile('/bin/ps',['-Ao','pid,ppid'],(e,o='')=>{const l=o.trim().split('\n').slice(1).map(q=>q.trim().split(/\s+/).map(Number)),s=[pid];for(let k=0;k<s.length;k++)for(const[a,b]of l)if(b===s[k])s.push(a);r(s)}));
