// New York traffic. Cars, vans and lorry cabs are sculpted at real size by tools/cars.py; buses are run through curves here.
// Glass and the cabins behind it, lamps, plates, door gaps, liveries and dirt are worked out per pixel.
import{quality as QL}from'./quality.js';import{Geo,T,lite,built}from'./mesh.js';import{gl,prog,use,buf,rng,V,sheet,paint}from'./gl.js';import{R}from'./render.js';import{unpack}from'./city.js';
const mix=(a,b,t)=>a+(b-a)*t,cl=x=>Math.min(1,Math.max(0,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/* metres at which the close and the middle version of a car hand over; film frames look closer */
export const VLOD=[34,150,1500],vq=()=>R.film?2.6:QL.q.far*(R.lean?.7:1);
/* name ending, from and to where each version is used; the page adds a very light one for cars that are only a few pixels long */
export const CLOD=(end=1500)=>{const q=vq(),a=VLOD[0]*q,b=VLOD[1]*q,c=VLOD[1]*1.7*q;return R.film?[['',0,a],['M',a,b],['L',b,end]]:[['',0,a],['M',a,b],['L',b,c],['F',c,end]]};
const SC={};
export async function loadCars(z){const u=await unpack(z),n=new DataView(u.buffer,u.byteOffset).getUint32(4,true);for(const c of JSON.parse(new TextDecoder().decode(u.subarray(8,8+n)))){c.m=c.lods.map(([o,N,T])=>{const b=u.slice(8+n+o,8+n+o+N*20+T*6);return{N,h:new Int16Array(b.buffer,0,N*10),r:new Uint8Array(b.buffer,0,N*20),i:new Uint16Array(b.buffer,N*20,T*3)}});SC[c.name]=c}}
// a mesh with finer normals than the city's props, since smooth paint shows every step
class Shell extends Geo{
 sculpt(c,l){const m=c.m[l],b=this.p.length/3,k=1/32767;for(let i=0;i<m.N;i++){const h=i*10,g=m.r[i*20+6],y=m.h[h+1]*k*3.2;this.p.push(m.h[h]*k*3.2,y,m.h[h+2]*k*3.2+c.z0);this.n.push(m.h[h+4]*k,m.h[h+5]*k,m.h[h+6]*k,g===3?.22:g===4?.10:g===12?.30:g===0?mix(.55,1,cl((y-.18)/.5)):1);this.c.push(0,0,0,g);this.x.push(0,0,0);this.uv.push(m.h[h+7]*k,m.h[h+8]*k)}for(const q of m.i)this.i.push(q+b);return this}
 build(){built(this);let R2=0;for(let k=0;k<this.p.length;k+=3)R2=Math.max(R2,this.p[k]**2+this.p[k+1]**2+this.p[k+2]**2);this.rad=Math.sqrt(R2);const n=this.p.length/3,d=new ArrayBuffer(n*32),f=new Float32Array(d),s=new Int16Array(d),u=new Uint8Array(d),e=new Uint8Array(n*4);for(let k=0;k<n;k++){for(let j=0;j<3;j++)f[k*8+j]=this.p[k*3+j];for(let j=0;j<4;j++)s[k*16+6+j]=Math.round(Math.max(-1,Math.min(1,this.n[k*4+j]))*32767);f[k*8+5]=this.uv[k*2];f[k*8+6]=this.uv[k*2+1];for(let j=0;j<3;j++)u[k*32+28+j]=Math.round(Math.sqrt(cl(this.c[k*4+j]))*255);u[k*32+31]=this.c[k*4+3];e[k*4]=this.x[k*3]*255;e[k*4+1]=this.x[k*3+1];e[k*4+2]=this.x[k*3+2]*32}
  this.vb=buf(d);this.eb=buf(e);this.ib=buf(this.ix=n>65535?new Uint32Array(this.i):new Uint16Array(this.i),gl.ELEMENT_ARRAY_BUFFER);this.it=n>65535?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;this.ni=this.i.length;this.nv=n;return this}
 bind(){gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);const e=(i,n,t,nm,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,32,o)};e(0,3,gl.FLOAT,false,0);e(1,4,gl.SHORT,true,12);e(4,2,gl.FLOAT,false,20);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,32,28);gl.bindBuffer(gl.ARRAY_BUFFER,this.eb);gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,4,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib)}
}
// a line through points with its corners rounded off
const curve=(P,w=.07)=>{const f=z=>{if(z<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(z<=P[i][0]){const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])}return P[P.length-1][1]};return z=>{let s=0;for(let i=-3;i<=3;i++)s+=f(z+i*w/3)*(4-Math.abs(i));return s/16}};

/* class 0 saloon, 1 crossover, 2 large SUV, 3 van, 4 box truck cab, 5 city bus, 6 school bus */
const SPEC={
 bus:{c:5,L:12.2,W:2.59,H:3.10,r:.49,ra:.58,zf:3.86,zr:-3.32,n:22,m:26,bow:.015,top:[[-6.1,2.3],[-6.07,2.75],[-5.95,3.0],[-5.7,3.08],[5.45,3.10],[5.78,3.06],[5.96,2.90],[6.04,2.3],[6.1,1.1]],belt:[[-6.1,1.38],[5.9,1.38],[6.05,1.30],[6.1,.95]],sill:[[-6.1,.52],[-5.7,.36],[5.6,.34],[6.1,.40]],rail:[[-6.1,1.20],[6.1,1.20]],K2:[5.3,0,0,-5.6],K3:[9,8.5,-9,-9.5],K4:[.78,1.0],K5:[4.6,-9,9]},
 school:{c:6,L:10.6,W:2.44,H:3.05,r:.49,ra:.57,zf:3.55,zr:-2.35,n:9,m:26,bow:.03,top:[[-5.3,2.4],[-5.27,2.75],[-5.1,2.96],[-4.8,3.02],[3.0,3.05],[3.25,2.98],[3.42,2.72],[3.68,1.78],[4.0,1.66],[4.9,1.54],[5.15,1.40],[5.27,1.15],[5.3,.85]],belt:[[-5.3,1.62],[3.4,1.62],[3.9,1.54],[4.9,1.40],[5.2,1.2],[5.3,.8]],sill:[[-5.3,.60],[-5,.52],[4.7,.50],[5.3,.56]],rail:[[-5.3,1.08],[3.2,1.08],[3.9,1.00]],K2:[3.2,0,0,-5.05],K3:[3.66,3.36,-9,-9.5],K4:[1.02,1.9],K5:[2.4,-9,5.1]}};
const REG={side:0,glass:1,top:2,under:3,house:4,tyre:5,rim:6,part:7,panel:8,roll:9,sign:10,bar:11,grille:12};
function body(o,S,lod){const Zc=S.z0||0,h=S.L/2,NZ=[46,20,9][lod],cnt=[[2,9,5,5,6],[1,5,2,3,3],[1,2,1,1,1]][lod];const top=curve(S.top),belt=curve(S.belt),sill=curve(S.sill),rail=curve(S.rail,.2);
 const plan=z=>{const t=Math.min(1,Math.abs(z)/h);return Math.pow(Math.max(0,1-Math.pow(t,z>0?S.n:S.m)),1/(z>0?S.n:S.m))};
 const side=t=>t<.42?.925+.075*Math.sin(t/.42*1.5708):t<.74?1:1.004-.052*Math.pow((t-.74)/.26,1.25)-(t<.76?.004*(1-(t-.74)/.02):0);
 const sec=z=>{const pl=plan(z),w=S.W/2*pl,y0=sill(z),bl=belt(z),sg=Math.tanh(z*2),rl=Math.min(w*.965,rail(z)*Math.max(.02,Math.min(1,pl*1.05))),zB=x=>z+S.bow*sg*x*x,tp=Math.max(top(zB(rl)),bl+.004),H=tp-bl,cab=ss(.10,.42,H),xr=mix(w*.90,rl,cab),rc=Math.min(.13,H*.5),crown=(.028+.012*(1-cab))*pl;const yT=x=>Math.max(top(zB(x)),bl+.004)+crown*(1-(x/Math.max(.01,xr))**2);const P=[];const ad=(x,y,r,u,v)=>P.push([x,y,r,u,v]);
  for(let i=0;i<cnt[0];i++){const t=i/cnt[0];ad(w*mix(.66,.925,t),y0+.02*t,3,0,0)}
  for(let i=0;i<cnt[1];i++){const t=i/cnt[1];ad(w*side(t),mix(y0+.02,bl,t),0,t,bl-mix(y0+.02,bl,t))}
  const hg=Math.max(.001,tp-rc-bl);for(let i=0;i<cnt[2];i++){const t=i/cnt[2];ad(mix(w*.952,xr,t)+.018*Math.sin(t*3.1416)*cab,mix(bl,tp-rc,t),1,t*hg,(1-t)*hg)}
  const ix=Math.min(.17,xr*.5);for(let i=0;i<cnt[3];i++){const t=i/cnt[3],a=1-t,p2=[xr-ix,yT(xr-ix)];ad(a*a*xr+2*a*t*(xr-.018*cab)+t*t*p2[0],a*a*(tp-rc)+2*a*t*(tp-.004)+t*t*p2[1],2,0,0)}
  for(let i=0;i<=cnt[4];i++){const x=(xr-ix)*(1-i/cnt[4]);ad(x,yT(x),2,0,0)}
  for(const p of P)if(p[2]===2){p[3]=xr-p[0];p[4]=zB(p[0])+Zc}return P};
 const zs=[];for(let i=0;i<=NZ;i++)zs.push(h*(i===0?-1:i===NZ?1:Math.sin((i/NZ-.5)*3.14159)));const G=zs.map(sec),M=G[0].length;
 const pos=(i,k)=>{i=Math.max(0,Math.min(NZ,i));if(k>=M)return[-G[i][2*M-2-k][0],G[i][2*M-2-k][1],zs[i]];k=Math.max(0,k);return[G[i][k][0],G[i][k][1],zs[i]]};
 const nr=(i,k)=>{const a=V.sub(pos(i+1,k),pos(i-1,k)),b=V.sub(pos(i,k+1),pos(i,k-1));const n=V.cross(b,a);const l=Math.hypot(...n);return l>1e-9?n.map(v=>v/l):[0,0,Math.sign(zs[i])]};
 for(const sx of[1,-1])for(let k=0;k<M-1;k++){const rg=G[0][k][2];const row=[];o.set({mat:rg,col:[0,0,0],ro:0,tint:0,em:0});for(let i=0;i<=NZ;i++){const q=[k,k+1].map(j=>{const p=pos(i,j),n=nr(i,j),g=G[i][j],same=g[2]===rg;o.ao=rg===3?.25:rg===0?mix(.62,1,cl((p[1]-.2)/.45)):1;/* the last point of a strip belongs to the next strip, so close this one's own measure */let u=[g[3],g[4]];if(!same){if(rg===0)u=[1,0];else if(rg===1)u=[G[i][k][3]+G[i][k][4],0];else if(rg===3)u=[0,0]}return o.v([p[0]*sx,p[1],p[2]+Zc],[n[0]*sx,n[1],n[2]],u)});row.push(q)}
  for(let i=0;i<NZ;i++){const[a,b]=row[i],[d,c]=row[i+1];if(sx>0)o.tri(a,c,d),o.tri(a,b,c);else o.tri(a,d,c),o.tri(a,c,b)}}o.ao=1}
