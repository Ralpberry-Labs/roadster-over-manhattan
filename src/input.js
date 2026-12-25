// Hands on the wheel. Keyboard, thumbs and gamepad all end up as the same few numbers in `hand`.
// Phone, always lying down: a stick appears wherever the left thumb lands (left, right, up, down), pedals sit under the right one. The car cruises by itself.
// Keyboard: W or arrow up goes, S brakes, A and D steer, Space is up, arrow down, Shift or X is down, E is nitro.
import{canvas,clamp}from'./gl.js';
const $=s=>document.querySelector(s),now=()=>performance.now();
// The picture always lies down. On a phone held upright the page is turned a quarter, so a finger's place has to be turned back: size of the picture, and where in it something was touched
export const stage=()=>window.__st||{w:innerWidth,h:innerHeight,turn:false};const spot=e=>stage().turn?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
// buttons and signs step back when nothing has moved for a moment
let qt=0,moved=0;export function stir(){const c=document.body.classList;moved=now();c.remove('quiet');clearTimeout(qt);const f=()=>{if(c.contains('help')||c.contains('boot'))qt=setTimeout(f,1500);else c.add('quiet')};qt=setTimeout(f,3600)}
export const key={},hand={x:0,y:0,go:0,brake:0,nitro:false,fast:0,direct:false,touch:false};
// a tap on up or down moves the car a little and it stays there; hold for more and more; tap and then hold for full speed at once
export const TAP={go:{t:-9e9,on:false},back:{t:-9e9,on:false},up:{t:-9e9,on:false},down:{t:-9e9,on:false}},/* W goes forward; W, then W goes up, and so does Space */NAME={KeyW:'go',ArrowUp:'go',go:'go',KeyS:'back',Space:'up',PageUp:'up',up:'up',ArrowDown:'down',ShiftLeft:'down',ShiftRight:'down',ControlLeft:'down',ControlRight:'down',KeyX:'down',KeyF:'down',PageDown:'down',down:'down'};
const LIT={KeyW:'go',ArrowUp:'go',KeyS:'brake',KeyB:'brake',KeyE:'nitro',KeyN:'nitro',Space:'up',PageUp:'up',ArrowDown:'down',ShiftLeft:'down',ShiftRight:'down',ControlLeft:'down',ControlRight:'down',KeyX:'down',KeyF:'down',PageDown:'down'};
let hop=()=>{};export const onHop=f=>{hop=f};
export function press(k,on){const n=NAME[k],d=TAP[n],t=now();key[k]=on;/* the controls on the screen light up with the keys */if(LIT[k])$('#pads [data-k='+LIT[k]+']')?.classList.toggle('on',on);if(!d)return;if(on){d.on=t-d.t<420;d.t=t}else{/* a tap is a clear step: eight metres up, sixteen down. W and S step only on the second tap of a pair: one W is forward, one S is back */if(t-d.t<300&&(n==='up'||n==='down'||d.on))hop(n==='up'||n==='go'?8:-16);d.on=false}}
const down=(...a)=>a.some(k=>key[k]);
// ---- the stick: x and y from -1 to 1, a little dead in the middle, finer near it
const stick={id:null,x:0,y:0,bx:0,by:0,R:58};const bend=(v,dead,p)=>{const a=Math.abs(v);return a<dead?0:Math.sign(v)*Math.pow(Math.min(1,(a-dead)/(1-dead)),p)};
export const gripped=()=>stick.id!==null;
// ---- gamepad: the usual layout. Right trigger goes, left trigger brakes, A is nitro
const pad={x:0,y:0,go:0,brake:0,nitro:false,lx:0,ly:0,was:[],on:false};let button=()=>{};export const onButton=f=>{button=f};
function gamepad(){pad.on=false;pad.x=pad.y=pad.go=pad.brake=pad.lx=pad.ly=0;pad.nitro=false;const L=navigator.getGamepads?navigator.getGamepads():[];for(const g of L){if(!g||!g.connected||g.mapping!=='standard')continue;const a=g.axes,b=i=>g.buttons[i]?g.buttons[i].value:0;pad.x=bend(a[0]||0,.14,1.5);pad.y=bend(-(a[1]||0),.2,1.4);if(b(12)>.5)pad.y=1;if(b(13)>.5)pad.y=-1;pad.go=b(7);pad.brake=b(6);pad.nitro=b(0)>.5;pad.lx=bend(a[2]||0,.16,1.4);pad.ly=bend(a[3]||0,.16,1.4);pad.on=!!(pad.x||pad.y||pad.go>.05||pad.brake>.05||pad.nitro);for(const[i,n]of[[3,'cam'],[8,'auto'],[9,'help'],[2,'radio']]){const p=b(i)>.5;if(p&&!pad.was[i])button(n);pad.was[i]=p}break}return pad}
// everything together, once per frame. Says whether somebody is driving
let sx=0,sy=0;const ramp=(v,t,m)=>{const d=t-v;return Math.abs(d)<m?t:v+Math.sign(d)*m};
export function read(dt){const g=gamepad(),/* W then W held climbs, S then S held sinks; on a phone Go works like W */up0=down('Space','PageUp','up')||down('KeyW','ArrowUp','go')&&TAP.go.on,dn0=down('ArrowDown','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyX','KeyF','PageDown','down')||down('KeyS')&&TAP.back.on,/* both at once: the one pressed last counts, so a key that hangs never keeps the car on the ground */late=up0&&dn0?Math.max(TAP.up.t,TAP.go.on?TAP.go.t:-9e9)>=Math.max(TAP.down.t,TAP.back.on?TAP.back.t:-9e9):null,up=up0&&late!==false,dn=dn0&&late!==true;const kx=(down('KeyD','ArrowRight','right')?1:0)-(down('KeyA','ArrowLeft','left')?1:0),ky=(up?1:0)-(dn?1:0);
 sx=ramp(sx,kx,dt*(kx&&Math.sign(kx)===Math.sign(sx||kx)?4.6:8));sy=ramp(sy,ky,dt*(ky?5:8));let x=sx,y=sy;hand.direct=false;
 if(stick.id!==null){x=clamp(x+bend(stick.x,.10,1.35),-1,1);y=clamp(y+bend(stick.y,.22,1.25),-1,1);hand.direct=true}if(g.x)x=g.x;if(g.y)y=g.y;
 if(stick.id===null){const q=Math.max(1,Math.hypot(x,y));knob(x/q,y/q)}hand.x=x;hand.y=y;hand.lift=!!(up||dn||g.y||stick.id!==null&&Math.abs(stick.y)>.3);hand.go=down('go','KeyW','ArrowUp')&&!TAP.go.on?1:g.go;hand.brake=down('KeyB','brake')||down('KeyS')&&!TAP.back.on?1:g.brake;hand.nitro=down('KeyE','KeyN','nitro')||g.nitro;
 const f=[up&&TAP.up,dn&&TAP.down].find(d=>d&&d.on&&now()-d.t>130);hand.fast=f?(up?1:-1):0;hand.lx=g.lx;hand.ly=g.ly;return!!(kx||ky||hand.go>.05||hand.brake>.05||g.on||stick.id!==null&&(hand.x||hand.y))}
