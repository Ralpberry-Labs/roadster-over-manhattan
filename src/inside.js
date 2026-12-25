// Is a point inside a polygon with holes? The same crossing count as always, but the edges are sorted into bands of z once, and a question only looks at the edges of its own band: the others could not have crossed anyway, so the answer is exactly the same, for a fraction of the work.
// f: the corners, flat [x,z,x,z,...]; st: where each ring starts, and the end. The bands are kept on the object o
export function inside(o,f,st,x,z){let b=o.bd;if(!b){let z0=1e9,z1=-1e9;for(let i=1;i<f.length;i+=2){if(f[i]<z0)z0=f[i];if(f[i]>z1)z1=f[i]}const n=Math.max(4,Math.min(512,f.length>>4)),k=n/((z1-z0)||1),B=[];for(let i=0;i<n;i++)B.push([]);
  for(let r=0;r<st.length-1;r++)for(let i=st[r],j=st[r+1]-2;i<st[r+1];j=i,i+=2){let a=f[i+1],c=f[j+1];if(a>c){const t=a;a=c;c=t}let p=Math.floor((a-z0)*k),q=Math.floor((c-z0)*k);if(p<0)p=0;if(q>n-1)q=n-1;for(;p<=q;p++)B[p].push(i,j)}
  b=o.bd={z0,k,n,B:B.map(e=>Int32Array.from(e))}}
 const q=Math.floor((z-b.z0)*b.k);if(q<0||q>=b.n)return false;const E=b.B[q];let c=false;for(let e=0;e<E.length;e+=2){const i=E[e],j=E[e+1];if((f[i+1]>z)!==(f[j+1]>z)&&x<(f[j]-f[i])*(z-f[i+1])/(f[j+1]-f[i+1])+f[i])c=!c}return c}
