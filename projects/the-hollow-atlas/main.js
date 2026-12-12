import {journal} from './logbook'
import {footways,walker} from './footways'
import {coast,dynamics,impact,splitVelocity} from './contact'
import {bestiary} from './bestiary'
import {castOff,manifest,remember,sail} from './voyages'
import {makeHours,lightWorld} from './hours'
import {createSound} from './sound'
import {swellGLSL,floatHull} from './sea'
import './style.css'
import * as T from 'three'
import charts from "./world.json"
import {vessel,visibility,V,D,PI,Y,globe,xy,east,tangent,basis,group,mesh,ball,glow,flat,hot,makeAtlas,clock,seams,roll,lip,height,R,canvasTex} from './atlas'
import {ship} from './shipyard'
import {bridge} from './wheelhouse'
import {waterfront,fixture,port,ports,mills} from './miniatures'

const $=s=>document.querySelector(s)
const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp,smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
for(let i=0;i<4;i++){
 const x=i===0||i===3?'left':'right',y=i<2?'top':'bottom'
 $('.frame').insertAdjacentHTML('beforeend','<svg class="corner" style="'+x+':-1px;'+y+':-1px;transform:rotate('+i*90+'deg)"><use href="#corner"/></svg>')
}
let rose='<g stroke="currentColor" fill="none" stroke-width=".8">'
for(const r of [43,46,51,54,61])rose+='<circle r="'+r+'"/>'
for(let i=0;i<120;i++)rose+='<path transform="rotate('+i*3+')" d="M0 54v'+(i%5?3:7)+'"/>'
for(let i=0;i<16;i++){
 let a=i%2?i:((i+2)%16)
 const r=i%2?41:52
 rose+='<path transform="rotate('+a*22.5+')" d="M-5 0L0 -'+r+' 5 0Z"/>'
}
for(let a=0;a<360;a+=45){
 let r=a%90===0?76:51
 rose+='<g transform="rotate('+a+')"><path fill="#191410" d="M-7 -7L0 -'+r+' 7 -7 0 0Z"/><path fill="currentColor" d="M0 0L0 -'+r+' -7 -7Z"/></g>'
}
rose+='<circle r="8" fill="#211a10"/><circle r="5"/><circle r="2" fill="currentColor"/></g>'
$('#rose').innerHTML=rose
$('#dial svg').innerHTML='<g id="card">'+rose.replaceAll('76','57')+'<g font-size="14" fill="currentColor" text-anchor="middle"><text y="-63">N</text><text y="73">S</text><text y="5" x="-68">W</text><text y="5" x="68">E</text></g></g><path d="M-5 -52L0 -67 5 -52Z" fill="#ec7640"/>'

const hours=makeHours()
let renderHours
const canvas=$('#world'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.08,2400)
const ambient=new T.AmbientLight(0xffeed8,1.32),light=new T.DirectionalLight(0xffe2b5,2.35)
light.position.set(-5,7,4)
scene.add(ambient,light)
const blue=new T.DirectionalLight(0xabcaff,1.15);blue.position.set(7,3,-4);scene.add(blue)
const world=group(scene),stand=fixture(scene)
const sun=group(scene)
ball(sun,flat(0xffedaf),0,0,0,3.1);glow(sun,0,0,0,52,0xffb54c,.72);glow(sun,0,0,0,18,0xffbc33,1)
for(let i=0;i<3;i++){
 let o=mesh(sun,new T.TorusGeometry(4.3+.26*i,.066,6,72),flat(0xf9c759))
 o.rotation.set(i*.87,i*1.14,0)
}
const dust=()=>{
 const points=[]
 for(let j=0;j<1200;j++){
  const n=V().randomDirection().multiplyScalar(125+Math.random()*210);points.push(...n.toArray())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const dots=new T.Points(g,new T.PointsMaterial({color:0xffdc93,size:.27,transparent:true,opacity:.55}))
 scene.add(dots);return dots
}
const motes=dust()
const gl=renderer.getContext(),vendor=gl.getExtension('WEBGL_debug_renderer_info')
const software=vendor&&/swiftshader|llvmpipe/i.test(gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL))
let W,H,lowRes=false
function resize(){
 W=innerWidth;H=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt((lowRes?470000:2500000)/(W*H))))
 renderer.setSize(W,H,false);camera.aspect=W/H
}
resize();window.addEventListener('resize',resize)

