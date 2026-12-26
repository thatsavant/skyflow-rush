import * as T from 'three'
import {V,Y,mix,R,TAU,mat,grid,scene,add,at,point,geo,width} from './world.js'
import {chrome,glass} from './flume.js'
const dam=mat(`
 void main(){
  vec3 v=wp-cameraPosition; float d=length(v);v/=d;
  vec3 n=normalize(wn);vec3 r=reflect(v,n);
  vec2 p=st;
  float a=wave(p*vec2(.112,.021)+vec2(.0,time*.052)).a;
  float b=wave(p*vec2(.44,.025)+vec2(.0,time*.24)).a;
  float c=wave(p*vec2(1.2,.062)+vec2(.0,time*.51)).a;
  vec3 color=rainbow(p.x*.046+p.y*.004+a*.055);
  vec3 col=mix(vec3(.09,.49,.89),vec3(.38,.69,.99),a);
  col=mix(col,lightSky(r),.29);
  col=mix(col,color, .47*exp(-abs(p.y)*.025));
  col+=.128*b+.056*c;
  col+=vec3(.06,.04,.037)*exp(-abs(p.y)*.12);
  col+=.14*exp(-abs(fract(p.x*.5)-.5)*38.)+.1*exp(-abs(fract(p.y*.43)-.5)*25.);
  col+=.14*pow(c,3.)+.08*pow(b,2.)+.14*exp(-abs(p.y)*1.2);
  col=mix(col,vec3(.14,.49,.87),smoothstep(15.,132.,-p.y)*.69);
  gl_FragColor=vec4(mist(col,d),1.-smoothstep(74.,177.,-p.y));
 }`,{transparent:true,forceSinglePass:true})
const cascade=mat(`
 void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 n=normalize(wn);vec2 p=st;
 float t=time*1.13;
 float a=wave(vec2(p.x*.53,p.y*.30-t*2.)).a;
 float b=wave(vec2(p.x*1.77+.11*a,p.y*.38-t*2.64)).a;
 float c=wave(vec2(p.x*3.87,p.y*.56-t*3.8)).a;
 float comb=wave(vec2(p.x*.89,p.y*.025-t*.15)).a;
 float l=abs(dot(v,n));
 vec3 col=mix(vec3(.22,.51,.87),vec3(.81,.91,1.),1.-l*.89);
 col+=.47*(a*.47+b*.5+c*.47+comb*.79-1.06);
 col+=.15*pow(c,3.)+.24*smoothstep(0.,15.,p.y);
 col+=.04*environment(reflect(v,n));
 float alpha=smoothstep(0.,.45,p.y+.01)*(.62+comb*.38)*(.68+.32*smoothstep(.0,.24,l));
 gl_FragColor=vec4(mist(col,d),alpha*(1.-smoothstep(71.,120.,-wp.y+cameraPosition.y)));
 }`,{transparent:true,depthWrite:false,forceSinglePass:true})
const throat=mat(`void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec3 col=vec3(.013,.073,.17)+vec3(.03,.13,.2)*st.x+.033*exp(-abs(st.x-.95)*13.);
 col+=.31*smoothstep(.925,1.,st.x)*lightSky(reflect(v,normalize(wn)));
 gl_FragColor=vec4(mist(col,d),1.);
}`)
const sea=mat(`void main(){
 vec3 v=wp-cameraPosition;float d=length(v);v/=d;
 vec4 a=wave(st*vec2(.034,.045)-time*.053);
 vec4 b=wave(st*vec2(.088,.131)+time*.073+a.rg*.027);
 vec3 n=normalize(vec3(.14*(a.r+b.r-1.),1.,.21*(a.g+b.g-1.)));
 vec3 r=reflect(v,n);
 vec3 c=mix(vec3(.025,.53,.86)+.16*a.b,lightSky(r),.18+.6*pow(1.-abs(dot(v,n)),3.));
 c+=glint(r)+.14*b.a;
 gl_FragColor=vec4(mist(c,d),1.);
}`)
function falls(P,from,to,depth,gap,radius,streams=true){
 grid(95,10,(u,v)=>{let x=mix(from,to,u),y=-depth*v;return [P(x,y,0),x,y]},dam)
 grid(95,16,(u,v)=>{let x=mix(from,to,u),z=-v*45;return [P(x,0,z),x,z]},sea)
 let g=grid(18,180,(u,v)=>{let a=TAU*u,x=mix(from,to,v);return [P(x,.27*Math.cos(a),.29*Math.sin(a)),a*.35,x*.56]},glass);g.renderOrder=3
 if(!streams)return
 for(let x=from+gap*.5;x<to;x+=gap){
  let h=-radius*2.8
  grid(48,8,(u,v)=>[P(x+Math.sin(u*TAU)*v*radius,h+Math.cos(u*TAU)*v*radius,.08+.32*Math.pow(v,12)),v,u],throat)
  grid(12,44,(u,v)=>{
   let a=TAU*v,r=radius+.07*Math.cos(TAU*u)
   return [P(x+Math.cos(a)*r,h+Math.sin(a)*r,.33+.07*Math.sin(TAU*u)),u,v]
  },chrome)
  let fall=grid(38,104,(u,v)=>{
    let a=u*TAU,l=v*10,sz=radius*(.84-.3*Math.min(l,1)+.043*l)
    let z=.42+(1.-Math.exp(-l*.86))*3.95
    let y=h-radius*.23-l*l*1.46
    let rr=sz*(1.+Math.sin(a*7+l*.4)*.043+.037*Math.sin(a*13+l*2.4)+.045*R())
    return [P(x+rr*Math.cos(a),y+Math.sin(a)*rr*.68*Math.exp(-l*.7),z+Math.sin(a)*rr*(.45-.42*Math.exp(-l))),u*5,l*3]
  },cascade)
  fall.renderOrder=2
 }
}
export function dams(){
 falls((x,y,z)=>V(11.7-z,9+y,-x),-16,139,235,10.3,2.13)
 // Long, curved infinity edge that runs alongside the high shelf.
 const P=(s,h,z)=>point(s,-width(s)-.56+z,1.04+h)
 for(let s=935;s<1115;s+=30)falls(P,s,s+30,184,8,1.24,false)
 for(let s=957;s<1100;s+=18){
  const f=at(s)
  let Q=(a,b,c)=>f.pos.clone().addScaledVector(f.right,-width(s)-.66+c).addScaledVector(f.up,b-6).addScaledVector(f.dir,a)
  let fall=grid(14,45,(u,v)=>{
    let l=v*11,a=TAU*u;return [Q(Math.cos(a),-l*l,.22+1.1*(1-Math.exp(-l))+.53*Math.sin(a)),u*5,l*3]
  },cascade)
  fall.renderOrder=2
 }
}




