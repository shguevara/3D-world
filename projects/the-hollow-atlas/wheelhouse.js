import * as T from 'three'
import {V,PI,D,group,mesh,box,rod,ball,line,glow,batch,flat,hot} from './atlas'
import {teak,iron,cream,striped,glassRoof,plaque} from './finishes'
import {rose,timeFace,logFace,logAngle,seal,joinery,polished as brass} from './cabinet'

const timber=joinery(),needle=flat(0xa31d12),black=flat(0x1e1310),pearl=flat(0xffedb1)
// Distinct wheel patterns, joinery and window profiles for each vessel.
const patterns={
 Aster:  [10,0x982e19,0xb45632,.355,'arch'],
 Petrel: [ 6,0x135554,0xc19863,.418,'open'],
 Vesper: [12,0x17253a,0x854733,.338,'liner'],
 Linnet: [ 8,0x29528d,0xe0ac63,.368,'river'],
 Boreal: [ 6,0x32473a,0x885c41,.39,'work'],
 Saffron:[ 8,0x881e36,0xc56429,.372,'silk'],
 Ondine: [10,0x562c73,0x914c4b,.348,'glass']
}
function hoop(p,mat,r,t,z=0){
 return mesh(p,new T.TorusGeometry(r,t,8,64),mat,0,0,z)
}
function disc(p,m,r,z,d=.006){
 const o=rod(p,m,0,0,z,r,r,d,48)
 o.rotation.x=PI/2
 return o
}
function print(p,m,r,z){
 return mesh(p,new T.CircleGeometry(r,64),m,0,0,z)
}
function dial(parent,mat,x,y,z,r,tilt){
 const g=group(parent)
 g.position.set(x,y,z);g.rotation.set(-tilt,-x*.74,0,'YXZ')
 disc(g,iron,r*1.13,-.02,.045)
 disc(g,brass,r*1.11,-.008,.023)
 hoop(g,brass,r*1.08,.004)
 hoop(g,brass,r,.005,.005)
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4
  ball(g,black,Math.sin(a)*r*1.05,Math.cos(a)*r*1.05,.004,.0018)
 }
 batch(g)
 const face=print(g,mat,r,.004)
 return {g,face}
}
function hand(parent,mat,length,w,z){
 const g=group(parent);g.position.z=z
 const shape=new T.Shape()
 shape.moveTo(0,length);shape.lineTo(-w*.48,length*.72);shape.lineTo(-w,-length*.22)
 shape.lineTo(w,-length*.22);shape.lineTo(w*.48,length*.72);shape.closePath()
 mesh(g,new T.ShapeGeometry(shape),mat)
 return g
}
function lantern(parent,x,y,z,r){
 rod(parent,hot,x,y,z,r*.72,r,r*2.23,16)
 for(const s of [-1,1]){
  rod(parent,brass,x,y+s*r*1.14,z,r*1.15,r*1.14,.009,16)
  rod(parent,black,x,y+s*r*1.32,z,r*.87,r*.87,.006,16)
 }
 rod(parent,brass,x,y+r*1.65,z,r*.42,r*1.18,r*.65,16)
 for(let k=0;k<6;k++){
  const a=k*PI/3
  line(parent,brass,V(x+r*Math.sin(a),y-r,z+r*Math.cos(a)),V(x+r*.82*Math.sin(a),y+r,z+r*.82*Math.cos(a)),.0018)
 }
 glow(parent,x,y,z+.042,r*7.1,0xff9934,.47)
}
function helm(parent,count,wood,coat,emblem){
 const g=group(parent);g.scale.setScalar(.92);g.position.set(0,.24,-.073);g.rotation.x=-.19
 const rim=.126
 for(const [r,t,m,z] of [[rim,.013,wood,0],[rim-.011,.0026,brass,.004],[rim+.01,.0026,brass,.007],[rim,.0016,brass,.013]])hoop(g,m,r,t,z)
 for(let i=0;i<count;i++){
  const a=i*2*PI/count
  // Turned spokes with ferrules, collars and a distinct king spoke.
  for(const [h,l,b,t,m] of [[.042,.041,.008,.011,wood],[.066,.013,.009,.006,brass],[.093,.048,.005,.008,wood],[.11,.012,.009,.007,brass],[.143,.014,.008,.01,brass],[.16,.023,.01,.005,i?wood:coat],[.174,.006,.008,.01,brass]]){
   rod(g,m,Math.sin(a)*h,Math.cos(a)*h,0,b,t,l,12).rotation.z=-a
  }
  ball(g,i?brass:pearl,Math.sin(a)*rim,Math.cos(a)*rim,.013,.0036)
 }
 disc(g,brass,.04,.004,.041);disc(g,coat,.035,.026)
 hoop(g,brass,.032,.003,.03)
 print(g,emblem,.029,.031)
 batch(g)
 return g
}
// Curved fanlights and triangular braces sit in the upper window corners.
function fanlight(g,x,side,style,coat,wood){
 const r=style==='liner'?.137:style==='work'?.069:.11
 const trim=style==='glass'||style==='liner',shade=style==='glass'?glassRoof:style==='silk'?striped:coat
 const corner=V(x,.721,-.262)
 const rim=a=>V(x-side*r*(1-Math.cos(a)),.721-r*(1-Math.sin(a)),-.262)
 const a=rim(0),b=rim(PI/2)
 if(style==='work'){
  line(g,iron,a,b,.015)
  for(const d of [.18,.5,.82])ball(g,brass,...a.clone().lerp(b,d).add(V(0,0,.013)).toArray(),.005)
  return
 }
 const shape=new T.Shape()
 shape.moveTo(x,.721)
 for(let j=0;j<=16;j++){
  const v=rim(j*PI/32)
  shape.lineTo(v.x,v.y)
  if(j)line(g,brass,rim((j-1)*PI/32),v,.0042)
  if(trim&&j%4===0)line(g,brass,corner,v,.002)
 }
 shape.closePath()
 mesh(g,new T.ShapeGeometry(shape),style==='arch'?wood:shade,0,0,-.265)
 ball(g,brass,x-side*.009,.712,-.258,.008)
 if(trim){
  const brooch=hoop(g,brass,.013,.002)
  brooch.position.set(x-side*.018,.703,-.253)
  ball(g,shade,x-side*.018,.703,-.25,.009)
 }
}
function structure(p,detail,wood,coat,span,style,name){
 const open=style==='open',river=style==='river',work=style==='work',liner=style==='liner'
 const panel=river?cream:work?coat:wood
 box(p,teak,0,.009,0,1.076,.039,.65)
 for(const s of [-1,1]){
  // Side wings and timber-capped sill.
  box(p,panel,s*.505,.145,0,.027,.26,.63)
  box(p,brass,s*.505,.273,0,.04,.009,.633)
  box(p,wood,s*.505,.284,0,.046,.018,.644)
  for(const z of [-.27,.275])box(p,panel,s*.506,open?.16:.369,z,.034,open?.29:.72,.04)
  const x=s*span
  if(!open){
   box(p,panel,x,.46,-.278,.035,.526,.039)
   for(const dx of [-.015,.015])box(detail,brass,x+dx,.496,-.257,.003,.43,.004)
   box(detail,coat,x,.494,-.256,.018,.427,.005)
   for(const y of [.348,.479,.615,.68])ball(detail,brass,x,y,-.25,.003)
   fanlight(detail,x,s,style,coat,wood)
   if(liner||style==='glass'){
    for(const dx of [-1,1])line(detail,brass,V(x+dx*.024,.516,-.252),V(x,.601,-.252),.002)
    for(const dx of [-1,1])line(detail,brass,V(x+dx*.024,.516,-.252),V(x,.431,-.252),.002)
   }
  }
  const lampX=open?s*.37:x+s*.054
  const lampY=open?.384:.552
  line(p,brass,V(lampX,open?.304:.641,-.222),V(lampX,lampY,-.222),.005)
  if(!open)line(p,brass,V(x,.641,-.263),V(lampX,.641,-.222),.005)
  lantern(detail,lampX,lampY,-.222,open?.026:.032)
 }
 if(!open){
  box(p,panel,0,.758,-.276,1.06,.081,.054)
  const roof=style==='glass'?glassRoof:style==='silk'?striped:work?iron:coat
  box(p,roof,0,.8,.007,1.119,.038,.714)
  for(const y of [.72,.752,.785])box(detail,brass,0,y,-.244,1.06,.004,.006)
  box(p,brass,0,.778,-.351,1.12,.011,.012)
  if(style==='silk'||style==='glass'||river)for(let i=-11;i<=11;i++){
   if(style==='silk'&&i%2===0){
    line(detail,brass,V(i*.045,.711,-.265),V(i*.045,.684,-.265),.001)
    rod(detail,coat,i*.045,.678,-.265,.003,.009,.018)
    ball(detail,brass,i*.045,.688,-.265,.004)
   }
   const arch=hoop(detail,style==='silk'?coat:brass,.023,.003)
   arch.position.set(i*.045,.725,-.27)
  }
  for(let j=-3;j<=3;j++)box(detail,wood,j*.15,.767,.003,.017,.023,.67)
 }
 box(p,panel,0,.146,-.28,1.05,.28,.046)
 box(p,wood,0,.265,-.26,1.051,.12,.102)
 box(p,brass,0,.302,-.261,1.055,.006,.114)
 box(p,coat,0,.314,-.261,1.058,.018,.12)
 box(detail,brass,0,.325,-.261,1.05,.004,.114)
 box(detail,wood,0,.33,-.261,1.05,.009,.112)
 for(const s of [-1,1]){
  for(const y of [.214,.255])box(detail,brass,s*.27,y,-.20,.406,.004,.012)
  for(let k=0;k<9;k++)ball(detail,brass,s*(.106+k*.049),.314,-.199,.0034)
 }
 box(p,wood,0,.125,-.153,.978,.184,.113)
 for(const y of [.066,.202,.216])box(detail,brass,0,y,-.096,.98,.004,.004)
 for(const s of [-1,1]){
  box(detail,coat,s*.27,.133,-.096,.398,.113,.005)
  for(let k=0;k<8;k++)box(detail,wood,s*(.1+k*.048),.133,-.091,.042,.106,.007)
  for(const y of [.079,.189])box(detail,brass,s*.269,y,-.086,.399,.003,.005)
 }
 const label=plaque(name)
 box(detail,brass,0,.37,-.247,.189,.052,.012)
 mesh(detail,new T.PlaneGeometry(.181,.045),label,0,.37,-.24)
 for(const s of [-1,1])ball(detail,brass,s*.088,.37,-.239,.0028)
}
export function bridge(boat,spec){
 const {name,hull}=spec
 const [count,tint,stain,span,style]=patterns[name]
 const wood=timber.clone();wood.color.setHex(stain)
 const coat=new T.MeshStandardMaterial({color:tint,roughness:.31,metalness:.16})
 const p=group(boat),detail=group(p)
 p.position.set(0,hull.bridge,hull.helm)
 p.scale.setScalar(.86)
 const eye=V(0,.59,.34).multiplyScalar(p.scale.x).add(p.position)
 structure(p,detail,wood,coat,span,style,name)
 box(p,wood,0,.137,-.126,.094,.241,.096)
 const wheel=helm(detail,count,wood,coat,seal(name,tint))
 const compass=dial(detail,rose,-.221,.329,-.098,.069,.456)
 const log=dial(detail,logFace,.221,.329,-.098,.069,.456)
 const clock=dial(detail,timeFace,.388,.335,-.131,.044,.375)
 for(const d of [compass,log,clock]){
  const g=d.g
  d.stand=group(detail)
  d.stand.position.set(g.position.x,.212,g.position.z-.02)
  rod(d.stand,brass,0,.052,0,.019,.024,.105)
  for(const y of [.007,.014,.049])rod(d.stand,brass,0,y,0,.026,.026,.004,20)
  batch(d.stand)
  disc(g,brass,.006,.012,.009)
 }
 const index=hand(compass.g,needle,.019,.006,.011)
 index.position.y=.077;index.rotation.z=PI
 const speedHand=hand(log.g,needle,.06,.004,.009)
 const hour=hand(clock.g,black,.027,.0038,.007)
 const minute=hand(clock.g,needle,.038,.0025,.01)
 // The brass handle travels from full astern through stop to full ahead.
 const lever=group(detail)
 lever.position.set(-.384,.274,-.111)
 for(const s of [-1,1])hoop(lever,brass,.031,.004).position.z=s*.007
 line(lever,brass,V(),V(0,.092,0),.006)
 rod(lever,coat,0,.092,0,.014,.014,.053).rotation.z=PI/2
 for(const s of [-1,1])ball(lever,brass,s*.026,.092,0,.014)
 box(detail,wood,-.384,.24,-.156,.09,.077,.075)
 disc(lever,black,.031,0,.014)
 disc(lever,brass,.018,.009,.009)
 disc(lever,coat,.01,.014)
 ball(lever,brass,0,0,.016,.005)
 batch(lever);batch(p);batch(detail)
 // Keep the exterior readable at globe scale without drawing tiny fittings.
 return {eye,wheel,detail,clock:clock.g,log:log.g,lever,card:compass.face,speedHand,hour,minute,
  update(heading,speed,time,steer,aspect){
   wheel.rotation.z=-steer*1.7
   compass.face.rotation.z=heading
   speedHand.rotation.z=-logAngle(speed)
   lever.rotation.z=-logAngle(speed)*.27
   hour.rotation.z=-time*30*D
   minute.rotation.z=-time*360*D
   const compact=aspect<.85
   for(const d of [log,compass]){
    d.g.position.x=(d===log?1:-1)*(compact?.185:.221)
    d.g.position.z=compact?-.151:-.098
    d.g.position.y=compact?.37:.329
    d.stand.position.set(d.g.position.x,.212,d.g.position.z-.02)
    d.stand.scale.y=compact?1.38:1
   }
  }}
}
