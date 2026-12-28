// The passenger uses the same joint library as the street crowd. Sample the
// bones on CPU for just these four so the original heads can share the pose.
import {gl,prog,use,Q,M} from './gl.js'
import {wardrobe,fabricTexture,drawPortraits,fitPortrait,loadPortraits} from './portraits.js'
import {actorRig} from './folk.js'

const bodyVS=`
#include common
layout(location=0) in vec3 p0;
layout(location=1) in vec4 n0;
layout(location=2) in uint part;
layout(location=3) in uvec4 bones;
layout(location=4) in vec4 weights;
uniform mat4 uBones[18],uWorld,uPrevious;
uniform int uWho,uBlue;
out vec3 pos,normal,local,prev;
out float shade;
flat out int kind;
void main(){
 kind=int(part);
 if(kind>=9 || (kind==1)){gl_Position=vec4(0,0,2,-1);return;}
 mat4 skin=uBones[bones.x]*weights.x+uBones[bones.y]*weights.y+
           uBones[bones.z]*weights.z+uBones[bones.w]*weights.w;
 local=p0*2.2;
 vec3 pt=local;
 if(uWho==7){
   if(kind==0&&pt.y>1.389)pt.z-=.012;
   if(kind==2&&pt.y>1.31)pt.y-=.003*smoothstep(1.31,1.412,pt.y);
   if(kind==2&&pt.y>1.05)pt.z*=.95;
   if(uBlue==1&&kind==2&&pt.z>.035&&pt.y>1.17){
     // Lift the crossed folds above the bodice and shape the recessed center.
     float edge=abs(abs(pt.x)-abs(pt.y-1.343)*.92);
     float lift=1.-smoothstep(.026,.045,edge);
     float recess=exp(-abs(pt.x)*94.)*exp(-pow(abs(pt.y-1.212)*13.,2.));
     float collar=smoothstep(1.33,1.395,pt.y)*(1.-smoothstep(.024,.052,abs(pt.x)));
     pt.z+=.006*lift-.012*recess+.009*collar;
   }
   if(kind==7)pt.xz*=1.+.12*(1.-smoothstep(.53,.84,pt.y));
 }
 vec4 q=skin*vec4(pt,1.);
 q/=max(.001,q.w);
 pos=(uWorld*q).xyz;
 prev=(uPrevious*q).xyz;
 normal=mat3(uWorld)*mat3(skin)*n0.xyz;
 shade=n0.w;
 gl_Position=uVP*vec4(pos-uCam,1.);
}`
const clipHead=`
uniform int uWho;
in vec3 local;
flat in int kind;
void trim(){
 if(kind==0&&local.y>(uWho==7?1.406:uWho==4?1.583:1.467))discard;
 if(uWho==7&&kind==0&&local.y>1.2)discard;
 if(uWho!=7&&kind==5)discard;
}`
const depth=prog('crewDepth',bodyVS,clipHead+'void main(){trim();}')
const body=prog('crew',bodyVS,`
#include gbuf
`+clipHead+`
uniform mat4 uBones[18],uWorld;uniform int uBlue;uniform sampler2D tCostume;
in vec3 pos,normal,prev;
in float shade;
void main(){
 trim();
 vec3 n=normalize(normal);
 if(dot(n,uCam-pos)<0.)n=-n;
 vec3 c=vec3(.015,.013,.016),e=vec3(0.);
 float r=.67,m=M_CLOTH;
 vec3 o=local;
 float x=abs(o.x);
 if(uWho==7){
   // Halter folds and embroidered silk follow the cloth in bind space.
   bool blue=uBlue==1;
   // Two diagonals pass over the collar and fan out beside the open center.
   bool halter=blue&&kind==2;
   float drop=1.343-o.y;
   float width=.026+.051*smoothstep(.0,.178,drop);
   float strapA=o.x-drop*.92,strapB=o.x+drop*.92;
   float hem=min(abs(strapA),abs(strapB))-width;
   float edge=min(o.y-1.214,hem);
   bool sleeve=x>.155&&abs(o.y-(1.244+.005*(x-.21)))<.025;
   bool neckline=halter&&o.z>0.&&edge>0.&&!sleeve&&
       (x<.089||o.y>1.227||x>.18);
   bool bareArm=x>.18&&o.y<1.25&&(!blue||!sleeve);
   if(kind==0||kind==3||(kind==2&&(bareArm||neckline||
      halter&&o.y>1.28&&o.z<=0.&&x>.043&&!sleeve))){
     c=blue?vec3(.565,.319,.227):vec3(.55,.285,.178);m=M_DIFF;r=.59;
     c*=.96+.07*vn(o.xy*190.);
     if(o.y>1.28)c*=.90+.1*smoothstep(.0,.16,x);
     if(blue)c*=1.-.10*smoothstep(1.356,1.395,o.y)*(1.-smoothstep(.015,.067,x));
     if(neckline){
       c*=.79+.21*smoothstep(0.,.006,edge);
       c*=1.-.37*exp(-x*113.)*(1.-smoothstep(1.22,1.297,o.y));
     }
     if(blue&&!(o.x>.19&&abs(o.y-.963)<.012)){
       float collar=smoothstep(1.33,1.388,o.y)*(1.-smoothstep(.025,.051,x));
       n=normalize(mix(n,normalize(mat3(uWorld)*mat3(uBones[4])*vec3(o.x*14.,.03,1.)),collar*.72));
       gb(c*(1.-.195*collar),M_SKIN,n,.61,vec3(.26,octE(n)),.96,1.,prev);
       return;
     }
     if(o.x>.19&&abs(o.y-.963)<.012){c=vec3(.92,.57,.21);m=M_METAL;r=.25;}
   }else if(kind==2||kind==7){
     // Mirror the embroidered panel across seams, pleat the silk along the wrap.
     vec2 tile=1.-abs(mod(vec2(o.x*6.9+.31,o.y*6.12+o.x*.7),2.)-1.);
     vec2 atlas=vec2(4.,5.)+tile*vec2(85.,94.);
     vec3 fabric=texture(tCostume,atlas/vec2(96.,104.)).rgb;
     c=pow(fabric,vec3(2.22))*.85;
     if(blue){
       bool over=abs(strapA)<width;
       float across=over?strapA:strapB;
       float fold=across+sin(o.y*29.)*.003;
       float under=1.-smoothstep(.0,.01,abs(strapA)-width);
       if(o.y<1.214&&x<.05)fold=o.y*1.3;
       if(o.y<1.158)fold=o.x+.024*sin(o.y*18.);
       if(sleeve)fold=o.y-.005*(x-.21);
       float pleat=.91+.072*sin(441.*fold)+.05*sin(825.*fold)+.038*sin(1478.*fold);
       float glint=pow(.5+.5*sin(441.*fold),6.);
       c=vec3(.356,.761,.915)*pleat+glint*vec3(.092);
       if(!over&&o.y>1.233&&!sleeve)c*=1.-.27*under;
       if(o.y>1.22&&!sleeve)c+=vec3(.10)*(1.-smoothstep(0.,.0025,abs(hem)));
       r=.46;
       if(abs(o.y-1.047)<.028)c*=.82;
     }
     if(!blue)r=.59;
   }else{c=blue?vec3(.18,.45,.66):vec3(.28,.008,.018);r=.2;m=M_DIFF;}
 }else if(kind==0){c=vec3(.56,.31,.19);m=M_DIFF;}
 else if(kind==2){
   c=uWho==4?vec3(.016,.019,.025):vec3(.022,.018,.016);
   if(uWho==4&&o.z>.04&&x<.06*clamp((o.y-1.23)*4.,0.,1.))c=vec3(.28,.3,.35);
   if(abs(x-.095)<.004&&o.y>1.13&&o.z>.04)c*=3.;
   r=uWho==4?.62:.28;
 }
 // A little reflected light keeps the embroidery legible in deep street shadows.
 e+=c*(.09+.16*uNight);
 gb(c,m,n,r,e,shade,1.,prev);
}`)

