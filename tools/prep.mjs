// NYC open data -> data/city.bin (gzip). Local metres, origin Times Square, +x crosstown east, -z uptown, y up.
import fs from 'fs';import zlib from 'zlib';
const R='../data/raw/',J=f=>JSON.parse(fs.readFileSync(R+f,'utf8'));let T0=Date.now();const log=(...a)=>console.log(((Date.now()-T0)/1e3).toFixed(1)+'s',...a);
// ---- projection EPSG:2263 (NAD83 / New York Long Island, ftUS)
const D=Math.PI/180,FT=1200/3937,a=6378137,f=1/298.257222101,e=Math.sqrt(2*f-f*f);
const m_=p=>Math.cos(p)/Math.sqrt(1-(e*Math.sin(p))**2),t_=p=>Math.tan(Math.PI/4-p/2)/((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2);
const p1=(41+2/60)*D,p2=(40+40/60)*D,p0=(40+10/60)*D,nn=Math.log(m_(p1)/m_(p2))/Math.log(t_(p1)/t_(p2)),FF=m_(p1)/(nn*t_(p1)**nn),r0=a*FF*t_(p0)**nn;
const LL=(lon,lat)=>{const r=a*FF*t_(lat*D)**nn,th=nn*(lon+74)*D;return[300000+r*Math.sin(th),r0-r*Math.cos(th)]};
const O=LL(-73.9855,40.7580),A=28.95*D,cA=Math.cos(A),sA=Math.sin(A);
const loc=(E,N)=>{const x=E-O[0],n=N-O[1];return[x*cA-n*sA,-(n*cA+x*sA)]},P=c=>loc(...LL(c[0],c[1])),S=(E,N)=>loc(E*FT,N*FT);
const out=(n,lat,lon)=>console.log(n,P([lon,lat]).map(Math.round));
export const LM={timesSq:[40.758,-73.9855],esb:[40.74844,-73.98566],chrysler:[40.75162,-73.97548],oneWTC:[40.71301,-74.01316],flatiron:[40.74106,-73.9897],brooklynM:[40.70790,-73.99985],brooklynB:[40.70436,-73.99475],liberty:[40.68925,-74.0445],battery:[40.7033,-74.0170],washArch:[40.73124,-73.99706],columbus:[40.7681,-73.9819],bethesda:[40.7740,-73.9708],vessel:[40.7538,-74.0022],grandCentral:[40.7527,-73.9772],manhBrM:[40.7098,-73.9926],manhBrB:[40.7045,-73.9890],willM:[40.7144,-73.9760],willB:[40.7125,-73.9680],queensM:[40.7575,-73.9565],queensB:[40.7557,-73.9510],gwM:[40.8510,-73.9465],gwN:[40.8522,-73.9585],redTS:[40.75900,-73.98480],oneTS:[40.75640,-73.98640]};
const lm={};for(const k in LM)lm[k]=P([LM[k][1],LM[k][0]]).map(v=>+v.toFixed(1));console.log(JSON.stringify(lm));
// ---- polygon helpers
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2};
function dp(p,a,b,t,keep){let m=0,k=-1;const[x0,y0]=p[a],dx=p[b][0]-x0,dy=p[b][1]-y0,L=Math.hypot(dx,dy);for(let i=a+1;i<b;i++){const d=L>1e-6?Math.abs((p[i][0]-x0)*dy-(p[i][1]-y0)*dx)/L:Math.hypot(p[i][0]-x0,p[i][1]-y0);if(d>m){m=d;k=i}}if(m>t){keep[k]=1;dp(p,a,k,t,keep);dp(p,k,b,t,keep)}}
function simp(p,t){const n=p.length;if(n<4)return p;let j=0,m=0;for(let i=1;i<n;i++){const d=Math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]);if(d>m){m=d;j=i}}const q=[...p,p[0]],k=new Uint8Array(n+1);k[0]=k[j]=k[n]=1;dp(q,0,j,t,k);dp(q,j,n,t,k);const r=q.filter((_,i)=>k[i]&&i<n);
  // drop first point if collinear
  if(r.length>3){const[a,b,c]=[r[r.length-1],r[0],r[1]],L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/L<t)r.shift()}return r}
