// What you hear: the engine, wind, jets, the city below, the two of them talking, and the car radio turned down low.
// Sound is on from the start. Browsers only allow it after the first click, tap or key, so that is when it begins.
import{PHONE}from'./gl.js';import{next as pick,remark,waiting,event,mouth,phrase,SHUT,count}from'./talk.js';import{Motor,cook}from'./motor.js';import SONGS from'../data/radio.json';
let ac=null,N={},on=true,awake=false;const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};if(store('sound')==='0')on=false;
const noise=(c,s=2,brown)=>{const b=c.createBuffer(1,c.sampleRate*s,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=brown?(l+.02*w)/1.02:w;d[i]=brown?l*3.5:w}const n=c.createBufferSource();n.buffer=b;n.loop=true;n.start();return n};
const gain=(v,to)=>{const q=ac.createGain();q.gain.value=v;q.connect(to);return q},filt=(t,fr,q,to,g)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=fr;b.Q.value=q;if(g!==undefined)b.gain.value=g;b.connect(to);return b};
function build(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ac=new A();const out=ac.createGain();out.gain.value=0;const comp=ac.createDynamicsCompressor();/* only catches the peaks, so the wind does not breathe with every word */for(const[k,v]of Object.entries({threshold:-10,knee:10,ratio:6,attack:.003,release:.2}))comp[k].value=v;out.connect(comp).connect(ac.destination);
 /* between walls the wind roars louder */const wn=gain(1,out),wg=gain(0,wn),wf=filt('bandpass',500,.5,wg);noise(ac,3).connect(wf);const jg=gain(0,out),jf=filt('lowpass',900,.8,jg);noise(ac,2).connect(jf);const cg=gain(.05,out),cf=filt('lowpass',420,.4,cg);noise(ac,4,true).connect(cf);
 const hg=gain(.006,out),hf=filt('lowpass',700,2,hg);const os=[55,82.6,110.3].map((q,i)=>{const o=ac.createOscillator();o.type=i?'triangle':'sawtooth';o.frequency.value=q;o.connect(hf);o.start();return[o,q]});
 // the radio plays through small door speakers: no deep bass, no sparkle
 const rg=gain(VOL,out),rp=filt('peaking',1700,.8,rg,3),rl=filt('lowpass',5200,.6,rp),rh=filt('highpass',150,.7,rl);/* the two voices: close, the way people know them from interviews, with only a trace of the windscreen in front of them */
 const vg=gain(2.3,out),vi=filt('highpass',62,.6,filt('peaking',2700,.7,vg,1.2));for(const[t,g]of[[.0062,.09],[.0117,.05]]){const d=ac.createDelay(.05);d.delayTime.value=t;vi.connect(d).connect(filt('lowpass',3800,.5,gain(g,vg)))}
 const mg=gain(1,out),motor=new Motor(ac,mg,PHONE);motor.prepare().catch(()=>{});
 N={out,wn,wg,wf,jg,jf,cg,hg,os,vg,vi,rg,mg,motor,rin:rh};
 fetchTalk();return true}
// ---- the talk. Every piece is a short stereo recording, Elon on the left track and Jensen on the right, so they can laugh into each other's words.
// It is unpacked only when its turn comes. where = ['park','high',...]; flip = you look at them from the front, so left and right swap
let bytes=null,asked=false,url=null;async function fetchTalk(){if(asked)return;asked=true;url=window.__TALKURL||'talk.bin';try{bytes=typeof window.__TALK==='function'?window.__TALK():new Uint8Array(await(await fetch(url,{priority:'low'})).arrayBuffer())}catch{asked=false}}
/* one piece: cut from the whole recording once that is here, else just its own bytes from the server (a server that sends everything instead is fine too). So the first line can play while the rest is still on its way */
async function part(p){if(bytes)return bytes.slice(p.o,p.o+p.n);const r=await fetch(url,{headers:{Range:`bytes=${p.o}-${p.o+p.n-1}`}});if(!r.ok)throw new Error('talk '+r.status);const b=new Uint8Array(await r.arrayBuffer());if(r.status===206)return b;bytes=b;return b.slice(p.o,p.o+p.n)}
let cur=null,held=null,ahead=null,next=0,told=0;const hush=()=>{if(cur){try{cur.src.stop()}catch{}}cur=held=null};
export const react=k=>{if(ac&&on&&awake)event(k,ac.currentTime)};
const unpack=async p=>ac.decodeAudioData((await part(p)).buffer);
function play(p,b,from,flip){const src=ac.createBufferSource(),t=ac.currentTime+.02,g=ac.createGain();src.buffer=b;const sp=ac.createChannelSplitter(2);src.connect(g).connect(sp);for(const[ch,x]of[[0,-.24],[1,.24]]){const n=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(n.pan)n.pan.value=flip?-x:x;sp.connect(n,ch);n.connect(N.vi)}
 if(from>0){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.03)}src.start(t,from);cur={p,b,src,g,t0:t-from,n:told,end:t-from+p.d};duck(p.d-from);return cur}
