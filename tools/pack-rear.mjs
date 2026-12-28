import fs from 'node:fs'
import zlib from 'node:zlib'
import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier'
await S.ready
let raw=zlib.gunzipSync(fs.readFileSync('dist/rig.bin')),o=0,blocks=[]
for(let i=0;i<2;i++){
 const n=raw.readUInt32LE(o),count=raw.readUInt32LE(o+4)
 let base=o;o+=8
 const pos=new Float32Array(n*3),c=new Float32Array(n*3)
 for(let j=0;j<n;j++)for(let k=0;k<3;k++){pos[3*j+k]=raw.readInt16LE(o+j*26+k*2)/50000;c[3*j+k]=raw[o+j*26+9+k]/255}
 o+=26*n
 const t=Uint32Array.from({length:count},(_,j)=>raw.readUInt32LE(o+4*j))
 o+=count*4
 const [lo]=S.simplifyWithAttributes(t,pos,3,c,3,[.022,.022,.022],null,14100*3,.12,['Prune'])
 const nl=Buffer.alloc(4);nl.writeUInt32LE(lo.length)
 console.log(n,count,lo.length)
 blocks.push(raw.subarray(base,o),nl,Buffer.from(Uint32Array.from(lo).buffer))
}
const prior=zlib.gunzipSync(fs.readFileSync('src/cast.bin'))
const stride=prior.readUInt32LE(0)>65535?4:2
let i=0
for(let k=0;k<2;k++){
 i+=8+prior.readUInt32LE(i)*26+prior.readUInt32LE(i+4)*stride
 i+=4+prior.readUInt32LE(i)*stride
}
// Carry over the fabric swatch and rigged body.
if(prior.subarray(i+4,i+8).toString()!=='RIFF')throw Error('Unexpected wardrobe format')
blocks.push(prior.subarray(i))
const packed=zlib.gzipSync(Buffer.concat(blocks),{level:6})
fs.writeFileSync('dist/cast.bin',packed)
