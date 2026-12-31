import {crew,loadCrew,drawCrew,poseCrew} from './crew.js'
import {drawHeads,castHeads,lightHeads} from './people.js'
import {women,bakeWomen,lighter} from './women.js'
// Draws the car and its two riders with their own close-up shadow map and baked contact shading.
import{gl,prog,use,set,tex,fbo,to,V,Q,M,buf,lib,rng,sheet,paint}from'./gl.js';import{R,boxVis}from'./render.js';import{lite}from'./mesh.js';import{buildCar,NOZ,RN}from'./roadster.js';import{loadRiders,buildRider,poseRider,riders,drawRiders,shadowRiders,castBody}from'./riders.js';import{heads,bakeHeads,headShadows,noHeads,drawLens}from'./people.js';
lib.herovs=`
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=2) in uvec4 i2;
#define a2 vec4(i2)
layout(location=3) in uvec4 i3;
#define a3 vec4(i3)
layout(location=4) in vec2 a4;layout(location=7) in float a7;uniform mat4 uM,uPM;
`;
export const pHero=prog('hero',`
#include common
#include herovs
out vec3 vP,vN,vO,vPr;out vec2 vU;out float vAO;out vec4 vC;flat out vec4 vX;void main(){vP=(uM*vec4(a0,1.)).xyz;vPr=(uPM*vec4(a0,1.)).xyz;vN=mat3(uM)*a1.xyz;vO=a0;vU=a4;vC=vec4(a2.rgb/255.,a2.a);vX=a3;vAO=a7;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP,vN,vO,vPr;in vec2 vU;in float vAO;in vec4 vC;flat in vec4 vX;uniform float uPix,uThr;uniform sampler2D tScr;uniform mat4 uM;
float ln(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t);}
float txt(vec2 u){return 0.;}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing&&dot(n,uCam-vP)<0.)n=-n;vec3 c=vC.rgb*vC.rgb;float ro=vX.x/255.,m=floor(vC.a+.5);int t=int(vX.y+.5);float em=vX.z/32.;vec3 e=c*em*1.6;float ao=vAO,px=length(vP-uCam)*uPix;vec3 q=vec3(abs(vO.x),vO.yz);
 if(m==2.&&c.r>.4&&q.y>.2&&q.y<1.2&&t==0){float g=9.;if(q.x>.55){g=min(g,ln(q.zy,vec2(.80,.81),vec2(.90,.62)));g=min(g,ln(q.zy,vec2(.90,.62),vec2(1.00,.245)));g=min(g,ln(q.zy,vec2(-.36,.92),vec2(-.30,.62)));g=min(g,ln(q.zy,vec2(-.30,.62),vec2(-.40,.31)));}
   if(q.y>.72&&q.z>1.4)g=min(g,abs(q.z-(1.742-.10*q.x*q.x)));if(q.z<-1.5&&q.y>.9)g=min(g,abs(q.z+1.875-.05*(q.x)));if(q.z>1.55&&q.z<2.3&&q.y<.8){float hx=mix(.67,.49,(2.225-q.z)/(2.225-1.63));g=min(g,abs(q.x-hx));}
   float w=max(.0022,px*.5);float k=1.-smoothstep(w,w+max(px,.0012),g);c*=1.-.90*k*min(1.,.0032/max(px,.0032)*1.6);ro=mix(ro,.8,k);}
 if(t==20){vec2 u=(abs(n.y)>.6?vO.xz:abs(n.x)>.6?vO.zy:vO.xy)*160.;float w=mod(floor(u.x)+floor(u.y)+floor((u.x+u.y)*.5),2.);c*=mix(1.,.6+.8*w,1.-smoothstep(.001,.004,px));m=2.;}
 else if(t==21){vec2 u=vU;float st=1.-smoothstep(.0,.0025+px,abs(fract(vO.x*14.)-.5)/14.);c*=.92+.10*vn(vO.xz*90.+vO.y*70.);c*=1.-.18*st;n=normalize(n+.10*(vec3(vn(vO.xy*420.),vn(vO.yz*420.),vn(vO.zx*420.))-.5));}
 else if(t==22){vec2 u=vec2(-(vO.x)/.33+.5,(vO.y-.736)/.155+.5);if(n.z*0.+u.y>0.&&u.y<1.){float a=TX(tScr,vec2(u.x*.5+.5,u.y*.25+.0)).r;c=mix(c,vec3(.10),a*.9);}}
 else if(t==23){float a=atan(vO.x,vO.z);float r=length(vO.xz);if(r>.335){float g=smoothstep(.35,.5,abs(fract(vO.y*22.)-.5));float g2=step(.86,fract(a*22.+vO.y*9.));c*=1.-.6*max(g*0.+step(.43,abs(fract(vO.y*18.)-.5)),g2);}else{float a2=TX(tScr,vec2(fract(-a/6.283*3.)*.5,.25+(r-.285)/.045*.12)).r*step(.287,r)*step(r,.330);c=mix(c,vec3(.12),a2*.6);}}
 else if(t==25){vec2 u=vU;vec3 s=TX(tScr,vec2(u.x*.5,1.-.5+u.y*.5)).rgb;e=s*s*1.5;c=vec3(.01);}
 gb(c,m,n,max(ro,.02),e,ao,1.,vPr);}`);
