// The boost: a tank of nitro, the kick in the back, and what you see of it from outside: red light drawn out behind the car and the air rushing past.
import{gl,prog,use,V,Q,buf,clamp,lerp}from'./gl.js';import{R}from'./render.js';import{hero}from'./hero.js';import{close}from'./solid.js';import{RN}from'./roadster.js';
const BURN=7,FILL=6,AGAIN=.5,SOME=.15,GIFT=.12;// seconds a full tank lasts, seconds to fill it, how full it has to be to light again by itself or on a new press, what a near miss is worth
// whoever has asked their device for less motion gets the speed and the flames, but a calm picture
export const CALM=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
export const nitro={tank:1,dry:false,on:false,lit:0,v:0,kick:0,since:9,rest:9,arm:true,clear:0,gift:0,fire:0,t:0,
 // ask: the button is down. Says whether it burns. The tank fills by itself; flying close past something fills it faster
 ask(dt,ask,car){const was=this.on;if(this.tank>(ask?AGAIN:SOME))this.dry=false;this.on=ask&&!this.dry&&this.tank>0;
  if(this.on){this.tank=Math.max(0,this.tank-dt/BURN);this.rest=0;if(!this.tank)this.dry=true}else{this.rest+=dt;if(this.rest>.35)this.tank=Math.min(1,this.tank+dt/FILL)}
  if(this.on&&!was){this.since=0;this.lit++}else this.since+=dt;
  /* a near miss: fast, with a wall or something that made the car swerve right beside it. Each counts once */const n=car.v>42?close(car.x,car.y,car.z):0;this.gift=Math.max(0,this.gift-dt);if((n===2||car.v>42&&car.dodge)&&this.arm){this.arm=false;this.clear=0;this.tank=Math.min(1,this.tank+GIFT);this.gift=.7}else if(!n&&!car.dodge){this.clear+=dt;if(this.clear>.5)this.arm=true}
  return this.on},
 // what the camera and the picture make of it: v comes at once and goes within half a second, kick is the first second only
 ease(dt,level=0){const t=this.on?1:+level||0;this.v+=(t-this.v)*(1-Math.exp(-dt*(t>this.v?9:7)));if(this.v<.002)this.v=0;const k=this.on?Math.exp(-this.since*1.6):0;this.kick+=(k-this.kick)*(1-Math.exp(-dt*(k>this.kick?13:6)));if(this.kick<.002)this.kick=0},
 // a fine, fast tremble; strongest at the start, never more than a few pixels
 rumble(q,t){const a=CALM?0:.0007*this.v+.0032*this.kick*this.kick;if(!a)return q;const n=s=>Math.sin(t*57+s)*.5+Math.sin(t*83.7+s*2.3)*.3+Math.sin(t*39.1+s*4.1)*.4;return Q.mul(q,Q.mul(Q.axis([1,0,0],n(1)*a),Q.mul(Q.axis([0,1,0],n(5)*a*.7),Q.axis([0,0,1],n(9)*a*.8))))}};
