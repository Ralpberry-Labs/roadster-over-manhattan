// The two riders from the neck down: clothes, hands, belts and the 14-bone idle rig. Heads live in people.js.
import{gl,prog,use,V,M,buf,lib,rng}from'./gl.js';import{Geo,MAT,thin}from'./mesh.js';import{buildHead,heads,drawHeads,castHeads,animFace}from'./people.js';import{R}from'./render.js';
const NB=14,B={root:0,spine:1,chest:2,neck:3,head:4,clavL:5,uarmL:6,farmL:7,handL:8,clavR:9,uarmR:10,farmR:11,handR:12,legs:13};
const PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0];
const m3=(G,p)=>[G[0][0]*p[0]+G[0][1]*p[1]+G[0][2]*p[2],G[1][0]*p[0]+G[1][1]*p[1]+G[1][2]*p[2],G[2][0]*p[0]+G[2][1]*p[1]+G[2][2]*p[2]];
const m3t=(G,p)=>[G[0][0]*p[0]+G[1][0]*p[1]+G[2][0]*p[2],G[0][1]*p[0]+G[1][1]*p[1]+G[2][1]*p[2],G[0][2]*p[0]+G[1][2]*p[1]+G[2][2]*p[2]];
export async function loadRiders(raw){if(raw.buffer)raw=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);const dv=new DataView(raw);const hl=dv.getUint32(0,true);const H=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,hl)));const base=4+hl;const AT={i2:Int16Array,u1:Uint8Array,i1:Int8Array,u2:Uint16Array,u4:Uint32Array};/* light: fewer corners, each with its normal (tools/light.mjs) */return H.map(r=>({name:r.name,meta:r.meta,light:r.light||0,head:Object.fromEntries(Object.entries(r.head).map(([k,[t,sh,o]])=>{const C=AT[t],n=sh.reduce((a,b)=>a*b,1);return[k,new C(raw.slice(base+o,base+o+n*C.BYTES_PER_ELEMENT))]})),parts:Object.fromEntries(r.parts.map(([n,nv,nf,o])=>{let q=base+o;const p=new Float32Array(new Int16Array(raw.slice(q,q+nv*6))).map(x=>x/20000);q+=nv*6;const bi=new Uint8Array(raw,q,nv*4);q+=nv*4;const bw=new Uint8Array(raw,q,nv*4);q+=nv*4;const mk=new Uint8Array(raw,q,nv*4);q+=nv*4;let nn;if(r.light){nn=Float32Array.from(new Int8Array(raw,q,nv*3),x=>x/127);q+=nv*3}q+=q-base&1;const f=new Uint16Array(raw.slice(q,q+nf*8));const at=new Float32Array(nv*18);for(let i=0;i<nv;i++){for(let k=0;k<4;k++){at[i*18+bi[i*4+k]]+=bw[i*4+k]/255;at[i*18+14+k]=mk[i*4+k]/255}}return[n,{p,at,n:nn,f:Array.from({length:nf},(_,i)=>[f[i*4],f[i*4+1],f[i*4+2],f[i*4+3]])}]}))}))}
const NA=18;
// one Catmull-Clark step, open edges kept as smooth curves
function smooth(o){const{p,at,f}=o,n=p.length/3;const E=new Map(),K=1<<20;const P=[],A=[];const gp=i=>[p[i*3],p[i*3+1],p[i*3+2]];const fc=f.map(q=>{const c=[0,0,0];for(const i of q)for(let k=0;k<3;k++)c[k]+=p[i*3+k]/4;return c});const vf=new Float64Array(n*4),ve=new Float64Array(n*4),vb=new Float64Array(n*4);
 f.forEach((q,fi)=>{for(let j=0;j<4;j++){const a=q[j],b=q[(j+1)%4];vf[a*4]+=fc[fi][0];vf[a*4+1]+=fc[fi][1];vf[a*4+2]+=fc[fi][2];vf[a*4+3]++;if(a===b)continue;const k=a<b?a*K+b:b*K+a;let e=E.get(k);if(!e)E.set(k,e={a,b,f:[]});e.f.push(fi)}});
 for(const e of E.values())for(const[i,j]of[[e.a,e.b],[e.b,e.a]]){const t=e.f.length<2?vb:ve;for(let k=0;k<3;k++)t[i*4+k]+=(p[i*3+k]+p[j*3+k])/2;t[i*4+3]++}
 for(let i=0;i<n;i++){const v=gp(i);let r=v;if(vb[i*4+3]>=2){const c=vb[i*4+3];r=v.map((x,k)=>x*.5+vb[i*4+k]/c*.5)}else if(vb[i*4+3]===0&&vf[i*4+3]>2){const N=vf[i*4+3],M=ve[i*4+3];r=v.map((x,k)=>(vf[i*4+k]/N+2*ve[i*4+k]/M+(N-3)*x)/N)}P.push(...r);for(let k=0;k<NA;k++)A.push(at[i*NA+k])}
 let id=n;for(const e of E.values()){const a=gp(e.a),b=gp(e.b);let r=V.mul(V.add(a,b),.5);if(e.f.length===2)r=V.mul(V.add(V.add(a,b),V.add(fc[e.f[0]],fc[e.f[1]])),.25);P.push(...r);for(let k=0;k<NA;k++)A.push((at[e.a*NA+k]+at[e.b*NA+k])/2);e.i=id++}
 const base=id;f.forEach((q,i)=>{P.push(...fc[i]);for(let k=0;k<NA;k++)A.push((at[q[0]*NA+k]+at[q[1]*NA+k]+at[q[2]*NA+k]+at[q[3]*NA+k])/4)});const F=[];f.forEach((q,fi)=>{for(let j=0;j<4;j++){const a=q[j],b=q[(j+1)%4],z=q[(j+3)%4];if(a===b||a===z)continue;F.push([a,E.get(a<b?a*K+b:b*K+a).i,base+fi,E.get(z<a?z*K+a:a*K+z).i])}});return{p:new Float32Array(P),at:new Float32Array(A),f:F}}
