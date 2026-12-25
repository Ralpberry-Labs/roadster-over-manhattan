// left alone above a roof: it should come to rest on it, not fight the edge. node tools/roof.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});const p=await b.newPage();await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const r=await p.evaluate(()=>{game.st.mute=1;game.autopilot(false);/* the spot from the autopilot test, and a roof near Times Square */return[[1395.87,36,2497.95],[40,0,-300]].map(([x,y,z])=>[x,y,z,game.roofAt?game.roofAt(x,z):null])});
const out=[];for(const[x,y,z]of[[1395.87,38,2497.95],[584,12,1520]]){await p.evaluate((x,y,z)=>{const c=game.car;c.x=x;c.y=y;c.z=z;c.v=.2;c.u=0;c.yaw=Math.PI;game.st.hop=0;game.st.cruise=0;game.st.ground=false;c.sat=false;game.land.on=0;game.ahead(.2)},x,y,z);await wait(300);const a=await p.evaluate(()=>[game.car.y,game.stats.hard]);const ys=[];for(let i=0;i<12;i++){await wait(1000);ys.push(await p.evaluate(()=>game.car.y.toFixed(1)))}const c=await p.evaluate(()=>[game.car.y,game.stats.hard,game.car.sat,game.car.v]);out.push(['from',y,'heights',ys.join(' '),'| hard contacts',c[1]-a[1],'resting',c[2]])
 // then W: it must leave again
 await p.keyboard.down('KeyW');await wait(2500);await p.keyboard.up('KeyW');const d=await p.evaluate(()=>[game.car.v.toFixed(1),game.car.sat]);out.push(['  W after resting: speed',d[0],'resting',d[1]])}
console.log(out.map(x=>x.join(' ')).join('\n'));await b.close();process.exit(0);
