import {fineFace} from './fine-face.js'
import {PHONE} from './gl.js'
import './complexion.js'
// The two heads up close: sculpted skin, wet eyes, teeth, glasses and tens of thousands of separate hairs.
// Shapes come from tools/people (measured numbers only). Every colour, pore and hair is worked out here in code.
import{gl,prog,use,V,M,buf,lib,rng,tex,fbo,to,clip,globals}from'./gl.js';import{Geo,MAT,thin}from'./mesh.js';import{R,rel}from'./render.js';
export const EYE=11,HRNG=4.2,HSUN=3.5,HRAD=.205;
const m3=(G,p)=>[G[0][0]*p[0]+G[0][1]*p[1]+G[0][2]*p[2],G[1][0]*p[0]+G[1][1]*p[1]+G[1][2]*p[2],G[2][0]*p[0]+G[2][1]*p[1]+G[2][2]*p[2]];
const m3t=(G,p)=>[G[0][0]*p[0]+G[1][0]*p[1]+G[2][0]*p[2],G[0][1]*p[0]+G[1][1]*p[1]+G[2][1]*p[2],G[0][2]*p[0]+G[1][2]*p[1]+G[2][2]*p[2]];
const LK={
 elon:{base:[.535,.272,.218],lip:[.350,.170,.190],beard:[.66,.62,.605],scalp:[.095,.060,.042],hair:[.036,.017,.0095],hair2:[.082,.038,.021],grey:.03,greyC:[.30,.27,.24],brow:[.062,.031,.021],lash:[.030,.020,.014],stub:[.026,.017,.012],stubGrey:.16,iris:[.034,.044,.043],iris2:[.060,.047,.030],hw:.000098,oil:1,smile:.16,squint:.04},
 jensen:{base:[.590,.300,.228],lip:[.400,.215,.205],beard:[.80,.76,.72],scalp:[.40,.33,.28],hair:[.47,.46,.45],hair2:[.13,.125,.12],grey:.0,greyC:[.8,.8,.8],brow:[.060,.050,.044],lash:[.014,.011,.010],stub:[.040,.034,.030],stubGrey:.20,iris:[.050,.024,.012],iris2:[.085,.042,.018],hw:.000082,oil:1.1,smile:.39,squint:.068}};
const idx=f=>{const o=new Uint32Array(f.length/4*6);let j=0;for(let i=0;i<f.length;i+=4){o[j++]=f[i];o[j++]=f[i+1];o[j++]=f[i+2];if(f[i+3]===f[i+2])continue;o[j++]=f[i];o[j++]=f[i+2];o[j++]=f[i+3]}return o.subarray(0,j)};
const att=(l,b,n,t,nm,st,o,dv,int)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);int?gl.vertexAttribIPointer(l,n,t,st,o):gl.vertexAttribPointer(l,n,t,nm,st,o);if(dv)gl.vertexAttribDivisor(l,dv)};
// ---- soft light from all sides, measured point by point with small depth maps. Points without a normal are hairs.
const pOc=prog('focc','layout(location=0) in vec3 a0;uniform mat4 uVP,uM;void main(){gl_Position=uVP*(uM*vec4(a0,1.));}','void main(){}');
const pFine=prog('fine','void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,.5,1.);}',`uniform sampler2D tP,tN,tD;uniform mat4 uL;uniform vec3 uDir;uniform float uRg;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(tP,i,0);vec3 p=a.xyz,n=texelFetch(tN,i,0).xyz;float c=a.w>0.?.25:dot(n,uDir);if(c<=0.){o=vec4(0);return;}vec3 q=(uL*vec4(p+n*.0010+uDir*.0007,1.)).xyz;vec2 u=q.xy*.5+.5;float s=0.;if(any(greaterThan(abs(q.xy),vec2(.995))))s=4.;else for(int y=0;y<2;y++)for(int x=0;x<2;x++){float dz=(q.z-texelFetch(tD,ivec2(u*1024.-.5)+ivec2(x,y),0).r)*uRg;s+=a.w>0.?exp(-max(0.,dz)*a.w):step(dz,.0007);}o=vec4(uDir,1.)*(c*s*.25);}`);
export function bakeFine(items,c,dirs,occ,R0=.185){const Z0=3,W=1024;let tot=0;for(const q of items){q.o=tot;tot+=q.p.length/3}const H=Math.ceil(tot/W),pos=new Float32Array(W*H*4),nor=new Float32Array(W*H*4);for(const q of items){const n=q.p.length/3;for(let i=0;i<n;i++){const o=(q.o+i)*4;for(let k=0;k<3;k++){pos[o+k]=q.p[i*3+k];nor[o+k]=q.n?q.n[i*3+k]:0}pos[o+3]=q.sig||0}}
 const tP=tex(W,H,'RGBA32F',{near:true,data:pos}),tN=tex(W,H,'RGBA32F',{near:true,data:nor}),acc=tex(W,H,'RGBA32F',{near:true}),fA=fbo([acc]),D=tex(1024,1024,'DEPTH_COMPONENT32F',{near:true}),fD=fbo([],D);to(fA);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const dl=[];
 for(let i=0;i<dirs;i++){const y=1-(i+.5)/dirs*2,a=i*2.399963,r=Math.sqrt(Math.max(0,1-y*y)),d=[r*Math.cos(a),y,r*Math.sin(a)];dl.push(d);const x=V.norm(V.cross(Math.abs(d[1])>.99?[0,0,1]:[0,1,0],d)),u=V.cross(d,x),L=new Float32Array(16);for(let k=0;k<3;k++){L[k*4]=x[k]/R0;L[k*4+1]=u[k]/R0;L[k*4+2]=-d[k]/(2*Z0)}L[12]=-V.dot(c,x)/R0;L[13]=-V.dot(c,u)/R0;L[14]=V.dot(c,d)/(2*Z0)+.5;L[15]=1;const Ld=new Float32Array(L);if(!clip)for(let k=0;k<4;k++)Ld[k*4+2]=L[k*4+2]*2-(k===3?1:0);
  to(fD);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);occ(Ld,i);to(fA);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(pFine,{tP,tN,tD:D,uL:L,uDir:d,uRg:2*Z0});gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 to(fA);const px=new Float32Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,px);for(const t of[tP,tN,acc,D])gl.deleteTexture(t.t);fA.del();fD.del();
 return items.map(q=>{const n=q.p.length/3,a=new Float32Array(n*4);for(let i=0;i<n;i++){const o=(q.o+i)*4;let s=0;if(q.n){const x=q.n[i*3],y=q.n[i*3+1],z=q.n[i*3+2];for(const d of dl)s+=Math.max(0,x*d[0]+y*d[1]+z*d[2])}else s=dirs*.25;const l=Math.hypot(px[o],px[o+1],px[o+2]);const ok=l>1e-4;for(let k=0;k<3;k++)a[i*4+k]=ok?px[o+k]/l:q.n?q.n[i*3+k]:(k===1?1:0);a[i*4+3]=px[o+3]/Math.max(s,1e-4)}return a})}
// ---- building one head

export function buildHead(r){const h=r.head,mt=r.meta,L=LK[r.name],O=mt.headO,HG=mt.head,n=h.pos.length/3,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=h.pos[i]/120000;const f=h.f,N=h.nr?Float32Array.from(h.nr,v=>v/127):new Float32Array(n*3);
 if(!h.nr)for(let q=0;q<f.length;q+=4){const a=f[q]*3,b=f[q+1]*3,c=f[q+2]*3,d=f[q+3]*3;const ux=p[c]-p[a],uy=p[c+1]-p[a+1],uz=p[c+2]-p[a+2],vx=p[d]-p[b],vy=p[d+1]-p[b+1],vz=p[d+2]-p[b+2];const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z;N[d]+=x;N[d+1]+=y;N[d+2]+=z}for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}
 const va=gl.createVertexArray();gl.bindVertexArray(va);const U=gl.UNSIGNED_BYTE;att(0,buf(p),3,gl.FLOAT,false,0,0);att(1,buf(N),3,gl.FLOAT,false,0,0);att(2,buf(h.A),4,U,true,0,0);att(3,buf(h.B),4,U,true,0,0);att(4,buf(h.C),4,U,true,0,0);att(5,buf(h.bi),4,U,false,0,0,0,1);att(6,buf(h.bw),4,U,true,0,0);const s8=new Float32Array(n*3),s9=new Float32Array(n*3);for(let i=0;i<n;i++){s8[i*3]=h.ph[i*2]/1000;s8[i*3+1]=h.ph[i*2+1]/1000;s8[i*3+2]=h.bl[i]/20000;for(let k=0;k<3;k++)s9[i*3+k]=h.mo[i*3+k]/1e6}att(8,buf(s8),3,gl.FLOAT,false,0,0);att(9,buf(s9),3,gl.FLOAT,false,0,0);att(10,buf(h.jo),3,gl.SHORT,false,0,0);att(11,buf(h.pu),3,gl.SHORT,false,0,0);const I=idx(f);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf(I,gl.ELEMENT_ARRAY_BUFFER));gl.bindVertexArray(null);
 const E={raw:{p,I,bi:h.bi},cage:!PHONE&&!r.light?{indices:I,streams:[p,N,h.A,h.B,h.C,h.bi,h.bw,null,s8,s9,h.jo,h.pu]}:null,O,HG,L,meta:mt,name:r.name,light:r.light||1,va,ni:I.length,p,N,ec:mt.eyeC.map(q=>V.sub(q,O)),ex:m3(HG,[1,0,0]),mou:{uMo:V.sub(mt.lipT[1],O),uMx:m3(HG,[1,0,0]),uMz:m3(HG,[0,0,1])},fc:new Float32Array(4),pfc:new Float32Array(4),pu:[0,0],jaw:mt.jaw,gz:[0,0],c:V.add(O,m3(HG,[0,.030,.020]))};E.hair=groom(r,E);E.str=strands(r,E);E.eye=eyeball(mt.eyeR);E.extra=extras(r,E);return E}
