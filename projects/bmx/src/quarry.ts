import * as T from 'three'
import { Model, mat, pose, sign, type V } from './model.ts'
import { FRONT, ground, half, level, nearest, rand } from './track.ts'

const yellow='#ffb11a', light='#ffcb38', ink='#203139', iron='#42535d', nickel='#b0b6b5'
const sAt=(x:number)=>FRONT+x-37
const height=(x:number,d:number)=>level(sAt(x),d)
const top=(x:number,d:number,raise=0):V=>[x,height(x,d)+raise,72+d]

// The shipping edition draws the riding surface from the simulation profile.
// The inset steelwork carries no extra collider or hidden takeoff impulse.
export function cornisa(root:T.Object3D){
  const m=new Model(),fine=new Model()
  const base=(x:number)=>Math.min(height(x,-1),height(x,1),2)-.025
  const truss=(x:number,h:number,z=71.12):V=>[x,height(x,-1)-h,z]
  const bottom=(x:number,z=71.12):V=>[x,base(x)+.16,z]
  // Cut faces for the two separated routes, with a continuous foundation.
  for(let i=0;i<160;i++){
    const a=54+i/4,b=a+.25
    const floor=(x:number,d:number):V=>[x,base(x),72+d]
    m.quad(floor(a,-1),floor(a,1),floor(b,1),floor(b,-1),iron)
    m.quad(top(a,1),floor(a,1),floor(b,1),top(b,1),'#976b44')
    // Recess the back panel behind the cross bracing and close the cut edges.
    m.quad(top(a,-1),floor(a,-1),floor(b,-1),top(b,-1),'#323f47')
    const rail=(x:number,dy:number,z=71.14)=>truss(x,dy,z)
    m.quad(rail(a,0),rail(a,.34),rail(b,.34),rail(b,0),yellow)
    m.quad(top(a,-1),rail(a,0),rail(b,0),top(b,-1),light)
    if(a<89){
      fine.rod(rail(a,.35),rail(b,.35),.08,ink)
      fine.rod(rail(a,.08,71.18),rail(b,.08,71.18),.055,light)
    }
    if(a>55&&b<93){
      const c=i%12<6?ink:yellow
      m.quad(top(a,.99,.012),top(a,.99,.16),top(b,.99,.16),top(b,.99,.012),c)
      fine.quad(top(a,.99,.16),top(a,1.12,.16),top(b,1.12,.16),top(b,.99,.16),c)
    }
  }
  for(let i=0;i<16;i++){
    const a=55+2*i,b=a+2
    if(height(a,-1)<base(a)+.68||height(b,-1)<base(b)+.68)continue
    const middle=bottom(a+1)
    m.rod(bottom(a),truss(a,.31),.22,iron)
    m.rod(truss(a,.31),middle,.145,yellow)
    m.rod(middle,truss(b,.31),.145,yellow)
    m.rod(bottom(a),bottom(b),.18,ink)
    m.box([a,base(a)+.15,71.14],[.55,.32,.55],nickel)
    fine.box([a,height(a,-1)-.35,71.2],[.45,.41,.1],iron)
    for(const p of [-.12,.12])for(const q of [-.12,.12]){
      fine.cyl([a+p,height(a,-1)-.35+q,71.26],.033,.04,nickel,Math.PI/2)
    }
  }
  // Powder-coated panels, diagonal safety markings and small rivets. Each
  // transverse seam samples the real surface instead of a tilted flat box.
  for(let i=0;i<96;i++){
    const a=53+i/6,b=a+1/6
    const deck=(x:number,f:number,h=.012)=>top(x,-1-f*(half(sAt(x))-1),h)
    const spans=[0,.052,.082,.26,.49,.51,.74,.918,.948,1]
    for(let j=0;j<spans.length-1;j++){
      const left=spans[j],right=spans[j+1]
      const edge=j===0||j===8
      const tint=edge?(i%8<4?ink:light):j===1||j===7?light:j===4?'#b87b19':
        ['#eca220','#e9a128','#e5a331','#f1ac29'][((i>>1)+j)%4]
      m.quad(deck(a,left),deck(a,right),deck(b,right),deck(b,left),tint)
    }
    if(i%3===0){
      fine.rod(deck(a,.061,.017),deck(a,.93,.017),.025,'#91631e')
      for(const f of [.105,.895])fine.cyl(deck(a,f,.022),.045,.014,ink)
    }
    if(i<94)for(const f of [.14,.38,.62,.86]){
      fine.rod(deck(a,f,.018),deck(b,f,.018),.019,'#bf8426')
    }
  }
  for(const x of [56,60.6,64.5,65.8,67.1]){
    for(const side of [-1,1])for(let i=0;i<6;i++){
      const p=(n:number,dx:number)=>top(x+dx-n*.106,-3.45+n*side*.25,.034)
      fine.quad(p(i,0),p(i+1,0),p(i+1,.32),p(i,.32),ink)
    }
  }
  for(let i=0;i<16;i++){
    const a=69.02,b=69.22,d=-1-i*.3
    fine.quad(top(a,d,.023),top(b,d,.023),top(b,d-.3,.023),top(a,d-.3,.023),i%2?ink:light)
  }
  // Repeat the yellow motif along the landing strip to make its slope legible.
  for(let i=0;i<54;i++){
    const x=77+i*.25
    for(const f of [0,1]){
      const a=(x:number,z:number)=>top(x,f?-.92-half(sAt(x))+.99+z:-1.06-z,.017)
      fine.quad(a(x,0),a(x,.24),a(x+.25,.24),a(x+.25,0),i%6<4?yellow:ink)
    }
  }
  const painted=mat(.72,.08);painted.side=T.DoubleSide
  m.put(root,painted);fine.put(root,painted,false)
  sign(root,'LA  CORNISA',ink,light,[68.55,4.01,71.36],5.6,.94)
}

