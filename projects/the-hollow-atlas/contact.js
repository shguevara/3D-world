import {Vector3} from 'three'

// The waterline used by both the shipwright and the contact solver.
export const outline=[[-.42,1.52],[-.56,.98],[-.56,-.94],[-.38,-1.56],[0,-2.08],[.38,-1.56],[.56,-.94],[.56,.98],[.42,1.52],[0,1.74]]
const vec=()=>new Vector3()
const cross=(a,b)=>vec().crossVectors(a,b)
function footprint(body,origin,up){
 const {p,f}=body.pose
 const side=cross(f,up).normalize(),offset=p.clone().sub(origin)
 return outline.map(([x,z])=>offset.clone().addScaledVector(side,x*body.scale).addScaledVector(f,-z*body.scale))
}
function interval(vertices,axis){
 const d=vertices.map(v=>v.dot(axis))
 return [Math.min(...d),Math.max(...d)]
}
// Separating axes in the shared local sea plane, including the angled bow.
function contact(a,b,up){
 const origin=a.pose.p,one=footprint(a,origin,up),two=footprint(b,origin,up)
 let depth=Infinity,normal
 const candidates=[]
 for(const poly of [one,two]){
  for(let i=0;i<poly.length;i++){
   const axis=cross(up,poly[(i+1)%poly.length].clone().sub(poly[i])).normalize()
   const [l,r]=interval(one,axis),[s,t]=interval(two,axis)
   const overlap=Math.min(r-s,t-l)
   if(overlap<=0)return
   depth=Math.min(depth,overlap)
   candidates.push({axis:axis.multiplyScalar(r-s<t-l?1:-1),overlap})
  }
 }
 // At a bow-to-bow contact the two faces meet at a vertex.
 // Resolve their bisector so the vertex order cannot bias the turn.
 const closest=candidates.filter(c=>c.overlap<depth+.003)
 normal=closest[0].axis.clone()
 for(const c of closest.slice(1))if(c.axis.dot(closest[0].axis)>-.5)normal.add(c.axis)
 normal.normalize()
 depth=interval(one,normal)[1]-interval(two,normal)[0]
 const side=cross(up,normal)
 const support=(poly,axis)=>{
  const limit=interval(poly,axis)[1]
  return interval(poly.filter(pt=>pt.dot(axis)>limit-.025),side)
 }
 const [l,r]=support(one,normal),[s,t]=support(two,normal.clone().negate())
 const centre=(Math.max(l,s)+Math.min(r,t))*.5
 const point=origin.clone().addScaledVector(normal,interval(one,normal)[1]-.5*depth).addScaledVector(side,centre)
 return {normal,point,depth}
}

export function dynamics(v,scale=1){
 const mass=.68+v.spec.pipes*.18
 v.body??={drift:vec(),spin:0,shock:0,heel:0,trim:0,age:0}
 const b=v.body
 b.pose=v.pose;b.scale=scale
 b.inv=1/mass;b.inertia=1/(mass*1.29)
 b.velocity=v.pose.f.clone().multiplyScalar(v.velocity).add(b.drift)
 return b
}

export function impact(a,b,shift){
 if(a.pose.p.distanceToSquared(b.pose.p)>18||a.pose.i!==b.pose.i||a.pose.fold||b.pose.fold)return 0
 const up=a.pose.up.clone().add(b.pose.up).normalize()
 const hit=contact(a,b,up)
 if(!hit)return 0
 const {normal,point,depth}=hit,side=cross(up,normal)
 const armA=cross(up,point.clone().sub(a.pose.p)),armB=cross(up,point.clone().sub(b.pose.p))
 const rel=b.velocity.clone().sub(a.velocity).addScaledVector(armB,b.spin).addScaledVector(armA,-a.spin)
 const closing=-rel.dot(normal)
 const weight=a.inv+b.inv
 const move=normal.clone().multiplyScalar((depth+.0005)/weight)
 const movedA=shift(a,move.clone().multiplyScalar(-a.inv))
 const movedB=shift(b,move.clone().multiplyScalar(b.inv))
 if(!movedA&&movedB)shift(b,move.clone().multiplyScalar(a.inv))
 if(!movedB&&movedA)shift(a,move.clone().multiplyScalar(-b.inv))
 if(closing<=0)return 0
 const effective=axis=>weight+armA.dot(axis)**2*a.inertia+armB.dot(axis)**2*b.inertia
 const j=closing*(closing>.5?1.09:1)/effective(normal)
 const friction=Math.max(-.28*j,Math.min(.28*j,-rel.dot(side)/effective(side)))
 const impulse=normal.clone().multiplyScalar(j).addScaledVector(side,friction)
 for(const [body,arm,sign] of [[a,armA,-1],[b,armB,1]]){
  const kick=impulse.clone().multiplyScalar(sign*body.inv)
  body.velocity.add(kick).projectOnPlane(body.pose.up)
  body.spin=Math.max(-1.45,Math.min(1.45,body.spin+sign*impulse.dot(arm)*body.inertia))
  if(closing>.22){
   body.shock=Math.max(body.shock,Math.min(1,closing/6))
   body.heel=Math.max(-.24,Math.min(.24,body.heel+.047*kick.dot(cross(body.pose.f,up))))
   body.trim=Math.max(-.15,Math.min(.15,body.trim+.026*kick.dot(body.pose.f)))
   body.age=0
  }
 }
 return closing
}

// Retain sway independently of engine speed. Water resists sideways motion
// more than forward motion. The helm gradually regains authority.
export function coast(body,dt){
 body.age+=dt
 body.shock*=Math.exp(-1.34*dt)
 body.spin*=Math.exp(-1.6*dt)
 body.drift.multiplyScalar(Math.exp(-1.9*dt))
}
export function splitVelocity(body){
 const f=body.pose.f
 const speed=body.velocity.dot(f)
 body.drift.copy(body.velocity).addScaledVector(f,-speed).projectOnPlane(body.pose.up)
 return speed
}
