// The two passengers: one continuous skin from forehead to fingertips, eyes that are wet and look, hair strand by strand, and
// clothes with thread on them. The shapes come from tools/women; light, pores, embroidery and movement are worked out here.
import {gl,prog,use,set,V,Q,M,buf,lib,tex,globals,PHONE,rng} from './gl.js'
import {unpack} from './city.js'
import {R} from './render.js'
import {thin} from './mesh.js'
import {motions} from './folk.js'
import {bakeFine,eyeball,guests} from './people.js'
import './complexion.js'

const LOOK=[
 {skin:[.740,.300,.186],lip:[.470,.046,.040],scalp:[.045,.024,.015],brow:[.050,.028,.018],lash:[.010,.007,.006],
  root:[.048,.0160,.0072],mid:[.088,.0260,.0096],tip:[.120,.0350,.0122],iris:[.036,.0145,.0062],iris2:[.066,.029,.0110],n:52000,thick:.000125},
 {skin:[.790,.372,.300],lip:[.690,.215,.225],scalp:[.115,.070,.038],brow:[.050,.029,.024],lash:[.016,.010,.008],
  root:[.185,.082,.038],mid:[.700,.335,.150],tip:[.980,.600,.320],iris:[.062,.092,.135],iris2:[.120,.120,.120],n:52000,thick:.000118}]

lib.womanbones=`
uniform mat4 uW,uPW,uBn[18],uPB[18];
mat4 rig(mat4 b[18],uvec4 i,vec4 w){return b[i.x]*w.x+b[i.y]*w.y+b[i.z]*w.z+b[i.w]*w.w;}
`
const skinVS=`
#include common
#include womanbones
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec4 a2;layout(location=3) in vec4 a3;
layout(location=4) in vec4 a4;layout(location=5) in uvec4 a5;layout(location=6) in vec4 a6;layout(location=7) in vec4 a7;
layout(location=8) in vec4 m0;layout(location=9) in vec4 m1;layout(location=10) in vec4 m2;layout(location=11) in vec4 m3;layout(location=12) in vec4 m4;
layout(location=13) in vec4 q0;layout(location=14) in vec4 q1;layout(location=15) in vec4 q3;
uniform float uMs[5],uF[5],uPF[5],uSide,uR;uniform vec3 uE0,uE1;
uniform float uTint;out vec3 vP,vN,vO,vPr,vBN,vTn;out vec4 vA,vB,vC;out float vAO;
vec3 face(vec3 p,float f[5]){
 float s=1.+uSide*clamp(p.x*24.,-1.,1.);
 vec3 d=m0.xyz*uMs[0]*f[0]+m1.xyz*uMs[1]*f[1]*s+m2.xyz*uMs[2]*f[2]+m3.xyz*uMs[3]*f[3]+m4.xyz*uMs[4]*f[4];
 vec3 q=p+d;
 // a lid slides over the eyeball, it does not cut through it
 float k=dot(m0.xyz,m0.xyz)*uMs[0]*uMs[0];
 if(k>1e-9){vec3 e=p.x>0.?uE0:uE1;vec3 r=q-e;float l=length(r),w=length(p-e);if(w<uR*1.32)q=e+r/l*max(l,mix(uR+.0004,w,.985));}
 return q;}
void main(){
 vec3 p=a0.xyz/16000.,q=face(p,uF);mat4 b=rig(uBn,a5,a6);
 vP=(uW*(b*vec4(q,1.))).xyz;vPr=(uPW*(rig(uPB,a5,a6)*vec4(face(p,uPF),1.))).xyz;
 mat3 r=mat3(uW)*mat3(b);
 vN=r*(a1.xyz+q0.xyz*uF[0]+q1.xyz*uF[1]+q3.xyz*uF[3]);vBN=r*a7.xyz;vAO=a7.w;
 vO=p;vA=a2;vB=a3;vC=a4;vTn=mix(vec3(1.),vec3(m0.w,m1.w,m2.w)*2.,uTint);gl_Position=uVP*vec4(vP,1.);}`
const pSkin=prog('womanSkin',skinVS,`
#include gbuf
uniform float uTint;
#include skin
uniform float uPix,uJawO;uniform int uGirl;uniform vec3 uMouth,uE0,uE1,uBrowC;
in vec3 vP,vN,vO,vPr,vBN,vTn;in vec4 vA,vB,vC;in float vAO;
void main(){
 vec3 n=normalize(vN);float px=length(vP)*uPix,ro,ao=vAO,behind=uMouth.z-vO.z;
 if(vC.w>.12){
   vec3 c;
   if(vC.w<.4){ // teeth: ivory, a little clearer at the edges, darker towards the back
     c=vec3(.66,.60,.50)*(.90+.12*vn(vO.xy*vec2(420.,160.)));c*=mix(1.,.22,smoothstep(.004,.030,-vO.z+uMouth.z+.018));ro=.16;ao=max(ao,.30);}
   else{c=vec3(.42,.16,.14)*(.8+.4*vn3(vO*900.));ro=.32;ao=max(ao,.12);}
   gb(c,0.,n,ro,vec3(0),ao*.8,1.,vPr+uPCam);return;}
 vec3 c=skinCol(vO,vec4(vA.x,0.,vA.z,vA.w*.55),vB,px,ro)*mix(vTn,vec3(1.),vA.x);c=mix(c,uScalpC*.45,smoothstep(.45,1.,vA.z));
 // the skin under the brows carries their colour
 c=mix(c,uBrowC*1.5,vA.y*.80);
 // thin lids let light through: no dark hollows around the eyes
 {vec3 q=vec3(abs(vO.x),vO.yz)-uE0;float z=exp(-dot(q.xy*vec2(1.,1.35),q.xy*vec2(1.,1.35))*3600.)*step(0.,q.z);ao=mix(ao,1.,.60*z);}
 // the inside of the mouth
 float deep=smoothstep(.9,1.,vA.x)*smoothstep(-.012,-.002,behind-.016);
 c=mix(c,vec3(.10,.025,.022),deep);ao*=1.-.8*deep;
 // lips: fine vertical creases, moist
 float cre=vn(vec2(vO.x*1500.,vO.y*160.));vec3 lc=uLipC*(.78+.36*cre);
 c=mix(c,lc,vA.x*.55*(1.-deep));ro=mix(ro,.34+.12*cre,vA.x);
 // a thin line at the lashes, soft shade in the crease of the lid
 vec3 e=vec3(abs(vO.x),vO.yz)-vec3(uE0.x,uE0.y,uE0.z);
 float lid=exp(-dot(e.xy-vec2(.001,.0085),(e.xy-vec2(.001,.0085))*vec2(3600.,26000.)))*step(0.,e.z);
 c*=1.-lid*vec3(.04,.05,.05);
 c=mix(c,vec3(.020,.012,.010),vC.x*(1.-vA.w*.7)*.93);
 // nails: polished, with a pale tip
 if(vC.y>.02){vec3 k=uGirl==0?vec3(.30,.010,.020):vec3(.66,.40,.36);c=mix(c,k,smoothstep(.35,.65,vC.y));ro=mix(ro,.13,smoothstep(.35,.65,vC.y));}
 float k=smoothstep(.0011,.00035,px)*(1.-smoothstep(.3,.6,vC.y));
 if(px<.0024)n=bump(n,vO,max(px*.7,.00007),vB.w*1.5*(1.-vA.x),vA.x,k);
 if(k>0.&&vA.z<.6){float a=vor(vO*930.).x,q=smoothstep(.34,.06,a)*vB.w*k*(1.-vA.x);c*=1.-q*vec3(.08,.14,.15);ro+=q*.08;}
 ro+=mix(.10,-.08,uTint)*(1.-vA.x)*(1.-vA.z);gb(c,6.,n,clamp(ro,.12,.8),vec3(vC.z,octE(normalize(vBN))),ao,1.,vPr+uPCam);}`)
