import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('console',m=>console.log(m.text().slice(0,1200)))
page.on('pageerror',m=>console.log(m))
await page.route('**/main.js*',async route=>{
 const res=await route.fetch()
 let body=(await res.text()).replace("requestAnimationFrame(frame)",'').replace('function frame(time){','function frame(time){')
 body+=`
 window.step=(mode,z,steps,gas,look=0)=>{
 if(mode===1){enter();blend=1;speed=gas;zoom=wantZoom=z;for(let j=0;j<steps;j++)advance(1/60);tips=0;pitch=look;free=10}
 last=performance.now();frame(last);console.log(renderer.info.render.triangles,renderer.info.render.calls,clock.value)
 }`
 await route.fulfill({response:res,body})
})
await page.goto(process.env.ATLAS_URL||'http://localhost:3000/')
await page.waitForSelector('.ready #play',{timeout:30000})
async function snap(name,ms=1400){
 await page.waitForTimeout(ms)
 await page.screenshot({path:'/tmp/'+name+'.jpg',quality:94,timeout:30000})
 console.log(name,await page.locator('#coords').textContent())
}
await snap('cover')
for(const [name,...vals] of [['helm',1,.19,0,0],['deck',1,0,0,0],['chart',1,1,0,0],['fold',1,.19,400,10],['inside',1,.22,280,10],['up',1,.22,0,0,-1.44],['innerhigh',1,1,0,0]]){
 await page.evaluate(vals=>window.step(...vals),vals)
 await snap(name,850)
}
await browser.close()
