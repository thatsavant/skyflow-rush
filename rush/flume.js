import {selectLine} from './world.js'
import {section,insideGap,gaps} from './course.js'
import * as T from 'three'
import {V,Y,mix,clamp,TAU,mat,grid,point,at,pool,width,scene,add,end,R,geo} from './world.js'

export const glass=mat(`
 void main(){
   vec3 v=wp-cameraPosition;float dist=length(v);v/=dist;
   vec3 n=normalize(wn);if(dot(n,v)>0.)n=-n;
   vec2 p=st;
   float fine=wave(p*vec2(.113,.028)).a-.5;
   float fuzz=wave(p*vec2(.68,.13)).a-.5;
   n=normalize(n+vec3(.01*fine,.017*fine,.009*fuzz));
   float f=1.-abs(dot(n,v));
   vec3 r=reflect(v,n);
   vec3 ref=lightSky(r);
   float hue=p.y*.113+p.x*.124+f*.31+fine*.054+.02*sin(p.y*2.+p.x);
   vec3 tint=rainbow(hue)*.8+.2;
   vec3 trans=environment(normalize(v-.27*n+.05*r));
   vec3 col=mix(vec3(.21,.62,.9),trans,.49)*.5+tint*.59;
   col=mix(col,ref,.16+.23*pow(f,4.));
   float top=exp(-abs(p.x-1.36)*9.);
   float lip=exp(-abs(p.x-1.67)*10.);
   float bottom=exp(-abs(p.x-.08)*5.);
   float edge=exp(-abs(p.x-.93)*75.)+.64*exp(-abs(p.x-1.05)*60.)+1.2*exp(-abs(p.x-1.26)*90.);
   float seg=abs(fract(p.y/2.6+.5)-.5)*2.6;
   float joint=(1.-smoothstep(.0,.016+fwidth(p.y)*.45,seg))*(1.-smoothstep(10.,48.,dist));
   col+=tint*.12+vec3(.06,.05,.01)*pow(f,3.);
   col+=vec3(.9,.97,1.)*(.22*top+.25*bottom+edge*.49+joint*.42+glint(r));
   col+=.36*pow(max(0.,ref.r*.52+ref.g*.45),7.)*vec3(1.1,1.,1.);
   col+=vec3(.98,.84,.72)*(.31*exp(-abs(r.y-.12)*21.)+.28*lip);
   col+=.28*wave(vec2(p.x*.15,p.y*.092-time*.11)+fine*.05).b;
   col-=.1*exp(-abs(p.x-1.13)*45.);
   gl_FragColor=vec4(mist(col,dist),min(1.,.76+.13*f+.17*top+.15*lip+edge+joint+smoothstep(2.,15.,dist)*.19));
 }`,{transparent:true})