const pSkinS=prog('womanSkinS',`
#include common
#include womanbones
layout(location=0) in vec4 a0;layout(location=5) in uvec4 a5;layout(location=6) in vec4 a6;
void main(){gl_Position=uVP*(uW*(rig(uBn,a5,a6)*vec4(a0.xyz/16000.,1.)));}`,'void main(){}')
// ---- eyes
const pEye=prog('womanEye',`
#include common
#include womanbones
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=7) in vec4 a7;uniform mat4 uE,uPE;
out vec3 vP,vPr,vE,vNe,vV,vBN,vO;out float vAO;flat out mat3 vR;
void main(){mat4 k=uW*uBn[4]*uE;vP=(k*vec4(a0,1.)).xyz;vPr=(uPW*uPB[4]*uPE*vec4(a0,1.)).xyz;mat3 r=mat3(k);vR=r;vE=a0;vNe=a1.xyz;
 vV=transpose(r)*(-vP);vBN=mat3(uW)*mat3(uBn[4])*a7.xyz;vAO=a7.w;vO=mat3(uE)*a0;gl_Position=uVP*vec4(vP,1.);}`,`
#include gbuf
in vec3 vP,vPr,vE,vNe,vV,vBN,vO;in float vAO;flat in mat3 vR;uniform vec3 uIr,uIr2,uSunL;uniform float uPup,uSd,uBack,uLid,uMir;
#include cornea
void main(){vec3 n,dn,c;float ro,sp;vec3 e=vE-vec3(0.,0.,uBack);
 cornea(vNe,vV,e,uIr,uIr2,uSunL,uPup,uSd,n,dn,c,ro,sp);
 // the upper lid and its lashes shade the eye; the inner corner is pink
 c*=1.-.55*smoothstep(uLid-.0042,uLid+.0004,vO.y);
 float in_=smoothstep(.0095,.0135,-vO.x*uMir);c=mix(c,vec3(.50,.215,.17),in_*.8);ro=mix(ro,.12,in_);
 float ao=vAO;/* the bright window everybody has in the eye */{vec3 r=reflect(-normalize(vV),n);vec3 q=normalize(vec3(uMir*0.-.30,.42,.86));float d=dot(r,q);c=mix(c,vec3(1.),smoothstep(.985,.992,d)*step(0.,vE.z));sp=max(sp,smoothstep(.985,.992,d));}
 n=normalize(vR*n);dn=normalize(vR*dn);gb(c,11.,n,ro,vec3(sp,octE(dn)),ao,1.,vPr+uPCam);}`)
// ---- hair
lib.womanhair=`
#include womanbones
layout(location=0) in uvec4 i0;layout(location=1) in vec4 i1;
uniform highp sampler2D tG;uniform vec3 uS,uPS,uNeck,uSkull;uniform float uSeg,uWid,uWind,uWT,uCurl;
ivec2 gc(uint g,int k){return ivec2(int(g%40u)*24+k,int(g/40u));}
vec3 gp(uint g,float x){int i=int(min(floor(x),22.));float f=x-float(i);vec3 a=texelFetch(tG,gc(g,max(i-1,0)),0).xyz,b=texelFetch(tG,gc(g,i),0).xyz,c=texelFetch(tG,gc(g,i+1),0).xyz,d=texelFetch(tG,gc(g,min(i+2,23)),0).xyz;return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}
float hs(float n){return fract(sin(n)*43758.5453);}
vec3 strand(float t,float T,vec3 sway){
 float r=float(i0.w)/65535.;vec3 h=vec3(hs(r*91.7),hs(r*57.3+1.),hs(r*33.1+2.))-.5;float x=t*23.*(.80+.20*hs(r*13.7));
 vec3 root=texelFetch(tG,gc(i0.x,0),0).xyz,A=gp(i0.x,x),p=A+(gp(i0.y,x)-A)*i1.x+(gp(i0.z,x)-A)*i1.y,n=normalize(root-uSkull);
 vec3 j=vec3(i1.zw,h.x*.2)*.0032;j-=n*dot(j,n);p+=j*(1.-.62*smoothstep(0.,.6,t));vec3 k=h*.0011;p+=(k-n*dot(k,n)*.6)*(1.-.78*smoothstep(0.,.5,t));/* thin strands lie over and under each other */p+=n*(fract(i1.z*7.31+i1.w*3.17)-.35)*.0058*smoothstep(0.,.12,t);
 // single hairs that left their lock, and the small wander every hair has
 float fl=step(.955,hs(r*71.3)),L=length(A-root);p+=h*(t*(.0008+.0170*fl*t));
 p+=vec3(sin(t*19.+h.x*21.),cos(t*16.+h.y*17.),sin(t*23.+h.z*19.))*(.00030+.0016*fl)*uCurl*smoothstep(.05,.5,t)*(.4+2.*abs(h.z));
 float f=pow(clamp(L/.42,0.,1.),1.45);vec3 o=normalize(p-vec3(0.,min(p.y,uSkull.y),uSkull.z*.3));vec3 d=sway*f*(1.+.5*h.y);
 float q=T*7.3+p.x*30.+p.z*13.,s=T*11.1+p.y*25.+h.x*2.;d+=uWind*f*vec3(.020*sin(s)+.010*sin(q*2.3),.012*sin(q)+.008*sin(s*1.7),.018*sin(q*1.4+h.y*3.))*(1.+fl);
 d-=o*min(0.,dot(d,o))*.9;return p+d;}
vec4 hang(vec3 p,mat4 b[18]){float w=.92*smoothstep(uNeck.y+.075,uNeck.y-.055,p.y);return b[4]*vec4(p,1.)*(1.-w)+b[2]*vec4(p,1.)*w;}
`
const pHair=prog('womanHair',`
#include common
#include womanhair
uniform sampler2D tB;uniform float uPix,uPWT,uMinW,uScl;uniform vec3 uH0,uH1,uH2;uniform int uGirl;
out vec3 vT,vP,vPr,vBN,vC;out float vAO,vAl;flat out float vR;
void main(){float t=float(gl_VertexID>>1)/uSeg,s=float(gl_VertexID&1)*2.-1.,t2=min(t,.975);
 vec3 a=strand(t,uWT,uS),a0=strand(t2,uWT,uS),a1=strand(t2+.025,uWT,uS);
 vec3 p=(uW*hang(a,uBn)).xyz;vPr=(uPW*hang(strand(t,uPWT,uPS),uPB)).xyz;vT=normalize((uW*(hang(a1,uBn)-hang(a0,uBn))).xyz);
 float r=float(i0.w)/65535.,px=length(p)*uPix,w=uWid*uScl*(1.-.65*t*t*t)*(.8+.4*hs(r*7.)),W=max(w,px*uMinW);vAl=w/W;
 vec3 sd=normalize(cross(vT,p));p+=sd*s*W*.5;vPr+=sd*s*W*.5;vP=p;
 vec4 bn=texelFetch(tB,gc(i0.x,int(t*18.4+.5)),0);vBN=mat3(uW)*mat3(uBn[4])*bn.xyz;vAO=mix(bn.w,1.,.22);
 float lock=texelFetch(tG,gc(i0.x,0),0).w,sub=hs(i1.z*17.3+i1.w*5.1),q=hs(r*131.);
 vec3 c=mix(uH0,uH1,smoothstep(.02,uGirl==0?.45:.18,t));c=mix(c,uH2,smoothstep(.35,1.,t+.35*(lock-.5)));
 float over=fract(i1.z*7.31+i1.w*3.17);c*=(.62+.76*q*q)*(.52+.46*lock+.30*sub)*mix(.22,1.45,smoothstep(.0,.85,over));c=mix(c,uH2,smoothstep(.62,.95,.5*lock+.5*sub)*(uGirl==0?.30:.60)*smoothstep(.02,.3,t));vC=c;vR=r;gl_Position=uVP*vec4(p,1.);}`,`
#include gbuf
in vec3 vT,vP,vPr,vBN,vC;in float vAO,vAl;flat in float vR;
void main(){if(vAl<.995&&fract(vR*917.31+float(uFrame&255)*.61803399)>vAl)discard;
 gb(vC,7.,normalize(vBN),.52,vec3(vR,octE(normalize(vT+(fract(vec3(vR*511.3,vR*173.9,vR*97.7))-.5)*.22))),vAO,1.,vPr+uPCam);}`)
