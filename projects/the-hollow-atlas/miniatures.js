import {outline} from './contact'
import * as T from 'three'
import {decorations,V,PI,Y,group,mesh,box,rod,line,ball,glow,batch,brass,dark,paper,hot,gold,matte,flat,globe,tangent,east,basis,height,R,canvasTex} from './atlas'

const black=matte(0x12161a),red=matte(0x9e3019),roof=matte(0x553124),planks=matte(0x8c502d)
export function ship(parent,spec){
 const livery=matte(spec.paint)
 const signal=flat(spec.signal)

 const p=group(parent)
 // Bow faces local -Z. Portlights, deck rails, raked funnels and wire stays.
 function hull(y,d,s,m){
  const profile=new T.Shape(outline.map(([x,z])=>new T.Vector2(x*s,z*s)))
  let geo=new T.ExtrudeGeometry(profile,{depth:d,bevelEnabled:false})
  geo.rotateX(PI/2);mesh(p,geo,m,0,y,0)
 }
 hull(.13,.21,.96,livery);hull(.43,.31,1,black);hull(.46,.03,1.015,brass);hull(.49,.03,.97,planks)
 for(let j=0;j<2;j++){
  const w=.45-j*.08,d=1.28-j*.23,h=.61+j*.27
  box(p,paper,0,h,0,2*w,.24,2*d)
  box(p,brass,0,h+.134,0,2*w+.1,.036,2*d+.12)
  for(let side of [-1,1]){
   for(let i=-5;i<=5;i++){
    box(p,hot,side*(w+.007),h,i*d/5.7,.018,.12,.118)
    if(!j)box(p,gold,side*.56,.32,i*.18,.025,.046,.071)
   }
   for(let i=-2;i<=2;i++)box(p,hot,i*w*.35,h,side*(d+.007),.09,.105,.02)
   line(p,dark,V(side*w,h+.258,-d),V(side*w,h+.258,d),.011)
   for(let i=-3;i<=3;i++)line(p,dark,V(side*w,h+.14,i*d/3),V(side*w,h+.26,i*d/3),.009)
  }
 }
 for(let k=0;k<spec.pipes;k++){
  const z=(k-(spec.pipes-1)/2)*.49
  rod(p,livery,0,1.25,z,.143,.15,.46).rotation.x=.1
  rod(p,black,0,1.5,z+.024,.15,.15,.18).rotation.x=.1
  rod(p,brass,0,1.42,z+.02,.155,.155,.032)
  rod(p,black,0,1.05,z,.171,.171,.12)
 }
 for(let sign of [1]){
  const z=sign*1.32
  line(p,dark,V(0,.45,z),V(0,1.86,z+.11),.027)
  line(p,dark,V(-.46,1.43,z+.063),V(.46,1.43,z+.063),.019)
  for(let s of [-1,1]){
   line(p,dark,V(0,1.72,z+.1),V(s*.47,.48,z*.8),.007)
   line(p,dark,V(s*.46,1.43,z+.063),V(s*.39,.5,z),.007)
   glow(p,s*.36,.78,sign*.76,1.65,0xff9c24,.96)
  }
  ball(p,hot,0,1.84,z+.11,.052)
  glow(p,0,1.85,z+.11,1.42,spec.signal)
  line(p,dark,V(0,1.68,z+.1),V(0,.55,sign*1.63),.008)
 }
 box(p,livery,0,1.69,1.63,.025,.16,.4)
 // A brass-bordered transom and a signal lantern for each funnel.
 const plaque=canvasTex(512,112,(ctx,w,h)=>{
  ctx.fillStyle='#21130e';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#daaa61';ctx.lineWidth=6;ctx.strokeRect(3,3,w-6,h-6)
  ctx.fillStyle='#ffe4a1';ctx.font='bold 74px serif';ctx.textAlign='center'
  ctx.fillText(spec.name.toUpperCase(),w/2,82,476)
 })
 plaque.colorSpace=T.SRGBColorSpace
 mesh(p,new T.PlaneGeometry(.81,.178),new T.MeshBasicMaterial({map:plaque}),0,.338,1.752)
 for(let k=0;k<spec.pipes;k++){
  const x=(k-(spec.pipes-1)*.5)*.29
  ball(p,signal,x,1.42,1.46,.062)
  glow(p,x,1.42,1.5,.71,spec.signal,.91)
 }
 glow(p,0,1.9,1.44,1.85,spec.signal,.69)
 box(p,livery,0,.75,1.284,.91,.071,.022)
 batch(p);return p
}
export const mills=[],ports=[]
export function port(scene,i,a,b,refA,refB,name){
 const n=globe(a,b),p=group(scene),up=n.clone().multiplyScalar(i?-1:1),f=tangent(n,globe(refA,refB))
 basis(p,V().crossVectors(up,f),up,f)
 p.position.copy(n).multiplyScalar(R[i])
 ports.push({n,i,name,p})
 decorations.push({g:p,c:n})
 const house=(x,z,s)=>{
  const y=height(i,p.position.clone().add(V(x,0,z).applyQuaternion(p.quaternion)).normalize())*3.3
  box(p,planks,x,y-.82,z,s*1.62,1.9,s*1.4)
  box(p,paper,x,y+.73*s,z,1.4*s,1.5*s,1.2*s)
  for(let u of [-1,1]){
   box(p,roof,x+u*.421*s,y+1.72*s,z,1.04*s,.14*s,1.57*s).rotation.z=-u*.62
   for(let j of [0,1]){
    const wx=x+.29*s*u,wy=y+(.45+.6*j)*s,wz=z+.61*s
    box(p,dark,wx,wy,wz,.31*s,.41*s,.031)
    box(p,hot,wx,wy,wz+.023,.25*s,.34*s,.023)
    box(p,planks,wx,wy,wz+.041,.018,.34*s,.014)
    box(p,planks,wx,wy+.027,wz+.041,.25*s,.019,.014)
   }
  }
  for(let q of [-.62,.62])box(p,roof,x+q*s,y+.72*s,z+.61*s,.068*s,1.47*s,.06*s)
  box(p,roof,x,y+.76*s,z+.61*s,s*1.38,.084*s,.07*s)
  for(let q of [-.7,.7])for(let k of [-.3,.3])box(p,gold,x+q*s,y+.82*s,z+k*s,.035,.31*s,.21*s)
  for(const side of [-1,1]){
   const xx=x+side*.711*s
   box(p,roof,xx,y+.28*s,z,.042,.061,s*1.34)
   box(p,roof,xx,y+1.27*s,z,.042,.061,s*1.34)
   for(const k of [-.51,0,.51])box(p,roof,xx,y+.78*s,z+k*s,.04,1.11*s,.047)
   for(const k of [-.3,.3]){
    box(p,dark,xx,y+.82*s,z+k*s,.05,.02,.22*s)
    box(p,dark,xx,y+.82*s,z+k*s,.05,.32*s,.02)
   }
  }
  box(p,dark,x+.46*s,y+1.87*s,z-.31*s,.21*s,.89*s,.23*s)
  glow(p,x,y+s,z+.7*s,3*s)
 }
 house(-3,-.6,1.22)
 box(p,planks,-.7,.12,.67,2.9,.32,1.5)
 for(let j=0;j<14;j++)house(2.27*(j%5-2)+(j%5<2?-.43:.44)+Math.sin(j*9)*.19,-3.1-Math.floor(j/5)*2.13,.68+(j*7%9)*.062)
 for(let j=0;j<2;j++){
  const x=j?-3.8:3.35
  for(let k=0;k<21;k++)box(p,planks,x,.22,k*.27-.7,1.14,.12,.226)
  for(let k=0;k<6;k++)for(let u of [-1,1])rod(p,dark,x+u*.55,0,k-.57,.073,.08,1.32)
  rod(p,brass,x,1,4.37,.037,.055,1.8)
  ball(p,hot,x,1.91,4.37,.16);glow(p,x,1.91,4.37,3.9)
 }
 const w=group(p);mills.push(w);w.position.set(.97,1.09,.97)
 line(p,black,V(-.52,1,.97),V(1.48,1.1,.97),.109)
 for(let x of [-.39,.39]){
  let hoop=mesh(w,new T.TorusGeometry(1.32,.083,6,40),dark,x)
  hoop.rotation.y=PI/2
 }
 for(let k=0;k<16;k++){
  let t=k*PI/8,z=Math.sin(t),y=Math.cos(t)
  box(w,planks,0,y*1.29,z*1.29,1.07,.39,.12).rotation.x=t
  if(k%2===0)for(let x of [-.35,.35])line(w,dark,V(x,0,0),V(x,y*1.32,z*1.32),.06)
 }
 batch(w)
 rod(p,paper,4.97,2,-1,.53,.87,5)
 for(let h of [1.55,3.28])rod(p,red,4.97,h,-1,.83-h*.066,.87-h*.066,.61)
 rod(p,black,4.97,4.55,-1,.87,.84,.2)
 rod(p,hot,4.97,5,-1,.45,.45,.86)
 rod(p,roof,4.97,5.7,-1,.04,.79,.61)
 glow(p,4.97,5,-1,7)
 batch(p)
}
export function fixture(scene){
 const p=group(scene)
 const metal=new T.ShaderMaterial({
 vertexShader:`varying vec3 N;varying vec3 v;void main(){
 N=normalMatrix*normal;vec4 P=modelViewMatrix*vec4(position,1.);
 v=-P.xyz;gl_Position=projectionMatrix*P;}`,
 fragmentShader:`varying vec3 N;varying vec3 v;void main(){
 vec3 n=normalize(N);vec3 r=reflect(-normalize(v),n);
 float noise=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
 float glint=pow(abs(sin(6.*r.x+2.*r.z+r.y)),18.)*.38;
 float d=.38+.27*n.y-.16*n.x+.28*sin(4.*r.y)+.08*noise;
 gl_FragColor=vec4(vec3(.83,.53,.24)*d+vec3(1.,.86,.58)*(glint+pow(max(0.,dot(r,normalize(vec3(-.7,.6,.4)))),14.)),1.);
 }`})
 let frame=group(p);frame.rotation.z=-.31;frame.rotateY(-.08)
 const lathe=(points,m,base=p)=>mesh(base,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),160),m)
 const ring=group(frame);ring.rotation.x=PI/2
 lathe([[104,-1.6],[104.5,-2.1],[110.6,-2.1],[111.4,-1.7],[111.4,1.7],[110.6,2.1],[104.5,2.1],[104,1.6],[104,-1.6]],metal,ring)
 for(let r of [104.4,105,110,111.1])mesh(frame,new T.TorusGeometry(r,.33,8,256),metal,0,0,2.15)
 let tex=canvasTex(8192,96,(c,w,h)=>{
  c.fillStyle='#331b0b';c.strokeStyle='#482709';c.font='bold 35px serif';c.textAlign='center'
  for(let j=0;j<720;j++){
   let x=j*w/720
   c.fillRect(x,0,j%10?1.8:3,j%10===0?39:j%2?12:25)
   c.fillRect(x,h-11,2,11)
   if(j%20===0)c.fillText(Math.abs((j/2+90)%180-90)+'°',x,77)
  }
 })
 let dial=new T.RingGeometry(105,110,720),pos=dial.attributes.position
 for(let j=0;j<pos.count;j++)dial.attributes.uv.setXY(j,j%721/720,Math.floor(j/721))
 mesh(frame,dial,new T.MeshBasicMaterial({map:tex,transparent:true}),0,0,2.26)
 for(let s of [-1,1]){
  const pin=group(frame)
  pin.rotation.z=s===1?0:PI
  lathe([[0,99],[4,99],[5,100],[5,101],[3.6,101.4],[3.3,103.6],[4,104],[4,105],[1.8,106],[1.8,111],[4,112],[4,113],[3,114],[2,117],[0,117]],metal,pin)
  ball(pin,metal,0,117,0,2.65)
 }
 lathe([[0,-185],[26,-185],[23,-167],[18,-158],[13,-147],[16,-145],[16,-143],[12,-142],[9,-131],[13,-126],[13,-124],[6,-120],[6,-116],[10,-115],[10,-113],[6,-111],[0,-109]],matte(0x4f2816))
 for(let [y,r] of [[-113,10],[-121,7],[-125,13],[-145,16]])rod(p,metal,0,y,0,r,r,1.6,60)
 return p
}

