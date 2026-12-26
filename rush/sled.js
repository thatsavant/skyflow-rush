import * as T from 'three'
import {V,scene,mat,add,grid,point,at,orient,clamp,U,TAU,mix} from './world.js'
import {chrome} from './flume.js'
const sled=new T.Group()
scene.add(sled)
sled.visible=false
function paint(tint,reflectivity=.28){
 return mat(`
 void main(){
  vec3 v=normalize(wp-cameraPosition),n=normalize(wn);
  if(dot(n,v)>0.)n=-n;
  vec3 r=reflect(v,n);
  float f=1.-abs(dot(v,n));
  vec3 base=vec3(${tint})*(.61+.32*n.y+.24*max(dot(n,sun),0.));
  vec3 col=mix(base,lightSky(r),${reflectivity}*(.14+.82*pow(f,3.)));
  col+=.18*pow(max(0.,dot(n,sun)),5.)+glint(r)*.71+.28*exp(-abs(r.y-.1)*38.);
  gl_FragColor=vec4(col,1.);
 }`)
}
const orange=paint('1.32,.24,.023'),graphite=paint('.025,.067,.117',.66),carbon=paint('.022,.026,.044'),ivory=paint('.98,1.,1.02'),gold=paint('1.14,.63,.042',.77)
const jet=mat(`void main(){gl_FragColor=vec4(.43+flash*.5,.97,1.,1.);}`)
const shadow=mat(`void main(){gl_FragColor=vec4(.0,.095,.16,max(0.,1.-length((st-.5)*2.))*.58);}`,{transparent:true,depthWrite:false})
const shade=add(new T.PlaneGeometry(2.2,3.1),shadow)
shade.renderOrder=7;shade.visible=false
function part(x,y,z,sx,sy,sz,m,parent=sled){
 const o=add(new T.SphereGeometry(1,28,18),m,parent)
 o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o
}
function band(y,z,w,h,m){
 const b=add(new T.BoxGeometry(w,h,.052),m,sled);b.position.set(0,y,z)
 return b
}
const pilot=new T.Group()
sled.add(pilot)
pilot.position.set(0,.27,.01)
function model(){
 // Sculpted hull, cockpit, twin skids and a recessed rear diffuser.
 part(0,.15,-.12,.56,.31,1.33,graphite)
 part(0,.27,-.36,.55,.27,1.15,orange)
 part(0,.39,.015,.44,.22,.76,carbon)
 part(0,.36,.68,.52,.31,.54,orange)
 for(let side of [-1,1]){
  part(.484*side,.254,.12,.14,.22,1.02,orange).rotation.y=-side*.048
  part(.532*side,.321,.096,.088,.146,.98,ivory).rotation.y=-side*.054
  part(.544*side,.369,.109,.078,.107,.91,orange).rotation.y=-side*.059
  part(.462*side,.058,.22,.15,.112,1.09,graphite)
  part(.462*side,.04,.22,.155,.059,1.115,jet)
  part(.462*side,.001,.22,.148,.057,1.12,carbon)
  part(side*.469,.17,1.16,.13,.116,.21,carbon)
  part(side*.469,.17,1.257,.106,.08,.137,jet)
  part(side*.25,.36,.055,.114,.105,.42,ivory,pilot).rotation.y=-side*.16
  part(side*.288,.337,-.28,.104,.113,.15,graphite,pilot)
  part(side*.201,.413,.185,.102,.105,.196,orange,pilot)
 }
 part(0,.24,.14,.29,.28,.4,graphite,pilot)
 part(0,.264,.195,.233,.28,.356,ivory,pilot)
 part(0,.267,.244,.153,.27,.34,orange,pilot)
 part(0,.57,-.105,.225,.223,.245,ivory,pilot)
 part(0,.575,-.145,.23,.146,.252,graphite,pilot)
 part(0,.68,-.105,.204,.128,.22,orange,pilot)
 part(0,.687,-.105,.082,.13,.221,ivory,pilot)
 part(0,.69,-.098,.042,.133,.217,graphite,pilot)
 part(0,.55,.102,.17,.102,.034,graphite,pilot)
 part(0,.57,.122,.118,.018,.027,jet,pilot)
 for(let side of [-1,1]){
  part(.219*side,.545,-.068,.03,.068,.076,gold,pilot)
 }
 band(.22,1.171,.76,.187,graphite);band(.241,1.2,.64,.045,jet)
 for(let j=0;j<4;j++)band(.102+j*.021,1.196,.51,.012,carbon)
 part(0,.48,.811,.132,.205,.415,ivory)
 part(0,.48,.832,.085,.211,.401,graphite)
}
model()
export function placeSled(r,show,roll,pitch,pos,fall){
 fan.visible=!r.air&&!r.fall;sled.visible=show;shade.visible=show&&!r.fall&&!r.air&&r.y<.16
 if(!show)return
 orient(sled,r.s,r.x,r.y+.045)
 if(pos)sled.position.copy(pos)
 sled.rotateY(-r.vx*.033)
 sled.rotateZ(roll+fall*2.7)
 sled.rotateX(pitch-fall*2.25)
 pilot.rotation.z=-r.vx*.038
 pilot.rotation.x=r.brake?.2:-.18
 if(shade.visible){
  orient(shade,r.s,r.x,.048);shade.rotateX(-Math.PI*.5)
 }
}


// Each skid throws a separate fan of spray. The jets spread on a hard landing.
function makeWake(){
 const positions=[]
 let seed=614
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<1250;i++)positions.push(random(),random(),random())
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const m=mat(`
 varying float brightness;
 void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.86,.989,1.,brightness*(1.-smoothstep(.12,.5,d)));
 }`,{transparent:true,depthWrite:false},`
 varying float brightness;
 void main(){
  float u=fract(time*(3.7+position.x*2.)+position.y);
  float side=position.z<.5?-1.:1.;
  float a=fract(position.z*2.);
  vec3 pos=vec3(side*(.45+u*(a*1.12+.17)),.015+u*(1.-u)*position.x*(.95+flash*.84),.51+u*3.1);
  vec4 view=modelViewMatrix*vec4(pos,1.);
  brightness=(1.-u)*(.28+.65*position.x)*smoothstep(6.,26.,speed);
  gl_PointSize=clamp(pixels*(.006+.037*pow(a,3.))/(-view.z),1.,pixels*.033);
  gl_Position=projectionMatrix*view;
 }`)
 let fan=new T.Points(geo,m);fan.frustumCulled=false;fan.renderOrder=9;sled.add(fan)
 return fan
}
const fan=makeWake()

