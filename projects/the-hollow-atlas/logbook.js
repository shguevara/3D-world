import {maps,xy} from './atlas'

const key='hollow-atlas.journal.v2'
const el=id=>document.getElementById(id)
export function journal(){
 let data={visits:[],points:[],distance:0,crossings:0},dirty=false,split=true
 let previous=null,lastSave=0,side=0
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(saved?.visits)&&Array.isArray(saved?.points))data=saved
 }catch{ /* The portable build can run without storage permission. */ }
 function save(){
  if(!dirty)return
  try{localStorage.setItem(key,JSON.stringify(data));dirty=false}
  catch{el('privacy').textContent='This log is available for this session only.'}
 }
 window.addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 function visit(name,sea,ship,kind){
  if(data.visits.some(v=>v.name===name&&v.sea===sea&&v.kind===kind))return
  data.visits.push({name,sea,ship,kind,date:new Date().toISOString().slice(0,10)})
  dirty=true;save()
 }
 function record(p,sea,id,t,foot=false){
  const distance=previous?previous.distanceTo(p):0
  if(!split&&distance<.55)return
  if(distance>=6)split=true
  if(!split)data.distance+=distance
  const [a,b]=xy(p.clone().normalize())
  data.points.push([sea,+a.toFixed(3),+b.toFixed(3),split?1:0,id,foot?1:0])
  if(data.points.length>24000)data.points.splice(0,1000)
  split=false;previous=p.clone();dirty=true
  if(t-lastSave>5){save();lastSave=t}
 }
 function draw(i){
  side=i
  for(const j of [0,1])el('sheet'+j).setAttribute('aria-pressed',String(j===i))
  const canvas=el('passages'),c=canvas.getContext('2d')
  c.drawImage(maps[i].image,0,0,1440,720)
  c.fillStyle='rgba(19,12,6,.23)';c.fillRect(0,0,1440,720)
  let last=null
  c.lineCap='round'
  for(const [sea,a,b,cut,id,foot] of data.points){
   if(sea!==i){last=null;continue}
   const x=(a+180)*4,y=(90-b)*4
   if(last&&!cut&&last.id===id&&Math.abs(x-last.x)<720){
    c.strokeStyle=foot?'#ff9159':'#fff0a9';c.lineWidth=foot?4:3.2
    c.beginPath();c.moveTo(last.x,last.y);c.lineTo(x,y);c.stroke()
   }
   last={x,y,id}
  }
  const list=el('entries')
  list.replaceChildren()
  for(const item of data.visits.filter(v=>v.sea===i).reverse()){
   const stamp=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('small')
   title.textContent=item.name
   detail.textContent=item.kind+' · S.S. '+item.ship+' · '+item.date
   stamp.append(title,detail);list.append(stamp)
  }
  if(!list.children.length)list.textContent='No landfalls recorded on this chart.'
  el('mileage').textContent=Math.round(data.distance*180/Math.PI*.6).toLocaleString('en')+' chart miles · '+data.crossings+' '+(data.crossings===1?'passage':'passages')
 }
 el('sheet0').onclick=()=>draw(0)
 el('sheet1').onclick=()=>draw(1)
 return {
  visit,record,save,
  cut(){split=true},
  cross(){split=true;data.crossings++;dirty=true;save()},
  open(i=side){save();draw(i);el('journal').showModal()}
 }
}