export const drag={on:false,dx:0,dy:0,free:9};const thumbs=new Map();
export function letGo(){for(const k in key)key[k]=false;drag.on=false;for(const k in TAP)TAP[k].on=false;for(const b of document.querySelectorAll('[data-k].on'))b.classList.remove('on');thumbs.clear();drop()}
function drop(){stick.id=null;stick.x=stick.y=0;const e=$('#stick');if(e){e.classList.remove('on');/* back to its place at the bottom left */e.style.transform='';knob(0,0)}}
let kn='';const knob=(x,y)=>{const s=(x*31).toFixed(0)+'%,'+(-y*31).toFixed(0)+'%';if(s===kn)return;kn=s;const k=$('#stick i');if(k)k.style.transform=`translate(calc(var(--d)*${x*.29}),calc(var(--d)*${-y*.29}))`};
/* begin: somebody touches the controls. wake: any touch or key at all, which is when a browser allows sound */
export function initInput({begin,wake,keydown,zoom}){
 const coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&!matchMedia('(pointer:fine)').matches;hand.touch=coarse;if(coarse)document.body.classList.add('touch');
 const FLY=/^Arrow|^Key[WASDENXFB]$|^Space$|^Page|^Shift|^Control/;
 addEventListener('keydown',e=>{if(e.metaKey||e.altKey||e.ctrlKey&&!/^Control/.test(e.code))return;if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')&&!FLY.test(e.code))return;wake();if(FLY.test(e.code)){e.preventDefault();begin()}if(e.repeat)return;press(e.code,true);keydown(e.code,e)});addEventListener('keyup',e=>press(e.code,false));addEventListener('blur',letGo);
 // the left half of a touch screen is the stick; everything else, and every mouse, looks around
 canvas.addEventListener('pointerdown',e=>{wake();stir();const S=stage(),[px,py]=spot(e);if(e.pointerType==='touch'&&stick.id===null&&px<S.w*.5&&py>S.h*.16){stick.id=e.pointerId;stick.fixed=false;stick.bx=px;stick.by=py;stick.x=stick.y=0;stick.R=clamp(S.h*.15,44,66);canvas.setPointerCapture(e.pointerId);const s=$('#stick'),r=s.offsetWidth/2;s.style.transform=`translate(${px-r}px,${py-r}px)`;s.classList.add('on');begin();try{navigator.vibrate?.(8)}catch{}return}
  if(drag.on)return;drag.on=true;drag.id=e.pointerId;drag.x=px;drag.y=py;try{canvas.setPointerCapture(e.pointerId)}catch{}canvas.classList.add('look')});
 /* on a computer the stick on the screen is held with the mouse, and stays where it is */$('#stick').addEventListener('pointerdown',e=>{if(stick.id!==null)return;e.preventDefault();wake();stir();const el=$('#stick'),b=el.getBoundingClientRect();stick.id=e.pointerId;stick.fixed=true;stick.bx=b.x+b.width/2;stick.by=b.y+b.height/2;stick.R=b.width*.42;el.setPointerCapture(e.pointerId);el.classList.add('on');begin();steer(e.clientX,e.clientY)});
 const steer=(px,py)=>{let x=px-stick.bx,y=py-stick.by;const l=Math.hypot(x,y),R=stick.R;/* past the rim the whole stick comes along, so turning back works at once */if(!stick.fixed&&l>R*1.25){const k=(l-R*1.25)/l;stick.bx+=x*k;stick.by+=y*k;x-=x*k;y-=y*k}stick.x=clamp(x/R,-1,1);stick.y=clamp(-y/R,-1,1);const q=Math.max(1,Math.hypot(stick.x,stick.y));knob(stick.x/q,stick.y/q)};
 for(const el of[canvas,$('#stick')])el.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&now()-moved>250)stir();const S=stage(),[px,py]=spot(e);if(e.pointerId===stick.id){steer(px,py);return}
  if(!drag.on||e.pointerId!==drag.id)return;const s=2.6/Math.min(S.w,S.h);drag.dx-=(px-drag.x)*s;drag.dy+=(py-drag.y)*s*.7;drag.x=px;drag.y=py;drag.free=0});
 for(const el of[canvas,$('#stick')])for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>{if(e.pointerId===stick.id)drop();else if(e.pointerId===drag.id){drag.on=false;drag.free=0;canvas.classList.remove('look')}});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});
 // pedals and the up and down buttons: several thumbs at once, and a thumb may slide from one to the next
 const hold=(b,on)=>{if(!b)return;b.classList.toggle('on',on);press(b.dataset.k,on);if(on){begin(b.dataset.k);try{navigator.vibrate?.(8)}catch{}}};
 addEventListener('pointerdown',e=>{stir();const b=e.target.closest?.('[data-k]');if(!b)return;e.preventDefault();wake();try{b.releasePointerCapture(e.pointerId)}catch{}thumbs.set(e.pointerId,b);hold(b,true)});
 addEventListener('pointermove',e=>{const o=thumbs.get(e.pointerId);if(o===undefined)return;const n=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-k]')||null;if(n===o||!n)return;thumbs.set(e.pointerId,n);if(![...thumbs.values()].includes(o))hold(o,false);hold(n,true)});
 for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{const o=thumbs.get(e.pointerId);if(o===undefined)return;thumbs.delete(e.pointerId);if(![...thumbs.values()].includes(o))hold(o,false)});
 for(const n of['touchstart','contextmenu','gesturestart'])for(const q of['#pads'])$(q)?.addEventListener(n,e=>e.preventDefault(),{passive:false});for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false})}
