// A short walking trail at any stop, laid out against the actual ground and obstacles.
import {V,Q,clamp} from './gl.js'
import {ground,groundY} from './pilot.js'
import {blockedFoot,touch,warm,track} from './solid.js'
import {hand,key,read,drag} from './input.js'
import {lookQ,hAt} from './fly.js'
import {reserve} from './sim.js'
import {crew} from './crew.js'
const {sin,cos,hypot,atan2,PI}=Math
const dist=(a,b)=>hypot(a[0]-b[0],a[2]-b[2])
function point(x,z){
 if(blockedFoot(x,z))return null
 const y=groundY(x,z)
 return y===null?null:[x,y+.015,z]
}
function offset(p,a,u,v){
 return point(p[0]+cos(a)*u+sin(a)*v,p[2]-sin(a)*u+cos(a)*v)
}
export function parking(car){
 if(hypot(car.x+250,car.z-8500)<310&&!ground(car.x,car.z))car={...car,x:-613,z:9070}
 const center=[car.x,0,car.z]
 warm(center,[0,0,0],true)
 track(center)
 // Prefer a path, lawn or plaza. Use a clear street if necessary.
 for(const broad of [false,true])for(let r=0;r<=96;r+=4){
   const n=Math.max(1,Math.ceil(r*1.25))
   for(let i=0;i<n;i++){
     const a=car.yaw+i*2*PI/n,x=car.x+sin(a)*r,z=car.z+cos(a)*r
     const k=ground(x,z)
     if(!k||!broad&&k<3&&(r||car.y>1))continue
     const p=point(x,z)
     if(!p)continue
     p[1]=Math.max(.035,p[1]+.02)
     for(const turn of [0,PI/2,-PI/2,PI,.785,-.785,2.356,-2.356]){
       const yaw=car.yaw+turn
       if(touch(x,Math.max(.2,p[1]),z,yaw,false))continue
       const group=[[0,5],[-1.04,4.72],[1.06,4.59],[-1.97,4.02]].map(([u,v])=>offset(p,yaw,u,v))
       if(group.some(q=>!q))continue
       const flowers=[]
       for(let j=1;j<=24;j++){
         const b=offset(p,yaw,0,5+j)
         if(!b)break
         if(j%8===0)flowers.push(b)
       }
       if(flowers.length!==3)continue
       return {p,yaw,group:group.map((p,i)=>({p,yaw,phase:i*.27})),flowers,
         found:0,wave:0,front:false,angle:yaw,pitch:.2,zoom:1,trail:[]}
     }
   }
 }
 return null
}
export function startWalk(w){
 crew.walk=w
 reserve(w.p,w.yaw)
}
function clear(w,p){
 if(!p)return false
 const x=p[0]-w.p[0],z=p[2]-w.p[2],s=sin(w.yaw),c=cos(w.yaw)
 return Math.abs(x*c-z*s)>1.48||Math.abs(x*s+z*c)>2.73
}
function move(w,person,x,z){
 const p=person.p
 person.moving=false
 for(const [dx,dz] of [[x,z],[x,0],[0,z]]){
   const len=hypot(dx,dz)
   if(len<.0001)continue
   const q=point(p[0]+dx,p[2]+dz)
   if(!clear(w,q))continue
   person.p=q;person.phase+=len/1.52;person.moving=true
   const d=atan2(dx,dz)-person.yaw
   person.yaw+=atan2(sin(d),cos(d))*.35
   return
 }
}
export function walkStep(w,dt,collect){
 hand.air=false;read(dt)
 w.angle+=drag.dx-(hand.lx||0)*dt*2.4
 w.pitch=clamp(w.pitch+drag.dy+(hand.ly||0)*dt,-.13,.98)
 drag.dx=drag.dy=0
 w.wave=Math.max(0,w.wave-dt)
 const lead=w.group[0],x=hand.x,y=key.KeyW||key.ArrowUp||key.go?1:key.KeyS||key.ArrowDown||key.brake?-1:hand.go-hand.brake+hand.y
 const len=hypot(x,y),speed=hand.nitro||key.ShiftLeft||key.ShiftRight?4.4:2.05
 const yaw=w.angle+(w.front?PI:0),s=sin(yaw),c=cos(yaw),k=speed*dt/Math.max(1,len)
 move(w,lead,(s*y-c*x)*k,(c*y+s*x)*k)
 if(lead.moving){
   w.wave=0
   if(!w.trail.length||dist(w.trail[0],lead.p)>.22){
     w.trail.unshift(lead.p)
     if(w.trail.length>30)w.trail.pop()
   }
 }
 for(let i=1;i<4;i++){
   const person=w.group[i],p=person.p,goal=w.trail[Math.min(w.trail.length-1,i*3)]||lead.p
   const side=i===1?-1.05:i===2?1.12:-1.93
   const target=offset(goal,lead.yaw,side,-.34)
   const to=clear(w,target)?target:goal
   const d=dist(p,to)
   person.moving=false
   if(d>.25){
     const speed=Math.min(5,1.4+d*1.6)*dt/d
     move(w,person,(to[0]-p[0])*speed,(to[2]-p[2])*speed)
   }
   if(!person.moving)person.yaw=lead.yaw
 }
 for(const f of w.flowers)if(!f.taken&&dist(f,lead.p)<1.5){
   f.taken=true;w.found++;collect(w.found)
 }
}
export function walkingCamera(w){
 const a=w.angle+(w.front?PI:0),lead=w.group[0].p
 const target=V.add(lead,[0,w.front?1.25:1.06,0])
 const distance=(w.front?4.6:5.65)*w.zoom
 const d=[-sin(a)*cos(w.pitch),sin(w.pitch),-cos(a)*cos(w.pitch)]
 let eye=target
 for(let i=1;i<=22;i++){
   const q=V.mad(target,d,distance*i/22)
   if(i>2&&hAt(q[0],q[2])>q[1]-.18)break
   eye=q
 }
 return {p:eye,q:lookQ(eye,target),fov:(w.front?38:54)*PI/180}
}
