// One midpoint per edge. Project the chord onto the endpoint tangent
// planes before interpolating so a curved silhouette gains real volume.
import {gl,buf} from './gl.js'

export function fineFace({indices,streams},occlusion){
 const [position,normal]=streams
 const count=position.length/3
 const edges=new Map(),pairs=new Uint32Array(2*indices.length)
 const triangles=new Uint32Array(indices.length*4)
 function split(i,j){
   const key=Math.min(i,j)*count+Math.max(i,j)
   let m=edges.get(key)
   if(m!==undefined)return m
   const next=edges.size
   pairs[next*2]=i;pairs[next*2+1]=j
   m=count+next;edges.set(key,m)
   return m
 }
 for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2]
   const ab=split(a,b),bc=split(b,c),ca=split(c,a)
   triangles.set([a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca],i*4)
 }
 const size=count+edges.size
 streams[7]=occlusion
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 for(let id=0;id<streams.length;id++){
   const src=streams[id],n=src.length/count
   const dst=new src.constructor(size*n)
   dst.set(src)
   for(let m=0;m<size-count;m++){
     const i=pairs[m*2],j=pairs[m*2+1],a=i*n,b=j*n,d=(m+count)*n
     if(id===5||id===6){
       // Skinning indices are categorical. Only interpolate weights
       // within a matching palette. Preserve the nearest rig elsewhere.
       const palette=streams[5]
       const same=palette[a]===palette[b]&&palette[a+1]===palette[b+1]&&
         palette[a+2]===palette[b+2]&&palette[a+3]===palette[b+3]
       for(let k=0;k<n;k++)dst[d+k]=same?Math.round((src[a+k]+src[b+k])*.5):src[a+k]
       continue
     }
     for(let k=0;k<n;k++)dst[d+k]=(src[a+k]+src[b+k])*.5
     if(id!==0)continue
     let left=0,right=0,align=0
     for(let k=0;k<3;k++){
       const chord=src[b+k]-src[a+k]
       left+=chord*normal[a+k];right+=chord*normal[b+k]
       align+=normal[a+k]*normal[b+k]
     }
     if(align>.65)for(let k=0;k<3;k++){
       const arc=(right*normal[b+k]-left*normal[a+k])*.125
       dst[d+k]+=Math.min(.00032,Math.max(-.00032,arc))
     }
   }
   const type=dst instanceof Float32Array?gl.FLOAT:dst instanceof Int16Array?gl.SHORT:gl.UNSIGNED_BYTE
   gl.bindBuffer(gl.ARRAY_BUFFER,buf(dst))
   gl.enableVertexAttribArray(id)
   if(id===5)gl.vertexAttribIPointer(id,n,type,0,0)
   else gl.vertexAttribPointer(id,n,type,type===gl.UNSIGNED_BYTE,0,0)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf(triangles,gl.ELEMENT_ARRAY_BUFFER))
 gl.bindVertexArray(null)
 return {vao,vertices:size,ni:triangles.length}
}
