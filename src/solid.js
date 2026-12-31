// Everything the car must not touch, as numbers: buildings, landmarks, street furniture, trees, traffic, people, boats and birds.
// hit(x,y,z,t) answers one question fast: is the car's place free, t seconds from now? The pilot in pilot.js asks it thousands of times a second.
import{R}from'./render.js';import{G}from'./props.js';import{raw,hAt,boxes}from'./fly.js';import{CARS}from'./cars.js';import{movers}from'./sim.js';import{folkNow}from'./folk.js';import{boatsNow}from'./boats.js';import{bridgeCars}from'./marks.js';import{deckY,deckHit,lo,hi}from'./decks.js';
const TS=256,TN=128,PAD=4,BIN=2,Y0=-4,WORDS=9,floor=Math.floor,hypot=Math.hypot;
// how much room the car wants: sideways from an object, below its wheels, above its wheels
export const ROOM={side:1.75,under:.9,over:1.9,ground:1,roof:2.2,head:1.5};
const tiles=new Map(),key=(x,z)=>(x+512)*1024+z+512;let lk=-1,lt=null;
// buildings: the highest roof within 2 m (not allowed), within 3 m or so (too close) and within 6 m (a bit close)
function heights(tx,tz){const N=TN+2*PAD,a=new Float32Array(N*N);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=raw(tx+i,tz+j),x0=Math.max(0,i*TN+PAD),x1=Math.min(N,(i+1)*TN+PAD),z0=Math.max(0,j*TN+PAD),z1=Math.min(N,(j+1)*TN+PAD);for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)a[z*N+x]=q[(z-PAD-j*TN)*TN+x-PAD-i*TN]}
 const grow=r=>{const b=new Float32Array(N*N),o=new Float32Array(TN*TN);for(let z=0;z<N;z++)for(let x=PAD;x<N-PAD;x++){let m=0;for(let k=-r;k<=r;k++)m=Math.max(m,a[z*N+x+k]);b[z*N+x]=m}for(let z=0;z<TN;z++)for(let x=0;x<TN;x++){let m=0;for(let k=-r;k<=r;k++)m=Math.max(m,b[(z+PAD+k)*N+x+PAD]);o[z*TN+x]=m}return o};
 const wide=()=>{const o=new Float32Array(TN*TN);for(let z=0;z<TN;z++)for(let x=0;x<TN;x++){let m=0;for(let j=-2;j<3;j++){const w=j*j===4?1:2,r=(z+PAD+j)*N+x+PAD;for(let i=-w;i<=w;i++){const v=a[r+i];if(v>m)m=v}}o[z*TN+x]=m}return o};return[grow(1),wide(),grow(3)]}
// while the pilot only imagines a flight, squares that are not ready yet count as empty: working one out would make the picture stumble
let ready=false;export const only=v=>{ready=v};
// a landmark, tree or street object that arrived after the squares were worked out: they are worked out again, around the car first, as it needs them
export function refresh(){tiles.clear();lk=-1;lt=null;L=null;FG=null}
function tileAt(tx,tz){const k=key(tx,tz);if(k===lk)return lt;let t=tiles.get(k);if(!t){if(ready)return null;const[h,w,s]=heights(tx,tz);t={tx,tz,h,w,s,b:null,m:null,o:null};tiles.set(k,t);marksInto(t)}lk=k;lt=t;return t}
// landmarks: which 2 m slices of height are taken in every 2 m square, so the car can fly under a bridge and through the arch
let L=null;export function points(P,I,step,f,thin=0){for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],n=Math.max(1,Math.ceil(Math.max(hypot(ux,uy,uz),hypot(vx,vy,vz),hypot(ux-vx,uy-vy,uz-vz))/step));/* a wire: long, and thinner than a hand */const l=Math.max(hypot(ux,uy,uz),hypot(vx,vy,vz),hypot(ux-vx,uy-vy,uz-vz)),wire=thin&&l>2.5&&hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<thin*l;for(let p=0;p<=n;p++)for(let q=0;q<=n-p;q++)f(P[a]+(ux*p+vx*q)/n,P[a+1]+(uy*p+vy*q)/n,P[a+2]+(uz*p+vz*q)/n,wire)}}
const marks=()=>L||(L=(R.marks||[]).map(m=>({m,done:false})));
// one landmark at a time is turned into squares, ahead of the car
function carve(l){l.done=true;const{g,p,ry,s:sc=1}=l.m,c=Math.cos(ry),s=Math.sin(ry),C=new Map(),H=new Map();/* the autopilot keeps clear of the hangers and stays of a bridge too; the driver's own car is not caught by a wire */points(g.p,g.i,1.1,(x,y,z,wire)=>{x*=sc;y*=sc;z*=sc;const X=p[0]+c*x+s*z,Y=p[1]+y,Z=p[2]-s*x+c*z;if(Y<.4)return;const b=Math.min(WORDS*32-1,floor((Y-Y0)/BIN)),k=(floor(X/2)+32768)*65536+floor(Z/2)+32768;for(const M of wire?[C]:[C,H]){let w=M.get(k);if(!w)M.set(k,w=new Uint32Array(WORDS));w[b>>5]|=1<<(b&31)}},.12);
 const D=new Map();for(const[k,w]of C)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=k+i*65536+j;let d=D.get(q);if(!d)D.set(q,d=new Uint32Array(WORDS));for(let n=0;n<WORDS;n++)d[n]|=w[n]}l.cells=D;l.raw=H;for(const t of tiles.values())put(t,l)}
