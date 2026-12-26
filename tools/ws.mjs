// The keys as a real keyboard sends them: W keeps the height, S dives, W then W and Space climb, and a screen recording shortcut never leaves the car diving. node tools/ws.mjs
import{chrome}from'./chrome.mjs';import path from'path';const b=await chrome({protocolTimeout:80000,args:['--allow-file-access-from-files']});setTimeout(()=>{console.log('TIME UP');b.process().kill('SIGKILL');process.exit(2)},85000).unref();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));await p.setViewport({width:900,height:520});
await p.goto('file://'+path.resolve(import.meta.dirname,'../dist/index.html')+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});await p.evaluate(()=>{game.stop();game.st.mute=1});
const K=p.keyboard,st=()=>p.evaluate(()=>({v:+game.car.v.toFixed(1),y:+game.car.y.toFixed(1),down:Object.keys(game.key).filter(k=>game.key[k]).join('+')})),wait=ms=>new Promise(r=>setTimeout(r,ms)),fly=s=>p.evaluate(s=>{for(let i=0;i<s*60;i++)game.ahead(1/60)},s);let bad=0;
const send=(type,o)=>p.evaluate((type,o)=>{dispatchEvent(new(type.startsWith('key')?KeyboardEvent:PointerEvent)(type,{bubbles:true,...o}))},type,o);
const run=async(n,f,good)=>{await send('blur',{});await p.evaluate(()=>{game.autopilot(false);game.st.ground=false;game.land.on=0;game.st.hop=0;game.put([584,300,1500],Math.PI,20);game.ahead(.2)});await wait(450);const a=await st();await f();const c=await st(),ok=good(c.y-a.y,c);if(!ok)bad++;console.log((ok?'ok    ':'WRONG ')+n.padEnd(46),'height',a.y,'->',c.y,'speed',c.v,c.down)};
await run('W held 4 s: keeps its height',async()=>{await K.down('KeyW');await fly(4);await K.up('KeyW')},d=>Math.abs(d)<2);
await run('W, then let go 4 s: sinks slowly',async()=>{await K.down('KeyW');await fly(2);await K.up('KeyW');await fly(4)},d=>d<-3&&d>-22);
await run('S held 2 s: dives fast',async()=>{await K.down('KeyS');await fly(2);await K.up('KeyS')},d=>d<-60);
await run('W and S held 2 s: dives fast',async()=>{await K.down('KeyW');await K.down('KeyS');await fly(2);await K.up('KeyS');await K.up('KeyW')},d=>d<-60);
await run('W, then W held 3 s: climbs',async()=>{await K.down('KeyW');await wait(80);await K.up('KeyW');await wait(80);await K.down('KeyW');await fly(3);await K.up('KeyW')},d=>d>25);
await run('Space held 3 s: climbs',async()=>{await K.down('Space');await fly(3);await K.up('Space')},d=>d>25);
// the release of Shift, and of whatever else was in the shortcut, never arrives
const cut=[['Command Shift 5',{metaKey:true,code:'MetaLeft'}],['Control Shift 5',{ctrlKey:true,code:'ControlLeft'}]];
for(const[n,m]of cut){await run(n+', then W 3 s: keeps its height',async()=>{await send('keydown',{code:'ShiftLeft',shiftKey:true});await fly(.05);await send('keydown',{...m,shiftKey:true});await K.down('KeyW');await fly(3);await K.up('KeyW')},(d,c)=>Math.abs(d)<4&&!/Shift|Control/.test(c.down));
 await run(n+', then nothing 3 s: sinks slowly',async()=>{await send('keydown',{code:'ShiftLeft',shiftKey:true});await fly(.05);await send('keydown',{...m,shiftKey:true});await fly(3)},(d,c)=>d>-18&&!c.down)}
await run('Shift hangs, the mouse moves: let go',async()=>{await send('keydown',{code:'ShiftLeft',shiftKey:true});await fly(.05);await send('pointermove',{shiftKey:false,pointerId:1});await fly(3)},(d,c)=>d>-18&&!c.down);
await run('S to the road and held on: stays there',async()=>{await K.down('KeyS');await fly(12);await K.up('KeyS')},(d,c)=>c.y<40&&Math.abs(c.v)<2);
console.log(bad?bad+' WRONG':'every key does what it says');b.process().kill('SIGKILL');process.exit(bad?1:0);
