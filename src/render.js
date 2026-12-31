// Deferred renderer: G-buffer -> traced sky light and bounce -> traced reflections -> light shafts -> film finish.
import{gl,prog,use,set,tex,fbo,to,tri,mip,FSQ,lib,V,Q,M,globals,canvas,clip,freeTex,PHONE,SMALL,SPLIT}from'./gl.js';import{sky}from'./sky.js';import{CH}from'./city.js';import{WALL_VS,WALL_FS}from'./facade.glsl.js';
import{quality as QL}from'./quality.js';export const NC=4,NEAR=.12;const shSize=()=>R.film?2048:SMALL?1024:QL.q.sh;
export const R={parts:[],fwd:[],over:[],scale:1,casc:[3.4,26,120,520],heroP:null,film:false};
const DEPTH_FS=`void main(){}`;
// ---- city passes
const pWalls=SPLIT?[4,1,2,3,5,6,7,0].map(k=>prog('wall'+k,WALL_VS,WALL_FS,'#define ONLY '+k+'\n')):[prog('wall',WALL_VS,WALL_FS)];
// the wall above the roof line: brick outside, a coping that sticks out, tar and flashing inside
const PARA=`
#include common
#include palette
#include wallvs
out vec3 vP;out float vu;out float vk;flat out vec4 fT;flat out vec4 fA;flat out vec4 fB;
void main(){vec2 p0=a0.zw,p1=a0.xy,d=p1-p0;float L=length(d);d/=max(L,1e-4);vec2 n=vec2(-d.y,d.x);float s=float(gl_VertexID&1);int t=gl_VertexID>>1;bool sl=mod(floor(a2.y/8.),2.)>.5||abs(a1.y-a1.z)>1.||a2.x==7.||a2.x>10.5;float top=min(a1.y,a1.z)*.1,h=parH(a1.w/65535.*97.),o,y;
 #ifdef FAR
 o=t<2?OFF:-.26;y=t==0?top-.02:t==3?top-.05:top+h;vk=t==0?0.:t==1?1.:t==2?6.:7.;
 #else
 o=t<2?OFF:t<4?OFF+.055:t<6?-.31:-.26;y=t==0?top-.02:t==1||t==2||t==5||t==6?top+h-.11:t==7?top-.05:top+h;vk=float(t);
 #endif
 vec2 q=mix(p0,p1,s)+n*o+d*(o>0.?(s*2.-1.)*o:0.);vP=vec3(q.x,y,q.y);if(sl||L<1.2)vP=vec3(0,-9999,0);vu=s*L;fT=vec4(d,n);fA=vec4(L,top,top+h,a1.w);fB=a2;gl_Position=uVP*vec4(vP-uCam,1.);}
`;
const PARA_FS=`
#include gbuf
#include palette
#include style
#include wallmat
in vec3 vP;in float vu;in float vk;flat in vec4 fT;flat in vec4 fA;flat in vec4 fB;uniform float uPix;
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,uCam-vP)<0.)n=-n;st=int(fB.x+.5);int f=int(fB.y+.5);ty=f&3;shop=(f&4)!=0;seed=fA.w/65535.*97.;fh=fB.z*.05;L=fA.x;Y0=0.;Y1=fA.y;describe();float dist=length(vP-uCam),px=dist*uPix/max(.12,abs(dot(n,normalize(vP-uCam)))),k=vk,up=vP.y-fA.y;vec3 c;vec2 dn=vec2(0);float ro=.85,ao=1.;vec2 p=vec2(vu,vP.y);vec3 T=vec3(fT.x,0,fT.y);
 bool cap=k>1.02&&k<5.98;
 if(cap){float r=h11(seed*2.3);vec3 q=ty==2?(r<.45?vec3(.24,.095,.062):r<.8?vec3(.34,.325,.29):vec3(.05)):r<.5?mix(vec3(.42,.40,.35),vec3(.52,.49,.43),r3):r<.75?vec3(.20,.20,.20):r<.9?vec3(.10,.17,.145):vec3(.24,.095,.062);float w=.62+.5*r3,e=min(fract(vu/w),1.-fract(vu/w))*w;c=q*(.80+.28*h12(vec2(floor(vu/w),seed)))*(1.-.55*smoothstep(.012,.004,e)*(1.-smoothstep(.01,.06,px)));c*=.72+.42*vn(vec2(vu*2.7,vP.x+vP.z)*1.3);c*=1.-.45*smoothstep(.6,.8,vn(vec2(vu*.9+seed,3.)));ro=.8;}
 else if(k<=1.02){mat(p,iron?4:mt,ty==0&&st<3?mix(cW,cT,.0):cW,px,c,dn,ro);float w=vn(vec2(vu*5.,seed))*vn(vec2(vu*1.1,seed+3.));c*=1.-.55*w*smoothstep(-.1,.75,up/max(.3,fA.z-fA.y));c*=.86+.2*vn(p*vec2(.4,.9)+seed);ro=.9;}
 else{int rk=roofKind(st,seed);mat(p,0,ty==2||r2<.5?cW:vec3(.20,.10,.075),px,c,dn,ro);c*=.62+.3*vn(p*vec2(.7,2.)+seed);if(r1<.34)c=mix(c,rk==1?vec3(.55):vec3(.33,.335,.34),.85*smoothstep(.25,.5,vn(p*vec2(1.1,3.)+seed)));float fl=.30+.10*vn(vec2(vu*1.7,seed))+(r4<.4?.3:0.);vec3 fc=rk==0?vec3(.36):rk==1?vec3(.55):vec3(.042);float a=smoothstep(.02,-.02,up-fl);c=mix(c,fc*(.75+.4*vn(p*vec2(5.,2.))),a);c*=1.-.5*(1.-a)*smoothstep(.10,.0,up-fl);ro=mix(ro,.6,a);ao=mix(.55,1.,smoothstep(-.05,.5,up));}
 n=normalize(n+T*dn.x*(k<=1.02?1.:-1.)+vec3(0,dn.y,0));gb(c,M_DIFF,n,ro,vec3(0),ao,1.,vP);}`;
const pPara=prog('para',PARA,PARA_FS),pParaF=prog('paraf',PARA,PARA_FS,'#define FAR\n');
const pRoof=prog('roof',`
#include common
layout(location=0) in vec3 a0;layout(location=1) in uvec4 i1;
#define a1 float(i1.x+i1.y*256u)
#define a2 float(i1.z)
out vec3 vP;flat out vec2 fS;void main(){vP=vec3(a0.x,a0.z,a0.y);fS=vec2(a1/65535.*97.,a2);gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
#include palette
in vec3 vP;flat in vec2 fS;uniform float uPix;
float lin(float d,float w,float px){return smoothstep(w+px*.6,w-px*.6,abs(d))*min(1.,2.*w/max(px,1e-4));}
void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;float s=fS.x;int st=int(fS.y+.5);float ro=.93;vec2 p=vP.xz;float dist=length(vP-uCam),px=dist*uPix/max(.1,abs(vP.y-uCam.y)/dist);
 if(n.y<.97){float r=h11(s);vec3 t=normalize(cross(n,vec3(0,1,0)));float u=dot(vP,t);if(st==7){float fy=vP.y/4.1,gx=u/1.52;vec2 id=vec2(floor(gx),floor(fy));float mu=smoothstep(.055,.02,min(fract(gx),1.-fract(gx))*1.52-px*.5)*(1.-smoothstep(.3,1.2,px)),sp=smoothstep(.16,.10,abs(fract(fy)-.5))*(1.-smoothstep(1.,4.,px));vec3 c=vec3(.035,.05,.06)*(.8+.5*h12(id+s));c=mix(c,vec3(.30,.32,.33),mu*.6);c=mix(c,c*1.7,sp*.5);n=normalize(n+vec3(h12(id)-.5,h12(id+7.)-.5,h12(id+3.)-.5)*.006);gb(c,10.,n,mix(.02,.3,mu),vec3(0),1.,1.,vP);return;}
  float sy=length(vP-t*u);vec2 q=vec2(u,sy);vec3 c;if(r<.45){float row=floor(q.y/.24);q.x+=.15*mod(row,2.);vec2 i=vec2(floor(q.x/.30),row);c=mix(vec3(.085,.088,.10),vec3(.15,.14,.15),h12(i))*(1.-.45*lin(fract(q.y/.24)*.24,.012,px)-.3*lin((fract(q.x/.30)-.5)*.30,.006,px));ro=.6;}
  else{c=r<.75?mix(vec3(.15,.30,.245),vec3(.22,.37,.31),vn(q*vec2(1.,.3)+s)):vec3(.20,.20,.205);c=mix(c,vec3(.11,.09,.06),.35*smoothstep(.5,.8,vn(q*vec2(4.,.35))));c*=1.-.35*lin((fract(u/.55)-.5)*.55,.02,px);ro=.5;}gb(c*(.8+.35*vn(q*.6)),M_DIFF,n,ro,vec3(0),1.,1.,vP);return;}
 int k=roofKind(st,s);vec3 c=roofTone(k,s);float near=1.-smoothstep(.02,.10,px),mid=1.-smoothstep(.15,.7,px);vec2 o=p+s*13.7,a=h11(s*2.2)<.5?p:p.yx;float big=fbm(o*.14),md=fbm(o*.75+7.),wet=0.;vec2 tl=vec2(0);
 if(k<=2){float w=k==1?1.85:.96,xi=floor(a.x/w),fx=fract(a.x/w)*w,ln=8.+4.*h12(vec2(xi,s)),yy=a.y/ln+h12(vec2(xi,s+3.)),v=h12(vec2(xi,floor(yy))+s),e=min(fx,w-fx),ey=min(fract(yy),1.-fract(yy))*ln;c*=1.+(v-.5)*.22*mid;float lap=max(lin(e,.017,px),lin(ey,.017,px));c*=1.-(k==2?-.55:.42)*lap*mid;tl.x+=(fx<.05?.25:0.)*near;
  if(k==0){c*=.82+.34*vn(vec2(a.x*6.5,a.y*.8)+s)*mid+.17*(1.-mid);float wr=smoothstep(.50,.66,fbm(o*.37+3.)+.10*(v-.5));c=mix(c,vec3(.078,.074,.070),wr*.72);ro=mix(.52,.86,wr);}
  if(k==1){c*=1.-.40*smoothstep(.42,.72,fbm(o*.30+11.));c=mix(c,vec3(.20,.18,.15),.45*smoothstep(.55,.8,md));ro=.7;}
  if(k==2){c=mix(c,vec3(.15,.143,.13),.55*smoothstep(.42,.75,big));c*=1.+(h12(floor(p*55.))-.5)*.5*near;ro=.88;}}
 else if(k==3){float g=h12(floor(p*26.)),g2=h12(floor(p*13.)+3.);c*=1.+((g-.5)*.8+(g2-.5)*.3)*near;c*=.82+.34*md;float bare=smoothstep(.60,.68,fbm(o*.42+5.));c=mix(c,vec3(.05,.049,.047),bare*.8);tl=(vec2(g,g2)-.5)*.6*near;}
 else if(k==4||k==5){float w=k==4?.61:.23;vec2 q=p/w,i=floor(q),f=min(fract(q),1.-fract(q))*w;float v=h12(i+s),jn=max(lin(f.x,k==4?.008:.010,px),lin(f.y,k==4?.008:.010,px));c*=1.+(v-.5)*.34*(1.-smoothstep(w*.3,w*1.2,px));if(v>.965)c*=.6;c=mix(c,k==4?c*.28:vec3(.22,.20,.18),jn*.8);c=mix(c,vec3(.42,.40,.37),k==5?.30*smoothstep(.55,.8,md):0.);tl=(h22(i)-.5)*.02;ro=.78;}
 else{float g=vn(p*7.),g2=fbm(o*.5);c=mix(vec3(.055,.085,.024),vec3(.15,.15,.05),g2);c=mix(c,vec3(.20,.075,.045),smoothstep(.55,.75,fbm(o*.33+9.))*.7);c*=.55+.8*g*near+.35*(1.-near);tl=(vec2(g,vn(p*7.+4.))-.5)*.8*near;vec2 b=abs(fract(p/14.)-.5)*14.;if(max(b.x,b.y)>6.45){c=vec3(.33,.32,.30)*(.8+.3*h12(floor(p/.6)));tl*=0.;}}
 // repairs: new felt over old, edges sealed with tar
 for(int l=0;l<2;l++){float cs=l==0?6.3:3.1;vec2 g=a/cs+s*(l==0?.37:.71),i=floor(g),f=(fract(g)-.5)*cs;float r=h12(i+s*7.);if(k<4&&r<(l==0?.17:.12)){vec2 h=h22(i+s),hs=vec2(.12+.26*h.x,.10+.30*h.y)*cs,q=abs(f-(h.yx-.5)*cs*.25)-hs;float e=max(q.x,q.y)+(vn(a*5.)-.5)*.05;float in_=smoothstep(px*.6,-px*.6,e);vec3 pc=r<.05?vec3(.045):r<.075?mix(c,vec3(.34,.34,.345),.6):r<.12?vec3(.10,.098,.095):c*.74;c=mix(c,pc*(.8+.35*vn(a*3.)),in_*.62);c=mix(c,vec3(.018),lin(e,.045,px)*.8);}}
 if(k<4&&h11(s*3.7)<.35){float gx=(fract(a.x/15.+s)-.5)*15.;if(abs(gx)<.46){float f=min(fract(a.y/1.02),1.-fract(a.y/1.02))*1.02;c=mix(c,k==2?vec3(.22,.215,.20):vec3(.13,.13,.128),.85*smoothstep(.03,.05,f)*smoothstep(.46,.44,abs(gx)));}}
 // tar run along cracks, rain that never drains, soot
 float cr=abs(vn(o*.42+vn(o*1.7)*.5)-.5);if(k<3&&h11(s*9.1)<.34)c=mix(c,c*.35+.006,lin(cr*2.4,.022+.018*vn(o*3.),px)*.62*mid*smoothstep(.35,.62,fbm(o*.21+5.)));
 float pu=fbm(o*.10+s*3.)+.05*(vn(o*1.3)-.5);if(k!=6&&h11(s*4.9)<.62){float in_=smoothstep(.590,.600,pu);c=mix(c,c*1.18+.03,smoothstep(.560,.588,pu)*(1.-in_)*.8);c*=1.-.42*in_;wet=in_*smoothstep(.60,.635,pu)*step(.35,h11(s*6.1));ro=mix(ro,.55,in_);ro=mix(ro,.04,wet);tl*=1.-wet;}
 c*=.80+.30*big+.14*md;c*=1.-.25*smoothstep(.55,.85,vn(o*vec2(.9,.25)));
 n=normalize(vec3(tl.x+(vn(p*31.)-.5)*.12*near*(1.-wet),1.,tl.y+(vn(p*31.+5.)-.5)*.12*near*(1.-wet)));gb(c,M_DIFF,n,ro,vec3(0),1.,1.,vP);}`);
