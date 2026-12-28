// Physically based atmosphere (transmittance + multiple-scattering tables) and ray-marched clouds, baked to a panorama.
import{gl,prog,use,set,tex,fbo,to,tri,mip,FSQ,lib,V,PHONE}from'./gl.js';
lib.atmo=`
const float RG=6360e3,RT=6460e3;uniform float uHaze;
vec3 ext(float h,out vec3 ray,out float mie){ray=vec3(5.802,13.558,33.1)*1e-6*exp(-h/8000.);float m=exp(-h/1200.)*uHaze;mie=3.996e-6*m;return ray+4.44e-6*m+vec3(.65,1.881,.085)*1e-6*max(0.,1.-abs(h-25e3)/15e3);}
float sph(float r,float mu,float R){float d=r*r*(mu*mu-1.)+R*R;return d<0.?-1.:-r*mu+sqrt(d);}
float sphG(float r,float mu){float d=r*r*(mu*mu-1.)+RG*RG;if(d<0.||mu>0.)return -1.;return -r*mu-sqrt(d);}
vec2 tUV(float r,float mu){return vec2(mu*.5+.5,sqrt(clamp((r-RG)/(RT-RG),0.,1.)));}
`;
const TR=prog('trans',FSQ,`
#include atmo
in vec2 uv;out vec4 o;void main(){float mu=uv.x*2.-1.,r=RG+uv.y*uv.y*(RT-RG);if(sphG(r,mu)>0.){float g=sphG(r,mu);if(mu<-.12){o=vec4(0,0,0,1);return;}}float d=sph(r,mu,RT);vec3 s=vec3(0),ray;float m;const float N=60.;for(float i=.5;i<N;i++){float t=d*i/N,h=sqrt(r*r+t*t+2.*r*mu*t)-RG;s+=ext(max(h,0.),ray,m)*d/N;}o=vec4(exp(-s),1);}`);
const MS=prog('ms',FSQ,`
#include atmo
uniform sampler2D tTr;in vec2 uv;out vec4 o;void main(){float mus=uv.x*2.-1.,r=RG+max(uv.y*(RT-RG),10.);vec3 sun=vec3(sqrt(1.-mus*mus),mus,0);vec3 L2=vec3(0),fm=vec3(0);
 for(int i=0;i<64;i++){float a=float(i)*2.39996,z=1.-(float(i)+.5)/32.;vec3 d=vec3(cos(a)*sqrt(1.-z*z),z,sin(a)*sqrt(1.-z*z));float g=sphG(r,d.y);float D=g>0.?g:sph(r,d.y,RT);vec3 T=vec3(1),L=vec3(0),f=vec3(0);const float N=20.;for(float k=.5;k<N;k++){float dt=D/N;vec3 p=vec3(0,r,0)+d*dt*k;float rr=length(p),h=rr-RG;vec3 ray;float m;vec3 e=ext(h,ray,m),sc=ray+m,st=exp(-e*dt);vec3 S=(1.-st)/e*sc;L+=T*S*texture(tTr,tUV(rr,dot(p,sun)/rr)).rgb/(4.*3.14159);f+=T*S;T*=st;}
  if(g>0.){vec3 p=vec3(0,r,0)+d*g;float c=dot(normalize(p),sun);L+=T*texture(tTr,tUV(RG,c)).rgb*max(c,0.)*.3/3.14159;}L2+=L/64.*4.*3.14159/(4.*3.14159)*1.;fm+=f/64.;}
 o=vec4(L2/(1.-fm),1);}`);
