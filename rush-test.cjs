const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const stage=process.argv[2]
process.env.RUSH_PROBE=1
fs.writeFileSync('rush/debug.js',fs.readFileSync('rush/main.js','utf8').replace('// DEVTOOLS',`
 window.pilot=(drive,verbose=false)=>{
  let q=newRace(),ev=[],input={up:true,dir:0}
  for(let n=0;n<120*140;n++){
    if(drive==='bot')input.dir=clamp(-q.x*.72-q.vx*.19+at(q.s+6).bend*q.v*q.v*.012,-1,1)
    if(drive==='keys')input.dir=Math.sign(-q.x*.72-q.vx*.19+at(q.s+6).bend*q.v*q.v*.012)
    if(drive==='idle')input.up=false
    let done=advance(q,1/120,input,h=>{if(verbose||!['ring','drain'].includes(h))ev.push(h+'@'+Math.round(q.s)+':'+q.v.toFixed(0)+':'+q.x.toFixed(1))})
    if(done||q.falls>6)break
  }
  return [drive,q.s,q.t,q.falls,q.count,q.jumps,ev.join(' ')]
 }
 window.demo=(s,x,y,air,fall,fps=false)=>{
  r=newRace();r.s=s;r.x=x;r.v=39;r.y=y===null?surface(s,x).y:y;r.air=air;r.fall=fall
  if(!air&&!fall)r.grade=surface(s,x).gradient
  r.bank=surface(s,x).u*Math.sign(x);r.t=9
  chase=!fps;mode('run');hud();showItems(s,true);camera(1);render(renderer)
  state='paused'
 }
 window.position=()=>[r.s,r.x,r.v,r.y,r.air,r.fall,r.falls,r.saves,r.jumps,r.t,r.count,state]
 window.runTest=(setting,seconds)=>{
   let trace=[],q=newRace()
   for(let n=0;n<seconds*120;n++){
     let t=n/120,dir=setting===1?1:setting===2?(t<.83?1:t<1.31?-1:0):setting===3?(t<1?-1:0):0
     let input={dir,up:setting!==4,down:setting===4,jump:setting===5&&n===3}
     advance(q,1/120,input,h=>trace.push([h,t.toFixed(2),q.s.toFixed(),q.x.toFixed(2)]))
   }
   return trace
 }
`))
require('./build-rush.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
  p.on('console',m=>console.log(m.text().slice(0,300)))
  p.on('pageerror',console.error)
  await p.goto(pathToFileURL(path.resolve('checks/action.html')).href)
  await p.waitForSelector('#loading',{state:'hidden'})
  console.log(await p.evaluate(()=>['idle','tuck','bot','keys'].map(k=>pilot(k))))
  console.log(await p.evaluate(()=>[1,2,3,4,5].map(k=>runTest(k,k===4?8:2.9))))
  if(stage==='show'){
   for(let args of [[122,4.06,null,0,0],[130,-.2,0,0,0],[76,0,1.49,.3,0],[855,-4,1.55,.4,0],[155,-4.3,3,.46,0],[430,1.7,0,0,0],[223,4,0,0,.92],[1310,0,0,0,0,true],[1340,.2,0,0,0],[1065,-.8,0,0,0]]){
    await p.evaluate(args=>demo(...args),args)
    await p.screenshot({path:'checks/act'+args[0]+'.jpg',quality:93})
   }
  }
 }finally{await b.close();fs.unlinkSync('rush/debug.js');fs.unlinkSync('checks/action.html')}
})()
