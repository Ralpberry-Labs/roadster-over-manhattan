// Picks how much to draw. Four levels: 0 light, 1 medium, 2 high, 3 best. It starts from a guess about the machine and then follows the measured speed.
// ?q=0…3 in the address, or the Quality button, fixes a level.
export const LEVELS=[
 {n:'Light', px:.62e6,min:.55,far:.42,sh:1024,casc:2,spec:20,wave:8, blur:0},
 {n:'Medium',px:1.2e6,min:.55,far:.68,sh:1024,casc:3,spec:32,wave:11,blur:1},
 {n:'High',  px:2.1e6,min:.60,far:1,  sh:2048,casc:4,spec:56,wave:15,blur:1},
 {n:'Best',  px:3.7e6,min:.70,far:1.35,sh:2048,casc:4,spec:72,wave:19,blur:1}];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
function guess(gl){let g='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');g=(e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL)||'')+''}catch{}
 const mem=navigator.deviceMemory||8,cpu=navigator.hardwareConcurrency||4;
 if(/swiftshader|llvmpipe|software|basic render/i.test(g)||mem<=4)return 0;
 if(/RTX\s?[345]0[789]0|RTX\s?50[67]0|RX\s?(7[89]|9[0-9])\d\d|M\d+ (Max|Ultra)/i.test(g))return 3;
 if(/RTX|RX\s?[67]\d\d\d|M\d+ Pro|Arc\W+(A7|B5)|GTX\s?(1080|16[68]0)/i.test(g))return 2;
 if(/Apple M[1-9]/i.test(g))return/M[45-9]\b/.test(g)?2:1;
 if(/Intel|UHD|Iris|Vega|Radeon\(TM\) Graphics|MX\d+|GTX\s?(9|10)\d\d/i.test(g))return cpu>=12?1:0;
 return mem>=8&&cpu>=8?1:0}
export const quality={level:2,fixed:false,get q(){return LEVELS[this.level]},
 init(gl){const u=new URLSearchParams(location.search).get('q'),s=store('q');const f=u??s;if(f!==null&&f!==''&&LEVELS[+f]){this.level=+f;this.fixed=true}else this.level=guess(gl);this.start=this.level;return this},
 // the button walks Auto → Light → Medium → High → Best
 next(gl){if(!this.fixed){this.fixed=true;this.level=0}else if(this.level<3)this.level++;else{this.fixed=false;this.level=guess(gl)}store('q',this.fixed?String(this.level):null);return this.fixed?'Quality: '+this.q.n:'Quality: automatic ('+this.q.n.toLowerCase()+')'}};
