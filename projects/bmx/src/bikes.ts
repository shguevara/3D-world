import * as T from 'three'
import { canvas, dark, instanced, kits, mat, Model, pose, rodMatrix, skins, steel, white, type Tint, type V } from './model.ts'
import { type Race,type Rider } from './race.ts'
import { bend, clamp, ground, level, point, smooth, TIRE, wheelPair,fitAxles } from './track.ts'

const tire='#18191c',silver='#bbc2be'
const lerpBack=(a:number,b:number)=>a+(b-a)*.606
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
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;g.rod([-.085,.022,.085],[-.085+.068*Math.cos(a),.022+.068*Math.sin(a),.085],.013,steel)
    }
    g.rod([-.033,.078,.015],[.098,.196,.015],.046,white)
  }
  return g.geometry()
}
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
  m.sphere([0,.028,0],[.316,.301,.297],white)
  m.box([.137,.112,0],[.206,.018,.247],white,0,0,.10)
  for(const sign of [-1,1]){
    m.rod([-.024,.001,.116*sign],[.168,-.084,.075*sign],.064,white)
  }
  m.box([.174,-.079,0],[.06,.075,.164],white,0,0,-.38)
  return m.geometry()
}
const goggles=new Model().sphere([.111,.027,0],[.144,.135,.25],'#232632')
  .box([.181,.048,0],[.016,.066,.174],'#6a8993',0,0,-.1)
  .sphere([.132,-.04,0],[.116,.099,.175],'#392c23').geometry()
const lens=new Model().box([.188,.06,0],[.006,.013,.131],'#badadc').box([.132,.095,0],[.185,.01,.204],tire).geometry()
const stripes=(()=>{
  const g=new Model()
  for(const sign of [-1,1]){
    g.sphere([-.023,.013,.148*sign],[.058,.058,.01],dark)
    g.sphere([-.023,.013,.155*sign],[.031,.031,.009],white)
    g.box([-.063,.043,.134*sign],[.103,.021,.011],white,0,-sign*.42,-.18)
    g.box([.113,-.062,.098*sign],[.093,.016,.027],dark,0,sign*.44,-.4)
  }
  for(let k=0;k<12;k++){
    const a=k/11*2.07+.11
    g.box([-.158*Math.cos(a),.028+.152*Math.sin(a),0],[.008,.033,.043],white,0,0,-a)
  }
  return g.geometry()
})()
const shoes=new Model().sphere([.017,.063,0],[.262,.111,.109],'#e9e3d4')
  .box([.02,.027,0],[.233,.032,.104],tire).box([-.005,.111,0],[.135,.036,.099],dark).geometry()
