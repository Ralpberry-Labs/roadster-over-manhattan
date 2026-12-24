// Mesh builder + instanced drawing. Vertex: position, normal+AO, colour+material, rough/tint/emissive.
import{gl,buf,prog,use,V,lib,rng}from'./gl.js';
export const MAT={DIFF:0,GLASS:1,PAINT:2,METAL:3,WATER:4,LEAF:5,SKIN:6,HAIR:7,GOLD:8,CLOTH:9,CGLASS:10};
export class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.x=[];this.uv=[];this.i=[];this.col=[.5,.5,.5];this.mat=0;this.ro=.7;this.tint=0;this.em=0;this.ao=1;this.m=null;this.st=[]}
  set(o){Object.assign(this,o);return this}
  push(m){this.st.push(this.m);this.m=this.m?mm(this.m,m):m;return this}pop(){this.m=this.st.pop();return this}
  v(p,n,uv=[0,0]){if(this.m){p=xf(this.m,p,1);n=V.norm(xfn(this.m,n))}this.p.push(...p);this.n.push(n[0],n[1],n[2],this.ao);this.c.push(...this.col,this.mat);this.x.push(this.ro,this.tint,this.em);this.uv.push(...uv);return this.p.length/3-1}
  tri(a,b,c){this.i.push(a,b,c)}
  quad(a,b,c,d,uv){const n=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));const u=uv||[[0,0],[1,0],[1,1],[0,1]];const k=[a,b,c,d].map((q,i)=>this.v(q,n,u[i]));this.i.push(k[0],k[1],k[2],k[0],k[2],k[3]);return this}
  box(c,s,o={}){const[x,y,z]=c,[a,b,d]=[s[0]/2,s[1]/2,s[2]/2];const q=(i,j,k)=>[x+i*a,y+j*b,z+k*d];if(!o.nt)this.quad(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1));if(!o.nb)this.quad(q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1));this.quad(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1));this.quad(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1));this.quad(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1));this.quad(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1));return this}
  bar(a,b,r,sides=4){const d=V.norm(V.sub(b,a)),u=V.norm(V.cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),w=V.cross(d,u);const base=this.p.length/3;for(let k=0;k<sides;k++){const t=(k+.5)/sides*Math.PI*2,n=V.add(V.mul(u,Math.cos(t)),V.mul(w,Math.sin(t)));this.v(V.mad(a,n,r),n);this.v(V.mad(b,n,r),n)}for(let k=0;k<sides;k++){const a0=base+k*2,b0=base+((k+1)%sides)*2;this.i.push(a0,b0,b0+1,a0,b0+1,a0+1)}return this}
  lathe(c,prof,seg=16,o={}){const base=this.p.length/3;const N=prof.length;for(let j=0;j<=seg;j++){const t=j/seg*Math.PI*2,cx=Math.cos(t),sx=Math.sin(t);for(let k=0;k<N;k++){const[a,b]=[prof[Math.max(0,k-1)],prof[Math.min(N-1,k+1)]];let dr=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dr,dy)||1;const n=[dy/l*cx,-dr/l,dy/l*sx];this.v([c[0]+prof[k][0]*cx,c[1]+prof[k][1],c[2]+prof[k][0]*sx],n,[j/seg,k/(N-1)])}}for(let j=0;j<seg;j++)for(let k=0;k<N-1;k++){const a=base+j*N+k,b=a+N;this.i.push(a,a+1,b+1,a,b+1,b)}return this}
  cyl(c,r,h,seg=16,r2=r){this.lathe(c,[[r,0],[r2,h]],seg);this.lathe(c,[[r2,h],[0,h]],seg);return this}
  add(g){const b=this.p.length/3;if(this.m)for(let k=0;k<g.p.length/3;k++){const p=xf(this.m,g.p.slice(k*3,k*3+3)),n=V.norm(xfn(this.m,g.n.slice(k*4,k*4+3)));this.p.push(...p);this.n.push(...n,g.n[k*4+3])}else{for(const q of g.p)this.p.push(q);for(const q of g.n)this.n.push(q)}for(const q of g.c)this.c.push(q);for(const q of g.x)this.x.push(q);for(const q of g.uv)this.uv.push(q);for(const q of g.i)this.i.push(q+b);return this}
  build(){const n=this.p.length/3,d=new ArrayBuffer(n*32),f=new Float32Array(d),s=new Int8Array(d),u=new Uint8Array(d);for(let k=0;k<n;k++){f[k*8]=this.p[k*3];f[k*8+1]=this.p[k*3+1];f[k*8+2]=this.p[k*3+2];const o=k*32+12;for(let j=0;j<4;j++)s[o+j]=Math.round(Math.max(-1,Math.min(1,this.n[k*4+j]))*127);for(let j=0;j<3;j++)u[o+4+j]=Math.round(Math.sqrt(Math.max(0,Math.min(1,this.c[k*4+j])))*255);u[o+7]=this.c[k*4+3];u[o+8]=this.x[k*3]*255;u[o+9]=this.x[k*3+1];u[o+10]=this.x[k*3+2]*32;f[k*8+6]=this.uv[k*2];f[k*8+7]=this.uv[k*2+1]}
    // uv shares the last 8 bytes, so rough/tint/emissive live in a parallel buffer
    const e=new Uint8Array(n*4);for(let k=0;k<n;k++){e[k*4]=Math.min(255,this.x[k*3]*255);e[k*4+1]=this.x[k*3+1];e[k*4+2]=Math.min(255,this.x[k*3+2]*32)}
    this.vb=buf(d);this.eb=buf(e);this.ib=buf(n>65535?new Uint32Array(this.i):new Uint16Array(this.i),gl.ELEMENT_ARRAY_BUFFER);this.it=n>65535?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;this.ni=this.i.length;this.nv=n;return this}
  // whole numbers go to the shaders as whole numbers: read as decimals, some browsers convert the rest of the buffer for every offset used, which cost gigabytes and seconds per frame
  bind(){gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);const e=(i,n,t,nm,o,s=32)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,s,o)};e(0,3,gl.FLOAT,false,0);e(1,4,gl.BYTE,true,12);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,32,16);e(4,2,gl.FLOAT,false,24);gl.bindBuffer(gl.ARRAY_BUFFER,this.eb);gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,4,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib)}
  vao(ib,off=0){const v=gl.createVertexArray();gl.bindVertexArray(v);this.bind();if(ib){gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let i=0;i<2;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,32,off+i*16);gl.vertexAttribDivisor(5+i,1)}}gl.bindVertexArray(null);return v}
}
const mm=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const xfn=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];
export const T=(x,y,z,ry=0,s=1)=>{const c=Math.cos(ry)*s,q=Math.sin(ry)*s;return[c,0,-q,0,0,s,0,0,q,0,c,0,x,y,z,1]};
lib.instvs=`
#define SIGT 64.
layout(location=0) in vec3 a0;layout(location=1) in vec4 a1;layout(location=2) in uvec4 i2;
#define a2 vec4(i2)
layout(location=3) in uvec4 i3;
#define a3 vec4(i3)
layout(location=4) in vec2 a4;layout(location=5) in vec4 a5;layout(location=6) in vec4 a6;
vec3 instP(){vec3 p=a0*a6.xyz;if(i3.y==40u){float w=max(abs(p.x)-.05,0.),k=smoothstep(-.35,.25,sin(uT*.55+a6.w*91.)),b=sin(uT*(17.+a6.w*4.)+a6.w*50.);p.y+=w*mix(.16,b*.62+.12,k)-w*w*mix(.20,.10+.35*b,k);p.x*=1.-.16*abs(b)*k;}if(i3.y==20u){float u=a4.x,q=u*7.5-uT*5.6+a6.w*40.+a4.y*.9;p.z+=sin(q)*.17*u;p.x+=cos(q*.8+1.)*.05*u;p.y+=sin(q*.7)*.05*u;}float c=cos(a5.w),s=sin(a5.w);return a5.xyz+vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 instN(){vec3 p=a1.xyz/a6.xyz;if(i3.y==20u){float u=a4.x,q=u*7.5-uT*5.6+a6.w*40.+a4.y*.9;p.x+=(p.x>.5?0.:1.)*-cos(q)*.50*u;p.y+=(p.x>.5?1.:0.)*cos(q)*.42*u;p.z+=(p.x>.5?1.:0.)*sin(q)*.35*u;}float c=cos(a5.w),s=sin(a5.w);return normalize(vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z));}
`;
export const pInst=prog('inst',`
#include common
#include instvs
uniform vec3 uVel;out vec3 vP,vN,vO;out vec2 vU;out float vAO;flat out vec4 vC,vX;flat out float vS;uniform vec2 uLod;void main(){vP=instP();float ld=distance(a5.xyz,uCam);if(ld<uLod.x||ld>=uLod.y){gl_Position=vec4(0,0,2,-1);return;}vN=instN();vO=a0*a6.xyz;vAO=a1.w;vC=a2;vX=a3;vU=a4;vS=a6.w;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP,vN,vO;in vec2 vU;in float vAO;flat in vec4 vC,vX;flat in float vS;uniform sampler2D tSign;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing&&dot(n,uCam-vP)<0.)n=-n;vec3 c=vC.rgb/255.;c*=c;float ro=vX.x/255.;int t=int(vX.y+.5),m=int(vC.a+.5);float em=vX.z/32.;vec3 e=c*em*mix(.35,1.,uNight);float s=vS;
 if(t==1){float r=h11(s*7.7);c=r<.24?vec3(.012):r<.44?vec3(.62):r<.60?vec3(.23,.235,.24):r<.72?vec3(.08,.085,.09):r<.80?vec3(.05,.08,.16):r<.87?vec3(.20,.018,.014):r<.92?vec3(.36,.33,.27):r<.96?vec3(.05,.09,.06):vec3(.40,.41,.42);}
 else if(t==2)c*=.72+.5*h11(s*3.3+floor(vU.x*26.));
 else if(t==3){vec3 k=.5+.5*cos(6.283*(h11(s*5.1)+vec3(0,.33,.67)));k=mix(vec3(dot(k,vec3(.33))),k,.75);c=h11(s*9.)<.35?vec3(.02,.05,.04):h11(s*9.)<.5?vec3(.20,.015,.015):h11(s*9.)<.62?vec3(.03,.04,.10):k*k*.35;if(h11(s*2.2)<.28&&fract(vU.x*vS*0.+vO.x*2.2)<.5)c=vec3(.58,.56,.52);}
 else if(t==4){float f=step(.45,fract(vO.y*24.));c*=mix(.45,1.,f);}
 else if(t==5)c*=.75+.4*vn(vO.xz*3.+vO.y*3.+s);
 else if(t==6)e*=step(.25,fract(uT*.7+s));
 else if(t==7){vec3 k=.5+.5*cos(6.283*(h11(s*3.1)+vec3(0,.33,.67)));float g=h11(s*6.1);c=g<.3?vec3(.02):g<.5?vec3(.05,.06,.10):g<.62?vec3(.55):g<.75?vec3(.22,.18,.13):mix(vec3(.2),k,.6)*.45;}
 else if(t==8){float g=h11(s*8.3);c=g<.45?vec3(.015,.017,.02):g<.75?vec3(.05,.07,.13):vec3(.20,.17,.13);}
 else if(t==9){float g=h11(s*4.9);c=mix(vec3(.10,.055,.035),vec3(.52,.32,.23),g);}
 else if(t==10){float g=h11(s*2.9);c=g<.4?vec3(.012,.010,.009):g<.75?vec3(.05,.028,.016):g<.9?vec3(.24,.17,.09):vec3(.35);}
 else if(t==11){float g=h11(s*5.7);c=(g<.32?vec3(.50,.45,.37):g<.52?vec3(.075,.105,.085):g<.68?vec3(.135,.062,.048):g<.85?vec3(.38,.35,.30):vec3(.07,.068,.066))*(.8+.35*vn(vO.xy*3.));}
 else if(t==12){float g=h11(s*8.1);c=g<.55?vec3(.018):g<.72?vec3(.13,.035,.022):g<.86?vec3(.02,.055,.04):vec3(.20,.20,.19);}
 else if(t>=13&&t<=15){float ph=fract(uT/64.+fract(s));int k=ph<.46?15:ph<.52?14:13;e=k==t?c*em*(.55+uNight*.6):vec3(0);c*=k==t?.6:.05;}
 else if(t==16){/* a shallow basin stirred by its own fountain */vec2 q=vO.xz;float r=length(q),an=atan(q.y,q.x),T=uT;float sg=(fract(an/6.28319*24.)-.5)*.2618*4.25;vec2 er=q/max(r,.01),et=vec2(-er.y,er.x);float dr=r-4.25,dd=length(vec2(dr,sg));vec2 g=er*sin(r*6.-T*8.)*.055/(1.+.35*r);g+=(er*dr+et*sg)/max(dd,.05)*sin(dd*19.-T*13.)*.16*exp(-dd*1.5);g+=(vec2(vn(q*3.1+T*.9),vn(q*3.1+9.-T*.8))-.5)*.16+(vec2(vn(q*8.+T*1.7),vn(q*8.+5.-T*1.5))-.5)*.12;float ca=1.-abs(vn(q*2.3+g*5.+T*.5)-vn(q*2.9-g*4.-T*.4+7.))*3.;ca=pow(max(ca,0.),5.);c=vec3(.085,.135,.128)*(.62+.35*fbm(q*.7)+.85*ca);float fo=exp(-max(dd-.12,0.)*3.2)*.95+exp(-max(r-1.1,0.)*.95)*1.05+.20*exp(-abs(dr)*.7);fo=smoothstep(.40,.86,fo*.75+.62*fbm(q*2.6+er*-T*.7)*min(1.,fo*2.+.12));c=mix(c,vec3(.66,.68,.68),fo);ro=mix(.045,.6,fo);n=normalize(vec3(-g.x*(1.-.5*fo),1.,-g.y*(1.-.5*fo)));}
 else if(t==18||t==19){/* carved marble, washed by the rain where it stands proud, grey where it does not */vec3 q=vO;float v=fbm(vec2(q.x*.8+q.z*.6,q.y*1.3+q.x*.3)*1.1+3.);c*=.84+.24*v;c*=1.-.13*smoothstep(.02,.0,abs(vn(vec2(q.x*1.7+q.y*.8+q.z,q.y*1.9))-.5));c*=1.-.20*smoothstep(.45,.85,vn(vec2(q.x*3.1+q.z*2.7,q.y*.22)));c*=mix(vec3(.62,.60,.57),vec3(1),smoothstep(.35,.95,vAO));if(t==18){float a=texture(tSign,vU).r;c*=mix(1.,.30,a);}}
 else if(t==17){/* curved granite blocks */float an=atan(vO.z,vO.x),u=an*6.6845,fu=min(fract(u),1.-fract(u))*1.75;float id=h11(floor(u));c*=.80+.34*id;c*=.86+.26*vn(vP.xz*23.+vP.y*31.)*1.;c*=.78+.36*fbm(vP.xz*1.3+vP.y);c*=1.-.62*smoothstep(.016,.006,fu);c*=mix(.70,1.,smoothstep(.0,.16,vO.y));}
 else if(t==20){/* flags */float g=h11(s*23.7);vec2 u=vU;if(g<.66){float r=floor(u.y*13.);c=mod(r,2.)<.5?vec3(.36,.020,.030):vec3(.66,.65,.62);if(u.x<.40&&u.y>.4615){c=vec3(.018,.026,.095);vec2 k=vec2(u.x/.40*6.,(u.y-.4615)/.5385*5.);vec2 q=fract(k)-.5,q2=fract(k+.5)-.5;float a=min(length(q*vec2(.9,1.)),length(q2*vec2(.9,1.))+(min(k.x,k.y)<.5||k.x>5.5||k.y>4.5?1.:0.));c=mix(c,vec3(.68),smoothstep(.21,.15,a));}}else if(g<.80){c=u.x<.333?vec3(.02,.07,.26):u.x<.667?vec3(.66,.65,.62):vec3(.55,.17,.02);if(abs(u.x-.5)<.11&&length((u-.5)*vec2(1.6,1.))<.17)c=mix(c,vec3(.02,.07,.26),.75);}else if(g<.88){c=vec3(.02,.05,.16);if(length((u-.5)*vec2(1.6,1.))<.26)c=vec3(.42,.33,.12);}else{vec3 k=.5+.5*cos(6.283*(h11(s*3.1)+vec3(0,.33,.67)));c=mix(vec3(dot(k,vec3(.33))),k,.7)*.32;if(abs(u.y-.5)<.10&&abs(u.x-.5)<.33)c=vec3(.60);}c*=.90+.18*vn(vU*vec2(9.,5.));}
 else if(t==21){/* the pillars' screens: a new notice every few seconds */float k=floor(uT/7.+s*9.),g=h11(k*3.7+s*11.);vec2 u=vU;vec3 a=.5+.5*cos(6.283*(g+vec3(0,.33,.67))),b=.5+.5*cos(6.283*(g+.18+vec3(0,.33,.67)));vec3 q=mix(a,b,u.y)*.8;float d=g<.5?length((u-vec2(.5,.62))*vec2(1.,1.9))-.30:max(abs(u.x-.5)-.32,abs(u.y-.66)*1.9-.34);q=mix(q,vec3(.95),smoothstep(.01,-.01,d));if(u.y<.30&&u.y>.08){float r=(u.y-.08)/.055,l=floor(r);if(fract(r)<.55&&u.x>.12&&u.x<.35+.5*h11(l+k))q=vec3(.96);}c=q*.05;e=q*mix(1.5,1.1,uNight);}
 else if(t==22){float g=h11(s*17.3);c=g<.45?vec3(.62,.60,.54):g<.62?vec3(.05,.10,.09):g<.78?vec3(.09,.10,.13):g<.9?vec3(.42,.10,.05):vec3(.52,.40,.08);c*=.88+.2*vn(vO.xz*9.);}
 else if(t==23){vec2 q=vU*vec2(6.,10.),f=min(fract(q),1.-fract(q));float k=1.-smoothstep(.02,.10,length(vP-uCam)*.0012);c=mix(c,vec3(.20,.21,.23),step(min(f.x/1.,f.y),.028)*k);c*=.8+.5*h12(floor(q));}
 else if(t==24||t==25){/* brick, stucco or paint, streaked by the rain running off the cap */float g=t==25?.1:h11(s*41.3);vec3 q=vO;vec2 u=abs(n.x)>abs(n.z)?q.zy:q.xy;c=g<.36?mix(vec3(.150,.092,.072),vec3(.215,.140,.108),h11(s*9.7)):g<.58?mix(vec3(.40,.335,.255),vec3(.47,.41,.33),h11(s*9.7)):g<.80?vec3(.335,.325,.305):g<.92?vec3(.52,.51,.485):vec3(.215,.225,.225);float k=1.-smoothstep(.03,.10,length(vP-uCam)*.0009);if(g<.58&&abs(n.y)<.5){vec2 b=u/vec2(.215,.075);b.x+=.5*mod(floor(b.y),2.);vec2 f=min(fract(b),1.-fract(b))*vec2(.215,.075);c*=1.+(h12(floor(b))-.5)*.34*k;c=mix(c,vec3(.30,.285,.26),.55*k*smoothstep(.008,.003,min(f.x,f.y)));}else if(abs(n.y)<.5)c*=1.-.16*k*smoothstep(.012,.004,abs(fract(u.x/1.4)-.5)*1.4);c*=.80+.34*fbm(u*vec2(1.1,.45)+s*13.);c*=1.-.34*smoothstep(.48,.80,vn(vec2(u.x*3.3+s*9.,u.y*.24)));c*=mix(.72,1.,smoothstep(0.,.7,q.y));}
 else if(t==26||t==29){vec3 a=abs(n);vec2 u=a.y>.7?vO.xz:a.x>a.z?vO.zy:vO.xy;u/=vec2(1.55,.76);u.x+=.5*mod(floor(u.y),2.);vec2 f=min(fract(u),1.-fract(u))*vec2(1.55,.76);float pk=1.-smoothstep(.04,.2,length(vP-uCam)*.0009);c*=.78+.40*h12(floor(u))*pk+.2*(1.-pk);c*=1.-.45*smoothstep(.022,.008,min(f.x,f.y))*pk;c*=.80+.34*fbm(vO.xy*.22+vO.z*.2);if(t==26)c*=1.-.35*smoothstep(.45,.75,vn(vec2(u.x*1.1,vO.y*.045)));}
 else if(t==27){vec2 q=vU;c*=.8+.4*fbm(q*.4);float l=abs(abs(fract(q.x/3.3)-.5)-.5)*3.3;if(l<.07&&fract(q.y/9.)<.38)c=vec3(.6);ro=.9;}
 else if(t==28){c*=.72+.5*fbm(vO.xy*.5+vO.z*.37);}
 else if(t==30){float px=length(vP-uCam)*.0009,fy=vP.y/4.06,gx=vU.x/1.52;vec2 id=vec2(floor(gx),floor(fy));float mu=smoothstep(.06,.02,min(fract(gx),1.-fract(gx))*1.52-px*.5)*(1.-smoothstep(.25,.9,px)),sp=smoothstep(.17,.11,abs(fract(fy)-.5))*(1.-smoothstep(1.2,4.,px));c=vec3(.030,.045,.055)*(.75+.6*h12(id));e=vec3(1.,.78,.5)*step(.86-.35*uNight,h12(id+3.7))*mix(.0,.55,uNight);c=mix(c,vec3(.26,.28,.29),mu*.55);c=mix(c,c*2.1+.012,sp*.6);n=normalize(n+(vec3(h12(id+.3),h12(id+7.),h12(id+3.))-.5)*.007);ro=mix(.02,.3,mu);}
 // steel in ribbed sheets: each seam bends the light, rain has left streaks
 else if(t==31){float w=length(fwidth(vU))*.7;vec2 gx=dFdx(vU),gy=dFdy(vU);vec3 tg=dFdx(vP)*gy.y-dFdy(vP)*gx.y;tg/=max(length(tg),1e-6);if(gx.x*gy.y-gy.x*gx.y<0.)tg=-tg;float f=fract(vU.x),k=1.-smoothstep(.12,.5,w);float e=min(f,1.-f);c*=(.90+.16*h12(vec2(floor(vU.x),floor(vU.y*.6)))*k+.08*(1.-k))*(1.-.40*smoothstep(.09,.03,e)*k);n=normalize(n+tg*(f<.5?1.:-1.)*smoothstep(.16,.04,e)*.30*k);c*=.78+.30*vn(vec2(vU.x*3.1,vP.y*.21))*vn(vP.xz*.9)+.10*vn(vP.xy*2.3);ro+=.05*vn(vP.xz*1.7+vP.y);}
 // copper after a century of sea air: pale where rain strikes, nearly black in the folds, streaked downwards, laid in hammered sheets
 else if(t==34){float a=vAO,k=1.-smoothstep(.04,.25,length(vP-uCam)*.0009);vec2 q=vec2(vO.x*1.25+vO.z*.9,vO.y);float st=vn(vec2(q.x*2.6,q.y*.13)),s2=vn(vec2(q.x*7.,q.y*.35+4.));c=mix(vec3(.030,.048,.040),c,smoothstep(.18,.74,a));c=mix(c,vec3(.36,.525,.445),smoothstep(.80,1.,a)*.55);c*=.70+.36*st+.20*s2;c=mix(c,vec3(.055,.060,.045),smoothstep(.62,.88,vn(vec2(q.x*1.7+9.,q.y*.22)))*.55);c=mix(c,vec3(.30,.46,.40),.35*smoothstep(.45,.9,n.y));vec2 pl=vec2(atan(vO.x,vO.z)*3.4,vO.y/2.1);pl.x+=.5*mod(floor(pl.y),2.);vec2 e=min(fract(pl),1.-fract(pl))*vec2(1.5,2.1);c*=1.-.10*smoothstep(.030,.01,min(e.x,e.y))*k;c*=.95+.10*h12(floor(pl));ro=.55+.25*s2;}
 // mown lawn on the fort
 else if(t==35){float k=1.-smoothstep(.05,.3,length(vP-uCam)*.0009);c*=.75+.5*vn(vP.xz*.35)+.3*(vn(vP.xz*7.)-.5)*k;c=mix(c,vec3(.17,.15,.07),.4*smoothstep(.55,.8,vn(vP.xz*.16+3.)));}
 /* ships' windows: rows of panes in painted steel, with a little rust below them */
 else if(t==36||t==38){vec2 u=vU;float px=length(vP-uCam)*.0009,gx=t==36?1.55:1.22,lo=t==36?1.05:.92,hi=t==36?2.40:2.12,hw=t==36?.57:.545;vec2 f=vec2(abs(fract(u.x/gx)-.5)*gx,abs(u.y-(lo+hi)*.5)),e2=vec2(px)+.012;float w=(1.-smoothstep(-e2.x,e2.x,f.x-hw))*(1.-smoothstep(-e2.y,e2.y,f.y-(hi-lo)*.5));c*=.93+.12*vn(u*vec2(.7,2.));c*=1.-.16*smoothstep(.6,.9,vn(vec2(u.x*2.7,u.y*.3)))*step(u.y,lo);c=mix(c,vec3(.010,.014,.016),w);float on=step(.30,h12(floor(vec2(u.x/gx/2.,n.x*3.+s*9.))));e=vec3(1.,.80,.52)*w*on*mix(.03,.95,uNight);if(w>.5){m=1;ro=.07;n=normalize(n+(vec3(h11(floor(u.x/gx)),h11(floor(u.x/gx)+7.),0.)-.5)*.02);}}
 // steel boxes from everywhere
 else if(t==37){vec2 q=vU,i=floor(q),f=fract(q);float h=h12(i+.5),px=length(vP-uCam)*.0009,wd=abs(n.x)>.5?12.2:2.44;vec3 k=h<.22?vec3(.27,.050,.026):h<.40?vec3(.022,.085,.25):h<.52?vec3(.035,.15,.095):h<.64?vec3(.46,.14,.02):h<.76?vec3(.30,.31,.32):h<.86?vec3(.56,.55,.52):h<.93?vec3(.13,.022,.03):vec3(.02,.17,.20);c=k*(.80+.28*h12(i+7.));vec2 e2=min(f,1.-f)*vec2(wd,2.6);c*=1.-.62*(1.-smoothstep(.04,.10+px,min(e2.x,e2.y)));c*=1.-.20*(1.-smoothstep(.03,.12,px))*step(.5,fract(q.x*wd/.30));if(wd>9.&&h12(i+3.)<.5&&abs(f.y-.56)<.17&&abs(f.x-.5)<.10+.16*h12(i+5.))c=mix(c,vec3(.58),.75);c*=.86+.2*vn(vec2(q.x*wd*.8,vP.y*.5));}
 // sailcloth lets some of the sun through; its panels are sewn edge to edge
 else if(t==39){float px=length(vP-uCam)*.0009;c*=1.-.14*(1.-smoothstep(.01,.03+px,abs(fract(vU.y*11.)-.5)*1.3))*(1.-smoothstep(.02,.1,px));e+=c*uSunE*max(0.,-dot(n,uSun))*.10;}
 // windows that only shine at night
 else if(t==32){e=vec3(1.,.93,.80)*em*uNight*(.5+.5*h12(floor(vP.xz*.5)+floor(vP.y*.4)));}
 // glazed brick seen from the air: courses, soldier bands, soot
 else if(t==33){float px=length(vP-uCam)*.0006;vec2 q=vU/vec2(.42,.15);q.x+=.5*mod(floor(q.y),2.);float k=1.-smoothstep(.03,.12,px);vec2 f=min(fract(q),1.-fract(q))*vec2(.42,.15);c*=1.+(h12(floor(q))-.5)*.30*k;c*=1.-.35*smoothstep(.014,.006,min(f.x,f.y))*k;c*=.80+.30*vn(vec2(vP.x+vP.z,vP.y*.35)*.9);}
 gb(c,float(m),n,ro,e,vAO,1.,vP);}`);
export const pInstS=prog('insts',`
#include common
#include instvs
uniform vec2 uLod;uniform vec3 uEye;void main(){float ld=distance(a5.xyz,uEye);if(ld<uLod.x||ld>=uLod.y){gl_Position=vec4(0,0,2,-1);return;}gl_Position=uVP*vec4(instP()-uCam,1.);}`,'void main(){}');
// chunked instance store
export class Inst{constructor(geo,o){this.g=geo;Object.assign(this,{far:600,sfar:220,casc:2,prog:pInst,sprog:pInstS},o)}}
export const instBuf=a=>buf(a instanceof Float32Array?a:new Float32Array(a));
