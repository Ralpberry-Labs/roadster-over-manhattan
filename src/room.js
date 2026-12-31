// Rooms behind the walls of Manhattan: a lobby, a pizzeria, a coffee shop. One at a time, built where the door is, sized to the building,
// lit by its own lamps and by the daylight that comes in from the street. Also what they eat.
import {gl,prog,use,set,tex,globals,Q,M,V,clamp} from './gl.js'
import {Geo} from './mesh.js'
import {R} from './render.js'
const {sin,cos,abs,PI,max,min,hypot}=Math
const pRoom=prog('room',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=2) in uvec4 a2;layout(location=3) in uvec4 a3;layout(location=4) in vec2 a4;
uniform mat4 uM,uPM;out vec3 vP,vQ,vL,vN,vK;out vec2 vU;out float vA;flat out vec4 vC;flat out uvec4 vX;
void main(){vL=a0;vec4 w=uM*vec4(a0,1.);vP=w.xyz;vQ=(uPM*vec4(a0,1.)).xyz;vK=a1.xyz;vN=mat3(uM)*a1.xyz;vA=a1.w;vC=vec4(a2);vX=a3;vU=a4;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP,vQ,vL,vN,vK;in vec2 vU;in float vA;flat in vec4 vC;flat in uvec4 vX;
uniform sampler2D tAt;uniform vec4 uB[20],uMen[4];uniform vec3 uS;uniform float uE,uIn,uBite,uSeed;uniform int uBn;
float line_(float x,float w){return 1.-smoothstep(w*.5,w,min(fract(x),1.-fract(x)));}
void main(){
 vec3 n=normalize(vN),k=normalize(vK);if(dot(n,uCam-vP)<0.){n=-n;k=-k;}
 vec3 c=vC.rgb/255.;c*=c;float ro=float(vX.x)/255.,em=float(vX.z)/32.,ao=vA,m=vC.a;int t=int(vX.y);vec3 p=vL,e=vec3(0);
 vec2 w=abs(k.y)>.6?p.xz:abs(k.x)>.6?p.zy:p.xy;float px=length(vP-uCam)*.0011,fine=1.-smoothstep(.004,.02,px);
 if(uBite>0.&&p.z<-.115+uBite*.23+.012*sin(p.x*190.)+.010*sin(p.y*260.))discard;
 if(t==1){/* polished marble in large slabs, thin brass between them */vec2 g=w/1.25,i=floor(g);float s=h12(i+uSeed);vec2 q=w*mat2(.8,.6,-.6,.8)+s*19.;float v=fbm(q*.9+fbm(q*2.1)*1.6),a=1.-smoothstep(.0,.045,abs(v-.48)),b=1.-smoothstep(0.,.02,abs(fbm(q*2.7+7.)-.5));c*=.88+.20*v;c=mix(c,c*vec3(.50,.47,.44),a*.55+b*.22);float l=max(line_(g.x,.010+px),line_(g.y,.010+px));c=mix(c,vec3(.30,.21,.10),l*.6);ro=mix(.09,.3,l)+.05*v;}
 else if(t==2){/* walnut boards, book-matched */float g=w.x/.62,i=floor(g),f=abs(fract(g)-.5)*.62;float a=fbm(vec2(f*9.+i*3.7,w.y*.55+i*1.9)),r=sin((f*34.+a*13.+w.y*.6)*2.2)*.5+.5;c*=.62+.42*a+.26*r;c*=.94+.14*vn(vec2(w.x*330.,w.y*7.))*fine;c*=1.-.72*line_(g,.018);ro=.30+.12*r;}
 else if(t==3){vec2 g=w/.31,i=floor(g);float a=mod(i.x+i.y,2.);c=mix(vec3(.022,.021,.022),vec3(.66,.63,.57),a);c*=.86+.16*h12(i)+.10*vn(w*23.);c*=1.-.45*max(line_(g.x,.02+px*2.),line_(g.y,.02+px*2.));c*=.84+.2*fbm(w*1.4);ro=.13+.10*vn(w*4.);}
 else if(t==4){vec2 g=w/vec2(.152,.076);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),f=min(fract(g),1.-fract(g))*vec2(.152,.076);float d=min(f.x,f.y),j=smoothstep(.0035+px*.4,.0018,d);c*=.92+.10*h12(i);c=mix(c,vec3(.30,.29,.27),j*.8);ro=mix(.09,.7,j);n=normalize(n+(vec3(h12(i+3.),h12(i+9.),h12(i+5.))-.5)*.035*fine);}
 else if(t==5){vec4 q=TX(tAt,vU);c=q.rgb*q.rgb;e=c*em*uE;if(em>0.)c*=.1;ro=.35;}
 else if(t==7){vec2 g=w/vec2(.215,.075);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),f=min(fract(g),1.-fract(g))*vec2(.215,.075);float j=smoothstep(.009,.004,min(f.x,f.y));c=mix(vec3(.17,.075,.052),vec3(.31,.145,.095),h12(i));c=mix(c,vec3(.10,.055,.045),step(.86,h12(i+4.)));c*=.75+.42*vn(w*vec2(38.,46.));c=mix(c,vec3(.36,.33,.29),j*.8);ro=.86;n=normalize(n+(vec3(vn(w*60.),vn(w*60.+7.),0.)-.5)*.25*fine);ao*=1.-.35*j;}
 else if(t==8){float g=w.x/.14,i=floor(g),y=w.y/1.7+h11(i)*7.,q=floor(y);float a=fbm(vec2(w.x*16.+i*5.,w.y*.9+q*3.));c=mix(vec3(.26,.15,.075),vec3(.44,.28,.155),h12(vec2(i,q)));c*=.72+.5*a;c*=1.-.65*max(line_(g,.025+px*3.),line_(y,.0025+px*.4));ro=.26+.18*a;}
 else if(t==10){float a=vn(w*7.),b=vn(w*90.);c*=.80+.28*a+.12*b*fine;ro=.34+.16*b;n=normalize(n+(vec3(vn(p.xz*70.),0.,vn(p.zy*70.))-.5)*.16*fine);}
 else if(t==11){/* a pie out of the oven */vec2 q=vU*2.-1.;float r=length(q),a=atan(q.y,q.x),z=vn(q*7.+uSeed),y=fbm(q*9.);c=mix(vec3(.62,.36,.10),vec3(.72,.52,.24),y);c=mix(c,vec3(.50,.075,.022),smoothstep(.48,.66,vn(q*5.+3.))*.8);for(int i=0;i<13;i++){float h=float(i);vec2 o=vec2(cos(h*2.4),sin(h*2.4))*sqrt((h+.6)/13.)*.80;float d=length(q-o);if(d<.115)c=mix(vec3(.30,.030,.018),vec3(.42,.07,.035),smoothstep(.115,.07,d)*(.6+.5*vn(q*50.)));}c=mix(c,mix(vec3(.50,.27,.10),vec3(.20,.085,.03),smoothstep(.45,.8,vn(vec2(a*6.,r*9.)))),smoothstep(.84,.90,r));if(vX.w>0u){float s=abs(fract(a/6.2832*8.+.5)-.5);c*=1.-.6*smoothstep(.02,.004,s*r);}ro=.32+.2*z;}
 else if(t==12){c*=.55+.9*h12(floor(p.xz*9.)+floor(p.y*7.));c*=.8+.4*abs(vU.x-.5);ro=.42;}
 else if(t==13){c*=.95+.08*fbm(w*1.3)+.04*vn(w*60.)*fine;}
 else if(t==14){/* brushed metal */c*=.90+.18*vn(vec2(w.x*420.,w.y*3.))*fine+.05*vn(w*2.);}
 else if(t==15){/* bread, crumb and crust */float a=vn(p.xz*70.)*.6+vn(p.zy*160.)*.4;c=mix(c,c*vec3(.62,.45,.28),smoothstep(.35,.75,a+k.y*.35));ro=.55;}
 else if(t==16){/* carpet with a border */vec2 h=abs(vU-.5)*2.;float b=max(h.x,h.y);c*=.72+.5*vn(w*180.)*fine+.1;c=mix(c,vec3(.42,.32,.18),smoothstep(.86,.87,b)*(1.-smoothstep(.90,.91,b))*.8);vec2 g=w*2.2;c*=1.-.22*smoothstep(.42,.5,max(abs(fract(g.x)-.5),abs(fract(g.y)-.5)));ro=.95;}
 else if(t==17){float a=vn3(p*vec3(90.,90.,60.));c*=.8+.35*a;ro=.28;}
 if(t!=5)e+=c*em*uE;
 if(uIn>.5){/* corners and what stands on the floor keep the light away */
  vec3 a=vec3(uS.x-abs(p.x),min(p.y,uS.z-p.y),min(p.z,uS.y-p.z));vec3 u=1.-abs(k);float o=1.;o*=1.-.40*u.x*exp(-max(a.x,0.)*3.4);o*=1.-.44*u.y*exp(-max(a.y,0.)*3.6);o*=1.-.34*u.z*exp(-max(a.z,0.)*3.4);
  if(k.y>.6&&p.y<.05){for(int i=0;i<uBn;i++){vec2 d=max(max(uB[i].xy-p.xz,p.xz-uB[i].zw),0.);o*=1.-.66*exp(-length(d)*5.2);}for(int i=0;i<4;i++){float d=length(uMen[i].xz-p.xz);o*=1.-.58*exp(-d*d*16.)*exp(-max(uMen[i].y,0.)*4.)-.20*exp(-d*3.4);}}
  ao*=o;}
 gb(c,m,n,ro,e,ao,uIn>.5?0.:1.,vQ);
}`)
// ---- pictures and words on the walls
const AT=[2048,1024],REG={pizza:[0,0,1024,384],coffee:[0,384,1024,384],artA:[1024,0,512,512],artB:[1536,0,512,512],list:[1024,512,512,512],neonP:[0,768,512,256],neonC:[512,768,512,256],town:[1536,512,512,512]}
let at=null
function atlas(){
 const c=document.createElement('canvas');[c.width,c.height]=AT
 const g=c.getContext('2d'),box=(n,f)=>{const [x,y,w,h]=REG[n];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()},T=(s,x,y,f,col,a='left')=>{g.font=f;g.fillStyle=col;g.textAlign=a;g.textBaseline='alphabetic';g.fillText(s,x,y)}
 const board=(bg,head,hc,L)=>(w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);T(head,w/2,70,'800 58px "Avenir Next Condensed","Arial Narrow",Helvetica',hc,'center');L.forEach(([a,b],i)=>{const x=i<L.length/2?46:w/2+30,y=134+(i%(L.length/2))*56;T(a,x,y,'600 36px "Avenir Next","Helvetica Neue",Arial','#f6efe0');T(b,x+w/2-84,y,'700 36px "Avenir Next","Helvetica Neue",Arial',hc,'right')})}
 box('pizza',board('#1d0f0c','NEW YORK SLICES','#ffc247',[['Plain slice','3.50'],['Pepperoni','4.25'],['Grandma','4.75'],['White','4.75'],['Garlic knots','5.00'],['Whole pie','24.00'],['Calzone','9.50'],['Cola','2.75'],['Iced tea','3.00'],['Water','2.00']]))
 box('coffee',board('#10201c','COFFEE  ·  BAGELS','#ffd9a0',[['Espresso','3.25'],['Cappuccino','4.75'],['Flat white','4.75'],['Cold brew','5.00'],['Tea','3.50'],['Everything bagel','4.00'],['Lox bagel','12.50'],['Croissant','4.25'],['Cheesecake','7.00'],['Black & white','3.75']]))
 let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647
 box('artA',(w,h)=>{g.fillStyle='#d9cdb8';g.fillRect(0,0,w,h);const C=['#1d2a3a','#b5482a','#d49a3a','#efe6d2','#5b6f63','#24201d'];for(let i=0;i<26;i++){g.fillStyle=C[r()*6|0];g.globalAlpha=.55+.4*r();g.save();g.translate(r()*w,r()*h);g.rotate((r()-.5)*.5);g.fillRect(-r()*170,-r()*120,60+r()*230,30+r()*200);g.restore()}g.globalAlpha=1})
 box('artB',(w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#22384c');q.addColorStop(.55,'#c9764a');q.addColorStop(1,'#20191c');g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<340;i++){g.strokeStyle=`hsla(${20+r()*30},${50+r()*30}%,${30+r()*50}%,.35)`;g.lineWidth=2+r()*12;g.beginPath();const y=r()*h;g.moveTo(-20,y);g.bezierCurveTo(w*.3,y+(r()-.5)*160,w*.7,y+(r()-.5)*160,w+20,y+(r()-.5)*70);g.stroke()}})
 box('list',(w,h)=>{g.fillStyle='#16130f';g.fillRect(0,0,w,h);T('DIRECTORY',36,66,'700 40px "Avenir Next",Helvetica','#e2b566');['Observation Roof|R','Hudson & Vale Law|38','Meridian Capital|31','Parkside Studio|24','Northlight Films|17','Dr. A. Rosen|12','Atlas Maps|8','Mail Room|2','Lobby|1'].forEach((s,i)=>{const [a,b]=s.split('|');T(a,36,124+i*43,'500 28px "Avenir Next",Helvetica','#eee3cd');T(b,w-36,124+i*43,'600 28px "Avenir Next",Helvetica','#eee3cd','right')})})
 const neon=(s,a,b)=>(w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.font='italic 700 138px "Snell Roundhand","Brush Script MT",cursive';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(const [lw,c,al] of [[26,a,.16],[14,a,.4],[7,b,1]]){g.globalAlpha=al;g.lineWidth=lw;g.strokeStyle=c;g.strokeText(s,w/2,h/2)}g.globalAlpha=1}
 box('neonP',neon('Pizza','#ff2a18','#ff8a6a'));box('neonC',neon('Coffee','#ffb03a','#ffe2a8'))
 box('town',(w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#8f8f8c');q.addColorStop(1,'#dedcd6');g.fillStyle=q;g.fillRect(0,0,w,h);for(let l=0;l<3;l++)for(let i=0;i<30;i++){const x=r()*w,bw=16+r()*40,bh=(l===2?90:170)+r()*(260-l*50),v=170-l*62+r()*20;g.fillStyle=`rgb(${v},${v},${v-3})`;g.fillRect(x,h-bh,bw,bh);g.fillStyle='rgba(255,255,255,.18)';for(let y=h-bh+8;y<h;y+=11)for(let a=4;a<bw-5;a+=8)if(r()<.5)g.fillRect(x+a,y,3,5)}g.fillStyle='#4c4c4b';g.fillRect(238,70,36,h);g.fillRect(226,150,60,h);g.fillRect(212,230,88,h);g.fillRect(252,16,7,60)})
 return tex(...AT,'RGBA8',{data:c,flip:true,mips:true,aniso:8})
}
const uvOf=n=>{const [x,y,w,h]=REG[n],[A,B]=AT,a=x/A,b=(x+w)/A,t=1-y/B,o=1-(y+h)/B;return[[a,1-o],[b,1-o],[b,1-t],[a,1-t]]}
// ---- building blocks
const DIFF=0,METAL=3,GOLD=8,CLOTH=9,GLASS=1
const Y=[0,1,0]
function pane(g,c,n,w,h,uv){const r=V.cross(Y,n),a=(i,j)=>V.add(c,V.add(V.mul(r,i*w/2),V.mul(Y,j*h/2)));g.quad(a(-1,-1),a(1,-1),a(1,1),a(-1,1),uv)}
const flat=(g,c,w,d,up=1)=>{const [x,y,z]=c,a=w/2,b=d/2;up>0?g.quad([x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b]):g.quad([x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b])}
function soft(g,c,s,r=.05){/* a cushion: a box with its edges taken off */const [x,y,z]=c,[a,b,d]=s.map(v=>v/2),N=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
 for(const n of N){const u=abs(n[1])?[1,0,0]:V.cross(Y,n),v=V.cross(n,u),K=4,ix=[];for(let i=0;i<=K;i++)for(let j=0;j<=K;j++){let q=V.add(n,V.add(V.mul(u,i/K*2-1),V.mul(v,j/K*2-1)));q=[q[0]*a,q[1]*b,q[2]*d];const o=[clamp(q[0],-a+r,a-r),clamp(q[1],-b+r,b-r),clamp(q[2],-d+r,d-r)],e=V.norm(V.sub(q,o)),l=hypot(...V.sub(q,o))>1e-5;ix.push(g.v(l?[x+o[0]+e[0]*r,y+o[1]+e[1]*r,z+o[2]+e[2]*r]:[x+q[0],y+q[1],z+q[2]],l?e:n))}for(let i=0;i<K;i++)for(let j=0;j<K;j++){const p=ix[i*(K+1)+j],q=ix[(i+1)*(K+1)+j],s=ix[(i+1)*(K+1)+j+1],t=ix[i*(K+1)+j+1];g.tri(p,q,s);g.tri(p,s,t)}}}
function plant(g,x,z,h,sd){g.set({col:[.10,.10,.10],mat:DIFF,ro:.35,tint:0,em:0}).lathe([x,0,z],[[.0,0],[.20,0],[.27,.5],[.25,.5],[.23,.44],[0,.44]],20);g.set({col:[.035,.10,.028],mat:CLOTH,ro:.45,tint:12});let s=sd;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<46;i++){const a=i*2.4,l=.35+r()*.6,y0=.45+r()*(h-.9),t=.3+r()*.7,d=[sin(a),0,cos(a)],k=[cos(a),0,-sin(a)],wd=.05+r()*.05;let p=[x,y0,z];for(let j=0;j<4;j++){const q=V.add([x,y0,z],V.add(V.mul(d,l*(j+1)/4),[0,t*(j+1)/4*(1.25-(j+1)/4*.75),0])),w0=wd*sin((j+.3)/4.4*PI),w1=wd*sin((j+1.3)/4.4*PI);g.quad(V.mad(p,k,-w0),V.mad(p,k,w0),V.mad(q,k,w1),V.mad(q,k,-w1));p=q}}}
function chair(g,x,z,a,col){g.push([cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,x,0,z,1]);g.set({col:[.05,.045,.04],mat:METAL,ro:.4,tint:0,em:0});for(const u of [-.18,.18]){g.bar([u,0,.18],[u,.45,.16],.012,6);g.bar([u,0,-.20],[u*.95,.88,-.19],.012,6)}g.set({col,mat:DIFF,ro:.4,tint:10});soft(g,[0,.455,0],[.42,.035,.42],.016);soft(g,[0,.76,-.185],[.38,.22,.03],.014);g.pop()}
const pie=(g,x,y,z,r,cut=1)=>{g.set({col:[.45,.24,.09],mat:DIFF,ro:.6,tint:15,em:0}).lathe([x,y,z],[[0,.004],[r*.96,.004],[r,.014],[r*.97,.026],[r*.90,.018]],32);g.set({col:[1,1,1],tint:11});const b=g.p.length/3;g.v([x,y+.017,z],Y,[.5,.5]);for(let i=0;i<=32;i++){const a=i/32*2*PI;g.v([x+r*.95*cos(a),y+.019,z+r*.95*sin(a)],Y,[.5+.475*cos(a),.5+.475*sin(a)])}for(let i=0;i<32;i++)g.tri(b,b+2+i,b+1+i)}
function shell(o,{floor,wall,wall2,h2,ceil,trim}){/* floor, ceiling, three walls, and a glazed front */const {g,W,D,H}=o,a=W/2
 g.set({em:0,ao:1});g.set(floor);flat(g,[0,.012,D/2],W,D);g.set(ceil);flat(g,[0,H,D/2],W,D,-1)
 for(const [n,c,w] of [[[1,0,0],[-a,0,D/2],D],[[-1,0,0],[a,0,D/2],D],[[0,0,-1],[0,0,D],W]]){const lo=h2||H;g.set(wall);pane(g,[c[0],lo/2,c[2]],n,w,lo);if(h2){g.set(wall2);pane(g,[c[0],(H+h2)/2,c[2]],n,w,H-h2)}if(trim){g.set(trim);const r=V.cross(Y,n);for(const [y,t,q] of [[.07,.14,.025],h2?[h2,.05,.03]:null].filter(Boolean)){const s=[abs(r[0])*w+abs(n[0])*q*2,t,abs(r[2])*w+abs(n[2])*q*2];g.box([c[0],y,c[2]],s)}}}
 // the front: mullions, a lintel, a pair of doors
 const top=min(3.1,H-.45);g.set(wall2||wall);g.box([0,(H+top)/2,.10],[W,H-top,.16]);g.set(trim);g.box([0,top+.04,.11],[W,.10,.20]);g.box([0,.05,.10],[W,.10,.14]);const N=Math.round(W/1.7)|1;for(let i=0;i<=N;i++){const x=-a+W*i/N;g.box([clamp(x,-a+.05,a-.05),top/2,.10],[.07,top,.12])}g.box([0,2.32,.10],[W/N,.07,.12]);for(const s of [-1,1]){g.box([s*.02,1.16,.10],[.035,2.3,.05]);g.bar([s*.09,.95,.17],[s*.09,1.35,.17],.014,8)}
}
function lift(o,x,z){/* brass doors in a stone frame, seen from inside the room */const g=o.g;g.set({col:[.16,.13,.10],mat:DIFF,ro:.2,tint:1,em:0});g.box([x,1.24,z-.03],[1.55,2.5,.10]);g.set({col:[.62,.43,.20],mat:METAL,ro:.36,tint:14});for(const s of [-1,1])g.box([x+s*.275,1.1,z-.09],[.535,2.2,.035]);g.set({col:[.02,.02,.02],mat:DIFF,ro:.5,tint:0});g.box([x,1.1,z-.109],[.008,2.2,.004]);g.set({col:[1,.62,.2],em:2.4});for(let i=0;i<3;i++)g.box([x-.10+i*.10,2.34,z-.085],[.045,.045,.02]);g.set({col:[.4,.3,.16],mat:METAL,ro:.3,em:0});g.box([x+.95,1.15,z-.02],[.12,.26,.04]);g.set({col:[1,.75,.4],mat:DIFF,em:2.2});g.box([x+.95,1.18,z-.045],[.03,.03,.012])}
const solid=(o,x,z,w,d)=>o.boxes.push([x-w/2,z-d/2,x+w/2,z+d/2])
const lamp=(o,x,y,z,w,k=1)=>o.lamps.push([x,y,z,w*k])
// ---- the lobby of an office tower
function lobby(o){const {g,W,D,H,seed}=o,a=W/2,v=seed%3,stone=[[.62,.59,.53],[.30,.29,.28],[.66,.62,.57]][v],wood=[[.17,.085,.045],[.26,.15,.08],[.12,.065,.04]][v],brass={col:[.42,.29,.13],mat:METAL,ro:.34,tint:14}
 shell(o,{floor:{col:stone,mat:DIFF,ro:.1,tint:1},wall:{col:wood,mat:DIFF,ro:.35,tint:2},wall2:{col:[.62,.58,.52],mat:DIFF,ro:.8,tint:13},h2:3.05,ceil:{col:[.66,.64,.60],mat:DIFF,ro:.9,tint:13},trim:brass})
 // stone behind the elevators
 g.set({col:stone.map(x=>x*.8),mat:DIFF,ro:.15,tint:1});pane(g,[0,1.52,D-.02],[0,0,-1],min(W-1.2,5.4),3.04);lift(o,-1.0,D-.03);lift(o,1.15,D-.03);o.lift=[-1.0,D-.95]
 for(let i=0;i<3;i++)for(const s of [-1,1]){const x=s*W*.24,z=D*(i+.5)/3;g.set({col:[1,.93,.82],mat:DIFF,ro:.8,tint:0,em:5.2});g.box([x,H-.03,z],[1.5,.05,1.05]);g.set(brass);g.set({em:0});for(const [c,q] of [[[x,H-.05,z-.56],[1.62,.10,.05]],[[x,H-.05,z+.56],[1.62,.10,.05]],[[x-.79,H-.05,z],[.05,.10,1.16]],[[x+.79,H-.05,z],[.05,.10,1.16]]])g.box(c,q);lamp(o,x,H-.1,z,1.55)}
 g.set({col:[1,.80,.52],mat:DIFF,tint:0,em:2.2});for(const s of [-1,1])g.box([s*(a-.05),3.13,D/2],[.03,.035,D-.4])
 // the desk
 const dx=-a+1.55,dz=D*.50;g.set({col:stone.map(x=>x*.55),mat:DIFF,ro:.14,tint:1,em:0});g.box([dx+.45,.55,dz],[.10,1.10,2.9]);g.set({col:wood,ro:.3,tint:2});g.box([dx+.28,1.12,dz],[.62,.05,3.05]);g.box([dx+.05,.74,dz],[.75,.04,2.8]);g.set({col:[.02,.02,.022],mat:DIFF,ro:.3,tint:0});g.box([dx,1.02,dz-.5],[.03,.36,.60]);g.box([dx,.80,dz-.5],[.06,.12,.06]);g.set({col:[.25,.5,.8],em:.8});g.box([dx-.018,1.02,dz-.5],[.004,.32,.56]);g.set(brass);g.set({em:0});g.lathe([dx+.28,1.145,dz+.95],[[0,0],[.09,.005],[.012,.02],[.012,.34]],14);g.set({col:[1,.78,.48],mat:DIFF,em:2.6});g.lathe([dx+.28,1.46,dz+.95],[[.14,0],[.08,.18],[0,.18]],20);solid(o,dx+.18,dz,.95,3.1);chair(g,dx-.55,dz,PI/2,[.03,.03,.032])
 // a corner to wait in
 const sx=a-1.75,sz=D*.46;g.set({col:[[.09,.05,.035],[.16,.15,.14],[.05,.07,.09]][v],mat:CLOTH,ro:.9,tint:16,em:0});g.quad([sx-1.45,.022,sz+1.9],[sx+1.45,.022,sz+1.9],[sx+1.45,.022,sz-1.9],[sx-1.45,.022,sz-1.9]);o.seats=[];for(const s of [-1,1]){const z=sz+s*1.35,le={col:[[.15,.055,.03],[.045,.045,.05],[.20,.13,.08]][v],mat:DIFF,ro:.4,tint:10};g.set(le);soft(g,[sx,.24,z],[1.95,.20,.86],.05);for(const u of [-.47,.47])soft(g,[sx+u,.385,z-s*.04],[.92,.15,.76],.06);soft(g,[sx,.60,z+s*.36],[1.95,.56,.20],.07);for(const u of [-1.03,1.03])soft(g,[sx+u,.42,z],[.17,.50,.88],.06);g.set(brass);for(const u of [-.9,.9])for(const q of [-.34,.34])g.bar([sx+u,0,z+q],[sx+u,.16,z+q],.014,6);solid(o,sx,z,2.3,.95);for(const u of [-.42,.42])o.seats.push([sx+u,z-s*.10,s>0?PI:0])}
 o.seatTop=.455;g.set({col:stone.map(x=>x*.5),ro:.1,tint:1,mat:DIFF});g.box([sx,.38,sz],[1.05,.04,.62]);g.set(brass);for(const u of [-.45,.45])for(const q of [-.25,.25])g.bar([sx+u,0,sz+q],[sx+u,.37,sz+q],.012,6);g.set({col:[.62,.58,.5],mat:DIFF,ro:.6,tint:13});g.box([sx-.2,.41,sz],[.24,.02,.31]);g.box([sx-.17,.428,sz+.02],[.22,.014,.29]);solid(o,sx,sz,1.1,.7);plant(g,a-.45,.75,1.9,seed+3);plant(g,-a+.45,D-.55,2.0,seed+9);plant(g,a-.45,D-.55,1.8,seed+5);solid(o,a-.45,.75,.6,.6);solid(o,-a+.45,D-.55,.6,.6);solid(o,a-.45,D-.55,.6,.6)
 // pictures
 g.set(brass);g.box([a-.03,1.95,sz],[.05,1.72,1.72]);g.set({col:[1,1,1],mat:DIFF,ro:.5,tint:5,em:0});pane(g,[a-.065,1.95,sz],[-1,0,0],1.62,1.62,uvOf(['artA','artB','town'][v]));g.set(brass);g.box([-a+.03,1.75,D-2.1],[.05,1.0,1.0]);g.set({col:[1,1,1],mat:DIFF,ro:.4,tint:5,em:.5});pane(g,[-a+.065,1.75,D-2.1],[1,0,0],.94,.94,uvOf('list'));g.set({em:0})
 o.floorC=stone.map(x=>x*.6);o.wallC=wood;o.warm=[1,.90,.76];o.level=1.05
}
// ---- a slice shop, and a coffee shop on the same plan
function shop(o){const {g,W,D,H,kind,seed}=o,a=W/2,P=kind==='pizza',steel={col:[.52,.52,.51],mat:METAL,ro:.36,tint:14,em:0},dark={col:[.045,.042,.04],mat:METAL,ro:.38,tint:14,em:0}
 shell(o,P?{floor:{col:[.6,.6,.6],mat:DIFF,ro:.2,tint:3},wall:{col:[.70,.68,.62],mat:DIFF,ro:.12,tint:4},wall2:{col:[.36,.045,.030],mat:DIFF,ro:.6,tint:13},h2:2.05,ceil:{col:[.58,.55,.49],mat:DIFF,ro:.9,tint:13},trim:steel}:{floor:{col:[.4,.3,.2],mat:DIFF,ro:.3,tint:8},wall:{col:[.2,.1,.07],mat:DIFF,ro:.9,tint:7},ceil:{col:[.13,.12,.11],mat:DIFF,ro:.9,tint:13},trim:dark})
 lift(o,-a+1.5,D-.03);o.lift=[-a+1.5,D-.95]
 // the counter runs along the right
 const cx=a-1.75,z0=2.6,z1=D-1.6,cz=(z0+z1)/2,L=z1-z0
 g.set(P?{col:[.36,.045,.03],mat:DIFF,ro:.3,tint:4}:{col:[.16,.085,.05],mat:DIFF,ro:.35,tint:2});g.box([cx,.48,cz],[.70,.96,L]);g.set(P?steel:{col:[.55,.52,.48],mat:DIFF,ro:.12,tint:1});g.box([cx-.04,.985,cz],[.86,.045,L+.08]);solid(o,cx,cz,.95,L+.1);o.boxes.push([cx,z0-.2,a,z1+.2])
 // the glass case with what there is
 const kz=z0+1.35;g.set(P?steel:dark);for(const s of [-1,1])for(const u of [-.32,.32])g.bar([cx+u,1.0,kz+s*1.15],[cx+u,1.36,kz+s*1.15],.012,6);g.box([cx,1.375,kz],[.70,.025,2.36]);g.set({col:[1,.85,.62],mat:DIFF,tint:0,em:4});g.box([cx-.18,1.355,kz],[.04,.014,2.2]);g.set({em:0})
 if(P)for(let i=0;i<3;i++){g.set(steel);g.lathe([cx-.02,1.012,kz-.77+i*.77],[[0,0],[.34,0],[.35,.012]],28);pie(g,cx-.02,1.02,kz-.77+i*.77,.32)}
 else for(let i=0;i<14;i++){const z=kz-1.0+(i%7)*.33,x=cx-.17+(i/7|0)*.34;g.set({col:[[.50,.28,.10],[.36,.18,.07],[.58,.40,.18]][i%3],mat:DIFF,ro:.5,tint:15});if(i%3===2){const N=16;for(let k=0;k<N;k++)g.bar([x+.045*cos(k/N*2*PI),1.045,z+.045*sin(k/N*2*PI)],[x+.045*cos((k+1)/N*2*PI),1.045,z+.045*sin((k+1)/N*2*PI)],.027,8)}else g.lathe([x,1.01,z],[[0,.0],[.065,.0],[.082,.035],[.06,.07],[0,.082]],14)}
 // behind it: the oven or the machine, shelves, the board overhead
 const bz=cz+.6;if(P){g.set(steel);g.box([a-.42,.95,bz],[.78,1.9,2.3]);g.set({col:[.03,.028,.026],mat:DIFF,ro:.6,tint:0});for(const y of [.62,1.22])g.box([a-.82,y,bz],[.03,.30,1.9]);g.set({col:[1,.36,.09],em:2.6});for(const y of [.56,1.16])g.box([a-.838,y,bz],[.006,.09,1.75]);g.set(steel);for(const y of [.82,1.42])g.bar([a-.87,y,bz-.8],[a-.87,y,bz+.8],.016,8)}
 else{g.set({col:[.16,.085,.05],mat:DIFF,ro:.35,tint:2,em:0});g.box([a-.32,.46,cz],[.62,.92,L]);g.set({col:[.55,.52,.48],ro:.12,tint:1});g.box([a-.32,.94,cz],[.68,.04,L]);g.set({col:[.62,.62,.61],mat:METAL,ro:.22,tint:14});soft(g,[a-.34,1.20,bz],[.50,.44,.95],.04);g.set(dark);for(const u of [-.25,.25]){g.bar([a-.60,1.14,bz+u],[a-.72,1.13,bz+u],.022,8);g.bar([a-.60,1.10,bz+u],[a-.60,1.04,bz+u],.018,8)}g.set({col:[.75,.73,.68],mat:DIFF,ro:.3,tint:0});for(let i=0;i<9;i++)g.lathe([a-.42+(i%3)*.10,1.42,bz-.30+(i/3|0)*.3],[[.026,0],[.04,.06],[.036,.06]],12);g.set({col:[.2,.12,.07],ro:.4,tint:2});for(const y of [1.62,2.0])g.box([a-.16,y,cz-L*.28],[.26,.035,L*.36]);for(let i=0;i<16;i++){g.set({col:[[.35,.05,.03],[.05,.12,.10],[.42,.33,.2],[.10,.09,.08]][i*7%4],mat:DIFF,ro:.5,tint:0});g.box([a-.16,(i<8?1.62:2.0)+.13,cz-L*.28-L*.15+(i%8)*L*.042],[.11,.22,.10])}}
 g.set(P?steel:dark);g.box([a-.05,2.62,cz-.3],[.07,1.02,2.62]);g.set({col:[1,1,1],mat:DIFF,ro:.4,tint:5,em:1.5});pane(g,[a-.09,2.62,cz-.3],[-1,0,0],2.52,.945,uvOf(P?'pizza':'coffee'));pane(g,[a*.42,2.52,.20],[0,0,1],1.3,.65,uvOf(P?'neonP':'neonC'));g.set({em:0})
 g.set({col:[.05,.05,.055],mat:DIFF,ro:.3,tint:0});g.box([cx-.05,1.12,z1-.5],[.26,.22,.30]);g.set({col:[.5,.7,.9],em:.8});g.box([cx+.085,1.17,z1-.5],[.004,.13,.24]);g.set({em:0})
 // tables along the left wall
 o.seats=[];const n=P?3:3,step_=(D-3.4)/n;for(let i=0;i<n;i++){const z=1.5+step_*(i+.5),x=-a+.86;if(P){const red={col:[.42,.030,.022],mat:DIFF,ro:.34,tint:10};for(const s of [-1,1]){g.set({col:[.06,.05,.045],ro:.5,tint:0});g.box([x,.17,z+s*.80],[1.45,.34,.46]);g.set(red);soft(g,[x,.40,z+s*.78],[1.45,.13,.50],.05);soft(g,[x,.80,z+s*1.0],[1.45,.70,.12],.05);solid(o,x,z+s*.86,1.5,.5)}g.set({col:[.62,.60,.55],ro:.22,tint:0});g.box([x,.735,z],[1.36,.035,.70]);g.set(steel);g.bar([x+.1,0,z],[x+.1,.72,z],.035,10);solid(o,x,z,1.4,.6);if(!i)for(const s of [-1,1])for(const u of [-.30,.30])o.seats.push([x+u,z+s*.76,s>0?PI:0])}
  else{g.set({col:[.30,.18,.10],mat:DIFF,ro:.3,tint:8});g.lathe([x+.1,.72,z],[[0,.03],[.42,.03],[.43,.015],[.41,0],[0,0]],32);g.set(dark);g.lathe([x+.1,0,z],[[.24,0],[.22,.02],[.03,.05],[.03,.72]],18);solid(o,x+.1,z,.7,.7);const C=[[.10,.055,.03],[.03,.05,.045]][i&1];for(const q of [PI*.25,PI*.75,PI*1.25,PI*1.75]){const u=x+.1+sin(q)*.78,t=z+cos(q)*.78;if(u<-a+.25)continue;chair(g,u,t,q+PI,C);if(!i)o.seats.push([u,t,q+PI])}}
  g.set(P?{col:[.36,.045,.03],mat:METAL,ro:.3,tint:0}:dark);g.bar([x+.1,H,z],[x+.1,2.12,z],.008,5);g.lathe([x+.1,1.92,z],[[.19,0],[.17,.05],[.06,.17],[.02,.21]],22);g.set({col:[1,.80,.50],mat:DIFF,em:4.4});g.lathe([x+.1,1.90,z],[[0,0],[.055,.02],[.045,.09],[0,.11]],12);g.set({em:0});lamp(o,x+.1,2.0,z,.62)}
 o.seatTop=.46
 for(let i=0;i<4;i++){const z=1.4+(D-2.6)*i/3,x=.35;g.set({col:[1,.90,.74],mat:DIFF,ro:.8,tint:0,em:4.6});if(P)g.box([x,H-.03,z],[1.15,.05,.34]);else{g.set(dark);g.lathe([x,H-.32,z],[[.075,0],[.075,.24],[.02,.26]],14);g.set({col:[1,.84,.6],mat:DIFF,em:6});g.lathe([x,H-.315,z],[[0,0],[.066,0]],14)}lamp(o,x,H-.12,z,P?1.25:1.05);g.set({em:0})}
 lamp(o,a-.95,H-.2,cz,1.1);plant(g,-a+.42,.62,1.6,seed+3);solid(o,-a+.42,.62,.55,.55)
 // people wait in line here
 o.order=[cx-.95,kz];o.floorC=P?[.30,.28,.26]:[.30,.19,.11];o.wallC=P?[.6,.5,.44]:[.22,.12,.09];o.warm=P?[1,.90,.77]:[1,.87,.70];o.level=P?1.05:1.05
}
// ---- one room at a time
const cache=new Map();let now=null
export const rooms={get now(){return now},
 open(d){
  const id=[d.kind,d.W,d.D,d.seed%3].join(),H=d.kind==='lobby'?4.4:3.35
  let o=cache.get(id)
  if(!o){gl.bindVertexArray(null);o={kind:d.kind,W:d.W,D:d.D,H:Math.min(H,d.h-.2),seed:d.seed%3+1,g:new Geo(),boxes:[],lamps:[]};(d.kind==='lobby'?lobby:shop)(o);o.g.build();o.v=o.g.vao();cache.set(id,o)}
  at??=atlas()
  const y=d.p[1]+.04,s=sin(d.yaw),c=cos(d.yaw),P=[d.p[0],y,d.p[2]],W=(x,z,h=0)=>[P[0]+c*x+s*z,y+h,P[2]-s*x+c*z],L=p=>{const a=p[0]-P[0],b=p[2]-P[2];return[a*c-b*s,a*s+b*c]}
  const m=M.trs(P,Q.axis([0,1,0],d.yaw)),inv=new Float32Array([c,0,s,0,0,1,0,0,-s,0,c,0,-(P[0]*c-P[2]*s),-y,-(P[0]*s+P[2]*c),1])
  now={o,d,m,p:P,yaw:d.yaw,inv,lift:{p:W(o.lift[0],o.lift[1]+.6),yaw:d.yaw+PI},
   floor(x,z){const [u,v]=L([x,0,z]);if(abs(u)>o.W/2-.32||v<.42||v>o.D-.36||o.boxes.some(b=>u>b[0]-.22&&u<b[2]+.22&&v>b[1]-.22&&v<b[3]+.22))return null;return[x,y+.014,z]},
   spot(p){const [u,v]=L(p),near=(q,r)=>hypot(u-q[0],v-q[1])<r;if(v<1.15&&abs(u)<1.6)return{k:'exit',n:'Back to the street'};if(near(o.lift,1.35))return{k:'lift',n:'Elevator to the roof'};if(o.order&&abs(u-o.order[0])<1.1&&abs(v-o.order[1])<2.2)return{k:'order',n:o.kind==='pizza'?'Order four slices':'Order coffee',food:o.kind==='pizza'?'slice':'cup',say:o.kind==='pizza'?'Four slices, folded':'Four coffees, to go',at:{p:W(o.W/2-.6,o.order[1])}};const q=o.seats.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);if(near(q,2.3))return{k:'seat',n:'Sit down',at:{p:W(...q),yaw:d.yaw,top:o.seatTop,view:d.yaw-PI/2-.5,seats:o.seats.map(b=>[...W(b[0],b[1]),d.yaw+b[2]])}};return null},
   eye(t,f,l){const [u,v]=L(t),e=L(V.add(t,f)),a=[e[0]-u,f[1],e[1]-v],q=[u,t[1]-y,v],lo=[-o.W/2+.22,.2,.32],hi=[o.W/2-.22,o.H-.22,o.D-.22];let k=l;for(let i=0;i<3;i++){if(a[i]>1e-4)k=min(k,(hi[i]-q[i])/a[i]);else if(a[i]<-1e-4)k=min(k,(lo[i]-q[i])/a[i])}return V.mad(t,f,max(.5,k))}
  }
  const exp=R.exposure||1,lv=1/exp
  const l=new Float32Array(48);o.lamps.slice(0,12).forEach((q,i)=>l.set([q[0],q[1],q[2],q[3]*9.5*lv*o.level],i*4))
  Object.assign(globals,{uRmM:inv,uRmS:[o.W/2,o.D,o.H,1],uRmL:l,uRmN:min(12,o.lamps.length),uRmC:o.warm,uRmF:o.floorC,uRmW:o.wallC,uRmE:lv*o.level})
  return now
 },
 shut(){now=null;globals.uRmS=[0,0,0,0]}
}
// ---- food in their hands: {m: where it is, k: what, bite: how much is gone}
export const food=[]
let meals=null
function cook(){
 const mk=f=>{const g=new Geo();g.set({mat:DIFF,ro:.6,tint:0,em:0});f(g);g.build();return{g,v:g.vao()}}
 const roll=(g,x,y,r,l,col,t,ro)=>{g.set({col,tint:t,ro});const N=14,K=12;for(let i=0;i<N;i++)for(let j=0;j<K;j++){const p=(a,b)=>{const z=-l/2+l*a/N,q=2*a/N-1,s=r*Math.sqrt(max(0,1-Math.pow(abs(q),5))),w=b/K*2*PI;return[[x+s*cos(w),y+s*sin(w),z],V.norm([cos(w),sin(w),q**7*1.4])]};const A=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(e=>g.v(...p(...e)));g.tri(A[0],A[1],A[2]);g.tri(A[0],A[2],A[3])}}
 return{
  dog:mk(g=>{roll(g,-.021,0,.022,.175,[.62,.38,.15],15,.55);roll(g,.021,0,.022,.175,[.62,.38,.15],15,.55);roll(g,0,-.010,.022,.17,[.60,.36,.14],15,.55);roll(g,0,.017,.0135,.205,[.40,.095,.045],17,.28);g.set({col:[.80,.50,.035],tint:0,ro:.3});for(let i=0;i<26;i++){const p=q=>[.009*sin(q*1.35),.0315,-.082+q*.0063];g.bar(p(i),p(i+1),.0028,5)}g.set({col:[.60,.55,.46],ro:.8});g.quad([-.040,-.034,.085],[.040,-.034,.085],[.040,-.034,-.02],[-.040,-.034,-.02]);g.quad([-.047,.004,.085],[-.030,-.034,.085],[-.030,-.034,-.02],[-.047,.004,-.02]);g.quad([.030,-.034,.085],[.047,.004,.085],[.047,.004,-.02],[.030,-.034,-.02])}),
  slice:mk(g=>{/* folded down the middle, as it is eaten here */g.set({col:[1,1,1],tint:11,ro:.4});const N=8;for(const s of [-1,1])for(let i=0;i<N;i++){const p=t=>{const z=-.115+.23*t,w=.075*t+.004;return[[0,-.012+.004*t,z],[s*w*.82,-.012+w*.55,z]]},A=p(i/N),B=p((i+1)/N),u=t=>[.5+.02*s,.5+.46*t],k=(t,q)=>[.5+s*q*.30*t,.5+.47*t];const l=[g.v(A[0],[-s*.5,.86,0],k(i/N,0)),g.v(A[1],[-s*.5,.86,0],k(i/N,1)),g.v(B[1],[-s*.5,.86,0],k((i+1)/N,1)),g.v(B[0],[-s*.5,.86,0],k((i+1)/N,0))];g.tri(l[0],l[1],l[2]);g.tri(l[0],l[2],l[3])}g.set({col:[.52,.30,.12],tint:15,ro:.6});for(const s of [-1,1])g.bar([0,-.004,.115],[s*.064,.034,.115],.011,9)}),
  cup:mk(g=>{g.set({col:[.66,.64,.60],tint:0,ro:.55});g.lathe([0,-.055,0],[[0,0],[.028,0],[.038,.105]],20);g.set({col:[.24,.13,.07],ro:.7});g.lathe([0,-.03,0],[[.0325,0],[.0365,.05]],20);g.set({col:[.03,.03,.03],ro:.35});g.lathe([0,.048,0],[[.040,0],[.040,.010],[.034,.014],[.032,.010],[0,.010]],20)})}
}
export function initRooms(){
 R.parts.push({draw(){
  const men=globals.uMen
  if(now){const o=now.o;use(pRoom,{uM:now.m,uPM:now.m,tAt:at,uS:[o.W/2,o.D,o.H],uE:globals.uRmE,uIn:1,uBite:0,uSeed:o.seed,uB:o.b??=new Float32Array(80).map((_,i)=>o.boxes[i>>2]?.[i&3]??0),uBn:min(20,o.boxes.length),uMen:men||new Float32Array(16)});gl.bindVertexArray(o.v);gl.drawElements(gl.TRIANGLES,o.g.ni,o.g.it,0)}
  if(food.length){if(!meals){gl.bindVertexArray(null);meals=cook()}at??=atlas();use(pRoom,{tAt:at,uS:[9,9,9],uE:1,uIn:0,uB:new Float32Array(80),uBn:0,uMen:new Float32Array(16),uSeed:1});for(const f of food){const q=meals[f.k];set('uM',f.m);set('uPM',f.pm||f.m);set('uBite',f.k==='cup'?0:f.bite);gl.bindVertexArray(q.v);gl.drawElements(gl.TRIANGLES,q.g.ni,q.g.it,0)}}
  gl.bindVertexArray(null)
 }})
}