// an eyeball with a real cornea: a smaller, steeper dome in front
export function eyeball(R,c0=.0053){const g=new Geo(),rc=.0079,A=PHONE?30:48,B=PHONE?56:88;const rad=a=>{const s=Math.sin(a),c=c0*Math.cos(a),d=rc*rc-c0*c0*s*s,k=d>0?c+Math.sqrt(d):0;const w=.00012,m=Math.max(R,k),q=Math.max(0,1-Math.abs(R-k)/(w*4));return m+q*q*w};const P=(a,t)=>{const r=rad(a);return[Math.sin(a)*Math.cos(t)*r,Math.sin(a)*Math.sin(t)*r,Math.cos(a)*r]};const id=[];g.set({mat:EYE,col:[.7,.7,.7],ro:.05,tint:0});for(let i=0;i<=A;i++){id.push([]);const a=i<=20?i/20*.62:.62+(i-20)/10*1.25;for(let j=0;j<=B;j++){const t=j/B*6.2831853,q=P(a,t);const da=.004;const dA=V.sub(P(a+da,t),P(Math.max(0,a-da),t)),dT=[-Math.sin(t),Math.cos(t),0];let nn=V.norm(V.cross(dA,dT));if(V.dot(nn,q)<0)nn=V.mul(nn,-1);if(i===0)nn=[0,0,1];id[i].push(g.v(q,nn,[a,t]))}}for(let i=0;i<A;i++)for(let j=0;j<B;j++){g.tri(id[i][j],id[i+1][j],id[i+1][j+1]);g.tri(id[i][j],id[i+1][j+1],id[i][j+1])}g.build();return g}
// ---- hair: comb lines from the groom, gathered into locks, then filled with single hairs
const K=11,GW=64;
function groom(r,E){const h=r.head,rnd=rng(r.name==='elon'?11:29),J=r.name==='jensen',L=E.L,ng=h.hg.length/33;const G=new Float32Array(ng*33);for(let i=0;i<ng*33;i++)G[i]=h.hg[i]/100000;
 const nl=J?210:300,lk=Array.from({length:nl},()=>Math.floor(rnd()*ng)),G0=G.slice(),jit=lk.map(()=>[rnd()-.5,rnd()-.5,rnd()-.5]);
 const LX=new Float64Array(nl*3);lk.forEach((q,j)=>{for(let a=0;a<3;a++)LX[j*3+a]=G0[q*33+a]});
 for(let i=0;i<ng;i++){let b=0,bd=81;const x=G0[i*33],y=G0[i*33+1],z=G0[i*33+2];for(let j=0,o=0;j<nl;j++,o+=3){const dx=x-LX[o],dy=y-LX[o+1],dz=z-LX[o+2],d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;b=j}}const c=lk[b]*33;for(let k=1;k<K;k++){const t=k/(K-1),w=(J?.50:.42)*Math.pow(t,1.3);for(let a=0;a<3;a++){const off=(G0[i*33+a]-G0[c+a]);G[i*33+k*3+a]=G0[i*33+k*3+a]*(1-w)+(G0[c+k*3+a]+off*.30)*w+jit[b][a]*(J?.0075:.0060)*t*t}}}
 // his is worn longer on top than at the sides: the comb lines grow from their roots, most of all at the crown
 if(!J)for(let i=0;i<ng;i++){const o=i*33,H=E.HG,y=H[0][1]*G0[o]+H[1][1]*G0[o+1]+H[2][1]*G0[o+2],u=Math.min(1,Math.max(0,(y-.045)/.055)),f=1.12+.55*u*u*(3-2*u);for(let k=1;k<K;k++)for(let a=0;a<3;a++)G[o+k*3+a]=G[o+a]+(G[o+k*3+a]-G[o+a])*(1+(f-1)*Math.min(1,k/4))}
 // every hair takes its path from the three nearest comb lines; they are looked up in a grid of 9 mm cells
 const nh=h.hr.length/3,cs=.009,lo3=[1e9,1e9,1e9],hi3=[-1e9,-1e9,-1e9];for(let i=0;i<ng;i++)for(let a=0;a<3;a++){const v=Math.floor(G[i*33+a]/cs);if(v<lo3[a])lo3[a]=v;if(v>hi3[a])hi3[a]=v}
 const nx=hi3[0]-lo3[0]+1,ny=hi3[1]-lo3[1]+1,nz=hi3[2]-lo3[2]+1,first=new Int32Array(nx*ny*nz).fill(-1),next=new Int32Array(ng);for(let i=ng;i--;){const k=((Math.floor(G[i*33]/cs)-lo3[0])*ny+Math.floor(G[i*33+1]/cs)-lo3[1])*nz+Math.floor(G[i*33+2]/cs)-lo3[2];next[i]=first[k];first[k]=i}
 const A=new Float32Array(nh*4),I=new Uint16Array(nh*4),W=new Uint8Array(nh*4);let m=0;const hd=E.HG,h0=hd[0][1],h1=hd[1][1],h2=hd[2][1];
 for(let i=0;i<nh;i++){if(rnd()>h.hm[i]/255*1.35-.10)continue;const q0=h.hr[i*3]/1e5,q1=h.hr[i*3+1]/1e5,q2=h.hr[i*3+2]/1e5,c0=Math.floor(q0/cs)-lo3[0],c1=Math.floor(q1/cs)-lo3[1],c2=Math.floor(q2/cs)-lo3[2];
  let n=0,g0=0,g1=0,g2=0,d0=1e9,d1=1e9,d2=1e9;for(let R=1;R<4&&n<3;R++){n=0;d0=d1=d2=1e9;const x1=Math.min(nx-1,c0+R),y0=Math.max(0,c1-R),y1=Math.min(ny-1,c1+R),z0=Math.max(0,c2-R),z1=Math.min(nz-1,c2+R);for(let x=Math.max(0,c0-R);x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let g=first[(x*ny+y)*nz+z];g>=0;g=next[g]){n++;const a=G[g*33]-q0,b=G[g*33+1]-q1,c=G[g*33+2]-q2,d=a*a+b*b+c*c;if(d<d0){d2=d1;g2=g1;d1=d0;g1=g0;d0=d;g0=g}else if(d<d1){d2=d1;g2=g1;d1=d;g1=g}else if(d<d2){d2=d;g2=g}}}
  if(n<3)continue;const w0=1/(Math.sqrt(d0)+.0009)**1.6,w1=1/(Math.sqrt(d1)+.0009)**1.6,w2=1/(Math.sqrt(d2)+.0009)**1.6,s=w0+w1+w2,o=m*4;A[o]=q0;A[o+1]=q1;A[o+2]=q2;A[o+3]=rnd();I[o]=g0;I[o+1]=g1;I[o+2]=g2;const up=Math.min(1,Math.max(0,(h0*q0+h1*q1+h2*q2-.055)/.05));let tn=rnd();if(J)tn=Math.min(1,tn*(.62+.38*up)+.0);I[o+3]=Math.round(tn*65535);W[o]=w0/s*255;W[o+1]=w1/s*255;W[o+2]=w2/s*255;W[o+3]=(.70+.30*rnd())*255;m++}
 const gh=Math.ceil(ng/GW),T=new Float32Array(GW*K*gh*4);const at=(i,k)=>(Math.floor(i/GW)*GW*K+(i%GW)*K+k)*4;for(let i=0;i<ng;i++)for(let k=0;k<K;k++){const o=at(i,k);for(let a=0;a<3;a++)T[o+a]=G[i*33+k*3+a];T[o+3]=1}
 const va=gl.createVertexArray();gl.bindVertexArray(va);att(0,buf(A.subarray(0,m*4)),4,gl.FLOAT,false,0,0,1);att(1,buf(I.subarray(0,m*4)),4,gl.UNSIGNED_SHORT,false,0,0,1,1);att(2,buf(W.subarray(0,m*4)),4,gl.UNSIGNED_BYTE,true,0,0,1);gl.bindVertexArray(null);return{va,n:m,G,ng,T,at,gh,tG:null,tB:null}}
