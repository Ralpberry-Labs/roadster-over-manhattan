// The pilot. It turns what the driver wants into how the car moves, and looks a few seconds ahead all the time,
// so the car never touches anything, whoever is steering: you or the autopilot. It flies like an aircraft: it leans first and
// then turns, it starts to give way long before it has to, and when it is fast it rises over the towers the way a jet follows the ground.
import{clamp,ss}from'./gl.js';import{hit,floorAt,close,roofAt,touch,why,farAt,ROOM,only}from'./solid.js';import{reserve,busy,berths}from'./sim.js';import{folkNow}from'./folk.js';import{hAt}from'./fly.js';
const PI=Math.PI,exp=Math.exp,sin=Math.sin,cos=Math.cos,abs=Math.abs,hypot=Math.hypot,sqrt=Math.sqrt,atan2=Math.atan2,D=PI/180;
export const wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
export const PACE=60,BACK=-8,STOP=30,EDGE=[-3600,4300,-14600,10200],TOP=1500;
// how fast the car can turn (radians a second) and climb (metres a second) at a given speed
export const rate=v=>1.55/(1+abs(v)/34),rise=v=>13+abs(v)*.2;
// with a driver at the wheel it turns much harder, above all when it is fast: quick enough for a street corner
export const wheel=v=>2/(1+abs(v)/95);
// turning and climbing are springs without a bounce: they set off softly, arrive softly, and never jerk. A calm pair for everyday, a quick one for when it matters
const KW=[7,10.5],KU=[4.6,8.5],row=h=>[h,exp(-KW[0]*h),exp(-KW[1]*h),exp(-KU[0]*h),exp(-KU[1]*h),1-exp(-5*h),1-exp(-12*h)],ROWS=[1/72,1/60,.021,.027,.035,.045,.057,.072,.09,.11].map(row),step=h=>{let i=0;while(i<9&&ROWS[i+1][0]<=h)i++;return ROWS[i]};
// one short step of the car. The same few lines move the real car and every imagined one, so what the pilot foresees is what happens
function move(q,wt,yt,vt,r,push,stop){const h=r[0],k=q.k,m=q.hand,R=m?wheel(q.v):1.55/(1+abs(q.v)/34)*q.ag,kw=m?KW[1]:KW[k],ku=KU[k];wt=wt>R?R:wt<-R?-R:wt;let X=(m?22:10*q.ag)/kw,x=q.w-wt;x=x>X?X:x<-X?-X:x;let t=(q.wa+kw*x)*h,e=r[m?2:1+k];q.wa=(q.wa-kw*t)*e;q.w+=(x+t)*e-x;
 let a=(vt-q.v)*1.5;a=a>push?push:a<-stop?-stop:a;q.a+=(a-q.a)*(abs(a)>25?r[6]:r[5]);q.v+=q.a*h;
 // the street and the roofs push back softly: the last metres of a descent get slower and slower
 const up=q.y-floorAt(q.x,q.y,q.z);let lim=up>9?-sqrt(52*up)*.72:-up*1.7;if(lim>4)lim=4;/* close beside a wall the map already tells the height of its roof: that is no floor, and must not lift the driver up the house */if(m&&!q.in&&up<-1.5)lim=-4;if(yt<lim)yt=lim;X=2*q.uu*q.ag/ku;x=q.u-yt;x=x>X?X:x<-X?-X:x;t=(q.ua+ku*x)*h;e=r[3+k];q.ua=(q.ua-ku*t)*e;q.u+=(x+t)*e-x;if(q.u<lim){q.u+=46*h;if(q.u>lim)q.u=lim;if(q.ua<0)q.ua=0}
 q.yaw+=q.w*h;q.x+=sin(q.yaw)*q.v*h;q.z+=cos(q.yaw)*q.v*h;q.y+=q.u*h}
// ---- the route the autopilot follows: points every two metres with a comfortable speed for each
export class Route{constructor(path,speed){const P=[];let l=null,acc=0;for(let t=0;t<path.D;t+=.02){const p=path.raw(t);if(l){const d=hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]);acc+=d;if(acc<2){l=p;continue}acc-=2}P.push([p[0],p[1],p[2],speed(path.sp(t))]);l=p}
  // round the corners off
  const n=P.length;let A=P;for(let k=0;k<5;k++)A=A.map((_,i)=>[0,1,2].map(j=>{let s=0;for(let o=-3;o<4;o++)s+=A[(i+o+n)%n][j];return s/7}).concat(A[i][3]));
  this.n=n;this.x=new Float32Array(n);this.y=new Float32Array(n);this.z=new Float32Array(n);this.v=new Float32Array(n);A.forEach((p,i)=>{this.x[i]=p[0];this.y[i]=p[1];this.z[i]=p[2];this.v[i]=p[3]});
  // slower in bends, and never a jerk: gentle on the gas, gentle on the brake
  for(let i=0;i<n;i++){const a=(i-6+n)%n,b=(i+6)%n,h0=atan2(this.x[i]-this.x[a],this.z[i]-this.z[a]),h1=atan2(this.x[b]-this.x[i],this.z[b]-this.z[i]),k=abs(wrap(h1-h0))/12;const g=abs(this.y[b]-this.y[a])/24;this.v[i]=Math.min(this.v[i],Math.max(9,sqrt(7.5/Math.max(k,1e-4))),g>.16?Math.max(10,9.5/(g-.15)):99)}
  for(let r=0;r<2;r++){for(let i=0;i<n*1.2;i++){const a=i%n,b=(i+1)%n;this.v[b]=Math.min(this.v[b],sqrt(this.v[a]**2+2*2.6*2))}for(let i=Math.floor(n*1.2);i>0;i--){const a=i%n,b=(i-1)%n;this.v[b]=Math.min(this.v[b],sqrt(this.v[a]**2+2*3.4*2))}}}
 // the best place to join, from wherever the car is: near, and going the same way
 find(q){let b=0,bd=1e9;for(let i=0;i<this.n;i+=3){const j=(i+8)%this.n,d=hypot(this.x[i]-q.x,(this.y[i]-q.y)*1.2,this.z[i]-q.z)+abs(wrap(atan2(this.x[j]-this.x[i],this.z[j]-this.z[i])-q.yaw))*28;if(d<bd){bd=d;b=i}}return b}
 // follow along: the nearest point just ahead of the last one
 near(i,q,w=70){let b=i,bd=1e18;for(let k=-8;k<=w;k++){const j=(i+k+this.n)%this.n,d=(this.x[j]-q.x)**2+(this.y[j]-q.y)**2*.5+(this.z[j]-q.z)**2;if(d<bd){bd=d;b=j}}this.off=sqrt(bd);return b}
 steer(q,i,o){const n=this.n,L=clamp(abs(q.v)*1.15,12,58),j=(i+(L/2|0))%n,dx=this.x[j]-q.x,dz=this.z[j]-q.z,e=wrap(atan2(dx,dz)-q.yaw),k=(i+(abs(q.v)*.6|0)+2)%n;
  o.w=abs(e)>1.4?Math.sign(e)*9:2*Math.max(q.v,7)*sin(e)/Math.max(L,hypot(dx,dz)*.8);const l=hypot(dx,dz),T=1.1+Math.max(0,l-L)/40,R=rise(q.v)*.8;let y=this.y[k];
  /* still far from the route: fly there above the roofs */if(this.off>45){const g=Math.min(l,240);for(let d=0;d<=g;d+=16)y=Math.max(y,roofAt(q.x+dx/l*d,q.z+dz/l*d)+9)}
  o.y=clamp((y-q.y)/(y>this.y[k]?1.1:T),-R,R);o.h=q.yaw+e;return o}}
