// What you hear: wind, jets, the city below, the two of them talking, and the car radio turned down low.
// Sound is on from the start. Browsers only allow it after the first click, tap or key, so that is when it begins.
import{PHONE}from'./gl.js';import{scene,remark,waiting,event,mouth,phrase}from'./talk.js';import SONGS from'../data/radio.json';
let ac=null,N={},on=true,awake=false;const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};if(store('sound')==='0')on=false;
const noise=(c,s=2,brown)=>{const b=c.createBuffer(1,c.sampleRate*s,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=brown?(l+.02*w)/1.02:w;d[i]=brown?l*3.5:w}const n=c.createBufferSource();n.buffer=b;n.loop=true;n.start();return n};
const gain=(v,to)=>{const q=ac.createGain();q.gain.value=v;q.connect(to);return q},filt=(t,fr,q,to,g)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=fr;b.Q.value=q;if(g!==undefined)b.gain.value=g;b.connect(to);return b};
function build(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ac=new A();const out=ac.createGain();out.gain.value=0;const comp=ac.createDynamicsCompressor();/* only catches the peaks, so the wind does not breathe with every word */for(const[k,v]of Object.entries({threshold:-10,knee:10,ratio:6,attack:.003,release:.2}))comp[k].value=v;out.connect(comp).connect(ac.destination);
 const wg=gain(0,out),wf=filt('bandpass',500,.5,wg);noise(ac,3).connect(wf);const jg=gain(0,out),jf=filt('lowpass',900,.8,jg);noise(ac,2).connect(jf);const cg=gain(.05,out),cf=filt('lowpass',420,.4,cg);noise(ac,4,true).connect(cf);
 const hg=gain(.03,out),hf=filt('lowpass',700,2,hg);const os=[55,82.6,110.3].map((q,i)=>{const o=ac.createOscillator();o.type=i?'triangle':'sawtooth';o.frequency.value=q;o.connect(hf);o.start();return[o,q]});
 // the radio plays through small door speakers: no deep bass, no sparkle
 const rg=gain(VOL,out),rp=filt('peaking',1700,.8,rg,3),rl=filt('lowpass',5200,.6,rp),rh=filt('highpass',150,.7,rl);/* the two voices: close, the way people know them from interviews, with only a trace of the windscreen in front of them */
 const vg=gain(2.3,out),vi=filt('highpass',62,.6,filt('peaking',2700,.7,vg,1.2));for(const[t,g]of[[.0062,.09],[.0117,.05]]){const d=ac.createDelay(.05);d.delayTime.value=t;vi.connect(d).connect(filt('lowpass',3800,.5,gain(g,vg)))}
 N={out,wg,wf,jg,jf,cg,hg,os,vg,vi,rg,rin:rh};
 const d=window.__TALK&&window.__TALK();if(d){/* six minutes of speech unpacked: a phone keeps it at half the rate, which halves the memory */let dc=ac;if(PHONE)try{dc=new OfflineAudioContext(1,1,24000)}catch{}dc.decodeAudioData(d.buffer).then(b=>N.talk=b).catch(()=>{})}return true}
// ---- the talk goes on line by line. where = ['park','high',...]; flip = you look at them from the front, so left and right swap
let seq=null,idx=0,held=null,next=0,src=null,cap=null,told=0;const hush=()=>{if(src){try{src.stop()}catch{}src=null}cap=null;seq=held=null};
export const react=k=>{if(ac&&on&&awake)event(k,ac.currentTime)};
export function chat(where=[],flip,max=64){if(!ac||!on||ac.state!=='running'||!N.talk)return null;const t=ac.currentTime;if(!next)next=t+3.2;
 // a remark does not wait for the pause to end, only for the line that is being said
 if(waiting(t)&&next-t>.3&&(!cap||t>cap.b))next=t+.3;
 if(t>=next){const q=remark(t);if(q){if(seq&&idx<seq.length)held=[seq,idx];seq=q;idx=0}else if(!seq||idx>=seq.length){if(held){[seq,idx]=held;held=null}else{seq=scene(t,where);idx=0;told++}}
  const l=seq[idx++],[w,a,b]=l,d=b-a,p=w==='E'?-.24:.24;src=ac.createBufferSource();src.buffer=N.talk;if(ac.createStereoPanner){const n=ac.createStereoPanner();n.pan.value=flip?-p:p;src.connect(n).connect(N.vi)}else src.connect(N.vi);src.start(0,a,d+.06);cap={w,l,n:told,a:t,b:t+d,at:a};
  // Jensen is quick with an answer, Elon thinks first
  next=t+d+(idx<seq.length?(seq[idx][0]==='E'?.42:.22)+.2*Math.random():held?1.1:8+6*Math.random());duck(d+(idx<seq.length?.5:0))}
 return cap&&t<cap.b+.5?{...cap,s:phrase(cap.l,t-cap.a,max),k:Math.min(1,(t-cap.a)/.12,(cap.b+.5-t)/.2),m:t<cap.b?mouth(cap.at+t-cap.a):null}:null}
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
export const sound={get on(){return on},
 // called on every click, tap or key: the first one opens the sound
 wake(){if(!on)return;if(!ac&&!build())return;if(ac.state!=='running')ac.resume();if(!awake){awake=true;N.out.gain.setTargetAtTime(.55,ac.currentTime,.5);if(!document.hidden)tune()}},
 toggle(){on=!on;store('sound',on?'1':'0');if(on){awake=false;this.wake()}else if(ac){hush();next=0;gen++;if(playing){playing.stop();playing=null}if(el){el.pause();el.src='';el=null}now(null);N.out.gain.setTargetAtTime(0,ac.currentTime,.15);awake=false}return on},
 // the radio button walks through the stations and then switches the radio off
 radio(){if(!on){this.toggle();if(sta<0){sta=0;tune()}}else{sta=sta+1>=ST.length?-1:sta+1;tune()}store('radio',sta);return sta<0?'Radio off':ST[sta].n},radioOn:()=>sta>=0,
 // nothing plays on from a tab you are not looking at
 hide(h){if(!ac)return;if(h){ac.suspend();el&&el.pause()}else if(on&&awake){ac.resume();el&&el.play().catch(()=>{})}},
 // the soft two-note sign that the autopilot has taken over, or let go
 chime(up){if(!ac||!on||ac.state!=='running')return;const t=ac.currentTime;(up?[587,880]:[880,587]).forEach((f,i)=>{const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;v.gain.setValueAtTime(0,t+i*.13);v.gain.linearRampToValueAtTime(.16,t+i*.13+.02);v.gain.exponentialRampToValueAtTime(.001,t+i*.13+.55);o.connect(v).connect(N.out);o.start(t+i*.13);o.stop(t+i*.13+.6)})},
 set(v,b,h){if(!ac||!on)return;const t=ac.currentTime,s=Math.min(1,v/125);N.wg.gain.setTargetAtTime(.018+s*s*.30,t,.2);N.wf.frequency.setTargetAtTime(300+s*1500,t,.2);N.jg.gain.setTargetAtTime(.04+b*.20,t,.12);N.jf.frequency.setTargetAtTime(700+b*2600,t,.12);N.cg.gain.setTargetAtTime(.22*Math.exp(-h/90),t,.5);for(const[o,q]of N.os)o.frequency.setTargetAtTime(q*(1+s*.7+b*.25),t,.25)},
 // for the tests
 peek:()=>({state:ac&&ac.state,on,awake,sta,talk:!!N.talk,list:list&&list.length,playing:!!playing||!!el,vol:N.rg&&N.rg.gain.value,ac,N})};