function normals(o){const{p,f}=o,n=new Float32Array(p.length);for(const q of f){const g=i=>[p[q[i]*3],p[q[i]*3+1],p[q[i]*3+2]];const c=V.cross(V.sub(g(2),g(0)),V.sub(g(3),g(1)));for(const i of q)for(let k=0;k<3;k++)n[i*3+k]+=c[k]}for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return n}
const LOOK={elon:{skin:[.545,.365,.285],lip:[.46,.20,.165],beard:[.30,.20,.16],bk:.30,scalp:[.030,.020,.014],iris:[.050,.070,.066],jacket:{mat:MAT.CLOTH,col:[.0125,.0130,.0150],ro:.66,tint:36},metal:{mat:MAT.METAL,col:[.20,.20,.21],ro:.34,tint:37},tee:[.011,.011,.012],pants:[.014,.014,.016],shoes:[.02,.02,.022]},
 jensen:{skin:[.500,.335,.240],lip:[.43,.205,.165],beard:[.34,.25,.21],bk:.10,scalp:[.34,.33,.32],iris:[.030,.016,.010],jacket:{mat:MAT.DIFF,col:[.0090,.0084,.0080],ro:.34,tint:32},metal:{mat:MAT.METAL,col:[.52,.51,.49],ro:.26,tint:37},tee:[.010,.010,.011],pants:[.013,.013,.015],shoes:[.012,.012,.012]}};
