// Sends only what belongs: for every detail range, the copies inside it and in view. A patch that lies wholly in one range is drawn from its own buffer;
// one that straddles two is sorted here first. The shaders still have the last word on distance, so the picture does not change.
import{gl}from'./gl.js';
let A=new Float32Array(1<<17),n=0,rec=[],Q=null;const slots=new Map();
const room=k=>{if((n+k)*8<=A.length)return;const b=new Float32Array(Math.max(A.length*2,(n+k)*8));b.set(A);A=b};
// slot = one stream buffer per pass; eye = where distances count from; o = origin the planes are relative to
export function queue(slot,eye,Pn,o,np){n=0;rec=[];Q={slot,eye,o,P:Pn.slice(0,np).map(q=>[q[0],q[1],q[2],q[3]-q[0]*o[0]-q[1]*o[1]-q[2]*o[2],Math.hypot(q[0],q[1],q[2])])}}
export const state=f=>{rec.push({f})};
const seen=b=>{for(const q of Q.P)if(q[0]*(q[0]>0?b[3]:b[0])+q[1]*(q[1]>0?b[4]:b[1])+q[2]*(q[2]>0?b[5]:b[2])+q[3]<0)return false;return true};
const FEW=96,put=(g,at,c)=>{const l=rec[rec.length-1];if(l&&l.g===g&&l.at!==undefined&&l.at+l.c===at)l.c+=c;else rec.push({g,at,c})};
// for whole blocks: is anything in this box in view and nearer than far?
export const near=(bb,far)=>{const e=Q.eye;let d=0;for(let k=0;k<3;k++){const m=Math.max(bb[k]-e[k],0,e[k]-bb[k+3]);d+=m*m}return d<far*far&&seen(bb)};
// g mesh, v its ready vertex array for all copies, a the copies (8 numbers each), c how many, bb their box or null, r a fixed size or 0 to use the mesh's own
export function add(g,v,a,c,bb,lo,hi,r=0){if(!c)return;const e=Q.eye;if(bb){let d0=0,d1=0;for(let k=0;k<3;k++){const l=bb[k]-e[k],h=e[k]-bb[k+3],m=Math.max(l,0,h),f=Math.max(Math.abs(l),Math.abs(h));d0+=m*m;d1+=f*f}if(d0>=hi*hi||d1<lo*lo||!seen(bb))return;if(d0>=lo*lo&&d1<hi*hi&&c*g.ni<60000){/* a handful is cheaper to copy along with the others of its kind than to order on its own */if(c>FEW){rec.push({g,v,c});return}room(c);const s=n;A.set(a.length===c*8?a:a.subarray(0,c*8),s*8);n+=c;put(g,s,c);return}}
 room(c);const s=n,L=lo>0?(lo-.05)**2:-1,H=(hi+.05)**2,P=Q.P,m=P.length;
 for(let i=0,j=0;i<c;i++,j+=8){const x=a[j],y=a[j+1],z=a[j+2],dx=x-e[0],dy=y-e[1],dz=z-e[2],d=dx*dx+dy*dy+dz*dz;if(d<L||d>H)continue;const R=r||g.rad*Math.max(Math.abs(a[j+4]),Math.abs(a[j+5]),Math.abs(a[j+6]))+.5;let ok=true;for(let k=0;k<m;k++){const q=P[k];if(q[0]*x+q[1]*y+q[2]*z+q[3]<-R*q[4]){ok=false;break}}if(!ok)continue;const o=n*8;for(let k=0;k<8;k++)A[o+k]=a[j+k];n++}
 if(n>s)put(g,s,n-s)}
export function flush(){let S=slots.get(Q.slot);if(!S)slots.set(Q.slot,S={b:gl.createBuffer(),v:new Map()});if(n){gl.bindBuffer(gl.ARRAY_BUFFER,S.b);gl.bufferData(gl.ARRAY_BUFFER,A,gl.STREAM_DRAW,0,n*8)}
 let f=null;for(const q of rec){if(q.f){f=q.f;continue}if(f){f();f=null}if(q.at===undefined)gl.bindVertexArray(q.v);else{let v=S.v.get(q.g);if(!v)S.v.set(q.g,v=q.g.vao(S.b));gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,S.b);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,q.at*32);gl.vertexAttribPointer(6,4,gl.FLOAT,false,32,q.at*32+16)}gl.drawElementsInstanced(gl.TRIANGLES,q.g.ni,q.g.it,0,q.c)}rec=[]}