// ---- looking ahead
const q={hand:false,x:0,y:0,z:0,yaw:0,w:0,wa:0,v:0,a:0,u:0,ua:0,ag:1,uu:15,k:0},O={w:0,y:0,h:0},res={t:0,d:0,out:0,near:0};
export const stats={looks:0,plans:0,dodges:0,hard:0,last:null,edge:0,way:0};
// how fast to go while still turning towards a new heading: nearly on the spot at first, then away
const crawl=e=>14*Math.max(0,1-abs(e)/.8),AG=[1,1.4],GW=[2.2,3.3];
// kind 0: keep turning and climbing like this. 1: turn to heading A and go on. 2: follow the route. 3: brake, turn on the spot, then go. quick: with everything the car has
function look(s,kind,quick,A,B,tv,T,push,route,ri){stats.looks++;q.x=s.x;q.y=s.y;q.z=s.z;q.yaw=s.yaw;q.w=s.w;q.wa=s.wa;q.v=s.v;q.a=s.a;q.u=s.u;q.ua=s.ua;q.uu=s.uu;q.k=quick;q.ag=AG[quick];const gw=GW[quick];let t=0,d=0,near=0,prog=0,inside=hit(q.x,q.y,q.z,0);res.out=0;
 while(t<T){const sp=hypot(q.v,q.u),r=step((t<1.1?1.9:3)/Math.max(1,sp)),h=r[0];let w=A,y=B,g=tv;if(kind&1){const e=wrap(A-q.yaw);w=e*gw;if(kind===3)g=crawl(e)}else if(kind===2){const i=(ri+(prog/2|0))%route.n;route.steer(q,i,O);w=O.w;y=O.y;g=B*route.v[(i+6)%route.n]}
  const x0=q.x,y0=q.y,z0=q.z;move(q,w,y,g,r,push,kind===3?STOP:22);t+=h;const l=hypot(q.x-x0,q.y-y0,q.z-z0);prog+=l;
  if(hit(q.x,q.y,q.z,t)){if(!inside)break;res.out=t}else{inside=0;d+=l}near+=close(q.x,q.y,q.z)*h}
 res.t=inside?0:t>T?T:t;res.d=d;res.near=near/T;return res}
const HD=[-150,-110,-80,-56,-38,-25,-15,-7,0,7,15,25,38,56,80,110,150].map(a=>a*D),NH=HD.length,CL=[-1,-.6,-.28,0,.28,.55,1],NC=CL.length,NN=NH*NC,LV=new Float64Array(NC),ST=new Float64Array(NN),OR=new Int32Array(NN),set=()=>({J:new Float64Array(NN),T:new Float64Array(NN),D:new Float64Array(NN),b:-1,j:1e9}),SET=[set(),set(),set()];
let last={on:0,h:0,c:0,k:0},av={g:0,w:0,y:0};export const calm=()=>{last={on:0,h:0,c:0,k:0};av={g:0,w:0,y:0};way.on=0;way.t=0};
// ---- fast: rise in good time over everything that lies ahead, always just as steeply as it takes
function over(s,wt){const v=Math.max(s.v,1),n=Math.min(170,v*7/28|0),dt=28/v;let x=s.x,z=s.z,h=s.yaw,w=s.w,t=0,U=-1e9;for(let i=0;i<n;i++){t+=dt;w+=(wt-w)*Math.min(1,dt*4);h+=w*dt;x+=sin(h)*28;z+=cos(h)*28;const y=farAt(x,z);if(y>0){const u=(y+16-s.y)/Math.max(.4,t-.55);if(u>U)U=u}}return U-(1-ss(135,180,s.v))*90}
// ---- the end of the world: in good time it leans into a wide turn and comes back. Says how to turn, and how fast it may still go
const ed={w:0,v:1e9};let side=0;function edge(s){const hx=sin(s.yaw),hz=cos(s.yaw),r=s.v*s.v/44+40;let m=0,W=0,V=1e9;for(let i=0;i<4;i++){const nx=i<2?i*2-1:0,nz=i<2?0:i*2-5,d=i<2?abs(EDGE[i]-s.x):abs(EDGE[i]-s.z),out=i<2?(EDGE[i]-s.x)*nx<0:(EDGE[i]-s.z)*nz<0,c=hx*nx+hz*nz;if(c<-.05&&!out)continue;const need=(1-sqrt(Math.max(0,1-c*Math.max(c,0))))*r+90+s.v*.5,room=out?0:d,k=need-room;V=Math.min(V,sqrt(44*Math.max(30,room-60)/Math.max(.06,c>0?1-sqrt(1-c*c):.06)));if(k>0&&(c>-.05||out)&&k>m){m=k;const g=cos(s.yaw)*nx-sin(s.yaw)*nz;/* nearly head-on it takes the side with more room and stays with it */if(!side)side=abs(g)>.15?-Math.sign(g):(i<2?-Math.sign((EDGE[2]+EDGE[3])/2-s.z)*nx:Math.sign((EDGE[0]+EDGE[1])/2-s.x)*nz)||1;W=side}}
 if(!m)side=0;ed.w=W;ed.v=V;return ed}
