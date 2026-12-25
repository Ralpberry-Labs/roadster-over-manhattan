// How much to draw. Everybody starts at Best: computers, tablets and phones. The first second or two of the flight show whether this device can hold it.
// If it cannot, it first draws fewer dots, and only when that is not enough does it draw less. Every visit starts at Best again.
// ?q=0…3 in the address, or the Quality switch in the menu, fixes a level for this visit, fully sharp, until you choose Auto again. The next visit starts at Best again.
export const LEVELS=[
 {n:'Light', px:.62e6,min:.55,up:1.6,far:.42,sh:1024,casc:2,spec:20,wave:8, blur:0},
 {n:'Medium',px:1.2e6,min:.55,up:1.8,far:.68,sh:1024,casc:3,spec:32,wave:11,blur:1},
 {n:'High',  px:2.1e6,min:.55,up:2,far:1,  sh:2048,casc:4,spec:56,wave:15,blur:1},
 {n:'Best',  px:3.7e6,min:.55,up:2,far:1.35,sh:2048,casc:4,spec:72,wave:19,blur:1}];
/* a level picked in the menu lasts for this visit only: the next visit starts at Best again */const store=(k,v)=>{try{const S=k==='quality'?sessionStorage:localStorage;if(k==='quality')localStorage.removeItem(k);if(v===undefined)return S.getItem(k);v===null?S.removeItem(k):S.setItem(k,v)}catch{return null}};
const soft=gl=>{try{const e=gl.getExtension('WEBGL_debug_renderer_info');return/swiftshader|llvmpipe|software|basic render/i.test(e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL)||'')}catch{return false}};
const HOUR=36e5;
// on a computer Best draws up to this many dots: a large sharp screen gets nearly all of its own. If that is too much for the machine, the flight shows it within a second or two and it draws fewer
export const BIG=6.2e6;export function roomy(phone){if(!phone)LEVELS[3].px=BIG}
export const quality={level:3,fixed:false,soft:false,get q(){return LEVELS[this.level]},
 init(gl){const tries=globalThis.__tries||0;if(tries)store('quality',null);const f=new URLSearchParams(location.search).get('q')??store('quality');if(f!==null&&f!==''&&LEVELS[+f]){this.level=+f;this.fixed=true;return this}
  /* two things are remembered for a while, or they would happen again on every visit: a graphics chip that gave up, and a phone that ran out of room while starting */
  const n=tries;if(n)this.short(Math.max(0,2-n),24*7);const l=(store('gaveup')||'').split(':');this.soft=soft(gl);this.level=this.soft?0:LEVELS[+l[0]]&&l[0]!==''&&Date.now()<+l[1]?+l[0]:3;return this},
 short(l,hours){store('gaveup',l+':'+(Date.now()+hours*HOUR))},
 // the graphics chip gave up at this level: come back one lower
 crashed(){store('quality',null);if(this.level>0)this.short(--this.level,1)},
 // the switch in the menu: a level that stays, or null for Auto, which starts at Best again
 pick(l){this.fixed=l!==null;this.level=l??3;store('quality',this.fixed?String(l):null);store('gaveup',null);return'Quality: '+(this.fixed?this.q.n:'Auto')},
 // the Q key: Auto, Best, High, Medium, Light, and round again
 next(){return this.pick(!this.fixed?3:this.level?this.level-1:null)}};
