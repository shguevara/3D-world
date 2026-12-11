import * as T from 'three'
import {V,PI,R,group,basis,mesh,ball,hot,glow,canvasTex,tangent,seams,lip,height,vessel} from './atlas'

const smooth=T.MathUtils.smoothstep
// Broken strokes follow the body rings. The engraved surface deforms with the spine.
function skin(serpent){
 const map=canvasTex(1024,512,(c,w,h)=>{
  c.fillStyle=serpent?'#153c3d':'#112532'
  c.fillRect(0,0,w,h)
  for(let row=0;row<h;row+=4){
   const belly=Math.abs(row-h/2)<82
   c.lineWidth=belly?3.5:1.15
   c.strokeStyle=belly?'#d0ab6a':serpent?'#e3ae56':'#8db3ad'
   for(let x=-68+(row*13%67);x<w;x+=68){
    c.beginPath()
    for(let k=0;k<62;k+=2){
     const t=(x+k)/w
     c.lineTo(x+k,row+Math.sin(t*10+row*.029)*7+Math.sin(t*73)*.9)
    }
    c.stroke()
   }
  }
  if(!serpent){
   // Paired jaw lines and the fine ventral pleats on either side of the head.
   for(const side of [-1,1]){
    c.save();c.translate(0,256);c.scale(1,side)
    for(let k=0;k<10;k++){
     c.strokeStyle=k?'#eacb93':'#080f16';c.lineWidth=k?1.3:6
     c.beginPath();c.moveTo(0,140-k*6)
     c.bezierCurveTo(105,129-k*6,125,103-k*8,210+k*27,113-k*9)
     c.stroke()
    }
    c.restore()
   }
  }
  c.fillStyle='#fcd584'
  for(let k=0;k<2100;k++)c.fillRect(Math.random()*w,Math.random()*h,Math.random()*6,1)
 })
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.36,emissiveMap:map,emissive:0x68553b})
}
function animal(parent,serpent){
 const root=group(parent),mat=skin(serpent),length=serpent?15:8
 root.visible=false
 const rings=96,facets=24,geo=new T.PlaneGeometry(1,1,rings,facets)
 mesh(root,geo,mat).frustumCulled=false
 const tail=group(root),head=group(root)
 const gilding=new T.MeshStandardMaterial({color:0xd99c3f,emissive:0x442000,side:T.DoubleSide})
 for(const sign of [-1,1]){
  const fin=new T.Shape()
  fin.moveTo(-.54,0);fin.quadraticCurveTo(-.35,1.25,.81,2.12)
  fin.quadraticCurveTo(.49,1.02,.87,.32);fin.lineTo(.53,0)
  const fluke=mesh(tail,new T.ExtrudeGeometry(fin,{depth:.049,bevelSize:.028,bevelThickness:.025}),serpent?gilding:mat)
  fluke.rotation.x=sign*PI/2
  const z=sign*(serpent?.556:1.106)
  ball(head,hot,0,.07,z,.079)
  glow(head,0,.07,z,.48)
  if(!serpent){
   const flipper=ball(head,mat,1.08,-.23,sign*1.21,1)
   flipper.scale.set(1.29,.13,.34);flipper.rotation.y=-sign*.54;flipper.rotation.z=.15
  }
 }
 const dorsal=new T.Shape()
 dorsal.moveTo(-.72,0);dorsal.quadraticCurveTo(-.13,.12,.45,.57)
 dorsal.quadraticCurveTo(.14,.09,.53,0)
 const fin=serpent?null:mesh(root,new T.ExtrudeGeometry(dorsal,{depth:.055,bevelSize:.035,bevelThickness:.035}),mat)
 const crest=[]
 if(serpent)for(let k=0;k<31;k++){
  const spine=mesh(root,new T.ConeGeometry(.17,.52,5),gilding)
  spine.rotation.z=-.57
  crest.push(spine)
 }
 const drops=new T.BufferAttribute(new Float32Array(3*320),3)
 const spray=new T.Points(new T.BufferGeometry().setAttribute('position',drops),
  new T.PointsMaterial({size:.041,color:0xffe3a8,transparent:true,depthWrite:false}))
 spray.frustumCulled=false
 head.add(spray)
 const x=u=>(u-.5)*length
 function animate(t){
  const spine=u=>serpent?1.03*Math.sin(16*u-t*11)+.6*Math.exp(-((u-.09)**2)*110):
   .27*Math.sin(PI*u)+u*u*(.62*Math.sin(12*t-u*4)+2.8*smooth(t,.48,.73))
  const radius=u=>serpent?Math.min(1,Math.sqrt(u*29))*(.36+.21*Math.exp(-((u-.08)**2)*210))*(1-u**5):
   1.37*Math.sqrt(1-(1-u)**7)*(1-u**1.6)**2+.115*u
  for(let i=0;i<=rings;i++){
   const u=i/rings,y=spine(u),r=radius(u)
   for(let j=0;j<=facets;j++){
    const a=2*PI*j/facets
    geo.attributes.position.setXYZ(j*(rings+1)+i,x(u),y+r*Math.cos(a),r*Math.sin(a))
   }
  }
  if(fin)fin.position.set(x(.64),spine(.64)+radius(.64)-.08,0)
  geo.attributes.position.needsUpdate=true
  geo.computeVertexNormals()
  for(const [i,m] of crest.entries()){
   const u=.1+i*.026
   m.position.set(x(u),spine(u)+radius(u)+.092,0)
  }
  const eye=serpent?.07:.18
  head.position.set(x(eye),spine(eye),0)
  tail.position.set(x(1),spine(1),0)
  tail.rotation.z=Math.atan2(spine(1)-spine(.96),length*.04)
  const age=(t-.31)*14
  spray.visible=!serpent&&age>=0&&age<2.2
  if(spray.visible){
   for(let k=0;k<drops.count;k++){
    const s=Math.max(0,age-.84*k/drops.count)
    drops.setXYZ(k,.35+s*(.57+Math.sin(k)*.84),1.18+s*(8+1.7*Math.cos(k*9)-7*s),s*Math.sin(k*7.8))
   }
   drops.needsUpdate=true
   spray.material.opacity=.8*(1-smooth(age,1,2.2))
  }
 }
 return {root,animate}
}