// ---- the way down: over roofs or trees the car looks for the nearest street, turns in like an aircraft lining up with its runway, and sinks between the houses
let grid=null,soil=null;const GS=128;const way={on:0,t:0,x:0,z:0,dx:0,dz:1,p:0,w:0,up:0};
// what lies at a point: 1 bare land, 2 road, 3 pavement and yards, 4 grass, 5 paths and squares, 6 piers, 0 water; and how high that is
const YH=[0,-.06,0,.15,-.02,.15,.03];
function index(city){soil=new Map();soil.big=[];for(const[k,f,H]of city.ground){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<f.length;i+=2){a=Math.min(a,f[i]);b=Math.max(b,f[i]);c=Math.min(c,f[i+1]);d=Math.max(d,f[i+1])}const g={k,f,e:[...(H||[]),f.length/2],a,b,c,d};if((b-a)*(d-c)>4e6){soil.big.push(g);continue}for(let i=Math.floor(a/GS);i<=Math.floor(b/GS);i++)for(let j=Math.floor(c/GS);j<=Math.floor(d/GS);j++){const n=i*4096+j;let o=soil.get(n);if(!o)soil.set(n,o=[]);o.push(g)}}}
const inside=(g,x,z)=>{if(x<g.a||x>g.b||z<g.c||z>g.d)return false;let c=false,b=0;for(const n of g.e){for(let i=b,j=n-1;i<n;j=i++){const zi=g.f[i*2+1],zj=g.f[j*2+1];if((zi>z)!==(zj>z)&&x<(g.f[j*2]-g.f[i*2])*(z-zi)/(zj-zi)+g.f[i*2])c=!c}b=n}return c};
export function ground(x,z){let k=0;for(const g of soil.get(Math.floor(x/GS)*4096+Math.floor(z/GS))||[])if((!k||YH[g.k]>YH[k])&&inside(g,x,z))k=g.k;if(!k)for(const g of soil.big)if((!k||k===1)&&inside(g,x,z))k=g.k;return k}
export const groundY=(x,z)=>{const k=ground(x,z);return k?YH[k]:null};
export function streets(city){index(city);grid=new Map();for(const e of city.E)if(e.w>=6.5&&!e.hw)for(let i=1;i<e.p.length;i++){const[a,b]=[e.p[i-1],e.p[i]],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<6)continue;const g=[a[0],a[1],(b[0]-a[0])/l,(b[1]-a[1])/l,l,e.w];for(let d=0;;d+=60){const t=Math.min(d,l),k=Math.floor((a[0]+g[2]*t)/GS)*4096+Math.floor((a[1]+g[3]*t)/GS);let c=grid.get(k);if(!c)grid.set(k,c=new Set());c.add(g);if(t===l)break}}}
// can the car sink here, from this height to just above the traffic?
const shaft=(x,y,z)=>{if(floorAt(x,y,z)>ROOM.ground)return false;for(let h=Math.min(y,64);h>5;h-=3)if(hit(x,h,z,9))return false;return true};
// and is the last bit free as well: no parked car, stall or low branch right below?
const clear=(x,y,z)=>{if(!shaft(x,y,z))return false;for(let h=Math.min(y,5);h>1;h-=1.1)if(hit(x,h,z,9))return false;return!hit(x,1.02,z,9)};
function lane(s,v,far,strict){const hx=sin(s.yaw),hz=cos(s.yaw),ax=s.x+hx*v*1.2,az=s.z+hz*v*1.2,slow=v<9,r=v*v/30+8,cx=Math.floor(ax/GS),cz=Math.floor(az/GS);let bj=1e9,B=null,n=0;const seen=new Set();for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){const c=grid.get((cx+i)*4096+cz+j);if(c)for(const g of c){if(seen.has(g))continue;seen.add(g);
   for(let f=slow?-1:1;f<2;f+=2){let dx=g[2]*f,dz=g[3]*f;if(!slow&&dx*hx+dz*hz<0){dx=-dx;dz=-dz}const c=(s.x-g[0])*dz-(s.z-g[1])*dx,e=abs(wrap(atan2(dx,dz)-s.yaw)),al=(s.x-g[0])*g[2]+(s.z-g[1])*g[3];if(abs(c)>far)continue;
    const L=slow?0:1.6*sqrt(abs(c)*r)+r*e*.8,m=al+L*(dx*g[2]+dz*g[3]),off=Math.max(0,-m,m-g[4]);let J=abs(c)+off*1.2+e*(slow?6:22+v*.7)-g[5]*.6;if(way.on&&abs(dx*way.dx+dz*way.dz)>.97&&abs((g[0]-way.x)*way.dz-(g[1]-way.z)*way.dx)<4)J-=26;if(J>bj)continue;
    if(strict&&(e>.42||abs(c)>g[5]*.5+3||off>10))continue;const t=clamp(m,0,g[4]),X=g[0]+g[2]*t,Z=g[1]+g[3]*t;let ok=0,N=slow?1:6;if(++n>90)break;for(let k=0;k<N;k++)if(!hit(X+dx*k*13,11,Z+dz*k*13,9)&&(k||slow!==true||shaft(X,s.y,Z)))ok++;J+=(N-ok)*(slow?1e6:26);if(ok&&J<bj){bj=J;B=[X,Z,dx,dz,g[5]]}}}}
 return B}
