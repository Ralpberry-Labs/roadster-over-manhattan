// New Yorkers: ten sculpted bodies, a small library of movement worked out joint by joint, and clothes drawn person by person.
import{gl,prog,use,buf}from'./gl.js';import{unpack}from'./city.js';import{R}from'./render.js';import{vq,blobs}from'./cars.js';
const NB=18,NF=32,NC=12,W=NB*3,D=Math.PI/180,{cos,sin,hypot,PI}=Math;
export const CLIP={walk:0,text:1,pocket:2,cup:3,stand:4,phone:5,talk:6,film:7,shade:8,wave:9,sit:10,point:11};
export const WHO=['hoodie','overcoat','puffer','shirt','suit','longcoat','jacket','dress','parka','kid'];
// how each of them carries the arms, how long the stride is, which hand is free, and the range of complexions and hair
const HOW=[{ab:12,g:1,tone:[.25,.80],hair:1},{ab:13,g:1,tone:[.78,1],hair:2},{ab:19,g:.97,tone:[.70,.90],hair:0},{ab:10,g:1.03,tone:[.02,.28],hair:0},{ab:12,g:1,free:1,tone:[.72,1],hair:1},{ab:11,g:.94,tone:[.80,1],hair:2,bag:.05},{ab:12,g:.95,tone:[.15,.62],hair:0,strap:1},{ab:9,g:.90,tone:[.70,.90],hair:0,two:1},{ab:18,g:.80,tone:[.80,1],hair:3,two:1},{ab:14,g:1.02,tone:[.60,.95],hair:2,two:1}];
// ---- small 3 x 3 toolkit: rows, x to the person's left, y up, z ahead
const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const mm=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c]);return o};
const rx=a=>{a*=D;const c=cos(a),s=sin(a);return[1,0,0,0,c,-s,0,s,c]},ry=a=>{a*=D;const c=cos(a),s=sin(a);return[c,0,s,0,1,0,-s,0,c]},rz=a=>{a*=D;const c=cos(a),s=sin(a);return[c,-s,0,s,c,0,0,0,1]};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),nrm=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const frame=(d,h)=>{d=nrm(d);h=nrm(sub(h,mul(d,dot(h,d))));const k=cross(d,h);return[d[0],h[0],k[0],d[1],h[1],k[1],d[2],h[2],k[2]]},tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const about=(u,a)=>{const c=cos(a),s=sin(a),t=1-c,[x,y,z]=u;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]};
const align=(a,b)=>{const v=cross(a,b),s=len(v),c=dot(a,b);return s<1e-6?[1,0,0,0,1,0,0,0,1]:about(mul(v,1/s),Math.atan2(s,c))};
const I=[1,0,0,0,1,0,0,0,1],mix=(a,b,t)=>a+(b-a)*t,mixv=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
// two bones that must reach a point, with the joint pushed towards `pole`
const ik=(A,T,l1,l2,pole)=>{let d=sub(T,A),L=len(d);const M=(l1+l2)*.996;if(L>M){d=mul(d,M/L);L=M}const u=mul(d,1/L),a=(l1*l1+L*L-l2*l2)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),p=nrm(sub(pole,mul(u,dot(pole,u)))),E=add(A,add(mul(u,a),mul(p,h)));return[nrm(sub(E,A)),nrm(sub(add(A,d),E))]};
// joint angles of a walking adult through one stride, every tenth of it, from heel strike
const HIP=[30,25,15,5,-5,-10,0,17,29,32],KNEE=[5,18,16,10,5,12,38,60,48,15],ANK=[0,-3,4,7,10,4,-18,-8,0,2];
const cyc=(a,t)=>{t=(t-Math.floor(t))*10;const i=Math.floor(t),f=t-i,q=k=>a[(i+k+10)%10],[p0,p1,p2,p3]=[q(-1),q(0),q(1),q(2)];return p1+.5*f*(p2-p0+f*(2*p0-5*p1+4*p2-p3+f*(3*(p1-p2)+p3-p0)))};
export function motions(P,H,ride=false){
 const pv=P.piv,S=P.h/1.75,out=new Float32Array(NC*NF*W*4),two=2*PI;
 const limb=(a,b,c)=>{const u=sub(pv[b],pv[a]),f=sub(pv[c],pv[b]);return{u:nrm(u),f:nrm(f),lu:len(u),lf:len(f)}};
 const AR=[limb(5,6,7),limb(8,9,10)],LE=[limb(11,12,13),limb(14,15,16)];AR.forEach((r,i)=>{r.h=nrm(cross(r.u,r.f));r.Fu=tr(frame(r.u,r.h));r.Ff=tr(frame(r.f,r.h));
  // which way the fingers and the palm point in the sculpted hand
  const w=pv[i?10:7],m=[0,0,0];const V=P.hand[i];for(const p of V)for(let k=0;k<3;k++)m[k]+=p[k]/V.length;const hd=nrm(sub(m,w)),e1=nrm(cross(hd,[0,0,1])),e2=cross(hd,e1);let a=0,b=0,c=0;for(const p of V){const q=sub(p,m),x=dot(q,e1),y=dot(q,e2);a+=x*x;b+=x*y;c+=y*y}const t=.5*Math.atan2(2*b,a-c)+PI/2;let pn=add(mul(e1,cos(t)),mul(e2,sin(t)));if(pn[1]>0)pn=mul(pn,-1);r.Fh=tr(frame(hd,pn))});
 const feet=[0,1].map(i=>{const f=pv[i?16:13],t=pv[i?18:17];return[[f[0],-.022,f[2]-.052*S],[t[0],-.022,t[2]],[t[0],-.022,t[2]+.055*S]]});
 // one posture: rotations are in the person's own space; arms and legs come as directions or as points to reach
 const build=(row,q)=>{const O=[],G=[];G[0]=q.root||I;O[0]=add(pv[0],q.off||[0,0,0]);const jt=(b,p,g)=>{O[b]=add(O[p],mv(G[p],sub(pv[b],pv[p])));G[b]=g};
  jt(1,0,q.spine||G[0]);jt(2,1,q.chest||G[1]);jt(3,2,q.neck||G[2]);jt(4,3,q.head||G[3]);const eye=add(O[4],mv(G[4],sub([0,P.eye[1],P.eye[2]],pv[4])));if(q.late)Object.assign(q,q.late({eye,O,G}));
  for(let i=0;i<2;i++){const s=i?-1:1,b=i?8:5,r=AR[i],a=q.arm[i];O[b]=add(O[2],mv(G[2],add(sub(pv[b],pv[2]),[0,(a.up||0)*S,0])));let u=a.u,f=a.f;if(a.to){const T=a.to;[u,f]=ik(O[b],T,r.lu,r.lf,a.pole||[s*.5,-1,-.3])}else{u=mv(G[2],nrm(u));f=mv(G[2],nrm(f))}
   let hg=cross(u,f);if(len(hg)<.12)hg=add(hg,mul(mv(G[2],[-1,0,0]),.2));G[b]=mm(frame(u,hg),r.Fu);O[b+1]=add(O[b],mul(u,r.lu));let F=mm(frame(f,hg),r.Ff);const h=nrm(a.h?(a.w?a.h:mv(G[2],a.h)):f),pn=a.w?a.p:mv(G[2],a.p||[-s,0,-.25]);const Hm=mm(frame(h,pn),r.Fh);
   // the forearm takes most of the twist, so the wrist does not wring
   const x0=mv(tr(r.Fh),[0,1,0]),pa=mv(F,x0),pb=mv(Hm,x0),ea=nrm(sub(pa,mul(f,dot(pa,f)))),eb=nrm(sub(pb,mul(f,dot(pb,f))));let tw=Math.atan2(dot(cross(ea,eb),f),dot(ea,eb));tw=Math.max(-2.2,Math.min(2.2,tw));F=mm(about(f,tw*.62),F);G[b+1]=F;O[b+2]=add(O[b+1],mul(f,r.lf));G[b+2]=Hm}
  const lg=q.leg;for(let i=0;i<2;i++){const s=i?-1:1,b=i?14:11,r=LE[i],l=lg[i];O[b]=add(O[0],mv(G[0],sub(pv[b],pv[0])));let u,f;if(l.to)[u,f]=ik(O[b],l.to,r.lu,r.lf,l.pole||[s*.12,0,1]);else{const a=l.hip*D,c=(l.hip-l.knee)*D,x=l.x??-.062*s;u=nrm([x,-cos(a),sin(a)]);f=nrm([x,-cos(c),sin(c)])}
   G[b]=align(r.u,u);O[b+1]=add(O[b],mul(u,r.lu));G[b+1]=mm(align(mv(G[b],r.f),f),G[b]);O[b+2]=add(O[b+1],mul(f,r.lf));G[b+2]=mm(ry((l.yaw??6)*s),rx(-(l.pitch||0)))}
  O[17]=q.prop?q.prop.p:[0,-1,0];G[17]=q.prop?q.prop.g:I;
  const gr=[0,1].map(i=>feet[i].map(c=>add(O[i?16:13],mv(G[i?16:13],sub(c,pv[i?16:13])))));return{O,G,gr}};
 const store=(row,{O,G},d)=>{for(let b=0;b<NB;b++){const p=b<17?pv[b]:[0,0,0],g=G[b],t=add(add(O[b],d),mul(mv(g,p),-1));for(let r=0;r<3;r++)out.set([g[r*3],g[r*3+1],g[r*3+2],t[r]],(row*W+b*3+r)*4)}};
 const fs=H.free?1:-1,FI=H.free?0:1,OI=1-FI,ab=H.ab;/* free hand: side and index */
 const down=(i,fl,el,x=0)=>{const s=i?-1:1,a=(ab+x+(H.bag&&i?7:0))*D,b=(ab*.35+x*.6+(H.bag&&i?6:0))*D;return{u:[s*sin(a),-cos(a)*cos(fl*D),cos(a)*sin(fl*D)],f:[s*sin(b),-cos((fl+el)*D),sin((fl+el)*D)],h:[s*sin(b)*.6,-cos((fl+el*1.1)*D),sin((fl+el*1.1)*D)],p:[-s,.0,-.22]}};
 const strap=(O,G)=>({to:add(O[2],mv(G[2],[-.178*S,.120*S,.128*S])),pole:[-.7,-1,-.15],h:[.35,.85,.35],p:[.35,-.1,-1]});
 // a phone in the free hand: where it is, facing the eyes; and the hand that holds it
 const phone=(at,eye,land)=>{const n=nrm(sub(eye,at));let up=land?nrm(cross([0,1,0],n)):[0,1,0];up=nrm(sub(up,mul(n,dot(up,n))));const x=cross(up,n);return{n,up,x,prop:{p:at,g:[x[0],up[0],n[0],x[1],up[1],n[1],x[2],up[2],n[2]]}}};
 const hold=(at,h,n,k=.085)=>({to:sub(sub(at,mul(h,k*S)),mul(n,.024*S)),h,p:n,w:1});
 const grip=(at,ph)=>hold(sub(at,mul(ph.up,.034*S)),nrm([-fs*.84,.24,.42]),ph.n,.078);
 const relaxed=(t,i)=>down(i,2+2*sin(t*two+i*2),14+3*sin(t*two+i));
 // ---- walking, in four ways
 const L=[];for(let cl=0;cl<4;cl++){const fr=[];for(let k=0;k<NF;k++){const t=k/NF,g=H.g,w=t*two,q={};q.root=mm(ry(-4.5*cos(w)*g),rz(2.6*sin(w+.5)));q.chest=mm(ry(5.5*cos(w)*g),mm(rx(3.5),rz(-1.2*sin(w+.5))));q.spine=mm(ry(.5*cos(w)),rx(2));q.off=[.016*sin(w+.12)*S,0,0];
   const nod=cl===1?1:0;q.neck=mm(ry(1.5*cos(w)),rx(6+nod*15));q.head=mm(ry(nod?0:2*sin(w)),rx(2+nod*27+.8*cos(2*w)));
   q.leg=[0,1].map(i=>{const u=t+i*.5,h=cyc(HIP,u)*g,kn=cyc(KNEE,u)*(g*.5+.5),an=cyc(ANK,u);return{hip:h,knee:kn,pitch:h-kn+an}});
   const swing=i=>{const u=w+i*PI;return down(i,-3-17*cos(u)*g,20-11*cos(u-.45)*g)};q.arm=[swing(0),swing(1)];if(H.free)q.arm[1]={...down(1,-1-7*cos(w+PI),7),h:[0,-1,.02+.03*sin(w)],w:1,p:[1,0,-.1]};
   const bob=[.004*sin(w),.007*cos(2*w),0];
   q.late=({eye,O,G})=>{const r={},A=[...q.arm];if(H.strap&&cl!==1)A[1]=strap(O,G);if(cl===1){const at=add(add(O[2],[fs*.075*S,.130*S,.330*S]),bob),ph=phone(at,eye);A[FI]={...grip(at,ph),pole:[fs*.7,-1,-.35]};r.prop=ph.prop}
    if(cl===2)for(const i of H.free?[0]:H.strap?[0]:[0,1]){const s=i?-1:1;A[i]={to:add(O[0],mv(G[0],[s*(.178+ab*.0016)*S,.055*S,.075*S])),pole:[s*.75,-.15,-1],h:[-s*.10,-.93,.35],p:[-s,0,-.1]}}
    if(cl===3){const at=add(add(O[2],[fs*.115*S,.040*S,.310*S]),bob),h=nrm([-fs*.30,.10,.90]),p=nrm([-fs*.95,0,-.30]);A[FI]={to:sub(sub(at,mul(h,.080*S)),mul(p,.044*S)),h,p,w:1,pole:[fs*.45,-1,-.3]};r.prop={p:at,g:mm(ry(fs*30),I)}}
    r.arm=A;return r};fr.push(build(0,q))}
  // feet stay where they land: the body rides over them, and the stride length follows from that
  const low=fr.map(f=>{let y=1e9,b=0;f.gr.forEach((c,i)=>c.forEach((p,j)=>{if(p[1]<y){y=p[1];b=i*3+j}}));return[y,b]});const cz=[0];let sum=0;const dz=[];for(let k=0;k<NF;k++){const a=fr[k],b=fr[(k+1)%NF],j=low[k][1],d=b.gr[j/3|0][j%3][2]-a.gr[j/3|0][j%3][2];dz.push(d);sum+=d}const len_=-sum;for(let k=0;k<NF-1;k++)cz.push(cz[k]+(-len_/NF-dz[k]));const m=cz.reduce((a,b)=>a+b)/NF;L.push(len_);
  const at=(a,k)=>a[(k+NF)%NF],sm=(a,k)=>(at(a,k-2)+4*at(a,k-1)+6*at(a,k)+4*at(a,k+1)+at(a,k+2))/16,ys=low.map(q=>-q[0]),zs=cz.map(q=>q-m);fr.forEach((f,k)=>store(cl*NF+k,f,[0,sm(ys,k),sm(zs,k)]))}
 // ---- standing: weight drifts from one leg to the other, feet never move
 const stand=(cl,fn)=>{for(let k=0;k<NF;k++){const t=k/NF,w=t*two,sw=.020*sin(w)*S,q={off:[sw,-.013*S-.004*cos(2*w),-.004*S],root:mm(ry(3*sin(w+.6)),rz(1.6*sin(w))),spine:rz(.3*sin(w)),chest:mm(ry(-2*sin(w+.9)),mm(rx(-1.5+.5*sin(3*w)),rz(-.9*sin(w)))),neck:rx(5),head:rx(1),arm:[relaxed(t,0),relaxed(t,1)]};q.leg=[0,1].map(i=>{const s=i?-1:1,f=pv[i?16:13];return{to:[s*.105*S,f[1]+.022,f[2]+(i?.035:-.02)*S],yaw:i?13:9}});if(H.free)q.arm[1]={...down(1,1,6),h:[0,-1,.03],w:1,p:[1,0,-.1]};fn(q,t,w);const l0=q.late;q.late=a=>{const r=l0?l0(a):{};if(H.strap&&!(r.arm&&r.arm[1]!==q.arm[1])&&!q.busy)(r.arm=r.arm||[...q.arm])[1]=strap(a.O,a.G);return r};store(cl*NF+k,build(0,q),[0,0,0])}};
 stand(4,(q,t,w)=>{q.head=mm(ry(24*sin(w)+9*sin(2*w+1)),rx(2+3*sin(w*2)));q.neck=mm(ry(9*sin(w)),rx(5))});
 stand(5,(q,t,w)=>{q.neck=rx(20);q.head=mm(ry(2*sin(w)),rx(33+2*sin(2*w)));q.late=({eye,O,G})=>{const at=add(O[2],[fs*.07*S,.105*S,.315*S]),ph=phone(at,eye),A=[...q.arm];A[FI]={...grip(at,ph),pole:[fs*.7,-1,-.35]};if(H.two)A[OI]={...hold(add(at,[-fs*.02,-.02,0]),nrm([fs*.55,.35,.60]),ph.n,.095),pole:[-fs*.7,-1,-.35]};return{arm:A,prop:ph.prop}}});
 stand(6,(q,t,w)=>{q.head=mm(ry(5*sin(w)),rx(1+4*sin(3*w)));const b=sin(3*w),c=sin(2*w+1);q.arm=[{u:[.22,-.93,.22+.06*b],f:[-.18+.25*c,.10+.30*b,.9],p:[-.5,.8,0],h:[-.10+.25*c,.25+.3*b,.9]},{u:[-.22,-.93,.18+.05*c],f:[.12-.22*b,-.05+.28*c,.9],p:[.5,.8,0],h:[.05-.2*b,.1+.3*c,.9]}];if(H.free)q.arm[1]={...down(1,1,6),h:[0,-1,.03],w:1,p:[1,0,-.1]}});
 // ---- looking up at something in the sky: here the 32 steps are the height of the gaze, 0 to 90 degrees
 const up=(cl,fn)=>stand(cl,(q,t)=>{const e=t*90;q.off=[0,-.012*S,.02*S*t];q.root=I;q.spine=rx(-e*.05);q.chest=rx(-1-e*.13);q.neck=rx(6-e*.42);q.head=rx(1-e*.68);q.arm=[down(0,-4,16),H.free?q.arm[1]:down(1,-4,16)];q.dir=[0,sin(e*D),cos(e*D)];q.busy=1;fn(q,e)});
 up(7,(q,e)=>{q.late=({eye,O})=>{const d=nrm(add(q.dir,[0,-.10,0])),at=add(eye,mul(d,(H.two?.36:.40)*S)),land=!!H.two,ph=phone(at,eye,land),A=[...q.arm],s=fs;if(land){for(const i of[0,1]){const z=i?-1:1,g=add(at,mul([z,0,0],.060*S));A[i]={...hold(g,nrm(add(mul(ph.x.map(v=>0),0),add([-z*.55,0,0],mul(cross([1,0,0],ph.n).map(v=>-v),-.75)))),ph.n,.070),pole:[z*.8,-1,.1],up:.012}}}else A[FI]={...hold(at,nrm(add([-s*.45,0,0],mul(ph.up,.85))),ph.n),pole:[s*.7,-1,.1],up:.014};return{arm:A,prop:ph.prop}}});
 up(8,(q,e)=>{q.late=({eye,G})=>{const A=[...q.arm],w=add(eye,mv(G[4],[fs*.150*S,.018*S,.052*S]));A[FI]={to:w,h:nrm(mv(G[4],[-fs*.93,.20,.22])),p:nrm(mv(G[4],[0,-.9,.35])),w:1,pole:[fs*1,-.45,.15],up:.016};return{arm:A}}});
 up(11,(q,e)=>{q.late=({O})=>{const A=[...q.arm],d=nrm(add(q.dir,[-fs*-.10,-.03,0])),sh=O[2];A[FI]={to:add(add(sh,[fs*.17*S,.24*S,.02]),mul(d,.53*S)),h:d,p:nrm([-fs*.5,-.8,.2]),w:1,pole:[fs*.6,-1,0],up:.02};return{arm:A}}});
 // ---- waving at the sky, both arms for those who are thrilled
 stand(9,(q,t,w)=>{q.spine=rx(-3);q.chest=mm(rz(2*sin(2*w)),rx(-7));q.neck=rx(-12);q.head=rx(-26);q.busy=1;q.late=({O,G})=>{const A=[...q.arm];for(const i of H.two?[0,1]:[FI]){const s=i?-1:1,sh=add(O[2],mv(G[2],sub(pv[i?8:5],pv[2]))),a=(16+20*sin(2*w+i*.6))*D;A[i]={to:add(sh,[s*(.17+.27*sin(a))*S,(.10+.31*cos(a))*S,.10*S]),h:nrm([s*sin(a*1.25),cos(a*1.25),.10]),p:[0,.12,1],w:1,pole:[s,-.55,-.1],up:.030}}return{arm:A}}});
 // ---- on a bench
 {const y=.455-pv[0][1]+.085*S;for(let k=0;k<NF;k++){const w=k/NF*two,q={off:[0,y,-.02],root:rx(-12),spine:rx(-7),chest:mm(ry(2*sin(w)),rx(-2+.6*sin(3*w))),neck:rx(ride?1:16),head:mm(ry((ride?10:3)*sin(w)),rx((ride?-4:24)+2*sin(2*w)))};q.leg=[0,1].map(i=>{const s=i?-1:1,f=pv[i?16:13];return{to:[s*.115*S,f[1]+.022,pv[0][2]+(i?.44:.50)*S],yaw:8,pole:[s*.25,1,.6]}});q.arm=[];q.late=({eye,O,G})=>{const A=[];for(const i of[0,1]){const s=i?-1:1;A[i]={to:add(O[0],[s*.13*S,.105*S,.24*S]),h:[-s*.35,-.10,.95],p:[-s*.2,-1,0],pole:[s*.8,-.6,-.5]}}if(ride)return{arm:A};const at=add(O[2],[fs*.04*S,-.02*S,.30*S]),ph=phone(at,eye);A[FI]={...grip(at,ph),pole:[fs*.7,-1,-.35]};return{arm:A,prop:ph.prop}};store(10*NF+k,build(0,q),[0,0,0])}}
 return{out,L}}