const pHairS=prog('womanHairS',`
#include common
#include womanhair
uniform float uAl;out float vAl;flat out float vR;
void main(){float t=float(gl_VertexID>>1)/uSeg,s=float(gl_VertexID&1)*2.-1.;vec3 a=strand(t,uWT,uS),b=strand(t+.03,uWT,uS);
 vec3 p=(uW*hang(a,uBn)).xyz,T=normalize((uW*(hang(b,uBn)-hang(a,uBn))).xyz);p+=normalize(cross(T,vec3(uVP[0][2],uVP[1][2],uVP[2][2])))*s*uWid*.5;gl_Position=uVP*vec4(p,1.);}`,'void main(){}')
// ---- brows and lashes, hair by hair, carried by the skin they grow from
const pFib=prog('womanFib',`
#include common
#include womanbones
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec4 a2;layout(location=3) in vec4 a3;layout(location=4) in vec4 a4;layout(location=5) in vec4 a5;
uniform float uF[5],uPF[5],uPix;uniform vec3 uBrow,uLash;out vec3 vT,vP,vPr,vBN,vC;out float vAl;flat out float vR;
vec3 at(float t,float f[5],out vec3 T){float g=a3.w*f[0]*1.05,c=cos(g),s=sin(g);mat3 r=mat3(1.,0.,0.,0.,c,s,0.,-s,c);T=r*(a1.xyz+2.*a2.xyz*t);return a0.xyz+a3.xyz*f[0]+a4.xyz*f[2]+a5.xyz*f[1]+r*(a1.xyz*t+a2.xyz*t*t)*a0.w;}
void main(){float t=float(gl_VertexID>>1)/5.,s=float(gl_VertexID&1)*2.-1.;vec3 T,T2;vec3 q=at(t,uF,T),q2=at(t,uPF,T2);mat4 k=uW*uBn[4];
 vec3 p=(k*vec4(q,1.)).xyz;vPr=(uPW*uPB[4]*vec4(q2,1.)).xyz;vT=normalize(mat3(k)*T);float px=length(p)*uPix,w=a1.w*(1.-.85*t*t),W=max(w,px*.9);vAl=w/W;
 vec3 sd=normalize(cross(vT,p));p+=sd*s*W*.5;vPr+=sd*s*W*.5;vP=p;vBN=mat3(k)*vec3(0.,.25,1.);float r=fract(a2.w);vC=a2.w<2.?uBrow*(.6+.9*r):uLash;vR=r;gl_Position=uVP*vec4(p,1.);}`,`
#include gbuf
in vec3 vT,vP,vPr,vBN,vC;in float vAl;flat in float vR;
void main(){if(vAl<.995&&fract(vR*917.31+float(uFrame&255)*.61803399)>vAl)discard;gb(vC,7.,normalize(vBN),.70,vec3(vR,octE(normalize(vT))),.6,1.,vPr+uPCam);}`)
// ---- clothes and jewellery
const clothVS=`
#include common
#include womanbones
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec2 a2;layout(location=3) in uvec4 a3;layout(location=5) in uvec4 a5;layout(location=6) in vec4 a6;layout(location=7) in vec4 a7;
uniform vec3 uS,uPS,uD,uPD;uniform float uWind,uWT,uPWT;
out vec3 vP,vN,vPr,vO,vBN;out vec2 vU;out float vAO;flat out int vK;
vec3 move(vec3 p,vec3 s,vec3 d,float T){float k=float(a3.y)/255.;
 if(a3.x>=6u&&a5.x==4u){p+=s*vec3(1.,0.,1.)*a2.x*2.2;return p;}
 float f=k*k;vec2 o=normalize(p.xz-vec2(0.,.017)+1e-5);p+=d*f;float a=atan(o.x,o.y);
 p.xz+=o*uWind*f*(.012*sin(a*5.+T*8.)+.008*sin(a*9.-T*12.6))+o*f*max(0.,-d.y)*.5;return p;}
void main(){vec3 p=a0.xyz/16000.;mat4 b=rig(uBn,a5,a6);vP=(uW*(b*vec4(move(p,uS,uD,uWT),1.))).xyz;vPr=(uPW*(rig(uPB,a5,a6)*vec4(move(p,uPS,uPD,uPWT),1.))).xyz;
 mat3 r=mat3(uW)*mat3(b);vN=r*a1.xyz;vBN=r*a7.xyz;vAO=a7.w;vO=p;vU=a2;vK=int(a3.x);gl_Position=uVP*vec4(vP,1.);}`
