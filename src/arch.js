// Washington Arch in Tuckahoe marble, carved from numbers: coffers, spandrel Victories, trophies on the piers, the frieze of stars and the inscription.
import{sweep,walk}from'./flat.js';
const rect=(x0,x1,z0,z1)=>[[x1,z1],[x0,z1],[x0,z0],[x1,z0]],{sin,cos,sqrt,max,min,abs,PI,hypot,atan2}=Math;
// height of a rounded limb between two points, and of an oval boss
const cap=(x,y,ax,ay,bx,by,ra,rb,k=.6)=>{const dx=bx-ax,dy=by-ay,t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),r=ra+(rb-ra)*t,d=hypot(x-ax-dx*t,y-ay-dy*t);return d<r?sqrt(r*r-d*d)*k:0};
const oval=(x,y,cx,cy,a,b,h)=>{const q=((x-cx)/a)**2+((y-cy)/b)**2;return q<1?h*sqrt(1-q):0};
// a carved slab: heights on a grid become a smooth surface, hollows a little darker
function relief(o,x0,x1,y0,y1,s,z,f){const n=Math.round((x1-x0)/s),m=Math.round((y1-y0)/s),H=new Float32Array((n+1)*(m+1)),at=(i,j)=>H[max(0,min(m,j))*(n+1)+max(0,min(n,i))],id=new Int32Array((n+1)*(m+1)).fill(-1);for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)H[j*(n+1)+i]=f(x0+i*s,y0+j*s);
 const V=(i,j)=>{const k=j*(n+1)+i;if(id[k]<0){const h=H[k],a=(at(i-2,j)+at(i+2,j)+at(i,j-2)+at(i,j+2))/4;o.ao=max(.35,min(1,1-(a-h)*7));id[k]=o.v([x0+i*s,y0+j*s,z+h],(v=>{const l=hypot(...v);return v.map(q=>q/l)})([(at(i-1,j)-at(i+1,j))/(2*s),(at(i,j-1)-at(i,j+1))/(2*s),1]))}return id[k]};
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;if(max(H[k],H[k+1],H[k+n+1],H[k+n+2])<=.002)continue;const a=V(i,j),b=V(i+1,j),c=V(i+1,j+1),d=V(i,j+1);o.i.push(a,b,c,a,c,d)}o.ao=1}
// a winged Victory reaching with a wreath towards the keystone; the drapery streams behind her in long folds
const FE=[];for(let r=0;r<3;r++)for(let i=0;i<10;i++){const a=-.10+i*.150,l=[2.45,1.75,1.05][r]*(1-.030*i);FE.push([6.62,13.02,6.62+cos(a)*l,13.02+sin(a)*l*.70,.10+.030*(r===0),.055,r*.050+i*.006])}
const victory=(x,y)=>{const R=hypot(x,y-9.7);if(R<5.60||x>8.97||y>14.64||x<.95)return 0;let h=0;
 for(const[a,b,c,d,ra,rb,z]of FE){const q=cap(x,y,a,b,c,d,ra,rb,.55);if(q>0)h=max(h,q+z+.02)}
 // the gown: a fan of folds that opens from the waist
 const dx=x-6.55,dy=y-12.72,al=(dx*.70-dy*.714),ac=(dx*.714+dy*.70),w=al<0?.34+.10*al:.34+.20*al-.012*al*al;if(al>-.55&&al<2.75-.25*sin(ac*7)&&abs(ac)<w){const u=ac/w,e=sqrt(max(0,1-u*u)),k=(1-abs(sin(u*6.5+.55*sin(al*2.1)+.8)))*.7+(1-abs(sin(u*11+1.3+.5*sin(al*3))))*.3;h=max(h,e*(.24-.045*al)+.085*k*min(1,max(0,al+.25)*1.6)*min(1,e*2)+.02)}
 // a scarf blown over the legs
 const sy=ac-.30*sin(al*2.3-.4)-.05;if(al>.2&&al<2.9&&abs(sy)<.13)h=max(h,.22-.03*al+.09*sqrt(1-(sy/.13)**2));
 h=max(h,cap(x,y,6.02,13.28,6.62,12.68,.30,.27,.95),cap(x,y,5.80,13.62,6.02,13.36,.095,.12,1.6),oval(x,y,5.66,13.84,.185,.225,.29),oval(x,y,5.80,13.98,.175,.15,.25),oval(x,y,5.93,13.86,.10,.09,.22));
 h=max(h,cap(x,y,5.98,13.38,5.20,13.52,.115,.085,1.5),cap(x,y,5.20,13.52,4.52,13.90,.085,.055,1.5),cap(x,y,6.25,12.98,5.86,12.50,.115,.085,1.5),cap(x,y,5.86,12.50,6.35,12.22,.085,.06,1.6));
 const wr=hypot(x-4.20,y-14.03),wq=abs(wr-.30);if(wq<.10)h=max(h,.10+.06*abs(sin(atan2(y-14.03,x-4.20)*8+(wr-.3)*14))*sqrt(1-(wq/.10)**2));return h};
