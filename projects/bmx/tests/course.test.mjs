import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Race,STEP,LAPS } from '../src/race.ts'
import { fitAxles,half,LAP,level,nearest,point,WHEELBASE,wrap,LIP } from '../src/track.ts'

test('the course closes and world coordinates invert on all legal lines',()=>{
  for(let i=0;i<=1260;i++){
    const s=i/1260*LAP
    for(const frac of [-.92,-.5,0,.5,.92]){
      const d=half(s)*frac,world=point(s,d),p=nearest(world.x,world.z)
      assert.ok(Math.abs(p.d-d)<1e-7)
      assert.ok(Math.abs(p.s-s)<1e-7 || Math.abs(Math.abs(p.s-s)-LAP)<1e-7)
      assert.ok(Math.abs(level(s,d)-level(s+LAP,d))<1e-8)
    }
  }
  for(const d of [-4,0,4]){
    const e=.001
    assert.ok(Math.abs((level(e,d)-level(0,d))-(level(0,d)-level(-e,d)))<1e-5)
  }
})
test('1 to 100 riders fit within the grid without overlap',()=>{
  for(const n of [1,7,10,30,60,99,100]){
    const {riders}=new Race(n)
    for(const [i,a] of riders.entries()){
      assert.ok(a.s<0&&a.s> -27)
      assert.ok(Math.abs(a.d)+.35<half(a.s))
      for(const b of riders.slice(i+1))assert.ok(Math.abs(b.d-a.d)>.78||Math.abs(a.s-b.s)>1.61)
    }
  }
})
const digest=a=>[a.tick,a.stats,...a.riders.map(r=>[r.id,r.s,r.d,r.v,r.lap,r.rank,r.air,r.fall])]
test('changing playback rate, grouping steps and pausing preserve equal-tick state',()=>{
  const a=new Race(10,912)
  a.run(28);const expected=digest(a)
  for(const speed of [.25,.5,1,2,4]){
    const b=new Race(10,912)
    let elapsed=0,accumulator=0
    for(let j=0;elapsed<28*60;j++){
      // Deliberately fluctuate the frame period. Two pauses leave ticks untouched.
      if(j===7||j===18){
        const before=structuredClone(digest(b))
        for(let f=0;f<50;f++)b.order.map(r=>point(r.s,r.d))
        assert.deepEqual(before,digest(b))
      }
      accumulator+=(j%2?.022:.011)*speed
      while(accumulator>=STEP&&elapsed<28*60){accumulator-=STEP;b.step();elapsed++}
    }
    assert.deepEqual(digest(b),expected)
  }
  const different=new Race(10,431);different.run(28)
  assert.notDeepEqual(digest(different),expected)
})
test('solo rider completes at least ten laps across automatic heats',()=>{
  const race=new Race(1)
  const completed=[]
  race.onEvent=e=>{if(e.kind==='finish')completed.push([race.heat,race.riders[0].s])}
  for(let n=0;n<60*600&&completed.length<4;n++)race.step()
  assert.equal(completed.length,4)
  for(let i=0;i<4;i++){
    assert.equal(completed[i][0],i+1)
    assert.ok(Math.abs(completed[i][1]-LAP*LAPS)<.28)
  }
  assert.equal(race.stats.timeouts,0)
  assert.equal(race.stats.restarts,3)
})
test('at speed the outer lip separates both wheels and gravity brings them back down',()=>{
  const jumps=[]
  for(const v of [8,10,12]){
    const a=new Race(1),r=a.riders[0]
    a.tick=60;a.time=1;r.s=LIP-1.2;r.d=2;r.v=v;r.target=2;r.goal=v;r.nextThink=999
    Object.assign(r,fitAxles(r.s,r.d,0,0));r.vy=v*Math.sin(r.pitch)
    let takeoff,peak=0
    for(let j=0;j<112;j++){
      a.step()
      if(r.air){takeoff??=r.s;peak=Math.max(peak,r.maxAir)}
      else if(takeoff){jumps.push({v,peak,distance:r.s-takeoff});break}
    }
  }
  assert.equal(jumps.length,3)
  assert.ok(jumps[1].peak>1)
  assert.ok(jumps[0].distance<jumps[1].distance&&jumps[1].distance<jumps[2].distance)
})
test('axles stay on the surface while steering across berms, ramps and rollers',()=>{
  let max=0
  for(let i=0;i<=3100;i++)for(const d of [-3.8,-1.5,0,2.25,4]){
    const s=i/3100*LAP,{x,z,angle}=point(s,d),steer=.22*Math.sin(s)
    const {y,pitch}=fitAxles(s,d,steer,0)
    for(const sign of [-1,1]){
      const l=sign*WHEELBASE/2,c=l*Math.cos(pitch)
      const p=nearest(x+Math.cos(angle+steer)*c,z+Math.sin(angle+steer)*c)
      max=Math.max(max,Math.abs(y+l*Math.sin(pitch)-level(p.s,p.d)))
    }
  }
  assert.ok(max<.02,'Worst wheel support error '+max+' m')
})
test('incidents emerge, riders recover, changes of order persist and results restart',()=>{
  const race=new Race(60,431),winners=new Set(),fallen=new Set(),passed=new Set()
  race.onEvent=e=>{
    if(e.kind==='pass')passed.add(e.id)
    if(e.kind==='fall')fallen.add(e.id)
    if(e.kind==='resume')assert.ok(fallen.delete(e.id))
    if(e.kind==='finish'){assert.ok(!winners.has(e.id));winners.add(e.id)}
  }
  for(let i=0;i<60*160&&race.heat===1;i++)race.step()
  assert.equal(winners.size,60)
  assert.ok(race.stats.remounts>0&&race.stats.contacts>0&&passed.size>5)
  assert.equal(race.stats.timeouts,0)
  assert.equal(fallen.size,0)
  assert.equal(race.heat,2)
})
test('a rider more than 45 seconds behind the winner can finish before results',()=>{
  const race=new Race(100,431)
  for(let i=0;i<60*235&&!race.results;i++)race.step()
  assert.equal(race.stats.finishes,100)
  assert.ok(race.order.at(-1).finished-race.order[0].finished>45)
  assert.ok(race.results>=race.order.at(-1).finished)
  assert.equal(race.stats.timeouts,0)
})
test('absolute safety timer can recover a heat with a stalled rider',()=>{
  const race=new Race(1,431)
  race.riders[0].delay=242
  race.run(239)
  assert.equal(race.stats.timeouts,1)
  assert.equal(race.heat,2)
  assert.ok(race.riders[0].delay<1)
})
