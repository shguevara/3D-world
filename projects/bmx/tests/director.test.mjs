import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Director } from '../src/camera.ts'
import { Race } from '../src/race.ts'
import { setCantera, point, lip, level } from '../src/track.ts'

function scene(quarry){
  setCantera(quarry)
  const race = new Race(10,431)
  const subjects = Array.from({length:10},()=>({
    feet:new Vector3(),eye:new Vector3(),heading:new Vector3(),angle:0
  }))
  const canvas = {addEventListener(){}}
  const camera = new Director(canvas,()=>subjects,()=>race)
  camera.resize(1280,720)
  const draw = (snap=false,paused=false)=>{
    for(const rider of race.riders){
      const sub = subjects[rider.id], pos = point(rider.s,rider.d)
      sub.eye.set(pos.x,rider.y+1,pos.z)
      sub.feet.set(pos.x,rider.y+.25,pos.z)
      sub.angle=pos.angle
      sub.heading.set(Math.cos(pos.angle),0,Math.sin(pos.angle))
    }
    return camera.update(1/60,race,subjects,snap,paused)
  }
  return {camera,canvas,race,subjects,draw}
}

test('cinema freezes on pause and retains the selected duel on the run-out',()=>{
  const {camera,race,draw}=scene(false)
  camera.preset('Cinema')
  draw(true)
  const timer=camera.timer
  for(let i=0;i<120;i++)draw(false,true)
  assert.equal(camera.timer,timer)
  const [a,b]=race.riders
  a.s=lip()-6;b.s=a.s+1.4
  a.d=2;b.d=-2
  a.y=level(a.s,a.d);b.y=level(b.s,b.d)
  camera.focus=a.id;camera.timer=.005;camera.directorWide=false
  draw()
  assert.equal(camera.focus,a.id)
  a.s=lip()+21;b.s=a.s-5
  draw()
  assert.equal(camera.focus,a.id)
  a.s=lip()+38
  draw()
  assert.ok(camera.timer>0)
})

test('a click selects the visible rider where two silhouettes overlap',()=>{
  const {canvas,camera,subjects,draw}=scene(false)
  camera.preset('Trackside')
  const active=draw(true)
  const forward=active.getWorldDirection(new Vector3())
  for(const s of subjects)s.eye.set(-150,0,-130)
  for(const [id,dist] of [[0,4],[1,2]]){
    subjects[id].eye.copy(active.position).addScaledVector(forward,dist)
    subjects[id].feet.copy(subjects[id].eye).add(new Vector3(0,-.73,0))
  }
  canvas.onpointerup({clientX:640,clientY:360,button:0})
  assert.equal(camera.focus,1)
  assert.equal(camera.mode,'Follow')
})

test('jump camera keeps the selected rider on screen through the first La Cornisa flight',()=>{
  const {camera,subjects,race,draw}=scene(true)
  camera.preset('Cornisa')
  race.run(10.5);draw(true)
  let flightFrames=0,lastTrick=null
  for(let i=0;i<12*60;i++){
    race.step()
    const active=draw(),r=race.riders[camera.focus]
    assert.ok(active.matrixWorld.elements.every(Number.isFinite))
    if(!r?.trick)continue
    const p=subjects[r.id].eye.clone().project(active)
    assert.ok(Math.abs(p.x)<.9&&Math.abs(p.y)<.86&&Math.abs(p.z)<1)
    if(lastTrick!==null)assert.equal(lastTrick,r.id)
    lastTrick=r.id;flightFrames++
  }
  assert.ok(flightFrames>=40,'missing a clear shot of the aerial trick')
  setCantera(false)
})

test('both bikes fit in the jump shot on desktop and portrait during live playback',()=>{
  for(const [w,h] of [[1280,720],[390,844]]){
    const {camera,subjects,race,draw}=scene(true)
    camera.resize(w,h)
    camera.preset('Cornisa')
    race.run(10.5);draw(true)
    let samples=0
    for(let frame=0;frame<8*60;frame++){
      race.step()
      const lens=draw()
      const pair=[race.riders[7],race.riders[9]].filter(r=>r.trickAmount>.95)
      if(pair.length<2)continue
      assert.ok(pair.some(r=>r.id===camera.focus))
      for(const r of pair){
        const rider=subjects[r.id]
        for(const [along,height] of [[-.83,.15],[.81,-.23],[.34,1.35]]){
          const p=rider.feet.clone().addScaledVector(rider.heading,along)
          p.y+=height;p.project(lens)
          assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.87,
            'clipped plate '+(r.id+1)+' at '+w+'px and '+race.time+'s '+[p.x,p.y])
        }
      }
      samples++
    }
    assert.ok(samples>=10)
  }
  setCantera(false)
})
