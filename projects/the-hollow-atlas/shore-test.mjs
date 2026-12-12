import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,340))}})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.paint=()=>{last=performance.now();frame(last)}
  // A camera can advance even when the planks pass through a raised
  // letter. Check the clearances of the rendered type across the deck.
  window.checkPaths=()=>{
   const glyphs=[],ray=new T.Raycaster()
   world.traverse(m=>{
    if(m.geometry?.type==='ExtrudeGeometry'&&Array.isArray(m.material))glyphs.push(m)
   })
   if(!glyphs.length)throw Error('Missing lettering')
   return ports.filter((port,id)=>!port.walk.destination||id<ports.indexOf(port.walk.destination)).map(port=>{
    const {name,route}=port.walk
    let clearance=Infinity,bend=0
    for(let j=0;j<route.length-1;j++){
     const a=route[j],b=route[j+1],up=a.clone().normalize().multiplyScalar(port.i?-1:1)
     const forward=b.clone().sub(a)
     if(forward.length()<.25||forward.length()>.4)throw Error(name+' discontinuity at '+j)
     if(j){
      const prev=a.clone().sub(route[j-1]).projectOnPlane(up)
      bend=Math.max(bend,prev.angleTo(forward.clone().projectOnPlane(up))/D)
     }
     const side=V().crossVectors(up,forward).normalize()
     for(const progress of [0,.5])for(const x of [-.61,0,.61]){
      const point=a.clone().lerp(b,progress).addScaledVector(side,x)
      ray.set(point.addScaledVector(up,2),up.clone().negate())
      ray.far=4
      const hit=ray.intersectObjects(glyphs,false)[0]
      if(hit)clearance=Math.min(clearance,hit.distance-2)
     }
    }
    if(!Number.isFinite(clearance)||clearance<.17)throw Error(name+' deck cuts into type, clearance '+clearance)
    if(bend>12)throw Error(name+' sharp turn '+bend)
    return [name,clearance.toFixed(3),bend.toFixed(1)]
   })
  }
  window.dock=id=>{
   const port=ports[id]
   enter();blend=1;sea=port.i
   n=port.p.localToWorld(V(-1.8,0,6.1)).normalize()
   f=tangent(n,port.n)
   speed=0;paint()
  }
  window.hike=where=>{
   const walk=walking.port.walk
   const dest=where==='type'?walk.begin+8:where==='middle'?29:where==='end'?walk.route.length-1:where==='approach'?walk.begin-12:0
   keys.KeyW=true
   for(let j=0;j<5000&&walking.at<dest;j++){
    stroll(.07)
    logbook.record(walking.eye,sea,captain.id,clock.value,true)
    if(!Number.isFinite(walking.eye.length())||walking.eye.length()<82||walking.eye.length()>106)throw Error('Off the path')
   }
   keys.KeyW=false
   paint()
   return [walking.label,walking.at,walk.route.length]
  }
  window.backtrack=()=>{
   keys.KeyS=true
   for(let j=0;j<5000&&walking.at>0;j++)stroll(.07)
   keys.KeyS=false
   return [walking.at,walking.label]
  }`
  await route.fulfill({response:res,body})
 })
 const load=async()=>{
  await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
  await page.waitForSelector('.ready #play')
 }
 const snap=async name=>{
  await page.waitForTimeout(620)
  await page.screenshot({path:'/tmp/shore-'+name+'.jpg',quality:94})
 }
 await load()
 console.log('Clearance and maximum turn per plank',await page.evaluate(()=>window.checkPaths()))
 for(const id of [0,1,2,3,4]){
  await page.evaluate(id=>window.dock(id),id)
  await page.locator('#ashore').waitFor()
  await page.keyboard.press('e')
  await page.evaluate(()=>window.hike('pier'))
  if(id===0||id===3)await snap('pier'+id)
  if(id===0){await page.evaluate(()=>window.hike('middle'));await snap('town')}
  if(id===2||id===3){
   await page.evaluate(()=>window.hike('approach'))
   await snap('approach'+id)
  }
  const [label]=await page.evaluate(()=>window.hike('type'))
  assert.equal(label,['VELORIA','ORISON','VELORIA','ERIDAN','ERIDAN'][id])
  if(id===0||id===3)await snap('type'+id)
  const [end,at,length]=await page.evaluate(()=>window.hike('end'))
  console.log(id,label,end,length)
  assert.equal(at,length-1)
  assert.equal(end,['Lark Quay','ORISON','Bellhaven','Sable Mill','Port Aurum'][id])
  const start=await page.evaluate(()=>window.backtrack())
  assert.deepEqual(start,[0,['Bellhaven','Port Vesper','Lark Quay','Port Aurum','Sable Mill'][id]])
  await page.keyboard.press('e')
  await page.evaluate(()=>window.paint())
  assert.equal(await page.locator('#speed').textContent(),'0.0 kn')
 }
 await load()
 await page.keyboard.press('Enter')
 await page.keyboard.press('j')
 await page.locator('#journal').waitFor()
 assert.match(await page.locator('#entries').textContent(),/Bellhaven/)
 await snap('log')
 await page.locator('#sheet1').click()
 assert.match(await page.locator('#entries').textContent(),/ERIDAN/)
 await page.setViewportSize({width:390,height:844})
 await snap('mobile')
 await page.keyboard.press('Escape')
 await page.locator('#journal').waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
