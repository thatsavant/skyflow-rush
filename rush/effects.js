import {section,insideGap} from './course.js'
import * as T from 'three'
import {V,U,scene,cam,R,geo,at,point,width,mat,TAU,clamp} from './world.js'
function points(p,uv,material,order){
 const g=geo(p,uv),obj=new T.Points(g,material)
 obj.renderOrder=order;scene.add(obj);return obj
}
const glints=mat(`
 varying float glow;
 void main(){
  vec2 p=(gl_PointCoord-.5)*2.;
  float r=length(p),g=exp(-r*5.)*.44+exp(-r*19.)*2.;
  p=mat2(.94,.342,-.342,.94)*p;
  g+=exp(-min(abs(p.x),abs(p.y))*77.)*pow(max(0.,1.-r),2.)*.93;
  gl_FragColor=vec4(1.,.94,.83,glow*g);
 }`,{transparent:true,blending:T.AdditiveBlending,depthWrite:false},`
 varying float glow;
 void main(){
 vec4 p=viewMatrix*vec4(position,1.);
 float b=pow(max(0.,sin(time*uv.y+uv.x)),10.);
 glow=b*(1.-smoothstep(16.,78.,-p.z));
 gl_PointSize=clamp(pixels*b*1.5/max(.1,-p.z),1.,pixels*.15);
 gl_Position=projectionMatrix*p;
 }`)
const spindrift=mat(`
 varying float brightness;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float r=length(p);
  float v=1.-smoothstep(.12,.5,r);
  gl_FragColor=vec4(.91,.966,1.,brightness*v);
 }`,{transparent:true,depthWrite:false},`
 varying float brightness;
 void main(){
 float life=fract(time*.284+uv.x);
 vec3 loc=position;
 loc.x-=4.*(1.-exp(-life*6.3))+(uv.y-.5)*life*3.;
 loc.y-=95.*life*life;
 loc.z+=sin(uv.x*986.)*life*2.2;
 vec4 p=viewMatrix*vec4(loc,1.);
 brightness=(1.-life)*.86;
 gl_PointSize=clamp(pixels*(.006+.052*uv.y)/max(.1,-p.z),1.,pixels*.023);
 gl_Position=projectionMatrix*p;
 }`)
