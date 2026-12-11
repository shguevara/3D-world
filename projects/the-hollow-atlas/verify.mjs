import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
page.on('console',m=>console.log(m.text().slice(0,1200)))
page.on('pageerror',m=>console.log(m))
await page.route('**/main.js*',async route=>{
 const res=await route.fetch()
 let body=(await res.text()).replace("requestAnimationFrame(frame)",'')
 body+=`
 function drive(count){for(let j=0;j<count;j++)advance(1/60)}
 window.test=(key,route)=>{
   if(key==='dock'){
     enter();blend=1;speed=5;f=tangent(n,ports[0].n)
     drive(300)
     speed=0
   }else if(key==='fold'){
     n=start.clone();f=tangent(n,seams[0]);speed=10;drive(400)
   }else if(key==='in'){
     while(crossing)drive(1)
     console.log('enter',sea,xy(n))
     if(sea!==1)throw new Error("No entry")
     drive(42);speed=0
   }else if(key==='out'){
     sky=false
     for(let stop of route){
      let target=globe(...stop);speed=7;f=tangent(n,target)
      for(let k=0;k<180&&!crossing&&n.distanceTo(target)>.0017;k++)drive(1)
      if(!speed)throw new Error('blocked at '+xy(n)+' to '+stop)
      if(crossing)break
     }
     if(!crossing||crossing.center!==seams[1])throw new Error('Missed second seam')
     while(crossing)drive(1)
     if(sea!==0)throw new Error('No exit')
     drive(240);speed=0;zoom=wantZoom=1
     console.log('Exited and recorded '+history.samples.length+' points')
   }else if(key==='sky'){sky=true}
   else if(key==='wake'){
     n=start.clone();f=tangent(n,seams[0]);speed=7
     history.samples=[];drive(130);keys.KeyD=true;drive(41);keys.KeyD=false;drive(155)
     keys.KeyA=true;drive(78);keys.KeyA=false;drive(174);zoom=wantZoom=.67;speed=0
   }
   tips=0;last=performance.now();frame(last)
   console.log(key,speed,xy(n),sea)
 }`
 await route.fulfill({response:res,body})
})
await page.goto('http://localhost:3000/')
await page.waitForSelector('.ready #play',{timeout:30000})
for(const name of ['mobile','dock','fold','in','sky','out','wake']){
 if(name==='dock')await page.setViewportSize({width:1200,height:800})
 await page.evaluate(([name,r])=>window.test(name,r),[name,JSON.parse(readFileSync('voyage.json'))])
 await page.waitForTimeout(1200)
 await page.screenshot({path:'/tmp/'+name+'.jpg',quality:91})
}
await browser.close()
