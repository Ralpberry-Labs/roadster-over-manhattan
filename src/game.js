import {crew} from './crew.js'
import {eyes,parking,startWalk,walkStep,walkingCamera,callCar,nearCar,act as doIt,ROOF,door,roofOf,first as lead_,nextLead} from './walk.js'
import {rooms,initRooms} from './room.js'
import {initWarp} from './warp.js'
// The playable flight: the wheel and the pedals, the autopilot, the cameras and the subway-sign dashboard.
import{quality as QL,Keeper,first,BIG,roomy}from'./quality.js';import{gl,canvas,V,Q,clamp,lerp,ss,PHONE,SMALL}from'./gl.js';import{R,setSun,frame}from'./render.js';import{hero,poseAll}from'./hero.js';import{gas}from'./gas.js';import{hAt,face,mkPath,shake,lookQ}from'./fly.js';import{caption}from'./titles.js';import{sound,chat,react,onSong}from'./sound.js';import{SHUT}from'./talk.js';
import{fly,wrap,Route,stats,calm,streets,BACK,TOP,land,landing,leave,groundY,roadY}from'./pilot.js';import{decks,deckLane,deckY}from'./decks.js';import{ram}from'./marks.js';import{nitro,CALM}from'./nitro.js';import{knock,knockStep}from'./knock.js';import{shove}from'./sim.js';import{key,hand,TAP,press,read,drag,letGo,initInput,onHop,onButton,stage,stir}from'./input.js';import{warm,track,hit,points,floorAt,ROOM}from'./solid.js';import{movers}from'./sim.js';import{folkNow}from'./folk.js';
const D=Math.PI/180,$=s=>document.querySelector(s);let api,city;
export const LIGHT=[{n:'Afternoon',s:[236,37],haze:1.25,cov:.30},{n:'Golden hour',s:[258,7.5],haze:1.5,cov:.40,exp:1.02},{n:'Dusk',s:[264,3.2],haze:1.4,cov:.34,night:.5,wet:1,exp:1.85},{n:'Night',s:[262,1.1],haze:1.18,cov:.22,night:1,wet:1,exp:2.05},{n:'Morning',s:[112,15],haze:1.5,cov:.34}];
// landmark jumps: start point, heading (degrees from north, true to the map), speed
const GO=[['Times Square',[-1,38,-330],180],['Empire State',[584,150,1500],-12],['Flatiron',[584,34,1500],180],['Washington Square',[584,26,2560],180],['SoHo',[901,22,3830],3],['Brooklyn Bridge',[2520,66,5662],-73.6],['One World Trade',[640,240,5150],-142],['Liberty',[-250,95,8500],-135],['Central Park',[300,150,-1500],-6]];
// the car as the pilot knows it: place, heading, turning, speed, push, climbing
const car={x:300,y:150,z:-1500,yaw:Math.PI,w:0,v:26,a:0,u:0,ag:1,uu:15};
const st={p:[300,150,-1500],f:[0,0,-1],v:26,roll:0,pit:0,cam:0,mode:'tour',auto:true,cruise:0,lt:0,t:0,sx:0,sy:0,rev:0,br:0,cy:Math.PI,arm:1,lag:0,lx:0,ly:0,free:9,zoom:1,hop:0,idle:0,hold:0,hs:0,gone:0,lane:0,ground:false};
const hist=[];let cut=true,scale=1,last=0,running=true;
// ---- autopilot: one long loop past everything worth seeing
const TOUR=[[330,150,-2500,48],[310,120,-1900,46],[250,90,-1420,42],[56,126,-1130,42],[14,100,-1000,42],[0,70,-850,40],[-1,42,-680,38],[-2,27,-420,34],[-1,21,-200,32],[-3,22,10,33],[-6,130,150,40],[60,251.5,330,48],[230,240,560,52],[380,330,860,50],[440,350,1010,46],[530,350,1030,44],[600,330,950,46],[584,230,1130,56],[584,90,1330,54],[584,44,1560,44],[584,27,1740,38],[586,27,1850,40],[584,34,2060,46],[584,40,2350,48],[584,30,2720,42],[583,18,2940,36],[582.2,7.2,3060,30],[584,9,3100,30],[600,31,3180,36],[700,68.3,3330,44],[820,75.5,3560,44],[890,57,3740,40],[903,41.3,3900,38],[880,55.2,4060,40],[842,68.2,4260,44],[850,120,4560,54],[1050,187.3,4900,58],[1420,169.4,5250,60],[1690,88,5470,60],[1960,54,5560,60],[2210,50,5645,62],[2440,84,5730,64],[2560,140,5900,66],[2300,175,6350,66],[1640,205,6490,64],[1250,238,6350,62],[900,240,6150,60],[660,272,5880,56],[505,284,5680,50],[478,286,5520,48],[430,286,5405,46],[340,286,5385,46],[262,286,5445,46],[232,284,5550,48],[190,268,5690,54],[40,240,5920,60],[-240,150,6900,84],[-420,105,8100,84],[-560,92,8900,60],[-690,94,9170,52],[-830,96,9080,56],[-860,100,8800,70],[-900,120,7600,96],[-860,150,5600,110],[-900,160,3400,110],[-760,190,1500,96],[-300,250,900,72],[300,300,560,58],[800,300,330,48],[1050,268,270,40],[1128,262,190,36],[1090,262,150,36],[900,260,60,50],[600,250,-350,60],[430,210,-1200,60],[380,170,-2000,56],[330,150,-2500,48]];
let RT=null;const route=()=>RT||(RT=new Route(mkPath(TOUR),v=>Math.min(56,14+.42*v)));
// ---- where are we? nearest crossing, in subway-sign words
const nice=n=>n.replace(/  +/g,' ').trim().toLowerCase().replace(/\b(\w)/g,c=>c.toUpperCase()).replace(/^Avenue Of The Americas$/,'6 Avenue').replace(/\bSt$/,'Street').replace(/\bAve?$/,'Avenue');
const AREA=[[-900,-15000,1600,-9000,'Upper Manhattan'],[-270,-5470,570,-1370,'Central Park'],[-300,-430,260,110,'Times Square'],[380,820,640,1080,'Empire State Building'],[1000,120,1180,300,'Chrysler Building'],[520,1690,700,1880,'Flatiron'],[440,3060,720,3330,'Washington Square'],[1680,5390,2260,5620,'Brooklyn Bridge'],[240,5360,520,5640,'World Trade Center'],[-900,8900,-450,9300,'Liberty Island'],[700,3300,1150,3900,'SoHo'],[600,3900,1100,4600,'Tribeca'],[1500,1800,2300,3600,'East Village'],[0,1700,520,3300,'Chelsea & the Village'],[300,5000,1700,6300,'Financial District'],[-500,-1370,1900,1700,'Midtown'],[570,-6500,2100,-1370,'Upper East Side'],[-1500,-6500,-270,-1370,'Upper West Side'],[-1500,-9000,2100,-6500,'Harlem']];
let place=['Manhattan',''];
function locate(){const[x,y,z]=st.p;let a='';for(const q of AREA)if(x>q[0]&&z>q[1]&&x<q[2]&&z<q[3]){a=q[4];break}let bi=-1,bd=260*260;for(let i=0;i<city.N.length;i++){const n=city.N[i],d=(n[0]-x)**2+(n[1]-z)**2;if(d<bd&&city.inc[i]&&city.inc[i].length>2){bd=d;bi=i}}let s='';if(bi>=0){const o=new Set();for(const q of city.inc[bi]){const n=city.names[q[0].n];if(n&&n.trim())o.add(nice(n))}s=[...o].slice(0,2).join(' & ')}place=[a||s||(x>1700?'East River':z>6300?'New York Harbor':'Hudson River'),a&&s?s:a?'':'']}
// A street atlas for the flight, with local footprints at walking scale.
import {solidsIn} from './fly.js'
let mapC
const MX=-3900,MZ=-15000,MS=PHONE?.085:.16
function bakeMap(){
 mapC=document.createElement('canvas')
 mapC.width=8700*MS;mapC.height=25700*MS
 const g=mapC.getContext('2d')
 g.scale(MS,MS);g.translate(-MX,-MZ)
 for(const k of [1,4,5]){
   g.fillStyle=k===1?'#23384a':k===4?'#326458':'#65616a'
   for(const [id,f,holes=[]] of city.ground)if(id===k){
     g.beginPath()
     let h=0
     for(let i=0;i<f.length;i+=2){
       if(!i||i===holes[h]*2){g.moveTo(f[i],f[i+1]);if(i)h++}
       else g.lineTo(f[i],f[i+1])
     }
     g.fill('evenodd')
   }
 }
 for(const e of city.E){
   g.lineWidth=e.w>14?9:5;g.strokeStyle=e.w>14?'#ebd8b2':'#76889a'
   g.beginPath()
   for(const [x,z] of e.p)g.lineTo(x,z)
   g.stroke()
 }
}
function drawMap(){
 const c=$('#map'),g=c.getContext('2d'),W=c.width,H=c.height,w=crew.walk
 const [x,y,z]=st.p,r=w?38:Math.min(2300,580+y*3.8),s=W/(2*r)
 g.save();g.fillStyle='#102237';g.fillRect(0,0,W,H)
 g.translate(W/2,H/2)
 const a=w?w.angle+(w.front?Math.PI:0):Math.atan2(st.f[0],st.f[2])
 g.rotate(a-Math.PI)
 g.drawImage(mapC,(x-r-MX)*MS,(z-r-MZ)*MS,2*r*MS,2*r*MS,-W/2,-W/2,W,W)
 const dot=(p,color,size)=>{
   g.fillStyle=color;g.strokeStyle='#142131';g.lineWidth=W*.009
   g.beginPath();g.arc((p[0]-x)*s,(p[2]-z)*s,W*size,0,Math.PI*2);g.fill();g.stroke()
 }
 if(w){
   g.fillStyle='#202936'
   for(const [_,X,Z] of solidsIn(x-r,z-r,x+r,z+r)){
     g.beginPath()
     for(let i=0;i<X.length;i++)g.lineTo((X[i]-x)*s,(Z[i]-z)*s)
     g.fill()
   }
   dot(w.fly?.p||w.p,'white',.036)
 }else{
   for(const [,x,z] of SPOT)dot([x,0,z],'#ff807a',.021)
 }
 g.restore()
 g.save();g.translate(W/2,H/2)
 if(w)g.rotate(a-Math.atan2(st.f[0],st.f[2]))
 g.scale(W*.063,W*.063)
 g.beginPath();g.moveTo(0,-1.36);g.lineTo(.92,1);g.lineTo(0,.53);g.lineTo(-.92,1);g.closePath()
 g.fillStyle='#ffda56';g.strokeStyle='#102237';g.lineWidth=.19;g.stroke();g.fill()
 g.restore()
}
// ---- driving. The controls themselves are in input.js; here they become what the car is asked to do.
// There is no top speed: hold the pedal and it goes on getting faster, first hard, then steadily, then more and more. Holding up or down builds up the same way.
// Let go and it floats (on a phone it cruises on). One tap on up or down moves it a little and it stays there; tap and then hold for full speed at once
const want={w:0,u:0,v:0,push:9,stop:9,down:false,lane:0,route:null,i:0,k:1},CEIL=1400,CRUISE=27;
// how hard it pulls, in metres a second per second: at this speed, after so many seconds with the foot down
export const thrust=(v,t)=>(v<40?19:v<130?lerp(19,10,(v-40)/90):10)+Math.min(26,Math.max(0,t-6)*.9);
// how fast something feels: 0 standing still, 1 at 125 metres a second, and only a little more however fast it gets
const feels=v=>Math.min(1.28,1.56*v/(v+70));
// are there houses around that are higher than the car?
const deep=()=>{for(let k=0;k<8;k++){const a=k*.785;for(const r of[14,26])if(hAt(car.x+Math.sin(a)*r,car.z+Math.cos(a)*r)>car.y+1)return true}return false};
function drive(dt){hand.air=st.auto||!st.ground&&land.on!==3;const held=read(dt),ask=hand.nitro,burn=nitro.ask(dt,ask,car),v=Math.abs(car.v),y=hand.y;let boost=0;
 // touch any control and the car is yours; the nitro alone only makes the autopilot go faster
 if(st.auto&&held)autopilot(false,hand.brake>.05);
 if(st.auto){want.free=false;want.ground=false;const r=route();st.i=r.near(st.i,car);want.route=r;want.i=st.i;want.down=false;want.k=lerp(want.k,burn?2.3:1,1-Math.exp(-dt*(burn?4:2)));want.v=r.v[(st.i+6)%r.n]*want.k;want.push=burn?24:5;want.stop=7;boost=burn?1:ss(34,56,v)*.4;st.hop=st.hold=st.gone=0;st.gas=burn?1:clamp(.17+car.a*.07+car.u*.012,.05,.55);car.uu=15}
 else{want.route=null;want.k=1;want.w=-hand.x;
  // up and down
  const full=Math.abs(y)>.82,s=Math.sign(y);if(s!==st.hs&&y)st.hold=0;if(y)st.hs=s;st.hold=full?st.hold+dt:Math.max(0,st.hold-dt*5);const grow=(hand.fast?28:0)+Math.max(0,st.hold-.55)*14;
  /* a tap leaves a few metres to go, which run out softly */if(st.hop)st.hop-=car.u*dt;/* a step down that ends on something, a roof or a bridge, is done: it must not go on pressing the car onto it */st.low0=st.hop<0&&car.u>-.2?(st.low0||0)+dt:0;if(st.low0>.25)st.hop=st.low0=0;/* the stick's smoothing still trails after a tap: only a real press cancels the step */if(hand.lift||Math.abs(st.hop)<.05)st.hop=0;else if(car.dodge)st.hop*=Math.exp(-dt*1.5);
  /* down is quick and nothing holds it back: it drops straight to the road or the roof under it */want.u=st.hop?clamp(st.hop*1.7,-12,9):y<0?y*(48+v*.2+grow*2):y*(12+v*.16+grow);want.u=Math.min(want.u,(CEIL-car.y)*.6);want.down=false;/* it lifts off gently, but stops a fast climb or dive quickly */car.uu=Math.max((y<0?70:y>0&&car.u<0?45:15)+grow*.55,Math.abs(car.u)*1.5+10);
  /* gravity: going forward carries it, so with W held it keeps its height. Let go and it sinks, first gently, then up to 4.5 m a second, and softly at the bottom */const carried=(hand.go>.05||burn)&&!land.on;if(y||st.hop||st.ground||land.on||carried)st.fall=0;else st.fall=(st.fall||0)+dt;if(y||st.hop||hand.go>.05||hand.brake>.05)car.sat=false;if(!y&&!st.hop&&!st.ground&&!car.sat&&!carried){want.u=Math.min(want.u,-clamp(Math.min(1+st.fall*.9,(car.y-floorAt(car.x,car.y,car.z))*.45),.6,4.5));if(car.y-floorAt(car.x,car.y,car.z)<3.5&&v<15&&Math.abs(hand.x)<.1)want.down=true}
  /* wheels down on a street: from there on it drives, it does not hover along the road */if(!st.ground&&!land.on&&y<=.05&&!(st.hop>0)){const g0=roadY(car.x,car.z,car.y);if(g0!==null&&car.y-g0<.45){st.ground=true;car.u=0;car.sat=false}}/* on the ground it drives like a car, until it is asked up */if(st.ground){const gy=roadY(car.x,car.z,car.y);if(y>.05||st.hop>0||gy===null)st.ground=false;else{want.u=clamp((gy+.03-car.y)*4,-4,1);want.down=false;car.uu=12}}want.ground=st.ground;want.free=true;
  // with the wheel let go it keeps to the middle of the street by itself, gently
  st.lane+=((hand.x||y<-.3?0:1)-st.lane)*(1-Math.exp(-dt*(hand.x?9:1.2)));want.lane=st.lane<.05?0:st.lane;/* on a bridge it keeps to the nearest lane there instead */{const q=st.ground&&deckLane(car.x,car.z,car.yaw);st.slope=q?q.slope:0;st.deck=!!q;if(q){want.lane=0;if(!hand.x&&v>2){const e=wrap(q.yaw-clamp(q.off/(13+1.1*v),-.4,.4)-car.yaw);want.w+=clamp(e*1.1,-.35,.35)*st.lane}}}
  // forward and back
  const fw=hand.go>.05;st.gone=fw?st.gone+dt:Math.max(0,st.gone-dt*3);st.idle=held?0:st.idle+dt;if(!hand.touch&&st.idle>1.5)st.cruise=0;want.stop=5+v*.07;st.gas=0;
  if(hand.brake>.05){st.cruise=0;if(car.v>1.5&&!st.rev){want.v=0;want.stop=(26+v*.14)*Math.max(.3,hand.brake)}else{st.rev+=dt;want.v=st.rev>.3?BACK*hand.brake:0;want.push=8;want.stop=14}}
  else{st.rev=0;if(fw||burn){st.cruise=hand.touch?CRUISE:0;want.v=Math.min(TOP,Math.max(car.v,0)+60);want.push=(fw?thrust(v,st.gone)*Math.max(.3,hand.go):0)+(burn?24:0);boost=burn?1:.4+.35*ss(70,260,v);st.gas=1}else if(st.cruise){want.v=st.cruise;want.push=6;st.gas=.2}else want.v=0;if(y>.05)st.gas=Math.max(st.gas,.3+.5*Math.min(1,Math.abs(car.u)/45))}}
 /* low between the houses it slows down for a corner while the wheel is held over, down to a speed at which it gets round; up in the open it keeps its pace */if(!st.auto){st.canyon=deep()?.7:Math.max(0,(st.canyon||0)-dt);const t=Math.abs(hand.x);if(t>.5&&st.canyon>0){const m=lerp(60,22,clamp((t-.5)/.4));if(want.v>m||want.v===0&&v>m){want.v=m;want.stop=Math.max(want.stop||0,85)}st.gone=0}}want.deep=!st.auto&&st.canyon>0;
 if(st.ground&&want.v>38){want.v=38;want.stop=Math.max(want.stop||0,12)}/* down beats forward: at full speed the pilot has to rise over every house, so with both held, nitro or not, it goes only as fast as it can still turn in between them */if(want.down&&!st.auto&&(hand.go>.05||burn)){const m=24+Math.max(0,car.y-90)*.35;if(want.v>m){want.v=m;want.stop=Math.max(want.stop||0,16)}st.gone=0}
 track(st.p);/* standing on the ground, W drives off along the street instead of lifting off *//* the wheel works on a parked car too: it turns round where it stands, and a landing that is under way is given back to the driver */if(land.on===2&&!st.auto&&Math.abs(hand.x)>.1&&!(hand.y>.05))leave();if(land.on===3&&!st.auto&&(hand.go>.05||Math.abs(hand.x)>.1)&&!(hand.y>.05||st.hop>0)){leave();st.ground=true;car.u=0}/* flown by hand it may come right down to the road */ROOM.ground=st.auto?1:.03;/* the driver may settle right onto a roof; the autopilot keeps its clearance */ROOM.roof=st.auto?2.2:.12;/* landing, standing and lifting off move the car themselves; everything else is flying */const off=st.auto||hand.y>.05||st.hop>0||hand.go>.05||burn||st.rev>.3;if(land.on&&!off){st.cruise=0;want.v=0}else if(want.down&&!off&&car.y<75){/* low and still going down: that is a landing, so it slows down by itself */want.v=Math.min(want.v,6);want.stop=Math.max(want.stop||0,11);st.cruise=Math.min(st.cruise,Math.max(6,car.v))}if(!landing(car,want,dt,off)){fly(car,want,dt);/* wheels on a bridge follow its slope exactly */if(st.ground){const d=deckY(car.x,car.z,car.y,.7);if(d!==null){car.y=d+.03;car.u=0}}}if(land.just){land.just=false;st.hop=st.cruise=0;st.drop=false;off$(true)}else if(land.none>2.4){land.none=-6;say('No free place to land here. Fly on a little.',2400)}car.x=clamp(car.x,-3900,4600);car.z=clamp(car.z,-14900,10500);if(car.y>CEIL+100){car.y=CEIL+100;car.u=Math.min(0,car.u)}
 st.p=[car.x,car.y,car.z];st.v=car.v;st.yaw=car.yaw;
 // how it sits in the air: like an aircraft it leans first and turns then, and lifts its nose when climbing or speeding up
 const k=1-Math.exp(-dt*5.5),lead=car.w+(car.wa||0)*.15,lat=Math.min(125,Math.abs(car.v))*Math.sign(car.v||1)*lead;const lvl=land.on>1?clamp(car.y/3):1;st.roll+=(clamp(-Math.atan(lat/9.8)*.56-lead*.10,-.92,.92)*lvl-st.roll)*k;st.pit+=(clamp(Math.atan2(car.u,Math.abs(car.v)+15)*.62+clamp(car.a,-30,30)*.0055,-.5,.5)*lvl+Math.atan(st.slope||0)*(st.auto?0:1)-st.pit)*(st.deck?1-Math.exp(-dt*11):k);const rush=Math.max(ss(26,90,Math.abs(car.u)),ss(105,330,v))*.8;if(Math.abs(car.u)>26)boost=Math.max(boost,.8);nitro.ease(dt,rush);st.br+=(boost-st.br)*(1-Math.exp(-dt*4));
 const h=[Math.sin(car.yaw),0,Math.cos(car.yaw)],T=st.t,vel=[h[0]*car.v,car.u,h[2]*car.v];st.f=V.norm([h[0],car.u/(Math.abs(car.v)+12)*.8,h[2]]);
 return{p:V.add(st.p,[0,(.05*Math.sin(T*1.7)+.025*Math.sin(T*2.9+1))*(land.on>1?clamp(car.y/3):1),0]),q:face(h,st.roll+.008*Math.sin(T*1.3)*lvl,st.pit+.007*Math.sin(T*1.9+2)*lvl),v:vel,sp:Math.abs(car.v),f:st.f,roll:st.roll,steer:clamp(car.w*.42,-.45,.45),lon:clamp(car.a,-30,30),boost:st.br}}