// brows, lashes and stubble: short curved hairs, one by one
function strands(r,E){const h=r.head,n=h.sl.length/4,A=new Float32Array(n*16),T=new Int16Array(n*6);const rnd=rng(5);const ord=Array.from({length:n},(_,i)=>i);const ty=i=>h.sl[i*4+2];ord.sort((a,b)=>(ty(a)===3)-(ty(b)===3));let nb=0;ord.forEach((i,j)=>{const o=j*16;for(let k=0;k<3;k++){A[o+k]=h.sp[i*3+k]/1e5;A[o+4+k]=h.sd[i*3+k]/127;A[o+8+k]=h.sc[i*3+k]/100;A[o+12+k]=h.mo[h.si[i]*3+k]/1e6;T[j*6+k]=h.jo[h.si[i]*3+k];T[j*6+3+k]=h.pu[h.si[i]*3+k]}A[o+3]=h.sl[i*4]/2e4;A[o+7]=h.sl[i*4+1]*1e-6;A[o+11]=ty(i)+h.sl[i*4+3]/255*.98;A[o+15]=h.sb[i]/20000;if(ty(i)!==3)nb++});const va=gl.createVertexArray();gl.bindVertexArray(va);const b=buf(A);for(let k=0;k<4;k++)att(k,b,4,gl.FLOAT,false,64,k*16,1);const c=buf(T);att(4,c,3,gl.SHORT,false,12,0,1);att(5,c,3,gl.SHORT,false,12,6,1);gl.bindVertexArray(null);return{va,n,nb}}
// teeth, gums, tear line, pink inner corners and the glasses: they ride on the head bone
function extras(r,E){const g=new Geo(),mt=E.meta,O=E.O,HG=E.HG,wor=p=>m3(HG,p),loc=p=>m3t(HG,V.sub(p,O));
 const tube=(pts,r0,closed,s=8)=>{const N=pts.length,ids=[];for(let i=0;i<N;i++){const a=pts[closed?(i+N-1)%N:Math.max(0,i-1)],b=pts[closed?(i+1)%N:Math.min(N-1,i+1)],d=V.norm(V.sub(b,a)),u=V.norm(V.cross([.13,.97,.2],d)),w=V.cross(d,u);const[ra,rb]=typeof r0==='function'?r0(i/(N-1)):r0;const row=[];for(let k=0;k<s;k++){const t=k/s*6.28318,cx=Math.cos(t),sx=Math.sin(t);row.push(g.v(V.add(pts[i],V.add(V.mul(u,cx*ra),V.mul(w,sx*rb))),V.norm(V.add(V.mul(u,cx/ra),V.mul(w,sx/rb)))))}ids.push(row)}for(let i=0;i<(closed?N:N-1);i++)for(let k=0;k<s;k++){const a=ids[i],b=ids[(i+1)%N],k1=(k+1)%s;g.tri(a[k],b[k],b[k1]);g.tri(a[k],b[k1],a[k1])}if(!closed)for(const e of[0,N-1]){const c=g.v(pts[e],V.norm(V.sub(pts[e],pts[e?N-2:1])));for(let k=0;k<s;k++)g.tri(c,ids[e][k],ids[e][(k+1)%s])}};
 const curve=(P,n)=>{const o=[];const m=P.length-1;for(let i=0;i<=n;i++){const x=i/n*m,k=Math.min(m-1,Math.floor(x)),f=x-k,a=P[Math.max(0,k-1)],b=P[k],c=P[k+1],d=P[Math.min(m,k+2)];o.push(b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(3*b[j]-a[j]-3*c[j]+d[j])*f*f*f)))}return o};
 const blob=(c,s,st,ax=[[1,0,0],[0,1,0],[0,0,1]],q=1)=>{g.set(st);const id=[],A=8*q,B=12*q;for(let i=0;i<=A;i++){id.push([]);const a=i/A*Math.PI;for(let j=0;j<=B;j++){const b=j/B*6.28318,d=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];const w=q=>V.add(V.add(V.mul(ax[0],q[0]),V.mul(ax[1],q[1])),V.mul(ax[2],q[2]));id[i].push(g.v(V.add(c,w([d[0]*s[0],d[1]*s[1],d[2]*s[2]])),V.norm(w([d[0]/s[0],d[1]/s[1],d[2]/s[2]]))))}}for(let i=0;i<A;i++)for(let j=0;j<B;j++){g.tri(id[i][j],id[i+1][j],id[i+1][j+1]);g.tri(id[i][j],id[i+1][j+1],id[i][j+1])}};
 const H=[m3(HG,[1,0,0]),m3(HG,[0,1,0]),m3(HG,[0,0,1])];
 [0,1].forEach(k=>{const ec=E.ec[k];const ll=curve(mt.lidL[k].map(q=>V.sub(q,O)),26).map(q=>{const d=V.norm(V.sub(q,ec));return V.mad(ec,d,mt.eyeR+.00022)});g.set({mat:EYE,col:[.60,.42,.36],ro:.04,tint:39,em:0});tube(ll.slice(1,-1),t=>[.00034*Math.sin(Math.min(1,t*6)*1.57)*Math.sin(Math.min(1,(1-t)*6)*1.57)+.00006,.00030],false,6);const q=V.sub(mt.inner[k],O),out=V.norm(V.sub(V.sub(mt.outer[k],O),q));const c=V.add(q,V.add(V.mul(out,.0016),V.mul(H[2],-.0016)));blob(c,[.0021,.0012,.0014],{mat:EYE,col:[.52,.27,.225],ro:.16,tint:40,em:0},[out,V.norm(V.cross(H[2],out)),H[2]]);blob(V.mad(ec,H[2],-.0016),[.0160,.0100,.0112],{mat:EYE,col:[.40,.25,.215],ro:.30,tint:40,em:0},H)});
 const J=r.name==='jensen';{const m=loc(mt.lipT[1]),cx=m[0],y0=m[1]-(J?.0040:.0024),z0=m[2]-(J?.0072:.0092),k=J?1:.90;const W=[.0086,.0068,.0077,.0070,.0068,.0092,.009].map(q=>q*k),HT=[.0118,.0106,.0115,.0100,.0094,.0090,.0088];const arc=s=>{/* walk along the dental arch */let x=0,z=0,a=0;const n=24;for(let i=0;i<n;i++){const q=(i+.5)/n*s;a=Math.min(1.42,Math.abs(q)/(.0245*k)*.92);x+=Math.cos(a)*s/n;z-=Math.sin(a)*Math.abs(s)/n}return[x,z,Math.sign(s)*Math.min(1.42,Math.abs(s)/(.0245*k)*.92)]};const rnd=rng(77);
  for(const sd of[-1,1]){let s=.0001;W.forEach((w,i)=>{const mid=(s+w/2)*sd;s+=w+.00012;const[ax,az,an]=arc(mid);const h=HT[i],ti=(rnd()-.5)*.05,sh=.94+.06*rnd()-i*.014;tooth(ax,az,an+ti,w,h,1,0,[.70*sh,.615*sh,.47*sh],41)})}
  /* v runs from the gum to the biting edge; up = 1 for the upper row, -1 for the lower */function tooth(ax,az,an,w,h,up,dy,col,tint){g.set({mat:MAT.DIFF,col,ro:.30,tint,em:0});const id=[],NU=12,NV=10;const pt=(u,v)=>{const tw=w/2*(.80+.20*Math.sin(Math.min(1,v*1.25)*1.57));const x=tw*Math.sign(u)*(1-Math.pow(1-Math.abs(u),1.7)),d=.0030*Math.pow(Math.max(0,1-Math.pow(Math.abs(u),3.2)),.6)*(1-.35*v*v)*(1-.8*Math.pow(v,14)),yy=y0+dy+Math.pow(ax/.024,2)*.0022+up*((1-v)*h+Math.pow(Math.abs(u),5)*.0006*(v>.5?1:0));const lx=x,lz=d-.0026;const c=Math.cos(an),q=Math.sin(an);return wor([cx+ax+c*lx+q*lz,yy,z0+az-(up<0?.0040:0)-q*lx+c*lz])};for(let a=0;a<=NU;a++){id.push([]);for(let b=0;b<=NV;b++){const u=a/NU*2-1,v=b/NV,e=.02,p=pt(u,v);const n=V.mul(V.norm(V.cross(V.sub(pt(Math.min(1,u+e),v),pt(Math.max(-1,u-e),v)),V.sub(pt(u,Math.max(0,v-e)),pt(u,Math.min(1,v+e))))),up);id[a].push(g.v(p,n,[u,v]))}}for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const A=id[a][b],B=id[a+1][b],C=id[a+1][b+1],D=id[a][b+1];if(up>0){g.tri(A,B,C);g.tri(A,C,D)}else{g.tri(A,C,B);g.tri(A,D,C)}}}
  g.set({mat:EYE,col:[.46,.17,.15],ro:.22,tint:40,em:0});{const p=[];for(let i=-16;i<=16;i++){const[ax,az]=arc(i/16*.040);p.push(wor([cx+ax,y0+.0124+Math.pow(ax/.024,2)*.0022+.0006*Math.cos(i*2.2),z0+az-.0012]))}tube(p,[.0030,.0021],false,8)}
  // lower teeth, just a hint of them, and the tongue in the dark
  for(const sd of[-1,1]){let q=.0001;[.0052,.0057,.0066,.0068,.0070].forEach((w,i)=>{w*=k;const mid=(q+w/2)*sd;q+=w+.0001;const[ax,az,an]=arc(mid*1.06),sh=.90+.06*rnd()-i*.02;tooth(ax*.94,az,an+(rnd()-.5)*.10,w,.0085*k,-1,-.0050+(rnd()-.5)*.0004,[.62*sh,.54*sh,.41*sh],42)})}
  blob(wor([cx,y0-.0085,z0-.022]),[.017,.0060,.016],{mat:MAT.DIFF,col:[.40,.16,.14],ro:.42,tint:43,em:0},H,3);
  // the back of the mouth: a dark pocket behind the teeth, so nothing behind the head shows through
  {g.set({mat:MAT.DIFF,col:[.30,.13,.115],ro:.85,tint:44,em:0});const id=[],c=wor([cx,y0-.003,z0-.0105]);for(let i=0;i<=12;i++){id.push([]);const a=i/12*1.66;for(let j=0;j<=24;j++){const b=j/24*6.28318,x=Math.sin(a)*Math.cos(b),y=Math.sin(a)*Math.sin(b),z=-Math.cos(a);id[i].push(g.v(V.add(c,V.add(V.add(V.mul(H[0],x*.0262),V.mul(H[1],y*.0165)),V.mul(H[2],z*.040-/* round, like the row of teeth */.0150*x*x))),V.norm(V.add(V.add(V.mul(H[0],-x),V.mul(H[1],-y)),V.mul(H[2],-z)))))}}for(let i=0;i<12;i++)for(let j=0;j<24;j++){g.tri(id[i][j],id[i+1][j],id[i+1][j+1]);g.tri(id[i][j],id[i+1][j+1],id[i][j+1])}}
  if(J){const G=mt.glasses,q=k=>curve(G[k].map(p=>V.sub(p,O)),k.startsWith('rim')?60:26);const blk={mat:MAT.PAINT,col:[.012,.011,.011],ro:.16,tint:0,em:0},wire={mat:MAT.METAL,col:[.34,.33,.32],ro:.22,tint:0,em:0},gold={mat:MAT.GOLD,col:[.62,.42,.20],ro:.22,tint:0,em:0};
  for(const k of['browL','browR']){g.set(blk);tube(q(k),t=>[.0021*(.62+.38*Math.sin(Math.min(1,Math.min(t,1-t)*5)*1.57)),.0016],false,10)}g.set(blk);tube(q('bridge'),[.0016,.0014],false,10);g.set(wire);for(const k of['rimL','rimR'])tube(q(k),[.00052,.00060],false,8);for(const k of['padL','padR']){g.set({mat:MAT.PAINT,col:[.55,.50,.45],ro:.12,tint:0,em:0});tube(q(k),t=>[.0019*Math.sin(.35+t*2.4),.0010],false,8)}
  [['hingeL',1],['hingeR',0]].forEach(([k,e])=>{const hp=G[k].map(p=>V.sub(p,O));g.set(blk);tube(curve(hp,10),[.0024,.0015],false,10);const a=hp.at(-1),ear=V.sub(mt.earT[e],O);const la=m3t(HG,a),le=m3t(HG,ear);const sg=Math.sign(le[0]);const back=[le[0]+sg*.0016,le[1]+.0035,le[2]];const side=[la[0]+sg*.0016,la[1]+.0004,la[2]-.0090];g.set(gold);const mid=wor(side);tube([wor(V.mix(la,side,.35)),wor(V.mix(la,side,.75))],[.0025,.0017],false,10);const outX=q=>{let m=0;for(let i=0;i<E.p.length;i+=3){const l=m3t(HG,[E.p[i],E.p[i+1],E.p[i+2]]);if(l[0]*sg>m&&Math.abs(l[1]-q[1])<.0035&&Math.abs(l[2]-q[2])<.004)m=l[0]*sg}return[sg*Math.max(q[0]*sg,m+.0018),q[1],q[2]]};const st=[.25,.5,.75].map(t=>wor(outX([side[0]*(1-t)+back[0]*t,side[1]*(1-t)+back[1]*t,side[2]*(1-t)+back[2]*t])));g.set(blk);tube(curve([a,mid,...st,wor(back),wor([back[0]-sg*.001,back[1]-.006,back[2]-.013]),wor([back[0]-sg*.003,back[1]-.022,back[2]-.021])],36),[.0021,.0009],false,10)});
  // lenses
  E.lens=new Geo();for(const k of['rimL','rimR']){const p=q(k),c=p.reduce((a,b)=>V.add(a,b),[0,0,0]).map(v=>v/p.length),n0=H[2];const cc=V.mad(c,n0,.0011);const ci=E.lens.v(cc,n0);const o=p.map(v=>E.lens.v(v,V.norm(V.add(n0,V.mul(V.sub(v,c),9)))));for(let i=0;i<o.length;i++)E.lens.tri(ci,o[i],o[(i+1)%o.length])}E.lens.build();E.lens.v0=E.lens.vao()}}
 g.build();g.v0=g.vao();return g}