// standing or slow: the nearest way down that can be reached in a straight line, at this height or, out of a courtyard, a little higher. Gives where, and at which height
function out(s,shaft){let J=300,B=null;for(let k=0,y=s.y;k<36&&(y-s.y)*1.4<J;k++,y+=k<5?3:7){if(k&&hit(s.x,y,s.z,9))break;for(let a=0;a<32;a++){const t=s.yaw+(a&1?-1:1)*((a+1)>>1)*PI/16,dx=sin(t),dz=cos(t);for(let r=3;r<130&&r+(y-s.y)*1.4<J;r+=3){const x=s.x+dx*r,z=s.z+dz*r;if(hit(x,y,z,9))break;if(shaft(x,y,z)&&shaft(x+dx*2.6,y,z+dz*2.6)&&shaft(x+dz*2,y,z-dx*2)&&shaft(x-dz*2,y,z+dx*2)){J=r+(y-s.y)*1.4;B=[x,z,y];break}}}}return B}
const across=(s,x,z,y)=>{const dx=x-s.x,dz=z-s.z,n=Math.ceil(hypot(dx,dz)/3);for(let i=0;i<=n;i++)if(hit(s.x+dx*i/n,y,s.z+dz*i/n,9))return false;return true};
function descend(s,want,dt,o){const v=Math.max(0,s.v),hx=sin(s.yaw),hz=cos(s.yaw);way.t-=dt;if(way.t<=0){way.t=.25;const T=Math.min(3,1+s.y/40);let free=v<6?clear(s.x,s.y,s.z):shaft(s.x,s.y,s.z);if(free&&v>6)for(let t=.4;t<T;t+=.35)if(hit(s.x+hx*v*t,Math.min(s.y,12),s.z+hz*v*t,9)){free=false;break}
  if(free){way.on=way.up=0}else{const o=v<14?out(s,clear)||out(s,shaft):null,B=o||lane(s,v,v<9?170:260);way.up=0;if(o){way.on=1;way.p=1;way.x=o[0];way.z=o[1];/* it stays at the height where the way is free, unless it is free further down as well */if(o[2]>s.y)way.up=o[2]+1.5;else if(!across(s,o[0],o[1],Math.max(4,s.y-12)))way.up=s.y}else if(B){way.on=1;way.p=0;way.x=B[0];way.z=B[1];way.dx=B[2];way.dz=B[3];way.w=B[4]}else way.on=0}}
 if(!way.on)return false;stats.way++;let H,c;if(way.p){const dx=way.x-s.x,dz=way.z-s.z;c=hypot(dx,dz);H=c>1.2?atan2(dx,dz):s.yaw}else{c=(s.x-way.x)*way.dz-(s.z-way.z)*way.dx;const p=atan2(way.dx,way.dz);H=p-clamp(c/(7+.9*v),-1.25,1.25);
   /* going slowly it heads straight for the spot */if(v<9&&abs(c)>5){const dx=way.x-s.x,dz=way.z-s.z;if(hypot(dx,dz)>6)H=atan2(dx,dz)}c=abs(c)}
 const e=wrap(H-s.yaw);o.w=e*2.2;o.h=H;/* only as fast as the curve into the street allows */if(want.v<14)o.v=c>1.5?clamp(6+c*.36,7,28)*Math.max(.12,1-abs(e)/1.5):0;else o.v=Math.min(want.v,sqrt(30*Math.max(45,1.3*c+70*abs(e)))+(c<4&&abs(e)<.2?99:0));return true}
