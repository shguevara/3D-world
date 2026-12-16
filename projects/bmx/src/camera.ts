import * as T from 'three'
import { bend, clamp, ground, LIP, wrap, signed, point } from './track.ts'
import type { Race } from './race.ts'
import type { Subject } from './bikes.ts'
export const views=['Overview','Three-quarter','Tactical','Trackside','Inspect','Follow','Cinema'] as const
export type View=typeof views[number]
const up=new T.Vector3(0,1,0),pi=Math.PI
const ease=(a:number,b:number,k:number)=>a+(b-a)*k
const angular=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
export class Director{
  ortho=new T.OrthographicCamera()
  perspective=new T.PerspectiveCamera()
  active:T.Camera=this.ortho
  mode:View='Overview';focus=-1; width=1;height=1
  yaw=.145;tilt=.819;extent=100;fov=0
  wantY=this.yaw;wantT=this.tilt;wantE=this.extent;wantF=0
  pivot=new T.Vector3(72,-.25,45);goal=this.pivot.clone()
  hand=false; drag=false; last=[0,0];down=[0,0];offset=0
  timer=0;directorWide=true;shot=0;prior=-1;barriers:T.Box3[]=[]
  constructor(canvas:HTMLCanvasElement,getSubjects:()=>Subject[],getRace:()=>Race){
    canvas.oncontextmenu=e=>e.preventDefault()
    canvas.onpointerdown=e=>{
      this.down=this.last=[e.clientX,e.clientY];this.drag=false;canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(!canvas.hasPointerCapture(e.pointerId)||!e.buttons)return
      const dx=e.clientX-this.last[0],dy=e.clientY-this.last[1]
      if(!this.drag&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<4)return
      this.drag=true;this.last=[e.clientX,e.clientY]
      if(this.mode==='Cinema')this.preset('Overview',-1,true)
      if(e.buttons!==1||e.shiftKey){
        this.hand=true;this.mode='Overview';this.focus=-1
        const scale=this.extent/this.height
        this.goal.x+=scale*(-dx*Math.cos(this.yaw)-dy*Math.sin(this.yaw))
        this.goal.z+=scale*(dx*Math.sin(this.yaw)-dy*Math.cos(this.yaw))
        this.goal.x=clamp(this.goal.x,-5,149);this.goal.z=clamp(this.goal.z,-5,95)
      }else{
        if(this.focus>=0)this.offset-=dx*.006
        else this.wantY-=dx*.006
        this.wantT=clamp(this.wantT+dy*.006,-.03,pi*.499)
      }
    }
    canvas.onpointerup=e=>{
      if(this.drag||e.button!==0)return
      let best=Infinity,found=-1
      for(const r of getRace().riders){
        const s=getSubjects()[r.id],v=s.eye.clone().project(this.active)
        const dist=Math.hypot((v.x+1)*this.width/2-e.clientX,(1-v.y)*this.height/2-e.clientY)
        if(v.z>1||v.z< -1)continue
        if(dist<best&&dist<clamp(this.height/this.extent*.82,12,130)){found=r.id;best=dist}
      }
      if(found>=0)this.preset('Follow',found)
    }
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(this.mode==='Cinema')this.preset('Overview',-1,true)
      this.wantE=clamp(this.wantE*Math.exp(clamp(e.deltaY,-220,220)*.0015),1.2,240)
      if(this.focus<0)this.wantF=this.wantE<17?41:this.wantE<52?24:0
    },{passive:false})
  }
  resize(w:number,h:number){
    this.width=w;this.height=h
    if(this.mode==='Overview'&&!this.hand)this.wantE=this.overviewSize()
  }
  overviewSize(){return Math.max(101,174*this.height/this.width)}
  preset(view:View,id=-1,keep=false){
    this.mode=view;this.hand=keep;this.focus=-1;this.offset=0
    if(keep)return
    this.goal.set(72,-1,45);this.timer=0
    if(view==='Overview'||view==='Cinema'){
      this.wantY=.145;this.wantT=.803;this.wantE=this.overviewSize();this.wantF=0;this.directorWide=true;this.timer=6.3
    }
    if(view==='Three-quarter'){this.wantY=-.54;this.wantT=.56;this.wantF=11;this.wantE=Math.max(106,187*this.height/this.width)}
    if(view==='Tactical'){this.wantY=0;this.wantT=pi*.499;this.wantF=0;this.wantE=Math.max(111,160*this.height/this.width)}
    if(view==='Trackside'){this.goal.set(73.3,3.35,74);this.wantY=-.245;this.wantT=.038;this.wantF=44;this.wantE=7.26}
    if(view==='Follow'||view==='Inspect'){
      this.focus=Math.max(0,id)
      this.wantT=view==='Follow'?.29:.117;this.wantF=44;this.wantE=view==='Follow'?5.75:2.43
      this.offset=view==='Follow'?-2.21:-1.23
    }
  }
  cinema(dt:number,race:Race){
    this.timer-=dt
    if(this.directorWide)this.wantY-=dt*.053
    if(this.timer>0)return
    this.shot++
    if(this.shot%3===0){
      this.directorWide=true;this.focus=-1;this.goal.set(72,.4,45)
      this.wantT=.74;this.wantY=-.44;this.wantF=8;this.wantE=this.overviewSize();this.timer=6;return
    }
    let best=-1,choice=race.order[0].id
    for(const r of race.riders){
      if(r.id===this.prior||r.finished)continue
      const gap=signed(LIP-r.s)
      const pack=race.riders.filter(b=>Math.abs(signed(r.s-b.s))<4).length
      const recent=race.events.slice(-15).find(e=>e.id===r.id&&race.time-e.time<.9&&e.kind==='pass')
      const score=(r.fall&&r.fall<2?10:0)+(gap>8&&gap<32&&r.d>0?7:0)+(recent?3:0)+pack*.72+(r.rank<=2?2:0)
      if(score>best){best=score;choice=r.id}
    }
    this.focus=this.prior=choice;this.directorWide=false
    this.offset=this.shot%2?-1.25:-2.48;this.wantF=35;this.wantE=this.shot%2?6.3:11.6;this.wantT=this.shot%2?.19:.48;this.timer=6.7
  }
  update(dt:number,race:Race,subjects:Subject[],snap=false){
    if(this.mode==='Cinema')this.cinema(dt,race)
    const follow=subjects[this.focus]
    if(follow&&race.riders[this.focus]){
      this.goal.copy(follow.eye)
      if(this.mode!=='Inspect')this.goal.addScaledVector(follow.heading,Math.min(1.25,this.wantE*.14))
      this.wantY=Math.PI/2-follow.angle+this.offset
    }
    const k=snap?1:1-Math.exp(-dt*(this.mode==='Cinema'?3.5:8.5))
    this.yaw=angular(this.yaw,this.wantY,k);this.tilt=ease(this.tilt,this.wantT,k)
    this.extent=ease(this.extent,this.wantE,k);this.fov=ease(this.fov,this.wantF,k)
    // At high playback speeds the focus can advance farther than the normal damping radius.
    this.pivot.lerp(this.goal,follow&&this.pivot.distanceTo(this.goal)<Math.max(this.extent*.72,4.8)?1:k)
    const aspect=this.width/this.height,half=this.extent*.5,ortho=this.fov<.9
    const dist=ortho?240:half/Math.tan(this.fov*pi/360)
    const camera=ortho?this.ortho:this.perspective
    if(camera===this.ortho){
      this.ortho.left=-half*aspect;this.ortho.right=half*aspect;this.ortho.top=half;this.ortho.bottom=-half
    }else{
      this.perspective.aspect=aspect;this.perspective.fov=this.fov
    }
    camera.near=Math.max(.035,dist-185);camera.far=dist+350
    const r=dist*Math.cos(this.tilt),pos=camera.position
    pos.set(Math.sin(this.yaw)*r,dist*Math.sin(this.tilt),Math.cos(this.yaw)*r).add(this.pivot)
    if(dist<64){
      const cursor=new T.Vector3()
      for(let i=1;i<=12;i++){
        const t=i/12
        cursor.lerpVectors(this.pivot,pos,t)
        if(cursor.x<0||cursor.x>144||cursor.z<0||cursor.z>90)continue
        let floor=ground(cursor.x,cursor.z)+.35
        for(const a of this.barriers)if(cursor.x>a.min.x&&cursor.x<a.max.x&&cursor.z>a.min.z&&cursor.z<a.max.z)floor=Math.max(floor,a.max.y+.2)
        if(cursor.y<floor)pos.y+=(floor-cursor.y)/t
      }
    }
    camera.up.copy(up);camera.lookAt(this.pivot);camera.updateMatrixWorld();camera.updateProjectionMatrix()
    this.active=camera
    return camera
  }
}
