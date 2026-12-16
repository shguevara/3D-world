import { BACK, CORNISA, EAST, FRONT, LAP, LIP, R, SPLIT_END, WEST, WHEELBASE, bend, cantera, clamp, fitAxles, half, hash, level, rand, signed, smooth, wheelPair, wrap } from './track.ts'

export const STEP=1/60, LAPS=3
const FIRST=['Ari','Alex','Sam','Remy','Rae','Eli','Kit','Lou','Jae','Indy','Noa','Dani','Tao','Ash','Kris','Jules','Nico','Ren','Kai','Zee']
const LAST=['Moreno','Bennett','Ito','Dubois','Park','Molina','Reyes','Shaw','Santos','Clarke','Luna','Marin','Khan','Russo','Rossi','Tang','Kim','Acosta','Hill','Novak','Olsen','Cruz','Costa','Rojas','Lang','Mori','Silva','Yoon','López','De Vries','Schmidt']
export type Kind='pass'|'jump'|'land'|'fall'|'resume'|'finish'|'contact'|'start'|'trick'
export type Trick='tabletop'|'one-footer'
export type Incident={kind:Kind,id:number,time:number,s:number,d:number,value:number,other:number}
export type Pose={s:number,d:number,y:number,pitch:number,lean:number,v:number,steer:number,phase:number,roll:number,trickAmount:number}
export type Rider=Pose & {
  prev:Pose,id:number,name:string,top:number,power:number,brake:number,skill:number,delay:number,nerve:number,risk:number,pref:number,jump:number,land:number,recovery:number,
  target:number,dv:number,vy:number,air:number,maxAir:number,impact:number,slip:number,fall:number,downTime:number,side:number,
  finished:number,rank:number,lap:number,goal:number,pace:number,control:number,cool:number,checkpoint:number,
  nextThink:number,history:number,heading:number,passed:number,charge:number,limp:number
  route:number,trick:Trick|null,trickSide:number,lastTrick:Trick|null,flightTime:number,launchSpeed:number,landingPitch:number
}
export function snapshot(r:Pose,p:Pose){
  p.s=r.s;p.d=r.d;p.y=r.y;p.pitch=r.pitch;p.lean=r.lean;p.steer=r.steer;p.phase=r.phase;p.roll=r.roll;p.v=r.v
  p.trickAmount=r.trickAmount
}
function makeRider(i:number,seed:number):Rider{
  const rng=rand(seed+Math.imul(77237,i+1)),skill=.45+.54*rng()
  const pose={s:0,d:0,y:0,pitch:0,lean:0,v:0,steer:0,phase:rng()*6.28,roll:0,trickAmount:0}
  return {...pose,prev:{...pose},id:i,name:FIRST[(i*7+seed%20)%20]+' '+LAST[(i*13+seed%31)%31],
    top:10+2.3*rng()+1.75*skill,power:3.3+1.5*rng(),brake:4+3*rng(),skill,delay:.08+.29*rng(),nerve:rng(),risk:rng(),pref:rng()*5-2.5,
    jump:rng(),land:rng(),recovery:2.5+rng()*2,target:0,dv:0,vy:0,air:0,maxAir:0,impact:0,slip:0,fall:0,downTime:0,side:1,
    finished:0,rank:i+1,lap:0,goal:0,pace:1,control:0,cool:0,checkpoint:0,nextThink:0,history:0,heading:0,passed:0,charge:0,limp:0,
    route:0,trick:null,trickSide:1,lastTrick:null,flightTime:0,launchSpeed:0,landingPitch:0}
}
// The routes separate before their gradients diverge. Even a sliding bike
// must stay on its deck until the shoulders meet again.
const FORK=FRONT+5, MERGE=SPLIT_END+2
const PREP_STEPS=8, RECOVER_STEPS=18, TABLE_STEPS=40, FOOT_STEPS=54
function tireClearance(s:number,d:number,y:number,pitch:number){
  const dx=WHEELBASE*.5*Math.cos(pitch),dy=WHEELBASE*.5*Math.sin(pitch)
  return Math.min(y+dy-level(s+dx,d),y-dy-level(s-dx,d))
}
const BUCKETS=48, binSize=LAP/BUCKETS
export class Race {
  seed:number; count:number; heat=1; tick=0; time=0; results=0; riders:Rider[]=[]; order:Rider[]=[]
  events:Incident[]=[]; last:Incident|undefined
  random:()=>number; grid=new Int16Array(BUCKETS); links:Int16Array
  crossing:Float64Array; onEvent?:(e:Incident)=>void
  pending:{winner:Rider,loser:Rider,at:number}[]=[]
  stats={passes:0,contacts:0,falls:0,remounts:0,jumps:0,finishes:0,restarts:0,timeouts:0}
  tricks={tabletops:0,oneFooters:0}
  constructor(count=60,seed=431){
    this.count=count;this.seed=seed>>>0;this.random=rand(this.seed);this.links=new Int16Array(count)
    this.crossing=new Float64Array(count*count)
    this.stage()
  }
  stage(){
    this.tick=-150;this.time=-2.5;this.results=0;this.events.length=0;this.last=undefined;this.pending.length=0
    this.random=rand((this.seed+this.heat*7919)>>>0);this.crossing.fill(0)
    this.riders=Array.from({length:this.count},(_,i)=>makeRider(i,this.seed))
    const slots=this.riders.slice()
    for(let i=slots.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
    for(let i=0;i<slots.length;i++){
      const r=slots[i],row=Math.floor(i/10)
      r.rank=i+1;r.s=-1.35-row*2.7;r.d=(i%10-(Math.min(10,slots.length-row*10)-1)/2)*1.1
      r.target=r.d;Object.assign(r,wheelPair(r.s,r.d));snapshot(r,r.prev)
      r.nextThink=i%6;r.pace=.93+.105*this.random()
    }
    this.order=slots
  }
  emit(kind:Kind,r:Rider,value=0,other=-1){
    const e={kind,time:this.time,id:r.id,s:r.s,d:r.d,value,other}
    this.last=e;this.events.push(e);if(this.events.length>192)this.events.splice(0,32)
    this.onEvent?.(e)
  }
  private neighbors(r:Rider,range:number,fn:(n:Rider,gap:number)=>void){
    const center=Math.floor(wrap(r.s)/binSize)
    for(let k=-1;k<=range;k++){
      for(let j=this.grid[(center+k+BUCKETS)%BUCKETS];j>=0;j=this.links[j]){
        if(j!==r.id)fn(this.riders[j],signed(this.riders[j].s-r.s))
      }
    }
  }
  private chooseRoute(r:Rider){
    // Plan before the fork and consider the time lost behind a slower rival.
    let preference=.57*r.jump+.27*r.risk+.16*r.skill-.49
    this.neighbors(r,3,(n,g)=>{
      if(g<0||g>14)return
      const block=n.fall?.38:.08*clamp((r.v-n.v+2)/3)
      preference+=n.d<0?-block:block
    })
    return preference>0&&r.v>6.5&&r.cool<1?-1:1
  }
  private launch(r:Rider){
    // Ground speed is tangential. In flight v is longitudinal and vy vertical.
    // Preserve the launch spin while the wheels are free of the track.
    r.launchSpeed=r.v
    r.vy=r.v*Math.sin(r.pitch)
    r.v*=Math.cos(r.pitch)
    for(let i=1;i<=150;i++){
      const t=i*STEP,y=r.y+r.vy*t-4.905*t*t
      const surface=wheelPair(r.prev.s+r.v*t,r.d)
      r.flightTime=t;r.landingPitch=surface.pitch
      if(y<=surface.y&&i>1)break
    }
    const available=Math.round(r.flightTime/STEP)-PREP_STEPS-RECOVER_STEPS
    if(available<TABLE_STEPS||r.finished||r.cool>0)return
    const style=hash(this.seed+7321*r.id)
    const attempt=hash(this.seed+r.id*11+137*r.lap+this.heat*419)
    let side=style>.5?1:-1,room=true,defending=false
    if(r.d> -2.15)side=-1
    if(r.d< -4.9)side=1
    this.neighbors(r,3,(n,g)=>{
      if(n.d>=0||Math.abs(g)>14)return
      if(g<0&&g> -3)defending=true
      const delta=n.d-r.d
      const margin=side*delta>0?1.55:1.02
      if(Math.abs(delta)>margin)return
      const closing=g+(n.v-r.v)*Math.min(.7,r.flightTime)
      if(Math.abs(g)<2.45||Math.abs(closing)<2.2||g*closing<0||n.fall&&g>0)room=false
    })
    const confidence=.35*r.skill+.31*r.jump+.27*r.risk+.07*r.land
    if(!room||confidence<.36+attempt*.22+(defending&&r.rank===1?.165:0))return
    const prefersFoot=r.lastTrick?r.lastTrick==='tabletop':hash(this.seed+2411*r.id)>.34
    r.trick=available>=FOOT_STEPS&&prefersFoot?'one-footer':'tabletop'
    r.trickSide=side
    r.lastTrick=r.trick
    if(r.trick==='tabletop')this.tricks.tabletops++
    else this.tricks.oneFooters++
  }
  think(r:Rider){
    const offset=wrap(r.s), ahead=wrap(r.s+9), b=bend(ahead), limit=half(ahead)-.58
    const twist=bend(r.s+19)-bend(r.s)
    const crossing=!cantera&&offset>FRONT+4&&offset<LIP+8
    const quarry=cantera&&offset>FRONT-16&&offset<MERGE
    if(quarry&&!r.route)r.route=this.chooseRoute(r)
    const high=r.jump+r.risk*.62> .67 && r.v>8.4
    let preferred=clamp(r.pref+.83*Math.sin(r.s*.075+r.id*4.6)-b*(1.9-r.nerve)+twist*1.7,-limit,limit)
    if(crossing)preferred=high?2.25+r.pref*.4:-2.4+r.pref*.38
    if(quarry)preferred=r.route*3.28+r.pref*.58
    if(r.finished>0)preferred=limit-.22
    let best=-1e8,target=r.d,speed=50
    // Score reachable corridors over the reaction horizon. Integrate motion continuously.
    const step=1.27+r.nerve*.38
    for(let k=-2;k<=2;k++){
      let d=clamp(k===0?r.target:r.d+k*step,-limit,limit)
      if(quarry&&offset>FORK)d=r.route*Math.max(1.7,d*r.route)
      let score=-Math.abs(d-preferred)*.53-Math.abs(d-r.d)*.29-(k===0?0:.22)
      let v=50
      this.neighbors(r,3,(n,g)=>{
        if(g>16||g< -3||n.finished&&n.v<=.01)return
        const dr=Math.abs(n.d+n.dv*.28-d),space=(n.fall>0?1.62:1.04)+(1-r.nerve)*.28
        if(dr>space+.43)return
        const close=clamp((space+.43-dr)/.45)
        const future=g+(n.v-r.v)*(.58+r.delay)
        if(g<.15){
          if(g> -2.3 && (future> -1.65 || g> -1.6))score-=close*8
          else if(r.nerve>.72&&future>-.55&&g< -2.3)score+=.38
          return
        }
        const margin=2.3+(1-r.nerve)*1.45+r.delay*r.v*.28
        if(future<margin+4)score-=close*(margin+4-future)*.86
        if(g>1.8&&g<5.5&&n.v>=r.v&&dr<.75)score+=.56
        if(dr<space&&g<12)v=Math.min(v,n.v+Math.max(-1,(g-margin)*.98))
      })
      if(score>best){best=score;target=d;speed=v}
    }
    if(r.air===0&&!(crossing&&offset>LIP-5&&offset<LIP+8))r.target=target
    const curve=Math.max(b,bend(offset),bend(offset+17))
    const turn=8.5+2.35*r.skill+1.08*r.risk+.34*r.d
    let desired=r.top*r.pace*(1-.035*Math.sin(.16*r.s+r.id*.7))
    desired=Math.min(desired,turn+(1-curve)*4.5)
    if(crossing&&r.s<LAPS*LAP&&offset<LIP)desired=Math.min(desired,high?10.15+1.35*r.jump:9.55+.75*r.skill)
    if(quarry&&offset>FRONT-4){
      // Carry speed from the drop rather than braking to the flat-road target.
      if(r.route<0&&offset<CORNISA){
        // Work back from the intended release speed, accounting for the climb
        // still to come. The normal limits for pedalling, braking and traffic apply.
        const release=11.05+.68*r.jump+.31*r.skill
        desired=Math.sqrt(release*release+19.62*Math.max(0,7.66-r.y))
      }
      if(r.route>0)desired=Math.min(desired,9.6+1.56*r.skill+.42*r.risk)
    }
    if(offset>=BACK-6&&offset<BACK+17)desired*=.93
    r.goal=Math.max(0,Math.min(desired,speed))
    r.nextThink=this.tick+4+Math.floor(r.delay*12)
  }
  fallOff(r:Rider,severity:number,side:number){
    if(r.fall||r.finished||r.cool>0||r.air||r.v<3)return
    r.fall=.001;r.downTime=r.recovery+1.85*severity;r.side=side>0?1:-1;r.target=r.d
    r.limp=severity;r.slip=1;r.dv*=.4;r.cool=r.downTime+4;this.stats.falls++;this.emit('fall',r,severity)
  }
  update(r:Rider){
    snapshot(r,r.prev)
    if(this.time<r.delay)return
    const s=wrap(r.s), bank=bend(s), corner=(s>WEST&&s<FRONT)||(s>EAST&&s<BACK)
    const dt=STEP
    r.cool=Math.max(0,r.cool-dt);r.impact*=.89;r.slip*=.964
    if(cantera&&s>=MERGE)r.route=0
    if(r.fall){
      r.fall+=dt;r.v=Math.max(0,r.v-(8+r.limp*4)*dt)
      r.dv=r.side*r.v*.16
      if(r.fall>=r.downTime){
        let clear=true
        this.neighbors(r,1,(n,g)=>{if(g<1.3&&g> -4.5&&Math.abs(n.d-r.d)<1.04&&n.v>1)clear=false})
        if(clear||r.fall>r.downTime+2){
          r.fall=0;r.nextThink=this.tick;r.v=.6;r.cool=4;this.stats.remounts++;this.emit('resume',r)
        }
      }
    }else if(!r.air){
      if(r.s<15){
        r.goal=r.top*r.pace
        r.target=clamp(r.d,-half(r.s+4)+.52,half(r.s+4)-.52)
      }else if(this.tick>=r.nextThink)this.think(r)
      let goal=r.goal
      // Always check the immediate path, even when the chosen gap is clear.
      this.neighbors(r,1,(n,g)=>{
        if(g<=0||g>6.25||Math.abs(n.d-r.d)>(n.fall?1.1:.79)||n.finished&&n.v<.01)return
        const stop=1.85+.1*r.v
        goal=Math.min(goal,n.v+Math.max(-1,g-stop)*1.65)
      })
      if(r.finished)goal=Math.min(8,goal)
      const power=r.power*(1-.43*clamp(r.v/r.top))+4*clamp(1-r.v/3)
      const a=clamp((goal-r.v)*2.85,-r.brake,power)
      const gravity=-9.81*Math.sin(r.pitch)*clamp(r.v/4,.42,1)
      r.v=clamp(r.v+(a+gravity-.002*r.v*r.v)*dt,0,16)
      if(r.finished&&r.v<.22)r.v=0
      const desired=clamp((r.target-r.d)*2,-2.5,2.5)*clamp(r.v/3)
      r.dv+=clamp(desired-r.dv,-dt*5,dt*5)
      r.charge=clamp(a/3)
      const stress=bank*r.v*r.v/(R+r.d)/5.05+.13*Math.abs(r.dv)
      if(stress>.88&&r.v>9){
        r.slip=Math.max(r.slip,clamp((stress-.86)*1.65))
        if(this.random()<dt*(stress-.88)*(1-r.skill)*.21)this.fallOff(r,.55,1)
      }
      r.phase+=r.v*dt*(.63+.39*r.charge)*clamp((a+1.2)*.85)
    }
    const deck=cantera&&s>FRONT+14&&s<MERGE&&r.d<0
    if(deck&&s>CORNISA-4&&s<CORNISA+17)r.dv*=.85
    const travel=Math.max(0,r.v*Math.cos(r.air?0:r.pitch))*dt
    r.s+=travel*(corner?R/(R+r.d):1)
    const wall=half(r.s)-.42
    if(cantera&&s>FORK&&s<MERGE){
      r.route=r.d<0?-1:1
      const margin=1.58*smooth(FORK,FRONT+16,s)
      if(r.route*(r.d+r.dv*dt)<margin){
        r.d=r.route*margin;r.dv=0
      }
      r.target=r.route*Math.max(1.7,r.target*r.route)
    }
    r.d=clamp(r.d+r.dv*dt,-wall,wall)
    r.roll+=(r.launchSpeed||r.v)*dt/.261
    r.steer+=.14*(Math.atan2(r.dv,r.v+1)-r.steer)
    const support=deck?fitAxles(r.s,r.d,r.steer,r.pitch):wheelPair(r.s,r.d)
    let predicted=r.y+r.vy*dt-4.905*dt*dt
    const touching=r.flightTime>0&&r.vy<0&&tireClearance(r.s,r.d,predicted,r.pitch)<=0
    if(!touching&&!r.fall&&(r.air>0||r.v>4.8)&&predicted>support.y+(r.air?.0001:.00095)){
      if(!r.air){
        r.maxAir=0
        if(deck&&Math.abs(s-CORNISA)<1.1){
          this.launch(r)
          predicted=r.y+r.vy*dt-4.905*dt*dt
        }
        if(!cantera&&Math.abs(s-LIP)<1.8&&r.d>-.8)r.vy+=.18+.35*r.jump
      }
      r.air+=dt;r.y=predicted;r.vy-=9.81*dt;r.maxAir=Math.max(r.maxAir,r.y-support.y)
      if(r.flightTime){
        const left=r.flightTime-r.air
        const tangent=Math.atan2(r.vy,r.v)*.87
        const aim=tangent+(r.landingPitch-tangent)*smooth(.38,.08,left)
        r.pitch+=.24*(aim-r.pitch)
        if(r.trick){
          if(r.air===dt)this.emit('trick',r,r.trick==='tabletop'?1:2)
          const enter=smooth(PREP_STEPS*dt,.48,r.air)
          r.trickAmount=enter*smooth(RECOVER_STEPS*dt,.66,left)
        }
      }else r.pitch+=.16*(Math.atan2(r.vy,r.v)*.81-r.pitch)
      if(r.air>=.15&&r.air<.15+dt){this.stats.jumps++;this.emit('jump',r,r.v)}
    }else{
      if(r.air>0){
        let impact=Math.max(0,r.v*Math.sin(support.pitch)-r.vy)
        if(r.flightTime){
          const a=Math.cos(support.pitch),b=Math.sin(support.pitch),vy=r.vy-9.81*dt
          impact=Math.max(0,r.v*b-vy*a)+5*r.trickAmount
          r.v=clamp(r.v*a+vy*b,0,16)
          r.flightTime=0;r.launchSpeed=0;r.trickAmount=0;r.trick=null
        }
        r.impact=clamp(impact*.21);r.v*=1-clamp(impact*.013*(1.25-r.land*.55),0,.28)
        if(r.air>.15)this.emit('land',r,impact)
        r.air=0
        const danger=clamp((impact-2.55)*.015,0,.09)*(1.13-r.land)*(.91-r.skill*.52)
        if(danger>0&&this.random()<danger)this.fallOff(r,clamp(impact/6),r.dv||r.pref)
      }
      // Sample the constrained velocity, not the last distance moved by a
      // descending wheel. Otherwise the pitch change can trigger another hop.
      r.vy=cantera&&s>FRONT&&s<MERGE?r.v*Math.sin(support.pitch):(support.y-r.prev.y)/dt+4.905*dt
      r.y=support.y;r.pitch=support.pitch
    }
    const roll=-Math.atan2(bank*r.v*r.v/(R+r.d)-r.steer*5.5,9.81)
    r.lean+=(roll-r.lean)*.1
    if(!r.finished){
      if(r.s>=r.checkpoint*LAP/4){
        if(r.checkpoint%4===0){
          r.lap=r.checkpoint/4+1
          if(r.lap>LAPS){
            r.lap=LAPS;r.finished=this.time;this.stats.finishes++
            this.emit('finish',r,this.time)
          }
        }
        r.checkpoint++
      }
      r.history=r.v<.25&&!r.fall?r.history+dt:0
      if(r.history>2){r.target=clamp(r.d+(r.id%2?1.65:-1.65),-wall,wall);r.history=0;r.goal=2}
    }
  }
  step(){
    this.time=++this.tick*STEP
    if(this.tick<0)return
    if(this.tick===0)this.emit('start',this.order[0])
    this.grid.fill(-1)
    for(const r of this.riders){
      const cell=Math.min(BUCKETS-1,Math.floor(wrap(r.s)/binSize))
      this.links[r.id]=this.grid[cell];this.grid[cell]=r.id
    }
    for(const r of this.riders)this.update(r)
    for(const r of this.riders){
      if(r.finished&&r.s>LAPS*LAP+30)continue
      this.neighbors(r,1,(n,g)=>{
        if(n.id<=r.id||Math.abs(g)>2.2)return
        const dd=n.d-r.d, width=n.fall||r.fall?1.14:.74
        if(Math.abs(dd)<width&&Math.abs(g)<1.54&&Math.abs(r.y-n.y)<.88){
          const side=dd>0?1:-1, push=(width-Math.abs(dd))*.38
          const hit=Math.abs(r.v-n.v)*.37+Math.max(0,side*(r.dv-n.dv))
          if(!n.fall&&!n.air){n.dv+=side*push*7;n.target+=side*push}
          if(!r.fall&&!r.air){r.dv-=side*push*7;r.target-=side*push}
          const rear=g>0?r:n,lead=g>0?n:r
          rear.v=Math.min(rear.v,Math.max(0,lead.v-.32))
          if(hit>.32&&rear.cool===0&&!rear.fall){
            this.stats.contacts++;this.emit('contact',rear,hit,lead.id)
            rear.slip=clamp(hit*.45)
            if(hit>1.36&&this.random()<Math.min(.36,hit*.071*(1.2-rear.skill*.65)))this.fallOff(rear,clamp(hit*.29),rear===r?-side:side)
            if(!rear.fall)rear.cool=.72
          }
        }
        const old=n.prev.s-r.prev.s
        if(!r.finished&&!n.finished&&r.lap===n.lap&&!r.fall&&!n.fall&&Math.abs(old)<.5&&old*(n.s-r.s)<0&&r.s>6&&Math.abs(dd)<5.5){
          const i=r.id*this.count+n.id
          if(this.time-this.crossing[i]>2){
            const winner=r.s>n.s?r:n;this.crossing[i]=this.time
            this.pending.push({winner,loser:winner===r?n:r,at:this.tick+60})
          }
        }
      })
    }
    while(this.pending.length&&this.pending[0].at<=this.tick){
      const {winner,loser}=this.pending.shift()!
      if(winner.s>loser.s&&!winner.fall&&!loser.fall){
        winner.passed++;this.stats.passes++;this.emit('pass',winner,Math.abs(winner.v-loser.v),loser.id)
      }
    }
    if(this.tick%5===0){
      this.order.sort((a,b)=>a.finished?b.finished?a.finished-b.finished: -1:b.finished?1:b.s-a.s)
      this.order.forEach((r,i)=>r.rank=i+1)
      // The winner can be more than a lap ahead. Keep the course open for stragglers.
      // The absolute time limit is reserved for stalled or corrupt races.
      if(!this.results&&(this.order[this.count-1].finished||this.time>230)){
        this.results=this.time;if(!this.order[this.count-1].finished)this.stats.timeouts++
      }
      if(this.results&&this.time-this.results>5){this.stats.restarts++;this.heat++;this.stage()}
    }
  }
  run(seconds:number){for(let i=Math.round(seconds/STEP);i>0;--i)this.step()}
}
