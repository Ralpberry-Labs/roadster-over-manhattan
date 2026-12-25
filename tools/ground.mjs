// gravity and ground driving. node tools/ground.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});setTimeout(()=>{console.log('TIME UP');process.exit(2)},150000).unref();const p=await b.newPage();await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),st=()=>p.evaluate(()=>({v:+game.car.v.toFixed(1),y:+game.car.y.toFixed(2),on:game.land.on,g:game.st.ground,auto:game.st.auto,x:+game.car.x.toFixed(0),z:+game.car.z.toFixed(0),hard:game.stats&&game.stats.hard}));
const put=(x,y,z)=>p.evaluate((x,y,z)=>{game.st.mute=1;game.autopilot(false);const c=game.car;c.x=x;c.y=y;c.z=z;c.v=0;c.u=0;c.yaw=Math.PI;game.st.hop=0;game.st.cruise=0;game.st.ground=false;game.land.on=0;game.ahead(.2)},x,y,z);
// 1 gravity high up: nothing pressed for 8 s
await put(584,150,1500);await wait(400);let a=await st();await wait(8000);let c=await st();console.log('gravity 150 m, 8 s idle:',a.y,'->',c.y,'landed',c.on===3);
// 2 gravity low: from 6 m, does it settle on the ground by itself?
await put(901,6,3830);await wait(400);a=await st();let t0=Date.now(),done=false;while(Date.now()-t0<25000){await wait(1000);c=await st();if(c.on===3){done=true;break}}console.log('gravity 6 m: settled',done,'after',((Date.now()-t0)/1000).toFixed(0),'s, height',c.y);
// 3 drive on the ground: W for 12 s, then look at the height along the way and whether it moved
if(!done){console.log('no ground run: did not settle');}else{const ys=[];a=await st();await p.keyboard.down('KeyW');for(let i=0;i<12;i++){await wait(1000);c=await st();ys.push(c.y)}await p.keyboard.up('KeyW');const d=Math.hypot(c.x-a.x,c.z-a.z);console.log('ground drive 12 s: moved',d.toFixed(0),'m, speed',c.v,'ground mode',c.g,'heights',ys.join(' '),'hard contacts',c.hard);
 // 4 let go: stops and settles again
 t0=Date.now();done=false;while(Date.now()-t0<20000){await wait(1000);c=await st();if(c.on===3){done=true;break}}console.log('let go: settled again',done,'height',c.y,'speed',c.v);
 // 5 Space lifts off out of ground mode
 await p.keyboard.down('Space');await wait(2500);c=await st();await p.keyboard.up('Space');console.log('Space from the ground: height',c.y,'ground mode',c.g)}
await b.close();process.exit(0);