export const chrome=mat(`void main(){
 vec3 v=wp-cameraPosition;float d=length(v);vec3 r=reflect(v/d,normalize(wn));
 vec3 col=lightSky(r);
 col*=.65+.27*sin(r.y*13.);
 col+=.58*exp(-abs(r.y-.1)*13.)+.57*exp(-abs(r.y+.42)*20.)+glint(r);
 gl_FragColor=vec4(mist(col,d),1.);
}`)
export const tube=mat(`void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 n=normalize(wn),r=reflect(v,n);
 float f=1.-abs(dot(v,n));
 float seg=abs(fract(st.y/2.2+.5)-.5);
 vec3 c=.19+.48*rainbow(floor(st.y/2.2+.5)*.112+sin(st.x)*.19+.07*f)+.28*environment(r);
 c+=.43*pow(f,2.)+.18*pow(sin(st.x*3.),8.)+.26*exp(-seg*96.)+glint(r);
 c+=.5*exp(-abs(r.y-.05)*11.);
 gl_FragColor=vec4(mist(c,d),.72+.25*f);
}`.replace('pow(sin(st.x*3.),8.)','pow(abs(sin(st.x*3.)),8.)'),{transparent:true})
const water=mat(`
 varying vec3 crossway;
 varying float w;
 void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 up=normalize(wn);if(dot(up,vec3(0,1,0))<0.)up=-up;
 vec3 across=normalize(crossway),fw=cross(up,across);
 float x=st.x;float margin=w-abs(x);
 vec2 tc=vec2(x,st.y);
 vec2 t=vec2(.08*time,time*.84);
 vec4 s1=wave(tc*vec2(.124,.22)-t*.42);
 vec4 s2=wave(tc*vec2(.31,.5)-t*.67+s1.rg*.034);
 vec4 s3=wave(tc*vec2(.67,.88)+t*.11+s2.rg*.018);
 vec2 normal=(s1.rg-.5)*.29+(s2.gr-.5)*.16+(s3.rg-.5)*.067;
 normal*=.54+smoothstep(14.,0.,d)*.46;
 vec3 n=normalize(up+across*normal.x+fw*normal.y);
 vec3 r=reflect(v,n);
 float f=pow(1.-sat(abs(dot(v,n))),3.);
 float deep=sat((w-2.12)*.5);
 vec2 coords=(tc+normal*.71+vec2(s1.a,s2.a)*.073)*vec2(.173,.136);
 float caustic=wave(coords-t*.13).b*.96+wave(coords*1.33+t*.06).b*.45;
 float foam=smoothstep(.6,.94,s3.a*.48+s2.a*.3+s1.a*.44)*exp(-margin*4.);
 vec3 base=mix(vec3(.014,.526,.758),vec3(.005,.39,.72),deep*.83+.17*s1.a);
 base+=vec3(.85,.6,.31)*caustic*(1.-.57*deep);
 base+=.09*s1.a+.018*s2.a;
 vec3 refl=lightSky(r);
 float rim=sat(exp(-margin*.98)*1.16+abs(normal.x)*.5);
 float covered=max(smoothstep(295.,310.,st.y)*(1.-smoothstep(510.,531.,st.y)),smoothstep(1120.,1135.,st.y)*(1.-smoothstep(1310.,1328.,st.y)));
 float strip=abs(x+dot(r,across)*6.5/max(.055,abs(dot(r,up))));
 refl=mix(refl,.42+.53*rainbow(st.y*.063+r.y*.8+normal.y),covered*(1.-smoothstep(1.5,2.45,strip))*.78);
 vec3 wall=.36+.58*rainbow(st.y*.083+x*.2+normal.y*1.05);
 refl=mix(refl,wall,rim*.78);
 vec3 col=mix(base,refl,.11+.49*f);
 col+=wall*rim*.18+.015+glint(r)+.23*pow(s2.a,3.);
 col+=vec3(.52,.75,.89)*foam;
 col+=vec3(.44,.5,.53)*exp(-margin*14.);
 col-=.09*exp(-abs(margin-.055)*45.);
 if(dot(up,v)>0. && deep>.05)col=mix(vec3(.01,.52,.58),refl,.36)+caustic*.21;
 float alpha=1.-deep*(.51-.49*f);
 gl_FragColor=vec4(mist(col,d),alpha);
 }`.replace('smoothstep(14.,0.,d)','(1.-smoothstep(0.,14.,d))'),{transparent:true},`
 varying vec3 crossway;varying float w;
 attribute vec3 sideway;attribute float span;
 void main(){
 st=uv;vec3 p=position;w=span;crossway=sideway;
 float a=sin(uv.y*3.1-time*4.8+uv.x*2.3)*.016+sin(uv.y*6.6-time*7.2-uv.x*3.1)*.012+sin(uv.y*1.6+time*1.7+uv.x*1.6)*.017;
 p+=normal*a*(span>3.8?2.2:1.);
 wn=normal;wp=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`)