// arms and banners tied to a pole: cuirass, helmet, round shields, spears, oak below
const trophy=(x,y)=>{let h=0;const a=abs(x);
 for(const[s,t]of[[.95,2.65],[1.22,1.9],[1.30,1.0]])h=max(h,cap(a,y,0,-.6,s,t,.040,.034,.9),oval(a,y,s*1.02,t*1.03+.05,.055,.17,.05));
 h=max(h,cap(a,y,.35,1.5,1.18,1.15,.34,.26,.30)+.02*sin(y*21+a*6)*(cap(a,y,.35,1.5,1.18,1.15,.34,.26)>0),cap(a,y,1.0,1.15,1.15,-.35,.24,.16,.30)+.022*sin(a*30)*(cap(a,y,1.0,1.15,1.15,-.35,.24,.16)>0));
 const d=hypot(a-.78,(y+.55)*.95);if(d<.50)h=max(h,.10+(d<.10?.07:d<.15?.0:d<.36?.02+.018*abs(cos(atan2(y+.55,a-.78)*6)):.045));
 let c=max(oval(x,y,0,.62,.50,.62,.27),oval(x,y,0,.05,.40,.42,.23));if(c>0){c+=.025*(oval(a,y,.19,.86,.19,.17,1)>0)+.012*sin(y*26)*(y<.25?1:0)-.03*(abs(y-.28)<.03?1:0);h=max(h,c)}
 for(let i=0;i<6;i++)h=max(h,cap(a,y,.06+i*.095,-.30,.08+i*.125,-.78,.050,.040,1.1));
 h=max(h,cap(x,y,0,1.2,0,1.5,.11,.11,1.2),oval(x,y,0,1.86,.27,.31,.25),y>1.62&&y<1.70&&a<.33?.24:0,cap(x,y,-.02,2.12,-.02,2.38,.09,.13,.9)+(y>2.1&&a<.14?.012*sin(y*60):0));
 h=max(h,cap(a,y,.5,1.14,.62,.80,.14,.17,.9));
 for(let i=0;i<15;i++){const t=i/14,X=.10+1.12*sin(t*1.45),Y=-2.45+1.55*t*t+.10*t,k=1.25-t*1.1,s=i&1?.9:-.5;h=max(h,cap(a,y,X,Y,X+cos(k+s)*.25,Y+sin(k+s)*.25,.075,.03,.75))}
 h=max(h,cap(a,y,0,-1.2,.55,-1.55,.07,.10,.9),cap(a,y,.55,-1.55,.40,-2.1,.10,.05,.9),oval(x,y,0,-1.2,.13,.13,.14));return h};