// between the houses, with the wheel let go, it keeps to the middle of the street by itself
const ln={t:0,B:null};function keep(s,dt){ln.t-=dt;if(ln.t<=0){ln.t=.3;ln.B=s.v>9&&s.y<Math.max(roofAt(s.x+18*cos(s.yaw),s.z-18*sin(s.yaw)),roofAt(s.x-18*cos(s.yaw),s.z+18*sin(s.yaw)))+4?lane(s,s.v,22,true):null}const B=ln.B;if(!B)return 0;const c=(s.x-B[0])*B[3]-(s.z-B[1])*B[2];return clamp(wrap(atan2(B[2],B[3])-clamp(c/(14+1.1*s.v),-.5,.5)-s.yaw)*1.5,-.32,.32)}
const G={w:0,h:0,v:0};
// ---- landing. Hold Down and it goes all the way: above the street the car picks a free place on a lane (or a lawn, a path, a square), glides over to it,
// waits until nobody is in it, and sets its wheels down. Traffic waits behind it and people stop a few steps away (reserve in sim.js); it never sinks while somebody is close
export const land={on:0,x:0,y:0,z:0,yaw:0,rest:0,t:0,w:0,none:0,nx:1e9,nz:0,just:false,hold:0,vx:0,vz:0,c0:0,h0:0};const REST=.02,HOVER=5.2,HIGH=70;
// nobody within m metres of the car's outline
const alone=(x,z,dx,dz,m)=>{const[a,n]=folkNow();for(let i=0,e=0;i<n;i++,e+=9){const X=a[e]-x,Z=a[e+2]-z;if(X>9||X<-9||Z>9||Z<-9||a[e+1]>4)continue;const u=Math.max(0,abs(X*dz-Z*dx)-1.05),v=Math.max(0,abs(X*dx+Z*dz)-2.3);if(u*u+v*v<m*m)return false}return true};
const fits=(x,z,dx,dz,y)=>{const q=touch(x,.22,z,atan2(dx,dz));if(q&&q!==4)return false;for(const k of[0,1.9,-1.9])if(!shaft(x+dx*k,Math.min(y,HIGH),z+dz*k))return false;return alone(x,z,dx,dz,2.8)};
// the glide: across as fast as it can still stop, down along a line, then straight down, slower and slower. Says whether it is right above its place
function glide(s,L,dt,wait){const dx=L.x-s.x,dz=L.z-s.z,c=hypot(dx,dz),e=wrap((c>7?atan2(dx,dz):L.yaw)-s.yaw),g=c>.01?Math.min(12,sqrt(6*c),c*1.7)/c:0;let ax=(dx*g-L.vx)*3.2,az=(dz*g-L.vz)*3.2;const m=hypot(ax,az);if(m>8){ax*=8/m;az*=8/m}
 L.vx+=ax*dt;L.vz+=az*dt;s.x+=L.vx*dt;s.z+=L.vz*dt;s.w+=(clamp(e*2.2,-1.5,1.5)-s.w)*(1-exp(-dt*6));s.yaw+=s.w*dt;s.v=L.vx*sin(s.yaw)+L.vz*cos(s.yaw);const near=c<.5&&abs(wrap(L.yaw-s.yaw))<.14,h=s.y-L.y,stay=wait&&near&&h<HOVER+1&&wait(s);
 const vt=near&&!stay?-clamp(.32+h*.8,.32,15):near?clamp((HOVER-h)*1.3,-3,h<1.3?1.2:3):L.c0?clamp((Math.min(L.h0,HOVER+Math.max(0,L.h0-HOVER)*clamp(c/L.c0))-s.y)*2.4,-15,4):0;s.u+=(vt-s.u)*(1-exp(-dt*5));s.y+=s.u*dt;return near}
// the same in thought, ahead of time: would the car, a good step wider and lower than it is, touch a wall, a ledge, a tree or a lamp on the way?
const wide=(x,y,z,yaw)=>{const c=cos(yaw),q=sin(yaw),t=touch(x,y,z,yaw);if(t&&t!==4)return true;for(const[u,v]of[[2.1,3.4],[2.1,0],[2.1,-3.4],[-2.1,3.4],[-2.1,0],[-2.1,-3.4],[0,3.4],[0,-3.4]])if(hAt(x+u*c+v*q,z-u*q+v*c)>y-1.8)return true;return false};
function rehearse(s,b){const q={x:s.x,y:s.y,z:s.z,yaw:s.yaw,w:s.w,v:s.v,u:s.u},l={x:b[0],z:b[1],yaw:b[2],y:b[3],vx:sin(s.yaw)*s.v,vz:cos(s.yaw)*s.v,c0:b[4],h0:s.y};for(let t=0,n=0;t<16;t+=1/20,n++){const near=glide(q,l,1/20);if(near&&q.y<b[3]+3)return true;if(n>8&&wide(q.x,q.y,q.z,q.yaw))return false}return false}
// first sinking all the way, else across at this height and then down
const plan=(s,b)=>{const c=Math.max(1,hypot(b[0]-s.x,b[1]-s.z));for(const w of s.y>HOVER+3?[c,0]:[c]){b[4]=w;if(rehearse(s,b))return b}return null};
// down means down: right here, on whatever lies below, a step to the side at most. The only question is whether anything or anybody is in the way
const free=(x,y,z,yaw,g)=>{for(let h=Math.min(y,40);h>g+.3;h-=1.4)if(touch(x,h,z,yaw))return false;return!touch(x,g+.22,z,yaw)};
function here(s){const hx=sin(s.yaw),hz=cos(s.yaw),G=ground(s.x,s.z);if(!G)return null;const y=YH[G];for(const[u,v]of[[0,0],[1.6,0],[-1.6,0],[0,2.6],[0,-2.6],[3.2,0],[-3.2,0],[0,5.2],[0,-5.2],[3.2,5.2],[-3.2,5.2],[3.2,-5.2],[-3.2,-5.2]]){const x=s.x+hz*u+hx*v,z=s.z-hx*u+hz*v,g=ground(x,z);if(!g||abs(YH[g]-y)>.2||hypot(x-land.nx,z-land.nz)<4)continue;if(free(x,s.y,z,s.yaw,YH[g])&&alone(x,z,hx,hz,1.4)){const b=[x,z,s.yaw,YH[g],0];return plan(s,b)||b}}return null}
function choose(s){const hx=sin(s.yaw),hz=cos(s.yaw),v=Math.max(0,s.v),go=v*v/14+v*.3;let n=0,m=0;{const b=here(s);if(b)return b}for(const[,x,z,dx,dz]of berths(s.x+hx*go,s.z+hz*go,hx,hz,60)){if(hypot(x-land.nx,z-land.nz)<7)continue;if(n++>90||m>14)break;if(fits(x,z,dx,dz,s.y)){m++;const b=plan(s,[x,z,atan2(dx,dz),0,0]);if(b)return b}}
 /* no street near: a lawn, a path, a square, a pier; the pavement only if there is nothing else */for(const tight of[false,true]){m=0;for(let r=0;r<=60&&m<14;r+=5)for(let a=0,k=Math.max(1,r*1.1|0);a<k;a++){const t=s.yaw+(a&1?-1:1)*((a+1)>>1)*2*PI/k,x=s.x+hx*go+sin(t)*r,z=s.z+hz*go+cos(t)*r;if(hypot(x-land.nx,z-land.nz)<7)continue;const G=ground(x,z);if(G<4&&(G!==3||!tight))continue;const y=YH[G];let ok=true;for(const[u,v]of[[1,2],[-1,2],[1,-2],[-1,-2],[0,3.4],[0,-3.4]]){const q=ground(x+hz*u+hx*v,z-hx*u+hz*v);if(q<3||abs(YH[q]-y)>.04){ok=false;break}}if(ok&&fits(x,z,hx,hz,s.y)){m++;const b=plan(s,[x,z,s.yaw,y,0]);if(b)return b}}}return null}
