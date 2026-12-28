// The flying Roadster: a hand-measured cage, smoothed by subdivision, with full interior and thrusters.
import{Geo,MAT,T}from'./mesh.js';import{V}from'./gl.js';
const{DIFF,GLASS,PAINT,METAL,GOLD,CLOTH}=MAT;
const P={A0:[0,.500,2.335],A1:[.67,.475,2.225],B0:[0,.768,1.655],B1:[.49,.755,1.63],C:[.884,.812,1.46],E0:[0,.215,2.30],E1:[.715,.205,2.185],W1:[.812,.822,1.40],V1:[.826,.822,1.27],R0:[0,1.168,.345],R1:[.51,1.138,.40],
 a0:[.965,.250,1.875],a1:[.974,.489,1.865],a2:[.967,.684,1.714],a3:[.946,.757,1.48],a4:[.953,.684,1.246],a5:[.953,.489,1.097],a6:[.937,.245,1.085],
 K1:[.905,.752,1.14],K2:[.920,.704,.92],K3:[.906,.782,.28],K4:[.887,.868,-.40],K5:[.880,.913,-1.0],K6:[.876,.944,-1.48],K7:[.868,.936,-1.92],K8:[.848,.920,-2.172],K9:[.862,.832,-2.186],
 M2:[.955,.47,.92],M3:[.958,.50,.28],M4:[.965,.54,-.40],L2:[.934,.238,.92],L3:[.936,.264,.28],L4:[.944,.318,-.42],
 b0:[.966,.415,-1.066],b1:[.983,.575,-1.118],b2:[.977,.726,-1.270],b3:[.962,.783,-1.48],b4:[.984,.726,-1.690],b5:[.994,.575,-1.842],G1:[.945,.700,-2.005],
 W2:[.838,.806,.80],W3:[.822,.842,.24],W4:[.782,.914,-.36],W5:[.705,.985,-.80],Wt:[.556,1.079,-1.055],U3:[.570,1.118,-.56],
 Q0:[0,1.186,-.506],Q1:[.519,1.150,-.500],H1:[.492,1.106,-1.10],H2:[.453,1.036,-1.52],H3:[.425,.980,-1.85],H4:[.385,.924,-2.150],X0:[0,1.090,-1.46],X1:[.462,1.066,-1.45],X2:[.263,.908,-1.84],X3:[0,.914,-1.86],
 Y0:[0,.920,-2.196],Z0:[0,.832,-2.210],Z1:[.42,.832,-2.206],g0:[0,.655,-2.075],g1:[.42,.655,-2.07],g2:[.80,.672,-2.045],j1:[.985,.36,-1.93],j2:[.735,.345,-2.075],
 s1:[.90,.135,1.07],s3:[.912,.128,.28],s4:[.915,.128,-.42],s5:[.925,.135,-1.05],E3:[.99,.232,1.86],e0:[0,.175,2.35],e1:[.745,.175,2.225],e3:[.995,.205,1.87],f0:[0,.115,1.95],f1:[.72,.115,1.92]};
const p='p',g='g',k='k',F=[[p,'A0','A1','B1','B0'],[p,'A1','C','W1','B1'],[p,'A1','E1','a0','a1'],[p,'A1','a1','a2','C'],[p,'C','a2','a3'],[p,'C','a3','a4','K1'],[p,'K1','a4','a5','K2'],[p,'K2','a5','M2'],[p,'a5','a6','L2','M2'],[p,'K2','M2','M3','K3'],[p,'M2','L2','L3','M3'],[p,'K3','M3','M4','K4'],[p,'M3','L3','L4','M4'],[p,'K4','M4','b1','K5'],[p,'M4','L4','b0','b1'],[p,'K5','b1','b2'],[p,'K5','b2','b3','K6'],[p,'K6','b3','b4','K7'],[p,'K7','b4','G1','K9','K8'],[p,'b4','b5','G1'],
 [p,'W1','C','K1','V1'],[p,'V1','K1','K2','W2'],[p,'W2','K2','K3','W3'],[p,'W3','K3','K4','W4'],[p,'W4','K4','K5','W5'],[p,'Wt','W5','K5','K6','H2'],[p,'H1','Wt','H2'],[p,'H2','K6','K7','H3'],[p,'H3','K7','K8','H4'],[p,'Q1','U3','Wt','H1'],[p,'U3','W4x','W5','Wt'],
 [p,'Q1','H1','X1'],[p,'X1','H1','H2'],[p,'X1','H2','H3','X2'],[p,'X2','H3','H4'],[p,'X3','X2','H4','Y0'],[p,'Z0','Z1','g1','g0'],[p,'Z1','K9','G1','g2','g1'],
 [k,'A0','E0','E1','A1'],[k,'Y0','H4','Z1','Z0'],[k,'H4','K8','K9','Z1'],[k,'b5','j1','j2','g2','G1'],[k,'a6','s1','L2'],[k,'L2','s1','s3','L3'],[k,'L3','s3','s4','L4'],[k,'L4','s4','s5','b0'],[k,'E0','e0','e1','E1'],[k,'E1','e1','e3','a0'],[k,'e0','f0','f1','e1'],
 [g,'X0','X1','X2','X3']].filter(f=>!f.includes('W4x'));