const pGround=prog('ground',`
#include common
layout(location=0) in vec4 a0;out vec3 vP;flat out float fC;void main(){vP=a0.xyz;fC=a0.w;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
#include lawn
#include wet
in vec3 vP;flat in float fC;uniform float uPix;
float jn(float d,float w,float px){return smoothstep(w+px*.6,w-px*.6,d)*min(1.,2.*w/max(px,1e-4));}
// fallen leaves: turned at random, two sizes, pointed at the tip
vec4 leaves(vec2 p,float dens,float px){vec3 C=vec3(.30,.165,.04);float A=0.;float far=smoothstep(.03,.13,px);if(far<1.)for(int l=0;l<3;l++){float s=l==0?6.2:l==1?8.7:11.;vec2 g=(p+float(l)*3.7)*s,i=floor(g),f=fract(g)-.5;float r=h12(i+float(l)*17.);if(r<dens){vec2 h=h22(i+5.)-.5;f-=h*.42;float a=r*171.+h.x*9.,c=cos(a),t=sin(a);f=mat2(c,-t,t,c)*f;float d=max(length(f*vec2(1.,1.65))-.30,abs(f.y)-.21+.42*max(0.,f.x-.02));float k=smoothstep(.05,-.03,d);float q=h12(i+9.);vec3 lc=q<.45?vec3(.35,.20,.035):q<.68?vec3(.27,.085,.020):q<.88?vec3(.19,.115,.05):vec3(.37,.29,.07);lc*=.75+.5*h.y+.3*smoothstep(.03,.0,abs(f.y));C=mix(C,lc,k);A=max(A,k);}}A=mix(A,min(1.,dens*.75),far);C=mix(C,vec3(.29,.16,.04),far);return vec4(C,A);}
// blocks with six sides, as laid along New York's park edges
vec3 hexa(vec2 p){vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);return vec3(.5-max(q.x,dot(q,h)),p-g);}
void main(){vec2 p=vP.xz;float d=length(vP-uCam),px=d*uPix/max(.06,abs(vP.y-uCam.y)/d);vec3 c,n=vec3(0,1,0);float ro=.9,ao=1.;int k=int(fC+.5);if(k==4&&abs(p.x-582.)<17.&&abs(p.y-3078.)<30.)k=5;if(k==3&&p.x>440.&&p.x<745.&&p.y>3046.&&p.y<3208.)k=5;/* paving under and around the Washington Square arch */float nf=1.-smoothstep(.008,.05,px),mf=1.-smoothstep(.05,.30,px);
 if(k==2){// asphalt: stones, tar, seams, oil
  float a=fbm(p*.043),b=fbm(p*.85),e=fbm(p*.19+40.);c=mix(vec3(.056,.056,.058),vec3(.118,.115,.110),smoothstep(.28,.72,a));c*=.78+.44*b;c*=.90+.22*e;
  float g=h12(floor(p*85.)),g2=h12(floor(p*41.)+7.);c*=1.+((g-.5)*.62+(g2-.5)*.35)*nf;c+=vec3(.10,.098,.09)*step(.955,g)*nf*(.4+a);
  /* cracks that run from joint to joint, poured shut with tar */vec2 cp=(p+vec2(fbm(p*.45),fbm(p*.45+31.))*2.6+vec2(vn(p*2.6),vn(p*2.6+9.))*.22)/vec2(5.2,7.4),ci=floor(cp),cf=fract(cp);float m1=9.,m2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y)+h22(ci+vec2(x,y))-cf;float q=dot(o,o);if(q<m1){m2=m1;m1=q;}else m2=min(m2,q);}float cr=(sqrt(m2)-sqrt(m1))*2.9,seal=smoothstep(.47,.60,fbm(p*.07+60.)),tl_=jn(cr,.030+.018*vn(p*3.3),px)*seal;c=mix(c,vec3(.022),tl_*.86);ro=mix(ro,.70,tl_);
  float c2=abs(vn(p*.95+vec2(vn(p*3.1+3.),vn(p*3.1+5.))*.55)-.5),web=smoothstep(.56,.70,fbm(p*.12+13.));c*=1.-.55*jn(c2*1.1,.010,px)*max(web,.25)*mf;
  vec2 o=p/2.3,oi=floor(o),of=(fract(o)-.5)*2.3-(h22(oi)-.5)*1.3;float od=length(of*vec2(1.,.8+.4*h12(oi+2.)))+(vn(p*5.)-.5)*.25;if(h12(oi+4.)<.30)c*=1.-.42*smoothstep(.10+.30*h12(oi+8.),.02,od);
  float da=smoothstep(.60,.80,fbm(p*vec2(.5,.5)+30.));c*=1.-.22*da;ro=mix(ro-.03,.62,da*.5);vec2 tl=vec2(vn(p*47.)-.5,vn(p*47.+7.)-.5)*.42*nf+vec2(vn(p*7.)-.5,vn(p*7.+3.)-.5)*.07*mf;n=normalize(vec3(tl.x,1.,tl.y));
  vec4 lv=leaves(p,leafDens(p,2)*smoothstep(12.,46.,d),px);c=mix(c,lv.rgb*.8,lv.a);}
 else if(k==3){// concrete flags five feet square, each poured on another day
  vec2 q=p/1.52,i=floor(q),f=min(fract(q),1.-fract(q))*1.52;float v=h12(i),v2=h12(i+31.);c=mix(vec3(.225,.215,.195),vec3(.345,.335,.31),v);if(v2>.90)c=mix(c,vec3(.42,.415,.39),.7);if(v2<.05)c=mix(c,vec3(.15,.148,.145),.8);c*=.78+.30*fbm(p*.55)+.20*fbm(p*3.7);float g=h12(floor(p*110.));c*=1.+(g-.5)*.22*nf;
  c*=1.-.26*smoothstep(.52,.74,fbm(p*vec2(1.5,1.2)+11.));c*=1.-.16*smoothstep(.45,.75,fbm(p*.16+4.));float e=min(f.x,f.y);c=mix(c,c*.32,jn(e,.0085,px));c*=1.-.14*smoothstep(.10,.0,e)*mf;
  float cr=abs(vn((p+v*40.)*.62+vec2(vn(p*2.3),vn(p*2.3+4.))*.7)-.5);if(v2>.52&&v2<.75)c*=1.-.60*jn(cr*1.7,.007,px)*mf;
  for(int l=0;l<2;l++){float sc=l==0?3.1:5.3;vec2 gs=floor(p*sc),gf=fract(p*sc)-.5-(h22(gs)-.5)*.7;float r=h12(gs+float(l)*9.);if(r<.12)c*=1.-.42*smoothstep(.115,.075,length(gf*vec2(1.,.8+.5*r*4.)))*nf;}
  ro=.86;n=normalize(vec3((vn(p*43.)-.5)*.15*nf+(vn(p*2.1+v*9.)-.5)*.02,1.,(vn(p*43.+5.)-.5)*.15*nf+(vn(p*2.1+v*5.)-.5)*.02));vec4 lv=leaves(p,leafDens(p,3)*smoothstep(12.,46.,d),px);c=mix(c,lv.rgb,lv.a);}
 else if(k==5){// park paths and squares: six-sided blocks, granite rings round the fountain
  vec3 h=hexa(p/.205);float v=h12(floor(h.yz*8.+.5)),z=length(p-vec2(592.,3128.)),an=atan(p.y-3128.,p.x-592.);bool sq=z<34.;c=mix(vec3(.17,.165,.158),vec3(.255,.245,.23),v);float e=h.x*.205;float bk=1.-smoothstep(.05,.16,px);c=mix(vec3(.212,.205,.194),c,bk);c=mix(c,c*.45,jn(e,.006,px)*bk);
  if(sq){float sg=an/6.28319*16.,lx=abs(fract(sg)-.5)*z*6.28319/16.;bool band=abs(z-13.4)<.9||abs(z-21.)<.46||abs(z-30.)<.46||(lx<.40&&z>14.&&z<30.);if(band){vec2 q=lx<.40&&z>14.3&&z<30.&&abs(z-21.)>.46?vec2(z/1.2,lx):vec2(an*z/1.1,z);float vv=h12(floor(vec2(q.x,0.)+z*.0));c=mix(vec3(.40,.39,.37),vec3(.50,.485,.455),vv);c*=.86+.26*vn(p*24.)*nf+.13*(1.-nf);c*=1.-.6*jn(min(fract(q.x),1.-fract(q.x))*1.1,.006,px);}else if(z<13.){c=mix(vec3(.33,.32,.30),vec3(.42,.41,.385),h12(floor(vec2(an*20.,z*1.1))));}}
  c*=.76+.30*fbm(p*.6)+.22*fbm(p*3.9);c*=1.-.28*smoothstep(.52,.75,fbm(p*vec2(1.1,1.4)+11.));vec2 gs=floor(p*3.7),gf=fract(p*3.7)-.5-(h22(gs)-.5)*.7;if(h12(gs+1.)<.12)c*=1.-.40*smoothstep(.11,.07,length(gf))*nf;ro=.82;n=normalize(vec3((vn(p*36.)-.5)*.16*nf,1.,(vn(p*36.+5.)-.5)*.16*nf));vec4 lv=leaves(p,leafDens(p,5)*smoothstep(12.,46.,d),px);c=mix(c,lv.rgb,lv.a);}
 else if(k==4){// soil and thatch under the blades; from afar the blades' own colour
  float b=lawnBare(p),g=vn(p*23.),g2=vn(p*51.+4.),g3=vn(p*3.3);float fr=smoothstep(28.,85.,d),up=abs(vP.y-uCam.y)/d;c=lawnTone(p);c*=.62+.42*g*nf+.38*g2*nf+.40*(1.-nf)+.25*(g3-.5)*mf;c*=mix(.52+.20*(g3-.5),1.10+.22*(1.-up),fr);c=mix(c,mix(vec3(.13,.10,.066),vec3(.19,.155,.105),g3)*(.8+.3*g),b*.80);
  vec4 lv=leaves(p,leafDens(p,4),px);c=mix(c,lv.rgb*(.75+.35*g3)*mix(.72,1.,fr),lv.a*.94*smoothstep(9.,46.,d));n=normalize(vec3((g-.5)*.85*nf+(g3-.5)*.18,1.,(g2-.5)*.85*nf+(vn(p*3.3+8.)-.5)*.18));ro=.92;ao=mix(1.,.72+.4*g,nf*.6)*mix(.62,1.,fr);}
 else if(k==6){c=vec3(.022,.034,.030);ro=.03;float t=uT;vec2 w=vec2(0);for(int i=0;i<4;i++){float s=.5*exp2(float(i));w+=(vec2(vn(p*s+t*.5*float(i+1)),vn(p*s+9.-t*.4*float(i+1)))-.5)*.035;}n=normalize(vec3(w.x,1.,w.y));gb(c,M_WATER,n,ro,vec3(0),1.,1.,vP);return;}
 else{c=mix(vec3(.20,.195,.185),vec3(.31,.30,.28),fbm(p*.09))*(.8+.3*fbm(p*1.1));float yw=fbm(p*.017+3.)+.18*(fbm(p*.13)-.5);float lawn=smoothstep(.50,.53,yw)*(1.-smoothstep(.0,.02,.018-abs(fbm(p*.011+9.)-.5)));vec3 gr=mix(vec3(.060,.082,.030),vec3(.112,.120,.050),fbm(p*.21))*(.72+.5*vn(p*7.)*nf+.25*(1.-nf));gr=mix(gr,vec3(.150,.128,.072),smoothstep(.50,.72,fbm(p*.07+21.))*.65);gr*=.82+.36*fbm(p*.9+3.);c=mix(c,gr,lawn);float fa=smoothstep(.4,1.6,px);if(fa>0.){vec2 g=p/vec2(26.,19.),cc=floor(g),cf=fract(g);float r=h12(cc);vec3 k=r<.36?vec3(.075,.10,.042):r<.62?vec3(.26,.245,.225):r<.78?vec3(.20,.12,.09):r<.9?vec3(.36,.35,.33):vec3(.10,.10,.105);k=mix(vec3(.14,.14,.135),k,step(.12,cf.x)*step(.14,cf.y));k=mix(k,vec3(.085,.105,.05),smoothstep(.52,.66,fbm(p*.0021+5.)));c=mix(c,mix(k,vec3(.185,.185,.155),smoothstep(6.,30.,px)*.7),fa);}
  /* the harbour's park islands: meadows crossed by pale paths */if(p.x>830.&&p.x<1760.&&p.y>7480.&&p.y<8840.||p.x>-1010.&&p.x<-680.&&p.y>7800.&&p.y<8060.){float pa=min(abs(fbm(p*.0062+3.)-.5),abs(fbm(p*.0074+21.)-.47))*150.;c=mix(gr,vec3(.29,.28,.25)*(.85+.25*fbm(p*.4)),max(smoothstep(3.4+px,2.2,pa),smoothstep(.60,.64,fbm(p*.011+40.))*.85));}ro=.93;}
 float mt=k==2||k==3||k==5?wetten(p,k==2?1.:0.,c,n,ro):M_DIFF;gb(c,mt,n,ro,vec3(0),ao,1.,vP);}`);