function wheel(o,x,z,r,lod,w=.225,hub=.68){const s=Math.sign(x),n=[30,14,8][lod];o.push([0,0,1,0,s,0,0,0,0,s,0,0,x-s*w,r,z,1]);const P=lod===2?[[r*hub,w],[r*.97,w],[r,w-.02]]:[[r*hub*.98,w-.004],[r*(hub+.05),w+.004],[r*.86,w+.006],[r*.955,w-.006],[r*.995,w-.03],[r,w-.055],[r,.05]];o.set({mat:5,col:[0,0,0],ro:0,tint:0,em:0,ao:1});o.lathe([0,0,0],P,n);o.set({mat:6});const c=o.v([0,w-.045,0],[0,1,0],[0,0]),R=[];for(let i=0;i<=n;i++){const a=i/n*6.28319;R.push(o.v([r*hub*Math.cos(a),w-.012,r*hub*Math.sin(a)],[0,1,0],[Math.cos(a),Math.sin(a)]))}for(let i=0;i<n;i++)o.tri(c,R[i+1],R[i]);o.pop()}
// close up: a tyre with a real shoulder, a dished rim, spokes, and the brake behind them
const RIM={sedan:[5,.66,1],suv:[5,.62,1],limo:[6,.70,0],van:[0,.60,0],cab:[0,.60,0]};
function wheel3(o,x,z,r,[N,hub,twin]){const s=Math.sign(x),rr=r*hub,n=36;o.push([0,0,1,0,s,0,0,0,0,s,0,0,x-s*.112,r,z,1]);
 o.set({mat:REG.tyre,col:[0,0,0],ro:0,tint:1,em:0,ao:1});o.lathe([0,0,0],[[r-.03,-.108],[r-.008,-.094],[r,-.072],[r,.072],[r-.007,.092],[r-.026,.107],[(rr+r)/2,.1135],[rr+.026,.110],[rr+.008,.101],[rr-.002,.090]],n);
 const rim=(p,nn)=>o.v(p,nn,[p[0]/rr,p[2]/rr]);const ring=(P,k=n)=>{const b=o.p.length/3,M=P.length;for(let j=0;j<=k;j++){const a=j/k*6.283185,c=Math.cos(a),q=Math.sin(a);for(let i=0;i<M;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(M-1,i+1)],dr=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dr,dy)||1;rim([P[i][0]*c,P[i][1],P[i][0]*q],[dy/l*c,-dr/l,dy/l*q])}}for(let j=0;j<k;j++)for(let i=0;i<M-1;i++){const a=b+j*M+i,d=a+M;o.tri(a,a+1,d+1);o.tri(a,d+1,d)}};
 o.set({mat:REG.rim,tint:1});ring([[rr-.001,.090],[rr-.003,.097],[rr-.011,.097],[rr-.016,.088],[rr-.021,.058],[rr-.030,.030],[rr-.032,-.06]]);
 if(N){const y=[.036,.050,.082],R0=[.045,rr*.55,rr-.013];const arm=(a0,a1,w)=>{const u=k=>[Math.cos(mix(a0,a1,k)),Math.sin(mix(a0,a1,k))];const F=[0,.5,1].map((k,i)=>{const c=u(k),t=[-c[1],c[0]],q=(d,h)=>[c[0]*R0[i]+t[0]*d,h,c[1]*R0[i]+t[1]*d];const e=w[i];return[q(-e,y[i]-.034),q(-e,y[i]-.006),q(-e*.72,y[i]),q(e*.72,y[i]),q(e,y[i]-.006),q(e,y[i]-.034)]});const nf=(i,j)=>V.norm(V.cross(V.sub(F[i+1][j+1],F[i][j]),V.sub(F[i][j+1],F[i+1][j])));for(let i=0;i<2;i++)for(let j=0;j<5;j++){const m2=V.mul(nf(i,j),nf(i,2)[1]<0?-1:1),v=[F[i][j],F[i][j+1],F[i+1][j+1],F[i+1][j]].map(p=>rim(p,m2));o.tri(v[0],v[1],v[2]);o.tri(v[0],v[2],v[3])}};
  for(let i=0;i<N;i++){const a=i/N*6.283185;if(twin){arm(a-.10,a-.20,[.013,.011,.012]);arm(a+.10,a+.20,[.013,.011,.012])}else arm(a,a,[.030,.024,.034])}ring([[.078,.026],[.074,.042],[.036,.047],[.031,.054],[0,.055]],18)}
 else ring([[rr-.034,.030],[rr-.050,.052],[rr*.62,.058],[rr*.46,.026],[rr*.34,.022],[rr*.32,.060],[rr*.20,.074],[0,.076]],28);
 o.set({mat:REG.house,tint:0,ao:.2});o.lathe([0,0,0],[[rr-.031,-.03],[0,-.03]],16);o.set({mat:7,tint:8,ao:.7});o.lathe([0,0,0],[[rr*.74,-.012],[rr*.74,.010],[rr*.42,.010],[rr*.40,.028],[0,.028]],24);o.set({tint:1});o.box([rr*.55,0,-rr*.18],[rr*.34,.055,rr*.62]);o.ao=1;o.pop()}
function house(o,x,z,r,ra,lod,d=.30){const s=Math.sign(x),n=lod?9:18;o.set({mat:4,col:[0,0,0],ro:0,tint:0,em:0,ao:.25});const p=(i,q)=>{const a=(-.12+1.24*i/n)*3.14159;return[x-s*q,Math.max(.1,r+ra*Math.sin(a)),z+ra*Math.cos(a)]};for(let i=0;i<n;i++)o.quad(p(i,0),p(i+1,0),p(i+1,d),p(i,d));o.quad([x-s*d,.12,z-ra],[x-s*d,.12,z+ra],[x-s*d,r+ra,z+ra],[x-s*d,r+ra,z-ra]);o.ao=1}
function soft(o,c,s,k=4,n=7,uv){const f=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),2/e);const b=o.p.length/3,N=n*2;for(let i=0;i<=n;i++){const a=(i/n-.5)*3.14159;for(let j=0;j<=N;j++){const t=j/N*6.28319,q=[f(Math.cos(a),k)*f(Math.cos(t),k),f(Math.sin(a),k),f(Math.cos(a),k)*f(Math.sin(t),k)];const e=q.map(v=>Math.sign(v)*Math.pow(Math.abs(v),k-1)/1);o.v([c[0]+q[0]*s[0]/2,c[1]+q[1]*s[1]/2,c[2]+q[2]*s[2]/2],V.norm([e[0]/s[0]+1e-9,e[1]/s[1]+1e-9,e[2]/s[2]]),uv?uv(q):[0,0])}}for(let i=0;i<n;i++)for(let j=0;j<N;j++){const a=b+i*(N+1)+j,d=a+N+1;o.tri(a,d,d+1);o.tri(a,d+1,a+1)}}
const PART={paint:0,black:1,chrome:2,mirror:3,grey:4,white:5,red:6,plate:7,disc:8};const part=(o,p,col=[0,0,0])=>o.set({mat:7,tint:p,col,ro:0,em:0,ao:1});
function kit(o,S,lod){for(const x of[1,-1])for(const z of[S.zf,S.zr]){const X=x*(S.W/2-.018);if(lod<2)house(o,X,z,S.r,S.ra,lod,.42);wheel(o,X,z,S.r,lod)}}
// a door mirror: narrow where it meets the car, a rounded shell outside, flat towards the driver
function mirror(o,s,x,y,z,l){const N=l?8:14,M=l?4:8,b=o.p.length/3,R=[];for(let i=0;i<=M;i++){const t=i/M,e=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(t-.62)/.38),2.4))),h=mix(.040,.068,Math.min(1,t*1.5))*Math.max(.12,e),d=mix(.050,.088,Math.min(1,t*1.3))*Math.max(.2,e);for(let j=0;j<=N;j++){const a=j/N*6.28319,c=Math.cos(a),q=Math.sin(a),w=c>0?c*d:c*.030;R.push([s*(x+.205*t),y+h*Math.sign(q)*Math.pow(Math.abs(q),.75)+.006*t,z+w])}}
 const at=(i,j)=>R[Math.max(0,Math.min(M,i))*(N+1)+(j+N)%N];for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){const n=V.cross(V.sub(at(i,j+1),at(i,j-1)),V.sub(at(i+1,j),at(i-1,j))),p=R[i*(N+1)+j],k=n[1]*(p[1]-y)+n[2]*(p[2]-z)<0?-1:1,L=Math.hypot(...n);o.v(p,L>1e-9&&i<M?V.mul(n,k/L):[s,0,0])}for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=b+i*(N+1)+j,d=a+N+1;o.tri(a,d,d+1);o.tri(a,d+1,a+1)}}
