import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1030,height:600}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/main.js*',async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace('requestAnimationFrame(frame)','')+`
  window.approachRose=()=>{
   enter();blend=1;sea=1;speed=0;zoom=wantZoom=.62;clock.value=3
   n=globe(0,-10);f=tangent(n,Y);hours.hours[1]=9
   last=performance.now();frame(last)
  }
  window.measure=()=>{
   // Render only the actual shadow term into a fixed patch at the compass.
   // A transparent test caster must block the sun without hiding the paper.
   const centre=globe(0,-11),probe=new T.OrthographicCamera(-6,6,6,-6,.1,55)
   probe.position.copy(centre).multiplyScalar(51)
   probe.lookAt(centre.clone().multiplyScalar(88))
   const target=new T.WebGLRenderTarget(96,96),pixels=new Uint8Array(96*96*4)
   world.traverse(m=>{
    const mat=m.material
    if(mat?.uniforms?.side?.value===-1&&mat.uniforms.terrain){
     mat.fragmentShader=mat.fragmentShader.replaceAll('gl_FragColor=vec4(c,1.);','gl_FragColor=vec4(1.,shadowFactor(),0.,1.);')
     mat.needsUpdate=true
    }
   })
   const blocker=mesh(world,new T.SphereGeometry(1.6,16,12),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}))
   blocker.castShadow=true
   blocker.position.copy(centre).multiplyScalar(78).addScaledVector(east(centre),2.75)
   const results=[]
   for(const [a,z,h,cast] of [[0,.62,9,false],[5,.62,9,false],[5,.19,9,false],[5,.19,15,false],[5,.19,15,true],[-8,.8,15,true]]){
    blocker.visible=cast
    renderHours([9,h],globe(a,-10),1,null,1,z)
    renderer.setRenderTarget(target);renderer.render(scene,probe)
    renderer.readRenderTargetPixels(target,0,0,96,96,pixels)
    let count=0,dark=0
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+2]===0){
     count++
     dark+=1-pixels[i+1]/255
    }
    if(count<8000)throw Error('Missing inner chart')
    results.push(dark/count)
   }
   renderer.setRenderTarget(null);target.dispose()
   return results
  }`
  await route.fulfill({response:res,body})
 })
 await page.goto(process.env.ATLAS_URL||'http://localhost:3000')
 await page.waitForSelector('.ready #play')
 await page.evaluate(()=>window.approachRose())
 await page.screenshot({path:'/tmp/inner-compass.jpg',quality:94})
 const result=await page.evaluate(()=>window.measure())
 console.log('Fraction in shadow, open and with a local caster',result)
 assert.deepEqual(errors,[])
 assert.ok(result.slice(0,4).every(x=>x<.025))
 assert.ok(result[4]>.045&&Math.abs(result[4]-result[5])<.002)
}finally{await browser.close()}