// ---- things in the hand, made around the origin; the 18th bone carries them
const props=()=>{const v=[],t=[];const quad=(p,n,k)=>{const b=v.length;for(const q of p)v.push([q,n,k]);t.push([b,b+1,b+2],[b,b+2,b+3])};const box=(a,b,c,k)=>{for(const s of[1,-1]){quad([[-a*s,-b,c*s],[a*s,-b,c*s],[a*s,b,c*s],[-a*s,b,c*s]],[0,0,s],k);quad([[a*s,-b,c*s],[a*s,-b,-c*s],[a*s,b,-c*s],[a*s,b,c*s]],[s,0,0],k);quad([[-a,b*s,c*s],[a,b*s,c*s],[a,b*s,-c*s],[-a,b*s,-c*s]],[0,s,0],k)}};
 box(.0372,.0755,.0042,9);const N=9,ring=[[.0265,-.060],[.0350,.046],[.0385,.046],[.0385,.056],[.0330,.060],[0,.0605]];for(let j=0;j<5;j++){const[a,y0]=ring[j],[b,y1]=ring[j+1];for(let i=0;i<N;i++){const p=(r,y,k)=>[r*cos(k/N*2*PI),y,-r*sin(k/N*2*PI)],m=(i+.5)/N*2*PI,d=nrm([(y1-y0)*cos(m),a-b,-(y1-y0)*sin(m)]);quad([p(a,y0,i),p(a,y0,i+1),p(b,y1,i+1),p(b,y1,i)],d,10)}}return{v,t}};
