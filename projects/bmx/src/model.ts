import * as T from 'three'
export type V = [number,number,number]
export type Tint=string|number|T.Color
export const white='#fff8e9', dark='#252829', steel='#747977', ochre='#eea928'
export const kits=['#e23726','#1160bb','#f7ac11','#0c9e98','#303548','#8054ab','#f16c29','#3490da','#a6bd22','#f4efe2','#d42e59','#20604a']
export const skins=['#ce8050','#a9613c','#f2b17c','#80442b','#e69e6a','#653626']
export const mat=(roughness=.82,metalness=0)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness})
const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(.5,.5,1,8), ball=new T.SphereGeometry(.5,9,6)
const vec=new T.Vector3(), normal=new T.Vector3(), m=new T.Matrix4(), q=new T.Quaternion(), color=new T.Color(), up=new T.Vector3(0,1,0)
const from=new T.Vector3(),to=new T.Vector3(), size=new T.Vector3(),nm=new T.Matrix3()
export function rodMatrix(a:V,b:V,r:number){
  from.fromArray(a);to.fromArray(b);vec.subVectors(to,from)
  size.set(r,vec.length(),r)
  q.setFromUnitVectors(up,vec.normalize())
  return m.compose(from.lerp(to,.5),q,size)
}
export function pose(pos:V,dim:V,rx=0,ry=0,rz=0){
  q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  return m.compose(from.fromArray(pos),q,size.fromArray(dim))
}
// Offline-style mesh assembly at startup. Prop families share a vertex-color draw.
export class Model {
  xyz:number[]=[];rgb:number[]=[];nor:number[]=[];ids:number[]=[]
  add(g:T.BufferGeometry,transform:T.Matrix4,c:Tint){
    const pos=g.getAttribute('position'),n=g.getAttribute('normal'),col=g.getAttribute('color'),base=this.xyz.length/3
    color.set(c);nm.getNormalMatrix(transform)
    for(let i=0;i<pos.count;i++){
      vec.fromBufferAttribute(pos,i).applyMatrix4(transform);this.xyz.push(vec.x,vec.y,vec.z)
      normal.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();this.nor.push(normal.x,normal.y,normal.z)
      if(col)this.rgb.push(color.r*col.getX(i),color.g*col.getY(i),color.b*col.getZ(i))
      else this.rgb.push(color.r,color.g,color.b)
    }
    const ix=g.index
    if(ix)for(let i=0;i<ix.count;i++)this.ids.push(base+ix.getX(i))
    else for(let i=0;i<pos.count;i++)this.ids.push(base+i)
    return this
  }
  box(pos:V,dim:V,c:Tint,rx=0,ry=0,rz=0){return this.add(cube,pose(pos,dim,rx,ry,rz),c)}
  sphere(pos:V,dim:V,c:Tint,rx=0,ry=0,rz=0){return this.add(ball,pose(pos,dim,rx,ry,rz),c)}
  rod(a:V,b:V,r:number,c:Tint){return this.add(tube,rodMatrix(a,b,r),c)}
  cyl(pos:V,r:number,h:number,c:Tint,rx=0,rz=0){return this.add(tube,pose(pos,[r*2,h,r*2],rx,0,rz),c)}
  tri(a:V,b:V,c:V,tint:Tint){
    const count=this.xyz.length/3
    vec.fromArray(b).sub(from.fromArray(a)).cross(to.fromArray(c).sub(from)).normalize(); color.set(tint)
    this.xyz.push(...a,...b,...c)
    for(let i=0;i<3;i++){this.nor.push(vec.x,vec.y,vec.z);this.rgb.push(color.r,color.g,color.b);this.ids.push(count+i)}
    return this
  }
  quad(a:V,b:V,c:V,d:V,tint:Tint){return this.tri(a,b,c,tint).tri(c,d,a,tint)}
  geometry(){
    const g=new T.BufferGeometry()
    for(const [attr,ar] of [['position',this.xyz],['normal',this.nor],['color',this.rgb]] as const)g.setAttribute(attr,new T.Float32BufferAttribute(ar,3))
    g.setIndex(this.ids);return g
  }
  put(root:T.Object3D,material:T.Material=mat(),cast=true){
    const o=new T.Mesh(this.geometry(),material)
    o.castShadow=cast;o.receiveShadow=true;root.add(o);return o
  }
}
export function canvas(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void,repeat=true){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d')!)
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
export function sign(root:T.Object3D,label:string,bg:string,fg:string,pos:V,w:number,h:number,angle=0,rz=0){
  const map=canvas(768,128,ctx=>{
    ctx.fillStyle=bg;ctx.fillRect(0,0,768,128);ctx.fillStyle=fg
    ctx.font='italic 1000 94px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(label,384,70,695)
    ctx.fillRect(8,8,7,112);ctx.fillRect(753,8,7,112)
  },false)
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.74}))
  plane.position.fromArray(pos);plane.rotation.set(0,angle,rz);root.add(plane);return plane
}
export function instanced(root:T.Object3D,g:T.BufferGeometry,material:T.Material,count:number,cast=true){
  const mesh=new T.InstancedMesh(g,material,count)
  mesh.castShadow=cast;mesh.receiveShadow=true;root.add(mesh);return mesh
}