const pCurb=prog('curb',`
#include common
layout(location=0) in vec4 a0;layout(location=1) in float a1;out vec3 vP;flat out float fC;void main(){float s=float(gl_VertexID&1),t=float(gl_VertexID>>1);vec2 q=mix(a0.xy,a0.zw,s);bool sea=a1<1.5;vP=vec3(q.x,sea?mix(-3.4,.35,t):mix(-.02,.15,t),q.y);fC=a1;gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP;flat in float fC;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,uCam-vP)<0.)n=-n;float u=vP.x+vP.z;vec3 c=fC<1.5?mix(vec3(.17,.155,.13),vec3(.30,.28,.25),vn(vec2(u*.7,vP.y*2.)))*smoothstep(-3.6,-.5,vP.y):(fract(u/1.83)<.006?vec3(.08):vec3(.33,.325,.315)*(.62+.35*vn(vec2(u*3.,1.))+.25*vn(vec2(u*.6,4.)))*mix(.55,1.,smoothstep(-.02,.09,vP.y)));gb(c,M_DIFF,n,.8,vec3(0),.9,1.,vP);}`);
const pSea=prog('sea',`
#include common
out vec3 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=vec3(uCam.x+q.x*46000.,-2.6,uCam.z+q.y*46000.);gl_Position=uVP*vec4(vP-uCam,1.);}`,`
#include gbuf
in vec3 vP;uniform float uPix;uniform int uBN,uWN;uniform vec4 uBA[14],uBB[14],uHov;
// what boats leave behind: arms of short waves, broken water at the stern, then a long smooth lane
void wakes(vec2 p,float pl,inout vec2 sl,inout float fo,inout float calm,inout float milk){for(int i=0;i<uBN;i++){vec4 A=uBA[i],B=uBB[i];vec2 q=p-A.xy;float al=dot(q,A.zw),la=dot(q,vec2(-A.w,A.z)),s=B.x-al,w=abs(la),len=B.z*85.+2.*B.x;if(s<-5.||s>len||w>B.y+12.+s*.42)continue;vec2 lat=vec2(-A.w,A.z)*(la<0.?-1.:1.);float st=s-2.*B.x,age=max(st,0.)/B.z,k=B.w,end=1.-smoothstep(.6,1.,s/len);
  float bo=smoothstep(-3.,3.5,s),n=vn(p*.42+3.)*.55+vn(p*1.35)*.45,n2=mix(vn(p*3.1+9.)*.55+vn(p*8.3)*.45,.5,smoothstep(.12,.8,pl));
  if(st>-2.){float bw=B.y*.80+.62*sqrt(max(st,0.))*min(1.,B.y*.25)+.02*st,in_=smoothstep(bw*1.18,bw*.62,w+(n-.5)*bw*.7);float ch=in_*(.72*exp(-age/6.)+.52*exp(-age/26.))*k;fo=max(fo,smoothstep(.30,1.0,ch*1.15+(n*.5+n2*.5-.5)*1.25*smoothstep(0.,.25,ch)));calm=max(calm,in_*exp(-age/60.)*.95*end*min(1.,k*1.5));milk=max(milk,in_*exp(-age/24.)*k);vec2 e=vec2(.35,0.);float t0=vn(p*.8+uT*.6);sl+=vec2(vn(p*.8+e+uT*.6)-t0,vn(p*.8+e.yx+uT*.6)-t0)*2.0*k*in_*exp(-age/11.)*(1.-smoothstep(.5,2.,pl));
   /* the lane keeps a faint white edge */float ed=exp(-pow((w-bw)/(1.2+.02*st),2.));fo=max(fo,ed*exp(-age/16.)*k*.55*smoothstep(.45,.75,n));}
  else{float hw=B.y*sqrt(max(0.,1.-pow(abs(al)/B.x,3.)));float e=w-hw;fo=max(fo,smoothstep(2.6,.3,abs(e-.7))*(.30+.75*exp(-max(s,0.)/(B.x*.45)))*smoothstep(.25,.7,n*.5+n2*.5+.12)*min(1.,k*1.25)*bo);}
  float lam=max(2.6,.427*B.z*B.z),kk=6.2832/lam,ax=B.y*.45+s*.335,wd=1.5+s*.050+lam*.16,env=exp(-pow((w-ax)/wd,2.)),amp=k*.21/sqrt(1.+s/(B.x*2.2+14.))*end*bo;vec2 dir=normalize(A.zw*.8165+lat*.5774);float ph=kk*(-s*.8165+w*.5774)+n*1.2,fd=1.-smoothstep(.22,.75,pl/lam);sl+=dir*amp*env*(cos(ph)+.45*cos(ph*2.13+1.))*fd;fo=max(fo,env*smoothstep(.35,.95,sin(ph)*.5+.5)*exp(-s/(B.x*1.5+9.))*k*1.1*smoothstep(.3,.7,n*.6+n2*.4)*bo);
  /* waves that follow straight behind */sl+=A.zw*k*.050*smoothstep(ax+wd,ax*.5,w)*cos(kk*.667*s)*exp(-s/(B.x*9.))*smoothstep(0.,B.x,s)*(1.-smoothstep(.2,.7,pl/lam));}}
void main(){vec2 p=vP.xz;vec3 V=vP-uCam;float d=length(V),cy=max(.02,abs(V.y)/d),pw=d*uPix,pl=pw/cy,t=uT;vec2 vh=normalize(V.xz+1e-4);
 // gusts roughen the water in patches; oily smooth lanes lie along the wind
 vec2 wd=vec2(.83,.557),q=vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x)));float gu=vn(p*.0034+t*.003)*.5+vn(p*.0105-t*.008+7.)*.30+vn(p*.037+3.)*.20,wr=vn(p*.0036+11.);float sk=vn(vec2(q.x*.0017,q.y*.0125+wr*2.2)+2.);float calm=smoothstep(.62,.80,sk)*.62;
 vec2 sl=vec2(0);float fo=0.,milk=0.;wakes(p,pl,sl,fo,calm,milk);float am=mix(.62,1.30,smoothstep(.30,.68,gu))*(1.-.78*calm);
 // two dozen trains of waves, each sharper at the crest than in the trough; those too small to see roughen the surface instead
 vec2 g=vec2(0),pp=p;float lost=0.,k=.42;for(int i=0;i<uWN;i++){float fi=float(i),h=h11(fi*7.31+2.),an=.59+(h-.5)*(2.5+fi*.06);vec2 dr=vec2(cos(an),sin(an));float sp=k<.9?.052:k<2.2?.090:.112;float al=abs(dot(dr,vh)),fp=mix(pw,pl,al),x=k*fp*.40,fd=exp(-x*x);if(fd>.012){float gp=smoothstep(.22,.86,vn(pp*k*.071+fi*5.3))*2.0;float ph=dot(pp,dr)*k-t*sqrt(9.8*k)+fi*2.4+5.5*vn(pp*k*.085+fi*3.1)+2.6*vn(pp*k*.23+fi*7.7),e=exp(sin(ph)-1.),dv=cos(ph)*e;g+=dr*dv*sp*gp*fd;pp+=dr*dv*.20/k;}lost+=(1.-fd*fd)*sp*sp*.150;k*=1.345;}
 sl+=g*am;lost=lost*am*am+.0010;
 // the flying car blows rings into the water below it
 if(uHov.w>0.){vec2 h=p-uHov.xy;float r=length(h);if(r<60.){float R=uHov.z,kf=uHov.w,x=max(0.,r-1.2-R*.10);sl+=h/max(r,.1)*sin(r*2.3-t*13.)*exp(-x*.16)*.34*kf*(1.-smoothstep(.2,1.2,pl));fo=max(fo,kf*exp(-pow(max(0.,abs(r-2.4-R*.16)-.5)/1.9,2.))*smoothstep(.42,.72,vn(p*2.6-h*.25*fract(t*.7))*.6+vn(p*6.3+t)*.4));lost+=.03*kf*exp(-x*.2);}}
 fo=clamp(fo,0.,1.);fo*=fo<.02?0.:1.;vec3 n=normalize(vec3(-sl.x,1.,-sl.y));float ro=pow(lost,.25);
 vec3 c=mix(vec3(.010,.024,.026),vec3(.026,.036,.027),vn(p*.0011+4.)*.7+.3*gu);c=mix(c,vec3(.070,.125,.115),clamp(milk*.55+fo*.4,0.,1.));c=mix(c,vec3(.62,.65,.65),fo);ro=mix(clamp(ro,.09,.44),.75,fo);n=normalize(mix(n,vec3(0,1,0),fo*.35));gb(c,M_WATER,n,ro,vec3(0),1.,1.,vP);}`);