const inR=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// ---- raster (1 m) ground classes
const X0=-3400,X1=3600,Z0=-14800,Z1=7600,W=X1-X0,H=Z1-Z0,G=new Uint8Array(W*H);
function fill(rings,v,only){let y0=1e9,y1=-1e9;for(const r of rings)for(const p of r){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}y0=Math.max(0,Math.ceil(y0-Z0-.5));y1=Math.min(H-1,Math.floor(y1-Z0-.5));
  const E=[];for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){let[a,b]=[r[j],r[i]];if(a[1]===b[1])continue;if(a[1]>b[1])[a,b]=[b,a];E.push([a[1]-Z0-.5,b[1]-Z0-.5,a[0]-X0-.5,(b[0]-a[0])/(b[1]-a[1])])}E.sort((a,b)=>a[0]-b[0]);let act=[],k=0;
  for(let y=y0;y<=y1;y++){while(k<E.length&&E[k][0]<=y)act.push(E[k++]);act=act.filter(e=>e[1]>y);const xs=act.map(e=>e[2]+(y-e[0])*e[3]).sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const s=Math.max(0,Math.ceil(xs[i])),t=Math.min(W-1,Math.floor(xs[i+1]));for(let x=s;x<=t;x++)if(!only||G[y*W+x]===only)G[y*W+x]=v}}}
const at=(x,z)=>{x=Math.floor(x-X0);z=Math.floor(z-Z0);return x<0||z<0||x>=W||z>=H?0:G[z*W+x]};
const polys=g=>!g?[]:g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
const GC={land:1,road:2,walk:3,park:4,plaza:5,water:6};const ground=[];
const near=(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1;
function layer(name,geos,cls,tol,min){let n=0,v=0;for(const g of geos)for(const pg of polys(g)){const rs=[];for(let i=0;i<pg.length;i++){let r=pg[i].slice(0,-1).map(P);if(i===0&&!r.some(p=>near(...p)))break;r=simp(r,tol);const ar=area(r);if(r.length<3||Math.abs(ar)<(i?4:min)){if(!i)break;continue}if((ar<0)!==(i>0))r.reverse();rs.push(r)}if(!rs.length)continue;ground.push([cls,rs]);n++;for(const r of rs)v+=r.length}log(name,n,'polys',v,'verts')}
const boro=J('boro.json');layer('land',boro.map(b=>b.the_geom),GC.land,2.5,3000);
const manIdx=boro.findIndex(b=>b.boroname==='Manhattan'),manRings=polys(boro[manIdx].the_geom).map(pg=>pg[0].map(P));
const inMan=(x,z)=>manRings.some(r=>inR(r,x,z));
const fc=f=>J(f+'.geojson').features;
layer('park',fc('openpark').map(q=>q.geometry),GC.park,.8,300);
layer('hydro',fc('hydro').map(q=>q.geometry),GC.water,1.2,200);
layer('plaza',fc('plaza').map(q=>q.geometry),GC.plaza,.4,20);
layer('walk',fc('sidewalk').map(q=>q.geometry),GC.walk,.3,6);
layer('road',fc('roadbed').map(q=>q.geometry),GC.road,.3,12);
for(const[c,rs]of ground)fill(rs,c);log('ground raster');
// ---- attributes
const pl=new Map(J('pluto.json').map(q=>[String(q.bbl).split('.')[0],q])),foot=J('foot.json'),fb=new Map(foot.map(q=>[q.bin,q]));
const idx=J('roofs.idx.json'),F=new Float64Array(new Uint8Array(fs.readFileSync(R+'roofs.f64')).buffer);log('gml loaded',idx.length);
let rs=1;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296};
const pick=(...a)=>{const s=a.reduce((q,b)=>q+b[1],0);let r=rnd()*s;for(const[v,w]of a){r-=w;if(r<=0)return v}return a[0][0]};
// styles: 0 tenement 1 brownstone 2 prewar apartment 3 loft/cast iron 4 prewar office tower 5 postwar brick apt 6 intl-style office 7 curtain glass 8 housing project 9 stone civic 10 garage/warehouse
function style(cls,yr,fl,h,lu){const c=(cls||'')[0]||'?';
  if(yr>=1985||(!yr&&h>130))return h>45&&'ODRHSKL?'.includes(c)?(c==='D'||c==='R'?pick([7,5.5],[5,4.5]):pick([7,8],[6,2])):pick([5,5],[7,3],[10,1]);
  if('MWPJINY'.includes(c)&&h<60)return pick([9,7],[2,3]);
  if(c==='D'||c==='R'||c==='H'||c==='N'){if(yr>1945)return lu==='03'&&fl>9&&/D[35]/.test(cls)?8:5;return fl<=7&&h<26?0:2}
  if(c==='O'||c==='K'&&h>30){if(yr>1945)return pick([6,8],[7,1.5]);return h>58?4:3}
  if(c==='L'||c==='F'||c==='E'||c==='M')return yr>1945?10:3;
  if(c==='G')return 10;
  if(c==='A'||c==='B')return 1;
  if(c==='C')return yr>1945?5:(fl<=5&&h<17&&rnd()<.35?1:0);
  if(c==='S'||c==='K')return yr>1945?5:0;
  return h>90?(yr>1945?6:4):h>32?(yr>1945?5:3):pick([0,6],[3,3],[5,1])}
