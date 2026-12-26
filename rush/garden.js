import * as T from 'three'
import {V,TAU,mat,grid,point,at,width,scene,add,R,geo,mix,clamp} from './world.js'
import {glass,chrome} from './flume.js'
const leaves=mat(`varying vec3 rgb;
void main(){
 vec3 ray=wp-cameraPosition;float d=length(ray);
 float backlit=max(0.,dot(ray/d,sun));
 vec3 col=rgb*(.75+.37*abs(dot(normalize(wn),sun))+.28*st.y);
 col+=vec3(.52,.48,.08)*pow(backlit,7.)*st.y;
 col+=(.045+.15*wave(wp.xz*.467).a)*pow(st.y,3.);
 if(st.x>1.5)col=mix(col,vec3(.012,.46,.58),.19)+wave(wp.xz*.2+vec2(0.,time*.12)).b*.37;
 gl_FragColor=vec4(mist(col,d),1.);
}`,{},`attribute vec3 tint;varying vec3 rgb;
void main(){
 st=uv;rgb=tint;wn=normal;
 wp=position;
 wp.x+=.022*uv.y*sin(position.x*3.+position.z*1.42+time*2.);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`)
const moss=mat(`void main(){
 float moss=wave(st*vec2(1.,.38)).a;
 vec3 c=mix(vec3(.018,.095,.045),vec3(.24,.53,.08),moss);
 c*=.32+.76*max(0.,normalize(wn).y);
 gl_FragColor=vec4(mist(c,length(wp-cameraPosition)),1.);
}`)
function patch(s,side,L,aqua=false){
 const p=[],uv=[],col=[],ids=[]
 function blade(o,x,y,z,h,w,tint,petal=false){
  let k=p.length/3
  let n=aqua?5:3
  const bend=petal?.55:1.13+R()*.77
  for(let j=0;j<=n;j++){
   let t=j/n,angle=t*bend
   let vertical=petal?t*.54:Math.sin(angle)/bend
   let travel=petal?t:(1.-Math.cos(angle))/bend
   let spread=petal?Math.pow(Math.max(.01,Math.sin(Math.PI*t)),.51):Math.pow(1.-t,.61)*(.66+.56*Math.sin(Math.PI*t))
   let b=o.clone().addScaledVector(y,h*vertical).addScaledVector(z,h*travel)
   for(let side of [-1,1]){
    let v=b.clone().addScaledVector(x,w*side*spread)
    p.push(...v.toArray());uv.push(aqua?2:0,t)
    let f=petal?1.3:(.3+.85*t)*(side>0?.97:.78)
    col.push(tint[0]*f,tint[1]*f,tint[2]*f)
   }
   let l=k+j*2
   if(j)ids.push(l-2,l-1,l,l,l-1,l+1)
  }
 }
 const H=.53+R()*.65
 const loc=(u,v,z=0)=>{
  let d=s+u*L,off=width(d)+3.86,rr=Math.sqrt(Math.max(0,1-u*u))
  return point(d,side*(off+rr*1.13*v),.92+z+H*rr*Math.sqrt(1-v*v))
 }
 if(!aqua){
  grid(12,20,(u,v)=>[loc(v*2-1,u*2-1),u,v*L],moss)
  grid(32,9,(u,v)=>{
   let t=u*TAU,r=1.04-.16*v*v,d=s+Math.cos(t)*L*r
   return [point(d,side*(width(d)+3.86+Math.sin(t)*1.22*r),.98-v*1.46),v*1.7,u*L*4]
  },glass).renderOrder=3
 }
 const count=aqua?71:Math.floor(96*L)
 for(let i=0;i<count;i++){
   let u=R()*2-1,v=R()*2-1,t=s+u*L,f=at(t)
   let o=aqua?point(t,side*(.81+R()*3.14),-2.16):loc(u,v,-.064)
   let a=R()*TAU,h=aqua?.51+1.28*R():.126+R()*.367
   let c=R(),light=aqua?.32+.59*R():.62+.42*R()
   let tint=[(.045+.31*c*c)*light,(.29+.35*c)*light,.045+R()*.074]
   const angle=z=>f.right.clone().multiplyScalar(Math.cos(z)).addScaledVector(f.dir,Math.sin(z))
   for(let j=0;j<(aqua?6:4);j++){
    let z=a+j*1.65
    blade(o,angle(z+Math.PI*.5),f.up,angle(z).multiplyScalar(aqua?.21+R()*.58:.62+R()*.69),h*(.53+.67*R()),(.017+R()*.047)*(aqua?1:.73),tint)
   }
   if(R()<(aqua?.35:.11)){
    let head=o.clone().addScaledVector(f.up,h*.95)
    blade(o,f.right,f.up,V(),h*1.57,.012,tint)
    for(let j=0;j<5;j++){
     let z=a+j*TAU/5
     blade(head,angle(z+1.57),f.up,angle(z),aqua?.135:.087,.042,[1.82,1.64,1.39],true)
    }
    blade(head,f.right,f.up,f.dir,.06,.04,[1,.66,.08])
   }
 }
 add(geo(p,uv,ids,col),leaves)
}
export function gardens(){
 for(let s of [122,179,218,301,328,535,554,565,617,633,647,673,692,709,730,751,769,825,849,876,899,972,1113,1284,1337,1400,1443,1474]){
  patch(s,R()>.5?1:-1,3.1+R()*3.7)
  if(R()>.52)patch(s+2,R()>.5?1:-1,2.8+R()*2.2)
 }
 for(let s of [258,271,284,297,930,944,957,970,1476,1488,1500])
   for(let side of [-1,1])patch(s,side,6.8,true)
}




