import * as T from 'three'
import {canvasTex,PI,D} from './atlas'

// The enamel dials are printed once. The card and hands turn independently.
function print(draw){
 const map=canvasTex(512,512,c=>{
  c.translate(256,256)
  c.textAlign='center';c.textBaseline='middle'
  draw(c)
 })
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
function circle(c,r,color,w=2){
 c.beginPath();c.arc(0,0,r,0,2*PI);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function face(c,light){
 const grad=c.createRadialGradient(-65,-90,0,0,0,258)
 const colors=light?['#fff5cf','#f3cd86','#9f632a','#311a0e']:['#27424b','#0b1d27','#071015','#030607']
 colors.forEach((color,i)=>grad.addColorStop([0,.79,.96,1][i],color))
 c.fillStyle=grad;c.fillRect(-256,-256,512,512)
 circle(c,238,light?'#703b1a':'#e0ad5b',4)
}
function tick(c,a,r,length,w,color){
 c.save();c.rotate(a);c.fillStyle=color;c.fillRect(-w/2,-r,w,length);c.restore()
}
function text(c,s,y,size,color){
 c.font='bold '+size+'px Georgia,serif';c.fillStyle=color;c.fillText(s,0,y)
}
const gilt='#ffdb8d',ink='#281c1a',vermilion='#b42e17'
export const rose=print(c=>{
 face(c,false)
 for(let i=0;i<120;i++)tick(c,i*PI/60,232,i%5?13:28,i%5?2:5,gilt)
 for(const r of [201,136,127,58])circle(c,r,'#ca9147',3)
 for(let j=0;j<16;j++){
  c.save();c.rotate(j*PI/8)
  for(const s of [-1,1]){
   c.beginPath();c.moveTo(0,0);c.lineTo(s*20,-33);c.lineTo(0,j%2?-80:-124);c.closePath()
   c.fillStyle=s===1?'#90532a':j===0?'#ff5641':gilt;c.fill()
  }
  if(j%2===0)text(c,['N','NE','E','SE','S','SW','W','NW'][j/2],-165,j%4?30:54,j===0?'#ff7850':'#fff3cc')
  c.restore()
 }
})
export const logAngle=speed=>(speed-4)*16*D
export const logFace=print(c=>{
 face(c,true)
 for(let j=-8;j<=24;j++){
  const a=logAngle(j/2),color=j<0?vermilion:ink
  tick(c,a,228,j%4?14:29,j%4?3:6,color)
  if(j%4===0){
   c.save();c.translate(Math.sin(a)*169,-Math.cos(a)*169)
   text(c,String(j/2).replace('-','−'),0,42,color);c.restore()
  }
 }
 text(c,'KNOTS',81,40,ink)
 text(c,'◆',125,20,vermilion)
 for(const y of [53,109]){c.fillStyle='#97582e';c.fillRect(-78,y,156,3)}
})
export const timeFace=print(c=>{
 face(c,true)
 for(let i=0;i<60;i++){
  tick(c,i*6*D,227,i%5?12:25,i%5?3:7,ink)
  if(i%5===0){
   c.save();c.translate(Math.sin(i*6*D)*167,-Math.cos(i*6*D)*167)
   text(c,String(i/5||12),0,48,ink);c.restore()
  }
 }
 text(c,'ATLAS',76,31,vermilion)
})
export function seal(name,color){
 return print(c=>{
  c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(-256,-256,512,512)
  for(const r of [235,211,205])circle(c,r,gilt,r===235?10:3)
  for(let k=0;k<48;k++)tick(c,k*PI/24,229,13,5,gilt)
  text(c,name[0],10,268,gilt)
  for(const y of [-128,136])text(c,'✦',y,47,gilt)
 })
}
export function joinery(){
 const map=canvasTex(768,256,(c,w,h)=>{
  let seed=717
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  c.fillStyle='#d89b6e';c.fillRect(0,0,w,h)
  for(let i=0;i<670;i++){
   const y=rnd()*h,x=rnd()*w*.8-180,L=60+rnd()*540
   c.lineWidth=.2+2*rnd();c.strokeStyle=i%3?'#44110438':'#fff5c725'
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+L*.4,y+11*Math.sin(y*.05),x+L*.7,y-6,x+L,y);c.stroke()
  }
 })
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.001,roughness:.35})
}

// A studio reflection for the polished brass, like a miniature in a display case.
function brassFinish(){
 const matcap=canvasTex(256,256,c=>{
  const g=c.createLinearGradient(80,0,156,256)
  for(const [t,color] of [[0,'#623412'],[.12,'#e7a142'],[.18,'#fff4b0'],[.33,'#d29039'],[.49,'#ffeab2'],[.52,'#7d4017'],[.64,'#482009'],[.8,'#e69741'],[.96,'#fff5b7'],[1,'#a66126']])g.addColorStop(t,color)
  c.fillStyle=g;c.fillRect(0,0,256,256)
  for(const x of [57,169,218]){
   const light=c.createRadialGradient(x,103,0,x,103,43)
   light.addColorStop(0,'#fffbd3');light.addColorStop(1,'#ffde9200')
   c.fillStyle=light;c.fillRect(x-43,60,86,86)
  }
 })
 matcap.colorSpace=T.SRGBColorSpace
 return new T.MeshMatcapMaterial({matcap})
}
export const polished=brassFinish()
