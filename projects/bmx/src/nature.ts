import * as T from 'three'
import { ground, nearest, half, rand, clamp, smooth, cantera } from './track.ts'
import { Model, mat, pose, type V } from './model.ts'

// Wind is evaluated per vertex, so the overhead is independent of the number of clumps.
export function breeze(m:T.MeshStandardMaterial,time:{value:number},strength:number,blade=false){
  m.onBeforeCompile=s=>{
    s.uniforms.windClock=time
    s.vertexShader='uniform float windClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=${strength.toFixed(3)}*sin(position.z*.67+position.x*.43+windClock*1.75)*cos(position.x*.167+windClock*.84)*${blade?'max(0.,normal.y)':'1.'};
    `)
  }
  m.customProgramCacheKey=()=>String(strength)
  return m
}
export function nature(root:T.Object3D,time:{value:number}){
  const rnd=rand(116),pick=(items:string[])=>items[Math.floor(rnd()*items.length)]
  const grass=new Model(),wood=new Model(),rocks=new Model(),leaves=new Model()
  const sprays=new Model(),leafRng=rand(413)
  const stone=new T.IcosahedronGeometry(.5,0),bush=new T.IcosahedronGeometry(.5,1)
  const dirt=cantera?['#465462','#9b9f97','#cad0ca','#616766','#7b8791']:['#a1815b','#a48963','#ead293','#95805d','#907960','#705c49','#c8b88c']
  const river=['#70665e','#9d9185','#91877c','#bca992','#d0bca2','#a19381','#7d7164']
  const foliage=cantera?['#365654','#66785d','#527062','#547963']:['#738041','#8b9148','#586f3e','#a3a255','#9d9b60','#647e4a','#708756']
  const straw=['#9a853d','#d5b56a','#bbae62','#eed393','#9ea14d','#afa961','#9b954c','#aea24c']
  const pebble=(x:number,z:number,scale:number,c:string)=>{
    rocks.add(stone,pose([x,ground(x,z)+scale*.044,z],[scale,.4*scale+rnd()*.37*scale,.47*scale+rnd()*.63*scale],rnd()*.6,6*rnd(),rnd()*.32),c)
  }
  function tuft(x:number,z:number,h:number){
    if(x>.1&&x<143.9&&z>.1&&z<89.9){
      const y=ground(x,z)-.023
      for(let j=0;j<5;j++){
        const t=rnd()*6.283,dx=Math.cos(t)*h,dz=Math.sin(t)*h,sz=rnd()*.6+.4,w=.14*h
        grass.tri([x-.18*dx-w,y,z-.22*dz],[x+dx*sz*.72,y+h*sz,z+dz*sz*.7],[x-.18*dx+w,y,z-.22*dz+w],pick(straw))
      }
    }
  }
  for(let i=0;i<2700;i++){
    const x=rnd()*143+.5,z=rnd()*89+.5
    const {s,d}=nearest(x,z),edge=Math.abs(d)-half(s)
    if(x>31&&x<108&&z>25&&z<62||edge<.45)continue
    const size=.11+.28*rnd()
    for(let j=0;j<6;j++){
      const a=x+(rnd()-.5)*2.1,b=z+(rnd()-.5)*1.8
      if(a<.3||b<.3||a>143.7||b>89.7)continue
      if(j<2)pebble(a,b,.09+rnd()**3*.51,pick(dirt))
      else tuft(a,b,size*(.4+rnd()))
    }
    if(rnd()<.09&&edge>1.75){
      for(let j=0;j<4;j++){
        const a=x+(rnd()-.5)*1.3,b=z+(rnd()-.5)*1.12
        const r=.28+rnd()*.74
        leaves.add(stone,pose([a,ground(a,b)+.17*r,b],[r,.77*r,r*.92],rnd(),rnd(),rnd()),pick(foliage))
      }
    }
  }
  if(!cantera)for(let i=0;i<850;i++){
    const z=78.22+rnd()*11.34,x=74.65+(z-80)*.24+(rnd()-.5)*(12.3+Math.sin(z)*2.3)
    pebble(x,z,.14+rnd()**1.9*.97,pick(river))
  }
  for(const [x,z,scale] of [[6.5,14,.92],[12,8,.77],[21.4,3,1.13],[4,25,.67],[5,64,.94],[25,83,.8],[28,38,.68],[43,59,.58],[101,54,.55],[121,83,1.01],[130,77,.64],[138,14,.94],[125,5,1.05],[117,6,.83],[136,67,.64],[33,52,.47]]){
    if(cantera&&(x<26||x===33||x===101||x===138))continue
    const y=ground(x,z),h=scale*5.85,top:V=[x+.26*scale,y+h*.86,z-.29*scale]
    const moss=pick(foliage)
    wood.rod([x,y-.17,z],top,.34*scale,'#6d5132')
    for(let j=0;j<10;j++){
      const a=j*2.39,x1=top[0]+Math.cos(a)*1.91*scale,z1=top[2]+Math.sin(a)*1.78*scale
      const center:V=[x1,top[1]+(rnd()-.55)*1.92*scale,z1]
      wood.rod([x,y+h*(.37+.038*j),z],center,scale*(.09+.07*rnd()),'#6a4a2b')
      const c=new T.Color(moss).lerp(new T.Color(pick(foliage)),rnd())
      const dia=scale*(2+rnd()*1.18)
      leaves.add(bush,pose(center,[dia*.88,dia*.82,dia*.88],a*.3,a,a*.4),c.multiplyScalar(.83))
      // Uneven, folded leaf clusters break the outline and pick up grazing light.
      for(let k=0;k<84;k++){
        const t=leafRng()*Math.PI*2,v=leafRng()*2-1,r=Math.sqrt(1-v*v),dx=Math.cos(t),dz=Math.sin(t)
        const radius=dia*(.37+leafRng()*.19),len=scale*(.105+leafRng()*.21)
        const u=center[0]+dx*r*radius,w=center[2]+dz*r*radius,b=center[1]+v*radius*.91
        const color=c.clone().multiplyScalar(.84+.47*v+leafRng()*.84)
        const A:V=[u-dx*len*.6,b-.42*len,w-dz*len*.6],B:V=[u+dx*len,b+len*(.33+v*.8),w+dz*len]
        sprays.tri(A,[u+dz*len*.61,b,w-dx*len*.61],B,color)
        sprays.tri(B,[u-dz*len*.42,b+len*.26,w+dx*len*.42],A,color.multiplyScalar(.86))
      }
      for(let k=0;k<21;k++){
        const t=rnd()*Math.PI*2,v=rnd()*2-1,r=Math.sqrt(1-v*v)
        const u=center[0]+Math.cos(t)*r*dia*.49,w=center[2]+Math.sin(t)*r*dia*.49,b=center[1]+v*dia*.48
        const shade=c.clone().multiplyScalar(.99+.46*v+.38*rnd())
        const f=(.17+rnd()*.49)*scale
        leaves.add(stone,pose([u,b,w],[f,f*.92,f*1.1],a,t,v),shade)
      }
    }
  }
  rocks.put(root,mat(),false); wood.put(root)
  const blades=breeze(mat(),time,.044,true)
  blades.side=T.DoubleSide;grass.put(root,blades,false)
  leaves.put(root,breeze(mat(),time,.058))
  const leafMat=breeze(mat(),time,.071)
  leafMat.side=T.DoubleSide;sprays.put(root,leafMat,false)
}