// everything bolted to a sculpted body
function fit(o,c,l){const W=c.W/2,n=l?4:8,two=[1,-1],zN=c.L/2+c.z0;
 for(const z of[c.zf,c.zr])if(z>-8)for(const s of two)l?wheel(o,s*(W-.018),z+c.z0,c.r,l):wheel3(o,s*(W-.016),z+c.z0,c.r,RIM[c.name]);
 if(l>1)return;const big=c.cls>2,y=c.belt+(big?.10:.062),z=c.K3[0]-(big?.40:.27);
 for(const s of two){const mx=s*(W+.13);part(o,PART.black);if(big)o.bar([s*(W-.10),y-.045,z+.01],[mx,y-.03,z+.01],.020,6);else o.bar([s*(c.handles[0][0]-.05),y-.075,z+.03],[s*(c.handles[0][0]+.07),y-.040,z+.03],.022,6);part(o,big?PART.black:PART.paint);big?soft(o,[mx,y+.10,z+.03],[.22,.40,.15],4,n):mirror(o,s,c.handles[0][0]+.012,y+.012,z+.03,l);part(o,PART.mirror);if(big){const h=.165,w=.088,Y=y+.10,Z=z-.047;o.quad([mx-w,Y-h,Z],[mx+w,Y-h,Z],[mx+w,Y+h,Z],[mx-w,Y+h,Z])}else{const x0=c.handles[0][0]+.045,Y=y+.012,Z=z-.026;o.quad([s*x0,Y-.036,Z],[s*(x0+.145),Y-.050,Z-.004],[s*(x0+.150),Y+.046,Z-.004],[s*x0,Y+.040,Z])}
  if(!big)for(const[hx,hy,hz]of c.handles){part(o,PART.paint);soft(o,[s*(hx+.010),hy,hz],[.034,.027,.20],3.2,l?3:6)}else for(const[hx,hy,hz]of c.handles.slice(0,c.cls===3?2:1)){part(o,PART.black);soft(o,[s*(hx+.010),hy,hz],[.036,.034,.19],3.2,l?3:6)}}
 const plate=(y,z,d)=>{part(o,PART.black);o.box([0,y,z+d*.004],[.325,.166,.016]);part(o,PART.plate);const q=z+d*.0125,a=.1525*d;o.quad([-a,y-.076,q],[a,y-.076,q],[a,y+.076,q],[-a,y+.076,q])};plate(c.pf[0],c.pf[1]+c.z0,1);if(c.cls<4)plate(c.pr[0],c.pr[1]+c.z0,-1);
 if(l)return;
 part(o,PART.chrome);if(c.cls<3){soft(o,[0,c.badge[0],c.badge[1]-(c.cls?.034:.012)],[c.cls===2?.24:.13,.082,.024],2.4,7);part(o,PART.black);soft(o,[0,c.fin+.018,c.K3[2]+.16],[.036,.062,.17],2.3,6)}
 if(c.rails.length)for(const s of two){part(o,c.cls===1?PART.black:PART.grey);let p=null;c.rails.forEach(([x,y,z],i)=>{const q=[s*x,y+(i===0||i===8?.004:.046),z];if(p)o.bar(p,q,.015,8);p=q})}
 if(c.cls===4){part(o,PART.black);for(const s of two){o.bar([s*1.0,2.02,3.10],[s*1.16,2.0,3.22],.012,6);o.bar([s*1.0,1.50,3.22],[s*1.16,1.52,3.22],.012,6)}}
}
function sign(o,y,lod){part(o,PART.black);if(!lod)for(const x of[-.34,.34])o.bar([x,y+.01,-.06],[x,y+.07,-.06],.016);o.set({mat:REG.sign,tint:0});soft(o,[0,y+.150,-.06],[.86,.19,.25],5,lod?4:8,q=>[q[0]*.5+.5,q[1]*.5+.5])}
function lightbar(o,y,lod){o.set({mat:REG.bar,tint:0});soft(o,[0,y+.105,-.06],[1.12,.105,.29],5,lod?4:8,q=>[q[0]*.5+.5,q[1]*.5+.5]);part(o,PART.black);o.box([0,y+.045,-.06],[.7,.03,.2])}
/* the lorry's rear wheels and box */
const BX={za:-3.72,zb:1.63,w:1.23,y0:1.02,y1:3.42,zr:-2.02,r:.400};
function truckBox(o,lod){const{za,zb,w,y0,y1,zr,r}=BX,P=(m,a,b,c,d,uv)=>{o.set({mat:m,tint:0,col:[0,0,0],ro:0,em:0});o.quad(a,b,c,d,uv)};
 for(const s of[1,-1]){lod?wheel(o,s*1.10,zr,r,lod,.5):(wheel3(o,s*1.10,zr,r,RIM.cab),wheel3(o,s*.84,zr,r,RIM.cab))}
 P(8,[w,y0,zb],[w,y0,za],[w,y1,za],[w,y1,zb]);P(8,[-w,y0,za],[-w,y0,zb],[-w,y1,zb],[-w,y1,za]);P(9,[w,y0,za],[-w,y0,za],[-w,y1,za],[w,y1,za],[[0,0],[2.46,0],[2.46,2.54],[0,2.54]]);
 part(o,PART.white);o.quad([-w,y0,zb],[w,y0,zb],[w,y1,zb],[-w,y1,zb]);o.quad([-w,y1,zb],[w,y1,zb],[w,y1,za],[-w,y1,za]);if(lod>1)return;const zm=(za+zb)/2,zl=zb-za;part(o,PART.grey);for(const s of[1,-1]){o.box([s*w,y1-.04,zm],[.05,.10,zl+.05]);o.box([s*w,y0+.05,zm],[.05,.13,zl+.05]);for(const z of[za,zb])o.box([s*(w-.01),(y0+y1)/2,z],[.07,y1-y0,.08])}o.box([0,y1-.03,zb],[2*w,.10,.06]);
 part(o,PART.black);for(const s of[1,-1])o.box([s*.42,.80,zm+.5],[.09,.24,zl+1.2]);for(let i=0;i<8;i++)o.box([0,.95,mix(za+.2,zb-.2,i/7)],[2*w-.1,.09,.08]);o.box([0,.50,za+.06],[2.25,.13,.09]);for(const s of[1,-1]){o.box([s*.85,.74,za+.08],[.09,.42,.09]);o.box([s*.97,.42,zr-.62],[.52,.60,.015]);soft(o,[s*.98,.66,.55],[.40,.42,1.05],6,lod?4:6);o.box([s*w,1.24,za-.03],[.06,.10,.08])}
 o.set({mat:7,tint:6});for(const s of[1,-1]){o.box([s*.92,.66,za-.01],[.30,.10,.03]);o.box([s*(w-.09),y1-.05,za-.035],[.08,.05,.03])}for(const x of[-.2,0,.2])o.box([x,y1-.05,za-.035],[.08,.05,.03]);
 part(o,PART.plate);o.quad([.62,.60,za-.022],[.32,.60,za-.022],[.32,.75,za-.022],[.62,.75,za-.022])}
export const CARS={};
/* the two biggest round lenses that fit into a headlamp */
function lenses(V){const P=V.map(q=>[Math.max(q[0],0),q[1]]);const D=(x,y)=>{let d=1e9,s=1;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j],ex=b[0]-a[0],ey=b[1]-a[1],wx=x-a[0],wy=y-a[1],t=cl((wx*ex+wy*ey)/Math.max(1e-9,ex*ex+ey*ey));d=Math.min(d,Math.hypot(wx-ex*t,wy-ey*t));const c1=y>=a[1],c2=y<b[1],c3=ex*wy>ey*wx;if(c1&&c2&&c3||!c1&&!c2&&!c3)s=-s}return-d*s};const o=[];for(let k=0;k<2;k++){let b=[0,0,0];for(let x=.3;x<1.3;x+=.01)for(let y=.55;y<1.25;y+=.005){let d=D(x,y)*.80;if(o[0]&&Math.hypot(x-o[0][0],y-o[0][1])<o[0][2]*2.15)continue;if(d>b[2])b=[x,y,d]}o.push(b)}return o}
export function buildCars(G){
 /* the light set for phones has no closest version */const light=SC.sedan.lods[0][0]===SC.sedan.lods[1][0],near=n=>{if(light)G[n]=G[n+'M']};
 const mk=(name,c,ex)=>{for(let l=light?1:0;l<3;l++){const o=new Shell();o.sculpt(c,l);fit(o,c,l);ex&&ex(o,l);const g=o.build(),z=c.z0,zr=c.cls===4?BX.zr:c.zr+z;g.car=new Float32Array([c.L/2+z,c.W/2,c.r,c.ra,c.zf+z,zr,c.sill,c.belt,...c.K2,...c.K3,[.655,.80,.93,.80,.76][c.cls],[.735,.80,.86,.60,0][c.cls],c.cls,c.bow,c.H,...c.K5]);
   const pad=(V,n)=>{const q=V.map(v=>[v[0]||-.05,v[1]]);while(q.length<n)q.push(q[q.length-1]);return q.flat()};g.pg=new Float32Array([...pad(c.lamp,8),...pad(c.tail,8),...c.front.flatMap(f=>pad(f,6))]);const L=c.lens||(c.lens=lenses(c.lamp));g.lc=[...L[0].slice(0,2),...L[1].slice(0,2)];g.lr=[L[0][2],L[1][2]];g.blob=c.cls===4?[1.18,3.62,-.05]:[c.W/2,c.L/2,0];G[name+['','M','L'][l]]=g}near(name)};
 mk('sedan',SC.sedan);mk('suv',SC.suv);mk('limo',SC.limo);mk('taxi',SC.sedan,(o,l)=>sign(o,SC.sedan.roof,l));mk('taxi2',SC.suv,(o,l)=>sign(o,SC.suv.roof,l));mk('police',SC.suv,(o,l)=>lightbar(o,SC.suv.roof,l));mk('van',SC.van);mk('truck',SC.cab,(o,l)=>truckBox(o,l));
 const old=(name,S,ex)=>{(light?[1,2]:[0,1,2]).forEach(l=>{const o=new Shell();body(o,S,l);kit(o,S,l);ex(o,S,l);const g=o.build();g.car=new Float32Array([S.L/2,S.W/2,S.r,S.ra,S.zf,S.zr,S.sill[2]?.[1]??.5,S.belt.find(q=>q[0]>=0)?.[1]??1.2,...S.K2,...S.K3,...S.K4,S.c,S.bow,S.H,...S.K5]);g.pg=new Float32Array(68);g.lc=[0,0,0,0];g.lr=[0,0];g.blob=[S.W/2,S.L/2,0];G[name+['','M','L'][l]]=g});near(name)};
 old('bus',SPEC.bus,(o,S,l)=>{if(l>1)return;part(o,PART.white);soft(o,[0,3.18,-3.6],[1.9,.30,3.2],6,l?4:6);soft(o,[0,3.17,1.6],[1.7,.26,2.4],6,l?4:6);part(o,PART.black);for(const s of[1,-1]){let p=[s*1.24,2.62,5.98];for(const q of[[s*1.42,2.66,6.16],[s*1.46,2.40,6.24]]){o.bar(p,q,.02,6);p=q}soft(o,[s*1.46,2.24,6.24],[.22,.40,.10],4,l?4:6)}o.box([0,.46,6.13],[2.3,.16,.08])});
 old('school',SPEC.school,(o,S,l)=>{if(l>1)return;part(o,PART.black);o.box([0,.62,5.32],[2.3,.26,.10]);o.box([0,.66,-5.32],[2.3,.26,.10]);for(const s of[1,-1]){o.bar([s*1.2,2.2,3.5],[s*1.5,2.3,3.75],.018,6);soft(o,[s*1.52,2.06,3.75],[.20,.42,.10],4,l?4:6)}});
 const far=k=>{const a=G[k+'L'],f=lite(a,.40,.27,.56);for(const n of['car','pg','lc','lr','blob'])f[n]=a[n];G[k+'F']=f};for(const k of['sedan','suv','limo','taxi','taxi2','police','van','truck','bus','school'])far(k);
 Object.assign(CARS,{sedan:0,suv:0,limo:0,taxi:1,taxi2:1,police:2,van:3,truck:4,bus:5,school:6});decals()}