// The bridge is attached to the liner, so its compass and wheel heave with the deck.
export function bridge(boat){
 const g=group(boat)
 box(g,planks,0,1.04,-.92,1.12,.08,.66)
 for(let k=-7;k<=7;k++)box(g,dark,k*.072,1.082,-.92,.004,.002,.66)
 for(let s of [-1,1]){
  for(let j=0;j<4;j++)rod(g,brass,s*.54,1.25,-.65-j*.19,.012,.014,.36)
  for(let h of [1.24,1.41])line(g,brass,V(s*.54,h,-1.23),V(s*.54,h,-.62),.016)
  rod(g,brass,s*.48,1.23,-1.17,.018,.026,.36)
  ball(g,hot,s*.48,1.43,-1.17,.041);glow(g,s*.48,1.43,-1.17,.39)
 }
 rod(g,dark,0,1.2,-1.16,.052,.082,.28)
 batch(g)
 const wheel=group(g);wheel.position.set(0,1.28,-1.085);wheel.scale.setScalar(.8);wheel.rotation.x=-.16
 for(let [r,w,m] of [[.167,.017,planks],[.153,.005,brass],[.176,.006,brass]])mesh(wheel,new T.TorusGeometry(r,w,10,56),m)
 for(let k=0;k<10;k++){
  const t=k*PI*.2,dir=V(Math.sin(t),Math.cos(t),0)
  line(wheel,brass,V(),dir.clone().multiplyScalar(.169),.008)
  line(wheel,planks,dir.clone().multiplyScalar(.17),dir.clone().multiplyScalar(.206),.01)
  ball(wheel,brass,...dir.multiplyScalar(.21).toArray(),.013)
 }
 ball(wheel,brass,0,0,0,.041)
 batch(wheel)
 return wheel
}