export function buildRider(r){const L=LOOK[r.name],mt=r.meta,g=new Geo(),bi=[],bw=[],mk=[];const HG=mt.head;const bone=(k,n)=>{for(let i=0;i<n;i++){bi.push(k,0,0,0);bw.push(255,0,0,0);mk.push(0,0,0,0)}};
 const fine=r.light?o=>o:smooth,put=(o,st)=>{const n=o.n||normals(o),N=o.p.length/3,b0=g.p.length/3;g.set({em:0,tint:0,...st});for(let i=0;i<N;i++){g.v([o.p[i*3],o.p[i*3+1],o.p[i*3+2]],[n[i*3],n[i*3+1],n[i*3+2]]);const w=[];for(let k=0;k<14;k++)if(o.at[i*NA+k]>.004)w.push([o.at[i*NA+k],k]);w.sort((a,b)=>b[0]-a[0]);let s=0;for(let k=0;k<4;k++)s+=w[k]?w[k][0]:0;for(let k=0;k<4;k++){bi.push(w[k]?w[k][1]:0);bw.push(w[k]?Math.round(w[k][0]/s*255):0)}for(let k=0;k<4;k++)mk.push(Math.round(o.at[i*NA+14+k]*255))}for(const q of o.f){g.i.push(b0+q[0],b0+q[1],b0+q[2]);if(q[3]!==q[2])g.i.push(b0+q[0],b0+q[2],b0+q[3])}return n};
 const rigid=(k,fn)=>{const a=g.p.length/3;fn();bone(k,g.p.length/3-a)};
 put(fine(r.parts.hands),{mat:MAT.SKIN,col:L.skin,ro:.46,tint:30});
 // clothes: draped and tailored in tools/people (clothes.py, drape.py, dress.py)
 put(r.parts.jacket,L.jacket);put(r.parts.tee,{mat:MAT.CLOTH,col:L.tee,ro:.86,tint:33});put(r.parts.belt,{mat:MAT.DIFF,col:[.0085,.0085,.0092],ro:.7,tint:38});put(r.parts.metal,L.metal);
 put(fine(r.parts.pants),{mat:MAT.CLOTH,col:L.pants,ro:.8,tint:34});put(fine(r.parts.shoes),{mat:MAT.DIFF,col:L.shoes,ro:.45,tint:35});
 g.build();g.v0=g.vao();/* lighter lists of the same corners for the shadows and for the view from the chase camera */g.lo=[.011,.026].map(c=>{const l=thin(g.p,g.i,c,i=>bi[i*4]*64+g.x[i*3+1]);return{b:buf(l,gl.ELEMENT_ARRAY_BUFFER),n:l.length,t:l.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}});gl.bindVertexArray(g.v0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);const att=(loc,arr)=>{const b=buf(new Uint8Array(arr));gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);return b};att(5,bi);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,0,0);att(6,bw);gl.vertexAttribPointer(6,4,gl.UNSIGNED_BYTE,true,0,0);att(8,mk);gl.vertexAttribPointer(8,4,gl.UNSIGNED_BYTE,true,0,0);gl.bindVertexArray(null);
 const q={name:r.name,g,meta:mt,look:L,pose:new Float32Array(NB*16),prev:new Float32Array(NB*16),t0:null};q.E=buildHead(r);return q}
