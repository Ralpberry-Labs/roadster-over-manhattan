// On foot. The four get out wherever the car stands: street, park, bridge or roof. They walk, go into buildings, ride up to the roof,
// eat and sit down, and the car comes when it is called.
import {V,Q,clamp,ss} from './gl.js'
import {ground,groundY,roadY} from './pilot.js'
import {deckY} from './decks.js'
import {blockedFoot,touch,warm,track} from './solid.js'
import {hand,key,read,drag} from './input.js'
import {lookQ,hAt,solidsIn} from './fly.js'
import {reserve} from './sim.js'
import {crew} from './crew.js'
import {R} from './render.js'
import {rooms} from './room.js'
const {sin,cos,hypot,atan2,PI,abs,max,min}=Math
const dist=(a,b)=>hypot(a[0]-b[0],a[2]-b[2])
export const first=w=>w.group[w.n]
const rest=w=>w.group.filter((_,i)=>i!==w.n)
const turn=a=>atan2(sin(a),cos(a))
export const ROOF=2.6
// ---- where feet can stand. y is the height they are at now
// a roof only counts well inside its edge, so nobody steps off
const onRoof=(x,z,h)=>{for(let i=0;i<8;i++){const a=i*PI/4;if(hAt(x+sin(a)*2.1,z+cos(a)*2.1)<h-.5)return false}return true}
function point(x,z,y){
 const h=hAt(x,z)
 if(y>ROOF&&h>ROOF&&abs(h-y)<.9&&deckY(x,z,y,.5,true)===null)return blockedFoot(x,z,h+.3)||!onRoof(x,z,h)?null:[x,h+.015,z]
 if(blockedFoot(x,z,y))return null
 const d=deckY(x,z,y,.5,true),g=d===null?h>.3?null:groundY(x,z):d
 return g===null||abs(g-y)>1.1?null:[x,g+.015,z]
}
const offset=(p,a,u,v)=>point(p[0]+cos(a)*u+sin(a)*v,p[2]-sin(a)*u+cos(a)*v,p[1])
// does the car fit here?
function fits(p,yaw){
 for(const u of [-.95,0,.95])for(const v of [-2.1,-.7,.7,2.1])if(!offset(p,yaw,u,v))return false
 return p[1]>ROOF&&hAt(p[0],p[2])>ROOF||!touch(p[0],max(.2,p[1]+.1),p[2],yaw,false)
}
// four places beside the doors, or in front of the nose
const DOORS=[[-1.75,.25],[1.75,.25],[-1.75,-1.05],[1.75,-1.05],[-.7,3.5],[.75,3.6],[-1.7,1.6],[1.7,1.6],[-1.9,-2.4],[1.9,-2.4],[0,4.6],[-.8,-3.6],[.8,-3.6]]
function people(p,yaw){
 const l=[]
 for(const [u,v] of DOORS){const q=offset(p,yaw,u,v);if(q)l.push(q);if(l.length===4)return l}
 return null
}
export function parking(car){
 // out over the statue's island there is only lawn at one side
 if(hypot(car.x+250,car.z-8500)<310&&!groundY(car.x,car.z))car={...car,x:-613,y:0,z:9070}
 warm([car.x,0,car.z],[0,0,0],true);track([car.x,0,car.z])
 const h=hAt(car.x,car.z),here=deckY(car.x,car.z,car.y,.6,false)
 const base=here!==null&&car.y-here<14?here:h>ROOF&&car.y>h-1&&car.y-h<40?h:0
 for(const [R0,R1,paths] of base?[[0,26,0]]:car.y<1.2?[[0,5,0],[5,96,1],[5,96,0]]:[[0,34,1],[0,96,0]])for(let r=R0;r<=R1;r+=r<12?2:4){
  const n=max(1,Math.ceil(r*1.25))
  for(let i=0;i<n;i++){
   const a=car.yaw+i*2*PI/n,p=point(car.x+sin(a)*r,car.z+cos(a)*r,base||.03)
   if(!p||paths&&p[1]<.1)continue
   for(const t of r?[0,PI/2,-PI/2,PI,.785,-.785,2.356,-2.356]:[0]){
    const yaw=car.yaw+t
    if(!fits(p,yaw))continue
    const group=people(p,yaw)
    if(group)return begin([p[0],p[1]+.02,p[2]],yaw,group)
   }
  }
 }
 return null
}
const begin=(p,yaw,group)=>({p,yaw,group:group.map((p,i)=>({p,yaw,phase:i*.27})),n:2,wave:0,front:false,angle:yaw,pitch:.2,zoom:1,trail:[],room:null,hint:null,fade:1,look:0})
export function startWalk(w){crew.walk=w;reserve(w.p,w.yaw)}
// ---- walking
function free(w,p,near){
 if(!p)return false
 if(w.room)return true
 if(w.away)return true
 const x=p[0]-w.p[0],z=p[2]-w.p[2],s=sin(w.yaw),c=cos(w.yaw)
 return abs(p[1]-w.p[1])>2.5||abs(x*c-z*s)>1.33||abs(x*s+z*c)>2.55
}
const step=(w,x,z,y)=>w.room?w.room.floor(x,z):point(x,z,y)
function move(w,person,x,z){
 const p=person.p
 for(const [dx,dz] of [[x,z],[x,0],[0,z]]){
  const len=hypot(dx,dz)
  if(len<.0001)continue
  const q=step(w,p[0]+dx,p[2]+dz,p[1])
  if(!free(w,q))continue
  // kerbs and planks are stepped onto, not jumped onto
  q[1]=p[1]+(q[1]-p[1])*min(1,.25+len*4)
  person.p=q;person.phase+=len/1.52;person.moving=true
  person.yaw+=turn(atan2(dx,dz)-person.yaw)*.35
  return true
 }
 return false
}
const rel=(p,a,u,v)=>[p[0]+cos(a)*u+sin(a)*v,p[1],p[2]-sin(a)*u+cos(a)*v]
function follow(w,dt){
 const lead=first(w),tight=w.room?.62:1
 const L=rest(w)
 for(let i=1;i<4;i++){
  const person=L[i-1],p=person.p,goal=w.trail[min(w.trail.length-1,i*(w.room?2:3))]||lead.p
  const side=(i===1?-1.05:i===2?1.12:-1.93)*tight,t=rel(goal,lead.yaw,side,-.34),q=step(w,t[0],t[2],p[1])
  const to=free(w,q)?q:goal,d=dist(p,to)
  person.moving=false
  if(d>(w.room?.35:.25)&&(d>.7||lead.moving)){
   const k=min(5.2,1.4+d*1.6)*dt/d
   if(!move(w,person,(to[0]-p[0])*k,(to[2]-p[2])*k)&&d>9){person.p=[...to];person.yaw=lead.yaw}
   // left behind on the other side of a wall: they catch up out of sight
   if(d>16)person.p=[...to]
  }
  if(!person.moving)person.yaw+=turn(lead.yaw+(w.front?0:[0,.5,-.5,.35][i]*(lead.moving?0:1))-person.yaw)*min(1,dt*3)
 }
 apart(w,dt)
}
// nobody walks through anybody: too close, and they step aside. The one who leads never gives way
const ROOM=.78
function apart(w,dt){
 const all=[first(w),...rest(w)]
 for(let i=1;i<4;i++)for(let j=0;j<i;j++){
  const a=all[i],b=all[j];let x=a.p[0]-b.p[0],z=a.p[2]-b.p[2],d=hypot(x,z)
  if(d>=ROOM||abs(a.p[1]-b.p[1])>1)continue
  if(d<.02){const t=all[0].yaw+i*2.1;x=sin(t);z=cos(t);d=1}
  const k=min(ROOM-min(d,ROOM),dt*6)/d
  for(const [q,g] of j?[[a,.5],[b,-.5]]:[[a,1]]){
   const n=step(w,q.p[0]+x*k*g,q.p[2]+z*k*g,q.p[1])
   if(n&&free(w,n)){n[1]=q.p[1]+(n[1]-q.p[1])*.3;q.p=n}
  }
 }
}
export function walkStep(w,dt){
 hand.air=false;read(dt)
 w.angle+=drag.dx-(hand.lx||0)*dt*2.4
 w.pitch=clamp(w.pitch+drag.dy+(hand.ly||0)*dt,-.13,.98)
 drag.dx=drag.dy=0
 w.wave=max(0,w.wave-dt)
 const lead=first(w),x=hand.x,y=key.KeyW||key.ArrowUp||key.go?1:key.KeyS||key.ArrowDown||key.brake?-1:hand.go-hand.brake+(hand.fwd||0)
 const len=hypot(x,y),speed=hand.nitro||key.ShiftLeft||key.ShiftRight?w.room?3:4.6:w.room?1.7:2.05
 for(const q of w.group)q.moving=false
 if(w.sit){if(len>.3)stand(w)}
 else{
  const yaw=w.angle+(w.front?PI:0),s=sin(yaw),c=cos(yaw),k=speed*dt/max(1,len)
  if(len>.05&&!w.busy)move(w,lead,(s*y-c*x)*k,(c*y+s*x)*k)
  if(lead.moving){
   w.wave=0
   if(!w.trail.length||dist(w.trail[0],lead.p)>.22){w.trail.unshift(lead.p);if(w.trail.length>30)w.trail.pop()}
  }
  follow(w,dt)
 }
 if(w.food){w.food.t+=dt;if(w.food.t>w.food.n)w.food=null}
 fetchCar(w,dt)
 fading(w,dt)
 w.next=(w.next||0)-dt
 if(w.next<0){w.next=.15;w.hint=w.busy?null:around(w)}
}
// ---- the picture goes dark for a moment while they pass a door
function fading(w,dt){
 if(!w.busy){w.fade=min(1,w.fade+dt*3.4);return}
 w.fade=max(0,w.fade-dt*4.2)
 if(w.fade<=0){const f=w.busy;w.busy=null;f()}
}
// ---- what is within reach
export function around(w){
 const p=first(w).p
 if(w.sit)return{k:'stand',n:'Stand up'}
 if(w.room){const s=w.room.spot(p);return s&&!(w.food&&s.k==='order')?s:null}
 if(w.lift&&dist(p,w.lift.p)<3.2&&abs(p[1]-w.lift.p[1])<2)return{k:'down',n:'Elevator down'}
 if(p[1]>ROOF)return null
 const c=!w.food&&nearest('cart',p,3)
 if(c)return{k:'cart',n:'Get hot dogs',at:c}
 const b=nearest('bench',p,1.9)
 if(b)return{k:'bench',n:'Sit down',at:b}
 const d=door(p)
 if(d)return{k:'enter',n:d.kind==='lobby'?'Go inside':d.kind==='pizza'?'Pizzeria':'Coffee shop',at:d}
 return null
}
function nearest(k,p,r){
 let o=null
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
  const l=R.lifeBlocks?.get((Math.floor(p[0]/256)+i)+','+(Math.floor(p[2]/256)+j))?.L?.[k]
  if(l)for(let e=0;e<l.a.length;e+=8){const d=hypot(l.a[e]-p[0],l.a[e+2]-p[2]);if(d<r&&abs(l.a[e+1]-p[1])<1.5&&l.a[e+5]>.1){r=d;o={p:[l.a[e],l.a[e+1],l.a[e+2]],yaw:l.a[e+3]}}}
 }
 return o
}
// ---- any building with a wall wide enough has a door where they stand
const within=(X,Z,x,z)=>{let c=false;for(let i=0,j=X.length-1;i<X.length;j=i++)if((Z[i]>z)!==(Z[j]>z)&&x<(X[j]-X[i])*(z-Z[i])/(Z[j]-Z[i])+X[i])c=!c;return c}
const crosses=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
// a door needs a street or a square in front of it: back yards have none
function onStreet(x,z,nx,nz){
 for(let t=1;t<20;t+=1.5){
  const X=x-nx*t,Z=z-nz*t,k=ground(X,Z)
  if(t>4&&hAt(X,Z)>1)return false
  if(k===2||k===5)return true
 }
 return false
}
// Eyes get used to the shade: how much brighter the picture may be here. sun: how much of the sun reaches them
export function eyes(w,dt,sun,amount){
 let want=1
 if(!w.room){
  const p=first(w).p;let open=0
  for(let i=0;i<8;i++){
   let h=0
   for(const r of [4,9,17,30,50])h=max(h,(hAt(p[0]+sin(i*PI/4)*r,p[2]+cos(i*PI/4)*r)-p[1]-1.6)/r)
   open+=1/(1+h*h)/8
  }
  want=1+(min(1.8,1/(.32+.36*open+.34*sun))-1)*amount
 }
 w.eyes=w.eyes?w.eyes+(want-w.eyes)*(1-Math.exp(-dt*1.6)):want
 return w.eyes
}
export function door(p){
 let best=null,bd=3.6
 const S=solidsIn(p[0]-30,p[2]-30,p[0]+30,p[2]+30)
 for(const b of S){
  const [h,X,Z,x0,z0,x1,z1]=b
  if(h<4.6||p[0]<x0-4||p[0]>x1+4||p[2]<z0-4||p[2]>z1+4)continue
  for(let i=0,j=X.length-1;i<X.length;j=i++){
   const ex=X[i]-X[j],ez=Z[i]-Z[j],L=hypot(ex,ez)
   if(L<8.4)continue
   const ux=ex/L,uz=ez/L,rx=p[0]-X[j],rz=p[2]-Z[j],s=rx*ux+rz*uz,d=abs(rx*uz-rz*ux)
   if(s<-1||s>L+1||d>=bd)continue
   let nx=-uz,nz=ux
   const m=[X[j]+ux*L/2,Z[j]+uz*L/2]
   if(!within(X,Z,m[0]+nx*.4,m[1]+nz*.4)){nx=-nx;nz=-nz}
   if((p[0]-m[0])*nx+(p[2]-m[1])*nz>0)continue
   if(!onStreet(m[0]+ux*(clamp(s,2,L-2)-L/2),m[1]+uz*(clamp(s,2,L-2)-L/2),nx,nz))continue
   const seed=abs(Math.round(X[j]*13.7+Z[j]*7.3+L*3.1))%997,kind=h>38||L>34?'lobby':seed%5<2?'pizza':seed%5<4?'coffee':'lobby'
   for(const [W,D] of kind==='lobby'?[[12,13],[10,11],[8,9.5]]:[[9,11.5],[8,9.5]]){
    if(L<W+.4)continue
    const c=clamp(s,W/2+.2,L-W/2-.2),q=[X[j]+ux*c,Z[j]+uz*c],at=(u,v)=>[q[0]+ux*u+nx*v,q[1]+uz*u+nz*v]
    const P=[at(-W/2,.12),at(W/2,.12),at(W/2,D+.2),at(-W/2,D+.2)]
    if(!P.every(k=>within(X,Z,k[0],k[1])))continue
    // no other wall may run through the room
    if(S.some(o=>{const [,A,B]=o;for(let a=0,c=A.length-1;a<A.length;c=a++){const f=[A[c],B[c]],g=[A[a],B[a]];if(P.some((k,t)=>crosses(k,P[(t+1)%4],f,g))||P.length&&within(P.map(k=>k[0]),P.map(k=>k[1]),f[0],f[1]))return true}return false}))continue
    bd=d;best={kind,W,D,p:[q[0],.16,q[1]],yaw:atan2(nx,nz),seed,b,h}
    break
   }
  }
 }
 return best
}
// a spot for one of them: where it was meant, else the closest one that is free
function place(w,p,yaw,[u,v],taken){
 for(let r=0;r<4;r+=.35)for(let j=0;j<(r?10:1);j++){
  const a=j*PI/5,k=rel(p,yaw,u+sin(a)*r,v+cos(a)*r),q=step(w,k[0],k[2],p[1])
  if(q&&abs(q[1]-p[1])<.6&&free(w,q)&&taken.every(o=>hypot(o.p[0]-q[0],o.p[2]-q[2])>.6))return q
 }
 return [...p]
}
const line=(w,p,yaw,L)=>{const all=[first(w),...rest(w)];all.forEach((q,i)=>{q.p=place(w,p,yaw,L[i],all.slice(0,i));q.yaw=yaw;q.moving=false});w.trail=[];w.angle=yaw;w.pitch=w.room?.10:.2;w.zoom=1;w.front=false;w.cut=true}
const DOOR4=[[0,4.3],[-.85,3.3],[.85,3.2],[0,2.5]]
function enter(w,d){
 w.busy=()=>{
  w.room=rooms.open(d);w.lift=null
  line(w,w.room.p,w.room.yaw,DOOR4)
 }
}
function leave_(w){
 w.busy=()=>{
  const r=w.room;w.room=null;rooms.shut()
  const out=r.yaw+PI
  let p=null
  for(let v=1.3;v<7&&!p;v+=.5)for(const u of [0,1.5,-1.5,3,-3])if(!p){const k=rel(r.p,out,u,v);p=point(k[0],k[2],.03)||point(k[0],k[2],.16)}
  if(!p)p=[...(w.at||w.p)]
  line(w,p,out,[[0,.5],[-.9,.2],[.9,.1],[0,-.2]])
 }
}
// the top of the building, away from its edge and from what stands on it
export function roofOf(d){
 let top=null
 for(const b of solidsIn(d.p[0]-90,d.p[2]-90,d.p[0]+90,d.p[2]+90))if(b===d.b||b[7]===d.b[7]){
  let q=null,m=1e9
  const cx=(b[3]+b[5])/2,cz=(b[4]+b[6])/2
  warm([cx,0,cz],[0,0,0],true)
  for(let x=b[3]+1;x<b[5];x+=2.5)for(let z=b[4]+1;z<b[6];z+=2.5){const e=hypot(x-cx,z-cz);if(e<m&&abs(hAt(x,z)-b[0])<.3&&point(x,z,b[0])&&[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].every(([a,c])=>point(x+a,z+c,b[0]))){m=e;q=[x,b[0]+.015,z]}}
  if(q&&(!top||q[1]>top[1]))top=q
 }
 return top
}
// ---- do it
export function act(w,say){
 const h=w.hint
 if(!h||w.busy)return
 w.hint=null;w.next=.4
 if(h.k==='enter'){w.at=[...first(w).p];enter(w,h.at);say(h.n==='Go inside'?'Lobby':h.n)}
 else if(h.k==='exit')leave_(w)
 else if(h.k==='lift'){
  const d=w.room.d,q=w.roofs??=roofOf(d)
  if(!q){say('This elevator is out of order');return}
  w.busy=()=>{w.room=null;rooms.shut();w.lift={p:q,d};w.roofs=undefined;line(w,q,w.angle,[[0,1.2],[-.9,.6],[.9,.5],[0,0]]);say('The roof · '+Math.round(q[1])+' m up',2400)}
 }
 else if(h.k==='down'){const d=w.lift.d;w.busy=()=>{w.room=rooms.open(d);w.lift=null;const l=w.room.lift;line(w,l.p,l.yaw,[[0,1.5],[-.7,.8],[.7,.75],[0,.35]])}}
 else if(h.k==='cart'||h.k==='order'){
  w.food={k:h.food||'dog',t:0,n:15.5}
  const at=h.at.p;for(const q of w.group)q.yaw=atan2(at[0]-q.p[0],at[2]-q.p[2])
  say(h.say||'Four hot dogs, mustard')
 }
 else if(h.k==='bench'||h.k==='seat'){
  const s=h.at;w.sit={back:w.group.map(q=>[...q.p])}
  const L=s.seats||[-.87,-.29,.29,.87].map(u=>[...rel(s.p,s.yaw,u,.02),s.yaw])
  w.group.forEach((q,i)=>{const [x,y,z,a]=L[i%L.length];q.p=[x,s.seats?y:s.p[1],z];q.yaw=a??s.yaw;q.sit=s.top??.455;q.moving=false})
  w.front=true;w.pitch=w.room?.36:.12;w.zoom=.8;w.angle=s.yaw;w.cut=true;if(w.room)w.angle=clearView(w)
 }
 else if(h.k==='stand')stand(w)
}
// of all the ways round the table, the one where nobody's head is close to the camera
function clearView(w){
 let best=w.angle,m=-1
 const mid=V.add(w.group.reduce((a,q)=>V.add(a,V.mul(q.p,.25)),[0,0,0]),[0,1,0])
 for(let i=0;i<24;i++){
  const a=i*PI/12,e=w.room.eye(mid,[sin(a)*cos(w.pitch),sin(w.pitch),cos(a)*cos(w.pitch)],2.5)
  const d=min(1.5,...w.group.map(q=>hypot(q.p[0]-e[0],q.p[2]-e[2])))+.18*V.len(V.sub(e,mid))
  if(d>m){m=d;best=a}
 }
 return best
}
function stand(w){
 if(!w.sit)return
 w.group.forEach((q,i)=>{q.p=w.sit.back[i];q.sit=0});w.sit=null;w.trail=[];w.front=false;w.next=.5;w.cut=true;w.zoom=1
}
// ---- the car comes by itself: up over the roofs, across town in the blink of an eye, down beside them
export const nearCar=w=>!w.fly&&!w.room&&!w.away&&dist(first(w).p,w.p)<6.5&&abs(first(w).p[1]-w.p[1])<3
export function callCar(w){
 if(w.fly||w.room)return null
 const lead=first(w).p,a0=w.angle+(w.front?PI:0)
 for(let r=5;r<44;r+=1.5)for(let i=0;i<14;i++){
  const a=a0+(i+1>>1)*(i&1?1:-1)*PI/7,p=point(lead[0]+sin(a)*r,lead[2]+cos(a)*r,lead[1]>1?lead[1]:.03)||point(lead[0]+sin(a)*r,lead[2]+cos(a)*r,lead[1])
  if(!p||abs(p[1]-lead[1])>1.5)continue
  for(const t of [PI/2,-PI/2,0,PI,.785,-.785]){
   const yaw=a0+t
   if(!fits(p,yaw))continue
   const s=sin(yaw),c=cos(yaw)
   if(w.group.some(q=>{const x=q.p[0]-p[0],z=q.p[2]-p[2];return abs(x*c-z*s)<1.7&&abs(x*s+z*c)<3}))continue
   // it comes out of the open sky ahead of them
   const f=[sin(a0),0,cos(a0)],far=V.add(p,V.add(V.mul(f,900),[0,300,0])),over=[p[0],p[1]+6.5,p[2]]
   w.fly={t:0,from:[...w.p],y0:w.yaw,to:[p[0],p[1]+.02,p[2]],yaw,far,over,km:dist(w.p,p)/1000}
   if(w.sit)stand(w)
   return w.fly
  }
 }
 return null
}
const UP=.55,DASH=.42,DOWN=1.35
export function fetchCar(w,dt){
 const f=w.fly
 if(!f)return
 f.t+=dt;w.away=true
 const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
 if(f.t<UP){const k=f.t/UP;f.p=V.add(f.from,[0,k*k*190,0]);f.lean=-.5*k;f.a=f.y0;f.glow=0}
 else if(f.t<UP+DASH){const k=(f.t-UP)/DASH,e=1-Math.pow(1-k,3);f.p=mix(f.far,f.over,e);const d=V.sub(f.over,f.far);f.a=atan2(d[0],d[2]);f.lean=-.26*(1-e);f.glow=1;f.head=f.p}
 else{const k=min(1,(f.t-UP-DASH)/DOWN),e=1-Math.pow(1-k,2.4),d=V.sub(f.over,f.far),a=atan2(d[0],d[2]);f.p=mix(f.over,f.to,e);f.a=a+turn(f.yaw-a)*ss(0,.8,k);f.lean=-.22*sin(min(1,k*2.2)*PI)*(1-k);f.glow=max(0,1-k*2.6);f.head=f.over
  if(k>=1){w.p=f.to;w.yaw=f.yaw;w.fly=null;w.away=false;w.landed=true;reserve(w.p,w.yaw)}}
 w.look=f.t<UP+DASH+DOWN*.5?1:0
}
// ---- the camera
// the parked car is solid for the camera too
const inCar=(w,q)=>{
 if(w.away||w.fly)return false
 const x=q[0]-w.p[0],z=q[2]-w.p[2],s=sin(w.yaw),c=cos(w.yaw)
 return q[1]-w.p[1]<1.5&&q[1]-w.p[1]>-.4&&abs(x*c-z*s)<1.2&&abs(x*s+z*c)<2.6
}
// from the target outwards until something is in the way. Standing around the car, the middle of the group is inside it: look from beyond it, never from within
function clearTo(w,target,d,distance){
 let eye=target,out=!inCar(w,target)
 for(let i=1;i<=22;i++){
  const q=V.mad(target,d,distance*i/22),c=inCar(w,q)
  if(i>2&&hAt(q[0],q[2])>q[1]-.18||c&&out)break
  out=out||!c
  eye=q
 }
 return eye
}
export function walkingCamera(w,dt){
 const lead=first(w).p,mid=w.sit||w.front?w.group.reduce((a,q)=>V.add(a,V.mul(q.p,.25)),[0,0,0]):lead
 w.up=(w.up||0)+((w.look?1:0)-(w.up||0))*(1-Math.exp(-dt*(w.look?7:2.2)))
 const a=w.angle+(w.front?PI:0),pitch=w.pitch-(w.pitch+.05)*w.up*.9
 // zoomed in, the camera rises to the face
 const near_=clamp((.62-w.zoom)/.3,0,1)*(w.sit||w.front?0:1)
 // with a wall close behind, it looks over the shoulder
 const side=w.over||0
 const target=V.add(mid,[cos(a)*-.42*side,near_*.42+side*.42+(w.sit?.95:w.front?1.25:1.12)+(w.room?.16:0)+w.up*.7,sin(a)*.42*side])
 const distance=(w.room?w.front?3.1:3.3:w.front?4.6:5.2)*w.zoom
 const d=[-sin(a)*cos(pitch),sin(pitch),-cos(a)*cos(pitch)]
 let eye=target
 if(w.room)eye=w.room.eye(target,d,distance)
 else{
  eye=clearTo(w,target,d,distance)
  // the group picture looks for a side with room when there is a wall in the way
  if(w.front&&!w.sit){
   const len=e=>V.len(V.sub(e,target)),at=k=>[-sin(a+k)*cos(pitch),sin(pitch),-cos(a+k)*cos(pitch)]
   if(w.side===undefined||len(clearTo(w,target,at(w.side),distance))<distance*.7){
    let best=0,far=-1
    for(const k of [0,.5,-.5,1,-1,1.5,-1.5,2.1,-2.1,PI]){const l=len(clearTo(w,target,at(k),distance));if(l>far+.3){far=l;best=k}if(l>distance*.9)break}
    w.side=best
   }
   w.turn=w.turn===undefined||dt>1?w.side:w.turn+(w.side-w.turn)*(1-Math.exp(-dt*4))
   eye=clearTo(w,target,at(w.turn),distance)
  }else w.side=w.turn=undefined
  if(eye===target)eye=V.mad(target,d,distance*.12)
  if(inCar(w,eye))eye=[eye[0],w.p[1]+1.9,eye[2]]
 }
 if(eye[1]<lead[1]+.25)eye=[eye[0],lead[1]+.25,eye[2]]
 const tight=w.sit||w.front||w.room?0:clamp((2.4-V.len(V.sub(eye,target)))/1.4,0,1)*clamp((w.zoom-.35)/.2,0,1)
 w.over=side+(tight-side)*(1-Math.exp(-dt*5))
 // whoever stands right in front of the lens is left out of the picture
 for(const q of w.group){const l=hypot(q.p[0]-eye[0],q.p[2]-eye[2]),h=eye[1]-q.p[1];q.hide=h>-.2&&h<2.1&&l<(q.hide?.72:.6)}
 return{p:eye,q:lookQ(eye,target),fov:(w.room?62:w.front?38:54+w.up*8)*PI/180}
}
// the next one leads
export function nextLead(w){w.n=(w.n+1)%4;w.trail=[];w.angle=w.front?w.angle:first(w).yaw;return w.n}
