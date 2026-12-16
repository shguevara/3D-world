import * as T from 'three'
import { dark, kits, skins, Model, mat, pose, instanced, canvas, white, ochre } from './model.ts'
import { level, point, ground, clamp, rand, signed, nearest } from './track.ts'
import type { Race } from './race.ts'
import type { CrowdSpot } from './venue.ts'

export function audience(root:T.Object3D,spots:CrowdSpot[]){
  const rng=rand(29667),count=spots.length
  const body=instanced(root,new T.CylinderGeometry(.218,.171,.64,6),new T.MeshStandardMaterial(),count)
  const faces=instanced(root,new T.SphereGeometry(.145,6,4).scale(.97,1.16,1),new T.MeshStandardMaterial(),count)
  const cap=new Model().add(new T.SphereGeometry(.162,6,3,0,Math.PI*2,0,1.6),pose([0,.043,0],[1,.97,1]),white)
    .box([0,.053,.13],[.233,.022,.191],white,.045)
    .box([0,-.012,.132],[.245,.058,.038],'#222936')
  const hair=instanced(root,cap.geometry(),mat(),count,false)
  const leg=new Model().add(new T.CylinderGeometry(.081,.061,.738,6,1,true),pose([0,-.359,0],[1,1,1.18]),'#39404a')
    .box([0,-.728,.052],[.146,.103,.253],dark).box([0,-.777,.052],[.146,.023,.256],'#dfdacb')
  const arm=new Model().add(new T.CylinderGeometry(.071,.045,.55,5,1,true),new T.Matrix4(),white)
    .add(new T.IcosahedronGeometry(.064,0),pose([0,-.284,0],[.96,1.2,1]),white)
  const arms=instanced(root,arm.geometry(),mat(),count*2,false)
  const sleeves=instanced(root,new T.CylinderGeometry(.085,.078,.215,6),new T.MeshStandardMaterial(),count*2,false)
  const legs=instanced(root,leg.geometry(),mat(),count*2,false)
  const shadow=canvas(64,64,ctx=>{
    const gradient=ctx.createRadialGradient(32,32,0,32,32,31)
    gradient.addColorStop(0,'rgba(43,21,9,.47)');gradient.addColorStop(.54,'rgba(43,21,9,.21)');gradient.addColorStop(1,'rgba(43,21,9,0)')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
  },false)
  const feet=instanced(root,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),count,false)
  const palette=new T.Color()
  const crowd=spots.map((spot,i)=>{
    const tint=spot.staff?'#f89121':rng()<.22?white:kits[Math.floor(rng()*kits.length)]
    const skin=skins[Math.floor(rng()*skins.length)]
    body.setColorAt(i,palette.set(tint))
    faces.setColorAt(i,palette.set(skin))
    hair.setColorAt(i,palette.set(spot.staff?white:[dark,'#623a24',ochre,'#a47744',tint][i%5]))
    for(const j of [0,1]){
      arms.setColorAt(i*2+j,palette.set(i%4?skin:tint))
      sleeves.setColorAt(i*2+j,palette.set(tint))
    }
    return {...spot,sz:.81+rng()*.27,phase:rng()*6.28,pace:.42+rng()*.42,s:nearest(spot.x,spot.z).s}
  })
  const sleeveMatrix=new T.Matrix4(),position=new T.Vector3()
  for(const mesh of [body,faces,hair,legs,arms,sleeves,feet]){
    mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  const parent=new T.Matrix4(),local=new T.Matrix4()
  let last=-99
  return (race:Race)=>{
    const t=race.time
    if(Math.abs(t-last)<.075)return
    last=t
    const events=race.events.slice(-22).filter(e=>t-e.time<1.72&&['pass','fall','jump','trick','finish'].includes(e.kind))
    crowd.forEach((c,i)=>{
      const f=c.phase,walk=c.walk,pos=f+t*c.pace*.52,x=c.x+(walk?Math.sin(pos)*4:0)
      const y=walk?ground(x,c.z):c.y
      let cheer=0
      if(!walk&&!c.staff){
        for(const e of events)if(Math.abs(signed(e.s-c.s))<12){cheer=clamp(Math.sin((t-e.time)*1.72)*1.34);break}
      }
      const yaw=walk?Math.atan2(Math.cos(pos),.11):c.angle+.13*Math.sin(t*1.34+f)
      const jump=cheer*(.061+.058*Math.sin(f+t*11))
      const scale=c.sz
      const stride=walk?Math.sin(f+t*6.7)*.438:0
      const dip=.79*scale*(1-Math.cos(stride))
      feet.setMatrixAt(i,pose([x,y+.028,c.z],[.92,1,.66],0,yaw))
      parent.copy(pose([x,y+jump-dip,c.z],[scale,scale,scale],0,yaw))
      const shift=.027*Math.sin(f+t*2)
      body.setMatrixAt(i,local.multiplyMatrices(parent,pose([shift,1.047,0],[1,1,.75],0,0,-shift)))
      const head=pose([shift*1.9,1.528,.021],[1,1,1],0,.17*Math.sin(f+t))
      faces.setMatrixAt(i,local.multiplyMatrices(parent,head))
      hair.setMatrixAt(i,local.multiplyMatrices(parent,head))
      for(let j=0;j<2;j++){
        const k=j?1:-1,swing=k*stride
        const rot=(.18+.08*Math.sin(f+t*3)+cheer*(2.46+.31*Math.sin(f+t*6)))*k
        const rm=pose([shift*1.4+k*.207,1.29,0],[1,1,1],-swing,0,rot)
        sleeveMatrix.copy(rm).setPosition(position.set(0,-.087,0).applyMatrix4(rm))
        sleeves.setMatrixAt(i*2+j,local.multiplyMatrices(parent,sleeveMatrix))
        rm.setPosition(position.set(0,-.27,0).applyMatrix4(rm))
        arms.setMatrixAt(i*2+j,local.multiplyMatrices(parent,rm))
        legs.setMatrixAt(i*2+j,local.multiplyMatrices(parent,pose([k*.1,.79,0],[1,1,1],swing,0,.057*k)))
      }
    })
    for(const mesh of [body,faces,hair,legs,arms,sleeves,feet])mesh.instanceMatrix.needsUpdate=true
  }
}