// an acanthus leaf curling over the keystone
const leaf=(x,y)=>{const t=(y+.80)/1.62,w=.18+.36*sin(min(1,max(0,t))*2.4+.35)*(1-.12*cos(y*22));const a=abs(x);if(t<0||t>1||a>w)return 0;const e=sqrt(1-(a/w)**2);return max(.02,.10+.20*e*sin(t*2.6+.3)+.05*(1-abs(sin(a*17-y*5)))*min(1,a*9)+(a<.045?.06:0))};
export function arch(Geo,DIFF,archWall){const o=new Geo(),d=new Geo(),B={mat:DIFF,col:[.50,.478,.425],ro:.78,tint:29,em:0},C={...B,col:[.505,.485,.435],tint:19};
 o.set(B);archWall(o,-9.4,9.4,.1,17.6,-3.6,3.6,[{x:0,w:9.1,s:9.7,r:4.55}],36);o.box([0,20.3,0],[18.3,5.4,6.6]);o.set(C);
 for(const s of[-1,1]){const x0=s>0?4.55:-9.4,x1=x0+4.85,r=rect(x0,x1,-3.6,3.6);
  sweep(o,r,[[.62,.1,.7],[.62,1.05],[.56,1.12],[.42,1.16],[.40,1.45],[.30,1.52],[.24,1.66],[.10,1.74],[.08,1.86],[-.05,1.92]]);
  sweep(o,r,[[-.05,8.95,.6],[.07,8.98],[.07,9.22],[.14,9.26],[.14,9.36],[.26,9.46,.8],[.34,9.52],[.34,9.68],[.40,9.78],[-.05,9.86]])}
 // the vault: ribs and sunk squares, each with a flower
 for(let i=0;i<=13;i++){const a=(i/13)*PI,c=cos(a),n=sin(a);o.push([n,-c,0,0,c,n,0,0,0,0,1,0,c*4.48,9.7+n*4.48,0,1]);o.box([0,.02,0],[.20,.15,7.2]);if(i<13){const e=(.5/13)*PI,c2=cos(a+e),n2=sin(a+e);o.pop();o.push([n2,-c2,0,0,c2,n2,0,0,0,0,1,0,c2*4.5,9.7+n2*4.5,0,1]);for(const z of[-3.5,-2.1,-.7,.7,2.1,3.5])o.box([0,.02,z],[.95,.13,.20]);for(const z of[-2.8,-1.4,0,1.4,2.8]){o.push([1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,z,1]);o.lathe([0,0,0],[[.30,0],[.26,.05],[.17,.03],[.12,.10],[0,.12]],10);o.pop()}}o.pop()}
 // bed mouldings, frieze, dentils and the main cornice
 const R=rect(-9.4,9.4,-3.6,3.6);sweep(o,R,[[-.05,14.72,.6],[.10,14.74],[.10,15.02],[.16,15.05],[.16,15.34],[.22,15.37],[.22,15.62],[.34,15.74],[.36,15.84],[.05,15.90,.7],[.05,17.05,.6],[.14,17.10],[.18,17.24],[.18,17.55,.6],[.34,17.62,.6],[.40,17.72,.5],[1.02,17.80,.55],[1.05,17.80,.9],[1.05,18.08],[1.12,18.14],[1.20,18.30],[1.24,18.42],[-.4,18.56]]);
 walk(R,.42,(x,z,nx,nz)=>{o.push([nz,0,-nx,0,0,1,0,0,nx,0,nz,0,x,0,z,1]);o.box([0,17.40,.27],[.24,.25,.20]);o.pop()});walk(R,.94,(x,z,nx,nz)=>{o.push([nz,0,-nx,0,0,1,0,0,nx,0,nz,0,x,0,z,1]);o.ao=.85;o.box([0,17.70,.68],[.30,.16,.62]);o.ao=1;o.pop()});
 const Q=rect(-9.15,9.15,-3.3,3.3);sweep(o,Q,[[.30,18.5],[.30,18.98],[.20,19.05],[.08,19.10],[0,19.16]]);sweep(o,Q,[[0,22.35,.6],[.10,22.40],[.14,22.56],[.42,22.66,.7],[.44,22.86],[.54,23.0],[.56,23.08],[-1,23.2]]);sweep(o,Q,[[-.25,23.1],[-.25,23.46],[-1.2,23.5]]);o.quad([-8,23.48,2.2],[8,23.48,2.2],[8,23.48,-2.2],[-8,23.48,-2.2]);
 for(const s of[1,-1]){const m=[s,0,0,0,0,1,0,0,0,0,s,0,0,0,0,1];o.push(m);d.push(m);d.set(C);
  // the ring of the arch, stepped, and its keystone
  const N=48,pr=[[4.55,.0],[4.55,.10],[4.84,.10],[4.86,.17],[5.14,.17],[5.16,.25],[5.36,.25],[5.44,.12],[5.46,0]];for(let i=0;i<N;i++){const a=i/N*PI,b=(i+1)/N*PI;for(let j=0;j<pr.length-1;j++){const P=(t,[r,h])=>[cos(t)*r,9.7+sin(t)*r,3.6+h];o.quad(P(b,pr[j]),P(a,pr[j]),P(a,pr[j+1]),P(b,pr[j+1]))}}
  for(const[y0,y1,w0,w1,z]of[[13.9,15.6,.52,.74,.62]]){o.quad([-w0,y0,3.6+z*.75],[w0,y0,3.6+z*.75],[w1,y1,3.6+z],[-w1,y1,3.6+z]);for(const e of[-1,1])o.quad([e*w0,y0,3.6],[e*w0,y0,3.6+z*.75],[e*w1,y1,3.6+z],[e*w1,y1,3.6]);o.quad([-w0,y0,3.6],[w0,y0,3.6],[w0,y0,3.6+z*.75],[-w0,y0,3.6+z*.75]);o.quad([-w1,y1,3.6+z],[w1,y1,3.6+z],[w1,y1,3.6],[-w1,y1,3.6])}
  d.push([1,0,0,0,0,1,0,0,0,0,1,0,0,14.75,0,1]);relief(d,-.60,.60,-.82,.84,.020,4.16,leaf);d.pop();
  // frames: rails with a rounded inner step
  const frame=(x0,x1,y0,y1,z,w=.16,h=.09)=>{o.box([(x0+x1)/2,y0,z],[x1-x0+w,w,h*2]);o.box([(x0+x1)/2,y1,z],[x1-x0+w,w,h*2]);o.box([x0,(y0+y1)/2,z],[w,y1-y0,h*2]);o.box([x1,(y0+y1)/2,z],[w,y1-y0,h*2]);o.box([(x0+x1)/2,y0+w*.8,z],[x1-x0-w,w*.5,h]);o.box([(x0+x1)/2,y1-w*.8,z],[x1-x0-w,w*.5,h])};
  for(const e of[-1,1]){frame(e*6.98-1.72,e*6.98+1.72,2.35,8.55,3.6);d.push([1,0,0,0,0,1,0,0,0,0,1,0,e*6.98,5.35,0,1]);relief(d,-1.55,1.55,-2.85,2.95,.044,3.6,trophy);d.pop();d.push([e,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);relief(d,.95,8.97,9.95,14.64,.036,3.6,victory);d.pop()
   ;for(const x of[5.05,8.75])o.box([e*x,20.75,3.36],[.72,3.2,.24]);frame(e*6.9-1.28,e*6.9+1.28,19.45,22.0,3.3,.12,.07);
   d.push([1,0,0,0,0,1,0,0,0,0,1,0,e*6.9,20.75,0,1]);relief(d,-1.05,1.05,-1.05,1.05,.030,3.3,(x,y)=>{const r=hypot(x,y),q=abs(r-.72),a=atan2(y,x);let h=q<.17?.16*sqrt(1-(q/.17)**2)*(.62+.38*abs(sin(a*13+(r-.72)*9))):0;h=max(h,cap(abs(x),y,.05,-.80,.45,-1.0,.07,.05,.8),oval(x,y,0,-.74,.13,.11,.13));for(let i=0;i<5;i++){const t=PI/2+i*PI*.4;h=max(h,cap(x,y,0,0,cos(t)*.36,sin(t)*.36,.115,.02,.9))}return h});d.pop()}
  frame(-4.45,4.45,19.40,22.05,3.3,.14,.08);
  o.set({...C,tint:18});for(let k=0;k<4;k++){const y=21.52-k*.56,c=k%4,U=(x,v)=>[(c+x)/4,(0+v)/16];o.quad([-4.2,y-.30,3.312],[4.2,y-.30,3.312],[4.2,y+.30,3.312],[-4.2,y+.30,3.312],[U(.01,.04),U(.99,.04),U(.99,.96),U(.01,.96)])}o.set(C);
  // thirteen stars and the W between them
  for(let k=0;k<25;k++){const x=(k-12)*.735,y=16.48,z=3.65;if(k&1){const q=.24;for(const[a,b]of[[[-1.05,1],[-.55,-1]],[[-.55,-1],[0,.62]],[[0,.62],[.55,-1]],[[.55,-1],[1.05,1]]]){const A=[x+a[0]*q,y+a[1]*q],B=[x+b[0]*q,y+b[1]*q];o.bar([A[0],A[1],z+.02],[B[0],B[1],z+.02],.050,4)}}else{const c=o.v([x,y,z+.12],[0,0,1]);for(let i=0;i<10;i++){const p=j=>{const a=PI/2+j*PI/5,r=j&1?.135:.345;return[x+cos(a)*r,y+sin(a)*r,z+.012]},a=p(i),b=p(i+1),n=[cos(PI/2+(i+.5)*PI/5)*.55,sin(PI/2+(i+.5)*PI/5)*.55,.62];const u=o.v([x,y,z+.12],n),v=o.v(a,n),w=o.v(b,n);o.i.push(u,v,w)}}}
  o.pop();d.pop()}
 return[o,d]}