const pCloth=prog('womanCloth',clothVS,`
#include gbuf
uniform float uPix,uBust,uWaist;uniform int uGirl;uniform vec3 uSkinC;
in vec3 vP,vN,vPr,vO,vBN;in vec2 vU;in float vAO;flat in int vK;
// height field to normal, straight from the picture
vec3 lift(vec3 n,float h){vec3 dx=dFdx(vP),dy=dFdy(vP),a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-g);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}
// one patch of embroidery: x height, y which thread (1 gold, 2 champagne, 3 dark red), z direction of the stitches, w cover
float kd0(vec2 g){return h12(g+3.7);}
vec4 sew(vec2 p){vec4 o=vec4(0);const float S=.074;vec2 i=floor(p/S);
 // stems wind between the flowers
 for(int k=0;k<2;k++){vec2 q=k==0?p:rot(p,1.15)+.031;float y=q.y/(S*.72)+.32*sin(q.x*62.+floor(q.y/(S*.72))*2.1),d=abs(fract(y)-.5)*S*.72;float th=k==0?.0030+.0011*sin(q.x*140.+floor(y)*4.):.0017;float w=smoothstep(th,th-.0010,d);if(w>o.w)o=vec4((k==0?1.:.5)*w,k==0?2.:3.,q.x,w);
  // small leaves on both sides of the stem
  float cx=.0135,c=floor(q.x/cx);vec2 l=vec2(fract(q.x/cx)-.5,(fract(y)-.5)*S*.72/cx);float sd=mod(c,2.)*2.-1.;l.y=l.y*sd-.42;l=rot(l,.75*sd*0.+.75);float lf=1.-length(l*(k==0?vec2(1.45,6.5):vec2(1.7,3.6)));if(lf>0.&&lf*1.2>o.x&&h12(vec2(c,floor(y)+float(k)*7.))<(k==0?.42:.66))o=vec4(.45+.6*lf,k==0?2.:3.,l.x*.0135+abs(l.y)*.02,smoothstep(0.,.12,lf));}
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(x,y),r=h22(g+17.),c=(g+.5+(r-.5)*.42)*S,q=p-c;float R=kd0(g)<.17?mix(.0165,.0215,r.x):mix(.0270,.0370,r.x),a=atan(q.y,q.x)+r.y*6.28,l=length(q)/R;if(l>1.35)continue;
  float kd=h12(g+3.7);
  if(kd<.17){ // a flat champagne flower with a knotted middle
   float pa=abs(cos(a*2.5)),e=l/(.55+.40*pow(pa,.6));if(e<1.){float h=.8+.7*sqrt(max(0.,1.-e*e))-.4*smoothstep(.10,.0,pa);if(h>o.x)o=vec4(h,2.,l*.02,smoothstep(1.,.93,e));}
   if(l<.16)o=vec4(1.9,1.,q.x,1.);
  }else if(kd<.74){ // a gold spray, open like a fan: ribs, veins and a scalloped rim
   // seven stalks from one point, each closed at its end by a small loop, with thread zigzags between them: open lace, cloth shows through
   vec2 f=rot(q,r.y*6.28)/R;f.y+=.55;float b=atan(f.x,f.y),lr=length(f);if(abs(b)<.98&&lr<1.62){float n5=b*3.85,id=floor(n5+.5),fr=(n5-id)/3.85*lr,len=1.36-.085*id*id*.8;float w=smoothstep(.050,.028,abs(fr))*step(lr,len);
    vec2 lp=vec2(fr,lr-len);float lo=abs(length(lp*vec2(1.,.72))-.105);w=max(w,smoothstep(.045,.022,lo));w=max(w,smoothstep(.040,.018,abs(fract(lr*4.6-abs(fr)*3.2)-.5)/4.6)*step(.34,lr)*step(lr,len-.12)*step(abs(fr),.13));w=max(w,smoothstep(.040,.02,abs(length(lp-vec2(0,-.30))-.09)));if(w>.05&&1.2*w>o.x)o=vec4(1.3*w,1.,(lr+b)*.02,w);}
  }else{ // a dark red sprig
   vec2 f=rot(q,r.y*6.28)/R;for(int k=0;k<5;k++){float t=float(k)*.34-.7,sd=mod(float(k),2.)*2.-1.;vec2 m=rot(f-vec2(sd*.24,t),sd*.8);float e=length(m*vec2(4.6,2.7));if(e<1.&&1.1>o.x)o=vec4(1.1*sqrt(1.-e*e)+.2,3.,m.y*.02,smoothstep(1.,.85,e));}float w=smoothstep(.07,.03,abs(f.x-.08*sin(f.y*4.)))*step(abs(f.y),.95);if(w>o.w)o=vec4(.6*w,3.,f.y*.02,w);}}
 return o;}
void main(){vec3 n=normalize(vN);if(dot(n,vP)>0.)n=-n;float px=length(vP)*uPix,m=0.,ro=.6,ao=vAO;vec3 c=vec3(.5),e=vec3(0);float fine=smoothstep(.0011,.00030,px);
 if(vK==0){ // crimson satin below, embroidered tulle over shoulders and sleeves
   float x=vO.x,ed=uBust+.017*cos(clamp(abs(abs(x)-.070)*24.,0.,3.14159))*step(abs(x),.20),sheer=max(smoothstep(-.0008,.0008,vO.y-ed),smoothstep(.162,.164,abs(x)));
   vec4 s=sew(vU);float net=0.;vec3 satin=vec3(.300,.0065,.0330);
   float wv=(vn(vU*vec2(9.,22.))-.5)*.0042+(vn(vU*vec2(31.,54.)+7.)-.5)*.0009;
   vec2 t=abs(fract(vU*430.+vec2(0.,.5)*mod(floor(vU.x*430.),2.))-.5);net=smoothstep(.34,.47,max(t.x,t.y));
   c=mix(satin,vec3(.250,.0155,.0240)*(.86+.28*net*fine),sheer);ro=mix(.34,.52,sheer);
   float hem=smoothstep(.0032,.0020,abs(vO.y-ed-.001))*step(abs(x),.163);float th=fine*(.5+.5*sin(s.z*9000.));float cover=max(s.w,0.);
   vec3 col=s.y<1.5?vec3(.66,.355,.062):s.y<2.5?vec3(.62,.47,.33):vec3(.120,.0030,.0085);col*=.62+.62*th;
   float h=wv*(1.-sheer)+cover*(s.x*.00052+th*.00007)*smoothstep(.0016,.0005,px);
   c=mix(c,col,cover);ro=mix(ro,s.y<1.5?.47:s.y<2.5?.50:.42,cover);
   if(hem>.3){c=vec3(.52,.33,.13)*(.7+.5*sin(vO.x*2400.)*fine);m=3.;ro=.47;h+=.0006*hem;}
   ao*=1.-.35*smoothstep(.02,.5,cover)*(1.-cover);n=lift(n,h);
 }else if(vK<=4){ // chiffon in fine pleats
   bool sk=vK==1,sa=vK==3;float u=sk?vU.x*6.2832*.16:vU.x,f=sk?u*2.*3.14159/.0098:u*2.*3.14159/.0062;f+=.9*sin(vU.y*(sk?9.:26.)+u*40.)+1.2*vn(vec2(u*60.,vU.y*8.));
   float w=.5+.5*sin(f),fold=pow(w,.7);c=vec3(.300,.545,.790);
   c=mix(c*.70,c*1.10,fold);float h=fold*(sk?.0009:.00115)*smoothstep(.0022,.0008,px)+(vn(vU*vec2(24.,11.))-.5)*.0020;ro=.50;
   if(sa){float y=(vO.y-uWaist);h=(.5+.5*sin(y*620.+1.4*vn(vec2(vO.x*22.,y*40.))))*.0014;c=vec3(.215,.440,.690)*(.80+.3*sin(y*620.));ro=.36;
    // crystals stitched along both edges of the sash
    float yy=min(abs(y-.0245),abs(y+.0245)),xx=(fract(vU.x*6.2832*20.)-.5)*.0065;float d=length(vec2(xx,yy));if(d<.0021){m=10.;c=vec3(.75,.86,.95);ro=.04;n=normalize(n+.55*normalize(vec3(h22(floor(vec2(vU.x*125.66,y*90.)*4.))-.5,.2)));h=0.;}}
   vec3 v=normalize(-vP);float rim=pow(1.-max(0.,dot(n,v)),3.);n=lift(n,h);c+=vec3(.10,.13,.15)*rim;
 }else if(vK==5){c=uGirl==0?vec3(.20,.008,.014):vec3(.34,.47,.60);ro=.22;m=1.;m=0.;if(vN.y<0.&&vO.y<.0)c=vec3(.03);}
 else if(vK==6){c=vec3(.80,.57,.24);m=8.;ro=.16;}
 else if(vK==7){c=vec3(.80,.88,.95);m=10.;ro=.03;vec3 f=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(f,vP)>0.)f=-f;n=f;}
 else if(vK==8){c=vec3(.22,.004,.012);m=10.;ro=.04;}
 else if(vK==10){float a=atan(vU.x,vU.y),r=length(vU);c=vec3(.78,.76,.70);float tk=smoothstep(.10,.05,abs(fract(a/6.2832*12.+.5)-.5))*smoothstep(.72,.75,r)*smoothstep(.93,.90,r);vec2 p1=rot(vU,-.9),p2=rot(vU,1.6);float hd=max(step(abs(p1.x),.035)*step(0.,p1.y)*step(p1.y,.52),step(abs(p2.x),.025)*step(0.,p2.y)*step(p2.y,.78));c=mix(c,vec3(.03),max(tk,hd));ro=.10;}
 gb(c,m,n,ro,e,ao,1.,vPr+uPCam);}`)
