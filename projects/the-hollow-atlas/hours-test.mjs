import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1152,height:720}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,1700));errors.push(m.text())}})
 page.on('pageerror',e=>{console.log(e);errors.push(e)})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.sample=(mode,hour)=>{
   if(mode==='sea'||mode==='port'){
    enter();blend=1;speed=0
    n=start.clone();f=tangent(n,mode==='sea'?seams[0]:ports[0].n)
    if(mode==='port'){
      speed=6
      for(let i=0;i<200;i++)advance(1/60)
      speed=0
    }
    zoom=wantZoom=.19
   }
   if(mode==='sky'){
    sea=1;n=globe(11,5);sky=true
   }
   if(hour!==null)hours.hours[sea]=hour
   clock.value=2
   tips=0;last=performance.now();frame(last)
   return [hours.hours.slice(),hours.running.slice(),light.shadow.map?.width]
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play')
 async function snap(name,mode,hour=null){
  const state=await page.evaluate(([mode,hour])=>window.sample(mode,hour),[mode,hour])
  assert.ok(state[2]>0)
  await page.waitForTimeout(850)
  await page.screenshot({path:'/tmp/brass-'+name+'.jpg',quality:91})
  console.log(name,state)
  assert.equal(errors.length,0)
  return state
 }
 await snap('start','cover')
 await page.click('#timeDial')
 await page.locator('#hourSlider').fill('60')
 await page.click('#hold')
 const [times,run]=await snap('midnight','cover')
 assert.equal(times[0],1)
 assert.equal(run[0],false)
 assert.equal(run[1],true)
 await page.keyboard.press('Escape')
 await snap('dawn','sea',5.8)
 await snap('noon','sea',12)
 await snap('harbour','port',17.9)
 await snap('night','port',23.4)
 await snap('storm','sea',21.25)
 await snap('inner','sky',11)
 await snap('eclipse','sky',1)
}finally{await browser.close()}