// ---- height field of the city, and the height of its shadow
const HV=(kind)=>`
uniform vec2 uO,uSz;out vec3 vA;flat out float vS;
#include palette_h
${kind==='roof'?'layout(location=0) in vec3 a0;layout(location=1) in uvec4 i1;\n#define a1 float(i1.x+i1.y*256u)\n#define a2 float(i1.z)\nvoid main(){float s=a1/65535.*97.;vA=vec3(a0.z,s,a2);vS=a2;gl_Position=vec4((a0.xy-uO)/uSz*2.-1.,a0.z/1200.,1.);}':'layout(location=0) in vec4 a0;void main(){vA=vec3(max(a0.y,0.),0,a0.w);vS=a0.w;gl_Position=vec4((a0.xz-uO)/uSz*2.-1.,(a0.y+4.)/1200.,1.);}'}`;
lib.palette_h='';
const HF=k=>`
#include common
#include palette
in vec3 vA;flat in float vS;layout(location=0) out vec4 oH;layout(location=1) out vec4 oA;void main(){${k==='roof'?'vec3 c=wallCol(int(vS+.5),vA.y);':'int q=int(vS+.5);vec3 c=q==2?vec3(.085):q==3||q==5?vec3(.37,.36,.34):q==4?vec3(.14,.12,.045):q==6?vec3(.03,.045,.05):vec3(.25,.24,.23);'}oH=vec4(vA.x,0,0,1);oA=vec4(sqrt(c),${k==='roof'?'(vS+1.)/16.':'0.'});}`;
const pHR=prog('hroof',HV('roof'),HF('roof')),pHG=prog('hground',HV('ground'),HF('ground'));
const pMax=prog('maxmip',FSQ,`uniform sampler2D tH;uniform int uL;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;o=vec4(max(max(texelFetch(tH,p,uL).r,texelFetch(tH,p+ivec2(1,0),uL).r),max(texelFetch(tH,p+ivec2(0,1),uL).r,texelFetch(tH,p+1,uL).r)));}`);
const pShI=prog('shinit',FSQ,`uniform sampler2D tH;out vec4 o;void main(){o=vec4(texelFetch(tH,ivec2(gl_FragCoord.xy),0).r);}`);
const pShS=prog('shstep',FSQ,`uniform sampler2D tS;uniform vec2 uD;uniform float uDrop;in vec2 uv;out vec4 o;void main(){float a=textureLod(tS,uv,0.).r;vec2 q=uv+uD;float b=q.x<0.||q.y<0.||q.x>1.||q.y>1.?-1e3:textureLod(tS,q,0.).r-uDrop;o=vec4(max(a,b));}`);
let HA,HB;
function mkH(w,h,cell){const H=tex(w,h,'R32F',{mips:true,near:true}),A=tex(w,h,'RGBA8'),S=[tex(w,h,'R16F'),tex(w,h,'R16F')],d=tex(w,h,'DEPTH_COMPONENT32F',{near:true});gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,H.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,7);const f=[],M=[H],mf=[];for(let l=1;l<8;l++){f.push(fbo([{tex:H,lv:l}]));M.push(tex(w>>l,h>>l,'R32F',{near:true}));mf.push(fbo([M[l]]))}return{H,A,S,w,h,cell,M,mf,d,f0:fbo([H,A],d),f,fs:[fbo([S[0]]),fbo([S[1]])],o:[0,0]}}
// the map of the whole city is drawn once: give back what was only needed for that
function drawn(L){for(const f of[L.f0,...L.f,...L.mf])f.del();freeTex(L.d);for(const m of L.M.slice(1))freeTex(m);L.f0=L.d=L.f=L.mf=L.M=null}
function drawH(L,city){to(L.f0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GREATER);gl.depthMask(true);gl.clearDepth(0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const sz=[L.w*L.cell,L.h*L.cell],g={uO:L.o,uSz:sz},hit=b=>b[3]>L.o[0]&&b[0]<L.o[0]+sz[0]&&b[5]>L.o[1]&&b[2]<L.o[1]+sz[1];
  use(pHG,g);for(const c of city.gchunks)if(hit(c.bb)){gl.bindVertexArray(c.vao);gl.drawElements(gl.TRIANGLES,c.n,gl.UNSIGNED_INT,c.io)}use(pHR,g);for(const c of city.chunks)if(hit(c.bb)){gl.bindVertexArray(c.rv);gl.drawElements(gl.TRIANGLES,c.in,gl.UNSIGNED_INT,c.i0*4)}for(const x of R.hExtra||[])x(g);
  gl.disable(gl.DEPTH_TEST);/* each smaller level is made in its own texture and copied in. Reading one level of the big map while writing another makes Safari's graphics layer rebuild the whole map every time, until memory runs out */
  L.mf.forEach((m,i)=>{to(m);use(pMax,{tH:L.M[i],uL:0});tri();gl.bindFramebuffer(gl.READ_FRAMEBUFFER,m.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,L.f[i].f);gl.blitFramebuffer(0,0,m.w,m.h,0,0,m.w,m.h,gl.COLOR_BUFFER_BIT,gl.NEAREST)})}
function drawS(L,sun,once){gl.disable(gl.DEPTH_TEST);if(!L.S[1]){L.S[1]=tex(L.w,L.h,'R16F');L.fs[1]=fbo([L.S[1]])}to(L.fs[0]);use(pShI,{tH:L.H});tri();let c=0;const hl=Math.hypot(sun[0],sun[2])||1e-3,dx=sun[0]/hl,dz=sun[2]/hl,tan=Math.max(.02,sun[1])/hl;const k=Math.max(Math.abs(dx),Math.abs(dz)),st=L.cell/k;const n=Math.ceil(Math.log2(Math.min(4200,560/tan)/st))+1;for(let i=0;i<n;i++){const d=st*2**i;to(L.fs[1-c]);use(pShS,{tS:L.S[c],uD:[dx*d/(L.w*L.cell),dz*d/(L.h*L.cell)],uDrop:d*tan});tri();c=1-c}L.cur=L.S[c];if(once){L.fs[1-c].del();freeTex(L.S[1-c]);if(c){L.S[0]=L.S[1];L.fs[0]=L.fs[1]}L.S[1]=L.fs[1]=null}}
export function initCity(city){if(R.soft){R.city=city;return}HA=PHONE?mkH(1024,1024,2):mkH(2048,2048,1);HB=PHONE?mkH(1024,3072,8):mkH(2048,6144,4);HB.o=[-4200,-15400];HA.o=[1e9,0];R.city=city;drawH(HB,city);drawn(HB)}
export function setSun(sun,o){R.sun=sun;R.skyO=o;if(!R.soft)bakeAll()}
import{bakeSky}from'./sky.js';
function bakeAll(){bakeSky(R.sun,R.skyO);drawS(HB,R.lightDir||R.sun,true);HA.o=[1e9,0]}
export function recenter(cam,force){const s=128,ox=Math.round((cam[0]-1024)/s)*s,oz=Math.round((cam[2]-1024)/s)*s;if(!force&&Math.abs(HA.o[0]-ox)<=s*1.5&&Math.abs(HA.o[1]-oz)<=s*1.5)return;HA.o=[ox,oz];drawH(HA,R.city);drawS(HA,R.sun)}
// ---- shadows
let shTex,shF;const planes=(m)=>{const p=[];for(let i=0;i<3;i++)for(const s of[1,-1])p.push([m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]]);return p};
const vis=(P,b,o,n=4)=>{for(let i=0;i<n;i++){const q=P[i];if(q[0]*((q[0]>0?b[3]:b[0])-o[0])+q[1]*((q[1]>0?b[4]:b[1])-o[1])+q[2]*((q[2]>0?b[5]:b[2])-o[2])+q[3]<0)return false}return true};
export const boxVis=vis;
function shadowMats(cam,fwd){const s=R.sun,z=s,x=V.norm(V.cross(Math.abs(s[1])>.99?[0,0,1]:[0,1,0],z)),y=V.cross(z,x);const js=R.film?R.jSun||[0,0]:[0,0];R.cm=[];for(let i=0;i<NC;i++){const r=R.casc[i];let c=i===0?(R.heroP||cam):V.mad(cam,fwd,r*(i>1?.62:.35));const t=2*r/shSize(),lx=Math.floor(V.dot(c,x)/t)*t,ly=Math.floor(V.dot(c,y)/t)*t,lz=V.dot(c,z);const zr=i<2?700:1700;const m=new Float32Array(16);for(let k=0;k<3;k++){m[k*4]=x[k]/r;m[k*4+1]=y[k]/r;m[k*4+2]=-z[k]/zr}m[12]=-lx/r;m[13]=-ly/r;m[14]=lz/zr;m[15]=1;if(clip){for(let k=0;k<4;k++)m[k*4+2]=m[k*4+2]*.5+(k===3?.5:0)}R.cm.push(m)}}
// matrix is relative to world origin; shaders subtract uCam, so shift
export const rel=(m,c)=>{const o=new Float32Array(m);for(let r=0;r<3;r++)o[12+r]=m[12+r]+m[r]*c[0]+m[4+r]*c[1]+m[8+r]*c[2];return o};
const sWall=prog('swall',WALL_VS,DEPTH_FS,'#define PARA .85\n'),sRoof=prog('sroof',`
#include common
layout(location=0) in vec3 a0;void main(){gl_Position=uVP*vec4(vec3(a0.x,a0.z,a0.y)-uCam,1.);}`,DEPTH_FS);
// city.chunks is always in the order of the buffers (city.js), and so is what this finds
export function drawCity(kind,P,o,near){const city=R.city;const list=[];for(const c of city.chunks)if(vis(P,c.bb,o,kind==='shadow'?4:6)){const b=c.bb,dx=Math.max(b[0]-o[0],0,o[0]-b[3]),dz=Math.max(b[2]-o[2],0,o[2]-b[5]);c.d=Math.sqrt(dx*dx+dz*dz);list.push(c)}return list}
// Blocks that lie side by side in the buffers are drawn with one call: L is in buffer order, f says which belong together (0 = leave out). The runs come back nearest first
// With a gap, a few blocks out of view in between do not break a row: drawing them costs less than another call, and nothing of them shows
const GAP=600,runs=(L,f,gap=0)=>{const o=[];let r=null;for(const c of L){const k=f(c);if(!k){r=null;continue}if(r&&r.k===k&&r.rv===c.rv&&c.w0-r.w1<=gap&&c.i0-r.i1<=gap*12){r.wn=c.w0+c.wn-r.w0;r.in=c.i0+c.in-r.i0;if(c.d<r.d)r.d=c.d}else o.push(r={k,wv:c.wv,rv:c.rv,w0:c.w0,wn:c.wn,i0:c.i0,in:c.in,d:c.d});r.w1=c.w0+c.wn;r.i1=c.i0+c.in}return o.sort((a,b)=>a.d-b.d)};
let tg=null;
export function resize(w,h){if(tg&&tg.w===w&&tg.h===h)return tg;if(tg){for(const t of tg.all)freeTex(t);for(const f of tg.fb)f.del()}const hw=w>>1,hh=h>>1;const all=[],fb=[];const T=(...a)=>{const t=tex(...a);all.push(t);return t},F=(...a)=>{const f=fbo(...a);fb.push(f);return f};
  const g=[T(w,h,'RGBA8',{near:true}),T(w,h,'RGBA16F',{near:true}),T(w,h,'RGBA16F',{near:true}),T(w,h,'RG16F',{near:true})],d=T(w,h,'DEPTH_COMPONENT32F',{near:true});const gi=[0,1,2,3].map(()=>T(hw,hh,'RGBA16F')),fg=[0,1].map(()=>T(hw,hh,'RGBA16F'));const lit=T(w,h,'RGBA16F');const bl=[];let bw=w,bh=h;for(let i=0;i<7;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);bl.push(T(bw,bh,'R11F_G11F_B10F'))}
  tg={w,h,hw,hh,all,fb,g,d,gi,fg,lit,bl,fG:F(g,d),fL:F([lit]),fLd:F([lit],d),fGI:gi.map((t,i)=>F([t])),fGF:[0,1].map(i=>F([gi[2],fg[i]])),fB:bl.map(t=>F([t])),n:0};R.t=tg;return tg}
// The finished picture has its own size. The scene may be drawn smaller (R.rs, its share of the full size, each way); every frame looks at slightly shifted points, and here they are put together at full size.
// Two sheets for what is there so far, read and written in turns, and one for the blur of motion. They stay when only the scene changes its size, so that change cannot be seen
let fu=null;function whole(w,h){if(fu&&fu.w===w&&fu.h===h)return fu;if(fu){for(const t of fu.all)freeTex(t);for(const f of fu.fb)f.del()}const all=[0,1,2].map(()=>tex(w,h,'RGBA16F')),fb=all.map(t=>fbo([t]));return fu={w,h,all,fb,hist:[all[0],all[1]],fH:[fb[0],fb[1]],sm:all[2],fS:fb[2],n:0,fresh:true}}
// ---- lighting
lib.gread=`
uniform sampler2D tG0,tG1,tG2,tD;uniform vec3 uRO,uRX,uRY;
vec3 rayOf(vec2 u){return uRO+uRX*u.x+uRY*u.y;}
`;
lib.hit=`
vec3 hitRad(vec3 p,vec3 n,vec3 rd,float t){if(dot(n,n)<.5)return(irr(-rd)*.62+uSunE*.05)*vec3(.26,.245,.225)/PI;vec2 q=n.y>.5?p.xz:p.xz-n.xz*1.2;vec4 a4=albH4(q);vec3 a=a4.rgb;float vis=smoothstep(-2.,2.,p.y+.5-shH(p.xz+n.xz*1.5));if(n.y>.5&&p.y>2.)a=vec3(.20);
 if(n.y<.5){int st=int(a4.a*16.+.5)-1;float u=abs(n.x)>.5?p.z:p.x;vec4 g=st<3?vec4(1.95,3.25,.50,.55):st==3?vec4(2.1,4.,.74,.66):st==4||st==9?vec4(1.95,3.7,.58,.54):st==5||st==8?vec4(3.1,2.95,.62,.50):st==6?vec4(1.6,3.8,.90,.62):st==7?vec4(1.55,4.,.96,.94):vec4(2.4,3.5,.5,.55);
  vec2 c=vec2(u/g.x,p.y/g.y),id=floor(c),f=fract(c);float fw=max(.03,t*.0011),hx=g.z*.5*g.x,hy=g.w*.5*g.y;vec2 m=(f-vec2(.5,.54))*g.xy;float w=smoothstep(fw,-fw,abs(m.x)-hx)*smoothstep(fw,-fw,abs(m.y)-hy),far=smoothstep(.45,1.3,fw);w=mix(w,g.z*g.w,far);
  vec3 sun=uSunE*max(0.,dot(n,uSun))*vis,am=irr(n)*.62+uSunE*.05;float sill=(1.-far)*(smoothstep(fw,-fw,abs(m.y+hy+.10)-.07)*step(abs(m.x),hx+.12)*.35-smoothstep(fw,-fw,abs(m.y+hy+.30)-.14)*step(abs(m.x),hx+.1)*.28);
  vec3 wall=a*(1.+sill)*(.92+.16*h12(id+3.))*(sun+am)/PI;float r=h12(id*1.7+floor(q*.04)),bl=r<.34?step(hy*(1.-2.2*r),m.y):0.;float rail=(1.-far)*smoothstep(fw,-fw,abs(m.y-.05)-.03);
  vec3 gl=irr(vec3(0,1,0))*.045+irr(n)*.02;gl=mix(gl,vec3(.42,.40,.35)*(sun*.8+am)/PI,bl*.75*(1.-far*.6));gl=mix(gl,wall*.6,rail*.6);float on=step(1.-mix(.04,.42,uNight),h12(id+floor(q*.05)));
  return mix(wall,gl+vec3(1.,.62,.3)*on*mix(.05,.7,uNight),w);}
 return a*(uSunE*max(0.,uSun.y)*vis+irr(n)*.75+uSunE*.03)/PI;}
`;
const pGI=prog('gi',FSQ,`
#include common
#include sky
#include trace
#include hit
#include tiles
#include gread
layout(location=0) out vec4 o;layout(location=1) out vec4 oF;in vec2 uv;uniform float uFogD;uniform int uGN;
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy)*2;float dz=texelFetch(tD,ip,0).r;vec3 rd=rayOf(uv);float rl=length(rd);vec3 rn=rd/rl;float vz=dz>0.?uNear/dz:1e6;vec3 P=uCam+rd*vz;float dist=vz*rl;
 vec2 xi=fract(h22(vec2(ip)+float(uFrame%512)*vec2(5.588,7.13))+vec2(.7548777,.5698403)*float(uFrame&1023));
 o=vec4(0);if(dz>0.){vec4 g=texelFetch(tG1,ip,0);vec3 n=octD(g.xy);vec3 e=vec3(0);for(int i=0;i<uGN;i++){vec2 x=fract(xi+vec2(.618034,.381966)*float(i));float r=sqrt(x.x),a=6.2831853*x.y;vec3 t=normalize(abs(n.y)<.99?cross(n,vec3(0,1,0)):vec3(1,0,0)),b=cross(n,t);vec3 d=normalize(t*r*cos(a)+b*r*sin(a)+n*sqrt(1.-x.x+1e-4));float th;vec3 hn;vec3 ro=P+n*1.25+vec3(0,.05,0);ro.y=max(ro.y,.4);if(traceCity(ro,d,900.,56,th,hn))e+=min(hitRad(ro+d*th,hn,d,th),vec3(30));else e+=min(sky(d,5.),vec3(30));}o=vec4(e*PI/float(uGN)+ledE(P,n,vec3(xi,fract(xi.x*17.3+xi.y*5.1))),1);}
 // haze and light shafts
 float tm=min(dist,14000.),T=1.;vec3 S=vec3(0);const float N=20.;float c=dot(rn,uSun);vec3 ph=uSunE*(hg(c,.74)*.72+hg(c,.1)*.28);vec3 am=mix(sky(normalize(vec3(rn.x,.06,rn.z)),6.),irr(vec3(0,1,0))/PI,.45);float pt=0.;for(float i=0.;i<N;i++){float t=tm*pow((i+xi.x)/N,1.8),t1=tm*pow((i+1.)/N,1.8),dt=t1-pt;pt=t1;vec3 p=uCam+rn*t;float de=uFogD*(exp(-max(p.y,0.)/420.)*.8+exp(-max(p.y,0.)/90.)*.5+.12);float v=sunVisH(p)*mix(.45,1.,cloudSh(p,uSun,uCam));float a=exp(-de*dt);S+=T*(1.-a)*(ph*v+am*mix(.38,1.,max(v,smoothstep(300.,2500.,t))));T*=a;}
 oF=vec4(S,T);}`);
