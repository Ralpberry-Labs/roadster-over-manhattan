// The pilot. It turns what the driver wants into how the car moves, and looks a few seconds ahead all the time,
// so the car never touches anything, whoever is steering: you or the autopilot.
import{clamp}from'./gl.js';import{hit,floorAt,close,roofAt,touch,why}from'./solid.js';
const PI=Math.PI,exp=Math.exp,sin=Math.sin,cos=Math.cos,abs=Math.abs,hypot=Math.hypot,sqrt=Math.sqrt,D=PI/180;
export const wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
export const TOP=60,NITRO=112,BACK=-8,STOP=30,FAST=3.2;
// how fast the car can turn (radians a second) and climb (metres a second) at a given speed
export const rate=v=>1.55/(1+abs(v)/34),rise=v=>13+abs(v)*.2;
// one short step of the car. The same few lines move the real car and every imagined one, so what the pilot foresees is what happens
function move(q,wt,yt,vt,h,push,stop){const R=1.55/(1+abs(q.v)/34)*q.ag,W=5*q.ag*h,U=q.uu*q.ag*h;wt=wt>R?R:wt<-R?-R:wt;let d=(wt-q.w)*(1-exp(-h*5.4));q.w+=d>W?W:d<-W?-W:d;
 let a=(vt-q.v)*1.5;a=a>push?push:a<-stop?-stop:a;q.a+=(a-q.a)*(1-exp(-h*(abs(a)>25?12:5)));q.v+=q.a*h;
 // the street and the roofs push back softly: the last metres of a descent get slower and slower
 const up=q.y-floorAt(q.x,q.y,q.z);let lim=up>9?-sqrt(52*up)*.72:-up*1.7;if(lim>4)lim=4;if(yt<lim)yt=lim;d=(yt-q.u)*(1-exp(-h*4.4));q.u+=d>U?U:d<-U?-U:d;if(q.u<lim){q.u+=46*h;if(q.u>lim)q.u=lim}
 q.yaw+=q.w*h;q.x+=sin(q.yaw)*q.v*h;q.z+=cos(q.yaw)*q.v*h;q.y+=q.u*h}
// ---- the route the autopilot follows: points every two metres with a comfortable speed for each
export class Route{constructor(path,speed){const P=[];let l=null,acc=0;for(let t=0;t<path.D;t+=.02){const p=path.raw(t);if(l){const d=hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]);acc+=d;if(acc<2){l=p;continue}acc-=2}P.push([p[0],p[1],p[2],speed(path.sp(t))]);l=p}
  // round the corners off
  const n=P.length;let A=P;for(let k=0;k<5;k++)A=A.map((_,i)=>[0,1,2].map(j=>{let s=0;for(let o=-3;o<4;o++)s+=A[(i+o+n)%n][j];return s/7}).concat(A[i][3]));
  this.n=n;this.x=new Float32Array(n);this.y=new Float32Array(n);this.z=new Float32Array(n);this.v=new Float32Array(n);A.forEach((p,i)=>{this.x[i]=p[0];this.y[i]=p[1];this.z[i]=p[2];this.v[i]=p[3]});
  // slower in bends, and never a jerk: gentle on the gas, gentle on the brake
  for(let i=0;i<n;i++){const a=(i-6+n)%n,b=(i+6)%n,h0=Math.atan2(this.x[i]-this.x[a],this.z[i]-this.z[a]),h1=Math.atan2(this.x[b]-this.x[i],this.z[b]-this.z[i]),k=abs(wrap(h1-h0))/12;const g=abs(this.y[b]-this.y[a])/24;this.v[i]=Math.min(this.v[i],Math.max(9,sqrt(7.5/Math.max(k,1e-4))),g>.16?Math.max(10,9.5/(g-.15)):99)}
  for(let r=0;r<2;r++){for(let i=0;i<n*1.2;i++){const a=i%n,b=(i+1)%n;this.v[b]=Math.min(this.v[b],sqrt(this.v[a]**2+2*2.6*2))}for(let i=Math.floor(n*1.2);i>0;i--){const a=i%n,b=(i-1)%n;this.v[b]=Math.min(this.v[b],sqrt(this.v[a]**2+2*3.4*2))}}}
 // the best place to join, from wherever the car is: near, and going the same way
 find(q){let b=0,bd=1e9;for(let i=0;i<this.n;i+=3){const j=(i+8)%this.n,d=hypot(this.x[i]-q.x,(this.y[i]-q.y)*1.2,this.z[i]-q.z)+abs(wrap(Math.atan2(this.x[j]-this.x[i],this.z[j]-this.z[i])-q.yaw))*28;if(d<bd){bd=d;b=i}}return b}
 // follow along: the nearest point just ahead of the last one
 near(i,q,w=70){let b=i,bd=1e18;for(let k=-8;k<=w;k++){const j=(i+k+this.n)%this.n,d=(this.x[j]-q.x)**2+(this.y[j]-q.y)**2*.5+(this.z[j]-q.z)**2;if(d<bd){bd=d;b=j}}this.off=sqrt(bd);return b}
 steer(q,i,o){const n=this.n,L=clamp(abs(q.v)*1.15,12,58),j=(i+(L/2|0))%n,dx=this.x[j]-q.x,dz=this.z[j]-q.z,e=wrap(Math.atan2(dx,dz)-q.yaw),k=(i+(abs(q.v)*.55|0)+2)%n;
  o.w=abs(e)>1.4?Math.sign(e)*9:2*Math.max(q.v,7)*sin(e)/Math.max(L,hypot(dx,dz)*.8);const l=hypot(dx,dz),T=1.1+Math.max(0,l-L)/40,R=rise(q.v)*.8;let y=this.y[k];
  /* still far from the route: fly there above the roofs */if(this.off>45){const g=Math.min(l,240);for(let d=0;d<=g;d+=16)y=Math.max(y,roofAt(q.x+dx/l*d,q.z+dz/l*d)+9)}
  o.y=clamp((y-q.y)/(y>this.y[k]?1.1:T),-R,R);o.h=q.yaw+e;return o}}
