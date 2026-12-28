import {chrome} from './chrome.mjs'
import assert from 'node:assert/strict'
const b=await chrome()
try{
 const p=await b.newPage(),errors=[]
 await p.setViewport({width:620,height:360})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::'))errors.push(m.text())})
 await p.setRequestInterception(true)
 p.on('request',r=>r.url().startsWith('http')?r.abort():r.continue())
 await p.goto('file://'+process.cwd()+'/dist/index.html?q=0',{timeout:80000})
 await p.waitForFunction(()=>window.ready||window.failed,{timeout:75000})
 assert.equal(await p.evaluate(()=>!!window.failed),false)
 await p.evaluate(()=>{game.stop();game.st.mute=true})
 await p.keyboard.press('KeyG')
 await p.keyboard.down('KeyW')
 await p.keyboard.down('KeyE')
 for(let i=0;i<6;i++)console.log('trail',await p.evaluate(()=>{for(let j=0;j<19;j++)game.step(.05);return [game.crew.walk?.found,game.st.p]}))
 await p.keyboard.up('KeyW');await p.keyboard.up('KeyE')
 assert.equal(await p.evaluate(()=>game.crew.walk.found),3)
 await p.keyboard.press('KeyV')
 await p.keyboard.press('KeyZ')
 await p.evaluate(()=>game.step(.05))
 await p.screenshot({path:'dist/garden.jpg'})
 await p.keyboard.press('KeyG')
 await p.keyboard.down('Space')
 const up=await p.evaluate(()=>{for(let i=0;i<24;i++)game.step(.05);return [game.crew.walk,game.car.y]})
 await p.keyboard.up('Space')
 console.log('reboard',up)
 assert.ok(!up[0]&&up[1]>1)
 for(let i=0;i<9;i++){
   console.log(await p.evaluate(i=>{
     game.go(i);game.step(.04)
     const t=performance.now();game.act.walk()
     const w=game.crew.walk,dt=performance.now()-t
     if(w){game.step(.04);game.act.walk()}
     return [game.GO[i][0],!!w,Math.round(dt),game.car.y]
   },i))
 }
 console.log('GL',await p.evaluate(()=>window.__GL.getError()),'errors',errors)
 assert.equal(errors.length,0)
}finally{await b.close()}
