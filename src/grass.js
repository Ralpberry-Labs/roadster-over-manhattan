// Real blades of grass and curled fallen leaves around the camera. Nothing is stored: every blade is placed by arithmetic, on whatever the ground map says is lawn.
import{quality as QL}from'./quality.js';import{gl,prog,use,tex,fbo,to,lib,PHONE}from'./gl.js';import{R,boxVis}from'./render.js';
const pCls=prog('cls',`
#include common
layout(location=0) in vec4 a0;uniform vec3 uCM;flat out float fC;void main(){fC=a0.w;gl_Position=vec4((a0.xz-uCM.xy)/uCM.z*2.,.5+a0.y*.1,1.);}`,`
flat in float fC;layout(location=0) out vec4 o;void main(){o=vec4(fC,0,0,1);}`);
lib.tileat=`
uniform sampler2D tCls;uniform vec3 uCM;uniform vec4 uTile;uniform float uPix;uniform vec3 uEye;
int clsAt(vec2 p){vec2 u=(p-uCM.xy)/uCM.z+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return 0;int k=int(texelFetch(tCls,ivec2(u*vec2(textureSize(tCls,0))),0).r+.5);return k==4&&abs(p.x-582.)<17.&&abs(p.y-3078.)<30.?5:k;}
vec2 spot(int i){return uTile.xy+fract(vec2(.7548776662,.5698402909)*float(i)+h22(uTile.xy*.37+3.)+(h22(vec2(float(i),uTile.x-uTile.y))-.5)*.05)*uTile.z;}`;
const pBl=prog('blades',`
#include common
#include lawn
#include tileat
uniform int uSeg;out vec3 vN,vP,vC;out float vA;
void main(){int per=uSeg==2?9:3,b=gl_VertexID/per,v=gl_VertexID%per;vec2 p=spot(gl_InstanceID);vec2 r=h22(p*91.7+1.3);float d=distance(vec3(p.x,0.,p.y),uEye),keep=clamp(pow(6./max(d,6.),1.42),.012,1.),k=float(gl_InstanceID)/uTile.w/keep;gl_Position=vec4(0,0,2,-1);if(k>1.||clsAt(p)!=4)return;float bare=lawnBare(p);if(r.x<bare*.85)return;
 float fb=float(b),h1=h11(fb*7.13+r.x*91.),h2=h11(fb*3.7+r.y*57.);float a=fb*2.39996+r.x*6.283,rad=.055*sqrt((fb+.5)/7.);vec2 dr=vec2(cos(a),sin(a));p+=dr*rad*(.6+.8*h2);
 float gr=fbm(p*1.7+20.),H=(.034+.052*h1)*(.55+.95*gr)*(1.-.5*bare)*smoothstep(1.,.86,k);H*=1.+.35*smoothstep(20.,60.,d);float ln=(.25+1.15*h2*h2)*H;float w=(.0019+.0016*h2)/sqrt(keep);w=max(w,.62*uPix*d);
 float t;float sd;if(uSeg==2){int q=int[9](0,1,3,0,3,2,2,3,4)[v];t=q<2?0.:q<4?.55:1.;sd=q==4?0.:(q&1)==0?-1.:1.;w*=q<2?1.:.72;}else{t=v==2?1.:0.;sd=v==2?0.:v==0?-1.:1.;}
 float wd=.35*sin(uT*1.9+p.x*.9+p.y*.6)+.25*sin(uT*3.7+p.x*2.3);vec2 sw=vec2(-dr.y,dr.x);vec3 P=vec3(p.x,-.02,p.y);P.xz+=dr*ln*t*t+vec2(.7,.4)*wd*H*.22*t*t;P.y+=H*t*(1.-.18*t*h2);vec3 S=normalize(cross(uCam-P,vec3(dr.x*ln*t,H,dr.y*ln*t)));P+=mix(vec3(sw.x,0,sw.y),S,.75)*sd*w;
 vec3 T=normalize(vec3(dr.x*ln*2.*t,H,dr.y*ln*2.*t)),N=normalize(cross(T,vec3(sw.x,0,sw.y)));if(dot(N,uCam-P)<0.)N=-N;vN=normalize(N*.75+vec3(0,.95,0)+vec3(sw.x,0,sw.y)*sd*.35);vP=P;
 vec3 c=lawnTone(p);c*=mix(.80,1.62,t)*(.72+.55*h1);c=mix(c,vec3(.235,.195,.085)*(.6+.7*h2),step(.87,h11(fb*1.9+r.y*33.))*(.35+.65*t));c=mix(c,c*vec3(1.35,1.18,.62),.45*t*h2);vC=c;vA=mix(.42,1.,t*(.7+.3*t)+.10);gl_Position=uVP*vec4(P-uCam,1.);}`,`
#include gbuf
in vec3 vN,vP,vC;in float vA;void main(){gb(vC,M_LEAF,normalize(vN),.55,vec3(0),vA,1.,vP);}`);
const LV=`
#include common
#include lawn
#include tileat
out vec3 vN,vP;out vec2 vU;flat out vec4 vK;
void main(){vec2 p=spot(gl_InstanceID+7001);gl_Position=vec4(0,0,2,-1);int k=clsAt(p);if(k<2||k>5)return;vec2 r=h22(p*57.3+4.),r2=h22(p*31.1+9.);float d=distance(vec3(p.x,0.,p.y),uEye),far=smoothstep(uTile.w,uTile.w*.8,d);if(far<=0.||r.x>leafDens(p,k)*1.35+.004)return;
 int c=gl_VertexID/6,v=gl_VertexID%6;vec2 u=(vec2(c%3,c/3)+vec2[6](vec2(0),vec2(1,0),vec2(1),vec2(0),vec2(1),vec2(0,1))[v])/vec2(3,2)*2.-1.;float s=(.034+.052*r2.x*r2.x)*far;vU=u;vK=vec4(r,r2);
 float c1=(r2.y-.35)*.85,c2=(r.y-.4)*.75;vec3 q=vec3(u.x,c1*u.y*u.y+c2*u.x*u.x+.10*sin(u.x*4.+r.x*50.)*u.y,u.y);vec3 n=normalize(vec3(-(2.*c2*u.x),1.,-(2.*c1*u.y)));
 float ti=(k==4?.75:.26)*(h11(r.x*77.)-.5),a=r.y*171.;mat2 R1=mat2(cos(ti),sin(ti),-sin(ti),cos(ti)),R2=mat2(cos(a),sin(a),-sin(a),cos(a));q.xy=R1*q.xy;n.xy=R1*n.xy;q.xz=R2*q.xz;n.xz=R2*n.xz;
 float y=(k==4?-.02+.030+.030*r2.y:k==2?.012:.160)+s*max(0.,abs(ti)*.75+max(0.,-min(c1,c2)));vP=vec3(p.x,y,p.y)+q*s;vN=n;gl_Position=uVP*vec4(vP-uCam,1.);}`;
