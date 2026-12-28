import {globals,gl,tex,prog,use,buf,M,Q} from './gl.js'
import {unpack} from './city.js'

import './complexion.js'
// 26 bytes per vertex with four signed XYZ morph targets in sixths of a millimetre.
const vs=`
#include common
layout(location=0) in vec3 point;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 color;
layout(location=3) in float material;
layout(location=4) in vec3 blink;
layout(location=5) in vec3 smile;
layout(location=6) in vec3 brow;
layout(location=7) in vec3 jaw;
layout(location=8) in float baked;
out float occlusion;
uniform mat4 uHead,uLast;
uniform int uBlue;
uniform float uBlink,uSmile,uBrow,uSway,uJaw,uGaze,uPitch,uClock,uPress,uCorner;
out vec3 fibre;out vec2 strandUV;
out vec3 world,previous,n,c,local,eye;
flat out float surface;
void main(){
 occlusion=baked;
 local=point*.00002;
 vec3 offset=(blink*uBlink+smile*uSmile+brow*uBrow+jaw*uJaw)/6000.;
 fibre=mat3(uHead)*blink;
 strandUV=smile.xy/127.;
 if(material==1.){
   // Hair stores a comb tangent and strand coordinates in the unused morph slots.
   offset=vec3(0.);
   float flex=smoothstep(.035,.26,-local.y);
   float ripple=uClock*4.2+local.y*32.+local.x*19.+local.z*23.;
   offset.x+=(.012*uSway+.008*sin(ripple)+.003*sin(1.7*ripple))*flex;
   offset.y+=.003*cos(ripple)*flex;
   offset.z-=.016*flex*(1.+uSway);
 }
 // Compress both lip rolls toward the contact line. Keep the chin free.
 if(material==0.&&local.z>.046){
   vec2 mm=local.xy*1000.;
   // Keep the compression axis on each sculpt's actual lip seam.
   float seal=mm.y+(uBlue==1?60.5:62.4)-(uBlue==1?.00178:.00459)*mm.x*mm.x;
   float front=smoothstep(48.,75.,local.z*1000.);
   float malar=exp(-length(vec2((abs(mm.x)-42.)/16.,(mm.y+26.)/14.)));
   float jawline=exp(-length(vec2((abs(mm.x)-44.)/19.,(mm.y+67.)/20.)));
   offset.x+=front*sign(mm.x)*(uBlue==1?-.0024*jawline:.002*jawline);
   offset.z+=front*malar*(uBlue==1?.0013:.0022);
   float bow=exp(-length(vec2((abs(mm.x)-5.)/3.8,(seal-6.)/3.)));
   offset.y+=front*bow*(uBlue==1?.00125:.00058);
   float lip=(1.-smoothstep(17.,30.,abs(mm.x)))*(1.-smoothstep(4.,13.,abs(seal)));
   float cheek=length((abs(mm)-vec2(37.,24.))/vec2(19.,13.));
   float corner=length(vec2(abs(mm.x)-23.,seal)/vec2(10.,8.));
   offset.y+=.0026*uSmile*exp(-cheek*cheek)+.00165*uCorner*sign(mm.x)*exp(-corner*corner);
   offset.y-=.00028*seal*uPress*lip;
   offset.z+=.0016*uPress*lip+.0019*uSmile*exp(-cheek*cheek);
   offset.x-=local.x*.065*lip*uPress;
 }
 // Tuck the lower neck into the moving collar instead of leaving a hard rim.
 if(material==0.&&local.y<-.107){
   float join=uBlue==1?smoothstep(.139,.157,-local.y):smoothstep(.125,.15,-local.y);
   float neck=smoothstep(.107,.124,-local.y)*(1.-join);
   offset.z+=uBlue==1?.017*neck-.012*join:.008*neck-.024*join;
   offset.y-=uBlue==1?.012*smoothstep(.109,.14,-local.y):.013*join;
   offset.x-=local.x*.13*join;
 }
 eye=local-vec3(sign(local.x)*.0309,0.,.061);
 if(material==3.){
   float a=uGaze*.105-sign(local.x)*.023;
   vec3 look=eye;
   look.yz=mat2(cos(uPitch),-sin(uPitch),sin(uPitch),cos(uPitch))*look.yz;
   look.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*look.xz;
   offset+=look-eye;
 }
 world=(uHead*vec4(local+offset,1)).xyz;
 previous=(uLast*vec4(local+offset,1)).xyz;
 n=mat3(uHead)*norm;
 c=color*color;
 surface=material;
 gl_Position=uVP*vec4(world-uCam,1.);
}`
const depth=prog('portraitDepth',vs,'void main(){}')
const portrait=prog('portrait',vs,`
#include gbuf
#include skin
#include cornea
uniform mat4 uHead;
in float occlusion;
in vec3 fibre;in vec2 strandUV;
in vec3 world,previous,n,c,local,eye;
flat in float surface;
uniform int uBlue;
uniform float uGaze,uPitch;
void main(){
 vec3 N=normalize(n),col=c;
 if(dot(N,uCam-world)<0.)N=-N;
 bool blue=uBlue==1;
 if(surface==0.){
   float px=length(world-uCam)/uRes.y;
   float lip=1.-smoothstep(.14,.24,c.g);
   float ro=.57-.17*lip+.075*(vn3(local*721.)-.5);
   vec3 normal=N;
   if(px<.003)normal=bump(N,local,max(px*.55,.00009),.48,lip,1.-smoothstep(.0005,.0015,px));
   col*=1.+.11*(vn3(local*145.)-.5)+.078*(vn3(local*519.)-.5);
   float ao=1.-.22*exp(-length(vec2(abs(local.x)-.031,local.y))*105.);
   // Small-scale pigmentation, diffuse blush and T-zone specularity.
   vec3 skinPoint=local+vec3(blue?.42:0.,0.,0.);
   float blood=vn3(skinPoint*117.)-.5;
   float oil=exp(-abs(local.x)*87.)*smoothstep(-.054,-.02,local.y);
   col*=exp(-blood*vec3(.044,.22,.18));
   ro-=oil*.15;
   if(px<.0025){
     vec3 spot=vor(skinPoint*184.);
     float freckle=(1.-smoothstep(.085,.235,spot.x))*step(blue?.74:.87,spot.z);
     col*=1.-freckle*vec3(.13,.19,.22)*(1.-lip);
   }
   // Faint contrast in the lip furrows, cheeks and eyelid crease.
   vec2 q=vec2(abs(local.x)-.031,local.y);
   float crease=exp(-dot(q/vec2(.016,.006),q/vec2(.016,.006)));
   float lips=lip*(1.-smoothstep(.018,.027,abs(local.x)))*(1.-smoothstep(.007,.014,abs(local.y+.062)));
   col*=1.-crease*vec3(.09,.15,.18);
   col*=1.+lips*(vn(local.xy*vec2(1280.,190.))-.5)*.18;
   float underJaw=smoothstep(.103,.143,-local.y);
   col*=1.-underJaw*.135;
   // Directional capillaries and fine pigment variation in bind space.
   vec2 mm=local.xy*1000.;
   float cheek=exp(-length((abs(mm)-vec2(38.,24.))/vec2(16.,10.)));
   float grain=vn3(local*378.)-.5;
   float thread=1.-smoothstep(.0,.085,abs(vn(mm*.37+vn(mm*.91)*.3)-.5));
   col*=1.+vec3(.11,.18,.16)*grain;
   col*=1.-vec3(.02,.14,.10)*thread*cheek;
   float pale=exp(-length((abs(mm)-vec2(28.,8.))/vec2(13.,3.5)));
   col*=1.-vec3(.08,.19,.16)*pale;
   float nose=exp(-length((mm-vec2(0.,-34.))/vec2(11.,9.)));
   col*=1.+vec3(.04,-.16,-.13)*nose;
   col*=1.-.24*smoothstep(.043,.069,local.y);
   ro=mix(ro,.38+.08*grain,lips);
   // A broader diffuse lobe on thin skin softens hard sunlight below
   // the nose and the lower lip. Preserve the original specular detail.
   vec3 forward=normalize(mat3(uHead)*vec3(local.x*6.,local.y*2.,1.));
   float scatter=smoothstep(.058,.08,local.z)*(.17+.2*smoothstep(.15,.79,-dot(N,uSun)));
   vec3 diffuse=normalize(mix(N,forward,scatter));
   float front=smoothstep(.046,.071,local.z);
   float socket=front*exp(-length(vec2(abs(mm.x)-28.,mm.y-8.)/vec2(18.,8.)));
   float noseWing=front*exp(-length(vec2(abs(mm.x)-9.,mm.y+42.)/vec2(10.,6.)));
   float belowLip=front*exp(-length(vec2(mm.x,mm.y+75.)/vec2(16.,4.5)));
   float fill=.42*socket+.39*noseWing+.51*belowLip;
   normal=normalize(mix(normal,forward,fill));
   ao*=mix(occlusion,1.,.23+fill);
   col*=1.+.16*socket;
   // Match the neck to the body shader as the two meshes meet.
   float collar=smoothstep(.109,.135,-local.y);
   vec3 axis=normalize(mat3(uHead)*vec3(local.x*14.,.03,1.));
   normal=normalize(mix(normal,axis,collar*.83));
   diffuse=normalize(mix(diffuse,axis,collar*.83));
   col=mix(col,blue?vec3(.368,.208,.148):vec3(.47,.25,.155),collar);
   gb(col,M_SKIN,normal,ro,vec3(.265,octE(diffuse)),ao,1.,previous);
 }else if(surface==3.){
   float a=uGaze*.105-sign(local.x)*.023;
   mat3 R=mat3(uHead)*mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(uPitch),-sin(uPitch),0.,sin(uPitch),cos(uPitch));
   vec3 ne,dn,iris;float ro,sp;
   cornea(eye,transpose(R)*(uCam-world),(eye-vec3(0.,.00054,0.))*.95,blue?vec3(.049,.099,.145):vec3(.046,.017,.007),
    vec3(.13,.073,.032),transpose(R)*uSun,.415+.09*uNight,blue?1.:3.,ne,dn,iris,ro,sp);
   // Reflect a broad overhead source in the moist corneal layer.
   vec3 spec=reflect(normalize(world-uCam),normalize(R*ne));
   float glint=pow(max(0.,dot(spec,normalize(R*vec3(-.24,.21,1.)))),128.);
   float upperLid=smoothstep(.0005,.0043,eye.y+.015*sin(uPitch));
   float limbus=length(eye.xy-vec2(0.,.00054));
   float ring=exp(-pow(abs(limbus-.00585)/.00046,2.));
   iris*=(1.-.43*upperLid)*(1.-ring*(blue?.32:.18));
   iris+=vec3(1.1,1.19,1.23)*glint;
   gb(iris,11.,normalize(R*ne),ro,vec3(sp,octE(normalize(R*dn))),.8,1.,previous);
 }else if(surface==1.){
   float flow=strandUV.x*8.+.38*sin(strandUV.y*13.);
   float strand=vn(vec2(flow,strandUV.y*3.));
   vec3 tangent=normalize(fibre+vec3(1e-6));
   gb(col*(.36+1.11*strand),7.,N,strand<.76?.69:.49,vec3(strand,octE(tangent)),.82,1.,previous);
 }else gb(col,surface==2.?M_METAL:M_DIFF,N,surface==2.?.17:.75,vec3(0),.86,1.,previous);
}`)
export const wardrobe={}
const heads=[]

