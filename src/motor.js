// The sound of the car: a big V8, worked out from numbers alone. Pressure pulses leave eight cylinders in firing order, run down two
// exhaust pipes and come out as a burble at idle and a growl at speed. On top: a turbo, gear changes, pops when you lift, and the nitro.
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=20251225;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
// a crossplane V8 fires every 90 degrees, but never evenly left and right. That unevenness is the burble
const BANK=[0,1,1,0,1,0,0,1],WEAK=[1,.58,.84,.46,.96,.52,.72,.40],HEAD=[0,1.1,.5,1.7,.8,2.1,1.3,.3];
// one loop of the engine at a steady speed, without a seam. load 1 = foot down, 0 = rolling. No two turns are alike, least of all when nothing pushes
export const TUNE={air:800,jt:[.016,.007],ja:[.45,.12],lope:.60,nz:[1.2,.60],mech:.18,hiss:[.035,.035],wide:.16,p1:.38,p2:.43,dull:.32,ms:.95};
export function engineLoop(rpm,load,SR=44100,P=TUNE){const cyc=120/rpm,low=1-ss(900,3400,rpm),K=Math.max(9,Math.round(lerp(1.5,2.9,low)/cyc)),n=Math.round(K*cyc*SR),st=n/K,S=[new Float32Array(n),new Float32Array(n)],mx=a=>lerp(a[0],a[1],load);
 const td=clamp(44/(6*rpm),.0010,.0056)*SR,ta=clamp(8/(6*rpm),.00012,.0009)*SR,wd=clamp(150/(6*rpm),.003,.030)*SR,len=Math.min(n,Math.ceil(Math.max(td*6,wd))),nz=mx(P.nz),jt=mx(P.jt)*(load?1:lerp(1,.8,low)),ja=mx(P.ja);let sl=0;
 for(let k=0;k<K;k++){sl+=(rnd()-.5-sl)*.6;const lope=1+(low*P.lope+.12)*sl;for(let i=0;i<8;i++){const b=S[BANK[i]];let a=lerp(1-.14*rnd(),WEAK[i],low*.9)*lope;/* now and then a cylinder hardly fires, the next one all the harder */const u=rnd()+rnd()-1;a*=u<0?1+u*ja:1+u*ja*1.3;const t0=(k+i/8+(rnd()-.5)*jt)*st+HEAD[i]*.001*SR,p=Math.floor(t0),f=t0-p;let z=0;
   for(let j=0;j<len;j++){const x=j+1-f,e=(1-Math.exp(-x/ta))*Math.exp(-x/td);z+=(rnd()*2-1-z)*.55;const w=x<wd?Math.sin(Math.PI*x/wd)*P.wide:0;b[(p+j+n)%n]+=a*(e*(1+nz*1.9*z)+w)}
   /* the valves: a light, dry tick on each side */const q=Math.floor((k+i/8+.05*rnd())*st),va=P.mech*(.5+rnd());let y=0,y2=0;for(let j=0;j<90;j++){y+=(rnd()*2-1-y)*.8;y2+=(y-y2)*.3;S[i&1][(q+j)%n]+=va*(y-y2)*Math.exp(-j/22)}}}
 // gas streaming through the pipes
 {const h=mx(P.hiss);let y=0,z=0;for(const b of S)for(let i=0;i<n;i++){y+=(rnd()*2-1-y)*.35;z+=(y-z)*.04;b[i]+=h*(y-z)*3}}
 // the pipe: what reaches the open end comes back upside down, a little duller, and again and again
 const pipe=(b,ms,g,lp)=>{const D=Math.round(ms*.001*SR),y=new Float32Array(n);let z=0;for(let r=0;r<2;r++)for(let i=0;i<n;i++){const d=y[(i-D+n)%n];z+=(d-z)*lp;y[i]=b[i]+g*z}return y};
 const low1=(b,fr)=>{const k=1-Math.exp(-TAU*fr/SR),y=new Float32Array(n);let z=0;for(let r=0;r<2;r++)for(let i=0;i<n;i++){z+=(b[i]-z)*k;y[i]=b[i]-z}return y};
 /* what you hear outside is not the stream itself but how quickly it changes */const out=b=>{const y=new Float32Array(n),k=Math.exp(-TAU*P.air/SR);let z=0;for(let r=0;r<2;r++)for(let i=0;i<n;i++){z=k*(z+b[i]-b[(i-1+n)%n]);y[i]=z}return y};
 const A=out(low1(pipe(pipe(S[0],8.9*P.ms,-P.p1,P.dull),2.3*P.ms,P.p2,.5),26)),B=out(low1(pipe(pipe(S[1],10.3*P.ms,-P.p1,P.dull),2.9*P.ms,P.p2,.5),26));
 let e=0;for(let i=0;i<n;i++)e+=A[i]*A[i]+B[i]*B[i];const g=.2/Math.sqrt(e/(2*n));for(let i=0;i<n;i++){const a=A[i]*g,b=B[i]*g;A[i]=a*.80+b*.34;B[i]=b*.80+a*.34}return{l:A,r:B,n,cycles:K,rpm,load}}