// soft all-round light for skin, hair, eyes, teeth; once, at start-up
const I4=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),tr4=p=>{const m=new Float32Array(I4);m[12]=p[0];m[13]=p[1];m[14]=p[2];return m};
export function bakeHeads(list,others){for(const E of list){const mv=(g,eye)=>{const n=g.nv,p=new Float32Array(n*3),q=new Float32Array(n*3);const m=eye!=null?eyeM(E,eye,[0,0]):null;for(let i=0;i<n;i++){let a=[g.p[i*3],g.p[i*3+1],g.p[i*3+2]],b=[g.n[i*4],g.n[i*4+1],g.n[i*4+2]];if(m){b=[m[0]*b[0]+m[4]*b[1]+m[8]*b[2],m[1]*b[0]+m[5]*b[1]+m[9]*b[2],m[2]*b[0]+m[6]*b[1]+m[10]*b[2]];a=[m[0]*a[0]+m[4]*a[1]+m[8]*a[2]+m[12],m[1]*a[0]+m[5]*a[1]+m[9]*a[2]+m[13],m[2]*a[0]+m[6]*a[1]+m[10]*a[2]+m[14]]}p.set(a,i*3);q.set(b,i*3)}return{p,n:q}};
  const H=E.hair;H.tG=tex(GW*K,H.gh,'RGBA32F',{near:true,data:H.T});H.tB=null;const it=[{p:E.p,n:E.N},{p:H.G,n:null,sig:E.name==='jensen'?95:150},mv(E.extra),mv(E.eye,0),mv(E.eye,1)];const c=V.sub(E.c,E.O);
  const occ=(L)=>{use(pOc,{uVP:L,uM:I4});gl.bindVertexArray(E.va);gl.drawElements(gl.TRIANGLES,E.ni,gl.UNSIGNED_INT,0);gl.bindVertexArray(E.extra.v0);gl.drawElements(gl.TRIANGLES,E.extra.ni,E.extra.it,0);for(const k of[0,1]){use(pOc,{uVP:L,uM:eyeM(E,k,[0,0])});gl.bindVertexArray(E.eye.v0||(E.eye.v0=E.eye.vao()));gl.drawElements(gl.TRIANGLES,E.eye.ni,E.eye.it,0)}use(pOc,{uVP:L,uM:tr4(V.mul(E.O,-1))});for(const g of others){gl.bindVertexArray(g.v0);gl.drawElements(gl.TRIANGLES,g.ni,g.it,0)}hairDraw(pHrS,E,L,[0,0,0],I4,6000,.00036,8,{uAl:0})};
  const a=bakeFine(it,c,150,occ);gl.bindVertexArray(E.va);att(7,buf(a[0]),4,gl.FLOAT,false,0,0);gl.bindVertexArray(E.extra.v0);att(7,buf(a[2]),4,gl.FLOAT,false,0,0);E.eyeV=[0,1].map(k=>{const v=E.eye.vao();gl.bindVertexArray(v);att(7,buf(a[3+k]),4,gl.FLOAT,false,0,0);return v});gl.bindVertexArray(null);
  if(E.cage){
    E.fine=fineFace(E.cage,a[0])
    delete E.cage
  }
  const B=new Float32Array(GW*K*H.gh*4);for(let i=0;i<H.ng;i++)for(let k=0;k<K;k++){const o=H.at(i,k),s=(i*K+k)*4;for(let j=0;j<4;j++)B[o+j]=a[1][s+j]}H.tB=tex(GW*K,H.gh,'RGBA32F',{near:true,data:B});delete H.T;delete E.N;delete E.p}}