// A small derrick on each quay. The boom swings toward a liner during
// its stop and the tackle lifts a parcel clear before slewing inboard.
export function waterfront(port,index){
 const yard=group(port.p),cranes=[]
 for(const side of [-1,1]){
  const x=side<0?-3.8:3.35
  for(let i=0;i<4;i++){
   const z=.4+i*.55,xx=x+side*.14
   box(yard,planks,xx,.58,z,.57,.55,.47)
   for(let dx of [-.18,.18])box(yard,brass,xx+dx,.58,z,.037,.567,.483)
  }
  const boom=group(yard)
  boom.position.set(x,.28,3.05)
  rod(boom,dark,0,1.49,0,.088,.128,3)
  line(boom,brass,V(0,.6,0),V(-side*1.8,2.74,0),.055)
  line(boom,black,V(0,3,0),V(-side*1.8,2.74,0),.019)
  ball(boom,brass,-side*1.8,2.74,0,.109)
  const load=group(boom);load.position.x=-side*1.8
  box(load,planks,0,0,0,.52,.45,.46)
  for(let dx of [-.15,.15])box(load,brass,dx,0,0,.033,.464,.47)
  batch(boom);batch(load)
  const rope=rod(boom,black,-side*1.8,1.5,0,.014,.014,1,5)
  cranes.push({boom,load,rope,side})
 }
 const birds=[]
 for(let j=0;j<5;j++){
  const gull=group(yard),wings=[]
  for(let sign of [-1,1]){
   const wing=group(gull)
   const shape=new T.Shape()
   shape.moveTo(0,0);shape.lineTo(sign*.21,.138);shape.lineTo(sign*.47,.026)
   shape.lineTo(sign*.22,.067);shape.lineTo(0,-.034)
   mesh(wing,new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xe7cca0,side:T.DoubleSide}))
   wings.push(wing)
  }
  birds.push({gull,wings})
 }
 batch(yard)
 return (time,traffic)=>{
  const phase=time*.42+index*1.4
  birds.forEach(({gull,wings},k)=>{
   const a=phase+k*.66,h=4.7+k*.42+Math.sin(a*2.38)
   gull.position.set(7*Math.sin(a),h,3+5.1*Math.cos(a))
   gull.rotation.y=a-PI/2
   wings[0].rotation.z=Math.sin(time*8+k)*.43
   wings[1].rotation.z=-wings[0].rotation.z
  })
  for(const {boom,load,rope,side} of cranes){
   const docked=traffic.find(v=>v.wait>0&&!v.log.length&&v.pose.i===port.i&&
    v.pose.p.distanceTo(port.p.position)<7&&(v.id%2?1:-1)===side)
   const t=docked?(docked.stop-docked.wait)/docked.stop*PI*4:0
   boom.rotation.y=side*(1.65+.72*Math.cos(t))
   load.position.y=1.95-.93*Math.cos(2*t)
   rope.scale.y=2.74-load.position.y
   rope.position.y=2.74-rope.scale.y/2
  }
 }
}
