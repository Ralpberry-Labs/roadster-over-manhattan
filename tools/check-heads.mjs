// Validate both the camera mesh and shadow / distance index buffers.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const data=gunzipSync(fs.readFileSync('src/cast.bin'))
let cursor=0
const read=()=>{const n=data.readUInt32LE(cursor);cursor+=4;return n}
for(let i=0;i<2;i++){
 const vertices=read(),count=read()
 const parts=new Set()
 for(let j=0;j<vertices;j++)parts.add(data[cursor+j*26+12])
 assert.deepEqual([...parts].sort(),[0,1,2,3,4])
 cursor+=vertices*26
 for(const level of ['close','far']){
   const size=level==='close'?count:read()
   assert(size>0&&size%3===0)
   let max=0
   for(let j=0;j<size;j++)max=Math.max(max,read())
   assert(max<vertices)
   if(level==='close')assert(max>65535,'32-bit index range unused')
   console.log({rider:3+i,level,vertices,triangles:size/3,max})
 }
}
// Only the garment swatch is allowed in the public pack.
assert.equal(data.toString('latin1').split('WEBP').length,2)
assert(!data.includes(Buffer.from('89504e470d0a1a0a','hex')))
{
 const length=read()
 assert.equal(data.toString('ascii',cursor,cursor+4),'RIFF')
 assert.equal(data.toString('ascii',cursor+8,cursor+12),'WEBP')
 cursor+=length
}
const vertices=read(),faces=read()
cursor+=vertices*24+faces*6
assert.equal(data.length-cursor,(4-cursor%4)%4)
assert(data.subarray(cursor).every(v=>v===0))