const bottom=mat(`void main(){
 vec2 uv=st*vec2(.15,.12);
 vec4 s=wave(uv+time*.04);
 float c=wave(uv+vec2(s.a*.07,-time*.09)).b+.44*wave(uv*1.34+time*.06).b;
 gl_FragColor=vec4(mist(vec3(.015,.38,.63)+c*vec3(.34,.72,.63)+s.a*.11,length(wp-cameraPosition)),1.);
}`)
export function pipe(start,stop,r,x,y,m,step=1,segs=24,phase=0){
 const g=grid(segs,Math.ceil((stop-start)/step),(u,v)=>{
  let a=u*TAU+phase,s=mix(start,stop,v)
  return [point(s,x+r*Math.cos(a),y+r*Math.sin(a)),a,s]
 },m)
 g.renderOrder=4
 return g
}
export function line(a,b,r,m=chrome){
 let d=b.clone().sub(a),obj=add(new T.CylinderGeometry(r,r,d.length(),12),m)
 obj.position.lerpVectors(a,b,.5);obj.quaternion.setFromUnitVectors(Y,d.normalize());return obj
}
const profile=[[-.32,-.44],[-.13,-.28],[0,0],[.14,.45],[.22,.85],[.25,1.02],[.267,1.086],[.30,1.127],[.346,1.148],[.391,1.14],[.44,1.105],[.46,1.04],[.43,.77],[.36,.36],[.23,-.14],[.07,-.48],[-.22,-.72]]
function spillway(origin,radius,kind){
 let f=at(origin)
 const loc=(x,y,z)=>point(origin,x,y).addScaledVector(f.dir,z)
 let pts=kind===1?[loc(0,6.5,0),loc(0,6.5,-7),loc(0,10,-13),loc(0,21,-15),loc(0,63,-15),loc(-2,100,-15),loc(-13,109,-15),loc(-48,107,-8),loc(-66,94,8)]:
 [loc(-6,8,0),loc(-7,11,11),loc(-1,14,20),loc(9,16,24),loc(14,20,32),loc(11,27,39),loc(-6,35,37),loc(-10,41,26),loc(-3,47,19),loc(13,55,22),loc(18,61,39),loc(0,72,48),loc(-23,81,36),loc(-26,92,13),loc(0,109,2),loc(15,117,17)]
 let curve=new T.CatmullRomCurve3(pts)
 let n=480,L=curve.getLength(),frames=curve.computeFrenetFrames(n,false)
 const ring=(a,i,r,dx=0)=>curve.getPointAt(i/n).addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r).addScaledVector(frames.tangents[i],dx)
 for(let i=0;i<n;i+=48)grid(28,48,(u,v,j,k)=>[ring(TAU*u,i+k,radius),u*TAU,(i+k)*L/n],tube).renderOrder=4
 for(let i=0;i<n;i+=24)grid(28,1,(u,v)=>[ring(u*TAU,i,radius+.044,v*.19),u,v],chrome)
 for(let side of [-1,1]){
   let a=kind===1?loc(4.9*side,1,-15):loc(14*side,1,26)
   line(a,a.clone().addScaledVector(Y,kind===1?104:99),.112)
   if(kind===1)for(let k=21;k<91;k+=17)line(loc(4.9*side,k,-15),loc(2*side,k,-15),.094)
 }
}
const lanes=[],jumps=[]
export function trackMode(race){
 for(let obj of lanes)obj.visible=!race
 for(let obj of jumps)obj.visible=race
}
const stripe=mat(`
 void main(){
 float a=st.x;float s=st.y;
 float d=length(wp-cameraPosition);
 float chevron=1.-smoothstep(.26,.34,abs(fract(s*.48-abs(a)*.46)-.5));
 vec3 col=a<0.?vec3(1.,.19,.035):vec3(.035,.95,1.);
 gl_FragColor=vec4(mist(mix(col,vec3(1.),.79*chevron),d),.94);
 }`,{transparent:true})
const launchpad=mat(`void main(){
 vec2 p=st;float a=abs(p.x);
 float arrow=1.-smoothstep(.11,.16,abs(fract((p.y+a*.87)*.51-time*.96)-.5));
 vec3 c=mix(vec3(.0,.36,.81),vec3(.08,1.,.93),arrow);
 c+=.71*arrow*(1.-smoothstep(1.16,1.29,a))+.68*smoothstep(1.47,1.7,a);
 gl_FragColor=vec4(c,.46+.48*arrow);
 }`,{transparent:true})