function put(t,l){if(!l.cells)return;drop(t,l,'cells','b');drop(t,l,'raw','m')}
function drop(t,l,from,to){const x0=t.tx*TN+32768,z0=t.tz*TN+32768,b=l.m.bb;if(b[3]<t.tx*TS-4||b[0]>(t.tx+1)*TS+4||b[5]<t.tz*TS-4||b[2]>(t.tz+1)*TS+4)return;for(const[k,w]of l[from]){const x=floor(k/65536)-x0,z=k%65536-z0;if(x<0||z<0||x>=TN||z>=TN)continue;if(!t[to])t[to]=new Map();const c=z*TN+x,o=t[to].get(c);if(o)for(let n=0;n<WORDS;n++)o[n]|=w[n];else t[to].set(c,w.slice())}}
const marksInto=t=>{for(const l of marks())put(t,l)};
// a prop as a few upright posts: a street lamp is a pole and an arm, not a block
const COL=new Map();function cols(k){let o=COL.get(k);if(o)return o;const g=k in CARS?G[k+'L']:G[k];for(const S of[1.2,1.9,2.7]){const m=new Map();points(g.p,g.i,S*.5,(x,y,z)=>{const a=Math.round(x/S),b=Math.round(z/S),q=a*4096+b;let e=m.get(q);if(!e)m.set(q,e=[a*S,b*S,S*.62,1e9,-1e9]);e[3]=Math.min(e[3],y);e[4]=Math.max(e[4],y)});o=[...m.values()].filter(e=>e[4]>.65);if(o.length<13)break}
 if(o.length>12){let r=0,a=1e9,b=-1e9;for(const e of o){r=Math.max(r,hypot(e[0],e[1]));a=Math.min(a,e[3]);b=Math.max(b,e[4])}o=[[0,0,r,a,b]]}COL.set(k,o);return o}
// fixed objects of one tile, in squares of 4 m
class Bag{constructor(){this.head=new Int32Array(4096).fill(-1);this.next=[];this.d=[]}
 add(x,z,r,a,b){/* x,z inside the tile's own frame */const x0=Math.max(0,floor((x-r)/4)),x1=Math.min(63,floor((x+r)/4)),z0=Math.max(0,floor((z-r)/4)),z1=Math.min(63,floor((z+r)/4));if(x0>63||z0>63||x1<0||z1<0)return;for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const n=this.next.length,c=j*64+i;this.next.push(this.head[c]);this.head[c]=n;this.d.push(x,z,r*r,a,b)}}
 pack(){this.next=new Int32Array(this.next);this.d=new Float32Array(this.d);return this}}