// sharpness by edge; anything not listed is smooth
const CR={};const cr=(s,...l)=>{for(let i=0;i<l.length-1;i++)CR[[l[i],l[i+1]].sort().join()]=s};
cr(9,'A1','B1');cr(9,'A1','C');cr(2.6,'C','W1','B1','B0');cr(9,'A0','A1','E1','a0');cr(2.4,'C','K1','K2','K3','K4','K5','K6','K7','K8');cr(3,'Q1','H1','H2','H3','H4');cr(9,'K8','K9','G1','b5');cr(9,'K9','Z1','Z0');cr(9,'g0','g1','g2','G1');cr(9,'Y0','H4','K8');cr(9,'Q1','X1','X2','X3');cr(3,'X2','H4');cr(9,'L2','L3','L4','b0');cr(9,'a6','L2');cr(2,'U3','Wt','H1');cr(1.5,'Wt','H2');cr(9,'E0','E1');cr(3,'e0','e1','e3');cr(1.2,'A1','a1');cr(3,'j1','j2');cr(2,'V1','W2','W3','W4','W5','Wt');
function subdivide(levels){const vs=[],id={};const vid=(n,s)=>{const q=P[n];if(!q)throw new Error('cage '+n);const key=q[0]===0?n:n+s;if(id[key]===undefined){id[key]=vs.length;vs.push([q[0]*s,q[1],q[2]])}return id[key]};let f=[];const sh=new Map();const ek=(a,b)=>a<b?a*1e6+b:b*1e6+a;
 for(const s of[1,-1])for(const[m,...l]of F){let q=l.map(n=>vid(n,s));for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],c=CR[[a,b].sort().join()];if(c)sh.set(ek(q[i],q[(i+1)%l.length]),c)}if(s<0)q.reverse();f.push([m,q])}
 let v=vs;for(let L=0;L<levels;L++){const nv=v.map(()=>null),E=new Map(),fp=[];const vf=v.map(()=>[]),ve=v.map(()=>[]);const out=[];
  for(const[m,q]of f){const c=[0,0,0];for(const i of q)for(let k=0;k<3;k++)c[k]+=v[i][k]/q.length;fp.push(c)}
  f.forEach(([m,q],fi)=>{q.forEach((a,i)=>{const b=q[(i+1)%q.length],k=ek(a,b);let e=E.get(k);if(!e){E.set(k,e={a,b,f:[],s:sh.get(k)||0});ve[a].push(e);ve[b].push(e)}e.f.push(fi);vf[a].push(fi)})});
  const base=v.length,all=[...v];fp.forEach(c=>all.push(c));const ei=new Map();let n=all.length;const nsh=new Map();
  for(const[k,e]of E){const A=v[e.a],B=v[e.b],mid=V.mul(V.add(A,B),.5);if(e.f.length<2)e.s=99;let r=mid;if(e.s<1&&e.f.length===2){const sm=V.mul(V.add(V.add(A,B),V.add(fp[e.f[0]],fp[e.f[1]])),.25);r=V.mix(sm,mid,Math.max(0,e.s))}e.i=n++;all.push(r);if(e.s>1){nsh.set(ek(e.a,e.i),e.s-1);nsh.set(ek(e.i,e.b),e.s-1)}}
  v.forEach((p0,i)=>{const es=ve[i],cz=es.filter(e=>e.s>0),nE=es.length;let sm=p0;if(es.every(e=>e.f.length===2)){let Fq=[0,0,0],Rq=[0,0,0];for(const x of vf[i])Fq=V.add(Fq,V.mul(fp[x],1/vf[i].length));for(const e of es)Rq=V.add(Rq,V.mul(V.add(v[e.a],v[e.b]),.5/nE));sm=V.mul(V.add(V.add(Fq,V.mul(Rq,2)),V.mul(p0,nE-3)),1/nE)}let r;if(cz.length<2)r=sm;else if(cz.length===2){const o=cz.map(e=>v[e.a===i?e.b:e.a]);const c=V.add(V.mul(p0,.75),V.mul(V.add(o[0],o[1]),.125));const t=Math.min(1,(cz[0].s+cz[1].s)/2);r=V.mix(sm,c,t)}else{const t=Math.min(1,cz.reduce((a,e)=>a+e.s,0)/cz.length);r=V.mix(sm,p0,t)}all[i]=r});
  f.forEach(([m,q],fi)=>{q.forEach((a,i)=>{const b=q[(i+1)%q.length],z=q[(i+q.length-1)%q.length];out.push([m,[a,E.get(ek(a,b)).i,base+fi,E.get(ek(z,a)).i]])})});v=all;f=out;sh.clear();for(const[k,s]of nsh)sh.set(k,s)}
 return{v,f}}
