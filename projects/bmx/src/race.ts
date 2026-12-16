import { ARC, BACK, EAST, FRONT, LAP, LIP, R, WEST, bend, clamp, half, level, rand, signed, smooth, wheelPair, wrap } from './track.ts'

export const STEP=1/60, LAPS=3
const FIRST=['Ari','Alex','Sam','Remy','Rae','Eli','Kit','Lou','Jae','Indy','Noa','Dani','Tao','Ash','Kris','Jules','Nico','Ren','Kai','Zee']
const LAST=['Moreno','Bennett','Ito','Dubois','Park','Molina','Reyes','Shaw','Santos','Clarke','Luna','Marin','Khan','Russo','Rossi','Tang','Kim','Acosta','Hill','Novak','Olsen','Cruz','Costa','Rojas','Lang','Mori','Silva','Yoon','López','De Vries','Schmidt']
export type Kind='pass'|'jump'|'land'|'fall'|'resume'|'finish'|'contact'|'start'
export type Incident={kind:Kind,id:number,time:number,s:number,d:number,value:number,other:number}
export type Pose={s:number,d:number,y:number,pitch:number,lean:number,v:number,steer:number,phase:number,roll:number}
export type Rider=Pose & {
  prev:Pose,id:number,name:string,top:number,power:number,brake:number,skill:number,delay:number,nerve:number,risk:number,pref:number,jump:number,land:number,recovery:number,
  target:number,dv:number,vy:number,air:number,maxAir:number,impact:number,slip:number,fall:number,downTime:number,side:number,
  finished:number,rank:number,lap:number,goal:number,pace:number,control:number,cool:number,checkpoint:number,
  nextThink:number,history:number,heading:number,passed:number,charge:number,limp:number
}
export function snapshot(r:Pose,p:Pose){
  p.s=r.s;p.d=r.d;p.y=r.y;p.pitch=r.pitch;p.lean=r.lean;p.steer=r.steer;p.phase=r.phase;p.roll=r.roll;p.v=r.v
}
function makeRider(i:number,seed:number):Rider{
  const rng=rand(seed+Math.imul(77237,i+1)),skill=.45+.54*rng()
  const pose={s:0,d:0,y:0,pitch:0,lean:0,v:0,steer:0,phase:rng()*6.28,roll:0}
  return {...pose,prev:{...pose},id:i,name:FIRST[(i*7+seed%20)%20]+' '+LAST[(i*13+seed%31)%31],
    top:10+2.3*rng()+1.75*skill,power:3.3+1.5*rng(),brake:4+3*rng(),skill,delay:.08+.29*rng(),nerve:rng(),risk:rng(),pref:rng()*5-2.5,
    jump:rng(),land:rng(),recovery:2.5+rng()*2,target:0,dv:0,vy:0,air:0,maxAir:0,impact:0,slip:0,fall:0,downTime:0,side:1,
    finished:0,rank:i+1,lap:0,goal:0,pace:1,control:0,cool:0,checkpoint:0,nextThink:0,history:0,heading:0,passed:0,charge:0,limp:0}
}
const BUCKETS=48, binSize=LAP/BUCKETS
export class Race {
  seed:number; count:number; heat=1; tick=0; time=0; results=0; riders:Rider[]=[]; order:Rider[]=[]
  events:Incident[]=[]; last:Incident|undefined
  random:()=>number; grid=new Int16Array(BUCKETS); links:Int16Array
  crossing:Float64Array; onEvent?:(e:Incident)=>void
  pending:{winner:Rider,loser:Rider,at:number}[]=[]
  stats={passes:0,contacts:0,falls:0,remounts:0,jumps:0,finishes:0,restarts:0,timeouts:0}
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
  think(r:Rider){
    const offset=wrap(r.s), ahead=wrap(r.s+9), b=bend(ahead), limit=half(ahead)-.58
    const twist=bend(r.s+19)-bend(r.s)
    const crossing=offset>FRONT+4&&offset<LIP+8
    const high=r.jump+r.risk*.62> .67 && r.v>8.4
    let preferred=clamp(r.pref+.83*Math.sin(r.s*.075+r.id*4.6)-b*(1.9-r.nerve)+twist*1.7,-limit,limit)
    if(crossing)preferred=high?2.25+r.pref*.4:-2.4+r.pref*.38
    if(r.finished>0)preferred=limit-.22
    let best=-1e8,target=r.d,speed=50
    // Score reachable corridors over the reaction horizon. Integrate motion continuously.
    const step=1.27+r.nerve*.38
    for(let k=-2;k<=2;k++){
      const d=clamp(k===0?r.target:r.d+k*step,-limit,limit)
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
    const travel=Math.max(0,r.v*Math.cos(r.air?0:r.pitch))*dt
    r.s+=travel*(corner?R/(R+r.d):1)
    const wall=half(r.s)-.42
    r.d=clamp(r.d+r.dv*dt,-wall,wall)
    r.roll+=r.v*dt/.261
    r.steer+=.14*(Math.atan2(r.dv,r.v+1)-r.steer)
    const support=wheelPair(r.s,r.d)
    const predicted=r.y+r.vy*dt-4.905*dt*dt
    if(!r.fall&&(r.air>0||r.v>4.8)&&predicted>support.y+(r.air?.0001:.00095)){
      if(!r.air){
        r.maxAir=0
        if(Math.abs(s-LIP)<1.8&&r.d>-.8)r.vy+=.18+.35*r.jump
      }
      r.air+=dt;r.y=predicted;r.vy-=9.81*dt;r.maxAir=Math.max(r.maxAir,r.y-support.y)
      r.pitch+=.16*(Math.atan2(r.vy,r.v)*.81-r.pitch)
      if(r.air>=.15&&r.air<.15+dt){this.stats.jumps++;this.emit('jump',r,r.v)}
    }else{
      if(r.air>0){
        const impact=Math.max(0,r.v*Math.sin(support.pitch)-r.vy)
        r.impact=clamp(impact*.21);r.v*=1-clamp(impact*.013*(1.25-r.land*.55),0,.28)
        if(r.air>.15)this.emit('land',r,impact)
        r.air=0
        const danger=clamp((impact-2.55)*.015,0,.09)*(1.13-r.land)*(.91-r.skill*.52)
        if(danger>0&&this.random()<danger)this.fallOff(r,clamp(impact/6),r.dv||r.pref)
      }
      r.vy=(support.y-r.prev.y)/dt+4.905*dt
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
