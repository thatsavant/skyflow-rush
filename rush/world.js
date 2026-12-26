import * as T from 'three'
import skyURL from '../src/sky.png'
import cloudURL from '../src/cloud.png'
import waveURL from '../src/waves.png'
export const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1)
export const mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const rad=Math.PI/180,TAU=2*Math.PI
let seed=10430
export function R(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.035,2200)
const loader=new T.TextureLoader()
export const load=Promise.all([skyURL,waveURL,cloudURL].map(u=>loader.loadAsync(u))).then(([sky,waves,cloud])=>{
 waves.wrapS=waves.wrapT=T.RepeatWrapping
 sky.wrapS=T.MirroredRepeatWrapping
 waves.anisotropy=4;sky.anisotropy=4
 U.sky.value=sky;U.waves.value=waves;U.cloud.value=cloud
})
export const U={flight:{value:0},chase:{value:0},sky:{value:null},cloud:{value:null},waves:{value:null},time:{value:0},sun:{value:V(-.49,.103,-1).normalize()},eye:{value:0},speed:{value:0},pixels:{value:1},wet:{value:0},flash:{value:0}}
export const header=`
 uniform sampler2D sky,cloud,waves;
 uniform float flight,chase,time,eye,speed,pixels,wet,flash;
 uniform vec3 sun;
 varying vec3 wp,wn;
 varying vec2 st;
 const float PI=3.14159265;
 float sat(float a){return clamp(a,0.,1.);}
 float sq(float a){return a*a;}
 float lum(vec3 c){return dot(c,vec3(.27,.58,.15));}
 vec3 rainbow(float a){
  return .57+.43*cos(6.283185*(a+vec3(.0,-.333,.333)));
 }
 vec3 environment(vec3 d){
  vec2 uv=vec2(.62+atan(d.x,-d.z)/6.283185,.477+asin(clamp(d.y,-1.,1.))*.42);
  uv.x=fract(uv.x)*.91+.09;
  
  vec3 c=texture2D(sky,uv).rgb;
  c=mix(c,texture2D(sky,uv-vec2(.91,0.)).rgb,smoothstep(.91,.999,uv.x));
  if(d.y<-.77){
    vec3 below=texture2D(sky,vec2(.571,.177)+d.xz*vec2(.316,.211)).rgb;
    c=mix(c,below,smoothstep(.77,.945,-d.y));
  }
  return c*vec3(.92,.95,.995);
 }
 vec3 lightSky(vec3 d){
   vec3 c=environment(d);
   float z=length(d-sun);
   return c+vec3(1.,.85,.68)*(.016/(.035+z)+.002/(.001+z*z));
 }
 vec3 mist(vec3 c,float dist){return mix(c,vec3(.72,.88,1.02),smoothstep(6.,320.,dist)*.65);}
 vec4 wave(vec2 p){return texture2D(waves,p);}
 float glint(vec3 r){
   float x=max(0.,dot(r,sun));return pow(x,90.)*.32+pow(x,700.)*1.7;
 }
`
const vert=`void main(){
 st=uv;wp=(modelMatrix*vec4(position,1.)).xyz;wn=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
export function mat(frag,opt={},v=vert){return new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:header+v,fragmentShader:header+frag,...opt})}
export function add(g,m,parent=scene){let obj=new T.Mesh(g,m);parent.add(obj);return obj}
export function geo(p,uv,ids,col){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(col)g.setAttribute('tint',new T.Float32BufferAttribute(col,3))
 if(ids){g.setIndex(ids);g.computeVertexNormals()}
 return g
}
export function grid(nx,ny,fn,m,parent=scene){
 let p=[],uv=[],ids=[]
 for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
   let [v,a,b]=fn(j/nx,i/ny,j,i);p.push(v.x,v.y,v.z);uv.push(a,b)
   if(j&&i){let k=i*(nx+1)+j;ids.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)}
 }
 return add(geo(p,uv,ids),m,parent)
}
// Stations along the flume specify pitch and heading, in degrees.
export const end=1480
const keys=[[-15,0,0],[0,-9,0],[24,-46,0],[67,-56,0],[97,-25,-5],[135,-7,-48],[181,-17,-77],[222,-39,-22],[254,-5,22],[296,0,28],[335,20,45],[378,-3,60],[441,-53,58],[476,-48,23],[515,-8,-21],[561,-10,-75],[617,3,-10],[674,-29,75],[726,-11,35],[784,-3,-52],[835,-28,-91],[894,-13,-4],[930,-1,25],[970,0,28],[1038,-3,6],[1096,-8,-45],[1140,-21,-65],[1183,-57,-29],[1236,-40,12],[1285,-10,28],[1340,-14,-52],[1400,-25,-36],[1445,-5,0],[1480,0,0],[1540,0,0]]
const frames=[]
function headings(s){
 let i=1;while(i<keys.length-1&&keys[i][0]<s)i++
 let [a,b,c]=keys[i-1],[d,e,f]=keys[i],k=smooth(a,d,s)
 return [mix(b,e,k)*rad,mix(c,f,k)*rad]
}
let center=V()
for(let j=-30;j<=3080;j++){
 let s=j*.5,[pitch,yaw]=headings(s),dir=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
 let bend=(headings(s+6)[1]-headings(s-6)[1])/12,bank=clamp(bend*18,-.61,.61)
 let right=V(Math.cos(yaw),0,Math.sin(yaw)).applyAxisAngle(dir,bank)
 let up=right.clone().cross(dir)
 if(j>-30)center.addScaledVector(dir,.25).addScaledVector(frames[j+29].dir,.25)
 frames.push({pos:center.clone(),right,up,dir,bend,bank,pitch,yaw})
}
let origin=frames[30].pos.clone()
for(let f of frames)f.pos.sub(origin)
export let diverted=false
export function selectLine(v){diverted=!!v}
export function at(s){return diverted&&s>652&&s<937?lowerFrame(s):mainFrame(s)}
export function mainFrame(s){
 let n=clamp(s*2+30,0,frames.length-1.001),i=Math.floor(n),k=n-i,a=frames[i],b=frames[i+1]
 if(k===0)return a
 let v=t=>a[t].clone().lerp(b[t],k)
 return {pos:v('pos'),right:v('right'),up:v('up'),dir:v('dir'),bend:mix(a.bend,b.bend,k),pitch:mix(a.pitch,b.pitch,k),bank:mix(a.bank,b.bank,k)}
}
export function point(s,x=0,y=0){let f=at(s);return f.pos.clone().addScaledVector(f.right,x).addScaledVector(f.up,y)}
export function pool(s){return Math.max(smooth(230,258,s)*smooth(315,292,s),smooth(899,931,s)*smooth(992,965,s),smooth(1440,1474,s))}
export const width=s=>2.12+pool(s)*2.1
export function orient(obj,s,x=0,y=0){let f=at(s);obj.position.copy(point(s,x,y));obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.right,f.up,f.dir.clone().negate()));return obj}
export function sky(){
 const sphere=add(new T.SphereGeometry(1650,54,28),mat(`void main(){
 vec3 d=normalize(wp-cameraPosition);
 vec3 c=lightSky(d);
 vec3 f=d-sun;
 float a=atan(dot(f,normalize(cross(sun,vec3(0,1,0)))),f.y);
 float rays=pow(abs(cos(6.*a+sin(8.*a)*.06)),52.)+.34*pow(abs(sin(14.*a)),12.);
 c+=vec3(1.,.87,.72)*(rays*exp(-length(f)*8.)*1.05+1.8*exp(-length(f)*39.));
 gl_FragColor=vec4(c,1.);
 }`,{depthWrite:false,side:T.BackSide}))
 sphere.renderOrder=-100;sphere.onBeforeRender=()=>{}
 const cm=mat(`void main(){
 vec4 c=texture2D(cloud,st);
 float d=length(wp-cameraPosition);
 gl_FragColor=vec4(mix(c.rgb,vec3(.61,.79,1.),smoothstep(30.,480.,d)*.67),c.a*smoothstep(12.,55.,d)*.96);
 }`,{transparent:true,depthWrite:false},`void main(){
 st=uv;vec4 p=viewMatrix*modelMatrix*vec4(0,0,0,1);
 wp=(modelMatrix*vec4(0,0,0,1)).xyz;
 p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
 gl_Position=projectionMatrix*p;}`)
 const plane=new T.PlaneGeometry()
 for(let s=0;s<1530;s+=17){
   let b=add(plane,cm),sz=55+R()*130
   b.position.copy(at(s).pos).add(V((R()<.5?1:-1)*(sz*.7+R()*116),-24-R()*152,R()*65-22))
   b.scale.set(sz,sz*(.36+.22*R()),1)
   b.renderOrder=1
 }
 return sphere
}







// The lower run and its two transfer arcs use the same station numbers as the upper run.
const chute=new T.CatmullRomCurve3([
 V(65,-230,-472),V(78,-235,-487),V(92,-241,-513),V(85,-245,-536),V(61,-258,-560),
 V(32,-275,-578),V(7,-280,-578),V(-10,-274,-572),V(-22,-266,-582)])
chute.arcLengthDivisions=1024
const lowStart=735,lowEnd=889
export const lowScale=chute.getLength()/(lowEnd-lowStart)
let diverge=699,anchor
export function setTakeoff(s){
 diverge=s;anchor=mainFrame(s)
}
setTakeoff(699)
function hermite(a,b,start,end,s){
 let u=clamp((s-start)/(end-start)),u2=u*u,k=u2*(3-2*u)
 return a.pos.clone().lerp(b.pos,k).addScaledVector(a.dir,u*(1-u)*(1-u)*(end-start)).addScaledVector(b.dir,-u2*(1-u)*(end-start))
}
function lowPos(s){
 if(s<=diverge||s>=929)return mainFrame(s).pos.clone()
 if(s<lowStart){
  return hermite(anchor,{pos:chute.getPointAt(0),dir:chute.getTangentAt(0)},diverge,lowStart,s)
 }
 if(s<=lowEnd)return chute.getPointAt((s-lowStart)/(lowEnd-lowStart))
 return hermite({pos:chute.getPointAt(1),dir:chute.getTangentAt(1)},mainFrame(929),lowEnd,929,s)
}
function lowDirection(s){return lowPos(s+.4).sub(lowPos(s-.4)).normalize()}
function lowerFrame(s){
 if(s<diverge||s>=929)return mainFrame(s)
 let pos=lowPos(s),dir=lowDirection(s)
 let a=lowDirection(s-4),b=lowDirection(s+4)
 let bend=clamp((a.x*b.z-a.z*b.x)/(8*lowScale),-.032,.032)
 let bank=clamp(bend*21,-.66,.66)
 bank=mix(anchor.bank,bank,smooth(diverge,738,s))*smooth(929,886,s)+mainFrame(s).bank*smooth(886,929,s)
 let right=dir.clone().cross(Y).normalize().applyAxisAngle(dir,bank)
 return {pos,dir,right,up:right.clone().cross(dir),bend,bank,pitch:Math.asin(dir.y)}
}