const start=globe(-8,-5)
let hero,wheel,captain,nearby,history,quays,encounters
let exchange=0,hornTime=-10
let n=start.clone(),f=tangent(n,seams[0]),p=V(),up=V()
let sea=0,speed=0,lastSpeed=6,crossing=null,playing=false,blend=0,started=false,ready=false
const helmZoom=.06
let zoom=.19,wantZoom=.19,yaw=0,pitch=0,orbitX=0,orbitY=0,free=0,steer=0
let grip=null,dragging=false,paused=false,tips=0,sky=false
const keys={},fleet=[]
function setBoat(boat,point,normal,forward,scale,dt,velocity){
 const {paddle,panes}=boat.userData
 if(paddle)paddle.rotation.x-=dt*velocity/.403
 const day=hours.hours[point.length()<94?1:0]
 panes.emissiveIntensity=.55+.64*(1-smooth(Math.cos((day-12)*PI/12),-.32,.48))
 for(const g of boat.children)if(g.isSprite){g.scale.setScalar((g.scale0??=g.scale.x)*(2.35-1.35*blend))}
 let right=V().crossVectors(forward,normal).normalize()
 const player=boat===hero
 const [heave,pitch,roll]=floatHull(boat,point,right,forward,clock.value,dt,
  player&&crossing?0:1,player?steer*speed/12:0)
 boat.position.copy(point).addScaledVector(normal,heave+.022)
 basis(boat,right,normal,forward.clone().negate())
 const hit=boat.userData.body
 const decay=Math.exp(-1.45*hit.age)
 boat.rotateZ(roll+hit.heel*decay*Math.sin(hit.age*6.7))
 boat.rotateX(pitch+hit.trim*decay*Math.sin(hit.age*5.3))
 boat.scale.setScalar(scale)
}
class Wake{
 constructor(count,color,opacity){
  this.count=count;this.samples=[]
  const g=new T.BufferGeometry()
  this.pos=new T.BufferAttribute(new Float32Array(6*count),3)
  g.setAttribute('position',this.pos)
  let indices=[]
  for(let j=0;j<count-1;j++){let k=j*2;indices.push(k,k+1,k+2,k+1,k+2,k+3)}
  g.setIndex(indices);g.setDrawRange(0,0)
  const mat=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false})
  if(count>1000){
   const uv=[]
   for(let j=0;j<count;j++)uv.push(0,j/25,1,j/25)
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const texture=canvasTex(64,256,c=>{
    c.fillStyle='rgba(255,255,255,.24)';c.fillRect(0,0,64,256)
    c.fillStyle='white';c.fillRect(25,0,14,256)
    for(let j=0;j<410;j++)c.fillRect(Math.random()*64,Math.random()*256,Math.random()*5,Math.random()*23)
   })
   texture.wrapT=T.RepeatWrapping
   mat.map=texture
  }
  // Apply the same radial displacement to the original unmodified route.
  mat.onBeforeCompile=shader=>{
   shader.uniforms.seaTime=clock
   shader.vertexShader='uniform float seaTime;\n'+swellGLSL+"\n"+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float radius=length(position);
    float side=radius>94.?1.:-1.;
    float surface=94.+side*6.;
    if(abs(radius-surface)<.22){
     vec3 n=position/radius;
     transformed+=n*side*swell(n*surface,seaTime);
    }
   `)
  }
  this.obj=mesh(world,g,mat);this.obj.frustumCulled=false
 }
 add(point,normal,dist=.3,width=.092){
  let prev=this.samples.at(-1)
  if(!this.split&&prev&&prev.distanceTo(point)<dist)return
  const sample=point.clone().addScaledVector(normal,.105)
  // Cut the strip at each change of command while retaining earlier voyages.
  sample.cut=this.split
  this.split=false
  this.samples.push(sample)
  if(this.samples.length>this.count)this.samples.shift()
  this.update(width)
 }
 update(width){
  const a=this.samples,index=this.obj.geometry.index
  for(let j=0;j<a.length;j++){
   const next=a[j+1],prev=a[j-1]
   if(this.count>1000&&next){
    const k=j*2
    index.array.set(next.cut?[k,k,k,k,k,k]:[k,k+1,k+2,k+1,k+2,k+3],j*6)
   }
   const d=V().subVectors(next&&!next.cut?next:a[j],prev&&!a[j].cut?prev:a[j])
   const w=V().crossVectors(d,a[j]).normalize().multiplyScalar(typeof width==='number'?width:width(j/a.length))
   this.pos.setXYZ(j*2,...a[j].clone().add(w).toArray())
   this.pos.setXYZ(j*2+1,...a[j].clone().sub(w).toArray())
  }
  if(this.count>1000)index.needsUpdate=true
  this.pos.needsUpdate=true;this.obj.geometry.setDrawRange(0,Math.max(0,a.length-1)*6)
 }
}

function foams(){
 return [-1,1,0].map(j=>new Wake(j?85:66,0xffedc9,j?.82:.49))
}
const bow=foams()
function foam(wakes,p,normal,forward,s,hull){
 const right=V().crossVectors(forward,normal),r=p.length()
 let first=history.samples.length-1
 if(wakes===bow&&!history.split)while(first>0&&history.samples.length-first<85&&!history.samples[first].cut)first--
 for(let j=0;j<3;j++){
  let side=[-1,1,0][j],wake=wakes[j]
  wake.samples=[]
  for(let k=0;k<wake.count;k++){
   const t=k/wake.count
   const w=side*(hull.width*.74+1.44*(1-t)+Math.sin(k*.98+clock.value*5)*.018)*s
   const a=p.clone().addScaledVector(right,w).addScaledVector(forward,-(hull.half*.63+11*(1-t))*s).setLength(r+(r<94?-1:1)*.107)
   if(wakes===bow&&started&&speed>0){
    const index=history.samples.length-1-Math.round((hull.half*.63+11*(1-t))*s/.27)
    if(index>first){
     const old=history.samples[index],prev=history.samples[Math.max(index-1,0)]
     if(old.distanceTo(a)<19){
      const cross=V().crossVectors(old.clone().sub(prev),old).normalize()
      a.copy(old).addScaledVector(cross,w*(sea?-1:1)).setLength(old.length())
     }
    }
   }
   wake.samples.push(a)
  }
  wake.update(t=>s*(j===2?.19+.09*Math.sin(t*36+clock.value*4):.053+.017*Math.sin(t*51))*t)
 }
}
function makeFleet(){
 for(const [id,spec] of manifest.entries()){
  const boat=ship(world,spec),v=castOff(ports,id)
  const helm=bridge(boat,spec)
  fleet.push({...v,boat,helm,wheel:helm.wheel,wake:foams(),track:new Wake(12000,0xffdfab,.75)})
 }
 for(const v of fleet){
  v.boat.userData.body=dynamics(v)
  v.body.owner=v
 }
 quays=ports.map(waterfront)
 takeCommand(fleet[0])
}
function takeCommand(v){
 if(v.course){
  remember(v,v.course);remember(v,v.pose);v.course=null
 }
 captain=v;hero=v.boat;wheel=v.wheel;history=v.track
 history.split=true;v.reply=0;grip=null
 $('#liner').textContent='S.S. '+v.spec.name
 $('#liner').style.setProperty('--pennant','#'+v.spec.signal.toString(16).padStart(6,'0'))
 v.wait=0;v.delay=0
}
function signal(v,kind){
 if(audio?.state!=='running'||v.pose.i!==sea||!playing||zoom>.75)return
 const delta=v.pose.p.clone().sub(p),range=delta.length()
 if(range>49)return
 const pan=delta.normalize().dot(V(1,0,0).applyQuaternion(camera.quaternion))
 soundscape.whistle(v.spec.note,pan,1-smooth(range,3,49),kind!=='depart')
}
function hail(){
 if(walking||!playing||clock.value-hornTime<2.6)return
 hornTime=clock.value
 if(audio?.state!=='running')soundButton.click()
 soundscape?.whistle(captain.spec.note,0,1)
 const neighbour=fleet.filter(v=>v!==captain&&v.pose.i===sea&&!v.pose.fold&&v.pose.p.distanceTo(p)<36)
   .sort((a,b)=>a.pose.p.distanceTo(p)-b.pose.p.distanceTo(p))[0]
 if(neighbour)neighbour.reply=clock.value+1.6
}
function embark(v){
 if(!v||v===captain||v.pose.fold||crossing||!ready)return
 // Hull, wheel, whistle and route stay with each vessel. Never draw a
 // wake across the gap when a player transfers to another ship.
 logbook.cut()
 captain.pose={i:sea,n:n.clone(),p:p.clone(),f:f.clone(),up:up.clone(),fold:false}
 captain.delay=8;captain.velocity=0;captain.body.drift.setScalar(0);captain.body.spin=0
 captain.wheel.rotation.z=0
 takeCommand(v)
 sea=v.pose.i;n=v.pose.n.clone();f=v.pose.f.clone();up=v.pose.up.clone();p=v.pose.p.clone()
 speed=v.velocity;lastSpeed=v.spec.pace
 yaw=pitch=steer=0;sky=false;nearby=null;exchange=1.8
 if(!playing)enter()
}
function closest(){
 if(walking||crossing||exchange>0)return null
 const choices=fleet.filter(v=>v!==captain&&v.pose.i===sea&&!v.pose.fold&&v.pose.p.distanceTo(p)<14)
 return choices.sort((a,b)=>a.pose.p.distanceTo(p)-b.pose.p.distanceTo(p))[0]
}
// Current and impulse displacements stay on the same sheet of water.
function offset(pose,delta){
 const next=pose.p.clone().add(delta).normalize(),i=pose.i
 if(height(i,next)>.04||seams.some(c=>next.dot(c)>Math.cos(lip)))return false
 const point=next.clone().multiplyScalar(R[i])
 for(const port of ports){
  if(port.i!==i||next.distanceTo(port.n)>.086)continue
  const q=port.p.worldToLocal(point.clone())
  if(q.z<3.5||q.z<5.1&&(Math.abs(q.x-3.35)<.98||Math.abs(q.x+3.8)<.98))return false
 }
 pose.n=next;pose.p=point;pose.up=next.clone().multiplyScalar(i?-1:1)
 pose.f=tangent(next,pose.f)
 return true
}
function shift(body,delta){
 const v=body.owner
 if(v!==captain&&!v.course){
  v.course={...v.pose,f:v.pose.f.clone()}
  v.cruise=v.velocity
  v.recover=0
 }
 return offset(body.pose,delta)
}
function pilot(v,dt){
 if(!v.course){
  const remaining=v.sign===1?v.length-v.at:v.at
  const berth=v.route[v.sign===1?v.route.length-1:0].p
  const hold=!v.log.length&&!v.wait&&remaining>6&&remaining<9&&fleet.some(other=>
   other!==v&&berth.distanceTo(other===captain?p:other.pose.p)<2.8)
  if(hold)v.velocity=0
  else sail(v,dt,signal)
  return
 }
 const hull=v.pose,b=v.body
 coast(b,dt)
 v.recover+=dt
 const resume=smooth(v.recover,1.2,4.2)
 const speed=v.velocity*Math.exp(-(.87+b.shock*b.hull.drag)*dt)
 // Move the timetable separately from the hull until it can rejoin.
 v.pose=v.course;v.velocity=v.cruise
 if(resume&&!v.course.fold)sail(v,dt*resume,signal)
 v.course=v.pose;v.cruise=v.velocity
 v.pose=hull
 const target=v.course
 const angle=Math.atan2(V().crossVectors(hull.f,target.f).dot(hull.up),hull.f.dot(target.f))
 hull.f.applyAxisAngle(hull.up,dt*(b.spin+resume*clamp(angle*2,-1,1)))
 const delta=target.p.clone().sub(hull.p).multiplyScalar(1.36).addScaledVector(target.f,v.cruise).clampLength(0,v.spec.pace+1.7)
 const motion=hull.f.clone().multiplyScalar(speed).add(b.drift).lerp(delta,resume)
 if(!offset(hull,motion.clone().multiplyScalar(dt)))motion.setScalar(0)
 v.velocity=motion.dot(hull.f)
 if(resume===1&&hull.p.distanceTo(target.p)<.22&&Math.abs(angle)<.13){
  v.pose=target;v.course=null;v.velocity=v.cruise
  b.drift.setScalar(0);b.spin=0
 }
}
function simulate(dt){
 const body=captain.body
 if(playing){
  coast(body,dt)
  if(!walking)advance(dt)
 }
 for(const v of fleet)if(v!==captain)pilot(v,dt)
 if(!playing)return
 const own={i:sea,n,p,f,up,fold:!!crossing}
 const bodies=fleet.map(v=>{
  if(v===captain)return dynamics({body,spec:v.spec,pose:own,velocity:speed})
  return dynamics(v,.9)
 })
 if(walking){body.inv=0;body.inertia=0}
 for(let j=0;j<bodies.length;j++)for(let k=0;k<j;k++){
  const a=bodies[j],b=bodies[k]
  const closing=impact(a,b,shift)
  if(closing>.22){
   for(const other of [a,b])if(other.owner!==captain)other.owner.recover=0
   const delta=a.pose.p.clone().sub(p),dist=delta.length()
   if(audio?.state==='running'&&dist<32&&a.pose.i===sea&&clock.value>(a.nextSound??0)){
    const pan=delta.normalize().dot(V(1,0,0).applyQuaternion(camera.quaternion))
    soundscape.collision(pan,Math.min(1,closing/7)*(1-smooth(dist,5,32)))
    a.nextSound=clock.value+.54
   }
  }
 }
 for(const v of fleet)if(v!==captain&&v.course)v.velocity=splitVelocity(v.body)
 if(!crossing&&!walking){
  speed=splitVelocity(body)
  if(Math.abs(speed)<.001)speed=0
  n=own.n;p=own.p;up=own.up;f=own.f
 }
}
function updateFleet(t,dt){
 exchange-=dt
 for(const v of fleet){
  if(v===captain)continue
  if(v.reply&&v.reply<t){v.reply=0;signal(v,'reply')}
  const {p:point,up:normal,f:dir,fold}=v.pose
  const scale=1.78-blend*.88
  setBoat(v.boat,point,normal,dir,scale,dt,v.velocity)
  const moving=v.velocity>.25&&!fold
  for(const line of v.wake)line.obj.visible=moving
  if(moving)foam(v.wake,point,normal,dir,scale,v.spec.hull)
 }
 for(const line of captain.wake)line.obj.visible=false
 for(const quay of quays)quay(t,fleet)
}
function turn(a){f.applyAxisAngle(up,-a).normalize()}
function advance(dt){
 if(grip&&!atHelm())grip=null
 const held=k=>keys[k]?1:0
 const gas=grip?.kind==='engine'?grip.value:held('KeyW')-held('KeyS')
 const hit=captain.body,hull=captain.spec.hull
 if(hit.shock>.002)speed*=Math.exp(-hull.drag*hit.shock*dt)
 if(gas)speed=clamp(speed+gas*dt*7/Math.sqrt(hull.mass)*(1-hit.shock)**2,-4,12)
 steer=mix(steer,grip?.kind==='wheel'?grip.value:held('KeyD')-held('KeyA'),1-Math.exp(-8*dt))
 if(crossing){
  const c=crossing
  // The current carries the boat around the lip. Steering along the
  // rim changes the spot where the liner emerges on the other side.
  const bank=steer*Math.sin(c.t*PI)
  c.dir.applyAxisAngle(c.center,bank*dt*.46*(sea?-1:1))
  c.t=clamp(c.t+dt*clamp(Math.abs(speed)*.017+.10,.13,.28),0,1)
  const angle=PI*(sea?1-c.t:c.t)
  let here=roll(c.center,c.dir,angle)
  n=here.n;up=here.up;f=here.f.multiplyScalar(sea?-1:1).applyAxisAngle(up,-bank*.7);p=here.p
  if(c.t===1){
   sea=1-sea;logbook.cross();crossing=null;speed=Math.max(Math.abs(speed),4)
   n.addScaledVector(f,.001).normalize()
  }
 }else{
  up.copy(n).multiplyScalar(sea?-1:1)
  turn((steer*hull.turn*(1-hit.shock*.84)-hit.spin)*dt)
  if(hit.drift.lengthSq()>.000001){
   const pose={i:sea,n,p:n.clone().multiplyScalar(R[sea]),up,f}
   if(offset(pose,hit.drift.clone().multiplyScalar(dt))){n=pose.n;f=pose.f}
   else hit.drift.setScalar(0)
  }
  const next=n.clone().addScaledVector(f,speed*dt/R[sea]).normalize()
  const ahead=next.clone().addScaledVector(f,Math.sign(speed)*hull.half/R[sea]).normalize()
  const pier=ports.some(port=>{
   if(port.i!==sea||next.distanceTo(port.n)>.085)return false
   const boat=port.p.worldToLocal(ahead.clone().multiplyScalar(R[sea]))
   return boat.z<3.5||boat.z<5.1&&(Math.abs(boat.x-3.35)<.98||Math.abs(boat.x+3.8)<.98)
  })
  if(pier||height(sea,ahead)>.04||height(sea,next)>.04){
   speed=0
  }else{
   n=next;f=tangent(n,f)
  }
  up.copy(n).multiplyScalar(sea?-1:1);p.copy(n).multiplyScalar(R[sea])
  for(const center of seams)if(center.dot(n)>Math.cos(lip)&&speed!==0){
   inspect(false)
   crossing={center,dir:tangent(center,n),t:0}
   sky=false;yaw=pitch=0
   break
  }
 }
 if(speed||crossing||hit.drift.lengthSq()>.0001){
  if(!captain.log.length)remember(captain,captain.pose)
  remember(captain,{i:sea,n,p,f,up,fold:!!crossing})
  history.add(p,up,.26,.05+smooth(zoom,.2,.88)*.25)
 }
}
// A closer orbit keeps the model centred as its local horizon turns.
let inspecting=false,azimuth=-1.18,tilt=.33,magnification=1
function inspect(show){
 if(show&&(walking||crossing||!playing))return
 inspecting=show
 $('#liner').setAttribute('aria-pressed',String(show))
 if(show){
  azimuth=-1.18;tilt=.33;magnification=1
  sky=false;tips=0
 }
}
function modelView(){
 const aspect=W/H
 camera.clearViewOffset()
 camera.fov=38;camera.updateProjectionMatrix()
 const target=hero.position.clone().addScaledVector(up,hero.userData.height*.49)
 const distance=Math.max(hero.userData.height*2.24,captain.spec.hull.length*1.07,captain.spec.hull.length*1.94/aspect)*magnification
 const horizontal=f.clone().applyAxisAngle(up,azimuth)
 camera.position.copy(target).addScaledVector(horizontal,distance*Math.cos(tilt)).addScaledVector(up,distance*Math.sin(tilt))
 camera.up.copy(up)
 camera.lookAt(target)
}
function zoomBy(amount){
 if(inspecting)magnification=clamp(magnification+amount,.65,1.87)
 else if(playing&&!walking)wantZoom=clamp(wantZoom+amount,0,1)
}
function positionCamera(dt){
 if(inspecting){modelView();return}
 if(walking){onFoot();return}
 const portrait=W<=H,aspect=W/H
 const radius=portrait?Math.min(.22,aspect*.414):Math.min(.396,aspect*.26)
 const dist=101*Math.sqrt(1+1/Math.pow(2*radius*Math.tan(22*D),2))
 const g=globe(orbitX,orbitY)
 const titleCam=g.clone().multiplyScalar(dist)
 const titleUp=Y.clone().applyAxisAngle(g,.20)
 const k=smooth(blend,0,1)
 const cx=portrait?0:.168,cy=portrait?-.217:-.007
 stand.visible=blend<.13
 stand.children.slice(1).forEach(base=>base.visible=!portrait)
 stand.quaternion.setFromUnitVectors(V(0,0,1),g)
 zoom=mix(zoom,wantZoom,1-Math.exp(-5*dt))
 if(!dragging&&free<=0){
  yaw*=Math.exp(-3*dt);pitch*=Math.exp(-3*dt)
 }
 free-=dt
 const pull=crossing?smooth(Math.min(crossing.t,1-crossing.t),0,.22):0
 // Cut across the stacks and cabin roof so no zoom setting can park inside one.
 const range=mix(zoom,.128,pull),inside=range<helmZoom
 const z=inside?0:Math.max(.112,range)
 camera.fov=mix(44,inside?64+clamp((1.18-aspect)*46,0,48):64,k)
 camera.setViewOffset(W,H,-W*cx*(1-k),-H*cy*(1-k),W,H)
 let dir=f.clone().applyAxisAngle(up,-yaw*(1-smooth(z,.69,.94)))
 const right=V().crossVectors(dir,up).normalize()
 const highView=smooth(z,.69,.94)
 let elevation=clamp(.136+.165*smooth(z,0,.19)+1.04*smooth(z,.19,.61)+.23*smooth(z,.58,.84)+pitch*(1-highView),-1.54,1.66)
 const behind=mix(3.3+(1-Math.exp(-z*7))*12.6,6.7,pull)
 const high=sea?Math.min(76,1.1+z*10+Math.pow(z,2.4)*65):1.1+z*10+Math.pow(z,3.3)*136
 const eye=p.clone().addScaledVector(up,high).addScaledVector(dir,-behind*(1-z))

 if(inside){
  elevation+=.105
  eye.copy(hero.localToWorld(captain.helm.eye.clone()))
 }
 if(sea)elevation-=(inside?.046:.19)*(1-smooth(z,.22,.52))*(1-pull)
 if(sky)elevation=-1.32
 const look=dir.clone().multiplyScalar(Math.cos(elevation)).addScaledVector(up,-Math.sin(elevation))
 const aim=V().crossVectors(right,look)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,aim,look.negate()))
 if(highView>0){
  const tilt=new T.Quaternion().setFromAxisAngle(right,-pitch*highView)
  const pan=new T.Quaternion().setFromAxisAngle(f,-yaw*highView)
  const rot=pan.multiply(tilt)
  eye.applyQuaternion(rot)
  q.premultiply(rot)
 }
 camera.position.copy(titleCam).lerp(eye,k)
 camera.up.copy(titleUp)
 camera.lookAt(0,0,0)
 camera.quaternion.slerp(q,k)
 const aboard=inside?k:0
 camera.rotateZ(hero.userData.motion.values[2]*.52*aboard)
 camera.rotateX(hero.userData.motion.values[1]*.48*aboard)
}
const logbook=journal()
let walking=null
function landing(){
 if(!playing||crossing||Math.abs(speed)>.15||captain.body.drift.length()>.18)return
 return ports.find(t=>t.i===sea&&n.distanceTo(t.n)*R[sea]<11.6)
}
function ashore(){
 const port=landing()
 if(!walking&&!port)return
 inspect(false)
 logbook.cut()
 if(walking){
  walking=null
  logbook.save()
 }else{
  speed=0;steer=0;nearby=null
  captain.body.spin=0;captain.body.drift.setScalar(0)
  walking=walker(port)
  logbook.visit(port.name,sea,captain.spec.name,'Landfall')
 }
 document.body.classList.toggle('walking',!!walking)
 sky=false;yaw=pitch=0;tips=0
}
function stroll(dt){
 const step=metal=>{
  if(audio?.state==='running')soundscape.footstep(metal)
 }
 walking.advance(dt,keys,step)
 yaw+=dt*1.65*(Number(!!keys.KeyD)-Number(!!keys.KeyA))
 if(walking.label===walking.port.walk.name)logbook.visit(walking.label,sea,captain.spec.name,'Causeway')
 if(walking.arrived)logbook.visit(walking.arrived.name,sea,captain.spec.name,'Landfall')
}
function onFoot(){
 const {eye,up,dir}=walking
 camera.clearViewOffset()
 camera.fov=69;camera.updateProjectionMatrix()
 camera.position.copy(eye)
 camera.up.copy(up)
 const look=dir.clone().applyAxisAngle(up,-yaw)
 const right=V().crossVectors(look,up).normalize()
 look.applyAxisAngle(right,-clamp(.105+pitch,-1.23,1.24))
 camera.lookAt(eye.clone().add(look))
}
function anchor(){
 if(crossing||walking)return
 if(speed){lastSpeed=speed;speed=0}else speed=lastSpeed||6
}
function cycle(){
 if(walking)return
 if(inspecting){inspect(false);return}
 if(sea&&wantZoom>=.07&&wantZoom<.45&&!sky){
  sky=true;yaw=pitch=0;return
 }
 sky=false
 wantZoom=wantZoom<.07?.23:wantZoom<.45?.62:wantZoom<.85?1:0
 yaw=pitch=0
}
function heading(normal,dir,side=sea){
 return Math.atan2(dir.dot(east(normal))*(side?-1:1),dir.dot(tangent(normal,Y)))
}
function atHelm(){
 return playing&&!walking&&!inspecting&&!crossing&&blend>.97&&zoom<helmZoom&&!sky
}
function updateHud(){
 document.body.classList.toggle('at-helm',atHelm())
 const port=landing()
 $('#ashore').hidden=!walking&&!port
 $('#ashore').textContent=walking?'Return to '+captain.spec.name+' · E':'Go ashore · E'
 const showCompass=(n,f)=>{
 const [a,b]=xy(n)
 const h=(Math.round(heading(n,f)/D)+360)%360
 $('#card').setAttribute('transform','rotate('+(-h)+')')
 $('#bearing strong').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8]+' '+String(h).padStart(3,'0')+'°'
 $('#coords').textContent=Math.abs(b).toFixed(1)+'° '+(b>0?'N':'S')+'   '+Math.abs(a).toFixed(1)+'° '+(a>0?'E':'W')
 }
 showCompass(walking?.n??n,walking?walking.dir.clone().applyAxisAngle(walking.up,-yaw):f)
 $('#speed').textContent=walking?'On foot':speed.toFixed(1)+' kn'
 $('#sea').textContent=crossing?'The fold':sea?'Inner sea':'Outer sea'
 const near=port||ports.find(t=>t.i===sea&&n.distanceTo(t.n)<.09)
 $('#prompt').textContent=walking?walking.label:near?(speed===0?'Moored at ':'')+near.name:''
 nearby=closest()
 const boarding=$('#board')
 boarding.hidden=!nearby
 if(nearby){
  const destination=ports[nearby.sign>0?nearby.spec.to:nearby.spec.from]
  $('#boardName').textContent='Board '+nearby.spec.name
  $('#destination').textContent=nearby.spec.cargo+' · '+destination.name
 }
 $('#horn').classList.toggle('calling',clock.value-hornTime<1.3)
 $('#tips').style.opacity=tips>0&&!nearby&&!port?1:0
}
function enter(){
 hours.open(false)
 if(!ready)return
 playing=true;started=true;tips=9
 document.body.classList.add('playing')
}
function home(){
 inspect(false)
 if(walking)ashore()
 logbook.save()
 hours.open(false)
 playing=false;orbitX=orbitY=0
 document.body.classList.remove('playing','hidden')
}
$('#liner').onclick=()=>inspect(!inspecting)
$('#ashore').onclick=ashore
$('#log').onclick=()=>{hours.open(false);paused=true;logbook.open(sea)}
$('#shut').onclick=()=>$('#journal').close()
$('#journal').onclose=()=>paused=false
$('#home').onclick=home;$('#play').onclick=enter
$('#board').onclick=()=>embark(nearby)
$('#horn').onclick=hail
$('#view').onclick=cycle;$('#anchor').onclick=anchor
$('#plus').onclick=()=>{sky=false;zoomBy(-.16)}
$('#minus').onclick=()=>{sky=false;zoomBy(.16)}
$('#help').onclick=()=>{paused=true;$('dialog').showModal()}
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclose=()=>paused=false
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.clientX<$('dialog').getBoundingClientRect().left)$('dialog').close()}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
const keycode=e=>({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'})[e.code]||e.code
window.addEventListener('keydown',e=>{
 if(paused){
  if(e.code==='KeyJ'&&$('#journal').open&&!e.repeat)$('#journal').close()
  return
 }
 if(e.code==='KeyT'&&!e.repeat){hours.open($('#hours').hidden);return}
 if(e.code==='Escape'&&!$('#hours').hidden){hours.open(false);return}
 if(e.target.id==='hourSlider'&&e.code.startsWith('Arrow'))return
 if(e.target.closest('#hours')&&['Enter','Space'].includes(e.code))return
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyM')soundButton.click()
 if(e.code==='KeyG')$('#help').click()
 if(!playing){if(e.code==='Enter'||e.code==='Space')enter();return}
 if(e.code==='KeyJ')$('#log').click()
 if(e.code==='KeyE')ashore()
 if(e.code==='KeyV')inspect(!inspecting)
 if(e.code==='Digit1'&&!walking){inspect(false);sky=false;wantZoom=yaw=pitch=0}
 if(e.code==='KeyB')embark(nearby)
 if(e.code==='KeyF')hail()
 if(e.code==='KeyC')cycle()
 if(e.code==='Space')anchor()
 if(e.code==='KeyH'){hours.open(false);document.body.classList.toggle('hidden')}
 if(e.code==='Escape'){if(inspecting)inspect(false);else home()}
 keys[keycode(e)]=true
})
window.addEventListener('keyup',e=>keys[keycode(e)]=false)
window.addEventListener('blur',()=>{grip=null;for(const k in keys)keys[k]=false})
for(let btn of document.querySelectorAll('[data-key]')){
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys[btn.dataset.key]=true;btn.classList.add('down')}
 btn.onlostpointercapture=()=>{keys[btn.dataset.key]=false;btn.classList.remove('down')}
}
canvas.onwheel=e=>{
 sky=false
 zoomBy(e.deltaY*.00083)
}
// Resolve input on the moving, tilted instrument planes in ship coordinates.
const raycaster=new T.Raycaster(),facePlane=new T.Plane(V(0,0,1),0)
function localHit(obj){
 const ray=raycaster.ray.clone().applyMatrix4(obj.matrixWorld.clone().invert())
 return ray.direction.z<0?ray.intersectPlane(facePlane,V()):null
}
function station(e){
 if(!atHelm()||paused)return
 raycaster.setFromCamera({x:2*e.x/W-1,y:1-2*e.y/H},camera)
 const {clock,lever,log}=captain.helm
 const on=(obj,r)=>localHit(obj)?.length()<=r
 if(on(wheel,.19))return 'wheel'
 if(on(log,.083)||on(lever,.112))return 'engine'
 if(on(clock,.054))return 'time'
}
function handleDrag(e){
 if(grip.kind==='engine'){
  grip.value=clamp((grip.y-e.y)/Math.min(H*.14,98),-1,1)
 }else{
  const a=Math.atan2(e.y-grip.cy,e.x-grip.cx),delta=a-grip.angle
  grip.value=clamp(grip.value+Math.atan2(Math.sin(delta),Math.cos(delta))/1.7,-1,1)
  grip.angle=a
 }
}
let pressed=null
function pickVessel(e){
 if(playing||!ready||blend>0)return null
 const point=new T.Vector2(e.x,e.y)
 let best=22,picked=null
 for(const v of fleet){
  if(v===captain||v.pose.fold||v.pose.i!==0)continue
  if(v.pose.n.dot(camera.position)<101)continue
  const screen=v.boat.position.clone().project(camera)
  const d=point.distanceTo(new T.Vector2(W*(1+screen.x)/2,H*(1-screen.y)/2))
  if(d<best){best=d;picked=v}
 }
 return picked
}
canvas.onpointerup=e=>{
 const match=pressed&&Math.hypot(e.x-pressed.x,e.y-pressed.y)<7
 if(match)embark(pressed.v)
 pressed=null
}
const touches=new Map()
const distance=()=>{let [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 const kind=touches.size?null:station(e)
 if(kind==='time'){e.stopPropagation();document.body.classList.remove('hidden');hours.open($('#hours').hidden);return}
 grip=null
 if(kind){
  const hub=wheel.getWorldPosition(V()).project(camera)
  const cx=(hub.x+1)*W/2,cy=(1-hub.y)*H/2
  grip={kind,id:e.pointerId,value:kind==='wheel'?steer:0,cx,cy,angle:Math.atan2(e.y-cy,e.x-cx),y:e.y}
 }
 pressed=touches.size?null:{x:e.x,y:e.y,v:pickVessel(e)}
 canvas.setPointerCapture(e.pointerId);dragging=true
 touches.set(e.pointerId,e)
}
canvas.onlostpointercapture=e=>{
 if(grip?.id===e.pointerId)grip=null
 touches.delete(e.pointerId);dragging=touches.size>0;free=zoom>.71?4:1.5}
canvas.onpointermove=e=>{
 const prev=touches.get(e.pointerId)
 if(!prev){
  const v=pickVessel(e),kind=station(e)
  if(kind){
   canvas.style.cursor=kind==='wheel'?'grab':kind==='engine'?'ns-resize':'pointer'
   canvas.title={wheel:'Drag to turn',engine:'Drag up or down for speed',time:'Set local time'}[kind]
   return
  }
  canvas.style.cursor=v?'pointer':''
  canvas.title=v?'Board S.S. '+v.spec.name:''
  return
 }
 sky=false
 const diff=touches.size===2?distance():0
 touches.set(e.pointerId,e)
 let dx=e.x-prev.x,dy=e.y-prev.y
 if(grip?.id===e.pointerId)handleDrag(e)
 else if(!playing){
  orbitX-=dx*.19;orbitY=clamp(orbitY+dy*.19,-85,85)
 }else if(diff>0&&!walking)zoomBy((diff-distance())*.003)
 else if(inspecting){
  azimuth-=dx*.008
  tilt=clamp(tilt+dy*.006,.055,1.49)
 }
 else{
  yaw-=dx*.006
  pitch=clamp(pitch-dy*.005,-1.75,zoom>.7?1.75:1.25)
 }
}
let audio,soundscape
const soundButton=$('#sound')
soundButton.onclick=async()=>{
 if(!audio){
  audio=new AudioContext()
  soundscape=createSound(audio)
  audio.onstatechange=()=>soundButton.setAttribute('aria-pressed',audio.state==='running')
  await audio.resume()
 }else if(audio.state==='running')await audio.suspend()
 else await audio.resume()
 soundButton.setAttribute('aria-pressed',audio.state==='running')
}
function mixSound(){
 if(audio?.state!=='running')return
 const right=V(1,0,0).applyQuaternion(camera.quaternion)
 const look=V(0,0,-1).applyQuaternion(camera.quaternion)
 let port=0,pan=0
 for(const mooring of ports){
  if(mooring.i!==sea)continue
  const delta=mooring.p.position.clone().sub(walking?.eye??p)
  const volume=1-smooth(delta.length(),4,32)
  if(volume>port){
   port=volume
   pan=right.dot(delta.normalize())
  }
 }
 const passage=crossing?crossing.t:0
 const inside=sea?1-passage:passage
 soundscape.update({
  near:blend*(inspecting?1:1-smooth(zoom,.07,.87)),
  bridge:walking||inspecting?0:1-smooth(zoom,0,.25),
  speed,steer,inside:inside*blend,fold:Math.sin(passage*PI)*blend,port,pan,
  sun:smooth(-look.dot(camera.position.clone().normalize()),.15,1)
 })
}
let last=performance.now()
function frame(time){
 const dt=Math.min((time-last)*.001,.22);last=time
 if(!paused){
  clock.value+=dt
  blend=clamp(blend+dt*(playing?.52:-.75),0,1)
  tips-=dt
  const steps=Math.max(1,Math.ceil(dt*90))
  for(let j=0;j<steps;j++)simulate(dt/steps)
  if(!started){up.copy(n);p.copy(n).multiplyScalar(100)}
  if(walking)stroll(dt)
  if(playing&&!crossing)logbook.record(walking?.eye??p,sea,captain.id,clock.value,!!walking)
  const scale=inspecting?1:2.15-1.15*smooth(blend,.15,.9)+smooth(zoom,.55,1)*blend*.82
  const hull=captain.spec.hull
  vessel.waterline.value.set(hull.half*scale,hull.width*scale,hull.entry,hull.transom)
  vessel.shipAxis.value.copy(f)
  vessel.shipPosition.value.copy(p)
  vessel.shipHeading.value.copy(f).multiplyScalar(speed<0?-1:1)
  vessel.vesselSpeed.value=blend*smooth(Math.abs(speed),0,5)
  setBoat(hero,p,up,f,scale,dt,speed)
  if(!started||(!crossing&&speed>0))foam(bow,p,up,f,scale,captain.spec.hull)
  const wakeWidth=.05+.28*smooth(zoom,.2,.9)
  history.obj.material.opacity=.16+.79*smooth(zoom,.1,.65)
  if(Math.abs((history.width??0)-wakeWidth)>.002){history.update(wakeWidth);history.width=wakeWidth}
  for(const w of bow)w.obj.visible=!started||(!crossing&&speed>0)
  updateFleet(clock.value,dt)
  encounters(dt,playing&&!walking,sea,n,f,speed,zoom,crossing,point=>{
   const delta=point.clone().sub(p)
   const volume=.6*(1-smooth(delta.length(),10,43))
   if(audio?.state==='running')soundscape.breathing(delta.normalize().dot(V(1,0,0).applyQuaternion(camera.quaternion)),volume)
  })
  for(let m of mills){m.rotation.x-=dt*(.56+.24*Math.sin(clock.value*.27));m.position.y=1.09+.072*Math.sin(clock.value*.97)}
  sun.rotation.y+=dt*.22;motes.rotation.y+=dt*.004
  positionCamera(dt)
  hours.advance(dt,playing?sea:0)
  for(const v of fleet){
   const r2=camera.position.distanceToSquared(v.boat.position)
   v.boat.userData.detail.visible=r2<35*35
   v.helm.detail.visible=r2<13*13
   if(v.helm.detail.visible){
    const own=v===captain
    const course=own?heading(n,f):heading(v.pose.n,v.pose.f,v.pose.i)
    v.helm.update(course,own?speed:v.velocity,hours.hours[own?sea:v.pose.i],own?steer:0,own&&atHelm()?W/H:1)
   }
  }
  if(!atHelm())grip=null
  renderHours(hours.hours,walking?.n??n,sea,crossing,blend,walking||inspecting?0:zoom)
  mixSound()
  if(playing)updateHud()
  const reduce=software&&(playing||dragging)
  if(lowRes!==reduce){lowRes=reduce;resize()}
  visibility(camera,sea,!!crossing||blend<1&&sea===1,walking?.n??n)
  renderer.render(scene,camera)
 }
 requestAnimationFrame(frame)
}
async function init(){
 await makeAtlas(world)
 charts.harbours.forEach(args=>port(world,...args))
 makeFleet()
 footways(world,ports)
 for(let j=0;j<13;j++){
  const n=globe(3+j*1.27,1+j*.59+Math.sin(j*.38)*1.24)
  const t=n.multiplyScalar(100.52)
  ball(world,hot,...t.toArray(),.219)
  glow(world,...t.toArray(),3.7)
 }
 renderHours=lightWorld({renderer,scene,world,clock,camera,sun,light,ambient,blue,motes,ports,software,ships:fleet.map(v=>v.boat)})
 encounters=bestiary(world,ports)
 frame(performance.now())
 document.body.classList.add('ready')
 ready=true;$('#play').disabled=false
}
init()