export const pHeroS=prog('heros',`
#include common
#include herovs
void main(){gl_Position=uVP*vec4((uM*vec4(a0,1.)).xyz-uCam,1.);}`,'void main(){}');
// see-through copper glass, blended over the finished frame
const pGl=prog('hglass',`
#include common
#include herovs
out vec3 vP,vN;out float vZ;void main(){vZ=a0.z;vP=(uM*vec4(a0,1.)).xyz;vN=mat3(uM)*a1.xyz;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include common
#include sky
#include trace
#include hit
#include tiles
in vec3 vP,vN;in float vZ;uniform float uSunV,uPol;out vec4 o;void main(){vec3 v=normalize(uCam-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;float nv=max(.03,dot(n,v)),f=.055+.945*pow(1.-nv,5.);vec3 r=reflect(-v,n),h=normalize(v+uSun),hn;float t;vec3 c,lc;bool ht=traceCity(vP+n*1.4,r,3000.,50,t,hn);if(uLN>0&&ledHit(vP+n*1.4,r,ht?t:3000.,.004,lc))c=lc;else if(ht)c=hitRad(vP+n*1.4+r*t,hn,r,t);else c=sky(r.y<0.?vec3(r.x,-r.y,r.z):r,0.);
 /* the film camera wears a polarising filter: half the glare on the windscreen is gone, so the faces show */if(vZ>.2)f*=uPol;float a=.00022;float nh=max(0.,dot(n,h)),d=nh*nh*(a-1.)+1.;vec3 sp=uSunE*uSunV*a/(PI*d*d)*.018*max(0.,dot(n,uSun));vec3 tint=vec3(.60,.42,.26);float ab=mix(.30,.62,pow(1.-nv,2.));if(vZ>.2)ab=mix(.05,.22,pow(1.-nv,3.));vec3 body=tint*(irr(n)*.045+uSunE*uSunV*.010);o=vec4(c*mix(vec3(1.05,.92,.80),vec3(1),.4)*f+min(sp,vec3(60))+body*ab,1.-ab*(1.-f)*.62-f);o.a=clamp(o.a,0.,1.);}`);
