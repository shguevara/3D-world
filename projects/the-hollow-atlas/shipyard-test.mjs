import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1152,height:720}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,480))}})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.model=(id,view,hour)=>{
   if(!playing)enter()
   blend=1;speed=0;tips=0;exchange=10
   if(id!==captain.id)embark(fleet[id])
   n=start.clone();f=tangent(n,seams[0]);sea=0;speed=0
   hours.hours[0]=hour
   zoom=wantZoom=view==='helm'?0:.19
   if(view==='aft')azimuth=2.65
   for(const v of fleet)if(v!==captain&&v.pose.p.distanceTo(start.clone().multiplyScalar(100))<6)v.pose=v.route[0]
   last=performance.now();frame(last)
   if(view==='bow'){
    if(W!==innerWidth||H!==innerHeight)throw Error('Viewport changed before resize handler ran')
    const {height,aft}=hero.userData
    const center=hero.localToWorld(V(0,height*.49,0)).project(camera)
    if(Math.hypot(center.x,center.y)>.12)throw Error('Ship outside frame '+center.toArray())
    const top=hero.localToWorld(V(0,height,aft)).project(camera)
    if(top.y>.97||Math.abs(top.x)>.99)throw Error(captain.spec.name+' mast outside frame '+top.toArray())
   }
   return [captain.spec.name,inspecting,hero.userData.detail.visible,renderer.info.render.triangles,hero.userData.paddle?.rotation.x]
  }
  window.spin=()=>{
   speed=4
   const before=hero.userData.paddle.rotation.x
   last=performance.now();frame(last+100)
   return hero.userData.paddle.rotation.x-before
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play',{timeout:45000})
 const snap=async name=>{
  await page.screenshot({path:'/tmp/model-'+name+'.jpg',quality:95})
 }
 await snap('cover')
 await page.keyboard.press('Enter')
 await page.keyboard.press('v')
 for(const id of [0,1,2,3,4,5,6]){
  const state=await page.evaluate(id=>window.model(id,'bow',10),id)
  console.log(state)
  assert.ok(state[1]&&state[2])
  await snap(state[0])
  if(id===3)assert.ok(await page.evaluate(()=>window.spin())<-.9)
 }
 await page.evaluate(()=>window.model(6,'aft',22))
 await snap('night')
 await page.keyboard.press('1')
 for(const id of [0,4,2]){
  const state=await page.evaluate(id=>window.model(id,'helm',12),id)
  assert.ok(!state[1])
  await snap('helm'+id)
 }
 await page.locator('#liner').click()
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
 const state=await page.evaluate(()=>window.model(2,'bow',16))
 assert.ok(state[1])
 await snap('mobile')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
