// The two of them talking. Which conversation comes next depends on where you are; what the car does gets a quick remark.
// data/talk.json: s = conversations [name, place, lines], q = remarks [what happened, lines], m = how the mouth moves through the whole recording.
// A line is [who, from second, to second, words, when each word starts in twentieths of a second].
import D from '../data/talk.json';
export const SCENES=D.s,QUIPS=D.q;
const bin=typeof atob==='function'?atob(D.m):'',FPS=25,N=bin.length>>1;
const at=(t,k)=>{const x=Math.max(0,t*FPS),i=Math.floor(x),f=x-i,g=j=>j<N?bin.charCodeAt(j*2+k)/255:0;return g(i)*(1-f)+g(i+1)*f};
// second t of the recording: jaw 0..1, lips round (purse) or wide (spread)
export function mouth(t){const o=at(t,0),r=(at(t,1)-.5)*2;return{jaw:o,purse:Math.max(0,r)*.55*Math.min(1,o*4),spread:Math.max(0,-r)*.30*Math.min(1,o*4)}}
export const SHUT={jaw:0,purse:0,spread:0};
// the few words on screen t seconds into a line: a phrase at a time, never more than fits
const cuts=new Map();export function phrase(l,t,max){const key=l[3]+max;let P=cuts.get(key);if(!P){P=[];const w=l[3].split(' ');let s='',a=0;w.forEach((q,i)=>{if(s&&s.length+q.length+1>max&&w.slice(i).join(' ').length>10){P.push([a,s]);s='';a=i}s+=(s?' ':'')+q;/* a sentence or a long phrase ends here, and enough follows to stand alone */const left=l[3].length-P.reduce((n,p)=>n+p[1].length+1,0)-s.length;if(left>12&&(/[.!?]$/.test(q)&&!/\.\.\.$/.test(q)&&s.length>max*.4||/(,|\.\.\.)$/.test(q)&&s.length>max*.62)){P.push([a,s]);s='';a=i+1}});if(s)P.push([a,s]);cuts.set(key,P)}
 let o=P[0][1];for(const[a,s]of P)if((l[4]?.[a]??0)/20<=t+.06)o=s;return o}
// ---- the running order
const rnd=a=>a[Math.random()*a.length|0],shuffle=a=>{for(let i=a.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[a[i],a[k]]=[a[k],a[i]]}return a};
let bag=null,said=new Map(),turn={},last=-99,lastOf={},wait=null;
// something happened at time t. Remarks stay rare, so they stay funny
export function event(k,t){if(!bag||t-last<20||t-(lastOf[k]??-99)<55)return;wait={k,t}}
export const waiting=t=>!!wait&&t-wait.t<(/driver|auto/.test(wait.k)?7:3);
export function remark(t){if(!waiting(t)){wait=null;return null}const k=wait.k,a=QUIPS.filter(q=>q[0]===k);wait=null;if(!a.length)return null;turn[k]=((turn[k]??(Math.random()*a.length|0))+1)%a.length;last=lastOf[k]=t;return a[turn[k]][1]}
export function scene(t,where){if(!bag){bag=shuffle(SCENES.slice(1));said.set(SCENES[0],t);return SCENES[0][2]}
 // a conversation that belongs right here goes first, if it has not just been told
 const here=SCENES.filter(q=>q[1]&&where.includes(q[1])&&t-(said.get(q)??-1e9)>600);let s=here.length&&(here.some(q=>/park|harbor/.test(q[1]))||Math.random()<.6)?rnd(here):null;
 if(!s){if(!bag.length)bag=shuffle(SCENES.slice());const i=bag.findIndex(q=>!/park|harbor/.test(q[1]||'')&&t-(said.get(q)??-1e9)>240);s=i<0?rnd(SCENES.filter(q=>!q[1])):bag[i]}
 bag=bag.filter(q=>q!==s);said.set(s,t);return s[2]}