export function eyeM(E,k,gz){const sg=k?-1:1,y=gz[0]-sg*.019,p=gz[1]-.02;const z=V.norm(m3(E.HG,[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)])),x=V.norm(V.cross(m3(E.HG,[0,1,0]),z)),u=V.cross(z,x),c=E.ec[k];return new Float32Array([...x,0,...u,0,...z,0,...c,1])}
// ---- shared shader pieces
const pSk=prog('skin',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in vec3 a1;layout(location=2) in vec4 a2;layout(location=3) in vec4 a3;layout(location=4) in vec4 a4;layout(location=5) in uvec4 i5;layout(location=6) in vec4 a6;layout(location=7) in vec4 a7;layout(location=8) in vec3 a8;layout(location=9) in vec3 a9;layout(location=10) in vec3 a10;layout(location=11) in vec3 a11;
uniform mat4 uMc,uPMc,uB[14],uPB[14];uniform vec3 uO,uEC[2],uEX;uniform vec4 uFc,uPFc;uniform vec2 uPu;out vec3 vP,vN,vO,vPr,vBN;out vec4 vA,vB,vC;out vec2 vH;out float vAO;
mat4 sk4(mat4 b[14]){return b[int(i5.x)]*a6.x+b[int(i5.y)]*a6.y+b[int(i5.z)]*a6.z+b[int(i5.w)]*a6.w;}
vec3 rx(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){int e=distance(a0,uEC[0])<distance(a0,uEC[1])?0:1;vec3 q=a0+a9*uFc.z+(a10*uFc.w+a11*uPu.x)*1e-6,n=a1,q2=a0+a9*uPFc.z+(a10*uPFc.w+a11*uPu.y)*1e-6;if(a8.z!=0.){float b=a8.z*(e==0?uFc.x:uFc.y);q=uEC[e]+rx(q-uEC[e],uEX,b);n=rx(n,uEX,b);q2=uEC[e]+rx(q2-uEC[e],uEX,a8.z*(e==0?uPFc.x:uPFc.y));}
 mat4 b=sk4(uB);float w=b[3][3];vP=(uMc*vec4((b*vec4(q+uO,1.)).xyz/w,1.)).xyz;vPr=(uPMc*vec4((sk4(uPB)*vec4(q2+uO,1.)).xyz/w,1.)).xyz;mat3 r=mat3(uMc)*mat3(b);vN=r*n;vBN=r*a7.xyz;vO=a0;vA=a2;vB=a3;vC=a4;vH=a8.xy;vAO=a7.w;gl_Position=uVP*vec4(vP,1.);}`,`
#include gbuf
#include skin
uniform vec3 uEyeMid;
in vec3 vP,vN,vO,vPr,vBN;in vec4 vA,vB,vC;in vec2 vH;in float vAO;uniform float uPix,uSq;uniform vec3 uMo,uMx,uMz;/* how far behind the lips */float deep(vec3 p){p-=uMo;float x=dot(p,uMx);return -dot(p,uMz)-19.*x*x;}
uniform float uCut;/* what lies under a shirt is not drawn */
void main(){/* it ends in the same curve as the collar of the shirt */if(uCut<0.&&vO.y<uCut+min(.034,6.6*vO.x*vO.x))discard;vec3 n=normalize(vN);float px=length(vP)*uPix,ro;vec3 c=skinCol(vO,vA,vB,px,ro);float ao=vAO;{float d=smoothstep(.85,.99,vA.x)*smoothstep(.0040,.0130,deep(vO));c=mix(c,vec3(.085,.022,.020),d);ao*=1.-.94*d;ro=mix(ro,.8,d);}float k=smoothstep(.0011,.00035,px);
 // expression lines: the stored count crosses a whole number in the middle of each one
 vec2 d=abs(vH-floor(vH+.5));vec2 am=vC.xy*(.35+1.1*smoothstep(.2,.8,vn3(vO*vec3(75.,190.,75.)+2.)));float br=.55+.75*vn3(vO*vec3(60.,160.,60.)+7.);vec2 w=exp(-pow(d/vec2(.115),vec2(1.35)));float hw=-(am.x*w.x*.00078*br+am.y*w.y*.00062*br)+(am.x*exp(-pow((d.x-.26)/.12,2.))*.00012);vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(hw)*r1+dFdy(hw)*r2);n=normalize(abs(det)*n-g*smoothstep(.004,.0012,px)*(1.+uSq));float cr=max(am.x*w.x,am.y*w.y);c*=1.-cr*vec3(.16,.32,.33);ao*=1.-.34*cr;
 if(px<.0024){n=bump(n,vO,max(px*.7,.00007),vB.w*1.9,vA.x,k);if(k>0.&&vA.z<.6){float a=vor(vO*930.).x;float q=smoothstep(.34,.06,a)*vB.w*k*(1.-vA.z);c*=1.-q*vec3(.17,.27,.28);ro+=q*.10;}}else ro+=.03;
 // Anchor skin detail in neutral head coordinates so it follows the rig.
 vec3 rel=vO-uEyeMid;
 vec3 facePt=vec3(dot(rel,uMx),dot(rel,cross(uMz,uMx)),dot(rel,uMz))*1000.;
 vec2 xy=facePt.xy;
 bool j=uWho>.5;
 float mask=smoothstep(-36.,-4.,facePt.z)*(1.-smoothstep(57.,72.,abs(xy.x)))
           *smoothstep(-122.,-95.,xy.y)*(1.-smoothstep(72.,90.,xy.y));
 vec2 socket=vec2(abs(xy.x)-33.,xy.y);
 mask*=smoothstep(.68,1.12,length(socket/vec2(21.,10.)));
 mask*=1.-smoothstep(.45,.95,vA.x);
 // Different brow pads, glabella furrows and cheek folds for each face.
 float x=abs(xy.x),y=xy.y;
 float furrow=x-(j?6.:4.)-.13*y+.6*sin(.43*y);
 float frown=exp(-pow(abs(furrow)/1.35,2.)-pow(abs(y-15.)/11.,2.));
 float foldX=x-(j?17.:14.)+.41*(y+38.)-.0019*(y+38.)*(y+38.);
 float groove=exp(-pow(abs(foldX)/2.1,2.)-pow(abs(y+55.)/19.,2.));
 float ridge=exp(-pow(abs(foldX-4.)/4.,2.)-pow(abs(y+53.)/19.,2.));
 float browPad=exp(-length(vec2(socket.x/21.,(y-14.)/5.)));
 c*=1.+mask*(.085*ridge-(j?.18:.13)*groove-.14*frown-.11*browPad);
 float socketShadow=exp(-dot(socket/vec2(17.,8.),socket/vec2(17.,8.)));
 c*=1.-vec3(.10,.175,.19)*socketShadow;
 // Keep lip color independent of the beard and clipped studio highlights.
 float lipMask=smoothstep(.11,.75,vA.x)*(1.-smoothstep(.003,.009,deep(vO)));
 float lipLine=vn(vec2(xy.x*1.1,xy.y*.21));
 c=mix(c,(j?vec3(.367,.153,.129):vec3(.412,.178,.158))*(.78+.34*lipLine),lipMask*.83);
 float orbit=exp(-length(vec2(socket.x*.062,(socket.y+8.)*.31)));
 c*=1.-orbit*vec3(.065,.182,.16);
 float blush=exp(-length((vec2(abs(xy.x),xy.y)-vec2(45.,-23.))/vec2(17.,15.)));
 c*=1.+vec3(.068,-.114,-.115)*blush;
 float corner=length(vec2((abs(xy.x)-48.)*.08,socket.y*.14));
 float fold=sin(socket.y*2.1+abs(xy.x)*.45+vn(xy*.37));
 c*=1.-.086*exp(-corner)*fold;
 ro=mix(ro,.38+.083*lipLine,lipMask);
 ao*=1.-.14*socketShadow;
 // measured with the collar of the car seat; on foot far more sky reaches the face
 ao=mix(ao,1.,.12);
 if(uCut<0.)c*=vec3(1.0,1.09,1.11);
 ro=mix(ro,.55+.07*vn3(vO*810.),.53*mask);
 gb(c,6.,n,clamp(ro,.12,.8),vec3(vC.z,octE(normalize(vBN))),ao,1.,vPr+uPCam);}`);
const pSkS=prog('skins',`
layout(location=0) in vec3 a0;layout(location=5) in uvec4 i5;layout(location=6) in vec4 a6;layout(location=8) in vec3 a8;layout(location=9) in vec3 a9;layout(location=10) in vec3 a10;layout(location=11) in vec3 a11;uniform mat4 uMc,uB[14],uVP;uniform vec3 uO,uEC[2],uEX;uniform vec4 uFc;uniform vec2 uPu;vec3 rx(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){vec3 q=a0+a9*uFc.z+(a10*uFc.w+a11*uPu.x)*1e-6;if(a8.z!=0.){int e=distance(a0,uEC[0])<distance(a0,uEC[1])?0:1;q=uEC[e]+rx(q-uEC[e],uEX,a8.z*(e==0?uFc.x:uFc.y));}mat4 b=uB[int(i5.x)]*a6.x+uB[int(i5.y)]*a6.y+uB[int(i5.z)]*a6.z+uB[int(i5.w)]*a6.w;gl_Position=uVP*vec4((uMc*vec4((b*vec4(q+uO,1.)).xyz/b[3][3],1.)).xyz,1.);}`,'void main(){}');
// ---- eyes: the iris lies behind a clear dome, so it shifts and swells as the view changes
const pEy=prog('eye',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=7) in vec4 a7;uniform mat4 uE,uK,uMc,uPK,uPMc,uPE;uniform vec3 uO;out vec3 vP,vPr,vE,vNe,vV,vBN;out float vAO;flat out mat3 vR;void main(){vec4 q=uE*vec4(a0,1.);q.xyz+=uO;vec4 k=uK*q;vP=(uMc*vec4(k.xyz,1.)).xyz;q=uPE*vec4(a0,1.);q.xyz+=uO;vPr=(uPMc*vec4((uPK*q).xyz,1.)).xyz;mat3 r=mat3(uMc)*mat3(uK)*mat3(uE);vR=r;vE=a0;vNe=a1.xyz;vV=transpose(r)*(-vP);vBN=mat3(uMc)*mat3(uK)*a7.xyz;vAO=a7.w;gl_Position=uVP*vec4(vP,1.);}`,`
#include gbuf
in vec3 vP,vPr,vE,vNe,vV,vBN;in float vAO;flat in mat3 vR;uniform vec3 uIr,uIr2,uSunL;uniform float uPup,uSd;

#include cornea
void main(){
 vec3 n,dn,c;float ro,sp;
 cornea(vNe,vV,vE,uIr,uIr2,uSunL,uPup,uSd,n,dn,c,ro,sp);
 vec3 skyReflection=reflect(-normalize(vV),n);
 float highlight=pow(max(0.,dot(skyReflection,normalize(vec3(-.32,.48,1.)))),150.);
 c+=vec3(.92,.96,1.)*highlight;
 c*=1.-.30*smoothstep(.0005,.0048,vE.y);
 /* the whites keep their brightness in the shade; the reflection still knows how deep the eye sits */float ao=mix(vAO,1.,.5);sp*=smoothstep(.10,.62,vAO)/max(.01,smoothstep(.10,.62,ao));n=normalize(vR*n);dn=normalize(vR*dn);gb(c,11.,n,ro,vec3(sp,octE(dn)),ao,1.,vPr+uPCam);}`);
