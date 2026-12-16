import * as T from 'three'
import { cantera, clamp, ground, lip, signed, smooth } from './track.ts'
import type { Race } from './race.ts'
import type { Subject } from './bikes.ts'
export const views=['Overview','Three-quarter','Tactical','Trackside','Inspect','Follow','Cinema'] as const
export type View=typeof views[number] | 'Cornisa'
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
  private lastShotRace:Race|undefined
  private lastHeat=0
  private lift=0
  private hold=0
  private wide=false
  private ray=new T.Raycaster()
  private cursor=new T.Vector3()
  private look=new T.Vector3()
  private direction=new T.Vector3()
  private blocked(a:T.Vector3,b:T.Vector3){
    const steps=Math.min(72,Math.ceil(a.distanceTo(b)/.38))
    for(let i=1;i<steps;i++){
      const p=this.cursor.lerpVectors(a,b,i/steps)
      if(p.y>18)break
      if(p.x<0||p.x>144||p.z<0||p.z>90)break
      if(p.y<ground(p.x,p.z)-.025||this.barriers.some(box=>box.containsPoint(p)))return true
    }
    return false
  }
  private pick(x:number,y:number,subjects:Subject[],count:number){
    this.ray.setFromCamera(new T.Vector2(2*x/this.width-1,1-2*y/this.height),this.active)
    let found=-1,best=Infinity
    const ray=this.ray.ray
    for(let i=0;i<count;i++){
      const s=subjects[i]
      const screen=s.eye.clone().project(this.active)
      if(screen.z>1||screen.z< -1)continue
      // Prefer the front silhouette on overlap. On the miniature, allow a
      // small hit radius outside tiny silhouettes, ordered by screen distance.
      const px=Math.hypot((screen.x+1)*this.width/2-x,(1-screen.y)*this.height/2-y)
      const dist=ray.origin.distanceTo(s.eye)
      const radius=Math.max(12,.96*this.height/this.extent)
      if(px>radius*1.55)continue
      const direct=ray.distanceSqToPoint(s.eye)<.47**2||ray.distanceSqToPoint(s.feet)<.60**2
      if(!direct&&px>Math.min(15,radius))continue
      const score=direct?dist:10000+px
      if(score>=best||this.blocked(s.eye,this.active.position))continue
      best=score;found=i
    }
    return found
  }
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
      if(this.mode==='Cinema'||this.mode==='Cornisa')this.preset('Overview',-1,true)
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
      const found=this.pick(e.clientX,e.clientY,getSubjects(),getRace().count)
      if(found>=0)this.preset('Follow',found)
    }
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(this.mode==='Cinema'||this.mode==='Cornisa')this.preset('Overview',-1,true)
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
    this.wide=false;this.hold=0
    if(keep){this.goal.copy(this.pivot);this.wantY=this.yaw;this.wantE=this.extent;this.wantT=this.tilt;this.wantF=this.fov;return}
    this.goal.set(72,cantera?1.65:-1,45);this.timer=0
    if(view==='Overview'||view==='Cinema'){
      this.wantY=.145;this.wantT=.803;this.wantE=this.overviewSize();this.wantF=0;this.directorWide=true;this.timer=6.3
    }
    if(view==='Three-quarter'){this.wantY=-.54;this.wantT=.56;this.wantF=11;this.wantE=Math.max(106,187*this.height/this.width)}
    if(view==='Tactical'){this.wantY=0;this.wantT=pi*.499;this.wantF=0;this.wantE=Math.max(111,160*this.height/this.width)}
    if(view==='Trackside'){
      if(cantera){this.goal.set(72,6.95,70);this.wantY=-.27;this.wantT=.14;this.wantF=40;this.wantE=14.4}
      else {this.goal.set(73.3,3.35,74);this.wantY=-.245;this.wantT=.038;this.wantF=44;this.wantE=7.26}
    }
    if(view==='Cornisa'){this.setJumpOverview();this.prior=-1}
    if(view==='Follow'||view==='Inspect'){
      this.focus=Math.max(0,id)
      this.wantT=view==='Follow'?.29:.117;this.wantF=44;this.wantE=(view==='Follow'?5.75:2.43)*Math.max(1,.87*this.height/this.width)
      this.offset=view==='Follow'?-2.21:-1.23
    }
  }
  private setJumpOverview(){
    this.focus=-1;this.goal.set(72,1.65,45);this.wantE=this.overviewSize();this.wantY=.145;this.wantF=0;this.wantT=.803
  }
  private cornisa(race:Race){
    const current=race.riders[this.focus]
    if(current){
      const x=signed(current.s-lip())
      // Keep the first touch and the run-out. A later rider may deserve
      // the next shot, but cannot steal this one in midair.
      if(!current.finished&&x>=-33&&x<28&&current.fall<1.7){
        this.jumpAngle(x)
        return
      }
      this.prior=current.id
      this.focus=-1
    }
    let best=-Infinity
    for(const r of race.riders){
      const x=signed(r.s-lip())
      if(r.finished||r.fall||x< -31||x>10||r.v<4)continue
      const high=r.d< -1
      if(!high&&(x> -15||x< -21&&r.route>0))continue
      const score=(r.trick?100:0)+(high?45:0)+(r.target<0?16:0)-Math.abs(x+9)+(r.air?9:0)
      if(score>best){best=score;this.focus=r.id}
    }
    if(this.focus<0)this.setJumpOverview()
    else this.jumpAngle(signed(race.riders[this.focus].s-lip()))
  }
  private jumpAngle(x:number){
    const close=smooth(-21,-1,x)*smooth(24,10,x)
    this.offset=-1.18-.72*smooth(-9,17,x)
    this.wantE=(12-7.3*close)*Math.max(1,.93*this.height/this.width)
    this.wantF=33+6*close
    this.wantT=.38-.245*close
  }
  cinema(dt:number,race:Race){
    this.timer-=dt
    if(this.directorWide)this.wantY-=dt*.053
    const selected=race.riders[this.focus]
    if(selected&&!selected.finished){
      const at=signed(selected.s-lip())
      const paired=race.riders.some(r=>r!==selected&&r.lap===selected.lap&&!r.fall&&Math.abs(r.s-selected.s)<3.5)
      if(at> -16&&at<14&&(paired||selected.air))this.hold=1
      if(this.hold&&at<33&&at> -26&&selected.fall<1.5){
        this.wide=paired
        this.wantE=paired?11:7.6
        this.offset=-1.29-.46*smooth(-9,21,at)
        this.wantT=.28
        return
      }
    }
    if(this.timer>0)return
    this.wide=false;this.hold=0
    this.shot++
    if(this.shot%3===0){
      this.directorWide=true;this.focus=-1;this.goal.set(72,.4,45)
      this.wantT=.74;this.wantY=-.44;this.wantF=8;this.wantE=this.overviewSize();this.timer=6;return
    }
    let best=-1,choice=race.order[0].id
    for(const r of race.riders){
      if(r.id===this.prior||r.finished)continue
      const gap=signed(lip()-r.s)
      const pack=race.riders.filter(b=>Math.abs(signed(r.s-b.s))<4).length
      const recent=race.events.slice(-15).find(e=>e.id===r.id&&race.time-e.time<.9&&e.kind==='pass')
      const score=(r.fall&&r.fall<2?10:0)+(gap>5&&gap<34&&(cantera?r.d<0:r.d>0)?10:0)+(recent?3:0)+pack*.72+(r.rank<=2?2:0)
      if(score>best){best=score;choice=r.id}
    }
    this.focus=this.prior=choice;this.directorWide=false
    this.offset=this.shot%2?-1.25:-2.48;this.wantF=35;this.wantE=this.shot%2?6.3:11.6;this.wantT=this.shot%2?.19:.48;this.timer=6.7
  }
  update(dt:number,race:Race,subjects:Subject[],snap=false,paused=false){
    const changed=this.lastShotRace!==race||this.lastHeat!==race.heat
    if(changed){
      this.lastShotRace=race;this.lastHeat=race.heat
      if(this.mode==='Cinema'||this.mode==='Cornisa')this.preset(this.mode)
    }
    if(this.mode==='Cinema'&&!paused)this.cinema(dt,race)
    if(this.mode==='Cornisa')this.cornisa(race)
    const follow=subjects[this.focus]
    if(follow&&race.riders[this.focus]){
      this.goal.copy(follow.eye)
      // Keep room for the rear wheel and extended foot on portrait screens.
      const aspect=this.width/this.height
      let lead=Math.min(1.25,this.wantE*.14)*Math.min(1,aspect**1.45)
      if(this.mode==='Cornisa'){
        const rider=race.riders[this.focus],x=signed(rider.s-lip())
        let weight=0,partner=-1
        if(rider.d< -1&&x> -11&&x<21){
          for(const other of race.riders){
            if(other===rider||other.d>=-1||other.fall||other.finished)continue
            const gap=Math.abs(other.s-rider.s)
            const match=smooth(3.8,2.2,gap)*smooth(3.5,1,Math.abs(other.y-rider.y))
            if(match>weight){weight=match;partner=other.id}
          }
        }
        if(partner>=0){
          weight*=smooth(-11,-2,x)*smooth(21,13,x)
          // Leave negative space ahead for a solo jump. With two on the
          // same line, share the frame so both tricks remain identifiable.
          this.goal.lerp(subjects[partner].eye,.48*weight)
          lead*=1-.86*weight
          this.wantE*=1+weight*(.08+.2*smooth(1.25,.55,aspect))
        }
      }
      if(this.mode!=='Inspect')this.goal.addScaledVector(follow.heading,lead)
      if(this.mode==='Cinema'&&this.wide){
        const rider=race.riders[this.focus]
        const rival=race.riders.find(r=>r!==rider&&r.lap===rider.lap&&!r.fall&&Math.abs(r.s-rider.s)<3.5)
        if(rival)this.goal.lerp(subjects[rival.id].eye,.36)
      }
      this.wantY=Math.PI/2-follow.angle+this.offset
    }
    const k=snap?1:1-Math.exp(-dt*(this.mode==='Cinema'?3.5:this.mode==='Cornisa'?(this.focus<0?1.65:5):8.5))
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
      const cursor=this.cursor
      // An adjacent torso can fill a tracking shot. Lift the lens enough
      // to clear the nearest obstruction and lower it gradually afterwards.
      let raise=0
      if(follow&&this.mode!=='Inspect'){
        const line=this.direction.subVectors(pos,follow.eye)
        for(let i=0;i<race.count;i++){
          if(i===this.focus)continue
          const other=subjects[i].eye
          const t=this.look.subVectors(other,follow.eye).dot(line)/Math.max(.01,line.lengthSq())
          if(t<.065||t>1.04)continue
          this.look.lerpVectors(follow.eye,pos,t)
          const lateral=Math.hypot(other.x-this.look.x,other.z-this.look.z)
          if(lateral<.47)raise=Math.max(raise,Math.min(dist*.65,(other.y+.52-this.look.y)/t)*smooth(.47,.22,lateral))
        }
      }
      this.lift=snap?raise:ease(this.lift,raise,1-Math.exp(-dt*(raise>this.lift?14:4)))
      pos.y+=this.lift
      for(let i=1;i<=18;i++){
        const t=i/18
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