// ---- contact shading: light every vertex from 96 directions using depth maps
const AOW=1024;
export function bakeAO(list,R0=2.6,dirs=96){let tot=0;for(const g of list){g.g.ao0=tot;tot+=g.g.nv}const H=Math.ceil(tot/AOW);const pos=new Float32Array(AOW*H*4),nor=new Float32Array(AOW*H*4);for(const{g,m}of list)for(let i=0;i<g.nv;i++){const o=(g.ao0+i)*4;let p=[g.p[i*3],g.p[i*3+1],g.p[i*3+2]],n=[g.n[i*4],g.n[i*4+1],g.n[i*4+2]];if(m){p=[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];n=[m[0]*n[0]+m[4]*n[1]+m[8]*n[2],m[1]*n[0]+m[5]*n[1]+m[9]*n[2],m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]}pos.set(p,o);nor.set(V.norm(n),o)}
 const tP=tex(AOW,H,'RGBA32F',{near:true,data:pos}),tN=tex(AOW,H,'RGBA32F',{near:true,data:nor}),acc=tex(AOW,H,'RGBA32F',{near:true}),fA=fbo([acc]);const D=tex(1024,1024,'DEPTH_COMPONENT32F',{near:true}),fD=fbo([],D);
 const pA=prog('aobake','void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,.5,1.);}',`uniform sampler2D tP,tN,tD;uniform mat4 uL;uniform vec3 uDir;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec3 p=texelFetch(tP,i,0).xyz,n=texelFetch(tN,i,0).xyz;float c=dot(n,uDir);if(c<=0.){o=vec4(0);return;}vec3 q=(uL*vec4(p+n*.006+uDir*.004,1.)).xyz;vec2 u=q.xy*.5+.5;float z=ZR;float s=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++)s+=step(z,texelFetch(tD,ivec2(u*1024.-.5)+ivec2(x,y),0).r+.0012);o=vec4(c*s*.25,c,0,0);}`.replace('ZR',gl.getExtension('EXT_clip_control')?'q.z':'q.z*.5+.5'));
 to(fA);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);for(let i=0;i<dirs;i++){const y=1-(i+.5)/dirs*1.75,a=i*2.399963,r=Math.sqrt(Math.max(0,1-y*y)),d=[r*Math.cos(a),y,r*Math.sin(a)];const x=V.norm(V.cross(Math.abs(d[1])>.99?[0,0,1]:[0,1,0],d)),u=V.cross(d,x);const L=new Float32Array(16);const c=[0,.6,0];for(let k=0;k<3;k++){L[k*4]=x[k]/R0;L[k*4+1]=u[k]/R0;L[k*4+2]=-d[k]/R0*.5}L[12]=-V.dot(c,x)/R0;L[13]=-V.dot(c,u)/R0;L[14]=V.dot(c,d)/R0*.5+.5;L[15]=1;if(!gl.getExtension('EXT_clip_control')){for(let k=0;k<4;k++)L[k*4+2]=L[k*4+2]*2-(k===3?1:0)}
  to(fD);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);for(const{g,m,noCast}of list){if(noCast)continue;use(pHeroS,{uVP:L,uCam:[0,0,0],uM:m||I});gl.bindVertexArray(g.v0);gl.drawElements(gl.TRIANGLES,g.ni,g.it,0)}
  to(fA);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(pA,{tP,tN,tD:D,uL:L,uDir:d});gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 to(fA);const px=new Float32Array(AOW*H*4);gl.readPixels(0,0,AOW,H,gl.RGBA,gl.FLOAT,px);for(const{g}of list){if(!g.nv)continue;const a=new Float32Array(g.nv);for(let i=0;i<g.nv;i++){const o=(g.ao0+i)*4;a[i]=px[o+1]>0?Math.pow(px[o]/px[o+1],.9):.4}const b=buf(a);gl.bindVertexArray(g.v0);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,1,gl.FLOAT,false,0,0);gl.bindVertexArray(null)}for(const t of[tP,tN,acc,D])gl.deleteTexture(t.t)}