const sphere=new T.SphereGeometry(.5,10,7),limb=new T.CylinderGeometry(.56,.436,1,9),cylinder=new T.CylinderGeometry(.5,.5,1,7)
const distant=new T.IcosahedronGeometry(.5,0),thin=new T.CylinderGeometry(.55,.435,1,5,1,true)
const kitFabric=canvas(128,128,c=>{
  c.fillStyle='#fff';c.fillRect(0,0,128,128)
  c.fillStyle='#b5bbba';c.fillRect(0,6,128,3);c.fillRect(0,13,128,2);c.fillRect(0,104,128,4)
  c.fillStyle='#565556';c.fillRect(0,118,128,10)
  for(let i=0;i<128;i+=3){c.fillStyle='rgba(67,48,36,.087)';c.fillRect(i,0,1,128)}
})
const torso=new T.CylinderGeometry(.59,.435,1,9)
torso.scale(.74,1,1)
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
export type Subject={id:number,eye:T.Vector3,heading:T.Vector3,feet:T.Vector3,angle:number}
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
  subjects:Subject[]=Array.from({length:100},(_,id)=>({id,eye:new T.Vector3(),feet:new T.Vector3(),heading:new T.Vector3(),angle:0}))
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
    add('body',torso,new T.MeshStandardMaterial({map:kitFabric,roughness:.95}))
    add('limb',limb,standard,1200);add('round',sphere,standard,1500)
    add('lowLimb',thin,standard,800);add('lowBall',distant,standard,1300)
    add('stripes',stripes,finish,100,false)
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
  draw(race:Race,alpha:number,eye:T.Vector3,focus:number,quality:number){
    this.pools.forEach(p=>p.mesh.count=0)
    for(const r of race.riders)this.rider(r,alpha,eye,focus,quality)
    this.plate.attr.needsUpdate=true;this.pools.forEach(p=>p.flush())
  }
  rider(r:Rider,k:number,eye:T.Vector3,focus:number,quality:number){
    const p=this.parts,o=r.prev
    const lerp=(a:number,b:number)=>a+(b-a)*k
    const s=lerp(o.s,r.s),d=lerp(o.d,r.d),y=lerp(o.y,r.y),angle=point(s,d)
    const steer=lerp(o.steer,r.steer),heading=angle.angle+steer
    const falling=r.fall?smooth(0,.45,r.fall)*smooth(r.downTime-.25,r.downTime-1.26,r.fall):0
    const remount=r.fall?smooth(r.downTime-1.28,r.downTime-.70,r.fall)*smooth(r.downTime,r.downTime-.48,r.fall):0
    const bank=falling?Math.atan((level(s,d+.4)-level(s,d-.4))/.8):0
    const roll=lerp(o.lean,r.lean)*(1-falling)+(r.side*1.275-bank)*falling+r.slip*.068*Math.sin(18*r.fall+r.s*1.5)
    const rawPitch=lerp(o.pitch,r.pitch)
    const fit=r.air||r.fall?{y,pitch:rawPitch}:fitAxles(s,d,steer,rawPitch)
    const h=fit.y+TIRE*Math.cos(roll+bank*falling)+.054*falling,pitch=fit.pitch
    const sub=this.subjects[r.id]
    sub.feet.set(angle.x,h,angle.z);sub.heading.set(Math.cos(heading),0,Math.sin(heading));sub.angle=heading
    sub.eye.copy(sub.feet).addScaledVector(sub.heading,.08);sub.eye.y+=.76-.61*falling
    const away=eye.distanceToSquared(sub.feet)
    const detail=away<(quality?35*35:18*18)||r.id===focus
    const lod=detail?'Near':'Far'
    const base=new T.Matrix4().makeRotationFromEuler(new T.Euler(roll,-heading,pitch,'YZX')).setPosition(sub.feet)
    const main=kits[r.id%kits.length],accent=kits[(r.id*7+4+Math.floor(r.id/12))%12]
    const trousers=r.id%3===0?accent:'#282e38',helmetTint=r.id%5===1?white:r.id%4===0?accent:main
    const spin=lerp(o.roll,r.roll),pedals=lerp(o.phase,r.phase)
    const forkBase=base.clone().multiply(pose([.51,0,0],[1,1,1],0,-steer*.65+.04*bend(s)))
    p['frame'+lod].push(base,null,r.id%4?accent:'#e8ede5');p['fit'+lod].push(base,null)
    if(detail)p.fork.push(forkBase,null)
    else p.shortFork.push(forkBase,null)
    p['wheel'+lod].push(base,pose([-.51,0,0],[1,1,1],0,0,-spin))
    p['wheel'+lod].push(forkBase,pose([0,0,0],[1,1,1],0,0,-spin))
    if(detail){
      this.plate.attr.setXY(p.plate.mesh.count,r.id%10,9-Math.floor(r.id/10))
      p.plate.push(forkBase,pose([-.094,.558,0],[1,1,1],0,Math.PI/2,.23))
    }
    if(!r.air||r.maxAir<.5){
      for(const t of [-.51,.51]){
        const a=point(s+t,d)
        p.contact.push(pose([a.x,level(s+t,d)+.014,a.z],[.79,1,.34],-bend(s)*.18,-angle.angle,pitch),null)
      }
    }
    const air=smooth(0,.27,r.air),prep=clamp(wheelPair(s+1.6,d).pitch*2.1,0,.65)
    const sprint=clamp(.22+r.charge*.67+prep*.32+air-.18*(r.id%3===0?1:0))
    const compress=r.impact*.15+.035*Math.sin(pedals*2+r.id)*sprint+prep*.14
    let riderBase=base
    if(falling||remount){
      // After release, the rider slides on a separate patch of terrain from the bike.
      const ds=falling*(.48+.41*r.limp)*(1-remount), dd=r.side*(.51*falling+.195*remount)
      const p=point(s+ds,d+dd), slope=wheelPair(s+ds,d+dd)
      const cross=Math.atan((level(s+ds,d+dd+.65)-level(s+ds,d+dd-.65))/1.3)
      const tilt=(r.side*1.518-cross)*falling*(1-.8*remount)
      riderBase=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,-heading-r.side*.21*falling,slope.pitch,'YZX'))
      riderBase.setPosition(p.x,slope.y+TIRE+.056*falling,p.z)
      sub.eye.x+=(p.x-angle.x)*.5;sub.eye.z+=(p.z-angle.z)*.5
    }
    const toRider=remount?riderBase.clone().invert():null
    const hip:V=[-.226+.09*sprint-.096*air,.575+.145*sprint-compress-.048*air-.095*remount,.09*Math.sin(roll)]
    const shoulder:V=[hip[0]+.354+.061*sprint+.045*prep,hip[1]+.425-.056*sprint-.04*prep,hip[2]*1.32-.108*r.side*remount]
    const head:V=[shoulder[0]+.127,shoulder[1]+.188,shoulder[2]]
    const blob=(pos:V,scale:V,c:Tint)=>(detail?p.round:p.lowBall).push(riderBase,pose(pos,scale),c)
    const bone=(a:V,b:V,size:number,c:Tint)=>(detail?p.limb:p.lowLimb).push(riderBase,rodMatrix(a,b,size),c)
    p.body.push(riderBase,rodMatrix(hip,shoulder,.325),main)
    blob(hip,[.29,.218,.33],trousers);blob(shoulder,[.244,.207,.394],main)
    blob([shoulder[0]+.028,shoulder[1]+.09,shoulder[2]],[.157,.186,.162],skins[r.id%6])
    const skull=pose(head,[1,1,1],0,steer*1.1+.13*bend(s),-.055-pitch*.61)
    if(detail){
      p.shell.push(riderBase,skull,helmetTint);p.goggles.push(riderBase,skull)
      p.lens.push(riderBase,skull);p.stripes.push(riderBase,skull)
      const theta=Math.atan2(shoulder[0]-hip[0],shoulder[1]-hip[1])
      const number=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,-Math.PI/2,-theta,'ZYX'))
      number.setPosition(lerpBack(hip[0],shoulder[0])-.136*Math.cos(theta),lerpBack(hip[1],shoulder[1])+.136*Math.sin(theta),lerpBack(hip[2],shoulder[2]))
      this.plate.attr.setXY(p.plate.mesh.count,r.id%10,9-Math.floor(r.id/10))
      p.plate.push(riderBase,number)
    }else{
      blob(head,[.41,.405,.383],helmetTint)
      blob([head[0]+.132,head[1]+.03,head[2]],[.17,.14,.25],dark)
    }
    for(const j of [-1,1]){
      const foot:V=[-.085+j*.165*Math.cos(pedals),.022-j*.165*Math.sin(pedals),.132*j]
      if(detail)p.crank.push(base,rodMatrix([-.085,.022,.106*j],foot,.029),steel)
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
      const thigh:V=[hip[0],hip[1],hip[2]+.1*j],ankle:V=[foot[0]-.04,foot[1]+.104,foot[2]]
      const knee=joint(thigh,ankle,.434,1,j)
      bone(thigh,knee,.155,trousers);bone(knee,ankle,.118,trousers)
      blob(knee,[.155,.161,.144],dark)
      if(detail){
        p.shoe.push(riderBase,pose(foot,[1,1,1],0,0,.055*Math.sin(pedals)))
        bone(ankle,[ankle[0]*.75+knee[0]*.25,ankle[1]*.75+knee[1]*.25,ankle[2]*.75+knee[2]*.25],.133,white)
      }else blob(foot,[.255,.133,.138],white)
      const upper:V=[shoulder[0],shoulder[1],shoulder[2]+j*.171]
      const grip=-steer*.65+.04*bend(s)
      const hand:V=[.51-.183*Math.cos(grip)+.303*j*Math.sin(grip)+.19*falling,
        .71-.17*falling,.303*j*Math.cos(grip)+.183*Math.sin(grip)-falling*j*.112]
      if(toRider){
        // Grip coordinates belong to the rotating fork. Bring them into the separated torso's space.
        const target=new T.Vector3(-.183,.71,.303*j).applyMatrix4(forkBase).applyMatrix4(toRider)
        const grasp=smooth(r.downTime-1.03,r.downTime-.77,r.fall)
        hand[0]+=(target.x-hand[0])*grasp;hand[1]+=(target.y-hand[1])*grasp;hand[2]+=(target.z-hand[2])*grasp
      }
      const elbow=joint(upper,hand,.285,-1,j)
      elbow[0]+=.041;elbow[2]+=j*(.058-.136*falling)
      bone(upper,elbow,.113,main);bone(elbow,hand,.088,r.id%3?accent:dark)
      if(detail){
        const trim:V=[upper[0]*.32+elbow[0]*.68,upper[1]*.32+elbow[1]*.68,upper[2]*.32+elbow[2]*.68]
        bone(trim,elbow,.135,accent)
        blob(elbow,[.115,.118,.119],dark);blob(hand,[.109,.099,.111],dark)
      }
    }
  }
}
