// hold the down key at crowded places with the game running: does the car reach the ground, and how long does it take? node tools/road.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});setTimeout(()=>{console.log('TIME UP');process.exit(2)},170000).unref();const p=await b.newPage();await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const P=[['Times Square',-1,38,-330],['Empire St',584,60,1500],['SoHo',901,22,3830],['Wash Sq',584,26,2560],['Park',300,40,-1500]];
for(const[n,x,y,z]of P){await p.evaluate((x,y,z)=>{const{car,st}=game;game.start();game.st.mute=1;game.autopilot(false);car.x=x;car.y=y;car.z=z;car.v=8;car.u=0;car.yaw=Math.PI;st.hop=0;game.land.on=0;game.ahead(.3)},x,y,z);await new Promise(r=>setTimeout(r,300));
 const t0=Date.now();await p.keyboard.down('ArrowDown');let hs=[],done=false;while(Date.now()-t0<28000){await new Promise(r=>setTimeout(r,1000));const[h,on]=await p.evaluate(()=>[game.car.y.toFixed(0),game.land.on]);hs.push(h);if(on===3){done=true;break}}
 await p.keyboard.up('ArrowDown');await new Promise(r=>setTimeout(r,600));const yy=await p.evaluate(()=>game.car.y.toFixed(2));console.log(n,"|","height now "+yy,done?'LANDED':'hover','|',((Date.now()-t0)/1000).toFixed(0)+'s |',hs.join(' '))}
await b.close();process.exit(0);