// lettering: taxi doors, roof numbers, destination signs, truck sides, plates
function decals(){const[c,g]=sheet(2048,2048,.5,{willReadFrequently:true}),r=rng(31);const W=512,H=256;const tile=(i,f)=>{g.save();g.translate((i%4)*W,Math.floor(i/4)*H);g.beginPath();g.rect(0,0,W,H);g.clip();f();g.restore()};const F=(s,w=800,n='Helvetica Neue,Arial')=>g.font=`${w} ${s}px ${n}`;g.textAlign='center';g.textBaseline='middle';
 tile(0,()=>{g.fillStyle='rgba(0,0,0,1)';F(150,900);g.fillText('NYC',138,132);g.beginPath();g.arc(322,132,70,0,7);g.fill();g.globalCompositeOperation='destination-out';F(110,900);g.fillText('T',322,138);g.globalCompositeOperation='source-over';F(96,900);g.fillText('AXI',446,136)});
 for(let k=0;k<3;k++)tile(1+k,()=>{g.fillStyle='#fff8dc';g.fillRect(0,0,W,H);g.fillStyle='#111';F(170,900);g.fillText(['5K47','8N12','2W86'][k],W/2,H/2+8)});
 const led=(i,a,b)=>tile(i,()=>{g.fillStyle='#040404';g.fillRect(0,0,W,H);g.fillStyle='#ff9a1e';F(120,800);g.fillText(a,W/2,82);F(72,700);g.fillText(b,W/2,190);g.fillStyle='rgba(0,0,0,.55)';for(let y=0;y<H;y+=6)g.fillRect(0,y,W,2);for(let x=0;x<W;x+=6)g.fillRect(x,0,2,H)});led(4,'M5','FIFTH AV / 6 AV');led(5,'M20','LINCOLN CTR');led(6,'M42','42 ST CROSSTOWN');led(7,'M103','EAST HARLEM');
 tile(8,()=>{g.fillStyle='#0c2f86';F(150,900);g.fillText('NYPD',W/2,130)});
 tile(9,()=>{g.fillStyle='#0b0b0b';F(92,900);g.fillText('SCHOOL BUS',W/2,130,W-20)});
 tile(10,()=>{g.fillStyle='#fff';F(250,900);g.fillText('BUS',W/2,H/2+10,W-30)});tile(11,()=>{g.fillStyle='#fff';F(250,900);g.fillText('ONLY',W/2,H/2+10,W-30)});
 for(let k=0;k<4;k++)tile(12+k,()=>{g.fillStyle=k<3?'#eef0ee':'#f0b72c';g.fillRect(0,0,W,H);g.fillStyle='#14306b';g.fillRect(0,0,W,k<3?34:44);g.fillRect(0,H-(k<3?22:34),W,40);F(30,800);g.fillStyle=k<3?'#e8c22a':'#fff';g.fillText('NEW YORK',W/2,19);g.fillStyle='#14306b';F(132,800,'Helvetica Neue Condensed,Arial Narrow,Arial');g.fillText(['HKR 4827','LFA 9103','JWT 6652','T684213C'][k],W/2,H/2+10,W-40)});
 // truck sides, two tiles wide each
 const side=(j,bg,f)=>{g.save();g.translate((j%2)*1024,1024+Math.floor(j/2)*512);g.beginPath();g.rect(0,0,1024,512);g.clip();g.fillStyle=bg;g.fillRect(0,0,1024,512);f();g.fillStyle='rgba(60,50,40,.10)';for(let i=0;i<90;i++)g.fillRect(r()*1024,r()*200,1+r()*3,60+r()*420);g.restore()};
 side(0,'#e9e8e3',()=>{g.fillStyle='#16427a';F(118,900);g.fillText('HUDSON',360,170);F(60,700);g.fillText('MOVING & STORAGE',380,268,640);g.fillStyle='#d2691e';g.fillRect(60,330,900,16);g.fillStyle='#333';F(44,600);g.fillText('FAMILY OWNED SINCE 1958',380,410)});
 side(1,'#1d5a34',()=>{g.fillStyle='#f2ead2';F(128,800,'Georgia');g.fillText('Orchard St.',512,180);F(72,600,'Georgia');g.fillText('Fresh Produce',512,300);g.beginPath();for(let i=0;i<9;i++){g.moveTo(180+i*84,420);g.arc(160+i*84,420,24,0,7)}g.fillStyle='#d9512c';g.fill()});
 side(2,'#efece6',()=>{g.fillStyle='#b3262a';g.beginPath();g.moveTo(0,512);g.quadraticCurveTo(420,250,1024,300);g.lineTo(1024,512);g.fill();F(130,900);g.fillText('BAXTER',330,150);g.fillStyle='#222';F(60,700);g.fillText('BAKERY SUPPLY CO.',340,245,620)});
 side(3,'#dcdad3',()=>{const C=['#d92b7a','#2aa7d9','#f2c21a','#1c1c1c','#5bbf4a','#8a49c9'];for(let k=0;k<5;k++){g.save();g.translate(130+k*190+r()*30,250+r()*120-60);g.rotate((r()-.5)*.3);const t=['KEZ','RUST','NOVA','OX3','DUSK'][k];F(150+r()*60,900,'Marker Felt,Impact');g.lineWidth=26;g.strokeStyle='#111';g.strokeText(t,0,0);g.fillStyle=C[(k*5+1)%6];g.fillText(t,0,0);g.restore()}});
 R.dec=paint(c,'SRGB8_ALPHA8',{src:g.getImageData(0,0,c.width,c.height),mips:true,aniso:4});for(const k in SC)delete SC[k]}
const VS=`
#include common
#include instvs
uniform vec2 uLod;uniform vec4 uK[6];out vec3 vP,vN,vO;out vec2 vU;out float vAO;flat out vec4 vC,vX,vI;flat out vec3 vE;flat out vec2 vR;
void main(){float ld=distance(a5.xyz,uCam);if(ld<uLod.x||ld>=uLod.y){gl_Position=vec4(0,0,2,-1);return;}vec3 p=a0,n=a1.xyz;vU=a4;
 if(i2.w==6u){vec2 o=vec2(uK[0].z,a0.z>0.?uK[1].x:uK[1].y),q=p.yz-o;float c=cos(a6.x),s=sin(a6.x);p.yz=o+vec2(c*q.x-s*q.y,s*q.x+c*q.y);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);}
 float c=cos(a5.w),s=sin(a5.w);vR=vec2(c,s);vP=a5.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vO=p;vec3 e=uCam-a5.xyz;vE=vec3(c*e.x-s*e.z,e.y,s*e.x+c*e.z);vAO=a1.w;vC=a2;vX=a3;vI=a6;gl_Position=uVP*vec4(vP-uCam,1.);}`;
