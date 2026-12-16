import * as T from 'three'
import { Model, type V, canvas, mat, sign, pose, dark, white, ochre, steel, kits } from './model.ts'
import { FRONT, WEST, EAST, LAP, LIP, half, ground, point, level, rand, smooth, nearest, cantera } from './track.ts'
import { cornisa, quarry } from './quarry.ts'
import type { Director } from './camera.ts'
import type { Race } from './race.ts'

export type CrowdSpot={x:number,y:number,z:number,angle:number,walk:boolean,staff:boolean}
const pine='#835d3d',glass='#495f64',navy='#183b4b',rust='#d44b24',alloy='#c6c8bf'
const wheel=new T.TorusGeometry(.31,.108,6,12)
const rim=new T.TorusGeometry(.248,.021,4,16)
const box=new T.BoxGeometry()
export function venue(root:T.Object3D,director:Director,wind:{value:number}){
  const m=new Model(),detail=new Model(),rng=rand(625),spots:CrowdSpot[]=[]
  const pad=cantera?2:0
  if(cantera){
    quarry(root)
    cornisa(root)
    solid(35,53,7,5,5.6)
    solid(104,51,8,6,5.6)
  }
  function solid(x:number,z:number,w:number,d:number,h:number){
    director.barriers.push(new T.Box3(new T.Vector3(x-w/2,-1,z-d/2),new T.Vector3(x+w/2,h,z+d/2)))
  }
  function crowd(x:number,z:number,angle=0,y=ground(x,z),staff=false,walk=false){
    spots.push({x,y,z,angle,staff,walk})
  }
  const flagMats=new Map<string,T.MeshStandardMaterial>()
  function flag(x:number,z:number,c:string,h=4.3,wide=false){
    const y=ground(x,z)
    m.cyl([x,y+h/2,z],.036,h+.3,steel);m.cyl([x,y+.08,z],.29,.2,dark)
    const key=c+wide
    if(!flagMats.has(key)){
      const map=canvas(96,256,g=>{
        g.fillStyle=c;g.fillRect(0,0,96,256)
        g.fillStyle='#fff5df'
        for(let i=0;i<2;i++){
          const y=153+i*40
          g.beginPath();g.moveTo(0,y);g.lineTo(96,y-46);g.lineTo(96,y-23);g.lineTo(0,y+23);g.fill()
        }
        g.font='900 48px Arial';g.textAlign='center';g.fillText('A',48,75)
      })
      const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.84})
      material.onBeforeCompile=s=>{
        s.uniforms.clock=wind
        s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.z+=uv.x*(.08+.15*sin(uv.x*6.+position.y*1.7-clock*4.8+modelMatrix[3].x));
        transformed.y+=.085*uv.x*cos(2.*clock+position.x*3.);
        `)
      }
      flagMats.set(key,material)
    }
    const w=wide?1.72:.93
    const cloth=new T.Mesh(new T.PlaneGeometry(w,wide?1.26:2.79,6,6),flagMats.get(key))
    cloth.position.set(x+w*.5,y+h-(wide?.58:1.32),z);cloth.castShadow=true;root.add(cloth)
  }
  // Fabric canopies with sewn contrasting stripes, perimeter valances and open service bays.
  function tent(x:number,z:number,w:number,c:string,i:number){
    const y=ground(x,z),a=w/2,h=y+2.5,top:V=[x,h+.31*w,z]
    const corners:V[]=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([dx,dz])=>[x+dx*a,h,z+dz*a])
    for(let j=0;j<4;j++){
      const u=corners[j],v=corners[(j+1)%4]
      m.tri(u,v,top,c)
      const base:V=[u[0],h-.35,u[2]],end:V=[v[0],h-.35,v[2]]
      m.quad(u,base,end,v,c)
      m.rod([u[0],ground(u[0],u[2])-.05,u[2]],u,.085,alloy)
      m.rod(u,top,.049,new T.Color(c).multiplyScalar(.79))
      detail.cyl([u[0],ground(u[0],u[2])+.072,u[2]],.22,.15,steel)
      if(i<5&&j%2===1){
        const uv=(s:number,t:number):V=>[u[0]*(1-s-t)+v[0]*s+x*t,h+(top[1]-h)*t+.012,u[2]*(1-s-t)+v[2]*s+z*t]
        for(const b of [.182,.247])detail.quad(uv(b,.01),uv(b+.035,.01),uv(b+.035,.43),uv(b,.43),i===3?navy:white)
      }
    }
    solid(x,z,w,w,top[1])
    m.box([x,y+.85,z+a-.94],[w*.52,.1,.85],alloy)
    for(const side of [-1,1]){
      m.box([x+side*w*.21,y+.4,z+a-.94],[.075,.85,.7],steel)
      detail.box([x+side*(a-.8),y+.31,z-.2],[.9,.63,.88],side>0?rust:glass)
      detail.box([x+side*(a-.8),y+.65,z-.2],[.98,.08,.95],white)
      // Recessed handles, cooler catches, truss and spare spoked wheels.
      const cx=x+side*(a-.8),wx=x+side*w*.194,wz=z+a-.41,wy=ground(wx,wz)+.267
      detail.box([cx,y+.41,z+.252],[.26,.076,.033],alloy)
      for(const dx of [-.31,.31])detail.box([cx+dx,y+.586,z+.262],[.063,.14,.045],steel)
      detail.rod([x+side*a,h-.05,z+a],[x+side*(a-.81),h-.48,z+a],.044,alloy)
      detail.rod([x+side*(a-.81),h-.48,z+a],[x+side*(a-1.62),h-.05,z+a],.044,alloy)
      detail.add(rim,pose([wx,wy,wz],[1,1,1],-.27,side*.13),dark)
      for(let k=0;k<8;k++){
        const u=.244*Math.cos(k*.393),v=.244*Math.sin(k*.393),w=-v*.267-side*u*.13
        detail.rod([wx+u,wy+v,wz+w],[wx-u,wy-v,wz-w],.009,steel)
      }
      detail.cyl([wx,wy,wz],.026,.08,navy,Math.PI/2)
    }
    for(let n=0;n<4;n++){
      const lx=x+w*(n-1.5)*.109+rng()*.11,lz=z+a-.97+.16*(n%2)
      detail.cyl([lx,y+1.06,lz],.086,.32,n%2?ochre:navy)
      detail.cyl([lx,y+1.228,lz],.067,.052,white)
      detail.cyl([lx,y+1.262,lz],.034,.023,rust)
      detail.cyl([lx,y+1.063,lz],.088,.074,white)
    }
    if(i<5){
      crowd(x+.46,z+a-.22,Math.PI*.93,ground(x+.46,z+a-.22),true)
      sign(root,['SERVICE   01','Nº 02    •    CREW','RACE    HQ','FEED   ZONE','SERVICE   05'][i],c,i===3?navy:white,[x,h-.17,z+a+.012],1.94,.31)
    }
  }
  const colors=cantera?['#204957','#f9b621','#253841','#fffcdf','#ffb40d']:[navy,'#f2a511','#da4825','#fff8df','#244a83']
  colors.forEach((c,i)=>tent(47+i*9.5,40.7,7.42,c,i))
  tent(45,52,5.1,white,5);tent(65,52,5.1,'#789c91',6);tent(85,52,5.1,ochre,7)
  // Each van is built in local space. Wheels, hubcaps, glass, vents, split doors and lights.
  function van(x:number,z:number,len:number,angle:number,tint:string){
    const b=new Model(),a=len/2
    b.box([-.7,1.66,0],[len-1.4,2.48,2.78],tint)
    b.box([a-1,1.09,0],[2,.98,2.56],tint)
    b.box([a-1,1.91,0],[1.4,.99,2.47],glass);b.box([a-1,2.48,0],[1.67,.18,2.64],tint)
    b.box([a-.19,1,0],[.38,.84,2.51],tint)
    b.box([0,.54,0],[len,.19,2.86],steel)
    for(let j=0;j<3;j++){
      b.box([-a+1.5+1.63*j,2.98,.12],[1.24,.135,1.28],j?alloy:glass)
      for(let k=0;k<5;k++)b.box([-a+1.05+1.63*j+k*.21,3.06,.12],[.036,.023,1.21],steel)
    }
    b.box([a+.018,.9,0],[.053,.4,1.38],dark)
    for(let j=0;j<4;j++)b.box([a+.054,.772+j*.085,0],[.03,.025,1.38],alloy)
    b.box([a+.06,.59,0],[.058,.19,.52],ochre)
    for(const side of [-1,1]){
      const z1=side*1.4
      b.box([-.7,1.18,z1],[len-1.45,.115,.036],navy)
      b.box([-.7,1.05,z1],[len-1.45,.041,.036],ochre)
      for(let j=0;j<(len>8?3:2);j++)b.box([-a+1.4+j*1.63,2.05,z1],[1.24,.785,.04],glass)
      b.box([-a+.045,1.21,side*.69],[.1,1.81,1.27],alloy)
      b.box([a-.935,1.92,side*1.25],[.096,1.18,.085],tint)
      b.box([a-.73,1.61,side*1.39],[.11,.1,.45],tint)
      b.box([a-.73,1.73,side*1.589],[.265,.324,.078],dark)
      b.box([a-2.26,1.575,z1],[.033,2.49,.033],steel)
      b.box([a-2.59,1.51,z1],[.28,.064,.05],dark)
      b.box([a+.025,1.17,side*.85],[.07,.24,.43],white)
      b.box([a-len,1.08,side*1.24],[.09,.49,.136],rust)
      for(const f of [-a+1.55,a-1.22]){
        b.cyl([f,.51,side*1.29],.52,.38,dark,Math.PI/2)
        b.cyl([f,.51,side*1.503],.283,.052,alloy,Math.PI/2)
      }
    }
    m.add(b.geometry(),pose([x,ground(x,z)-.025,z],[1,1,1],0,angle), '#ffffff')
    solid(x,z,Math.abs(len*Math.cos(angle))+2.8*Math.abs(Math.sin(angle)),Math.abs(len*Math.sin(angle))+2.8*Math.abs(Math.cos(angle)),3.2+pad)
  }
  van(40,31.8,11.3,-.012,white);van(57.4,31.9,8.2,-.035,'#efeada');van(72,31.7,10.6,.018,white);van(87,31.8,8.4,0,'#f0ece5')
  van(104,40,7.4,.53,'#cfd8d3')
  if(!cantera){van(99,52.7,7.1,1.54,white);van(32,48.9,7.55,-1.72,'#dfded1')}
  function container(x:number,z:number,angle:number,c:string,y=0){
    const a=new Model().box([0,1.51,0],[8,3,3.2],c)
    for(const sign of [-1,1])for(let i=-14;i<15;i++)a.box([i*.267,1.5,sign*1.601],[.114,2.88,.055],new T.Color(c).multiplyScalar(.8))
    for(const sign of [-1,1]){
      a.box([sign*4,1.5,0],[.12,2.92,3.25],steel)
      for(const dir of [-1,1]){
        a.box([sign*4.08,1.5,dir*.771],[.047,2.68,1.49],c)
        a.box([sign*4.119,1.5,dir*.52],[.053,2.57,.055],alloy)
        a.box([sign*4.16,1.23,dir*.33],[.08,.063,.47],steel)
        a.box([0,3.03,dir*1.49],[8.05,.1,.085],steel)
      }
    }
    for(let i=-14;i<15;i++)a.box([i*.267,3.015,0],[.114,.052,3.08],new T.Color(c).multiplyScalar(.78))
    m.add(a.geometry(),pose([x,y+ground(x,z),z],[1,1,1],0,angle),'#ffffff')
  }
  container(33,40,-.03,glass);container(117,40,1.36,rust);container(117,40,1.36,navy,3)
  solid(117,40,6,9,6.3+pad)
  for(let i=0;i<3;i++)detail.box([115.8-.33*i,4.73+pad,37.9+1.71*i],[.24,1.2,1.5],glass,0,-.21)
  // Three staggered aluminum bleacher banks.
  for(const [group,x] of [32,63,94].entries()){
    const z=7.4,w=21.5,bench=cantera?3:0
    for(let row=0;row<4;row++){
      const b=bench+.45+row*.58,t=z-row*1.62
      m.box([x,b,t],[w,.18,1.62],'#9c9080')
      m.box([x,b+.04,t+.77],[w,.13,.128],alloy)
      for(const a of [-10.6,-5,0,5,10.6])m.box([x+a,(b+bench)*.5-.07,t],[.075,b-bench+.37,.11],steel)
      for(let i=0;i<19;i++){
        if(rng()<.14||i===9)continue
        crowd(x+(i-9)*1.105+rng()*.25,t+.11,rng()*.48-.24,b+.08)
      }
    }
    for(let i=-10;i<=10;i+=2)m.box([x+i,2.57+bench,z-5.6],[.072,2.4,.072],steel)
    for(const y of [2.77,3.55])m.box([x,y+bench,z-5.6],[21.5,.065,.065],steel)
    for(let i=0;i<10;i++)crowd(x-10+20*rng(),z+1.74+rng()*1.6,rng()*.82-.41)
    solid(x,z-2,w,6,3.8+bench)
  }
  // Gantry, lattice legs, sponsor panels and the dropping start bar.
  for(const z of [12.07,25.93]){
    for(const a of [-.36,.36])m.box([60+a,3.56+pad,z],[.105,7.19,.154],navy)
    for(let i=0;i<8;i++)m.rod([59.64,i*.86+pad,z],[60.36,i*.86+.78+pad,z],.079,alloy)
    m.box([60,.66+pad,z],[.98,1.42,.96],cantera?ochre:rust)
  }
  m.box([60,6.93+pad,19],[.66,1.59,14.5],navy)
  m.box([60,7.78+pad,19],[.71,.119,14.6],ochre)
  for(const s of [-1,1])sign(root,cantera?'CANTERA DEL CÓNDOR':'ARROYO   /   OPEN',navy,white,[60+s*.34,6.99+pad,19],11.4,1.49,s*Math.PI/2)
  const bar=new Model()
  for(let i=0;i<=10;i++)bar.rod([0,0,(i-5)*1.09],[0,.53,(i-5)*1.09],.052,steel)
  bar.box([0,.53,0],[.06,.07,10.98],ochre)
  const gate=bar.put(root);gate.position.set(60.38,level(0,0)+.01,19)
  if(!cantera){
    // Fascia and timbers anchored against the outer lip.
    const slope=(s:number,offset:number):V=>{
      const d=half(s)+offset,{x,z}=point(s,d)
      return [x,level(s,d)+.015,z]
    }
    const boards=['#737b7e','#717a7c','#838783','#767c7e','#797f81']
    for(let i=0;i<42;i++){
      const s=LIP-14.7+i*.35
      const deck=(s:number,j:number):V=>{
        const d=half(s)-j*(half(s)+.34)/12
        const pt=point(s,d)
        return [pt.x,level(s,d)+.014,pt.z]
      }
      for(let j=0;j<12;j++){
        const u=deck(s,j),v=deck(s,j+1),a=deck(s+.35,j),b=deck(s+.35,j+1)
        const c=j===0||j===11?(i%6<3?ochre:'#3d4140'):boards[(i*3+j%2)%boards.length]
        m.quad(u,a,b,v,c)
        if(j===0||j===11)detail.rod(u,a,.049,steel)
        if(i%2===0)detail.rod(u,v,.032,'#4f5150')
      }
      const a=slope(s,0),b=slope(s+.35,0)
      const bottom=(a:V):V=>[a[0],ground(a[0],a[2]+.64),a[2]+.64]
      const outside=(a:V):V=>[a[0],a[1]-.085,a[2]+.61]
      m.quad(a,b,outside(b),outside(a),'#4a4d4a')
      m.rod(outside(a),outside(b),.17,navy)
      if(i%6===0&&i>=6){
        const end=outside(slope(s+2.1,0))
        m.rod(bottom(a),outside(a),.15,'#524537')
        m.rod(bottom(a),end,.133,alloy);m.rod(bottom(slope(s+2.1,0)),outside(a),.11,steel)
      }
    }
    m.rod([71,ground(71,78.32),78.32],[71,level(LIP,5.9),78.32],.22,navy)
  }
  // Course furniture follows the camber and never intrudes into the wheel path.
  function enclosure(s:number,side:number,len:number,pattern:number){
    const at=(n:number,z:number):V=>{
      const d=side*(half(n)+(side===1?1.02:1.29)),{x,z:b}=point(n,d)
      return [x,ground(x,b)+z,b]
    }
    for(let i=0;i<len;i+=2){
      const t=s+i,a=at(t,.06),b=at(t+2,.06),c=at(t+2,.99),d=at(t,.99)
      if(pattern===0){
        const tint=i%8<4?'#cb9c46':'#e2b66c'
        const l=new T.Vector3(...a),r=new T.Vector3(...b)
        m.add(box,pose(l.lerp(r,.5).add(new T.Vector3(0,.42,0)).toArray(),[1.94,.9,.91],0,-point(t+1).angle),tint)
        continue
      }
      m.rod(at(t,-.16),at(t,1.19),.075,steel)
      if(pattern===2){
        m.rod(at(t,.68),at(t+2,.68),.044,steel);m.rod(d,c,.059,alloy)
      }else{
        const col=[navy,white,ochre,white,rust,navy][Math.floor(i/4)%6]
        m.quad(a,b,c,d,col)
        if(i%4===0)for(const g of [.32,.56])detail.quad(at(t+g,.19),at(t+g+.18,.19),at(t+g+.54,.84),at(t+g+.36,.84),col===white?navy:white)
      }
    }
  }
  enclosure(1,-1,34,1);enclosure(11,1,28,0);enclosure(WEST+44,-1,33,2)
  enclosure(FRONT-22,-1,35,1);enclosure(FRONT+(cantera?55:45),1,cantera?18:28,0)
  enclosure(EAST-13,-1,44,1);enclosure(EAST+12,1,34,2)
  enclosure(EAST+57,-1,29,1);enclosure(LAP-43,1,41,0)
  function tires(s:number,side:number,n:number){
    for(let j=0;j<n;j++){
      const t=s+j*.87,d=(half(t)+1)*side,{x,z}=point(t,d)
      for(let k=0;k<2+(j%4===0?1:0);k++)detail.add(wheel,pose([x,ground(x,z)+.105+.21*k,z],[1,1,1],Math.PI/2),dark)
    }
  }
  tires(WEST+29,1,14);tires(FRONT-24,1,10)
  if(!cantera)tires(FRONT+41,1,9)
  tires(EAST+39,-1,12);tires(LAP-36,-1,11)
  for(let i=0;i<6;i++){
    const x=25+i*16
    flag(x,61.6,[ochre,navy,rust,navy,rust,ochre][i],4+1.2*rng())
    flag(x,11,[rust,ochre,navy][i%3],3.7,true)
  }
  for(let i=0;i<39;i++){
    const x=33+rng()*70,z=56.7+4*rng()
    if(i%2===0){
      const y=ground(x,z)
      detail.cyl([x,y+.51,z],.318,1.03,i%4?rust:navy)
      for(const h of [.12,.66,.97])detail.cyl([x,y+h,z],.329,.051,h===.66?white:steel)
    }
    else detail.add(wheel,pose([x,.16+pad,z],[1,1,1],Math.PI/2),dark)
  }
  for(let i=0;i<74;i++){
    const s=LAP*rng(),d=-(half(s)+3.6+2.1*rng()),{x,z,angle}=point(s,d)
    if(x>=30&&x<108&&z<34||x>110&&z<48)continue
    crowd(x,z,-angle+(rng()-.5)*.46,ground(x,z),i%7===0)
  }
  for(let i=0;i<21;i++)crowd(39+56*rng(),i%2?48.24:35.97,Math.PI*.5,undefined,i%3===0,true)
  const rail=rand(942)
  for(let i=0;i<49;i++){
    const s=WEST+3+i*1.61+(i%4)*.22,d=half(s)+3.05+rail()*.84
    if(rail()<.39)continue
    const {x,z,angle}=point(s,d)
    crowd(x,z,-angle+Math.PI+(rail()-.5)*.53)
  }
  for(let i=0;i<11;i++)crowd(104+rail()*13,9+rail()*3,rail()-.5)
  for(const [x,z] of [[56,47],[42,38],[90,47],[35,58],[92,53],[73,59],[109,44],[19,42],[27,30],[79,37]])crowd(x,z,rng()*6.28)
  // Service stands, work wheels, parts drawers and reserved crew staging bays.
  for(const [x,z] of [[53,53],[72,54],[91,52],[37,42]]){
    const y=ground(x,z)
    crowd(x+.89,z-.62,-.6,ground(x+.89,z-.62),true)
    detail.box([x-1.4,y+.5,z],[1.16,1.03,.72],rust)
    for(let k=1;k<5;k++)detail.box([x-1.4,y+k*.204,z+.369],[1.13,.041,.04],dark)
    m.rod([x,y,z],[x,y+1.67,z],.072,steel)
    for(const dir of [-1,1]){
      m.rod([x,y+.46,z],[x+.54*dir,y,z],.054,dark)
      detail.add(rim,pose([x+dir*.49,y+.9,z+.08],[1,1,1]),dark)
      for(let j=0;j<7;j++){
        const rx=.244*Math.cos(j*.449),ry=.244*Math.sin(j*.449)
        detail.rod([x+dir*.49+rx,y+.9+ry,z+.08],[x+dir*.49-rx,y+.9-ry,z+.08],.011,steel)
      }
      detail.rod([x+dir*.49,y+.9,z+.08],[x+dir*.195,y+1.3,z+.08],.052,ochre)
      detail.rod([x,y+.95,z+.08],[x+dir*.195,y+1.3,z+.08],.048,ochre)
    }
    detail.rod([x-.195,y+1.3,z+.08],[x+.195,y+1.3,z+.08],.048,ochre)
    detail.box([x-.2,y+1.38,z+.08],[.225,.064,.12],dark)
  }
  sign(root,'PIT   /   01',navy,white,[33,2.16+pad,41.79],5.7,.94,-.03)
  const fabric=mat(.85);fabric.side=T.DoubleSide
  m.put(root,fabric);detail.put(root,fabric,false)
  return {spots,animate(race:Race){gate.rotation.z=smooth(-.1,.16,race.time)*Math.PI*.5}}
}
