import {diverted,at,width,mix,smooth,clamp} from './world.js'
// The rendering and the contact solver share one cross section per side.
// The line of the flume is measured along its length in metres.
export const gaps=[[65,93],[577,605],[785,814],[1347,1377]]
export const cuts=[[32,62,-1],[186,210,-1],[355,388,1],[511,537,-1],[673,727,1],[842,865,-1],[1007,1040,1],[1214,1246,-1],[1311,1337,1]]
export const launches=[[154,-1],[416,1],[635,1],[883,-1],[1094,1],[1414,-1]]
export const spawns=[6,95,171,248,326,429,492,539,610,682,744,822,906,984,1064,1140,1228,1294,1383]
export const insideGap=s=>!(diverted&&s>720&&s<930)&&gaps.some(([a,b])=>s>=a&&s<b)
function band(s,a,b,r){return smooth(a-r,a,s)*smooth(b+r,b,s)}
export function section(s,side){
 let f=at(s)
 let outer=clamp(-f.bend*side*39),inner=clamp(f.bend*side*39)
 let wave=Math.sin(.085*s+side)*.42+Math.sin(.047*s)*.39
 let rise=1.31+.48*wave+2.26*outer-.74*inner
 let run=1.67+.52*wave+.95*outer
 let cut=0,launch=0
 for(let [a,b,k] of cuts)if(k===side)cut+=band(s,a,b,10)
 for(let [a,k] of launches)if(k===side)launch+=band(s,a-27,a-6,9)
 let ramp=0
 for(let [a,b] of gaps)ramp=Math.max(ramp,band(s,a-4,b,10))
 rise=mix(rise,.17,cut)
 run=mix(run,.82,cut)
 rise=mix(rise,1.64,launch)
 run=mix(run,1.62,launch)
 rise=mix(rise,.42,ramp)
 if(diverted&&s>=735&&s<=889){
   rise=1.44+2.35*outer+.52*Math.sin(s*.095)*side
   run=2.07+.94*outer;cut=0;launch=0;ramp=0
 }
 let base=width(s)
 return {rise,run,base,edge:base+run,cut,launch,ramp}
}
export function surface(s,x){
 const side=x<0?-1:1,q=section(s,side)
 const u=clamp((Math.abs(x)-q.base)/q.run)
 return {...q,u,y:q.rise*u*u,gradient:2*side*u*q.rise/q.run,side}
}


