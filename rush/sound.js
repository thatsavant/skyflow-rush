let ctx,out,low,wind,hiss,surge
export let muted=false
export function unlock(){
 if(ctx){ctx.resume();return}
 if(!window.AudioContext)return
 ctx=new AudioContext()
 out=ctx.createGain();out.gain.value=muted?0:.48;out.connect(ctx.destination)
 low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=13000;low.connect(out)
 const buf=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate)
 for(let c=0;c<2;c++){let data=buf.getChannelData(c);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1}
 function layer(type,hz,q,rate){
  const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  n.buffer=buf;n.loop=true;n.playbackRate.value=rate
  filter.type=type;filter.frequency.value=hz;filter.Q.value=q
  g.gain.value=0;n.connect(filter);filter.connect(g);g.connect(low);n.start()
  return g.gain
 }
 wind=layer('lowpass',380,.65,.83);hiss=layer('bandpass',2750,.72,1.1);surge=layer('bandpass',750,.47,.69)
}
export function mute(b){muted=b;if(out)out.gain.setTargetAtTime(b?0:.48,ctx.currentTime,.03)}
export function update(playing,v,t,wet,flash,air=0,bank=0){
 if(!ctx)return
 const now=ctx.currentTime,a=playing?1:0
 wind.setTargetAtTime(a*(.21+v*.014+(air?.22:0)),now,.16)
 surge.setTargetAtTime(a*(air?.18:1)*(.044+.058*flash+v*.0012+.02*Math.sin(t*2.4)),now,.105)
 hiss.setTargetAtTime(a*(air?.16:1)*(.018+.047*Math.abs(bank)+v*.00067+.045*flash+.008*Math.sin(t*4.4)),now,.09)
 low.frequency.setTargetAtTime(540+14500*(1-wet)**3,now,.052)
}
export function effect(kind){
 if(!ctx)return
 const now=ctx.currentTime
 if(['drain','land','save','perfect','fall'].includes(kind)){
   surge.cancelScheduledValues(now);surge.setValueAtTime(.49,now)
   const bass=ctx.createOscillator(),gain=ctx.createGain()
   bass.connect(gain);gain.connect(low)
   bass.frequency.setValueAtTime(kind==='fall'?280:135,now)
   bass.frequency.exponentialRampToValueAtTime(25,now+.38)
   gain.gain.setValueAtTime(.44,now);gain.gain.exponentialRampToValueAtTime(.001,now+.46)
   bass.start();bass.stop(now+.46)
   if(kind!=='save'&&kind!=='perfect')return
 }
 if(['hop','lip','gap'].includes(kind)){wind.setValueAtTime(1.4,now);return}
 let osc=ctx.createOscillator(),g=ctx.createGain()
 osc.type='sine'
 osc.frequency.setValueAtTime(kind==='ring'?760:440,now)
 osc.frequency.exponentialRampToValueAtTime(kind==='ring'?1390:1140,now+.093)
 g.gain.setValueAtTime(.0001,now)
 g.gain.exponentialRampToValueAtTime(.136,now+.017);g.gain.exponentialRampToValueAtTime(.0001,now+.49)
 osc.connect(g);g.connect(low);osc.start();osc.stop(now+.51)
}

