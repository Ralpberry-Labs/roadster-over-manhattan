// The two of them talking. Which piece comes next depends on where you are and on what the car is doing.
// data/talk.json: p = pieces {k kind, i name, a place or event, d seconds, o+n where its sound lies in talk.bin, f first mouth frame, l lines}.
// A line is [who, from second, to second, words, when each word starts in twentieths of a second, when the words end and only laughter is left]; lines may overlap, they cut each other off.
// m = the mouths, 25 frames a second: Elon's jaw and lips, Jensen's jaw and lips.
// On the website this table is not part of the program: it arrives beside it as its own small file (tools/build.mjs puts an empty one here) and setTalk takes it in before the game starts.
import D from '../data/talk.json';
export let PIECES=[];let bin='',N=0;const FPS=25;export const of=k=>PIECES.filter(q=>q.k===k);
export function setTalk(d){PIECES=d.p;bin=typeof atob==='function'?atob(d.m):'';N=bin.length>>2}if(D.p)setTalk(D);export const count=()=>PIECES.length;
const at=(j,k)=>j<N?bin.charCodeAt(j*4+k)/255:0;
export const SHUT={jaw:0,purse:0,spread:0};
// t seconds into a piece: jaw 0..1, lips round (purse) or wide (spread)
// laughing and smiling go through the whole face. Whoever made the joke laughs from his last word on; the other one smiles while he listens and laughs along at the punch line
const bump=(t,a,b,up=.28,down=.8)=>{const u=Math.min(1,Math.max(0,(t-a)/up)),v=1-Math.min(1,Math.max(0,(t-b)/down));return u*u*(3-2*u)*v*v*(3-2*v)};
function mood(p,who,t){let la=0,sm=0;p.l.forEach((l,i)=>{const z=l[5]??l[2],tail=l[2]-z;if(l[0]===who){sm=Math.max(sm,bump(t,l[1]-.1,l[2]+.4)*(tail<.5?.55:.85));if(tail>.45)la=Math.max(la,bump(t,z-.05,l[2]-.25))}else{sm=Math.max(sm,bump(t,l[1]+.4,l[2]+.5)*.45);if(i&1){la=Math.max(la,bump(t,z+.12,z+1.4)*.7);sm=Math.max(sm,bump(t,z,z+2.2))}}});return[la,sm]}
export function mouth(p,who,t){if(t<0||t>p.d)return SHUT;const x=t*FPS,i=Math.floor(x),f=x-i,b=who==='E'?0:2,j=p.f+i,o=at(j,b)*(1-f)+at(j+1,b)*f,r=((at(j,b+1)*(1-f)+at(j+1,b+1)*f)-.5)*2;const g=mood(p,who,t),J=who==='J',la=g[0],sm=g[1];return{jaw:o,purse:Math.max(0,r)*.55*Math.min(1,o*4)*(1-la),spread:Math.max(0,-r)*.30*Math.min(1,o*4)*(1-.7*la),laugh:la,smile:(J?.60:.16)+(J?.45:.79)*Math.max(la,sm*.75),squint:(J?.16:.04)+(J?.30:.38)*Math.max(la,sm*.6)}}
// the few words on screen t seconds into a line: a phrase at a time, never more than fits
const cuts=new Map();export function phrase(l,t,max){const key=l[3]+max;let P=cuts.get(key);if(!P){P=[];const w=l[3].split(' ');let s='',a=0;w.forEach((q,i)=>{if(s&&s.length+q.length+1>max&&w.slice(i).join(' ').length>10){P.push([a,s]);s='';a=i}s+=(s?' ':'')+q;const left=l[3].length-P.reduce((n,p)=>n+p[1].length+1,0)-s.length;if(left>12&&(/[.!?]$/.test(q)&&!/\.\.\.$/.test(q)&&s.length>max*.4||/(,|\.\.\.)$/.test(q)&&s.length>max*.62)){P.push([a,s]);s='';a=i+1}});if(s)P.push([a,s]);cuts.set(key,P)}
 let o=P[0][1];for(const[a,s]of P)if((l[4]?.[a]??0)/20<=t+.06)o=s;return o}
// ---- the running order
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[a[i],a[k]]=[a[k],a[i]]}return a};
let first=true,bag=[],said=new Map(),last=-99,lastOf={},wait=null,sinceSight=9;
const old=(q,t)=>t-(said.get(q)??-1e9);
// something happened at time t. Remarks stay a little rare, so they stay funny; big moments may come sooner
const BIG=/nitro|warp|dive|driver|auto|jump/;
export function event(k,t){if(first||t-last<(BIG.test(k)?6:11)||t-(lastOf[k]??-99)<(BIG.test(k)?22:40))return;if(!PIECES.some(q=>q.k==='remark'&&q.a===k))return;if(wait&&BIG.test(wait.k)&&!BIG.test(k)&&t-wait.t<2)return;wait={k,t}}
export const waiting=t=>!!wait&&t-wait.t<(/driver|auto/.test(wait.k)?6:2.5);
const least=(L,t)=>{const o=shuffle(L.slice()).sort((a,b)=>old(b,t)-old(a,t));return o[0]};
export function remark(t){if(!waiting(t)){wait=null;return null}const k=wait.k;wait=null;const q=least(PIECES.filter(q=>q.k==='remark'&&q.a===k),t);if(!q)return null;said.set(q,t);last=lastOf[k]=t;return q}
export function next(t,where){if(!PIECES.length)return null;if(first){first=false;const q=least(of('welcome'),t);said.set(q,t);return q}
 // what they are flying past goes first, each only once in a while; conversations fill the time between
 const see=of('sight').filter(q=>where.includes(q.a)&&old(q,t)>600);see.sort((a,b)=>where.indexOf(a.a)-where.indexOf(b.a));
 if(see.length&&(sinceSight>0||Math.random()<.5)){const top=see.filter(q=>q.a===see[0].a),q=top[Math.random()*top.length|0];sinceSight=0;said.set(q,t);return q}
 sinceSight++;const here=of('scene').filter(q=>q.a&&where.includes(q.a)&&old(q,t)>900);let q=here.length&&Math.random()<.6?least(here,t):null;
 if(!q){bag=bag.filter(b=>old(b,t)>300);if(!bag.length)bag=shuffle(of('scene').filter(q=>!q.a));q=bag.pop()}
 said.set(q,t);return q}
