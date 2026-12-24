// Triangles per program, shadow layer and model in one live frame: node tools/tris.mjs [level] [places, for example 3,1,6]
import path from'path';import{chrome}from'./chrome.mjs';const root=path.resolve(import.meta.dirname,'..'),[,,q='3',pl='3,1,6']=process.argv;
const b=await chrome({headless:'new',protocolTimeout:60000});setTimeout(()=>{b.process().kill('SIGKILL');process.exit(1)},55000);
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.setViewport({width:900,height:500,deviceScaleFactor:1});await p.goto('file://'+root+'/dist/index.html?q='+q);await p.waitForFunction('window.ready||window.failed',{timeout:40000});
const r=await p.evaluate(async pl=>{const gl=document.getElementById('c').getContext('webgl2'),nap=(t=0)=>new Promise(r=>setTimeout(r,t));game.stop();await nap(50);const out={};
 let prog='',T={},on=false,lay='';const up=gl.useProgram.bind(gl);gl.useProgram=x=>{up(x);prog=x&&x.n||'?'};const fb=gl.framebufferTextureLayer.bind(gl);
 const bf=gl.bindFramebuffer.bind(gl);const ids=new Map();gl.bindFramebuffer=(t,f)=>{bf(t,f);if(!ids.has(f))ids.set(f,ids.size);lay=ids.get(f)};
 const by=new Map(Object.entries(G).map(([k,g])=>[g.ni,k]));
 const w=(k,f)=>{const o=gl[k].bind(gl);gl[k]=(...a)=>{if(on){const n=f(a),m=by.get(a[1]);const id=prog+'@'+lay+(/^(car|inst)/.test(prog)?':'+(m||a[1]):'');const q=T[id]||(T[id]=[0,0,0]);q[0]+=n;q[1]++;q[2]+=a[4]||1}o(...a)}};w('drawArrays',a=>a[2]/3);w('drawElements',a=>a[1]/3);w('drawArraysInstanced',a=>(a[0]===gl.TRIANGLE_STRIP?a[2]-2:a[2]/3)*a[3]);w('drawElementsInstanced',a=>a[1]/3*a[4]);
 for(const k of pl){game.go(k-1);game.st.fix=1;for(let i=0;i<4;i++){game.step(1/60);await nap(5)}T={};on=true;game.step(1/60);on=false;const l=Object.entries(T).sort((a,b)=>b[1][0]-a[1][0]);out[k]=['total '+(l.reduce((s,a)=>s+a[1][0],0)/1e6).toFixed(1)+'M',...l.slice(0,34).map(([k,v])=>k+' '+(v[0]/1e6).toFixed(2)+'M/'+v[1]+'/'+v[2])]}return out},pl.split(','));
for(const k in r)console.log(k,r[k].join('  '),'\n');b.process().kill('SIGKILL');process.exit(0);