const pClothS=prog('womanClothS',clothVS,'void main(){}')
const pOcc=prog('womanOcc','layout(location=0) in vec4 a0;uniform mat4 uVP;uniform float uK;void main(){gl_Position=uVP*vec4(a0.xyz*uK,1.);}','void main(){}')

export const women=[]
const att=(l,b,n,t,norm,int,dv,st=0,o=0)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);int?gl.vertexAttribIPointer(l,n,t,st,o):gl.vertexAttribPointer(l,n,t,!!norm,st,o);if(dv)gl.vertexAttribDivisor(l,dv)}
const quads=q=>{const o=new Uint32Array(q.length/4*6);let j=0;for(let i=0;i<q.length;i+=4){o[j++]=q[i];o[j++]=q[i+1];o[j++]=q[i+2];o[j++]=q[i];o[j++]=q[i+2];o[j++]=q[i+3]}return o}
const S=16000
export async function loadWomen(){
 const raw=window.__PORTRAITS?window.__PORTRAITS():new Uint8Array(await(window.__GET?.portraits||fetch('./portraits.bin').then(r=>r.arrayBuffer())))
 let u=await unpack(raw);if(u.byteOffset%4)u=u.slice()
 const n=new DataView(u.buffer,u.byteOffset).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(u.subarray(4,4+n))),base=u.byteOffset+4+n
 const T={s:Int16Array,b:Uint8Array,i:Uint32Array,f:Float32Array,h:Uint16Array,c:Int8Array}
 head.forEach((m,k)=>{
  const g=q=>{const[o,l,t]=m.S[q];return new T[t](u.buffer,base+o,l)},A=gl.ARRAY_BUFFER,I=gl.ELEMENT_ARRAY_BUFFER,B={}
  for(const q of['p','n','A','B','C','bi','bw','m0','m1','m2','m3','m4','q0','q1','q2','cp','cn','cu','ck','cbi','cbw'])B[q]=buf(g(q),A)
  const w={k,L:LOOK[k],meta:m,H:m.H,eyes:m.eyes,R:m.R,ms:new Float32Array(m.ms),f:new Float32Array(5),pf:new Float32Array(5),gaze:[0,0],pgaze:[0,0],side:0,
   hair:{p:V3(),v:V3()},skirt:{p:V3(),v:V3()},body:{p:V3(),v:V3()},s:V3(),ps:V3(),d:V3(),pd:V3(),wind:0}
  w.nv=m.S.p[1]/4;w.nc=m.S.cp[1]/4;w.cpu={p:g('p').slice(),n:g('n').slice(),cp:g('cp').slice(),cn:g('cn').slice(),g:g('g').slice()}
  const skin=(idx,face)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);att(0,B.p,4,gl.SHORT);att(1,B.n,4,gl.SHORT,1);att(2,B.A,4,gl.UNSIGNED_BYTE,1);att(3,B.B,4,gl.UNSIGNED_BYTE,1);att(4,B.C,4,gl.UNSIGNED_BYTE,1);att(5,B.bi,4,gl.UNSIGNED_BYTE,0,1);att(6,B.bw,4,gl.UNSIGNED_BYTE,1)
   if(face){for(let j=0;j<5;j++)att(8+j,B['m'+j],4,gl.SHORT,1);for(let j=0;j<3;j++)att(13+j,B['q'+j],4,gl.BYTE,1)}const q=quads(idx);gl.bindBuffer(I,buf(q,I));gl.bindVertexArray(null);return{v,n:q.length}}
  w.head=skin(g('fh'),1);w.body_=skin(g('fb'),0)
  w.raw={p:g('p').slice(),bi:g('bi').slice(),bw:g('bw').slice(),fh:quads(g('fh')),fb:quads(g('fb')),cp:g('cp').slice(),cbi:g('cbi').slice(),cbw:g('cbw').slice(),ck:g('ck').slice(),ct:g('ct').slice()}
  {const v=gl.createVertexArray();gl.bindVertexArray(v);att(0,B.cp,4,gl.SHORT);att(1,B.cn,4,gl.SHORT,1);att(2,B.cu,2,gl.FLOAT);att(3,B.ck,4,gl.UNSIGNED_BYTE,0,1);att(5,B.cbi,4,gl.UNSIGNED_BYTE,0,1);att(6,B.cbw,4,gl.UNSIGNED_BYTE,1);const t=g('ct');gl.bindBuffer(I,buf(t,I));gl.bindVertexArray(null);w.cloth={v,n:t.length}}
  {const b=buf(g('st'),A),v=gl.createVertexArray();gl.bindVertexArray(v);for(let j=0;j<6;j++)att(j,b,4,gl.FLOAT,0,0,1,96,j*16);gl.bindVertexArray(null);w.fib={v,n:m.S.st[1]/24}}
  // ---- hairs: each follows a guide and two of its companions in the same lock
  {const N=PHONE?w.L.n*.4|0:w.L.n,ng=m.ng,near=g('gn'),lk=g('gl'),rnd=rng(17+k),a=new Uint16Array(N*4),b=new Int16Array(N*4);for(let i=0;i<N;i++){const q=Math.floor(rnd()*ng),x=rnd(),y=rnd()*(1-x);a[i*4]=q;a[i*4+1]=near[q*4+1+(rnd()*3|0)];a[i*4+2]=near[q*4+1+(rnd()*3|0)];a[i*4+3]=rnd()*65535;/* hairs keep together in thin strands: four to six of them to every guide */const cl=rnd()*5|0,H=j=>{const v=Math.sin((q*7+cl)*12.9898+j*78.233)*43758.5453;return v-Math.floor(v)};a[i*4+1]=near[q*4+1+(H(1)*3|0)];a[i*4+2]=near[q*4+1+(H(2)*3|0)];const cx=H(3),cy=H(4)*(1-cx);b[i*4]=(cx*.8+x*.06)*32767;b[i*4+1]=(cy*.8+y*.06)*32767;b[i*4+2]=Math.max(-1,Math.min(1,H(5)*2-1))*32767;b[i*4+3]=Math.max(-1,Math.min(1,H(6)*2-1))*32767}
   const h=Math.ceil(ng/40),G=new Float32Array(960*h*4),c=w.cpu.g;w.at=(i,j)=>(Math.floor(i/40)*960+(i%40)*24+j)*4;for(let i=0;i<ng;i++)for(let j=0;j<24;j++){const o=w.at(i,j),s=(i*24+j)*3;G[o]=c[s]/S;G[o+1]=c[s+1]/S;G[o+2]=c[s+2]/S;G[o+3]=((lk[i]*.61803399)%1)}
   w.tG=tex(960,h,'RGBA32F',{near:true,data:G});w.gh=h;w.ng=ng;const v=gl.createVertexArray();gl.bindVertexArray(v);att(0,buf(a),4,gl.UNSIGNED_SHORT,0,1,1);att(1,buf(b),4,gl.SHORT,1,0,1);gl.bindVertexArray(null);w.hairv=v;w.nh=N}
  // the eyeball: her own size, the clear dome always the size of a real one
  const E=eyeball(m.R,m.R+.00143-.0079);w.eye=E;w.back=Math.sqrt(m.R*m.R-.0058*.0058)-.0104
  // ---- all the movements of the people in the street, worked out for her own bones
  const P={piv:m.piv,h:m.h,eye:[0,m.eyes[0][1],m.eyes[0][2]],hand:m.hand},how={ab:8,g:.90,two:1};const f=motions(P,how).out;f.set(motions(P,how,true).out.subarray(10*32*216,11*32*216),10*32*216);w.frames=f;w.piv=m.piv
  w.bones=new Float32Array(18*16);w.pb=new Float32Array(18*16);women.push(w)})
 guests.length=0;for(const w of women)guests.push({box:()=>center(w),cast:(vp,Mw,near)=>cast(w,{uVP:vp,uCam:Mw},near)})}
