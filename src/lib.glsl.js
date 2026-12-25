import{lib}from'./gl.js';
lib.common=`
#define PI 3.14159265
/* a picture on a surface, as fine as the finished picture can show it (uBias is below 0 when the scene is drawn smaller) */
#define TX(s,u) texture(s,u,uBias)
uniform vec3 uCam,uPCam,uSun,uSunE;uniform mat4 uVP,uPVP,uVPn;uniform vec2 uRes;uniform float uT,uNight,uNear,uBias;uniform int uFrame;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+1.),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.7;a*=.5;}return s;}
vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e;}
vec3 octD(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
float sat(float x){return clamp(x,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// building palette shared by the facades and by the bounced light
lib.palette=`
vec3 wallCol(int st,float s){float r=h11(s*7.13+1.7),k=h11(s*3.71+9.2);vec3 c;
 if(st==0){c=r<.42?mix(vec3(.165,.060,.045),vec3(.245,.098,.070),k):r<.60?mix(vec3(.22,.115,.08),vec3(.27,.15,.11),k):r<.78?mix(vec3(.47,.36,.24),vec3(.55,.45,.33),k):r<.88?mix(vec3(.46,.43,.38),vec3(.60,.57,.50),k):mix(vec3(.31,.30,.29),vec3(.42,.36,.33),k);}
 else if(st==1)c=r<.62?mix(vec3(.235,.135,.095),vec3(.30,.19,.14),k):r<.85?mix(vec3(.18,.072,.054),vec3(.245,.108,.078),k):vec3(.52,.47,.40);
 else if(st==2)c=r<.40?mix(vec3(.50,.39,.27),vec3(.58,.49,.37),k):r<.68?mix(vec3(.185,.080,.058),vec3(.26,.135,.098),k):r<.86?mix(vec3(.57,.54,.48),vec3(.64,.60,.53),k):mix(vec3(.27,.18,.13),vec3(.36,.27,.21),k);
 else if(st==3)c=r<.42?mix(vec3(.58,.54,.46),vec3(.68,.65,.58),k):r<.62?mix(vec3(.225,.11,.08),vec3(.30,.165,.12),k):r<.80?mix(vec3(.48,.38,.27),vec3(.55,.46,.35),k):mix(vec3(.36,.38,.38),vec3(.62,.61,.58),k);
 else if(st==4)c=r<.62?mix(vec3(.55,.50,.42),vec3(.64,.60,.52),k):mix(vec3(.45,.36,.26),vec3(.53,.45,.35),k);
 else if(st==5)c=r<.38?mix(vec3(.62,.60,.56),vec3(.70,.69,.65),k):r<.72?mix(vec3(.19,.084,.063),vec3(.255,.13,.098),k):mix(vec3(.47,.37,.28),vec3(.52,.44,.35),k);
 else if(st==6)c=r<.35?vec3(.055,.05,.045):r<.6?mix(vec3(.50,.48,.44),vec3(.60,.58,.54),k):r<.8?vec3(.16,.13,.10):vec3(.36,.37,.37);
 else if(st==7)c=mix(vec3(.18,.22,.25),vec3(.32,.35,.37),k);
 else if(st==8)c=mix(vec3(.225,.12,.09),vec3(.28,.155,.12),k);
 else if(st==9)c=r<.6?mix(vec3(.52,.48,.41),vec3(.62,.58,.51),k):mix(vec3(.23,.115,.085),vec3(.30,.16,.12),k);
 else if(st==11)c=vec3(.590,.537,.448);
 else c=r<.5?mix(vec3(.225,.11,.085),vec3(.29,.15,.115),k):mix(vec3(.45,.43,.40),vec3(.56,.54,.50),k);
 /* a century of soot and sun takes the red out of brick */float l=dot(c,vec3(.30,.55,.15)),rd=smoothstep(.22,.62,(c.r-c.b)/max(c.r,.01));c=mix(c,vec3(l)*vec3(1.08,1.,.92),rd*.40);
 return pow(c,vec3(1.20))*vec3(1.0,.97,.93);}
