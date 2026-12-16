// World units are metres. s runs counterclockwise, d is positive toward the outside.
export const PI = Math.PI, R = 26.5, ARC = PI * R, WEST = 23, FRONT = WEST + ARC
export const EAST = FRONT + 70, BACK = EAST + ARC, LAP = BACK + 47
export const LIP = FRONT + 34, WHOOPS = BACK + 9
// Each document hosts one course. Select it before constructing any world or race.
export let cantera=false
export function setCantera(enabled:boolean){cantera=enabled}
export const CORNISA=FRONT+32
export const lip=()=>cantera?CORNISA:LIP
export const SPLIT_START=FRONT+18, SPLIT_END=FRONT+57
export const clamp = (x:number,a=0,b=1)=> x<a?a:x>b?b:x
export function smooth(a:number,b:number,x:number){
  const v=clamp((x-a)/(b-a)); return v*v*(3-2*v)
}
export const wrap=(s:number)=>s<0||s>=LAP ? s-Math.floor(s/LAP)*LAP : s
export function signed(s:number){return wrap(s+LAP/2)-LAP/2}
export function rand(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
}
export function hash(s:number){
  let v=Math.imul(s^(s>>>16),0x7feb352d); v=Math.imul(v^(v>>>15),0x846ca68b)
  return ((v^(v>>>16))>>>0)/4294967296
}
export function half(s:number){
  s=wrap(s)
  if(s<WEST)return 6-1.55*smooth(0,16,s)
  if(s<FRONT)return 4.45+.68*Math.sin((s-WEST)/R)**2
  if(cantera&&s<EAST)return 4.45+1.45*smooth(FRONT,FRONT+13,s)*smooth(EAST,EAST-11,s)
  if(s<EAST)return 4.45+1.45*smooth(12,28,s-FRONT)*smooth(58,45,s-FRONT)
  if(s<BACK)return 4.45+1.3*Math.sin((s-EAST)/R)**2
  return 4.45+1.55*smooth(15,20,s-BACK)
}
// The split has two continuous rideable decks, one on either side of a two-metre
// divider. Their elevation and grade agree at both ends. The ramp rises 4 m from
// an approach on stilts, with a total structural height of 6 m above the floor.
function quarryLevel(s:number,d:number){
  if(s<WEST)return 2+1.1*smooth(.7,8,s)*smooth(20,11,s)
  if(s<FRONT){
    const crest=Math.sin((s-WEST)/R)
    return 2+8*smooth(WEST+4,FRONT-5,s)+crest*crest*(.24+2.5*((d+5.6)/11)**2)
  }
  if(s<EAST){
    if(s<SPLIT_START){
      const u=(s-FRONT)/18
      // A gentle release into the descent keeps both wheels on the approach.
      return 10-6*u*u*(1+u-u*u*u)
    }
    if(s>=SPLIT_END)return 2
    const t=s-CORNISA
    const u=(t+14)/14
    const top=t<0?4+4*u*u*(.35+.65*u)
      :t<8?8-.66*Math.sin(PI*t/8)**2:8-6*smooth(8,25,t)
    if(d<=-1)return top
    const roller=(mid:number,radius:number)=>Math.cos(PI*.5*clamp(Math.abs(t-mid)/radius))**2
    const low=4-2*smooth(-14,25,t)+1.14*roller(-5.5,7)+1.42*roller(9,7.5)
    return d>=1?low:low+(top-low)*smooth(1,-1,d)
  }
  if(s<BACK)return 2+Math.sin((s-EAST)/R)**2*(.27+2.28*((d+5.6)/11)**2)
  const u=s-BACK
  return u<20?2+(.5+.37*smooth(-4,2,d))*Math.sin(u*PI/5)**2:2
}
// Keep the triangle count fixed and sample more densely at the crossing's lateral blend.
export function laneOffset(t:number,w:number){
  return (t<-.5?1.24*t+.24:t<.2?.76*t:1.06*t-.06)*w
}
export function bend(s:number){
  s=wrap(s)
  return s>=WEST&&s<FRONT ? Math.sin((s-WEST)/R) : s>=EAST&&s<BACK ? Math.sin((s-EAST)/R) : 0
}
export function point(s:number,d=0){
  s=wrap(s)
  let x=0,z=0,angle=0
  if(s<WEST || s>=BACK){x=60+(s>=BACK?LAP:0)-s;z=19-d;angle=PI}
  else if(s<FRONT || s>=EAST){
    const west=s<FRONT, a=(s-(west?WEST:EAST))/R, f=west?-1:1
    x=(west?37:107)+f*(R+d)*Math.sin(a); z=45.5+f*(R+d)*Math.cos(a)
    angle=(west?PI:0)-a
  }else{x=37+s-FRONT;z=72+d}
  return {x,z,angle}
}
// Common analytical course surface for mesh, contact solver and line planning.
export function level(s:number,d:number){
  s=wrap(s)
  if(cantera)return quarryLevel(s,d)
  let h=.36
  if(s<WEST) {
    h+=1.87*smooth(.4,9,s)*smooth(21,14.5,s)
  } else if (s<FRONT || s>=EAST&&s<BACK) {
    const w=s<FRONT, v=Math.sin((s-(w?WEST:EAST))/R)
    h+=v*v*((w?.24:.31)+(w?2.55:2.18)*((d+5.6)/11)**2)
  } else if(s<EAST){
    const t=s-LIP
    h+=.93*smooth(-18,-5,t)*smooth(23,10,t)
    if(t>-15&&t<18){
      let high=0
      if(t<0)high=1.62*clamp((t+10)/10)**2
      else if(t<6){
        const a=Math.abs(t-3)
        high=a>2.6?1.6848-.405*(a-2.6)**2:.42+1.2648*Math.sin(a*PI/5.2)**2
      }else high=1.62*clamp((16-t)/10)**2
      // Drop the landing crest slightly for a tangent touchdown at a range of velocities.
      high*=1-.182*smooth(2,5,t)
      const low=(.34+.34*Math.cos((t-2)*PI/4.6))*smooth(-11,-4,t)*smooth(18,10,t)
      h+=low+(high-low)*smooth(-2.7,.75,d)
    }
    // Rolling run-out, with a low inside line.
    h+=.73*smooth(17,22,t)*smooth(31,23,t)
  }else{
    const t=s-BACK
    if(t<=18)h+=(.59+.38*smooth(-4,1,d))*(.95+.21*Math.cos(t*PI/9))*Math.sin(t*PI/4.5)**2
  }
  return h+.023*Math.sin(d*2.7+s*2*PI*4/LAP)*smooth(.5,3,Math.abs(d))
}
export function surface(s:number,d:number){return {...point(s,d),y:level(s,d)}}
export const WHEELBASE=1.02, TIRE=.261
export function wheelPair(s:number,d:number){
  const f=level(s+WHEELBASE/2,d), b=level(s-WHEELBASE/2,d)
  return {y:(f+b)*.5,pitch:Math.atan2(f-b,WHEELBASE)}
}
// Fit the articulated axles after interpolation. Project both hubs in world space
// so the lateral motion, shorter inside radius and the changing pitch all count.
export function fitAxles(s:number,d:number,steer:number,pitch:number){
  const {angle,x,z}=point(s,d)
  const dx=Math.cos(angle+steer)*WHEELBASE*.5,dz=Math.sin(angle+steer)*WHEELBASE*.5
  let front=0,back=0
  for(let i=0;i<5;i++){
    const c=Math.cos(pitch)
    const a=nearest(x+c*dx,z+c*dz),b=nearest(x-c*dx,z-c*dz)
    front=level(a.s,a.d);back=level(b.s,b.d)
    const next=Math.asin(clamp((front-back)/WHEELBASE,-.94,.94))
    if(Math.abs(next-pitch)<.001){pitch=next;break}
    pitch=.28*pitch+.72*next
  }
  return {y:(front+back)*.5,pitch}
}
export function nearest(x:number,z:number){
  const a=x<37?x-37:x>107?x-107:0, b=z-45.5
  if(a===0)return {s:z>45.5?FRONT+x-37:wrap(60-x),d:Math.abs(b)-R}
  return {s:a<0?WEST+R*Math.atan2(-a,-b):EAST+R*Math.atan2(a,b),d:Math.hypot(a,b)-R}
}
export function ground(x:number,z:number){
  const {s,d}=nearest(x,z), gap=Math.abs(d)-half(s)
  if(gap<=0)return level(s,d)
  if(cantera){
    const edge=level(s,Math.sign(d)*half(s))
    const terrace=2+8*smooth(28,4,x)*smooth(10,33,z)+smooth(17,10,z)
    const apron=x<8||x>107&&d<0?1.1:z>65?2:2.85
    return edge+(terrace-edge)*smooth(0,apron,gap)
  }
  const dx=x-74.6-(z-80)*.24-Math.sin(.65*z)*.67
  const cut=smooth(8.4,2,Math.abs(dx))*smooth(77,81,z)
  const soil=.025+.13*Math.sin(x*.25+z*.31)+.07*Math.sin(x*.67-z*.59)+.03*Math.cos(x*1.75+z)
  const h=level(s,Math.sign(d)*half(s))
  const deck=smooth(55,62,x)*smooth(72,70.7,x)*smooth(75,78,z)
  return h+(soil-h)*smooth(0,Math.min(4,1.4+h*1.1)*(1-.73*deck),gap)-cut*(2.6+.14*Math.cos(x*3.1))
}
