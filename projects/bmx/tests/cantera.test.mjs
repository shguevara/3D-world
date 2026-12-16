import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Race, STEP } from '../src/race.ts'
import { Director, views } from '../src/camera.ts'
import { Bikes, kitStyle } from '../src/bikes.ts'
import {
  EAST, FRONT, CORNISA, LIP, LAP, SPLIT_START, SPLIT_END, WHEELBASE,
  fitAxles, ground, level, lip, nearest, point, setCantera, wrap
} from '../src/track.ts'

afterEach(()=>setCantera(false))

test('Cantera has two continuous decks, matching grades at the split, and supported axles',()=>{
  assert.equal(lip(),LIP)
  const arroyo=level(LIP,2.5)
  setCantera(true)
  assert.equal(lip(),CORNISA)
  assert.equal(point(CORNISA).x,69)
  assert.equal(level(FRONT,0),10)
  assert.equal(level(SPLIT_START,-3),4)
  assert.equal(level(CORNISA,-3),8)
  assert.equal(level(SPLIT_END,-3),2)
  assert.ok(level(CORNISA,3)<5)
  assert.equal(ground(72,82),2)
  assert.equal(ground(72,8),3)
  for(const s of [0,SPLIT_START,SPLIT_END]){
    const h=level(s,-3)
    assert.equal(h,level(s,3))
    for(const d of [-3,3])for(const sign of [-1,1])assert.ok(Math.abs(level(s+sign*.01,d)-h)<.0001)
  }
  for(let s=FRONT;s<FRONT+70;s+=.065)for(const d of [-4.8,-1.58,1.58,4.8]){
    const {x,z}=point(s,d),steer=.13*Math.sin(s)
    const {y,pitch}=fitAxles(s,d,steer,0)
    for(const sign of [-1,1]){
      const q=sign*WHEELBASE*.5,h=q*Math.cos(pitch)
      const track=nearest(x+h*Math.cos(steer),z+h*Math.sin(steer))
      assert.ok(Math.abs(y+q*Math.sin(pitch)-level(track.s,track.d))<.02,'wheel support at '+s)
    }
  }
  setCantera(false)
  assert.equal(level(LIP,2.5),arroyo)
})

test('both field sizes produce both tricks, straight jumps and a lower route on lap one',()=>{
  setCantera(true)
  for(const n of [10,60]){
    const race=new Race(n,431),seen=new Set(),started=new Set(),recovered=new Set()
    for(let t=0;t<41*60;t++){
      race.step()
      for(const r of race.riders){
        if(r.lap!==1)continue
        if(r.prev.s<CORNISA&&r.s>=CORNISA&&r.d>0)seen.add('low')
        if(!r.flightTime){
          assert.equal(r.trickAmount,0)
          if(started.has(r.id)&&!recovered.has(r.id)){
            assert.equal(r.prev.trickAmount,0,'the bike should be straight before touchdown')
            assert.equal(r.trick,null)
            recovered.add(r.id)
          }
          continue
        }
        if(!r.trick){if(r.air>.5)seen.add('straight');continue}
        assert.ok(r.air>0&&r.d<=-1.5)
        if(r.air===STEP){
          assert.ok(Math.abs(Math.hypot(r.v,r.vy+9.81*STEP)-r.launchSpeed)<1e-6)
          assert.ok(r.flightTime>=(r.trick==='tabletop'?66:80)*STEP)
          started.add(r.id)
        }
        if(r.trickAmount>.95)seen.add(r.trick)
      }
    }
    assert.deepEqual(seen,new Set(['tabletop','one-footer','straight','low']))
    assert.deepEqual(started,recovered)
  }
})

test('changing approach speed reverses the advantage to the next bend even after swapping riders',()=>{
  setCantera(true)
  for(const speed of [8,14])for(const upper of [0,1]){
    const race=new Race(2,431),exit=[0,0]
    race.tick=360;race.time=6
    for(const r of race.riders){
      const route=r.id===upper?-1:1,d=route*3
      Object.assign(r,{route,s:SPLIT_START,d,target:d,v:speed,goal:speed,lap:1,checkpoint:2,nextThink:0},
        fitAxles(SPLIT_START,d,0,0))
    }
    for(let i=0;i<600&&!exit.every(Boolean);i++){
      race.step()
      for(const r of race.riders)if(!exit[r.id]&&r.s>=EAST)exit[r.id]=race.tick
    }
    assert.ok(exit.every(Boolean))
    assert.equal(race.stats.falls,0)
    if(speed===8){
      assert.ok(exit[upper]>exit[1-upper])
      assert.equal(race.tricks.tabletops+race.tricks.oneFooters,0,'a short arc should rule out both tricks')
    }else assert.ok(exit[upper]<exit[1-upper])
  }
})