// Fractured slate, benches left by the quarry and two idle haul trucks.
export function quarry(root:T.Object3D){
  const rng=rand(5427),rock=new Model(),props=new Model()
  const colors=['#54636c','#677884','#707b82','#869197','#454e58','#74818a','#4c626e']
  const stone=new T.IcosahedronGeometry(.5,0)
  function outcrop(x:number,z:number,w:number,h:number,depth:number){
    const y=ground(x,z)
    const n=6,twist=rng()*.36,t=colors[Math.floor(rng()*colors.length)]
    const layer:V[][]=[]
    for(let tier=0;tier<4;tier++){
      const scale=[1.08,1,.89,.68][tier]
      const ring:V[]=[]
      for(let j=0;j<n;j++){
        const angle=j*2*Math.PI/n+twist,rad=scale*(.44+.12*rng())
        const px=Math.min(143.97,Math.max(.03,x+w*rad*Math.cos(angle)))
        const pz=Math.min(89.97,Math.max(.03,z+depth*rad*Math.sin(angle)))
        const py=tier===0?Math.min(ground(px,pz),y)-.44:y+h*([0,.42,.72,.96][tier]+.1*rng())
        ring.push([px,py,pz])
      }
      layer.push(ring)
    }
    const top:V=[x,y+h,z]
    for(let i=0;i<6;i++){
      const j=(i+1)%n
      for(let k=0;k<3;k++){
        const a=layer[k],b=layer[k+1]
        rock.quad(a[i],b[i],b[j],a[j],new T.Color(t).multiplyScalar([.69,.95,1.14][k]*(.91+rng()*.17)))
      }
      rock.tri(layer[3][i],top,layer[3][j],new T.Color(t).multiplyScalar(1.32))
    }
  }
  for(let i=0;i<265;i++){
    const x=1.9+140*rng(),z=2.3+85.4*rng()
    if(x>6&&x<128&&z>11&&z<80)continue
    if(z<11&&x>19&&x<110||z>79&&x>35&&x<105)continue
    const {s,d}=nearest(x,z)
    if(Math.abs(d)<half(s)+4.2)continue
    const scale=rng()**2,west=x<23, w=1.9+scale*4.4,h=(west?6:3)*scale+.52
    outcrop(x,z,w,h,w*(.58+rng()*.39))
  }
  for(const [x,z,w] of [[23,38,2.2],[23,53,3.4],[27,57,2.5],[110,55,2.6],[112,59,1.9],[113,35,3.3],[116,46,1.3]]){
    for(let i=0;i<6;i++)outcrop(x+(rng()-.5)*3,z+(rng()-.5)*4,w*(.72+.35*rng()),w*(.3+.8*rng()),w)
  }
  // Haul trucks in a fenced maintenance bay. Open beds have individually
  // varied chunks of broken rock, side ribs, a lip, steps and handrails.
  for(const [x,z,angle] of [[35,53,-.18],[104,51,2.74]]){
    const t=new Model()
    t.box([0,.84,0],[6.7,.53,2.92],ink)
    t.box([2.44,1.58,0],[1.99,1.4,3.17],yellow)
    t.box([2.52,2.72,-.36],[1.55,1.13,1.61],'#243f4c')
    t.box([2.45,3.38,-.36],[1.97,.2,1.96],light)
    t.box([3.49,1.67,0],[.09,.67,1.8],ink)
    for(let k=0;k<4;k++)t.box([3.55,1.44+.14*k,0],[.04,.04,1.58],nickel)
    t.box([-.97,1.58,0],[4.78,.31,3.79],yellow)
    t.box([1.29,2.25,0],[.18,1.44,3.84],yellow)
    t.box([-3.21,1.94,0],[.16,.88,3.72],yellow,0,0,.33)
    for(const side of [-1,1]){
      t.box([-1,2.28,side*1.83],[4.63,1.21,.18],yellow)
      for(let j=0;j<=5;j++)t.box([-3.12+.84*j,2.27,side*1.96],[.13,1.26,.13],light,0,0,-.19)
      t.box([-.97,2.93,side*1.84],[4.88,.12,.34],light)
      t.box([3.47,1.81,side*1.27],[.16,.32,.51],'#f8f3de')
      for(const dx of [-2.13,2.21]){
        t.cyl([dx,.88,side*1.53],.9,.79,ink,Math.PI/2)
        t.cyl([dx,.88,side*1.97],.49,.13,yellow,Math.PI/2)
        t.cyl([dx,.88,side*2.05],.24,.1,iron,Math.PI/2)
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8
          t.box([dx+.87*Math.sin(a),.88+.87*Math.cos(a),side*1.53],[.21,.125,.84],'#2e3334',0,0,-a)
        }
      }
    }
    for(let k=0;k<47;k++)t.add(stone,pose([-2.7+3.4*rng(),2.68+rng()*.61,-1.35+2.7*rng()],[.8,.71,1.07],rng()*3,rng()),colors[k%7])
    props.add(t.geometry(),pose([x,ground(x,z)-.04,z],[1,1,1],0,angle),'#ffffff')
  }
  rock.put(root);props.put(root)
}
