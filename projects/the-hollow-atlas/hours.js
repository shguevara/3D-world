import * as T from 'three'

const tau=Math.PI*2
const smooth=T.MathUtils.smoothstep
const mix=T.MathUtils.lerp
const el=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const vector=()=>new T.Vector3()
const u=value=>({value})

// These values feed both the paper and the moving air beyond its edge.
export const illumination={
 keyDirection:u(vector()),windowLight:u(vector()),mistColor:u(vector()),daylight:u(1),
 dusk:u(0),innerDay:u(1),mist:u(0),flash:u(0),lowView:u(0),skyUp:u(vector()),
 shipLights:u(Array.from({length:7},vector)),
 lampPosition:u(Array.from({length:5},vector)),lampAxis:u(Array.from({length:5},vector))
}

export function makeHours(){
 const hours=[9.1,14.3],periods=[360,222],running=[true,true]
 const panel=el('hours'),dial=el('timeDial'),slider=el('hourSlider'),hold=el('hold')
 let active=0
 const label=h=>h<.5?'Midnight':h<5?'Night':h<8?'Dawn':h<11?'Morning':h<14?'Noon':h<17?'Afternoon':h<19.5?'Dusk':'Night'
 function paint(){
  const h=hours[active]
  const time=Math.floor(h*60)
  const str=[Math.floor(time/60),time%60].map(x=>String(x).padStart(2,'0')).join(':')
  el('hourHand').setAttribute('transform','rotate('+h*30+')')
  el('minuteHand').setAttribute('transform','rotate('+h*360+')')
  dial.title=(active?'Inner sun':'Mansion')+' · '+str+' (T)'
  if(panel.hidden)return
  el('period').textContent=label(h)
  el('readout').textContent=str
  el('timeSource').textContent=active?'The gilded sun':'The mansion'
  slider.value=time
  slider.setAttribute('aria-valuetext',str)
  hold.textContent=running[active]?'Hold light':'Resume cycle'
 }
 function open(show){
  panel.hidden=!show
  dial.setAttribute('aria-expanded',String(show))
  paint()
 }
 dial.onclick=()=>open(panel.hidden)
 slider.oninput=()=>{hours[active]=+slider.value/60;paint()}
 hold.onclick=()=>{running[active]=!running[active];paint()}
 document.addEventListener('pointerdown',event=>{
  if(!panel.contains(event.target)&&!dial.contains(event.target)&&!panel.hidden)open(false)
 })
 return {hours,running,open,advance(dt,side){
  active=side
  for(let i=0;i<2;i++)if(running[i])hours[i]=(hours[i]+dt*24/periods[i])%24
  paint()
 }}
}

