import * as T from 'three'
import {cam,V,U,scene,at,point,mainFrame,sky,load,selectLine,setTakeoff,clamp,smooth,mix,end} from './world.js'
import {flume,trackMode} from './flume.js'
import {sparkles,render} from './effects.js'
import {dams} from './falls.js'
import {gardens} from './garden.js'
import {placeSled} from './sled.js'
import {buildRace,newRace,advance,showItems} from './race.js'

const renderer=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true})
const canvas=renderer.domElement
document.body.replaceChildren(canvas)
const backdrop=sky()
flume();dams();gardens();sparkles();buildRace();trackMode(true)
const samples=[],events=[]
function drive(){
 const r=newRace(),dt=1/120
 let roll=0,pitch=0,flare=0
 for(let i=0;i<10000;i++){
  selectLine(r.lower)
  let bend=at(r.s+6).bend
  let desired=1.05*Math.sin(.039*r.s)
  if(r.s>94&&r.s<136)desired=3.35
  if(r.s>442&&r.s<482)desired=3.2
  if(r.s>764&&r.s<793)desired=-2.86
  if(r.s>977&&r.s<1016)desired=2.83
  if(r.s>1130&&r.s<1170)desired=-3.12
  let dir=clamp((desired-r.x)*.72-r.vx*.19+bend*r.v*r.v*.012,-1,1)
  const done=advance(r,dt,{up:true,dir,jump:[832,1021,1103,1229].some(q=>r.s>q&&r.s<q+3),fork:r.s>=620&&r.s<696},kind=>{
   events.push({kind,t:r.t,s:r.s,x:r.x,v:r.v})
   if(['ring','perfect','transfer','return','carve'].includes(kind))flare=.97
  })
  roll=mix(roll,(r.air?0:Math.atan(r.grade))*.88-r.vx*.041,.075)
  pitch=mix(pitch,r.air?clamp(r.vy*.043,-.38,.34):0,.095)
  flare=Math.max(0,flare-dt*1.98)
  samples.push({...r,roll,pitch,flare})
  if(done)break
 }
}
drive()
window.outcome={events,samples:samples.filter((s,i)=>i%120===0).map(r=>[r.t,r.s,r.x,r.lower]),end:samples.at(-1)}
const timeline=[[0,0],[3.3,0],[5.32,2.02],[7.2,2.85],[17.4,13.05],[20.6,14],[24.03,17.43],[26.4,18.71],[34.48,26.79],[36.7,27.66],[38.1,29.0584],[42,29.0584]]
window.outcome.timeline=timeline
function atTime(t){
 let j=1;while(j<timeline.length-1&&timeline[j][0]<t)j++
 let [x,y]=timeline[j-1],[z,w]=timeline[j]
 return mix(y,w,clamp((t-x)/(z-x)))
}
function sample(t){
 let n=clamp(atTime(t)*120,0,samples.length-1.001),i=Math.floor(n),q={...samples[i]}
 for(let k of ['s','x','y','vx','v','vy','roll','pitch','flare'])q[k]=mix(samples[i][k],samples[i+1][k],n-i)
 if(t>38.1){let a=t-38.1;q.s=end+34*(1-Math.exp(-a*1.32));q.x*=Math.exp(-a*3);q.v*=Math.exp(-a*1.3);q.roll*=Math.exp(-a*3)}
 selectLine(q.lower)
 return q
}
const logo=document.createElement('canvas')
logo.width=1920;logo.height=540
let ctx=logo.getContext('2d')
ctx.translate(442,218)
ctx.fillStyle='white';ctx.shadowColor='#002758aa';ctx.shadowBlur=24
let mark=new Path2D("M1 26C13 25 16 3 37 3c6 0 11 2 15 6C32 1 27 34 1 26ZM2 30C26 35 34 5 52 13c-15 0-18 34-50 17ZM19 37c17 0 22-17 33-19-3 13-18 23-33 19Z")
ctx.save();ctx.translate(-34,-113);ctx.scale(3.9,3.9);ctx.fill(mark);ctx.restore()
ctx.font='italic 900 172px Arial';ctx.letterSpacing='-11px';ctx.fillText('Skyflow',183,12)
ctx.save();ctx.transform(1,0,-.16,1,0,0);ctx.fillStyle='#c4ff45';ctx.beginPath();ctx.roundRect(785,-96,270,112,19);ctx.fill()
ctx.fillStyle='#092850';ctx.shadowBlur=0;ctx.font='italic 900 80px Arial';ctx.letterSpacing='-4px';ctx.fillText('RUSH',810,-11);ctx.restore()
ctx.textAlign='center';ctx.font='bold 38px Arial';ctx.letterSpacing='14px';ctx.fillStyle='white';ctx.fillText('PRISM FALLS',530,123)
const graphic=new T.CanvasTexture(logo)
graphic.colorSpace=T.SRGBColorSpace
let overlay=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
let black=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0x02152c,transparent:true,depthTest:false}))
let title=new T.Mesh(new T.PlaneGeometry(2,1),new T.MeshBasicMaterial({map:graphic,transparent:true,depthTest:false}))
black.position.z=-1;title.position.z=-.8;title.renderOrder=1
overlay.add(black,title)
window.draw=(t,width=960)=>{
 if(canvas.width!==width)renderer.setSize(width,width*9/16,false)
 const r=sample(t),s=r.s,f=at(s),x=r.x,y=r.y
 const P=(a,b,c)=>point(a,b,c)
 const body=P(s,x,y+.07)
 const rel=(a,b,c)=>body.clone().addScaledVector(f.right,a).addScaledVector(f.up,b).addScaledVector(f.dir,c)
 let eye,aim,up=f.up.clone(),fv=66,bank=0,driver=true,wet=0
 const chase=(d=4.4,h=1.81,k=.78)=>{
   eye=P(s-d,x*k,h+y*.9);aim=rel(-x*.32,.52-y*.29,5.2);bank=r.roll*.19
 }
 const pov=(h=.84)=>{
   driver=false;eye=rel(-.18*Math.sin(r.roll),h,0)
   aim=P(s+9,x*.58,.4+y*.39)
   bank=.51*r.roll;fv=78
 }
 if(t<3.3){
   let k=smooth(0,3.3,t)
   eye=rel(-1.65*(1-k),4.04-k*2.52,-7.26+3.66*k)
   aim=rel(0,.84-.32*k,3.1+2.1*k)
   fv=77-11*k;bank=.03*(1-k)
 }else if(t<5.32){
   chase(3.6+(t-3.3)*.6,1.52);fv=66+(t-3.3)*6
 }else if(t<7.2){
   let u=(t-5.32)/1.88
   eye=rel(-5.8-4.7*Math.sin(u*3.14),2.31+3.21*u,1.55-u*8.6)
   aim=rel(0,-.28,1.36);fv=51;up.lerp(V(0,1,0),.55)
 }else if(t<9.86){
   chase(4.81,2.01);fv=70
 }else if(t<11.35){
   pov(.63)
   wet=smooth(249,262,s)*smooth(303,292,s)
   eye=rel(0,.7-wet*.67,0)
   aim=rel(0,.41+wet*2.12,7)
 }else if(t<13.48){
   eye=rel(1.32,.98,3.29);aim=rel(0,.42,0);fv=59
 }else if(t<15.32){
   pov(.81)
 }else if(t<17.38){
   chase(5.37,2.58);fv=71
 }else if(t<20.6){
   let u=(t-17.38)/3.22
   eye=body.clone().add(V(6+7*Math.sin(Math.PI*u),10+3*u,12+5*u))
   aim=body.clone().add(V(-3.4,0,-3))
   up.copy(V(0,1,0));fv=56
 }else if(t<22.26){
   chase(4.31,1.5);fv=74
 }else if(t<24.03){
   pov(.84)
 }else if(t<26.4){
   let u=(t-24.03)/2.37
   eye=body.clone().add(V(9+10*u,3+9*u,1+12*u))
   aim=body.clone().add(V(-1,0,-1.4))
   up.copy(V(0,1,0));fv=53
 }else if(t<28.63){
   chase(3.8,1.22);fv=66
 }else if(t<30.5){
   eye=rel(-1.67,.85,3.8);aim=rel(0,.32,0);fv=55
 }else if(t<32.94){
   pov(.82);fv=80
 }else if(t<34.48){
   chase(4.5,1.76)
 }else if(t<36.7){
   let u=(t-34.48)/2.22
   eye=rel(7.1-5.8*u,3.5+u*1.12,-2.68-4*u)
   aim=rel(0,.45,2.2);fv=55
 }else if(t<38.1){
   chase(4.1,1.6);fv=73
 }else{
   let u=smooth(38.1,42.4,t)
   eye=P(1475-17*u,3+16*u,4.45+16*u);aim=P(1499,0,1.5);fv=59
   up.copy(V(0,1,0))
 }
 cam.aspect=16/9;cam.near=.069+.13*wet;cam.fov=fv
 cam.position.copy(eye);cam.up.copy(up);cam.lookAt(aim);cam.rotateZ(bank);cam.updateProjectionMatrix()
 backdrop.position.copy(eye)
 U.time.value=t;U.speed.value=t<3.3?0:r.v*.82;U.wet.value=wet;U.flash.value=r.flare*.6
 U.chase.value=driver?1:0;U.flight.value=r.air?1:0;U.eye.value=s
 placeSled(r,driver,r.roll,r.pitch,body,0)
 showItems(s,true)
 render(renderer)
 if(t<.48||t>=38.08){
  renderer.autoClear=false
  title.visible=t>=38.15
  title.material.opacity=smooth(38.23,38.99,t)*smooth(41.97,41.53,t)
  title.scale.setScalar(.88+.026*(t-38.1))
  black.material.opacity=t<.48?smooth(.48,0,t):.57*smooth(38.1,39.27,t)+.43*smooth(40.84,42,t)
  renderer.render(overlay,flat)
  renderer.autoClear=true
 }
 return canvas
}

load.then(()=>window.ready=true)