const CAP=[64,420,1100];let who=null,tPose=null;
export async function loadFolk(z){const u=await unpack(z),dv=new DataView(u.buffer,u.byteOffset),n=dv.getUint32(4,true);let o=12;who=[];const PR=props(),pose=new Float32Array(n*NC*NF*W*4);
 for(let w=0;w<n;w++){const f=new Float32Array(u.slice(o,o+64).buffer);o+=64;const pf=new Float32Array(u.slice(o,o+228).buffer);o+=228;const P={f,h:f[10],eye:[f[0],f[1],f[2]],piv:Array.from({length:19},(_,i)=>[pf[i*3],pf[i*3+1],pf[i*3+2]]),hand:[[],[]],lod:[]};
  for(let l=0;l<3;l++){const nv=dv.getUint32(o,true),nt=dv.getUint32(o+4,true);o+=8;const ad=l<2,V=new Uint8Array((nv+(ad?PR.v.length:0))*24);V.set(u.subarray(o,o+nv*24));o+=nv*24;const T=new Uint16Array((nt+(ad?PR.t.length:0))*3);T.set(new Uint16Array(u.slice(o,o+nt*6).buffer));o+=nt*6;o+=(4-o%4)%4;
   if(ad){const d=new DataView(V.buffer);PR.v.forEach(([p,q,k],i)=>{const a=(nv+i)*24;for(let j=0;j<3;j++){d.setInt16(a+j*2,Math.round(p[j]/2.2*32767),true);d.setInt8(a+8+j,Math.round(q[j]*127))}V[a+6]=k;V[a+11]=127;V[a+12]=17;V[a+16]=255});PR.t.forEach((q,i)=>T.set(q.map(x=>x+nv),(nt+i)*3))}
   if(l===0){const d=new DataView(V.buffer);for(let i=0;i<nv;i++)if(V[i*24+6]===0){const b=V[i*24+12];if(b===7||b===10)P.hand[b===7?0:1].push([0,2,4].map(k=>d.getInt16(i*24+k,true)/32767*2.2))}}
   P.lod.push({vb:buf(V),ib:buf(T,gl.ELEMENT_ARRAY_BUFFER),ni:T.length})}
  const m=motions(P,HOW[w]);pose.set(m.out,w*NC*NF*W*4);if([4,6,7].includes(w)&&!globalThis.__cpu){
   P.frames=m.out;
   if(w===7)P.frames.set(motions(P,HOW[w],true).out.subarray(10*NF*W*4,11*NF*W*4),10*NF*W*4);
  }P.L=m.L;P.k=HOW[w];who.push(P)}
 tPose=gl.createTexture();gl.activeTexture(gl.TEXTURE0+15);gl.bindTexture(gl.TEXTURE_2D,tPose);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,W,n*NC*NF);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,n*NC*NF,gl.RGBA,gl.FLOAT,pose);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 // three lists of instances for each body: close, middle, far
 for(const P of who){P.ins=CAP.map(c=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,c*32,gl.DYNAMIC_DRAW);return{b,d:new Float32Array(c*8),n:0,cap:c}});P.va=P.ins.map(q=>P.lod.map(g=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);const e=(i,c,t,nm,of)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,c,t,nm,24,of)};e(0,3,gl.SHORT,true,0);e(1,4,gl.BYTE,true,8);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,1,gl.UNSIGNED_BYTE,24,6);gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,24,12);e(4,4,gl.UNSIGNED_BYTE,true,16);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);gl.bindBuffer(gl.ARRAY_BUFFER,q.b);for(let i=0;i<2;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(5+i,1)}gl.bindVertexArray(null);return v}))}
 R.parts.push({draw,shadow});(R.pre||(R.pre=[])).push(split)}