// ---- the autopilot switch
export function autopilot(on,brake){if(crew.walk)board();if(on===st.auto)return;st.auto=on;want.k=1;if(on){st.ground=false;const r=route();st.i=r.find(car);r.near(st.i,car);st.rev=0}else{/* the car keeps its pace while you steer; on a phone it goes on cruising by itself */st.idle=0;st.cruise=brake?0:hand.touch?Math.max(CRUISE,Math.min(car.v,45)):clamp(car.v,12,45)}st.lane=0;calm();ui();say(on?'Autopilot':'You have control',1200);tell(0);stir();sound.chime(on);react(on?'auto':'driver')}
function ui(){st.mode=st.auto?'tour':'fly';document.body.dataset.mode=st.mode;const b=$('#ap');if(b)b.setAttribute('aria-pressed',st.auto)}
// the words that say you can take over: there from the start until you do, or for half a minute; and for a moment whenever the autopilot comes back
// the first seconds: the controls, one short line after the other, in plain words, while the autopilot already flies
// standing or driving on the ground: how to fly again, big and at once, then small at the top every few seconds until it flies
let offAt=-99,offT=0;function off$(now){if(now||st.t-offAt>12)say(touch()?'Hold Up to fly':'Hold Space to fly',3200);offAt=st.t;offT=4}
function grounded(dt){const e=$('#tell'),on=!st.auto&&(st.ground||land.on===3);if(!on){if(st.low){st.low=false;document.body.classList.remove('low');tell(0)}return}if(!st.low){st.low=true;document.body.classList.add('low');if(st.t-offAt>1)off$()}offT-=dt;if(offT<0){offT=8;e.classList.add('how');e.innerHTML=touch()?'Hold Up to fly':'Hold <kbd>Space</kbd> to fly &nbsp; or <kbd>W</kbd> then hold <kbd>W</kbd>';tell(4.5)}}
function teach(){const e=$('#tell'),first=e.innerHTML,K=s=>'<kbd>'+s+'</kbd>',cards=touch()?['Left thumb steers','Go and Brake on the right','Hold Up to climb, or tap Go and hold it','On the road it drives. Up flies again','Hit anything. Only buildings stop you']:[K('W')+' go &nbsp; '+K('S')+' dive',K('A')+' '+K('D')+' steer',K('W')+' '+K('W')+' or '+K('Space')+' up','Hold '+K('W')+' and it keeps its height. Let go and it sinks slowly',K('K')+' shows the controls on the screen','On the road it drives, and '+K('S')+' brakes. '+K('Space')+' flies again','Hit anything. Only buildings stop you'];let i=-1;tell(2.6);/* tiny, at the top, one line at a time; then quiet for a while, and round again, for as long as the page is open */const next=()=>{/* on the ground only the way back up matters */if(crew.walk||st.low){setTimeout(next,3000);return}if(++i>=cards.length){i=-1;setTimeout(()=>{e.classList.remove('how');e.innerHTML=first},800);setTimeout(next,22000);return}e.classList.add('how');e.innerHTML=cards[i];tell(2.7);setTimeout(next,i===cards.length-1?2700:3100)};setTimeout(next,2700)}
let tellT=0;function tell(s){const b=document.body.classList;clearTimeout(tellT);b.toggle('tell',s>0);if(s>0)tellT=setTimeout(()=>b.remove('tell'),s*1000)}
const wake=()=>{document.body.classList.add('heard');sound.wake()};
// ---- cameras. Nothing jumps: the camera trails the car on soft springs and slides in when a wall comes close
const FRONT=[.56,3.9,1.62,-.28,.90,36];// the look at their faces: angle off the nose, distance, height, target ahead and up, lens
const CAMS=['Chase','Close chase','Wing','Riders','Driver','Rear seats','Front seats','Red silk','Aqua silk','Driver portrait','Passenger portrait'];
function arm(a,b,dt){let f=1;for(let i=2;i<=16;i++){const x=lerp(a[0],b[0],i/16),y=lerp(a[1],b[1],i/16),z=lerp(a[2],b[2],i/16);if(y<hAt(x,z)+.6){f=Math.max(.16,(i-2)/16);break}}st.arm+=(f-st.arm)*(1-Math.exp(-dt*(f<st.arm?11:1.1)));if(cut)st.arm=f;return V.mix(a,b,Math.min(st.arm,f+.12))}
function camera(c,dt,mode){const nv=nitro.v*(CALM?.4:1),kk=nitro.kick*(CALM?.2:1),S=st.cs=lerp(st.cs??0,feels(c.sp),1-Math.exp(-dt*2)),tour=st.auto&&!st.pick;let e=car.yaw-st.cy;
 /* how much of the autopilot's own camera, and how far it has swung round to the front; both only ever glide */st.tw=cut&&!st.fr?+tour:lerp(st.tw??+tour,+tour,1-Math.exp(-dt*(tour?.8:2.4)));st.fr=clamp((st.fr||0)+(tour&&near.show?dt/5.5:-dt/(tour?5.5:1.5)));e=((e+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;st.cy+=cut?e:e*(1-Math.exp(-dt*(mode===1?4.2:2.9)));st.lag+=(clamp(car.u*.14,-1.9,1.9)-st.lag)*(1-Math.exp(-dt*3));
 // look around by dragging, or with the gamepad's right stick; it swings back behind the car afterwards
 if(drag.dx||drag.dy||hand.lx||hand.ly){st.lx+=drag.dx-(hand.lx||0)*dt*2.4;st.ly=clamp(st.ly+drag.dy+(hand.ly||0)*dt*1.4,-.5,1.1);drag.dx=drag.dy=0;st.free=0}
 if(drag.on)st.free=0;else{/* the short way back */st.lx=((st.lx+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;st.free+=dt;if(st.free>1.2){const k=Math.exp(-dt*1.6);st.lx*=k;st.ly*=k}}
 const inC=o=>V.add(c.p,Q.rot(c.q,o)),t=st.t;let p,T,fov,roll=0,front=0;
 if(mode>=7&&mode<=10){
   const rear=mode<9,side=mode%2?1:-1
   const angle=clamp(st.lx,-.85,.85),x=side*(rear?.285:.38)
   const z=rear?-1.02:-.12,y=rear?1.225:side===1?1.063:1.034
   /* a long lens from further away, over the front seats: a wide one up close bends every face */const far=rear?1.42:.61
   p=inC([x*(rear?.86:1)+Math.sin(angle)*far+(rear?0:side*.10),y+(rear?.20:.082)+st.ly*.14,z+Math.cos(angle)*far])
   T=inC([x,y,z])
   return{p,q:lookQ(p,T,0),fov:(rear?15.6:34.8)*D}
 }
 if(mode===6){
   p=inC([.09*Math.sin(t*.32)+st.lx*.22,1.45,1.15])
   T=inC([0,1.104,-.12])
   return{p,q:lookQ(p,T,0),fov:32*D}
 }
 if(mode===5){p=inC([.22*Math.sin(t*.25)+st.lx*.22,1.39,.31]);T=inC([0,1.16,-1.14]);return{p,q:lookQ(p,T,0),fov:36*D}}
 if(mode===3){const a=.5*Math.sin(t*.13)+st.lx*.4;/* high enough that the top of the windscreen passes below their chins */p=inC([1.9*Math.sin(a*1.6),1.99,2.2-.4*Math.abs(a)]);T=inC([0,1.06,-.17]);return{p,q:lookQ(p,T,-c.roll*.55),fov:35*D}}
 if(mode===4){p=inC([.40,1.17,.02]);return{p,q:Q.mul(c.q,Q.mul(Q.axis([0,1,0],Math.PI-st.lx),Q.axis([1,0,0],-.02-st.ly*.6-st.pit*.62))),fov:(70+nv*9+kk*7)*D}}
 let az=st.cy+Math.PI,back,up,look;if(mode===2){az=st.cy+Math.PI*.5+.45*Math.sin(t*.09);back=7.6;up=1.6+.5*Math.sin(t*.13);look=[1.2,.5];fov=54+nv*7+kk*5}
 else{const mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k)),F=R.soft?0:ss(0,1,st.fr);/* turn round the car, distance, height, where to look, lens *//* on nitro the car leaps ahead, then the camera catches up, goes lower and sees wider */let q=[0,(mode?6.2:8.8)+S*3.4-nv*3.3+kk*2.6,(mode?1.55:2.5)-nv*.55,7,1.15,(mode?58:60)+S*18+nv*4+kk*7];
  /* on autopilot the camera drifts slowly from side to side and in and out */if(st.tw>.001)q=mix(q,[(R.soft?.6:1)*(.62*Math.sin(t*.071)+.20*Math.sin(t*.031+1)),10.6+2.6*Math.sin(t*.053+.8)+S*3-nv*1.8+kk*2.4,2.7+1.1*Math.sin(t*.043+2)-nv*.5,4.5,.9,54+S*10+nv*10+kk*7],st.tw);
  /* and while they talk it goes to look at their faces */if(F>0)q=mix(q,[near.side*(Math.PI-FRONT[0]+.16*Math.sin(t*.19)),FRONT[1],FRONT[2],FRONT[3],FRONT[4],FRONT[5]],F);az+=q[0];back=q[1];up=q[2];look=[q[3],q[4]];fov=q[5];front=F}
 /* a tall phone screen sees little to the sides: step back and keep the car in the middle */const nar=clamp(canvas.width/canvas.height*1.1,.45,1);if(nar<1){back*=1+(1-nar)*.45;look[0]*=lerp(nar*lerp(1,.55,st.tw),1,front);fov+=(1-nar)*14}
 az+=st.lx;back*=st.zoom;const el=clamp(Math.atan2(up,back)+st.ly,-.12,1.35),R0=Math.hypot(up,back),foc=V.add(c.p,[0,.55,0]);
 p=V.add(foc,[Math.sin(az)*Math.cos(el)*R0,Math.sin(el)*R0-st.lag,Math.cos(az)*Math.cos(el)*R0]);p=arm(V.add(c.p,[0,1.3,0]),p,dt);p[1]=Math.max(p[1],.6);
 const w=Math.max(0,1-Math.abs(st.lx)*1.1-Math.abs(st.ly)),h=[Math.sin(st.cy),0,Math.cos(st.cy)];T=V.add(c.p,V.add(V.mul(h,look[0]*w),[0,look[1]-st.lag*.35,0]));if(mode!==2)roll=c.roll*lerp(-.26,.30,front)*w;return{p,q:lookQ(p,T,roll),fov:Math.min(fov,97)*D}}
function sunny(p){for(let t=3;t<900;t+=t<60?4:14){const y=p[1]+R.sun[1]*t;if(y>420)break;if(hAt(p[0]+R.sun[0]*t,p[2]+R.sun[2]*t)>y)return 0}return 1}
const past=c=>{hist.unshift({t:st.t,p:c.p,q:c.q,v:c.v,sp:c.sp});while(hist.length>2&&hist.at(-1).t<st.t-1.4)hist.pop()};
function show(c,dt,mode){hero.on=true;hero.pp=cut?null:hero.p;hero.pq=cut?null:hero.q;hero.p=c.p;hero.q=c.q;hero.steer=c.steer;hero.lean=c.roll;hero.gp=clamp(c.lon*.02,-.4,.4);hero.spin=(hero.spin||0)+c.sp*dt*.6;past(c);
 hero.path=a=>{const T=st.t-a;for(let i=1;i<hist.length;i++)if(hist[i].t<=T){const n=hist[i-1],m=hist[i],k=clamp((T-m.t)/Math.max(1e-4,n.t-m.t));return{p:V.mix(m.p,n.p,k),q:k>.5?n.q:m.q,v:m.v,sp:m.sp}}return null};
 gas.boost=.12+.88*(c.boost||0);gas.lift=1-land.rest;gas.burn=nitro.v;nitro.t=st.t;nitro.fire=Math.max(sound.fire(),nitro.on?Math.exp(-nitro.since*13):0);const tt=st.t,wv=Math.max(ss(0,.6,Math.sin(tt*.35)-.55),mode===3?1-ss(4,5.4,near.ride):0);hero.wave=wv;/* +x is Elon's side of the car */const lk=(a,b,k)=>a+(b-a)*k;hero.lookE=[lk(mode===3?.16*Math.sin(tt*.31):clamp(c.steer*.9,-.5,.5)+.05*Math.sin(tt*.8),-.44+.05*Math.sin(tt*.9),near.e),(mode===3?.06:.03)-.05*near.nE];hero.lookJ=[lk(mode===3?-.12+.24*Math.sin(tt*.27+1):-.2+.45*Math.sin(tt*.23),.46+.05*Math.sin(tt*.7),near.j),(mode===3?.08:.05)-.11*near.nJ];poseAll(tt+50,cut);R.heroP=V.add(c.p,[0,.6,0]);
 const cam=camera(c,cut?10:dt,mode);cam.q=shake(cam.q,tt,.0008+.0020*feels(c.sp)*(mode===4?.4:1));cam.q=nitro.rumble(cam.q,tt);api.ensure(cam.p,cut,reach());api.simTo(tt+50,cam.p);warm(st.p,st.f,cut,Math.abs(car.v));st.sun=lerp(st.sun??1,sunny(V.add(c.p,[0,1.2,0])),cut?1:1-Math.exp(-dt*7));hero.sunV=st.sun;const L=LIGHT[st.lt],nv=CALM?0:nitro.v,sp=V.len(c.v);/* on nitro the shutter stays open for a thirtieth of a second, whatever the screen shows per second */frame(cam,{cut,exp:.42*(L.exp||1),time:tt+50,mblur:lerp(.5,clamp(.031/dt,.5,3),nv),vig:.55+.30*nv,fringe:nv*(.007+.008*nitro.kick),rush:nv&&sp>6?{v:nv,d:V.mul(c.v,1/sp),z:V.dot(V.sub(c.p,cam.p),Q.rot(cam.q,[0,0,-1]))+2.9,k:Math.min(.075,sp*.034/62)}:null});cut=false;st.camP=cam.p}
const light=i=>{R.softLight=st.lt=(i+LIGHT.length)%LIGHT.length;const L=LIGHT[st.lt];R.night=L.night||0;R.sunK=L.night?.22:1;R.wet=L.wet||0;R.exposure=L.exp||1;if(crew.walk?.room)crew.walk.room=rooms.open(crew.walk.room.d);setSun(api.sunAt(...L.s),{haze:L.haze,cov:L.cov});cut=true};
// ---- jumps
/* on a phone only the streets close by are furnished before the first picture; the rest follows in flight, nearest first */const reach=()=>PHONE&&!window.ready?700:1500;export function put(p,yaw,v=24){board();st.ground=false;Object.assign(car,{x:p[0],y:p[1],z:p[2],yaw,w:0,v,a:0,u:0});api.ensure(p,true,reach());warm(p,[0,0,0],true);track(p);if(deckY(car.x,car.z,car.y,.4)===null||deckY(car.x,car.z,car.y,.4)<car.y-.4)for(let i=0;i<200&&hit(car.x,car.y,car.z,0);i++)car.y+=1.5;st.p=[car.x,car.y,car.z];st.roll=st.pit=st.sx=st.sy=st.lx=st.ly=st.lag=0;st.cy=yaw;st.f=[Math.sin(yaw),0,Math.cos(yaw)];hist.length=0;cut=true;calm();leave();if(st.auto)st.i=route().find(car);else st.cruise=v;st.hold=st.hop=st.gone=0;car.wa=car.ua=0}
export function go(i){const g=GO[i];put(g[1],(180-g[2])*D);say(g[0]);react('jump')}
export const setMode=m=>autopilot(m==='tour');
let sayT=0;function say(s,ms=1900){const e=$('#say');e.textContent=s;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),ms)}
// ---- the first seconds. While the city is being built, a short film of exactly this flight is already running (tools/lead.mjs makes it).
// begin puts the car to where that film starts; ahead(t) flies the same t seconds without drawing, so the live view takes over in mid-air, in the same place
export function begin(){const r=route(),i=r.find({x:330,y:150,z:-2500,yaw:0}),j=(i+6)%r.n;st.t=0;st.tw=st.cs=st.sun=undefined;st.fr=0;st.arm=1;st.zoom=1;st.free=9;put([r.x[i],r.y[i],r.z[i]],Math.atan2(r.x[j]-r.x[i],r.z[j]-r.z[i]),r.v[i]);st.i=i}
export function ahead(t){for(let n=Math.round(t*60);n>0;n--){st.t+=1/60;const c=drive(1/60);past(c);camera(c,cut?10:1/60,0);cut=false}}
let film=null;
// ---- one frame. The picture starts at its best on every device; quality.js says when this one cannot keep up
roomy(PHONE);const keep=new Keeper(PHONE);function tick(now){requestAnimationFrame(tick);if(!running||document.hidden){last=now;return}const ms=now-last;last=now;const v=film,dt=v&&!v.paused&&v.currentTime>.05?clamp(v.currentTime-st.t,.001,.12):clamp(ms/1000,.001,.05);/* as long as the film is still fading away, its clock is the clock */
 /* pictures under the film say little: its last seconds are still being decoded */if(!R.soft&&!st.fix&&!film&&ms<3000){const c=keep.see(ms,QL.level,QL.fixed);if(c){QL.level=c.level;scale=c.scale;fit();marks()}}
 const t=performance.now();step(dt);if(!st.fix&&!film)toil(performance.now()-t);if(!R.soft&&!film&&++turn%7===0&&!eye)watch(t)}
