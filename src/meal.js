// Hands that bring something to the mouth, and where hips go when somebody sits down.
import {Q,M,V} from './gl.js'
import {food} from './room.js'
// b: the bones as they are now, p: where the joints are at rest
export const on=(b,i,p)=>[0,1,2].map(k=>b[i*16+k]*p[0]+b[i*16+4+k]*p[1]+b[i*16+8+k]*p[2]+b[i*16+12+k])
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
const between=(a,b)=>{a=V.norm(a);b=V.norm(b);const c=V.cross(a,b),q=[...c,1+a[0]*b[0]+a[1]*b[1]+a[2]*b[2]],l=Math.hypot(...q)||1;return q.map(v=>v/l)}
const move=p=>M.trs(p,Q.id())
// k: 0 the arm as it was, 1 the middle of the hand at the target, with the fingers pointing along f. Returns the middle of the hand
function reach(b,p,hand,f,k){
 f=V.norm(f);const target=V.mad(hand,f,-.085)
 const s=p[8][0]<0?8:5,sg=Math.sign(p[s][0]),A=on(b,s,p[s]),T=mix(on(b,s+1,p[s+2]),target,k)
 const r1=V.sub(p[s+1],p[s]),r2=V.sub(p[s+2],p[s+1]),l1=V.len(r1),l2=V.len(r2)
 let d=V.sub(T,A),L=V.len(d)
 const top=(l1+l2)*.985
 if(L>top){d=V.mul(d,top/L);L=top}
 const u=V.mul(d,1/L),a=(l1*l1+L*L-l2*l2)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),pole=[sg*.62,-1,-.15],dt=pole[0]*u[0]+pole[1]*u[1]+pole[2]*u[2]
 const n=V.norm(V.sub(pole,V.mul(u,dt))),E=V.add(A,V.add(V.mul(u,a),V.mul(n,h))),W=V.add(A,d),q1=between(r1,V.sub(E,A)),q2=between(r2,V.sub(W,E))
 const put=(i,at,q,c)=>{const m=M.mul(M.trs(at,q),move(c.map(v=>-v))),e=Math.min(1,k*5);for(let j=0;j<16;j++)b[i*16+j]+=(m[j]-b[i*16+j])*e}
 put(s,A,q1,p[s]);put(s+1,E,q2,p[s+1])
 // the wrist bends, so the fingers close around what they hold from the side and from below
 put(s+2,W,between(r2,f),p[s+2])
 return V.mad(W,f,.085)
}
// one bite: up, a moment at the lips, down again, then chewing
const BITE=2.9
export function meal(i,b,p,mouth,world,f){
 const t=f.t-i*.33,c=((t%BITE)+BITE)%BITE,done=Math.floor(Math.max(0,t)/BITE),up=smooth(.05,.75,c)*(1-smooth(1.25,1.95,c)),k=smooth(0,.5,f.t)*(1-smooth(f.n-.6,f.n,f.t)),cup=f.k==='cup'
 const sg=Math.sign((p[8][0]<0?p[8]:p[5])[0]),rest=[mouth[0]+sg*.09,mouth[1]-.31,mouth[2]+.21]
 // the end that is bitten sits right at the lips
 const bite=cup?0:Math.min(.92,(done+(c>1.05?1:0))*.19),goal=cup?[mouth[0],mouth[1]-.035,mouth[2]+.045]:[mouth[0],mouth[1]-.008,mouth[2]+.112-bite*.23]
 const grip=cup?[sg*.040,-.012,.012]:[sg*.012,-.030,.055],up_=cup?[-sg*.55,.15,.62]:[-sg*.60,.42,-.10],low=[-sg*.45,.18,.62]
 const at=reach(b,p,mix(rest,V.add(goal,grip),up),mix(low,up_,up),k)
 if(k>.3){
  const tilt=cup?Q.axis([1,0,0],-.75*up):Q.mul(Q.axis([1,0,0],.10+.22*(1-up)),Q.axis([0,1,0],sg*.25*(1-up)))
  const m=M.mul(world,M.trs(V.sub(at,V.mul(grip,k)),tilt))
  food.push({m,pm:f.pm?.[i]||m,k:f.k,bite:Math.max(.0001,bite)});(f.nm||=[])[i]=m
 }
 return{chew:c>1.3&&c<2.75?.5+.5*Math.sin(c*15):0,open:smooth(.55,.85,c)*(1-smooth(1.0,1.2,c)),on:k}
}
// how high the hips are in the sitting pose, and how far forward; the seat goes under them
const hipOf=(f,p)=>{const o=10*32*216,q=p[0];return[f[o+4]*q[0]+f[o+5]*q[1]+f[o+6]*q[2]+f[o+7],f[o+8]*q[0]+f[o+9]*q[1]+f[o+10]*q[2]+f[o+11]]}
export function seated(q,rig,g=1){const h=hipOf(rig.frames,rig.piv),z=-.03-h[1]*g;return[q.p[0]+Math.sin(q.yaw)*z,q.p[1]+q.sit+.085-h[0]*g,q.p[2]+Math.cos(q.yaw)*z]}
// turn some bones together about a joint
const about=(b,l,c,q)=>{const t=M.mul(M.trs(c,q),move(c.map(v=>-v)));for(const i of l)b.set(M.mul(t,b.slice(i*16,i*16+16)),i*16)}
export const lift=(b,p,a)=>{about(b,[3,4],on(b,3,p[3]),Q.axis([1,0,0],a*.45));about(b,[4],on(b,4,p[4]),Q.axis([1,0,0],a*.55))}
export const knees=(b,p,a)=>{for(const i of [11,14])about(b,[i,i+1,i+2],on(b,i,p[i]),Q.axis([0,1,0],-Math.sign(p[i][0])*a))}
