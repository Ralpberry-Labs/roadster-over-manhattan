// Gilded water lilies. The trail and the suspended gardens share the same
// folded petal surfaces, copper filaments and porcelain hearts.
import {gl,use,M,Q,V} from './gl.js'
import {Geo} from './mesh.js'
import {crew} from './crew.js'
import {R} from './render.js'
const PI=Math.PI,{sin,cos}=Math
function lily(){
 const g=new Geo()
 for(let layer=0;layer<3;layer++){
   const count=12-layer*2
   for(let i=0;i<count;i++){
     const a=2*PI*i/count+layer*.29
     const p=(t,u)=>{
       const r=.034+(.54-layer*.126)*t
       const y=t*t*(.23+.079*layer)-.17*t+.06*layer+.044*u*u*sin(t*PI)
       const x=.106*u*sin(t*PI)**.71
       return [r*sin(a)+x*cos(a),y,r*cos(a)-x*sin(a)]
     }
     g.set({col:[[.84,.035,.085],[1,.185,.115],[1,.5,.118]][layer],ro:.3,em:.52+layer*.29})
     for(let j=0;j<8;j++)for(let k=0;k<4;k++){
       const l=j/8,h=(j+1)/8,u=k*.5-1
       g.quad(p(l,u),p(h,u),p(h,u+.5),p(l,u+.5))
     }
     g.set({col:[1,.58,.11],em:3.1})
     for(let j=0;j<8;j++)g.bar(p(j/8,-1),p((j+1)/8,-1),.004,4)
   }
 }
 g.set({col:[1,.65,.23],em:3.6}).lathe([0,.1,0],[[.02,-.09],[.094,-.02],[.08,.055],[0,.1]],16)
 for(let i=0;i<52;i++){
   const p=a=>[.63*cos(a),-.045,.63*sin(a)]
   g.bar(p(i*2*PI/52),p((i+1)*2*PI/52),.006,5)
 }
 g.build();g.va=g.vao()
 return g
}
// Open, tilted orbits of cut glass above the gardens.
function orbit(){
 const g=new Geo()
 for(let j=0;j<3;j++){
   const point=a=>[(1+.12*j)*cos(a),.24*sin(3*a+j*2),sin(a)*(1+.12*j)]
   const color=[[.11,.76,.95],[1,.48,.15],[.8,.13,.38]][j]
   for(let k=0;k<128;k++){
     if((k+23*j)%64<9)continue
     const p=point(k*PI/64),q=point((k+1)*PI/64)
     g.set({col:color,em:1.8,ro:.2}).bar(p,q,.0035,4)
     if(k%8===0){
       const end=V.add(p,[0,-.09-.055*cos(k),0])
       g.bar(p,end,.0016,3)
       g.lathe(end,[[0,-.048],[.015,0],[0,.024]],6)
     }
   }
 }
 g.build();g.va=g.vao()
 return g
}
export function initGarden(shader,scr){
 const flower=lily(),halo=orbit()
 R.parts.push({draw(_,cam){
   const w=crew.walk,time=R.timeGarden||0
   let ready=false
   function show(p,size,angle,tilt,mesh=flower){
     if(!ready){
       use(shader,{tScr:scr});gl.vertexAttrib1f(7,1)
       ready=true
     }
     gl.bindVertexArray(mesh.va)
     const rotation=Q.mul(Q.axis([1,0,0],tilt),Q.axis([0,1,0],angle))
     const m=M.trs(p,rotation,size)
     gl.uniformMatrix4fv(shader.u.uM.l,false,m)
     gl.uniformMatrix4fv(shader.u.uPM.l,false,m)
     gl.drawElements(gl.TRIANGLES,mesh.ni,mesh.it,0)
   }
   if(w)w.flowers.forEach((f,i)=>{
     if(!f.taken)show(V.add(f,[0,.91+.105*sin(time*2+i),0]),.84,time*.66+i,.82)
     else show(V.add(f,[0,.13,0]),1.27,i,0)
   })
   if(w?.found===3){
     for(let i=0;i<12;i++){
       const a=2*PI*i/12+time*.19
       show(V.add(w.group[0].p,[sin(a)*3.3,2.65+.68*sin(a*3+time),cos(a)*3.3]),.55,time*.4+i,.38)
     }
   }
   if(!R.night||R.film)return
   for(const [x,y,z,size] of [[-85,252,-865,73],[548,295,-620,42],[183,381,680,85],[872,214,1870,58],[360,118,3090,42],[2400,221,5620,72],[44,344,5380,58],[-418,196,9000,48]]){
     const d=Math.hypot(cam[0]-x,cam[1]-y,cam[2]-z)
     if(R.night>.8&&d<2500)show([x,y+3*sin(time*.14+x),z],size*1.14,time*.088+x,.56,halo)
     if(d<2300&&d>size*.7)show([x,y+3*sin(time*.14+x),z],size,time*.036+x,.34)
   }
 }})
}