// what a roof is covered with: 0 silver paint 1 white coating 2 black felt 3 gravel 4 pavers 5 quarry tile 6 planted
int roofKind(int st,float s){float r=h11(s*5.3+2.1);if(st<=1)return r<.40?0:r<.60?1:r<.92?2:3;if(st==2)return r<.26?0:r<.44?1:r<.62?2:r<.82?5:4;if(st==3||st==10)return r<.38?0:r<.50?1:r<.80?2:3;if(st==4||st==9)return r<.30?3:r<.52?4:r<.80?2:1;return r<.34?3:r<.64?1:r<.76?2:r<.94?4:6;}
vec3 roofTone(int k,float s){float v=h11(s*8.1+.7);return k==0?mix(vec3(.27,.275,.28),vec3(.40,.40,.395),v):k==1?mix(vec3(.50,.50,.48),vec3(.66,.66,.64),v):k==2?mix(vec3(.036,.036,.038),vec3(.085,.082,.078),v):k==3?mix(vec3(.17,.157,.135),vec3(.29,.27,.235),v):k==4?mix(vec3(.23,.22,.205),vec3(.35,.335,.31),v):k==5?mix(vec3(.15,.066,.044),vec3(.24,.12,.082),v):vec3(.070,.092,.032);}
float parH(float s){return .55+.75*h11(s*6.7+.4);}
`;
// the same lawn for the ground, the blades standing on it and the leaves lying in it
lib.lawn=`
vec3 lawnTone(vec2 p){vec3 c=mix(vec3(.040,.066,.017),vec3(.092,.118,.032),fbm(p*.045));c=mix(c,vec3(.130,.135,.046),smoothstep(.45,.75,fbm(p*.23+9.))*.55);return mix(c,c*vec3(.62,.86,.80),smoothstep(.55,.68,fbm(p*.9+33.))*.6);}
float lawnBare(vec2 p){return smoothstep(.60,.76,fbm(p*.6)+.25*(fbm(p*.09+50.)-.5));}
float leafDens(vec2 p,int k){return k==4?.62*smoothstep(.36,.70,fbm(p*.085+4.)+.10*(vn(p*.9)-.5)):k==5?.12*smoothstep(.40,.66,fbm(p*.10+80.)):k==3?.055*smoothstep(.42,.62,fbm(p*.13+80.)):k==2?.03*smoothstep(.45,.65,fbm(p*.09+80.)):0.;}
`;
lib.gbuf=`
#include common
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec2 o3;
#define M_DIFF 0.
#define M_GLASS 1.
#define M_PAINT 2.
#define M_METAL 3.
#define M_WATER 4.
#define M_LEAF 5.
#define M_SKIN 6.
#define M_HAIR 7.
#define M_GOLD 8.
#define M_CLOTH 9.
void gb(vec3 alb,float mat,vec3 n,float rough,vec3 em,float ao,float ls,vec3 prevP){o0=vec4(sqrt(clamp(alb,0.,1.)),(mat+.5)/16.);o1=vec4(octE(normalize(n)),ls,rough);o2=vec4(em,ao);vec4 q=uPVP*vec4(prevP-uPCam,1.);o3=gl_FragCoord.xy/uRes-(q.xy/q.w*.5+.5);}
`;
lib.sky=`
uniform sampler2D tSky;uniform vec3 uSH[9];
vec2 skyUV(vec3 d){float a=atan(d.x,-d.z)/(2.*PI)+.5;float e=asin(clamp(d.y,-1.,1.))/(PI*.5);return vec2(a,.5+.5*sign(e)*sqrt(abs(e)));}
vec3 skyDir(vec2 u){float a=(u.x-.5)*2.*PI,q=u.y*2.-1.,e=sign(q)*q*q*PI*.5;return vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));}
/* beyond a few hundred metres the clouds overhead shade the ground in drifting patches */
float cloudSh(vec3 P,vec3 S,vec3 C){if(S.y<.045)return 1.;vec2 q=P.xz+S.xz*(1400.-P.y)/S.y;vec3 d=normalize(vec3(q.x,1280.,q.y));float t=textureLod(tSky,skyUV(d),2.5).a;return mix(1.,mix(.30,1.,smoothstep(.05,.85,t)),smoothstep(260.,1100.,distance(P.xz,C.xz))*smoothstep(.045,.12,S.y));}
vec3 sky(vec3 d,float l){return textureLod(tSky,skyUV(d),l).rgb;}
vec3 irr(vec3 n){return max(vec3(0),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y));}
`;
// The city as a height field: exact for extruded buildings, so light and reflections can be traced through it.
const H2=!!globalThis.__phone;
lib.trace=`
uniform sampler2D tHA,tHB,tAA,tAB,tSA,tSB;uniform vec2 uOA,uOB;
/* the maps on phones have a quarter of the points */const float SA=2048.,CA=${H2?'2.':'1.'},CB=${H2?'8.':'4.'};const vec2 SB=vec2(${H2?'1024.,3072.':'2048.,6144.'});
int marchH(sampler2D hm,vec2 org,float cell,vec2 sz,vec3 ro,vec3 rd,float tmax,int its,inout float t,inout vec3 n){
 vec2 p=(ro.xz-org)/cell,d=rd.xz/cell;d=mix(d,vec2(1e-7),lessThan(abs(d),vec2(1e-7)));vec2 sg=sign(d),inv=1./d;int L=2;int ax=abs(d.x)>abs(d.y)?0:1;
 for(int i=0;i<its;i++){vec2 q=p+d*t+sg*.002;if(q.x<0.||q.y<0.||q.x>=sz.x||q.y>=sz.y)return 0;if(t>tmax)return 2;float cs=float(1<<L);vec2 c=floor(q/cs);vec2 tt=((c+step(0.,d))*cs-p)*inv;float tx=min(tt.x,tt.y);
  float h=texelFetch(hm,ivec2(c),L).r,y0=ro.y+rd.y*t,y1=ro.y+rd.y*tx;
  if(min(y0,y1)>h){t=max(tx,t);ax=tt.x<tt.y?0:1;L=min(L+1,7);if(y0>h&&rd.y>0.&&y0>560.)return 2;}
  else if(L==0){if(y0<=h){n=ax==0?vec3(-sg.x,0,0):vec3(0,0,-sg.y);}else{t=(h-ro.y)/rd.y;n=vec3(0,1,0);}return 1;}
  else{if(y0>h&&rd.y<0.)t=max(t,min((h+.01-ro.y)/rd.y,tx));L--;}}
 return 3;}