const SKIP=/^(mark|corn2?|ac|rail|stair|tpit|cone|hoop|link)$/;
// what gives way when the driver flies into it himself: things of the street and the small things on roofs. The rest belongs to a building and holds, like the building
export const KNOCK=/^(lamp|park|sig|hyd|bin|mail|news|cone|cart|bike|bench|hoop|flagr|ant|dish|vent|pipe|duct|unit|solar)$/;const TALL=new Map();export const tall=k=>{let h=TALL.get(k);if(h===undefined){h=0;for(const p of cols(k))h=Math.max(h,p[4]);TALL.set(k,h)}return h};
// something was knocked away near here: the objects of these squares are counted again
export function stale(x,z){for(let i=-1;i<2;i+=2)for(let j=-1;j<2;j+=2){const t=tiles.get(key(floor((x+i*12)/TS),floor((z+j*12)/TS)));if(t)t.o=null}}
function fill(t){const o=new Bag(),f=new Bag(),X=t.tx*TS,Z=t.tz*TS;let full=true;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const b=R.lifeBlocks?.get((t.tx+i)+','+(t.tz+j));if(!b)continue;if(!b.L){full=false;continue}for(const k in b.L){if(SKIP.test(k))continue;const q=b.L[k],a=q.a,B=q.bb;if(B[3]<X||B[0]>X+TS||B[5]<Z||B[2]>Z+TS)continue;const C=cols(k);for(let n=0,e=0;n<q.n;n++,e+=8){const x=a[e]-X,z=a[e+2]-Z;if(x<-12||z<-12||x>TS+12||z>TS+12)continue;const c=Math.cos(a[e+3]),s=Math.sin(a[e+3]),y=a[e+1],sy=a[e+5];const car=k in CARS,sx=car?1:a[e+4],sz=car?1:a[e+6],h=car?1:sy;const fix=!car&&!KNOCK.test(k);for(const p of C){const u=p[0]*sx,w=p[1]*sz,px=x+c*u+s*w,pz=z-s*u+c*w,pr=p[2]*Math.max(Math.abs(sx),Math.abs(sz))+ROOM.side,pa=y+p[3]*h-ROOM.over,pb=y+p[4]*h+ROOM.under;o.add(px,pz,pr,pa,pb);if(fix)f.add(px,pz,pr,pa,pb)}}}}
 for(const c of R.treeCells||[]){if(c.bb[3]<X-8||c.bb[0]>X+TS+8||c.bb[5]<Z-8||c.bb[2]>Z+TS+8)continue;c.a.forEach((a,v)=>{const T=R.treeDims[v];for(let e=0;e<a.length;e+=8){const x=a[e]-X,z=a[e+2]-Z;if(x<-9||z<-9||x>TS+9||z>TS+9)continue;const s=(a[e+4]+a[e+6])/2,h=a[e+5];o.add(x,z,T.r*s+.9,T.y0*h-ROOM.over,T.y1*h+.6);o.add(x,z,.3*s+ROOM.side,-9,T.y0*h)}})}
 t.o=o.pack();/* the ones that hold against the driver's own flying */t.f=f.pack();t.full=full}