export const I=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function screenTex(){const[c,g]=sheet(1024,512);g.fillStyle='#000';g.fillRect(0,0,1024,512);
 // dash screen, left half top
 const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#0b1a2c');gr.addColorStop(1,'#04070c');g.fillStyle=gr;g.fillRect(0,0,512,256);g.strokeStyle='#1f4a78';g.lineWidth=2;for(let i=0;i<14;i++){g.beginPath();g.moveTo(180+i*24,0);g.lineTo(140+i*24,256);g.stroke()}for(let i=0;i<9;i++){g.beginPath();g.moveTo(170,i*30);g.lineTo(512,i*30+14);g.stroke()}g.strokeStyle='#3fd0ff';g.lineWidth=6;g.beginPath();g.moveTo(210,250);g.lineTo(290,160);g.lineTo(380,130);g.lineTo(440,30);g.stroke();g.fillStyle='#fff';g.font='700 64px Helvetica';g.fillText('142',24,90);g.font='500 20px Helvetica';g.fillStyle='#8fb7d8';g.fillText('MPH  ·  FLIGHT',26,120);g.fillText('ALT 184 M',26,160);g.fillText('GAS 87%',26,190);
 g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='300 92px "Avenir Next Condensed","Arial Narrow",Helvetica';g.fillText('R D S T R',768,448);g.font='600 34px Helvetica';g.fillText('ROADSTER   ·   325/30',256,350);return paint(c,'RGBA8',{flip:true,mips:true,aniso:8})}
export const hero={p:[0,60,0],q:[0,0,0,1],pp:null,pq:null,spin:0,steer:0,thr:1,extra:[],on:false,wing:1};
const wheelM=(M0,i,sp,st)=>{const s=i&1?-1:1,z=i<2?1.48:-1.48,y=i<2?.35:.365,x=(i<2?.965:.99)*s;const a=i<2?st:0;const c=Math.cos(a),q=Math.sin(a),cs=Math.cos(sp),sn=Math.sin(sp);/* lathe +y -> outward x */const ax=[s*c,0,-s*q],up=[0,1,0],fw=V.cross(ax,up);const e1=V.add(V.mul(up,cs),V.mul(fw,sn)),e2=V.cross(e1,ax);return M.mul(M0,new Float32Array([...e1,0,...ax,0,...e2,0,x,y,z,1]))};
export function initHero(){const c=buildCar(4);const vao=g=>{g.build();g.v0=g.vao();return g},vao2=g=>{g.v0=g.vao();return g};vao(c.body);vao(c.glass);c.wheels.forEach(vao);c.lb=LS.map(q=>q&&vao2(lite(c.body,q)));c.lw=c.wheels.map(w=>vao2(lite(w,.05)));hero.car=c;hero.scr=screenTex();const list=[{g:c.body},...[0,1,2,3].slice(0,0)];hero.bake=()=>{const wl=[0,2].map(i=>({g:c.wheels[i>>1],m:wheelM(I,i,0,0)}));const hd=riders.list.map(({E})=>({g:{v0:E.va,ni:E.ni,it:gl.UNSIGNED_INT,nv:0},m:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,...E.O,1])}));bakeAO([{g:c.body},...wl,...riders.list.map(r=>({g:r.g})),...hd]);bakeHeads(riders.list.map(r=>r.E),[c.body,...riders.list.map(r=>r.g)]);bakeWomen();lighter();lightHeads(riders.list.map(r=>r.E))};
 R.near=()=>hero.on&&(heads.list.some(q=>q.E.px<.0011)||women.some(w=>w.px<.0011));
 R.hpass=(cam,sun)=>{/* from a few metres off the car's own shadow map is fine enough for the faces */if(!hero.on||!heads.list.length)return noHeads();const wk=!!crew.walk;if(wk?!crew.walk.group.some(q=>V.len(V.sub(cam,V.add(q.p,[0,1.5,0])))<4.2):!R.film&&V.len(V.sub(cam,hero.p))>4.2)return noHeads();const m=wk?I:heroM();headShadows(cam,sun,m,(vp,Mc)=>{const g={uVP:vp,uCam:[0,0,0]};/* on set, the grip moves the windscreen rail's shadow off their eyes */if(!hero.clearFace&&!wk){use(pHeroS,{...g,uM:Mc});gl.bindVertexArray(hero.car.body.v0);gl.drawElements(gl.TRIANGLES,hero.car.body.ni,hero.car.body.it,0)}if(!wk)castBody(Mc,g)})};
 R.parts.push({first:1,draw,shadow});R.fwd.push(glass);return hero}