const pTemp=prog('gitemp',FSQ,`
#include common
#include gread
uniform sampler2D tC,tH;uniform float uA;in vec2 uv;out vec4 o;void main(){ivec2 ip=ivec2(gl_FragCoord.xy)*2;vec4 c=texelFetch(tC,ivec2(gl_FragCoord.xy),0);float dz=texelFetch(tD,ip,0).r;if(dz<=0.||uA>=1.){o=c;return;}vec3 P=uCam+rayOf(uv)*(uNear/dz);vec4 q=uPVP*vec4(P-uPCam,1.);vec2 pu=q.xy/q.w*.5+.5;if(q.w<0.||any(lessThan(pu,vec2(0)))||any(greaterThan(pu,vec2(1)))){o=vec4(c.rgb,1);return;}vec4 h=texture(tH,pu);
 vec4 mn=c,mx=c,m=vec4(0),m2=vec4(0);for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec4 s=texelFetch(tC,ivec2(gl_FragCoord.xy)+ivec2(x,y),0);m+=s;m2+=s*s;}m/=25.;vec4 sd=sqrt(max(m2/25.-m*m,0.));h.rgb=clamp(h.rgb,(m-sd*1.6).rgb,(m+sd*1.6).rgb);float n=min(h.a+1.,24.);o=vec4(mix(h.rgb,c.rgb,max(uA,1./n)),n);}`);