// ---- programs
lib.ridervs=`
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=2) in uvec4 i2;
#define a2 vec4(i2)
layout(location=3) in uvec4 i3;
#define a3 vec4(i3)
layout(location=4) in vec2 a4;layout(location=5) in uvec4 i5;
#define a5 vec4(i5)
layout(location=6) in vec4 a6;layout(location=7) in float a7;layout(location=8) in vec4 a8;uniform mat4 uM,uPM,uB[14],uPB[14];
mat4 sk4(mat4 b[14]){return b[int(a5.x)]*a6.x+b[int(a5.y)]*a6.y+b[int(a5.z)]*a6.z+b[int(a5.w)]*a6.w;}
`;
const pR=prog('rider',`
#include common
#include ridervs
out vec3 vP,vN,vO,vPr,vNo;out vec2 vU;out float vAO;out vec4 vC,vM;flat out vec4 vX;void main(){mat4 b=sk4(uB),pb=sk4(uPB);float w=b[3][3];vec4 q=b*vec4(a0,1.);vP=(uM*vec4(q.xyz/q.w,1.)).xyz;q=pb*vec4(a0,1.);vPr=(uPM*vec4(q.xyz/q.w,1.)).xyz;vN=mat3(uM)*(mat3(b)*a1.xyz);vNo=a1.xyz;vO=a0;vU=a4;vC=vec4(a2.rgb/255.,a2.a);vX=a3;vAO=a7;vM=a8;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
#include skin
in vec3 vP,vN,vO,vPr,vNo;in vec2 vU;in float vAO;in vec4 vC,vM;flat in vec4 vX;uniform float uPix;uniform mat4 uM;uniform vec3 uNeck;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=vn(i.xy+i.z*37.1+f.xy),b=vn(i.xy+(i.z+1.)*37.1+f.xy);return mix(a,b,f.z);}
// phase of an even pattern running along direction T, without drift: the nearest of nine fixed directions carries it
float along(vec3 p,vec3 T){const vec3 D[9]=vec3[9](vec3(1,0,0),vec3(0,1,0),vec3(0,0,1),vec3(.707,.707,0),vec3(.707,-.707,0),vec3(0,.707,.707),vec3(0,.707,-.707),vec3(.707,0,.707),vec3(.707,0,-.707));float b=0.,r=0.;for(int i=0;i<9;i++){float d=dot(T,D[i]);if(abs(d)>b){b=abs(d);r=dot(p,D[i]);}}return r*1.06;}
// height of the material, metres
float hgt(vec3 p,int t,float cr,float px){float h=0.;
 if(t==32){h=(n3(p*vec3(34.,22.,34.))-.5)*.0011;float r1=abs(n3(p*vec3(70.,48.,70.)+3.)-.5)*2.,r2=abs(n3(p*vec3(165.,120.,165.)+8.)-.5)*2.;h-=(1.-smoothstep(0.,.26,r1))*.00032*(.35+1.3*cr);h-=(1.-smoothstep(0.,.30,r2))*.000135*(.30+1.2*cr);if(px<.0011){vec3 v=vor(p*vec3(820.,700.,820.));h+=smoothstep(.0,.38,v.y-v.x)*.000042*smoothstep(.0011,.0004,px);}}
 else if(t==36){h=(n3(p*vec3(42.,28.,42.))-.5)*.0011+(n3(p*160.)-.5)*.00016;if(px<.00030){float d=(p.x*.86+p.y+p.z*.72);h+=.000030*cos(d*6283./.95)*smoothstep(.00030,.00014,px);}}
 else if(t==33){h=(n3(p*vec3(52.,30.,52.))-.5)*.0010;if(px<.00022)h+=.000028*cos(length(p.xz-uNeck.xz)*0.+atan(p.x-uNeck.x,p.z-uNeck.z+.12)*1150.)*smoothstep(.00022,.0001,px);}
 else h=(n3(p*vec3(40.,26.,40.))*1.2+n3(p*110.)*.4)*.0013;
 return h;}
float sdec(float e){return clamp((e-.502)/.498,-1.,1.)*.016;}
void main(){vec3 n=normalize(vN),no=normalize(vNo);float fs=gl_FrontFacing?1.:-1.;vec3 c=vC.rgb*vC.rgb;float ro=vX.x/255.,m=floor(vC.a+.5),ao=vAO;int t=int(vX.y+.5);vec3 e=vec3(0);float px=length(vP-uCam)*uPix;
 if(t==32||t==33||t==34||t==36||t==38){
  // surface gradient of anything that is interpolated over the triangle
  vec3 dx=dFdx(vO),dy=dFdy(vO),r1=cross(dy,no),r2=cross(no,dx);float det=dot(dx,r1);det=abs(det)<1e-14?1e-14:det;
#define SG(f) ((dFdx(f)*r1+dFdy(f)*r2)/det)
  vec3 g=vec3(0);float cr=t==32||t==36?vM.a:0.;float ep=max(px*.7,.00012);vec3 T=normalize(abs(no.y)<.9?cross(no,vec3(0,1,0)):cross(no,vec3(1,0,0))),B=cross(no,T);
  if(t!=38&&px<.012){float h0=hgt(vO,t,cr,px);g+=(T*(hgt(vO+T*ep,t,cr,px)-h0)+B*(hgt(vO+B*ep,t,cr,px)-h0))/ep*smoothstep(.012,.003,px);}
  if((t==32||t==36)&&px<.006){float kf=smoothstep(.006,.0016,px);
   for(int i=0;i<2;i++){float s=sdec(i==0?vM.x:vM.y);vec3 gs=SG(s);float gl=length(gs);if(abs(s)<.0135&&gl>.2&&gl<4.){gs/=gl;float a=abs(s)/gl,sg=sign(s);
     // the joined edges roll into the seam, one side lies on top
     float w=max(.0007,px*.8);float dh=.62*exp(-a*a/(w*w))*(.0008/w)-.16*smoothstep(.0065,.0045,a)*smoothstep(.001,.003,a);g+=gs*sg*dh*kf;c*=1.-.55*exp(-a*a/(w*w*1.4))*kf*(.0009/w);
     // lapped side: a row of stitches
     if(px<.0011&&s>0.){float ph=along(vO,cross(no,gs))/.0031,f=abs(fract(ph)-.5)*2.,q=(a-.0042)/.00042;float st=smoothstep(.86,.66,f)*exp(-q*q);float dp=exp(-q*q*.5)*smoothstep(.66,.95,f);float kk=smoothstep(.0011,.0004,px);g-=gs*q*st*.55*kk;c=mix(c,t==32?vec3(.020):vec3(.030),st*.75*kk);c*=1.-.6*dp*kk;ro=mix(ro,.62,st*kk);}}}
   // topstitched edges
   float d=vM.z*.04;if(d<.012){vec3 gd=SG(d);float gl=length(gd);if(gl>.2&&gl<4.){gd/=gl;float q=(d-.0062)/.00042;if(px<.0011){float ph=along(vO,cross(no,gd))/.0031,f=abs(fract(ph)-.5)*2.;float st=smoothstep(.86,.66,f)*exp(-q*q),dp=exp(-q*q*.5)*smoothstep(.66,.95,f),kk=smoothstep(.0011,.0004,px);g-=gd*q*st*.55*kk;c=mix(c,t==32?vec3(.020):vec3(.030),st*.75*kk);c*=1.-.6*dp*kk;}g+=gd*.18*exp(-pow((d-.0062)/.0014,2.))*sign(d-.0062)*kf;}}
   if(t==32){float wear=smoothstep(.004,.0,d)*n3(vO*90.);c=mix(c,vec3(.035,.031,.028),wear*.5);ro+=.17*(n3(vO*23.)-.4)+.10*(n3(vO*140.)-.5);ro=clamp(ro+cr*.05,.20,.7);}
   if(t==36){c*=.86+.28*n3(vO*260.);if(px<.0003)c*=mix(1.,.82+.36*smoothstep(-.4,.8,cos((vO.x*.86+vO.y+vO.z*.72)*6283./.95)),smoothstep(.0003,.00014,px));}}
  if(t==33){float d=vM.z*.04;c*=.85+.3*n3(vO*700.);if(d<.0215&&px<.004){float kf=smoothstep(.004,.0012,px);float an=atan(vO.x-uNeck.x,vO.z-uNeck.z+.035);if(d<.0190){float ph=an*44.;vec3 ga=SG(an);float gl=length(ga);if(gl<60.){g+=ga/max(gl,1.)*.42*sin(ph*6.283)*kf*smoothstep(.0011,.0004,px);}c*=.90+.16*cos(ph*6.283)*smoothstep(.0011,.0004,px);}vec3 gd=SG(d);g+=gd*(.55*exp(-pow((d-.0195)/.0009,2.))*sign(d-.0195))*kf;c*=1.-.35*exp(-pow((d-.0195)/.0008,2.))*kf;}}
  if(t==38){float u=vM.x;vec3 gu=SG(u);float w=sin(u*6.283*7.);g-=gu*w*.0052*smoothstep(.003,.001,px);vec3 dr=normalize(cross(no,gu)+1e-6);if(px<.0009){float q=along(vO,dr)/.0016;float zz=abs(fract(u*7.)-.5)*2.;float h=sin((q+zz*1.2)*6.283);g+=dr*h*.16*smoothstep(.0009,.0003,px);c*=.8+.35*(h*.5+.5);}c*=.75+.35*cos(u*6.283*7.);ro=.70;}
  g-=no*dot(no,g);n=normalize(n-mat3(uM)*(g/max(1.,length(g)/.9)));}
 n*=fs;if(fs<0.){c*=.55;ro=max(ro,.55);}
 if(t==30){c=skinCol(vO,vec4(0),vec4(.10+.30*n3(vO*60.),.34,.05,.25),px,ro);e=vec3(.12,octE(n));if(px<.003)n=bump(n,vO,max(px*.7,.00009),.3,0.,smoothstep(.0014,.0005,px));}
 else if(t==37){c*=.72+.5*n3(vO*420.);ro+=.14*n3(vO*260.);}
 gb(c,m,n,ro,e,ao,1.,vPr);}`);
