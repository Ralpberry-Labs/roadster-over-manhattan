// Small things that browsers of a few years ago do not have yet. Loaded before everything else
const at=function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]};for(const C of[Array,String,...['Int8','Uint8','Uint8Clamped','Int16','Uint16','Int32','Uint32','Float32','Float64'].map(n=>globalThis[n+'Array'])])if(!C.prototype.at)Object.defineProperty(C.prototype,'at',{value:at,writable:true,configurable:true});

// rounded rectangles on a canvas came late (Safari 16, Firefox 112)
{const P=globalThis.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;if(P&&!P.roundRect)P.roundRect=function(x,y,w,h,r=0){r=Array.isArray(r)?r[0]:r;r=Math.max(0,Math.min(+r||0,Math.abs(w)/2,Math.abs(h)/2));this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()}}
// sound from left or right, and unpacking sound with a promise (Safari before 14.1): the first becomes plain sound, the second is wrapped
{const A=globalThis.AudioContext||globalThis.webkitAudioContext,P=A&&A.prototype;if(P){if(!P.createStereoPanner)P.createStereoPanner=function(){const g=this.createGain();g.pan=this.createGain().gain;return g};if(!globalThis.AudioContext&&P.decodeAudioData){const o=P.decodeAudioData;P.decodeAudioData=function(b,y,n){return new Promise((a,c)=>o.call(this,b,q=>{y&&y(q);a(q)},e=>{n&&n(e);c(e)}))}}}}
