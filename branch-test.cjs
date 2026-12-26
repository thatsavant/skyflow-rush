const fs=require('fs'),{chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url')
process.env.RUSH_PROBE='1'
fs.writeFileSync('rush/debug.js',fs.readFileSync('rush/main.js','utf8').replace('// DEVTOOLS',`
 window.startFork=()=>{
   launch(false);r.s=631;r.v=39;r.t=14;r.checkpoint=9;r.idx=0;hud()
 }
 window.check=()=>[state,r.s,r.x,r.lower,r.split,r.falls,r.took,r.save.station]
 window.returnTest=()=>{
  r.lower=true;r.took=true;r.s=884;r.air=r.fall=r.x=r.vx=r.y=0;r.v=37;r.checkpoint=11;r.pending=null
 }
 window.crash=()=>{r.fall=1.36;r.falls++}
 `))
require('./build-rush.cjs')
;(async()=>{
 let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,300)))
 await p.goto(pathToFileURL(path.resolve('checks/action.html')).href)
 await p.waitForSelector('#loading',{state:'hidden'})
 await p.evaluate(()=>startFork())
 console.log('prompt',await p.locator('#pace').innerText())
 await p.keyboard.press('KeyE')
 await p.waitForFunction(()=>check()[4]===1,null,{timeout:5500})
 console.log('takeoff',await p.evaluate(()=>check()))
 await p.waitForFunction(()=>check()[3]&&check()[4]===0,null,{timeout:4000})
 console.log('landing',await p.evaluate(()=>check()))
 await p.screenshot({path:'checks/lower.jpg',quality:90})
 await p.evaluate(()=>returnTest())
 await p.waitForFunction(()=>check()[1]>=931,null,{timeout:4500})
 console.log('return',await p.evaluate(()=>check()))
 await p.evaluate(()=>crash())
 await p.waitForTimeout(195)
 console.log('restart',await p.evaluate(()=>check()))
 }finally{await b.close();fs.unlinkSync('rush/debug.js');fs.unlinkSync('checks/action.html')}
})()