const pCar=prog('car',VS,`
#include gbuf
#include sky
in vec3 vP,vN,vO;in vec2 vU;in float vAO;flat in vec4 vC,vX,vI;flat in vec3 vE;flat in vec2 vR;uniform vec4 uK[6],uLc;uniform vec2 uPg[34],uLr;uniform int uKind;uniform float uPix;uniform sampler2D tDec;
vec3 toO(vec3 v){return vec3(vR.x*v.x-vR.y*v.z,v.y,vR.y*v.x+vR.x*v.z);}vec3 toW(vec3 v){return vec3(vR.x*v.x+vR.y*v.z,v.y,-vR.y*v.x+vR.x*v.z);}
float rb(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float ln(float d,float w,float px){return(1.-smoothstep(w*.5,w*.5+px*.7+.0006,abs(d)))*min(1.,w*1.4/(px+1e-4));}
/* distance to one of the outlines the sculptor used: 0 headlamp, 8 tail lamp, 16 22 28 openings in the nose */
float pg(vec2 p,int a,int m){float d=1e9,s=1.;vec2 q=uPg[a+m-1];for(int i=a;i<a+m;i++){vec2 v=uPg[i],e=q-v,w=p-v,b=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v.y,p.y<q.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;q=v;}return s*sqrt(d);}
vec4 dec(float i,vec2 u){vec2 g=vec2(mod(i,4.),floor(i*.25));u=clamp(u,.004,.996);return TX(tDec,(g+vec2(u.x,1.-u.y))*vec2(.25,.125));}
vec3 paintC(float s){float r=h11(s*7.7+.3);return r<.28?vec3(.0075):r<.46?vec3(.62,.62,.60):r<.60?vec3(.165,.17,.175):r<.72?vec3(.05,.053,.058):r<.80?vec3(.36,.365,.37):r<.875?vec3(.014,.034,.11):r<.925?vec3(.20,.012,.009):r<.95?vec3(.022,.060,.042):r<.975?vec3(.24,.205,.16):vec3(.060,.095,.135);}
// what is behind the glass, as light: seats, people, the street beyond the far windows
vec3 outdoors(vec3 d){vec3 w=toW(d);float v=.45+1.0*vn(vec2(atan(w.z,w.x)*9.,w.y*7.+3.));vec3 up=irr(vec3(0,1,0)),b=(irr(-w)*.7+uSunE*.10)*vec3(.24,.225,.205)/PI*v,r=(up*.8+uSunE*.16)*vec3(.11,.11,.108)/PI;return mix(mix(b,r,smoothstep(.05,-.12,w.y)),up*.30,smoothstep(.20,.42,w.y))*.80;}
vec3 cabin(vec3 o,vec3 d,float sd,float occ,float H){float W=uK[0].y-.13,bl=uK[1].w,far=1e3,rise=uK[4].z>2.5&&uK[4].z<3.5?.72:H-1.445;vec3 c=vec3(.012),Li=(irr(vec3(0,1,0))*.46+uSunE*.035)/PI;bool out_=false;
 float tx=((d.x>0.?W:-W)-o.x)/(abs(d.x)<1e-4?1e-4:d.x);vec3 q=o+d*tx;far=tx;out_=uK[4].z<2.5&&q.y>bl+.03&&q.y<H-.13&&q.z>uK[2].w+.05&&q.z<uK[3].x-.1-(q.y-bl)*1.35&&abs(q.z-uK[2].y)>.05&&abs(q.z-uK[2].z)>.03;c=vec3(q.y<bl?.018:.05);if(q.y<bl&&abs(q.y-bl+.20)<.025&&abs(q.z-uK[2].y-.5)<.3)c=vec3(.04);
 float tz=((d.z>0.?uK[3].y+.18:uK[3].z+.05)-o.z)/(abs(d.z)<1e-4?1e-4:d.z);if(tz>0.&&tz<far){vec3 z=o+d*tz;far=tz;out_=z.y>bl+.06&&z.y<H-.1&&uK[4].z<2.5;c=vec3(.014);}
 float ty=(H-.07-o.y)/max(d.y,1e-4);if(d.y>0.&&ty<far){far=ty;out_=false;c=vec3(.16,.152,.138);}ty=(.48+rise*.6-o.y)/min(d.y,-1e-4);if(d.y<0.&&ty<far){far=ty;out_=false;c=vec3(.010);}
 float st=h11(sd*5.3);vec3 sc=st<.62?vec3(.014):st<.82?vec3(.14,.12,.095):vec3(.055);
 for(int i=0;i<2;i++){float zs=i==0?uK[5].y:uK[5].z;float t=(zs-o.z)/(abs(d.z)<1e-4?1e-4:d.z);if(t<=0.||t>=far)continue;vec3 p=o+d*t;p.y-=rise*.85;float x=abs(abs(p.x)-.37);float a=rb(vec2(x,p.y-.76),vec2(.235,.34),.12),b=rb(vec2(x,p.y-1.185),vec2(.125,.075),.05);if(min(a,b)<0.){far=t;out_=false;c=sc*(d.z<0.?1.25:.75)*(.7+.5*smoothstep(.0,-.05,min(a,b)));}}
 // dashboard and steering wheel
 ty=(bl+.015-o.y)/min(d.y,-1e-4);if(d.y<0.&&ty<far&&ty>0.){vec3 p=o+d*ty;if(p.z>uK[5].y+.80){far=ty;out_=false;c=vec3(.014);}}
 {vec3 wc=vec3(.37,bl+.02,uK[5].y+.62),wn=normalize(vec3(0,.42,-.9));float t=dot(wc-o,wn)/dot(d,wn);if(t>0.&&t<far){float R=length(o+d*t-wc);if(abs(R-.185)<.013||R<.055){far=t;out_=false;c=vec3(.012);}}}
 if(occ>.5)for(int i=0;i<2;i++){if(i==1&&h11(sd*9.1)<.62)break;float s1=h11(sd*3.7+float(i)*5.1),s2=h11(sd*11.+float(i)*3.3);vec3 hc=vec3((i==0?.37:-.37)+.03*(s1-.5),1.150+rise*.85+.03*s2,uK[5].y+.16);float bt=1e3;vec3 bn=vec3(0);int hit=0;
  vec3 K[5]=vec3[5](vec3(0,0,.01),vec3(0,.030,-.012),vec3(0,-.13,-.012),vec3(0,-.36,-.03),vec3(0,-.255,-.03)),Rr[5]=vec3[5](vec3(.074,.112,.092),vec3(.082,.100,.096),vec3(.052,.09,.055),vec3(.185,.24,.12),vec3(.215,.095,.10));
  for(int k=0;k<5;k++){vec3 l=(o-hc-K[k])/Rr[k],dd=d/Rr[k];float a=dot(dd,dd),b=dot(l,dd),q2=b*b-a*(dot(l,l)-1.);if(q2>0.){float t=(-b-sqrt(q2))/a;if(t>0.&&t<bt&&t<far){vec3 N=l+dd*t;if(k==1&&(N.z>.18&&N.y<.62))continue;bt=t;bn=normalize(N/Rr[k]);hit=k+1;}}}
  if(hit>0){far=bt;out_=false;float li=.14+.30*max(0.,bn.z)+.14*max(0.,bn.y)+.10*abs(bn.x);vec3 sk=mix(vec3(.085,.045,.028),vec3(.40,.25,.18),s1),ha=s2<.55?vec3(.010,.008,.007):s2<.8?vec3(.045,.024,.013):vec3(.16,.145,.13);float cq=h11(sd*17.+float(i));vec3 cl=cq<.45?vec3(.014,.016,.022):cq<.7?vec3(.05,.06,.085):cq<.85?vec3(.22,.21,.20):vec3(.10,.03,.025);vec3 q3=o+d*bt-hc;c=(hit==1||hit==3?sk*(1.-.55*smoothstep(.012,.0,abs(q3.y-.022))*step(.02,abs(q3.x))*step(.05,q3.z)):hit==2?ha:cl)*li;}}
 return out_?outdoors(d):c*Li;}
void main(){int rg=int(vC.a+.5),cls=int(uK[4].z+.5),kd=uKind;vec3 o=vO,n=normalize(vN),nO=toO(n);float ax=abs(o.x),sd=vI.w,dist=length(vP-uCam),px=dist*uPix,ao=vAO,W=uK[0].y,zN=uK[0].x,H=uK[5].x,on=step(.5,vI.y),br=step(1.5,vI.y);
 vec3 c,e=vec3(0);float ro=.30,m=M_PAINT,line=0.;vec3 pc=paintC(sd);if(cls==2&&h11(sd*2.3)<.70)pc=vec3(.0065);if(kd==1)pc=vec3(.80,.36,.006);else if(kd==2)pc=vec3(.62,.63,.63);else if(kd==3){float q=h11(sd*4.1);pc=q<.70?vec3(.62,.62,.605):q<.82?vec3(.10,.105,.11):q<.92?vec3(.015,.05,.13):vec3(.16,.015,.012);}else if(kd==4)pc=h11(sd*4.9)<.7?vec3(.62,.62,.605):vec3(.30,.05,.02);else if(kd==6)pc=vec3(.72,.33,.008);
 float zF=uK[1].x,zR=uK[1].y,rW=uK[0].z,rA=uK[0].w,bl=uK[1].w,y=o.y,z=o.z;c=pc;
 float dirt=smoothstep(.62,.22,y)*(.15+.55*fbm(vec2(z*1.7+sd*9.,y*4.)))*(kd>2?1.:.6);
 if(cls>=5&&rg<=3){bool gls=false;float tint=1.,dw=min(length(vec2(z-zF,y-rW)),length(vec2(z-zR,y-rW)))-rA;if(dw<0.&&ax>W*.40&&rg!=2)discard;
  if(cls==5||cls==6){// buses
   float fr=smoothstep(.45,.6,nO.z),bk=smoothstep(.45,.6,-nO.z);vec3 white=vec3(.58,.585,.58),blue=vec3(.022,.060,.20);
   if(cls==5){c=y<1.32?blue:white;c=mix(c,vec3(.10,.30,.56),step(abs(y-1.18-.12*sin(z*.55)),.09)*step(y,1.34));if(abs(y-1.335)<.022)c=vec3(.62,.44,.03);float f=fract((z+5.6)/1.62)*1.62;
    if(fr<.5&&bk<.5&&rg!=2&&y>1.42&&y<2.62&&z>-5.5&&z<5.35){float g=min(min(f,1.62-f)-.045,min(y-1.46,2.58-y));if(g>0.){gls=true;if(y>2.18&&y<2.21)gls=false,c=vec3(.02);}else c=vec3(.012);}else if(rg!=2&&y>2.62&&y<2.9)c=vec3(.50,.505,.50);
    if(o.x<0.&&(abs(z-5.0)<.62||abs(z-.9)<.62)&&y>.42&&y<2.62&&fr<.5&&rg!=2){float q=abs(z-(z>3.?5.0:.9));gls=q>.03&&q<.55&&y>.62&&y<2.5;if(!gls)c=vec3(.02);}
    if(fr>.5&&rg!=3){c=y<1.18?blue:vec3(.012);float g=min(min(y-1.24,2.55-y),1.13-ax);if(g>0.){gls=ax>.012;}if(y>2.62&&y<2.94&&ax<.92){vec4 t=dec(4.+floor(h11(sd*6.)*3.99),vec2(o.x*(1.)/1.84+.5,(y-2.62)/.32));c=vec3(.004);e=t.rgb*mix(1.6,3.2,uNight);m=M_GLASS;ro=.06;}
     float hl=rb(vec2(ax-.98,y-.78),vec2(.17,.075),.05);if(hl<0.){c=vec3(.30);m=M_GLASS;ro=.03;e=vec3(1.,.95,.85)*on*(.5+6.*uNight)*smoothstep(.06,.02,abs(length(vec2(ax-.98,y-.78))-.0));}if(rb(vec2(o.x,y-.62),vec2(.16,.08),.01)<0.){c=dec(12.+floor(h11(sd*8.)*2.99),vec2(o.x/.32+.5,(y-.54)/.16)).rgb*.7;m=M_DIFF;}}
    if(bk>.5){c=y<1.2?blue:vec3(.05);if(y>1.35&&y<2.3&&ax<1.02&&fract(y*14.)<.5)c=vec3(.008);if(rb(vec2(ax-1.10,y-1.25),vec2(.07,.24),.03)<0.){c=vec3(.25,.008,.006);m=M_GLASS;e=vec3(1.,.03,.01)*on*(.25+br*1.8+.5*uNight);}if(y>2.4&&y<2.72&&ax<.35){e=dec(4.+floor(h11(sd*6.)*3.99),vec2(o.x/-.7+.5,(y-2.4)/.32)).rgb*mix(1.4,3.,uNight);c=vec3(.004);}}
    if(rg==2){c=vec3(.56,.565,.56);}}
   else{c=pc;float f=fract((z+5.05)/.86)*.86;if(fr<.5&&bk<.5&&rg!=2){for(float k=0.;k<3.;k++)if(abs(y-(.80+k*.33))<.022)c=vec3(.012);if(z>-5.0&&z<3.05&&y>1.74&&y<2.46){float g=min(min(f,.86-f)-.04,min(y-1.78,2.42-y));gls=g>0.&&abs(y-2.1)>.014;if(!gls)c=vec3(.014);}if(abs(y-2.72)<.14&&abs(z+.9)<1.5){vec4 t=dec(9.,vec2((o.x>0.?-1.:1.)*(z+.9)/3.+.5,(y-2.58)/.28));c=mix(c,t.rgb,t.a);}}
    if(fr>.5&&y>1.75&&rg!=3){float g=min(min(y-1.8,2.62-y),1.02-ax);gls=g>0.&&ax>.02;if(!gls)c=pc;if(abs(y-2.80)<.12&&ax<.8){vec4 t=dec(9.,vec2(o.x/1.6+.5,(y-2.68)/.24));c=mix(c,t.rgb,t.a);}if(abs(ax-.98)<.09&&abs(y-2.80)<.09)c=vec3(.3,.02,.01);}
    else if(fr>.4){if(rb(vec2(ax,y-1.05),vec2(.52,.24),.05)<0.)c=vec3(.012)*(1.+3.*step(.5,fract(y*18.)));float h=length(vec2(ax-.86,y-1.05))-.12;if(h<0.){c=vec3(.45);m=M_GLASS;e=vec3(1.,.95,.85)*on*(.6+6.*uNight);}}
    if(bk>.5){if(rb(vec2(ax,y-2.05),vec2(.62,.33),.05)<0.)gls=true;if(length(vec2(ax-.95,y-1.5))<.10||length(vec2(ax-.95,y-2.72))<.09){c=vec3(.28,.01,.008);m=M_GLASS;e=vec3(1.,.03,.01)*on*(.2+br*1.6+.5*uNight);}}
    if(rg==2)c=mix(pc,vec3(.6),.55);}
   if(rg==3)c=vec3(.012),m=M_DIFF,ro=.9;}
  if(gls){vec3 d=normalize(o-vE);vec3 q;if(cls==5||cls==6){// saloon of a bus: people by the windows, poles, the far windows
     float tx=((d.x>0.?W-.1:-W+.1)-o.x)/(abs(d.x)<1e-4?1e-4:d.x);vec3 p=o+d*tx;float f=fract((p.z+5.6)/1.62);q=p.y>1.45&&p.y<2.55&&f>.05&&f<.95?vec3(.13,.14,.15):vec3(.02);if(p.y>2.62)q=vec3(.10,.10,.095);if(p.y<1.4)q=vec3(.014,.018,.03);float t=((o.x>0.?W-.52:-W+.52)-o.x)/(abs(d.x)<1e-4?1e-4:d.x);if(t>0.){vec3 r=o+d*t;float id=floor((r.z+5.6)/.78);if(h12(vec2(id,sd*7.+step(0.,o.x)))<.55&&r.z>-5.2&&r.z<4.6){vec2 h=vec2(fract((r.z+5.6)/.78)*.78-.39,r.y-1.72);if(length(h)<.11)q=h.y>.02?vec3(.012):mix(vec3(.10,.055,.035),vec3(.42,.27,.20),h11(id+sd));else if(rb(h+vec2(0,.42),vec2(.20,.32),.14)<0.)q=.10*(.3+.7*cos(vec3(0,2,4)+id*2.4)*.5+.5);}}e=vec3(1.,.95,.85)*(q*2.2+.05)*uNight;}
    
    gb(vec3(.004),M_GLASS,n,.02,e+q*tint*(irr(vec3(0,1,0))*.9+uSunE*.10)/PI,1.,1.,vP);return;}
  if(line>0.)c=mix(c,c*.10+.001,line);if(rg!=3&&m==M_PAINT){c=mix(c,vec3(.17,.15,.125),dirt*.34);ro=mix(ro,.55,dirt*.5);}
  gb(c,m,n,ro,e,ao,1.,vP);return;}
 if(rg<=1){bool gls=false;float tint=1.,sill=uK[1].z,f=zN-z,b=cls==4?9.:zN+z,A=vU.x,E=vU.y,S1=uK[2].x,ZB=uK[2].y,ZC=uK[2].z,ZE=uK[2].w;vec3 w=normalize(o-vE);bool lamp=false;
  /* headlamps: a clear cover over a dark housing with two projectors, a bright running strip and an amber corner */
  if(f<.80&&rg==0){vec2 s=vec2(ax+1.2*f,y);float d=pg(s,0,8)-.007;if(d<0.){lamp=true;m=M_GLASS;ro=.02;vec3 q=o+w*min(.10,.045/max(.12,-dot(w,nO)));vec2 t=vec2(abs(q.x)+1.2*(zN-q.z),q.y);float di=pg(t,0,8)-.004;
    c=mix(vec3(.018),vec3(.20,.205,.21),smoothstep(-.035,-.004,di)*step(cls==4?-9.:0.,h11(sd*1.7)-.35)+.12);vec2 l1=t-uLc.xy,l2=t-uLc.zw;float r1=length(l1)/uLr.x,r2=length(l2)/uLr.y,rr=min(r1,r2);
    if(cls>=3){float R=length(t-(uLc.xy+uLc.zw)*.5);c=vec3(.30)*(.80+.20*sin(t.x*90.));if(R<uLr.x*1.05)c=vec3(.30)+.3*smoothstep(.9,.2,R/uLr.x);e+=vec3(1.,.90,.72)*on*smoothstep(1.1,.0,R/uLr.x)*(1.1+13.*uNight);}
    else{if(rr<1.)c=rr>.80?vec3(.50):mix(vec3(.16,.17,.19),vec3(.03),smoothstep(.0,.8,rr))+.35*smoothstep(.30,.0,length((r1<r2?l1/uLr.x:l2/uLr.y)-vec2(-.25,.30)));e+=vec3(1.,.97,.92)*on*smoothstep(.80,.45,rr)*(.5+13.*uNight);
     float dr=abs(di+.013),lo=step(t.y,mix(uLc.y,uLc.w,clamp((t.x-uLc.x)/(uLc.z-uLc.x+1e-4),-.6,1.6))+.004);float ds=smoothstep(.0062+px*.5,.0045,dr)*lo;c=mix(c,vec3(.62),ds);e+=vec3(1.,.98,.95)*on*ds*(6.5-3.*uNight);}
    if(s.x>uPg[4].x-.10&&cls<3){c=mix(c,vec3(.42,.11,.006),.8);}if(d>-.0055)c=vec3(.012);}
   else line=max(line,ln(d-.002,.006,px));}
  if(b<.85&&!lamp){vec2 s=vec2(ax+1.2*b,y);float d=pg(s,8,8)-.006;if(d<0.){lamp=true;m=M_GLASS;ro=.03;vec3 q=o+w*min(.09,.035/max(.12,-dot(w,nO)));vec2 t=vec2(abs(q.x)+1.2*(zN+q.z),q.y);float di=pg(t,8,8)-.004;
    c=vec3(.16,.005,.0045)*(.45+.55*smoothstep(-.004,-.03,di));float st=smoothstep(.0085+px*.5,.006,abs(di+.017));c=mix(c,vec3(.52,.05,.04),st*.7);if(cls<3){float k=fract(t.y*24.);c*=.75+.35*smoothstep(.1,.3,k)*smoothstep(.9,.7,k);}
    bool bk=cls==0?t.x<uPg[8].x+.21&&y<uPg[8].y+.040:cls==1?t.x<uPg[8].x+.19&&y<uPg[8].y+.035:abs(y-uPg[8].y-.13)<.05;if(bk)c=vec3(.42,.41,.41);
    e=vec3(1.,.022,.010)*on*(st*(.45+2.4*uNight)+.012+.42*uNight+br*(bk?0.:2.6));if(d>-.005)c=vec3(.012,.002,.002);}
   else line=max(line,ln(d-.002,.006,px));}
  if(!lamp&&rg==1){/* cabin: A = height over the waist, E < 0 at the sides, > 0 on the screens and the roof */
   float zg=z+uK[4].w*(ax/.75)*(ax/.75)*smoothstep(-.4,.5,z);
   if(E<0.){float g=min(A-.026,-E-.054),gp=1e3;if(cls<3){gp=min(abs(z-ZB+A*.09)-.047,abs(z-ZC-A*(cls==0?.34:.12))-(cls==0?.013:.043));g=min(g,(z-ZE-A*(cls==0?.72:.22))*.85);}else g=min(g,z-ZE);
     bool shiny=cls!=1&&h11(sd*2.9)<.55&&kd!=2;if(g>0.&&gp>0.){gls=true;tint=cls==0||cls>=3?.86:z<ZB?.26:.86;}
     else if(g>-.016){c=vec3(.0060);ro=.12;if(gp>0.&&shiny&&cls<3&&g>-.013&&g<-.002){c=vec3(.56);m=M_METAL;ro=.16;}}
     else{line=max(line,ln(E+.022,.006,px));if(cls==3){line=max(line,ln(z-ZE+.02,.008,px));if(o.x<0.)line=max(line,ln(z+.62,.008,px));float g2=rb(vec2(fract((z+2.74)/1.06)*1.06-.53,y-1.80),vec2(.46,.36),.07);if(z<.44&&z>-2.74&&E<-.12){line=max(line,ln(g2,.010,px)*.55);n=normalize(n+toW(vec3(0,sign(1.8-y),0))*.12*smoothstep(.022,.0,abs(g2)));}}else if(cls==4)line=max(line,ln(z-ZE+.03,.008,px));}}
   else{float ws=min(min(zg-uK[3].y,A-.016),E-.052),rw=cls<3?min(min(uK[3].z-z,A-.034),E-(cls==0?.075:.105)):-1.;if(cls==1||cls==2)rw=min(rw,H-.20-y);
     if(ws>0.){if(ws<.030){c=vec3(.0055);m=M_GLASS;ro=.03;}else{gls=true;tint=.92;float h1=A-.040-.050*(o.x+.66),h2=A-.036-.058*(o.x-.02);if(px<.03&&(abs(h1)<.0085&&o.x>-.66&&o.x<.08||abs(h2)<.0085&&o.x>.02&&o.x<.70)){gls=false;c=vec3(.009);m=M_DIFF;ro=.5;}}}
     else if(zg>uK[3].y&&A<=.016||rw<=0.&&A<.034&&z<uK[3].z){c=vec3(.010);m=M_DIFF;ro=.6;}
     else if(rw>0.){if(rw<.028){c=vec3(.0055);m=M_GLASS;ro=.03;}else{gls=true;tint=cls==0?.70:.26;if(px<.004&&fract(y*30.)<.05)tint*=.6;}if(cls==0&&uK[3].z-z<.075&&uK[3].z-z>.045&&ax<.14){gls=false;c=vec3(.20,.008,.006);e=vec3(1.,.02,.01)*br*2.5;m=M_GLASS;}}
     else{if(z<uK[3].y&&z>uK[3].z&&E>.055&&E<.078)c=vec3(.007),m=M_DIFF,ro=.6;line=max(line,ln(z-uK[3].y+.012,.007,px)*.8);
       if(cls<3&&h11(sd*8.8)<.42&&kd==0&&nO.y>.6){float g=rb(vec2(o.x,z-uK[3].y+.56),vec2(.40,.28),.06);if(g<0.){c=vec3(.004);m=M_GLASS;ro=.02;}line=max(line,ln(g,.008,px));}
       if((cls==1||cls==2)&&abs(y-H+.135)<.011&&ax<.17&&nO.z<-.25){c=vec3(.18,.006,.005);m=M_GLASS;e=vec3(1.,.02,.01)*br*2.5;}
       if(cls==3&&nO.y>.6){float k=fract((o.x+.9)/.30);n=normalize(n+toW(vec3(1,0,0))*.09*(smoothstep(.12,.04,k)-smoothstep(.88,.96,k)));}}}}
  if(!lamp&&rg==0){bool side=E<.012;float nx=ax/W,zb=z+.045*nx*nx+.18*pow(max(0.,ax-.52)/.42,2.5),arch=min(length(vec2(z-zF,y-rW)),length(vec2(z-zR,y-rW)))-rA;
   if(cls<3){float zc3=max(ZC,zR+sqrt(max(0.,(rA+.085)*(rA+.085)-(y-rW)*(y-rW)))),yb=sill+.055;
     if(side){float s1=z-S1-(bl-y)*.07;if(y>yb){line=max(line,ln(s1,.0050,px));line=max(line,ln(z-ZB,.0050,px));line=max(line,ln(z-zc3,.0050,px));}if(s1<0.&&z>zc3)line=max(line,ln(y-yb,.0050,px));
       vec2 h1=vec2(z-ZB-.20,y-bl+.127),h2=vec2(z-ZC-.19,y-bl+.127);float hd=min(rb(h1,vec2(.080,.030),.028),rb(h2,vec2(.080,.030),.028));if(hd<0.&&px<.05){c*=.50;n=normalize(n+vec3(0,-.45*sign(abs(h1.x)<.12?h1.y:h2.y),0)*smoothstep(-.03,.0,hd));}
       if(o.x<0.)line=max(line,ln(rb(vec2(z-zR+.05,y-bl+.17),vec2(.085,.078),.055),.0042,px));
       line=max(line,ln(y-uK[4].x-(zN-.7-z)*.0,.0042,px)*step(f,zN-zF-rA*.55)*step(arch,.9));line=max(line,ln(y-uK[4].y,.0042,px)*step(b,zN+zR-rA*.60));
       if(b<.46&&b>.33&&abs(y-uK[4].y+.13)<.016){c=vec3(.25,.008,.006);m=M_GLASS;}if(f<.62&&f>.50&&abs(y-uK[4].x+.09)<.014){c=vec3(.42,.12,.008);m=M_GLASS;}}
     else if(nO.y>.22){if(z>uK[3].x-.30&&f>.10){line=max(line,ln(E-.075,.0050,px));if(E>.075)line=max(line,ln(zb-uK[5].w,.0050,px));}else if(cls==0&&z<uK[3].w){line=max(line,ln(E-.055,.0050,px));}if(cls==0&&E>.055)line=max(line,ln(z-uK[3].w,.0050,px));}
     else if(nO.z<0.){line=max(line,ln(y-uK[4].y,.007,px));if(cls==0){if(y>uK[4].y)line=max(line,ln(ax-.70,.0050,px));}else if(y>uK[4].y)line=max(line,ln(ax-W+.17,.0050,px));
       float py=cls==0?.745:cls==1?.88:.99,r0=rb(vec2(ax,y-py),vec2(cls==0?.30:.36,.100),.03);if(r0<0.)c*=.42+.3*smoothstep(-.03,.0,r0);line=max(line,ln(r0,.004,px)*.6);
       if(y<uK[4].y-(cls==0?.24:.20)){c=vec3(.012);m=M_DIFF;ro=.7;}if(abs(y-uK[4].y+(cls==0?.20:.15))<.018&&abs(ax-W*.74)<.085){c=vec3(.24,.008,.006);m=M_GLASS;}}
     if(cls==1&&(arch<.052&&y<rW+rA*.80||y<sill+.050&&f>.3)&&kd!=2){c=vec3(.016);m=M_DIFF;ro=.72;}else if(y<sill+.012){c=vec3(.011);m=M_DIFF;ro=.8;}}
   else if(cls==3){line=max(line,ln(z-S1+.10*(y-1.2),.009,px)*step(sill+.10,y));line=max(line,ln(z-ZE,.009,px));if(o.x<0.)line=max(line,ln(z+.62,.009,px)*step(sill+.1,y));if(nO.y>.22&&z>2.2)line=max(line,ln(E-.07,.008,px));if(nO.z<-.5){line=max(line,ln(o.x,.012,px));float g=rb(vec2(ax-.44,y-1.02),vec2(.36,.22),.05);line=max(line,ln(g,.008,px)*.5);for(float k=0.;k<2.;k++)if(rb(vec2(ax-W+.05,y-.85-k*.38),vec2(.035,.045),.01)<0.)c=vec3(.02);}
     if(y<sill+.075&&f>.4||abs(y-.74)<.040&&f>.55&&b>.05&&arch>.0||b<.12&&y<.56){c=vec3(.017);m=M_DIFF;ro=.75;}else if(f<.55&&y<.70){c=mix(vec3(.022),pc,0.);m=M_DIFF;ro=.7;}if(b<.9&&b>.75&&y>.95&&false)c*=.5;}
   else{line=max(line,ln(z-S1+.02,.010,px));line=max(line,ln(z-ZE+.03,.010,px));if(y<.74&&f<.60||y<sill+.02){c=vec3(.020);m=M_DIFF;ro=.7;}if(f<.4){line=max(line,ln(y-1.24,.008,px));line=max(line,ln(y-.745,.010,px));}}
   /* trim round the openings in the nose */
   if(f<.55){vec2 q=vec2(ax,y);float g=cls==0?pg(q,22,6):pg(q,16,6);if(g<.016&&(cls==2||cls==3||h11(sd*6.6)<.55)){bool chr=cls==2?h11(sd*3.9)<.6:cls<2;c=chr?vec3(.56):vec3(.010);m=chr?M_METAL:M_DIFF;ro=chr?.15:.5;}
     if(cls<3){float lip=(cls==0?.245:cls==1?.36:.44);if(y<lip){c=vec3(.011);m=M_DIFF;ro=.7;}if(cls>0&&y<uK[4].x-.33&&kd!=2&&cls==1){c=vec3(.016);m=M_DIFF;ro=.72;}}}
   /* liveries */
   if(kd==1&&side){vec4 t=dec(0.,vec2((o.x>0.?-1.:1.)*(z-.50)/.70+.5,(y-bl+.46)/.35));if(abs(z-.50)<.35&&y<bl-.11&&y>bl-.46)c=mix(c,vec3(.007),t.a);t=dec(1.+floor(h11(sd*2.1)*2.99),vec2((o.x>0.?-1.:1.)*(z+.62)/.42+.5,(y-bl+.40)/.21));if(abs(z+.62)<.20&&abs(y-bl+.295)<.085)c=mix(c,vec3(.007),step(t.r,.4));}
   if(kd==2&&side){vec3 bu=vec3(.010,.040,.24);float yy=y-bl+.30+.03*z;if(abs(yy)<.045||abs(yy+.10)<.018)c=bu;vec4 t=dec(8.,vec2((o.x>0.?-1.:1.)*(z-.46)/.76+.5,(y-bl+.30)/.38));if(abs(z-.46)<.38&&abs(y-bl+.11)<.19)c=pc,c=mix(c,bu,t.a);}}
  if(!lamp&&cls==3&&z<.35&&z>-2.70&&E<-.02&&y>.86&&y<2.28&&h11(sd*5.9)<.55){float j=h11(sd*7.1)<.5?0.:2.;vec2 u=vec2((o.x>0.?-1.:1.)*(z+1.18)/3.05+.5,(y-.86)/1.42);vec2 g=vec2(mod(j,2.),floor(j*.5));vec3 t=TX(tDec,vec2((g.x+clamp(u.x,.004,.996))*.5,.5+(g.y+1.-clamp(u.y,.004,.996))*.25)).rgb;if(!gls)c=mix(c,t*.85,smoothstep(.05,.20,distance(sqrt(t),vec3(.92))));}
  if(gls){gb(vec3(.004),M_GLASS,n,.02,cabin(o,w,sd,on,H)*tint,1.,1.,vP);return;}
  if(line>0.){c=mix(c,c*.13+.0008,line);if(m==M_PAINT&&line>.5)m=M_DIFF,ro=.8;}
  if(m==M_PAINT){vec3 mud=vec3(.17,.15,.125);c=mix(c,mud,dirt*.34);ro=mix(ro,.60,dirt*.6);c=mix(c,mud,.014*max(0.,n.y));}
  gb(c,m,n,ro,e,ao,1.,vP);return;}
 if(rg==3||rg==4){gb(vec3(.007),M_DIFF,n,.95,vec3(0),ao,1.,vP);return;}
 if(rg==12){vec2 q=vec2(ax,y);float g0=pg(q,16,6),g1=pg(q,22,6),g2=pg(q,28,6);vec3 nn=n;float g=min(g0,min(g1,g2)),lod=smoothstep(.02,.006,px);c=vec3(.006);ro=.45;m=M_DIFF;bool main_=cls==0?g1<=g:g0<=g;
   if(main_&&cls==2){float k=fract((y-.70)/.094);float bar=smoothstep(.20,.26,k)*smoothstep(.80,.74,k);c=mix(vec3(.005),h11(sd*3.9)<.6?vec3(.50):vec3(.022),bar*.9);if(bar>.5){m=h11(sd*3.9)<.6?M_METAL:M_PAINT;ro=.18;nn=normalize(n+vec3(0,(k-.5)*2.4,0));}}
   else if(main_&&cls==1){vec2 h=vec2(ax,y)*vec2(26.,30.);h.x+=.5*mod(floor(h.y),2.);vec2 u=fract(h)-.5;float hx=smoothstep(.30,.42,max(abs(u.x),abs(u.y)));c=mix(vec3(.004),vec3(.028),mix(.4,hx,lod));}
   else{float p=cls>=3?.042:.030,k=fract(y/p);float bar=smoothstep(.45,.55,k)*smoothstep(1.,.92,k);c=mix(vec3(.004),vec3(.022),mix(.42,bar,lod));nn=normalize(n+vec3(0,(k-.72)*1.2*lod,0));ro=.75;}
   if(g2<=g&&cls<3){float r=length(vec2(ax-.5*(uPg[28].x+uPg[29].x)-.01,y-.5*(uPg[28].y+uPg[31].y)))/.045;if(r<1.){c=vec3(.30)*(1.2-r*.5);m=M_GLASS;ro=.04;}}
   gb(c,m,nn,ro,vec3(0),ao,1.,vP);return;}
 if(rg==5){float r=length(vec2(y-rW,z-(z>0.?zF:zR)))/rW,an=atan(y-rW,z-(z>0.?zF:zR));c=vec3(.0155,.0155,.016);float tr=step(.5,abs(nO.x)<.5?1.:0.);if(tr>.5){float q=min(abs(fract(ax*28.)-.5)*2.,1.);c*=mix(1.,.35,(1.-smoothstep(.10,.22,q))*smoothstep(.02,.005,px));c*=.8+.35*step(.5,fract(an*13.+ax*9.));c=mix(c,vec3(.055,.052,.048),.35);}else{c*=1.+.5*smoothstep(.012,.0,abs(r-.83))+.4*smoothstep(.010,.0,abs(r-.94));c*=.9+.25*step(.93,r)*step(.5,fract(an*14.));}
  c=mix(c,vec3(.10,.09,.075),.30*vn(vec2(y,z)*9.+sd)*(tr>.5?1.5:1.));gb(c,M_DIFF,n,.80,vec3(0),.85,1.,vP);return;}
 if(rg==6){float r=length(vU),a=atan(vU.y,vU.x)/6.28319;int k=int(h11(sd*3.3)*4.);if(kd==1)k=h11(sd*5.5)<.6?4:1;if(kd>=2)k=kd==2?5:6;vec3 al=vec3(.50,.51,.52);if(k==2&&h11(sd*9.9)<.6||k==3)al=vec3(.022,.023,.025);if(k>=5)al=vec3(.30,.30,.30);
   if(vX.y>.5){if(kd==2||kd==4||kd==3){al=kd==2?vec3(.035):vec3(.40,.40,.39);float hs=length(vec2((abs(fract(a*8.)-.5)-.0)*.8*r,r-.62));if(hs<.105&&hs>-1.)al=vec3(.006);}
     if(r<.19&&r>.06&&fract(a*5.)>.40&&fract(a*5.)<.60)al*=.12;c=mix(al,vec3(.12,.10,.085),.22*vn(vU*5.+sd));gb(c,al.x>.2?M_METAL:M_PAINT,n,.30,vec3(0),r<.9&&abs(nO.x)<.5?.4:.9,1.,vP);return;}
   float N=k==0?5.:k==1?10.:k==2?7.:k==3?5.:k==4?9.:k==5?8.:10.;float q=abs(fract(a*N)-.5)*2.;c=vec3(.008);m=M_DIFF;ro=.5;vec3 nn=n;
   bool sp;if(k==0)sp=q>.38+.28*r&&!(q>.80&&r>.36);else if(k==1)sp=q>.52+.16*r;else if(k==2)sp=q>.55;else if(k==3)sp=q>.30+.45*r;else if(k==4)sp=!(q>.55&&r>.62&&r<.84);else if(k==5)sp=!(length(vec2((q-1.)*.35*r,r-.62))<.09);else sp=!(length(vec2((q-1.)*.30*r,r-.60))<.10);
   if(r<.80&&!sp){c=r<.70?vec3(.11):vec3(.006);m=r<.70?M_METAL:M_DIFF;ro=.4;}if(sp||r>.885||r<.25){c=al;m=al.x>.2?M_METAL:M_PAINT;ro=r>.92?.24:.36;nn=normalize(n+.35*toW(vec3(0,z>99.?0.:(y-rW)/rW,(z-(z>0.?zF:zR))/rW))*(r>.885?-1.:r<.25?1.:.25));}if(r<.12){c=vec3(.03);m=M_PAINT;}if(r>.12&&r<.22&&fract(a*5.+.25)>.40&&fract(a*5.+.25)<.60)c=vec3(.05),m=M_DIFF;c=mix(c,vec3(.12,.10,.085),.30*vn(vU*6.+sd));gb(c,m,nn,ro,vec3(0),.85,1.,vP);return;}
 if(rg==7){int t=int(vX.y+.5);if(t==0){c=pc;if(cls==1&&h11(sd*1.9)<.4&&y>1.1)c=vec3(.010);}else if(t==1){c=vec3(.014);m=M_DIFF;ro=.55;}else if(t==2||t==3){c=vec3(.60);m=M_METAL;ro=t==3?.03:.16;}else if(t==4){c=vec3(.32);m=M_METAL;ro=.38;}else if(t==5){c=vec3(.56,.56,.545)*(.80+.25*fbm(o.xz*.8+sd*5.));m=M_DIFF;ro=.6;}else if(t==6){c=vec3(.28,.01,.008);m=M_GLASS;e=vec3(1.,.03,.012)*on*(.2+br*2.+.5*uNight);}
   else if(t==7){c=dec(kd==1?15.:12.+floor(h11(sd*8.)*2.99),vU).rgb*.70;m=M_DIFF;ro=.4;}else if(t==8){float r=length(vec2(y-rW,z-(z>0.?zF:zR)));c=vec3(.26,.255,.25)*(.8+.3*vn(vec2(r*160.,3.)));m=M_METAL;ro=.36;if(r<.075){c=vec3(.05,.04,.035);m=M_DIFF;}}gb(c,m,n,ro,e,ao,1.,vP);return;}
 if(rg==8){vec2 u=vU;float q=h11(sd*12.7);float j=floor(q*5.5);c=vec3(.56,.555,.54);if(j<4.){vec2 g=vec2(mod(j,2.),floor(j*.5));vec2 t=clamp(u,.004,.996);c=TX(tDec,vec2((g.x+t.x)*.5,.5+(g.y+1.-t.y)*.25)).rgb*.80;}float rv=max(ln(fract(u.x*8.)-.5,.004,px*1.6),0.);c*=1.-.25*rv;c*=.74+.34*fbm(vec2(u.x*5.,u.y*1.4)+sd*7.);c=mix(c,vec3(.12,.10,.08),.45*smoothstep(.28,.0,u.y)*fbm(u*vec2(9.,3.)+sd));gb(c,M_DIFF,n,.5,vec3(0),1.,1.,vP);return;}
 if(rg==9){vec2 u=vU;float r=fract(u.y/.23);c=vec3(.48,.48,.465)*(.82+.25*smoothstep(.0,.25,r)*smoothstep(1.,.75,r));float ed=min(min(u.x,2.48-u.x)-.09,2.44-u.y);if(ed<0.)c=vec3(.30);if(h11(sd*3.9)<.55){vec4 t=TX(tDec,vec2(.5+.5*clamp(u.x/2.48,.01,.99),.75+.25*clamp(1.-u.y/2.54,.01,.99)));c=mix(c,t.rgb*.7,.8*step(ed,1e3));}c*=.7+.4*fbm(u*1.7+sd);if(abs(u.x-1.24)<.10&&abs(u.y-.10)<.03)c=vec3(.03);gb(c,M_DIFF,normalize(n+vec3(0,.35*(r-.5),0)),.5,vec3(0),1.,1.,vP);return;}
 if(rg==10){bool face=abs(nO.z)>.6;float s=nO.z>0.?1.:-1.;c=vec3(.74,.70,.58);if(face)c=dec(1.+floor(h11(sd*2.1)*2.99),vec2((vU.x-.5)*s*1.25+.5,(vU.y-.5)*1.15+.5)).rgb;float lit=step(.45,h11(sd*6.3))*on;gb(c*.75,M_GLASS,n,.15,c*lit*(.35+1.7*uNight),1.,1.,vP);return;}
 if(rg==11){float u=vU.x;vec3 q=u<.5?vec3(1.,.02,.02):vec3(.02,.08,1.);if(abs(u-.5)<.10)q=vec3(.5);float fl=step(.5,fract(uT*2.2+step(.5,u)*.5))*step(.62,h11(sd*4.7))*on;gb(q*.10,M_GLASS,n,.05,q*fl*8.,1.,1.,vP);return;}
 gb(vec3(.1),M_DIFF,n,.7,vec3(0),1.,1.,vP);}`);