const B=[];
function add(bin,polysIn,hMax){const q=fb.get(bin)||{},p=pl.get(q.base_bbl)||{},yr=+q.construction_year||+p.yearbuilt||0;const fl=Math.round(+p.numfloors||0);const st=style(p.bldgclass,yr,fl||hMax/3.4,hMax,p.landuse);
  const dflt=[3.15,3.35,3.15,4.1,3.75,2.85,3.8,3.9,2.75,4.4,3.9][st];let fh=dflt,hr=+q.height_roof*.3048||hMax;if(fl>2){const g=hr/fl;if(g>2.6&&g<4.8)fh=g}
  const com=+p.retailarea>0||/^[OKS]/.test(p.bldgclass||'');B.push({bin,st,fh,yr,shop:com||(st!==1&&rnd()<.35)?1:0,polys:polysIn,h:hMax,addr:p.address,lm:p.landmark||''})}
let ptr=0,drop=0;
for(const[bin,gz,rr]of idx){const ps=[];let hm=0;const q=fb.get(bin);const gzz=gz<1e8?gz:(+q?.ground_elevation||0);
  for(const rings of rr){const rs=[];for(const n of rings){const r=[];for(let i=0;i<n;i++,ptr+=3){const c=S(F[ptr],F[ptr+1]);r.push([c[0],c[1],(F[ptr+2]-gzz)*FT])}rs.push(r)}
    const o=rs[0];if(o.length<3)continue;let z0=1e9,z1=-1e9;for(const p of o){z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}if(z1<2.2)continue;hm=Math.max(hm,z1);ps.push({rs,z0,z1})}
  if(!q){drop++;continue}  // demolished since the survey
  if(!ps.length)continue;const c=ps[0].rs[0][0];if(!near(c[0],c[1]))continue;
  const hr=+q.height_roof*.3048||0,yr=+q.construction_year||0;if(yr>2014&&Math.abs(hr-hm)>12)continue; // replaced
  q.done=1;
  const keep=[];for(const p of ps){const sl=p.z1-p.z0>1.2;const mean=(p.z0+p.z1)/2;const rs=p.rs.map((r,i)=>{let s=simp(r,sl?.12:.28);const ar=area(s);if(s.length<3||Math.abs(ar)<1.6)return null;if((ar<0)!==(i>0))s=s.slice().reverse();return s.map(v=>[v[0],v[1],sl?v[2]:mean])});if(!rs[0])continue;keep.push({sl,z:sl?p.z1:mean,rs:rs.filter(Boolean)})}
  if(keep.length)add(bin,keep,hm)}
log('gml buildings',B.length,'demolished',drop);
// newer buildings: extrude the footprint, with setbacks for tall ones
const shrink=(r,k,cx,cy)=>r.map(p=>[cx+(p[0]-cx)*k,cy+(p[1]-cy)*k]);let nw=0;
for(const q of foot){if(q.done)continue;const h=(+q.height_roof||0)*.3048;if(h<3)continue;for(const pg of polys(q.the_geom)){let r=simp(pg[0].slice(0,-1).map(P),.3);if(r.length<3)continue;const ar=area(r);if(Math.abs(ar)<20)continue;if(ar<0)r.reverse();if(!near(...r[0]))continue;
  const cx=r.reduce((s,p)=>s+p[0],0)/r.length,cy=r.reduce((s,p)=>s+p[1],0)/r.length,mk=(r,z)=>({sl:false,z,rs:[r.map(p=>[p[0],p[1],z])]});const ps=[];const bin=q.bin;
  if(bin==='1090825'){ // One Vanderbilt: four tapering tiers and a mast
    for(const[k,z]of[[1,33],[.93,110],[.86,190],[.77,265],[.66,330],[.52,369],[.36,395],[.05,427]])ps.push(mk(shrink(r,k,cx,cy),z))}
  else if(bin==='1035787')ps.push(mk(r,h)); // 432 Park
  else if(h>150&&Math.abs(ar)>1500){const k=Math.min(1,Math.sqrt(1300/Math.abs(ar)));ps.push(mk(r,Math.min(42,h*.18)),mk(shrink(r,Math.max(k,.62),cx,cy),h*.72),mk(shrink(r,Math.max(k,.62)*.88,cx,cy),h))}
  else if(h>60){ps.push(mk(r,h-4),mk(shrink(r,.7,cx,cy),h))}
  else ps.push(mk(r,h));
  q.construction_year=q.construction_year||'2018';add(bin,ps,h);nw++}}