const pAtr=prog('atrous',FSQ,`
#include common
#include gread
uniform sampler2D tC;uniform int uS;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);float d0=texelFetch(tD,p*2,0).r;vec4 c=texelFetch(tC,p,0);if(d0<=0.){o=c;return;}vec3 n0=octD(texelFetch(tG1,p*2,0).xy);float z0=uNear/d0;vec3 s=c.rgb*.14;float w=.14;ivec2 sz=textureSize(tC,0);for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){if(x==0&&y==0)continue;ivec2 q=p+ivec2(x,y)*uS;if(q.x<0||q.y<0||q.x>=sz.x||q.y>=sz.y)continue;float d=texelFetch(tD,q*2,0).r;if(d<=0.)continue;float z=uNear/d;float k=(x==0?.375:abs(x)==1?.25:.0625)*(y==0?.375:abs(y)==1?.25:.0625);k*=exp(-abs(z-z0)/(z0*.012*float(uS)+.03))*pow(max(0.,dot(n0,octD(texelFetch(tG1,q*2,0).xy))),24.);s+=texelFetch(tC,q,0).rgb*k;w+=k;}o=vec4(s/w,c.a);}`);
const pLight=prog('light',FSQ,`
#include common
#include sky
#include trace
#include hit
#include tiles
#include gread
uniform sampler2D tGI,tFog;uniform sampler2DArrayShadow tSh;uniform mat4 uSM[4];uniform vec4 uCasc;uniform float uSoft,uFogD,uSpecQ,uAmb,uPix;in vec2 uv;layout(location=0) out vec4 o;layout(location=1) out vec4 oD;
uniform sampler2DArray tHS;uniform mat4 uHM[4];uniform vec4 uHC[4];uniform float uHSoft,uSSS;
int headOf(vec3 Q){for(int i=0;i<4;i++)if(distance(Q,uHC[i].xyz)<uHC[i].w)return i;return -1;}
// sunlight near a face: x = share that arrives, y = metres of hair or flesh in the way
vec2 headSun(int k,vec3 Q,vec3 n){vec3 s=(uHM[k]*vec4(Q+n*.0009,1.)).xyz;vec2 u=s.xy*.5+.5;float tx=1./float(textureSize(tHS,0).x),a=6.283*ign(gl_FragCoord.xy+float(uFrame&63)*5.588),v=0.,d=0.;for(int i=0;i<6;i++){float an=a+float(i)*2.39996,r=sqrt((float(i)+.5)/6.)*tx*uHSoft;float q=(s.z-textureLod(tHS,vec3(u+vec2(cos(an),sin(an))*r,float(k)),0.).r)*4.2;v+=step(q,.0006);d+=clamp(q,0.,.2);}return vec2(v,d)/6.;}
// light on a single hair: a white glint off its surface, a coloured one from inside, light passing through, and glow between hairs
float hgs(float b,float t){return exp(-.5*t*t/(b*b))/(2.50663*b);}float hfr(float c){return .0465+.9535*pow(1.-clamp(c,0.,1.),5.);}
vec3 hairLit(vec3 L,vec3 V,vec3 T,vec3 C,float ro,float back,float area){float VoL=dot(V,L),sl=clamp(dot(T,L),-1.,1.),sv=clamp(dot(T,V),-1.,1.),cd=cos(.5*abs(asin(sv)-asin(sl)));vec3 Lp=L-sl*T,Vp=V-sv*T;float cp=dot(Lp,Vp)*inversesqrt(dot(Lp,Lp)*dot(Vp,Vp)+1e-4),ch=sqrt(clamp(.5+.5*cp,0.,1.));float np=1.19/cd+.36*cd,r2=ro*ro,sh=.035;vec3 S=vec3(0);
 float sa=sin(-2.*sh),ca=cos(-2.*sh),s2=2.*sa*(ca*ch*sqrt(max(0.,1.-sv*sv))+sa*sv);S+=hgs((area+r2)*1.41421*max(ch,.05),sl+sv-s2)*.25*ch*hfr(sqrt(clamp(.5+.5*VoL,0.,1.)))*mix(1.,back,clamp(-VoL,0.,1.));
 float a=1./np,h=ch*(1.+a*(.6-.8*cp)),f=hfr(cd*sqrt(clamp(1.-h*h,0.,1.)));vec3 tp=pow(C,vec3(.5*sqrt(max(0.,1.-h*a*h*a))/cd));S+=hgs(area+r2*.5,sl+sv-sh)*exp(-3.65*cp-3.98)*(1.-f)*(1.-f)*tp*back;
 f=hfr(cd*.5);S+=hgs(area+r2*2.,sl+sv-4.*sh)*exp(17.*cp-16.78)*(1.-f)*(1.-f)*f*pow(C,vec3(.8/cd));return max(S,vec3(0));}
float csm(vec3 P,vec3 n,out bool in_){in_=false;for(int i=0;i<4;i++){float tx=2.*uCasc[i]/float(textureSize(tSh,0).x);vec3 q=P+n*tx*(1.2+1.8*(1.-max(0.,dot(n,uSun))));vec4 s=uSM[i]*vec4(q,1.);vec3 c=s.xyz;c.xy=c.xy*.5+.5;ZFIX if(max(abs(s.x),abs(s.y))<.96&&c.z<1.){in_=true;float a=6.283*ign(gl_FragCoord.xy+float(uFrame&63)*5.588),r=(i==0?.006:uSoft)/uCasc[i]*.5+.6/float(textureSize(tSh,0).x);float v=0.;for(int k=0;k<5;k++){float an=a+float(k)*2.39996,rr=r*sqrt((float(k)+.5)/5.);v+=texture(tSh,vec4(c.xy+vec2(cos(an),sin(an))*rr,float(i),c.z-(i==0?.000004+.000010*(1.-clamp(dot(n,uSun),0.,1.)):.00002+.00004*float(i-1))));}return v/5.;}}return 1.;}
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
float D(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float G(float nl,float nv,float a){float k=(a+1.);k=k*k/8.;return 1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);}
vec3 fogOf(vec3 rn){return mix(sky(normalize(vec3(rn.x,.06,rn.z)),5.),irr(vec3(0,1,0))/PI,.35);}
// ---- inside a building its own lamps count, the light that comes back from floor and walls, and daylight from the street
uniform mat4 uRmM;uniform vec4 uRmS,uRmL[12];uniform int uRmN;uniform vec3 uRmC,uRmF,uRmW;uniform float uRmE;bool gIn=false;vec3 gQ=vec3(0);
vec3 roomIrr(vec3 q,vec3 n){float s=0.;for(int i=0;i<uRmN;i++){vec3 d=uRmL[i].xyz-q;float r2=dot(d,d)+.25,r=sqrt(r2);s+=uRmL[i].w*max(0.,d.y/r*.85+.15)*max(0.,(dot(n,d)/r+.12)/1.12)/r2;}
 vec3 c=uRmC*(s+uRmE*1.5*(mix(uRmF*1.6,vec3(.62),n.y*.5+.5)+uRmW*.45));float dz=q.z+.5,a=uRmS.x*uRmS.z,f=2.*a/(PI*(dz*dz+a*.7))*max(0.,.5-.5*n.z);return c+irr(transpose(mat3(uRmM))*vec3(0,.15,-1.))*.42*f;}
vec3 roomRef(vec3 q,vec3 r,float ro){vec3 b=vec3(uRmS.x,uRmS.z,uRmS.y),s=vec3(abs(r.x)>1e-4?((r.x>0.?b.x:-b.x)-q.x)/r.x:1e4,abs(r.y)>1e-4?((r.y>0.?b.y:0.)-q.y)/r.y:1e4,abs(r.z)>1e-4?((r.z>0.?b.z:0.)-q.z)/r.z:1e4);float t=max(min(s.x,min(s.y,s.z)),0.);vec3 h=q+r*t;
 if(t==s.y&&r.y>0.){float g=0.,w=.06+ro*t*.8;for(int i=0;i<uRmN;i++){vec2 d=abs(h.xz-uRmL[i].xz);g+=(1.-smoothstep(.62-w,.62+w,d.x))*(1.-smoothstep(.42-w,.42+w,d.y));}return uRmC*uRmE*(.42+4.6*min(g,1.));}
 if(t==s.z&&r.z<0.&&h.y<uRmS.z-.7&&h.y>.1){vec3 o=transpose(mat3(uRmM))*r;return mix(irr(vec3(0,1,0))/PI*.42,sky(vec3(o.x,abs(o.y)+.02,o.z),4.),smoothstep(.02,.35,r.y));}
 vec3 n=t==s.y?vec3(0,1,0):t==s.x?vec3(-sign(r.x),0,0):vec3(0,0,-sign(r.z));return (t==s.y?uRmF:uRmW)/PI*roomIrr(h+n*.05,n);}
vec3 reflectCity(vec3 P,vec3 n,vec3 R,float ro,float sv){if(gIn)return roomRef(gQ,mat3(uRmM)*R,ro);float t;vec3 hn;vec3 r0=P+n*1.3;r0.y=max(r0.y,.6);vec3 c,lc;bool ht=traceCity(r0,R,5000.,int(uSpecQ),t,hn);if(uLN>0&&ro<=.05&&ledHit(r0,R,ht?t:3000.,uPix*.7,lc))return lc;if(ht){c=hitRad(r0+R*t,hn,R,t);c=mix(fogOf(R)*.9,c,exp(-t*uFogD*.7));}else{c=sky(R.y<0.?vec3(R.x,-R.y*.3,R.z):R,ro*7.);}return c;}
// what stands on wet ground is seen in it: a short walk across the picture finds it
bool ssr(vec3 Q,vec3 r,vec3 am,out vec3 c){float K=clamp(length(Q)/70.,1.,14.),t=.04,j=ign(gl_FragCoord.xy+float(uFrame&63)*5.588);for(int i=0;i<20;i++){float s=.05*K+t*.30;vec4 h=uVP*vec4(Q+r*(t+s*j),1.);if(h.w<.05)return false;vec2 u=h.xy/h.w*.5+.5;if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return false;ivec2 q=ivec2(u*uRes);float d=h.w-uNear/max(texelFetch(tD,q,0).r,1e-9);if(d>.01&&d<.35+s*1.4){vec4 a=texelFetch(tG0,q,0),e=texelFetch(tG2,q,0);int m=int(a.a*16.);if(m!=4){vec3 hn=octD(texelFetch(tG1,q,0).xy);c=a.rgb*a.rgb*(am*.9+uSunE*max(0.,dot(hn,uSun))*.6)/PI+(m==6||m==7||m==11?vec3(0):e.rgb);return true;}}t+=s;}return false;}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float dz=texelFetch(tD,ip,0).r;vec3 rd=rayOf(uv);float rl=length(rd);vec3 rn=rd/rl;vec4 fog=texture(tFog,uv);oD=vec4(0);
 if(dz<=0.){vec3 s=sky(rn,0.);float c=dot(rn,uSun),vis=smoothstep(-.004,.004,rn.y);/* the disc itself, and the glow haze puts around it */s+=uSunE*(smoothstep(.9999835,.9999905,c)*2600.+(hg(c,.985)*.0035+hg(c,.94)*.010)*(1.+.8*exp(-max(uSun.y,0.)*9.)))*vis;o=vec4(s*mix(fog.a,1.,.75)+fog.rgb*.25,1);return;}
 float vz=uNear/dz;vec3 P=uCam+rd*vz;vec4 g0=texelFetch(tG0,ip,0),g1=texelFetch(tG1,ip,0),g2=texelFetch(tG2,ip,0);vec3 alb=g0.rgb*g0.rgb,n=octD(g1.xy);int m=int(g0.a*16.);float ro=max(g1.w,.02),ls=g1.z,ao=g2.a;
 // edge-aware upsample of the traced light
 vec3 gi=vec3(0);float gw=0.;vec2 hs=vec2(textureSize(tGI,0));vec2 hp=uv*hs-.5;ivec2 hb=ivec2(floor(hp));vec2 hf=fract(hp);vec4 fs=vec4(0);float fw=0.;for(int k=0;k<4;k++){ivec2 q=clamp(hb+ivec2(k&1,k>>1),ivec2(0),ivec2(hs)-1);float w=(((k&1)==1)?hf.x:1.-hf.x)*((k>>1)==1?hf.y:1.-hf.y)+.01;float d=texelFetch(tD,q*2,0).r;float wz=exp(-abs(uNear/max(d,1e-7)-vz)/(vz*.02+.05));vec3 nn=octD(texelFetch(tG1,q*2,0).xy);float wn=w*wz*(.02+pow(max(0.,dot(nn,n)),8.))+1e-5;gi+=texelFetch(tGI,q,0).rgb*wn;gw+=wn;float wf=w*wz+1e-5;fs+=texelFetch(tFog,q,0)*wf;fw+=wf;}gi/=gw;fog=fs/fw;
 if(uRmS.w>0.){vec3 q=(uRmM*vec4(P,1.)).xyz;if(abs(q.x)<uRmS.x+.04&&q.z>-.02&&q.z<uRmS.y+.04&&q.y<uRmS.z+.04&&q.y>-.2){gIn=true;gQ=q;gi=roomIrr(q,mat3(uRmM)*n);}}
 bool in_;vec3 v=-rn,Q=rd*vz;float nl=dot(n,uSun);float sv=1.,cv=1.;vec2 hsn=vec2(1,0);int hk=headOf(Q);if(hk>=0){hsn=headSun(hk,Q,m==7?vec3(0):n);cv=sunVisH(P+n*2.);sv=hsn.x*cv*(m==6?smoothstep(-.02,.10,nl):m==7?1.:smoothstep(0.,.08,nl));}else if(m==5||nl>0.||m==6||m==7){sv=csm(m==6?P+n*.012+uSun*.020:P,n,in_);if(!in_)sv=sunVisH(P+n*2.);sv*=ls;if(m!=5&&m!=7)sv*=m==6?smoothstep(-.02,.30,nl):smoothstep(0.,.10,nl);}
 if(gIn){sv=0.;cv=0.;}sv*=cloudSh(P,uSun,uCam);vec3 E=uSunE*sv;float nv=max(.03,dot(n,v));vec3 h=normalize(v+uSun);float nh=max(0.,dot(n,h)),vh=max(0.,dot(v,h)),L=max(0.,nl);vec3 c=vec3(0);vec3 am=gi*ao*uAmb;am=mix(vec3(dot(am,vec3(.30,.50,.20))),am,gIn?.9:.66);if(!gIn){am+=vec3(1.,.70,.42)*uNight*.34*ao*exp(-max(P.y,0.)*.16)*(.45+.55*vn(P.xz*.07))*smoothstep(3200.,900.,length(P.xz-uCam.xz));}
 vec3 F0=vec3(.04);vec3 dif=alb;float env=0.;
 if(m==1){F0=vec3(.075);env=1.;}else if(m==10){F0=vec3(.20,.225,.235);env=1.;}else if(m==2){env=1.;}else if(m==4){F0=vec3(.02);env=1.;}else if(m==3){F0=alb;dif=vec3(0);env=ro<.45?1.:0.;if(ro>.33&&ro<.45){F0=alb*.76;dif=alb*.27;}/* satin steel scatters part of the light */}else if(m==8){F0=vec3(.62,.40,.20);env=1.;}else if(m==11){F0=vec3(.026)*g2.r;env=1.;}
 if(gIn&&m!=5&&ro<.6)env=1.;if(gIn&&m==6)ao=mix(ao,1.,.5);
 if(m==5){float tr=max(0.,-nl)*.62+.12;c=alb/PI*(E*(L*.92)+am*mix(.42,1.,ao))+alb*vec3(1.05,1.10,.42)/PI*(E*tr*(.45+1.1*pow(max(0.,dot(rn,uSun)),4.))+uSunE*.055*(.35+.65*ao));c+=E*L*.005*pow(nh,10.);}
 else if(m==6){vec3 bn=octD(g2.gb),mb=max(vec3(ao),((ao*(2.0404*alb-.3324)-(4.7951*alb-.6417))*ao+(2.7552*alb+.6903))*ao),rb=clamp((irr(normalize(mix(n,bn,.55)))+.02)/(irr(n)+.02),.45,2.);vec3 w=vec3(.26,.13,.09),wr=uSSS>.5?vec3(L):max(vec3(0),(nl+w)/(1.+w));
  // folds glow in the colour of the skin itself; thin parts such as ears let sunlight through
  vec3 dl=(E*wr+am/max(ao,1e-3)*mix(vec3(ao),mb,.55)*rb)/PI;if(hk>=0){dl+=uSunE*cv*(1.-hsn.x)*max(0.,nl)*.095/PI;vec3 tr=exp(-hsn.y*vec3(150.,520.,820.))*vec3(1.,.55,.42);dl+=uSunE*cv*tr*(1.-hsn.x)*smoothstep(.0005,.0022,hsn.y)*max(0.,.25-nl)*g2.r*.55/PI;}
  if(uSSS>.5)oD=vec4(dl*pow(max(alb,vec3(1e-4)),vec3(.15))*fog.a,1);else c=alb*dl;
  float r2=ro*.60,fs=.026+.974*pow(1.-vh,5.);if(L>0.)c+=E*L*fs*(D(nh,ro*ro)*G(L,nv,ro)*.88+D(nh,r2*r2)*G(L,nv,r2)*.12);
  float a=ro*ro;vec2 xi=h22(gl_FragCoord.xy+float(uFrame&255)*3.7);float ph=6.283*xi.x,ct=sqrt((1.-xi.y)/(1.+(a*a-1.)*xi.y)),st=sqrt(1.-ct*ct);vec3 t=normalize(abs(n.y)<.99?cross(n,vec3(0,1,0)):vec3(1,0,0)),b=cross(n,t);vec3 r=reflect(rn,normalize(t*st*cos(ph)+b*st*sin(ph)+n*ct));if(dot(r,n)<=0.)r=reflect(rn,n);float so=smoothstep(-.35,.55,dot(r,bn)+(ao-.62)*1.1)*mix(.12,1.,smoothstep(-.35,.10,r.y));c+=reflectCity(P,n,r,ro,sv)*(.028+max(0.,.80-ro)*pow(1.-nv,5.))*so;}
 else if(m==7){vec3 T=octD(g2.gb);float lu=dot(alb,vec3(.3,.6,.1)),sg=mix(190.,70.,smoothstep(.04,.5,lu));float vis=hk>=0?exp(-max(0.,hsn.y-.0006)*sg)*cv:sv;float r1=mix(.26,.34,g2.r);vec3 bc=clamp(alb,vec3(.004),vec3(.96)),fn=normalize(mix(normalize(v-T*dot(v,T)),n,.55));
  /* brows and stubble are fine and dull, scalp hair shines */float dull=ro>.55?.22:ro>.5?.38:1.;c=uSunE*vis*hairLit(uSun,v,T,bc,r1,vis,0.)*2.4*dull;float ns=clamp((dot(fn,uSun)+1.)*.25,0.,1.);float l3=max(dot(bc,vec3(.3,.6,.1)),.004);c+=uSunE*sqrt(bc)*pow(bc/l3,vec3(1.-vis))*ns*vis/PI*mix(.42,.95,smoothstep(.1,.6,lu));
  vec3 amh=am;vec3 rh=reflect(rn,normalize(v-T*dot(v,T)+n*.35));c+=amh/PI*(bc*.95+sqrt(bc)*bc*.4)+sky(rh.y<0.?vec3(rh.x,-rh.y*.3,rh.z):rh,4.5)*(gIn?.006:.030)*ao*ao*dull*smoothstep(-.3,.4,rh.y);}
 else if(m==11){vec3 dn=octD(g2.gb);c=alb/PI*(uSunE*(hk>=0?mix(.21,1.,hsn.x)*cv:sv)*max(0.,dot(dn,uSun)*.80+.12)*smoothstep(-.15,.15,nl)+am);}
 else if(m==2){float lu=dot(alb,vec3(.3,.6,.1)),fk=smoothstep(.012,.10,lu)*(1.-smoothstep(.42,.60,lu));c=alb/PI*(E*L+am)*(1.-.45*fk);if(L>0.)c+=E*L*alb*fk*D(nh,.13)*G(L,nv,.42)*.75;vec3 fr=reflect(rn,n);c+=alb*fk*.42*ao*mix(am/PI/max(ao,.05),sky(vec3(fr.x,abs(fr.y),fr.z),3.6),.55*smoothstep(-.1,.35,fr.y));if(ro<.45)ro=.028;}
 else c=dif/PI*(E*L+am);
 if(m<5||m>=8){float a=ro*ro;if(m==4){a=max(a,.004);}vec3 F=F0+(1.-F0)*pow(1.-vh,5.);if(L>0.&&m!=5)c+=E*D(nh,max(a,.0035))*G(L,nv,ro)*L*F;
  vec3 Fr=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
  if(env>0.){vec3 r=reflect(rn,n);if(dot(r,n)<0.)r=reflect(r,n);/* paint is never a perfect mirror: a hair of blur keeps far window bands from drawing scratches on it */if((ro>.05||m==2)&&!gIn){vec2 xi=h22(gl_FragCoord.xy+float(uFrame&255)*3.7);/* wide rays only make brushed metal sparkle */if(m==3)xi.y*=.72;float ph=6.283*xi.x,aj=m==2?.016:m==4?a*.62:m==3?a*.36:a,ct=sqrt((1.-xi.y)/(1.+(aj*aj-1.)*xi.y)),stt=sqrt(1.-ct*ct);vec3 t=normalize(abs(n.y)<.99?cross(n,vec3(0,1,0)):vec3(1,0,0)),b=cross(n,t);vec3 hh=normalize(t*stt*cos(ph)+b*stt*sin(ph)+n*ct);r=reflect(rn,hh);if(dot(r,n)<=0.)r=reflect(rn,n);}
   if(m==4)r.y=abs(r.y);vec3 rc;if(m!=4&&!(gIn&&ro<.34&&n.y>.9)||!ssr(Q,r,am,rc)){rc=reflectCity(P,n,r,ro,sv);if(ro>.05&&uLN>0){float lk;vec3 ls_=ledSoft(P,n,rn,m==4?a*.62:a,vec3(h22(gl_FragCoord.xy*1.3+float(uFrame&255)*2.9),h12(gl_FragCoord.xy+float(uFrame&255)*4.1)),lk);rc=rc*(1.-lk)+ls_;}}if(m==3&&ro>.12){float l=dot(rc,vec3(.3,.6,.1)),k=.10+3.*dot(am,vec3(.3,.6,.1))/PI;if(l>k)rc*=(k+(l-k)*.25)/l;}if(m==2)Fr=vec3(.04)+.96*pow(1.-nv,5.);float so=m==11?smoothstep(.10,.62,ao)*mix(.25,1.,smoothstep(-.25,.15,r.y)):m==2||m==3||m==8?smoothstep(0.,.6,ao):mix(ao,1.,.6);if(m==1||m==10)c*=1.-Fr;c+=rc*Fr*so;}
  else if(!gIn){vec3 r=reflect(rn,n);float occ=clamp(dot(gi,vec3(1))/max(1e-3,dot(irr(n),vec3(1))),0.,1.);vec3 sk=mix(irr(vec3(0,1,0))*.12/PI+uSunE*.010,sky(vec3(r.x,abs(r.y),r.z),2.+ro*6.),smoothstep(-.12,.42,r.y));c+=mix(gi/PI,sk,occ*.7)*Fr*ao*(1.-ro*.55);}}
 if(m!=6&&m!=7&&m!=11)c+=g2.rgb;o=vec4(min(c,vec3(48))*fog.a+fog.rgb,1);if(any(isnan(o))||any(isinf(o)))o=vec4(0,0,0,1);}
`.replace('ZFIX',clip?'':'c.z=c.z*.5+.5;'));
// light that sinks into skin and comes out nearby: red travels farthest. Only for faces big enough to show it
const pSSS=prog('sss',FSQ,`
#include common
#include gread
uniform sampler2D tC;uniform float uPix;in vec2 uv;out vec4 o;void main(){ivec2 ip=ivec2(gl_FragCoord.xy);if(texelFetch(tC,ip,0).a<=0.)discard;vec3 P=rayOf(uv)*(uNear/texelFetch(tD,ip,0).r);float px=uPix*length(P)*1000.;const vec3 d=vec3(.78,.43,.28);const int N=16;float j=ign(gl_FragCoord.xy+float(uFrame&63)*5.588),a0=6.283*h12(gl_FragCoord.xy+float(uFrame&255)*1.7);vec3 S=vec3(0),W=vec3(0);
 for(int i=0;i<N;i++){float u=max(1.-(float(i)+j)/float(N),1e-4),g=1.+4.*u*(2.*u+sqrt(1.+4.*u*u)),n=pow(g,-1./3.),k=1.+g*n*n+n,r=3.*log(k/(4.*u))*d.r,an=a0+float(i)*2.39996;ivec2 q=ivec2(gl_FragCoord.xy+vec2(cos(an),sin(an))*r/px);vec4 s=texelFetch(tC,q,0);if(s.a<=0.)continue;vec3 X=rayOf((vec2(q)+.5)/uRes)*(uNear/texelFetch(tD,q,0).r);float r3=length(X-P)*1000.;vec3 w=(exp(-r3/d)+exp(-r3/(3.*d)))/d/((exp(-r/d.r)+exp(-r/(3.*d.r)))/d.r);S+=s.rgb*w;W+=w;}
 o=vec4(S/max(W,vec3(1e-4))*pow(max(texelFetch(tG0,ip,0).rgb,vec3(1e-2)),vec3(1.70)),0);}`);