export function leave(){land.on=0;land.t=0;land.w=0;land.rest=0;reserve(null)}
const crowd=s=>busy()||!alone(s.x,s.z,sin(s.yaw),cos(s.yaw),s.y-land.y>1?2.6:1.2);
// ask: up, whatever makes it leave the ground again. Says whether it has moved the car itself
export function landing(s,want,dt,up){const L=land;L.rest+=((L.on===3?1:0)-L.rest)*(1-exp(-dt*3.2));
 if(!L.on){if(!want.down||want.route||up){L.none=0;return false}if(floorAt(s.x,s.y,s.z)>ROOM.ground||s.y>HIGH||abs(s.v)>15)return false;L.t-=dt;if(L.t>0)return false;L.t=.25;const b=choose(s);if(!b){if(s.y<9)L.none+=.25;return false}[L.x,L.z,L.yaw,L.y,L.c0]=b;L.on=2;L.w=L.none=0;L.vx=sin(s.yaw)*s.v;L.vz=cos(s.yaw)*s.v;L.h0=s.y;reserve([L.x,L.y,L.z],L.yaw)}
 L.w+=dt;
 if(L.on===2){if(up)L.on=4;else{const X=s.x,Y=s.y,Z=s.z,A=s.yaw,near=glide(s,L,dt,crowd),high=s.y-L.y>3,t=s.y>REST+L.y+.2?touch(s.x,s.y,s.z,s.yaw):0;s.a=s.wa=s.ua=0;
   if(s.y<=REST+L.y){s.y=REST+L.y;s.u=s.v=s.w=0;L.on=3;L.just=true}
   else if(t===4&&!touch(X,Y+dt*2,Z,A)){/* somebody is in the way: a little higher, and wait */s.x=X;s.z=Z;s.yaw=A;s.y=Y+dt*2;s.u=2;s.w=0;L.vx=L.vz=s.v=0}
   else if(t&&!touch(X,Y,Z,A)){/* too close to something after all: back to flying */s.x=X;s.y=Y;s.z=Z;s.yaw=A;s.v=s.w=s.u=0;L.nx=L.x;L.nz=L.z;L.last=[t,s.x,s.y,s.z,near,L.w];leave()}
   else if((L.hold=near&&high?L.hold+dt:0)>4||L.w>16&&high){/* it stays busy here: try somewhere else */L.nx=L.x;L.nz=L.z;leave()}return true}}
 if(L.on===3){s.v=s.a=s.u=s.ua=s.w=s.wa=0;s.y=REST+L.y;if(!up)return true;L.on=4}
 s.v*=exp(-dt*3);s.w=s.wa=0;s.u+=(6-s.u)*(1-exp(-dt*3));s.y+=s.u*dt;if(s.y>HOVER)leave();return true}
/* One frame of flying. s is the car: x y z yaw w(turning) wa v(speed) a u(climbing) ua.
   want: {w,u} from the driver (w: -1..1 of what it can turn, u: metres a second up), or {route,i,k} from the autopilot; v the speed asked for, uu how hard it may lift; push how hard it may accelerate; stop how hard it may brake; down: get me down; lane: 0..1 how much it keeps to the street by itself. */
let jam=0,stuck=0;
// steering held in a street before the corner is there: it waits, turning only a little, until the way round is open, and then takes the corner. Slowly it turns on the spot, wherever it is
const bend={on:false,to:0,yaw:0};function corner(s,w){const to=Math.sign(w),v=Math.max(20,s.v*.7);if(abs(w)<.5||s.v<12){bend.on=false;return 1}if(bend.on&&bend.to===to){if(abs(wrap(s.yaw-bend.yaw))<1.35)return 1;bend.on=false}
 const r=v/wheel(v);for(const a of[.35,.7,1.05,1.4]){const f=r*sin(a),l=r*(1-cos(a))*to;if(touch(s.x+sin(s.yaw)*f+cos(s.yaw)*l,Math.max(s.y,.45),s.z+cos(s.yaw)*f-sin(s.yaw)*l,s.yaw+a*to,true))return .35}bend.on=true;bend.to=to;bend.yaw=s.yaw;return 1}
// a wall touched at a shallow angle: the car slides along it, and whoever keeps steering turns in where the wall ends. Straight into it is still a bounce
const SLIP=[.03,.07,.13,.2,.3,.42,.55,.7,.85,1,1.2,1.4];/* against a wall, slowly, with the wheel held over: it goes on turning where it stands, a hand's breadth away from the wall if the bumper needs it, so nobody gets stuck */function pivot(s,x,y,z,yaw,C,to,dt){const h=yaw+to*1.5*Math.min(dt,.05),a=sin(h),b=cos(h);for(const[u,v]of[[0,0],[0,-.15],[-.15,0],[.15,0],[.1,-.12],[-.1,-.12],[0,-.4],[.35,-.2],[-.35,-.2]]){const X=x+b*u+a*v,Z=z-a*u+b*v;if(C(X,y,Z,h))continue;s.x=X;s.z=Z;s.y=y;s.yaw=h;s.v*=.8;s.a=Math.min(s.a,0);s.w=to*1.5;s.wa=0;s.u=Math.max(0,s.u);return true}return false}
function graze(s,x,y,z,yaw,C,to){const d=s.v<0?-1:1,l=abs(s.v)*.05+1.5,go=(h,a)=>{if(C(x+sin(h)*l*d,y,z+cos(h)*l*d,h)||C(x+sin(h)*.3*d,y,z+cos(h)*.3*d,h))return false;s.x=x+sin(h)*.3*d;s.z=z+cos(h)*.3*d;s.y=y;s.yaw=h;s.v*=Math.max(.35,1-a*.5);s.w=s.wa=0;s.a=Math.min(s.a,0);s.u=Math.max(0,s.u);if(a>.25)s.bump=(s.bump||0)+1;return true};
 /* the side it is being steered to comes first, if it is open there */if(to)for(const a of SLIP)if(go(yaw+a*to,a))return true;for(const a of SLIP){if(a>1)break;for(const g of[1,-1])if(g!==to&&go(yaw+a*g,a))return true}return false}