// ---- looking ahead
const q={x:0,y:0,z:0,yaw:0,w:0,v:0,a:0,u:0,ag:1,uu:15},O={w:0,y:0,h:0},res={t:0,d:0,out:0,near:0};
export const stats={looks:0,plans:0,dodges:0,hard:0,last:null};
// how fast to go while still turning towards a new heading: nearly on the spot at first, then away
const crawl=e=>14*Math.max(0,1-abs(e)/.8);
// kind 0: keep turning and climbing like this. 1: turn to heading A and go on. 2: follow the route. 3: brake, turn on the spot, then go
function look(s,kind,A,B,tv,T,push,route,ri){stats.looks++;q.x=s.x;q.y=s.y;q.z=s.z;q.yaw=s.yaw;q.w=s.w;q.v=s.v;q.a=s.a;q.u=s.u;q.uu=s.uu;q.ag=kind&1?1.4:1;let t=0,d=0,near=0,n=0,prog=0,inside=hit(q.x,q.y,q.z,0);res.out=0;
 while(t<T){const sp=hypot(q.v,q.u),h=clamp((t<1.1?1.9:3)/Math.max(1,sp),.0167,.1);let w=A,y=B,g=tv;if(kind&1){const e=wrap(A-q.yaw);w=e*3.2;if(kind===3)g=crawl(e)}else if(kind===2){const i=(ri+(prog/2|0))%route.n;route.steer(q,i,O);w=O.w;y=O.y;g=B*route.v[(i+6)%route.n]}
  const x0=q.x,y0=q.y,z0=q.z;move(q,w,y,g,h,push,kind===3?STOP:22);t+=h;const l=hypot(q.x-x0,q.y-y0,q.z-z0);prog+=l;
  if(hit(q.x,q.y,q.z,t)){if(!inside)break;res.out=t}else{inside=0;d+=l}n++;near+=close(q.x,q.y,q.z)*h}
 res.t=inside?0:t>T?T:t;res.d=d;res.near=near/T;return res}
const HD=[-150,-112,-82,-60,-42,-28,-17,-8,0,8,17,28,42,60,82,112,150].map(a=>a*D),NH=HD.length,CL=[-1,-.6,-.28,0,.28,.55,1],NC=CL.length,LV=new Float64Array(NC),J=new Float64Array(NH*NC),TF=new Float64Array(NH*NC),DF=new Float64Array(NH*NC),J2=new Float64Array(NH*NC),TF2=new Float64Array(NH*NC),DF2=new Float64Array(NH*NC);
let last={on:0,h:0,c:0,k:1};export const calm=()=>{last={on:0,h:0,c:0,k:1}};
/* One frame of flying. s is the car: x y z yaw w(turning) v(speed) a u(climbing).
   want: {w,y} from the driver, or {route,i,k} from the autopilot; v the speed asked for, uu how hard it may lift; push how hard it may accelerate; stop how hard it may brake. */