function atmosphere(scene,clock){
 // A distant translucent shell follows the geometric horizon at deck height.
 const material=new T.ShaderMaterial({
  transparent:true,side:T.BackSide,depthWrite:false,
  uniforms:{...illumination,time:clock},
  vertexShader:`varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform vec3 skyUp,mistColor,keyDirection,windowLight;
   uniform float time,lowView,mist,dusk,flash;
   varying vec3 ray;
   void main(){
    vec3 v=normalize(ray);
    float h=dot(v,skyUp);
    vec3 q=v*17.+vec3(time*.16,0.,time*.12);
    float drifts=sin(q.x+q.y*.7+sin(q.z*1.6))*.56+sin(q.z*2.7-q.x*.8)*.31;
    float bank=1.-smoothstep(-.3,.19+mist*.28,h+.045*drifts);
    float halo=pow(max(0.,dot(v,keyDirection)),4.);
    vec3 tint=mistColor+halo*windowLight*(.12+dusk*.18)+flash*vec3(.63,.71,1.);
    float alpha=lowView*clamp(bank*(.38+.6*mist)+halo*.15+flash*.19,0.,.89);
    gl_FragColor=vec4(tint,alpha);
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(450,40,24),material)
 dome.renderOrder=-2
 scene.add(dome)
 return dome
}
function gild(sun){
 const points=[]
 for(let k=0;k<40;k++){
  const a=tau*k/40,r=k%5===0?8.6:k%2?5.6:6.4
  const point=(angle,rad)=>points.push(rad*Math.sin(angle),rad*Math.cos(angle),0)
  point(a-.03,3.3);point(a,r);point(a+.03,3.3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const rays=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffda70,side:T.DoubleSide,transparent:true,depthWrite:false}))
 sun.add(rays)
 return rays
}
function lantern(port){
 const cone=new T.ConeGeometry(2.12,23,24,1,true)
 cone.translate(0,-11.5,0)
 const mat=new T.ShaderMaterial({
  uniforms:{strength:u(0)},transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
  vertexShader:`varying float intensity;varying vec3 normalV,ray;
    void main(){
     intensity=uv.y;
     normalV=normalMatrix*normal;
     vec4 p=modelViewMatrix*vec4(position,1.);
     ray=p.xyz;
     gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`uniform float strength; varying float intensity;varying vec3 normalV,ray;
    void main(){
     float chord=abs(dot(normalize(ray),normalize(normalV)));
     float scatter=smoothstep(.03,.82,chord)*(.62+.38*chord);
     gl_FragColor=vec4(1.,.74,.34,strength*intensity*intensity*scatter);
    }`
 })
 const beam=new T.Mesh(cone,mat)
 beam.position.set(4.97,5,-1)
 port.p.add(beam)
 return beam
}
export function lightWorld({renderer,scene,world,clock,camera,sun,light,ambient,blue,motes,ports,software,ships}){
 const U=illumination
 const rays=gild(sun),dome=atmosphere(scene,clock),beams=ports.map(lantern)
 const baseLight=new T.PointLight(0xffb247,0,7,1.65)
 // The hollow chart surrounds the sun. Cast outward from the actual
 // centre so the opposite hemisphere can never occlude a local ray.
 const core=new T.PointLight(0xffefcb,0,0,0)
 core.position.copy(sun.position)
 core.castShadow=true
 core.shadow.mapSize.setScalar(software?384:768)
 core.shadow.camera.near=32
 core.shadow.camera.far=93
 core.shadow.camera.updateProjectionMatrix()
 core.shadow.bias=-.00065
 core.shadow.normalBias=.036
 core.shadow.radius=1.1
 scene.add(baseLight,light.target,core)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 light.castShadow=true
 light.shadow.mapSize.setScalar(software?768:1536)
 light.shadow.normalBias=.035
 light.shadow.bias=-.00032
 light.shadow.radius=1.12
 const halos=[]
 world.traverse(obj=>{
  if(obj.isSprite)halos.push([obj,obj.material.opacity])
  if(!obj.isMesh)return
  const materials=[obj.material].flat()
  if(materials.some(mat=>mat.isMeshStandardMaterial)){
   obj.castShadow=true
   obj.receiveShadow=true
  }
 })
 const fog=scene.fog=new T.FogExp2(0x988164,0)
 const hall=el('stage')
 const windowVector=vector()
 const gold=new T.Color(0xffb960),white=new T.Color(0xffefcb),moon=new T.Color(0x90b8ff)
 const dim=new T.Color(0x79a0de),warm=new T.Color(0xffecd4)
 return function renderHours(hours,focus,side,crossing,blend,zoom){
  const [outer,inner]=hours
  const t=clock.value,angle=tau*(outer-6)/24
  const day=smooth(Math.sin(angle),-.26,.42)
  const dusk=1-smooth(Math.abs(Math.sin(angle)),.02,.43)
  const innerAngle=tau*(inner-6)/24
  const insideDay=.5+.5*Math.sin(innerAngle)
  const turn=crossing?smooth(crossing.t,.14,.86):0
  const inside=(side?1-turn:turn)*blend
  const bright=mix(day,insideDay,inside)
  const amber=mix(dusk,1-insideDay,inside)
  const close=blend*(1-smooth(zoom,.22,.66))
  const fogBand=1-smooth(Math.abs(outer-5.7),0,2.45)
  const storm=1-smooth(Math.abs(outer-21.25),.25,1.85)
  // Slow sheet lightning behind the window, no strobe or abrupt transitions.
  const flash=reduced.matches?0:storm*(1-inside)*(.5+.5*Math.sin(t*.69+Math.sin(t*.41)))**14*.54
  const haze=mix(.12+.56*fogBand+.43*storm+.05*Math.sin(t*.19),.11+.2*(1-insideDay),inside)
  windowVector.set(.91*Math.cos(angle),.15+.77*Math.sin(angle),.66+.27*Math.sin(angle)).normalize()
  const dir=U.keyDirection.value.copy(windowVector)
  U.daylight.value=day;U.dusk.value=dusk;U.innerDay.value=insideDay
  U.mist.value=haze;U.lowView.value=close*(1-inside);U.flash.value=flash
  U.skyUp.value.copy(focus)
  U.windowLight.value.set(1,1,1).lerp(vector().set(1.21,.75,.4),dusk)
  U.mistColor.value.set(.115,.195,.31).lerp(vector().set(.77,.72,.63),bright)
    .lerp(vector().set(.88,.49,.29),amber*.69).lerp(vector().set(.29,.48,.52),inside*.75)
  fog.density=close*(.007+.023*haze)*(1-.89*inside)
  fog.color.setRGB(...U.mistColor.value.toArray(),T.SRGBColorSpace)
  dome.position.copy(camera.position)
  dome.visible=U.lowView.value>.005
  hall.style.setProperty('--haze',String((.04+.13*day+.18*dusk+.6*flash)*(1-.82*inside)))
  hall.style.setProperty('--window',flash>.03?'176 206 255':dusk>.46?'255 150 69':'255 217 158')
  hall.style.setProperty('--dark',String(.43*(1-day)))
  const local=inside+(1-inside)*smooth(focus.dot(windowVector),-.35,.58)
  const strength=bright*mix(1,local,close)
  ambient.color.copy(dim).lerp(warm,bright)
  ambient.intensity=.53+.81*strength+.96*flash
  light.color.copy(moon).lerp(white,bright).lerp(gold,amber*.84)
  const keyPower=.59+1.92*bright+flash*3
  light.intensity=keyPower*(1-inside)
  core.color.copy(light.color)
  core.intensity=keyPower*inside
  // Keep the two samplers bound across crossings. Render only the active map.
  core.shadow.autoUpdate=inside>0||!core.shadow.map
  light.shadow.autoUpdate=inside<1
  blue.intensity=.38+.56*bright
  blue.position.copy(dir).multiplyScalar(-1).lerp(vector().set(.32,.84,-.42),inside)
  motes.material.opacity=.23+.36*bright
  const shadow=light.shadow.camera
  const extent=mix(117,34,close)
  shadow.left=shadow.bottom=-extent;shadow.right=shadow.top=extent
  shadow.near=1;shadow.far=370
  shadow.updateProjectionMatrix()
  light.target.position.copy(focus).multiplyScalar(close*mix(100,88,inside))
  light.position.copy(light.target.position).addScaledVector(dir,222)
  baseLight.position.copy(focus).multiplyScalar(mix(101.6,86.4,inside))
  baseLight.intensity=close*(1.1+3*(1-strength))
  for(const [sprite,alpha] of halos)sprite.material.opacity=Math.min(1,alpha*(.95+(1-strength)*.82))
  sun.children[0].material.color.setHex(0xff993e).lerp(white,insideDay)
  sun.children[1].scale.setScalar(30+31*insideDay+Math.sin(t*.8)*1.5)
  sun.children[1].material.opacity=.38+.42*insideDay
  rays.quaternion.copy(sun.quaternion).invert().multiply(camera.quaternion)
  rays.rotateZ(t*.072)
  rays.material.opacity=.25+.52*insideDay
  ships.forEach((ship,i)=>U.shipLights.value[i].copy(ship.position))
  for(const [i,beam] of beams.entries()){
   const port=ports[i],az=t*.49+i*1.4
   const sweep=1.35*Math.sin(az)
   const axis=U.lampAxis.value[i].set(Math.sin(sweep),-.41,Math.cos(sweep)).normalize()
   beam.quaternion.setFromUnitVectors(vector().set(0,-1,0),axis)
   axis.applyQuaternion(port.p.quaternion)
   port.p.localToWorld(U.lampPosition.value[i].copy(beam.position))
   const glow=port.i?1-insideDay:1-day*smooth(port.n.dot(windowVector),-.29,.47)
   beam.material.uniforms.strength.value=.035+.47*glow+.26*haze
   beam.visible=glow+haze>.16
  }
 }
}

export const brassGLSL=`
uniform vec3 keyDirection,windowLight,mistColor;
uniform float daylight,dusk,innerDay,mist,flash,lowView;
uniform vec3 lampPosition[5],lampAxis[5],shipLights[7];
#include <common>
#include <shadowmap_pars_fragment>
float shadowFactor(){
 if(side<0.){
  #if defined(USE_SHADOWMAP) && NUM_POINT_LIGHT_SHADOWS > 0
   PointLightShadow core=pointLightShadows[0];
   return getPointShadow(pointShadowMap[0],core.shadowMapSize,core.shadowIntensity,
     core.shadowBias,core.shadowRadius,vPointShadowCoord[0],core.shadowCameraNear,core.shadowCameraFar);
  #else
   return 1.;
  #endif
 }
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow s=directionalLightShadows[0];
  vec4 sc=vDirectionalShadowCoord[0];
  float edge=max(abs(sc.x-.5),abs(sc.y-.5));
  float vis=getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,s.shadowBias,s.shadowRadius,sc);
  return mix(vis,1.,smoothstep(.43,.49,edge));
 #else
  return 1.;
 #endif
}
float lampLight(vec3 P){
 float power=0.;
 for(int i=0;i<5;i++){
  vec3 delta=P-lampPosition[i];
  float r=length(delta);
  if(r<24.){
   float cone=smoothstep(.988,.999,dot(delta/r,lampAxis[i]));
   power+=cone*(1.-smoothstep(10.,24.,r))*.48+exp(-.049*r*r)*.91;
  }
 }
 return power;
}
float pinholes(vec2 uv,float altitude){
 vec2 grid=uv*vec2(1850.,925.);
 vec2 id=floor(grid);
 float a=fract(sin(dot(id,vec2(13.15,79.735)))*4375.);
 float width=.16+.14*sin(time*.7+a*248.);
 return smoothstep(.969,1.,a)*smoothstep(.18,.36,altitude)*
  (1.-smoothstep(.0,.44+width,length(fract(grid)-.5)));
}
vec3 patina(vec3 c,vec3 n,vec3 eye,float d,float sea,float seam,float wave){
 float hollow=step(side,0.);
 float day=mix(daylight,innerDay,hollow);
 float facing=mix(dot(n,keyDirection),1.,hollow);
 float lit=smoothstep(-.44,.45,facing);
 float night=1.-day*(.36+.64*lit);
 float copper=dusk*(1.-hollow);
 float highlight=pow(max(0.,dot(n*side,normalize((side<0.?-n:keyDirection)+eye))),28.)*mix(1.,.18,hollow);
 float shade=mix(1.,shadowFactor(),smoothstep(.08,.36,facing));
 vec3 moon=c*vec3(.28,.42,.65)+vec3(.009,.02,.046);
 vec3 antique=c*mix(vec3(.99,1.,1.),vec3(1.17,.78,.57),copper);
 // Broad panes of light and shadows from the leadwork in the hall.
 vec2 pane=vec2(dot(pos,vec3(.72,-.41,.36)),dot(pos,vec3(.35,.71,-.23)));
 pane.x+=keyDirection.x*57.;
 vec2 bars=abs(fract(pane/vec2(31.,44.))-.5);
 float mullion=1.-smoothstep(.012,.086,min(bars.x,bars.y));
 antique*=1.-.17*mullion*lit*(1.-hollow);
 c=mix(antique,moon,night);
 c*=1.-(1.-shade)*lit*(.39+.22*day);
 c+=highlight*sea*windowLight*(.13+.31*copper)*(.62+.38*wave)*shade*lit*day;
 c+=vec3(.19,.29,.5)*flash*(1.-hollow)*(.25+lit);
 float power=lampLight(pos);
 // Warm reflections follow the observer and break up over individual wave crests.
 if(d<85.&&sea>.1){
  vec3 horizontal=eye-n*dot(n,eye);
  vec3 axis=horizontal/max(length(horizontal),.001);
  for(int j=0;j<7;j++){
   vec3 offset=pos-shipLights[j];
   float sq=dot(offset,offset);
   if(sq<65.){
    float along=dot(offset,axis);
    float transverse=length(offset-axis*along)+.11*wave;
    power+=.46*exp(-transverse*transverse*1.66)*
     smoothstep(-1.7,.12,along)*(1.-smoothstep(.4,7.8,along));
   }
  }
 }
 c+=vec3(1.,.49,.12)*power*(.17+.84*night+.23*mist)*(.68+.32*wave);
 c+=vec3(1.,.69,.24)*pinholes(coord,elevation)*night*(1.-hollow)*(.28+.82*innerDay);
 c+=vec3(1.,.45,.09)*smoothstep(.982,.991,seam)*.49;
 if(side<0.){
  c=mix(c,mistColor,smoothstep(27.,172.,d)*(.17+mist*.54));
 }else if(lowView>.001){
  float banks=sin(dot(pos,vec3(.126,.078,.21))+time*.23)+sin(pos.z*.51+pos.x*.24+time*.17);
  float depth=lowView*max(0.,d-2.)*(.011+mist*.04)*(.93+.18*banks);
  c=mix(c,mistColor+vec3(.4,.5,.7)*flash,min(.86,1.-exp(-depth*depth)));
 }
 return c;
}`