export const actorRig=w=>who[w];
export const stride=(w,c)=>who[w].L[c]||who[w].L[0];
// ---- everyone who is out right now; sim.js fills this in, and each picture sorts them by distance
const N0=9000,all=new Float32Array(N0*9);let nAll=0;
export const folkNow=()=>[all,nAll];
export const clear=()=>{nAll=0},count=()=>nAll;
export function put(w,x,y,z,ry,pa,ca,pb,cb,bl,sc,sd){if(nAll>=N0)return;const o=nAll++*9;all[o]=x;all[o+1]=y;all[o+2]=z;all[o+3]=ry;all[o+4]=Math.floor(Math.max(0,Math.min(1,pb))*255)+(pa-Math.floor(pa))*.9998;all[o+5]=ca+16*cb+Math.max(0,Math.min(.998,bl));all[o+6]=sc;all[o+7]=sd;all[o+8]=w}
export const LOD=[17,62,420];
function split(p,f){if(!who)return;const q=vq(),d0=LOD[0]*q,d1=LOD[1]*q;for(const P of who)for(const l of P.ins)l.n=0;for(let i=0;i<nAll;i++){const o=i*9,dx=all[o]-p[0],dy=all[o+1]+1-p[1],dz=all[o+2]-p[2],d=hypot(dx,dy,dz);if(d>LOD[2]||(d>24&&dx*f[0]+dy*f[1]+dz*f[2]<d*.50))continue;const L=who[all[o+8]].ins[d<d0?0:d<d1?1:2];if(L.n<L.cap)L.d.set(all.subarray(o,o+8),L.n++*8)}
 for(const P of who)for(const l of P.ins)if(l.n){gl.bindBuffer(gl.ARRAY_BUFFER,l.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,l.d,0,l.n*8)}}
