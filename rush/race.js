import * as T from 'three'
import {V,scene,add,point,at,end,mat,orient,U,clamp,mix,width,smooth,TAU} from './world.js'
import {selectLine,setTakeoff,lowScale} from './world.js'
import {chrome,trackMode} from './flume.js'
import {surface,section,insideGap,gaps,spawns,launches} from './course.js'
const gold=mat(`void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 r=reflect(v,normalize(wn));
 vec3 c=lightSky(r);
 float l=lum(c);
 vec3 col=vec3(1.,.54,.013)*(.67+.65*l)+vec3(.37,.43,.23)*smoothstep(.61,.98,l);
 col+=.74*exp(-abs(r.y-.06)*8.)+glint(r);
 gl_FragColor=vec4(mist(col,d),1.);
}`)
const halo=mat(`void main(){
 float radius=length(st-.5)*2.;
 float intensity=exp(-abs(radius-.62)*9.)*.59;
 gl_FragColor=vec4(1.,.63,.06,intensity);
}`,{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
const whirl=mat(`void main(){
 vec2 p=(st-.5)*2.;
 float r=length(p);
 float a=atan(p.y,p.x);
 float v=sin(7.*a+17.*r-time*9.);
 float b=wave(vec2(.21*r+.024*v,.22*sin(a+3.*r-time))).a;
 float light=smoothstep(.49,1.,r+.115*v+.14*b);
 vec3 c=mix(vec3(.008,.044,.156),vec3(.18,.69,.92),light);
 c+=.6*smoothstep(.61,.96,r)*b+.29*exp(-abs(r-.84)*58.);
 gl_FragColor=vec4(c,1.-smoothstep(.77,1.,r));
}`,{transparent:true,depthWrite:false})
const gate=new T.TorusGeometry(.86,.084,14,64),glow=new T.PlaneGeometry(2.78,2.78),hole=new T.PlaneGeometry(2.12,2.45)
export const rings=[[56,0],[117,-1.09],[155,-.91],[203,1.05],[246,.66],[321,-.78],[376,1.08],[423,.96],[472,-1.1],[522,-.99],[576,1.04],[632,1.12],[690,-1.09],[742,-.84],[800,1.06],[862,-.91],[914,.89],[989,-1],[1046,-1.16],[1101,1.09],[1162,1.11],[1223,-.97],[1281,-1.14],[1341,1.13],[1399,-.99],[1447,.72]].map(([s,x])=>({s,x}))
export const drains=[[130,.88],[217,-.83],[389,-1],[508,.98],[612,-.8],[704,.81],[844,-.8],[885,.86],[1032,.72],[1113,-.77],[1240,.82],[1360,-.89],[1411,1.12]].map(([s,x])=>({s,x,bad:true}))
export const skyGates=launches.map(([s,k])=>({s,x:k*4.75,sky:true}))
export const items=[...rings,...drains,...skyGates].sort((a,b)=>a.s-b.s)
let finish
export function buildRace(){
 for(let i of items){
  const obj=i.obj=new T.Group();scene.add(obj)
  orient(obj,i.s,i.x,i.sky?3.53:i.bad?.071:.91)
  if(i.sky){obj.scale.setScalar(1.58);add(new T.TorusGeometry(1.07,.036,8,64),gold,obj)}
  if(i.bad){let h=add(hole,whirl,obj);h.rotateX(-Math.PI*.5);h.renderOrder=6}
  else{
   add(gate,gold,obj)
   let g=add(glow,halo,obj);g.renderOrder=7
  }
  obj.visible=false
 }
 selectLine(true)
 for(let i of items.filter(i=>i.s>721&&i.s<921)){
  if(i.s<735||i.s>889)continue
  i.alt=i.obj.clone()
  orient(i.alt,i.s,i.x,i.sky?3.53:i.bad?.071:.91);scene.add(i.alt)
 }
 selectLine(false)
 finish=orient(new T.Group(),end);scene.add(finish)
 add(new T.TorusGeometry(4.7,.16,12,96,Math.PI),gold,finish)
 const flag=mat(`void main(){
 float tile=mod(floor(st.x*36.)+floor(st.y*3.),2.);
 gl_FragColor=vec4(mix(vec3(.04,.16,.28),vec3(1.),tile),1.);
 }`)
 add(new T.RingGeometry(4.31,4.68,96,1,0,Math.PI),flag,finish)
 finish.visible=false
}
export function showItems(s,racing){
 finish.visible=racing&&s>end-150
 for(let i of items){
  i.obj.visible=racing&&i.s>s-.12&&i.s<s+122
  if(i.alt)i.alt.visible=i.obj.visible
 }
}
export const start=6

export function newRace(scenic=false){
 return {lower:false,split:0,took:false,s:start,x:0,y:0,v:scenic?5:16,vx:0,vy:0,t:0,count:0,bonus:0,boost:0,bump:0,peak:0,combo:0,scenic,idx:0,
  air:0,flight:'',bank:0,fall:0,falls:0,checkpoint:0,save:{count:0,bonus:0,idx:0},lock:0,grace:0,
  saves:0,jumps:0,airtime:0,lastAir:0,maxAir:0,grade:0,jumpHeld:false,brake:false}
}
function fly(r,kind,vy,hit){
 r.carve=0;r.air=.001;r.flight=kind;r.vy=vy;r.bank=0
 r.lastAir=r.s
 hit(kind)
}
function wipeout(r,hit){
 r.carve=0;r.fall=.001;r.falls++;r.combo=0;r.boost=0;r.air=0;r.flight=''
 r.dropX=r.x;r.dropY=r.y;r.dropS=r.s
 r.vy=Math.min(-4,r.vy)
 hit('fall')
}
function respawn(r,hit){
 const cp=r.save.station??spawns[r.checkpoint]
 Object.assign(r,r.save,{s:cp,v:cp===start?19:30,x:0,y:0,vx:0,vy:0,bank:0,grade:0,fall:0,pending:null,bump:0,grace:.44,lock:.21,air:0})
 r.split=0;r.choice=false;r.lower=!!r.save.lower;r.took=!!r.save.took;selectLine(r.lower)
 r.t+=2
 hit('reset')
}
function award(r,i,hit){
 if(i.sky){
  if(r.air&&Math.abs(i.x-r.x)<1.63&&Math.abs(r.y+.62-3.53)<1.65){
   r.bonus++;r.boost=1.42;r.v=Math.min(59,r.v+8);hit('sky')
  }
 }else if(i.bad){
  if(Math.abs(i.x-r.x)<.86){
   if(r.y>.42){r.v=Math.min(59,r.v+3);hit('clear')}
   else{r.v*=.54;r.boost=0;r.combo=0;r.bump=.48;hit('drain')}
  }
 }else if(Math.abs(i.x-r.x)<.97&&r.y<1.13){
   r.count++;r.combo++;r.v=Math.min(59,r.v+4.3);r.boost=.87;hit('ring')
 }else r.combo=0
}
export function advance(r,dt,input,hit){
 selectLine(r.lower)
 r.t+=dt
 if(r.fall){
  r.fall+=dt
  if(r.fall>1.37)respawn(r,hit)
  return false
 }
 const f=at(r.s),w=surface(r.s,r.x)
 r.grace=Math.max(0,r.grace-dt)
 const tuck=input.up&&!input.down?1:0,brake=input.down?1:0
 const jump=!!input.jump&&!r.jumpHeld
 r.jumpHeld=!!input.jump
 if(!r.scenic&&input.fork&&r.s>592&&r.s<716&&!r.lower)r.choice=true
 const assist=r.choice&&!r.lower&&r.s>=664&&r.s<726
 const steer=assist?1:r.grace?0:input.target==null?input.dir:clamp((input.target-r.x)*.97,-1,1)
 r.boost=Math.max(0,r.boost-dt);r.bump=Math.max(0,r.bump-dt);r.lock=Math.max(0,r.lock-dt)
 if(r.scenic){
   r.v=clamp(r.v+(4.45-9.8*Math.sin(f.pitch)-(.0109-.0034*tuck+.02*brake)*r.v*r.v-5*brake)*dt,7,tuck?42:21)
   r.vx+=(steer*4.8-r.vx)*(1-Math.exp(-dt*9))
   r.x=clamp(r.x+r.vx*dt,-1.76,1.76);r.s+=r.v*dt
   return r.s>=end
 }
 // Downhill acceleration, water drag and loss of momentum from skidding sideways.
 let drag=(.0066-tuck*.0021+brake*.012)*(r.air?.27:1)
 let acceleration=6.35-12.4*Math.sin(f.pitch)+tuck*2.65-brake*12+(r.boost?11:0)
 let skid=Math.abs(r.vx)*.2+Math.abs(w.gradient*r.vx)*.35
 r.v=clamp(r.v+(acceleration-drag*r.v*r.v-(r.air?0:skid))*dt,10,59)
 r.peak=Math.max(r.peak,r.v)
 const centrifugal=clamp(-f.bend*r.v*r.v*.53*Math.cos(f.pitch),-46,46)
 const camber=Math.sin(f.bank)*10
 let old=r.s
 if(jump&&!r.lock&&!r.air&&!gaps.some(([a])=>a-r.s>=0&&a-r.s<r.v*.65))fly(r,'hop',5.3+Math.abs(w.gradient*r.vx)*.16,hit)
 let scale=r.lower&&r.s>=735&&r.s<889?lowScale:1
 r.s=Math.min(end,r.s+r.v*dt/scale)
 if(!r.lower&&r.s>=673&&r.s<725&&(r.x>=2.85||r.choice&&r.s>=700)){
   r.lower=true;r.took=true;r.origin=r.s
   setTakeoff(r.s);selectLine(true)
   r.split=1;r.fromX=r.x;r.fromY=r.y;r.vx=0;r.choice=false;fly(r,'transfer',0,hit)
 }
 if(r.lower&&!r.split&&r.s>=889){
    r.split=2;r.fromX=r.x;r.fromY=r.y;r.vx=0;fly(r,'return',0,hit)
 }
 if(r.split){
   let finish=r.split===1?750:929,u=clamp((r.s-r.lastAir)/(finish-r.lastAir))
   r.air+=dt;r.airtime+=dt
   r.x=r.fromX*(1-smooth(0,1,u))
   r.y=r.fromY*(1-u)+4*u*(1-u)*(r.split===1?5.5:4.7)
   r.vy=(1-2*u)*6
   if(u>=1){
    r.y=0;r.x=0;r.air=r.vy=r.grade=r.bank=0;r.flight='';r.jumps++;r.boost=.75
    if(r.split===2){r.lower=false;selectLine(false)}
    r.split=0;hit('perfect')
   }
 }else if(!r.air){
  // A steep side converts cross-track speed into height. No hard stops.
  let resist=4.26-.62*tuck+brake*2.5
  let lateral=steer*(brake?42:34.5)+centrifugal+camber
  let gravity=-w.gradient*(13.9+brake*9)
  r.vx+=dt*(lateral+gravity-r.vx*resist)/(1+.22*w.gradient*w.gradient)
  r.x+=r.vx*dt
  const q=surface(r.s,r.x)
  r.y=q.y;r.bank=q.side*q.u;r.grade=q.gradient
  if(q.u>.63&&q.rise>1.2&&r.v>23)r.carve=q.side
  if(r.carve&&q.u<.09&&r.vx*r.carve<-2){
    r.carve=0;r.v=Math.min(59,r.v+5.6);r.boost=.68;hit('carve')
  }
  if(q.u===0)r.carve=0
  if(Math.abs(r.x)>=q.edge){
   let lift=clamp(Math.abs(r.vx)*.52+.086*r.v+q.launch*.97+q.rise*.63,4.7,9.05)
   r.vx=q.side*clamp(Math.abs(r.vx)*.47+.89,2.7,6.25)
   fly(r,'lip',lift,hit)
  }else if(insideGap(r.s)){
   r.y+=.31
   fly(r,'gap',6.96+r.v*.022,hit)
  }
 }else{
   r.air+=dt;r.airtime+=dt
   r.vy-=19.8*dt;r.y+=r.vy*dt
   r.vx+=dt*(steer*29+centrifugal*.19-r.vx*1.55)
   r.x+=r.vx*dt
   let q=surface(r.s,r.x)
   const outside=Math.abs(r.x)>q.edge
   if(!outside&&!insideGap(r.s)&&r.y<=q.y&&r.vy<0){
     if(r.y-r.vy*dt<-.05||(r.flight==='lip'&&q.u>.985&&r.y<q.rise-.4)){
       wipeout(r,hit);return false
     }
     let saved=r.flight==='lip',clean=Math.abs(r.x)<1.05&&Math.abs(r.vx)<4.7
     r.maxAir=Math.max(r.maxAir,r.air)
     r.jumps++;if(saved)r.saves++
     r.y=q.y;r.vy=0;r.vx*=.61;r.air=0;r.lock=.24
     if(saved||clean&&r.flight==='gap'){r.v=Math.min(59,r.v+3.6);r.boost=.6}
     hit(saved?'save':clean&&r.flight==='gap'?'perfect':'land')
     r.flight=''
   }else if(r.y<-.065||(outside&&r.vy<0&&r.y<q.rise-.18)){
     wipeout(r,hit);return false
   }
 }
 while(r.idx<items.length&&items[r.idx].s<=r.s)award(r,items[r.idx++],hit)
 let n=r.checkpoint+1
 // Save pickups together with the location, so retries cannot duplicate them.
 if(n<spawns.length&&old<spawns[n]&&r.s>=spawns[n]){
   r.pending={count:r.count,bonus:r.bonus,idx:r.idx,lower:r.lower,took:r.took,transfer:r.split}
 }
 if(r.pending&&r.s>=spawns[n]&&!r.air&&Math.abs(r.x)<width(r.s)+3.2){
   if(r.pending.transfer)r.pending={count:r.count,bonus:r.bonus,idx:r.idx,lower:r.lower,took:r.took,station:r.s}
   r.checkpoint=n;r.save=r.pending;r.pending=null
 }
 if(r.s>=end){
   if(Math.abs(r.x)>width(end)||r.air&&r.y>3.1){wipeout(r,hit);return false}
   r.t-=Math.max(0,(old+r.v*dt-end)/r.v);return true
 }
 return false
}