// ---- what moves: cars, buses, people, boats, gulls. Sorted into squares around the car once per frame; a car's place is worked out a little ahead of time
const MN=64,MC=5,mh=new Int32Array(MN*MN),mn=new Int32Array(24000),md=new Float32Array(24000*8);let mk=0,ox=0,oz=0,live=false,ships=[];
const madd=(x,z,r,a,b,vx,vz,own=0)=>{const reach=r+hypot(vx,vz)*2.4;if(x+reach<ox||z+reach<oz||x-reach>ox+MN*MC||z-reach>oz+MN*MC)return;const steps=vx||vz?6:1;for(let q=0;q<steps;q++){const t=steps>1?(q+.5)*.4:9,X=x+(steps>1?vx*t:0),Z=z+(steps>1?vz*t:0),rr=r+hypot(vx,vz)*(steps>1?.2:0),x0=Math.max(0,floor((X-rr-ox)/MC)),x1=Math.min(MN-1,floor((X+rr-ox)/MC)),z0=Math.max(0,floor((Z-rr-oz)/MC)),z1=Math.min(MN-1,floor((Z+rr-oz)/MC));for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){if(mk>=24000)return;const n=mk++,c=j*MN+i,e=n*8;mn[n]=mh[c];mh[c]=n;md[e]=X;md[e+1]=Z;md[e+2]=rr*rr;md[e+3]=a;md[e+4]=b;md[e+5]=steps>1?q*.4-.02:-1;md[e+6]=steps>1?q*.4+.42:99;md[e+7]=own}}};
// people get more room than things: nobody is flown over closer than a metre and a half
export function track(p){mk=0;mh.fill(-1);ox=p[0]-MN*MC/2;oz=p[2]-MN*MC/2;live=p[1]<16;ships=boatsNow(p,420);if(live){for(const{k,d,n,sp}of movers()){const C=cols(k);for(let i=0,e=0;i<n;i++,e+=8){const x=d[e],z=d[e+2];if(Math.abs(x-p[0])>200||Math.abs(z-p[2])>200)continue;const c=Math.cos(d[e+3]),s=Math.sin(d[e+3]),v=sp[i];for(const q of C)madd(x+c*q[0]+s*q[1],z-s*q[0]+c*q[1],q[2]+ROOM.side,d[e+1]+q[3]-ROOM.over,d[e+1]+q[4]+ROOM.under,s*v,c*v)}}
  const[a,n]=folkNow();for(let i=0,e=0;i<n;i++,e+=9){const x=a[e],z=a[e+2];if(Math.abs(x-p[0])<150&&Math.abs(z-p[2])<150)madd(x,z,2.3,a[e+1]-ROOM.over,a[e+1]+1.95+ROOM.head,0,0,.45)}}
 for(const{d,n}of bridgeCars())for(let i=0,e=0;i<n;i++,e+=8)if(Math.abs(d[e]-p[0])<150&&Math.abs(d[e+2]-p[2])<150&&Math.abs(d[e+1]-p[1])<20)madd(d[e],d[e+2],2.4+ROOM.side,d[e+1]-ROOM.over,d[e+1]+2+ROOM.under,0,0);
 for(const g of ships.gulls||[])if(Math.abs(g[1]-p[1])<40)madd(g[0],g[2],2,g[1]-2.4,g[1]+1.4,g[3],g[4])}
// ---- the one question. 0 = free, 1 building or ground, 2 landmark, 3 street or roof object, tree, 4 something that moves
export let why=0;
export function hit(x,y,z,t=0){const tx=floor(x/TS),tz=floor(z/TS),T=tileAt(tx,tz);if(!T)return y<ROOM.ground-.02?why=1:0;const lx=x-tx*TS,lz=z-tz*TS,c=(lz/2|0)*TN+(lx/2|0),h=T.h[c];if(y<(h>0?h+ROOM.roof:ROOM.ground)-.02)return why=1;
 if(T.b){const w=T.b.get(c);if(w){const a=Math.max(0,floor((y-ROOM.under-Y0)/BIN)),b=floor((y+ROOM.over-Y0)/BIN);for(let i=a;i<=b;i++)if(w[i>>5]>>>(i&31)&1)return why=2}}
 const O=T.o;if(O){let e=O.head[(lz/4|0)*64+(lx/4|0)];while(e>=0){const j=e*5,d=O.d,dx=lx-d[j],dz=lz-d[j+1];if(y<d[j+4]&&y>d[j+3]&&dx*dx+dz*dz<d[j+2])return why=3;e=O.next[e]}}
 if(mk){const i=floor((x-ox)/MC),j=floor((z-oz)/MC);if(i>=0&&j>=0&&i<MN&&j<MN){let e=mh[j*MN+i];while(e>=0){const q=e*8,dx=x-md[q],dz=z-md[q+1];if(t>=md[q+5]&&t<md[q+6]&&y<md[q+4]&&y>md[q+3]&&dx*dx+dz*dz<md[q+2])return why=4;e=mn[e]}}}
 for(const s of ships){const dx=x-s.x-s.d[0]*s.v*t,dz=z-s.z-s.d[1]*s.v*t,u=Math.abs(dx*s.d[0]+dz*s.d[1]),w=Math.abs(dx*s.d[1]-dz*s.d[0]);if(u<s.l+3&&w<s.w+3&&y<s.h+2)return why=4}
 return 0}