// ---- fire from the four pipes: a blue flame with a white thread and bright knots in it, and orange bursts when the engine spits.
// Worked out along each line of sight, from where it comes nearest to the flame's middle, so it needs no second look to be smooth
const pFire=prog('fire',`
#include common
layout(location=0) in vec3 a0;uniform vec3 uN,uD;uniform float uL,uR;out vec3 vP;void main(){vec3 d=uD,x=normalize(cross(abs(d.y)>.9?vec3(0,0,1):vec3(0,1,0),d)),y=cross(d,x);vP=uN+d*(a0.z*(uL+uR)-uR*.3)+(x*a0.x+y*a0.y)*uR*2.3;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include common
in vec3 vP;uniform vec3 uN,uD;uniform float uL,uR,uBlue,uFire,uSeed;out vec4 o;
void main(){vec3 rd=normalize(vP-uCam),w=uCam-uN;float b=dot(rd,uD),q=max(1.-b*b,1e-4),e=dot(rd,w),f=dot(uD,w),tc=(b*f-e)/q,T=uR*2.5/sqrt(q);float t0=tc-T,t1=tc+T;/* only the part between the nozzle and the tip */if(abs(b)>1e-3){float a=(0.-f)/b,c=(uL-f)/b;t0=max(t0,min(a,c));t1=min(t1,max(a,c));}else if(f<0.||f>uL)discard;t0=max(t0,.05);if(t1<=t0)discard;
 vec3 X=normalize(cross(abs(uD.y)>.9?vec3(0,0,1):vec3(0,1,0),uD)),Y=cross(uD,X);const float S=26.;float dt=(t1-t0)/S,bl=0.,kn=0.,og=0.,yl=0.;
 for(float i=0.;i<S;i++){vec3 p=w+rd*(t0+(i+.5)*dt);float s=dot(p,uD),u=clamp(s/uL,0.,1.);vec2 c=vec2(dot(p,X),dot(p,Y));float n=vn3(vec3(c*13.,s*5.5-uT*31.+uSeed))*.65+vn3(vec3(c*29.,s*12.-uT*55.-uSeed))*.35;
  c+=(vec2(vn3(vec3(s*4.-uT*26.,uSeed,1.)),vn3(vec3(s*4.-uT*26.,uSeed,9.)))-.5)*u*uR*.75;float r=length(c),W=uR*mix(.42,1.,smoothstep(0.,.22,u))*pow(1.-u,.62)*(.72+.56*n)+.002,g=r/W;
  bl+=exp(-g*g*2.2)*(1.-u*.55)*(.45+1.1*n);float h=r/(uR*.24*(1.-u*.7));kn+=exp(-h*h*1.6)*exp(-u*3.1)*(.40+2.3*pow(.5+.5*cos(s*uL*11.),5.));
  if(uFire>0.){float z=r/(uR*(.75+1.25*smoothstep(0.,.45,u))*(1.-u*u)*(.50+1.05*n)+.002);og+=exp(-z*z*1.7)*smoothstep(.22,.62,n)*(1.-u*.6);yl+=exp(-z*z*6.)*(1.-u);}}
 dt/=uR;vec3 F=uBlue*(vec3(.028,.23,1.)*bl*dt*1.35+vec3(.50,.76,1.)*kn*dt*2.4)+uFire*(vec3(1.,.27,.030)*og*dt*4.2+vec3(1.,.70,.30)*yl*dt*2.6);float a=1.-exp(-(uBlue*bl*.55+uFire*og*.7)*dt);o=vec4(F,a*.70);}`);
// ---- the tail lights draw two red lines through the air, the way a camera sees them when it keeps its eye open
const pTail=prog('light trail',`
#include common
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;uniform float uPix;out vec2 vS;out float vA;void main(){vec3 d=a0.xyz-uCam;float D=max(length(d),.2),w=mix(.045,.060,a0.w),m=D*uPix*1.5,W=max(w,m);vec3 x=normalize(cross(a1.xyz,d));vS=vec2(a1.w,a0.w);vA=w/W;gl_Position=uVP*vec4(d+x*a1.w*W,1.);}`,`
#include common
in vec2 vS;in float vA;uniform float uK;out vec4 o;void main(){float x=vS.x*vS.x,g=exp(-x*7.)*(1.-x),c=exp(-x*90.),a=vA*exp(-vS.y*3.6)*(1.-vS.y)*uK;o=vec4(vec3(1.,.013,.008)*g*a*.26+vec3(1.,.10,.05)*c*a*.62,0.);}`);
// ---- specks in the air, standing still in the world. At this speed each of them is a line
const pAir=prog('air',`
#include common
uniform vec3 uBox,uAt,uDir;uniform float uLen,uPix,uK;out vec2 vU;out float vA;flat out vec3 vC;
void main(){vec3 h=h33(vec3(float(gl_InstanceID)*1.37+.5,float(gl_InstanceID)*.73+3.1,7.7)),p=mod(h*uBox-uCam,uBox)-uBox*.5+uDir*uBox.x*.32;float D=length(p),f=smoothstep(uBox.x*.52,uBox.x*.26,D)*smoothstep(4.,13.,D)*smoothstep(1.8,4.2,length(p+uCam-uAt));vec3 x=normalize(cross(uDir,p));vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float w=mix(.008,.020,h.x*h.y),m=D*uPix*1.25,W=max(w,m);vU=u;vA=f*uK*pow(w/W,.45)*mix(.4,1.,h.z);vC=vec3(h.z);gl_Position=f<=0.?vec4(0,0,2,-1):uVP*vec4(p+x*u.x*W+uDir*u.y*uLen*mix(.6,1.2,h.y),1.);}`,`
#include common
#include sky
in vec2 vU;in float vA;flat in vec3 vC;out vec4 o;void main(){float a=vA*(1.-vU.x*vU.x)*(1.-vU.y*vU.y);if(a<=.001)discard;vec3 L=uSunE*(.10+.10*vC.x)+irr(vec3(0,1,0))*.30;o=vec4(L*a,a*.55);}`);
const N=26,LAMP=[[.79,.892,-2.20],[-.79,.892,-2.20]],TAIL=.32,d=new Float32Array(N*2*8*2);let vao,vb,none,tube,tn;
export function initNitro(){vao=gl.createVertexArray();none=gl.createVertexArray();gl.bindVertexArray(vao);vb=buf(d,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
 // a closed tube round each flame, only there to say where to look
 const p=[],ix=[],K=14;for(let k=0;k<2;k++)for(let i=0;i<K;i++)p.push(Math.cos(i/K*2*Math.PI),Math.sin(i/K*2*Math.PI),k);for(let i=0;i<K;i++){const j=(i+1)%K;ix.push(i,j,j+K,i,j+K,i+K)}for(let i=1;i<K-1;i++)ix.push(K,K+i,K+i+1,0,i+1,i);tube=gl.createVertexArray();gl.bindVertexArray(tube);buf(new Float32Array(p));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);buf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER);tn=ix.length;gl.bindVertexArray(null);
 R.over.push({on:()=>hero.on&&!R.film&&(nitro.v>0||nitro.fire>.03),draw})}
