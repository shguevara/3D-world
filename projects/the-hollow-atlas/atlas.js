import {illumination,brassGLSL} from './hours'
import {swellGLSL,engravingGLSL} from './sea'
import * as T from 'three'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import letters from './letters.json'
import charts from './world.json'

export const V=(...a)=>new T.Vector3(...a), PI=Math.PI, D=PI/180, Y=V(0,1,0), R=[100,88], lip=.144
export const globe=(a,b)=>V(Math.sin(a*D)*Math.cos(b*D), Math.sin(b*D), Math.cos(a*D)*Math.cos(b*D))
export const xy=p=>[Math.atan2(p.x,p.z)/D, Math.asin(T.MathUtils.clamp(p.y,-1,1))/D]
export const seams=charts.seams.map(p=>globe(...p))
export const east=n=>V().crossVectors(Y,n).normalize()
export const tangent=(n,v)=>v.clone().projectOnPlane(n).normalize()
export const group=parent=>{let g=new T.Group();parent.add(g);return g}
export const flat=color=>new T.MeshBasicMaterial({color})
export const matte=color=>new T.MeshStandardMaterial({color,roughness:.72})
export function mesh(parent,geo,material,x=0,y=0,z=0){
 const m=new T.Mesh(geo,material);parent.add(m);m.position.set(x,y,z);return m
}
export const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
export const rod=(p,m,x,y,z,a,b,h,N=12)=>mesh(p,new T.CylinderGeometry(a,b,h,N),m,x,y,z)
export const ball=(p,m,x,y,z,a)=>mesh(p,new T.SphereGeometry(a,a>1?20:7,a>1?12:5),m,x,y,z)
export const line=(p,m,a,b,r)=>{
 const t=a.clone().lerp(b,.5),o=rod(p,m,...t.toArray(),r,r,a.distanceTo(b),6)
 o.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());return o
}
export function batch(p){
 const groups=new Map()
 for(const m of [...p.children]){
  if(!m.isMesh || Array.isArray(m.material))continue
  const arr=groups.get(m.material)||[]
  m.updateMatrix()
  arr.push((m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix))
  groups.set(m.material,arr);p.remove(m)
 }
 groups.forEach((arr,mat)=>mesh(p,mergeGeometries(arr),mat))
}
export const basis=(object,right,up,front)=>object.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,front))
export const brass=new T.MeshStandardMaterial({color:0xe6a459,metalness:.38,roughness:.3})
export const dark=matte(0x281810),paper=matte(0xffd08b),gold=flat(0xffce66),hot=flat(0xfff1b3)
export const clock={value:0}
export const layers=[], curls=[], decorations=[]
export function visibility(camera,side,inFold,focus){
 const eye=camera.position, r=eye.length(), dir=eye.clone().normalize()
 for(const {tiles,i,back} of layers){
  const visible=inFold||side===i
  back.visible=!visible&&i===1
  for(const {m,n} of tiles){
   m.visible=visible&&(i===1||n.dot(dir)>Math.cos(Math.acos(Math.min(1,100/r))+.47))
  }
 }
 for(const {c,g} of decorations)g.visible=r<101||dir.dot(c)>Math.cos(Math.acos(100/r)+.48)
 for(const {c,g,sign,pivot,axis} of curls){
  g.visible=(sign<0||r<112||dir.dot(c)>.05)
  // Lift the loose edge as the bow approaches the fold.
  g.quaternion.setFromAxisAngle(axis,sign*(1-T.MathUtils.smoothstep(focus.distanceTo(c),.16,.31))*.41)
  g.position.copy(pivot).applyQuaternion(g.quaternion).negate().add(pivot)
 }
}
export function canvasTex(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h);return new T.CanvasTexture(c)
}
const halo=canvasTex(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [i,a] of [[0,1],[.09,.92],[.2,.48],[.47,.15],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function glow(p,x,y,z,size,color=0xff8628,opacity=.8){
 let s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 s.position.set(x,y,z);s.scale.setScalar(size);p.add(s);return s
}
const data=[],terrain=[]
export const maps=[]
export const vessel={
 beast:{value:V()},axis:{value:V()},ripple:{value:0},
 waterline:{value:new T.Vector4()},shipAxis:{value:V()},
 shipPosition:{value:V()},shipHeading:{value:V()},vesselSpeed:{value:0}
}
export function height(i,n){
 const [a,b]=xy(n),px=Math.floor((a+180)*8)%2880,py=Math.min(1439,Math.floor((90-b)*8))
 return data[i][4*(px+2880*py)]/255
}
const frag=`
uniform sampler2D chart;
uniform float time,side;
uniform vec3 seams[4],beast,axis;
uniform float ripple;
varying vec3 pos;
varying float elevation;
varying vec2 coord;
varying float waveHeight;
${engravingGLSL}
${brassGLSL}
void main(){
 vec3 n=normalize(pos);
 float seam=max(max(dot(n,seams[0]),dot(n,seams[1])),max(dot(n,seams[2]),dot(n,seams[3])));
 if(seam>cos(.144)) discard;
 vec3 eye=normalize(cameraPosition-pos);
 float d=length(cameraPosition-pos);
 vec3 light=side<0.?-n:keyDirection;
 vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
 float rim=1.-abs(dot(n,eye));
 vec3 c=texture2D(chart,coord).rgb;
 float nl=dot(n,light);
 float lit=.68+.39*nl+.26*(dot(N,light)-nl);
 if(side<0.)lit=.98+.13*dot(N,-n);
 vec3 base=n*(side>0.?100.:88.);
 vec3 contours=coastalInk(base,d);
 c+=contours;
 vec3 P=pos;
 if(length(cameraPosition)>181.){
  float gleam=pow(max(0.,dot(n,normalize(light+eye))),19.);
  c*=lit;
  c+=vec3(.126,.111,.081)*gleam*(1.-smoothstep(.0,.12,elevation));
  c+=pow(rim,4.)*vec3(.42,.31,.22)*(.58+nl*.65);
  c=patina(c,n,eye,d,1.-smoothstep(.025,.12,elevation),seam,sin(P.x+time));
  gl_FragColor=vec4(c,1.);
  return;
 }
 float a=sin(P.x*4.+P.z*3.+time)+sin(P.z*7.+P.y*3.-time*1.6);
 float sea=1.-smoothstep(.025,.12,elevation);
 vec3 halfV=normalize(light+eye);
 float glint=pow(max(0.,dot(n*side,halfV)),19.)*(side<0.?.06:1.);
 float shine=glint*(.145+.08*a+.28*waveHeight);
 float closeView=1.-smoothstep(5.,28.,d);
 c=mix(c,vec3(.026,.054,.069)+.46*c+.54*contours,closeView*sea*.86);
 float scratch=sin(P.z*82.+P.y*115.+P.x*55.+sin(P.x*7.+time)*3.+a*5.+time*3.);
 float fiber=sin(P.z*176.+P.x*85.+P.y*155.+a*8.);
 c+=vec3(.31,.25,.16)*closeView*(.04*fiber+smoothstep(.86,1.,scratch)*(.11+.13*a));
 c*=lit;
 c+=sea*(waveInk(base,d,waveHeight)+max(0.,shine)*vec3(.85,.71,.56)*(.28+.72*sea));
 c+=pow(rim,4.)*vec3(.42,.31,.22)*(.58+nl*.65);
 if(ripple>0. && distance(base,beast)<12.){
  vec3 rel=base-beast;
  float along=dot(rel,axis);
  float r=length(vec2(along*(side<0.?.14:.24),length(rel-along*axis)*.71));
  float crest=sin(r*17.-time*4.+.64*a);
  c*=1.-.76*ripple*(1.-smoothstep(.48,1.18,r));
  c+=vec3(.61,.49,.33)*ripple*smoothstep(.76,1.,crest)*(1.-smoothstep(.81,1.65,r));
 }
 c=patina(c,n,eye,d,sea,seam,.5*a);
 if(sea>.5 && d<26. && distance(base,shipPosition)<6.){
  vec3 delta=base-shipPosition;
  float along=-dot(delta,shipAxis)/waterline.x;
  float across=abs(dot(delta,cross(n,shipAxis)));
  float u=min(abs(along),1.);
  float beam=along<0.?1.-pow(u,waterline.z):sqrt(max(0.,1.-(1.-waterline.w*waterline.w)*pow(u,4.)));
  float gap=length(vec2(max(0.,across-beam*waterline.y),max(0.,abs(along)-1.)*waterline.x));
  float ink=sin(gap*43.+1.13*a-time*3.4);
  float wash=smoothstep(.55,.98,ink)*(1.-smoothstep(.02,.24,gap));
  float nearHull=1.-smoothstep(16.,26.,d);
  c*=1.-.58*(1.-smoothstep(.015,.38,gap))*nearHull;
  c+=vec3(.91,.81,.59)*wash*nearHull*(.27+.56*vesselSpeed)*smoothstep(-.7,.88,a);
 }
 gl_FragColor=vec4(c,1.);
}`
function surface(parent,i){
 const s=i?-1:1
 const mat=new T.ShaderMaterial({side:i?T.BackSide:T.FrontSide,
 lights:true,
 uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...illumination,...vessel,terrain:{value:terrain[i]},time:clock,side:{value:s},seams:{value:seams},chart:{value:maps[i]}},
 vertexShader:`
 #include <shadowmap_pars_vertex>
 ${swellGLSL}
 uniform float side;
 varying float waveHeight;
 attribute float h;
 varying vec3 pos;varying float elevation;varying vec2 coord;uniform float time;
 void main(){
 coord=uv;elevation=h;
 waveHeight=swell(position,time)*(1.-smoothstep(.0,.1,h));
 pos=position+normalize(position)*waveHeight*side;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(pos,1.);
 #endif
 #if defined(USE_SHADOWMAP) && NUM_POINT_LIGHT_SHADOWS > 0
 vPointShadowCoord[0]=pointShadowMatrix[0]*vec4(pos,1.);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,fragmentShader:frag})
 const tiles=[]
 // A grid of patches lets the horizon and camera frustum reject hidden terrain.
 for(let row=0;row<8;row++)for(let col=0;col<16;col++){
  const g=new T.PlaneGeometry(1,1,26,26),a=g.attributes.position,u=g.attributes.uv,h=new Float32Array(a.count)
  for(let k=0;k<a.count;k++){
   const x=(col+u.getX(k))/16,y=(row+u.getY(k))/8
   u.setXY(k,x,y)
   const n=globe(x*360-180,y*180-90)
   h[k]=height(i,n)
   a.setXYZ(k,...n.multiplyScalar(R[i]+s*h[k]*3.5).toArray())
  }
  g.setAttribute('h',new T.BufferAttribute(h,1))
  tiles.push({m:mesh(parent,g,mat),n:globe((col+.5)*22.5-180,(row+.5)*22.5-90)})
 }
 const back=mesh(parent,new T.SphereGeometry(86,32,24),new T.MeshBasicMaterial({map:maps[i],color:0x28211e,side:T.BackSide}))
 back.renderOrder=3
 layers.push({tiles,i,back})
}
const font=new Font(letters)
function lettering(parent,i){
 const ink=matte(0x25160d),edge=matte(0xb57734)
 for(const [lon,lat,w,,word] of charts.places[i]){
  if(!word)continue
  const center=globe(lon,lat),axis=east(center).multiplyScalar(i?-1:1)
  const size=Math.min(6,w*.35)
  const mount=group(parent);decorations.push({g:mount,c:center})
  let last
  for(let j=0;j<word.length;j++){
   const x=(j-(word.length-1)/2)*size*.94
   const n=center.clone().addScaledVector(axis,x/R[i]).normalize()
   const top=n.clone().multiplyScalar(R[i]+(i?-4.3:4.3)),up=n.clone().multiplyScalar(i?-1:1)
   const right=tangent(n,axis),north=V().crossVectors(up,right)
   const glyph=new T.ExtrudeGeometry(font.generateShapes(word[j],size),{depth:.69,bevelEnabled:false,curveSegments:4})
   glyph.center()
   const letter=mesh(mount,glyph,[ink,edge],...top.toArray())
   basis(letter,right,north,up)
   const pier=rod(mount,dark,...top.clone().addScaledVector(up,-2.5).toArray(),.28,.51,4.9,8)
   pier.quaternion.setFromUnitVectors(Y,up)
   const base=top.clone().addScaledVector(up,-.4)
   if(last)line(mount,edge,last,base,.16)
   last=base
  }
  batch(mount)
 }
}
// A semicircle in radial section, swept around the hole. The same parametrization
// transports the water, string of lanterns and vessel between charts.
export function roll(center,dir,t){
 const a=lip-6/94*Math.sin(t),r=94+6*Math.cos(t)
 const n=center.clone().multiplyScalar(Math.cos(a)).addScaledVector(dir,Math.sin(a))
 const radial=dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(center,-Math.sin(a))
 const f=radial.clone().multiplyScalar(-r/94*Math.cos(t)).addScaledVector(n,-Math.sin(t)).normalize()
 const up=V().crossVectors(f,V().crossVectors(radial,n))
 return {n,p:n.clone().multiplyScalar(r),up,f}
}
function margin(scene,c){
 const parent=group(scene);decorations.push({g:parent,c})
 const axis=east(c),q=V().crossVectors(c,axis)
 const ringDir=a=>axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(q,Math.sin(a))
 const g=new T.PlaneGeometry(1,1,96,44),u=g.attributes.uv
 for(let k=0;k<u.count;k++){
  const {p}=roll(c,ringDir(u.getX(k)*2*PI),u.getY(k)*PI)
  g.attributes.position.setXYZ(k,...p.toArray())
 }
 g.computeVertexNormals()
 const ink=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{time:clock,chart:{value:maps[0]}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time;uniform sampler2D chart;varying vec2 v;
  void main(){
   float y=v.y*91.+time*.35;float x=v.x*270.;
   float a=sin(x*.7+sin(y*.53+time))*1.5+sin(y*.43+time*.72);
   float cut=sin(y*4.+x*1.3+a*2.);
   float glow=pow(abs(cos(v.y*3.14159)),12.);
   float glint=pow(abs(sin(v.x*25.13274)),30.);
   vec3 ink=texture2D(chart,vec2(.477+v.x*.039,.51-v.y*.04)).rgb;
   ink=ink*.6+vec3(.052,.07,.092);
   ink+=vec3(.13,.12,.095)*(smoothstep(.75,1.,cut)*smoothstep(-1.,2.,a));
   ink+=vec3(.6,.3,.075)*(.28*glow+glint*.19+smoothstep(.989,1.,sin(v.y*43.9823))*.35);
   gl_FragColor=vec4(ink,1.);
  }`})
 mesh(parent,g,ink)
 let glitter=group(parent)
 for(let j=0;j<28;j++){
  const a=j*2*PI/28
  for(let k=0;k<=8;k++){
   const {p,up}=roll(c,ringDir(a),PI*k/8)
   if(j%4===0||k===0||k===8){
    const t=p.clone().addScaledVector(up,.26)
    ball(glitter,k%2?gold:hot,...t.toArray(),.13)
    glow(glitter,...t.toArray(),2.1)
   }
  }
 }
 batch(glitter)
 // The torn upper leaf rises from the far bank, then coils back on itself.
 for(let side of [1,-1]){
  const leaf=group(parent)
  const pivot=c.clone().addScaledVector(ringDir(.67),.185).normalize().multiplyScalar(side>0?100:88)
  curls.push({c,g:leaf,sign:side,pivot,axis:V().crossVectors(c,pivot).normalize()})
  const geom=new T.PlaneGeometry(1,1,72,48),uv=geom.attributes.uv
  const edges=[[],[],[],[]]
  for(let k=0;k<uv.count;k++){
   const u=uv.getX(k),v=uv.getY(k),w=Math.sin(u*PI)**.65
   const a=(u-.5)*2.36+.67
   const theta=v*5.36, radius=side===1?100:88
   const reach=lip+.043-(.065+Math.sin(theta)*.066)*w-.01*v
   const n=c.clone().multiplyScalar(Math.cos(reach)).addScaledVector(ringDir(a),Math.sin(reach))
   const high=w*(1-Math.cos(theta))*(4.25+1.65*u)+v*1.6+.15+v*v*(.28*Math.sin(u*33)+.46*Math.sin(u*18))
   const t=n.multiplyScalar(radius+high*side)
   geom.attributes.position.setXYZ(k,...t.toArray())
   if(u===0)edges[0].push(t)
   if(u===1)edges[1].push(t)
   if(v===1)edges[2].push(t)
   if(v===0)edges[3].push(t)
   uv.setXY(k,.394+.066*u,.60+.067*v)
  }
  geom.computeVertexNormals()
  let mat=new T.MeshStandardMaterial({map:maps[side===1?0:1],color:0xd8b078,side:T.DoubleSide,roughness:.8})
  mesh(leaf,geom,mat)
  for(let edge of edges)mesh(leaf,new T.TubeGeometry(new T.CatmullRomCurve3(edge),64,.105,6),brass)
 }
}
export async function makeAtlas(parent){
 const loader=new T.TextureLoader()
 await Promise.all([0,1].map(async i=>{
  const [map,h]=await Promise.all(['map'+i+'.jpg','h'+i+'.png'].map(p=>loader.loadAsync(window.atlasImages?.[p]||'/'+p)))
  terrain[i]=h;h.wrapS=T.RepeatWrapping
  map.anisotropy=1;map.wrapS=T.RepeatWrapping;maps[i]=map
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  ctx.canvas.width=2880;ctx.canvas.height=1440;ctx.drawImage(h.image,0,0)
  data[i]=ctx.getImageData(0,0,2880,1440).data
  surface(parent,i);lettering(parent,i)
 }))
 seams.forEach(c=>margin(parent,c))
}