/* what the next two share. The alpha of the finished picture remembers how far away each dot was, in steps of about 19 %, and behind the point how much of a thin line it is */
lib.hist=`
uniform sampler2D tC,tH,tV;uniform float uA;in vec2 uv;out vec4 o;
float far(float d){return d<=0.?63.:clamp(floor(log2(max(uNear/d,.5))*4.+4.),0.,62.);}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)));}
vec3 cr(vec2 u){vec2 p=u*uRes,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o2=w2/w12;vec2 a=(c-1.)/uRes,b=(c+o2)/uRes,d=(c+2.)/uRes;return max(vec3(0),(texture(tH,vec2(b.x,a.y)).rgb*w12.x*w0.y+texture(tH,vec2(a.x,b.y)).rgb*w0.x*w12.y+texture(tH,b).rgb*w12.x*w12.y+texture(tH,vec2(d.x,b.y)).rgb*w3.x*w12.y+texture(tH,vec2(b.x,d.y)).rgb*w12.x*w3.y)/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y));}
`;
const pTAA=prog('taa',FSQ,`
#include common
#include hist
uniform sampler2D tD;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float bd=0.;ivec2 bp=p;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float d=texelFetch(tD,p+ivec2(x,y),0).r;if(d>bd){bd=d;bp=p+ivec2(x,y);}}vec2 v=texelFetch(tV,bp,0).rg;if(bd<=0.)v=vec2(0);vec3 c=tm(texelFetch(tC,p,0).rgb),m=c,s=c*c;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;vec3 q=tm(texelFetch(tC,p+ivec2(x,y),0).rgb);m+=q;s+=q*q;}m/=9.;s=sqrt(max(vec3(0),s/9.-m*m));vec2 q=uv-v;if(uA>=1.||any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))){o=vec4(it(c),far(bd));return;}vec3 h=tm(cr(q));vec3 e=abs(h-m)/max(s*1.35,vec3(1e-4));float k=max(e.x,max(e.y,e.z));if(k>1.)h=m+(h-m)/k;float a=mix(uA,.22,sat(length(v*uRes)*.02));o=vec4(it(mix(h,c,a)),far(bd));}`);
// The same for a scene that was drawn smaller than the finished picture. uSz: its size, uJ: where its points lie this time, uUp: how much bigger the finished picture is
const pGrow=prog('grow',FSQ,`
#include common
#include gread
#include hist
uniform float uUp,uStill;uniform vec2 uSz,uJ;
void main(){vec2 X=uv*uSz+uJ;ivec2 p=ivec2(X),lim=ivec2(uSz)-1;vec2 f=X-vec2(p)-.5;float bd=0.;ivec2 bp=p;
 // the nine points around this spot: what they say about exactly this dot (c, close ones only), their smooth average (m) and spread (s)
 vec3 c=vec3(0),m=vec3(0),s=vec3(0);float cw=0.,mw=0.,near=0.,l[9];for(int i=0;i<9;i++){ivec2 k=ivec2(i%3,i/3)-1,t=clamp(p+k,ivec2(0),lim);float z=texelFetch(tD,t,0).r;if(z>bd){bd=z;bp=t;}vec3 q=tm(texelFetch(tC,t,0).rgb);l[i]=dot(q,vec3(.35,.45,.2));vec2 d=vec2(k)-f;float dd=dot(d,d),w=exp(-2.29*dd*uUp*uUp),g=exp(-1.1*dd);c+=q*w;cw+=w;near=max(near,w);m+=q*g;s+=q*q*g;mw+=g;}
 m/=mw;s=sqrt(max(vec3(0),s/mw-m*m));c=mix(m,c/max(cw,1e-4),sat(near*4.));
 // a thin line is brighter or darker than what lies on both sides of it. It is missed in some pictures, so it is remembered for a few
 float th=0.;for(int k=0;k<4;k++){float a=l[4]-l[k],b=l[4]-l[8-k];if(a*b>0.)th=max(th,min(abs(a),abs(b)));}float mt=floor(texelFetch(tG0,p,0).a*16.);/* what a window or the water mirrors has a motion of its own and is not remembered */bool gl=mt==1.||mt==4.;float L=gl?0.:sat(th*7.-.35)*sat(near*1.8);
 vec2 v=texelFetch(tV,bp,0).rg;if(bd<=0.){/* the sky turns with the camera */vec4 r=uPVP*vec4(rayOf(X/uSz)*1e5,1.);v=r.w>0.?uv-(r.xy/r.w*.5+.5):vec2(0);}
 float z=far(bd);vec2 q=uv-v;if(uA>=1.||any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))){o=vec4(it(m),z);return;}
 float ha=texelFetch(tH,ivec2(q*uRes),0).a,hz=floor(ha),K=abs(hz-z)<1.5&&!gl?max(0.,(ha-hz)/.9-.032):0.;/* once can be a glint, a line comes again */L=min(L,K+.34);
 vec3 h=tm(cr(q)),e=abs(h-m)/max(s*1.7+K*1.2,vec3(1e-4));float k=max(e.x,max(e.y,e.z));if(k>1.)h=m+(h-m)/k;
 /* what stands still on the screen, like the car, is put together from more pictures */float sp=length(v*uRes),a=mix(uA*mix(uStill,1.,sat(sp*.6)),.22,sat(sp*.02))*mix(.05,1.25,near);/* something nearer has just moved away from here */if(hz<z-1.5)a=max(a,.35);
 o=vec4(it(mix(h,c,a)),z+max(L,K)*.9);}`);