function start(p,flip,from=0){const me=start.id=(start.id||0)+1;next=ac.currentTime+4;unpack(p).then(b=>{if(me!==start.id||!on)return;play(p,b,from,flip);next=cur.end+(held?.9:p.k==='remark'?2.5:3.5+4*Math.random())}).catch(()=>{next=ac.currentTime+2})}
export function chat(where=[],flip,max=64){if(!ac||!on||ac.state!=='running'||!asked)return null;const t=ac.currentTime;if(!next)next=t+1.1;
 if(cur){const T=t-cur.t0;/* a remark does not wait for the end of the conversation, only for the line that is being said; afterwards they pick it up again */if(cur.p.k!=='remark'&&waiting(t)){const L=cur.p.l,i=L.findIndex(l=>l[1]>T),clear=!L.some(l=>l[1]<=T&&l[2]>T+.12);if(i>0&&clear&&t<cur.end-.3){const q=remark(t);if(q){if(L.length-i>1&&cur.p.k==='scene')held=[cur.p,Math.max(0,L[i][1]-.05)];cur.g.gain.setTargetAtTime(0,t,.02);try{cur.src.stop(t+.12)}catch{}cur=null;start(q,flip)}}}if(cur&&t>cur.end+.45)cur=null}
 else if(waiting(t)&&next-t>.25&&next-t<9&&!start.busy)next=t;
 if(!cur&&t>=next){const q=remark(t);if(q)start(q,flip);else if(held){const[p,f]=held;held=null;start(p,flip,f)}else{const p=pick(t,where);if(p){told++;start(p,flip)}else next=t+6}}
 if(!cur)return null;const T=t-cur.t0,L=cur.p.l;let l=null;for(const q of L)if(q[1]<=T+.03)l=q;if(!l||T>l[2]+.5)return{n:cur.n,s:null,E:mouth(cur.p,'E',T),J:mouth(cur.p,'J',T)};
 return{w:l[0],n:cur.n,s:phrase(l,T-l[1],max),live:T<l[2],E:mouth(cur.p,'E',T),J:mouth(cur.p,'J',T)}}
const speaking=()=>cur&&ac.currentTime<cur.end+.2;
// ---- the radio. Songs about New York as the record companies' own half-minute clips from Apple, or two real New York stations, live.
// Nothing is stored here: data/radio.json only holds the songs' addresses at Apple, and the music comes straight from there
const VOL=.20,ST=[{n:'Songs of New York'},{n:'Hot 97, live',u:'https://playerservices.streamtheworld.com/api/livestream-redirect/WQHTFMAAC.aac',t:'Hot 97',a:'New York, live',l:'https://www.hot97.com'},{n:'WFUV 90.7, live',u:'https://onair.wfuv.org/onair-hi',t:'WFUV 90.7',a:'New York, live',l:'https://wfuv.org'}];
let sta=store('radio')===null?0:+store('radio'),list=null,at=0,gen=0,el=null,ready=null,playing=null,now=()=>{};export const onSong=f=>{now=f};
const duck=s=>{const g=N.rg.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(VOL*.42,t,.18);g.setTargetAtTime(VOL,t+s+.5,.7)};
const songs=()=>{if(list)return list;const a=SONGS.map(q=>({t:q[1],a:q[2],u:q[3],l:q[4]}));/* the first two always open the show, the rest is shuffled */const h=a.splice(0,2);for(let i=a.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[a[i],a[k]]=[a[k],a[i]]}return list=[...h,...a]};
const load=async s=>{const r=await fetch(s.u);if(!r.ok)throw r.status;return{s,b:await ac.decodeAudioData(await r.arrayBuffer())}};
async function show(g){try{const L=songs();let miss=0;while(g===gen){const p=ready||load(L[at%L.length]);ready=null;at++;let q;try{q=await p}catch{/* no signal */await new Promise(r=>setTimeout(r,1500));if(++miss>4)throw 0;continue}miss=0;if(g!==gen)return;ready=load(L[at%L.length]);ready.catch(()=>{});
  const n=ac.createBufferSource(),v=ac.createGain(),t=ac.currentTime+.05,d=q.b.duration;n.buffer=q.b;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(1,t+1.1);v.gain.setValueAtTime(1,t+d-2.2);v.gain.linearRampToValueAtTime(0,t+d-.05);n.connect(v).connect(N.rin);n.start(t);playing={stop(){try{v.gain.cancelScheduledValues(0);v.gain.setTargetAtTime(0,ac.currentTime,.12);n.stop(ac.currentTime+.6)}catch{}}};now(q.s);
  await new Promise(r=>{n.onended=r});if(g===gen){playing=null;dial(.45);await new Promise(r=>setTimeout(r,350))}}}catch{if(g===gen){now(null)}}}