// ---- small rigid parts
const pXt=prog('xtra',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=2) in uvec4 i2;layout(location=3) in uvec4 i3;layout(location=4) in vec2 a4;layout(location=7) in vec4 a7;uniform mat4 uK,uMc,uPK,uPMc;uniform vec3 uO,uJw,uPJw;out vec3 vP,vN,vPr,vO,vBN;out vec2 vU;out float vAO;flat out vec4 vC,vX;void main(){float jw=i3.y>41u&&i3.y<44u?1.:0.;vec4 q=vec4(a0+uO+uJw*jw,1.),q0=vec4(a0+uO+uPJw*jw,1.);vP=(uMc*vec4((uK*q).xyz,1.)).xyz;vPr=(uPMc*vec4((uPK*q0).xyz,1.)).xyz;mat3 r=mat3(uMc)*mat3(uK);vN=r*a1.xyz;vBN=r*a7.xyz;vO=a0;vU=a4;vC=vec4(vec3(i2.rgb)/255.,float(i2.a));vX=vec4(i3);vAO=a7.w;gl_Position=uVP*vec4(vP,1.);}`,`
#include gbuf
in vec3 vP,vN,vPr,vO,vBN;in vec2 vU;in float vAO;flat in vec4 vC,vX;uniform vec3 uMo,uMx,uMz;/* how far behind the lips */float deep(vec3 p){p-=uMo;float x=dot(p,uMx);return -dot(p,uMz)-19.*x*x;}
void main(){vec3 n=normalize(vN);if(dot(n,vP)>0.)n=-n;vec3 c=vC.rgb*vC.rgb;float ro=vX.x/255.,m=floor(vC.a+.5),ao=vAO;int t=int(vX.y+.5);vec3 e=vec3(0);
 if(t==39)e=vec3(1.,octE(n));else if(t==40||t==43){if(t==43){float d=smoothstep(.008,.024,deep(vO));ao=max(ao,.16)*(1.-.92*d);c*=1.-.86*d;ro+=.3*d;}c*=.75+.5*vn3(vO*900.);n=normalize(n+(vec3(vn3(vO*1300.),vn3(vO*1300.+5.),vn3(vO*1300.+9.))-.5)*.35);if(t==40)e=vec3(.8,octE(n));}
 else if(t==41||t==42){/* a little light always finds the teeth */ao=max(ao,.55);c*=vec3(1.,.90,.76);c*=mix(1.,.30,smoothstep(.013,.034,-dot(vO-uMo,uMz)));float v=vU.y;c*=mix(vec3(.84,.74,.58),vec3(1),smoothstep(0.,.55,v));c=mix(c,c*vec3(.92,.97,1.06),smoothstep(.82,1.,v)*.6);c*=.94+.10*vn(vec2(vU.x*9.,v*2.));ro+=.08*vn(vU*vec2(5.,16.));}
 else if(t==44){float d=smoothstep(.004,.034,deep(vO));ao=mix(.45,.03,d);c*=1.-.8*d;}
 gb(c,m,n,ro,e,ao,1.,vPr+uPCam);}`);
// ---- hair
lib.hairgeo=`
layout(location=0) in vec4 a0;layout(location=1) in uvec4 i1;layout(location=2) in vec4 a2;
uniform mat4 uMc,uK;uniform vec3 uO;uniform sampler2D tG;uniform float uSeg,uWid,uWave,uWind,uWT;
ivec2 gc(uint g,int k){return ivec2(int(g&63u)*11+k,int(g>>6));}
vec3 gp(uint g,float x){int i=int(min(floor(x),9.));float f=x-float(i);vec3 a=texelFetch(tG,gc(g,max(i-1,0)),0).xyz,b=texelFetch(tG,gc(g,i),0).xyz,c=texelFetch(tG,gc(g,i+1),0).xyz,d=texelFetch(tG,gc(g,min(i+2,10)),0).xyz;return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}
float hs(float n){return fract(sin(n)*43758.5453);}
// one hair: a blend of its three comb lines, drawn into the lock toward its tip, with its own small wander
vec3 hairAt(float t,float T){float x=t*10.*a2.w,r=a0.w;vec3 g0=texelFetch(tG,gc(i1.x,0),0).xyz,A=gp(i1.x,x),p=a0.xyz+(A-g0)*a2.x+(gp(i1.y,x)-texelFetch(tG,gc(i1.y,0),0).xyz)*a2.y+(gp(i1.z,x)-texelFetch(tG,gc(i1.z,0),0).xyz)*a2.z;vec3 h=vec3(hs(r*91.7),hs(r*57.3+1.),hs(r*33.1+2.))-.5;float cl=(.25+.60*hs(r*17.))*pow(t,1.4);p=mix(p,A+(a0.xyz-g0)*.34+h*.0011,cl);float fl=step(.955,hs(r*71.3));p+=h*(t*t*(.0026+.0135*fl)+t*.0009);p+=vec3(sin(t*7.+h.x*21.),cos(t*6.+h.y*17.),sin(t*5.+h.z*19.))*uWave*t*(.5+h.z);
 float ln=length(A-g0);float w=uWind*t*t*min(1.,ln/.05)*(1.+1.6*fl);float q=T*7.3+p.x*38.+p.z*17.,s=T*12.1+p.y*31.+h.x*2.5;p+=w*vec3(.0021*sin(s)+.0011*sin(q*2.3),.0026*sin(q)+.0014*sin(s*1.7),-.0016+.0013*sin(q*1.4+h.y*3.));return p;}
`;
const pHr=prog('hair',`
#include common
#include hairgeo
uniform mat4 uPMc,uPK;uniform sampler2D tB;uniform float uPix,uPWT,uMinW,uScl;uniform vec3 uH1,uH2,uGC;uniform float uGr,uWho;out vec3 vT,vP,vPr,vBN;out vec3 vC;out float vAO,vAl;flat out float vR;void main(){float t=float(gl_VertexID>>1)/uSeg,s=float(gl_VertexID&1)*2.-1.;float t2=min(t,.97);vec3 l=hairAt(t,uWT),l0=hairAt(t2,uWT),l1=hairAt(t2+.03,uWT),lp=uWT==uPWT?l:hairAt(t,uPWT);mat3 k=mat3(uMc)*mat3(uK);vec3 p=(uMc*vec4((uK*vec4(l+uO,1.)).xyz,1.)).xyz;vPr=(uPMc*vec4((uPK*vec4(lp+uO,1.)).xyz,1.)).xyz;vT=normalize(k*(l1-l0));float px=length(p)*uPix;float w=uWid*uScl*(1.-.55*t*t*t)*(.85+.3*hs(a0.w*7.)),W=max(w,px*uMinW);vAl=w/W;vec3 sd=normalize(cross(vT,p));p+=sd*s*W*.5;vPr+=sd*s*W*.5;vP=p;
 float g=float(i1.w)/65535.,r=hs(a0.w*131.);vec4 bn=texelFetch(tB,gc(i1.x,int(min(t*10.*a2.w+.5,10.))),0);vBN=k*bn.xyz;vAO=bn.w;vec3 c;if(uWho>.5){c=mix(uH2,uH1,smoothstep(.16,.52,g))*(.82+.34*r);c*=mix(.62,1.,smoothstep(.0,.22,t));}else{c=mix(uH1,uH2,g*g*.85)*(.75+.5*r);c*=mix(.70,1.12,t);if(r<uGr)c=uGC*(.6+.8*g);}vC=c;vR=a0.w;gl_Position=uVP*vec4(p,1.);}`,`