// A slow processor shows in how long the program itself works on one picture. Fewer dots do not help it, so it gets less to think about instead: R.lean means fewer cars and people far away, smaller things left out sooner.
// Only when the flight is not smooth and that work is a good part of the reason, for some forty pictures in a row; and back once if it turns out to be quick after all. ?lean=1 or 0 in the address fixes it
const LEAN=new URLSearchParams(location.search).get('lean');if(LEAN==='1')R.lean=true;let work=4,hard=0,ease=0,again=0;function toil(ms){if(LEAN!==null||R.soft)return;/* single long pictures, while the rest of the city arrives, say nothing about the device */work+=(Math.min(ms,work*1.4+2)-work)*.1;if(!R.lean){hard=work>14&&keep.ema>30?hard+1:0;if(hard>40&&again<2){R.lean=true;again++;ease=0}}else{ease=work<6?ease+1:0;if(ease>240&&again<2){R.lean=false;hard=0}}}
// how long the work on one picture takes, from the first line to the moment the graphics chip is done with it; without this a fast device looks no faster than its screen
let eye=null,turn=0;function watch(t){const f=eye=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!f)return;gl.flush();const look=()=>{const s=gl.clientWaitSync(f,0,0),ms=performance.now()-t;if(s===gl.TIMEOUT_EXPIRED&&ms<500){setTimeout(look,1);return}gl.deleteSync(f);eye=null;if(s!==gl.WAIT_FAILED)keep.busy(ms)};setTimeout(look,1)}
function board(){
 const w=crew.walk
 if(!w)return
 // the car is where it was left, or on its way: then it is simply there
 if(w.fly){w.p=w.fly.to;w.yaw=w.fly.yaw}
 rooms.shut();crew.walk=null;leave();letGo();cut=true
 Object.assign(car,{x:w.p[0],y:w.p[1],z:w.p[2],yaw:w.yaw,w:0,wa:0,ua:0,u:0,v:0,a:0})
 const high=car.y>ROOF&&roadY(car.x,car.z,car.y)===null
 // from a roof it lifts off at once
 if(high)car.y+=ROOM.roof
 st.ground=!high;st.p=[car.x,car.y,car.z];st.v=0;st.hop=st.cruise=0
 st.pick=false;st.cam=0;st.cy=car.yaw;st.tw=st.fr=0
 hero.pp=null
 document.body.classList.remove('walking')
 $('#exit').textContent='Get out';$('#seats').textContent='Riders';$('#pads .n span').textContent='Nitro';$('#progress').textContent=''
 ui();stir();fit()
}
function excursion(){
 const o=crew.walk
 if(o){
   if(o.busy||o.fly)return
   if(nearCar(o)){board();say('Back in the Roadster');return}
   if(o.room){say('The car waits outside');return}
   const f=callCar(o)
   if(!f){say('No room for the car here. Try a wider spot.');return}
   sound.chime(true);say(f.km>.3?'The Roadster is on its way · '+(f.km*.6214).toFixed(1)+' mi':'The Roadster is on its way',2300)
   return}
 if(R.soft){say('Walking needs the 3D renderer');return}
 const w=parking(car)
 if(!w){say('No room to get out here. Try a street, a park or a roof.');return}
 if(st.auto)autopilot(false,true)
 leave();letGo();tell(0)
 const [x,y,z]=w.p
 Object.assign(car,{x,y,z,yaw:w.yaw,w:0,wa:0,ua:0,u:0,v:0,a:0,sat:false})
 Object.assign(st,{v:0,p:w.p,ground:true,gas:0,hop:0,cruise:0,br:0,low:false,fall:0})
 Object.assign(nitro,{on:false,v:0,kick:0})
 hist.length=0;startWalk(w);cut=true;hero.pp=null
 document.body.classList.remove('help','low')
 document.body.classList.add('walking')
 $('#seats').textContent='Group view';$('#pads .n span').textContent='Run'
 say(touch()?'Walk with the left stick':'Walk with WASD · Drag to look around',2200)
 signs_(w);fit();stir()
}
// the two buttons say what they will do from here
function signs_(w){
 const e=$('#exit'),h=$('#progress'),a=w.fly?'On its way':nearCar(w)?'Get in':w.room?'Car outside':'Call the car',b=w.hint?(touch()?'':'F · ')+w.hint.n:''
 if(e.textContent!==a)e.textContent=a
 if(h.textContent!==b)h.textContent=b
}
const doing=()=>{const w=crew.walk;if(w){doIt(w,say);sound.chime(true)}}
function stroll(dt){
 const w=crew.walk
 walkStep(w,dt);signs_(w)
 if(w.cut){w.cut=false;cut=true}
 const lead=lead_(w),f=w.fly
 st.p=lead.p;st.f=[Math.sin(lead.yaw),0,Math.cos(lead.yaw)]
 st.v=0
 if(w.landed){w.landed=false;sound.thud(.5);Object.assign(car,{x:w.p[0],y:w.p[1],z:w.p[2],yaw:w.yaw});hist.length=0}
 if(!cut&&f){hero.pp=hero.p;hero.pq=hero.q}else hero.pp=null
 // while it crosses the city in a flash there is only the line of light, not a car smeared over a mile
 if(hero.pp&&f&&V.len(V.sub(f.p,hero.p))>60)hero.pp=null
 const y=f?f.a:w.yaw
 hero.p=f?f.p:w.p;hero.q=face([Math.sin(y),0,Math.cos(y)],0,f?f.lean:0)
 gas.boost=f?.6:0;gas.lift=f?1:0;gas.burn=0
 hero.steer=hero.lean=hero.gp=0
 if(!st.mute)converse(dt)
 poseAll(st.t+50,cut)
 const cam=walkingCamera(w,cut?10:dt)
 R.heroP=V.add(st.p,[0,.9,0])
 api.ensure(cam.p,cut,reach());api.simTo(st.t+50,cam.p);warm(st.p,st.f,cut)
 sound.drive(dt,{v:f?150:0,u:0,gas:f?1:0,nitro:!!f&&f.glow>.5,auto:false,near:0})
 st.sun=lerp(st.sun??1,sunny(V.add(st.p,[0,1.4,0])),cut?1:1-Math.exp(-dt*4))
 frame(cam,{cut,exp:.48*(LIGHT[st.lt].exp||1)*eyes(w,cut?10:dt,st.sun,[1,.7,.35,0,.85][st.lt]),time:st.t+50,mblur:0,vig:.39,fade:w.fade})
 cut=false;st.camP=cam.p;hud()
}
function ridersView(){
 if(crew.walk){const w=crew.walk;w.front=!w.front;w.pitch=.14;w.zoom=1;w.angle=lead_(w).yaw;cut=true;return}
 if(R.soft)return
 st.cam=st.pick&&st.cam===5?6:st.pick&&st.cam===6?0:5;st.pick=true;st.lx=st.ly=0;cut=true
 say(CAMS[st.cam])
}

