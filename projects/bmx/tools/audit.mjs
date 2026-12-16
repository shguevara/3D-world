// Check distribution assets and the internal consistency of the recorded evidence.
import {readFileSync,existsSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const read=file=>readFileSync(file,'utf8')
const json=name=>JSON.parse(read('evidence/'+name+'.json'))
const html=read('Arroyo-Open.html')
const digest=createHash('sha256').update(html).digest('hex')
assert.ok(html.includes('WebGLRenderer')&&html.includes('Arroyo Open'))
for(const hook of ['cantera','one-footer','tabletop','Jump cam'])assert.ok(html.includes(hook))
assert.doesNotMatch(html,/<(?:script|link|img|source)\s+[^>]*(?:src|href)="(?!data:)/i)
assert.ok(!html.includes('/__capture/'))
assert.ok(read('docs/LOG.md').includes(digest.toUpperCase()))
if(existsSync('dist/Arroyo-Open.html'))assert.equal(read('dist/Arroyo-Open.html'),html)
for(const file of ['README.md','docs/PRODUCTION.md','docs/VALIDATION.md','docs/LOG.md','docs/CANTERA.md']){
  for(const [,path] of read(file).matchAll(/\]\(([^)]+)\)/g)){
    if(!path.startsWith('http'))assert.ok(existsSync(resolve(dirname(file),path)),file+' missing '+path)
  }
}
const review=read('docs/Review.html')
const images=[...review.matchAll(/^ \['([a-z]+)',/gm)].map(m=>m[1])
assert.equal(images.length,15)
for(const key of images)if(key!=='movie'){
  const jpg=readFileSync('evidence/'+key+'.jpg')
  assert.equal(jpg.readUInt16BE(0),0xffd8)
  assert.equal(jpg.readUInt16BE(jpg.length-2),0xffd9)
}
for(const key of ['open-pack','open-air','cantera-aerial','cantera-ramp','cantera-duo','cantera-straight']){
  const jpg=readFileSync('evidence/'+key+'.jpg')
  assert.equal(jpg.readUInt16BE(0),0xffd8)
  assert.equal(jpg.readUInt16BE(jpg.length-2),0xffd9)
}
const clip=readFileSync('evidence/cornisa.webm')
assert.equal(clip.readUInt32BE(0),0x1a45dfa3)
assert.ok(clip.includes('V_VP9')||clip.includes('V_VP8'))
const webm=readFileSync('evidence/arroyo-open.webm')
assert.equal(webm.readUInt32BE(0),0x1a45dfa3)
assert.ok(webm.includes('V_VP9'))
const current=['open','cantera'].flatMap(course=>['run-60','run-100','soak-60'].map(test=>course+'-'+test))
for(const name of ['run-1','run-10','run-30','run-60','run-100','soak-60',...current]){
  const data=json(name),n=+name.split('-').at(-1)
  assert.equal(data.population,n)
  assert.equal(data.seed,431)
  assert.equal(data.hiddenFrames,0)
  assert.equal(data.framesMs.length,data.frames)
  assert.ok(Math.abs(data.simRate-1)<.01)
  const sum=data.framesMs.reduce((a,b)=>a+b,0)
  assert.ok(Math.abs(data.frames*1000/sum-data.fps)<.02)
  const times=[...data.framesMs].sort((a,b)=>a-b)
  for(const p of [50,95,99])assert.ok(Math.abs(data['p'+p]-times[Math.floor((times.length-1)*p/100)])<.02)
  if(name.endsWith('soak-60')){
    assert.ok(data.elapsed>=300&&data.fps>=30&&data.p95<42&&data.simTickMs<.65)
    assert.ok(data.counts.restarts>0&&data.counts.timeouts===0)
  }
  console.log(name,data.frames,'frames',data.fps,'fps')
}
const races=json('simulation').results
assert.equal(new Set(races.map(x=>[x.n,x.seed].join('-'))).size,15)
assert.ok(races.every(r=>r.n===r.finishes&&r.restarts===1&&r.timeouts===0&&r.remounts===r.falls))
const quarry=json('cantera-simulation').results
assert.equal(new Set(quarry.map(x=>[x.n,x.seed].join('-'))).size,15)
assert.ok(quarry.every(r=>r.high+r.low===3*r.n&&r.n===r.finishes&&r.restarts===1&&r.timeouts===0&&r.remounts===r.falls))
assert.ok(quarry.some(r=>r.tabletops&&r.oneFooters&&r.straight))
assert.equal(json('lines').mesh.over20mm,0)
console.log('Checked package links, standalone application, review media, recorded frames and simulation evidence.')