const V3=()=>[0,0,0]
// ---- soft light from all sides for skin, cloth and hair, measured once at the start
export function bakeWomen(){for(const w of women){const c=w.cpu,F=(a,k,n=a.length/4)=>{const o=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*4+j]/k;return o}
  const hp=F(c.p,S),hn=F(c.n,32767),cp=F(c.cp,S),cn=F(c.cn,32767),g=new Float32Array(c.g.length);for(let i=0;i<g.length;i++)g[i]=c.g[i]/S
  const eyes=[0,1].map(k=>{const n=w.eye.nv,p=new Float32Array(n*3),q=new Float32Array(n*3),e=w.eyes[k];for(let i=0;i<n;i++)for(let j=0;j<3;j++){p[i*3+j]=w.eye.p[i*3+j]+e[j];q[i*3+j]=w.eye.n[i*4+j]}return{p,n:q}})
  w.eye.v0=w.eye.v0||w.eye.vao()
  const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],rest=new Float32Array(18*16);for(let b=0;b<18;b++)rest.set(I,b*16)
  const occ=(hair)=>L=>{use(pOcc,{uVP:L,uK:1/S});for(const q of[w.head,w.body_,w.cloth]){gl.bindVertexArray(q.v);gl.drawElements(gl.TRIANGLES,q.n,gl.UNSIGNED_INT,0)}
    for(const e of w.eyes){use(pOcc,{uVP:M.mul(L,M.trs(e,Q.id())),uK:1});gl.bindVertexArray(w.eye.v0);gl.drawElements(gl.TRIANGLES,w.eye.ni,w.eye.it,0)}
    use(pHairS,{uVP:L,uW:new Float32Array(I),uBn:rest,uWid:hair,...hairU(w,V3(),0),uSeg:10});gl.bindVertexArray(w.hairv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,22,Math.min(w.nh,7000))}
  const face=bakeFine([{p:hp.subarray(0,w.H*3),n:hn.subarray(0,w.H*3)},{p:g,n:null,sig:85},eyes[0],eyes[1]],[0,w.eyes[0][1]-.02,.02],PHONE?60:130,occ(.00042),.21)
  const all=bakeFine([{p:hp,n:hn},{p:cp,n:cn},{p:g,n:null,sig:55}],[0,.82,0],PHONE?50:110,occ(.0010),.98)
  // what lies outside the fine measurement around the head comes from the coarse one
  const ao=all[0];for(let i=0;i<w.H;i++){const y=hp[i*3+1]-w.eyes[0][1]+.02,t=Math.max(0,Math.min(1,(Math.hypot(hp[i*3],y,hp[i*3+2]-.02)-.15)/.03));for(let j=0;j<4;j++)ao[i*4+j]=face[0][i*4+j]*(1-t)+ao[i*4+j]*t}
  const b7=(a)=>{const o=new Int16Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.max(-1,Math.min(1,a[i]))*32767;return buf(o)},sb=b7(ao),cb=b7(all[1]);for(const[v,b]of[[w.head.v,sb],[w.body_.v,sb],[w.cloth.v,cb]]){gl.bindVertexArray(v);att(7,b,4,gl.SHORT,1)}
  w.eyev=[0,1].map(k=>{const v=w.eye.vao();gl.bindVertexArray(v);att(7,buf(face[2+k]),4,gl.FLOAT);return v});gl.bindVertexArray(null)
  const T=new Float32Array(960*w.gh*4);for(let i=0;i<w.ng;i++)for(let j=0;j<24;j++){const s=(i*24+j)*4,y=g[(i*24+j)*3+1]-w.eyes[0][1]+.02,t=Math.max(0,Math.min(1,(Math.abs(y)-.12)/.06)),o=w.at(i,j);for(let q=0;q<4;q++)T[o+q]=face[1][s+q]*(1-t)+all[2][s+q]*t}
  w.tB=tex(960,w.gh,'RGBA32F',{near:true,data:T});delete w.cpu}}
