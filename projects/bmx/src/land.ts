import * as T from 'three'
import { ground, level, point, nearest, LAP, FRONT, bend, rand, clamp, half, smooth, laneOffset, cantera } from './track.ts'
import { canvas, Model, type V } from './model.ts'

const tau=Math.PI*2
const noise=(()=>{const r=rand(77413);return Float32Array.from({length:65536},()=>r()-.5)})()
function value(x:number,y:number,period=256){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,m=period-1
  const l=i&m,r=(i+1)&m,t=(j&m)*256,f=((j+1)&m)*256
  return (1-b)*(noise[l+t]*(1-a)+noise[r+t]*a)+b*(noise[l+f]*(1-a)+noise[r+f]*a)
}
function earthMap(w:number,h:number,kind:'grass'|'course'|'rock'|'fine'){
  const rng=rand(241)
  return canvas(w,h,ctx=>{
    const im=ctx.createImageData(w,h),a=im.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w,v=y/h, i=(y*w+x)*4
      const coarse=value(u*8,v*8,8), mid=value(u*64,v*64,64),little=value(u*256,v*256)
      const grain=(rng()-.5)*30, base=coarse*40+mid*28+little*22+grain
      let red=0,green=0,blue=0
      if(kind==='grass'){
        const worn=smooth(.0,.47,mid*.5+coarse+little*.27)
        const l=base*.85
        if(cantera){
          // Crushed blue shale and sparse patches of mineral dust.
          red=156+l-42*worn;green=155+l-28*worn;blue=145+l-9*worn
        }else {red=191+l-59*worn;green=167+l-35*worn;blue=110+l-26*worn}
      }else if(kind==='course'){
        const groove=value(16*u,256*v)*12+value(4*u,64*v)*25
        const edge=smooth(.32,.5,Math.abs(v-.5)+mid*.085)
        const shade=base*.62+groove+26*edge
        red=177+shade;green=106+shade+edge*17;blue=65+shade*.81+13*edge
        if(cantera){red+=15;green+=21;blue+=12}
      }else if(kind==='rock'){
        const z=v+.025*Math.sin(u*tau*2)+.016*mid+.019*coarse
        const band=26*Math.sin(z*tau*2)+9*Math.cos(z*tau*6)+8*Math.sin(z*tau*19)
        const l=band+base*.76+35*smooth(.475,.53,Math.abs(z-.5))
        if(cantera){
          const vein=33*smooth(.94,1,Math.sin((z+.035*little)*tau*5))+19*value(u*18,z*23)
          red=81+l+vein;green=93+l+vein;blue=104+l+vein
        }else {red=128+l;green=83+l*.81;blue=47+l*.67}
      }else red=green=blue=145+grain*1.25+mid*14+little*35
      a[i]=red;a[i+1]=green;a[i+2]=blue;a[i+3]=255
    }
    ctx.putImageData(im,0,0)
    const course=kind==='course'
    if(course)for(let i=0;i<180;i++){
      const y=rng()*h,x=rng()*w,length=45+rng()*500
      ctx.strokeStyle=rng()>.26?'rgba(79,37,19,0.16)':'rgba(249,199,131,0.19)'
      ctx.lineWidth=rng()*1.9+.4
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+length*.35,y+5,x+length*.7,y-5,x+length,y+(rng()-.5)*25);ctx.stroke()
    }
    for(let i=0;i<w*h*.021;i++){
      const x=rng()*w,y=rng()*h,z=rng()**3*(course?1.5:2.7)+.32
      ctx.fillStyle='rgba(68,42,25,.26)';ctx.fillRect(x+.5,y+z*.4,z*1.6,z)
      ctx.fillStyle=rng()>.4?'rgba(246,219,160,.52)':'rgba(103,77,53,.52)';ctx.fillRect(x,y,z*1.3,z*.84)
    }
  })
}
class Strip {
  xyz:number[]=[];uv:number[]=[];colors:number[]=[];index:number[]=[]
  vertex(x:number,y:number,z:number,u:number,v:number,c:T.Color){
    this.xyz.push(x,y,z);this.uv.push(u,v);this.colors.push(c.r,c.g,c.b)
  }
  face(i:number,width:number,reverse=false){
    if(reverse)this.index.push(i,i+1,i+width,i+width,i+1,i+width+1)
    else this.index.push(i,i+width,i+1,i+1,i+width,i+width+1)
  }
  add(root:T.Object3D,map:T.Texture,bump:T.Texture,amt:number,cast=false){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));g.setIndex(this.index);g.computeVertexNormals()
    const material=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:bump,bumpScale:amt,roughness:.96,side:T.DoubleSide})
    const mesh=new T.Mesh(g,material);root.add(mesh);mesh.receiveShadow=true;mesh.castShadow=cast
    return mesh
  }
}
export function land(root:T.Object3D){
  const c=new T.Color(),fine=earthMap(512,512,'fine'),turf=earthMap(1024,1024,'grass')
  fine.colorSpace=T.NoColorSpace;fine.repeat.set(9,9)
  const main=new Strip(),nx=260,nz=164
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=i/nx*144,z=j/nz*90,{s,d}=nearest(x,z)
    const dist=Math.abs(d)-half(s)
    const lane=Math.min(Math.abs(z-35.8),Math.abs(z-48),Math.abs(z-57))
    const wear=smooth(35,44,x)*smooth(110,96,x)*smooth(3.8,.6,lane+value(x,z)*2)
    const shade=1+.32*value(x*.23,z*.23)+.24*value(x*1.25,z*1.25)-.17*(1-smooth(0,2.8,dist))
    // Worn ground, shade beneath service bays and a cool bed of gravel in the wash.
    const wash=cantera?0:smooth(8,2.4,Math.abs(x-74.6-(z-80)*.24)+value(x*.68,z*.63)*4)*smooth(76,80,z)
    const bay=Math.hypot(x-47-9.5*clamp(Math.round((x-47)/9.5),0,4),z-40.7)
    const satellite=Math.hypot(x-45-20*clamp(Math.round((x-45)/20),0,2),z-52)
    const baked=1-.44*smooth(5.7,2.7,bay)-.36*smooth(4.3,1.4,satellite)-.33*smooth(2.5,.5,Math.abs(z-31.8))*smooth(32,38,x)*smooth(94,87,x)
    c.setRGB((shade+.16*wear)*(1-.66*wash),(shade+.14*wear)*(1-.46*wash),(shade+.29*wear)*(1+.2*wash)).multiplyScalar(baked)
    main.vertex(x,ground(x,z)-.10*smooth(3,1.4,dist),z,x/43,z/38,c)
    if(i<nx&&j<nz&&dist>-.85)main.face(j*(nx+1)+i,nx+1)
  }
  main.add(root,turf,fine,.11)
  const ring=new Strip(), rows=cantera?1440:1120,cols=cantera?44:36
  for(let i=0;i<=rows;i++){
    const s=i*LAP/rows,w=half(s),bank=bend(s)
    for(let j=0;j<=cols;j++){
      const t=(j-cols/2)/(cols/2-5)
      // Exact vertices along both walls of the separated lanes. Leave the space
      // between the rails open so the truss and its foundation can be seen.
      const ad=Math.abs(j-cols/2)
      const d=cantera?Math.sign(t)*(ad<3?ad/3:ad<=17?1+(ad-3)*(w-1)/14:w+(ad-17)*.54)
        :laneOffset(clamp(t,-1,1),w)+Math.sign(t)*Math.max(0,Math.abs(t)-1)*13*.54
      const {x,z}=point(s,d),dist=Math.max(0,Math.abs(d)-w)
      const h=dist>0?ground(x,z):level(s,d)
      const rut=(d+.48+1.28*Math.sin(s*.143)+.34*Math.sin(s*.44))
      const racing= .19*Math.exp(-rut*rut/1.16)+bank*(.29+.21*Math.exp(-d*d*.12))
      const slope=(level(s+.19,d)-level(s-.19,d))/.38
      const rake=1+clamp(point(s,d).angle===Math.PI?-slope:slope,-.6,.6)*.65
      const dirt=rake*(1-racing)*(.97+.088*Math.sin(s*.29)+.105*value(s*.45,d*.9))
      const edgeFade=smooth(w-.85,w+.9,Math.abs(d))
      const relief=cantera?1:1-smooth(11,5,Math.abs(x-75))*smooth(75,81,z)*.51
      c.setScalar((dirt*(1-edgeFade)+edgeFade)*relief)
      ring.vertex(x,h+.003,z,i/rows*6,.5+d/14,c)
      const opening=cantera&&s>FRONT+18&&s<FRONT+56&&j>=19&&j<25
      if(i<rows&&j<cols&&!opening)ring.face(i*(cols+1)+j,cols+1,true)
    }
  }
  const bump=fine.clone();bump.repeat.set(18,5);bump.needsUpdate=true
  const road=ring.add(root,earthMap(2048,512,'course'),bump,.019,true)
  // A dirt apron gives the track a ragged transition into the surrounding grass.
  road.material.onBeforeCompile=shader=>{
    shader.uniforms.turf={value:turf}
    shader.vertexShader='varying vec3 earthPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nearthPos=position;')
    shader.fragmentShader='uniform sampler2D turf;varying vec3 earthPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 clay=texture2D(map, vMapUv);
      vec3 grass=texture2D(turf,earthPos.xz/vec2(43.,38.)).rgb;
      float j=grass.r*.16 + .015*sin(earthPos.x*3.+earthPos.z*3.);
      float blend=smoothstep(.365,.464,abs(vMapUv.y-.5)+j-.039);
      float grit=texture2D(map,vMapUv*vec2(2.15,3.7)).g;
      clay.rgb*=.93+grit*.55;
      diffuseColor.rgb=mix(clay.rgb,grass,blend);
    `)
  }
  // Sedimentary cutaway, modeled on all four edges with a sealed underside.
  const rock=earthMap(1024,256,'rock')
  for(const [x,z,dx,dz] of [[0,90,144,0],[144,90,0,-90],[144,0,-144,0],[0,0,0,90]]){
    const wall=new Strip(),len=Math.abs(dx||dz),n=len*3
    for(let i=0;i<=n;i++){
      const f=i/n,a=x+dx*f,b=z+dz*f,height=ground(a,b)
      for(let j=0;j<=9;j++){
        const k=j/9, dip=.13*Math.sin(f*22+j*.36)+.1*Math.sin(37*f+j*.33)
        const y=j===0?height+.01:j===9?-5.7:height*(1-k)-5.7*k+dip
        c.setScalar([.97,.82,.59,1.13,.92,.96,.64,.99,.78,.67][j])
        wall.vertex(a,y,b,f*len/19,k,c)
        if(i<n&&j<9)wall.face(i*10+j,10,false)
      }
    }
    wall.add(root,rock,fine,.14)
  }
  const plinth=new Model()
  // Mineral inclusions and thin sediment bands continue around the reverse face.
  const veins=rand(692)
  for(let i=0;i<2280;i++){
    const side=i%4,t=veins(),x=side<2?144*t:side===2?0:144
    const z=side>=2?90*t:side===0?0:90,y=-.83-veins()*4.67
    if(y>ground(x,z)-.24)continue
    const size=.032+.132*veins()**3
    const tint=cantera?(i%3===0?'#929a9e':'#869299'):(i%3===0?'#ae7857':'#ceac80')
    plinth.box([x,y+.078*Math.sin(t*56),z],[size,.38*size,size],tint,.13,t*4,.16)
  }
  plinth.box([72,-5.76,45],[144,.13,90],cantera?'#35424c':'#704733')
  plinth.put(root,undefined,false)
  const shadow=new T.Mesh(new T.PlaneGeometry(180,124),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(512,384,ctx=>{
    ctx.filter='blur(12px)';ctx.fillStyle='rgba(55,38,26,.26)';ctx.fillRect(53,51,408,277)
  },false)}))
  shadow.position.set(73,-5.88,46);shadow.rotation.x=-Math.PI/2;root.add(shadow)
  const pad=new T.Mesh(new T.PlaneGeometry(650,650),new T.MeshBasicMaterial({color:'#f3f1ed'}))
  pad.position.set(72,-5.96,45);pad.rotation.x=-Math.PI/2;root.add(pad)
  // Inlaid starting marks and white edge stakes.
  const marks=new Model(),rng=rand(183)
  for(let i=0;i<22;i++)for(let j=0;j<2;j++){
    const d=(i-10.5)*.52
    marks.box([60+.47*j,level(0,d)+.021,19-d],[.47,.022,.53],(i+j)%2?'#faf0d5':'#33291f')
  }
  for(let i=0;i<124;i++){
    const s=i*LAP/62+(i%2?.5:0),d=half(s)*(i<62?1:-1),{x,z}=point(s,d),y=level(s,d)
    if(s>FRONT+(cantera?14:26)&&s<FRONT+(cantera?59:44))continue
    const a=.27+rng()*.09
    marks.cyl([x,y+a*.5,z],.052,a,'#faf6e3');marks.cyl([x,y+a,z],.055,.085,'#df5026')
  }
  marks.put(root)
}
