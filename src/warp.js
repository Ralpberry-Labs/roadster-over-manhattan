// The car on its way back: a line of light across the sky, bright at its head, thin and blue behind it.
import {gl,prog,use,buf,V} from './gl.js'
import {R} from './render.js'
import {crew} from './crew.js'
import {hero} from './hero.js'
const pWarp=prog('warp',`
#include common
layout(location=0) in vec2 a0;uniform vec3 uA,uB;uniform float uW,uPix;out vec2 vS;out float vK;
void main(){vec3 p=mix(uB,uA,a0.y)-uCam,d=normalize(uB-uA),x=normalize(cross(d,p));float D=length(p),w=uW*(1.-a0.y*.7),W=max(w,D*uPix*1.6);vS=vec2(a0.x,a0.y);vK=w/W;gl_Position=uVP*vec4(p+x*a0.x*W,1.);}`,`
#include common
in vec2 vS;in float vK;uniform float uK,uT0;out vec4 o;
void main(){float x=vS.x*vS.x,g=exp(-x*5.)*(1.-x),c=exp(-x*60.),y=vS.y,a=uK*vK*pow(1.-y,1.6);float f=.75+.25*sin(y*90.+uT0*60.);o=vec4(vec3(.16,.42,1.)*g*a*1.5*f+vec3(.75,.90,1.)*c*a*7.*exp(-y*2.2)+vec3(.55,.22,1.)*g*a*.35*y,0.);}`)
let vao
export function initWarp(){
 const a=[];for(let i=0;i<=40;i++){const t=(i/40)**2;a.push(-1,t,1,t)}
 vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(new Float32Array(a));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.bindVertexArray(null)
 let gone=null
 R.fwd.push((_,cam,pix)=>{
  const f=crew.walk?.fly
  if(f?.head&&f.glow>0)gone={a:f.far,b:f.head,k:f.glow}
  if(!gone||!crew.walk||!f){gone=null;return}
  const L=V.len(V.sub(gone.b,gone.a));if(L<2)return
  gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(vao)
  for(const [w,k,o] of [[1.5,1,[0,0,0]],[.35,.7,[.9,-.2,0]],[.35,.7,[-.9,-.2,0]]]){use(pWarp,{uA:V.add(gone.a,o),uB:V.add(gone.b,o),uW:w,uPix:pix,uK:gone.k*k*(R.night>.4?1.1:3),uT0:f.t});gl.drawArrays(gl.TRIANGLE_STRIP,0,82)}
  gl.bindVertexArray(null)
 })
}