const NZ=prog('noise3',FSQ,`
uniform float uZ;in vec2 uv;out vec4 o;vec3 h3(vec3 p){p=mod(p,uPer);p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float gn(vec3 p,float per){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float s=0.;for(int k=0;k<8;k++){vec3 c=vec3(k&1,k>>1&1,k>>2&1);vec3 q=mod(i+c,per);q=fract(q*vec3(.1031,.1030,.0973)+.37);q+=dot(q,q.yxz+33.33);vec3 g=fract((q.xxy+q.yxx)*q.zyx)*2.-1.;vec3 w=mix(1.-u,u,c);s+=w.x*w.y*w.z*dot(g,f-c);}return s;}
float wo(vec3 p,float per){vec3 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z);vec3 q=mod(i+c,per);q=fract(q*vec3(.1031,.1030,.0973)+.11);q+=dot(q,q.yxz+33.33);vec3 h=fract((q.xxy+q.yxx)*q.zyx);d=min(d,length(c+h-f));}return 1.-d;}
void main(){vec3 p=vec3(uv,uZ);float pe=0.,a=1.;for(float f=4.;f<40.;f*=2.){pe+=a*gn(p*f,f);a*=.5;}pe=pe*.5+.5;float w1=wo(p*4.,4.)*.62+wo(p*8.,8.)*.26+wo(p*16.,16.)*.12;float w2=wo(p*8.,8.)*.62+wo(p*16.,16.)*.26+wo(p*32.,32.)*.12;o=vec4(clamp(w1+(pe-.5)*.9,0.,1.),w1,w2,pe);}`.replace('mod(p,uPer)','p'));
// where clouds stand: big towers, middling heaps and small puffs, scattered cell by cell with ragged outlines
const CV=prog('cover',FSQ,`
#include common
uniform float uCov;in vec2 uv;out vec4 o;
vec2 hw(vec2 i,float n){return h22(mod(i,n)+n*1.7);}
float nw(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hw(i,n).x,hw(i+vec2(1,0),n).x,f.x),mix(hw(i+vec2(0,1),n).x,hw(i+1.,n).x,f.x),f.y);}
// weather comes in groups: where one is, domes of every size crowd together; elsewhere a stray puff
float grp(vec2 P){return nw(P*8.,8.)*.60+nw(P*21.,21.)*.40;}
void main(){vec2 P=uv;vec2 w=vec2(nw(P*40.,40.)*.6+nw(P*97.,97.)*.4,nw(P*40.+7.,40.)*.6+nw(P*97.+3.,97.)*.4)-.5;float T=0.,th=.5+(.5-uCov)*.52;
 for(int l=0;l<3;l++){float n=l==0?21.:l==1?39.:71.,sz=l==0?.50:l==1?.52:.50,hh=l==0?.62:l==1?.40:.20;vec2 q=P*n+w*(l==0?.45:l==1?.5:.55),i=floor(q);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=i+vec2(x,y),r=hw(k+float(l)*3.,n),r2=hw(k+31.+float(l)*5.,n);float g=smoothstep(th-.05,th+.13,grp((k+.5)/n)),pr=g*.95+(l==2?.020:l==1?.007:0.);if(r2.x>pr)continue;vec2 d=k+.25+.5*r-q;float a=r.x*37.;d=vec2(d.x*cos(a)+d.y*sin(a),(-d.x*sin(a)+d.y*cos(a))*(1.+.5*r2.y));float R=sz*(.55+.62*r.y),v=1.-dot(d,d)/(R*R);if(v>0.)T=max(T,hh*(.45+.85*r2.y)*mix(.62,1.18,g)*pow(v,.55));}}
 o=vec4(T,0,0,1);}`);
