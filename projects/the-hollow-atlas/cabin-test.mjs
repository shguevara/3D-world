import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1360,height:840},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,260))}})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.cabin=(id,h,i,kn)=>{
   if(id!==captain.id){const old=captain;embark(fleet[id]);old.pose=old.route[0]}
   blend=1;speed=kn;tips=0;exchange=10;sea=i;steer=0;pitch=yaw=0
   hours.hours[i]=h;hours.running[i]=false
   n=i?globe(11,5):start.clone()
   f=tangent(n,seams[0]);up=n.clone().multiplyScalar(i?-1:1)
   zoom=wantZoom=0
   last=performance.now();frame(last)
   const {card,speedHand,hour,minute,log,clock,lever}=captain.helm
   if(Math.abs(card.rotation.z-heading(n,f))>.0001||Math.abs(speedHand.rotation.z+(kn-4)*16*D)>.0001||
     Math.abs(hour.rotation.z+h*30*D)>.0001||Math.abs(minute.rotation.z+h*360*D)>.0001)throw Error('Bad instrument '+JSON.stringify([speed,kn,card.rotation.z,heading(n,f),hour.rotation.z,h,!!crossing]))
   function project(o,y=0){
    const q=o.localToWorld(V(0,y,0)).project(camera)
    return [(q.x+1)*W/2,(1-q.y)*H/2]
   }
   return {name:captain.spec.name,rim:project(wheel,.126),hub:project(wheel),log:project(log),clock:project(clock),lever:project(lever,.092),compass:project(card)}
  }
  window.step=()=>{
   const prev=f.clone()
   for(let i=0;i<25;i++)advance(1/100)
   return [steer,speed,prev.angleTo(f),grip?.kind]
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play',{timeout:45000})
 await page.keyboard.press('Enter')
 await page.keyboard.press('1')
 await page.waitForTimeout(650)
 async function view(id,h=10,i=0,kn=6){
  const result=await page.evaluate(a=>window.cabin(...a),[id,h,i,kn])
  const {name,log,compass}=result
  console.log(name,Math.round(compass[0]),Math.round(log[0]))
  const w=page.viewportSize().width
  assert.ok(compass[0]>.05*w&&log[0]<.95*w)
  await page.screenshot({path:'/tmp/cabin-'+name+(i?'-inner':w<600?'-phone':'')+'.jpg',quality:96})
  return result
 }
 const a=await view(0)
 const step=()=>page.evaluate(()=>window.step())
 await page.mouse.move(...a.rim);await page.mouse.down()
 await page.mouse.move(a.hub[0]+120,a.hub[1]-40,{steps:4})
 const right=await step()
 console.log('Steer',right)
 assert.ok(right[0]>.4&&right[2]>.06&&right[3]==='wheel')
 await page.mouse.up()
 assert.ok((await step())[0]<.15)
 for(const control of [a.log,a.lever]){
  await page.mouse.move(...control);await page.mouse.down()
  await page.mouse.move(control[0],control[1]-110)
  const ahead=await step()
  console.log('Ahead',ahead)
  assert.equal(ahead[3],'engine')
  await page.mouse.move(control[0],control[1]+110)
  assert.ok((await step())[1]<ahead[1]-.5)
  await page.mouse.up()
 }
 await page.touchscreen.tap(...a.clock)
 assert.ok(await page.locator('#hours').isVisible())
 await page.keyboard.press('Escape')
 await page.keyboard.press('h')
 await page.waitForTimeout(600)
 for(const id of [1,2,3,4,5,6])await view(id,[0,17,21,9.25,15,18,22][id],0,id===4?-3:id*2)
 await view(6,16.5,1)
 await page.keyboard.press('h')
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())))
 const phone=await view(0)
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 await touch('touchStart',...phone.rim)
 await touch('touchMove',phone.hub[0]-90,phone.hub[1]-15)
 const left=await step()
 await touch('touchEnd')
 assert.ok(left[0]<-.45&&left[2]>.06&&left[3]==='wheel')
 await touch('touchStart',...phone.log)
 await touch('touchMove',phone.log[0],phone.log[1]-100)
 assert.ok((await step())[1]>7)
 await touch('touchEnd')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
