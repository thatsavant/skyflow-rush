const {PNG}=require("pngjs"),fs=require("fs")
let seed=1289
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const N=512,mask=N-1, tau=Math.PI*2
const field=()=>new Float32Array(N*N),index=(x,y)=>((y&mask)*N+(x&mask))
function waves(spec){
 const f=field()
 for(let [low,high,power,n] of spec)for(let k=0;k<n;k++){
  const a=rand()*tau,r=low+(high-low)*rand(),dx=Math.round(r*Math.cos(a)),dy=Math.round(r*Math.sin(a)),offset=rand()*tau
  const lookup=new Float32Array(N)
  for(let i=0;i<N;i++)lookup[i]=Math.cos(tau*i/N+offset)*power/Math.sqrt(n)
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++)f[i++]+=lookup[(x*dx+y*dy)&mask]
 }
 return f
}
const noise=waves([[1,5,1,22],[5,16,.66,90],[16,42,.37,140],[42,128,.19,160],[128,236,.075,240]])
const swell=waves([[2,5,.8,16],[5,14,.4,70],[14,32,.15,130],[32,71,.05,240],[71,140,.014,210]])
const pool=waves([[3,6,1,18],[6,10,.42,21],[10,15,.13,20],[15,21,.035,18]])
const c=field(),img=new PNG({width:N,height:N})
function clip(x){return Math.min(255,Math.max(0,Math.round(x)))}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 let i=index(x,y),ax=i*4
 img.data[ax]=clip(128+300*(swell[index(x+1,y)]-swell[index(x-1,y)]))
 img.data[ax+1]=clip(128+300*(swell[index(x,y+1)]-swell[index(x,y-1)]))
 img.data[ax+3]=clip(128+48*noise[i])
 let dx=(pool[index(x+1,y)]-pool[index(x-1,y)])*105,dy=(pool[index(x,y+1)]-pool[index(x,y-1)])*105
 let dx2=(pool[index(x+2,y)]-pool[i])*105,dy2=(pool[index(x+1,y+1)]-pool[index(x+1,y-1)])*105
 let dx3=(pool[index(x+1,y+1)]-pool[index(x-1,y+1)])*105,dy3=(pool[index(x,y+2)]-pool[i])*105
 for(let u=0;u<1;u+=.125)for(let v=0;v<1;v+=.125){
  let X=x+u+dx+(dx2-dx)*u+(dx3-dx)*v,Y=y+v+dy+(dy2-dy)*u+(dy3-dy)*v
  let X0=Math.floor(X),Y0=Math.floor(Y),fx=X-X0,fy=Y-Y0
  c[index(X0,Y0)]+=(1-fx)*(1-fy);c[index(X0+1,Y0)]+=fx*(1-fy);c[index(X0,Y0+1)]+=(1-fx)*fy;c[index(X0+1,Y0+1)]+=fx*fy
 }
}
for(let i=0;i<c.length;i++)img.data[i*4+2]=clip(255*(1-Math.exp(-Math.pow(c[i]/198,1.5))))
fs.writeFileSync('src/waves.png',PNG.sync.write(img))

