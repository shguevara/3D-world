import {hulls} from './hulls.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Vector3} from 'three'
import {impact,dynamics} from './contact.js'

function hull(x,z,angle,v,design=hulls.Aster){
 const pose={p:new Vector3(x,100,z),up:new Vector3(0,1,0),f:new Vector3(Math.sin(angle),0,Math.cos(angle)),i:0}
 return dynamics({pose,velocity:v,spec:{hull:design}})
}
const separate=(body,d)=>{body.pose.p.add(d);return true}
const a=hull(0,0,0,8),b=hull(0,4.59,Math.PI,3)
assert.ok(impact(a,b,separate)>10)
assert.ok(a.velocity.length()<3&&b.velocity.length()<3.1)
assert.ok(Math.abs(a.velocity.z+b.velocity.z-5)<.001)
assert.ok(a.trim*b.trim>0)
assert.equal(impact(a,b,separate),0)
const c=hull(0,0,0,6),d=hull(1,2.84,Math.PI/2,2)
assert.ok(impact(c,d,separate)>4)
assert.ok(Math.abs(d.spin)>.2&&Math.abs(d.heel)>.08)
assert.equal(impact(hull(0,0,0,12),hull(1.2,0,0,2),separate),0)
// Longer bows and projecting wheels must make contact before the old hull would.
const vesper=hull(0,0,0,5,hulls.Vesper)
assert.ok(impact(vesper,hull(0,5.04,Math.PI,0),separate)>0)
assert.ok(impact(hull(0,0,0,0,hulls.Linnet),hull(1.31,0,-.001,2),separate)>0)
assert.ok(hulls.Petrel.turn>hulls.Aster.turn&&hulls.Aster.turn>hulls.Vesper.turn)
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.broadside=()=>{
   enter();blend=1
   const other=fleet[1],target=other.pose
   n=target.p.clone().addScaledVector(target.f,5).normalize()
   f=tangent(n,target.f).negate();speed=9
   for(let j=0;j<28;j++)simulate(1/90)
   const after=[speed,other.velocity,captain.body.shock,other.body.shock]
   for(let j=0;j<100;j++)simulate(1/90)
   const later=[speed,other.velocity,captain.body.shock,other.body.shock]
   n=start.clone();speed=0
   for(let j=0;j<1000;j++)simulate(1/90)
   return {after,later,resumed:!other.course&&other.velocity>1}
  }
  window.renderSignal=async()=>{
   const ctx=new OfflineAudioContext(1,24000*3,24000)
   const instrument=createSound(ctx)
   instrument.whistle(141,0,1)
   const audio=await ctx.startRendering()
   return Array.from(audio.getChannelData(0))
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play')
 const hit=await page.evaluate(()=>window.broadside())
 console.log(hit)
 assert.ok(hit.after[0]<6&&hit.after[1]<1.3&&hit.after[2]>.6&&hit.after[3]>.6)
 assert.ok(hit.later[2]<.3&&hit.later[3]<.3&&hit.resumed)
 const audio=await page.evaluate(()=>window.renderSignal())
 const rms=(a,b)=>Math.sqrt(audio.slice(a,b).reduce((s,x)=>s+x*x,0)/(b-a))
 const peak=audio.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
 console.log('Whistle peak',peak)
 assert.ok(peak>.08&&peak<.97&&rms(8000,23000)>.04&&rms(60000,71000)<.006)
 writeFileSync('/tmp/aster.pcm',new Int16Array(audio.map(x=>x*32767)))
}finally{await browser.close()}