// ---- posture
function sample(w,clip,time){const p=(time%1+1)%1*32,i=p|0,t=p-i,o=k=>(32*clip+(k&31))*216,a=o(i),b=o(i+1),s=w.frames,d=w.bones;for(let n=0;n<18;n++){for(let j=0;j<12;j++)d[n*16+(j%4)*4+(j>>2)]=s[a+n*12+j]*(1-t)+s[b+n*12+j]*t;d[n*16+15]=1}}
const turnAt=(m,c,q)=>{const a=M.trs(c,q),b=M.trs(c.map(v=>-v),Q.id());return M.mul(a,M.mul(b,m))}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
/* A weight on a spring: it stays behind when the car pulls away and swings on when it stops. k is how often it swings in a second, z how fast it calms down */
function spring(s,a,k,z,dt,max){const w=6.2832*k,n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++)for(let j=0;j<3;j++){s.v[j]+=(-w*w*s.p[j]-2*z*w*s.v[j]-a[j])*h;s.p[j]+=s.v[j]*h}const l=V.len(s.p);if(l>max)s.p=V.mul(s.p,max/l)}
export function poseWoman(i,world,clip,time,t,first,walk){const w=women[i];if(!w)return
 w.pw=first||!w.world?world:w.world;w.world=world;w.pb.set(w.bones);w.pf.set(w.f);w.pgaze=w.gaze;w.ps=[...w.s];w.pd=[...w.d];w.pt=first?t:w.t;const dt=Math.min(.1,Math.max(0,t-(w.t??t)));w.t=t
 sample(w,clip,time);const phase=t+i*2.77,cycle=(t+2.77*i)%13.8,hold=(a,b,r,f)=>ease((cycle-a)/r)*(1-ease((cycle-b)/f))
 // how the place she sits or stands in is being shaken
 {const p=[world[12],world[13],world[14]];let a=V3();if(first||!w.lp||dt<=0||V.len(V.sub(p,w.lp))>400*dt+2){w.lv=null;for(const s of[w.hair,w.skirt,w.body]){s.p=V3();s.v=V3()}}else{const v=V.mul(V.sub(p,w.lp),1/dt);if(w.lv){a=V.mul(V.sub(v,w.lv),1/dt);const l=V.len(a);if(l>26)a=V.mul(a,26/l)}w.lv=v}w.lp=p
  const inn=q=>[0,4,8].map(k=>world[k]*q[0]+world[k+1]*q[1]+world[k+2]*q[2]);const b=inn(a),v=w.lv?inn(w.lv):V3(),sp=V.len(v);w.speed=sp;if(dt>0){spring(w.hair,V.mul(b,.42),1.15,.24,dt,.16);spring(w.skirt,V.mul(b,.30),1.6,.30,dt,.10);spring(w.body,V.mul(b,.16),1.9,.42,dt,.035)}
  // the air stream of an open car
  const air=walk?0:Math.min(1,sp/55),dir=sp>.5?V.mul(v,-1/sp):V3();w.wind=walk?.10:.10+.75*air;w.s=V.add(w.hair.p,V.mul(dir,.055*air));w.d=V.add(w.skirt.p,V.mul(dir,(walk?.012:.004)*Math.min(1,sp)));if(walk)w.d[1]*=.3}
 // the back gives way first, then the shoulders, the head last
 {const b=w.bones,s=w.body.p,br=.0032*Math.sin(phase*1.72),pv=w.piv;const lean=Q.mul(Q.axis([1,0,0],Math.max(-.10,Math.min(.10,s[2]*2.4))),Q.axis([0,0,1],Math.max(-.10,Math.min(.10,-s[0]*2.4))));const at=[b[16]*pv[1][0]+b[20]*pv[1][1]+b[24]*pv[1][2]+b[28],b[17]*pv[1][0]+b[21]*pv[1][1]+b[25]*pv[1][2]+b[29],b[18]*pv[1][0]+b[22]*pv[1][1]+b[26]*pv[1][2]+b[30]];for(const j of[2,3,4,5,8]){const m=turnAt(b.subarray(j*16,j*16+16),at,lean);m[13]+=br+s[1]*.35;b.set(m,j*16)}
  // hands keep their place on the lap: the arm is led back from the shoulder
  if(clip===10||clip===4)for(const j of[5,8]){const o=b.subarray(j*16,j*16+16),e=b.subarray(j*16+16,j*16+32),p=pv[j+1],q=[0,1,2].map(k=>o[k]*p[0]+o[4+k]*p[1]+o[8+k]*p[2]+o[12+k]),r=[0,1,2].map(k=>e[k]*p[0]+e[4+k]*p[1]+e[8+k]*p[2]+e[12+k]);for(let k=0;k<3;k++)e[12+k]+=q[k]-r[k];const h=b.subarray(j*16+32,j*16+48),pw=pv[j+2],a1=[0,1,2].map(k=>e[k]*pw[0]+e[4+k]*pw[1]+e[8+k]*pw[2]+e[12+k]),a2=[0,1,2].map(k=>h[k]*pw[0]+h[4+k]*pw[1]+h[8+k]*pw[2]+h[12+k]);for(let k=0;k<3;k++)h[12+k]+=a1[k]-a2[k]}}
 // ---- the face: eyes settle first, the head follows, a smile grows and fades
 const look=(d,r)=>hold(.42+d,2.06+d,r,r)*.86-hold(3.37+d,5.8+d,r,r)+.48*hold(6.5+d,7.24+d,r,r)-.67*hold(9.25+d,12.15+d,r,r),turn=look(.14,.59),grin=hold(1.45,3.55,.92,1.24)+.66*hold(8.85,10.1,.68,1.65)
 let yaw=look(0,.072)*.30-turn*.16+.03*hold(1.22,1.77,.043,.05)-.04*hold(4.5,5.23,.06,.06)+.012*Math.sin(Math.floor(t*2.3+i)*12.7),pitch=-.10*hold(3.35,4.48,.084,.067)+.055*hold(6.48,7.21,.07,.06)+.008*Math.sin(Math.floor(t*1.9+i)*7.1)
 w.smile=(w.meta.rest||0)+grin*(i?.26:.24);w.side=(i?-1:1)*.10*hold(1.32,2.48,.5,.83)
 const jaw=.004+.075*hold(3.8,4.7,.46,.7)+.10*grin*(i?.55:.40),brow=.30*hold(.45,1.26,.28,.49)+.34*hold(6.4,7.14,.21,.64)+.10*grin,purse=.20*hold(.31,1.12,.36,.58)
 const c=w.piv[3],nod=f=>Q.mul(Q.axis([0,1,0],turn*.22*f),Q.mul(Q.axis([0,0,1],.045*Math.sin(phase*.75)*f),Q.axis([1,0,0],((clip===10?-.03:0)+.035*Math.sin(phase*1.2)+.03*brow)*f))),h=nod(1),b=w.bones,p3=[0,1,2].map(k=>b[48+k]*c[0]+b[52+k]*c[1]+b[56+k]*c[2]+b[60+k]),hd=w.piv[4]
 b.set(turnAt(b.subarray(48,64),p3,nod(.4)),48)
 {const q=[0,1,2].map(k=>b[48+k]*hd[0]+b[52+k]*hd[1]+b[56+k]*hd[2]+b[60+k]),q0=[0,1,2].map(k=>b[64+k]*hd[0]+b[68+k]*hd[1]+b[72+k]*hd[2]+b[76+k]);const m=turnAt(b.subarray(64,80),q0,h);for(let k=0;k<3;k++)m[12+k]+=q[k]-q0[k];b.set(m,64)}
 // she meets the eye of whoever looks at her from nearby
 {const m=M.mul(world,b.subarray(64,80)),e=[0,w.eyes[0][1],w.eyes[0][2]],o=[0,1,2].map(k=>m[k]*e[0]+m[4+k]*e[1]+m[8+k]*e[2]+m[12+k]),d=V.sub(globals.uCam||[0,0,0],o),ax=k=>d[0]*m[k]+d[1]*m[k+1]+d[2]*m[k+2],l=V.len(d),y=Math.atan2(ax(0),ax(8)),pt=Math.atan2(ax(4),Math.hypot(ax(0),ax(8))),on=ease((2.6-l)*1.2)*ease((.62-Math.abs(y))*4)*.9;w.dist=l;yaw=yaw*(1-on)+on*Math.max(-.44,Math.min(.44,y));pitch=pitch*(1-on)+on*Math.max(-.3,Math.min(.3,pt))}
 w.gaze=[yaw,pitch];let bl=0;for(const at of i?[.87,3.4,5.91,9.34,11.73]:[1.12,3.4,6.52,6.89,11.73]){const q=cycle-at;bl=Math.max(bl,ease(1-Math.abs(q)/(q<0?.076:.157))*(at===6.89?.81:1))}
 const lid=Math.max(-.12,.10*(w.smile-(w.meta.rest||0))-.75*pitch);w.f.set([lid+(1.02-lid)*bl,w.smile,brow,jaw,purse]);w.lidy=.0066-.0128*w.f[0];if(first){w.pb.set(w.bones);w.pf.set(w.f);w.pgaze=w.gaze;w.ps=[...w.s];w.pd=[...w.d];w.pt=t}}