export function sparkles(){
 let p=[],uv=[]
 for(let i=0;i<4600;i++){
  let s=R()*1510
  if(insideGap(s))continue
  let side=R()<.5?1:-1,q=section(s,side)
  p.push(...point(s,(q.edge+.1)*side,q.rise+.12).toArray());uv.push(R()*TAU,1.9+R()*2.3)
 }
 points(p,uv,glints,7)
 p=[];uv=[]
 for(let i=0;i<14;i++)for(let j=0;j<1480;j++){
  let a=R()*TAU,r=1.1+R()*.78
  p.push(11.26,2.41+Math.cos(a)*r*.67,16-10.3*(i+.5)+Math.sin(a)*r)
  uv.push(R(),R())
 }
 points(p,uv,spindrift,4).frustumCulled=false
 p=[];uv=[]
 for(let i=0;i<850;i++){p.push(R(),R(),R());uv.push(R(),R())}
 const foam=points(p,uv,mat(`varying float brightness;
 void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.86,.965,1.,brightness*(.53*(1.-smoothstep(.21,.5,d))+.47*exp(-abs(d-.37)*30.)));
 }`,{transparent:true,depthWrite:false,depthTest:false},`varying float brightness;
 void main(){
 float life=fract(uv.x+time*(1.32+uv.y*.74));
 float force=clamp(speed*.024+flash,0.,1.);
 float side=position.y<.5?1.:-1.;
 vec3 p=vec3(side*(.5+position.x*1.02-life*.16),-.87+sin(life*3.14)*(.18+force*position.z*.84),-3.2+life*3.07);
 p.y+=wet*(.38+position.z*.51);
 gl_Position=projectionMatrix*vec4(p,1.);
 brightness=(1.-flight)*(1.-chase*.7)*force*sin(life*3.14)*(.2+.64*uv.y);
 gl_PointSize=clamp(pixels*(.002+pow(uv.y,6.)*.013)/(-p.z),1.,pixels*.047);
 }`),10)
 foam.frustumCulled=false
}
export const postScene=new T.Scene(),postCam=new T.Camera()
const uniforms={...U,frame:{value:null},sunPos:{value:new T.Vector3()},aspect:{value:1},dive:{value:0}}
const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
fragmentShader:`
 varying vec2 v;
 uniform sampler2D frame,waves;
 uniform float aspect,time,speed,flash,wet,dive;
 uniform vec3 sunPos;
 void main(){
 vec2 p=v-.5,uv=v;
 float r2=dot(p,p);
 vec4 wave=texture2D(waves,p*vec2(.56,.43)+vec2(time*.08,-time*.12));
 float line=.40+.053*sin(uv.x*7.+time*3.1)+.018*(wave.r-.5)+dive;
 float depth=wet*(1.-smoothstep(line-.016,line+.016,v.y));
 float fringe=wet*exp(-abs(v.y-line)*75.);
 uv+=depth*(wave.rg-.5)*.024+vec2(0.,fringe*.016);
 float rush=clamp((speed-28.)*.07,0.,1.);
 vec2 shift=p*r2*rush*.032;
 vec3 col=texture2D(frame,uv).rgb;
 if(rush>.0)col=col*.48+.26*(texture2D(frame,uv-shift).rgb+texture2D(frame,uv-shift*.51).rgb);
 float angle=atan(p.y,p.x);
 float streak=texture2D(waves,vec2(angle*1.52,.1*time-length(p)*.05)).a;
 col+=.27*rush*smoothstep(.313,.59,length(p))*smoothstep(.57,.94,streak);
 vec3 sea=col*vec3(.31,.89,.91)+vec3(.0,.066,.07);
 float beams=texture2D(waves,vec2((v.x-.5)/max(.45,1.-v.y)*.09+.01*time,.54)).a;
 sea+=.085*beams*vec3(.25,.97,1.);
 col=mix(col,sea,depth);
 col+=vec3(.31,.42,.42)*fringe;
 vec2 lens=p*vec2(aspect,1.),s=(sunPos.xy-.5)*vec2(aspect,1.);
 float h=distance(lens,s);
 float visible=sunPos.z*(1.-smoothstep(.55,1.18,length(s)));
 float ghost=exp(-distance(lens,-s*.57)*24.)+.26*exp(-abs(distance(lens,-s*.87)-.057)*200.);
 col+=visible*(vec3(.12,.18,.34)*ghost+vec3(.13,.09,.065)*exp(-h*4.)+.042*exp(-abs(lens.y-s.y)*110.));
 col+=vec3(.18,.108,.05)*flash*(.17+r2*2.46);
 col=clamp((col-.45)*1.055+.45,0.,1.);
 col*=1.-.195*r2;
 gl_FragColor=vec4(col,1.);
 }`}))
screen.frustumCulled=false;postScene.add(screen)
let buffer=new T.WebGLRenderTarget(1,1,{samples:2})
export function render(renderer,dive=0){
 let w=renderer.domElement.width,h=renderer.domElement.height
 buffer.samples=w*h>4500000?0:2
 buffer.setSize(w,h)
 uniforms.aspect.value=w/h;uniforms.dive.value=dive
 U.pixels.value=h
 cam.updateMatrixWorld()
 let p=uniforms.sunPos.value.copy(cam.position).addScaledVector(U.sun.value,500).project(cam)
 p.set(p.x*.5+.5,p.y*.5+.5,p.z>1?0:1)
 renderer.setRenderTarget(buffer);renderer.render(scene,cam)
 uniforms.frame.value=buffer.texture
 renderer.setRenderTarget(null);renderer.render(postScene,postCam)
}


