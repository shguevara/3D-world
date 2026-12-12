'use strict';
const strandVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 shift;
layout(location=2) in vec2 ink;
layout(location=3) in vec4 meta;
uniform mat3 eye;
uniform vec3 origin;
uniform vec2 fr;
uniform vec4 v[8];
uniform vec4 notes[8]; // seconds since attack, peak, envelope, sympathetic response
uniform vec3 pal[5];
uniform vec4 act; // pillars, arches, alignment, apex
uniform vec4 clock; // elapsed, respiration, mobility, crown
uniform vec4 gain; // blend weight, resolution, subpixel compensation, energy
uniform int mode;
uniform float lite,flow;
out vec3 col;
out float radius;
vec3 rotateY(vec3 p,float a) {
  float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
}
float velocity(int i) { return 50.+8.*v[i].z; }
// Distance behind the pressure front, in metres. The three components are
// the leading crest, luminous wake and signed, damped radial displacement.
vec3 impulse(int i,float distance) {
  vec4 e=notes[i];
  float speed=velocity(i);
  float trail=e.x*speed-distance;
  if(trail< -7.||trail>155.||e.y==0.)return vec3(0.);
  float dt=max(0.,trail)/speed;
  float crest=exp2(-.064*trail*trail);
  float wake=smoothstep(-4.,6.,trail)*exp2(-3.7*dt);
  float bounce=sin(17.*dt+v[i].z*dt*3.)*exp2(-3.3*dt);
  return vec3(crest,wake,bounce)*e.y*smoothstep(0.,.048,e.x);
}
void main() {
  int r=int(meta.x), route=int(meta.y), kind=route&15;
  vec4 voice=v[r];
  float t=flow, breath=clock.y, mobile=clock.z, crown=clock.w;
  float u=meta.z, en=voice.x, phase=voice.y, ratio=voice.z, drift=voice.w;
  float sync=act.z;
  float wave=sin(pos.y*.14*sqrt(ratio)-phase*1.6+pos.z*.014);
  float loose=(1.-sync)*(.48+drift*.55);
  float movement=(wave*.31+drift*.59+en*.33)*mobile + .08*breath;
  if(mode==4)movement*=.24;
  if(mode==2)movement*=.51;
  vec3 p=pos+shift*movement;
  float light=.68+en*.42+.14*wave;
  float hue=ink.x, accent=0.;
  int owner=route==0?r:((route>>4)&15)-1;
  bool choir=mode==0;
  vec4 note=choir?notes[owner]:vec4(0.);
  float moving=smoothstep(.14,1.,mobile);
  float arrival=note.x*velocity(owner);
  float launch=smoothstep(0.,.048,note.x)*note.y;
  if(kind==0){
    float node=sin(pos.y*.16-phase*2.2);
    float front=fract(pos.y/72.-t*.072+pos.z*.002);
    float swell=exp(-800.*pow(abs(front-.5),2.));
    light*=.095+.82*act.x+.15*sync+(.14*node+(choir?0.:.96*swell))*act.x;
    light*=1.-smoothstep(.19+act.x*.81,.65+act.x*.7,p.y/158.)*.95;
    p+=shift*(.49+loose*mobile)*(mode==4?.13:mode==2?.38:1.);
    if(mode==1)p.y+=2.4*mobile*sin(t*.41+pos.y*.11)*smoothstep(0.,13.,pos.y);
    if(mode==3)p.x+=mobile*4.3*sin(t*.23+pos.y*.083+pos.z*.08);
    if(choir){
      vec3 hit=impulse(owner,pos.y);
      vec2 axis=vec2((abs(pos.x)>50.?67.52:32.)*sign(pos.x),135.-35.*round((135.-pos.z)/35.));
      vec2 radial=p.xz-axis;
      // The braid opens around the front and oscillates back through rest.
      p.xz+=moving*(radial*(.56*hit.x+.19*hit.z)+vec2(-radial.y,radial.x)*.14*hit.z);
      float response=note.w*(.42+en*.6);
      accent=mix(.47*note.z,hit.x+.62*hit.y+.17*note.z,moving)+response*.51;
      light*=.89+accent*3.3+.25*hit.z*moving;
    }
  } else if(kind==1){
    p+=shift*(loose+.17*wave)*mobile*(mode==4?.27:1.);
    float rise=fract(t*.048-pos.z*.003-u*.78);
    float front=exp(-180.*pow(abs(rise-.5),2.));
    float grow=.21+act.y*.75+en*.17+.14*wave;
    light*=(.022+act.y*(.8+(choir?0.:.84*front))+sync*.26)*(.24+.76*(1.-smoothstep(grow,grow+.25,u)));
    p.y-=4.*(1.-act.y)*sin(u*3.14159);
    if(choir){
      int other=((route>>8)&15)-1;
      float summit=float(route>>12)+12.;
      float along=min(summit,pos.y+12.*u*u*u);
      vec3 outwards=impulse(owner,along);
      vec3 incoming=impulse(other,2.*summit-along);
      vec3 hit=outwards+.65*incoming;
      float crossing=sqrt(outwards.y*incoming.y);
      p+=shift*(.36*hit.x+.23*hit.z)*moving;
      accent=mix(.35*note.z,hit.x+.65*hit.y+crossing,moving)+.22*note.w;
      light*=.95+accent*3.95;
    }
  } else if(kind==2){
    vec3 c=vec3(0,80,-27);
    float assemble=(1.-crown);
    float order=float(r)*.89;
    float angle=(drift*.069+loose*.067+sin(order+t*.067)*.048)*mobile;
    if(mode==2)angle+=.35*sin(t*.19)*mobile;
    if(mode==3)angle+=t*.091;
    p=rotateY(pos-c+shift*(movement*.37+assemble*.31),angle);
    if(mode==1)p*=1.+.061*sin(phase*.51+u*6.28)*mobile;
    if(mode==4)p.z-=26.*assemble*float(r)*.14;
    p*=.73+.27*crown+.023*breath*mobile+en*.021;
    p.y-=assemble*(3.+4.*sin(phase*.49+order));
    p+=c;
    float show=smoothstep(.025,.61,crown-.135*sin(order*2.+u*6.+phase*.43));
    light*=(.022+crown*.63+.45*show)*(.55+.45*show)+act.w*.11;
    if(choir){
      vec3 hit=impulse(r,71.+.87*length(pos-c));
      accent=mix(.28*note.z,.66*hit.x+.78*hit.y,moving)+.24*note.w;
      p+=(p-c)*moving*(.085*hit.x+.054*hit.z+.06*hit.y);
      light*=.95+2.1*accent;
    }
  } else if(kind==3){
    light*=.14+act.x*.86+.13*wave;
    p.y=max(p.y,.028);
    if(choir){
      float d=route==0?length(pos.xz-vec2(0,-27))+26.:length(shift.xz)/.035;
      vec3 hit=impulse(owner,max(0.,d-2.)*2.);
      accent=note.z*(route==0?.19:.65)+moving*(hit.x+.35*hit.y);
      light*=1.+3.85*accent;
    }
  } else if(kind==4){
    p=pos+shift*sin(phase*.33+u*6.28)*mobile;
    light*=(.11+.79*act.x)*(.67+.47*sin(phase*1.46+u*154.));
    if(choir)light*=1.+moving*impulse(r,pos.y+11.).y*2.6;
  } else if(kind==5){
    light*=.054+act.y*.88+sync*.28;
    if(choir){
      accent=mix(.29*note.z,impulse(r,pos.y+12.).x+note.w*.2,moving);
      light*=1.+accent*4.;
    }
  } else if(kind==6){
    vec3 c=vec3(0,80,-27);
    p=c+rotateY(pos-c+shift*movement,.23*drift*mobile)*(.61+.39*sync);
    light*=sync*(.29+.68*act.w);
    if(choir){
      accent=mix(.3*note.z,impulse(r,84.+length(pos-c)).y+.29*note.w,moving);
      light*=1.+accent*3.;
    }
  } else if(kind==7){
    float a=choir?clamp((arrival-33.)*.007+pos.y,0.,1.):fract(t*.036+pos.y);
    float rad=2.+a*31.+sin(a*9.+phase*.28)*1.4;
    if(mode==1){rad+=act.w*92.*a;}
    if(mode==2){rad*=.81+.11*cos(8.*u*6.283);}
    p=vec3(pos.x*rad,a*(mode==1?57.:82.)+shift.y*rad*.04,pos.z*rad-27.);
    if(mode==1)light*=1.85;
    light*=sin(3.14159*a)*act.x*(1.21+sync*.45);
    if(choir)light*=launch*moving;
  } else if(kind==8||kind==9){
    // Filaments of the collar and its wake wind around the travelling node.
    float y=arrival+pos.y;
    float spin=note.x*(1.16+.27*ratio);
    float spread=.39+.69*smoothstep(0.,12.,arrival)+.18*sin(y*.19);
    p=vec3(pos.x,y,pos.z)+rotateY(vec3(shift.x,0.,shift.z)*spread,spin);
    accent=launch*moving;
    light=accent*(.86+.53*exp2(-note.x))*(1.-smoothstep(shift.y-11.,shift.y,y))*smoothstep(-.25,.45,y);
  } else if(kind==10){
    float ring=note.x*22.-shift.y*.88;
    p=pos+vec3(shift.x,0.,shift.z)*(1.8+max(0.,ring));
    accent=launch*moving;
    light=accent*smoothstep(-.2,.38,ring)*exp2(-ring*.051);
  }
  if(kind!=4)p.y=max(.01,p.y);
  vec3 rel=p-origin;
  float d=length(rel);
  vec3 local=eye*rel;
  gl_Position=vec4(local.xy*fr,local.z*1.0003-.172,local.z);
  int c=int(floor(hue));
  vec3 color=mix(pal[c],pal[min(4,c+1)],fract(hue));
  if(mode==0) color=mix(color,mix(pal[3],pal[4],.61+.25*wave),act.w*(kind==2?.68:.36));
  if(choir){
    vec3 pitch=mix(vec3(1.,.48,.085),vec3(.52,.76,1.),float(owner)/7.);
    color=mix(color,mix(pitch,vec3(1.,.96,.85),.48*clamp(accent,0.,1.)),min(.92,accent));
  }
  float fog=exp(-max(0.,d-30.)*(kind==2?.002:kind==5?.005:kind==4?.012:.0119));
  float glass=kind==0||kind==1||kind==2?1.:0.;
  float emission=mix(1.,.92-.31*act.z,glass);
  if(kind==2)emission=.84-.46*act.z;
  if(mode==2)emission*=kind==2?.56:.86;
  if(mode==4&&kind<2)emission*=.79;
  if(mode==3&&kind!=2)emission*=.66;
  if(mode==3&&kind==2)emission*=1.09;
  if(mode==1&&kind==2)emission*=1.24;
  if(mode==4&&kind==2)emission*=1.32;
  if(hue>3.&&kind!=2)emission*=1.52;
  if(hue>3.&&kind==2)emission*=1.17;
  light*=ink.y*fog*(.9+.24*gain.w)*emission;
  if(meta.w>0.){
    radius=meta.w*clamp(78./(d+.1),.69,3.8)*gain.y;
    gl_PointSize=clamp(radius*1.64,1.,26.);
    light*=2.83;
  } else {
    radius=0.;
    light*=gain.z*(1.+lite*(ink.y<.08?1.14:.38));
  }
  col=color*max(light,0.)*gain.x;
}`;
const strandFS = `#version 300 es
precision highp float;
in vec3 col;
in float radius;
out vec4 result;
uniform bool beads;
void main(){
  vec3 c=col;
  if(beads) {
    vec2 a=gl_PointCoord*2.-1.;
    float r=dot(a,a);
    c*=(1.33*exp(-6.5*r)+.16*exp(-2.*r));
  }
  result=vec4(c,1.);
}`;
const screenVS = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const downFS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D source;
uniform vec2 stepSize;
out vec4 result;
void main() {
  vec2 k=stepSize;
  vec3 sum=texture(source,uv).rgb*4.;
  sum+=texture(source,uv+k).rgb+texture(source,uv-k).rgb;
  k.y=-k.y;
  sum+=texture(source,uv+k).rgb+texture(source,uv-k).rgb;
  result=vec4(sum*.125,1.);
}`;
const finishFS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D image,blur1,blur2,blur3,blur4,blur5,noiseMap;
uniform vec3 air,mist,sun,origin;
uniform vec4 state; // elapsed, level, crown, breathe
uniform mat3 eye;
uniform vec2 fr,pixel;
uniform bool backgroundOnly;
out vec4 frag;
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float noise(vec2 p){return texture(noiseMap,p/256.).r;}
float fbm(vec2 a){return noise(a)*.52+noise(2.33*a)*.29+noise(4.96*a)*.14+noise(11.4*a)*.05;}
vec3 field(vec2 p) {
  vec3 fine=texture(image,p).rgb;
  vec3 mid=texture(blur1,p).rgb*.25+texture(blur2,p).rgb*.29+texture(blur3,p).rgb*.34;
  vec3 haze=texture(blur4,p).rgb*.46+texture(blur5,p).rgb*.63;
  return fine*1.15+mid+haze;
}
float contour(float a,float w){float p=abs(fract(a)-.5);return 1.-smoothstep(.0,w,p);}
void main() {
  vec2 nd=uv*2.-1.;
  vec3 dir=normalize(vec3(nd/fr,1.)*eye);
  vec3 c=field(uv);
  if(backgroundOnly)c-=texture(image,uv).rgb*1.15;
  float time=state.x, level=state.y, crown=state.z, breath=state.w;
  float horiz=exp(-abs(dir.y)*6.);
  vec3 focus=vec3(0.,80.,-27.)-origin;
  float center=length(normalize(focus)-dir), axis=dir.x+.003*origin.x;
  float core=1./(1.+center*center*139.);
  vec2 q=dir.xy*3.+dir.z*vec2(.74,1.);
  float clouds=fbm(q*1.75+time*.008)+.27*fbm(q*5.-time*.003);
  float veil=pow(max(0.,clouds),2.1);
  float perspective=1./(1.+pow(abs(axis)*4.2,2.));
  vec3 sky=air*(.038+.16*veil)+mist*(.026*veil+.086*horiz);
  sky+=mist*((.45+veil)*pow(horiz,2.)*(.13+.53*perspective));
  sky+=air*(.31*veil*perspective+.027);
  sky+=sun*crown*(core*.72+1.76*exp(-center*48.))*(1.+breath*.083);
  sky+=mist*pow(core,.42)*.19;
  sky*=.14+.86*level;
  if(dir.y<-.0002){
    float dist=-origin.y/dir.y;
    vec2 xz=origin.xz+dir.xz*dist;
    float r=length(xz-vec2(0,-27));
    float fres=smoothstep(0.,.35,-dir.y);
    float coarse=fbm(xz*vec2(.37,.68)+time*.032);
    vec2 npos=xz*vec2(1.51,5.15)+vec2(time*.026,time*.16);
    float rip=noise(npos)*.64+.36*noise(npos*2.73);
    vec3 bounce=eye*vec3(dir.x,-dir.y,dir.z);
    vec2 refl=.5+.5*fr*bounce.xy/max(.0001,bounce.z);
    refl.x+=(coarse-.5)*.012+(rip-.5)*(.009+.043*fres);
    refl.y+=(rip-.5)*(.029+.186*fres)+(coarse-.5)*.04;
    float border=smoothstep(.0,.052,min(min(refl.x,refl.y),min(1.-refl.y,1.-refl.x)))*step(.001,bounce.z);
    vec3 mirror=field(refl);
    float shininess=(.22+.61*pow(rip,2.)+.14*coarse)*(.99-.23*fres);
    vec3 floorColor=sky*(.25+.64*horiz)+mirror*shininess*border;
    floorColor+=mist*(.011+.058*coarse*coarse)*level;
    float wave=r*.097-time*.122+coarse*.143;
    float wave2=r*.41-time*.28+sin(r*.34+time*.2)*.41;
    float ripple=contour(wave,.029)+.37*contour(wave-.12,.018)+.21*contour(wave2,.063);
    float close=length(vec2(abs(xz.x)-32.,mod(xz.y+22.5,35.)-17.5));
    float node=contour(close*.185-time*.135,.031)*exp(-close*.059);
    floorColor+=level*((ripple*.16+node*.28)*mist+sun*.071*contour(wave+.029,.012))*(.36+coarse)*smoothstep(0.,.055,-dir.y);
    floorColor+=level*sun*pow(max(0.,rip),9.)*.56;
    sky=mix(sky,floorColor,smoothstep(.0,.016,-dir.y));
  }
  c+=sky;
  c+=vec3(.006,.006,.016);
  c*=1.-.33*pow(dot(nd*vec2(.73,.76),nd*vec2(.73,.76)),1.7);
  c=1.-exp(-1.33*c);
  c=pow(c,vec3(1.115,1.16,1.09));
  c+=(rand(gl_FragCoord.xy)-.5)*.014;
  frag=vec4(c,1.);
}`;
// On limited hardware, shade the mist and water at half size, then restore the
// strand pass with a small reconstruction filter. The line mesh stays full size.
const resolveFS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D image,base;
uniform vec2 stepSize;
out vec4 frag;
void main(){
  vec3 ambient=texture(base,uv).rgb;
  vec2 k=stepSize;
  vec3 light=texture(image,uv).rgb*.47;
  light+=.21*(texture(image,uv+k).rgb+texture(image,uv-k).rgb);
  k.x=-k.x;
  light+=.21*(texture(image,uv+k).rgb+texture(image,uv-k).rgb);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  frag=vec4(ambient+(1.-ambient)*light/(1.+.67*light)+grain*.017,1.);
}`;