const pCarS=prog('cars',`
#include common
#include instvs
uniform vec2 uLod;uniform vec3 uEye;void main(){float ld=distance(a5.xyz,uEye);if(ld<uLod.x||ld>=uLod.y){gl_Position=vec4(0,0,2,-1);return;}vec3 p=a0;float c=cos(a5.w),s=sin(a5.w);gl_Position=uVP*vec4(a5.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)-uCam,1.);}`,'void main(){}');
// the dim patch under a car: no daylight reaches the road there. Multiplies what is already in the picture
const pBlob=prog('blob',`
#include common
layout(location=5) in vec4 a5;uniform vec4 uB;uniform float uFar;out vec2 vQ;void main(){if(distance(a5.xyz,uCam)>uFar){gl_Position=vec4(0,0,2,-1);return;}vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=q*(uB.xy+uB.w);vec2 p=vQ+vec2(0,uB.z);float c=cos(a5.w),s=sin(a5.w);gl_Position=uVP*vec4(a5.xyz+vec3(c*p.x+s*p.y,.014,-s*p.x+c*p.y)-uCam,1.);}`,`
in vec2 vQ;uniform vec4 uB;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;
void main(){float r=min(.30,uB.x*.8);vec2 a=abs(vQ)-uB.xy+r;float d=length(max(a,0.))+min(max(a.x,a.y),0.)-r;float k=1.-.88*pow(1.-smoothstep(-uB.w*.55,uB.w,d),1.5);o0=vec4(1);o1=vec4(1);o2=vec4(1,1,1,k);o3=vec4(1);}`);
const bv=new Map();
export function blobs(b,off,n,s,far=260){if(!n)return;const k=off||0;let m=bv.get(b);if(!m)bv.set(b,m=new Map());let v=m.get(k);if(!v){v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,k);gl.vertexAttribDivisor(5,1);m.set(k,v)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false);use(pBlob,{uB:[s[0],s[1],s[2],s[3]??.55],uFar:far*vq()});gl.bindVertexArray(v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.depthMask(true);gl.disable(gl.BLEND)}
export function dropBlobs(b){const m=bv.get(b);if(m){for(const v of m.values())gl.deleteVertexArray(v);bv.delete(b)}}
export function useCar(k,g,a,b){use(pCar,{tDec:R.dec,uLc:g.lc,uLr:g.lr});gl.uniform1i(pCar.u.uKind.l,CARS[k]);gl.uniform4fv(pCar.u.uK.l,g.car);gl.uniform2fv(pCar.u.uPg.l,g.pg);gl.uniform2f(pCar.u.uLod.l,a,b)}
export function useCarS(g,a,b){use(pCarS,g);gl.uniform2f(pCarS.u.uLod.l,a,b)}
// a few cars set down by hand, for close inspection while building
export function showcase(G,L){const by={};for(const[k,...a]of L)(by[k]||(by[k]=[])).push(...a);const l=Object.entries(by).map(([k,a])=>{const b=buf(new Float32Array(a));return{k,b,n:a.length/8,v:[k,k+'M',k+'L'].map(m=>G[m].vao(b))}});R.parts.push({draw(){const q=vq();for(const c of l){for(let i=0;i<3;i++){const g=G[c.k+['','M','L'][i]];useCar(c.k,g,i?VLOD[i-1]*q:0,VLOD[i]*q);gl.bindVertexArray(c.v[i]);gl.drawElementsInstanced(gl.TRIANGLES,g.ni,g.it,0,c.n)}blobs(c.b,0,c.n,G[c.k].blob)}},shadow(i,Pn,g,p){for(const c of l){const m=G[c.k];useCarS({...g,uEye:p},0,900);gl.bindVertexArray(c.v[0]);gl.drawElementsInstanced(gl.TRIANGLES,m.ni,m.it,0,c.n)}}})}