// 1 = hit, else sky
bool traceCity(vec3 ro,vec3 rd,float tmax,int its,out float t,out vec3 n){t=0.;n=vec3(0,1,0);int r=marchH(tHA,uOA,CA,vec2(SA/CA),ro,rd,tmax,its,t,n);if(r==1)return true;if(r==0)r=marchH(tHB,uOB,CB,SB,ro,rd,tmax,its,t,n);if(r==1)return true;/* out of steps deep between buildings: a shaded facade, neither sky nor sunlit (n = 0 says so) */if(r==3&&ro.y+rd.y*t<160.){n=vec3(0);return true;}return false;}
float shH(vec2 p){vec2 a=(p-uOA)/SA;if(all(greaterThan(a,vec2(.01)))&&all(lessThan(a,vec2(.99))))return textureLod(tSA,a,0.).r;vec2 b=(p-uOB)/(SB*CB);vec2 e=min(b,1.-b);/* past the edge of the city data nothing casts a shadow: fade out, never smear the last row */return textureLod(tSB,b,0.).r-smoothstep(.03,.0,min(e.x,e.y*3.))*700.;}
/* rivers lie below the streets the height map starts from */float sunVisH(vec3 p){float d=max(p.y,1.5)-shH(p.xz);return smoothstep(-1.5,1.5,d);}
vec4 albH4(vec2 p){vec2 a=(p-uOA)/SA;vec4 c=all(greaterThan(a,vec2(0)))&&all(lessThan(a,vec2(1)))?textureLod(tAA,a,0.):textureLod(tAB,(p-uOB)/(SB*CB),0.);return vec4(c.rgb*c.rgb,c.a);}
vec3 albH(vec2 p){return albH4(p).rgb;}
`;
// the walls of light in Times Square: what a lamp screen shows at this moment, and which one a ray meets first
lib.led=`
uniform sampler2D tLed;uniform int uLN;uniform vec4 uLA[40],uLB[40];
vec3 ledT(vec2 o,vec2 s,vec2 u,vec4 g){u=clamp(u,.003,.997);vec2 k=s/vec2(8.,6.);vec3 c=textureGrad(tLed,(o+vec2(u.x,1.-u.y)*s)/vec2(8.,6.),g.xy*k*exp2(uBias),g.zw*k*exp2(uBias)).rgb;return c*c;}
// moving pictures; q runs from -a..a and -1..1
vec3 ledV(int m,vec2 q,float a,float t){
 if(m==0){vec3 c=vec3(.0015,.002,.006);for(int k=0;k<2;k++){vec2 g=q*(k==0?22.:46.),i=floor(g),f=fract(g)-.5;float s=h12(i+float(k)*71.),r=length(f-(h22(i+3.)-.5)*.7);c+=smoothstep(.13,.02,r)*step(k==0?.93:.86,s)*mix(vec3(1.,.86,.70),vec3(.78,.88,1.),h12(i+9.))*(.35+1.1*pow(h12(i+5.),3.))*(.8+.2*sin(t*2.+s*999.));}vec2 p=q-vec2(.15*a,-2.35);float r=length(p),an=atan(p.x,p.y);if(r<2.05){float n=fbm(vec2(an*3.+t*.02,r*4.)),l=fbm(vec2(an*5.+t*.02,r*6.)+20.);c=mix(vec3(.01,.06,.20),vec3(.06,.12,.05),smoothstep(.50,.56,l));c=mix(c,vec3(.80,.88,1.),smoothstep(.48,.72,n));c*=smoothstep(1.2,2.05,r)*1.2;}c+=vec3(.12,.42,1.)*exp(-abs(r-2.05)*8.)*1.5;vec2 e=q-vec2(.15*a+sin(.35)*2.07,-2.35+cos(.35)*2.07);return c+vec3(1.,.85,.6)*.035/(.012+dot(e,e));}
 if(m==1){/* a chip seen from very close: blocks of cells, lit by the work running through them */vec2 p=q*vec2(1.5,2.)+vec2(t*.05,0),i=floor(p),f=fract(p),e=min(f,1.-f);float h=h12(i),b=min(e.x,e.y);vec2 s=h<.35?vec2(40.,12.):h<.7?vec2(16.,30.):vec2(52.,44.),p2=p*s,f2=fract(p2);float h2=h12(floor(p2)+i*7.),k=step(.18,min(f2.x,f2.y));vec3 c=mix(vec3(.004,.012,.014),vec3(.012,.030,.012),h)*(.35+.65*k);float wv=pow(.5+.5*sin(p.x*2.2-t*1.5+h*6.),6.);c+=mix(vec3(.16,.62,.05),vec3(.95,1.,.55),step(.95,h2))*pow(h2,14.)*k*(.10+1.9*wv);c*=smoothstep(.012,.03,b);c+=vec3(.75,.55,.20)*smoothstep(.004,.0,abs(b-.007))*.5;return c+vec3(.55,1.,.25)*exp(-pow((fract(p.y*.31+h12(i.yy)*.4-t*.23)-.5)*16.,2.))*smoothstep(.012,.004,b)*2.2;}
 if(m==2){vec2 w=q*1.1;for(int i=0;i<4;i++)w+=.55*sin(w.yx*1.55+vec2(t*.35,-t*.28)+float(i)*1.7);vec3 c=.5+.5*cos(vec3(0.,1.9,4.1)+w.x*1.2+w.y*.8+t*.1);return c*c*1.25+pow(.5+.5*sin(w.x*3.+w.y*2.),8.)*.4;}
 if(m==3){float hz=-.15;vec3 c;if(q.y>hz){float y=q.y-hz;c=mix(vec3(1.3,.45,.10),vec3(.10,.10,.46),smoothstep(0.,.9,y));c=mix(c,vec3(1.4,.5,.35),smoothstep(.5,.75,fbm(vec2(q.x*1.5+t*.03,q.y*6.)))*exp(-y*1.5));float r=length(q-vec2(0,hz+.30));c=mix(c,vec3(1.9,1.2,.5),smoothstep(.27,.255,r));c+=vec3(1.,.4,.1)*exp(-r*2.2)*.5;}else{float d=hz-q.y,z=1./(d+.05);vec2 w0=vec2(q.x*z*1.1,z*3.2+t*.5);float w=fbm(w0*vec2(1.,2.6))*.6+vn(w0*vec2(3.1,9.)+7.)*.4,glt=exp(-abs(q.x)*(2.4-1.3*min(d,1.)));c=mix(vec3(.80,.30,.16),vec3(.015,.035,.13),smoothstep(0.,.75,d));c*=.75+.5*w;c+=vec3(1.9,.85,.28)*smoothstep(.50,.72,w)*glt*smoothstep(0.,.03,d);}return c;}
 if(m==4){vec3 c=mix(vec3(.75,.20,.32),vec3(.03,.05,.22),smoothstep(-.6,.9,q.y));for(int l=0;l<3;l++){float fl=float(l),x=(q.x+t*(.03+.05*fl))*(5.-fl*1.3)+fl*31.,i=floor(x),h=(h11(i*1.7+fl*9.)*.95+.1)*(1.-.25*fl)-.40-.18*fl;if(q.y<h){c=mix(vec3(.16,.07,.20),vec3(.015,.018,.04),fl*.5);vec2 g=vec2(fract(x)*(16.-fl*3.),q.y*(70.-fl*12.)),gf=abs(fract(g)-.5);float lt=h12(floor(g)+i*3.+fl);c+=mix(vec3(1.,.66,.30),vec3(.75,.88,1.),step(.93,lt))*step(.66,lt)*smoothstep(.36,.26,gf.x)*smoothstep(.34,.22,gf.y)*(.25+.35*fl)*(.6+.8*fract(lt*37.));}}vec2 k=q-vec2(mod(t*.35,2.*a+1.2)-a-.6,.46+.06*sin(t*1.3));float b=min(max(abs(k.x)-.21,abs(k.y)-.030),max(abs(k.x+.02)-.10,abs(k.y-.045)-.022));c+=vec3(.5,.8,1.5)*exp(-abs(k.y)*34.)*step(k.x,-.2)*exp((k.x+.2)*3.);return b<0.?vec3(1.3):c;}
 if(m==5){float n=floor(34.*a),x=(q.x/a*.5+.5)*n,i=floor(x),y=abs(q.y),u=i/n,h=(.06+.80*vn(vec2(i*.21,t*1.7))*vn(vec2(i*.9+40.,t*3.1))*1.7)*(.35+.65*sin(u*3.1416)),b=smoothstep(.5,.34,abs(fract(x)-.5));vec3 k=.5+.5*cos(6.283*(u*.8+vec3(.0,.33,.67))+t*.3);return vec3(.008,.006,.020)+k*k*(b*smoothstep(h,h-.02,y)*(1.7-1.1*y/h)+exp(-max(0.,y-h)*9.)*.10);}
 if(m==6){float R=min(.80,a*.88),r=length(q)/R;vec3 c=mix(vec3(.03,.05,.16),vec3(.0,.0,.03),min(1.,length(q)*.6));if(r<1.){vec3 n=vec3(q/R,sqrt(1.-r*r));float s=sin(t*.3),k=cos(t*.3);n.xz=mat2(k,-s,s,k)*n.xz;vec2 u=vec2(atan(n.x,n.z)*7.639,asin(n.y)*7.639),f=fract(u)-.5;c+=mix(vec3(.05,.14,.40),vec3(.35,1.1,1.),smoothstep(.48,.55,fbm(floor(u)*.17+3.)))*smoothstep(.40,.22,length(f))*(.35+.65*sqrt(1.-r*r))*1.3;}return c+vec3(.1,.45,1.)*exp(-abs(r-1.)*12.)*.9;}
 vec2 p=q*1.3;float n=fbm(p+vec2(t*.08,0.)+1.6*vec2(fbm(p*1.3+t*.06),fbm(p*1.3+9.-t*.05)));vec3 c=mix(vec3(.0,.09,.16),vec3(1.1,.32,.04),smoothstep(.42,.66,n));return mix(c,vec3(1.6,1.15,.7),smoothstep(.62,.80,n));}
