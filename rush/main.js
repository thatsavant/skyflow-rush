import * as T from 'three'
import {V,U,cam,sky,load,point,at,end,smooth,clamp,mix,pool,scene} from './world.js'
import {selectLine} from './world.js'
import {placeSled} from './sled.js'
import {gaps,surface,section,spawns} from './course.js'
import {flume,trackMode} from './flume.js'
import {dams} from './falls.js'
import {render,sparkles} from './effects.js'
import {gardens} from './garden.js'
import {newRace,advance,buildRace,showItems,rings,start} from './race.js'
import * as audio from './sound.js'
const $=id=>document.getElementById(id),hide=(id,v=true)=>$(id).hidden=v
const store=(k,x)=>{try{localStorage.setItem('skyflow.rush.'+k,String(x))}catch{}}
const read=k=>{try{return localStorage.getItem('skyflow.rush.'+k)}catch{return null}}
function timeString(seconds){
 let t=Math.floor(seconds*100)
 return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0')
}
const world=document.createElement('canvas')
world.setAttribute('aria-label','Prism Falls waterslide')
document.body.prepend(world)
const renderer=new T.WebGLRenderer({canvas:world,powerPreference:'high-performance',alpha:false,antialias:false})
let state='home',r=newRace(),best=Number(read('best'))||0,t=0,steady=false,flash=0,kick=0,backView=0,tuck=0,toast=0,ready=false
let jumpQueued=0
let charKeys=new Set(),drag=null,target=null,pressing={},touch=matchMedia('(pointer:coarse)').matches
let chase=read("chase")!=="false",roll=0,compress=0,airLean=0
let backdrop,prev=0,lastHud=0,hideHud=false,autoWidth=touch?1920:3840
let sampleTime=0,sampleFrames=0
const held=(key,other)=>charKeys.has(key)||charKeys.has(other)
function controls(){
 return {fork:charKeys.has('KeyE'),jump:jumpQueued>0||charKeys.has('Space')||pressing.jump,dir:+held('ArrowRight','KeyD')-(+held('ArrowLeft','KeyA')),up:held('ArrowUp','KeyW')||pressing.tuck,down:held('ArrowDown','KeyS')||pressing.brake,target}
}
function clear(){jumpQueued=0;charKeys.clear();drag=null;target=null;pressing={}}
function resize(){
 let aspect=innerWidth/innerHeight,quality=$('quality').value
 let maxSize=quality==='auto'?Math.min(autoWidth,touch?Math.max(innerWidth,innerHeight)*devicePixelRatio:3840):(+quality)*16/9
 let scale=Math.min(maxSize/Math.max(innerWidth,innerHeight),Math.sqrt(8294400/(innerWidth*innerHeight)))
 renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false)
 cam.aspect=aspect
}
function setSound(on){
 audio.mute(!on);store('audio',on);$('audio').checked=on
 $('sound').setAttribute('aria-label',on?'Mute sound':'Enable sound')
 $('speaker').setAttribute('d',on?'M16 8q4 4 0 8M19 5q7 7 0 14':'m16 9 6 6m0-6-6 6')
}
function mode(next){
 clear()
 state=next;document.body.dataset.state=state
 document.body.classList.toggle('clean',hideHud&&state==='run')
 hide('home',next!=='home');hide('pause',next!=='run');hide('view',next!=='run'||r.scenic);hide('hud',next!=='run')
 selectLine(r.lower)
 hide('raceStats',r.scenic);hide('speed',r.scenic);hide('progress',r.scenic)
 hide('touch',!touch||r.scenic)
 hide('modal',next==='run'||next==='home')
 hide('options',next==='finish');hide('result',next!=='finish')
 hide('pauseActions',next!=='paused')
 $('heading').textContent=next==='paused'?'Paused':'Settings'
 $('best').textContent=best?'Best '+timeString(best):''
 hide('best',!best);hide('bestDot',!best)
 if(!ready)return
 trackMode((next==='run'||next==='paused'||next==='finish')&&!r.scenic)
 showItems(r.s,(next==='run'||next==='paused')&&!r.scenic)
 audio.update(next==='run',r.v,t,0,0)
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function launch(scenic=false){
 if(!ready)return
 audio.unlock()
 selectLine(false);r=newRace(scenic);roll=airLean=compress=toast=flash=kick=tuck=backView=0;hideHud=false
 $('note').textContent=''
 prev=performance.now();lastHud=0;mode('run');hud()
}
function home(){
 r=newRace();roll=airLean=compress=flash=kick=backView=tuck=0;mode('home')
}
function pause(){if(state==='run')mode('paused')}
function close(){if(state==='paused'){prev=performance.now();mode('run')}else if(state==='settings')home()}
function finish(){
 let record=!r.scenic&&(!best||r.t<best)
 if(record){best=r.t;store('best',best)}
 audio.effect('finish')
 $('caption').textContent=r.scenic?'Ride complete':record?'Personal best':'Finish'
 $('score').textContent=r.scenic?'':timeString(r.t)
 $('summary').textContent=r.scenic?'Prism Falls  ·  1,474 m':r.count+' / '+rings.length+' rings   ·   '+Math.round(r.peak*3.6)+' km/h peak   ·   Best '+timeString(best)
 if(!r.scenic)$('summary').textContent+='\n'+r.bonus+' / 6 sky rings   ·   '+r.saves+' saves   ·   '+r.falls+' falls\n'+r.airtime.toFixed(1)+' s in the air'+(r.took?'  ·  Undercurrent':'')
 mode('finish')
}
function hit(kind){
 let msg='',duration=.62
 if(kind==='transfer'){flash=1;msg='Undercurrent'}
 if(kind==='return'){flash=1;msg='Rejoining Prism Falls'}
 if(kind==='ring'){flash=.79;msg=r.combo>1?'Boost ×'+r.combo:'Boost!'}
 if(kind==='carve'){flash=.92;msg='Carve boost!'}
 if(kind==='drain'){kick=1;msg='Whirlpool'}
 if(kind==='sky'){flash=1;msg='Sky ring!'}
 if(kind==='clear'){flash=.75;msg='Cleared!'}
 if(kind==='land'||kind==='save'||kind==='perfect'){
   compress=1;kick=.45
   if(kind==='save'||kind==='perfect'){msg=kind==='save'?'Saved!':'Perfect landing';flash=1}
 }
 if(kind==='fall'){kick=1;msg='Off course!';duration=1.34}
 if(kind==='reset'){
   kick=flash=roll=airLean=compress=0
   msg='Checkpoint   +2 s';duration=1.1
   target=null;drag=null
 }
 if(msg){$('note').textContent=msg;toast=duration}
 audio.effect(kind)
}
function pace(){
 const box=$('pace')
 let msg='',style='',danger=0
 let q=surface(r.s,r.x)
 const gap=gaps.find(([a,b])=>b>r.s)
 if(r.fall){
   msg='Missed landing';style='danger';danger=.9
 }else if(r.split){
   msg='Transfer  •  '+Math.round(r.s-r.lastAir)+' m';style='flight'
 }else if(r.s>=595&&r.s<718&&!r.lower){
   msg=r.choice?'Lower route armed':touch?'Tap for lower route  ↗':'E  •  Launch right to lower route  ↗'
   style='fork'
 }else if(r.air){
   if(Math.abs(r.x)>q.edge-.18){
     msg=r.x>0?'←  Steer left':'Steer right  →'
     style='danger';danger=.58
   }else{
    msg=(r.s-r.lastAir).toFixed(0)+' m  •  Airborne'
    style='flight'
   }
 }else if(q.u>.39){
   msg=q.u>.76?(q.side>0?'←  Lean left':'Lean right  →'):'Wall ride'
   style=q.u>.76?'danger':'flight';danger=smooth(.44,.94,q.u)*.79
 }else if(!r.lower&&gap&&gap[0]-r.s<Math.max(43,r.v*1.06)){
   let slow=r.v<(gap[1]-gap[0])*1.23
   msg=(slow?'Tuck!  ↑   ':'')+'Gap in '+Math.ceil(gap[0]-r.s)+' m';style=slow?'danger':'flight'
 }else{
  let ahead=at(r.s+r.v*.78).bend
  if(r.lower)msg='Undercurrent'
  if(Math.abs(ahead)>.016){
   msg=ahead>0?'Bank right  ››':'‹‹  Bank left'
  }
 }
 if(box.textContent!==msg)box.textContent=msg
 if(box.className!==style)box.className=style
 $('warn').style.opacity=danger*(steady?.25:.82)
 $('black').style.opacity=smooth(1.01,1.36,r.fall)
}
function hud(){
 if(!r.scenic){
  $('velocity').textContent=Math.round(r.v*3.6)
  $('timer').textContent=timeString(r.t)
  $('count').textContent=r.count+' / '+rings.length
  $('bar').style.width=100*(r.s-start)/(end-start)+'%'
  pace()
 }else{
  $('pace').textContent='';$('warn').style.opacity=$('black').style.opacity=0
 }
 $('note').style.opacity=r.scenic?0:clamp(toast*4)
 hide('hint',r.fall||r.t>(r.scenic?3.55:7.1))
 $('hint').textContent=r.scenic?(touch?'Drag to steer':'Drag to steer  ·  Hold C to look back'):r.t<3.4?(touch?'Drag to steer  ·  Hold ↑ to tuck':'← →  Steer      ↑  Tuck      ↓  Brake      V  View'):(touch?'Tap ↥ to jump  ·  Steer midair':'Space to jump  ·  Steer back over the water')
 $('hint').style.whiteSpace='pre'
}
function camera(dt){
 let {s,x,y,v,scenic}=r
 const home=state==='home'||state==='settings'
 const active=!home&&!scenic
 const f=at(s),calm=steady?.2:1,input=controls()
 const rear=held('KeyC')&&!home,follow=active&&chase&&!rear
 const intro=home?1:1-smooth(6,30,s)
 const wet=(smooth(245,259,s)*smooth(306,291,s)+smooth(915,931,s)*smooth(981,965,s))*(steady?.15:1)*(follow||r.fall||r.air?0:1)*(scenic?1:.63)
 const shelf=smooth(960,1005,s)*smooth(1150,1114,s)
 const speed=home?0:v
 tuck=mix(tuck,input.up?1:0,1-Math.exp(-dt*6))
 const grade=r.air||r.fall?0:Math.atan(r.grade)
 const targetRoll=grade*.87-r.vx*.042
 roll=mix(roll,targetRoll,1-Math.exp(-dt*9))
 airLean=mix(airLean,r.air?clamp(r.vy*.037,-.37,.34):0,1-Math.exp(-dt*12))
 compress*=Math.exp(-9*dt)
 const impact=calm*(.027*Math.sin(t*4.5)+.012*Math.sin(t*7.6)+.115*kick*Math.sin(t*33)-compress*.26)
 let aim,eye,body=point(s,x,y+.056)
 let lean=0
 if(r.fall){
   const a=r.fall
   body.addScaledVector(f.dir,v*a*.66).addScaledVector(f.right,r.vx*a).addScaledVector(f.up,r.vy*a)
   body.y-=a*a*18
   eye=body.clone().addScaledVector(f.dir,-4-a*4.5).addScaledVector(f.up,2.6+a*3).addScaledVector(f.right,-Math.sign(x)*a*3)
   aim=body.clone().sub(eye).normalize()
   lean=Math.sign(x)*.38*a
 }else if(follow){
   const d=cam.aspect<.85?5.35:4.64
   eye=point(s-d,x*.74,1.94+y*.91+impact+.34*r.air+.19*Math.abs(roll))
   aim=body.clone().addScaledVector(f.dir,5.6).addScaledVector(f.right,-x*.34).addScaledVector(f.up,.68-y*.41).sub(eye).normalize()
   lean=.23*roll
 }else{
   const h=mix(active?1.03-.265*tuck:1.29-.29*tuck,2.61,intro)+shelf*(scenic?2.06:.24)+impact
   const offset=x+intro*.075*Math.sin(t*.47)-(scenic?shelf*1.28:0)
   eye=point(s,offset-Math.sin(roll)*.26,mix(h,.011+.019*Math.sin(t*4.5),wet)+y)
   const sign=rear?-1:1
   aim=at(s+sign*(scenic?6.6:4.2)).dir.clone().multiplyScalar(sign)
   let pitch=mix(-.094,-.19,intro)+wet*(scenic?.46:.24)-shelf*(scenic?.185:.04)-y*.069+airLean*.42
   if(rear)pitch=.03+wet*.2
   let pan=rear?0:-(scenic?.36:.02)*shelf
   if(scenic)pan+=wet*.16*Math.sin(s*.107)
   aim.addScaledVector(f.up,pitch).addScaledVector(f.right,pan+r.vx*.014-(active?x*.046:0))
   lean=active?.73*roll:intro*(.052+.014*Math.sin(t*.32))-.015*r.vx-.038*x
 }
 placeSled(r,follow||!!r.fall,roll,airLean,body,r.fall)
 cam.position.copy(eye)
 cam.up.copy(f.up)
 if(steady)cam.up.lerp(V(0,1,0),.8).normalize()
 cam.lookAt(eye.clone().add(aim))
 cam.rotateZ(calm*(lean+kick*.027*Math.sin(t*45)))
 cam.near=.06+.12*wet
 const base=follow?(cam.aspect<.9?81:64):(cam.aspect<.9?96:73)
 cam.fov=mix(base,cam.aspect<.9?103:84,follow?0:intro)+calm*(smooth(12,54,speed)*14+flash*4.7)
 cam.updateProjectionMatrix()
 backdrop.position.copy(cam.position)
 U.time.value=t;U.speed.value=speed;U.eye.value=s;U.wet.value=wet;U.flash.value=flash
 U.flight.value=r.air||r.fall?1:0
 U.chase.value=follow?1:0
}

function frame(now){
 let delta=Math.min(.13,Math.max(0,(now-prev)/1000));prev=now
 if(state!=='paused'&&state!=='settings'){
  if($('quality').value==='auto'&&autoWidth>1280&&delta>0&&t>.45){
    sampleTime+=delta;sampleFrames++
    if(sampleTime>2.1){
      if(sampleFrames/sampleTime<38){
        autoWidth=autoWidth>2560?2560:autoWidth>1920?1920:1280
        resize()
      }
      sampleFrames=sampleTime=0
    }
  }
  t+=delta;toast-=delta
  flash=Math.max(0,flash-delta*1.38);kick=Math.max(0,kick-delta*2.48)
  if(state==='run'){
   let remain=delta
   while(remain>.000001){
    let sub=Math.min(1/120,remain)
    const input=controls()
    if(r.lock>0){input.jump=false;jumpQueued=Math.max(0,jumpQueued-sub)}else jumpQueued=0
    if(advance(r,sub,input,hit)){finish();break}
    remain-=sub
   }
   if(state==='run'){
    r.brake=!!controls().down
    showItems(r.s,!r.scenic)
    audio.update(true,r.v,t,U.wet.value,flash,r.air||r.fall,r.bank)
    if(now-lastHud>26){hud();lastHud=now}
   }
  }
 }
 camera(delta);render(renderer)
 requestAnimationFrame(frame)
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('fullscreen').title='Press F11 for fullscreen'}
}
function bind(){
 $('quality').value=read('quality')||'auto'
 $('steady').checked=steady=read('steady')==='true'
 setSound(read('audio')!=='false')
 $('quality').onchange=()=>{store('quality',$('quality').value);autoWidth=touch?1920:3840;sampleTime=sampleFrames=0;resize()}
 $('audio').onchange=()=>setSound($('audio').checked)
 $('steady').onchange=()=>{steady=$('steady').checked;store('steady',steady)}
 $('sound').onclick=()=>setSound(audio.muted)
 $('settings').onclick=()=>mode('settings')
 $('fullscreen').onclick=full
 if(!document.fullscreenEnabled)hide('fullscreen')
 $('pace').onclick=()=>{if(state==='run'&&r.s>=595&&r.s<718&&!r.lower)r.choice=true}
 $('playBtn').onclick=()=>launch(false)
 $('scenic').onclick=()=>launch(true)
 $('close').onclick=$('resume').onclick=close
 $('pause').onclick=pause
 $('view').onclick=()=>{chase=!chase;store('chase',chase);$('view').blur()}
 $('again').onclick=$('restart').onclick=()=>launch(r.scenic)
 $('back').onclick=$('quit').onclick=home
 $('modal').onclick=e=>{if(e.target===$('modal'))close()}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Space'&&e.target.matches('button'))return
  let k=e.code
  if(e.target.matches('input,select')&&k!=='Escape')return
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault()
  charKeys.add(k)
  if(e.repeat)return
  if(k==='Space'&&state==='run')jumpQueued=.26
  if(k==='KeyE'&&state==='run'&&r.s>=595&&r.s<718&&!r.lower)r.choice=true
  if(k==='KeyM')setSound(audio.muted)
  if(k==='KeyF')full()
  if(k==='KeyV'&&state==='run'&&!r.scenic)$('view').click()
  if(k==='Escape'||k==='KeyP'){
    if(state==='run')pause()
    else if(state==='finish')home()
    else close()
  }
  if(k==='KeyR'&&['run','paused','finish'].includes(state))launch(r.scenic)
  if(k==='KeyH'&&state==='run'){
    hideHud=!hideHud;document.body.classList.toggle('clean',hideHud)
  }
  if((k==='Enter'||k==='Space')&&!e.target.matches('button')){
   if(state==='home')launch()
   else if(state==='finish')launch(r.scenic)
   else if(state==='paused')close()
  }
 })
 window.addEventListener('keyup',e=>charKeys.delete(e.code))
 world.addEventListener('pointerdown',e=>{
   if(state!=='run')return
   world.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,base:r.x}
 })
 world.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId)target=clamp(drag.base+(e.clientX-drag.x)/Math.min(innerWidth*.073,75),-6.6,6.6)
 })
 world.onlostpointercapture=()=>{target=drag=null}
 for(let id of ['brake','tuck','jump']){
  $(id).onpointerdown=e=>{pressing[id]=true;if(id==='jump')jumpQueued=.26;$(id).setPointerCapture(e.pointerId)}
  $(id).onlostpointercapture=()=>pressing[id]=false
 }
 window.addEventListener('resize',resize)
 window.addEventListener('blur',()=>{clear();pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 world.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
 window.addEventListener('contextmenu',e=>e.preventDefault())
}
async function init(){
 bind();resize();backdrop=sky();flume();dams();gardens();sparkles();buildRace();await load
 ready=true;mode('home')
 frame(performance.now())
 $('loading').style.opacity=0
 setTimeout(()=>hide('loading'),350)
 // DEVTOOLS
}
init().catch(e=>{console.error(e);$('loading').textContent='Unable to load. Enable WebGL 2 and restart your browser.'})