const PANO=prog('pano',FSQ,`
#include common
#include sky
#include atmo
uniform sampler2D tTr,tMs,tCv;uniform sampler3D tN3;uniform float uClouds,uCov;uniform vec2 uWind;in vec2 uv;out vec4 o;
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
// each cloud stands on a flat base; the map says how wide and how tall it may grow, the noise makes it boil
const float CB=1400.,CT=3700.;
float cd(vec3 p,bool hi){float h=p.y-CB;if(h<0.||p.y>CT)return 0.;float S=max(0.,textureLod(tCv,(p.xz+uWind*9000.)/52000.,0.).r*2300.-1900.*(1.-smoothstep(5600.,12500.,length(p.xz))));if(S<12.||h>S+420.)return 0.;vec3 q=p+vec3(uWind.x,.3,uWind.y)*2300.;
 float big=smoothstep(250.,1200.,S),up=mix(.40,.18+.82*min(h/300.,1.),big),f=min((S-h)/(230.+.26*S),1.6)+(textureLod(tN3,q*vec3(1.,.85,1.)*.00040+.1,0.).g-.60)*1.55*up+(textureLod(tN3,q*.00098+.2,0.).g-.58)*.95*up+(textureLod(tN3,q*vec3(1.,1.3,1.)*.0017+.7,0.).g-.60)*2.6*(1.-big);f*=smoothstep(0.,45.+.05*S,h);if(f<=0.)return 0.;
 if(hi){float e=textureLod(tN3,q*.0024+.3,0.).g*.60+textureLod(tN3,q*.0067,0.).b*.40;f-=(1.-e)*mix(.80,.56,big)*(1.-min(f*.80,.80))*mix(1.35,.90,min(h/400.,1.));if(f<=0.)return 0.;}
 return min(f*mix(1.5,2.4,big),1.)*mix(.020,.050,big);}
void main(){vec3 d=skyDir(uv);bool below=d.y<0.;vec3 dd=d;if(below)dd=normalize(vec3(d.x,.0015,d.z));float r=RG+120.;float D=sph(r,dd.y,RT);vec3 T=vec3(1),L=vec3(0);float c=dot(dd,uSun);float pr=3./(16.*PI)*(1.+c*c),pm=hg(c,.80)*.93+hg(c,-.2)*.07;const float N=48.;float pt=0.;
 for(float i=0.;i<N;i++){float t=pow((i+.6)/N,2.2)*D,dt=pow((i+1.)/N,2.2)*D-pt;pt+=dt;vec3 p=vec3(0,r,0)+dd*t;float rr=length(p);vec3 ray;float m;vec3 e=ext(rr-RG,ray,m),st=exp(-e*dt);float mu=dot(p,uSun)/rr;vec3 S=(ray*pr+m*pm)*texture(tTr,tUV(rr,mu)).rgb+(ray+m)*texture(tMs,vec2(mu*.5+.5,(rr-RG)/(RT-RG))).rgb;L+=T*(S-S*st)/e;T*=st;}
 L*=uSunE;
 float Tc=1.;if(!below&&uClouds>0.&&dd.y>.012){float t0=(CB-120.)/dd.y,t1=min((CT-120.)/dd.y,t0+21000.);vec3 tr=texture(tTr,tUV(RG+1800.,uSun.y)).rgb*uSunE;vec3 Lc=vec3(0);vec3 amb=textureLod(tMs,vec2(uSun.y*.5+.5,.02),0.).rgb*uSunE*2.6+L*.35;float ph=mix(hg(c,.82),hg(c,-.15),.45)+hg(c,.97)*.05;float td=0.,tw=0.;
  float jt=ign(gl_FragCoord.xy),t=t0+jt*max(90.,t0*.0055);bool wide=true;int em=0;for(int i=0;i<520&&t<t1;i++){vec3 p=dd*t+vec3(0,120.,0);float ds=max(24.,t*.0020),B=max(90.,t*.0055);if(cd(p,false)<=0.){if(wide)t+=B;else{t+=ds;if(++em>7)wide=true;}continue;}/* found one: step back and go in slowly */if(wide){wide=false;em=0;t-=B*.95;t+=ds*jt;continue;}em=0;float q=cd(p,true);if(q>.0002){float od=0.;for(float k=0.;k<6.;k++){float s=38.*pow(1.75,k);od+=cd(p+uSun*s,k<4.)*s*.62;}float be=max(exp(-od),.6*exp(-od*.20));float po=1.-exp(-q*260.);vec3 S=tr*be*ph*mix(1.,po,.55)*3.0+amb*(.20+.80*sat((p.y-CB)/1500.))*.27;float a=exp(-q*ds);Lc+=Tc*(1.-a)*S;td+=Tc*(1.-a)*t;tw+=Tc*(1.-a);Tc*=a;if(Tc<.01)break;}t+=ds;}
  float dist=tw>0.?td/tw:0.;float fd=exp(-dist/26000.)*smoothstep(.012,.05,dd.y);Lc=mix(L*(1.-Tc),Lc,fd);
  vec2 q=dd.xz/dd.y*7500.;float ci=fbm(vec2(q.x*.00011+vn(q*.00004)*3.,q.y*.00035)+7.)*fbm(q*.0002+3.);ci=smoothstep(.22,.55,ci)*.42*smoothstep(.03,.25,dd.y);L=mix(L,L*.72+tr*(.05+.35*hg(c,.72)),ci);L=L*Tc+Lc;}
 // Midnight panorama, baked once into both sky and reflection maps.
 bool midnight=uSun.y<.021;
 if(midnight){
   float h=max(0.,d.y);
   L=L*.027+mix(vec3(.065,.051,.139),vec3(.003,.006,.031),smoothstep(0.,.48,h));
   float az=atan(d.x,d.z);
   float haze=smoothstep(.012,.14,h)*(1.-smoothstep(.6,.96,h));
   vec2 star=uv*vec2(1280.,640.);
   float seed=h12(floor(star));
   L+=vec3(.66,.86,1.)*step(.987,seed)*exp(-21.*dot(fract(star)-.5,fract(star)-.5))*haze*3.;
   for(int j=0;j<3;j++){
     float k=float(j),a=az+k*2.;
     float fold=.14+.09*k+.06*sin(4.*a)+.046*sin(7.*a+.8)+.017*sin(19.*a);
     float y=h-fold;
     float glow=smoothstep(-.021,.012,y)*exp(-max(y,0.)*13.);
     float ray=.33+.67*vn(d.xz*168.+k);
     L+=mix(vec3(.013,.53,.41),vec3(.39,.07,.65),smoothstep(.0,.17,y))*glow*ray*haze;
   }
 }
 // Dusk sky: an opaline planet over the avenues. The rings pass
 // in front of the lower limb, and disappear behind the upper one.
 if(uSun.y<.08 && !below){
   vec3 centre=normalize(vec3(.265,midnight?.285:.243,1.));
   vec3 axis=normalize(cross(centre,vec3(0,1,0))),up=cross(axis,centre);
   vec2 p=vec2(dot(d,axis),dot(d,up))/(midnight?.157:.105);
   p=mat2(.94,-.342,.342,.94)*p;
   float r=length(p),rr=length(p*vec2(1.,4.3));

   vec3 gold=vec3(2.7,1.19,.42),rose=vec3(.95,.23,.32);
   float gate=smoothstep(.025,.12,d.y)*smoothstep(.65,.9,dot(d,centre));
   if(!midnight)L=mix(L,L*vec3(.91,.78,1.08)+vec3(.064,.012,.081),smoothstep(0.,.23,d.y));
   L+=rose*.29*exp(-abs(r-1.)*3.)*gate;
   if(r<1.01){
     vec3 norm=vec3(p,sqrt(max(0.,1.-r*r)));
     float lit=dot(norm,normalize(vec3(1,.48,.3)));
     float cloud=fbm(p*vec2(2.1,12.)+fbm(p*5.))*.8;
     vec3 planet=mix(vec3(.105,.082,.21),mix(rose,gold,cloud),smoothstep(-.24,.6,lit));
     planet+=vec3(1.45,.65,.44)*pow(1.-norm.z,3.);
     L=mix(L,planet,gate*(1.-smoothstep(.994,1.006,r)));
   }
   if(rr>1.12&&rr<2.39&&(r>1.||p.y<0.)){
     float ring=smoothstep(1.12,1.24,rr)*(1.-smoothstep(2.13,2.39,rr));
     ring*=.48+.18*cos(90.*rr)+.15*sin(27.*rr);
     ring*=smoothstep(.015,.06,abs(rr-1.79));
     L=mix(L,gold*1.55,gate*ring);
   }
 }
 if(below)L*=mix(1.,.30,smoothstep(0.,-.35,d.y));/* what the ground sees: soft patches of shade drifting over town */if(!below){vec2 g=dd.xz/max(dd.y,.02)*1280.;float a=vn(g*.00052+uWind*31.)*.62+vn(g*.00137+uWind*17.)*.27+vn(g*.0041)*.11,th=.66-.25*(uCov-.30);Tc=min(Tc,1.-smoothstep(th,th+.09,a)*smoothstep(9500.,6500.,length(g)));}o=vec4(max(L,vec3(0)),Tc);}`);
