import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1152,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.routes=()=>manifest.map((spec,id)=>{
   const v=castOff(ports,id)
   const bad=v.route.filter(x=>!x.fold&&(seams.some(c=>x.n.angleTo(c)<lip-.001)||
    [-1,0,1].some(s=>height(x.i,x.n.clone().addScaledVector(V().crossVectors(x.f,x.up),s*.011).normalize())>.04)))
   if(bad.length)throw Error(spec.name+' at '+xy(bad[0].n))
   const log=[]
   v.at=0
   let folds=0,inside=false
   for(let j=0;j<5000&&log.length<4;j++){
    sail(v,.1,(v,kind)=>log.push(kind))
    if(v.pose.fold&&!inside)folds++
    inside=v.pose.fold
    if(Math.abs(v.pose.up.dot(v.pose.f))>.001||!Number.isFinite(v.pose.p.length()))throw Error(spec.name)
   }
   if(log.join()!=='arrive,depart,arrive,depart')throw Error('No return '+spec.name)
   if(folds!==(ports[spec.from].i===ports[spec.to].i?0:2))throw Error('Wrong folds '+spec.name)
   return spec.name
  })
  window.tick=()=>{
   last=performance.now();frame(last)
   return [captain.id,nearby?.id,sea]
  }
  window.meet=()=>{
   enter();blend=1;zoom=wantZoom=0
   const ship=fleet[1],a=ship.route.find(x=>x.n.distanceTo(start)<.13)
   ship.at=a.distance;ship.pose=a
   return tick()
  }
  window.answer=()=>fleet.some(v=>v.reply>clock.value)
  window.rejoin=()=>{
   const original=captain.pose.p.clone(),petrel=captain
   speed=2
   for(let j=0;j<75;j++)advance(1/60)
   if(history.samples.length<4)throw Error('Missing manual wake')
   const split=history.samples.length
   embark(fleet[0])
   for(let k=0;k<800&&(petrel.delay>0||petrel.log.length);k++)sail(petrel,.05,()=>{})
   if(petrel.pose.p.distanceTo(original)>.01)throw Error('Failed to resume route')
   for(let k=0;k<30;k++)sail(petrel,.05,()=>{})
   embark(petrel)
   speed=2
   for(let j=0;j<24;j++)advance(1/60)
   const indices=history.obj.geometry.index.array.slice((split-1)*6,split*6)
   if(history.samples.length<=split||new Set(indices).size!==1)throw Error('Wake connected across command changes')
  }
  window.spot=i=>{
   sea=i;speed=0;zoom=wantZoom=0;tips=0
   n=i?globe(0,-10):start.clone()
   f=tangent(n,i?globe(10,-8):seams[0])
   for(let k=0;k<400&&(k===0||vessel.ripple.value<.99);k++)encounters(.1,true,i,n,f,0,zoom,null,()=>{})
   for(let k=0;k<14;k++)encounters(.1,true,i,n,f,0,zoom,null,()=>{})
   tick()
   if(vessel.beast.value.distanceTo(p)>20)throw Error("Encounter outside viewing range")
   return vessel.ripple.value
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play')
 console.log(await page.evaluate(()=>window.routes()))
 assert.deepEqual(await page.evaluate(()=>window.meet()),[0,1,0])
 await page.keyboard.press('f')
 await page.waitForSelector('#sound[aria-pressed=true]')
 assert.ok(await page.evaluate(()=>window.answer()))
 await page.keyboard.press('b')
 assert.equal((await page.evaluate(()=>window.tick()))[0],1)
 assert.match(await page.locator('#liner').textContent(),/Petrel/)
 await page.evaluate(()=>window.rejoin())
 for(const i of [0,1]){
  assert.ok(await page.evaluate(i=>window.spot(i),i)>.9)
  await page.waitForTimeout(850)
  await page.screenshot({path:'/tmp/encounter-'+i+'.jpg',quality:94})
 }
 assert.deepEqual(errors,[])
 console.log('Round trips, boarding, whistle reply and both encounters OK')
}finally{await browser.close()}
