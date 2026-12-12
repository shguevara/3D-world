import {hulls} from './hulls.js'
import {V,PI,D,R,globe,tangent,roll,lip,seams,east} from './atlas'

// Coordinates on the copperplate, with a bearing around the seam for
// each passage. Berths use the actual local axes of each harbour.
export const manifest=[
 {name:'Aster',signal:0xffbc57,pipes:2,note:141,pace:3.25,
  cargo:'Letters',from:0,to:1,way:[[-11,2],[-8,-5],[1,-8],[10,-6]]},
 {name:'Petrel',signal:0x72f9ed,pipes:1,note:195,pace:2.6,
  cargo:'Tea',from:0,to:3,way:[[-8,4],[-2,-2],[6,1],205,[12,5],[8,7]]},
 {name:'Vesper',signal:0xff973f,pipes:3,note:110,pace:3.6,
  cargo:'Copper',from:1,to:4,way:[[18,-7],[24,-4],267,[20,-5],[2,-11],[-10,-7]]},
 {name:'Linnet',signal:0x8abaff,pipes:2,note:166,pace:2.8,
  cargo:'Porcelain',from:2,to:1,way:[[-31,-18],[-19,-24],[-6,-23],[3,-15],[9,-10]]},
 {name:'Boreal',signal:0xb7f786,pipes:1,note:126,pace:2.75,
  cargo:'Timber',from:2,to:0,way:[[-27,-8],[-17,-6],[-11,1]]},
 {name:'Saffron',signal:0xff7092,pipes:3,note:153,pace:3.05,
  cargo:'Silk',from:3,to:0,way:[[11,10],[14,18],149,[10,25],[-1,21],[-2,10],[-8,6]]},
 {name:'Ondine',signal:0xcbb1ff,pipes:2,note:220,pace:2.3,
  cargo:'Glass',from:4,to:3,way:[[-9,-2],[0,-3],[6,3],[8,7]]}
].map(spec=>({...spec,hull:hulls[spec.name]}))

const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function water(i,n){
 return {i,n,p:n.clone().multiplyScalar(R[i]),up:n.clone().multiplyScalar(i?-1:1),fold:false}
}
function route(spec,ports,id){
 const from=ports[spec.from],to=ports[spec.to]
 const berth=(port,z)=>port.p.localToWorld(V(id%2?1.65:-1.76,0,z)).normalize()
 let i=from.i
 const mooring=3.76+spec.hull.half*.9
 const nodes=[water(i,berth(from,mooring))]
 const leg=end=>{
  const start=nodes.at(-1).n,steps=Math.ceil(start.angleTo(end)*R[i]*3.2)
  for(let k=1;k<=steps;k++)nodes.push(water(i,start.clone().lerp(end,k/steps).normalize()))
 }
 leg(berth(from,9))
 for(const waypoint of spec.way){
  if(Array.isArray(waypoint)){leg(globe(...waypoint));continue}
  const centre=seams[0]
  const out=east(centre).applyAxisAngle(centre,waypoint*D)
  const edge=angle=>centre.clone().multiplyScalar(Math.cos(angle)).addScaledVector(out,Math.sin(angle))
  leg(edge(lip+.056));leg(edge(lip))
  for(let k=1;k<=64;k++){
   const section=roll(centre,out,PI*(i?1-k/64:k/64))
   nodes.push({...section,i:k<32?i:1-i,fold:k<64})
  }
  i=1-i
  leg(edge(lip+.056))
 }
 if(i!==to.i)throw Error('Wrong chart for '+spec.name)
 leg(berth(to,9));leg(berth(to,mooring))
 nodes.forEach((a,k)=>{
  a.distance=k?nodes[k-1].distance+a.p.distanceTo(nodes[k-1].p):0
  a.f=tangent(a.up,nodes[Math.min(k+6,nodes.length-1)].p.clone().sub(nodes[Math.max(0,k-6)].p))
 })
 return nodes
}
function between(a,b,progress){
 const blend=key=>a[key].clone().lerp(b[key],progress)
 const p=blend('p'),up=blend('up').normalize()
 return {i:progress<.5?a.i:b.i,fold:a.fold||b.fold,p,up,n:p.clone().normalize(),
  f:tangent(up,blend('f'))}
}
export function scheduled(vessel,at){
 const nodes=vessel.route
 let lo=0,hi=nodes.length-1
 while(hi>lo+1){
  const mid=(hi+lo)>>1
  if(nodes[mid].distance<at)lo=mid
  else hi=mid
 }
 const a=nodes[lo],b=nodes[hi]
 const next=between(a,b,(at-a.distance)/(b.distance-a.distance))
 next.f.multiplyScalar(vessel.sign)
 return next
}

export function castOff(ports,id){
 const spec=manifest[id],nodes=route(spec,ports,id)
 const length=nodes.at(-1).distance
 const vessel={id,spec,route:nodes,length,sign:1,log:[],wait:0,velocity:0}
 const starts=[[-8,-5],[-2,-2],[21,-5],[-21,-23],[-27,-8],[11,25],[-7,-2]]
 const mark=globe(...starts[id])
 vessel.at=nodes.reduce((a,b)=>a.n.dot(mark)>b.n.dot(mark)?a:b).distance
 vessel.pose=scheduled(vessel,vessel.at)
 return vessel
}

// A relieved captain retraces only the water actually sailed since leaving
// the route, including the stored local normal while the hull was in a fold.
export function remember(v,pose){
 const last=v.log.at(-1)
 if(!last||last.p.distanceTo(pose.p)>.37){
  v.log.push({...pose,p:pose.p.clone(),up:pose.up.clone(),n:pose.n.clone(),f:pose.f.clone()})
 }
}
export function sail(v,dt,onSignal){
 const {pace}=v.spec
 if(v.delay>0){v.delay-=dt;v.velocity=0;return}
 if(v.log.length){
  let rest=dt*pace
  while(v.log.length&&rest>0){
   const a=v.pose,b=v.log.at(-1),d=a.p.distanceTo(b.p)
   if(d<.001){v.log.pop();continue}
   const next=between(a,b,Math.min(1,rest/d))
   next.f=tangent(next.up,b.p.clone().sub(a.p))
   v.pose=next
   rest-=d
   if(rest>=0)v.log.pop()
  }
  v.velocity=pace
  return
 }
 if(v.wait>0){
  v.wait=Math.max(0,v.wait-dt)
  const turn=Math.min(1,(v.stop-v.wait)/3.2)
  v.pose.f.copy(v.arrival).applyAxisAngle(v.pose.up,PI*turn*turn*(3-2*turn))
  if(!v.wait){v.sign*=-1;onSignal(v,'depart')}
  return
 }
 const remain=v.sign>0?v.length-v.at:v.at
 const ramp=Math.sqrt(Math.min(v.at,v.length-v.at)/8)
 v.velocity=pace*clamp(ramp,.23,1)
 v.at=clamp(v.at+dt*v.velocity*v.sign,0,v.length)
 v.pose=scheduled(v,v.at)
 if(remain<=dt*v.velocity){
  v.velocity=0
  v.wait=v.stop=11+v.id*1.15
  v.arrival=v.pose.f.clone()
  onSignal(v,'arrive')
 }
}