const pMB=prog('mblur',FSQ,`
#include common
/* uRush: the flight direction on the screen (x, y, depth) and how strongly the far city and the sky are drawn along with it; uCarZ: nothing nearer than the end of the car is. uFine: a second pass over the small gaps the first one leaves */
uniform sampler2D tC,tV,tD;uniform float uShut,uMax,uFine,uCarZ;uniform vec4 uRush;in vec2 uv;out vec4 o;
vec2 vel(vec2 q,float d){vec2 v=d<=0.?vec2(0):textureLod(tV,q,0.).rg*uShut;if(uRush.w>0.&&(d<=0.||uNear/d>uCarZ)){vec2 r=((q*2.-1.)*uRush.z-uRush.xy)*.5*uRush.w;float a=length(v*uRes),b=length(r*uRes);v+=r*(1.-smoothstep(0.,1.,a/max(b,1e-3)));}else if(uRush.w>0.)v*=.5/max(uShut,.5);return v;}
void main(){float d=textureLod(tD,uv,0.).r;vec2 v=vel(uv,d);float l=length(v*uRes);if(l<1.){o=texture(tC,uv);return;}v*=min(1.,uMax/l)*uFine;vec3 s=vec3(0);float w=0.,j=ign(gl_FragCoord.xy+float(uFrame&63)*3.+(1.-uFine)*17.)-.5;for(float i=-6.;i<=6.;i++){vec2 q=uv+v*(i+j)/13.;float dq=textureLod(tD,q,0.).r;vec2 vq=vel(q,dq);float k=dq>d*1.3&&length(vq*uRes)<l*.3?0.:1.;s+=texture(tC,q).rgb*k;w+=k;}o=vec4(w>0.?s/w:texture(tC,uv).rgb,1);}`);
const pAcc=prog('acc',FSQ,`uniform sampler2D tC;uniform float uW;out vec4 o;void main(){vec3 c=texelFetch(tC,ivec2(gl_FragCoord.xy),0).rgb;o=vec4(min(c,vec3(2600)),1)*uW;}`);
const pLay=prog('lay',FSQ,`uniform sampler2D tC;in vec2 uv;out vec4 o;void main(){o=texture(tC,uv);}`);
const pDown=prog('down',FSQ,`uniform sampler2D tC;uniform vec2 uPx;uniform float uTh;in vec2 uv;out vec4 o;vec3 s(float x,float y){return min(textureLod(tC,uv+vec2(x,y)*uPx,0.).rgb,vec3(400));}void main(){vec3 c=s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125;o=vec4(c,1);}`);
const pUp=prog('up',FSQ,`uniform sampler2D tC;uniform vec2 uPx;uniform float uK;in vec2 uv;out vec4 o;vec3 s(float x,float y){return textureLod(tC,uv+vec2(x,y)*uPx,0.).rgb;}void main(){o=vec4((s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/16.*uK,1);}`);
/* how bright the picture is on average is the same for every dot, so it is worked out once per corner */const pPost=prog('post',`
uniform sampler2D tL;uniform float uAE;out vec2 uv;flat out float vE;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,.5,1.);float lm=0.;for(int i=0;i<5;i++)for(int j=0;j<5;j++){vec2 q2=vec2(.1+.2*float(i),.08+.17*float(j));lm+=log(max(dot(textureLod(tL,q2,0.).rgb,vec3(.2126,.7152,.0722)),.02));}lm=exp(lm/25.);vE=mix(1.,clamp(pow(1.05/lm,.72),.55,3.2),uAE);}`,`
#include common
uniform sampler2D tC,tB;uniform float uExp,uBloom,uFade,uSharp,uGrain,uVig,uCon,uSat,uFr;in vec2 uv;flat in float vE;out vec4 o;
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
 float l=dot(v,vec3(.2126,.7152,.0722));v=pow(v,vec3(uCon));v=mix(v,v*v*(3.-2.*v),.22);l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*uSat;
 v=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;return max(vec3(0),v);}
void main(){vec2 px=1./uRes;vec3 c=texture(tC,uv).rgb;if(uSharp>0.){vec3 b=(texture(tC,uv+vec2(px.x,0)).rgb+texture(tC,uv-vec2(px.x,0)).rgb+texture(tC,uv+vec2(0,px.y)).rgb+texture(tC,uv-vec2(0,px.y)).rgb)*.25;vec3 hi=max(c,b)*1.5;c=clamp(c+(c-b)*uSharp,c*.6,hi);}vec2 q=uv-.5;/* the lens cannot quite keep the colours together at the edges when it is pulled this wide */if(uFr>0.){vec2 e=q*dot(q,q)*uFr;vec3 a=texture(tC,uv).rgb;c.r+=texture(tC,uv-e).r-a.r;c.b+=texture(tC,uv+e).b-a.b;c=max(c,vec3(0));}c=mix(c,texture(tB,uv).rgb,uBloom);c*=mix(1.,smoothstep(.95,.25,length(q*vec2(1.,.9))),uVig);c*=uExp*vE;c=agx(c);c+=(ign(gl_FragCoord.xy+float(uFrame&63)*7.1)-.5)/255.;float g=(h12(gl_FragCoord.xy+fract(uT)*917.)-.5)*uGrain;c+=g*(1.-c)*.5;o=vec4(c*uFade,1);}`);
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
let pv=null;
// all at once, or (the film tools) one sample at a time with a pause in between
export function frame(cam,o={}){if(R.soft)return R.soft(cam,o);const g=frameSteps(cam,o);while(!g.next().done);}
export function* frameSteps(cam,o={}){const N=o.samples||1,W=o.w||canvas.width,H=o.h||canvas.height,rs=N>1||o.film||!(R.rs<.99)?1:Math.max(.3,R.rs),t=rs<1?resize(Math.round(W*rs/2)*2,Math.round(H*rs/2)*2):resize(W,H),U=whole(W,H);const{w,h}=t;let first=!pv||o.cut;
  R.film=!!o.film;if(!shTex||shTex.w!==shSize()){if(shTex){for(const f of shF)f.del();freeTex(shTex)}shTex=tex(shSize(),shSize(),'DEPTH_COMPONENT32F',{d:NC,array:true,shadow:true});shF=[0,1,2,3].map(i=>fbo([],{tex:shTex,layer:i}))}
  for(let s=0;s<N;s++){t.n++;R.film=!!o.film;const c=typeof cam==='function'?cam((s+.5)/N,s,N):cam;if(R.onSample&&N>1)R.onSample((s+.5)/N,s,N);recenter(c.p);
    const j=t.j=[halton(t.n%256+1,2)-.5,halton(t.n%256+1,3)-.5];let q=c.q,p=c.p;const x=Q.rot(q,[1,0,0]),y=Q.rot(q,[0,1,0]),f=Q.rot(q,[0,0,-1]);
    if(c.ap&&N>1){const a=2*Math.PI*halton(s+1,3),r=Math.sqrt(halton(s+1,2))*c.ap;const tgt=V.mad(p,f,c.focus);p=V.mad(V.mad(p,x,r*Math.cos(a)),y,r*Math.sin(a));/* keep focus plane fixed */c.shear=[-r*Math.cos(a)/c.focus,-r*Math.sin(a)/c.focus]}else c.shear=[0,0];
    const asp=w/h,ty=Math.tan(c.fov/2);const P0=M.proj(c.fov,asp,NEAR,c.shear[0]/(ty*asp),c.shear[1]/ty),Pj=new Float32Array(P0);Pj[8]+=-j[0]*2/w*1;Pj[9]+=-j[1]*2/h;
    // proj[8] multiplies view z (negative), so the shift is the opposite sign on screen
    const vw=M.view(q),vp=M.mul(P0,vw),vpj=M.mul(Pj,vw);if(first){pv={vp,p};first=false}
    const jx=j[0]*2/w-c.shear[0]/(ty*asp)*0,ra=(ux,uy)=>{const nx=(ux*2-1),ny=(uy*2-1);const vx=(nx+Pj[8])*ty*asp,vy=(ny+Pj[9])*ty;return V.add(f,V.add(V.mul(x,vx),V.mul(y,vy)))};const r0=ra(0,0),rx=V.sub(ra(1,0),r0),ry=V.sub(ra(0,1),r0);
    const pix=2*ty/h;const sun=o.film&&N>1?(()=>{const a=2*Math.PI*halton(s+7,3),r=Math.sqrt(halton(s+7,2))*.0065;const z=R.sun,u=V.norm(V.cross(z,[0,1,0])),b=V.cross(u,z);return V.norm(V.mad(V.mad(z,u,r*Math.cos(a)),b,r*Math.sin(a)))})():R.sun;const keep=R.sun;R.sun=sun;shadowMats(p,f);R.sun=keep;
    Object.assign(globals,{uCam:p,uPCam:pv.p,uSun:R.sun,uSunE:sky.sunE,uVP:vpj,uVPn:vp,uPVP:pv.vp,uRes:[w,h],uT:o.time||0,uNight:R.night||0,uNear:NEAR,uFrame:t.n,uPix:/* fine detail is measured against the finished picture */pix*h/H,uBias:Math.log2(h/H),uDet:o.film?1.7:1,tSky:sky.tex,uSH:sky.sh,tHA:HA.H,tHB:HB.H,tAA:HA.A,tAB:HB.A,tSA:HA.cur,tSB:HB.cur,uOA:HA.o,uOB:HB.o,uRO:r0,uRX:rx,uRY:ry,uFogD:R.fog||1/7500,uWet:R.wet||0,tG0:t.g[0],tG1:t.g[1],tG2:t.g[2],tD:t.d,tSign:R.signs,tArt:R.prints});
    if(R.pre)for(const q of R.pre)q(p,f);
    // shadows
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.2,2);
    const nc=o.film?NC:QL.q.casc;for(let i=nc;i<NC;i++){R.cm[i]=new Float32Array(16);R.cm[i][12]=9;R.cm[i][15]=1}/* live, the two wide shadow maps change so little from one picture to the next that they take turns: the third every other frame, the widest every fourth */const K=R.keep||=[],fr=R.turn=(R.turn||0)+1,sk=sun.join();if(o.film||o.cut||R.keepSun!==sk||R.keepNC!==nc){K.length=0;R.keepSun=sk;R.keepNC=nc}for(let i=0;i<nc;i++){if(i>(R.lean?0:1)&&!o.film){const k=K[i];if(k&&(i===1?!(fr&1):i===2?fr&1:(fr&3)!==2)&&V.len(V.sub(p,k.p))<R.casc[i]*(R.lean?.2:.06)){R.cm[i]=k.m;continue}K[i]={m:R.cm[i],p:[...p]}}to(shF[i]);gl.clear(gl.DEPTH_BUFFER_BIT);const m=R.cm[i],Pn=planes(m),g={uVP:rel(m,p),uCam:p};const l=runs(drawCity('shadow',Pn,[0,0,0]),()=>1,GAP);gl.disable(gl.CULL_FACE);use(sWall,g);for(const k of l)if(k.wn){gl.bindVertexArray(k.wv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.wn)}use(sRoof,g);for(const k of l)if(k.in){gl.bindVertexArray(k.rv);gl.drawElements(gl.TRIANGLES,k.in,gl.UNSIGNED_INT,k.i0*4)}for(const q of R.parts)q.shadow&&(q.first?q.shadow(i,Pn,g,p,m):i&&q.shadow(i-1,Pn,g,p,m))}
    gl.disable(gl.POLYGON_OFFSET_FILL);if(R.hpass)R.hpass(p,sun);globals.uHSoft=o.film?1.7:2.6;globals.tSh=shTex;const sm=new Float32Array(64);R.cm.forEach((m,i)=>sm.set(m,i*16));globals.uSM=sm;globals.uCasc=R.casc;
    // g-buffer
    to(t.fG);gl.clearDepth(0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.GREATER);const Pn=planes(vp);const lb=drawCity('g',Pn,p);/* the nearest blocks one by one so that they hide the rest, the others in rings, each twice as far as the last */const lone=R.lean?120:400,lr=runs(lb,k=>k.d<lone?k.w0+1:-1-Math.floor(Math.log2(k.d/lone)/(R.lean?3:1)),GAP);
    for(const q of R.parts)q.draw&&q.first&&q.draw(Pn,p,pix);
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);for(const pw of pWalls){use(pw);for(const k of lr)if(k.wn){gl.bindVertexArray(k.wv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.wn)}}gl.disable(gl.CULL_FACE);
    const pn=R.film?420:170*QL.q.far;use(pPara);for(const k of runs(lb,k=>k.d<pn))if(k.wn){gl.bindVertexArray(k.wv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,16,k.wn)}use(pParaF);for(const k of runs(lb,k=>k.d>=pn&&k.d<(R.film?2600:1100*QL.q.far)))if(k.wn){gl.bindVertexArray(k.wv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,8,k.wn)}
    use(pRoof);for(const k of R.lean?runs(lb,()=>1,GAP):lr)if(k.in){gl.bindVertexArray(k.rv);gl.drawElements(gl.TRIANGLES,k.in,gl.UNSIGNED_INT,k.i0*4)}
    use(pGround);{/* they all lie in one buffer, side by side */let a=0,n=0;const put=()=>{if(n)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,a);n=0};if(R.city.gchunks.length)gl.bindVertexArray(R.city.gchunks[0].vao);for(const k of R.city.gchunks)if(vis(Pn,k.bb,p)){if(n&&a+n*4===k.io)n+=k.n;else{put();a=k.io;n=k.n}}put()}
    use(pCurb);for(const k of R.city.curbc){const b=k.bb;if(vis(Pn,b,p)&&Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[3]),Math.max(b[2]-p[2],0,p[2]-b[5]))<(R.lean?600:1500)){gl.bindVertexArray(k.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.n)}}
    use(pSea,{uBA:R.bA||new Float32Array(56),uBB:R.bB||new Float32Array(56),uBN:R.bN||0,uWN:R.film?25:QL.q.wave,uHov:R.hov?R.hov():[0,0,0,0]});gl.bindVertexArray(null);tri4();
    for(const q of R.parts)q.draw&&!q.first&&q.draw(Pn,p,pix);
    // traced light
    gl.disable(gl.DEPTH_TEST);const fi=t.n&1;to(t.fGF[fi]);use(pGI,{uGN:o.film?1:1});tri();
    const hot=N>1;to(t.fGI[fi]);use(pTemp,{tC:t.gi[2],tH:t.gi[1-fi],uA:hot?(s===0&&o.cut?1:.25):(o.cut?1:.06)});tri();let src=t.gi[fi],a=2;for(const st of(hot?[1,2]:[1,2,4])){to(t.fGI[a]);use(pAtr,{tC:src,uS:st});tri();src=t.gi[a];a=5-a}
    /* light spreads under the skin wherever a face fills enough of the picture to show it */const sss=!PHONE&&R.near&&R.near()?1:0;if(sss&&!t.dif){t.dif=tex(w,h,'RGBA16F',{near:true});t.all.push(t.dif);t.fLs=fbo([t.lit,t.dif]);t.fb.push(t.fLs)}to(sss?t.fLs:t.fL);use(pLight,{uSSS:sss,tGI:src,tFog:t.fg[fi],uSoft:o.film?.03:.07,uSpecQ:o.film?90:QL.q.spec,uAmb:R.amb??.86});tri();
    if(sss){to(t.fL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(pSSS,{tC:t.dif});tri();gl.disable(gl.BLEND)}
    // forward: glass, gas, sparks
    if(R.fwd.length){to(t.fLd);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.GREATER);gl.enable(gl.BLEND);for(const q of R.fwd)q(Pn,p,pix,t);gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST)}
    if(N>1){if(!t.acc){t.acc=tex(w,h,'RGBA32F',{near:true});t.all.push(t.acc);t.fA=fbo([t.acc]);t.fb.push(t.fA)}to(t.fA);if(s===0){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use(pAcc,{tC:t.lit,uW:1/N});tri();gl.disable(gl.BLEND)}
    pv={vp,p};if(N>1)yield s}
  /* from here on everything has the full size */globals.uRes=[W,H];let src;if(N>1){to(U.fS);use(pAcc,{tC:t.acc,uW:1});tri();src=U.sm}else{const a=U.n++&1;to(U.fH[a]);/* after a cut there is nothing to build on: the first pictures count more */U.age=o.cut||U.fresh?0:U.age+1;U.fresh=false;use(rs<1?pGrow:pTAA,{tC:t.lit,tH:U.hist[1-a],tV:t.g[3],uA:Math.max(.075,1/(U.age+1)),uStill:Math.max(.45,Math.min(1,1.25-U.age/50)),uSz:[w,h],uJ:t.j,uUp:W/w});tri();src=U.hist[a];const r=o.rush,rv=r?r.v:0;if(o.mblur!==0&&(N>1||QL.q.blur||rv>.02)){const m=globals.uVPn,d=r&&r.d||[0,0,1],c=k=>m[k]*d[0]+m[4+k]*d[1]+m[8+k]*d[2],g={tV:t.g[3],uShut:o.mblur||.5,uMax:rv?48+(Math.max(48,H*.072)-48)*rv:48,uFine:1,uCarZ:r?r.z:0,uRush:rv?[c(0),c(1),c(3),r.k*rv]:[0,0,0,0]};to(U.fS);use(pMB,g,{tC:src});tri();src=U.sm;/* the older of the two sheets has done its work by now: room for the second pass */if(rv>.02){to(U.fH[1-a]);use(pMB,g,{tC:src,uFine:.16});tri();src=U.hist[1-a]}}
   /* what flies along with the camera stays sharp: fire and light, drawn over the blurred city */const ov=R.over.filter(q=>q.on());if(ov.length){/* drawn on their own sheet, in the size of the scene, because only that has depth, and laid over the finished picture. Never into the sheet that the next frame builds on */if(src===U.hist[a]){to(U.fS);use(pAcc,{tC:src,uW:1});tri();src=U.sm}globals.uVP=globals.uVPn;globals.uRes=[w,h];to(t.fLd);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.GREATER);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const q of ov)q.draw(globals.uCam,2*Math.tan(cam.fov/2)/h);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);globals.uRes=[W,H];to(src===U.sm?U.fS:U.fH[1-a]);use(pLay,{tC:t.lit});tri();gl.disable(gl.BLEND)}}
  let b=src;for(let i=0;i<7;i++){to(t.fB[i]);use(pDown,{tC:b,uPx:[1/b.w,1/b.h]});tri();b=t.bl[i]}gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=5;i>=0;i--){to(t.fB[i]);use(pUp,{tC:t.bl[i+1],uPx:[1/t.bl[i+1].w,1/t.bl[i+1].h],uK:.92});tri()}gl.disable(gl.BLEND);
  to(null);use(pPost,{tC:src,tB:t.bl[0],tL:t.bl[6],uAE:o.ae??1,uExp:(o.exp||1)*.88,uBloom:o.bloom??.014,uFade:o.fade??1,uSharp:N>1?.18:.35+.3*(W/w-1),uGrain:o.grain??.018,uVig:o.vig??.55,uFr:o.fringe||0,uCon:o.con??R.con??1.42,uSat:o.sat??R.sat??1.20});tri();o.cut=false}
const tri4=()=>{gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