vec3 ledPg(int kd,float n,float sd,vec2 u,vec2 sz,vec4 g){/* neighbours never show the same thing: every screen starts at its own place in one long list */float j=floor(fract((sd-.02)*1.0417+n*.05)*(kd==0?14.:kd==1?12.:16.)),np=kd==2?12.:8.;if(j>=np){int k=int(j-np),m=kd==0?(k==0?0:k==1?4:k==2?3:k==3?1:k==4?6:7):kd==1?(k==0?3:k==1?2:k==2?7:5):(k==0?6:k==1?2:k==2?1:7);float a=sz.x/sz.y;return ledV(m,(u*2.-1.)*vec2(a,1.),a,uT+sd*50.);}
 u=(u-.5)*(1.-.03*sin(uT*.6+sd*9.))+.5;return ledT(kd==0?vec2(mod(j,4.)*2.,floor(j/4.)):kd==1?vec2(j,2.):vec2(mod(j,8.),4.+floor(j/8.)),kd==0?vec2(2,1):kd==1?vec2(1,2):vec2(1,1),u,g);}
// w: whole part = kind (0 wide 1 tall 2 square 3 news 4 theatre board), fraction = its own seed; g = how much of the picture one pixel covers
vec3 ledCol(float w,vec2 u,vec2 sz,vec4 g){int kd=int(w);float sd=fract(w);vec3 c;
 if(kd==3){float x=mod(u.x*sz.x/sz.y+uT*1.6+sd*97.,128.),q=sz.x/sz.y/16.;c=ledT(vec2(4.,5.),vec2(2.,1.),vec2(fract(x/16.),1.-(floor(x/16.)+1.-u.y)/8.),vec4(g.x*q,g.y/8.,g.z*q,g.w/8.))*1.15;}
 else if(kd==4){float k=floor(sd*4.);c=ledT(vec2(6.,5.),vec2(2.,1.),vec2(u.x,1.-(k+1.-u.y)/4.),vec4(g.x,g.y/4.,g.z,g.w/4.))*.62;}
 else if(kd==0&&sd>.985){float t=(uT-52.9)/6.,f=smoothstep(.0,.045,fract(t)),j=mod(floor(t),2.),a=sz.x/sz.y;u.y=(u.y-.5)*min(1.,2./a)+.5;c=ledT(vec2((u.x<f*1.01?j:1.-j)*2.,0.),vec2(2,1),u,g);}
 else{float t=uT/(9.+3.*h11(sd*13.))+h11(sd*77.),n=floor(t),f=smoothstep(.93,1.,fract(t));c=ledPg(kd,n,sd,u,sz,g);if(f>0.){vec3 d=ledPg(kd,n+1.,sd,u,sz,g);float m=mod(n+floor(sd*9.),3.);c=mix(c,d,m<1.?step(u.x,f*1.01):m<2.?step(1.-u.y,f*1.01):f);}}
 return c*mix(3.2,2.7,uNight);}
