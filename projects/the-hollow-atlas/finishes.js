import * as T from 'three'
import {canvasTex} from './atlas'

// Hand-painted model finishes, all generated locally at launch.
function painted(w,h,paint,options={}){
 const map=canvasTex(w,h,paint)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 map.wrapS=map.wrapT=T.RepeatWrapping
 return new T.MeshStandardMaterial({map,roughness:.59,side:T.DoubleSide,...options})
}
function grain(c,w,h,count){
 let seed=3743
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<count;j++){
  c.fillStyle=j%2?'#351a0f35':'#ffffd82a'
  c.fillRect(random()*w,random()*h,1+random()*8,.6+random()*1.4)
 }
}
export const teak=painted(256,768,(c,w,h)=>{
 for(let x=0;x<w;x+=16){
  c.fillStyle=['#ac6334','#c48449','#bf733c','#d69858','#b17041'][x/16%5]
  c.fillRect(x,0,16,h)
  c.fillStyle='#45281f';c.fillRect(x,0,1.6,h)
  c.fillStyle='#ffdda482';c.fillRect(x+2,0,1,h)
  for(let y=(x*7)%192;y<h;y+=192){
   c.fillStyle='#4d271b';c.fillRect(x,y,16,1.4)
   for(const dx of [4,12])for(const dy of [-4,4])c.fillRect(x+dx,y+dy,1.6,1.6)
  }
  for(let j=1;j<7;j++){
   c.strokeStyle=j%2?'#68371d55':'#ffe7ab55';c.lineWidth=.6
   c.beginPath();c.moveTo(x+j*2,0)
   c.bezierCurveTo(x+j*2+4,150,x+j*2-4,455,x+j*2,h);c.stroke()
  }
 }
 grain(c,w,h,4400)
},{roughness:.41})
teak.bumpMap=teak.map;teak.bumpScale=.002

export const enamel=painted(1024,256,(c,w,h)=>{
 c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=64){
  for(let x=(y/64%2)*64-128;x<w;x+=128){
   c.fillStyle='#27190845';c.fillRect(x,y,128,3);c.fillRect(x,y,2,64)
   c.fillStyle='#fffbe9';c.fillRect(x+2,y+3,124,2)
   for(let j=4;j<128;j+=9){
    c.fillStyle='#34251488';c.fillRect(x+j,y+6,3,3)
    if(j<61)c.fillRect(x+5,y+j,3,3)
   }
  }
 }
 grain(c,w,h,7500)
},{roughness:.42,metalness:.23})
enamel.bumpMap=enamel.map;enamel.bumpScale=.006

export function lacquer(color){
 const coat=enamel.clone()
 coat.color.setHex(color)
 return coat
}
export const bronze=new T.MeshStandardMaterial({color:0xe1a650,roughness:.32,metalness:.51})
export const iron=new T.MeshStandardMaterial({color:0x181b1f,roughness:.54,metalness:.33})
export const rope=new T.MeshStandardMaterial({color:0x493225,roughness:.9})
export const cream=lacquer(0xf6dfb2)
export const mahogany=new T.MeshStandardMaterial({color:0x71361c,roughness:.35})
export const canvas=new T.MeshStandardMaterial({color:0xd1b285,roughness:.95,side:T.DoubleSide})
export const ruby=new T.MeshBasicMaterial({color:0xff3a21})
export const emerald=new T.MeshBasicMaterial({color:0x70ffc2})
export const glassRoof=painted(512,160,(c,w,h)=>{
 const glow=c.createLinearGradient(0,0,0,h)
 for(const [t,col] of [[0,'#764795'],[.35,'#e9bcf8'],[.58,'#704792'],[.92,'#382645'],[1,'#c38aef']])glow.addColorStop(t,col)
 c.fillStyle=glow;c.fillRect(0,0,w,h)
 c.strokeStyle='#432844';c.lineWidth=2
 for(let x=-w;x<2*w;x+=w/24){
  for(const dx of [-1,1]){
   c.beginPath();c.moveTo(x,0);c.lineTo(x+dx*w/6,h);c.stroke()
  }
 }
 for(const y of [28,114]){
  c.fillStyle='#c49a53';c.fillRect(0,y,w,4)
 }
},{roughness:.16,metalness:.22})
glassRoof.emissiveMap=glassRoof.map
glassRoof.emissive.setHex(0x886583)
export const striped=painted(512,128,(c,w,h)=>{
 for(let j=0;j<16;j++){
  c.fillStyle=j%2?'#dea95f':'#983321';c.fillRect(32*j,0,32,h)
  c.fillStyle='#f8db88';c.fillRect(32*j+3,0,2,h)
 }
 grain(c,w,h,3100)
})
export function windows(dark,glass){
 const pane=painted(1024,128,c=>{
  for(let j=0;j<12;j++){
   const x=1024/12
   c.save();c.translate(x*j,0)
   c.fillStyle=dark?'#522d21':'#e8c99b';c.fillRect(0,0,x+1,128)
   c.fillStyle='#7d4f27';c.fillRect(6,14,73,97)
   c.fillStyle='#251b16';c.fillRect(9,17,67,90)
   const pane=c.createLinearGradient(0,24,0,98)
   const dim=[2,7,9].includes(j)
   pane.addColorStop(0,dim?'#283444':glass?'#b680fc':'#ed862d')
   pane.addColorStop(.5,dim?'#4d5d65':glass?'#efdbff':'#fff1b2')
   pane.addColorStop(1,dim?'#242328':glass?'#ad78d6':'#ec9948')
   c.fillStyle=pane;c.fillRect(13,20,59,83)
   c.fillStyle='#54331c';c.fillRect(41,20,4,83);c.fillRect(13,44,59,4)
   c.fillStyle='#f7cb80';c.fillRect(7,110,72,4)
   c.fillStyle='#5c351b';c.fillRect(0,121,x,4)
   c.restore()
  }
 },{roughness:.36})
 pane.emissiveMap=canvasTex(1024,128,c=>{
  for(let j=0;j<12;j++){
   if([2,7,9].includes(j))continue
   const x=j*1024/12
   c.fillStyle=glass?'#d5a4ff':j%3?'#ffc159':'#ffdd93'
   for(const y of [20,48])for(const dx of [13,45])c.fillRect(x+dx,y,27,y===20?24:55)
  }
 })
 pane.emissiveMap.colorSpace=T.SRGBColorSpace
 pane.emissiveMap.wrapS=T.RepeatWrapping
 pane.emissive.setHex(0xffffff)
 return pane
}
export function plaque(name){
 const label=canvasTex(512,128,(c,w,h)=>{
  c.fillStyle='#20130f';c.fillRect(0,0,w,h)
  c.strokeStyle='#c38436';c.lineWidth=6;c.strokeRect(4,4,w-8,h-8)
  c.lineWidth=2;c.strokeRect(13,13,w-26,h-26)
  c.fillStyle='#ffe2a0';c.font='bold 84px serif';c.textAlign='center'
  c.fillText(name.toUpperCase(),w/2,94,447)
 })
 label.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:label})
}
