// How much to draw. Everybody starts at Best. Only when the measured speed says that this device cannot keep up does it step down, one level at a time.
// ?q=0…3 in the address, or the Quality button, fixes a level.
export const LEVELS=[
 {n:'Light', px:.62e6,min:.55,far:.42,sh:1024,casc:2,spec:20,wave:8, blur:0},
 {n:'Medium',px:1.2e6,min:.55,far:.68,sh:1024,casc:3,spec:32,wave:11,blur:1},
 {n:'High',  px:2.1e6,min:.60,far:1,  sh:2048,casc:4,spec:56,wave:15,blur:1},
 {n:'Best',  px:3.7e6,min:.64,far:1.35,sh:2048,casc:4,spec:72,wave:19,blur:1}];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const soft=gl=>{try{const e=gl.getExtension('WEBGL_debug_renderer_info');return/swiftshader|llvmpipe|software|basic render/i.test(e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL)||'')}catch{return false}};
const DAY=864e5;
export const quality={level:3,fixed:false,phone:false,get q(){return LEVELS[this.level]},
 init(gl){const f=new URLSearchParams(location.search).get('q')??store('quality');if(f!==null&&f!==''&&LEVELS[+f]){this.level=+f;this.fixed=true;return this}
  /* what this device turned out to manage last time; after three days it gets another try at Best */const l=(store('manages')||'').split(':');this.level=soft(gl)?0:LEVELS[+l[0]]&&l[0]!==''&&Date.now()-l[1]<3*DAY?+l[0]:3;return this},
 keep(){store('manages',this.level+':'+Date.now())},
 // the graphics chip gave up at this level: come back one lower
 crashed(){if(this.level>0){this.level--;this.keep()}},
 // the button: Best, High, Medium, Light, and round again
 next(){this.level=(this.level+3)%4;this.fixed=this.level<3;store('quality',this.fixed?String(this.level):null);store('manages',null);return'Quality: '+this.q.n}};