`;
// The same screens as light. Every screen's picture of the moment is kept small in one tile (and halved down to a single colour),
// and the share of a glint or of the half-dome above a surface that a screen fills is worked out exactly, so nothing speckles.
lib.tiles=`
uniform sampler2D tLT;uniform int uLN;uniform vec4 uLA[40],uLB[40];
vec3 ledAt(int k,vec2 u,float l){l=clamp(${H2?'l-1.,0.,7.':'l,0.,8.'});float e=.5*exp2(ceil(l))/${H2?'128.':'256.'};u=clamp(u,e,1.-e);return textureLod(tLT,(vec2(k%8,k/8)+u)/vec2(8.,5.),l).rgb;}
bool ledHit(vec3 ro,vec3 rd,float tm,float blur,out vec3 c){float b=tm+4.;int k=-1;vec2 uu;for(int i=0;i<uLN;i++){vec3 d=uLA[i].xyz-ro;vec2 U=uLB[i].xy;vec3 N=vec3(-U.y,0,U.x);float dn=dot(rd,N);if(dn>-1e-3)continue;float t=dot(d,N)/dn;if(t<0.||t>b)continue;vec3 q=rd*t-d;vec2 v=vec2(dot(q.xz,U),q.y)/uLB[i].zw;if(abs(v.x)<1.&&abs(v.y)<1.){b=t;k=i;uu=v;}}
 if(k<0)return false;vec2 s=128.*(blur+.0012)*b/uLB[k].zw;c=ledAt(k,uu*.5+.5,.5*log2(max(s.x*s.y,1e-4)));return true;}