// ---- keeping up. This decides how sharp and how rich the picture is. It knows nothing about the graphics chip, so it can be tested on its own (tools/keep.mjs).
// Milliseconds per picture: up to ok it is steady, above drop it has to draw less, aim is what a change aims at. smooth is what a new picture for every refresh of the screen takes.
export const PACE=phone=>phone?{ok:36,drop:48,aim:29,smooth:14.5}:{ok:35,drop:45,aim:28,smooth:14.5};
// down to this share of the dots nobody sees a difference, because each picture is put together from several
const FINE=.75;
// what one picture costs at a level, next to Best with the same number of dots; and how much of the time goes with the dots, before the device has shown it
const RICH=[.60,.74,.90,1],DOTS=.6;
// where to start: ms = one small picture behind the loading screen. It only tells the weak from the strong; the flight itself shows the rest within a second or two
export function first(ms,phone,top=3){const slow=ms/(phone?60:45),l=slow<1?3:slow<2?2:slow<4?1:0;/* a computer that is quick enough for Best starts with every dot of it */return{level:Math.min(top,l),scale:phone?.75:l===3?1:.85}}
// while flying: tell it how long every picture took (see) and now and then how much of that was work and not waiting for the screen (busy). It answers with what to change, or null
export class Keeper{constructor(phone,top=3){this.P=PACE(phone);this.top=top;this.ema=16;this.dots=DOTS;this.full=phone?1.4e6:BIG;this.reset()}
 reset(scale=1){this.scale=scale;this.L=[];this.W=[];this.sum=this.age=this.fails=this.rest=this.calm=this.cap=0;this.same=1;this.up=this.down=null;this.skip=3}
 busy(ms){this.W.push(ms);if(this.W.length>5)this.W.shift()}
 /* time for one picture at level l with share s of its dots, next to the same at Best with all of them */
 cost(l,s){return RICH[l]*(1-this.dots+this.dots*Math.min(1,LEVELS[l].px/this.full)*s*s)}
 /* the share of dots with which level l takes goal ms, when it takes ms now */
 fit(ms,l0,l,goal){const c=this.cost(l0,this.scale)*goal/ms/RICH[l]-1+this.dots;return Math.sqrt(Math.max(0,c/(this.dots*Math.min(1,LEVELS[l].px/this.full))))}
 set(l0,s0,e,level,scale,dir){const from={level:l0,scale:s0,e,w:this.w};this.scale=Math.min(1,scale);this.up=dir>0?from:null;this.down=dir<0?from:null;this.L=[];this.W=[];this.sum=this.age=0;this.skip=3;return{level,scale:this.scale}}
 see(ms,level,fixed){const P=this.P,lo=LEVELS[level].min,s=this.scale;this.ema+=(Math.min(ms,400)-this.ema)*(ms>90?.12:.05);if(this.rest>0)this.rest-=ms;if(this.skip>0){this.skip--;return null}
  this.age+=ms;this.L.push(ms);this.sum+=ms;while(this.sum-this.L[0]>1100&&this.L.length>5)this.sum-=this.L.shift();const n=this.L.length;
  /* a judgement needs a second of flight; if it crawls, five pictures are enough */if(this.age<1000&&!(n>4&&this.sum>n*95))return null;
  /* a hiccup says nothing about the device: the slowest sixth does not count */const q=this.L.slice().sort((a,b)=>a-b).slice(0,Math.ceil(n*.84)),e=q.reduce((a,b)=>a+b,0)/q.length,w=this.W.length?this.W.slice().sort((a,b)=>a-b)[this.W.length>>1]:0,t=w?Math.min(e,w):e;this.w=w||e;
  if(e>P.ok){const u=this.up,d=this.down;
   if(u&&!(this.cap&&e<u.e*1.35)){/* a better picture that did not hold: back, and wait longer before the next try */this.fails++;this.rest=2500*(1+this.fails*this.fails*1.5);return this.set(level,s,e,u.level,u.scale,0)}
   if(d&&e>d.e*.92&&this.w>d.w*.92){/* drawing less made no difference, so that is not the reason (another program is busy, or the processor is): back to the better picture */this.rest=2e4*this.same;this.same=Math.min(8,this.same*2);this.cap=e;return this.set(level,s,e,d.level,d.scale,0)}
   this.down=null;if(this.rest>0&&this.cap&&e<this.cap*1.4){/* then a richer one costs nothing either */if(!fixed&&level<this.top&&this.age>3000&&!this.fails){this.up=null;return this.set(level,s,e/1.1,level+1,s,1)}return null}this.cap=0;
   const f=this.fit(e,level,level,P.aim);if(f>=lo||fixed||!level||e*this.cost(level,lo)/this.cost(level,s)<P.drop)return s>lo+.01?this.set(level,s,e,level,Math.max(lo,Math.min(s-.04,f)),-1):null;
   if(s>lo+.01&&this.age<2500&&e<P.drop*2.2)return this.set(level,s,e,level,lo,-1);
   /* as few dots as it gets and still slow: draw less */const l=level-(e*this.cost(level-1,LEVELS[level-1].min)/this.cost(level,s)>P.drop&&level>1?2:1);return this.set(level,s,e,l,Math.max(LEVELS[l].min,Math.min(1,this.fit(e,level,l,P.aim))),-1)}
  this.down=null;if(this.up&&this.age>2200){this.up=null;this.fails=Math.max(0,this.fails-1)}
  const calm=e<20;/* with a few dots less it would be smooth, and nobody would miss them */if(!calm&&!fixed&&s>FINE+.01&&!(this.calm>0&&this.rest>0)){const f=this.fit(t,level,level,P.smooth);if(f>=FINE&&f<s-.03){this.calm=1;this.rest=30000;return this.set(level,s,e,level,f,0)}}
  if(this.rest>0&&this.fails||this.up)return null;
  /* room to spare: more dots at once, as many as fit; then a richer level */const goal=calm&&!fixed&&s>=FINE-.01?P.smooth:P.ok-3;let f=Math.min(1,this.fit(t,level,level,goal));if(s<FINE&&f>FINE&&calm&&!fixed)f=Math.max(FINE,Math.min(f,this.fit(t,level,level,P.smooth)));
  if(!w)f=Math.min(f,s+.12);if(s<1&&f>s+.04&&this.age>(w?1000:2500))return this.set(level,s,e,level,f,1);
  if(!fixed&&level<this.top&&this.age>(this.fails?6000:2500)){const g=Math.min(1,this.fit(t,level,level+1,P.ok-3));if(g>=Math.min(FINE,LEVELS[level+1].min+.1))return this.set(level,s,e,level+1,Math.min(g,Math.max(FINE,this.fit(t,level,level+1,P.smooth))),1)}
  return null}}