// a breath of static between two songs
function dial(s){const n=noise(ac,1),f=filt('bandpass',1900,1.2,N.rin),v=ac.createGain(),t=ac.currentTime;n.connect(v).connect(f);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.10,t+.08);v.gain.linearRampToValueAtTime(0,t+s);n.stop(t+s+.1)}
function tune(){const g=++gen;if(playing){playing.stop();playing=null}if(el){el.pause();el.src='';el=null}now(null);if(!ac||!on||sta<0)return;dial(.6);if(!ST[sta].u){show(g);return}
 const s=ST[sta],a=el=new Audio();a.crossOrigin='anonymous';a.preload='none';a.src=s.u;try{/* the live stations come in quieter than the clips */ac.createMediaElementSource(a).connect(gain(2.2,N.rin))}catch{return}a.play().then(()=>{if(g===gen)now(s)}).catch(()=>{if(g===gen){sta=0;tune()}})}
let quiet=0;
export const sound={get on(){return on},
 // every frame: what the engine has to do. It holds back on autopilot, and steps back again while one of them speaks
 drive(dt,o){if(!ac||!on||ac.state!=='running')return;const t=ac.currentTime,q=1-(o.auto&&!o.nitro?.42:.62)*(speaking()?.55:1);quiet+=(q-quiet)*(1-Math.exp(-dt*(q>quiet?7:3)));N.motor.step(dt,{...o,quiet});N.wn.gain.setTargetAtTime(1+.9*(o.near||0),t,.09)},
 // something close goes past on one side
 pass(side,p){if(ac&&on&&ac.state==='running')N.motor.pass(side,p)},
 // how hard the exhaust is spitting fire right now, 0..1
 fire:()=>on&&N.motor&&ac.state==='running'?N.motor.pop:0,
 // the engine is worked out while the welcome is still on the screen
 warm:()=>{fetchTalk();if(on&&!ac)cook(PHONE)},
 // called on every click, tap or key: the first one opens the sound
 wake(){if(!on)return;if(!ac&&!build())return;if(ac.state!=='running')ac.resume();if(!awake){awake=true;N.out.gain.setTargetAtTime(.55,ac.currentTime,.5);if(!document.hidden)tune()}},
 toggle(){on=!on;store('sound',on?'1':'0');if(on){awake=false;this.wake()}else if(ac){hush();next=0;gen++;if(playing){playing.stop();playing=null}if(el){el.pause();el.src='';el=null}now(null);N.out.gain.setTargetAtTime(0,ac.currentTime,.15);awake=false}return on},
 // the radio button walks through the stations and then switches the radio off
 radio(){if(!on){this.toggle();if(sta<0){sta=0;tune()}}else{sta=sta+1>=ST.length?-1:sta+1;tune()}store('radio',sta);return sta<0?'Radio off':ST[sta].n},radioOn:()=>sta>=0,
 // nothing plays on from a tab you are not looking at
 hide(h){if(!ac)return;if(h){ac.suspend();el&&el.pause()}else if(on&&awake){ac.resume();el&&el.play().catch(()=>{})}},
 // the soft two-note sign that the autopilot has taken over, or let go
 /* something was struck: one short dull knock, louder the faster */thud(k=1){if(!ac||!on||ac.state!=='running')return;const t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(44,t+.16);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.1+.28*k,t+.012);v.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(v).connect(N.out);o.start(t);o.stop(t+.26)},
 chime(up){if(!ac||!on||ac.state!=='running')return;const t=ac.currentTime;(up?[587,880]:[880,587]).forEach((f,i)=>{const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;v.gain.setValueAtTime(0,t+i*.13);v.gain.linearRampToValueAtTime(.16,t+i*.13+.02);v.gain.exponentialRampToValueAtTime(.001,t+i*.13+.55);o.connect(v).connect(N.out);o.start(t+i*.13);o.stop(t+i*.13+.6)})},
 set(v,b,h){if(!ac||!on)return;const t=ac.currentTime,s=Math.min(1,v/125);N.wg.gain.setTargetAtTime(.010+s*s*.13,t,.2);N.wf.frequency.setTargetAtTime(300+s*1500,t,.2);N.jg.gain.setTargetAtTime(.014+b*.045,t,.12);N.jf.frequency.setTargetAtTime(700+b*2600,t,.12);N.cg.gain.setTargetAtTime(.22*Math.exp(-h/90),t,.5);for(const[o,q]of N.os)o.frequency.setTargetAtTime(q*(1+s*.7+b*.25),t,.25)},
 // for the tests
 peek:()=>({lines:count(),state:ac&&ac.state,on,awake,sta,talk:asked,whole:!!bytes,piece:cur&&cur.p.i,told,list:list&&list.length,playing:!!playing||!!el,vol:N.rg&&N.rg.gain.value,ac,N})};
