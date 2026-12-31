// The passenger uses the same joint library as the street crowd. Sample the
// bones on CPU for just these four so the original heads can share the pose.
import {gl,prog,use,globals,Q,M,V} from './gl.js'
import {loadWomen,poseWoman,drawWomen,women} from './women.js'
import {food} from './room.js'
import {on,meal,seated,lift,knees} from './meal.js'
import {actorRig} from './folk.js'

const bodyVS=`
#include common
layout(location=0) in vec3 p0;
layout(location=1) in vec4 n0;
layout(location=2) in uint part;
layout(location=3) in uvec4 bones;
layout(location=4) in vec4 weights;
uniform mat4 uBones[18],uWorld,uPrevious;
uniform vec4 uF[4];
uniform int uWho;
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
 // the jacket is cut wider than the body: it blouses over its waistband and stands up around the neck
 if(kind==2){
  float S=uF[2].z/1.75,y=local.y,hem=uF[2].y,yn=uF[2].x,x=abs(local.x),arm=smoothstep(.19*S,.23*S,x)*step(uF[1].w-.3,y);
  float d=.017*smoothstep(hem+.035,hem+.10,y)*(1.-smoothstep(uF[3].y-.02,uF[3].y+.12,y))*(1.-arm);
  d+=.010*arm*(.5+.5*sin(y*61.+local.z*25.+x*40.))*(1.-smoothstep(uF[3].y,yn,y));
  d+=.009*smoothstep(yn-.075,yn-.02,y)*(1.-arm);
  // the shirt lies over the breastbone, not under the skin
  d+=.019*step(0.,local.z)*smoothstep(yn-.17,yn-.075,y)*(1.-smoothstep(yn+.0,yn+.03,y))*(1.-smoothstep(.12*S,.17*S,x));
  pt+=n0.xyz*d;
 }
 if(kind==3){float y=local.y;pt+=n0.xyz*(.007+.006*sin(y*47.+local.z*30.+local.x*21.)*(1.-smoothstep(.10,.26,y))+.005*exp(-pow((y-uF[1].w*.55)/.06,2.))*sin(y*90.));}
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
uniform vec4 uF[4];
// the edge of the round neck of the shirt
float neck(){float x=abs(local.x)/.072;return uF[2].x-.034+.034*x*x;}
void trim(){
 if(kind==0&&(local.y>1.583||(local.z>.02&&local.y>uF[2].x-.12&&abs(local.x)<.12)))discard;
 if(kind==2&&local.z>.0&&local.y>neck()&&abs(local.x)<.046*uF[2].z/1.75+.02)discard;
 if(kind==5)discard;
}`
const depth=prog('crewDepth',bodyVS,clipHead+'void main(){trim();}')
const body=prog('crew',bodyVS,`
#include gbuf
`+clipHead+`
uniform mat4 uBones[18],uWorld;uniform vec3 uSkinC;uniform float uPix;
in vec3 pos,normal,prev;
in float shade;
// h: how far the surface stands out here, in metres
vec3 bump(vec3 n,float h){vec3 a=dFdx(pos),b=dFdy(pos),p=cross(b,n),q=cross(n,a);float d=dot(a,p);vec3 g=sign(d)*(dFdx(h)*p+dFdy(h)*q);return normalize(abs(d)*n-g+1e-12);}
float ln(float d,float w,float px){return (1.-smoothstep(w*.5,w*.5+px*.8+.0006,abs(d)))*min(1.,w*1.5/(px+1e-4));}
// cloth that hangs: long soft valleys, broken by smaller ones
float folds(vec2 p){float a=vn(p*vec2(7.,3.1)),b=vn(p*vec2(17.,6.)+a*2.3+4.);return a*.62+b*.38;}
float grain(vec3 o){vec2 p=(abs(normal.x)>.7?o.zy:o.xy)*520.;return vn(p)*.6+vn(p*2.1+5.)*.4;}
void main(){
 trim();
 vec3 n=normalize(normal);
 if(dot(n,uCam-pos)<0.)n=-n;
 bool elon=uWho==4;
 vec3 c=vec3(.013,.013,.014),e=vec3(0.),o=local;
 float r=.85,m=M_CLOTH,ao=shade,S=uF[2].z/1.75,yn=uF[2].x,hem=uF[2].y,yh=uF[1].w,yc=uF[3].y,x=abs(o.x),px=uPix*distance(pos,uCam),near=1.-smoothstep(.0009,.004,px);
 if(kind==0){c=uSkinC*(.94+.12*vn(o.xy*160.+o.z*90.));c*=vec3(1.,.93,.90)+vec3(0.,.07,.10)*vn(o.xy*40.);m=M_SKIN;r=.5;e=vec3(.2,octE(n));}
 else if(kind==2){
  bool sleeve=x>.205*S&&o.y>yh-.3,front=o.z>.0;
  float h=0.,along=sleeve?o.y*1.+x*.5:o.y;
  if(sleeve){h=.0085*folds(vec2(along*2.6,atan(o.z+.02,x-.24*S)*.16+o.x))+.0035*sin(along*74.+vn(vec2(along*11.,o.z*18.))*5.)*smoothstep(yc+.05,yc-.12,o.y);}
  else{h=.0120*folds(vec2(o.x*1.25+o.y*.35,o.y*.9+o.z));h+=.004*sin(o.y*52.+vn(o.xy*13.)*6.)*smoothstep(hem+.17,hem+.05,o.y);}
  // open at the front, the shirt shows between the two halves
  float w=(elon?.050:.044)*S+.020*S*smoothstep(yc,yn,o.y)+.004*sin(o.y*19.),d=x-w;
  if(!sleeve&&front&&d<0.&&o.y>hem-.02){
   c=elon?vec3(.60,.60,.595):vec3(.012,.012,.0125);r=.9;
   h=.007*folds(vec2(o.x*1.6+3.,o.y*.7));float nk=neck()-o.y;h+=.0022*smoothstep(.016,.013,nk);
   c*=.94+.10*vn(o.xy*vec2(700.,520.))*near;c*=1.-.35*ln(nk-.016,.0022,px);
   ao*=.45+.55*smoothstep(0.,-.028,d);
  }else{
   if(elon){/* a dull, tight twill */c=vec3(.0125,.0130,.0145)*(.75+.5*vn(vec2((o.x+o.y)*900.,(o.y-o.x)*260.))*near+.25*(1.-near));r=.80;}
   else{/* soft leather: grain, and pale where it is bent */float g=grain(o);h+=.00050*g*near;c=vec3(.0100,.0095,.0092)*(.75+.5*g);r=.40+.18*g;float bend=smoothstep(.62,.85,vn(vec2(along*34.,o.x*22.+o.z*17.)));c+=vec3(.010,.009,.008)*bend;r+=.10*bend;m=M_DIFF;}
   float seam=0.;
   // yoke, shoulders, side panels, the slanted pocket and its zip
   seam=max(seam,ln(x-.198*S,.004,px)*step(yc-.02,o.y));
   if(!sleeve){seam=max(seam,ln(o.y-yc-.115*S-.02*x,.003,px)*(front?.0:1.));if(front){float k=dot(vec2(x-.118*S,o.y-yh-.105*S),vec2(.94,.34)),l=dot(vec2(x-.118*S,o.y-yh-.105*S),vec2(-.34,.94));if(abs(l)<.062){float z=ln(k,.0075,px);c=mix(c,vec3(.17)*(.6+.6*step(.5,fract(l*190.))),z*.8);seam=max(seam,ln(abs(k)-.008,.003,px));}}}
   h-=.0016*seam;c*=1.-.5*seam;
   // waistband and cuffs
   bool band=!sleeve&&o.y<hem+.052;float cf=sleeve?smoothstep(yh+.055,yh+.045,o.y):0.;
   if(band||cf>.5){if(elon){float t=atan(o.z,sleeve?x-.27*S:o.x)*(sleeve?22.:58.);h+=.0011*sin(t)*near;c*=.72+.35*(.5+.5*sin(t))*near;}else c*=.86;}
   if(!sleeve)h+=.0035*(1.-smoothstep(hem+.044,hem+.058,o.y));
   // the zip: a tape, teeth, and the edge that throws a shadow
   if(!sleeve&&front){float z=ln(d-.004,.0055,px);c=mix(c,vec3(.24,.235,.225)*(.45+.8*step(.5,fract(o.y*210.))*near+.3*(1.-near)),z);if(z>.5){m=M_METAL;r=.42;}h+=.0035*smoothstep(.022,.0,d);c*=1.-.45*ln(d-.017,.003,px);}
   // the collar stands up and folds outward a little
   float q=o.y-(yn-.050*S);h+=.0045*smoothstep(-.004,.004,q);c*=1.-.45*ln(q,.0035,px);
  }
  n=bump(n,h);
  ao*=.72+.28*smoothstep(.002,.009,h);
 }
 else if(kind==3){
  float h=.010*folds(vec2(o.x*1.5+o.z,o.y*.6))+.0045*sin(o.y*66.+vn(vec2(o.y*13.,o.z*21.))*6.)*(smoothstep(.27,.06,o.y)+.8*exp(-pow((o.y-yh*.545)/.07,2.))+.5*smoothstep(yh-.14,yh-.02,o.y));
  float tw=vn(vec2((o.x+o.y)*760.,(o.y-o.x)*210.+o.z*300.));
  c=(elon?vec3(.0135,.0145,.0175):vec3(.0115,.0115,.0120))*(.78+.44*tw*near+.22*(1.-near));
  if(elon)c+=vec3(.006,.0065,.0075)*smoothstep(.45,.8,vn(o.xy*vec2(24.,9.)+o.z*12.))*smoothstep(.0,.05,o.z);
  float s=max(ln(normal.z*.0+o.z+.012,.0035,px)*step(.55,abs(normalize(normal).x)),ln(o.y-.032,.003,px));h-=.0012*s;c*=1.-.4*s;
  n=bump(n,h);ao*=.70+.30*smoothstep(.002,.008,h);r=.9;
 }
 else if(kind==4||kind==8){float g=vn(o.xz*70.+o.y*50.);c=o.y<.014?vec3(.030):vec3(.011,.0105,.010);r=o.y<.014?.85:.30+.15*g;m=M_DIFF;n=bump(n,.0012*vn(vec2(o.z*46.,o.x*20.))*step(.014,o.y));if(o.y>.05&&o.z>.03)c*=1.-.6*step(.55,fract(o.z*62.))*near;}
 gb(c,m,n,r,e,ao,1.,prev);
}`)