export const fabricTexture=()=>wardrobe.silk
export async function loadPortraits(){
 const packed=window.__PORTRAITS?window.__PORTRAITS():new Uint8Array(await (window.__GET?.portraits||fetch('./portraits.bin').then(r=>r.arrayBuffer())))
 const bytes=await unpack(packed),d=new DataView(bytes.buffer,bytes.byteOffset)
 let at=0
 for(let i=0;i<2;i++){
   const nv=d.getUint32(at,true),count=d.getUint32(at+4,true)
   at+=8
   const vao=gl.createVertexArray()
   gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,buf(bytes.subarray(at,at+nv*26)))
   at+=nv*26
   const field=(id,size,type,norm,offset)=>{
     gl.enableVertexAttribArray(id)
     gl.vertexAttribPointer(id,size,type,norm,26,offset)
   }
   field(0,3,gl.SHORT,false,0);field(1,3,gl.BYTE,true,6)
   field(2,3,gl.UNSIGNED_BYTE,true,9);field(3,1,gl.UNSIGNED_BYTE,false,12);for(let j=0;j<4;j++)field(4+j,3,gl.BYTE,false,13+j*3)
   field(8,1,gl.UNSIGNED_BYTE,true,25)
   const high=buf(bytes.subarray(at,at+count*4),gl.ELEMENT_ARRAY_BUFFER)
   gl.bindVertexArray(null)
   at+=count*4
   const n=d.getUint32(at,true);at+=4
   const low=buf(bytes.subarray(at,at+n*4),gl.ELEMENT_ARRAY_BUFFER)
   at+=n*4

   heads.push({vao,count,n,low,high})
 }
 {
   const size=d.getUint32(at,true);at+=4
   const url=URL.createObjectURL(new Blob([bytes.subarray(at,at+size)],{type:'image/webp'}))
   const img=new Image()
   try{
     img.src=url;await img.decode()
     const map=tex(img.width,img.height,'RGBA8',{src:img,mips:true,aniso:4})
     wardrobe.silk=map
   }finally{URL.revokeObjectURL(url)}
   at+=size
 }
 // Tailored mesh, same joint order as the clips. Keep it out of the street crowd.
 const nv=d.getUint32(at,true);wardrobe.count=d.getUint32(at+4,true)*3;at+=8
 wardrobe.vao=gl.createVertexArray()
 gl.bindVertexArray(wardrobe.vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf(bytes.subarray(at,at+nv*24)))
 at+=nv*24
 for(const [i,n,type,offset] of [[0,3,gl.SHORT,0],[1,4,gl.BYTE,8],[2,1,gl.UNSIGNED_BYTE,6],[3,4,gl.UNSIGNED_BYTE,12],[4,4,gl.UNSIGNED_BYTE,16]]){
   gl.enableVertexAttribArray(i)
   if(i===2||i===3)gl.vertexAttribIPointer(i,n,type,24,offset)
   else gl.vertexAttribPointer(i,n,type,true,24,offset)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf(bytes.subarray(at,at+wardrobe.count*2),gl.ELEMENT_ARRAY_BUFFER))
 gl.bindVertexArray(null)
}
export function fitPortrait(i,actor,t,first){
 const h=heads[i]
 const phase=t+i*2.77
 // The eyes settle on the next point before the head catches up.
 // Separate fixations, slow head follow and a small corrective saccade.
 const cycle=(t+2.77*i)%13.8
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const hold=(start,end,rise,fall)=>ease((cycle-start)/rise)*(1-ease((cycle-end)/fall))
 const look=(delay,r)=>hold(.42+delay,2.06+delay,r,r)*.86-hold(3.37+delay,5.8+delay,r,r)
    +.48*hold(6.5+delay,7.24+delay,r,r)-.67*hold(9.25+delay,12.15+delay,r,r)
 const turn=look(.14,.59)
 const grin=hold(1.45,3.55,.92,1.24)+.66*hold(8.85,10.1,.68,1.65)
 h.smile=(i?.048:.168)+grin*(i?.32:.24)
 h.press=.53*hold(.31,1.12,.36,.58)+.45*hold(5.8,6.55,.29,.48)
 h.corner=(i?-1:1)*(.51*hold(1.32,2.48,.5,.83)-.39*hold(9.14,10.82,.48,.73))
 h.jaw=(i?.01:.006)+.097*hold(3.8,4.7,.46,.7)+.033*hold(10.2,11.2,.66,.74)
 h.brow=.25*hold(.45,1.26,.28,.49)+.31*hold(6.4,7.14,.21,.64)
 h.gaze=look(0,.072)*1.62-turn*1.14+.13*hold(1.22,1.77,.043,.05)-.21*hold(4.5,5.23,.06,.06)
 h.pitch=-.11*hold(3.35,4.48,.084,.067)+.055*hold(6.48,7.21,.07,.06)-.043*hold(11.1,11.95,.06,.05)
 h.clock=phase
 h.sway=Math.sin(phase*3.2)*.7+.3*Math.sin(phase*7.3)
 const yaw=Q.axis([0,1,0],turn*.145)
 const tilt=Q.axis([0,0,1],.045*Math.sin(phase*.75))
 const pitch=Q.axis([1,0,0],.035*Math.sin(phase*1.2)+.027*h.brow)
 const pivot=M.trs([0,1.53,.044],Q.mul(yaw,Q.mul(tilt,pitch)))
 const matrix=M.mul(actor.world,M.mul(actor.bones.subarray(64,80),pivot))
 h.last=first||!h.matrix?matrix:h.matrix;h.matrix=matrix
 h.blink=0
 for(const at of (i?[.87,3.4,5.91,9.34,11.73]:[1.12,3.4,6.52,6.89,11.73])){
   const beat=cycle-at
   h.blink=Math.max(h.blink,ease(1-Math.abs(beat)/(beat<0?.076:.157))*(at===6.89?.81:1))
 }
 const restingLid=(i?.094:.092)+.14*h.smile-.49*h.pitch
 h.blink+=restingLid*(1-h.blink)
}
export function drawPortraits(shadow){
 for(const h of heads){
   // Converge on the lens for a nearby frontal portrait. Resume the
   // normal scanning motion in profile and when the camera is behind.
   const dx=globals.uCam[0]-h.matrix[12],dy=globals.uCam[1]-h.matrix[13],dz=globals.uCam[2]-h.matrix[14]
   const axis=k=>dx*h.matrix[k]+dy*h.matrix[k+1]+dz*h.matrix[k+2]
   const distance=Math.hypot(dx,dy,dz)
   const yaw=Math.atan2(axis(0),axis(8))
   const track=Math.max(0,Math.min(1,(2.05-distance)*1.42,(.63-Math.abs(yaw))*3.6))
   const gaze=h.gaze*(1.-.89*track)+track*Math.max(-2.5,Math.min(2.5,yaw*9.5))
   const pitch=h.pitch*(1-.8*track)+track*Math.max(-.14,Math.min(.14,Math.atan2(axis(4),axis(8))*.85))
   use(shadow?depth:portrait,shadow,{
     uHead:h.matrix,uLast:h.last,uBlink:h.blink,uSmile:h.smile,uBrow:h.brow,
     uGaze:gaze,uPitch:pitch,uClock:h.clock,uPress:h.press,uCorner:h.corner,
     uSway:h.sway,uJaw:h.jaw,uBlue:h===heads[1]
   })
   gl.bindVertexArray(h.vao)
   const p=globals.uCam,m=h.matrix
   const low=shadow||Math.hypot(m[12]-p[0],m[13]-p[1],m[14]-p[2])>6
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,low?h.low:h.high)
   gl.drawElements(gl.TRIANGLES,low?h.n:h.count,gl.UNSIGNED_INT,0)
 }
}