vec3 edgeF(vec3 a,vec3 b){float x=dot(a,b),y=abs(x),v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y);return cross(a,b)*(x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v);}
// share of a cosine lobe that a screen covers; X Y Z = the lobe's axes, already stretched
vec3 quadF(int i,vec3 P,vec3 X,vec3 Y,vec3 Z){vec3 d=uLA[i].xyz-P,u=vec3(uLB[i].x,0,uLB[i].y)*uLB[i].z,v=vec3(0,uLB[i].w,0);vec3 a=d-u-v,b=d+u-v,c=d+u+v,e=d-u+v;a=normalize(vec3(dot(a,X),dot(a,Y),dot(a,Z)));b=normalize(vec3(dot(b,X),dot(b,Y),dot(b,Z)));c=normalize(vec3(dot(c,X),dot(c,Y),dot(c,Z)));e=normalize(vec3(dot(e,X),dot(e,Y),dot(e,Z)));return edgeF(b,a)+edgeF(c,b)+edgeF(e,c)+edgeF(a,e);}
float clipF(vec3 F){float l=length(F);return max((l*l+F.z)/(l+1.),0.);}
bool ledSeen(vec3 P,int i,vec2 u){vec3 T=uLA[i].xyz+vec3(uLB[i].x*uLB[i].z*u.x,uLB[i].w*u.y,uLB[i].y*uLB[i].z*u.x)-P;float l=length(T),t;vec3 hn;return !traceCity(P,T/l,l,64,t,hn)||t>l-5.;}
// light of the screens on a matt surface
vec3 ledE(vec3 P,vec3 n,vec3 x){if(uLN<=0)return vec3(0);vec3 t=normalize(abs(n.y)<.99?cross(n,vec3(0,1,0)):vec3(1,0,0)),b=cross(n,t),S=vec3(0);float W=0.;int j=-1;for(int i=0;i<uLN;i++){vec3 d=uLA[i].xyz-P;if(d.x*-uLB[i].y+d.z*uLB[i].x>=0.)continue;vec3 F=quadF(i,P,t,b,n);if(F.z<0.&&dot(F,F)<1e-9)continue;float f=clipF(F);if(f<1e-5)continue;vec3 c=ledAt(i,vec2(.5),8.)*f;S+=c;float w=dot(c,vec3(.3,.6,.1));W+=w;if(x.z*W<w)j=i;x.z=fract(x.z*7.31+.377);}
 if(j<0)return S;vec3 q=P+n*1.25;q.y=max(q.y,.4);return ledSeen(q,j,x.xy*1.8-.9)?S*3.7:vec3(0);}