export function fly(s,want,dt){s.wa??=0;s.ua??=0;if(stuck>0&&!want.free){/* wedged in beside something: straight up, whatever the wheel says */stuck-=dt;if(!touch(s.x,s.y+3.4*dt+.05,s.z,s.yaw)){s.y+=3.4*dt;s.u=3.4;s.v=s.a=s.w=s.wa=0;s.dodge=1;return s}}jam=Math.max(0,jam-dt);const R=rise(s.v),auto=!!want.route;let wt,yt,hw,vt=want.v,stop=want.stop,quick=0,dodge=0;const push=want.push,V=abs(s.v),T=Math.min(clamp(1.5+1.3/rate(s.v),2.3,4.3),Math.max(1.1,600/Math.max(V,1)));stats.plans++;stats.edge=0;
 if(auto){want.route.steer(s,want.i,O);wt=O.w;yt=O.y;hw=O.h;way.on=0}else{wt=want.w*(want.free?wheel(s.v):rate(s.v));yt=want.u;hw=s.yaw+wt*.8;const free=abs(want.w)<.05;if(want.down&&!want.free&&grid&&free&&V<140&&descend(s,want,dt,G)){wt=G.w;hw=G.h;vt=G.v;if(way.up){/* stays up there until there is a way down below it */const h=way.up-s.y;yt=clamp(h*1.5,-6,20);if(h>6)vt=0;stats.wp=[way.x,way.z,way.up,way.p]}stop=Math.max(stop,9)}else{if(!want.down)way.on=way.up=0;if(want.lane&&grid&&free&&V<130){const k=keep(s,dt)*want.lane;wt+=k;hw=s.yaw+wt*.8}}
  const E=edge(s);if(E.w){wt=E.w*rate(s.v);hw=s.yaw+wt*1.3;stats.edge=1}if(vt>E.v){vt=E.v;stop=Math.max(stop,30)}}
 if(want.ground&&yt>0)yt=0;if(V>135&&!want.ground&&!want.free){const U=over(s,wt);if(U>yt){yt=Math.min(U,12+V*.5);s.uu=Math.max(s.uu,16+V*.12)}}
 // coming out of a swerve, the wheel goes back to the driver little by little
 let g=av.g*exp(-dt*2.8);if(g<.03)g=0;const w0=wt,y0=yt;if(g){wt+=(av.w-wt)*g;yt+=(av.y-yt)*g}
 /* the driver's own hands: no dodging and no braking for him, the car goes where it is pointed and stops where it touches */const FREE=!auto&&want.free;if(FREE){g=0;wt=w0;yt=y0;if(want.deep)wt*=corner(s,want.w);else bend.on=false}
 /* imagining is only allowed on squares that are ready */only(true);const see=()=>FREE?{t:T,d:1e9,near:0,out:0}:auto&&!g?look(s,2,0,0,want.k,vt,T,push,want.route,want.i):look(s,0,0,wt,yt,vt,T,push),bad=f=>f.t<T-.001||f.out||f.near>.7;let f=see();if(g&&bad(f)){g=0;wt=w0;yt=y0;f=see()}av.g=g;const wT=f.t,wD=f.d,wN=f.near,wO=f.out;
 if(bad(f)&&!FREE){/* the way is not free, or uncomfortably close to a wall: compare about a hundred others and take the one nearest to what was asked */
  const cw=yt/R,cm=Math.max(1,abs(cw));/* the climbs to compare; the driver's own takes the place of the nearest one */for(let c=0;c<NC;c++){const a=CL[c];LV[c]=cw>1?[-1,-.5,0,.4,1,(1+cw)/2,cw][c]:cw<-1?[cw,(cw-1)/2,-1,-.4,0,.5,1][c]:abs(a-cw)<.14?cw:a;/* on the ground a car turns or brakes, it does not jump */if(want.ground&&LV[c]>0)LV[c]=0}
  const go=Math.min(abs(vt),15),free=(t,d)=>7*Math.pow(1-t/T,1.7)+(go>3?1.5*(1-Math.min(1,d/(T*go))):0),w0=free(wT,wD)+wO*2.5+wN*.5;
  for(let i=0;i<NH;i++)for(let c=0;c<NC;c++){const n=i*NC+c,cc=LV[c];let j=abs(wrap(s.yaw+HD[i]-hw))+abs(cc-cw)/cm*(cc<cw?1.25:1.05);if(last.on>0)j+=.45*Math.min(1,abs(wrap(s.yaw+HD[i]-last.h))/.6)+.3*Math.min(1,abs(cc-last.c)/cm/.5);ST[n]=j;OR[n]=n}OR.sort((a,b)=>ST[a]-ST[b]);
  // the cheapest ideas first; as soon as the rest cannot win any more, it stops looking
  const plan=(S,kind,quick,extra,top)=>{S.J.fill(99);S.b=-1;S.j=top;const ex=extra+(last.on>0&&last.k!==kind+quick?.25:0);for(let m=0;m<NN;m++){const n=OR[m],j0=ST[n]+ex;if(j0>S.j+.55)break;const i=n/NC|0,c=n-i*NC,r=look(s,kind,quick,s.yaw+HD[i],LV[c]*R,vt,T,push),j=j0+free(r.t,r.d)+r.out*2.5+r.near*.5;S.J[n]=j;S.T[n]=r.t;S.D[n]=r.d;if(j<S.j){S.j=j;S.b=n}}return S};
  let kind=1;quick=0;let S=plan(SET[0],1,0,0,w0);if(S.b<0||S.j>1.15||S.T[S.b]<T-.001){const H=plan(SET[1],1,1,.12,S.b<0?w0:S.j);if(H.b>=0){S=H;quick=1}if((S.b<0?w0:S.j)>2.4){const B=plan(SET[2],3,1,.4,S.b<0?w0:S.j);if(B.b>=0){S=B;kind=3;quick=1}}}
  const bi=S.b;if(bi>=0){dodge=1;/* blend the best with its neighbours, so the choice glides instead of jumping */const bh=bi/NC|0,bc=bi%NC;let sw=0,sh=0,sc=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const i=bh+a,c=bc+b;if(i<0||c<0||i>=NH||c>=NC)continue;const g=exp(-(S.J[i*NC+c]-S.j)/.14);sw+=g;sh+=g*HD[i];sc+=g*LV[c]}sh/=sw;sc/=sw;
   last={on:.45,h:s.yaw+sh,c:sc,k:kind+quick};wt=sh*GW[quick];yt=sc*R;if(kind===3)vt=crawl(sh);else vt*=1-.22*Math.min(1,abs(sh)/1.6);const t=S.T[bi],m=sqrt(2*20*Math.max(0,S.D[bi]-1.5));if(t<T-.001){vt=Math.min(vt,m);if(abs(yt)>m)yt*=m/abs(yt)}stop=STOP;stats.dodges++;av.g=1;av.w=clamp(wt,-rate(s.v),rate(s.v));av.y=yt}
  else if(wT<T-.001){const m=sqrt(2*20*Math.max(0,wD-1.5));if(vt>m){vt=m;stop=STOP}if(vt<-m)vt=-m;if(abs(yt)>m)yt*=m/abs(yt)}}
 only(false);if(last.on>0)last.on-=dt;
 const x=s.x,y=s.y,z=s.z,yaw=s.yaw,/* the driver himself is held only by what is hard */low=touch(x,y,z,yaw,FREE),/* wheels on the road or on a roof: that surface is under the car, not in its way. What counts then is what stands higher than the wheels, a wall */C=FREE&&low?(X,Y,Z,W)=>touch(X,Math.max(Y,.12)+.3,Z,W,true):(X,Y,Z,W)=>touch(X,Y,Z,W,FREE),was=C(x,y,z,yaw);s.k=quick;s.ag=AG[quick];s.hand=FREE;s.in=!!was;let left=dt;while(left>1e-4){const h=Math.min(left,1/60);move(s,wt,yt,vt,row(h),push,stop);left-=h}
 /* the last word: a place where the car would touch something is not entered, whatever happened before */
 if(C(s.x,s.y,s.z,s.yaw)&&!was){stats.hard++;/* resting: what the driver let sink onto a roof or a ledge stays put there until he asks for something */if(FREE&&!want.ground&&abs(s.v)<1&&abs(vt)<.5&&yt<=0){/* and the wheel turns it round where it rests */if(!(abs(want.w)>.1&&pivot(s,x,y,z,yaw,C,Math.sign(want.w),dt))){s.x=x;s.y=y;s.z=z;s.yaw=yaw;s.w=s.wa=0}s.v=s.a=s.u=s.ua=0;s.sat=true;s.dodge=0;return s}stats.last={why,p:[x,y,z],v:s.v,u:s.u,w:s.w,wt,yt,vt,dodge,t:wT,d:wD};const X=s.x,Y=s.y,Z=s.z;s.ua=0;if(!C(X,y,Z,s.yaw)){s.y=y;s.u=Math.max(0,s.u)}else if(FREE&&abs(want.w)>.2&&abs(s.v)<16&&C(X,y+1.5,Z,s.yaw)&&pivot(s,x,y,z,yaw,C,Math.sign(want.w),dt)){/* turning on the spot beside the wall */}else if(FREE&&C(X,y+1.5,Z,s.yaw)&&graze(s,x,y,z,yaw,C,abs(want.w)>.2?Math.sign(want.w):0)){/* along the wall */}else if(!C(X,y+.4,Z,s.yaw)){s.y=y+.4;s.u=3}else if(FREE){/* a wall: the car bounces back off it and turns its nose to the open side, it never sticks */s.x=x;s.y=y;s.z=z;s.yaw=yaw;const sp=s.v,d=sp<0?-1:1,pr=w=>C(x+Math.sin(yaw+w)*5*d,y,z+Math.cos(yaw+w)*5*d,yaw),l=pr(.8),r=pr(-.8);if(l!==r){const h=yaw+(l?-1:1)*.3*d;/* only if its corners have room for it */if(!C(x,y,z,h))s.yaw=h}s.v=-d*Math.min(22,Math.max(4,Math.abs(sp)*.4));s.a=s.w=s.wa=0;s.u=Math.max(0,s.u);s.bump=(s.bump||0)+1}else if(!C(x,Y,z,s.yaw)){s.x=x;s.z=z;s.v*=.3;s.a=0}else{s.x=x;s.y=y;s.z=z;s.yaw=yaw;s.w=s.wa=0;s.v*=.2;s.a=0;s.u=Math.max(1,s.u);if((jam+=dt*2)>.5){jam=0;stuck=.9}}}
 s.dodge=dodge;return s}