log('new buildings',nw,'total',B.length);
// ---- spatial hash of roof polygons
const CS=24,hash=new Map(),K=(i,j)=>i*100003+j;
B.forEach((b,bi)=>{for(const p of b.polys){const o=p.rs[0];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const v of o){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}p.bb=[x0,x1,y0,y1];p.b=bi;for(let i=Math.floor(x0/CS);i<=Math.floor(x1/CS);i++)for(let j=Math.floor(y0/CS);j<=Math.floor(y1/CS);j++){const k=K(i,j);let l=hash.get(k);if(!l)hash.set(k,l=[]);l.push(p)}}});
const q2=[0,0];function hAt(x,y,bi){let own=0,oth=0;const l=hash.get(K(Math.floor(x/CS),Math.floor(y/CS)));if(l)for(const p of l){const b=p.bb;if(x<b[0]||x>b[1]||y<b[2]||y>b[3])continue;const z=p.sl?p.z*.98:p.z;if(p.b===bi?z<=own:z<=oth)continue;if(inR(p.rs[0],x,y)&&!p.rs.slice(1).some(h=>inR(h,x,y)))if(p.b===bi)own=z;else oth=z}q2[0]=own;q2[1]=oth;return q2}
let cnt=[0,0,0,0],skip=0;
B.forEach((b,bi)=>{for(const p of b.polys){p.e=[];for(const r of p.rs){const er=[];for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy)||1,nx=dy/L,ny=-dx/L; // outward for CCW outer in (x,z)
   const zt=Math.max(a[2],c[2]);let base=1e9,ob=1e9;for(const t of L>3?[.12,.5,.88]:[.5]){const x=a[0]+dx*t,y=a[1]+dy*t;const[o]=hAt(x+nx*.35,y+ny*.35,bi);base=Math.min(base,o);const[o2,n2]=hAt(x+nx*.9,y+ny*.9,bi);ob=Math.min(ob,Math.max(n2,o2>o+.5?0:0))}
   let type;if(base>=Math.min(a[2],c[2])-.05&&!p.sl){er.push([3,0]);skip++;cnt[3]++;continue}
   if(ob>zt-.3&&ob<1e9){er.push([3,0]);cnt[3]++;continue}
   if(ob>2){type=2;base=Math.max(base,ob-1)}else{type=1;const mx=a[0]+dx*.5,my=a[1]+dy*.5;for(let d=1.5;d<34;d+=1.5){const x=mx+nx*d,y=my+ny*d;const g=at(x,y);if(d>2){const[o,n]=hAt(x,y,bi);if(n>4||o>zt)break}if(g===2||g===3||g===5||g===4||g===0){type=0;break}}}
   er.push([type,Math.max(0,base)]);cnt[type]++}p.e.push(er)}}});
