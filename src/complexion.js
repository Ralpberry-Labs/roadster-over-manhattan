import {lib} from './gl.js'
lib.skin=`
uniform float uSpots;uniform vec3 uBase,uLipC,uBeardC,uScalpC;uniform float uWho;uniform vec4 uMole[4];
// distance to the nearest and second-nearest scattered point, plus that point's own random number
vec3 vor(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),h=h33(i+g),r=g+h*.94-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h.x+h.y;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),fract(id*7.31));}
// height of the skin surface in metres: soft lumps, pores, and the net of tiny creases between them
float relief(vec3 p,float pore,float lip,float k){float h=(vn3(p*118.+3.)-.5)*.00021+(vn3(p*290.)-.5)*.00014+(vn3(p*760.+5.)-.5)*.000060;if(k>0.){vec3 a=vor(p*930.);h-=smoothstep(.40,.08,a.x)*(.30+.70*a.z)*pore*.000085*k;vec3 b=vor(p*vec3(1500.,1250.,1500.)+9.);h-=(1.-smoothstep(.02,.30,b.y-b.x))*.000020*(1.+lip*.6)*k;}return h;}
vec3 bump(vec3 n,vec3 p,float e,float pore,float lip,float k){vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);float h0=relief(p,pore,lip,k);vec2 g=vec2(relief(p+t*e,pore,lip,k),relief(p+b*e,pore,lip,k))-h0;return normalize(n-(t*g.x+b*g.y)/e);}
vec3 skinCol(vec3 p,vec4 A,vec4 B,float px,out float ro){float big=vn3(p*34.+uWho*9.),mid=vn3(p*98.+4.),sm=vn3(p*330.+9.),tin=vn3(p*1100.);
 float blood=B.x*(.62+.55*mid)*mix(1.,.70,uSpots)+.46*(mid-.5)+.32*(sm-.5)+.30*(big-.5)+.10*(tin-.5),mel=B.y*.75+.34*(big-.5)+.26*(vn3(p*180.+2.)-.5)+.16*(tin-.5);
 vec3 c=uBase*exp(-max(-.4,blood)*vec3(.05,.40,.33))*exp(-max(-.4,mel)*vec3(.15,.27,.36));
 // freckles and sun spots
 if(px<.0016){vec3 s=vor(p*(uWho>.5?84.:210.)+3.);float q=smoothstep(uWho>.5?.27:.24,.12,s.x+.10*(sm-.5))*step(uWho>.5?.70:.80,s.z)*(1.-A.y*.7);c*=mix(vec3(1),uWho>.5?vec3(.62,.46,.34):vec3(.70,.50,.40),q*.70*uSpots);
  // small freckles, dense on the cheeks and nose, and single dark ones
  vec3 f=vor(p*(uWho>.5?330.:290.)+11.);float fq=smoothstep(.30,.14,f.x+.08*(tin-.5))*step(uWho>.5?.80:.62,f.z+.30*(mid-.5))*(1.-A.y*.8)*(1.-A.x);c*=mix(vec3(1),vec3(.74,.55,.45),fq*uSpots*(.35+.65*fract(f.z*9.7)));}
 for(int i=0;i<4;i++){float d=length(p-uMole[i].xyz)-.0004*(sm-.5);c=mix(c,vec3(.17,.085,.055),smoothstep(uMole[i].w,uMole[i].w*.55,d)*.45);}
 // fine red threads beside the nose and on the cheeks
 float cap=smoothstep(.045,.0,abs(vn3(p*410.+vn3(p*900.))-.5))*smoothstep(.45,.95,B.x);c*=1.-cap*vec3(.03,.16,.12);
 c*=mix(vec3(1),uBeardC,A.y*(.70+.5*tin));c=mix(c,uScalpC*(.7+.6*tin),clamp(A.z*1.15-.08,0.,.90));
 c=mix(c,uLipC*(.72+.42*sm+.20*(tin-.5))*(1.-.18*smoothstep(.5,1.,A.x)),smoothstep(.05,.95,A.x)*.90);c=mix(c,vec3(.52,.25,.205),A.w*.72);
 ro=.60-.10*B.z+.09*(sm-.5)+.07*(tin-.5);ro=mix(ro,.46,A.x);ro=mix(ro,.60,A.z);ro=mix(ro,.17,smoothstep(.35,.9,A.w));return c;}
`;
lib.cornea=`
void cornea(vec3 vNe,vec3 vV,vec3 vE,vec3 uIr,vec3 uIr2,vec3 uSunL,float uPup,float uSd,
 out vec3 n,out vec3 dn,out vec3 c,out float ro,out float sp){
n=normalize(vNe);vec3 v=normalize(vV);float r=length(vE.xy),L=.00585;vec3 sc=vec3(.46,.415,.375);
 // white of the eye: warm, veined, pinker toward the corners
 float ed=smoothstep(.0060,.0118,abs(vE.x));float a=vn3(vE*vec3(330.,900.,330.)+uSd),b=vn3(vE*vec3(800.,1700.,800.)+uSd*2.);float ve=smoothstep(.055,.0,abs(a-.5))*.75+smoothstep(.05,.0,abs(b-.5))*.45;sc=mix(sc,vec3(.60,.26,.21),ve*(.10+.55*ed));sc=mix(sc,vec3(.60,.38,.32),ed*.42);sc*=.93+.10*vn3(vE*420.);
 c=sc;dn=n;ro=.085;sp=.8;float fr=smoothstep(L*1.10,L*.90,r)*step(0.,vE.z);
 if(fr>0.){vec3 d=refract(-v,n,1./1.336);float zi=.0094,k=(zi-vE.z)/min(d.z,-.12);vec2 q=vE.xy+d.xy*k;float ri=length(q)/.0057,an=atan(q.y,q.x);float f1=vn(vec2(an*17.+uSd,ri*2.6)),f2=vn(vec2(an*43.-uSd,ri*5.)),f3=vn(vec2(an*92.,ri*9.+uSd));float fib=.55+.89*f1*f1+.57*(f2-.5)+.34*(f3-.5);float col=smoothstep(.44,.36,ri+.05*(f1-.5));vec3 ir=mix(uIr,uIr2,col*.75+.15*f2)*fib*1.25;ir*=1.-.55*smoothstep(.36,.30,ri);ir*=mix(1.,.18,smoothstep(.78,1.,ri));
  float ring=exp(-abs(ri-.53-.063*(f2-.5))*22.);
  ir+=ring*vec3(.072,.034,.008)*f1;
  ir*=1.+.18*cos(an*33.+ri*3.)*smoothstep(.38,.83,ri);float cry=smoothstep(.72,.86,vn(vec2(an*7.+uSd,ri*4.5)));ir*=1.-.40*cry*(1.-smoothstep(.7,.95,ri));
  // sunlight focused by the dome lights up the far side of the iris
  vec3 sl=normalize(uSunL);float ca=max(0.,dot(normalize(q+1e-6),-normalize(sl.xy+1e-5)))*length(sl.xy);ir*=.72+1.15*ca*smoothstep(.25,.8,ri);ir=mix(vec3(.0025),ir,smoothstep(uPup-.03,uPup+.03,ri+.010*(f2-.5)));c=mix(sc,ir,fr);dn=normalize(mix(n,normalize(vec3(-q*46.,1.)),fr));ro=mix(ro,.025,fr);sp=1.;}
}
`