const SKIN=`
#include common
layout(location=0) in vec3 p0;layout(location=1) in vec4 n0;layout(location=2) in uint pt;layout(location=3) in uvec4 bi;layout(location=4) in vec4 bw;layout(location=5) in vec4 a5;layout(location=6) in vec4 a6;
uniform highp sampler2D tPose;uniform int uWho,uFine;
void bn(int r,int b,float w,inout vec4 A,inout vec4 B,inout vec4 C){A+=w*texelFetch(tPose,ivec2(b*3,r),0);B+=w*texelFetch(tPose,ivec2(b*3+1,r),0);C+=w*texelFetch(tPose,ivec2(b*3+2,r),0);}
void ps(int c,float ph,float w,inout vec4 A,inout vec4 B,inout vec4 C){float f=ph*32.;int i=int(f),r=(uWho*12+c)*32;float k=f-float(i);for(int j=0;j<4;j++){float q=bw[j]*w;if(q<=.004)continue;int b=int(bi[j]);if(uFine>0){bn(r+(i&31),b,q*(1.-k),A,B,C);bn(r+((i+1)&31),b,q*k,A,B,C);}else bn(r+(int(f+.5)&31),b,q,A,B,C);}}
bool pose(out vec4 A,out vec4 B,out vec4 C,out int ca,out float bl){A=B=C=vec4(0);int c=int(a6.y);bl=a6.y-float(c);ca=c&15;int cb=c>>4;float pb=floor(a6.x)/255.,pa=a6.x-floor(a6.x);
 if(pt>8u){int m=bl<.5?ca:cb;bool ok=pt==9u?(m==1||m==5||m==7||m==10):m==3;if(!ok)return false;ps(m,bl<.5?pa:pb,1.,A,B,C);return true;}
 if(bl<.997)ps(ca,pa,1.-bl,A,B,C);if(bl>.003)ps(cb,pb,bl,A,B,C);float s=1./max(1e-3,length(A.xyz)*.0+1.);return true;}
`;
const pFolk=prog('folk',SKIN+`
uniform float uDt;out vec3 vP,vN,vO,vB,vQ;out float vAO;flat out int vT;flat out float vS;
void main(){vec4 A,B,C;int ca;float bl;if(!pose(A,B,C,ca,bl)){gl_Position=vec4(0,0,2,-1);return;}vec3 o=p0*2.2;vec4 h=vec4(o,1);vec3 p=vec3(dot(A,h),dot(B,h),dot(C,h))*a6.z,n=vec3(dot(A.xyz,n0.xyz),dot(B.xyz,n0.xyz),dot(C.xyz,n0.xyz));float c=cos(a5.w),s=sin(a5.w);
 vP=a5.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vO=o;vB=n0.xyz;vAO=n0.w;vT=int(pt);vS=a6.w;vQ=vP-vec3(s,0,c)*(ca<4?1.35*(1.-bl)*uDt:0.);gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP,vN,vO,vB,vQ;in float vAO;flat in int vT;flat in float vS;uniform vec4 uF[4];uniform vec4 uSk;uniform float uPix;uniform int uWho;
float ln(float d,float w,float px){return(1.-smoothstep(w*.5,w*.5+px*.8+.0007,abs(d)))*min(1.,w*1.5/(px+1e-4));}
float H(float k){return h11(vS*k+float(uWho)*1.7);}
const vec3 C1[8]=vec3[8](vec3(.150,.152,.158),vec3(.012),vec3(.017,.023,.048),vec3(.105,.016,.020),vec3(.020,.044,.030),vec3(.50,.45,.37),vec3(.105,.15,.22),vec3(.36,.21,.035));
const vec3 C2[6]=vec3[6](vec3(.034,.035,.038),vec3(.010),vec3(.27,.165,.082),vec3(.013,.017,.032),vec3(.12,.12,.122),vec3(.070,.043,.029));
const vec3 C3[8]=vec3[8](vec3(.011),vec3(.050,.050,.028),vec3(.012,.018,.045),vec3(.27,.018,.017),vec3(.20,.205,.21),vec3(.34,.20,.030),vec3(.22,.062,.018),vec3(.013));
const vec3 C5[7]=vec3[7](vec3(.29,.18,.092),vec3(.47,.42,.34),vec3(.095,.014,.022),vec3(.011),vec3(.36,.19,.17),vec3(.022,.045,.033),vec3(.13,.13,.135));
const vec3 C6[6]=vec3[6](vec3(.060,.095,.165),vec3(.011),vec3(.23,.13,.066),vec3(.050,.052,.030),vec3(.52,.50,.47),vec3(.075,.012,.018));
const vec3 C7[6]=vec3[6](vec3(.22,.060,.022),vec3(.014,.020,.052),vec3(.36,.215,.030),vec3(.012,.080,.052),vec3(.012),vec3(.105,.014,.026));
const vec3 CB[6]=vec3[6](vec3(.019,.029,.056),vec3(.062,.096,.165),vec3(.011),vec3(.030,.031,.034),vec3(.21,.155,.090),vec3(.085,.086,.090));
void main(){vec3 o=vO,n=normalize(vN),c=vec3(.2),B=normalize(vB);if(!gl_FrontFacing)n=-n;float px=uPix*distance(vP,uCam),ro=.85,mat=M_CLOTH,ao=vAO,S=uF[2].z/1.75,yn=uF[2].x,hem=uF[2].y,yh=uF[1].w,yc=uF[3].y,op=uF[2].w,nz=vn(o.xy*vec2(190.,160.)+o.z*120.);int kd=int(uF[3].x+.5);vec3 em=vec3(0);bool fr=B.z>.05;float ax=abs(o.x);bool sl=ax>.205*S&&o.y>yh;
 ao*=mix(.62,1.,smoothstep(0.,.55*S,o.y));
 if(vT==0||vT==1){
  float tn=mix(uSk.x,uSk.y,H(3.1));vec3 sk=mix(mix(vec3(.050,.026,.017),vec3(.225,.118,.070),smoothstep(0.,.55,tn)),vec3(.485,.300,.215),smoothstep(.45,1.,tn));float hm=uSk.z,g=H(5.3);vec3 hc=hm<.5?mix(vec3(.006,.005,.005),vec3(.020,.012,.008),g):hm<1.5?mix(vec3(.008,.006,.005),vec3(.040,.022,.013),g):hm<2.5?(g<.4?vec3(.026,.015,.010):g<.62?vec3(.075,.040,.020):g<.80?vec3(.24,.155,.075):g<.90?vec3(.13,.040,.015):vec3(.17,.165,.16)):mix(vec3(.24,.235,.23),vec3(.46,.45,.43),g);
  // the hairline, as it was sculpted, feathered with single strands; strands combed over the top and back along the sides
  float bz=uF[0].z,hl=(o.y-uF[0].y-.052*S)*.80-(o.z-bz+.035*S)*.62-.011*S*exp(-pow((ax-.047*S)/(.017*S),2.))*step(uF[3].w,o.z+.06*S);bool lng=uWho==5||uWho==7||uWho==8;float tw=lng?0.:smoothstep(.30,.72,B.y);vec2 sa=lng?vec2(atan(o.x,o.z-uF[3].w+.02)*13.,o.y*3.4):vec2((o.y*.80+(o.z-bz)*.55)*120.,((o.z-bz)*.80-o.y*.55)*16.),sb=vec2((o.x*.75-o.z*.66)*120.,(o.x*.66+o.z*.75)*16.);
  float s1=mix(vn(sa),vn(sb+7.),tw),s2=mix(vn(sa*vec2(3.1,1.7)+3.),vn(sb*vec2(3.1,1.7)+11.),tw),s3=mix(vn(sa*vec2(8.3,2.6)+5.),vn(sb*vec2(8.3,2.6)+1.),tw),st=s1*.42+s2*.36+s3*.22,fade=1.-smoothstep(.002,.011,px);st=mix(.5,st,mix(.35,1.,fade));
  if(vT==1){float k=smoothstep(-.002,.013,hl+(s3-.45)*.018*fade);c=hc*(.30+1.45*st*st+.25*st);ro=.50;mat=M_DIFF;n=normalize(n+(vec3(s1,s2,s3)-.5)*vec3(.55,.40,.45)*fade);if(!lng&&uWho!=9){c=mix(sk*.80,c,k);ro=mix(.5,ro,k);if(k<.5)mat=M_SKIN;}ao*=.70+.45*st;}
  else{c=sk;if(!lng)c=mix(c,hc*(.5+.8*st),.82*smoothstep(-.011,.001,hl+(s3-.5)*.018)*step(yn+.02,o.y));ro=.47;mat=M_SKIN;bool face=o.y>yn-.02&&ax<.12*S;
   if(face){vec3 e=o-vec3(sign(o.x)*uF[0].x,uF[0].yz),m=o-vec3(0,uF[1].xy);float wm=float(uWho>4&&uWho<9);float d=length(e);
    c*=mix(vec3(1),vec3(1.12,.86,.82),.75*exp(-dot(m*vec3(.6,1.,1.)-vec3(sign(o.x)*.026,.030,0),m*vec3(.6,1.,1.)-vec3(sign(o.x)*.026,.030,0))*1500.)*smoothstep(.3,.8,tn));
    // lips, brows, stubble, the shade of the lids and the eyes themselves
    float lp=1.-smoothstep(.75,1.15,length(m.xy/vec2(.0245,.0088)/S));c=mix(c,mix(sk*vec3(.86,.50,.46),vec3(.30,.035,.040),wm*step(.45,H(8.8))*.75),lp*step(0.,m.z+.03));c*=1.-.55*ln(m.y,.0022,px)*step(ax,.022*S);
    float bw=1.-smoothstep(.6,1.2,length((e.xy-vec2(sign(o.x)*.004,.0215+.0035*cos(e.x*70.)))/vec2(.0205,mix(.0050,.0036,wm))));c=mix(c,hc*.8,bw*.85*step(.02,o.z));
    if(uWho<5&&H(6.6)<.55){float b=smoothstep(.022,.002,o.y-uF[1].x)*smoothstep(yn+.005,yn+.045,o.y)*smoothstep(uF[3].w-.005,uF[3].w+.025,o.z)*(1.-lp);c=mix(c,hc*1.2+c*.18,b*(H(6.6)<.22?.88:.42));}
    c=mix(c,hc,(uWho==2||uWho==3||uWho==8?0.:.85)*smoothstep(.046,.062,o.y-uF[0].y+max(0.,ax-.045)*.55));c*=1.-.42*exp(-dot(e.xy,e.xy)*3600.);vec2 g2=vec2(e.x*sign(o.x),e.y+.0010)/S;float al=length(vec2(g2.x/.0142,g2.y/(.0056+.0012*sign(g2.y))));if(al<1.35&&o.z>uF[3].w+.04){float r=length(g2-vec2(-.0006,.0004)),op=1.-smoothstep(.88,1.02,al);vec3 w=mix(vec3(.46,.43,.40),mix(vec3(.026,.015,.009),vec3(.06,.085,.10),step(.7,H(9.1))*step(1.5,hm)),1.-smoothstep(.0048,.0058,r));w=mix(w,vec3(.003),1.-smoothstep(.0019,.0027,r));w=mix(w,vec3(.9),1.-smoothstep(.0006,.0013,length(g2-vec2(.0014,.0020))));w*=smoothstep(.0052,.0022,g2.y);c=mix(c*mix(1.,.30,ln(al-1.06,.16,.05)*step(0.,g2.y)),w,op);if(op>.5){mat=M_DIFF;ro=.14;}}
    if(H(12.7)<.24&&uWho<9){vec2 q=(e.xy-vec2(sign(o.x)*.001,-.002))/vec2(.0275,.0205);float l=pow(dot(pow(abs(q),vec2(2.6)),vec2(1)),1./2.6),b=max(1.-smoothstep(.98,1.06,l),ln(e.y-.008,.004,px)*step(ax,.10));if(b>.5&&o.z>uF[3].w+.02){c=vec3(.006);mat=M_GLASS;ro=.05;}}
    if(H(14.9)<.22&&length(o.yz-uF[3].zw-vec2(.004,.010))<.0085&&ax>.055){c=vec3(.75);ro=.25;mat=M_DIFF;}
   }
   if(mat==M_SKIN)em=vec3(.25,octE(n));}
 }else if(vT==2||vT==7){float a=H(2.3),b=H(4.9),v=fr?1.:0.;float th=(vT==7)?0.:1.;
  if(kd==1){c=C1[int(a*7.99)];if(a<.125)c*=.72+.56*nz;float rib=step(.5,fract(ax*110.+o.z*60.));if(o.y<hem+.055)c*=mix(.80,.62+.38*rib,1.-smoothstep(.002,.008,px));c*=1.-.6*ln(o.y-hem-.055,.004,px);
   if(!sl&&fr){float k=max(abs(o.y-hem-.135)-.075,ax-.150+.35*max(0.,o.y-hem-.12));c*=1.-.55*ln(k,.004,px);if(b<.5)c=mix(c,vec3(.10),ln(o.x,.007,px)*.8);else if(b<.72&&ax<.13&&abs(o.y-yc-.075)<.055){float t=abs(fract((o.x+.13)*15.)-.5)*step(abs(o.y-yc-.075),.040);c=mix(c,c.r+c.g+c.b>.6?vec3(.02):vec3(.62),smoothstep(.16,.20,t)*step(.05,vn(vec2(floor((o.x+.13)*15.)*3.1+vS*9.,o.y*60.))-.42));}
    float ds=ln(ax-.030+.010*sin(o.y*20.),.0065,px)*step(yn-.21,o.y)*step(o.y,yn-.02);c=mix(c,vec3(.60),ds);}}
  else if(kd==2||kd==5){c=kd==2?(uWho==4?C2[int(a*3.99)%4==2?0:int(a*3.99)]:C2[int(a*5.99)]):C5[int(a*6.99)];float wv=mix(1.,.80+.40*nz,1.-smoothstep(.003,.012,px));if(uWho==1&&b<.4)wv*=.86+.28*step(.5,fract((o.y+abs(fract(o.x*22.)-.5)*.09)*45.));c*=wv;float yb=yn-op*S,t=clamp((o.y-yb)/(yn-yb),0.,1.4),wd=.082*S*pow(t,.85);
   if(!sl&&fr&&o.y<yn+.05){float d=ax-wd;if(o.y>yb&&d<0.){bool suit=uWho==4;vec3 sh=suit?mix(vec3(.62),vec3(.36,.46,.62),step(.6,b)):kd==5?mix(vec3(.50,.45,.38),vec3(.02),step(.5,b)):mix(vec3(.60),vec3(.10,.11,.13),step(.45,b));c=sh*(.92+.12*nz);if(suit||(kd==2&&b<.45)){float tw=mix(.017,.034,smoothstep(yn,yb,o.y))*S;if(ax<tw){float g=H(7.7);c=g<.35?vec3(.10,.010,.016):g<.7?vec3(.012,.020,.060):vec3(.03);c*=1.+.9*step(.62,fract((o.x+o.y)*42.))*(1.-smoothstep(.002,.007,px));ro=.5;}else c*=1.-.35*ln(ax-tw,.006,px);}ao*=.62+.38*smoothstep(0.,-.03,d);}
    else{if(o.y>yb-.02){float lw=.064*S*smoothstep(0.,.35,t)+.004;c*=1.-.6*ln(d,.0045,px);c*=1.-.5*ln(d-lw,.0045,px)*step(0.,t);c*=1.-.6*ln(o.y-yn+.115*S+(ax-.09)*.5,.004,px)*step(0.,d)*step(d,lw);if(d<lw)n=normalize(n+vec3(0,.10,0));}else c*=1.-.65*ln(o.x-.018,.0045,px);
     for(int i=0;i<3;i++){float y=yb-.012-float(i)*.115*S;if(y<yh-.06*S)break;float r=length(vec2(o.x-(kd==5?.055:.006),o.y-y));c=mix(c,vec3(.012),1.-smoothstep(.0085,.0085+px,r));}
     float pk=max(abs(o.y-yh-.050*S)-.026,abs(ax-.125*S)-.070*S);c*=1.-.55*ln(pk,.0040,px);if(uWho==4&&b>.3){vec2 q=vec2(o.x-.092*S,o.y-yc-.085*S);if(abs(q.x)<.030&&q.y>-.004&&q.y<.018-abs(q.x+.008)*.5)c=vec3(.58);}}}
   else if(!sl&&!fr&&o.y<yh+.05)c*=1.-.6*ln(o.x,.004,px);
   if(kd==5&&!sl&&H(6.1)<.6){float q=o.y-yh-.145*S;c*=1.-.6*max(ln(q-.024,.004,px),ln(q+.024,.004,px));if(abs(q)<.024)c*=.82;}}
  else if(kd==3){c=C3[int(a*7.99)];ro=.46;float q=abs(fract((o.y-.013*abs(sin(o.x*9.)))/.082)-.5)*2.,cr=vn(vec2(o.x*70.,o.y*38.)+o.z*50.);c*=1.-.62*smoothstep(1.-.10-px*9.,1.,q);c*=.86+.28*cr;n=normalize(n+vec3(cr-.5,(cr-.5)*.7,0)*.30*(1.-smoothstep(.003,.014,px)));if(fr&&!sl)c=mix(c,vec3(.05),ln(o.x,.010,px)*.85);ao*=1.-.35*smoothstep(.8,1.,q);}
  else if(kd==4){if(a<.42){vec3 k=a<.16?vec3(.24,.020,.018):a<.30?vec3(.030,.055,.13):vec3(.035,.075,.045);vec2 q=vec2(sl?dot(o.xy,normalize(vec2(sign(o.x),1.)))*sign(o.x):o.x+.03*B.x,o.y)*8.5;float f=1.-smoothstep(.006,.022,px),u=smoothstep(.42,.48,abs(fract(q.x)-.5)*2.*.9),w=smoothstep(.42,.48,abs(fract(q.y)-.5)*2.*.9);c=mix(k*.75,mix(k*.35,mix(k,k*.10,u*.55+w*.55),1.),f);c=mix(c,vec3(.42),.55*f*max(ln(fract(q.x)-.5,.05,px*8.),ln(fract(q.y)-.5,.05,px*8.)));}
   else c=a<.62?vec3(.56,.555,.54):a<.75?vec3(.014):a<.88?vec3(.095,.135,.20):vec3(.075,.078,.05);c*=.9+.2*nz;if(fr&&!sl&&(a<.42||a>.75)){c*=1.-.45*ln(o.x-.014,.003,px);for(int i=0;i<6;i++)c=mix(c,vec3(.45),1.-smoothstep(.0048,.0048+px,length(vec2(o.x,o.y-yn+.07*S+float(i)*.088*S))));c*=1.-.4*ln(max(abs(o.y-yc-.05*S)-.058,abs(o.x-.085*S)-.045),.003,px);}}
  else if(kd==6){int i=int(a*5.99);c=C6[i];ro=i==1?.30:i==2?.80:.85;if(i==1||i==5){float g=vn(o.xy*90.+o.z*70.);n=normalize(n+vec3(g-.5)*.22);}else c*=.82+.36*nz;if(i==0){float f=vn(o.xy*26.+o.z*20.);c*=.80+.5*f;}
   if(o.y<hem+.045)c*=i==0?.92:.74+.2*step(.5,fract(ax*110.+o.z*60.))*(1.-smoothstep(.002,.008,px));c*=1.-.55*ln(o.y-hem-.045,.0035,px);if(!sl&&fr){float zx=i==1?o.x-.035-.30*max(0.,o.y-yc):o.x;c=mix(c,vec3(.30),ln(zx,.0065,px)*.8);c*=1.-.5*ln(max(abs(o.y-yc-.045*S)-.050,abs(ax-.088*S)-.044),.0035,px)*step(float(i),1.5);c*=1.-.5*ln(ax-.105*S+.12*(o.y-hem),.0032,px)*step(o.y,yh+.09);if(o.y>yn-.085*S&&ax<.045*S*smoothstep(yn-.09*S,yn,o.y)+.01)c=vec3(.46,.44,.41);}}
  else{c=C7[int(a*5.99)];c*=.9+.2*nz;if(b<.55){vec2 q=vec2(atan(o.x,o.z)*.17+o.x*.5,o.y)*21.;vec2 id=floor(q),f=fract(q)-.5-(h22(id+vS)-.5)*.5;float r=length(f),k=1.-smoothstep(.15,.15+px*18.,r*(1.+.35*sin(atan(f.y,f.x)*5.)));c=mix(c,h12(id+3.)<.5?vec3(.50,.42,.34):vec3(.42,.10,.09),k*step(h12(id+7.),.6));}if(vT==2)c*=1.-.5*ln(o.y-uF[1].w-.13*S,.016,px);}
 }else if(vT==3){float a=H(17.3);int i=uWho==4||uWho==1?(a<.5?2:3):uWho==7?2:int(a*5.99);c=CB[i];ro=.88;c*=.84+.32*nz;if(i<2){float f=smoothstep(.01,.09,o.z)*exp(-pow((o.y-yh*.60)/(.17*S),2.)),kn=exp(-pow((o.y-yh*.545)/(.05*S),2.))*smoothstep(.02,.08,o.z);c=mix(c,c*2.1+.012,f*.45+kn*.25);c*=1.-.35*vn(o.xy*vec2(60.,14.)+o.z*40.);}
   c*=1.-.42*ln(B.z-.05,.07,.02)*step(.35,abs(B.x));c*=1.-.35*ln(o.y-uF[3].w*0.-.105*S,.004,px);
 }else if(vT==4||vT==8){float a=H(21.7);bool lea=uWho==1||uWho==4||uWho==5;if(lea){c=a<.6?vec3(.010):vec3(.050,.024,.013);ro=.24;mat=M_DIFF;if(o.y<.004)c=vec3(.012);}else{c=a<.38?vec3(.56,.55,.53):a<.62?vec3(.013):a<.75?vec3(.15):a<.86?vec3(.30,.022,.022):vec3(.016,.030,.085);ro=.62;if(o.y<.012){c=a>.38&&a<.5?vec3(.02):vec3(.52,.51,.48);c*=1.-.4*ln(o.y-.002,.003,px);}else if(o.z>.05&&o.y>.045&&fract(o.z*70.)<.45)c=mix(c,vec3(.55),.7*(1.-smoothstep(.002,.006,px)));}c*=mix(.72,1.,vn(o.xz*60.));
 }else if(vT==5){float a=H(25.1);if(uWho==6){c=a<.5?vec3(.46,.41,.32):a<.75?vec3(.012):vec3(.20,.045,.035);c*=.85+.3*nz;}else if(uWho==0||uWho==9){c=a<.4?vec3(.012):a<.6?vec3(.030,.040,.075):a<.8?vec3(.065,.070,.045):vec3(.28,.045,.030);c*=.85+.3*nz;ro=.7;float zc=min(abs(o.y-yc-.13*S),abs(o.y-yc+.045*S));c*=1.-.5*ln(zc,.005,px)*step(o.z,0.);}else{c=a<.55?vec3(.011):a<.8?vec3(.080,.038,.019):vec3(.17,.10,.055);ro=.46;mat=M_DIFF;}
 }else if(vT==6){float a=H(29.9);c=uWho==1?(a<.4?vec3(.115,.018,.022):a<.7?vec3(.13,.13,.135):vec3(.030,.045,.085)):uWho==3?(a<.45?vec3(.012,.018,.045):a<.75?vec3(.011):vec3(.42)):a<.35?vec3(.015):a<.6?vec3(.20,.045,.030):a<.8?vec3(.13):vec3(.36,.22,.035);if(uWho==2||uWho==1)c*=.62+.55*step(.5,fract(atan(o.x,o.z-uF[3].w)*24.+o.y*8.*float(uWho==1)))*(1.-smoothstep(.002,.010,px))+.25*smoothstep(.002,.010,px);if(uWho==3&&o.z>.14&&length(vec2(o.x,o.y-uF[0].y-.082*S))<.022)c=vec3(.5);
 }else if(vT==9){mat=M_GLASS;ro=.04;c=vec3(.010);if(B.z>.5){vec2 q=abs(o.xy)-vec2(.0345,.0728);if(max(q.x,q.y)<0.){vec2 g=o.xy*vec2(9.,5.);em=mix(vec3(.30,.42,.60),vec3(.55,.50,.42),.5+.5*sin(g.y*5.+vS*40.+g.x*3.))*.55*(.5+.5*step(.4,vn(g*4.+vS*50.)));}}else if(B.z<-.5){c=mix(vec3(.014),vec3(.22,.22,.24),step(.5,H(33.)));ro=.25;vec2 q=o.xy-vec2(-.018,.052);if(max(abs(q.x),abs(q.y))<.016){c=vec3(.02);if(length(abs(q)-vec2(.007))<.0052)c=vec3(.003);}}
 }else{c=vec3(.60,.59,.56);ro=.6;mat=M_DIFF;if(o.y>.044)c=vec3(.62);else if(abs(o.y+.005)<.028)c=vec3(.21,.125,.065);}
 gb(c,mat,n,ro,em,ao,1.,vQ);}`);
