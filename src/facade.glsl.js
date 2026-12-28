// The skin of every building. Each front is a carved relief: a height function that a ray is marched through,
// so columns, capitals, hoods, sills, sashes and shop doors have real depth, real shadows and real edges.
import{lib}from'./gl.js';
lib.wallvs=`
layout(location=0) in vec4 a0;layout(location=1) in uvec4 i1;layout(location=2) in uvec4 i2;
#define a2 vec4(i2)
#define a1 vec4(i1)

#define OFF .12
`;
export const WALL_VS=`
#include common
#include palette
#include wallvs
out vec3 vP;out float vu;flat out vec4 fT;flat out vec4 fA;flat out vec4 fB;
void main(){vec2 p0=a0.zw,p1=a0.xy,d=p1-p0;float L=length(d);d/=max(L,1e-4);vec2 n=vec2(-d.y,d.x);float s=float(gl_VertexID&1),t=float(gl_VertexID>>1);
 vec2 q=mix(p0-d*OFF,p1+d*OFF,s)+n*OFF;float y0=a1.x*.1,ya=mix(a1.z,a1.y,s)*.1;float ph=0.;
 #ifdef PARA
 ph=parH(a1.w/65535.*97.);
 #endif
 vP=vec3(q.x,t>.5?ya+ph:max(0.,y0-.05),q.y);vu=mix(-OFF,L+OFF,s);fT=vec4(d,n);fA=vec4(L,y0,min(a1.y,a1.z)*.1,a1.w);fB=a2;gl_Position=uVP*vec4(vP-uCam,1.);}
`;
// how a building is laid out. src/life.js repeats these numbers so that objects land on real windows
lib.style=`
float yr=0.;vec2 gc;float seed,L,Y0,Y1,G,fh,mg,cw,nb,bw,ww,wh,sl,rec,arch,pier,pierH,r1,r2,r3,r4,shf;int st,ty,sub,grp,hood,sash,belt,nbase,mt,gid;bool shop,front0,quo,corb,iron,dent;vec3 cW,cT,cF,cS,cB;
void describe(){r1=h11(seed+.3);r2=h11(seed*1.9+4.1);r3=h11(seed*2.7+8.7);r4=h11(seed*4.3+2.9);float r=h11(seed*7.13+1.7);
 cW=wallCol(st,seed);mt=0;arch=0.;pier=0.;pierH=.05;belt=0;rec=.19;G=3.6;hood=0;sash=0;grp=0;shf=0.;nbase=0;quo=corb=iron=dent=false;sub=0;cS=cW*.8;cB=mix(vec3(.46,.42,.35),vec3(.55,.52,.46),r3);
 cT=r3<.45?vec3(.50,.455,.375):r3<.62?vec3(.60,.57,.50):r3<.76?cW*.72:r3<.88?vec3(.30,.20,.15):vec3(.36,.355,.33);
 cF=r2<.34?vec3(.60,.59,.555):r2<.62?vec3(.028,.030,.032):r2<.72?vec3(.055,.085,.065):r2<.84?vec3(.135,.095,.065):r2<.92?vec3(.16,.045,.035):vec3(.27,.28,.29);
 if(st==0){bw=1.8;ww=.98;sl=.72;wh=min(fh-1.2,2.);hood=r1<.16?1:r1<.42?2:r1<.54?3:r1<.68?4:r1<.86?5:6;if(hood==5)arch=r2<.55?.34:.92;corb=r2>.42;belt=r3<.4?1:99;quo=r4<.24;dent=r4>.55;if(r4>.40&&r4<.70){grp=2;shf=.20;}sash=r3>.6?1:0;G=shop?4.2:3.4;}
 else if(st==1){bw=1.95;ww=1.06;sl=.5;wh=min(fh-.95,2.3);hood=r1<.35?2:r1<.6?3:r1<.8?4:5;if(hood==5)arch=.92;corb=r2>.3;cT=cW*1.10;mt=r1<.62?2:0;G=2.6;belt=99;quo=r4<.2;dent=true;sash=r3>.5?1:0;}
 else if(st==2){bw=2.45;ww=1.14;sl=.78;wh=1.72;hood=r1<.35?1:r1<.55?6:0;belt=r2<.4?4:99;rec=.16;G=4.2;nbase=r4<.7?2:1;quo=r4>.35&&r4<.75;dent=r3<.5;grp=r1<.4?2:r1<.7?3:0;shf=grp==2?.32:grp==3?.24:0.;sash=r3>.45?2:0;}
 else if(st==3){iron=r2<.46;if(iron){bw=1.62+.36*r1;ww=bw-.4;sl=.62;wh=fh-1.24;rec=.44;mt=4;belt=0;G=4.6;arch=r3<.3?.30:r3<.42?.9:0.;sash=0;cW=r1<.40?mix(vec3(.52,.49,.42),vec3(.62,.60,.54),r4):r1<.62?vec3(.40,.41,.40):r1<.74?vec3(.055,.075,.066):r1<.84?vec3(.030,.030,.032):r1<.92?vec3(.30,.24,.17):vec3(.23,.075,.055);cT=cW;cF=r4<.5?cW*.7:vec3(.03);}
  else{bw=mix(2.7,3.7,r1);ww=bw-.78;sl=.55;wh=fh-1.15;pier=.60;pierH=.07;belt=0;if(r3<.35)arch=r4<.5?.24:.55;rec=.30;mt=r3<.55?1:0;if(dot(cW,vec3(.33))<.35)mt=0;G=4.6;cT=mix(cW,vec3(.56,.52,.44),.75);sash=r4<.4?3:4;cS=mt==0?cT:cW*.97;nbase=1;}}
 else if(st==4){bw=1.95;ww=1.16;sl=.85;wh=min(fh-1.35,2.05);pier=.52;pierH=.10;rec=.26;mt=1;belt=r2<.35?5:99;G=5.6;cT=cW*1.03;grp=r4<.5?2:0;shf=grp==2?.0:0.;nbase=3;sash=r3>.7?2:0;cS=r1<.30?vec3(.075,.070,.062):r1<.52?vec3(.105,.135,.115):cW*.90;}
 else if(st==5){bw=3.3;ww=2.0;sl=.82;wh=1.52;rec=.10;G=3.5;sash=5;cF=r2<.6?vec3(.50,.50,.49):vec3(.05);nbase=0;}
 else if(st==6){sub=r<.35?0:r<.6?(r4<.5?1:3):r<.8?2:4;bw=sub==1?2.9:sub==3?2.3:sub==2?1.6:1.52;mt=3;G=5.5;sash=6;rec=.05;pier=.09;pierH=.10;cF=vec3(.03);cT=r<.35?vec3(.050,.044,.038):vec3(.40,.40,.39);cS=sub==0?vec3(.040,.038,.036):sub==3?vec3(.030,.030,.032):cW;
  if(sub==1){pier=.62;pierH=.0;rec=.50;sl=.0;ww=bw-.62;wh=fh-.72;}else if(sub==3){pier=.78;pierH=.08;rec=.30;sl=1.0;ww=bw-.78;wh=fh-1.0;}else if(sub==2){pier=.07;pierH=-.03;rec=.13;sl=1.05;ww=bw-.05;wh=fh-1.95;mt=r4<.5?0:2;}else if(sub==4){pier=.0;rec=.09;sl=.92;ww=bw-.42;wh=fh-1.72;}else{sl=mix(.75,1.0,r1);ww=bw-.06;wh=fh-sl-.12;}}
 else if(st==7){sub=int(floor(r4*4.));bw=1.6;ww=1.545;sl=.04;wh=fh-.09;rec=.035;pier=sub==2?.10:.06;pierH=sub==2?.12:.03;mt=3;G=6.;sash=6;cT=mix(vec3(.10,.11,.12),vec3(.45),r3);cF=cT;cS=cT*.7;belt=0;}
 else if(st==8){bw=2.8;ww=1.35;sl=.9;wh=1.35;rec=.12;G=3.2;sash=0;cF=vec3(.42,.42,.41);belt=r1<.4?3:0;cT=vec3(.40,.385,.355);}
 else if(st==11){sub=int(yr+.5);bw=2.86;sash=1;cF=vec3(.052,.056,.046);cT=cW*1.04;cB=cW*.97;cS=cW*.94;mt=2;rec=sub==0?.46:sub==2?.40:.30;ww=sub==0?1.62:sub==3?.95:1.34;wh=sub==0?2.55:sub==3?1.35:2.18;sl=sub==0?.78:sub==3?1.0:.82;G=sub==0?6.:Y0;}
 else if(st==9){bw=3.7;ww=1.6;sl=1.05;wh=fh-1.7;rec=.36;arch=r1<.6?.95:0.;hood=arch>0.?5:r1<.8?3:2;corb=true;mt=r3<.62?1:0;belt=1;G=4.4;quo=true;dent=true;nbase=1;sash=2;}
 else{bw=4.6;ww=3.1;sl=1.35;wh=1.95;rec=.22;G=4.6;arch=.20;hood=5;sash=3;belt=99;cT=cW*.9;pier=0.;cF=vec3(.06,.075,.065);}
 if(ty==1&&st<5){bw=2.7;ww=.92;sl=.85;wh=1.58;hood=r1<.5?1:6;arch=0.;pier=0.;belt=0;mt=0;rec=.15;G=fh;quo=corb=iron=dent=false;grp=0;shf=0.;nbase=0;sash=0;if(st!=0||r2<.7)cW=mix(vec3(.190,.090,.066),vec3(.37,.285,.21),step(.55,r2))*(.85+.3*r3);}
 if(ty==2){mt=0;bw=3.4;ww=.8;sl=1.;wh=1.2;rec=.14;hood=1;pier=0.;belt=0;arch=0.;G=fh;quo=corb=iron=dent=false;grp=0;shf=0.;nbase=0;sash=0;cW=r1<.5?vec3(.180,.082,.062)*(.8+.45*r3):r1<.72?vec3(.44,.34,.24)*(.85+.3*r3):r1<.88?vec3(.50,.48,.44)*(.8+.3*r3):vec3(.29,.17,.13);}
 mg=.32;nb=max(1.,floor((L-2.*mg)/bw+.4));cw=(L-2.*mg)/nb;if(st==11){mg=0.;nb=max(1.,floor(L/bw+.4));cw=L/nb;}if(L<(st==11?1.7:2.1)||Y1-Y0<2.6)nb=0.;ww=min(ww*max(1.,cw/bw*.96),cw-.12);if(iron)ww=cw-.40;front0=ty==0&&Y0<1.;}
vec2 cellI(vec2 p){return vec2(floor((p.x-mg)/cw),p.y<G?-1.:floor((p.y-G)/fh));}
bool hasWin(vec2 c){if(c.x<0.||c.x>=nb||c.y<0.)return false;float a=G+c.y*fh;if(a+sl<Y0+.25||a+sl+wh>Y1-.55)return false;if(ty==2)return h12(c+seed*13.)<.05&&h11(seed*3.3)<.6;if(ty==1&&st<5)return h12(vec2(c.x,seed*7.))>.18;return true;}
// pairs and triplets: windows lean towards each other
float lean(float x){return grp==2?(mod(x,2.)<.5?shf:-shf):grp==3?(1.-mod(x,3.))*shf:0.;}
vec4 opening(vec2 c){float w=ww,s=sl,h=wh,cr=h12(vec2(c.x*3.1,seed*5.)),x=mg+(c.x+.5)*cw+(ty==0?lean(c.x):0.),y=G+c.y*fh;
 if(st==2&&ty==0&&grp!=3){if(cr<.22)w=min(cw-.35-2.*shf,1.95);else if(cr>.90){w=.62;s=sl+.45;h=1.05;}}
 if(st==5&&cr<.33)w=min(cw-.5,ww*1.35);
 if(ty==1&&st<5&&cr>.8){w=.6;s=sl+.4;h=1.;}
 if(st==4&&c.y<2.)h=min(fh-.9,h+.4);
 if(st==1&&ty==0&&c.y<.5)h=min(fh-.55,h+.35);
 return vec4(x-w*.5,y+s,x+w*.5,y+s+h);}
`;
lib.wallmat=`
// ---- brick, stone, stucco, panels and paint, all procedural
void mat(vec2 p,int m,vec3 b,float px,out vec3 c,out vec2 dn,out float ro){dn=vec2(0);ro=.88;c=b;
 if(m==0){vec2 bs=vec2(.215,.074),q=p/bs;q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q);vec2 e=min(f,1.-f)*bs;float md=min(e.x,e.y);float v=h12(i+seed*91.),v2=h12(i*1.7+seed*37.);float vd=1.-.6*smoothstep(.004,.04,px);vec3 k=b*(1.+(v-.5)*.42*vd);k=mix(k,b*vec3(.60,.55,.56),step(.93,v2)*vd);k=mix(k,b*vec3(1.24,1.12,1.),step(v2,.08)*vd);k*=1.+(h12(floor(q*vec2(.25,.5))+seed)-.5)*.10;float mm=smoothstep(.0035,.0075,md);vec3 mo=mix(vec3(.42,.39,.35),b*1.35,.45);vec3 dt=mix(mo*.85,k,mm);float fd=1.-smoothstep(.012,.042,px);c=mix(b*.95,dt,fd);
  if(md<.0085&&fd>0.){dn=(e.x<e.y?vec2(f.x<.5?-1.:1.,0):vec2(0,f.y<.5?-1.:1.))*.55*fd;}dn+=(vec2(vn(p*140.),vn(p*140.+9.))-.5)*.25*fd;ro=.9;}
 else if(m==1){vec2 bs=vec2(1.05,.5),q=p/bs;q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),f=fract(q);vec2 e=min(f,1.-f)*bs;float md=min(e.x,e.y);float v=h12(i+seed*51.);float fd=1.-smoothstep(.03,.12,px);c=b*(.88+.20*v)*mix(vec3(1),vec3(1.03,1.,.95),h12(i+3.))*(1.-.35*fd*(1.-smoothstep(.003,.010,md)));c*=.92+.12*vn(p*9.)+.05*vn(p*37.);if(md<.012&&fd>0.)dn=(e.x<e.y?vec2(f.x<.5?-1.:1.,0):vec2(0,f.y<.5?-1.:1.))*.5*fd;dn+=(vec2(vn(p*60.),vn(p*60.+9.))-.5)*.10*fd;ro=.78;}
 else if(m==2){c=b*(.88+.12*vn(p*2.3)+.10*vn(p*11.)+.04*vn(p*41.));dn=(vec2(vn(p*45.),vn(p*45.+5.))-.5)*.12*(1.-smoothstep(.02,.1,px));ro=.85;}
 else if(m==4){float w=vn(p*3.1+seed),k=vn(p*17.);c=b*(.93+.09*w)*(1.-.10*smoothstep(.62,.8,vn(p*vec2(6.,1.3)+seed)));float chip=smoothstep(.80,.84,vn(p*13.+seed)*.6+vn(p*41.)*.4)*(1.-smoothstep(.01,.05,px));c=mix(c,vec3(.13,.055,.03),chip*.85);dn=(vec2(vn(p*30.),vn(p*30.+5.))-.5)*.07*(1.-smoothstep(.01,.05,px));ro=.42+.2*k;}
 else{vec2 bs=vec2(cw,fh),q=(p-vec2(mg,G))/bs,f=fract(q);vec2 e=min(f,1.-f)*bs;float md=min(e.x,e.y);c=b*(.95+.09*h12(floor(q)+seed))*(1.-.5*(1.-smoothstep(.006,.014,md)));ro=.42;}}
`;
export const WALL_FS=`
#include gbuf
#include palette
#include style
in vec3 vP;in float vu;flat in vec4 fT;flat in vec4 fA;flat in vec4 fB;
uniform sampler2D tSign,tArt;uniform float uPix,uDet;
// ---- relief: metres in front of the wall plane; gid says what the surface is
// 0 wall 1 trim 3 glass 4 window frame 5 iron or pier 6 panel under a window 7 base stone 8 metal 9 grille 10 shutter 11 shop sign 12 door 13 shop glass 14 shop frame 15 pipe
float bx(vec2 q,vec2 b){vec2 d=abs(q)-b;return -max(d.x,d.y);}
float mould(float v){return v<0.||v>1.?0.:v<.25?.38+.6*v:v<.5?.56:v<.78?.56+.44*sqrt(max(0.,1.-pow((.78-v)*3.57,2.))):1.;}
float winH(vec2 m,float hw,float hh,float top){float e=min(min(hw-abs(m.x),m.y),top-m.y),z=-rec;gid=4;
 if(sash==6){if(e<.028)return z+.02;if(sub==1&&abs(m.x)<.03)return z+.03;gid=3;return z;}
 if(e<.050)return z+.045;
 if(sash<=2){float my=hh*.5;bool up=m.y>my;float q=up?0.:-.035,e2=up?min(e-.05,m.y-my+.018):min(e-.05,my+.018-m.y);if(hw>.8&&abs(m.x)<.075)return z+.035;if(e2<.042)return z+q;if(sash==1&&abs(m.x)<.012)return z+q-.004;
  if(sash==2&&up){vec2 g=vec2(hw>.8?6.:3.,2.),f=(.5-abs(fract(vec2((m.x+hw)/(2.*hw),(m.y-my)/max(.1,hh-my))*g)-.5))*vec2(2.*hw,hh-my)/g;if(min(f.x,f.y)<.011)return z+q-.004;}gid=3;return z+q-.028;}
 if(sash==3){vec2 g=vec2(max(2.,floor(2.*hw/.46+.5)),max(3.,floor(hh/.52+.5))),u=vec2(m.x+hw,m.y)/vec2(2.*hw,hh)*g,f=(.5-abs(fract(u)-.5))*vec2(2.*hw,hh)/g;float w=.012;vec2 k=abs(vec2(m.x,m.y-hh*.62))-vec2(hw*.46,hh*.17);if(abs(max(k.x,k.y))<.022)return z+.02;if(min(f.x,f.y)<w)return z;gid=3;return z-.02;}
 if(sash==4){float t=hh*.74,s=hw*.50;if(abs(m.y-t)<.045)return z+.04;if(abs(abs(m.x)-s)<.045)return z+.035;if(m.y<t&&abs(m.x)>s&&abs(m.y-t*.5)<.025)return z;gid=3;return z-.03;}
 float a=m.x+hw,w=2.*hw;if(abs(a-w*.36)<.03||w>2.4&&abs(a-w*.70)<.03)return z+.02;if(m.y<.44&&a>w*.38&&h12(gc+seed)<.5){gid=9;return z+.045-.02*step(.5,fract(m.y*22.));}gid=3;return z-.02;}
// a cast-iron front: columns with capitals, panels, and a cornice at every floor
float ironH(vec2 p){vec2 c=cellI(p);gc=c;float fy=p.y-G-c.y*fh,x=p.x-mg-c.x*cw,pb=min(x,cw-x),k=c.x+(x>cw*.5?1.:0.);gid=5;bool big=mod(k,4.)<.5||k<.5||k>nb-.5;float en=fh-.62,R=.165;
 if(c.x<0.||c.x>=nb){return mod(fy,.62)<.03?-.01:.02;}
 if(fy>en){float v=(fy-en)/.62;if(v<.20)return .015+.018*step(.5,v*5.);float br=pb<.085?1.:0.;if(v<.62){if(br>.5)return .03+.085*smoothstep(.20,.60,v);float pn=bx(vec2(x-cw*.5,(v-.41)*.62),vec2(cw*.5-.20,.085));return pn>0.?(pn<.022?.022:-.012+.02*smoothstep(.05,.0,abs(length(vec2(x-cw*.5,(v-.41)*.62))-.05))):.004;}if(v<.72)return br>.5?.115:fract(x/.145)<.56?.058:.008;return .066+.054*mould((v-.72)/.28);}
 if(fy<sl){if(fy>sl-.09)return .045;if(pb<R+.06)return .035;float pn=bx(vec2(x-cw*.5,fy-(sl-.09)*.5),vec2(cw*.5-R-.15,(sl-.09)*.5-.09));return pn>0.?(pn<.025?-.03:-.075):-.05;}
 float H=en-sl,y=fy-sl,u=y/H;
 if(big){float w=.27;if(pb<w){float pn=bx(vec2(pb*.0,0.)+vec2(0.,y-H*.5),vec2(w-.09,H*.5-.22));float ins=min(w-.085-pb,pn+.0);if(y<.16||y>H-.18)return .055;return ins>0.?(ins<.02?.03:-.005):.04;}}
 else{if(y<.13){if(pb<R+.055)return .02;}else if(y>H-.09){if(pb<R+.07)return .035;}
  else{float r=R*(1.-.13*u);if(y<.22)r=R*(1.12+.10*sin((y-.13)*34.));else if(y>H-.42){float t=(y-(H-.42))/.33;r=t<.12?R*1.02:R*(.88+.46*t*t);}else if(abs(y-H*.34)<.035)r=R*1.08;if(pb<r){float d=sqrt(r*r-pb*pb);if(y>.22&&y<H-.42)d-=.010*(.5+.5*cos(asin(pb/r)*14.));else if(y>H-.37)d-=.020*(.5+.5*cos(asin(clamp(pb/r,0.,1.))*7.+sin(y*30.)*.8))*step(y,H-.10);return d-R+.02;}}}
 float hw=cw*.5-(big?.20:R*.72),top=H;vec2 m=vec2(x-cw*.5,y);if(arch>0.){float q=m.x/max(hw,.01),ry=min(hw*arch,H*.4);top=H-ry+ry*sqrt(max(0.,1.-q*q));if(y>top)return -.16;}
 if(abs(m.x)<hw)return winH(m,hw,H,top);return -rec+.10;}
// piers from base to top with sunk panels between the floors: lofts and stone office towers
float pierHt(vec2 p){vec2 c=cellI(p);gc=c;vec4 o=opening(c);bool w=hasWin(c);float fy=p.y-G-c.y*fh,x=p.x-mg-c.x*cw,pb=min(x,cw-x),k=c.x+(x>cw*.5?1.:0.);float ty_=Y1-p.y;
 bool major=st==4&&(grp==2?mod(k,2.)<.5:mod(k,3.)<.5);float pw=pier*.5*(st==4?(major?1.28:grp==2?.52:.80):1.);if(c.x<0.||c.x>=nb)pb=0.;
 if(pb<pw){gid=5;float h=pierH*(st==4&&!major?.55:1.);if(st==4&&major&&pw-pb<.07)h-=.035;if(st==3){float q=pw-pb;if(ty_<1.7&&ty_>.9)return h+.045*mould(1.-(ty_-.9)/.8);if(q>.10&&q<.13&&fy>.3&&fy<fh-.3)h-=.02;}if(p.y<Y0+.9)h+=.02;return h;}
 vec2 m=vec2(p.x-(o.x+o.z)*.5,p.y-o.y);float hw=(o.z-o.x)*.5,hh=o.w-o.y,top=hh;if(arch>0.){float ry=hw*arch;top=hh-ry+ry*sqrt(max(0.,1.-m.x*m.x/(hw*hw)));}
 if(w&&abs(m.x)<hw&&m.y>0.&&m.y<top)return winH(m,hw,hh,top);
 if(w&&m.y<=0.&&m.y>-.13&&abs(m.x)<hw+.05){gid=1;return -.01;}
 if(arch>0.&&w&&m.y>hh*.5&&m.y<hh+.02){gid=0;return -.02;}
 // sunk panel between two floors
 float a=m.y>0.?m.y-hh:fh-hh+m.y,H=fh-hh;gid=6;if(!w&&c.y>=0.&&Y1-p.y<2.4){gid=0;float z=ty_;return z<.9&&z>.78?.05:z>1.2&&z<1.36?.05:0.;}
 vec2 q=vec2(m.x,a-(H-.13)*.5);float e=bx(q,vec2(hw+.02,(H-.13)*.5));float b=-.09;if(e<.05)return b+.025;
 if(r3<.28)return b-.012+.022*abs(cos(m.x*(3.1416*floor(hw*2./.16)/(2.*hw))));
 if(r3<.46){float d=abs(q.x)/hw+abs(q.y)/(H*.5);return b+(d<.42?.022:d<.52?-.01:0.);}
 if(r3<.64){float z=abs(fract(q.x/.34)-.5)*.34;return b+.02*step(.5,fract((q.y+z)*5.5));}
 if(r3<.78){float d=length(q/vec2(1.,1.));return b+(d<.10?.03:d<.13?0.:d<.16?.02:0.)+(abs(q.x)>hw-.16&&abs(q.x)<hw-.11?.015:0.);}
 return b;}
// curtain walls and post-war grids
float glassH(vec2 p){vec2 c=cellI(p);gc=c;float fy=p.y-G-c.y*fh,x=p.x-mg-c.x*cw,pb=min(x,cw-x);if(c.x<0.||c.x>=nb){gid=5;return pierH>0.?pierH:0.;}
 float pw=pier*.5;if(st==7&&sub==1&&(fy<.09||fy>fh-.05)){gid=8;return .115;}
 if(pw>0.&&pb<pw){gid=sub==1&&st==6||sub==3&&st==6?5:8;if(st==6&&sub==0)return pb<.012?pierH-.02:pierH;if(st==6&&sub==3&&pw-pb<.05)return pierH-.05;return pierH;}
 if(st==6&&sub==1){if(fy>fh-.72){gid=5;return pierH;}}
 vec4 o=opening(c);bool w=hasWin(c);vec2 m=vec2(p.x-(o.x+o.z)*.5,p.y-o.y);float hw=(o.z-o.x)*.5,hh=o.w-o.y;
 if(w&&abs(m.x)<hw&&m.y>0.&&m.y<hh){if(sub==4&&st==6){vec2 k=abs(vec2(m.x,m.y-hh*.5))-vec2(hw,hh*.5)+.13;if(length(max(k,0.))>.13){gid=0;return 0.;}}return winH(m,hw,hh,hh);}
 if(st==6&&sub==0){gid=6;return -.045+(abs(fy-(sl-.04))<.04||fy<.05?.03:0.);}
 if(st==6&&sub==3){gid=6;return -.22;}
 if(st==7){gid=8;return .0;}
 gid=0;if(st==6&&sub==4){float e=min(min(x,cw-x),min(fy,fh-fy));return e<.012?-.03:.0;}if(st==6&&sub==2&&(m.y<=0.&&m.y>-.07||m.y>=hh&&m.y<hh+.06)){gid=1;return .03;}return 0.;}
// masonry with hoods, sills, quoins and belt courses
float brickH(vec2 p){vec2 c=cellI(p);gc=c;vec4 o=opening(c);bool w=hasWin(c);float hw=(o.z-o.x)*.5,hh=o.w-o.y;vec2 m=vec2(p.x-(o.x+o.z)*.5,p.y-o.y);float top=hh,ry=hw*arch;if(arch>0.)top=hh-ry+ry*sqrt(max(0.,1.-m.x*m.x/(hw*hw)));
 if(w&&abs(m.x)<hw&&m.y>0.&&m.y<top)return winH(m,hw,hh,top);
 float h=0.,ax=abs(m.x),y=m.y-hh;gid=0;bool front=ty==0,base=front&&c.y<float(nbase)&&Y0<2.;
 if(base){gid=7;float row=floor(p.y/.46),yy=mod(p.y,.46),xx=mod(p.x+.55*mod(row,2.),1.1);h=min(yy,.46-yy)<.018||min(xx,1.1-xx)<.013?-.024:.014;}
 if(quo&&!base){float xe=min(p.x,L-p.x),row=floor(p.y/.44),q=mod(row,2.)<.5?.36:.60;if(xe<q){float yy=mod(p.y,.44);gid=1;h=min(yy,.44-yy)<.016||q-xe<.0?.0:.038;}}
 if(w){if(m.y<=0.&&m.y>-.125&&ax<hw+.11){gid=1;return m.y>-.05?.105:.080;}
  if(corb&&m.y<=-.125&&m.y>-.36&&abs(ax-hw+.05)<.06){gid=1;return .080*smoothstep(-.37,-.14,m.y);}
  if(hood==1){if(y>=0.&&y<.23&&ax<hw+.12){gid=1;return .030;}}
  else if(hood==2){if(y>=.16&&y<.34&&ax<hw+.24){gid=1;return .035+.082*mould((y-.16)/.18);}if(y>=-.02&&y<.16&&ax<hw+.15){gid=1;return .035+(ax<hw-.1&&abs(y-.07)<.035?.015*step(.5,fract(m.x*7.)):0.);}if(ax>hw+.015&&ax<hw+.155&&y>-.42&&y<.16){gid=1;return .030+.075*smoothstep(-.42,.10,y);}}
  else if(hood==3){float q=hw+.24;if(y>=.10&&y<.20&&ax<q){gid=1;return .035+.07*mould((y-.10)/.10);}if(y>=-.02&&y<.10&&ax<hw+.13){gid=1;return .03;}float t=(1.-ax/q)*.44;if(y>=.20&&y<.20+t+.09&&ax<q){gid=1;return y>.20+t-.03?.112:.030+.03*step(length(vec2(m.x,(y-.30)*1.3)),.09);}}
  else if(hood==4){float q=hw+.22,t=.30*sqrt(max(0.,1.-ax*ax/(q*q)));if(y>=.06&&y<.15&&ax<q){gid=1;return .035+.07*mould((y-.06)/.09);}if(y>=-.02&&y<.06&&ax<hw+.12){gid=1;return .03;}if(y>=.15&&y<.15+t+.07&&ax<q){gid=1;return y>.15+t-.04?.11:.026;}}
  else if(hood==5){float b=hh-ry,k=length(vec2(m.x/hw,(m.y-b)/max(ry,.02)))-1.,d=k*mix(ry,hw,smoothstep(.3,1.,ax/hw));if(ax<.095+.10*max(0.,y)&&y>-.02&&y<.36){gid=1;return .108;}if(m.y>b&&d<.20){gid=st==10?2:1;return st==10?.02:.026+.06*mould(d/.20);}if(m.y<=b&&m.y>b-.10&&ax<hw+.20&&ax>=hw){gid=1;return .07;}}
  else if(hood==6){if(ax<.08+.12*y&&y>=0.&&y<.38){gid=1;return .055;}if(y>=0.&&y<.33&&ax<hw+.05+.38*y){gid=2;return .012;}}
  // carved panel under the sill
  if(front&&st==2&&mod(c.y,4.)<.5&&m.y<-.30&&m.y>-.86&&ax<hw-.05){gid=1;float e=bx(vec2(m.x,m.y+.58),vec2(hw-.05,.28));float d=length(vec2(m.x,m.y+.58));return e<.05?.045:d<.12?.05:abs(d-.18)<.02?.035:.015;}}
 if(front&&belt>0&&c.y>=0.){float fy=p.y-G-c.y*fh;float n=c.y;if(fy>fh*.5){fy-=fh;n+=1.;}bool on=n<.5||(belt<90&&mod(n,float(belt))<.5)||(nbase>0&&abs(n-float(nbase))<.5&&Y0<2.);if(on&&G+n*fh>Y0+.1&&G+n*fh<Y1-1.){if(fy>-.13&&fy<.13){gid=1;return .030+.075*mould((fy+.13)/.26);}if(dent&&fy<=-.13&&fy>-.27){gid=1;return fract(p.x/.17)<.55?.062:.012;}}}
 if(st==10&&front){vec2 a=vec2(abs(fract((p.x-mg)/cw)-.5)*cw-cw*.5,fract((p.y-G)/fh)*fh-.12);float d=length(a);if(d<.17&&p.y>G+1.){float s=cos(atan(a.y,a.x)*2.5);if(abs(s)>.35+d*2.8||d<.05){gid=8;return .05;}}}
 if(st==8&&belt>0&&front){float fy=mod(p.y-G,fh);if(fy<.22){gid=1;return .01;}}
 return h;}
// the Flatiron: drafted stone below, diamond-pointed terra cotta above, an arcade under the cornice
float flatH(vec2 p){vec2 c=cellI(p);gc=c;float fy=p.y-G-c.y*fh,x=p.x-c.x*cw,pb=min(x,cw-x);vec4 o=opening(c);bool w=hasWin(c);vec2 m=vec2(p.x-(o.x+o.z)*.5,p.y-o.y);float hw=(o.z-o.x)*.5,hh=o.w-o.y,top=hh,ax=abs(m.x),y=m.y-hh;bool A=sub==2&&c.y>2.5;if(A)top=hh-hw+sqrt(max(0.,hw*hw-m.x*m.x));
 if(w&&ax<hw&&m.y>0.&&m.y<top)return winH(m,hw,hh,top);
 if(sub==0){if(w&&m.y<=0.&&m.y>-.17&&ax<hw+.16){gid=1;return .095;}if(w&&y>=-.02&&y<.60&&ax<hw+.26+.12*y){gid=7;if(ax<.17+.12*y)return .105;float a=m.x*(1.-.22*y);return abs(fract(a/.38+.5)-.5)*.38<.020?-.02:.045;}
  float row=floor(p.y/.585),yy=mod(p.y,.585),xx=mod(p.x+.78*mod(row,2.),1.56),e=min(min(yy,.585-yy),min(xx,1.56-xx));gid=7;return .050*smoothstep(.0,.050,e)-.01+.006*vn(p*7.);}
 if(sub==3){vec2 q=vec2(p.x-(c.x+.5)*cw,p.y-Y0-1.68);float d=length(q);if(w&&ax<hw+.16&&m.y>-.14&&y<.15){gid=1;return .055;}if(pb<.34){gid=1;return p.y>Y0+.35&&p.y<Y1-.9&&pb<.24?.03:.06;}float g=abs(length(vec2(q.x,q.y*1.0))-.98);if(g<.13&&y<.4){gid=1;return .05*sqrt(1.-g*g/.0169)*(.7+.3*cos(atan(q.y,q.x)*26.));}gid=0;return 0.;}
 if(w&&m.y<=0.&&m.y>-.15&&ax<hw+.17){gid=1;return .10;}
 if(A){float k=length(vec2(m.x,m.y-hh+hw))-hw;if(m.y>hh-hw&&k<.30){gid=1;if(ax<.13&&k>.02)return .11;return .035+.065*mould(k/.30);}}
 else if(w&&ax<hw+.17&&m.y>-.02&&y<.17){gid=1;return max(ax-hw,y)>.11?.065:.040;}
 if(sub==1&&w&&mod(c.y,4.)<.5&&y>=.17&&y<.40&&ax<hw+.32){gid=1;return .045+.070*mould((y-.17)/.23);}
 // round half-columns carry the arches
 if(sub==2&&c.y>1.5){float Y=p.y-G-2.*fh,S=fh+sl+wh-ww*.5;if(pb<.36&&Y>.35&&Y<S+.30){gid=1;float r=.25;if(Y<.75)r=.32;else if(Y>S-.35)r=.25+.11*smoothstep(S-.35,S+.10,Y);if(pb<r)return min(.112,sqrt(max(0.,r*r-pb*pb))*.62-(Y>.75&&Y<S-.35?.012*(.5+.5*cos(asin(pb/r)*12.)):0.));}}
 // the panel under each window: a rosette between hanging garlands
 float y2=m.y>0.?m.y-hh:m.y+fh-hh,H=fh-hh;vec2 q=vec2(m.x,y2-.20-(H-.35)*.5);float ph=(H-.35)*.5-.06,e=bx(q,vec2(hw+.06,ph));
 if(e>0.&&!(A&&m.y>0.)&&c.x>=0.&&c.x<nb){gid=6;if(e<.055)return .042;float d=length(q);if(d<.24)return -.02+.10*sqrt(max(0.,1.-d*d/.0576))*(.72+.28*cos(atan(q.y,q.x)*8.));float s=q.y-.16+.95*q.x*q.x*0.-(abs(q.x)-.42)*(abs(q.x)-.42)*2.2+.22;if(abs(s)<.085&&ax<hw-.06)return -.02+.07*sqrt(1.-s*s/.0073)*(.7+.3*cos(q.x*44.));return -.02;}
 float row=floor(p.y/.325),yy=mod(p.y,.325);gid=0;if(mod(row,2.)<.5){float u=abs(fract(p.x/.357)-.5)*2.,v=abs(yy/.325-.5)*2.;return .010+.048*max(0.,1.-max(u,v)*1.08);}return min(yy,.325-yy)<.012?-.012:.0;}
// blank side walls: old chimney breasts, rain pipes, bricked-up windows
float sideH(vec2 p){vec2 c=cellI(p);gc=c;vec4 o=opening(c);if(hasWin(c)&&bx(p-vec2(o.x+o.z,o.y+o.w)*.5,vec2(o.z-o.x,o.w-o.y)*.5)>0.)return winH(vec2(p.x-(o.x+o.z)*.5,p.y-o.y),(o.z-o.x)*.5,o.w-o.y,o.w-o.y);gid=0;
 if(hasWin(c)){vec2 m=vec2(p.x-(o.x+o.z)*.5,p.y-o.y);if(m.y<=0.&&m.y>-.10&&abs(m.x)<(o.z-o.x)*.5+.07){gid=1;return .06;}}
 if(L>5.){for(int i=0;i<3;i++){float a=h11(seed*3.1+float(i)*7.7);float X=L*(.12+.76*a);float d=abs(p.x-X);if(i<2&&a>.35&&d<.62)return .095;if(i==2&&d<.055){gid=15;return .035+sqrt(max(0.,.003-d*d));}if(i==2&&d<.09&&mod(p.y,2.6)<.06){gid=15;return .03;}}}
 float k=h12(c+seed*3.);if(k<.10&&c.y>=0.){vec4 b=vec4(o.x,o.y,o.z,o.w);if(bx(p-(b.xy+b.zw)*.5,(b.zw-b.xy)*.5)>0.){gid=2;return -.045;}}
 return 0.;}
// the ground floor: shops, lobbies, house doors
float shN,shW,shI;
float doorX(float b){return h12(vec2(b,seed*2.1))<.5?.0:1.;}
float baseH(vec2 p){float bi=clamp(floor(p.x/shW),0.,shN-1.),x=p.x-bi*shW,br=h12(vec2(bi,seed*3.));shI=bi;bool off=st>=4&&!shop;float pw=off?(st>=6?.16:.42):.24,top=G-1.25;
 if(!(shop||st>=4)){ // house base
  gid=7;float row=floor(p.y/.42),yy=mod(p.y,.42),xx=mod(p.x+.45*mod(row,2.),.9),h=min(yy,.42-yy)<.018||min(xx,.9-xx)<.013?-.025:.012;float d=p.x-L*(.5+.25*sign(r2-.5)*step(6.,L)),ad=abs(d);
  if(ad<.56&&p.y<2.45){gid=12;float e=min(.56-ad,2.45-p.y);if(e<.05)return -.36;vec2 q=vec2(abs(ad-.27),p.y);return -.44+(p.y<.75&&q.x<.17&&p.y>.18?-.02:0.);}if(ad<.56&&p.y<2.95&&p.y>=2.45){gid=p.y>2.50&&p.y<2.90&&ad<.50?13:12;return -.40;}
  if(ad<.80&&p.y<3.0){gid=1;return .06+.03*step(.70,ad);}if(ad<.95&&p.y>=2.95&&p.y<3.25){gid=1;return .05+.07*mould((p.y-2.95)/.30);}
  float q=mod(p.x-mg,cw)-cw*.5;if(abs(q)<.48&&p.y>.95&&p.y<min(2.65,G-.7)&&ad>1.3){vec2 m=vec2(q,p.y-.95);if(abs(fract(q*7.5)-.5)<.07||abs(fract(m.y*1.4)-.5)<.02){gid=8;return -.03;}float hh=min(2.65,G-.7)-.95;gid=3;float e=min(.48-abs(q),min(m.y,hh-m.y));if(e<.05||abs(m.y-hh*.5)<.03){gid=4;return -.14;}return -.17;}
  if(abs(q)<.58&&p.y>.83&&p.y<=.95&&ad>1.3){gid=1;return .07;}return h;}
 if(x<pw||x>shW-pw){gid=off?7:5;float e=min(x<pw?pw-x:x-shW+pw,.2);if(off){float yy=mod(p.y,.9);return yy<.015?-.02:.05;}return p.y<.35?.075:p.y>top-.35&&p.y<top?.08:e>.07&&p.y>.5&&p.y<top-.5?.035:.055;}
 if(p.y>top&&st==11){gid=7;float v=(p.y-top)/(G-top);return v>.9?.10:v<.12?.07:.05-.02*step(abs(v-.5),.27);}if(p.y>top&&st<6&&!off){float v=(p.y-top)/(G-top);if(v>.86){gid=1;return .05+.065*mould((v-.86)/.14);}gid=11;return v<.05||v>.82?.055:.035;}
 if(off&&p.y>G-.55){gid=5;return .03;}
 float a=x-pw,W=shW-2.*pw,dw=off?1.9:1.05;float ds=doorX(bi)<.5?a:W-a;if(W>2.6){if(ds<dw){float dy=p.y;float e=min(ds,dw-ds);if(dy<2.35){gid=e<.07||dy<.12||abs(dy-1.02)<.035&&!off?14:13;if(!off&&e<.07&&dy<2.3)gid=14;return off?-.35:-.62;}if(dy<2.44){gid=14;return -.02;}if(dy<top-.06){gid=13;return -.06;}gid=14;return .0;}if(ds<dw+.07){gid=14;return .0;}}
 if(!off&&br>.86){gid=10;return p.y<.10?.02:-.03+.018*cos(p.y*62.);}
 if(p.y<.48&&!off){gid=12;float e=bx(vec2(mod(a,1.2)-.6,p.y-.24),vec2(.5,.15));return e>0.?-.02:.0;}
 float mu=mod(a+W*.0,off?1.55:max(1.2,W/floor(W/1.9+.5)));mu=min(mu,(off?1.55:max(1.2,W/floor(W/1.9+.5)))-mu);if(mu<.028||p.y>top-.07&&!off||abs(p.y-2.42)<.026||p.y<.09){gid=14;return .012;}gid=13;return -.045;}
// Which relief a point of the wall has. Several phone chips cannot build one program that holds more than one of them
// (the S20 FE's needs half a minute and then fails), so there the wall is drawn by one small program for each: ONLY names it.
int kindOf(vec2 p){if(p.x<-.02||p.x>L+.02)return 0;if(front0&&p.y<G&&L>2.4&&st!=8)return 1;if(st==11)return 2;if(nb<.5)return 0;if(ty==2)return 3;if(ty==1&&st<5)return 4;if(iron)return 5;if(st==3||st==4)return p.y<G?0:6;if(st==6||st==7)return 7;return 4;}
#ifdef ONLY
float H(vec2 p){if(kindOf(p)!=ONLY){gid=0;return 0.;}
 #if ONLY==1
 return baseH(p);
 #elif ONLY==2
 return flatH(p);
 #elif ONLY==3
 return sideH(p);
 #elif ONLY==4
 return brickH(p);
 #elif ONLY==5
 return ironH(p);
 #elif ONLY==6
 return pierHt(p);
 #elif ONLY==7
 return glassH(p);
 #else
 gid=0;return 0.;
 #endif
}
#else
float H(vec2 p){if(p.x<-.02||p.x>L+.02){gid=0;return 0.;}if(front0&&p.y<G&&L>2.4&&st!=8)return baseH(p);if(st==11)return flatH(p);if(nb<.5){gid=0;return 0.;}if(ty==2)return sideH(p);if(ty==1&&st<5)return brickH(p);if(iron)return ironH(p);if(st==3||st==4)return p.y<G?0.:pierHt(p);if(st==6||st==7)return glassH(p);return brickH(p);}
#endif
#include wallmat
vec3 dull(vec3 h){float g=dot(h,vec3(.33));return mix(vec3(g),h,.42);}
vec3 room(vec3 p,vec3 rd,vec2 id,out vec3 em){float D=3.2+3.*h12(id+3.),W=max(cw,3.2);vec3 o=vec3(p.x,p.y,0.);float x0=floor(p.x/W)*W;float y0=p.y<G?0.:G+floor((p.y-G)/fh)*fh,y1=p.y<G?G:y0+fh-.3;
 float tx=(rd.x>0.?x0+W-p.x:x0-p.x)/(rd.x<0.?min(rd.x,-1e-4):max(rd.x,1e-4)),ty_=(rd.y>0.?y1-p.y:y0-p.y)/(rd.y<0.?min(rd.y,-1e-4):max(rd.y,1e-4)),tz=D/max(1e-4,-rd.z);tx=max(tx,0.);ty_=max(ty_,0.);float t=min(tx,min(ty_,tz));vec3 h=o+rd*t;float dep=-h.z;vec3 w=mix(vec3(.60,.565,.50),vec3(.52,.55,.57),h12(id+7.));vec3 c;
 if(t==ty_)c=rd.y>0.?vec3(.7):mix(vec3(.24,.15,.09),vec3(.2,.2,.21),step(.5,h12(id)));else{c=w;float q=t==tz?h.x:h.z;float hy=(h.y-y0);float k=floor(q*1.1);if(hy<1.1*h12(id+k)+.35)c=mix(c,vec3(.10,.08,.065)+.20*dull(h33(vec3(id,k))),.85);else if(t==tz&&h12(id+floor(q*.8)+2.)<.3&&hy<2.&&hy>1.3)c=.5*dull(h33(vec3(id,4.+floor(q*.8))));}
 em=vec3(0);float on,lv,cw_;if(st>=4){/* offices: a tenant lights a run of windows, whole floors stay on or go dark together */float fl=h12(vec2(id.y*1.7,seed*31.+4.)),sg=floor(id.x/(2.+floor(6.*h12(vec2(id.y,seed+2.)))));vec2 tn=vec2(sg,id.y*1.3+seed*17.);on=step(1.-mix(.05,.52,uNight),.52*fl+.48*h12(tn));on*=step(.10,h12(id*1.9+seed));lv=mix(.45,1.15,h12(tn+5.))*mix(.80,1.1,h12(id+19.));cw_=mix(.25,.95,h12(vec2(floor(id.y/3.),seed*7.)));}
 else{on=step(1.-mix(.05,.42,uNight),h12(id*1.3+seed*17.+floor(uNight*2.)));lv=mix(.35,1.25,h12(id+19.));cw_=step(.88,h12(id+11.))*.7;}
 vec3 lc=mix(vec3(1.,.60,.28),vec3(.90,.94,1.),cw_);em=c*lc*on*(.55+.45*exp(-dep*.25))*mix(.22,1.15,uNight)*lv;if(t==ty_&&rd.y>0.&&fract(h.x*.55)<.32&&fract(h.z*.6)<.4)em+=lc*on*mix(.6,3.,uNight);
 return c*(.035+.20*exp(-dep*.75));}
vec3 goods(vec2 q,vec2 id,vec3 c1,vec3 c2){float sh=.40,r=floor(q.y/sh),y=fract(q.y/sh)*sh;if(y<.03)return vec3(.22,.18,.14);float w=mix(.09,.26,h12(id+r*3.1)),k=floor(q.x/w),x=fract(q.x/w);float a=h12(vec2(k,r)+id*7.),h=.10+.24*h12(vec2(k,r)*1.7+id);if(a<.10||y>h||x<.06)return vec3(.028,.024,.02);vec3 c=a<.42?c1:a<.62?c2:a<.82?vec3(.46,.42,.36):vec3(.10,.09,.085);return c*(.6+.5*x*(1.-x)*4.)*(y>h*.45&&y<h*.62?1.35:1.);}
vec3 shopI(vec2 p,vec3 rd,float x0,float w,float top,vec2 id,out vec3 em){float D=4.6+3.*h12(id+3.),hh=h12(id+8.8);vec3 c1=hh<.2?vec3(.36,.10,.07):hh<.4?vec3(.10,.17,.27):hh<.6?vec3(.13,.21,.10):hh<.8?vec3(.42,.27,.10):vec3(.30,.27,.25),c2=hh<.5?vec3(.42,.32,.18):vec3(.20,.11,.09);vec3 lc=mix(vec3(1.,.70,.42),vec3(.92,.96,1.),step(.6,h12(id+1.)));em=vec3(0);
 float tx=((rd.x>0.?x0+w:x0)-p.x)/(rd.x<0.?min(rd.x,-1e-4):max(rd.x,1e-4)),ty_=((rd.y>0.?top:0.)-p.y)/(rd.y<0.?min(rd.y,-1e-4):max(rd.y,1e-4)),tz=D/max(1e-4,-rd.z);tx=max(tx,0.);ty_=max(ty_,0.);
 // window display: forms standing half a metre behind the glass
 float td=.55/max(.05,-rd.z);if(td<min(tx,ty_)){vec2 q=p+rd.xy*td;float cx=floor((q.x-x0)/.78),u=(fract((q.x-x0)/.78)-.5)*.78,a=h12(vec2(cx,3.)+id*5.);vec3 k=a<.5?c1:a<.8?vec3(.40,.37,.33):vec3(.05);bool hit=false;if(q.y<.52)hit=true,k=vec3(.20,.17,.14);else if(hh<.45&&a<.7){float y=q.y-.52,r=y<.62?.075+.02*y:y<1.22?mix(.12,.19,smoothstep(.62,1.15,y)):y<1.30?.05:y<1.54?.085*sqrt(max(0.,1.-pow((y-1.42)/.12,2.))):0.;hit=abs(u)<r;if(y>1.22)k=vec3(.42,.36,.31);}else if(a<.75){float y=q.y-.52,h=.18+.5*h12(vec2(cx,7.)+id);hit=y<h&&abs(u)<.12+.16*h12(vec2(cx,9.)+id);k*=.8+.4*step(.5,fract(y*9.));}
  if(hit){em=k*lc*(.34+.5*smoothstep(.2,2.2,q.y));return k;}}
 float t=min(tx,min(ty_,tz));vec3 h=vec3(p+rd.xy*t,rd.z*t);float dep=-h.z;vec3 c;if(t==ty_){if(rd.y>0.){c=vec3(.5);vec2 g=abs(fract(vec2(h.x/1.5,dep/1.9))-.5);if(g.x<.10&&g.y<.34){em=lc*2.6;return c;}}else c=mix(vec3(.17,.115,.07),vec3(.24,.235,.22),step(.5,h12(id+4.)))*(.8+.3*h12(floor(vec2(h.x*3.,dep*.7))));}else{vec2 q=t==tz?vec2(h.x-x0,h.y):vec2(dep,h.y);c=q.y<2.35?goods(q,id+(t==tz?0.:3.),c1,c2):mix(vec3(.40,.36,.30),c1,.25);if(t!=tz)c*=.9;}
 em=c*lc*(.30+.34*exp(-pow(fract(dep/1.9)-.5,2.)*6.))*(.45+.55*smoothstep(0.,1.6,h.y));return c;}
vec4 artT(float id,vec2 u,vec2 gx,vec2 gy){id=floor(id);vec2 c=vec2(mod(id,4.),3.-floor(id/4.));return textureGrad(tArt,(c+clamp(u,.01,.99))/4.,gx*.25*exp2(uBias),gy*.25*exp2(uBias));}
void main(){st=int(fB.x+.5);int f=int(fB.y+.5);ty=f&3;shop=(f&4)!=0||int(fB.x+.5)==3&&ty==0;seed=fA.w/65535.*97.;fh=fB.z*.05;L=fA.x;Y0=fA.y;Y1=fA.z;yr=fB.w;describe();shN=max(1.,floor(L/(shop?5.6:cw*2.)+.5));shW=L/shN;
 vec3 N=vec3(fT.z,0,fT.w),T=vec3(fT.x,0,fT.y),W=vP-uCam;float dist=length(W);vec3 rw=W/dist;vec3 rd=vec3(dot(rw,T),rw.y,min(dot(rw,N),-.02));rd.xy+=vec2(lessThan(abs(rd.xy),vec2(1e-5)))*1e-4;float px=dist*uPix/max(.12,-rd.z);
 vec3 S=vec3(dot(uSun,T),uSun.y,dot(uSun,N));vec2 p0=vec2(vu,vP.y),p=p0;float h=0.;vec3 n=vec3(0,0,1);bool film=uDet>1.5;float zm=OFF_+rec+.06;if(p.y<G&&front0)zm=max(zm,OFF_+.66);
 #ifdef PARAPET
 nb=0.;
 #endif
 // ---- one loop walks into the relief, then feels its slope, its own shadow and its corners. One place that asks for H keeps the program small
 vec2 k=rd.xy/max(-rd.z,.085);bool par=px<(film?.30:.11);float jit=ign(gl_FragCoord.xy+float(uFrame&63)*5.588);
 float lat=length(k)*zm,z0=0.,z1=0.,zc=0.,t=0.,r=0.,O=0.,ls=1.,ao=1.,hb=0.,d=0.,e=.004,hc=0.,bay=0.;int NS=par?int(clamp(lat/max(px*(-rd.z),.006)*.55+5.,6.,film?46.:15.)):0,NB=film?6:4,MS=S.z>.01?(film?(par?16:5):(par?6:2)):0,MA=par?(film?6:3):0,ph=par?0:2,i=0,id=0;float dz=zm/float(max(NS,1));vec2 q=p,sq=vec2(0);vec4 hh=vec4(0);
 #ifdef ONLY
 // the same walk written as plain loops: the chips that need ONLY build this form in a fifth of a second and the one loop below in four
 if(kindOf(p0)!=ONLY)discard;
 if(par){for(int a=0;a<46;a++){if(a>=NS){z1=zm;break;}z1=(float(a)+.35+.65*jit)*dz;if(OFF_-H(p0+k*z1)<=z1)break;z0=z1;}
  for(int a=0;a<6;a++){if(a>=NB)break;zc=(z0+z1)*.5;if(OFF_-H(p0+k*zc)<=zc)z1=zc;else z0=zc;}p=p0+k*z1;h=OFF_-z1;}
 hc=H(p);id=gid;bay=shI;if(!par)h=hc;e=clamp(px*.45,.0035,.05);d=OFF_-h+.01;sq=S.xy/max(S.z,.05)*d;hb=h+.006;
 if(!(id==3||id==13)){hh=vec4(H(p+vec2(e,0)),H(p-vec2(e,0)),H(p+vec2(0,e)),H(p-vec2(0,e)));n=normalize(vec3((hh.y-hh.x)/(2.*e),(hh.w-hh.z)/(2.*e),1.));}
 for(int a=0;a<16;a++){if(a>=MS)break;t=(float(a)+jit)/float(MS);if(H(p+sq*t)>hb+d*t){ls=0.;break;}}
 for(int a=0;a<6;a++){if(a>=MA)break;float an=(float(a)+jit)*2.39996;r=(a&1)==0?.10:.32;O+=clamp((H(p+vec2(cos(an),sin(an))*r)-h)/r,0.,1.);}
 #else
 for(int it=0;it<92;it++){
  if(ph==0){z1=(float(i)+.35+.65*jit)*dz;q=p0+k*z1;}else if(ph==1){zc=(z0+z1)*.5;q=p0+k*zc;}else if(ph==2)q=p;else if(ph==3)q=p+(i==0?vec2(e,0):i==1?vec2(-e,0):i==2?vec2(0,e):vec2(0,-e));else if(ph==4){t=(float(i)+jit)/float(MS);q=p+sq*t;}else{float an=(float(i)+jit)*2.39996;r=(i&1)==0?.10:.32;q=p+vec2(cos(an),sin(an))*r;}
  float v=H(q);
  if(ph==0){if(OFF_-v<=z1){ph=1;i=0;}else{z0=z1;if(++i>=NS){z1=zm;ph=1;i=0;}}}
  else if(ph==1){if(OFF_-v<=zc)z1=zc;else z0=zc;if(++i>=NB){p=p0+k*z1;h=OFF_-z1;ph=2;}}
  else if(ph==2){hc=v;id=gid;bay=shI;if(!par)h=v;e=clamp(px*.45,.0035,.05);d=OFF_-h+.01;sq=S.xy/max(S.z,.05)*d;hb=h+.006;i=0;ph=id==3||id==13?(MS>0?4:5):3;if(ph==5&&MA==0)break;}
  else if(ph==3){hh[i]=v;if(++i>=4){n=normalize(vec3((hh.y-hh.x)/(2.*e),(hh.w-hh.z)/(2.*e),1.));i=0;if(MS>0)ph=4;else if(MA>0)ph=5;else break;}}
  else if(ph==4){bool sh=v>hb+d*t;if(sh)ls=0.;if(sh||++i>=MS){i=0;if(MA==0)break;ph=5;}}
  else{O+=clamp((v-h)/r,0.,1.);if(++i>=MA)break;}}
 #endif
 if(MA>0)ao=1.-.62*O/float(MA);vec3 wn;
 // ---- what is it made of
 vec3 alb=cW,em=vec3(0);float ro=.88,mtl=M_DIFF;vec2 dn=vec2(0);vec2 cc=cellI(p);
 /* asked for in one place, so the program holds it once */if(id==0||id==2||id==5)mat(id==2?p.yx:p,id==2?0:id==5&&st==6?2:mt,id==2?cW*vec3(1.06,.98,.95):cW,px,alb,dn,ro);
 if(id==0){if(st==7){ro=.3;}
  if(ty==0&&st<=4&&p.y>Y1-1.05&&Y1-Y0>4.&&!iron){vec3 fr=st<2?mix(cT,r1<.4?vec3(.16,.19,.16):r1<.7?vec3(.20,.10,.075):vec3(.5,.45,.37),.8):cW*1.03;float e=fract(p.x/.9);alb=fr*(.92-.35*step(abs(e-.5),.06)-.25*step(p.y,Y1-.98));ro=.7;dn=vec2(0);}
  if(ty==2){float g=h11(seed*4.4);if(g<.26){vec2 q=vec2((p.x-L*.5)/(L*.42),(p.y-mix(Y0,Y1,.62))/((Y1-Y0)*.26));if(abs(q.x)<1.&&abs(q.y)<1.){float w=smoothstep(.35,.7,fbm(p*vec2(1.2,.5)));alb=mix(alb,(g<.13?vec3(.62,.58,.50):vec3(.13,.21,.27)),.55*w);vec2 a4=q*.5+.5;float ln=floor(a4.y*3.);a4.y=fract(a4.y*3.);float i4=floor(h12(vec2(ln,seed))*60.);alb=mix(alb,g<.13?vec3(.10,.09,.12):vec3(.65,.6,.5),.6*w*TX(tSign,(vec2(mod(i4,4.),15.-floor(i4/4.))+vec2(a4.x,a4.y*1.2-.1))/vec2(4.,16.)).r*step(.09,a4.y)*step(a4.y,.91));}}
   // cement patches, tar line where a lower roof meets the wall, spray paint a person could reach from that roof
   float pt=vn(p*.21+seed*9.);alb=mix(alb,vec3(.36,.345,.32)*(.8+.3*vn(p*3.)),smoothstep(.70,.72,pt)*.8);float up=p.y-Y0;alb=mix(alb,vec3(.035,.034,.036),smoothstep(.42,.36,up+.12*vn(vec2(p.x*1.3,seed)))*step(2.,Y0));
   if(Y0>2.&&up<2.7&&up>.25&&L>4.&&h11(seed*8.7)<.5){float w=3.4,q=floor(p.x/w),r=h12(vec2(q,seed*6.));if(r<.62){vec2 u=vec2(fract(p.x/w),(up-.35)/2.1);vec2 gx=vec2(px/w,0.),gy=vec2(0.,px/2.1);if(u.y>0.&&u.y<1.){vec4 a=artT(r*9.6,u,gx,gy);alb=mix(alb,a.rgb*a.rgb,a.a*.92);}}}}
  else alb*=mix(1.,.80+.12*step(.5,h12(floor(p*vec2(.12,.22)+seed))),smoothstep(.60,.64,vn(p*.21+seed*9.)));}
 else if(id==1){alb=cT*(.88+.16*vn(p*6.)+.06*vn(p*31.));dn=(vec2(vn(p*50.),vn(p*50.+5.))-.5)*.10*(1.-smoothstep(.01,.05,px));ro=.76;}
 else if(id==2){dn=dn.yx;}
 else if(id==4){alb=cF*(.86+.2*vn(p*23.));ro=.5;}
 else if(id==5){if(front0&&p.y<G&&shop){alb=mix(vec3(.05,.05,.055),cW*.9,step(.45,h12(vec2(bay,seed*3.))));ro=.5;}}
 else if(id==6){alb=cS*(.88+.16*vn(p*5.)+.08*h12(cc+seed));ro=st==6?.32:dot(cS,vec3(.33))<.2?.42:.72;if(st==6)mtl=M_METAL,alb=max(alb,vec3(.03));}
 else if(id==7){alb=cB*(.90+.14*h12(floor(p/vec2(1.1,.46))+seed))*(.9+.14*vn(p*7.));dn=(vec2(vn(p*60.),vn(p*60.+9.))-.5)*.12*(1.-smoothstep(.02,.08,px));ro=.8;if(st==1)alb=cW*(.9+.15*vn(p*7.));}
 else if(id==8){alb=st==10||st<3?vec3(.05,.045,.042):cT;ro=.36;mtl=st==6||st==7?M_METAL:M_DIFF;}
 else if(id==9){alb=vec3(.34,.335,.32)*(.8+.2*vn(p*9.));ro=.6;}
 else if(id==15){alb=mix(vec3(.32,.33,.33),vec3(.20,.09,.05),smoothstep(.45,.7,vn(p*vec2(9.,1.3))));ro=.6;}
 else if(id==10){alb=vec3(.42,.43,.43)*(.85+.2*vn(p*vec2(.7,5.)));ro=.42;vec2 u=vec2((p.x-bay*shW-.3)/(shW-.6),(p.y-.25)/(G-1.7));float r=h12(vec2(bay,seed*6.7));if(r<.75&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 a=artT(r*7.9,u,vec2(px/shW,0.),vec2(0.,px/2.4));alb=mix(alb,a.rgb*a.rgb,a.a*.9);}}
 else if(id==11){float br=h12(vec2(bay,seed*3.)),sq=h11(br*77.),top=G-1.25,x=p.x-bay*shW;vec3 sc=sq<.26?vec3(.018):sq<.36?vec3(.015,.05,.03):sq<.46?vec3(.12,.012,.014):sq<.56?vec3(.02,.035,.10):sq<.66?vec3(.50,.46,.38):sq<.74?vec3(.42,.26,.03):sq<.82?vec3(.30,.03,.02):sq<.90?vec3(.03,.12,.12):vec3(.11,.055,.03);alb=sc*(.92+.14*vn(p*3.));ro=.42;float th=.62,tw=th*6.4;vec2 q=vec2((x-(shW-min(tw,shW-1.))*.5)/min(tw,shW-1.),(p.y-(top+.20))/th);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float i4=floor(h11(br*53.)*60.);vec2 at=(vec2(mod(i4,4.),15.-floor(i4/4.))+q)/vec2(4.,16.);float a4=TX(tSign,at).r;vec3 tc=dot(sc,vec3(.33))>.2?vec3(.03):vec3(.85,.82,.74);alb=mix(alb,tc,a4);em=tc*a4*mix(.03,1.6,uNight);}}
 else if(id==12){alb=mix(vec3(.045,.042,.040),mix(vec3(.18,.05,.04),vec3(.03,.06,.05),step(.5,r4)),step(.45,r1))*(.9+.2*vn(p*11.));ro=.35;}
 else if(id==14){alb=st>=6?cT:mix(vec3(.035),vec3(.42,.42,.41),step(.7,h12(vec2(bay,seed*4.4))));ro=.35;if(st>=6)mtl=M_METAL;}
 else if(id==13){mtl=M_GLASS;ro=.02;vec3 e2;float x0=bay*shW+.2;alb=shopI(p,rd,x0,shW-.4,max(2.6,G-1.3),vec2(bay,seed),e2)*.16;em=e2*mix(.26,3.4,uNight)*(st>=6?.75:1.);n=normalize(vec3((h12(vec2(bay,3.))-.5)*.006,(h12(vec2(bay,5.))-.5)*.006,1.));
  // lettering, notices and stickers on the glass
  if(shop&&px<.05){vec2 q=vec2((p.x-bay*shW-shW*.3)/1.9,(p.y-1.45)/.34);float i4=floor(h12(vec2(bay,seed*9.))*60.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&h12(vec2(bay,seed*2.))<.6){float a4=TX(tSign,(vec2(mod(i4,4.),15.-floor(i4/4.))+q)/vec2(4.,16.)).r;alb=mix(alb,vec3(.55,.50,.38),a4);em*=1.-a4;if(a4>.5){mtl=M_DIFF;ro=.5;}}vec2 s=floor(p/vec2(.24,.30)),g=fract(p/vec2(.24,.30));if(h12(s+seed*3.)<.05&&p.y<2.2&&g.x>.12&&g.x<.88&&g.y>.1&&g.y<.9){alb=(h12(s+5.)<.5?vec3(.55,.53,.48):.45*h33(vec3(s,seed)))*(.7+.5*step(.5,fract(g.y*7.)));em*=0.;mtl=M_DIFF;ro=.6;}}}
 else{ // window glass
  vec4 op=opening(cc);if(iron){float x=mg+cc.x*cw;op=vec4(x+.12,G+cc.y*fh+sl,x+cw-.12,G+cc.y*fh+fh-.62);}vec2 wi=cc+seed*31.;vec2 m=p-op.xy,sz=op.zw-op.xy;float h1=h12(wi),h2=h12(wi+5.3),h3=h12(wi+9.1),hang=st<=4||st==8||st==11?step(m.y,sz.y*.5):0.;mtl=M_GLASS;ro=.015;float old=st<5||st==11?1.:0.;
  vec2 pid=wi+vec2(floor(m.x/max(.5,sz.x*.34)),hang);vec2 tl=(h22(pid*1.31)-.5)*mix(.005,.011,old);tl+=(vec2(vn(p*1.7+pid),vn(p*1.7+pid+31.))-.5)*mix(.003,.0055,old);if(st==7||st==6)tl+=(m/sz-.5)*.006*(h3-.3);n=normalize(vec3(tl,1.));vec3 e2;
  vec3 rm=room(vec3(p,0),rd,wi,e2);
  if(st==7){float sp=.95;vec3 tint=r1<.45?vec3(.05,.085,.10):r1<.65?vec3(.035,.06,.055):r1<.85?vec3(.05,.055,.06):vec3(.07,.05,.03);if(m.y<sp){alb=tint*1.4+.02;}else{alb=tint*.45+rm*.8;em=e2*.8;if(h2<.22&&m.y>sz.y-(.5+1.2*h3)){alb=vec3(.30,.30,.285);em*=.3;}}}
  else if(st==6){alb=rm*.8;em=e2*.85;if(h2<.40&&m.y>sz.y*(1.-h3)){alb=vec3(.34,.33,.305)*(.8+.2*step(.4,fract(p.y*18.)));em*=.35;}}
  else{alb=rm;em=e2;float sh=h1<.40?.18+.55*h2:0.;if(m.y>sz.y*(1.-sh)&&st!=10){alb=mix(vec3(.46,.43,.36),vec3(.52,.51,.48),h3)*(.82+.18*step(.3,fract(p.y*14.)));em*=.4;}else if(h1>.66&&st!=10){float q=abs(m.x/sz.x-.5)*2.;if(q>.46+.4*h2){alb=mix(vec3(.42,.385,.33),.45*dull(h33(vec3(wi,2.))),.25)*(.55+.45*sin(m.x*60.)*sin(m.x*23.));em*=.45;}}
   if(st==10||st==3&&!iron&&h2<.3){float d=vn(p*2.1+seed);alb=mix(alb,vec3(.20,.20,.175),smoothstep(.45,.75,d)*.7);ro=mix(ro,.22,smoothstep(.45,.75,d)*.6);}
   if(st<3&&ty==0&&h3>.92&&m.y<.34){alb=mix(vec3(.05,.10,.03),vec3(.11,.17,.05),vn(p*31.))*step(m.y,.10+.22*vn(p*9.))+alb*step(.10+.22*vn(p*9.),m.y);em*=.5;}}
  ao=mix(ao,1.,.35);}
 // rain streaks under the sills, grime, dust and age
 if(mtl==M_DIFF&&st!=7&&id!=11&&id!=10){if(id==0||id==5||id==7){vec4 op=opening(cc);if(hasWin(cc)&&p.y<op.y&&p.x>op.x-.12&&p.x<op.z+.12&&st<5)alb*=1.-.34*smoothstep(1.4,0.,op.y-p.y)*vn(vec2(p.x*9.,p.y*.6));}
  float g=fbm(p*vec2(.11,.07)+seed*3.),s=vn(vec2(p.x*2.6+seed,p.y*.09)),kk=st<5||ty>0?1.:.5;alb*=mix(1.,.64+.58*g,kk*.85);alb*=1.-.28*kk*smoothstep(.55,.95,s);alb*=1.-.25*kk*exp(-max(0.,p.y)*.7);alb*=1.-.20*kk*smoothstep(1.8,0.,Y1-p.y);if(par)alb*=mix(1.,.72,(1.-ao)*kk);if(n.y>.5)alb*=.82;alb=mix(alb,vec3(dot(alb,vec3(.33))),.06);}
 n=normalize(n+vec3(dn,0));wn=normalize(T*n.x+vec3(0,1,0)*n.y+N*n.z);
 // Brass fins and stepped fanlights follow the actual width of every bay.
 if(Y1>27.&&L>4.&&ty==0&&r2>.30){
   float wd=L/max(1.,floor(L/6.+.5)),bay=abs(fract(p.x/wd)-.5)*wd;
   float edge=min(p.x,L-p.x),drop=Y1-p.y;
   float line=min(abs(edge-.38),abs(edge-.66));
   float fan=abs(drop-1.3-abs(bay-.5*wd)*1.27);
   float crown=min(min(abs(drop-.37),abs(drop-.82)),min(fan,abs(fan-.48)));
   float fin=abs(bay-wd*.5+.17);
   float detail=min(line,min(crown,fin));
   float trim=(1.-smoothstep(.047,.079+px,detail))*min(1.,.19/max(px,.01));
   vec3 colour=r1<.36?vec3(.115,.77,.86):r1<.6?vec3(1.,.27,.18):vec3(1.,.61,.21);
   if(drop<6.)alb=mix(alb,alb*vec3(.56,.68,.87),.65);
   alb=mix(alb,vec3(.54,.245,.074),trim);
   ro=mix(ro,.26,trim);
   em+=colour*trim*(.035+uNight*(drop<6.?2.24:.56));
 }
 gb(alb,mtl,wn,ro,em,ao,ls,vP);}
`.replace(/OFF_/g,'.12');