const pRS=prog('riders',`
#include common
#include ridervs
void main(){vec4 q=sk4(uB)*vec4(a0,1.);gl_Position=uVP*vec4((uM*vec4(q.xyz/q.w,1.)).xyz-uCam,1.);}`,'void main(){}');
// ---- idle rig. ctl: {t, lean, pitch, look:[yaw,pitch], wave}
const rot=(ax,a)=>{const[x,y,z]=ax,c=Math.cos(a),s=Math.sin(a),t=1-c;return[t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1]};
const about=(p,R)=>{const m=R.slice();m[12]=p[0]-(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]);m[13]=p[1]-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]);m[14]=p[2]-(m[2]*p[0]+m[6]*p[1]+m[10]*p[2]);return m};const mm=(a,b)=>M.mul(a,b);
// small rotations as quaternions [x,y,z,w]
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qc=q=>[-q[0],-q[1],-q[2],q[3]],slerp=(q,k)=>{const a=Math.acos(Math.min(1,q[3])),s=Math.sin(a);if(s<1e-4)return[0,0,0,1];const g=Math.sin(a*k)/s;return[q[0]*g,q[1]*g,q[2]*g,Math.cos(a*k)]},qMat=([x,y,z,w])=>[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),0,2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),0,2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y),0,0,0,0,1];
const arcQ=(a,b)=>{a=V.norm(a);b=V.norm(b);const c=V.cross(a,b),w=1+V.dot(a,b),l=Math.hypot(...c,w);return[c[0]/l,c[1]/l,c[2]/l,w/l]};
// from the raised arm he was modelled with to an elbow on the door, the forearm along the sill and the hand hanging over its edge
const restArm=P=>{const S=P[B.uarmR],E0=P[B.farmR],W0=P[B.handR],u0=V.sub(E0,S),f0=V.sub(W0,E0);return[arcQ(u0,REST.u),arcQ(f0,REST.f),arcQ(f0,REST.h)]};
export const REST={u:[-.200,.107,.087],f:[-.035,-.040,.235],h:[-.05,-.11,.20]};
export function poseRider(r,c,first){r.prev.set(r.pose);const t=c.t,s=r.name==='elon'?0:2.1,P=r.meta.piv,loc=Array.from({length:NB},()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];const br=Math.sin(t*1.5+s)*.5+.5;/* a laugh throws the head back and shakes the chest */const la=c.laugh||0,ha=la*Math.sin(t*32.5+s),hb=la*Math.sin(t*32.5+s-.9);const seq=(k,...l)=>{let R=loc[k];for(const[a,v]of l)R=mm(R,rot(a,v));loc[k]=about(P[k],R)};
 seq(B.spine,[Z,(c.lean||0)*.35],[X,(c.pitch||0)*.30+.006*Math.sin(t*.7+s)-.045*la]);seq(B.chest,[X,-.010*br-.030*la+.011*ha],[Z,(c.lean||0)*.30],[Y,(c.look?.[0]||0)*.12]);seq(B.neck,[Y,(c.look?.[0]||0)*.35],[X,(c.look?.[1]||0)*.4-(c.pitch||0)*.15-.050*la+.010*hb]);seq(B.head,[Y,(c.look?.[0]||0)*.62],[X,(c.look?.[1]||0)*.6+.010*Math.sin(t*1.1+s)-.055*la+.016*hb],[Z,-(c.lean||0)*.55+.012*Math.sin(t*.83+s)+.035*la*Math.sin(t*2.3+s)]);
 /* his right arm rests on the door; it comes up to wave, and a little when he talks */
 if(r.name==='jensen'){const w=c.wave||0,k=1-Math.min(1,w+.26*(c.beat||0)),o=w*w,[u,f,h]=r.arm||(r.arm=restArm(P)),ru=slerp(u,k),rf=slerp(f,k),rh=slerp(h,k);
  /* each bone turns inside the one before it */const c1=qm(qc(ru),rf),c2=qm(qc(rf),rh);const put=(b,q,a)=>{loc[b]=about(P[b],mm(qMat(q),rot(Z,a)))};put(B.uarmR,ru,o*(.24+.10*Math.sin(t*5.2)));put(B.farmR,c1,o*.26*Math.sin(t*5.2-.5)+.05*(c.beat||0)*Math.sin(t*3.1));put(B.handR,c2,o*.30*Math.sin(t*5.2-1.1)+.03*Math.sin(t*.9))}
 if(c.steer&&r.name==='elon'){for(const[a,u]of[[B.farmL,1],[B.farmR,-1]])seq(a,[X,c.steer*.10*u])}
 const G=[];for(let i=0;i<NB;i++){G[i]=PAR[i]<0?loc[i]:mm(G[PAR[i]],loc[i]);r.pose.set(G[i],i*16)}if(first)r.prev.set(r.pose);animFace(r.E,t,c);if(first){r.E.pfc.set(r.E.fc);r.E.pgz=r.E.gz}}