export function step(dt){st.t+=dt;if(crew.walk){stroll(dt);return}const c=drive(dt);/* flown by hand, the car knocks things of the street, trees and other cars out of its way */if(!st.auto&&Math.hypot(car.v,car.u)>.4){const vx=Math.sin(car.yaw)*car.v,vz=Math.cos(car.yaw)*car.v,n=knock(car.x,car.y,car.z,car.yaw,vx,vz)+ram(car.x,car.y,car.z,car.yaw,vx,vz)+shove(car.x,car.y,car.z,car.yaw,vx,vz);if(n){st.struck=(st.struck||0)+n;sound.thud(Math.min(1,Math.abs(car.v)/30));try{navigator.vibrate?.(18)}catch{}}}knockStep(dt);/* a bounce off a wall is heard and felt too */if((car.bump||0)!==(st.bumps||0)){st.bumps=car.bump;sound.thud(.8);try{navigator.vibrate?.(30)}catch{}}grounded(dt);if(!st.mute){feel(dt);converse(dt)}sound.drive(dt,{v:Math.abs(car.v),u:car.u,gas:st.gas||0,nitro:nitro.on,auto:st.auto,near:near2});show(c,dt,st.pick?st.cam:0);hud()}
// what just happened is worth a remark once it has lasted a moment
const felt={},lasts=(k,on,need,dt)=>{felt[k]=on?(felt[k]||0)+dt:Math.max(0,(felt[k]||0)-dt*2);if(felt[k]>need){felt[k]=0;react(k)}};
// what you pass closely, you hear: a wall, a corner, a lorry pushes the air aside, on the side where it is
const NEAR=[[4.5,1],[8,.62],[12,.34]],by=[0,0],pause=[0,0];let near2=0;function passing(dt){const v=Math.hypot(car.v,car.u),c=Math.cos(car.yaw),s=Math.sin(car.yaw),flip=!!st.camP&&V.dot(V.sub(st.camP,st.p),st.f)>0?-1:1;let sum=0;if(v>14)for(let k=0;k<2;k++){const d=k?-1:1;let n=0;for(const[r,g]of NEAR)if(hit(car.x+c*r*d,car.y+.5,car.z-s*r*d)){n=g;break}sum+=n;pause[k]-=dt;if(n>by[k]+.1&&v>36&&pause[k]<0){sound.pass(-d*flip,n*clamp((v-24)/75));pause[k]=.16}/* a gap closes slowly, so one tree is one whoosh */by[k]=n>by[k]?n:Math.max(n,by[k]-dt*5)}near2+=(Math.min(1,sum/1.4)*clamp(v/90)-near2)*(1-Math.exp(-dt*9))}
let lit=0;function feel(dt){passing(dt);if(nitro.lit!==lit){lit=nitro.lit;react('nitro');try{touch()&&navigator.vibrate?.([10,40,45])}catch{}}const v=Math.abs(car.v),h=st.p[1],mine=!st.auto,lat=Math.abs(v*(car.w||0));lasts('dodge',car.dodge&&v+Math.abs(car.u)>9,mine?.35:.6,dt);lasts('dive',car.u<-24&&h>70,.35,dt);lasts('climb',car.u>24,.7,dt);lasts('fast',v>95&&v<190&&Math.abs(car.u)<12,1.2,dt);lasts('warp',v>190,1,dt);lasts('low',mine&&v>5&&h<11&&h-hAt(st.p[0],st.p[2])<9,4,dt);lasts('idle',mine&&v<2&&Math.abs(car.u)<1,8,dt);lasts('bank',mine&&lat>14,1.2,dt);lasts('edge',!!stats.edge,.3,dt);stats.edge=0}
// they talk: words at the bottom of the picture, mouths that move with them, and whoever listens turns to the other
const near={e:0,j:0,g:0,nE:0,nJ:0,sE:0,sJ:0,ride:0,n:0,side:1,front:false,show:false,hold:0};
const SPOT=[['times',0,0,190],['empire',503,936,240],['chrysler',1093,205,240],['flatiron',600,1755,190],['arch',583,3085,200],['soho',915,3600,330],['bridge',1965,5508,330],['wtc',375,5504,330],['liberty',-668,9093,520]];
function around(){const[x,y,z]=st.p,w=[];for(const[n,a,b,r]of SPOT)if(Math.hypot(x-a,z-b)<r&&(n==='liberty'||y<430))w.push(n);if(place[0]==='Central Park')w.push('park');if(z>7300&&x<700)w.push('water');const h=hAt(x,z);if(y>230)w.push('high');if(LIGHT[st.lt].night)w.push('night');if(h>12&&y-h<30)w.push('roofs');if(y<60&&z<6300)w.push('traffic','crowd','streets');return w}
function converse(dt){const mode=st.pick?st.cam:0,faces=mode===3||!!st.camP&&V.dot(V.sub(st.camP,st.p),st.f)>0,q0=chat(around(),faces,stage().w<760?44:62),q=q0&&q0.s?q0:null;/* the words, a phrase at a time */const c=$('#cap');if(q){if(q.s!==capS){capS=q.s;$('#capt').textContent=q.s;const w=$('#capw');w.textContent=q.w;w.className='b '+q.w.toLowerCase()}}if(!!q!==capOn){capOn=!!q;c.classList.toggle('on',capOn)}
 /* every other conversation is worth going round to the front for */if(q){if(q.n!==near.n){near.n=q.n;near.front=q.n%2===1;if(!st.fr)near.side=Math.sin(st.t*.071)>0?1:-1}near.hold=1.6}else near.hold-=dt;near.show=near.front&&near.hold>0;
 const mE=q0?q0.E:SHUT,mJ=q0?q0.J:SHUT,E=q&&q.live&&q.w==='E',J=q&&q.live&&q.w==='J',to=(k,v,s)=>{near[k]+=(v-near[k])*(1-Math.exp(-dt*s))};to('e',E?.30:J?.85:0,2.6);to('j',J?.45:E?1:0,3.2);to('nE',mE.jaw,8);to('nJ',mJ.jaw,8);/* his hand rises and falls with whole phrases, not with syllables */to('g',J?.3+mJ.jaw:0,1.7);to('sE',J?.16:0,2);to('sJ',E?.14:0,2);near.ride=mode===3?near.ride+dt:0;
 hero.faceE={...mE};hero.faceJ={...mJ};hero.faceE.spread+=near.sE;hero.faceJ.spread+=near.sJ;hero.faceJ.beat=near.g}
