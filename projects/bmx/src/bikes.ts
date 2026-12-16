import * as T from 'three'
import { canvas, dark, instanced, kits, mat, Model, pose, rodMatrix, skins, steel, white, type Tint, type V } from './model.ts'
import { type Race,type Rider } from './race.ts'
import { bend, cantera, clamp, ground, level, LIP, nearest, point, signed, smooth, TIRE, wheelPair,fitAxles } from './track.ts'

const tire='#18191c',silver='#bbc2be'
const lerpBack=(a:number,b:number)=>a+(b-a)*.606
// Plate identity is independent of the grid position and of the camera.
const styles=Array.from({length:100},(_,id)=>{
  const family=Math.floor(id/kits.length),main=kits[id%kits.length]
  const accent=kits[(id*7+4+family)%kits.length]
  const trim=[2,8,9].includes(id%kits.length)?'#202841':family>=4?'#ffcf52':white
  const helmet=id%5===1?white:id%4===0?accent:main
  return {main,accent,trim,helmet,pattern:(family+2)%4,frame:id%4?accent:'#e8ede5'}
})
export const kitStyle=(id:number)=>styles[id]
function wheel(detail:boolean){
  const g=new Model(),n=detail?32:12
  g.add(new T.TorusGeometry(.233,.028,detail?8:4,n),new T.Matrix4(),tire)
  g.add(new T.TorusGeometry(.202,.012,4,n),new T.Matrix4(),detail?steel:'#7d8586')
  if(detail){
    g.cyl([0,0,0],.023,.102,silver,Math.PI/2)
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14
      g.rod([.018*Math.cos(a+.48),.018*Math.sin(a+.48),i%2?.035:-.035],[.2*Math.cos(a),.2*Math.sin(a),0],.0036,silver)
      g.box([.26*Math.cos(a),.26*Math.sin(a),0],[.005,.025,.041],'#28282b',0,0,a)
    }
    g.box([.205,0,0],[.023,.04,.023],white)
  }
  return g.geometry()
}
function frame(detail:boolean){
  const m=new Model(), bb:V=[-.085,.022,0],neck:V=[.327,.395,0],post:V=[-.22,.385,0]
  m.rod(bb,neck,.06,white).rod(bb,post,.037,white).rod(neck,post,.045,white)
  m.rod([.355,.32,0],[.297,.481,0],.067,white)
  for(const side of [-1,1]){
    const end:V=[-.51,0,.055*side]
    m.rod(end,bb,.032,white).rod(end,post,.027,white)
  }
  if(detail)m.rod([-.32,.384,0],[-.24,.384,0],.052,white)
  return m.geometry()
}
function fittings(detail:boolean){
  const g=new Model()
  g.rod([-.22,.38,0],[-.247,.48,0],.027,steel)
  g.sphere([-.25,.498,0],[.212,.054,.139],tire,0,0,.06)
  g.cyl([-.085,.022,.066],.08,.016,steel,Math.PI/2)
  if(detail){
    g.cyl([-.51,0,.063],.034,.015,dark,Math.PI/2)
    g.cyl([-.085,.022,.078],.065,.01,dark,Math.PI/2)
    for(const sign of [-1,1])g.rod([-.51,.035*sign,.07],[-.085,.022+.08*sign,.07],.009,'#443935')
    g.rod([-.033,.078,.015],[.098,.196,.015],.046,white)
  }
  return g.geometry()
}
function transmission(){
  const gear=new Model()
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5
    gear.rod([0,0,.085],[.068*Math.cos(a),.068*Math.sin(a),.085],.013,steel)
    gear.cyl([.052*Math.cos(a),.052*Math.sin(a),.09],.006,.008,silver,Math.PI/2)
  }
  gear.cyl([0,0,0],.023,.212,dark,Math.PI/2)
  return gear.geometry()
}
const pedal=new Model().box([0,0,0],[.103,.018,.114],tire).box([0,-.005,0],[.077,.017,.117],steel)
  .box([.041,.009,0],[.014,.008,.106],dark).box([-.041,.009,0],[.014,.008,.106],dark).geometry()