// ---- drawing
const rm=(m,c)=>{const o=new Float32Array(m);o[12]-=c[0];o[13]-=c[1];o[14]-=c[2];return o}
const eyeM=(w,k,g)=>{const y=g[0]-(k?-1:1)*.012,p=g[1],z=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],x=V.norm(V.cross([0,1,0],z)),u=V.cross(z,x);return new Float32Array([...x,0,...u,0,...z,0,...w.eyes[k],1])}
const hairU=(w,s,t)=>({tG:w.tG,uS:s,uNeck:w.meta.neck,uSkull:[0,w.eyes[0][1]+.012,.018],uWind:w.wind,uWT:t,uCurl:w.k?1.5:1,uSwing:0})
const center=w=>{const b=w.bones,e=[0,w.eyes[0][1]-.015,.035],q=[0,1,2].map(k=>b[64+k]*e[0]+b[68+k]*e[1]+b[72+k]*e[2]+b[76+k]),m=w.world;return[0,1,2].map(k=>m[k]*q[0]+m[4+k]*q[1]+m[8+k]*q[2]+m[12+k])}
// ---- lighter versions of the same surfaces: for shadows, and for the view from further off. Each keeps the corners of the full one
const CELL=[,[.0030,.0055,.0050],[.009,.014,.012],[.022,.026,.026]]
let lows=0
export function lighter(){const jobs=[];for(const w of women){const r=w.raw;if(!r)continue
 const most=(i,b,k)=>{let q=0;for(let j=1;j<4;j++)if(b[k*4+j]>b[k*4+q])q=j;return i[k*4+q]}
 const F=a=>{const n=a.length/4,o=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*4+j]/S;return o}
 let p,cp;for(const l of[1,2,3])jobs.push(()=>{p=p||F(r.p);cp=cp||F(r.cp);const put=(o,idx,ps,c,key)=>{const t=new Uint32Array(thin(ps,idx,c,key));(o.low||(o.low=[]))[l]={b:buf(t,gl.ELEMENT_ARRAY_BUFFER),n:t.length}}
  const was=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null);const kb=k=>most(r.bi,r.bw,k);put(w.head,r.fh,p.subarray(0,w.H*3),CELL[l][0],kb);put(w.body_,r.fb,p,CELL[l][1],k=>kb(k)+(k<w.H?32:0));put(w.cloth,r.ct,cp,CELL[l][2],k=>most(r.cbi,r.cbw,k)+20*Math.min(20,r.ck[k*4]));gl.bindVertexArray(was);w.lows=l;if(l===3)w.raw=null})}
 const go=()=>{const j=jobs.shift();if(!j)return;j();lows=jobs.length;setTimeout(go,60)};setTimeout(go,300)}
const mesh=(w,q,l)=>{gl.bindVertexArray(q.v);l=Math.min(l,w.lows||0);const o=l?q.low[l]:q;if(q.at!==l){q.full=q.full||gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,l?o.b:q.full);q.at=l}gl.drawElements(gl.TRIANGLES,o.n,gl.UNSIGNED_INT,0)}
function cast(w,g,near,far=0){const lv=near>1?0:near?1:2+far;const W=rm(w.world,g.uCam),T=(w.t||0)%600,b={uW:W,uBn:w.bones,uVP:g.uVP};use(pSkinS,b);for(const q of[w.head,w.body_])mesh(w,q,lv)
 use(pClothS,{...b,uPW:W,uPB:w.bones,uS:w.s,uPS:w.s,uD:w.d,uPD:w.d,uWind:w.wind,uWT:T,uPWT:T});mesh(w,w.cloth,lv)
 const n=near>1?Math.min(w.nh,16000):near?6000:far?700:2200;use(pHairS,{...b,...hairU(w,w.s,T),uSeg:near?14:9,uWid:near>1?.00022:near?.00058:far?.0045:.0019});gl.bindVertexArray(w.hairv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,near?30:20,Math.min(w.nh,n))}
export function drawWomen(shadow,pix=.0008,far=0){for(const w of women){if(!w.world)continue;if(shadow){cast(w,shadow,0,far);continue}if(w.hide){w.px=1;continue}
 const cam=globals.uCam,W=rm(w.world,cam),PW=rm(w.pw,globals.uPCam),L=w.L,T=w.t%600,PT=w.pt%600,rig={uW:W,uPW:PW,uBn:w.bones,uPB:w.pb},d=V.len(V.sub(center(w),cam)),px=d*pix,lv=R.film||px<.0026?0:px<.0085?1:2,sg=px<.0008?26:px<.0030?14:9;w.px=px
 use(pSkin,{...rig,uMs:w.ms,uF:w.f,uPF:w.pf,uSide:w.side,uR:w.R,uE0:w.eyes[0],uE1:w.eyes[1],uPix:pix,uGirl:w.k,uMouth:w.meta.mouth,uBase:L.skin,uBrowC:L.brow,uLipC:L.lip,uBeardC:[1,1,1],uScalpC:L.scalp,uWho:w.k,uMole:NOM});for(const q of[w.head,w.body_]){set('uTint',q===w.head?1:0);mesh(w,q,lv)}
 const sn=globals.uSun,K=w.bones.subarray(64,80);for(const k of[0,1]){const e=eyeM(w,k,w.gaze),m=M.mul(W,M.mul(K,e)),s=[0,4,8].map(a=>m[a]*sn[0]+m[a+1]*sn[1]+m[a+2]*sn[2]);use(pEye,{...rig,uE:e,uPE:eyeM(w,k,w.pgaze),uIr:L.iris,uIr2:L.iris2,uSunL:s,uPup:.34+.12*(R.night||0),uSd:k*3.7+w.k*9.1,uBack:w.back,uLid:w.lidy,uMir:k?-1:1});gl.bindVertexArray(w.eyev[k]);gl.drawElements(gl.TRIANGLES,w.eye.ni,w.eye.it,0)}
 use(pCloth,{...rig,uS:w.s,uPS:w.ps,uD:w.d,uPD:w.pd,uWind:w.wind,uWT:T,uPWT:PT,uPix:pix,uBust:w.meta.neck[1]-.090,uWaist:w.meta.waist,uGirl:w.k,uSkinC:L.skin});mesh(w,w.cloth,lv)
 // far away fewer, wider hairs do the same job
 const n=Math.min(w.nh,Math.max(R.film?9000:3500,w.nh*Math.pow(.00050/Math.max(px,.0001),1.2)))|0;use(pHair,{...rig,...hairU(w,w.s,T),uPS:w.ps,uPWT:PT,tB:w.tB,uSeg:sg,uWid:L.thick,uScl:Math.min(w.nh/n,9)*(52000/w.nh),uPix:pix,uMinW:R.film?1:.85,uH0:L.root,uH1:L.mid,uH2:L.tip,uGirl:w.k});gl.bindVertexArray(w.hairv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(sg+1)*2,n)
 if(px<.0022){use(pFib,{...rig,uF:w.f,uPF:w.pf,uPix:pix,uBrow:L.brow,uLash:L.lash});gl.bindVertexArray(w.fib.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,12,w.fib.n)}}
 gl.bindVertexArray(null)}
const NOM=new Float32Array(16)
