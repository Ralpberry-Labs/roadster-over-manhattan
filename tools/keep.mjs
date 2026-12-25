// Does every kind of device end up with the best picture it can hold, and quickly? Plays made-up devices against src/quality.js, without any graphics: node tools/keep.mjs [name]
import{LEVELS,Keeper,first,PACE}from'../src/quality.js';
// a device: ms for one Best picture with all its dots on its graphics chip, the share of it that goes with the dots, ms of processor work, pictures a second its screen shows, dots of the full picture; load(t) = what other programs do to the graphics time
const RICH=[.55,.72,.88,1],rough=(a,b,every)=>{let v=a,next=0,seed=11;const r=()=>(seed=seed*16807%2147483647)/2147483647;return t=>{if(t>next){next=t+every*(.4+1.2*r());v=a+(b-a)*r()**1.5}return v}};
const D=[
 ['strong Mac',            {gpu:16, px:.7, cpu:5, hz:120}],
 ['strong Mac, busy with other work', {gpu:16, px:.7, cpu:5, hz:60,load:rough(1.5,3.6,3)}],
 ['strong Mac, very busy', {gpu:16, px:.7, cpu:5, hz:60,load:rough(2.5,6,4)}],
 ['strong Mac, a film renders beside it', {gpu:16, px:.7, cpu:5, hz:60,wait:()=>38}],
 ['Mac busy at the start', {gpu:16, px:.7, cpu:5, hz:120,load:t=>t<6?4:1}],
 ['busy in the middle',    {gpu:16, px:.7, cpu:5, hz:60,load:t=>t>40&&t<55?7:1}],
 ['a hiccup every 5 s',    {gpu:12, px:.7, cpu:5, hz:60,load:t=>t%5<.12?12:1}],
 ['older Mac (M1)',        {gpu:50, px:.7, cpu:7, hz:60}],
 ['laptop, small chip',    {gpu:90, px:.75,cpu:9, hz:60}],
 ['old laptop',            {gpu:230,px:.75,cpu:14,hz:60}],
 ['laptop saving battery', {gpu:14, px:.7, cpu:6, hz:30}],
 ['slow processor',        {gpu:9,  px:.7, cpu:44,hz:60}],
 ['newest iPhone',         {gpu:25, px:.55,cpu:7, hz:60,phone:1}],
 ['newest iPhone, battery saver',{gpu:25,px:.55,cpu:7,hz:30,phone:1}],
 ['iPhone, 3 years old',   {gpu:41, px:.55,cpu:10,hz:60,phone:1}],
 ['iPhone, 6 years old',   {gpu:75, px:.55,cpu:15,hz:60,phone:1}],
 ['middle Android',        {gpu:110,px:.55,cpu:25,hz:60,phone:1}],
 ['cheap Android',         {gpu:230,px:.55,cpu:45,hz:60,phone:1}],
 ['iPhone getting hot',    {gpu:28, px:.55,cpu:8, hz:60,phone:1,load:t=>t>60?1.5:1}],
];
let bad=0;const N=['Light','Medium','High','Best'],only=process.argv[2];
for(const[name,d]of D){if(only&&!name.includes(only))continue;let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,full=d.phone?1.4e6:3.7e6;const work=(l,s,t)=>{const h=d.load?d.load(t):1;return[d.cpu*(.6+.4*RICH[l]),d.gpu*RICH[l]*h*(1-d.px+d.px*Math.min(1,LEVELS[l].px/full)*s*s)+(d.wait?d.wait(t):0)]};
 const v=1000/d.hz,small=()=>{const[c,g]=work(3,Math.sqrt(.23e6/full),0);return c+g},c=d.start||first(small(),d.phone);let l=c.level,s=c.scale,t=0,ch=0,lv=0;const K=new Keeper(d.phone),log=[N[l]+' '+s.toFixed(2)];K.reset(s);let use=[0,0,0,0],sharp=0,all=0,slow=0,n=0,settle=0;
 while(t<180){const[c,g]=work(l,s,t),r=(.94+.12*rnd()),need=Math.max(c,g)*r,ms=Math.max(v,Math.ceil(need/v-.08)*v);t+=ms/1000;if(++n%6===0)K.busy((c+g)*r+2);use[l]+=ms;all+=ms;sharp+=ms*s*Math.sqrt(Math.min(1,LEVELS[l].px/full));if(ms>50)slow+=ms;const q=K.see(ms,l,false);if(q){ch++;if(q.level!==l)lv++;l=q.level;s=q.scale;if(t<30)settle=t;if(log.length<8)log.push(t.toFixed(1)+'s '+N[l]+' '+s.toFixed(2))}}
 const best=(()=>{/* what it could hold on average */for(let L=3;L>=0;L--)for(let S=1;S>=LEVELS[L].min;S-=.05){let m=0;for(let k=0;k<60;k++){const[c,g]=work(L,S,20+k*2.5);m+=Math.max(c,g)/60}if(m<=PACE(d.phone).ok-2)return N[L]+' '+S.toFixed(2)}return'nothing'})();
 console.log(name.padEnd(34),('can '+best).padEnd(17),'Best',(use[3]/all*100).toFixed(0).padStart(3)+'%','dots shown',(sharp/all).toFixed(2),'· slow',(slow/all*100).toFixed(0).padStart(2)+'% ·',(n/180).toFixed(0).padStart(3)+' a second ·',String(ch).padStart(3),'changes,',lv,'of the level · settled',settle.toFixed(1)+'s |',log.join(' > '))}