const touch=()=>document.body.classList.contains('touch');
let capOn=false,capS='',hN=0,ph='',nt=-1,ns='';/* the nitro gauge: a bar under the speed, and on a phone the button itself */function gauge(){const t=Math.round(nitro.tank*200)/200,s=nitro.on?'on':nitro.dry?'dry':nitro.gift?'gift':'';if(t!==nt){nt=t;$('#nos i').style.transform='scaleX('+t+')';$('#nos').classList.toggle('full',t>.995);$('#pads .n').classList.toggle('full',t>.995);$('#pads .n').style.setProperty('--n',t*100+'%')}if(s!==ns){ns=s;const N=$('#nos').classList;N.remove('on','dry','gift');if(s)N.add(s);$('#pads .n').classList.toggle('dry',s==='dry')}}
function hud(){gauge();if(hN++%6)return;if(hN%24<6){locate();/* a phone that already struggles gets the glass without the blur */document.body.classList.toggle('lite',!!R.soft||hand.touch&&QL.level<2)}const v=Math.round(Math.abs(st.v)*2.23694),h=Math.round(Math.max(0,st.p[1]-1)*3.28084);$('#v').textContent=v.toLocaleString('en-US');$('#h').textContent=h.toLocaleString('en-US');const k=place.join('|');if(k!==ph){ph=k;$('#pl').textContent=place[0];$('#pl2').textContent=place[1]}if(crew.walk||!document.body.classList.contains('quiet')&&!hand.touch)drawMap();sound.set(Math.abs(st.v),st.br||0,st.p[1])}
// The finished picture has as many dots as the screen shows, up to a limit. The scene is drawn with as many as this device can manage (R.rs is its share) and put together from several pictures.
// More than about twice as many each way cannot be made up, so the lowest levels also finish smaller. A chosen Best uses every dot of the screen
function fit(){const S=stage();if(R.soft){/* the finished picture is never finer than this, soft.js picks how finely the city in it is drawn */const k=Math.min(Math.min(devicePixelRatio||1,2),Math.sqrt(1.3e6/(S.w*S.h)));canvas.width=Math.round(S.w*k/2)*2;canvas.height=Math.round(S.h*k/2)*2;cut=true;const m=$('#map'),r=m.getBoundingClientRect();if(r.width){m.width=Math.round(r.width*2);m.height=Math.round(r.height*2)}return}const best=QL.level===3&&(QL.fixed||!PHONE),dpr=Math.min(devicePixelRatio||1,best?3:2),W=S.w*dpr,H=S.h*dpr,part=n=>Math.min(1,Math.sqrt(n/(W*H)));const cap=part(SMALL?Math.min(1.5e6,QL.q.px):QL.q.px),k=best?cap:Math.min(part(SMALL?1.5e6:PHONE?2.7e6:BIG),cap*QL.q.up);const w=Math.max(320,Math.round(W*k/2)*2),h=Math.max(180,Math.round(H*k/2)*2);R.rs=Math.min(1,cap/k)*scale;keep.full=Math.min(W*H,PHONE?2.7e6:BIG);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;cut=true}const m=$('#map'),r=m.getBoundingClientRect();if(r.width){m.width=Math.round(r.width*dpr);m.height=Math.round(r.height*dpr)}}
// the quality switch in the menu: which one is on, and in brackets what Auto is using right now
function marks(){document.querySelectorAll('[data-q]').forEach(b=>{const v=b.dataset.q;b.setAttribute('aria-checked',QL.fixed?v===String(QL.level):v==='');/* Auto says which level is running */if(v===''){b.title='Now: '+QL.q.n;b.textContent=QL.fixed?'Auto':'Auto: '+QL.q.n}})}
function chosen(s){scale=1;keep.reset();fit();marks();say(s)}
const TEST={setShare:k=>{scale=k;fit()}}; // tools reach in through window.game
const mark=n=>{if(window.__stage)__stage(n)};
export function initGame(a,c){if(!R.soft){initRooms();initWarp()}if(R.soft)document.body.classList.add('cpuOnly');QL.init(gl);api=a;city=c;streets(c);mark('g-streets');bakeMap();mark('g-map');light(new URLSearchParams(location.search).has('night')?3:2);mark('g-light');fit();addEventListener('resize',fit);
 const act={portrait:()=>{
   if(crew.walk||R.soft)return
   st.cam=st.pick&&st.cam>=7?(st.cam===10?0:st.cam+1):7
   st.pick=true;st.lx=st.ly=0;cut=true;say(CAMS[st.cam])
 },walk:excursion,act:doing,lead:()=>{const w=crew.walk;if(w&&!w.busy){const n=nextLead(w);say(n<2?['Red dress','Blue dress'][n]:hero.list[n-2].name==='elon'?'Elon':'Jensen',1100)}},seats:ridersView,wave:()=>{if(crew.walk){crew.walk.wave=3;say('Hello, Manhattan!',900)}},fly:()=>autopilot(false),auto:()=>autopilot(!st.auto),cam:()=>{if(crew.walk)return ridersView();st.cam=st.pick?st.cam>=6?0:st.cam+1:st.auto?0:1;if(R.soft&&st.cam===3)st.cam=4;if(R.soft&&st.cam===5)st.cam=0;st.pick=true;st.lx=st.ly=0;cut=true;say(CAMS[st.cam]);if(st.cam===3)react('faces')},light:()=>{light(st.lt+1);say(LIGHT[st.lt].n);react('light')},sound:()=>{const on=sound.toggle();$('#snd').setAttribute('aria-pressed',on);say(on?'Sound on':'Sound off')},radio:()=>{const n=sound.radio();$('#rad').setAttribute('aria-pressed',sound.radioOn());say(n);if(sound.radioOn())react('radio')},qual:()=>R.soft?say('The processor draws this city, as sharply as it can.',3000):chosen(QL.next()),pads:()=>{const on=document.body.classList.toggle('pads');$('#pad').setAttribute('aria-pressed',on);try{localStorage.pads=on?1:''}catch{}stir()},help:()=>{document.body.classList.toggle('help');stir()},hud:()=>document.body.classList.toggle('bare')};
 document.querySelectorAll('[data-q]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();wake();if(R.soft&&!window.__no3d){/* the graphics chip failed here before; whoever picks a quality wants to try it again */try{localStorage.removeItem('cpu')}catch{}QL.pick(b.dataset.q===''?null:+b.dataset.q);location.reload();return}if(R.soft){say('No 3D graphics in this browser. The processor draws.',4000);return}chosen(QL.pick(b.dataset.q===''?null:+b.dataset.q));b.blur()}));
 document.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();wake();act[b.dataset.a]();b.blur()}));const go$=$('#go');GO.forEach((g,i)=>{const b=document.createElement('button');b.textContent=g[0];b.onclick=()=>{wake();go(i);document.body.classList.remove('help');b.blur()};go$.append(b)});
 const K={KeyX:'lead',KeyF:'act',Enter:'act',KeyJ:'portrait',KeyG:'walk',KeyV:'seats',KeyZ:'wave',KeyC:'cam',KeyT:'light',KeyM:'sound',KeyR:'radio',KeyP:'auto',KeyQ:'qual',KeyH:'hud',KeyK:'pads',Slash:'help'};
 try{if(localStorage.pads&&!touch())act.pads()}catch{}
 onHop(n=>{if(crew.walk)return;if(st.auto)autopilot(false);st.hop=clamp(st.hop+n,-48,24)});onButton(n=>act[n]());
 initInput({wake,begin:()=>{},keydown:c=>{if(/^Digit[1-9]$/.test(c))go(+c[5]-1);else if(c==='Escape')document.body.classList.remove('help');else if(K[c])act[K[c]]()},zoom:k=>{if(crew.walk){crew.walk.zoom=clamp(crew.walk.zoom*k,.55,2);return}st.zoom=clamp(st.zoom*k,.6,2.6)}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)letGo();sound.hide(document.hidden)});
 // the browser took the graphics chip away: say so, and come back by itself once it is free (not in a loop)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;document.body.classList.add('lost');let last=0;try{last=+sessionStorage.lost||0}catch{}QL.crashed();const again=Date.now()-last<60000;say('Graphics paused. Back in a moment.',1e6);if(again){/* lost twice within a minute: go on without the graphics chip */try{localStorage.cpu=Date.now()}catch{}setTimeout(()=>location.reload(),600)}else{const w=setTimeout(()=>say('The 3D view stopped here. Please reload the page.',1e6),9000);canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(w);try{sessionStorage.lost=Date.now()}catch{}location.reload()},{once:true})}});
 Object.assign(window,{game:Object.assign(TEST,{groundY,crew,decks,rooms,R,door,roofOf,press,TAP,hand,want,thrust,nitro,st,car,go,put,setMode,autopilot,step,drive,key,light,act,LIGHT,GO,TOUR,route,stats,hit,track,warm,hAt,api,quality:QL,Route,points,movers,folkNow,sound,keep,land,floorAt,begin,ahead,fps:()=>[keep.ema,scale,canvas.width,canvas.height,R.rs],stop:()=>{running=false},start:()=>{running=true}})});onSong(s=>{const e=$('#song');e.classList.remove('on');void e.offsetWidth;e.classList.toggle('on',!!s);if(s){e.innerHTML='';e.append('♪ '+s.t+' ');const b=document.createElement('span');b.textContent=s.a;e.append(b);e.href=s.l||'#'}});$('#snd').setAttribute('aria-pressed',sound.on);$('#rad').setAttribute('aria-pressed',sound.radioOn());mark('g-wire');ui();mark('g-ui0');st.i=0;begin();mark('g-ui');
 /* one small frame behind the loading screen, so the first full-size one has less to do at once */canvas.width=640;canvas.height=360;step(.001);gl.finish();mark('g-small');
 /* nobody can tell beforehand what a device can hold. Two more small pictures tell the weak from the strong, the flight itself shows the rest */
 if(!QL.fixed&&!R.soft){const px=new Uint8Array(4),one=()=>{const t=performance.now();step(.001);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t},ms=QL.soft?0:Math.min(one(),one()),c=QL.soft?{level:0,scale:QL.q.min}:first(ms,PHONE,QL.level);QL.tried=ms;QL.level=c.level;scale=c.scale;keep.reset(scale)}
 mark('g-try');fit();marks();/* and now the live flight takes over from the film: the same place, the same moment */const v=document.getElementById('lead'),at=()=>v&&v.currentTime>.05?v.currentTime:0;if(v)v.playbackRate=1;begin();ahead(at());step(1/60);gl.finish();mark('g-full');const late=at()-st.t;if(late>.02)ahead(Math.min(late,2));mark('g-ahead');
 teach();mark('g-tell');stir();mark('g-stir');setTimeout(sound.warm,1200);/* whoever pressed a key or the glass in the meantime gets what they asked for */if(navigator.userActivation?.hasBeenActive)wake();if(/^Arrow|^Key[WASDENX]$|^Space$|^Shift/.test(window.__early||''))autopilot(false);
 mark('g-told');requestAnimationFrame(t=>{last=t;tick(t)});film=v;if(v)setTimeout(()=>{film=null;v.pause();v.removeAttribute('src');v.load();v.remove()},750)}