#include gbuf
in vec3 vT,vP,vPr,vBN,vC;in float vAO,vAl;flat in float vR;void main(){if(vAl<.995&&fract(vR*917.31+float(uFrame&255)*.61803399)>vAl)discard;gb(vC,7.,normalize(vBN),.30,vec3(vR,octE(normalize(vT))),vAO,1.,vPr+uPCam);}`);
export const pHrS=prog('hairs',`
#include common
#include hairgeo
uniform float uTx,uAl;out float vAl;flat out float vR;void main(){float t=float(gl_VertexID>>1)/uSeg,s=float(gl_VertexID&1)*2.-1.;vec3 l=hairAt(t,uWT),l1=hairAt(t+.03,uWT);mat3 k=mat3(uMc)*mat3(uK);vec3 p=(uMc*vec4((uK*vec4(l+uO,1.)).xyz,1.)).xyz,T=normalize(k*(l1-l));float w=uWid*(1.-.5*t*t*t),W=max(w,uTx);vAl=uAl>0.?w/W:1.;p+=normalize(cross(T,vec3(uVP[0][2],uVP[1][2],uVP[2][2])))*s*W*.5;vR=a0.w;gl_Position=uVP*vec4(p,1.);}`,`
in float vAl;flat in float vR;uniform int uFrame;void main(){if(vAl<.995&&fract(vR*917.31+float(uFrame&255)*.61803399)>vAl)discard;}`);
const pSt=prog('strand',`
#include common
layout(location=0) in vec4 a0;layout(location=1) in vec4 a1;layout(location=2) in vec4 a2;layout(location=3) in vec4 a3;layout(location=4) in vec3 a4;layout(location=5) in vec3 a5;uniform vec2 uPu;uniform mat4 uMc,uPMc,uK,uPK;uniform vec3 uO,uEC[2],uEX,uC1,uC2,uC3,uGC;uniform vec4 uFc,uPFc;uniform float uPix,uSeg,uSGr;out vec3 vT,vP,vPr,vBN,vC;out float vAl;flat out float vR;
vec3 rx(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){float t=float(gl_VertexID>>1)/uSeg,s=float(gl_VertexID&1)*2.-1.,ty=floor(a2.w),al=fract(a2.w)/.98;vec3 q=a0.xyz+a3.xyz*uFc.z+(a4*uFc.w+a5*uPu.x)*1e-6,o=a0.w*(a1.xyz*t+a2.xyz*t*t),T=a1.xyz+2.*a2.xyz*t,q2=a0.xyz+a3.xyz*uPFc.z+(a4*uPFc.w+a5*uPu.y)*1e-6,o2=o;q+=o;q2+=o2;if(a3.w!=0.){int e=distance(a0.xyz,uEC[0])<distance(a0.xyz,uEC[1])?0:1;float b=a3.w*(e==0?uFc.x:uFc.y);q=uEC[e]+rx(q-uEC[e],uEX,b);T=rx(T,uEX,b);q2=uEC[e]+rx(q2-uEC[e],uEX,a3.w*(e==0?uPFc.x:uPFc.y));}
 mat3 k=mat3(uMc)*mat3(uK);vec3 p=(uMc*vec4((uK*vec4(q+uO,1.)).xyz,1.)).xyz;vPr=(uPMc*vec4((uPK*vec4(q2+uO,1.)).xyz,1.)).xyz;vT=normalize(k*T);float px=length(p)*uPix,w=a1.w*(1.-.75*t*t),W=max(w,px*.95);vAl=w/W;vec3 sd=normalize(cross(vT,p));p+=sd*s*W*.5;vPr+=sd*s*W*.5;vP=p;vBN=k*normalize(a1.xyz*.6+normalize(a0.xyz));float r=fract(sin(dot(a0.xyz,vec3(9127.1,3311.7,7411.3)))*43758.5453);vC=ty<1.5?uC1*(.55+.9*r):ty<2.5?uC2:mix(uC3*(.5+1.*r),uGC,step(r,uSGr*(1.-.4*al)));vR=fract(r*77.7);gl_Position=uVP*vec4(p,1.);}`,`
#include gbuf
in vec3 vT,vP,vPr,vBN,vC;in float vAl;flat in float vR;void main(){if(vAl<.995&&fract(vR*917.31+float(uFrame&255)*.61803399)>vAl)discard;gb(vC,7.,normalize(vBN),.70,vec3(vR,octE(normalize(vT))),.55,1.,vPr+uPCam);}`);
// spectacle lenses: a coated surface that only shows what it mirrors
const pLn=prog('lens',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;uniform mat4 uMc,uK;uniform vec3 uO;out vec3 vP,vN;void main(){vP=(uMc*vec4((uK*vec4(a0+uO,1.)).xyz,1.)).xyz;vN=mat3(uMc)*mat3(uK)*a1.xyz;gl_Position=uVP*vec4(vP,1.);}`,`
#include common
#include sky
#include trace
#include hit
in vec3 vP,vN;uniform float uSunV;out vec4 o;void main(){vec3 v=normalize(-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;float nv=max(.03,dot(n,v)),f=.018+.98*pow(1.-nv,5.);vec3 r=reflect(-v,n),h=normalize(v+uSun),hn,P=vP+uCam;float t;vec3 c;if(traceCity(P+n*1.2,r,3000.,50,t,hn))c=hitRad(P+n*1.2+r*t,hn,r,t);else c=sky(r.y<0.?vec3(r.x,-r.y,r.z):r,0.);c*=vec3(.82,1.,1.02);float a=.0004,nh=max(0.,dot(n,h)),d=nh*nh*(a-1.)+1.;vec3 sp=uSunE*uSunV*a/(PI*d*d)*.006*max(0.,dot(n,uSun));o=vec4(c*f+min(sp,vec3(40)),1.-f-.012);}`);
const rm=(m,c)=>{const o=new Float32Array(m);o[12]=m[12]-c[0];o[13]=m[13]-c[1];o[14]=m[14]-c[2];return o};
function mats(p,r,o){for(const k in o)if(p.u[k])gl.uniformMatrix4fv(p.u[k].l,false,o[k])}
function hairDraw(p,E,vp,cam,Mc,n,wid,seg,x){const H=E.hair;n=Math.min(H.n,Math.round(n));use(p,{uVP:vp,uO:x.uO||[0,0,0],uSeg:seg,uWid:wid,tG:H.tG,tB:H.tB||H.tG,uWave:E.name==='jensen'?.0011:.0006,uWind:0,uWT:0,uTx:.0003,uK:I4,uMc:Mc,...x});gl.bindVertexArray(H.va);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(seg+1)*2,n)}
// ---- drawing
export const heads={list:[],wt:0,pwt:0,wind:1,film:false};
const face=E=>({uEC:new Float32Array([...E.ec[0],...E.ec[1]]),uEX:E.ex,uO:E.O,uPu:E.pu,...E.mou}),jaw=E=>({...E.mou,uJw:V.mul(E.jaw,E.fc[3]),uPJw:V.mul(E.jaw,E.pfc[3])});
export function drawHeads(Vm,Vp,pix){const cam=globals.uCam,Mc=rm(Vm,cam),Pc=rm(Vp,globals.uPCam),film=R.film;for(const{E,pose,prev,hide}of heads.list){if(hide){E.px=1;continue}const L=E.L,K=pose.subarray(64,80),PK=prev.subarray(64,80),J=E.name==='jensen'?1:0,FC=face(E);
  const c=[0,1,2].map(i=>{const q=[0,1,2].map(j=>K[j]*E.c[0]+K[4+j]*E.c[1]+K[8+j]*E.c[2]+K[12+j]);return Mc[i]*q[0]+Mc[4+i]*q[1]+Mc[8+i]*q[2]+Mc[12+i]}),px=Math.hypot(...c)*pix;E.px=px;
  use(pSk,{...FC,uCut:E.cut||0,uEyeMid:V.mul(V.add(E.ec[0],E.ec[1]),.5),uFc:E.fc,uPFc:E.pfc,uBase:L.base,uLipC:L.lip,uBeardC:L.beard,uSpots:1,uScalpC:L.scalp,uWho:J,uSq:E.fc[2]*.4,uMole:E.mole||(E.mole=new Float32Array(E.meta.moles.flatMap(m=>[m[0]-E.O[0],m[1]-E.O[1],m[2]-E.O[2],m[3]])))});mats(pSk,0,{uMc:Mc,uPMc:Pc,uB:pose,uPB:prev});if(pSk.u.uMole)gl.uniform4fv(pSk.u.uMole.l,E.mole);if(pSk.u.uEC)gl.uniform3fv(pSk.u.uEC.l,FC.uEC);
  const detail=px<.003&&E.fine
  if(detail){gl.bindVertexArray(detail.vao);gl.drawElements(gl.TRIANGLES,detail.ni,gl.UNSIGNED_INT,0)}else face_(E,film||px<.0026?0:px<.0085?1:2);
  const sn=globals.uSun;for(const k of[0,1]){const e=eyeM(E,k,E.gz),pe=eyeM(E,k,E.pgz||E.gz);/* sun direction in the eye's own frame */const w=[0,1,2].map(a=>Mc[a*4]*sn[0]+Mc[a*4+1]*sn[1]+Mc[a*4+2]*sn[2]),b=[0,1,2].map(a=>K[a*4]*w[0]+K[a*4+1]*w[1]+K[a*4+2]*w[2]),s=[0,1,2].map(a=>e[a*4]*b[0]+e[a*4+1]*b[1]+e[a*4+2]*b[2]);use(pEy,{uO:E.O,uIr:L.iris,uIr2:L.iris2,uSunL:s,uPup:(J?.371:.35)+.10*(R.night||0),uSd:k*3.7+J*9.1});mats(pEy,0,{uE:e,uPE:pe,uK:K,uPK:PK,uMc:Mc,uPMc:Pc});gl.bindVertexArray(E.eyeV[k]);gl.drawElements(gl.TRIANGLES,E.eye.ni,E.eye.it,0)}
  use(pXt,{uO:E.O,...jaw(E)});mats(pXt,0,{uK:K,uPK:PK,uMc:Mc,uPMc:Pc});gl.bindVertexArray(E.extra.v0);gl.drawElements(gl.TRIANGLES,E.extra.ni,E.extra.it,0);
  // far away fewer, wider hairs do the same job
  /* a light head has fewer hairs, each of them stands for several */const full=E.hair.n*E.light,n=Math.min(E.hair.n,Math.max(film?9000:5000,full*Math.pow(.00042/Math.max(px,.0001),1.25)*(film?1:.45))),sc=Math.min(full/n,14);hairDraw(pHr,E,globals.uVP,cam,Mc,n,L.hw,film&&px<.0009?14:px<.003?10:6,{uO:E.O,uK:K,uPMc:Pc,uPK:PK,uPix:pix,uScl:sc,uMinW:film?1:.8,uWind:heads.wind,uWT:heads.wt%600,uPWT:heads.pwt%600,uH1:L.hair,uH2:L.hair2,uGC:L.greyC,uGr:L.grey,uWho:J});
  if(px<.0022){use(pSt,{...FC,uFc:E.fc,uPFc:E.pfc,uPix:pix,uSeg:4,uC1:L.brow,uC2:L.lash,uC3:L.stub,uGC:[.30,.285,.27],uSGr:L.stubGrey});mats(pSt,0,{uK:K,uPK:PK,uMc:Mc,uPMc:Pc});if(pSt.u.uEC)gl.uniform3fv(pSt.u.uEC.l,FC.uEC);gl.bindVertexArray(E.str.va);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,10,px<.0011?E.str.n:E.str.nb)}}}