// Choose a clear stretch across the bow. Once it surfaces the animal
// travels independently, even when the helmsman turns or zooms away.
export function bestiary(world,ports){
 const pair=[animal(world,false),animal(world,true)]
 const wait=[16,12]
 let swim=null
 function channel(i,n,f,speed){
  for(const a of [0,.54,-.54,1,-1]){
   const bearing=f.clone().applyAxisAngle(n,a)
   const centre=n.clone().addScaledVector(bearing,(13+speed*5)/R[i]).normalize()
   const axis=V().crossVectors(centre,bearing).normalize()
   let clear=true
   for(let k=-18;k<=18&&clear;k++){
    const d=centre.clone().addScaledVector(axis,k/R[i]).normalize()
    clear=seams.every(s=>s.dot(d)<Math.cos(lip+.04))&&ports.every(port=>port.i!==i||port.n.distanceTo(d)>.104)
    for(const side of [-1,0,1])if(height(i,d.clone().addScaledVector(bearing,.018*side).normalize())>.035)clear=false
   }
   if(clear)return {centre,axis,i,t:0}
  }
 }
 return (dt,playing,i,n,f,speed,zoom,fold,breathe)=>{
  vessel.ripple.value=0
  if(swim&&(swim.i!==i||swim.t>=1||!playing||fold)){
   pair[swim.i].root.visible=false
   swim=null
  }
  if(!playing||fold)return
  if(!swim){
   if(zoom>.46||Math.abs(speed)>3.6)return
   wait[i]-=dt
   if(wait[i]>0)return
   swim=channel(i,n,f,Math.max(0,speed))
   wait[i]=swim?82+Math.random()*52:3
   if(!swim)return
  }
  const {centre,axis}=swim,{root,animate}=pair[i]
  const prev=swim.t,t=swim.t=Math.min(1,prev+dt/14)
  const radial=centre.clone().addScaledVector(axis,((.5-t)*21+(i?0:3.3))/R[i]).normalize()
  const up=radial.clone().multiplyScalar(i?-1:1),x=tangent(radial,axis)
  const lift=smooth(t,0,.31)*(1-smooth(t,.54,.97))
  basis(root,x,up,V().crossVectors(x,up))
  root.visible=true
  root.position.copy(radial).multiplyScalar(R[i])
  vessel.beast.value.copy(root.position)
  vessel.axis.value.copy(x)
  vessel.ripple.value=lift
  root.position.addScaledVector(up,-3.6+lift*(i?3.62:4.04))
  animate(t)
  if(!i&&prev<.31&&t>=.31)breathe(root.position)
 }
}
