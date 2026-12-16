// End-to-end heat checks with optional detailed readings for the first paired jumps.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Race, STEP } from '../src/race.ts'
import { EAST, SPLIT_END, SPLIT_START, half, level, setCantera, wrap } from '../src/track.ts'

setCantera(true)
const results=[], highlights=[]
const fmt=n=>+n.toFixed(4)
for(const n of [1,10,30,60,100])for(const seed of [431,912,4107]){
  const race=new Race(n,seed),finished=new Set(),stopped=new Uint16Array(n)
  let maxStop=0,high=0,low=0,straight=0,shortestRecovery=Infinity,peak=0
  const first=n===10&&seed===431
  const lines=Array.from({length:n},(_,i)=>({plate:i+1}))
  const idleBeforeTouchdown=new Uint16Array(n)
  race.onEvent=e=>{
    if(e.kind==='finish'){
      assert.ok(!finished.has(e.id))
      finished.add(e.id)
    }
  }
  let tick=0
  for(;tick<238*60&&race.heat===1;tick++){
    race.step()
    for(const r of race.riders){
      const s=wrap(r.s),prev=wrap(r.prev.s)
      assert.ok(Number.isFinite(s+r.d+r.y+r.v+r.vy+r.pitch+r.trickAmount))
      assert.ok(Math.abs(r.d)<=half(s)+.001)
      // Finishers keep rolling while the rest of the field is racing.
      if(r.finished)continue
      if(race.time>1&&r.v<.25)maxStop=Math.max(maxStop,++stopped[r.id])
      else stopped[r.id]=0
      if(s>=SPLIT_START&&s<=SPLIT_END){
        assert.ok(r.d*r.prev.d>0 && Math.abs(r.d)>=1.5,'crossed the split')
        if(prev<SPLIT_START){if(r.d<0)high++;else low++}
      }
      const h=lines[r.id], record=first&&r.lap===1
      if(record&&prev<SPLIT_START&&s>=SPLIT_START){
        h.line=r.d<0?'high':'low'
        h.entryMps=fmt(r.v);h.entryRank=r.rank
      }
      if(r.flightTime){
        assert.ok(r.air>0&&r.d<=-1.5)
        if(r.air===STEP){
          if(!r.trick)straight++
          if(record){
            h.trick=r.trick||'straight';h.start=fmt(race.time+2.5)
            h.speedMps=fmt(r.launchSpeed);h.expectedSeconds=fmt(r.flightTime)
            h.aboveLipM=0;h.clearanceM=0
          }
        }
        peak=Math.max(peak,r.y-8)
        if(record){
          h.aboveLipM=fmt(Math.max(h.aboveLipM,r.y-8))
          h.clearanceM=fmt(Math.max(h.clearanceM,r.y-level(s,r.d)))
          h.seconds=fmt(r.air)
        }
      }
      if(r.trick){
        if(r.trickAmount>0)idleBeforeTouchdown[r.id]=1
        else if(idleBeforeTouchdown[r.id])idleBeforeTouchdown[r.id]++
      }else if(idleBeforeTouchdown[r.id]){
        shortestRecovery=Math.min(shortestRecovery,idleBeforeTouchdown[r.id]-1)
        idleBeforeTouchdown[r.id]=0
        assert.equal(r.prev.trickAmount,0,'gesture unfinished at contact')
      }
      if(record&&prev<EAST&&s>=EAST){
        h.curveRank=r.rank;h.exitMps=fmt(r.v)
        highlights.push({...h})
      }
    }
  }
  assert.equal(finished.size,n)
  assert.equal(race.stats.finishes,n)
  assert.equal(race.stats.timeouts,0)
  assert.equal(race.stats.falls,race.stats.remounts)
  assert.equal(race.stats.restarts,1)
  assert.ok(maxStop<15*60)
  assert.equal(high+low,3*n)
  results.push({n,seed,high,low,straight,...race.tricks,peakAboveLipM:fmt(peak),
    minStraightenedTicks:Number.isFinite(shortestRecovery)?shortestRecovery:null,
    longestStopSeconds:fmt(maxStop*STEP),...race.stats})
}
assert.equal(highlights.length,10)
mkdirSync('evidence',{recursive:true})
writeFileSync('evidence/cantera-simulation.json',JSON.stringify({highlights,results},null,2)+'\n')
for(const k of ['high','low','straight','tabletops','oneFooters','finishes','falls','remounts','timeouts']){
  console.log(k,results.reduce((s,r)=>s+r[k],0))
}
console.log('Minimum recovery (ticks)', Math.min(...results.map(r=>r.minStraightenedTicks??Infinity)))
