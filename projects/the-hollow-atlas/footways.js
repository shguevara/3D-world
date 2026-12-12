import * as T from 'three'
import charts from './world.json'
import {V,R,PI,group,line,box,ball,batch,brass,hot,dark,mesh,canvasTex,basis,east,globe,layers,decorations} from './atlas'

// The ray hits the triangles the player sees, including the steep coastal
// folds where the source height field alone would put the path underground.
function ground(i){
 const tiles=layers.find(l=>l.i===i).tiles,ray=new T.Raycaster()
 return n=>{
  const up=n.clone().multiplyScalar(i?-1:1)
  ray.set(n.clone().multiplyScalar(R[i]).addScaledVector(up,9),up.clone().negate())
  ray.far=12
  const found=ray.intersectObjects(tiles.filter(t=>t.n.dot(n)>.94).map(t=>t.m),false)
  return found.length?9-found[0].distance:0
 }
}
function approach(port,end,floor){
 const {p,i}=port,radial=i?-1:1
 const local=(x,z)=>p.localToWorld(V(x,0,z)).normalize()
 const nodes=[local(-1.35,3.27),local(-1.35,1.36),local(-1.15,-.65),local(-1.15,-5),local(-1.15,-9.4)]
 const edge=nodes.at(-1)
 nodes.push(edge.clone().lerp(end,.38).normalize(),edge.clone().lerp(end,.76).normalize(),end)
 const curve=new T.CatmullRomCurve3(nodes)
 const path=curve.getSpacedPoints(Math.ceil(curve.getLength()*R[i]/.31)).map(p=>p.normalize())
 const alt=path.map((n,k)=>{
  const right=V().crossVectors(path[Math.min(path.length-1,k+1)].clone().sub(path[Math.max(0,k-1)]),n).normalize()
  const h=Math.max(...[-.56,0,.56].map(x=>floor(n.clone().addScaledVector(right,x/R[i]).normalize())))
  return Math.max(.37,h+.24,k>42?Math.min(4,(k-42)*.135+1.4):0)
 })
 alt[alt.length-1]=4.69
 for(let j=1;j<alt.length;j++)alt[j]=Math.max(alt[j],alt[j-1]-.145)
 for(let j=alt.length-2;j>=0;j--)alt[j]=Math.max(alt[j],alt[j+1]-.145)
 return path.map((v,k)=>v.multiplyScalar(R[i]+radial*alt[k]))
}
function boards(type){
 const map=canvasTex(512,128,c=>{
  c.fillStyle=type?'#553e2c':'#99532c';c.fillRect(0,0,512,128)
  for(let j=0;j<190;j++){
   const u=Math.random()*640-128,y=Math.random()*128
   c.strokeStyle=j%3?'#3016043d':'#edcb8c57'
   c.lineWidth=Math.random()*1.9
   c.beginPath();c.moveTo(u,y)
   c.bezierCurveTo(u+24,y+Math.sin(j)*6,u+120,y-4,u+180,y+3)
   c.stroke()
  }
  for(const x of [30,482]){
   c.fillStyle='#432414';c.beginPath();c.arc(x,64,9,0,PI*2);c.fill()
   c.fillStyle='#e5b365';c.beginPath();c.arc(x,63,6,0,PI*2);c.fill()
  }
  c.fillStyle='#211509';c.fillRect(0,0,512,4)
  if(type){
   c.fillStyle='#edba67'
   for(const x of [61,69,442,450])c.fillRect(x,0,3,128)
   c.beginPath();c.moveTo(256,42);c.lineTo(272,64);c.lineTo(256,86);c.lineTo(240,64);c.fill()
  }
 })
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,roughness:.76,emissiveMap:map,emissive:0x5a4124})
}
function signpost(section,centre,forward,side,up,name){
 const pos=centre.clone().addScaledVector(side,.56).addScaledVector(up,1.08)
 const plaque=canvasTex(512,148,c=>{
  c.fillStyle='#251b14';c.fillRect(0,0,512,148)
  c.lineWidth=4;c.strokeStyle='#d1a660';c.strokeRect(8,8,496,132)
  c.fillStyle='#ffda93';c.font='bold 69px serif';c.textAlign='center'
  c.fillText(name,256,99,447)
 })
 plaque.colorSpace=T.SRGBColorSpace
 const sign=mesh(section,new T.PlaneGeometry(.77,.223),new T.MeshBasicMaterial({map:plaque}),...pos.toArray())
 basis(sign,side.clone().negate(),up,forward.clone().negate())
 line(section,dark,pos.clone().addScaledVector(up,-1.1),pos.clone().addScaledVector(up,-.11),.035)
}
function promenade(parent,i,points,starts,ends,name){
 const plank=boards(false),gilt=boards(true)
 // Batch short sections so that the far side can be culled at deck level.
 for(let base=0;base<points.length-1;base+=48){
  const section=group(parent)
  decorations.push({g:section,c:points[base].clone().normalize()})
  let rail
  for(let j=base;j<Math.min(base+48,points.length-1);j++){
   const a=points[j],b=points[j+1],mid=a.clone().lerp(b,.5)
   const forward=b.clone().sub(a).normalize(),normal=mid.clone().normalize().multiplyScalar(i?-1:1)
   const side=V().crossVectors(normal,forward).normalize(),up=V().crossVectors(forward,side)
   const type=j>=starts&&j<ends
   const pos=(x,y)=>mid.clone().addScaledVector(side,x).addScaledVector(up,y)
   const deck=box(section,type?gilt:plank,...pos(0,-.085).toArray(),1.22,.16,a.distanceTo(b)+.018)
   basis(deck,side,up,forward)
   if(j===6||j===starts-5)signpost(section,mid,forward,side,up,name)
   if(j===points.length-8||j===ends+4)signpost(section,mid,forward.clone().negate(),side.clone().negate(),up,name)
   if(j%6===0&&!type){
    const support=pos(0,-4.1)
    line(section,dark,pos(0,-.1),support,.085)
    for(const s of [-1,1])line(section,brass,pos(s*.55,-.13),pos(0,-.85),.051)
   }
   if(j%4===0||j===points.length-2){
    const tops=[]
    for(const s of [-1,1]){
     const top=pos(.57*s,.33)
     tops.push(top)
     line(section,brass,pos(.57*s,-.12),top,.023)
     if(rail)line(section,brass,rail[tops.length-1],top,.019)
     if(j%24===0){
      line(section,dark,top,pos(s*.57,.76),.034)
      ball(section,hot,...pos(s*.57,.8).toArray(),.078)
     }
    }
    rail=tops
   }
  }
  batch(section)
 }
}
export function footways(world,ports){
 world.updateMatrixWorld(true)
 for(const [i,name,left,right] of [[0,'VELORIA',2,0],[0,'ORISON',1,null],[1,'ERIDAN',3,4]]){
  const [a,b,w]=charts.places[i].find(p=>p[4]===name)
  const centre=globe(a,b),axis=east(centre).multiplyScalar(i?-1:1)
  const span=Math.min(6,w*.35)*.94*(name.length-1),steps=Math.ceil(span/.31)
  const type=Array.from({length:steps+1},(_,k)=>centre.clone().addScaledVector(axis,span*(k/steps-.5)/R[i]).setLength(R[i]+(i?-4.69:4.69)))
  const floor=ground(i)
  const first=approach(ports[left],type[0].clone().normalize(),floor)
  const last=right===null?[]:approach(ports[right],type.at(-1).clone().normalize(),floor)
  const points=[...first.slice(0,-1),...type,...last.slice(0,-1).reverse()]
  const begin=first.length-1,end=begin+steps
  promenade(world,i,points,begin,end,name)
  for(const id of [left,right]){
   if(id===null)continue
   const route=id===left?points:points.slice().reverse()
   ports[id].walk={name,route,begin:id===left?begin:last.length-1,end:id===left?end:last.length-1+steps,
    destination:ports[id===left?right:left]}
  }
 }
}
export function walker(port){
 const {route,begin,end,name,destination}=port.walk
 const state={at:0,port,phase:0,label:port.name,dir:V(),n:V(),up:V(),eye:V()}
 const limit=route.length-1
 const point=k=>{
  k=T.MathUtils.clamp(k,0,limit)
  const j=Math.min(limit-1,Math.floor(k))
  return route[j].clone().lerp(route[j+1],k-j)
 }
 const sway=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1
 state.advance=(dt,keys,step)=>{
  const gas=Number(!!keys.KeyW)-Number(!!keys.KeyS)
  const previous=state.at
  state.at=T.MathUtils.clamp(previous+dt*gas*(keys.ShiftLeft?16:8.7),0,limit)
  const stride=state.phase
  state.phase+=Math.abs(state.at-previous)*.47
  const centre=point(state.at)
  const onType=state.at>=begin&&state.at<=end
  if(Math.floor(stride)!==Math.floor(state.phase))step(onType)
  state.label=onType?name:state.at>end&&destination?destination.name:port.name
  state.n.copy(centre).normalize()
  state.up.copy(state.n).multiplyScalar(port.i?-1:1)
  state.eye.copy(centre).addScaledVector(state.up,.87+.024*sway*Math.sin(2*PI*state.phase))
  state.dir.copy(point(state.at+3.5)).sub(point(state.at-3.5)).normalize()
  state.arrived=state.at>limit-5?destination:null
 }
 state.advance(0,{},()=>{})
 return state
}