test('autonomous races finish across seeds, with a continuous line on either side of the divider',()=>{
  setCantera(true)
  for(const [n,seed] of [[1,431],[10,912],[30,4107],[60,431],[100,912]]){
    const race=new Race(n,seed),finish=new Set()
    const stalled=new Uint16Array(n)
    race.onEvent=e=>{if(e.kind==='finish')finish.add(e.id)}
    for(let i=0;i<238*60&&race.heat===1;i++){
      race.step()
      for(const r of race.riders){
        assert.ok(Number.isFinite(r.s+r.d+r.v+r.y+r.pitch+r.trickAmount))
        const s=wrap(r.s)
        if(s>=SPLIT_START&&s<=SPLIT_END){
          assert.ok(Math.abs(r.d)>=1.5)
          assert.ok(r.prev.d*r.d>0)
          assert.ok(Math.abs(r.prev.y-r.y)<.32)
        }
        if(race.time>1&&!r.finished&&r.v<.25)stalled[r.id]++
        else stalled[r.id]=0
        assert.ok(stalled[r.id]<15*60)
      }
    }
    assert.equal(finish.size,n)
    assert.equal(race.stats.finishes,n)
    assert.equal(race.stats.falls,race.stats.remounts)
    assert.equal(race.stats.timeouts,0)
    assert.equal(race.stats.restarts,1)
  }
})

test('same seed and tick reproduce every stunt and its recovery, regardless of time grouping',()=>{
  setCantera(true)
  const a=new Race(10,431),b=new Race(10,431)
  a.run(58)
  for(let i=0;i<58;i++){b.run(.25);b.run(0);b.run(.75)}
  assert.ok(a.tricks.tabletops&&a.tricks.oneFooters)
  assert.deepEqual(a.tricks,b.tricks)
  assert.deepEqual(a.events,b.events)
  assert.deepEqual(a.riders,b.riders)
  setCantera(false)
  const control=new Race(10,431)
  control.run(58)
  assert.equal(control.tricks.tabletops+control.tricks.oneFooters,0)
  assert.ok(control.riders.every(r=>r.s>0&&r.s<3*LAP))
})

// Only geometry and instance transforms are tested here. Supply an inert
// drawing context for the number and fabric atlases, without a GPU or browser.
function makeRigs(){
  const previous=globalThis.document
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{return new Bikes(new T.Scene())}
  finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
}
test('close view uses the first active camera and gloves follow both rotating grips',()=>{
  setCantera(true)
  const race=new Race(10,431),bikes=makeRigs()
  const camera=new T.PerspectiveCamera(44,16/9,.01,120)
  const matrix=(part,i)=>{
    const m=new T.Matrix4()
    bikes.parts[part].mesh.getMatrixAt(i,m)
    return m
  }
  const pos=(part,i)=>new T.Vector3().setFromMatrixPosition(matrix(part,i))
  race.run(16.9)
  const pair=race.riders.filter(r=>r.trickAmount>.95)
  assert.deepEqual(pair.map(r=>r.trick),['tabletop','one-footer'])
  const before=structuredClone(race.riders)
  bikes.prepare(race,1)
  const eye=bikes.subjects[pair[0].id].eye
  camera.position.copy(eye).add(new T.Vector3(0,1,7))
  camera.lookAt(eye);camera.updateMatrixWorld()
  bikes.draw(race,1,camera.position,-1,1,camera)
  const detail=bikes.subjects.map(s=>s.detail)
  for(const r of pair){
    assert.ok(detail[r.id])
    const index=detail.slice(0,r.id).filter(Boolean).length
    for(const side of [-1,1]){
      const slot=(side+1)/2
      const grip=new T.Vector3(-.183,.71,.303*side).applyMatrix4(matrix('fork',index))
      // Three core volumes and four per limb pair. The third is the palm.
      const palm=pos('round',index*11+5+slot*4)
      assert.ok(grip.distanceTo(palm)<.001)
      const foot=pos('shoe',index*2+slot),pedal=pos('pedal',index*2+slot)
      const loose=r.trick==='one-footer'&&r.trickSide===side
      assert.ok(loose?foot.distanceTo(pedal)>.35:foot.distanceTo(pedal)<.001)
    }
  }
  bikes.prepare(race,1);bikes.draw(race,1,camera.position,-1,1,camera)
  assert.deepEqual(bikes.subjects.map(s=>s.detail),detail)
  assert.deepEqual(race.riders,before)
  assert.equal(kitStyle(27).main,kitStyle(39).main)
  assert.notEqual(kitStyle(27).pattern,kitStyle(39).pattern)
})

test('all camera presets, 100 riders and graphics levels leave the simulated heat unchanged',()=>{
  for(const quarry of [false,true]){
    setCantera(quarry)
    const race=new Race(100,431),control=new Race(100,431),bikes=makeRigs()
    const view=new Director({addEventListener(){}},()=>bikes.subjects,()=>race)
    view.resize(1280,720)
    race.run(2.6);control.run(2.6)
    const presets=quarry?[...views,'Cornisa']:views
    for(const mode of presets){
      view.preset(mode,39)
      for(const quality of [1,0,2]){
        for(const speed of [.25,.5,1,2,4]){
          race.run(speed/60);control.run(speed/60)
          bikes.prepare(race,.5)
          const camera=view.update(1/60,race,bikes.subjects,true)
          bikes.draw(race,.5,camera.position,view.focus,quality,camera)
          for(const pool of bikes.pools)assert.ok(pool.mesh.count<=pool.mesh.instanceMatrix.count)
          assert.equal(bikes.parts.body.mesh.count,100)
          if(mode==='Inspect'||mode==='Follow')assert.ok(bikes.subjects[39].detail)
          assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
        }
      }
    }
    assert.deepEqual(race.riders,control.riders)
    assert.deepEqual(race.events,control.events)
  }
})