// ---- lighter lists of the same corners, for the shadows and from further off
const HCELL=[,.0028,.0085,.020];
export function lightHeads(L){const J=[];for(const E of L){const r=E.raw;if(!r)continue;for(const l of[1,2,3])J.push(()=>{const t=new Uint32Array(thin(r.p,r.I,HCELL[l],k=>r.bi[k*4])),was=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindVertexArray(null);(E.low||(E.low=[]))[l]={b:buf(t,gl.ELEMENT_ARRAY_BUFFER),n:t.length};gl.bindVertexArray(was);if(l===3)E.raw=null})}const go=()=>{const j=J.shift();if(j){j();setTimeout(go,60)}};setTimeout(go,360)}
function face_(E,l){gl.bindVertexArray(E.va);while(l&&!E.low?.[l])l--;if(E.at!==l){E.full=E.full||gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,l?E.low[l].b:E.full);E.at=l}gl.drawElements(gl.TRIANGLES,l?E.low[l].n:E.ni,gl.UNSIGNED_INT,0)}
function headCast(E,pose,Mc,vp,hair,wide,tx){const FC=face(E),K=pose.subarray(64,80);use(pSkS,{...FC,uFc:E.fc,uVP:vp});mats(pSkS,0,{uMc:Mc,uB:pose});if(pSkS.u.uEC)gl.uniform3fv(pSkS.u.uEC.l,FC.uEC);face_(E,R.film?0:wide<.0008?1:2);hairDraw(pHrS,E,vp,null,Mc,hair,wide,10,{uO:E.O,uK:K,uTx:tx,uAl:1,uWind:heads.wind,uWT:heads.wt%600})}
export function castHeads(Vm,g0){const Mc=rm(Vm,g0.uCam);for(const{E,pose}of heads.list){headCast(E,pose,Mc,g0.uVP,2600,.0014,.0014);const K=pose.subarray(64,80);use(pXt,{uO:E.O,uVP:g0.uVP,...jaw(E)});mats(pXt,0,{uK:K,uPK:K,uMc:Mc,uPMc:Mc});gl.bindVertexArray(E.extra.v0);gl.drawElements(gl.TRIANGLES,E.extra.ni,E.extra.it,0)}}
// one sharp sunlight map per head, about a fifth of a millimetre per dot in the film
/* others who also deserve a sharp map: {box: middle of the head, cast: draws it} */export const guests=[];let hs=null;const off={t:null};
export function headShadows(cam,sun,Vm,body){const SZ=R.film?2048:1024;if(!hs||hs.w!==SZ){if(hs){gl.deleteTexture(hs.t.t);hs.f.forEach(f=>f.del())}const t=tex(SZ,SZ,'DEPTH_COMPONENT32F',{d:4,array:true,near:true});hs={w:SZ,t,f:[0,1,2,3].map(i=>fbo([],{tex:t,layer:i}))}}
 const Mc=rm(Vm,cam),HM=new Float32Array(64),HC=new Float32Array(16);globals.tHS=hs.t;globals.uHM=HM;globals.uHC=HC;const z=sun,x=V.norm(V.cross(Math.abs(z[1])>.99?[0,0,1]:[0,1,0],z)),y=V.cross(z,x);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
 heads.list.forEach(({E,pose},k)=>{const K=pose.subarray(64,80),q=[0,1,2].map(j=>K[j]*E.c[0]+K[4+j]*E.c[1]+K[8+j]*E.c[2]+K[12+j]),c=[0,1,2].map(i=>Mc[i]*q[0]+Mc[4+i]*q[1]+Mc[8+i]*q[2]+Mc[12+i]);E.wc=c;HC.set([...c,HRAD*.97],k*4);const m=new Float32Array(16);for(let i=0;i<3;i++){m[i*4]=x[i]/HRAD;m[i*4+1]=y[i]/HRAD;m[i*4+2]=-z[i]/HRNG}m[12]=-V.dot(c,x)/HRAD;m[13]=-V.dot(c,y)/HRAD;m[14]=(HSUN+V.dot(c,z))/HRNG;m[15]=1;HM.set(m,k*16);const d=new Float32Array(m);if(!clip)for(let i=0;i<4;i++)d[i*4+2]=m[i*4+2]*2-(i===3?1:0);
  to(hs.f[k]);gl.clear(gl.DEPTH_BUFFER_BIT);const tx=2*HRAD/SZ;const near=(E.px||.0003)<.0012;headCast(E,pose,Mc,d,R.film?near?30000:9000:5000,R.film&&near?.00015:.0006,tx*1.1);use(pXt,{uO:E.O,uVP:d,...jaw(E)});mats(pXt,0,{uK:K,uPK:K,uMc:Mc,uPMc:Mc});gl.bindVertexArray(E.extra.v0);gl.drawElements(gl.TRIANGLES,E.extra.ni,E.extra.it,0);body(d,Mc,k)});
 guests.forEach((g,j)=>{const k=heads.list.length+j;if(k>3)return;const c=V.sub(g.box(),cam),l=V.len(c);if(l>4.5)return;HC.set([...c,HRAD*.97],k*4);const m=new Float32Array(16);for(let i=0;i<3;i++){m[i*4]=x[i]/HRAD;m[i*4+1]=y[i]/HRAD;m[i*4+2]=-z[i]/HRNG}m[12]=-V.dot(c,x)/HRAD;m[13]=-V.dot(c,y)/HRAD;m[14]=(HSUN+V.dot(c,z))/HRNG;m[15]=1;HM.set(m,k*16);const d=new Float32Array(m);if(!clip)for(let i=0;i<4;i++)d[i*4+2]=m[i*4+2]*2-(i===3?1:0);to(hs.f[k]);gl.clear(gl.DEPTH_BUFFER_BIT);g.cast(d,cam,R.film&&l<1.6?2:1);body(d,Mc,k)});gl.disable(gl.POLYGON_OFFSET_FILL)}
export function noHeads(){if(!hs){const t=tex(4,4,'DEPTH_COMPONENT32F',{d:2,array:true,near:true});hs={w:4,t,f:[]}}globals.tHS=hs.t;globals.uHM=new Float32Array(64);globals.uHC=new Float32Array(16)}
export function drawLens(Vm,sunV){const Mc=rm(Vm,globals.uCam);for(const{E,pose,hide}of heads.list)if(E.lens&&!hide){use(pLn,{uO:E.O,uSunV:sunV});mats(pLn,0,{uK:pose.subarray(64,80),uMc:Mc});gl.bindVertexArray(E.lens.v0);gl.drawElements(gl.TRIANGLES,E.lens.ni,E.lens.it,0)}}
// ---- blinks and glances: fixed by the clock, so the film and its retakes match
const hsh=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
export function animFace(E,t,o={}){E.pfc.set(E.fc);E.pgz=E.gz;const J=E.name==='jensen'?1:0,P=J?3.1:3.9,n=Math.floor(t/P);let b=0;for(const k of[n-1,n]){const t0=k*P+hsh(k+J*77)*P*.7,q=t-t0;for(const s of hsh(k*3+J)>.8?[0,.34]:[0]){const u=q-s;if(u>0&&u<.30)b=Math.max(b,u<.09?u/.09:u<.12?1:Math.max(0,1-(u-.12)/.18))}}b=b*b*(3-2*b);if(o.blink!=null)b=o.blink;
 // the eyes hop from point to point, then rest
 const T=J?.92:1.15,k=Math.floor(t/T),u=Math.min(1,(t/T-k)*T/.045),g=i=>[(hsh(i*1.7+J*5)-.5)*.20,(hsh(i*2.9+J*11)-.5)*.09];const a=g(k-1),c=g(k),e=u*u*(3-2*u);const gz=o.gaze||[0,0];E.gz=[gz[0]+a[0]*(1-e)+c[0]*e,gz[1]+a[1]*(1-e)+c[1]*e];const lid=-E.gz[1]*.9+(o.squint??E.L.squint);E.fc[0]=E.fc[1]=Math.min(1,Math.max(-.12,lid)*(1-b)+b);E.fc[2]=(o.smile??E.L.smile)+(o.spread||0);E.fc[3]=o.jaw||0;E.pu=[o.purse||0,E.pu[0]]}