// noise with a lid on it: two soft low-pass filters whose limit (Hz) may move with time
const hush=(n,SR,f)=>{const o=new Float32Array(n);let a=0,b=0,k=0;for(let i=0;i<n;i++){if(!(i&15))k=1-Math.exp(-TAU*f(i/SR)/SR);a+=(rnd()*2-1-a)*k;b+=(a-b)*k;o[i]=b/Math.sqrt(k+1e-4)}return o};
const level=(o,m,end=800)=>{let p=0;for(const v of o)p=Math.max(p,Math.abs(v));for(let i=0;i<o.length;i++)o[i]*=m/p*Math.min(1,(o.length-i)/end);return o};
// a pop in the exhaust: fuel that burns too late. No tone in it at all, only a hard edge, a short roar, and the street answering
export const POP={t1:.010,t2:.042,a:1.4,b:1.5,c:.8,fb:1800,tail:.14,tt:.16,hard:2.1};
export function popShot(k,SR=44100,P=POP){const n=Math.round((.42+.02*k)*SR),t1=P.t1*(.75+.5*rnd()),t2=P.t2*(.75+.5*rnd()),A=hush(n,SR,()=>6500),B=hush(n,SR,t=>300+P.fb*Math.exp(-t/.022)),C=hush(n,SR,()=>120),R=hush(n,SR,t=>2600-3800*Math.min(.5,t)),o=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;o[i]=(1-Math.exp(-t/.00025))*(A[i]*P.a*Math.exp(-t/t1)+B[i]*P.b*Math.exp(-t/t2)+C[i]*P.c*Math.exp(-t/(t2*1.5)))}
 for(const[ms,g]of[[7.4+.9*k,-.34],[17+1.7*k,.20]]){const D=Math.round(ms*.001*SR);for(let i=n-1;i>=D;i--)o[i]+=g*o[i-D]}level(o,P.hard);for(let i=0;i<n;i++){const t=i/SR;o[i]=Math.tanh(o[i])+R[i]*P.tail*Math.min(1,t*90)*Math.exp(-t/P.tt)}return level(o,.9,2500)}