export const riders={list:[],wt:0,pwt:0,wind:1};
const tris=(g,l)=>{const o=l?g.lo[l-1]:{b:g.ib,n:g.ni,t:g.it};gl.bindVertexArray(g.v0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.b);gl.drawElements(gl.TRIANGLES,o.n,o.t,0)};
export function drawRiders(Vm,Vp,pix,far){for(const r of riders.list){const L=r.E.L;use(pR,{uBase:L.base,uLipC:L.lip,uBeardC:L.beard,uSpots:1,uScalpC:L.scalp,uWho:r.name==='jensen'?1:0,uMole:NOM,uNeck:r.meta.neckO,uM:Vm,uPM:Vp,uB:r.pose,uPB:r.prev});tris(r.g,far?1:0)}heads.wt=riders.wt;heads.pwt=riders.pwt;heads.wind=riders.wind;drawHeads(Vm,Vp,pix)}
const NOM=new Float32Array([9,9,9,.001,9,9,9,.001,9,9,9,.001,9,9,9,.001]);
export function castBody(Vm,g0,l=0){for(const r of riders.list){use(pRS,{...g0,uM:Vm,uB:r.pose});tris(r.g,l)}}
export function shadowRiders(Vm,g0,i){if(i>1&&!R.film)return;castBody(Vm,g0,R.film?0:i+1);if(i===0)castHeads(Vm,g0)}
