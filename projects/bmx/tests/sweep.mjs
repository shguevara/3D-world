import { Race } from '../src/race.ts'
import { level,wrap,point,half,nearest,LAP,fitAxles } from '../src/track.ts'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const results=[]
const fix=x=>Math.round(x*1000)/1000
function error(r,fit){
  const {x,z,angle}=point(r.s,r.d)
  let a=0
  for(const sign of [-1,1]){
    const l=.51*sign,h=l*Math.cos(fit.pitch)
    const coord=nearest(x+h*Math.cos(angle+r.steer),z+h*Math.sin(angle+r.steer))
    a=Math.max(a,Math.abs(fit.y+l*Math.sin(fit.pitch)-level(coord.s,coord.d)))
  }
  return a
}
for(const n of [1,10,30,60,100])for(const seed of [431,912,4107]){
  const race=new Race(n,seed),finish=[],immobile=new Float64Array(n),start=performance.now()
  const record=n===60&&seed===431
  const support=record?[0,1].map(()=>({measurements:0,maxMm:0,over20mm:0,runsOfThree:0})):null
  const streak=[new Uint16Array(n),new Uint16Array(n)]
  let longest=0,peakJump=0,maxSpeed=0,ticks=0,blocked=0
  race.onEvent=e=>{if(e.kind==='finish')finish.push({id:e.id+1,time:fix(e.time)})}
  for(;ticks<60*238&&race.heat===1;ticks++){
    race.step()
    if(race.heat!==1)break
    for(const r of race.riders){
      if(!Number.isFinite(r.s+r.d+r.y+r.pitch+r.air+r.v)||Math.abs(r.d)>half(r.s)+.001)throw Error('Invalid pose at '+race.tick)
      if(race.time>1&&!r.finished&&r.v<.25)immobile[r.id]+=1/60
      else immobile[r.id]=0
      if(immobile[r.id]>longest)longest=immobile[r.id]
      if(immobile[r.id]===15)blocked++
      maxSpeed=Math.max(maxSpeed,r.v);peakJump=Math.max(peakJump,r.maxAir)
      if(!support)continue
      if(r.fall||r.air){streak[0][r.id]=streak[1][r.id]=0;continue}
      for(const k of [0,1]){
        const e=error(r,k?fitAxles(r.s,r.d,r.steer,r.pitch):r)
        const m=support[k];m.measurements++;m.maxMm=Math.max(m.maxMm,e*1000)
        if(e>.02){m.over20mm++;if(++streak[k][r.id]===3)m.runsOfThree++}
        else streak[k][r.id]=0
      }
    }
  }
  const time=performance.now()-start
  if(support)for(const m of support)m.maxMm=fix(m.maxMm)
  assert.equal(new Set(finish.map(f=>f.id)).size,finish.length)
  const result={n,seed,ticks,wallMs:fix(time),winner:finish[0],last:finish.at(-1),longestStopSeconds:fix(longest),peakJumpM:fix(peakJump),topMps:fix(maxSpeed),...race.stats}
  if(support)result.axleFit={nominal:support[0],corrected:support[1]}
  results.push(result)
  console.log(n,seed,finish.length,'winner',result.winner?.id,'last time',result.last?.time,'stopped',fix(longest),'timeouts',race.stats.timeouts)
}
mkdirSync('evidence',{recursive:true})
writeFileSync('evidence/simulation.json',JSON.stringify({lapMetres:LAP,results},null,2))
assert.ok(results.every(r=>r.timeouts===0&&r.finishes===r.n&&r.restarts===1&&r.longestStopSeconds<15))