const LS=`
float shape(vec2 u,float t,out float rib){if(t<.52){/* plane tree and maple: five points */vec2 q=u+vec2(.62,0);float a=atan(q.y,q.x),r=length(q),l=abs(cos(a*2.5));rib=min(abs(sin(a*2.5))*r*.4,1.);return 1.52*(.40+.60*pow(l,.85))*(.62+.38*cos(a*.62))+.045*sin(a*23.)-r;}
 if(t<.86){/* elm and oak */rib=min(abs(u.y),abs(fract((u.x-abs(u.y)*.7)*4.)-.5)*.25+.012);return .60*sqrt(max(0.,1.-u.x*u.x))*(1.-.28*u.x)+.030*sin(u.x*44.)-abs(u.y);}
 /* ginkgo fan */vec2 q=u+vec2(.85,0);float a=atan(q.y,q.x),r=length(q);rib=abs(fract(a*9.)-.5)*.14+.01;return min(1.5+.06*sin(a*17.)-.35*smoothstep(.09,.0,abs(a))-r,(.92-abs(a))*r);}`;
const pLf=prog('fallen',LV,`
#include gbuf
in vec3 vN,vP;in vec2 vU;flat in vec4 vK;${LS}
void main(){float rb,s=shape(vU,vK.x*7.-floor(vK.x*7.),rb);if(s<0.)discard;float h=vK.z,g=vK.w,t=vK.x*7.-floor(vK.x*7.);vec3 c=t>.86?vec3(.50,.36,.035):h<.42?vec3(.40,.225,.045):h<.66?vec3(.30,.115,.032):h<.84?vec3(.205,.125,.062):vec3(.40,.31,.085);c*=.55+.75*g;c=mix(c,c*vec3(1.35,1.30,1.05),smoothstep(.030,.008,rb));c*=1.-.45*smoothstep(.10,.0,s);c=mix(c,vec3(.075,.045,.022),smoothstep(.62,.78,vn(vU*3.1+vK.xy*40.))*.75);vec3 n=normalize(vN);if(dot(n,uCam-vP)<0.){n=-n;c=c*.75+vec3(.05,.045,.03);}gb(c,M_LEAF,n,.6,vec3(0),.85,1.,vP);}`);
const pLfS=prog('fallens',LV,`in vec2 vU;flat in vec4 vK;${LS}
void main(){float r,s=shape(vU,vK.x*7.-floor(vK.x*7.),r);if(s<0.)discard;}`);
const S=8,SZ=176,TX=PHONE?800:1600;let t,f,cm=null,city,polys=[],tiles=new Map(),vao;
export function initGrass(c){city=c;t=tex(TX,TX,'R16F',{near:true});const d=tex(TX,TX,'DEPTH_COMPONENT32F',{near:true});f=fbo([t],d);vao=gl.createVertexArray();
 for(const[cl,q]of c.ground)if(cl>=3&&cl<=5){const b=[1e9,1e9,-1e9,-1e9];for(let i=0;i<q.length;i+=2){b[0]=Math.min(b[0],q[i]);b[1]=Math.min(b[1],q[i+1]);b[2]=Math.max(b[2],q[i]);b[3]=Math.max(b[3],q[i+1])}polys.push([cl,q,b])}
 (R.pre||(R.pre=[])).push(map);R.parts.push({draw,shadow})}