// light of the screens in a rough mirror; k = share of the glint they fill
vec3 ledSoft(vec3 P,vec3 n,vec3 rn,float a,vec3 x,out float k){k=0.;if(uLN<=0)return vec3(0);vec3 r=reflect(rn,n);float nv=max(.03,-dot(rn,n));vec3 X=cross(rn,n);float xl=length(X);X=xl>1e-4?X/xl:vec3(1,0,0);vec3 Y=cross(r,X);float s1=2.*a,s2=max(2.*a*nv,.004);vec3 S=vec3(0),x0=x;float W=0.;int j=-1;
 for(int i=0;i<uLN;i++){vec3 d=uLA[i].xyz-P,N=vec3(-uLB[i].y,0,uLB[i].x);float pn=dot(d,N);if(pn>=0.)continue;vec3 F=quadF(i,P,X/s2,Y/s1,r);if(dot(F,F)<1e-8)continue;float f=clipF(F);if(f<.002)continue;
  vec3 c=vec3(0);float l=0.;for(int m=0;m<3;m++){float q=(float(m)+x0.x)/3.*1.96-.98;vec3 v=r+Y*s1*q*inversesqrt(1.-q*q);float dn=min(dot(v,N),-.02),t=min(pn/dn,length(d)*3.);vec3 h=v*t-d;vec2 u=clamp(vec2(dot(h.xz,uLB[i].xy),h.y)/uLB[i].zw,-1.,1.);if(m==0){vec2 s=128.*t*vec2(s2,max(s2,s1*.35))/uLB[i].zw;l=.5*log2(max(s.x*s.y,1.));}c+=ledAt(i,u*.5+.5,l);}
  c*=f/3.;S+=c;k+=f;float w=dot(c,vec3(.3,.6,.1));W+=w;if(x.z*W<w)j=i;x.z=fract(x.z*7.31+.377);}
 if(j<0)return S;if(k>1.){S/=k;k=1.;}vec3 q=P+n*1.3;q.y=max(q.y,.6);if(!ledSeen(q,j,x0.xy*1.8-.9)){k=0.;return vec3(0);}return S;}
`;
// a street after rain: a dark film on the stones, and water standing where the paving dips
lib.wet=`
uniform float uWet;
float wetten(vec2 p,float road,inout vec3 c,inout vec3 n,inout float ro){float w=clamp(uWet,0.,1.);if(w<=0.)return M_DIFF;float dip=fbm(p*.13+70.)*.62+fbm(p*.71+20.)*.38,pd=smoothstep(.545,.60,dip+(road>.5?.0:-.035))*w;vec2 r=vec2(vn(p*5.+uT*.5)-.5,vn(p*5.+7.-uT*.4)-.5)*.010;
 c*=mix(1.,mix(.52,.34,pd),w);n=normalize(mix(mix(n,normalize(vec3(n.x*.55,1.,n.z*.55)),w),vec3(r.x,1.,r.y),pd));ro=mix(ro,mix(road>.5?.30:.36,.02,pd),w);return M_WATER;}
`;
