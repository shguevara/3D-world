import {Race} from '../src/race.ts'
import {fitAxles,LIP,half,level,LAP,point,nearest,laneOffset} from '../src/track.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const fmt=x=>+x.toFixed(4)
const crossing=[]
// Hold each chosen approach to compare the influence of lines and incoming speed.
for(const v of [3,5,8,10,12])for(const swap of [false,true]){
  const race=new Race(2,431)
  race.tick=600;race.time=10
  for(const r of race.riders){
    r.s=LIP-2;r.d=(r.id===+swap?-1:1)*2.5;r.v=v;r.target=r.d;r.goal=v;r.nextThink=99999
    Object.assign(r,fitAxles(r.s,r.d,0,0));r.vy=r.v*Math.sin(r.pitch)
  }
  const run=race.riders.map(r=>({plate:r.id+1,line:r.d<0?'inside':'outside',peak:0,exitSeconds:null,exitSpeed:null,flight:0}))
  for(let t=0;t<60*16;t++){
    race.step()
    for(const r of race.riders){
      const stat=run[r.id]
      if(stat.exitSeconds!==null)continue
      stat.peak=Math.max(stat.peak,fmt(r.maxAir))
      stat.flight=Math.max(stat.flight,fmt(r.air))
      if(r.s>LIP+15){stat.exitSeconds=fmt(race.time-10);stat.exitSpeed=fmt(r.v)}
    }
    if(run.every(k=>k.exitSeconds!==null))break
  }
  crossing.push({entryMps:v,run})
}
assert.ok(crossing.every(c=>c.run.every(r=>r.exitSeconds!==null)))
const solo=new Race(1,431)
const trace=['heat,tick,s_m,d_m,speed_mps,pitch_rad,tyre_support_m,airtime_s,grounded,fallen']
for(let t=0;solo.heat<5&&t<600*60;t++){
  solo.step()
  const r=solo.riders[0]
  trace.push([solo.heat,solo.tick,...[r.s,r.d,r.v,r.pitch,r.y,r.air].map(fmt),+(!r.air&&!r.fall),+!!r.fall].join(','))
}
assert.equal(solo.stats.finishes,4)
// Rebuild the driveable lane from the same strip samples and triangle winding as land.ts.
const xyz=(i,j)=>{
  const s=LAP*i/1120,d=laneOffset(j/13,half(s)),{x,z}=point(s,d)
  return [x,level(s,d)+.003,z]
}
const errors=[]
let worst={}
for(let i=0;i<1120;i++)for(let j=-13;j<13;j++){
  const a=xyz(i,j),b=xyz(i+1,j),c=xyz(i,j+1),d=xyz(i+1,j+1)
  for(const tri of [[a,b,c],[b,c,d]]){
    for(const weights of [[1/3,1/3,1/3],[.5,.5,0],[.5,0,.5],[0,.5,.5]]){
      const [x,y,z]=a.map((_,k)=>tri.reduce((total,p,v)=>total+p[k]*weights[v],0))
      const p=nearest(x,z),err=Math.abs(y-level(p.s,p.d))*1000
      if(!worst.err||err>worst.err)worst={err,s:p.s,d:p.d}
      errors.push(err)
    }
  }
}
errors.sort((a,b)=>a-b)
const mesh={sampleCount:errors.length,medianMm:fmt(errors[Math.floor(errors.length/2)]),p99Mm:fmt(errors[Math.floor(errors.length*.99)]),maxMm:fmt(worst.err),worstAt:[fmt(worst.s),fmt(worst.d)],over20mm:errors.filter(e=>e>20).length}
mkdirSync('evidence',{recursive:true})
writeFileSync('evidence/solo-trace.csv',trace.join('\n')+'\n')
writeFileSync('evidence/lines.json',JSON.stringify({crossing,mesh},null,2))
console.log(mesh)
assert.equal(mesh.over20mm,0)
for(const c of crossing){
  const inside=c.run.find(r=>r.line==='inside'),outside=c.run.find(r=>r.line==='outside')
  if(c.entryMps===8)assert.ok(inside.exitSeconds<outside.exitSeconds)
  if(c.entryMps>=10)assert.ok(outside.exitSeconds<inside.exitSeconds)
}
for(const {entryMps,run} of crossing)console.log(entryMps,...run.map(r=>[r.line,r.exitSeconds,r.exitSpeed,r.peak].join(' ')))