const inP=(q,x,z)=>{let c=false;for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)if(q[i+1]>z!==q[j+1]>z&&x<(q[j]-q[i])*(z-q[i+1])/(q[j+1]-q[i+1])+q[i])c=!c;return c};
// which kinds of soft ground a tile holds: 1 lawn, 2 paving where leaves gather
function kind(i,k){const key=i*65536+k;let v=tiles.get(key);if(v!==undefined)return v;v=0;const x=i*S,z=k*S;for(const[cl,q,b]of polys){const bit=cl===4?1:2;if(v&bit||b[0]>x+S||b[2]<x||b[1]>z+S||b[3]<z)continue;out:for(let a=0;a<5;a++)for(let c=0;c<5;c++)if(inP(q,x+a*S/4,z+c*S/4)){v|=bit;break out}}if(tiles.size>40000)tiles.clear();tiles.set(key,v);return v}
function near(p){for(const[cl,q,b]of polys)if(cl>=4&&Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[2]),Math.max(b[1]-p[2],0,p[2]-b[3]))<80)return true;return p[1]<45}
let on=false;function map(p,fw){on=p[1]<95&&near(p);if(!on)return;const l=Math.hypot(fw[0],fw[2])||1,x=p[0]+fw[0]/l*28,z=p[2]+fw[2]/l*28;if(cm&&Math.hypot(cm[0]-x,cm[1]-z)<9)return;cm=[Math.round(x),Math.round(z),SZ];to(f);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.GEQUAL);gl.clearDepth(0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);use(pCls,{uCM:cm});for(const k of city.gchunks){const b=k.bb;if(b[0]>cm[0]+SZ/2||b[3]<cm[0]-SZ/2||b[2]>cm[1]+SZ/2||b[5]<cm[1]-SZ/2)continue;gl.bindVertexArray(k.vao);gl.drawElements(gl.TRIANGLES,k.n,gl.UNSIGNED_INT,k.io)}}
const each=(p,rad,Pn,o,fn)=>{const i0=Math.floor((p[0]-rad)/S),i1=Math.floor((p[0]+rad)/S),k0=Math.floor((p[2]-rad)/S),k1=Math.floor((p[2]+rad)/S);for(let i=i0;i<=i1;i++)for(let k=k0;k<=k1;k++){const x=i*S,z=k*S;if(Math.abs(x+S/2-cm[0])>SZ/2+S||Math.abs(z+S/2-cm[1])>SZ/2+S)continue;const d=Math.hypot(Math.max(x-p[0],0,p[0]-x-S),p[1],Math.max(z-p[2],0,p[2]-z-S));if(d>rad||!boxVis(Pn,[x,-.1,z,x+S,.4,z+S],o,.3))continue;const q=kind(i,k);if(q)fn(x,z,d,q)}};
function draw(Pn,p){if(!on)return;const q=R.film?1:.5,rad=R.film?92:60,NM=S*S*(R.film?230:90);gl.disable(gl.CULL_FACE);gl.bindVertexArray(vao);use(pBl,{tCls:t,uCM:cm,uEye:p});
 each(p,rad,Pn,p,(x,z,d,k)=>{if(!(k&1))return;const keep=Math.max(.012,Math.min(1,Math.pow(6/Math.max(d,6),1.42))),n=Math.ceil(NM*keep),sg=d<22?2:1;gl.uniform4f(pBl.u.uTile.l,x,z,S,NM);gl.uniform1i(pBl.u.uSeg.l,sg);gl.drawArraysInstanced(gl.TRIANGLES,0,sg===2?63:21,n)});
 use(pLf,{tCls:t,uCM:cm,uEye:p});const L=R.film?60:38*Math.min(1,QL.q.far);each(p,L,Pn,p,(x,z,d,k)=>{gl.uniform4f(pLf.u.uTile.l,x,z,S,L);gl.drawArraysInstanced(gl.TRIANGLES,0,36,S*S*(k&1?(d<26?64:34):15)*(R.film?1:.6*Math.min(1.2,QL.q.far))|0)})}
function shadow(i,Pn,g,p){if(!on||i)return;gl.bindVertexArray(vao);use(pLfS,{...g,tCls:t,uCM:cm,uEye:p});const L=R.film?60:38*Math.min(1,QL.q.far);each(p,24,Pn,[0,0,0],(x,z,d,k)=>{gl.uniform4f(pLfS.u.uTile.l,x,z,S,L);gl.drawArraysInstanced(gl.TRIANGLES,0,36,S*S*(k&1?(d<26?64:34):15)*(R.film?1:.6*Math.min(1.2,QL.q.far))|0)})}