const DN=prog('dn',FSQ,`uniform sampler2D tSky;in vec2 uv;out vec4 o;void main(){o=textureLod(tSky,uv,5.);}`);
export const sky={};let tTr,tMs,n3,pano,small,cover,ready=false;
const PW=PHONE?2048:4096;function init(){tTr=tex(256,128,'RGBA16F');tMs=tex(32,32,'RGBA16F');const S=64;n3=tex(S,S,'RGBA8',{d:S,repeat:true});for(let i=0;i<S;i++){const f=fbo([{tex:n3,layer:i}]);to(f);use(NZ,{uZ:(i+.5)/S});tri();f.del()}pano=tex(PW,PW/2,'RGBA16F',{mips:true,repeatX:true});small=tex(64,32,'RGBA32F');cover=tex(512,512,'RGBA16F',{repeat:true});sky.f=fbo([pano]);sky.fs=fbo([small]);ready=true}
export const SUN0=22;
export function bakeSky(sun,{haze=2.2,cov=.46,clouds=1,wind=[.13,.27]}={}){if(!ready)init();gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);const g={uHaze:haze,tTr,tMs,tN3:n3,uSun:sun,uSunE:[SUN0,SUN0,SUN0],uCov:cov,uClouds:clouds,uWind:wind};
  let f=fbo([tTr]);to(f);use(TR,g);tri();const px=new Float32Array(4),mu=sun[1]*.5+.5;gl.readPixels(Math.min(255,Math.floor(mu*256)),0,1,1,gl.RGBA,gl.FLOAT,px);f.del();f=fbo([tMs]);to(f);use(MS,g);tri();f.del();f=fbo([cover]);to(f);use(CV,g);tri();f.del();g.tCv=cover;
  to(sky.f);use(PANO,g);gl.enable(gl.SCISSOR_TEST);for(let i=0;i<16;i++){gl.scissor(0,i*PW/32,PW,PW/32);tri();gl.flush()}gl.disable(gl.SCISSOR_TEST);mip(pano);
  to(sky.fs);use(DN,{tSky:pano});tri();const d=new Float32Array(64*32*4);gl.readPixels(0,0,64,32,gl.RGBA,gl.FLOAT,d);const sh=Array.from({length:9},()=>[0,0,0]);
  for(let y=0;y<32;y++)for(let x=0;x<64;x++){const q=((y+.5)/32)*2-1,e=Math.sign(q)*q*q*Math.PI/2,a=((x+.5)/64-.5)*2*Math.PI,ce=Math.cos(e),n=[Math.sin(a)*ce,Math.sin(e),-Math.cos(a)*ce],w=ce*(Math.PI*Math.abs(q))*(2/32)*(2*Math.PI/64);const b=[.282095,.488603*n[1],.488603*n[2],.488603*n[0],1.092548*n[0]*n[1],1.092548*n[1]*n[2],.315392*(3*n[2]*n[2]-1),1.092548*n[0]*n[2],.546274*(n[0]*n[0]-n[1]*n[1])];for(let k=0;k<9;k++)for(let c=0;c<3;c++)sh[k][c]+=d[(y*64+x)*4+c]*b[k]*w}
  const K=[.282095*Math.PI,.488603*2.0944,.488603*2.0944,.488603*2.0944,1.092548*.7854,1.092548*.7854,.315392*.7854,1.092548*.7854,.546274*.7854];sky.sh=new Float32Array(27);for(let k=0;k<9;k++)for(let c=0;c<3;c++)sky.sh[k*3+c]=sh[k][c]*K[k];
  sky.tex=pano;const k=Math.max(0,Math.min(1,(sun[1]+.01)/.03));sky.sunE=sun[1]<.021?[.032,.055,.115]:[px[0]*SUN0*k,px[1]*SUN0*k,px[2]*SUN0*k];return sky}