function fork(){
  const m=new Model()
  for(const side of [-1,1]){
    m.rod([0,0,.052*side],[-.158,.35,.041*side],.033,dark)
    m.rod([-.14,.524,.095*side],[-.17,.702,.21*side],.024,silver)
    m.rod([-.17,.702,.21*side],[-.19,.712,.357*side],.035,tire)
  }
  m.rod([-.158,.35,0],[-.222,.518,0],.041,dark)
    .rod([-.222,.518,0],[-.14,.524,0],.055,steel)
    .rod([-.14,.524,-.12],[-.14,.524,.12],.024,silver)
    .rod([-.155,.597,-.143],[-.155,.597,.143],.023,dark)
  m.box([-.114,.554,0],[.028,.195,.251],white,0,0,.23)
  return m.geometry()
}
function helmet(){
  const m=new Model()
  m.add(new T.SphereGeometry(.5,16,10),pose([0,.028,0],[.316,.301,.297]),white)
  m.box([.137,.112,0],[.206,.018,.247],white,0,0,.10)
  m.box([.183,.107,0],[.116,.007,.237],dark,0,0,.10)
  for(const sign of [-1,1]){
    m.rod([-.024,.001,.116*sign],[.168,-.084,.075*sign],.064,white)
  }
  m.box([.174,-.079,0],[.06,.075,.164],white,0,0,-.38)
  m.box([.206,-.087,0],[.008,.031,.096],dark,0,0,-.38)
  return m.geometry()
}
const goggles=new Model().sphere([.111,.027,0],[.144,.135,.25],'#232632')
  .box([.181,.048,0],[.016,.066,.174],'#6a8993',0,0,-.1)
  .sphere([.132,-.04,0],[.116,.099,.175],'#392c23').geometry()
const lens=new Model().box([.19,.06,0],[.006,.013,.131],'#badadc').box([.132,.095,0],[.185,.01,.204],tire)
  .box([.19,.044,.05],[.006,.03,.009],'#a9c4c9',.61).box([.19,.044,.027],[.006,.03,.004],'#a9c4c9',.61).geometry()
function helmetTrim(pattern:number){
  const g=new Model()
  for(const sign of [-1,1]){
    g.sphere([-.023,.013,.148*sign],[.058,.058,.01],dark)
    g.sphere([-.023,.013,.155*sign],[.031,.031,.009],white)
    g.box([-.063,.043,.134*sign],[.103,.021,.011],white,0,-sign*.42,-.18)
    g.box([.113,-.062,.098*sign],[.093,.016,.027],dark,0,sign*.44,-.4)
  }
  // Follow the crown from the nape to the visor. Pairs of inset bands echo
  // the stripes of the paddock, while a transverse stripe breaks up twins.
  const bands=pattern===1?[-.03,.03]:[0]
  for(const side of bands)for(let k=0;k<14;k++){
    const a=k/13*2.24-.23,skew=pattern===1||pattern===3?.16:0
    const z=side+skew*.18*Math.cos(a),r=Math.sqrt(1-(z/.149)**2)
    if(pattern===0){
      const angle=.22+k*.21
      g.box([-.156*Math.cos(angle),.059,.147*Math.sin(angle)],[.009,.055,.037],white,0,angle)
      g.box([-.156*Math.cos(angle),.059,-.147*Math.sin(angle)],[.009,.055,.037],white,0,-angle)
    }else{
      g.box([-.158*r*Math.cos(a),.028+.151*r*Math.sin(a),z],[.007,.032,pattern===1?.024:.049],white,0,skew,-a)
    }
  }
  return g.geometry()
}
const shoes=new Model().sphere([.017,.063,0],[.262,.111,.109],'#e9e3d4')
  .box([.02,.027,0],[.233,.032,.104],tire).box([-.005,.111,0],[.135,.036,.099],dark).geometry()