export function fly(s,want,dt){const R=rise(s.v),auto=!!want.route;let wt,yt,hw;const T=Math.min(3.6,1.25+1.15/rate(s.v));stats.plans++;
 if(auto){want.route.steer(s,want.i,O);wt=O.w;yt=O.y;hw=O.h}else{wt=want.w*rate(s.v);yt=want.y*R;hw=s.yaw+wt*.8}
 let vt=want.v,stop=want.stop,ag=1,dodge=0;const push=want.push;
 const f=auto?look(s,2,0,want.k,vt,T,push,want.route,want.i):look(s,0,wt,yt,vt,T,push);const wT=f.t,wD=f.d,wN=f.near,wO=f.out;
 if(wT<T-.001||wO||wN>.7){/* the way is not free, or uncomfortably close to a wall: compare about a hundred others and take the one nearest to what was asked */
  const cw=clamp(yt/R,-FAST,FAST);/* the climbs to compare; the driver's own takes the place of the nearest one */for(let c=0;c<NC;c++){const a=CL[c];LV[c]=cw>1?[-1,-.5,0,.4,1,(1+cw)/2,cw][c]:cw<-1?[cw,(cw-1)/2,-1,-.4,0,.5,1][c]:abs(a-cw)<.14?cw:a}
  const go=Math.min(abs(vt),15),free=(t,d)=>7*Math.pow(1-t/T,1.7)+(go>3?1.5*(1-Math.min(1,d/(T*go))):0),w0=free(wT,wD)+wO*2.5+wN*.5;let bi=-1,bj=w0;
  const plan=(kind,extra,J,TF,DF)=>{for(let i=0;i<NH;i++)for(let c=0;c<NC;c++){const cc=LV[c],e=abs(wrap(s.yaw+HD[i]-hw));let j=e+abs(cc-cw)*(cc<cw?1.25:1.05)+extra;if(last.on>0)j+=.45*Math.min(1,abs(wrap(s.yaw+HD[i]-last.h))/.6)+.3*Math.min(1,abs(cc-last.c)/.5)+(kind===last.k?0:.3);const k=i*NC+c;if(j>bj+.8){J[k]=99;TF[k]=0;DF[k]=0;continue}
    const r=look(s,kind,s.yaw+HD[i],cc*R,vt,T,push);j+=free(r.t,r.d)+r.out*2.5+r.near*.5;J[k]=j;TF[k]=r.t;DF[k]=r.d;if(j<bj){bj=j;bi=k}}};
  plan(1,0,J,TF,DF);let kind=1,jj=J,tt=TF,dd=DF;if(bj>2.4){const b=bi;bi=-1;plan(3,.4,J2,TF2,DF2);if(bi>=0){kind=3;jj=J2;tt=TF2;dd=DF2}else bi=b}
  if(bi>=0){dodge=1;/* blend the best with its neighbours, so the choice glides instead of jumping */const bh=bi/NC|0,bc=bi%NC;let sw=0,sh=0,sc=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const i=bh+a,c=bc+b;if(i<0||c<0||i>=NH||c>=NC)continue;const g=exp(-(jj[i*NC+c]-bj)/.14);const cc=LV[c];sw+=g;sh+=g*HD[i];sc+=g*cc}sh/=sw;sc/=sw;
   last={on:.4,h:s.yaw+sh,c:sc,k:kind};wt=sh*3.2;yt=sc*R;ag=1.4;if(kind===3)vt=crawl(sh);else vt*=1-.25*Math.min(1,abs(sh)/1.6);const t=tt[bi],m=sqrt(2*20*Math.max(0,dd[bi]-1.5));if(t<T-.001){vt=Math.min(vt,m);if(abs(yt)>m)yt*=m/abs(yt)}stop=STOP;stats.dodges++}
  else if(wT<T-.001){const m=sqrt(2*20*Math.max(0,wD-1.5));if(vt>m){vt=m;stop=STOP}if(vt<-m)vt=-m;if(abs(yt)>m)yt*=m/abs(yt)}}
 if(last.on>0)last.on-=dt;
 const x=s.x,y=s.y,z=s.z,yaw=s.yaw,was=touch(x,y,z,yaw);s.ag=ag;let left=dt;while(left>1e-4){const h=Math.min(left,1/60);move(s,wt,yt,vt,h,push,stop);left-=h}
 /* the last word: a place where the car would touch something is not entered, whatever happened before */
 if(touch(s.x,s.y,s.z,s.yaw)&&!was){stats.hard++;stats.last={why,p:[x,y,z],v:s.v,u:s.u,w:s.w,wt,yt,vt,dodge,t:wT,d:wD};const X=s.x,Y=s.y,Z=s.z;if(!touch(X,y,Z,s.yaw)){s.y=y;s.u=Math.max(0,s.u)}else if(!touch(X,y+.4,Z,s.yaw)){s.y=y+.4;s.u=3}else if(!touch(x,Y,z,s.yaw)){s.x=x;s.z=z;s.v*=.3;s.a=0}else{s.x=x;s.y=y;s.z=z;s.yaw=yaw;s.w=0;s.v*=.2;s.a=0;s.u=Math.max(1,s.u)}}
 s.dodge=dodge;return s}
