import * as T from 'three'
import {capture, startRecording, save} from './inspect.ts'
import {Monitor} from './monitor.ts'
import {controls} from './ui.ts'
import {clamp} from './track.ts'
import { Race,STEP } from './race.ts'
import { land } from './land.ts'
import { Bikes } from './bikes.ts'
import { venue } from './venue.ts'
import { nature } from './nature.ts'
import { audience, dust } from './life.ts'
import { Director, type View } from './camera.ts'

const query=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')!,load=document.getElementById('load')!
const world=new T.Scene();world.background=new T.Color('#f3f1ed')
canvas.addEventListener('webglcontextcreationerror',()=>{
  load.textContent='Arroyo Open needs WebGL 2. Enable graphics acceleration in your browser and reload.'
})
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const sun=new T.DirectionalLight(0xfff4dd,2.74)
sun.position.set(-22,101,22);sun.target.position.set(72,0,45)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-87,right:87,bottom:-88,top:88,near:5,far:260})
sun.shadow.normalBias=.025;sun.shadow.bias=-.00008;sun.shadow.radius=1.18
world.add(sun,sun.target,new T.HemisphereLight(0xfffdff,0xdbc6bb,1.65))
const config=(k:string,normal:number,a:number,b:number)=>{
  const v=Number(query.get(k)??normal)
  return Number.isFinite(v)?clamp(v,a,b):normal
}
let race=new Race(Math.round(config('n',60,1,100)),config('seed',431,0,4294967295))
race.run(config('start',64,0,195))
let paused=query.has('still'),speed=1,quality=Math.round(config('quality',1,0,2))
const view=new Director(canvas,()=>bikes.subjects,()=>race)
land(world)
const wind={value:0}
const grounds=venue(world,view,wind)
nature(world,wind)
const crowd=audience(world,grounds.spots),plumes=dust(world)
const bikes=new Bikes(world)
function resize(){
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,quality===2?1.7:quality?1:.8))
  renderer.setSize(innerWidth,innerHeight)
  view.resize(innerWidth,innerHeight)
}
window.addEventListener('resize',resize);resize()
view.preset((query.get('view')||'Overview') as View,Math.floor(config('r',0,0,race.count-1)))
if(query.has('reverse'))view.wantY+=Math.PI
const suite=import.meta.env.DEV&&query.has('suite')
const sequence=[60,1,10,30,100]
let monitor=new Monitor(),benchmark=import.meta.env.DEV?query.get('bench'):null
let passIndex=0,segment=0
if(suite){benchmark='soak-60';race=new Race(60,431);race.run(49)}
if(import.meta.env.DEV&&query.has('detail')){
  view.goal.set(62,1.85,42);view.wantY=-.51;view.wantT=.18;view.wantF=37;view.wantE=9.7
}
function validate(elapsed:number){
  if(!benchmark||monitor.done)return
  if(!suite){
    if(elapsed>=config('duration',12,1,600))monitor.finish(renderer,race,quality,benchmark)
    return
  }
  if(elapsed>=12&&segment===0){
    if(passIndex===0)save('revised-overview.json',JSON.stringify(monitor.report(renderer,race,quality)))
    segment=1
  }
  if(elapsed>=20&&segment===1){
    view.goal.set(124,1.4,64);view.wantY=.35;view.wantT=.52;view.wantE=32;view.wantF=25
    segment=2
  }
  if(elapsed>=40&&segment===2){view.preset('Trackside');segment=3}
  if(elapsed>=60&&segment===3){
    save('run-'+race.count+'.json',JSON.stringify(monitor.report(renderer,race,quality)))
    segment=4
    if(passIndex===0)view.preset('Cinema')
    else monitor.done=true
  }
  if(passIndex===0&&elapsed>=300){
    monitor.finish(renderer,race,quality,'soak-60')
  }
  if(monitor.done){
    passIndex++
    if(passIndex>=sequence.length){
      benchmark=null;console.log('Suite complete');view.preset('Overview');return
    }
    const n=sequence[passIndex]
    segment=0;monitor=new Monitor()
    race=new Race(n,431);race.run(49);view.preset('Overview')
    budget=0;benchmark='run-'+n
  }
}
let time=performance.now(),budget=0,first=true
const refresh=controls(view,{
  race:()=>race,paused:()=>paused,toggle:()=>{paused=!paused},
  reset:(n,seed)=>{
    race=new Race(n,seed);paused=false;budget=0
    if(view.focus>=n)view.preset('Overview')
  },
  speed:()=>speed,changeSpeed:s=>speed=s,quality:()=>quality,changeQuality:q=>{quality=q;resize()}
},monitor)
if(query.has('clean'))document.getElementById('ui')!.classList.add('clean')
function frame(now:number){
  const dt=Math.min(.25,Math.max(0,(now-time)/1000));time=now
  const begin=performance.now()
  let ticks=0
  if(!paused&&!first)budget+=dt*speed
  while(budget>=STEP){race.step();budget-=STEP;ticks++}
  const sim=performance.now()-begin
  bikes.draw(race,paused?1:budget/STEP,view.active.position,view.focus,quality)
  const active=view.update(dt,race,bikes.subjects,first)
  wind.value=race.time;grounds.animate(race);crowd(race);plumes(race,active)
  renderer.render(world,active)
  refresh()
  const elapsed=monitor.track(renderer,now,begin,sim,ticks,!!benchmark)
  validate(elapsed)
  if(first){
    load.style.display='none';first=false
    if(import.meta.env.DEV&&query.has('capture')){
      const name=query.get('capture')!
      capture(canvas,name).then(()=>{document.title='Saved '+name+' · Arroyo Open';console.log('Saved frame '+name)})
    }
    if(import.meta.env.DEV&&query.has('film'))console.log('Capture available',startRecording(canvas,config('film',25,5,40)))
    console.log('Rendering',JSON.stringify(renderer.info.render))
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
