import * as T from 'three'
import {V,PI,group,mesh,box,rod,line,ball,glow,batch,hot,gold} from './atlas'
import {teak,bronze,iron,rope,cream,mahogany,canvas,ruby,emerald,striped,glassRoof,lacquer,plaque,windows} from './finishes'

// Sample a ruled surface. A continuous strip of UVs keeps the plates and
// caulking aligned where the sides taper into the stem.
function skin(parent,mat,rows,columns,sample){
 const geo=new T.PlaneGeometry(1,1,columns,rows)
 const {position,uv}=geo.attributes
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
  const k=j*(columns+1)+i
  const [point,u,v]=sample(i,j)
  position.setXYZ(k,point.x,point.y,point.z);uv.setXY(k,u,v)
 }
 geo.computeVertexNormals()
 return mesh(parent,geo,mat)
}
function rail(parent,points,height=.145){
 for(let k=0;k<points.length;k++){
  const a=points[k],b=points[k-1]
  line(parent,bronze,a,a.clone().add(V(0,height,0)),.009)
  if(b)for(const y of [height*.46,height]){
   line(parent,y===height?mahogany:bronze,a.clone().add(V(0,y,0)),b.clone().add(V(0,y,0)),y===height?.013:.005)
  }
 }
}
function plating(body,trim,h,coat,paint){
 const {stations,half,radius,crown,width}=h
 const rim=(u,s,y=0)=>V(s*radius(u),crown(u)+y,half*u)
 const count=stations.length-1
 skin(body,teak,count,1,(k,j)=>{
  const u=stations[j],p=rim(u,2*k-1)
  return [p,.5+p.x/(2*width),.5+u*.73]
 })
 for(const s of [-1,1]){
  for(const [mat,low,high,w] of [[oxide,-.28,.075,.66],[coat,.075,0,1]]){
   skin(body,mat,1,count,(k,j)=>{
    const u=stations[k],p=rim(u,s)
    p.y=j?(high||crown(u)):low
    if(!j)p.x*=w
    return [p,(u+1)*.8,j]
   })
  }
  for(let j=1;j<=count;j++){
   const a=stations[j-1],b=stations[j]
   line(body,bronze,rim(a,s,-.021),rim(b,s,-.021),.018)
   line(trim,paint,rim(a,s,-.074),rim(b,s,-.074),.016)
  }
  rail(trim,stations.map(u=>rim(u,s*.978)),.13)
  for(let j=0;j<count;j++){
   const a=stations[j],b=stations[j+1],n=Math.round((b-a)*half/.171)
   for(let k=0;k<n;k++){
    const u=a+(b-a)*(k+.5)/n
    if(u<-.86||u>.89)continue
    const p=rim(a,s).lerp(rim(b,s),(k+.5)/n)
    p.y-=.176
    const normal=V(s*(b-a)*half,0,radius(a)-radius(b)).normalize()
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),normal)
    rod(trim,bronze,...p.toArray(),.043,.043,.018,10).quaternion.copy(q)
    rod(trim,(j+k)%4?gold:iron,...p.addScaledVector(normal,.012).toArray(),.032,.032,.011,10).quaternion.copy(q)
   }
  }
 }
 const stern=radius(1)
 box(body,coat,0,(crown(1)+.075)/2,half,stern*2,crown(1)-.075,.016)
 box(body,oxide,0,-.09,half,stern*1.69,.33,.015)
 rail(trim,[-1,0,1].map(s=>rim(1,s)),.13)
}
const oxide=lacquer(0x802e1b)