// the surface under the car: street, roof or whatever it would come down on
export function floorAt(x,y,z){const tx=floor(x/TS),tz=floor(z/TS),T=tileAt(tx,tz);if(!T)return ROOM.ground;const h=T.h[((z-tz*TS)/2|0)*TN+((x-tx*TS)/2|0)],g=h>0?h+ROOM.roof:ROOM.ground,d=deckY(x,z,y,.6);return d===null?g:Math.max(g,d+ROOM.ground)}
// how close to a wall: 0 plenty of room, 1 a bit close, 2 too close for comfort
export function close(x,y,z){const tx=floor(x/TS),tz=floor(z/TS),T=tileAt(tx,tz);if(!T)return 0;const c=((z-tz*TS)/2|0)*TN+((x-tx*TS)/2|0);return T.w[c]>y-1.5?2:T.s[c]>y-1.5?1:0}
// the last check, with the car's real outline: would it actually touch something here?
const CW=1.05,CL=2.3,CH=1.35,OUT=[[CW,CL],[CW,0],[CW,-CL],[0,-CL],[-CW,-CL],[-CW,0],[-CW,CL],[0,CL],[0,0]];
/* hard: only what holds against the driver himself, buildings, landmarks and what is fixed to them */export function touch(x,y,z,yaw,hard){const c=Math.cos(yaw),s=Math.sin(yaw);/* the driver's own wheels go right down onto the road */if(y<(hard?.02:.12))return why=1;/* the driver's own car keeps a hand's breadth from a wall */const m=hard?1.25:1;for(const[u0,v0]of OUT){const u=u0*m,v=v0*m,X=x+u*c+v*s,Z=z-u*s+v*c;if(hAt(X,Z)>y-.15)return why=1;/* a bridge: its road, rails and piers as exact numbers; the coarse squares only count above and below them */if(deckHit(X,Z,y,y+CH))return why=2;const tx=floor(X/TS),tz=floor(Z/TS),T=tileAt(tx,tz);if(T.m){const w=T.m.get(((Z-tz*TS)/2|0)*TN+((X-tx*TS)/2|0));if(w){const a=Math.max(0,floor((y-Y0)/BIN)),b=floor((y+CH-Y0)/BIN);for(let i=a;i<=b;i++)if(w[i>>5]>>>(i&31)&1){const c=Y0+i*BIN;if(c+BIN>lo&&c<hi)continue;return why=2}}}}
 const near=(dx,dz,r)=>{const u=Math.max(0,Math.abs(dx*c-dz*s)-CW),v=Math.max(0,Math.abs(dx*s+dz*c)-CL);return u*u+v*v<r*r};
 for(let i=-1;i<2;i+=2)for(let j=-1;j<2;j+=2){const X=x+i*2,Z=z+j*2,tx=floor(X/TS),tz=floor(Z/TS),Tl=tileAt(tx,tz),/* nothing of the street holds the driver, only walls */O=hard?null:Tl.o;if(!O)continue;const lx=x-tx*TS,lz=z-tz*TS;let e=O.head[((Z-tz*TS)/4|0)*64+((X-tx*TS)/4|0)];while(e>=0){const k=e*5,d=O.d;if(y<d[k+4]-ROOM.under+.1&&y+CH>d[k+3]+ROOM.over-.1&&near(lx-d[k],lz-d[k+1],Math.max(.15,Math.sqrt(d[k+2])-ROOM.side+.1)))return why=3;e=O.next[e]}}
 if(mk&&!hard)for(let i=-1;i<2;i+=2)for(let j=-1;j<2;j+=2){const a=floor((x+i*2-ox)/MC),b=floor((z+j*2-oz)/MC);if(a<0||b<0||a>=MN||b>=MN)continue;let e=mh[b*MN+a];while(e>=0){const q=e*8;if(md[q+5]<=0&&y<md[q+4]-(md[q+7]?ROOM.head:ROOM.under)+.1&&y+CH>md[q+3]+ROOM.over-.1&&near(x-md[q],z-md[q+1],md[q+7]||.2))return why=4;e=mn[e]}}
 return 0}