export async function initRiders(raw){await loadCrew();const l=await loadRiders(raw);riders.list=l.map(buildRider);heads.list=riders.list;hero.list=riders.list;poseAll(3,true)}
export function poseAll(t,first){riders.pwt=first?t:riders.wt;riders.wt=t;for(const r of riders.list)poseRider(r,{t,lean:hero.lean||0,pitch:hero.gp||0,steer:hero.steer,look:(r.name==='elon'?hero.lookE:hero.lookJ)||[0,0],wave:r.name==='jensen'?hero.wave??1:0,...(r.name==='elon'?hero.faceE:hero.faceJ)},first);if(riders.list.length)poseCrew(heroM(),riders.list,t,first)}
export const heroM=()=>M.trs(hero.p,hero.q);
// how hard the car's jets press on the water below it
R.hov=()=>{const h=hero.on&&hero.p?hero.p[1]+2.6:99;return h<30&&h>-1?[hero.p[0],hero.p[2],h,Math.pow(1-Math.max(h,0)/30,1.4)]:[0,0,0,0]};
const LS=[,.030,.10];
function each(fn,l){const m=heroM(),pm=hero.pp?M.trs(hero.pp,hero.pq):m;fn(l?hero.car.lb[l]:hero.car.body,m,pm);for(let i=0;i<4;i++)fn(l?hero.car.lw[i>>1]:hero.car.wheels[i>>1],wheelM(m,i,hero.spin*(i&1?1:-1),hero.steer),wheelM(pm,i,hero.spin*(i&1?1:-1),hero.steer));}
function draw(Pn,p,pix){if(!hero.on)return;use(pHero,{tScr:hero.scr,uThr:hero.thr});each((g,m,pm)=>{gl.uniformMatrix4fv(pHero.u.uM.l,false,m);gl.uniformMatrix4fv(pHero.u.uPM.l,false,pm);gl.bindVertexArray(g.v0);gl.drawElements(gl.TRIANGLES,g.ni,g.it,0)});drawCrew(0,pix);if(crew.walk){heads.wind=0;heads.wt=riders.wt;heads.pwt=riders.pwt;drawHeads(I,I,pix);return}drawRiders(heroM(),hero.pp?M.trs(hero.pp,hero.pq):heroM(),pix,!R.film&&V.len(V.sub(p,hero.p))>6)}
function shadow(i,Pn,g0,p){if(!hero.on||i>2)return;use(pHeroS,g0);each((g,m)=>{gl.uniformMatrix4fv(pHeroS.u.uM.l,false,m);gl.bindVertexArray(g.v0);gl.drawElements(gl.TRIANGLES,g.ni,g.it,0)},R.film?0:i);drawCrew(g0,0,i);if(crew.walk){if(!i)castHeads(I,g0);return}shadowRiders(heroM(),g0,i)}
function glass(Pn,p){if(!hero.on)return;const m=heroM();gl.blendFunc(gl.ONE,gl.SRC_ALPHA);drawLens(crew.walk?I:m,hero.sunV??1);use(pGl,{uM:m,uSunV:hero.sunV??1,uPol:R.film?.42:.8});gl.bindVertexArray(hero.car.glass.v0);gl.enable(gl.CULL_FACE);for(const f of[gl.FRONT,gl.BACK]){gl.cullFace(f);gl.drawElements(gl.TRIANGLES,hero.car.glass.ni,hero.car.glass.it,0)}gl.disable(gl.CULL_FACE)}