// Glazed galleries wrap around the ends of each deckhouse.
function gallery(body,trim,panes,y,h,width,start,end,n){
 const path=[[-width*.82,start],[-width,start+.086],[-width,end-.086],[-width*.82,end],
  [width*.82,end],[width,end-.086],[width,start+.086],[width*.82,start],[-width*.82,start]]
 const repeats=[0,1,n+1,n+2,n+6,n+7,n*2+7,n*2+8,n*2+12]
 skin(body,panes,1,path.length-1,(k,j)=>[V(path[k][0],y+j*h,path[k][1]),repeats[k]/12,j])
 const z=(start+end)/2,len=end-start
 box(body,cream,0,y+h-.018,z,width*2+.075,.046,len+.028)
 box(body,teak,0,y+h+.012,z,width*2+.051,.018,len+.022)
 box(body,bronze,0,y+.01,z,width*2+.033,.029,len+.019)
 for(const s of [-1,1]){
  const posts=[]
  for(let j=0;j<=n;j++){
   const k=start+.08+(len-.16)*j/n
   if(j%2===0)box(trim,cream,s*(width+.012),y+h*.5,k,.023,h,.027)
   posts.push(V(s*(width+.025),y+h+.013,k))
  }
  rail(trim,posts,.086)
  box(trim,mahogany,s*(width+.016),y+h*.46,end-.24,.02,h*.88,.117)
  ball(trim,bronze,s*(width+.03),y+h*.45,end-.21,.014)
 }
}
function stack(body,detail,coat,z,bottom,h,r,lean){
 const axis=V(0,1,lean).normalize()
 const segment=(m,y,len,width)=>{
  const o=rod(body,m,0,bottom+y,z+y*lean,width,width,len,22)
  o.quaternion.setFromUnitVectors(V(0,1,0),axis)
 }
 segment(iron,.048,.096,r*1.25)
 segment(coat,h*.46,h*.85,r)
 segment(iron,h*.91,h*.2,r*1.03)
 for(const y of [.15,.73,.81,.99])segment(bronze,h*y,.014,r*1.055)
 const top=V(0,bottom+h*1.015,z+h*lean)
 const lip=mesh(detail,new T.TorusGeometry(r,.014,5,23),iron,...top.toArray())
 lip.quaternion.setFromUnitVectors(V(0,0,1),axis)
 for(const s of [-1,1]){
  line(detail,rope,V(s*r,bottom+h*.8,z+h*lean*.8),V(s*.325,bottom,z+.21),.005)
  rod(detail,bronze,s*(r+.026),bottom+.158,z,.014,.014,.316,6)
  rod(detail,bronze,s*(r+.026),bottom+.307,z,.028,.021,.044,7)
 }
}
function mast(body,detail,z,y,top,colour,signal,stay){
 const h=top-y
 rod(body,mahogany,0,y+h/2,z,.014,.033,h,10)
 line(body,bronze,V(-.385,top-.41,z),V(.385,top-.41,z),.014)
 for(const s of [-1,1]){
  line(detail,rope,V(0,top-.14,z),V(s*.39,y,z-.21),.006)
  line(detail,rope,V(s*.38,top-.41,z),V(s*.32,y,z+.12),.005)
  line(detail,rope,V(s*.38,top-.41,z),V(0,top-.12,z),.004)
 }
 line(body,rope,V(0,top-.155,z),stay,.006)
 const flag=new T.PlaneGeometry(.34,.157,8,1),pos=flag.attributes.position
 for(let k=0;k<pos.count;k++){
  const t=pos.getX(k)+.17
  pos.setXYZ(k,Math.sin(t*21)*.035,top-.156+pos.getY(k)-t*.093,z+t)
 }
 flag.computeVertexNormals();mesh(body,flag,colour)
 ball(body,hot,0,top,z,.04)
 glow(body,0,top,z,1.12,signal,.87)
}
// Clinker-built lifeboat with a shaped keel, gunwale, canvas and two slings.
function tender(parent,s,x,y,z,len){
 const shape=t=>Math.sqrt(Math.max(0,1-t*t))
 const at=(u,side,dy=0)=>V(x+side*shape(u)*.096,y+dy+u*u*.032,z+len*u*.5)
 skin(parent,cream,6,12,(k,j)=>{
  const a=j*PI/6,u=k/6-1
  return [at(u,Math.cos(a),-.11*shape(u)*Math.sin(a)),k/12,j/6]
 })
 skin(parent,canvas,2,12,(k,j)=>[at(k/6-1,j-1,j===1?.022:0),k/12,j/2])
 for(const side of [-1,1])for(let j=0;j<8;j++){
  line(parent,mahogany,at(j/4-1,side),at((j+1)/4-1,side),.008)
 }
 for(const u of [-.6,.6]){
  const hook=at(u,0,.125),post=hook.clone().add(V(-s*.155,0,0))
  line(parent,bronze,post,post.clone().add(V(0,-.43,0)),.013)
  line(parent,bronze,post,hook,.011)
  for(const v of [-1,1]){
   line(parent,rope,hook,at(u,v),.005)
   line(parent,rope,at(u,v),at(u,0,.027),.007)
  }
 }
}
function paddles(body,detail){
 const axle=group(body)
 axle.position.y=.249
 for(const s of [-1,1]){
  const x=s*.62
  for(let j=0;j<16;j++){
   const a=j*PI/8,c=Math.cos(a),d=Math.sin(a)
   box(axle,mahogany,x,c*.369,d*.369,.242,.052,.089).rotation.x=a
   if(j%2===0)line(axle,bronze,V(s*.733,0,0),V(s*.733,c*.37,d*.37),.015)
   line(detail,iron,V(s*.766,.25,0),V(s*.766,.25+.42*Math.cos(j*PI/16),.42*Math.sin(j*PI/16)),.011)
  }
  for(const r of [.185,.352])mesh(axle,new T.TorusGeometry(r,.018,5,32),oxide,s*.737,0,0).rotation.y=PI/2
  rod(body,bronze,s*.742,.25,0,.071,.071,.12,12).rotation.z=PI/2
  const arch=new T.CylinderGeometry(.436,.436,.301,32,1,true,-PI/2,PI)
  arch.rotateZ(-PI/2);arch.rotateX(-PI/2)
  mesh(body,arch,cream,x,.25,0)
  for(const radius of [.418,.447]){
   const ring=new T.TorusGeometry(radius,.016,6,32,PI)
   ring.rotateY(PI/2)
   mesh(body,ring,bronze,s*.766,.25,0)
  }
 }
 batch(axle)
 return axle
}
function lumber(body,detail){
 for(const z of [-1.354,1.342]){
  for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
   const x=k*.137,y=.604+j*.116
   box(body,(k+j)%2?mahogany:teak,x,y,z,.127,.105,.656)
   box(detail,canvas,x,y,z+.329,.112,.08,.006)
  }
  for(const dz of [-.21,.21])box(detail,iron,0,.718,z+dz,.701,.368,.026)
 }
 const mast=V(0,1.71,.83),tip=V(-.53,1.37,1.64)
 rod(body,bronze,0,1.128,.83,.035,.055,1.17)
 line(body,bronze,V(0,.77,.83),tip,.032)
 line(body,rope,mast,tip,.012)
 line(body,rope,tip,tip.clone().add(V(0,-.42,0)),.01)
 mesh(detail,new T.TorusGeometry(.055,.014,5,10,4.7),iron,-.53,.908,1.64)
}
function awning(body,detail,h){
 const start=.94,end=h.half*.88
 for(const s of [-1,1]){
  for(const z of [start,(start+end)/2,end])line(body,bronze,V(s*.406,.57,z),V(s*.406,1.25,z),.014)
  for(let k=0;k<5;k++){
   const x=s*.19,z=1.25+k*.158
   rod(detail,k%2?striped:canvas,x,.76,z,.076,.076,.35,8).rotation.z=PI/2
  }
 }
 skin(body,striped,10,24,(j,k)=>{
  const u=j/24,v=k/10
  return [V((v-.5)*1.04,1.234+.188*Math.sin(v*PI)+.014*Math.cos(u*16*PI),start+(end-start)*u),u,v]
 })
}
function conservatory(body,detail,panes){
 gallery(body,detail,panes,.45,.4,.314,.56,1.63,7)

 const roof=mesh(body,new T.SphereGeometry(1,20,8,0,PI*2,0,PI/2),glassRoof,0,.885,1.1)
 roof.scale.set(.344,.399,.556)
 for(let k=0;k<12;k++){
  const a=k*PI/6
  const at=t=>V(.35*Math.cos(a)*Math.cos(t),.886+.402*Math.sin(t),1.1+.56*Math.sin(a)*Math.cos(t))
  for(let j=0;j<6;j++)line(detail,bronze,at(j*PI/12),at((j+1)*PI/12),.009)
 }
 ball(body,gold,0,1.312,1.1,.053)
}
function foredeck(body,detail,h,coat){
 const y=h.height
 const z=-h.half*.766
 const platform=box(body,mahogany,0,y+.053,z,.433,.068,.31)
 platform.rotation.x=.105
 for(const s of [-1,1]){
  const x=s*.149
  rod(detail,iron,x,y+.121,z,.049,.054,.099)
  rod(detail,bronze,x,y+.169,z,.057,.057,.016)
  line(detail,iron,V(x,y+.155,z),V(s*.095,y+.194,-h.half*.918),.012)
  for(let j=0;j<5;j++){
   const link=mesh(detail,new T.TorusGeometry(.022,.005,4,8),iron,x-s*.01*j,y+.16+j*.006,z-.046*j)
   link.rotation.y=PI/2;link.rotation.x=j%2?PI/2:0
  }
  const end=h.half*.868
  rod(detail,iron,s*.21,y+.09,end,.036,.036,.123)
  rod(detail,bronze,s*.21,y+.157,end,.047,.047,.018)
 }
 const stem=h.crown(-1)
 rod(body,bronze,0,stem+.15,-h.half,.012,.018,.31,7)
 ball(body,coat,0,stem+.32,-h.half,.026)
}
function stairs(detail,h,end){
 const risers=Math.round((h.bridge-h.height)/.064)
 for(let j=0;j<risers;j++)box(detail,teak,0,h.bridge-j*.064,end+.04+j*.049,.19,.018,.057)
 for(const s of [-1,1]){
  const a=V(s*.099,h.bridge,end),b=V(s*.099,h.height,end+risers*.049)
  line(detail,mahogany,a,b,.018)
  line(detail,bronze,a.clone().add(V(0,.11,0)),b.clone().add(V(0,.11,0)),.008)
  for(const p of [a,b])line(detail,bronze,p,p.clone().add(V(0,.11,0)),.01)
 }
}
export function ship(parent,spec){
 const {hull:h,name,pipes,signal}=spec
 const body=group(parent),detail=group(body)
 const paint=lacquer(h.accent),coat=lacquer(h.paint)
 const panes=windows(['Boreal','Saffron','Ondine'].includes(name),name==='Ondine')
 const high=h.bridge
 const [levels,end,funnelZ,gap,radius,tall,rake,aft,boats]={
  Aster:[2,1.23,.16,.63,.163,.738,.124,1.78,2],
  Petrel:[1,.63,.13,0,.139,.73,.21,1.15,1],
  Vesper:[3,1.58,.27,.678,.176,.819,.105,2.17,3],
  Linnet:[2,1.24,.067,.51,.133,.686,.036,1.68,1],
  Boreal:[1,.61,.299,0,.171,.582,.058,0,1],
  Saffron:[2,.91,.032,.484,.136,.641,.191,2.19,2],
  Ondine:[2,.542,-.066,.424,.122,.709,.245,1.892,1]
 }[name]
 plating(body,detail,h,coat,paint)
 if(name!=='Boreal')foredeck(body,detail,h,paint)
 const floor=(high-h.height)/levels
 for(let level=0;level<levels;level++){
  const width=h.width*(.8-level*.11)
  const z0=h.helm-.273+level*.05,z1=end-.12*level
  gallery(body,detail,panes,h.height+floor*level,floor,width,z0,z1,Math.round((z1-z0)/.168))
 }
 if(['Aster','Vesper','Linnet','Petrel'].includes(name))stairs(detail,h,end)
 for(let j=0;j<pipes;j++){
  const z=funnelZ+(j-(pipes-1)*.5)*gap
  stack(body,detail,paint,z,high,tall,radius,rake)
 }
 const mark=plaque(name),sternWidth=h.radius(1)*1.84
 mesh(body,new T.PlaneGeometry(sternWidth,sternWidth*.25),mark,0,h.height*.65,h.half+.012)
 for(const s of [-1,1]){
  const marker=mesh(detail,new T.PlaneGeometry(.407,.093),mark,s*(h.width+.022),h.height-.062,-.24)
  marker.rotation.y=s*PI/2
  // Life rings hang from the outer rail, clear of the boarding stairs.
  for(const z of [h.helm+.183,end*.69]){
   const x=s*(h.radius(z/h.half)+.006),y=h.height+.073
   const ring=mesh(detail,new T.TorusGeometry(.072,.021,6,24),oxide,x,y,z)
   ring.rotation.y=PI/2
   for(let j=0;j<4;j++){
    const band=mesh(detail,new T.TorusGeometry(.072,.022,5,4,.46),cream,x,y,z)
    band.rotation.y=PI/2;band.rotateZ(j*PI/2-.23)
   }
  }
  for(let j=0;j<boats;j++){
   const z=name==='Linnet'?.837:funnelZ+(j-(boats-1)*.5)*.645+.084
   tender(detail,s,h.width*.914*s,high+.046,z,.56)
  }
  const c=s===1?0x58ffd0:0xff3021,x=s*h.width*.928
  const z=h.helm-.269
  box(body,bronze,x,high+.043,z,.09,.073,.085)
  ball(body,s>0?emerald:ruby,x,high+.101,z,.045)
  glow(body,x,high+.115,z,.825,c,.72)
  glow(body,s*h.width*.81,h.height+.18,end*.76,1.02,0xffac49,.45)
  if(name!=='Boreal'){
   const a=h.helm+.28
   rod(detail,cream,s*.256,high+.109,a,.029,.041,.202)
   const vent=rod(detail,bronze,s*.256,high+.194,a-.043,.056,.031,.093,9)
   vent.rotation.x=-PI/2
   const throat=rod(detail,iron,s*.256,high+.194,a-.093,.043,.043,.009,9)
   throat.rotation.x=PI/2
  }
 }
 const height=name==='Petrel'?2.32:aft?high+.979:1.71
 if(aft)mast(body,detail,aft,h.height,height,paint,signal,V(0,high+.062,h.helm+.52))
 if(name==='Petrel'){
  line(body,mahogany,V(0,1.33,aft),V(0,1.445,1.828),.019)
  const furl=rod(detail,canvas,0,1.435,aft+.326,.045,.084,.625)
  furl.rotation.x=1.41
  for(let k=0;k<5;k++){
   const cinch=mesh(detail,new T.TorusGeometry(.084-k*.008,.007,5,10),rope,0,1.392+k*.021,aft+.064+.13*k)
   cinch.rotation.x=-.16
  }
  line(detail,rope,V(0,2.17,aft),V(0,1.45,1.828),.006)
 }
 if(name==='Boreal')lumber(body,detail)
 if(name==='Saffron')awning(body,detail,h)
 if(name==='Ondine')conservatory(body,detail,panes)
 // Mooring coils wound on the afterdeck.
 for(let k=0;k<4;k++){
  const coil=mesh(detail,new T.TorusGeometry(.056+k*.014,.008,4,22),canvas,-.16,h.crown(.825)+.015,h.half*.825)
  coil.rotation.x=-PI/2+.072
 }
 const paddle=name==='Linnet'?paddles(body,detail):null
 glow(body,0,high+.42,end,1.46,signal,.46)
 batch(detail);batch(body)
 Object.assign(body.userData,{hull:h,detail,paddle,panes,height,aft})
 return body
}
