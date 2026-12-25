// traffic and the car on the street: stand still in a lane in front of a moving car and see what the traffic does. node tools/traffic.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});setTimeout(()=>{console.log('TIME UP');process.exit(2)},150000).unref();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const put=(x,y,z,yaw,g)=>p.evaluate((x,y,z,yaw,g)=>{game.st.mute=1;game.autopilot(false);const c=game.car;c.x=x;c.y=y;c.z=z;c.v=0;c.u=0;c.yaw=yaw;game.st.hop=0;game.st.cruise=0;game.st.ground=g;game.land.on=0;game.ahead(.2)},x,y,z,yaw,g);
await put(-1,40,-330,Math.PI,false);await wait(2500);
for(let round=0;round<3;round++){
 // a car that is moving, with a clear stretch of lane ahead of it
 const c=await p.evaluate(n=>{const s=R.peek(),o=[];for(const a of s.lanes.values())a.forEach((c,i)=>{if(c.px===undefined||c.v<5||Math.hypot(c.px+1,c.pz+330)>260||c.s<c.e.t[0]+4)return;const end=c.e.L-(c.d>0?c.e.t[1]:c.e.t[0]),room=i?a[i-1].s-c.s:end-c.s;if(room>52&&end-c.s>52)o.push([c.px,c.pz,c.pw,c.v])});return o[n*7%Math.max(1,o.length)]||null},round+1);
 if(!c){console.log('no free lane found');continue}const[x,z,w,v]=c,hx=x+Math.sin(w)*24,hz=z+Math.cos(w)*24;await put(hx,.03,hz,w,true);const s0=await p.evaluate(()=>game.st.struck||0);
 // every 0.4 s: the nearest vehicle body to the car body, and the speed of whoever comes up behind
 const near=[],beh=[];for(let i=0;i<30;i++){await wait(400);const r=await p.evaluate(()=>{const s=R.peek(),c=game.car,hx=Math.sin(c.yaw),hz=Math.cos(c.yaw);let m=1e9,bv=-1,bd=1e9,br=0;for(const a of s.lanes.values())for(const q of a){if(q.px===undefined)continue;const X=q.px-c.x,Z=q.pz-c.z;if(X>60||X<-60||Z>60||Z<-60)continue;const al=X*hx+Z*hz,la=X*hz-Z*hx,d=Math.hypot(Math.max(0,Math.abs(la)-1.05-.95),Math.max(0,Math.abs(al)-2.3-q.len/2));if(d<m)m=d;if(al<0&&Math.abs(la)<1.6&&-al<bd){bd=-al;bv=q.v;br=q.brake}}return[+m.toFixed(1),bv<0?'-':bv.toFixed(1)+(br?'b':'')]});near.push(r[0]);beh.push(r[1])}
 const s1=await p.evaluate(()=>[game.st.struck||0,+game.car.v.toFixed(1),+game.car.y.toFixed(2)]);
 console.log('parked 12 s in a lane, 24 m ahead of a car doing',v.toFixed(1),'m/s | gap between bodies, lowest',Math.min(...near),'m, every 0.4 s:',near.join(' '));console.log(' car behind, speed (b = brake lights):',beh.join(' '),'| knocked',s1[0]-s0,'| own speed',s1[1],'height',s1[2])}
await b.close();process.exit(0);