const PAINT_={mat:PAINT,col:[.80,.805,.81],ro:.22,tint:0,em:0},BLK={mat:DIFF,col:[.014,.014,.015],ro:.42,tint:0,em:0},GBLK={mat:PAINT,col:[.008,.008,.009],ro:.34,tint:0,em:0},CARB={mat:DIFF,col:[.022,.022,.024],ro:.36,tint:20,em:0},LEATH={mat:CLOTH,col:[.70,.69,.66],ro:.6,tint:21,em:0},DARK={mat:CLOTH,col:[.030,.030,.032],ro:.7,tint:0,em:0};
function skin(o,m,want){const{v,f}=m;const fn=f.map(([,q])=>V.norm(V.cross(V.sub(v[q[2]],v[q[0]]),V.sub(v[q[3]],v[q[1]]))));const vf=v.map(()=>[]);f.forEach(([,q],i)=>q.forEach(a=>vf[a].push(i)));const cs=Math.cos(.6);const seen=new Map();
 f.forEach(([mt,q],i)=>{if(mt!==want)return;const id=q.map(a=>{let n=[0,0,0];for(const j of vf[a])if(f[j][0]===mt&&V.dot(fn[j],fn[i])>cs)n=V.add(n,fn[j]);n=V.norm(n);const k=a+'|'+n.map(x=>Math.round(x*60)).join();let r=seen.get(k);if(r===undefined){r=o.v(v[a],n);seen.set(k,r)}return r});o.tri(id[0],id[1],id[2]);o.tri(id[0],id[2],id[3])})}