const pFolkS=prog('folks',SKIN+`
void main(){vec4 A,B,C;int ca;float bl;if(!pose(A,B,C,ca,bl)){gl_Position=vec4(0,0,2,-1);return;}vec4 h=vec4(p0*2.2,1);vec3 p=vec3(dot(A,h),dot(B,h),dot(C,h))*a6.z;float c=cos(a5.w),s=sin(a5.w);gl_Position=uVP*vec4(a5.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)-uCam,1.);}`,'void main(){}');
function bind(p,w,P){gl.uniform1i(p.u.uWho.l,w)}
function draw(){if(!who||!nAll)return;for(const P of who)for(let l=0;l<2;l++)if(P.ins[l].n)blobs(P.ins[l].b,0,P.ins[l].n,[.15,.13,.03,.17],70);use(pFolk,{tPose:{t:tPose},uDt:R.film?0:1/60});who.forEach((P,w)=>{let on=0;for(let l=0;l<3;l++){const q=P.ins[l];if(!q.n)continue;if(!on++){gl.uniform1i(pFolk.u.uWho.l,w);gl.uniform4fv(pFolk.u.uF.l,P.f);gl.uniform4f(pFolk.u.uSk.l,...P.k.tone,P.k.hair,0)}gl.uniform1i(pFolk.u.uFine.l,l<2?1:0);gl.bindVertexArray(P.va[l][l]);gl.drawElementsInstanced(gl.TRIANGLES,P.lod[l].ni,gl.UNSIGNED_SHORT,0,q.n)}})}
function shadow(i,Pn,g){if(!who||!nAll||i>1)return;use(pFolkS,{...g,tPose:{t:tPose}});who.forEach((P,w)=>{gl.uniform1i(pFolkS.u.uWho.l,w);for(let l=0;l<3;l++){const q=P.ins[l],m=Math.max(l,i?2:1);if(!q.n||(l===2&&!i))continue;gl.uniform1i(pFolkS.u.uFine.l,l<1?1:0);gl.bindVertexArray(P.va[l][m]);gl.drawElementsInstanced(gl.TRIANGLES,P.lod[m].ni,gl.UNSIGNED_SHORT,0,q.n)}})}