// the turbo lets go of its pressure: pshh-tu-tu-tu-tu
export function flutter(SR=44100){const T=.95,n=Math.round(T*SR),A=hush(n,SR,t=>3600-2100*ss(0,.7,t)),B=hush(n,SR,()=>700),o=new Float32Array(n);let ph=.2;for(let i=0;i<n;i++){const t=i/SR;ph+=(23-9*ss(0,.8,t))/SR;const c=.5-.5*Math.cos(TAU*Math.min(1,(ph%1)*1.25));o[i]=(A[i]-B[i]*.45)*(.8*Math.exp(-t/.085)+1.0*c*c*Math.exp(-t/.33))*Math.min(1,t*160)*Math.min(1,(T-t)*16)}return level(o,.8)}
// the nitro valve opens: a hard hiss, and a push of air you feel in the chest
export function purge(SR=44100){const T=1.2,n=Math.round(T*SR),A=hush(n,SR,()=>9000),L=hush(n,SR,()=>2600),W=hush(n,SR,t=>60+520*Math.exp(-t/.10)),o=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;o[i]=(A[i]-L[i]*.6)*.55*Math.min(1,t*260)*(.45*Math.exp(-t/.05)+.55*Math.exp(-t/.34))+W[i]*1.35*Math.min(1,t*60)*Math.exp(-t/.26)*Math.min(1,(T-t)*12)}return level(o,.9)}
// something goes past, close by: the air is squeezed, whoosh, and let go again. Low and soft at first, bright in the middle, gone at once
export function swish(k,SR=44100){const T=.50+.05*k,n=Math.round(T*SR),m=.13+.015*k,bell=(t,a,b)=>Math.exp(-(((t-m)/(t<m?a:b))**2)),A=hush(n,SR,t=>380+(2500+250*k)*bell(t,.05,.10)),L=hush(n,SR,t=>150+500*bell(t,.05,.10)),W=hush(n,SR,()=>140),o=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;o[i]=((A[i]-L[i]*.75)*bell(t,.055,.12)+W[i]*.28*bell(t,.08,.16))*Math.min(1,t*50)}return level(o,.8,1600)}
// ---- the gearbox: which gear, how many turns, how hard it pulls. Top speed of each gear in metres a second
const TOPS=[15,26,38,52,68,88,121],RED=7500,IDLE=790,RP=[790,1250,1900,2800,4000,5500,7400];
// everything that has to be worked out, one piece between two pictures so nothing stutters. The page starts this while you still read the welcome
let pot=null;const rest=ms=>new Promise(r=>setTimeout(r,ms));
export function cook(light,pause=()=>rest(60)){return pot||(pot=(async()=>{const SR=light?32000:44100,o={SR,L:[],pops:[]};for(const load of[1,0])for(const r of RP){o.L.push(engineLoop(r,load,SR));await pause()}for(let k=0;k<6;k++){o.pops.push(popShot(k,SR));await pause()}o.flutter=flutter(SR);await pause();o.purge=purge(SR);await pause();o.swish=[0,1,2].map(k=>swish(k,SR));return o})())}
export class Motor{
 constructor(ac,to,light){this.ac=ac;this.light=light;this.g=0;this.rpm=IDLE;this.gas=0;this.since=9;this.cut=0;this.crackle=0;this.due2=[];this.due=0;this.pop=0;this.on=false;this.nit=0;this.was=false;this.spool=0;this.lift=0;
  const G=(v,to)=>{const q=ac.createGain();q.gain.value=v;q.connect(to);return q},F=(t,f,q,to,g)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;if(g!==undefined)b.gain.value=g;b.connect(to);return b};
  const out=this.all=G(.36,to);this.eg=G(0,out);/* the walls of the street answer a moment later */for(const[t,g]of[[.103,.13],[.171,.09]]){const d=ac.createDelay(.4);d.delayTime.value=t;this.eg.connect(d);d.connect(F('lowpass',1500,.5,G(g,out)))}
  const e3=F('peaking',1000,.9,this.eg,4),e2=F('peaking',240,1.0,e3,4),e1=F('peaking',72,.9,e2,4);this.lp=F('lowpass',1200,.55,e1);const sh=ac.createWaveShaper(),c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;c[i]=(Math.tanh(3.2*(x+.10))-Math.tanh(.32))*.72}sh.curve=c;if(!light)sh.oversample='2x';sh.connect(this.lp);this.drive=G(1,sh);
  // noise that never stops, shaped by filters: the turbo's breath and the nitro jet
  const nb=ac.createBuffer(2,ac.sampleRate*2.7|0,ac.sampleRate);for(let k=0;k<2;k++){const d=nb.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}const ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;ns.start();
  this.tg=G(0,out);this.tf=F('bandpass',3000,3,this.tg);ns.connect(this.tf);this.to=ac.createOscillator();this.to.frequency.value=2000;this.tog=G(0,out);this.to.connect(this.tog);this.to.start();
  this.ng=G(0,out);const nm=G(.72,this.ng);this.nf=F('bandpass',500,.7,nm);const nf2=F('bandpass',1500,.8,G(.55,nm));this.nf2=nf2;ns.connect(this.nf);ns.connect(nf2);const lo=F('lowpass',110,.9,G(1.9,nm));ns.connect(lo);this.nh=G(0,out);const nh=F('highpass',4200,.6,this.nh);ns.connect(nh);
  /* the flame flutters */const lfo=ac.createOscillator(),lg=G(.20,nm.gain);lfo.type='triangle';lfo.frequency.value=23;lfo.connect(lg);lfo.start();
  this.pg=G(1,out);this.shots={}}
 async prepare(pause){const ac=this.ac,o=await cook(this.light,pause),mk=chs=>{const b=ac.createBuffer(chs.length,chs[0].length,o.SR);chs.forEach((c,i)=>b.copyToChannel(c,i));return b};this.shots={pops:o.pops.map(q=>mk([q])),flutter:mk([o.flutter]),purge:mk([o.purge]),swish:o.swish.map(q=>mk([q]))};
  const t=ac.currentTime+.06;this.v=o.L.map(q=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=mk([q.l,q.r]);s.loop=true;s.playbackRate.value=IDLE/q.rpm;g.gain.value=0;s.connect(g).connect(this.drive);s.start(t);return{s,g:g.gain,r:s.playbackRate,rpm:q.rpm,load:q.load}});this.on=true;pot=null;return this}
 shot(b,vol,rate=1,pan=0,at=0){const ac=this.ac,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p).connect(this.pg)}else g.connect(this.pg);s.start(ac.currentTime+at)}
 bang(a,at=0){const p=this.shots.pops;if(!p)return;this.shot(p[Math.random()*p.length|0],a*1.05,.72+.45*Math.random(),(Math.random()-.5)*.7,at);this.due2.push([this.ac.currentTime+at,a])}
 // side -1 left .. 1 right, power 0..1
 pass(side,p){const w=this.shots.swish;if(w)this.shot(w[Math.random()*3|0],(.22+.95*p)*(1+.75*this.nit),.80+.35*p+.12*Math.random(),side*.85)}
 // one step. v = speed, u = climbing, gas 0..1, nitro on or off, quiet 0..1 = how far it holds back (autopilot, or somebody is talking)
 step(dt,{v,u=0,gas=0,nitro=false,quiet=0}){const t=this.ac.currentTime;/* pop: fire in the exhaust, for the picture. It comes with the bang, not before it */this.pop*=Math.exp(-dt*15);this.due2=this.due2.filter(q=>q[0]>t||(this.pop=Math.max(this.pop,q[1]),false));if(!this.on)return;const T=TOPS,sp=Math.hypot(v,u*1.15);if(nitro)gas=1;this.since+=dt;this.slow=lerp(this.slow||0,(sp-(this.sp??sp))/dt,1-Math.exp(-dt*9));this.sp=sp;const brk=this.slow<-11&&gas<.2;this.cut=Math.max(0,this.cut-dt);
  // change up late with the foot down, early when cruising; change down with a blip
  let r=sp/T[this.g]*RED;const up=lerp(2900,7250,ss(.15,.85,gas));if(r>up&&this.g<6&&this.since>.30){this.g++;this.since=0;if(gas>.6){this.cut=.085;this.bang(nitro?.9:.55+.3*Math.random(),.03)}}else if(this.g>0&&this.since>.34&&sp/T[this.g-1]*RED<(brk?6900:up*.80)&&r<(gas>.6?5200:brk?4300:1750)){this.g--;this.since=0;if(sp>6){this.blip=brk?.20:.16;if(gas<.2&&sp>16&&Math.random()<.6)this.bang(.2+.35*Math.random(),.12)}}
  r=sp/T[this.g]*RED;this.blip=Math.max(0,(this.blip||0)-dt);const slip=gas*3900*(1-ss(3,15,sp));let want=Math.max(IDLE,r,slip)+(this.blip?brk?1500:900:0)+(nitro?260:0);if(this.cut)want*=.86;want=Math.min(want,RED+150);
  want*=1+.006*Math.sin(t*2.3)+.004*Math.sin(t*5.9+1)+.003*Math.sin(t*13.1+2);this.rpm+=(want-this.rpm)*(1-Math.exp(-dt*(want>this.rpm?(sp<15?5.5:16):(sp<4?2.6:11))));const g0=this.gas;this.gas+=(gas-this.gas)*(1-Math.exp(-dt*(gas>this.gas?14:20)));const N=this.rpm,n=ss(700,7200,N);
  // foot off at high revs: the exhaust crackles. The turbo sighs
  const spool=(.25+.75*n)*this.gas*(nitro?1.25:1);this.spool+=(spool-this.spool)*(1-Math.exp(-dt*(spool>this.spool?1.9:6)));if(gas<.2&&this.lift<.2&&g0>.55){if(N>2600)this.crackle=lerp(.9,2.3,n);if(this.top>.42)this.shot(this.shots.flutter,.14+.20*this.top,.92+.16*Math.random());this.top=0}this.lift=gas<.2?this.lift+dt:0;this.top=Math.max((this.top||0)*Math.exp(-dt*1.2),this.spool);if(gas>.3)this.crackle=0;
  if(this.crackle>0){this.crackle-=dt;this.due-=dt;if(this.due<0){this.bang((.22+.72*Math.random()**1.7)*lerp(.55,1,n));/* one after the other, as the cylinders come round */const c=60/N;this.due=c*Math.max(2,Math.round((.045+.13*Math.random()**1.5)/c))}}
  // nitro
  if(nitro&&!this.was){this.shot(this.shots.purge,1.0);this.bang(.95,.05)}if(!nitro&&this.was){this.crackle=2.1;this.due=.09;this.shot(this.shots.flutter,.42,1)}this.was=nitro;this.nit+=((nitro?1:0)-this.nit)*(1-Math.exp(-dt*(nitro?9:11)));this.pushT=nitro?(this.pushT||0)+dt:0;
  const set=(p,x,tc)=>p.setTargetAtTime(x,t,tc),L=this.gas,hush=1-quiet;
  for(const q of this.v)set(q.r,N/q.rpm,.012);/* the two nearest loops share the sound; every loop turns at the same pace, so they never fight */let i=0;while(i<RP.length-2&&N>RP[i+1])i++;const f=clamp(Math.log(N/RP[i])/Math.log(RP[i+1]/RP[i])),w=RP.map((_,k)=>k===i?Math.cos(f*TAU/4):k===i+1?Math.sin(f*TAU/4):0),cl=Math.sin(clamp(L*1.15)*TAU/4),cc=Math.cos(clamp(L*1.15)*TAU/4);for(const q of this.v)set(q.g,w[RP.indexOf(q.rpm)]*(q.load?cl:cc),.018);
  const cut=this.cut?.30:1;set(this.drive.gain,lerp(1.15,1.95,L)*lerp(1,1.25,n)*(1+.30*this.nit),.02);set(this.lp.frequency,lerp(3300,4100,n)+L*lerp(900,3600,n)+this.nit*1500,.03);set(this.eg.gain,/* a waiting engine has to be heard over the radio */(1+.8*(1-ss(900,2300,N)))*lerp(.36,.60,n)*lerp(this.crackle>0?.52:.60,1,L)*(1+.12*this.nit)*cut*hush,this.cut?.008:.03);
  const s=clamp(this.spool,0,1.2);set(this.to.frequency,1500+s*4300,.05);set(this.tog.gain,.0075*s*s*hush,.05);set(this.tf.frequency,1900+s*3900,.05);set(this.tg.gain,.060*s*hush,.05);
  const k=ss(0,1.3,this.pushT);set(this.ng.gain,this.nit*lerp(.42,.60,k)*(1-quiet*.6),.03);set(this.nf.frequency,380+720*k,.08);set(this.nf2.frequency,1300+1500*k,.08);set(this.nh.gain,this.nit*.055*(1-quiet*.6),.04);this.pg.gain.setTargetAtTime(1-quiet*.55,t,.05)}
}