const box=(o,s,c,z)=>o.set(s).box(c,z);
// rounded slab used for seats and pads
const pad=(o,c,s,r,rot=0,n=6)=>{const ct=Math.cos(rot),st=Math.sin(rot),h=[s[0]/2,s[1]/2,s[2]/2];const N=n*2;const face=(u,w,d,sg)=>{const id=[];for(let i=0;i<=N;i++){id.push([]);for(let j=0;j<=N;j++){const q=[0,0,0];const f=t=>{const x=t/N*2-1;return Math.sign(x)*Math.pow(Math.abs(x),.72)};q[u]=f(i)*h[u];q[w]=f(j)*h[w];q[d]=sg*h[d];const inn=q.map((x,k)=>Math.sign(x)*Math.max(0,Math.abs(x)-0>h[k]-r?h[k]-r:Math.abs(x)));const dl=V.norm(V.sub(q,inn));const b=V.mad(inn,dl,r);const crown=1;id[i].push(o.v([c[0]+b[0]*crown,c[1]+ct*b[1]-st*b[2],c[2]+st*b[1]+ct*b[2]],[dl[0],ct*dl[1]-st*dl[2],st*dl[1]+ct*dl[2]],[i/N,j/N]))}}for(let i=0;i<N;i++)for(let j=0;j<N;j++){o.tri(id[i][j],id[i+1][j],id[i+1][j+1]);o.tri(id[i][j],id[i+1][j+1],id[i][j+1])}};for(const sg of[1,-1]){face(0,1,2,sg);face(1,2,0,sg);face(2,0,1,sg)}};
const tube=(o,pts,r,s=8,closed=false)=>{const N=pts.length;const R=[];for(let i=0;i<N;i++){const a=pts[closed?(i+N-1)%N:Math.max(0,i-1)],b=pts[closed?(i+1)%N:Math.min(N-1,i+1)],d=V.norm(V.sub(b,a)),u=V.norm(V.cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),w=V.cross(d,u);const row=[];for(let k=0;k<s;k++){const t=k/s*6.28318,n=V.add(V.mul(u,Math.cos(t)),V.mul(w,Math.sin(t)));row.push(o.v(V.mad(pts[i],n,typeof r==='function'?r(i/(N-1)):r),n))}R.push(row)}for(let i=0;i<(closed?N:N-1);i++)for(let k=0;k<s;k++){const a=R[i],b=R[(i+1)%N],k1=(k+1)%s;o.tri(a[k],b[k],b[k1]);o.tri(a[k],b[k1],a[k1])}};
const ring=(o,c,ax,R,r,s=32,q=8)=>{const u=V.norm(V.cross(Math.abs(ax[1])>.9?[1,0,0]:[0,1,0],ax)),w=V.cross(ax,u);tube(o,Array.from({length:s},(_,i)=>{const t=i/s*6.28318;return V.add(c,V.add(V.mul(u,Math.cos(t)*R),V.mul(w,Math.sin(t)*R)))}),r,q,true)};
export const NOZ=[[.60,.10,1.0],[-.60,.10,1.0],[.60,.10,-.92],[-.60,.10,-.92]],RN=[-.372,-.124,.124,.372];
export function buildCar(lv=4){const m=subdivide(lv);const rim=(()=>{const E=new Map();for(const[,q]of m.f)q.forEach((a,i)=>{const b=q[(i+1)%q.length],k=a<b?a+','+b:b+','+a;E.set(k,E.has(k)?0:[a,b])});return[...E.values()].filter(Boolean)})();const body=new Geo();body.set(PAINT_);skin(body,m,'p');body.set(GBLK);skin(body,m,'k');
 // copper glass, drawn in the see-through pass
 const gl_=new Geo();gl_.set({mat:GLASS,col:[.30,.17,.09],ro:.02});skin(gl_,m,'g');
 const pane=(a,b,c,d,bow,nu=16,nv=14)=>{const id=[];for(let i=0;i<=nu;i++){id.push([]);for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv;const q=V.mix(V.mix(a,b,u),V.mix(d,c,u),v);const w=16*u*(1-u)*v*(1-v)*.5+4*u*(1-u)*.5;id[i].push(V.add(q,V.mul(bow,w)))}}const at=(i,j)=>id[Math.max(0,Math.min(nu,i))][Math.max(0,Math.min(nv,j))];const ix=id.map((r,i)=>r.map((q,j)=>gl_.v(q,V.norm(V.cross(V.sub(at(i+1,j),at(i-1,j)),V.sub(at(i,j+1),at(i,j-1)))),[i/nu,j/nv])));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){gl_.tri(ix[i][j],ix[i+1][j],ix[i+1][j+1]);gl_.tri(ix[i][j],ix[i+1][j+1],ix[i][j+1])}};
 const wl=[-.812,.822,1.40],wr=[.812,.822,1.40],tl=[-.51,1.138,.40],tr=[.51,1.138,.40];pane(wl,wr,tr,tl,[0,-.012,.27]);
 const o=body;// ---- windscreen frame and header
 const bowed=(u,v)=>{const q=V.mix(V.mix(wl,wr,u),V.mix(tl,tr,u),v),w=4*u*(1-u)*.5;return V.add(q,V.mul([0,-.012,.27],w))};
 o.set(GBLK);for(const u of[0,1])tube(o,Array.from({length:21},(_,i)=>bowed(u,i/20)),.0105,12);o.set(BLK);tube(o,Array.from({length:21},(_,i)=>bowed(i/20,1)),.0095,10);o.set(GBLK);tube(o,Array.from({length:21},(_,i)=>V.add(bowed(i/20,1),[0,.005,-.008])),.0075,10);o.set(BLK);tube(o,Array.from({length:21},(_,i)=>V.add(bowed(i/20,.0),[0,-.006,.0])),.018,8);
 // cowl fills the gap between bonnet and glass
 for(let i=0;i<20;i++){const a=bowed(i/20,0),b=bowed((i+1)/20,0),xs=x=>Math.abs(x)<.49?[x,.758+.010*(1-(x/.49)**2),1.655-.025*Math.abs(x/.49)]:[x,.758+(Math.abs(x)-.49)*.19,1.63-(Math.abs(x)-.49)*.72];o.set(BLK).quad(xs(a[0]),xs(b[0]),b,a)}
 // ---- nose light, headlights, grille
 o.set({mat:DIFF,col:[1,.98,.95],em:3.2,ro:.3,tint:0});for(let i=0;i<24;i++){const f=t=>{const x=(t*2-1)*.66;return[x,.478+.022*(1-(x/.67)**2)-.012,2.236+.105*(1-(x/.67)**2)+.004]};const a=f(i/24),b=f((i+1)/24);o.quad(V.add(a,[0,-.012,0]),V.add(b,[0,-.012,0]),b,a)}
 for(const s of[1,-1]){const A=[.67*s,.475,2.225],B=[.49*s,.755,1.63],C=[.884*s,.812,1.46];const L=(u,v)=>V.add(V.add(V.mul(A,1-u-v),V.add(V.mul(B,u),V.mul(C,v))),[0,.006,.004]);o.set({mat:GLASS,col:[.42,.43,.44],ro:.04,em:1.1});const q=[L(.10,.08),L(.08,.26),L(.26,.24),L(.27,.09)];s>0?o.quad(q[0],q[1],q[2],q[3]):o.quad(q[3],q[2],q[1],q[0]);
  // side blade lamp behind the front wheel
  o.set(GBLK).quad([.928*s,.662,1.06],[.934*s,.640,.80],[.930*s,.678,.78],[.922*s,.700,1.02]);o.set({mat:DIFF,col:[1,.22,.04],em:1.4,ro:.4}).box([.932*s,.668,.97],[.006,.018,.10])}
 o.set(BLK);for(let i=0;i<3;i++)o.box([0,.27+i*.05,2.245-i*.0],[1.22,.012,.05]);
 // ---- tail: light bar, plate, diffuser, nozzles, fans
 o.set({mat:DIFF,col:[1,.018,.012],em:5.5,ro:.4});for(let i=0;i<24;i++){const f=t=>{const x=(t*2-1)*.80;return[x,.884,-2.2135+.022*(x/.8)**4]};const a=f(i/24),b=f((i+1)/24);o.quad(b,a,V.add(a,[0,.020,.001]),V.add(b,[0,.020,.001]))}
 for(const s of[1,-1]){o.box([.93*s,.655,-1.99],[.05,.012,.06]);o.box([.66*s,.60,-2.082],[.2,.010,.012])}
 // number plate on its own bracket, clear of the sloping tail
 o.set({...BLK,em:0});o.box([0,.705,-2.135],[.20,.07,.075]);o.push([1,0,0,0,0,.94,-.341,0,0,.341,.94,0,0,.736,-2.186,1]);o.box([0,0,.008],[.345,.18,.008]);o.set({mat:DIFF,col:[.66,.66,.63],ro:.45,em:0,tint:22});o.box([0,0,0],[.33,.165,.010]);o.pop();o.set(BLK);
 o.box([0,.575,-2.02],[1.30,.10,.24]);o.box([0,.50,-1.99],[1.10,.14,.18]);for(const s of[1,-1]){o.push([1,0,0,0,0,1,0,0,0,0,1,0,.64*s,.35,-1.98,1]);o.box([0,0,0],[.045,.42,.34]);o.pop();o.bar([.50*s,.62,-2.12],[.64*s,.52,-2.13],.024,6);o.bar([.64*s,.52,-2.13],[.64*s,.18,-2.12],.024,6);o.bar([.64*s,.18,-2.12],[.52*s,.10,-2.10],.024,6)}o.bar([-.50,.62,-2.12],[.50,.62,-2.12],.024,6);o.bar([-.52,.10,-2.10],[.52,.10,-2.10],.03,6);o.box([0,.12,-1.75],[1.24,.05,.72]);
 for(const x of RN){o.push([1,0,0,0,0,0,-1,0,0,1,0,0,x,.50,-2.085,1]);o.set({mat:GOLD,col:[.62,.42,.2],ro:.16});o.lathe([0,0,0],[[.030,-.06],[.046,.028],[.056,.030],[.056,0]],24);o.set({mat:DIFF,col:[.01,.01,.01],ro:.8});o.lathe([0,0,0],[[.034,-.05],[0,-.05]],16);o.pop();
  o.set(BLK);o.box([x-.124,.33,-1.99],[.018,.24,.26]);o.push([1,0,0,0,0,0,-1,0,0,1,0,0,x,.33,-2.0,1]);o.set({mat:METAL,col:[.10,.10,.105],ro:.4});o.lathe([0,0,0],[[.105,.05],[.095,.0],[.095,-.05]],24);o.set({mat:DIFF,col:[.03,.03,.032],ro:.5,tint:24});for(let b=0;b<9;b++){const a=b/9*6.283;o.bar([.02*Math.cos(a),0,.02*Math.sin(a)],[.092*Math.cos(a+.2),.02,.092*Math.sin(a+.2)],.014,4)}o.set({tint:0,col:[.12,.12,.12]});o.lathe([0,.02,0],[[.03,0],[.015,.03],[0,.035]],12);o.pop()}o.set(BLK);o.box([.496,.33,-1.99],[.018,.24,.26]);
 // ---- wing
 const wing=o;const sec=[[0,0],[.05,.022],[.14,.030],[.26,.016],[.33,.0],[.26,-.004],[.14,-.006],[.05,-.010]];const tilt=-.14;for(const[x0,x1,st]of[[-.905,.905,{mat:GOLD,col:[.62,.40,.2],ro:.2,tint:0,em:0}]]){o.set(st);const f=(x,[c,h])=>[x,1.085+h*Math.cos(tilt)-c*Math.sin(tilt)+.012*(1-(x/.9)**2),-1.99-c*Math.cos(tilt)-h*Math.sin(tilt)];const n=24;for(let i=0;i<n;i++)for(let j=0;j<8;j++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,s0=sec[j],s1=sec[(j+1)%8];o.set(j<4?st:CARB);const nn=V.norm(V.cross(V.sub(f(b,s0),f(a,s0)),V.sub(f(a,s1),f(a,s0)))).map(v=>-v);const q=[f(a,s0),f(a,s1),f(b,s1),f(b,s0)].map(z=>o.v(z,nn));o.tri(q[0],q[2],q[1]);o.tri(q[0],q[3],q[2])}}
 for(const s of[1,-1]){o.set(PAINT_);const q=[[.90,1.115,-1.97],[.90,1.12,-2.34],[.985,.80,-2.30],[.975,.86,-2.03]];for(const w of[0,.012]){const r=q.map(z=>[(z[0]+w)*s,z[1],z[2]]);(w>0)===(s>0)?o.quad(r[0],r[3],r[2],r[1]):o.quad(r[0],r[1],r[2],r[3])}for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];o.quad([a[0]*s,a[1],a[2]],[(a[0]+.012)*s,a[1],a[2]],[(b[0]+.012)*s,b[1],b[2]],[b[0]*s,b[1],b[2]])}o.set(BLK);o.bar([.45*s,.90,-2.08],[.45*s,1.09,-2.12],.013,8);o.bar([.45*s,.90,-2.15],[.45*s,1.09,-2.13],.010,8);o.box([.45*s,.915,-2.11],[.05,.02,.13])}
 // ---- floor and thruster nozzles
 o.set(CARB);o.quad([-.92,.125,-1.05],[.92,.125,-1.05],[.92,.12,1.07],[-.92,.12,1.07]);o.quad([-.62,.12,1.05],[.62,.12,1.05],[.72,.115,1.95],[-.72,.115,1.95]);o.quad([-.60,.125,-1.8],[.60,.125,-1.8],[.6,.125,-1.0],[-.6,.125,-1.0]);
 for(const[x,y,z]of NOZ){o.set({mat:GOLD,col:[.62,.42,.2],ro:.18});o.lathe([x,y-.02,z],[[.040,.05],[.062,0],[.098,-.055],[.106,-.055],[.104,.0],[.05,.05]],28);o.set({mat:METAL,col:[.12,.12,.12],ro:.4});o.lathe([x,y+.015,z],[[.15,.0],[.15,-.02],[.09,-.03]],24)}
 // ---- wheel wells
 for(const s of[1,-1])for(const[z,y,r]of[[1.48,.35,.402],[-1.48,.365,.412]]){o.set({mat:DIFF,col:[.008,.008,.008],ro:.95,tint:0,em:0});o.push([0,0,1,0,s,0,0,0,0,s,0,0,0,y,z,1]);const x0=.58;o.lathe([0,0,0],[[r+.03,x0],[.05,x0]],40);o.pop();
  // the liner grows from the body's own arch edge, so it can never show through the fender
  for(const[a,b]of rim){const A=m.v[a],B=m.v[b];if(A[0]*s<.75||B[0]*s<.75||Math.hypot(A[1]-y,A[2]-z)>r+.06||Math.hypot(B[1]-y,B[2]-z)>r+.06)continue;const nA=V.norm([0,y-A[1],z-A[2]]),nB=V.norm([0,y-B[1],z-B[2]]);const i=[o.v(A,nA),o.v(B,nB),o.v([x0*s,B[1],B[2]],nB),o.v([x0*s,A[1],A[2]],nA)];o.tri(i[0],i[1],i[2]);o.tri(i[0],i[2],i[3])}}
 // ---- wheels
 const wheels=[];for(const[r,w]of[[.350,.265],[.365,.325]]){const q=new Geo();const N=48;q.set({mat:DIFF,col:[.016,.016,.017],ro:.82,tint:23});q.lathe([0,0,0],[[r*.755,-w],[r*.93,-w-.0],[r*.985,-w+.02],[r,-w+.05],[r,-.05],[r*.985,-.02],[r*.93,.0],[r*.80,.004],[r*.755,-.006]],64);q.set({mat:METAL,col:[.20,.20,.21],ro:.35,tint:0});q.lathe([0,0,0],[[r*.755,-.006],[r*.735,-.012],[r*.725,-w+.02]],64);
  q.set({mat:PAINT,col:[.72,.72,.73],ro:.3});q.lathe([0,0,0],[[r*.735,-.014],[r*.70,-.022],[r*.30,-.030],[r*.16,-.028]],64);
  for(let i=0;i<6;i++){const a=i/6*6.28318;const u=[Math.cos(a),0,Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)];const at=(rr,tt,y)=>[u[0]*rr*r+t[0]*tt*r,y,u[2]*rr*r+t[2]*tt*r];q.set({mat:PAINT,col:[.010,.010,.011],ro:.2});const pr=[[.10,.085],[.30,.062],[.52,.092],[.725,.150]];for(let k=0;k<3;k++){const[r0,w0]=pr[k],[r1,w1]=pr[k+1];const y0=.004-k*.004,y1=.004-(k+1)*.004;q.quad(at(r0,-w0,y0-.014),at(r0,0,y0+.002),at(r1,0,y1+.002),at(r1,-w1,y1-.014));q.quad(at(r0,0,y0+.002),at(r0,w0,y0-.014),at(r1,w1,y1-.014),at(r1,0,y1+.002));q.quad(at(r0,w0,y0-.014),at(r0,w0,-.045),at(r1,w1,-.045),at(r1,w1,y1-.014));q.quad(at(r1,-w1,y1-.014),at(r1,-w1,-.045),at(r0,-w0,-.045),at(r0,-w0,y0-.014))}}
  q.set({mat:PAINT,col:[.012,.012,.012],ro:.25});q.lathe([0,0,0],[[r*.17,-.02],[r*.15,.006],[r*.06,.009],[0,.009]],24);q.set({mat:METAL,col:[.35,.35,.36],ro:.35});q.lathe([0,0,0],[[r*.66,-.10],[r*.2,-.10]],40);wheels.push(q)}
 // ---- cabin
 const c=body;c.set(DARK);c.box([0,.15,.25],[1.62,.03,1.95]);
 // door inner panels
 for(const s of[1,-1]){const top=[[1.22,.80],[.80,.785],[.24,.822],[-.36,.892],[-.72,.95]];for(let i=0;i<4;i++){const[z0,y0]=top[i],[z1,y1]=top[i+1];const xo=.80-(i>2?.06:0),xo0=.80-(i>3?.06:0);const a=[xo0*s,y0,z0],b=[xo*s,y1,z1],d=[.76*s,.52,z1],e=[.76*s,.52,z0],h=[.72*s,.17,z1],j=[.72*s,.17,z0];c.set(DARK);s>0?c.quad(b,a,e,d):c.quad(a,b,d,e);c.set({...LEATH,col:[.055,.055,.06]});s>0?c.quad(d,e,j,h):c.quad(e,d,h,j)}
  c.set({mat:DIFF,col:[1,.03,.02],em:2.6,ro:.5});c.bar([.752*s,.555,1.10],[.742*s,.60,-.35],.0045,6);c.set({...LEATH,col:[.10,.098,.094]});pad(c,[.70*s,.50,.12],[.11,.055,.62],.022,-.03);
  c.set({mat:METAL,col:[.34,.33,.32],ro:.36,tint:0});c.bar([.775*s,.640,.98],[.768*s,.672,-.25],.0042,8);c.set({mat:METAL,col:[.20,.20,.205],ro:.35});tube(c,[[.755*s,.585,.52],[.712*s,.590,.50],[.706*s,.592,.40],[.712*s,.594,.30],[.752*s,.592,.28]],.0095,12);c.set({mat:GLASS,col:[.012,.012,.013],ro:.1});for(let i=0;i<3;i++)c.box([.695*s,.530,.30+i*.045],[.034,.006,.032]);
  c.push([0,0,1,0,-s,0,0,0,0,-s,0,0,.728*s,.335,.86,1]);c.set({mat:METAL,col:[.16,.16,.165],ro:.4});c.lathe([0,0,0],[[.094,-.01],[.094,.010],[.086,.013],[.084,.006]],36);c.set({mat:DIFF,col:[.018,.018,.019],ro:.7,tint:20});c.lathe([0,0,0],[[.084,.006],[.04,.012],[0,.013]],36);c.pop();c.set(DARK);pad(c,[.715*s,.285,.22],[.045,.17,.66],.022);c.set({mat:CLOTH,col:[.20,.19,.18],ro:.7,tint:0});for(let i=0;i<40;i++)c.box([.690*s,.372,-.08+i*.0152],[.0018,.0016,.0085]);c.set(CARB);
  // sill tops where the windows drop
  const wls=[[.826,.822,1.27],[.838,.806,.80],[.822,.842,.24],[.782,.914,-.36],[.705,.985,-.80],[.556,1.079,-1.055]],inn=[[.79,.80,1.22],[.80,.785,.80],[.80,.822,.24],[.74,.892,-.36],[.66,.95,-.72],[.52,1.05,-1.0]];for(let i=0;i<5;i++){const a=[wls[i][0]*s,wls[i][1],wls[i][2]],b=[wls[i+1][0]*s,wls[i+1][1],wls[i+1][2]],d=[inn[i+1][0]*s,inn[i+1][1],inn[i+1][2]],e=[inn[i][0]*s,inn[i][1],inn[i][2]];c.set(BLK);s>0?c.quad(a,b,d,e):c.quad(b,a,e,d)}}
 // dashboard: white shelf, dark face, light line
 const dash=(x,k)=>[[x,.775,1.42],[x,.800,1.05],[x,.775,.86],[x,.735,.80],[x,.66,.82],[x,.42,.98],[x,.18,1.10]][k];for(let i=0;i<16;i++)for(let k2=0;k2<6;k2++){const x0=-.80+i*.1,x1=x0+.1;c.set(k2<2?DARK:{...LEATH,col:k2<4?[.075,.073,.070]:[.040,.040,.042]});c.quad(dash(x0,k2+1),dash(x1,k2+1),dash(x1,k2),dash(x0,k2))}
 c.set({mat:METAL,col:[.34,.33,.31],ro:.38,tint:0});c.box([0,.722,.8005],[1.56,.007,.006]);c.set({mat:DIFF,col:[1,.93,.85],em:.9,ro:.5});c.box([0,.7155,.8015],[1.55,.0022,.004]);
 // one long air slot with slats, stitching along the top roll, passenger tray, defroster slots
 c.set(BLK);c.box([0,.698,.8045],[1.44,.026,.012]);c.set({mat:METAL,col:[.05,.05,.052],ro:.45});for(let i=0;i<3;i++)c.box([0,.690+i*.008,.798],[1.43,.0016,.012]);for(let i=0;i<9;i++)c.box([-.68+i*.17,.698,.7985],[.004,.022,.010]);
 c.set({mat:CLOTH,col:[.20,.19,.18],ro:.7});for(let i=0;i<104;i++)c.box([-.77+i*.01495,.7805,.8755],[.0085,.0016,.0018]);
 c.set(DARK);pad(c,[-.42,.565,.862],[.60,.17,.035],.03,.45);c.set({mat:METAL,col:[.30,.30,.30],ro:.35});c.box([-.42,.640,.822],[.10,.008,.010]);
 c.set(BLK);for(let i=0;i<44;i++)c.box([-.66+i*.0307,.7925,1.20],[.020,.003,.05]);
 // centre screen
 c.push([1,0,0,0,0,.94,-.34,0,0,.34,.94,0,0,.665,.735,1]);c.set({mat:DIFF,col:[.02,.02,.022],ro:.3,tint:0});c.box([0,0,0],[.40,.245,.014]);c.set({mat:METAL,col:[.26,.26,.27],ro:.32});for(const e of[1,-1]){c.box([0,.1235*e,0],[.404,.0035,.017]);c.box([.2015*e,0,0],[.0035,.249,.017])}c.set({mat:DIFF,col:[.030,.030,.032],ro:.55});c.box([0,0,.012],[.30,.165,.012]);for(let i=0;i<9;i++)c.box([0,-.064+i*.016,.0195],[.26,.0045,.004]);c.box([0,0,.028],[.095,.095,.022]);c.set({mat:GLASS,col:[.02,.03,.04],ro:.05,tint:25,em:1.6});c.quad([.19,-.112,-.0095],[-.19,-.112,-.0095],[-.19,.112,-.0095],[.19,.112,-.0095]);c.pop();c.set({mat:METAL,col:[.09,.09,.095],ro:.4,tint:0,em:0});c.bar([0,.66,.765],[0,.60,.90],.026,14);
 // console
 c.set(DARK);pad(c,[0,.36,.12],[.24,.34,1.25],.05);c.set(LEATH);pad(c,[0,.545,-.12],[.20,.05,.50],.022);c.set({mat:GLASS,col:[.012,.012,.013],ro:.08,tint:0});c.box([0,.54,.42],[.16,.012,.30]);
 // seats
 for(const s of[1,-1]){const x=.385*s;const back=.47;c.push([1,0,0,0,0,1,0,0,0,0,1,0,0,-.050,-.01,1]);c.set(LEATH);pad(c,[x,.265,.12],[.42,.14,.56],.06,.10);for(const e of[1,-1]){c.set(LEATH);pad(c,[x+.215*e,.32,.10],[.085,.18,.54],.04,.10)}c.set(LEATH);pad(c,[x,.600,-.345],[.40,.64,.13],.06,-back);for(const e of[1,-1])pad(c,[x+.21*e,.585,-.315],[.085,.56,.17],.04,-back);pad(c,[x,.945,-.520],[.30,.20,.11],.05,-back+.06);c.set(DARK);pad(c,[x,.56,-.43],[.50,.80,.07],.03,-back);
  c.pop()}
 // yoke
 {const s=1,x=.385;c.push([1,0,0,0,0,.90,-.436,0,0,.436,.90,0,x,.655,.392,1]);c.set({...LEATH,col:[.034,.034,.036],ro:.5});const pts=[[-.186,.060,0],[-.200,.0,0],[-.186,-.07,0],[-.12,-.10,0],[-.05,-.105,0],[.05,-.105,0],[.12,-.10,0],[.186,-.07,0],[.200,.0,0],[.186,.060,0]];tube(c,pts,.0165,14);c.set({mat:METAL,col:[.32,.32,.33],ro:.35,tint:0});for(const e of[1,-1])c.box([.103*e,-.060,-.009],[.040,.012,.006]);c.set(DARK);pad(c,[0,-.035,.012],[.17,.10,.05],.024);for(const e of[1,-1]){c.bar([.07*e,-.03,.01],[.172*e,-.01,0],.013,6)}c.bar([0,-.035,.02],[0,-.20,.459],.026,16);c.set(DARK);pad(c,[0,-.115,.235],[.105,.085,.30],.03,.37);c.set({mat:PAINT,col:[.012,.012,.013],ro:.22,tint:0});for(const e of[1,-1])c.bar([.03*e,-.045,.075],[.155*e,-.028,.062],.0065,8);c.pop()}
 // Two recessed seats, with a footwell between the two front seat backs.
 c.set(DARK);c.box([0,.19,-1.04],[1.32,.06,.94]);c.box([0,.62,-1.46],[1,.92,.06]);
 for(const s of [-1,1]){
   c.quad([.47*s,1.07,-1.45],[.52*s,1.15,-.5],[.65*s,.18,-.45],[.54*s,.18,-1.48]);

 }
 for(const offset of [-.285,.285]){
 c.push([1,0,0,0,0,1,0,0,0,0,1,0,offset,0,0,1]);
 c.set({...LEATH,col:[.032,.021,.023]});
 pad(c,[0,.477,-1.025],[.52,.155,.5],.065);
 pad(c,[0,.83,-1.331],[.52,.72,.135],.058,-.12);
 pad(c,[0,1.19,-1.383],[.29,.19,.09],.04,-.12);
 for(const s of [-1,1]){
   pad(c,[.23*s,.815,-1.263],[.095,.6,.15],.045,-.12);
   c.set({mat:METAL,col:[.67,.32,.12],ro:.27,tint:0,em:0});
   tube(c,[[.28*s,.54,-.77],[.28*s,.55,-1.18],[.27*s,1.105,-1.29],[.24*s,1.16,-1.32]],.008,8);
   c.set(DARK);
 }
 c.pop()}
 return{body:body,glass:gl_,wheels}}