export function dust(root:T.Object3D){
  const n=340,rng=rand(1513),plane=new T.PlaneGeometry(1,1)
  const sprite=canvas(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,31)
    g.addColorStop(0,'rgba(255,243,217,.79)');g.addColorStop(.58,'rgba(254,228,192,.35)');g.addColorStop(1,'rgba(244,215,179,0)')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  },false)
  const opacity=new T.InstancedBufferAttribute(new Float32Array(n),1)
  plane.setAttribute('density',opacity)
  const m=new T.MeshBasicMaterial({map:sprite,transparent:true,depthWrite:false,color:'#efd5a6'})
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float density;varying float fogDensity;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfogDensity=density;')
    s.fragmentShader='varying float fogDensity;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=fogDensity;')
  }
  const instances=instanced(root,plane,m,n,false);instances.frustumCulled=false
  const data=Array.from({length:n},()=>({x:0,y:0,z:0,age:5,duration:1,size:0,power:0}))
  const p=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4()
  let idx=0,last=-50
  return (race:Race,camera:T.Camera)=>{
    const dt=clamp(race.time-last,0,.14)
    if(last>race.time)data.forEach(o=>o.age=9)
    last=race.time
    if(dt)for(const r of race.riders){
      if(r.air||r.v<3)continue
      const force=.17+r.impact*.68+r.slip*.7
      if(rng()>force*12*dt)continue
      const a=point(r.s-.61,r.d)
      const bit=data[idx++%n]
      bit.x=a.x;bit.z=a.z;bit.y=level(r.s-.61,r.d)+.107
      bit.age=0;bit.duration=.53+.67*rng();bit.size=.33+.33*rng()+force*.61;bit.power=.15+.35*force
    }
    let live=0
    for(const b of data){
      b.age+=dt
      if(b.age>=b.duration)continue
      const f=b.age/b.duration
      p.set(b.x+f*.51,b.y+f*.56,b.z+f*.16)
      scale.setScalar(b.size*(.85+f*1.91))
      opacity.setX(live,b.power*(1-f)**1.7)
      instances.setMatrixAt(live++,matrix.compose(p,camera.quaternion,scale))
    }
    instances.count=live;instances.instanceMatrix.needsUpdate=true;opacity.needsUpdate=true
  }
}
