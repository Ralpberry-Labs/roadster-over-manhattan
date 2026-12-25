// the people in the streets, counted in the real game: who waits at corners and how deep the crowd stands, who watches the car and for how long, and what the street life costs per picture. node tools/folks.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});setTimeout(()=>{console.log('TIME UP');process.exit(2)},170000).unref();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const put=(x,y,z,yaw,g)=>p.evaluate((x,y,z,yaw,g)=>{game.st.mute=1;game.autopilot(false);const c=game.car;c.x=x;c.y=y;c.z=z;c.v=0;c.u=0;c.yaw=yaw;game.st.hop=0;game.st.cruise=0;game.st.ground=g;game.land.on=0;game.ahead(.2)},x,y,z,yaw,g);
// the clock on the street life: how long each picture spends in it
await p.evaluate(()=>{const o=game.api.simTo;window.__sim=[0,0,0];game.api.simTo=(...a)=>{const t=performance.now();o(...a);const d=performance.now()-t;__sim[0]+=d;__sim[1]++;if(d>__sim[2])__sim[2]=d}});
const cost=async()=>p.evaluate(()=>{const[a,n,m]=__sim;window.__sim=[0,0,0];return n?(a/n).toFixed(2)+' ms a picture (worst '+m.toFixed(1)+', '+n+' pictures)':'none'});
const who=()=>p.evaluate(()=>{const s=R.peek(),c=game.car,[A,n]=game.folkNow();let walk=0,wait=0,look=0,near=0,nearLook=0,bored=0;const K=new Map();s.peds.forEach((q,i)=>{if(!q.f&&!q.w)walk++;if(q.bored>0)bored++;if(q.look>.5)look++;if(i<n){const d=Math.hypot(A[i*9]-c.x,A[i*9+2]-c.z);if(d<30&&q.nt){near++;if(q.look>.5)nearLook++}}if(q.wait&&i<n){wait++;const k=q.wk??(q.we.i*4+(q.wn===q.we.b?2:0)+(q.sd>0?1:0));(K.get(k)||K.set(k,[]).get(k)).push([A[i*9],A[i*9+2]])}});
 /* at each corner: how many stand there, and how far the crowd reaches back from its front */let most=0,deep=0,rows=0;for(const L of K.values()){let d=0;for(const a of L)for(const b of L)d=Math.max(d,Math.hypot(a[0]-b[0],a[1]-b[1]));if(L.length>most)most=L.length;if(L.length>3){deep=Math.max(deep,d);rows++}}
 return{all:s.peds.length,walk,wait,corners:K.size,most,deep:+deep.toFixed(1),big:rows,look,near,nearLook,bored}});
// 1 hovering over Times Square: the corners fill and empty with the lights; people look up, and after a while have seen enough
await put(-1,40,-330,Math.PI,false);const pin=await p.evaluateHandle(()=>setInterval(()=>{const c=game.car;c.y=40;c.v=0;c.u=0;game.land.on=0},30));await wait(1500);await cost();
const L=[];let top={wait:0,most:0,deep:0};for(let i=0;i<12;i++){const w=await who();L.push(w.look);for(const k in top)top[k]=Math.max(top[k],w[k]);if(!i)console.log('people out',w.all,'walking',w.walk);await wait(5000)}const w1=await who();
console.log('corners: most waiting at one moment',top.wait,'| biggest crowd at one corner',top.most,'| deepest crowd',top.deep,'m');
console.log('hover 60 s at 40 m: people looking up every 5 s',L.join(' '),'| have seen enough',w1.bored);console.log('street life while hovering:',await cost());
await p.evaluate(h=>clearInterval(h),pin);
// 2 on the street: parked nobody stares; driving past, the people close by turn to watch
await put(-1,.03,-330,Math.PI,true);await wait(2500);const a=await who();await p.keyboard.down('KeyW');const D=[];for(let i=0;i<8;i++){await wait(700);const w=await who();D.push(w.nearLook+'/'+w.near)}await p.keyboard.up('KeyW');
console.log('on the street: watching while parked',a.nearLook,'of',a.near,'| while driving past, watching/within 30 m every 0.7 s:',D.join(' '));console.log('street life while driving:',await cost());
await b.close();process.exit(0);
