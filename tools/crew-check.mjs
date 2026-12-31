// Walks through everything the four can do on foot, with the real keys, in a small and simple picture.
// node tools/crew-check.mjs [part]   parts: places | street | rooms | roof | bridge. Without a part: all of them
import {chrome} from './chrome.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),only=process.argv[2]
const b=await chrome({headless:'new',protocolTimeout:70000}),bad=[]
const ok=(t,v,...more)=>{console.log(v?'  ok ':'  NO ',t,...more.map(m=>JSON.stringify(m)));if(!v)bad.push(t)}
try{
 const p=await b.newPage(),errors=[]
 await p.setViewport({width:620,height:360})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::'))errors.push(m.text())})
 await p.goto('file://'+root+'/dist/index.html?q=0',{timeout:60000})
 await p.waitForFunction(()=>window.ready||window.failed,{timeout:60000})
 assert.equal(await p.evaluate(()=>!!window.failed),false)
 await p.evaluate(()=>{
  game.stop();game.st.mute=true
  const H=Math.hypot
  /* hand control back every few pictures, or the graphics chip's list of work grows without end */const gl=window.__GL,px=new Uint8Array(4);window.run=async(s,dt=1/20)=>{for(let i=0;i<s/dt;i++){game.step(dt);if(i%4===3){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);await new Promise(r=>setTimeout(r))}}}
  window.w=()=>game.crew.walk
  window.lead=()=>w().group[w().n]
  // closest pair, furthest from the leader, height differences
  window.state=()=>{const g=w().group;let near=9,far=0,up=0;g.forEach((a,i)=>{far=Math.max(far,H(a.p[0]-lead().p[0],a.p[2]-lead().p[2]));up=Math.max(up,Math.abs(a.p[1]-lead().p[1]));for(let j=0;j<i;j++)near=Math.min(near,H(a.p[0]-g[j].p[0],a.p[2]-g[j].p[2]))});return{near:+near.toFixed(2),far:+far.toFixed(1),up:+up.toFixed(2),p:lead().p.map(v=>+v.toFixed(1)),bad:g.some(q=>q.p.some(v=>!isFinite(v)))}}
  window.findDoor=(kind,ks=[3,4,2,1,0])=>{for(const k of ks){if(w()){w().busy=null;w().room=null;game.rooms.shut();w().fly=null;w().p=[...lead().p];w().away=false;game.crew.walk=null}
   game.go(k);game.autopilot(false);game.step(.05);game.act.walk();const o=w();if(!o)continue
   for(let r=0;r<90;r+=2)for(let i=0;i<24;i++){const a=i/24*6.283,q=[o.p[0]+Math.sin(a)*r,.16,o.p[2]+Math.cos(a)*r],d=game.door(q);if(d&&d.kind===kind)return{d,q}}}}
  window.inRoom=(u,v)=>{const o=w().room,c=Math.cos(o.yaw),s=Math.sin(o.yaw);return[o.p[0]+c*u+s*v,o.p[1]+.014,o.p[2]-s*u+c*v]}
  window.uv=q=>{const o=w().room,c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=q[0]-o.p[0],z=q[2]-o.p[2];return[c*x-s*z,s*x+c*z]}
  window.at=async q=>{lead().p=q;w().next=0;await run(.3)}
 })
 const key=async(k,s=.1)=>{await p.keyboard.down(k);await p.evaluate(s=>run(s),s);await p.keyboard.up(k);await p.evaluate(()=>run(.05))}
 const parts={
  // out of the car and back in at every place in the list
  async places(){
   const l=await p.evaluate(async()=>{const L=[];for(let i=0;i<game.GO.length;i++)L.push(await(async(g,i)=>{game.go(i);game.autopilot(false);game.step(.05);const t=performance.now();game.act.walk();const ms=Math.round(performance.now()-t);if(!w())return[g[0],false,ms];await run(.6);const s=state();game.act.walk();await run(.1);return[g[0],true,ms,s,!w()]})(game.GO[i],i));return L})
   for(const[n,out,ms,s,back]of l)ok(n,out?s.near>.5&&!s.bad&&back:n==='Brooklyn Bridge',ms+' ms',s)
  },
  // walking, running, changing who leads, waving, calling the car from far away
  async street(){
   await p.evaluate(()=>{game.go(3);game.autopilot(false);game.step(.05)});await key('KeyG')
   const a=await p.evaluate(()=>state());await p.keyboard.down('KeyE');for(const k of['KeyW','KeyA','KeyS','KeyD','KeyW'])await key(k,2);await p.keyboard.up('KeyE')
   const c=await p.evaluate(()=>state());ok('they walk and stay together',c.far<7&&c.near>.45&&!c.bad,a,c)
   const n=[];for(let i=0;i<4;i++){await key('KeyX',.3);n.push(await p.evaluate(()=>w().n))}ok('each of the four can lead',new Set(n).size===4,n)
   const m0=await p.evaluate(()=>w().group.map(q=>q.moving));await key('KeyZ');ok('wave',await p.evaluate(()=>w().wave>0),m0,await p.evaluate(()=>[w().wave,w().busy]));await key('KeyC');ok('view from the front',await p.evaluate(()=>w().front));await key('KeyC')
   const f=await p.evaluate(()=>{const g=w().group,q=[...lead().p];w().p=[q[0]+700,.1,q[2]];w().away=false;return Math.round(Math.hypot(w().p[0]-q[0],w().p[2]-q[2]))})
   await key('KeyG');const fly=await p.evaluate(()=>!!w().fly);const t=await p.evaluate(async()=>{let t=0;while(w().fly&&t<9){await run(1/30,1/30);t+=1/30}return[+t.toFixed(1),+Math.hypot(w().p[0]-lead().p[0],w().p[2]-lead().p[2]).toFixed(1)]});ok('the car comes when it is called',fly&&t[0]<4&&t[1]<46,f+' m away',t)
   await p.evaluate(async ()=>{const o=w();o.group.forEach((q,i)=>{const s=Math.sin(o.yaw),c=Math.cos(o.yaw),u=i&1?1.75:-1.75,v=i<2?-.6:.6;q.p=[o.p[0]+c*u+s*v,o.p[1],o.p[2]-s*u+c*v]});o.trail=[];await run(.2)})
   await key('KeyG');ok('back in the car',await p.evaluate(()=>!w()));const y=await p.evaluate(()=>game.car.y);await key('Space',1.6);ok('and up it goes',await p.evaluate(()=>game.car.y)>y+1)
  },
  async rooms(){
   for(const kind of['lobby','pizza','coffee']){
    const d=await p.evaluate(async k=>{const f=findDoor(k);if(!f)return null;await at(f.q);return[w().hint?.k,w().hint?.n]},kind)
    ok(kind+': the door offers to go in',d&&d[0]==='enter',d);if(!d)continue
    await key('KeyF',1);ok(kind+': inside',await p.evaluate(()=>!!w().room&&!w().busy))
    const s=await p.evaluate(()=>state());ok(kind+': room for all four',s.near>.4&&s.up<.1,s)
    await p.evaluate(()=>{w().angle=w().room.yaw});for(const k of['KeyW','KeyA','KeyS','KeyD','KeyW','KeyD'])await key(k,1.6)
    const o=await p.evaluate(()=>w().group.map(q=>{const[u,v]=uv(q.p),o=w().room.o;return Math.abs(u)<o.W/2&&v>0&&v<o.D}));ok(kind+': walls hold them',o.every(Boolean),o)
    if(kind!=='lobby'){
     const h=await p.evaluate(async ()=>{const o=w().room.o;await at(inRoom(o.order[0]+(o.order[0]<0?.9:-.9),o.order[1]));return w().hint?.k});ok(kind+': the counter takes orders',h==='order',h)
     await key('KeyF',2);ok(kind+': they eat',await p.evaluate(()=>!!w().food))}
    const h=await p.evaluate(async ()=>{const o=w().room.o,s=o.seats.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);let best=null;for(let i=0;i<16&&!best;i++){for(const r of[.9,1.2,1.5]){await at(inRoom(s[0]+Math.sin(i*.4)*r,s[1]+Math.cos(i*.4)*r));if(w().hint?.k==='seat'){best=1;break}}}return w().hint?.k});ok(kind+': seats',h==='seat',h)
    await key('KeyF',1);ok(kind+': all four sit',await p.evaluate(()=>w().group.every(q=>q.sit>0)));await key('KeyW',.8);ok(kind+': and get up',await p.evaluate(()=>!w().sit&&w().group.every(q=>!q.sit)))
    await p.evaluate(()=>at(inRoom(0,.7)));await key('KeyF',1);const e=await p.evaluate(()=>[!w().room,state()]);ok(kind+': back on the street',e[0]&&e[1].p[1]<1.5&&!e[1].bad,e)}
  },
  async roof(){
   const d=await p.evaluate(async ()=>{const f=findDoor('lobby');await at(f.q);return f.d.h});await key('KeyF',1)
   await p.evaluate(async ()=>{const l=w().room.o.lift;await at(inRoom(l[0],l[1]>1?l[1]-.9:l[1]))});ok('the elevator offers a ride',await p.evaluate(()=>w().hint?.k)==='lift',await p.evaluate(()=>w().hint?.k))
   await key('KeyF',1);const a=await p.evaluate(()=>state());ok('on the roof',a.p[1]>5&&a.up<1.5,d,a)
   await p.keyboard.down('KeyE');for(let i=0;i<4;i++){await p.evaluate(i=>{w().angle=i*1.57},i);await key('KeyW',5)}await p.keyboard.up('KeyE')
   const c=await p.evaluate(()=>state());ok('nobody walks over the edge',Math.abs(c.p[1]-a.p[1])<3&&c.up<3,c)
   await p.evaluate(async ()=>{w().trail=[];w().group.forEach((q,i)=>q.p=[w().lift.p[0]+i*.7-1,w().lift.p[1],w().lift.p[2]]);w().next=0;await run(.3)});const k=await p.evaluate(()=>w().hint?.k);ok('and the elevator goes down again',k==='down',k)
   await key('KeyF',1);ok('back in the lobby',await p.evaluate(()=>!!w().room))
  },
  // out on the roadway of every bridge, a walk there and back, and away again
  async bridge(){
   const n=await p.evaluate(()=>game.decks.map(b=>b.name||b.n||''))
   for(let i=0;i<n.length;i++){
    const a=await p.evaluate(async i=>{if(w())game.crew.walk=null;document.body.classList.remove('walking');const b=game.decks[i],s=b.L*.3,x=b.lanes[0],q=b.pt(x,s,b.y(s)+.02);game.go(5);game.autopilot(false);await run(.1);Object.assign(game.car,{x:q[0],y:q[1],z:q[2],yaw:Math.atan2(b.d[0],b.d[1]),v:0,u:0,w:0,wa:0,ua:0,a:0});Object.assign(game.st,{ground:true,hop:0,fall:0,v:0});await run(.2);game.act.walk();await run(.5);if(!w())return[+q[1].toFixed(1),null];w().angle=Math.atan2(b.d[0],b.d[1]);return[+q[1].toFixed(1),state()]},i)
    if(await p.evaluate(i=>game.decks[i].A[1]>10500,i)){console.log('  --  '+n[i]+' lies beyond the edge of the map');continue}
    if(!a[1]){ok('bridge '+i+' '+n[i]+': room to get out',false,a);continue}
    await p.keyboard.down('KeyE');await key('KeyW',5);await key('KeyD',2);await key('KeyA',4);await p.keyboard.up('KeyE')
    const c=await p.evaluate(()=>state()),m=Math.hypot(c.p[0]-a[1].p[0],c.p[2]-a[1].p[2])
    ok('bridge '+i+' '+n[i]+': they walk on it',m>6&&Math.abs(c.p[1]-a[0])<8&&c.up<5.2&&!c.bad,a,c,Math.round(m)+' m')
    await key('KeyG');const t=await p.evaluate(async()=>{const f=!!w().fly;let t=0;while(w().fly&&t<9){await run(1/30,1/30);t+=1/30}return[f,+w().p[1].toFixed(1)]});ok('   and the car comes to them there',Math.abs(t[1]-c.p[1])<6,t)}
  }
 }
 for(const n in parts)if(!only||only===n){console.log(n);await parts[n]()}
 const g=await p.evaluate(()=>window.__GL.getError());ok('no graphics or script errors',!g&&!errors.length,g,errors.slice(0,4))
 console.log(bad.length?bad.length+' FAILED: '+bad.join(', '):'all fine')
 process.exitCode=bad.length?1:0
}finally{await Promise.race([b.close().catch(()=>{}),new Promise(r=>setTimeout(r,2000))]);b.process()?.kill('SIGKILL');process.exit(process.exitCode||0)}