// the highest roof within about seven metres
export function roofAt(x,z){const tx=floor(x/TS),tz=floor(z/TS),T=tileAt(tx,tz);if(!T)return farAt(x,z);return T.s[((z-tz*TS)/2|0)*TN+((x-tx*TS)/2|0)]}
// the whole city in rough strokes: the highest thing in and around every 32 m square, for a fast car that has to look kilometres ahead
const FC=32,FX=-5200,FZ=-18000,FW=350,FH=910;let FG=null;function rough(){FG=new Float32Array(FW*FH);const add=(h,a,b,c,d,m=16)=>{const x0=Math.max(0,floor((a-m-FX)/FC)),x1=Math.min(FW-1,floor((c+m-FX)/FC)),z0=Math.max(0,floor((b-m-FZ)/FC)),z1=Math.min(FH-1,floor((d+m-FZ)/FC));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const i=z*FW+x;if(FG[i]<h)FG[i]=h}};boxes(add);for(const m of R.marks||[]){const b=m.bb;add(b[4],b[0],b[2],b[3],b[5])}for(const c of R.treeCells||[])add(18,c.bb[0],c.bb[2],c.bb[3],c.bb[5],0)}
export function farAt(x,z){if(!FG)rough();const i=floor((x-FX)/FC),j=floor((z-FZ)/FC);return i<0||j<0||i>=FW||j>=FH?0:FG[j*FW+i]}
// get the neighbourhood ready a little at a time, always ahead of the car: at most one job per frame
export function warm(p,f=[0,0,0],all,v=0){const a=Math.min(560,Math.max(120,v*1.7)),cx=floor((p[0]+f[0]*a)/TS),cz=floor((p[2]+f[2]*a)/TS);let n=0;for(const l of marks()){const b=l.m.bb;if(!l.done&&p[0]>b[0]-900&&p[0]<b[3]+900&&p[2]>b[2]-900&&p[2]<b[5]+900){carve(l);if(!all)return 1;n++}}
 for(let r=0;r<3;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const k=key(cx+i,cz+j);let t=tiles.get(k);if(!t){if(!all){if(raw(cx+i,cz+j,true))return 1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(raw(cx+i+a,cz+j+b,true))return 1}t=tileAt(cx+i,cz+j);if(!all)return 1;n++}if(r<2&&(!t.o||!t.full&&performance.now()-(t.at||0)>700)){fill(t);t.at=performance.now();if(!all)return 1;n++}}
 if(tiles.size>90)for(const[k,t]of tiles)if(hypot(t.tx-cx,t.tz-cz)>6){tiles.delete(k);lk=-1}return n}

// The same obstacle bins as the pilot, with shoulder clearance instead of wings. y: how high the feet are
export function blockedFoot(x,z,y=0){
 const tx=floor(x/TS),tz=floor(z/TS),T=tileAt(tx,tz)
 if(!T||hAt(x,z)>y+.45)return true
 if(deckHit(x,z,y+.5,y+1.8,true))return true
 const l=lo,h=hi,u=x-tx*TS,v=z-tz*TS
 const w=T.m?.get((v/2|0)*TN+(u/2|0))
 if(w)for(let i=Math.max(0,floor((y+.22-Y0)/BIN));i<=floor((y+1.82-Y0)/BIN);i++)if(w[i>>5]>>>(i&31)&1){const c=Y0+i*BIN;if(c+BIN>l&&c<h)continue;return true}
 const o=T.o
 if(o)for(let e=o.head[(v/4|0)*64+(u/4|0)];e>=0;e=o.next[e]){
   const i=e*5,r=Math.max(.42,Math.sqrt(o.d[i+2])-ROOM.side+.28)
   if(o.d[i+3]+ROOM.over<y+1.7&&o.d[i+4]-ROOM.under>y+.3&&(u-o.d[i])**2+(v-o.d[i+1])**2<r*r)return true
 }
 return false
}
