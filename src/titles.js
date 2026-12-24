// Titles drawn like New York subway signs. The same drawing is used live in the page and in the rendered film.
import{clamp,ss}from'./gl.js';import TALK from'../data/talk.json';
export{TALK};
const F='"Helvetica Neue",Helvetica,Arial,sans-serif';
export const BUL={E:'#0062cf',J:'#8e5c33'};
export function bullet(g,x,y,r,l){g.fillStyle=BUL[l];g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#fff';g.font=`700 ${r*1.38}px ${F}`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(l,x,y+r*.49);g.textAlign='left'}
// one enamel sign: black plate, white rule, route bullets, two lines of words
export function sign(g,x,y,u,a,big,small,bul=['E','J'],right){if(a<=.002)return;g.save();g.globalAlpha=a;g.font=`700 ${u*.60}px ${F}`;const w1=g.measureText(big).width;g.font=`500 ${u*.245}px ${F}`;const w2=small?g.measureText(small).width:0;const bw=bul.length*u*.86,W=u*.42+bw+u*.12+Math.max(w1,w2)+u*.46,H=u*1.62;if(right)x-=W;g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=u*.5;g.shadowOffsetY=u*.12;g.fillStyle='#0b0b0c';g.fillRect(x,y,W,H);g.shadowColor='transparent';g.fillStyle='#fff';g.fillRect(x,y+u*.17,W,u*.032);bul.forEach((l,i)=>bullet(g,x+u*.42+u*.36+i*u*.86,y+u*.93,u*.36,l));g.fillStyle='#fff';g.textBaseline='alphabetic';g.font=`700 ${u*.60}px ${F}`;const tx=x+u*.42+bw+u*.12;g.fillText(big,tx,y+u*(small?.93:1.12));if(small){g.fillStyle='rgba(255,255,255,.78)';g.font=`500 ${u*.245}px ${F}`;g.fillText(small,tx,y+u*1.31)}g.restore();return W}
const env=(t,a,b,i=.5,o=.5)=>ss(a,a+i,t)*(1-ss(b-o,b,t));
// what they say, in small type along the bottom edge
export function caption(g,w,h,who,text,a){if(a<=0)return;g.save();let f=h*.0285;g.font=`600 ${f}px ${F}`;let tw=g.measureText(text).width;const mx=w*(w<h*1.2?.90:.66);if(tw>mx){f*=mx/tw;g.font=`600 ${f}px ${F}`;tw=mx}const r=f*.62,W=r*2+f*.45+tw,x=(w-W)/2,y=h*.968;g.globalAlpha=a;g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=f*.45;bullet(g,x+r,y-f*.34,r,who);g.font=`600 ${f}px ${F}`;g.fillStyle='#fff';g.fillText(text,x+r*2+f*.45,y);g.fillText(text,x+r*2+f*.45,y);g.restore()}
// T = seconds from the start of the film, D = its length
export function titles(g,w,h,T,D){const u=h*.066,m=h*.075;
 sign(g,w-m,h-m-u*2.2,u,env(T,1.0,5.7),'Uptown & Straight Up','A fan-made tribute to Elon Musk and Jensen Huang',['E','J'],true);
 sign(g,m,h-m-u*1.62,u,env(T,D-5.6,D-.7,.7,.6),'Thanks for the lift','For everyone who builds what others call impossible');
 {const a=env(T,D-5.0,D-.7,.7,.6);if(a>0){g.save();g.globalAlpha=a;g.font=`600 ${u*.36}px ${F}`;g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=u*.25;g.textBaseline='alphabetic';g.fillText('Made by Ranju and Alps',m,h-m-u*1.62-u*.42);g.restore()}}
 // the honest little label, on every frame
 g.save();g.font=`500 ${h*.0155}px ${F}`;g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=h*.006;g.textAlign='right';g.textBaseline='alphabetic';g.globalAlpha=.66;g.fillText('Fan-made  ·  computer generated  ·  parody voices',w-m,h-m*.8);g.restore();
 for(const[o,a,b,s]of TALK)if(T>a-.1&&T<b+.45)caption(g,w,h,o,s,env(T,a-.1,b+.45,.12,.2));
 const f=Math.max(1-ss(0,.7,T),ss(D-.7,D-.05,T));if(f>0){g.fillStyle=`rgba(0,0,0,${f})`;g.fillRect(0,0,w,h)}}

// the story version: no signs, no effects; two short exchanges, the names at the end
export function storyTitles(g,w,h,T,D,talk){for(const[o,a,b,s]of talk)if(T>a-.1&&T<b+.45)caption(g,w,h,o,s,env(T,a-.1,b+.45,.12,.2));
 g.save();g.font=`500 ${h*.0155}px ${F}`;g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=h*.006;g.textAlign='right';g.textBaseline='alphabetic';g.globalAlpha=.6;g.fillText('Fan-made  ·  computer generated  ·  parody voices',w-h*.05,h*.05);g.restore();
 {const a=env(T,D-4.2,D+1,.9,.1);if(a>0){g.save();g.globalAlpha=a;g.textAlign='center';g.font=`600 ${h*.034}px ${F}`;g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=h*.02;g.fillText('Made by Ranju and Alps',w/2,h*.88);g.restore()}}
 const f=Math.max(1-ss(0,.9,T),ss(D-1.6,D-.1,T));if(f>0){g.fillStyle=`rgba(0,0,0,${f})`;g.fillRect(0,0,w,h)}}