export function flume(){
 spillway(300,2.1,1);spillway(926,1.87,2)
 buildChannel(false)
 selectLine(true);buildChannel(true)
 for(let s=772;s<=830;s+=5){
  let g=grid(12,48,(u,v)=>{
   let angle=v*Math.PI,rad=5.68+.183*Math.sin(u*TAU)
   return [point(s+.21*Math.cos(u*TAU),rad*Math.cos(angle),rad*Math.sin(angle)-.03),TAU*u,s+v*17]
  },tube);g.renderOrder=4
  for(let k of [-1,1]){
   let q=section(s,k)
   line(point(s,k*5.68,0),point(s,k*q.edge,q.rise),.118)
  }
 }
 selectLine(false)
 decorations()
}
function buildChannel(lower){
 const cuts=lower?[735,755,775,795,815,835,855,875,889]:[-12,...Array.from({length:64},(_,i)=>12+i*24),...gaps.flat(),1530].sort((a,b)=>a-b)
 for(let k=0;k<cuts.length-1;k++){
  let a=cuts[k],b=cuts[k+1],n=(b-a)*2
  if(n<=0)continue
  let gap=insideGap((a+b)/2)
  const remember=o=>{if(gap)lanes.push(o);return o}
  for(let side of [-1,1]){
   let g=remember(grid(24,n,(u,v,j)=>{
    let s=mix(a,b,v),q=section(s,side)
    let h,x,tex
    if(j<2){x=q.base-(2-j)*.17;h=(-.27-pool(s)*.84)*(2-j);tex=-.25*(2-j)}
    else if(j<=16){
      let z=(j-2)/14
      x=q.base+q.run*z;h=q.rise*z*z;tex=z*1.12
    }else if(j<=22){
      let angle=(j-16)*Math.PI/6
      x=q.edge+.102*(1.-Math.cos(angle));h=q.rise+.102*Math.sin(angle);tex=1.12+(j-16)*.05
    }else if(j===23){x=q.edge-.37*q.run+.22;h=q.rise*.37-.15;tex=1.93}
    else{x=q.base-.02;h=-.7-pool(s)*1.72;tex=2.69}
    return [point(s,side*x,h),tex,s]
   },glass))
   g.renderOrder=3
   const marker=remember(grid(1,n,(u,v)=>{
     let s=mix(a,b,v),q=section(s,side)
     let z=.825+.112*u,sign=q.cut>.4||q.rise<.72?-1:1
     return [point(s,side*(q.base+q.run*z-.014),q.rise*z*z+.021),sign*(u+.01),s]
   },stripe))
   if(lower)marker.material=violet
   marker.renderOrder=6;jumps.push(marker)
   if(gap){jumps.pop();marker.visible=false;lanes.pop()}
  }
  let sides=[],spans=[]
  let g=remember(grid(16,2*n,(u,v)=>{
   let s=mix(a,b,v),x=(u*2-1)*width(s)
   sides.push(...at(s).right.toArray());spans.push(width(s))
   return [point(s,x,0),x,s]
  },water))
  g.geometry.setAttribute('sideway',new T.Float32BufferAttribute(sides,3));g.geometry.setAttribute('span',new T.Float32BufferAttribute(spans,1));g.renderOrder=5
  remember(grid(10,n,(u,v)=>{
   let s=mix(a,b,v),x=(u*2-1)*width(s)
   return [point(s,x,-.58-1.65*pool(s)+.23*Math.pow(Math.abs(u*2-1),5)),x,s]
  },bottom))
 }
 }
const violet=mat(`void main(){
 float pulse=step(.5,fract(st.y*.29-time*2.));
 gl_FragColor=vec4(mix(vec3(.54,.06,1.),vec3(1.,.59,1.),pulse),1.);
}`)
function decorations(){
 const lane=grid(12,84,(u,v)=>{
   let s=673+v*51,x=.55+u*2.15
   return [point(s,x,.069),u*1.7,s]
 },violet)
 lane.renderOrder=7;jumps.push(lane)
 for(let [a,b] of gaps){
   let g=grid(24,32,(u,v)=>{
    let x=(u-.5)*3.57,s=a-8+v*8
    return [point(s,x,.06+.32*v**3),x,s]
   },launchpad)
   g.renderOrder=6;jumps.push(g)
   for(let s of [a,b]){
    const beams=line(point(s,-2.14,.03),point(s,2.14,.03),.096,chrome);jumps.push(beams)
   }
 }

 for(let [a,b,x,y,r] of [[300,529,0,6.5,2.1],[535,835,-9,4,1.35],[1125,1328,0,7.6,2.35]]){
  for(let s=a;s<b;s+=30)pipe(s,Math.min(s+30,b),r,x,y,tube)
  for(let s=a;s<b;s+=12){
   pipe(s,s+.18,r+.07,x,y,chrome)
   for(let side of (x?[-1]:[-1,1])){
    let q=section(s,side)
    if(!insideGap(s))line(point(s,side*(q.edge+.18),q.rise),point(s,side*r+x,y),.063)
   }
  }
  for(let side of [-1,1])pipe(a,b,.065,x+side*(r+.4),y-.34,chrome,1,8)
 }
 for(let s=537;s<831;s+=42){
    for(let side of (s>660&&s<735?[-1]:[-1,1]))line(point(s,side*(section(s,side).edge+.24),section(s,side).rise),point(s,side*6.4,10),.035)
    line(point(s,-6.4,10),point(s,6.4,10),.07)
 }
}