const sphere=new T.SphereGeometry(.5,10,7),limb=new T.CylinderGeometry(.56,.436,1,9),cylinder=new T.CylinderGeometry(.5,.5,1,7)
const distant=new T.IcosahedronGeometry(.5,0),thin=new T.CylinderGeometry(.55,.435,1,5,1,true)
function jerseys(){
  const profile=[[.49,-.51],[.5,-.43],[.455,-.34],[.44,-.22],[.47,.03],[.56,.25],[.6,.41],[.5,.51]]
  const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),12)
  g.scale(.74,1,1)
  const offsets=new T.InstancedBufferAttribute(new Float32Array(200),2)
  g.setAttribute('fabricCell',offsets)
  const map=canvas(1000,1000,c=>{
    for(let id=0;id<100;id++){
      const {main,accent,trim,pattern}=kitStyle(id)
      offsets.setXY(id,id%10,9-Math.floor(id/10))
      c.save();c.translate(id%10*100,Math.floor(id/10)*100)
      c.fillStyle=main;c.fillRect(0,0,100,100)
      c.fillStyle=accent;c.fillRect(0,0,100,14);c.fillRect(0,91,100,9)
      c.fillStyle=trim
      if(pattern===0)c.fillRect(0,19,100,10)
      if(pattern===2){c.fillRect(20,0,8,91);c.fillRect(70,0,8,91)}
      if(pattern===1||pattern===3)for(let j=0;j<2;j++){
        c.save();c.translate(j*50,25);c.rotate(-.29)
        c.fillRect(-5,0,54,pattern===1?4:10)
        if(pattern===1)c.fillRect(-5,8,54,4)
        c.restore()
      }
      c.fillRect(0,91,100,2);c.fillStyle='rgba(27,36,45,.14)'
      for(let x=0;x<100;x+=3)c.fillRect(x,0,1,100)
      c.restore()
    }
  },false)
  const m=new T.MeshStandardMaterial({map,roughness:.9})
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 fabricCell;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv*.94+.03+fabricCell)*.1;')
  }
  return {g,m}
}
const center=new T.Vector3(),perp=new T.Vector3(),axis=new T.Vector3()
function joint(a:V,b:V,len:number,bias:number,side:number):V {
  center.fromArray(a);axis.fromArray(b).sub(center)
  const length=axis.length()
  center.addScaledVector(axis,.5)
  perp.set(-axis.y*bias,axis.x*bias,side*.135).normalize()
  center.addScaledVector(perp,Math.sqrt(Math.max(.002,len*len-length*length*.25)))
  return center.toArray()
}
const palette=new T.Color(),transform=new T.Matrix4()
class Pool {
  mesh:T.InstancedMesh
  constructor(group:T.Object3D,geo:T.BufferGeometry,material:T.Material,n:number,cast=true){
    this.mesh=instanced(group,geo,material,n,cast)
    this.mesh.frustumCulled=false;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.mesh.count=0
  }
  push(base:T.Matrix4,local:T.Matrix4|null,c:Tint='#ffffff'){
    const o=this.mesh,id=o.count++
    o.setMatrixAt(id,local?transform.multiplyMatrices(base,local):base)
    o.setColorAt(id,palette.set(c))
  }
  flush(){
    const o=this.mesh
    o.visible=!!o.count
    o.instanceMatrix.needsUpdate=true
    if(o.instanceColor)o.instanceColor.needsUpdate=true
  }
}
export type Subject={id:number,eye:T.Vector3,heading:T.Vector3,feet:T.Vector3,angle:number,detail:boolean,pixels:number}
type Frame=Subject & {s:number,d:number,steer:number,pitch:number,roll:number,falling:number,remount:number}
const screen=new T.Vector3()
function numberPlate(){
  const g=new T.PlaneGeometry(.231,.178),uvs=new Float32Array(400)
  const attr=new T.InstancedBufferAttribute(uvs,2);g.setAttribute('cell',attr)
  const map=canvas(1024,1024,c=>{
    c.fillStyle='#fff8e2';c.fillRect(0,0,1024,1024);c.fillStyle='#18191c';c.textAlign='center';c.textBaseline='middle'
    c.font='italic 900 86px Arial'
    for(let i=0;i<100;i++)c.fillText(String(i+1).padStart(2,'0'),(i%10+.5)*102.4,(Math.floor(i/10)+.55)*102.4,95)
  },false)
  const m=new T.MeshStandardMaterial({map})
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 cell;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv+cell)*0.1;')
  }
  return {g,m,attr}
}
export class Bikes {
  subjects:Frame[]=Array.from({length:100},(_,id)=>({id,eye:new T.Vector3(),feet:new T.Vector3(),heading:new T.Vector3(),
    angle:0,s:0,d:0,steer:0,pitch:0,roll:0,falling:0,remount:0,detail:false,pixels:0}))
  private prepared=false
  pools:Pool[]=[]
  parts:Record<string,Pool>={}
  plate=numberPlate()
  constructor(group:T.Object3D){
    const standard=new T.MeshStandardMaterial({roughness:.79}),finish=mat(.53,.12),metal=mat(.42,.32)
    const add=(id:string,geo:T.BufferGeometry,m:T.Material=standard,num=100,cast=true)=>{
      const p=new Pool(group,geo,m,num,cast);this.parts[id]=p;this.pools.push(p)
    }
    for(const detail of [true,false]){
      const k=detail?'Near':'Far'
      add('wheel'+k,wheel(detail),finish,200)
      add('frame'+k,frame(detail),metal)
      add('fit'+k,fittings(detail),finish)
    }
    add('fork',fork(),metal);add('shell',helmet(),finish);add('goggles',goggles,finish);add('lens',lens,metal)
    const jersey=jerseys()
    add('body',jersey.g,jersey.m)
    add('limb',limb,standard,1800);add('round',sphere,standard,1600)
    add('lowLimb',thin,standard,800);add('lowBall',distant,standard,1300)
    for(let k=0;k<4;k++)add('trim'+k,helmetTrim(k),finish,100,false)
    add('transmission',transmission(),metal,100,false);add('pedal',pedal,metal,200,false)
    add('shortFork',new Model().rod([0,0,0],[-.18,.7,0],.059,dark).rod([-.18,.7,-.33],[-.18,.7,.33],.044,dark).box([-.111,.56,0],[.03,.21,.26],white).geometry(),finish)
    add('crank',cylinder,standard,200);add('shoe',shoes,finish,200)
    add('plate',this.plate.g,this.plate.m,200,false)
    const shadow=canvas(128,64,ctx=>{
      const radial=ctx.createRadialGradient(64,32,3,64,32,62)
      radial.addColorStop(0,'rgba(45,16,9,.58)');radial.addColorStop(.5,'rgba(42,18,9,.21)');radial.addColorStop(1,'rgba(55,33,13,0)')
      ctx.fillStyle=radial;ctx.fillRect(0,0,128,64)
    },false)
    add('contact',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),200,false)
  }
  // Resolve support once. The director consumes these exact anchors before
  // selecting the lens and determining which visible riders need a near rig.
  prepare(race:Race,alpha:number){
    for(const r of race.riders)this.anchor(r,alpha)
    this.prepared=true
  }
  private anchor(r:Rider,k:number){
    const o=r.prev
    const lerp=(a:number,b:number)=>a+(b-a)*k
    const s=lerp(o.s,r.s),d=lerp(o.d,r.d),y=lerp(o.y,r.y),angle=point(s,d)
    const steer=lerp(o.steer,r.steer),heading=angle.angle+steer
    const falling=r.fall?smooth(0,.45,r.fall)*smooth(r.downTime-.25,r.downTime-1.26,r.fall):0
    const remount=r.fall?smooth(r.downTime-1.28,r.downTime-.70,r.fall)*smooth(r.downTime,r.downTime-.48,r.fall):0
    const bank=falling?Math.atan((level(s,d+.4)-level(s,d-.4))/.8):0
    const roll=lerp(o.lean,r.lean)*(1-falling)+(r.side*1.275-bank)*falling+r.slip*.068*Math.sin(18*r.fall+r.s*1.5)
    const rawPitch=lerp(o.pitch,r.pitch)
    const fit=r.air||r.fall?{y,pitch:rawPitch}:fitAxles(s,d,steer,rawPitch)
    const pitch=fit.pitch
    const ramp=signed(s-LIP)
    const boards=cantera?d<=-1?.012*smooth(-19,-17,ramp)*smooth(-1,-2,ramp):0
      :smooth(-.47,-.24,d)*.014*smooth(-15.2,-14.5,ramp)*smooth(.42,-.42,ramp)
    const h=fit.y+TIRE*Math.cos(roll+bank*falling)/Math.max(.74,Math.cos(pitch))+.054*falling+boards
    const sub=this.subjects[r.id]
    sub.s=s;sub.d=d;sub.steer=steer;sub.pitch=pitch;sub.roll=roll;sub.falling=falling;sub.remount=remount
    sub.feet.set(angle.x,h,angle.z);sub.heading.set(Math.cos(heading),0,Math.sin(heading));sub.angle=heading
    sub.eye.copy(sub.feet).addScaledVector(sub.heading,.08);sub.eye.y+=.76-.61*falling
    if(falling){
      const loc=point(s+falling*(.48+.41*r.limp)*(1-remount),d+r.side*(.51*falling+.195*remount))
      sub.eye.x+=(loc.x-angle.x)*.5;sub.eye.z+=(loc.z-angle.z)*.5
    }
  }
  draw(race:Race,alpha:number,eye:T.Vector3,focus:number,quality:number,camera?:T.Camera){
    if(!this.prepared)this.prepare(race,alpha)
    this.prepared=false
    this.pools.forEach(p=>p.mesh.count=0)
    for(const r of race.riders){
      const sub=this.subjects[r.id]
      if(camera){
        screen.copy(sub.eye).applyMatrix4(camera.matrixWorldInverse)
        const depth=camera.projectionMatrix.elements[15]===1?1:Math.max(.02,-screen.z)
        sub.pixels=360*1.75*camera.projectionMatrix.elements[5]/depth
        screen.applyMatrix4(camera.projectionMatrix)
      }else sub.pixels=1500/Math.max(1,eye.distanceTo(sub.feet))
      const off=camera&&(screen.z>1||screen.z< -1||Math.abs(screen.x)>1.6||Math.abs(screen.y)>1.6)
      sub.detail=r.id===focus||!off&&sub.pixels>(quality?44:77)*(sub.detail?.81:1)
      this.rider(r,alpha,sub)
    }
    this.plate.attr.needsUpdate=true;this.pools.forEach(p=>p.flush())
  }
  private rider(r:Rider,k:number,sub:Frame){
    const p=this.parts,o=r.prev
    const lerp=(a:number,b:number)=>a+(b-a)*k
    const {s,d,steer,pitch,roll,falling,remount,detail,angle:heading}=sub
    const lod=detail?'Near':'Far'
    const root=new T.Matrix4().makeRotationFromEuler(new T.Euler(roll,-heading,pitch,'YZX')).setPosition(sub.feet)
    const stunt=lerp(o.trickAmount,r.trickAmount)
    const table=r.trick==='tabletop'?stunt:0,extension=r.trick==='one-footer'?stunt:0
    const side=r.trickSide
    // Fold the frame toward the rider around the space below the saddle.
    // The upper body stays on its own reference, with hands and feet solving
    // to the rotated hardware, not to the rider's original neutral pose.
    const fold=table?pose([0,.49+.115*table,0],[1,1,1],side*1.22*table,side*.21*table,.1*table)
      .clone().multiply(new T.Matrix4().makeTranslation(0,-.49,0)):null
    const base=fold?root.clone().multiply(fold):root
    const {main,accent,trim,helmet,frame,pattern}=kitStyle(r.id)
    const trousers=r.id%3===0?accent:'#282e38'
    const spin=lerp(o.roll,r.roll),pedals=lerp(o.phase,r.phase)
    const grip=-steer*.65+.04*bend(s)+side*table*.49
    const forkBase=base.clone().multiply(pose([.51,0,0],[1,1,1],0,grip))
    p['frame'+lod].push(base,null,frame);p['fit'+lod].push(base,null)
    if(detail)p.fork.push(forkBase,null)
    else p.shortFork.push(forkBase,null)
    p['wheel'+lod].push(base,pose([-.51,0,0],[1,1,1],0,0,-spin))
    p['wheel'+lod].push(forkBase,pose([0,0,0],[1,1,1],0,0,-spin))
    if(detail){
      p.transmission.push(base,pose([-.085,.022,0],[1,1,1],0,0,-pedals))
      this.plate.attr.setXY(p.plate.mesh.count,r.id%10,9-Math.floor(r.id/10))
      p.plate.push(forkBase,pose([-.094,.558,0],[1,1,1],0,Math.PI/2,.23))
    }
    if(!r.air){
      for(const t of [-.51,.51]){
        const along=t*Math.cos(pitch),x=sub.feet.x+sub.heading.x*along,z=sub.feet.z+sub.heading.z*along
        const a=nearest(x,z)
        p.contact.push(pose([x,level(a.s,a.d)+.019,z],[.67,1,.29],-bend(s)*.18,-heading,pitch),null)
      }
    }
    const air=smooth(0,.19,r.air)
    const prep=(1-air)*smooth(.035,.49,wheelPair(s+1.1+.054*r.v,d).pitch)
    const sprint=clamp(.21+r.charge*.67+prep*.75+air-.15*(r.id%3===0?1:0)+r.impact)
    const compress=r.impact*.17+.028*Math.sin(pedals*2+r.id)*sprint*(1-air)+prep*.106
    let riderBase=root
    if(falling||remount){
      // After release, the rider slides on a separate patch of terrain from the bike.
      const ds=falling*(.48+.41*r.limp)*(1-remount), dd=r.side*(.51*falling+.195*remount)
      const p=point(s+ds,d+dd), slope=wheelPair(s+ds,d+dd)
      const cross=Math.atan((level(s+ds,d+dd+.65)-level(s+ds,d+dd-.65))/1.3)
      const tilt=(r.side*1.518-cross)*falling*(1-.8*remount)
      riderBase=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,-heading-r.side*.21*falling,slope.pitch,'YZX'))
      riderBase.setPosition(p.x,slope.y+TIRE+.056*falling,p.z)
    }
    const toRider=remount?riderBase.clone().invert():null
    const hip:V=[-.226+.09*sprint-.085*air+.03*prep,.586+.154*sprint-compress-.081*air-.095*remount+.041*table,
      .09*Math.sin(roll)-side*(.104*table-.03*extension)]
    const shoulder:V=[hip[0]+.35+.056*sprint+.035*prep+.052*table,hip[1]+.425-.058*sprint-.05*prep-.045*table-.04*r.impact,
      hip[2]*.79-.108*r.side*remount+side*.18*table]
    const head:V=[shoulder[0]+.117,shoulder[1]+.179,shoulder[2]]
    const blob=(pos:V,scale:V,c:Tint)=>(detail?p.round:p.lowBall).push(riderBase,pose(pos,scale),c)
    const bone=(a:V,b:V,size:number,c:Tint)=>(detail?p.limb:p.lowLimb).push(riderBase,rodMatrix(a,b,size),c)
    p.body.push(riderBase,rodMatrix(hip,shoulder,.325))
    blob(hip,[.284,.223,.322],trousers);blob(shoulder,[.256,.217,.403],main)
    blob([shoulder[0]+.028,shoulder[1]+.09,shoulder[2]],[.157,.186,.162],skins[r.id%6])
    const skull=pose(head,[1,1,1],-.16*side*table,steer*1.1+.13*bend(s)-.13*side*table,-.055-pitch*.78-.093*prep)
    if(detail){
      p.shell.push(riderBase,skull,helmet);p.goggles.push(riderBase,skull)
      p.lens.push(riderBase,skull);p['trim'+pattern].push(riderBase,skull,helmet===white?main:trim)
      const theta=Math.atan2(shoulder[0]-hip[0],shoulder[1]-hip[1])
      const number=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,-Math.PI/2,-theta,'ZYX'))
      number.setPosition(lerpBack(hip[0],shoulder[0])-.136*Math.cos(theta),lerpBack(hip[1],shoulder[1])+.136*Math.sin(theta),lerpBack(hip[2],shoulder[2]))
      this.plate.attr.setXY(p.plate.mesh.count,r.id%10,9-Math.floor(r.id/10))
      p.plate.push(riderBase,number)
    }else{
      blob(head,[.39,.38,.367],helmet)
      blob([head[0]+.132,head[1]+.03,head[2]],[.17,.14,.25],dark)
    }
    for(const j of [-1,1]){
      const foot:V=[-.085+j*.165*Math.cos(pedals),.022-j*.165*Math.sin(pedals),.132*j]
      const out=j===side?extension:0
      const sole=.055*Math.sin(pedals)
      if(detail){
        p.crank.push(base,rodMatrix([-.085,.022,.106*j],foot,.029),steel)
        p.pedal.push(base,pose(foot,[1,1,1],0,0,sole))
      }
      if(out){
        foot[0]+=(-.8-foot[0])*out;foot[1]+=(.385-foot[1])*out
        foot[2]+=.473*j*out
      }
      if(fold)new T.Vector3().fromArray(foot).applyMatrix4(fold).toArray(foot)
      foot[0]+=falling*j*.28;foot[1]+=falling*.04;foot[2]+=j*.09*falling
      if(toRider){
        // Keep the supporting foot planted until the other leg is back over the frame.
        const outer=j===r.side
        const plant=smooth(.15,.94,remount)
        const local=new T.Vector3(outer?-.255:.015,0,outer?.217*j:.122*j)
        const fixed=local.applyMatrix4(riderBase)
        fixed.y=ground(fixed.x,fixed.z)+.012
        fixed.applyMatrix4(toRider)
        foot[0]+=(fixed.x-foot[0])*plant
        foot[1]+=(fixed.y-foot[1])*plant
        foot[2]+=(fixed.z-foot[2])*plant
        if(!outer){
          const lift=smooth(r.downTime-.63,r.downTime-.41,r.fall)*smooth(r.downTime-.07,r.downTime-.4,r.fall)
          foot[1]+=lift*.42;foot[0]-=lift*.35
        }
      }
      const thigh:V=[hip[0],hip[1],hip[2]+.1*j]
      const ankle:V=[foot[0]-.04,foot[1]+.104*Math.cos(table*1.22),foot[2]+.104*side*Math.sin(table*1.22)]
      const knee=joint(thigh,ankle,.434,1,j)
      knee[2]+=j*(.033+.075*table)
      bone(thigh,knee,.155,trousers);bone(knee,ankle,.118,trousers)
      blob(knee,[.155,.161,.144],dark)
      if(detail){
        p.shoe.push(riderBase,pose(foot,[1,1,1],side*1.22*table+.16*j*out,side*.21*table-.19*j*out,sole+.1*table-.54*out))
        bone(ankle,[ankle[0]*.75+knee[0]*.25,ankle[1]*.75+knee[1]*.25,ankle[2]*.75+knee[2]*.25],.133,white)
      }else blob(foot,[.255,.133,.138],white)
      const upper:V=[shoulder[0],shoulder[1],shoulder[2]+j*.171]
      const hand:V=[.51-.183*Math.cos(grip)+.303*j*Math.sin(grip)+.19*falling,
        .71-.17*falling,.303*j*Math.cos(grip)+.183*Math.sin(grip)-falling*j*.112]
      if(fold)new T.Vector3().fromArray(hand).applyMatrix4(fold).toArray(hand)
      if(toRider){
        // Grip coordinates belong to the rotating fork. Bring them into the separated torso's space.
        const target=new T.Vector3(-.183,.71,.303*j).applyMatrix4(forkBase).applyMatrix4(toRider)
        const grasp=smooth(r.downTime-1.03,r.downTime-.77,r.fall)
        hand[0]+=(target.x-hand[0])*grasp;hand[1]+=(target.y-hand[1])*grasp;hand[2]+=(target.z-hand[2])*grasp
      }
      const elbow=joint(upper,hand,.294,-1,j)
      elbow[0]+=.041;elbow[2]+=j*(.058-.136*falling+.038*table+.046*prep)
      bone(upper,elbow,.12,main);bone(elbow,hand,.092,r.id%3?accent:dark)
      if(detail){
        const band=(t:number):V=>[upper[0]+(elbow[0]-upper[0])*t,upper[1]+(elbow[1]-upper[1])*t,upper[2]+(elbow[2]-upper[2])*t]
        bone(band(.64),elbow,.122,accent)
        bone(band(.46),band(pattern===1?.535:.625),.129,trim)
        if(pattern===1)bone(band(.598),band(.676),.126,trim)
        const wrist:V=[hand[0]*.83+elbow[0]*.17,hand[1]*.83+elbow[1]*.17,hand[2]*.83+elbow[2]*.17]
        bone(wrist,hand,.099,dark)
        blob(elbow,[.12,.117,.13],dark);blob(hand,[.111,.1,.117],dark)
        blob([hand[0]-.018,hand[1]+.033,hand[2]],[.087,.051,.096],main)
      }
    }
  }
}
