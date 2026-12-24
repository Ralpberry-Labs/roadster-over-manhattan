// The Flatiron, from its own outline: a rusticated base, a patterned shaft with three shallow bays on each long side,
// an arcaded crown and a cornice that sails out over the street. Walls go through the façade shader (style 11), mouldings are real.
const A=[596.7,1790.8],C1=[598.55,1788.1],C2=[601.9,1787.8],B=[604.1,1789.7],D=[625.3,1839.9],S0=[622.4,1843.2],S1=[599.5,1843.1],E=[596.5,1839.3];
export const COL=[A,C1,C2,B],ZONE=[[0,18.3,82],[18.3,65.1,78],[65.1,80.7,78],[80.7,85.2,90]];
const bez=(a,c,b,n)=>Array.from({length:n-1},(_,i)=>{const t=(i+1)/n,u=1-t;return[u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]});
// corner points in the order the walls run: south front, round the corner, up Fifth Avenue, round the prow, down Broadway
export function outline(bays){const long=(a,b,n,at)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=dz/l,nz=-dx/l,q=(k,o)=>[a[0]+dx*k/n-nx*o*-1,a[1]+dz*k/n-nz*o*-1],r=[a];if(bays)for(const k of at)r.push(q(k,0),q(k+1,.75),q(k+2,.75),q(k+3,0));r.push(b);return r};
 return[S0,S1,...bez(S1,[596.55,1843.1],E,6),...long(E,A,17,[2,7,12]),C1,C2,...long(B,D,19,[3,8,13]),...bez(D,[626.6,1843.2],S0,6)]}
export const ringOf=()=>outline(false);
// [x0,z0,x1,z1,base,top,floor height,zone]
export function walls(){const o=[];ZONE.forEach(([b,t,fh],z)=>{const r=outline(z===1);r.forEach((p,i)=>{const q=r[(i+1)%r.length];o.push([p[0],p[1],q[0],q[1],b,t,fh,z])})});return o}
// a moulding drawn along a closed outline, mitred at every corner
export const sweep=(o,r,prof)=>{const n=r.length,off=r.map((p,i)=>{const a=r[(i+n-1)%n],b=r[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),n1=[-u[1]/lu*-1,u[0]/lu*-1],n2=[-v[1]/lv*-1,v[0]/lv*-1],m=[n1[0]+n2[0],n1[1]+n2[1]],k=2/(m[0]*m[0]+m[1]*m[1]);return[m[0]*k,m[1]*k]});
  for(let j=0;j<prof.length-1;j++){const[a,y0,ao]=prof[j],[b,y1]=prof[j+1];o.ao=ao??1;for(let i=0;i<n;i++){const k=(i+1)%n,P=(q,w,y)=>[r[q][0]+off[q][0]*w,y,r[q][1]+off[q][1]*w];o.quad(P(i,a,y0),P(k,a,y0),P(k,b,y1),P(i,b,y1))}}o.ao=1};
// walks along the outline and hands out evenly spaced places: position, outward direction, angle
export const walk=(r,step,f)=>{const n=r.length;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.35)continue;const m=Math.max(1,Math.round(l/step)),ux=dx/l,uz=dz/l,nx=uz,nz=-ux;for(let k=0;k<m;k++){const u=(k+.5)*l/m;f(a[0]+ux*u,a[1]+uz*u,nx,nz,l/m)}}};
export function flatiron(Geo,DIFF){const o=new Geo(),T={mat:DIFF,col:[.46,.405,.315],ro:.72,tint:5,em:0};o.set(T);
 const base=outline(false),shaft=outline(true),at=(x,z,nx,nz)=>o.push([nz,0,-nx,0,0,1,0,0,nx,0,nz,0,x,0,z,1]);
 sweep(o,base,[[-.1,5.95,.6],[.16,6.0],[.16,6.10],[.30,6.22],[.34,6.36],[-.1,6.42]]);
 // the shelf the shaft stands on, and the one the crown stands on
 sweep(o,shaft,[[-1.3,17.35,.45],[.12,17.4,.55],[.12,17.75,.7],[.22,17.80],[.30,17.98],[.52,18.10,.8],[.58,18.14],[.58,18.42],[.68,18.55],[.70,18.66],[-1.2,18.78]]);
 walk(shaft,.42,(x,z,nx,nz)=>{at(x,z,nx,nz);o.box([0,17.90,.30],[.21,.17,.34]);o.pop()});
 sweep(o,shaft,[[-1.3,64.3,.5],[.10,64.3,.6],[.14,64.65],[.28,64.80],[.34,64.98],[.48,65.10],[.50,65.30],[-1.2,65.42]]);
 sweep(o,base,[[-.1,80.0,.6],[.13,80.0],[.13,80.45],[.26,80.55],[.34,80.72],[.38,80.90],[-.1,80.98]]);
 // round shafts at the prow, one order over another
 for(const[x,z]of COL)for(const[y0,y1,r]of[[6.4,17.4,.40],[18.75,64.3,.34],[65.4,80.0,.36]]){const h=y1-y0;o.lathe([x,y0,z],[[r*1.35,0],[r*1.35,.25],[r*1.12,.42],[r,.55],[r*.97,h*.5],[r*.92,h-.9],[r*1.02,h-.86],[r*1.0,h-.70],[r*1.35,h-.22],[r*1.55,h-.18],[r*1.55,h]],14)}
 // the great cornice: dentils, brackets with a drop, the soffit, the corona and its crown
 sweep(o,base,[[-.1,84.5,.5],[.20,84.55,.6],[.20,84.95,.6],[.36,85.05,.6],[.42,85.22,.5],[.46,85.30,.45],[1.62,85.42,.55],[1.66,85.42,.8],[1.66,85.95],[1.76,86.02],[1.80,86.16],[1.98,86.34],[2.06,86.52],[2.06,86.62],[-.7,86.95]]);
 walk(base,.36,(x,z,nx,nz)=>{at(x,z,nx,nz);o.box([0,84.78,.30],[.20,.26,.26]);o.pop()});
 walk(base,1.43,(x,z,nx,nz)=>{at(x,z,nx,nz);o.ao=.8;o.box([0,85.18,.95],[.30,.38,1.25]);o.box([0,84.86,.52],[.26,.36,.46]);o.box([0,84.52,.34],[.20,.40,.22]);o.ao=1;o.pop()});
 // balustrade, set back a little, with a post at every bay
 const top=86.9;sweep(o,base,[[.42,top,.7],[.42,top+.26],[.30,top+.30],[-.02,top+.30],[-.02,top]]);sweep(o,base,[[.0,top+1.08,.6],[.40,top+1.10],[.44,top+1.18],[.40,top+1.30],[.0,top+1.30],[0,top+1.08]]);
 walk(base,.31,(x,z,nx,nz)=>{at(x,z,nx,nz);o.lathe([0,top+.28,.20],[[.055,0],[.06,.10],[.095,.28],[.05,.56],[.045,.70],[.07,.82]],6);o.pop()});
 walk(base,2.86,(x,z,nx,nz)=>{at(x,z,nx,nz);o.box([0,top+.70,.20],[.62,1.30,.54]);o.box([0,top+1.40,.20],[.74,.14,.66]);o.pop()});
 // the two figures' plinth over the point
 o.lathe([600.2,top+1.2,1789.6],[[1.0,0],[1.0,.5],[.8,.6],[.55,.75],[.5,1.2],[.62,1.3],[.1,1.7],[0,1.72]],20);
 return o}