log('walls front/rear/party/hidden',cnt);
// ---- streets, trees, far boroughs
const nodes=new Map(),N=[];const node=p=>{const k=[Math.round(p[0]/2),Math.round(p[1]/2)];for(const i of[0,-1,1])for(const j of[0,-1,1]){const v=nodes.get((k[0]+i)+','+(k[1]+j));if(v!==undefined)return v}nodes.set(k.join(),N.length);N.push(p);return N.length-1};
const E=[],names=[],nm=new Map();for(const q of J('road.json')){if(!['1','2','10'].includes(q.rw_type))continue;const w=(+q.streetwidth||30)*.3048;if(w<4)continue;for(const ln of q.the_geom.coordinates){let p=ln.map(P);if(!p.some(v=>near(...v)))continue;const a=node(p[0]),b=node(p[p.length-1]);if(a===b)continue;const n=q.full_street_name||'';if(!nm.has(n)){nm.set(n,names.length);names.push(n)}const kk=new Uint8Array(p.length);kk[0]=kk[p.length-1]=1;dp(p,0,p.length-1,.8,kk);E.push([a,b,Math.min(w,30),{FT:1,TF:2}[q.trafdir]||0,q.rw_type==='2'?1:0,nm.get(n),p.filter((_,i)=>kk[i]).slice(1,-1)])}}
log('streets',E.length,N.length);
let trees=[];for(const t of J('trees.json')){const p=P([+t.longitude,+t.latitude]);if(near(...p)&&hAt(p[0],p[1],-1)[1]===0)trees.push([p[0],p[1],Math.min(3,Math.floor((+t.tree_dbh||6)/6)),0])}const st=trees.length;
const lawns=[[P([-73.9750,40.7716]),95],[P([-73.9665,40.7813]),115],[P([-73.9780,40.7690]),55],[P([-73.9560,40.7890]),90],[P([-73.9730,40.7680]),30]];
const cpA=P([-73.9819,40.7681]),step=7.4;for(let z=Z0;z<Z1;z+=step)for(let x=X0;x<X1;x+=step){const px=x+(rnd()-.5)*step*.95,pz=z+(rnd()-.5)*step*.95;if(at(px,pz)!==4)continue;let ok=1;for(const[dx,dz]of[[4,0],[-4,0],[0,4],[0,-4]]){const g=at(px+dx,pz+dz);if(g===2||g===6)ok=0}if(!ok||hAt(px,pz,-1)[1]>0)continue;if(lawns.some(l=>Math.hypot(px-l[0][0],pz-l[0][1])<l[1]))continue;const n=Math.sin(px*.021+1.3)*Math.sin(pz*.017)+Math.sin(px*.05+pz*.031)*.5;if(n<-.55||rnd()<.12)continue;trees.push([px,pz,1+Math.floor(rnd()*3),1])}
log('trees street',st,'park',trees.length-st);
const far=[];for(const q of J('far2.json')){const h=(+q.height_roof||0)*.3048;if(h<8||!q.the_geom)continue;for(const pg of q.the_geom.coordinates){let r=simp(pg[0].slice(0,-1).map(P),1.1);if(r.length<3)continue;const ar=area(r);if(Math.abs(ar)<(h>25?70:150))continue;if(ar<0)r.reverse();if(inMan(...r[0]))continue;far.push([h,r,+q.construction_year||1930])}}far.sort((a,b)=>Math.floor(a[1][0][1]/256)-Math.floor(b[1][0][1]/256)||a[1][0][0]-b[1][0][0]);log('far',far.length);
// ---- write
class Wr{constructor(){this.b=Buffer.alloc(1<<26);this.n=0}u(v){v=Math.round(v);while(v>127){this.b[this.n++]=v&127|128;v=Math.floor(v/128)}this.b[this.n++]=v}i(v){v=Math.round(v);this.u(v>=0?v*2:-v*2-1)}}
const secs={};const sec=(n,fn,into=secs)=>{const w=new Wr;fn(w);into[n]=Buffer.from(w.b.subarray(0,w.n));log(n,w.n,'->',zlib.gzipSync(into[n],{level:9}).length)};
const ring=(w,r,l,s=10)=>{w.u(r.length);for(const p of r){const x=Math.round(p[0]*s),y=Math.round(p[1]*s);w.i(x-l[0]);w.i(y-l[1]);l[0]=x;l[1]=y}};
B.sort((p,q)=>{const a=p.polys[0].rs[0][0],b=q.polys[0].rs[0][0];return Math.floor(a[1]/256)-Math.floor(b[1]/256)||Math.floor(a[0]/256)-Math.floor(b[0]/256)});
/* Like an open-world game, the city comes in two files: what stands within two kilometres of the start, and every tall building (the skyline), in city.bin, which is needed before the first picture; the rest in city2.bin, streamed in once the flight is under way. Each building carries its place in the whole list, so its look (the seed) stays the same whichever file it is in */
const START=[-1,-330],RAD=+(process.env.RAD||2000),TALL=+(process.env.TALL||100),measure=b=>{let h=0,d=1e9;for(const p of b.polys){h=Math.max(h,p.z);for(const v of p.rs[0])d=Math.min(d,Math.hypot(v[0]-START[0],v[1]-START[1]))}return[d,h]},M=B.map(measure);
const NEAR=[],FAR=[];B.forEach((b,i)=>(M[i][0]<RAD||M[i][1]>=TALL?NEAR:FAR).push(i));log('near',NEAR.length,'far',FAR.length,'radius',RAD,'tall',TALL);
const bldSec=(w,L)=>{const l=[0,0];w.u(L.length);let pi=-1;for(const bi of L){const b=B[bi];w.u(bi-pi);pi=bi;w.u(b.st+(b.shop?16:0));w.u(b.fh*20);w.u(b.yr?Math.max(0,b.yr-1800):0);w.u(b.polys.length);for(const p of b.polys){w.u(p.rs.length*2+(p.sl?1:0));w.u(p.z*10);p.rs.forEach((r,ri)=>{ring(w,r,l);r.forEach((v,i)=>{const[t,bs]=p.e[ri][i];w.u(t+(t===3?0:Math.round(bs*10)*4));if(p.sl)w.u(Math.max(0,p.z-v[2])*10)})})}}};
if(process.env.SIZES)for(const[r,t]of[[1500,80],[1500,100],[1500,120],[2000,60],[2000,80],[2000,100],[2000,120],[2000,150],[2500,100]]){const L=[];B.forEach((b,i)=>{if(M[i][0]<r||M[i][1]>=t)L.push(i)});const w=new Wr;bldSec(w,L);log('rule radius',r,'tall',t,'buildings',L.length,'gz',zlib.gzipSync(Buffer.from(w.b.subarray(0,w.n)),{level:9}).length)}
sec('bld',w=>bldSec(w,NEAR));const secs2={};sec('bld',w=>bldSec(w,FAR),secs2);
sec('ground',w=>{const l=[0,0];w.u(ground.length);for(const[c,rs]of ground){w.u(c);w.u(rs.length);for(const r of rs)ring(w,r,l,c===1?4:10)}});
sec('street',w=>{let l=[0,0];w.u(N.length);for(const p of N){const x=Math.round(p[0]*4),y=Math.round(p[1]*4);w.i(x-l[0]);w.i(y-l[1]);l=[x,y]}w.u(E.length);let pa=0;for(const[a,b,wd,d,hw,n,mid]of E){w.i(a-pa);pa=a;w.i(b-a);w.u(wd*4);w.u(d+hw*4);w.u(n);w.u(mid.length);let l=[Math.round(N[a][0]*4),Math.round(N[a][1]*4)];for(const p of mid){const x=Math.round(p[0]*4),y=Math.round(p[1]*4);w.i(x-l[0]);w.i(y-l[1]);l=[x,y]}}const nb=Buffer.from(names.join('\n'));w.u(nb.length);nb.copy(w.b,w.n);w.n+=nb.length});
trees.sort((a,b)=>Math.floor(a[1]/64)-Math.floor(b[1]/64)||a[0]-b[0]);
sec('trees',w=>{let l=[0,0];w.u(trees.length);for(const t of trees){const x=Math.round(t[0]*2),y=Math.round(t[1]*2);w.i(x-l[0]);w.i(y-l[1]);w.u(t[2]+t[3]*4);l=[x,y]}});
sec('far',w=>{const l=[0,0];w.u(far.length);for(const[h,r,y]of far){w.u(h*2);w.u(Math.max(0,y-1800));ring(w,r,l,2)}});
const pack=(secs,file)=>{const head={};let off=0;const parts=[];for(const k in secs){head[k]=[off,secs[k].length];off+=secs[k].length;parts.push(secs[k])}const hj=Buffer.from(JSON.stringify(head).padEnd(512));const all=zlib.gzipSync(Buffer.concat([hj,...parts]),{level:9});fs.writeFileSync(file,all);log(file,(all.length/1e6).toFixed(2),'MB')};pack(secs,process.env.OUT||'../data/city.bin');pack(secs2,(process.env.OUT||'../data/city.bin').replace('city.bin','city2.bin'));
const cs={};for(const b of B)cs[b.st]=(cs[b.st]||0)+1;console.log('styles',cs,'polys',B.reduce((s,b)=>s+b.polys.length,0),'edges',B.reduce((s,b)=>s+b.polys.reduce((q,p)=>q+p.rs.reduce((t,r)=>t+r.length,0),0),0));