const mouthOf=E=>[0,(E.ec[0][1]+E.ec[1][1])/2-.066,(E.ec[0][2]+E.ec[1][2])/2+.022]
const translate=p=>M.trs(p,Q.id())
// both men wear the open jacket of their sheets; who: 4 cloth over a white shirt, 6 leather over a black one
const SKINS={4:[.500,.262,.205],6:[.555,.290,.215]}
const actors=[7,7,4,4].map((id,i)=>({id,who:i===2?4:6,bones:new Float32Array(18*16)}))
export const loadCrew=loadWomen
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
 food.length=0
 if(walk?.food){walk.food.pm=walk.food.nm;walk.food.nm=null}
 for(let i=0;i<(walk?4:2);i++){
   const actor=actors[i],person=walk?.group[i],sit=person?.sit,size=i===3?.955:1.04,wo=i<2?women[i]:null
   const matrix=person?M.trs(sit?seated(person,wo||actorRig(actor.id),size):person.p,Q.axis([0,1,0],person.yaw),size):
     M.mul(car,translate([i?-.285:.285,.05,-1.044]))
   const moving=person?.moving,clip=!walk||sit?10:moving?0:walk.wave>0?9:4
   const time=moving?person.phase:(t+i*1.32)/(walk?.wave>0?1.4:5)
   if(i<2){
     if(wo)wo.hide=person?.hide
     poseWoman(i,matrix,clip,time,t,first||walk!==crew.last,!!walk)
     if(wo&&sit)knees(wo.bones,wo.piv,.13)
     if(wo&&walk?.food){
       const e=meal(i,wo.bones,wo.piv,on(wo.bones,4,wo.meta.mouth),matrix,walk.food)
       wo.f[3]=Math.max(wo.f[3]*(1-e.on),(e.open*.42+e.chew*.10)*e.on);wo.f[1]*=1-e.on*.6
     }
     continue
   }
   actor.prev=first||!actor.world?matrix:actor.world
   actor.world=matrix
   sample(actor,clip,time)
   // on a bench they look up at each other, not at their knees
   if(sit)lift(actor.bones,actorRig(actor.id).piv,-.34)
   const r=riders[i-2],base=actorRig(actor.id).piv[4]
   r.hide=person?.hide
   r.E.cut=walk?actorRig(actor.id).f[8]-.040-base[1]:0
   const mount=M.mul(translate(base),translate(r.E.O.map(v=>-v)))
   if(walk?.food)meal(i,actor.bones,actorRig(actor.id).piv,on(actor.bones,4,V.add(base,mouthOf(r.E))),matrix,walk.food)
   const head=M.mul(matrix,M.mul(actor.bones.subarray(64,80),mount))
   for(let j=0;j<14;j++)r.pose.set(head,j*16)
   if(first)r.prev.set(r.pose)
 }
 crew.last=walk
 // where they stand, for the shade at their feet
 if(walk?.room){
   const o=globals.uMen||=new Float32Array(16),v=walk.room.inv
   walk.group.forEach(({p},i)=>{for(let k=0;k<3;k++)o[i*4+k]=v[k]*p[0]+v[4+k]*p[1]+v[8+k]*p[2]+v[12+k]})
 }
}
// far: which of the sun's wider shadow maps; the widest never shows a person
export function drawCrew(shadow,pix,far=0){
 if(shadow&&far>(crew.walk?1:0)&&!R.film)return
 for(let i=2;i<(crew.walk?4:2);i++){
   const a=actors[i],rig=actorRig(a.id)
   if(!shadow&&crew.walk?.group[i].hide)continue
   use(shadow?depth:body,shadow,{uWorld:a.world,uPrevious:a.prev,uWho:a.who,uF:rig.f,uSkinC:SKINS[a.who],uPix:pix||.001,uBones:a.bones})
   gl.bindVertexArray(rig.va[0][0])
   gl.drawElements(gl.TRIANGLES,rig.lod[0].ni,gl.UNSIGNED_SHORT,0)
 }
 drawWomen(shadow,pix,Math.min(far,1))
}