function draw(p,pix){const v=nitro.v,F=nitro.fire,h0=hero.path&&hero.path(0)||{v:[0,0,0]},sp=V.len(h0.v||[0,0,0]),day=clamp(R.sunK??1,.12,1),dim=lerp(.42,1.55,day),dir=Q.rot(hero.q,[0,-.03,-1]);
 if(v&&sp>8){use(pAir,{uBox:[110,60,110],uAt:V.add(hero.p,[0,.6,0]),uDir:V.mul(h0.v,1/sp),uLen:Math.min(3.0,sp*.024),uPix:pix,uK:v*(CALM?.15:.36)*lerp(1.25,1,day)});gl.bindVertexArray(none);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,640);
  use(pTail,{uPix:pix,uK:v*lerp(2.6,11,day)});gl.bindVertexArray(vao);let e=0;for(const l of LAMP){const P=[];for(let i=0;i<N;i++){const k=i/(N-1),h=i?hero.path(k*k*TAIL*.6+k*TAIL*.4):{p:hero.p,q:hero.q};if(!h)break;P.push(V.add(h.p,Q.rot(h.q,l)))}
   while(P.length<N)P.push(P.at(-1));for(let i=0;i<N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],t=V.sub(a,b),L=V.len(t),q=L>1e-4?V.mul(t,1/L):[0,0,1];for(const s of[-1,1]){d.set(P[i],e);d[e+3]=i/(N-1);d.set(q,e+4);d[e+7]=s;e+=8}}}
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,d);gl.drawArrays(gl.TRIANGLE_STRIP,0,N*2);gl.drawArrays(gl.TRIANGLE_STRIP,N*2,N*2)}
 gl.bindVertexArray(tube);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);const t=nitro.t;RN.forEach((x,i)=>{const fl=.88+.12*Math.sin(t*47+i*2.3)+.06*Math.sin(t*91+i*5.1),B=v*fl,L=Math.max(.02,(.55+1.35*v)*fl*Math.min(1,v*1.4)+(.35+.75*F)*Math.min(1,F*2)*(1-v*.6)),r=.098+.045*F;use(pFire,{uN:V.add(hero.p,Q.rot(hero.q,[x,.50,-2.10])),uD:V.norm(V.add(dir,Q.rot(hero.q,[x*.10,0,0]))),uL:L,uR:r,uBlue:B*dim,uFire:F*F*Math.min(dim,1.1)*(i%2?.75:1),uSeed:i*7.3});gl.drawElements(gl.TRIANGLES,tn,gl.UNSIGNED_SHORT,0)});gl.disable(gl.CULL_FACE);gl.bindVertexArray(null)}
