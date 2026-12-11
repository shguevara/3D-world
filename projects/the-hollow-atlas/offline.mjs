import {chromium} from 'playwright'
import {readFileSync} from "node:fs"
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:780},offline:true})
 page.on('pageerror',e=>console.error(e))
 page.on('requestfailed',request=>console.error(request.url().slice(0,130)))
 await page.setContent(readFileSync("The Hollow Atlas.html","utf8"),{waitUntil:'domcontentloaded'})
 await page.waitForSelector('.ready #play',{timeout:40000})
 await page.waitForTimeout(1400)
 await page.screenshot({path:'/tmp/portable.jpg',quality:90})
 console.log('offline start ready')
 await page.locator('#help').click()
 await page.locator('dialog').waitFor()
 await page.locator('#close').click()
 await page.locator('#play').click()
 await page.keyboard.press('1')
 await page.keyboard.press('m')
 await page.waitForSelector('#sound[aria-pressed=true]')
 await page.locator('#anchor').click()
 await page.waitForFunction(()=>document.querySelector('#speed').textContent==='6.0 kn')
 console.log('Guide + sailing controls OK')
}finally{await browser.close()}
