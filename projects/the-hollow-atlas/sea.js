// Wave vectors live in globe space, so neither poles nor map edges reset the sea.
const trains = [
  [.49, .34, -.27, 1.15, .137],
  [-.33, .45, .52, 1.43, .079],
  [.26, -.74, .69, 1.82, .037]
]
export const swellGLSL = `
float swell(vec3 pt, float t){
  return ${trains.map(([x,y,z,w,h]) =>
    h+'*sin(dot(pt,vec3('+[x,y,z].join(',')+'))-'+w+'*t)').join('+')};
}`
function sample(point, time) {
  let h=0
  for(const [x,y,z,w,a] of trains)
    h+=a*Math.sin(point.x*x+point.y*y+point.z*z-w*time)
  return h
}

// Buoyancy at the bow, stern and both gunwales. A damped response keeps
// the bridge steady through the small, fast components of the swell.
export function floatHull(boat,point,right,forward,time,dt,weight,turn){
  const h=sample(point,time)
  const at=(axis,length)=>sample(point.clone().addScaledVector(axis,length),time)
  const {half,width,mass}=boat.userData.hull,span=half*.81
  const bow=at(forward,span),stern=at(forward,-span)
  const port=at(right,-width),starboard=at(right,width)
  const target=[weight*(2*h+bow+stern+port+starboard)/6,
    weight*(bow-stern)/(2*span),weight*(starboard-port)/(2*width)+turn*.062]
  const motion=boat.userData.motion??={values:target.slice(),rates:[0,0,0]}
  for(let i=0;i<3;i++){
    const omega=[18,11,8][i]/Math.sqrt(mass)
    const delta=motion.values[i]-target[i]
    const a=motion.rates[i]+delta*omega
    const decay=Math.exp(-omega*dt)
    motion.values[i]=target[i]+(delta+a*dt)*decay
    motion.rates[i]=(motion.rates[i]-omega*a*dt)*decay
  }
  return motion.values
}

export const engravingGLSL=`
uniform sampler2D terrain;
uniform vec4 waterline;
uniform vec3 shipPosition, shipHeading, shipAxis;
uniform float vesselSpeed;

// Thin lines with screen-space antialiasing. Reduce the contrast of strokes
// smaller than a pixel instead of allowing them to shimmer on the horizon.
float stroke(float phase,float width){
 float aa=max(.008,fwidth(phase)*.48);
 float band=abs(fract(phase+.5)-.5);
 float ink=1.-smoothstep(max(0.,width-aa),width+aa,band);
 return mix(ink,2.*width,smoothstep(.21,.67,aa));
}
vec3 coastalInk(vec3 pt,float d){
 float range=texture2D(terrain,coord).g*127.5;
 vec3 delta=pt-shipPosition;
 float along=dot(delta,shipHeading);
 float across=length(delta-shipHeading*along);
 float width=.69+max(0.,-along)*.26;
 float parted=(1.-smoothstep(.1,width+.35,across))*
  smoothstep(-9.,-.55,along)*(1.-smoothstep(1.4,3.6,along))*vesselSpeed;
 float wobble=sin(dot(pt,vec3(2.1,-3.4,1.2))+side*time*.54);
 float grain=sin(pt.y*24.+pt.x*33.+pt.z*19.+wobble);
 float phase=pow(range+.45,.82)*.18-side*time*.245+.044*wobble+.39*parted;
 float thickness=mix(.041,.092,smoothstep(24.,145.,d))+.012*grain;
 float lines=stroke(phase,thickness);
 float hairline=stroke(phase+.18,thickness*.38);
 float fade=smoothstep(1.,4.,range)*exp(-range*.023)*(1.-smoothstep(92.,124.,range));
 float density=(lines+.32*hairline)*fade*(.87+.13*grain)*(1.-.94*parted);
 return mix(vec3(.92,.68,.32),vec3(.95,.87,.66),.5+.45*wobble)*density*.78;
}
vec3 waveInk(vec3 pt,float d,float waveHeight){
 float A=dot(pt,vec3(.49,.34,-.27))-time*1.15;
 float B=dot(pt,vec3(-.33,.45,.52))-time*1.43;
 float swell=sin(A)*.63+sin(B)*.37;
 float curl=sin(dot(pt,vec3(1.4,-1.1,1.3))+time*.62)+sin(B*3.);
 float ripple=sin(dot(pt,vec3(-3.5,2.2,-1.8))+time*1.33+curl);
 float score=dot(pt,vec3(2.3,3.05,-1.47))+.38*curl+.13*ripple-.62*time;
 float glints=stroke(score,.059)*smoothstep(-.48,.76,ripple+.55*swell);
 float ridge=smoothstep(.29,.91,swell+.12*curl);
 float crest=stroke(score*.46+.07*ripple,.083)*ridge;
 float hatch=stroke(dot(pt,vec3(-3.31,2.43,2.14))+.36*curl+.32*time,.085);
 float trough=smoothstep(.24,.74,-swell);
 float foam=smoothstep(.116,.213,waveHeight)*smoothstep(-.66,.95,ripple+.32*curl);
 vec3 ink=vec3(.51,.64,.68)*glints*.39+vec3(.97,.87,.67)*(.53*crest+.34*foam);
 return (ink-vec3(.052,.087,.091)*hatch*trough)*(1.-smoothstep(16.,66.,d));
}`
