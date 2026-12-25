// W, S and their doubles: forward, back, up, down. node tools/ws.mjs PAGE
import{chrome}from'./chrome.mjs';const b=await chrome({args:['--allow-file-access-from-files']});const p=await b.newPage();await p.setViewport({width:900,height:520});
await p.goto('file://'+process.argv[2]+'?q=0');await p.waitForFunction('window.ready||window.failed',{timeout:40000,polling:100});
const reset=()=>p.evaluate(()=>{game.st.mute=1;game.autopilot(false);const c=game.car;c.x=584;c.y=150;c.z=1500;c.v=20;c.u=0;c.yaw=Math.PI;game.st.hop=0;game.st.cruise=20;game.land.on=0;game.ahead(.2)}),wait=ms=>new Promise(r=>setTimeout(r,ms)),st=()=>p.evaluate(()=>({v:+game.car.v.toFixed(1),y:+game.car.y.toFixed(1),go:game.hand.go,brake:game.hand.brake,hy:game.hand.y}));
const out=[];
await reset();await wait(300);let a=await st();await p.keyboard.down('KeyW');await wait(3000);let c=await st();await p.keyboard.up('KeyW');out.push(['W held: forward',a.v,'->',c.v,'height',a.y,'->',c.y,'go',c.go]);
await reset();await wait(300);a=await st();await p.keyboard.down('KeyS');await wait(3000);c=await st();await p.keyboard.up('KeyS');out.push(['S held: back/brake',a.v,'->',c.v,'height',a.y,'->',c.y,'brake',c.brake]);
await reset();await wait(300);a=await st();await p.keyboard.down('KeyW');await wait(90);await p.keyboard.up('KeyW');await wait(120);await p.keyboard.down('KeyW');await wait(3000);c=await st();await p.keyboard.up('KeyW');out.push(['W, W held: up',a.v,'->',c.v,'height',a.y,'->',c.y,'hand.y',c.hy]);
await reset();await wait(300);a=await st();await p.keyboard.down('KeyS');await wait(90);await p.keyboard.up('KeyS');await wait(120);await p.keyboard.down('KeyS');await wait(3000);c=await st();await p.keyboard.up('KeyS');out.push(['S, S held: down',a.v,'->',c.v,'height',a.y,'->',c.y,'hand.y',c.hy]);
await reset();await wait(300);a=await st();for(const k of[0,1]){await p.keyboard.down('KeyS');await wait(80);await p.keyboard.up('KeyS');await wait(120)}await wait(3000);c=await st();out.push(['S S tapped: a step down','height',a.y,'->',c.y]);
console.log(out.map(x=>x.join(' ')).join('\n'));await b.close();process.exit(0);