const translate=p=>M.trs(p,Q.id())
const actors=[7,7,4,6].map(id=>({id,bones:new Float32Array(18*16)}))
export const loadCrew=loadPortraits
function sample(actor,clip,time){
 const rig=actorRig(actor.id),phase=(time%1+1)%1*32,i=phase|0,t=phase-i
 const off=k=>(32*clip+(k&31))*216
 const a=off(i),b=off(i+1),src=rig.frames,out=actor.bones
 for(let bone=0;bone<18;bone++){
   for(let j=0;j<12;j++){
     const k=bone*12+j
     out[bone*16+(j%4)*4+(j>>2)]=src[a+k]*(1-t)+src[b+k]*t
   }
   out[bone*16+15]=1
 }
}
export const crew={walk:null}
export function poseCrew(car,riders,t,first){
 const walk=crew.walk
 for(let i=0;i<(walk?4:2);i++){
   const actor=actors[i],person=walk?.group[i]
   const matrix=person?M.trs(person.p,Q.axis([0,1,0],person.yaw),i===3?1.05:1):
     M.mul(car,translate([i?-.285:.285,.05,-1.044]))
   actor.prev=first||!actor.world?matrix:actor.world
   actor.world=matrix
   const moving=person?.moving
   sample(actor,!walk?10:moving?0:walk.wave>0?9:4,moving?person.phase:(t+i*1.32)/(walk?.wave>0?1.4:5))
   if(i<2){
     const phase=t+i*2.77
     const breath=.0045*Math.sin(phase*1.72)
     const lean=.009*Math.sin(phase*.87)
     for(const j of [2,3,4,5,6,7,8,9,10]){
       const weight=j===7||j===10?.15:j===6||j===9?.5:1
       actor.bones[j*16+12]+=lean*weight
       actor.bones[j*16+13]+=breath*weight
     }
     fitPortrait(i,actor,t,first)
   }
   else{
     const r=riders[i-2],base=actorRig(actor.id).piv[4]
     const mount=M.mul(translate(base),translate(r.E.O.map(v=>-v)))
     const head=M.mul(matrix,M.mul(actor.bones.subarray(64,80),mount))
     for(let j=0;j<14;j++)r.pose.set(head,j*16)
     if(first)r.prev.set(r.pose)
   }
 }
}
export function drawCrew(shadow){
 for(let i=0;i<(crew.walk?4:2);i++){
   const a=actors[i],rig=actorRig(a.id)
   use(shadow?depth:body,shadow,{uWorld:a.world,uPrevious:a.prev,uWho:a.id,uBones:a.bones,tCostume:fabricTexture(),uBlue:i===1})
   gl.bindVertexArray(i<2?wardrobe.vao:rig.va[0][0])
   gl.drawElements(gl.TRIANGLES,i<2?wardrobe.count:rig.lod[0].ni,gl.UNSIGNED_SHORT,0)
 }
 drawPortraits(shadow)
}
