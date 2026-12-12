// A small Web Audio foley rig. Events run on the audio clock, independently
// of the renderer, so a slow frame never stretches a tooth click or a wave.
const rand=(a,b)=>a+Math.random()*(b-a)
const clamp=v=>Math.max(0,Math.min(1,v))
const tau=2*Math.PI

export function createSound(ctx){
 const master=ctx.createGain(), limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-13
 limiter.knee.value=10
 limiter.ratio.value=5
 master.gain.value=.76
 master.connect(limiter).connect(ctx.destination)
 const gain=(to,volume=0)=>{
  const g=ctx.createGain()
  g.gain.value=volume
  g.connect(to)
  return g
 }
 const glide=(param,v,t=.1)=>param.setTargetAtTime(v,ctx.currentTime,t)
 const stereo=(to,pan)=>{
  const p=ctx.createStereoPanner()
  p.pan.value=pan;p.connect(to)
  return p
 }
 function buffer(seconds,fn,channels=1){
  const b=ctx.createBuffer(channels,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate)
  for(let c=0;c<channels;c++){
   const data=b.getChannelData(c)
   for(let i=0;i<data.length;i++)data[i]=fn(i/ctx.sampleRate,i)
  }
  return b
 }
 const echo=ctx.createConvolver()
 echo.buffer=buffer(2.7,t=>rand(-1,1)*Math.exp(-2.65*t)*(t>.04?1:0),2)
 echo.connect(master)
 const send=gain(echo)
 const cabin=gain(master,1)
 cabin.connect(send)
 const muffler=ctx.createBiquadFilter()
 muffler.frequency.value=15000
 muffler.connect(cabin)
 const room=gain(master),deck=gain(muffler),sea=gain(muffler)
 const harbourPan=stereo(cabin,0),harbour=gain(harbourPan)
 const paper=gain(master),sky=gain(cabin)
 const noise=buffer(7.7,()=>rand(-1,1))
 function play(b,to,pan,level,rate=1,delay=0){
  const s=ctx.createBufferSource()
  s.buffer=b;s.playbackRate.value=rate
  s.connect(gain(stereo(to,pan),level))
  s.start(ctx.currentTime+delay)
 }
 function bed(bus,hz,q,pan){
  const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  const amp=gain(stereo(bus,pan))
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  s.buffer=noise;s.loop=true
  s.connect(filter).connect(amp)
  s.start(0,rand(0,7))
  return amp.gain
 }
 // Damped wood and brass partials. Short filtered impacts excite several
 // natural modes at once, including the high double tick of a pawl.
 function strike(freq,tail,metal=0){
  let thud=0
  return buffer(tail,t=>{
   thud=.65*thud+rand(-1,1)*.35
   const p=tau*freq*t
   return Math.min(1,t*1500)*(
    thud*.76*Math.exp(-110*t)+
    (.39*Math.sin(p)+.2*Math.sin(p*(metal?2.69:1.62))+
    .09*Math.sin(p*(metal?4.12:2.45)))*Math.exp(-6*t/tail))
  })
 }
 // Sliding timber alternates between sticking and slipping. Each slip
 // excites the plank at its own pitch with a changing interval and load.
 function timber(base,duration){
  let phase=0,slip=0,next=0,rate=0
  return buffer(duration,t=>{
   const x=t/duration
   if(t>=next){
    rate=base*rand(.93,1.08)*(1+.34*Math.sin(4*x))
    next=t+rand(.008,.046)*(.45+1.4*x)
    slip=rand(.4,1)
   }
   phase+=tau*rate/ctx.sampleRate
   slip*=Math.exp(-78/ctx.sampleRate)
   return Math.sin(Math.PI*x)*slip*(.46*Math.sin(phase)+.17*Math.sin(phase*1.54)+.11*rand(-1,1))
  })
 }
 const planks=Array.from({length:9},()=>timber(rand(77,187),rand(.47,1.49)))
 const ropes=Array.from({length:5},()=>timber(rand(214,304),rand(.23,.53)))
 const pick=array=>array[Math.floor(Math.random()*array.length)]
 const latch=strike(376,.071),wood=strike(119,.24),brass=strike(964,1.55,1)
 const tick=strike(658,.089,1),piston=strike(61,.32)
 const fibres=buffer(1.3,t=>rand(-1,1)*Math.pow(Math.abs(Math.sin(47*t+Math.sin(t*112)*.6)),18)*Math.sin(Math.PI*t/1.3))
 const wind=bed(room,310,.68,-.24),hiss=bed(sea,1960,.78,.18)
 const water=[bed(sea,285,.77,-.74),bed(sea,421,.81,.74)]
 const steam=bed(deck,1104,.86,.36),rush=bed(harbour,864,.74,0)
 const rustle=bed(paper,2170,.54,0)
 function tone(bus,freq,pan){
  const s=ctx.createOscillator(),amp=gain(stereo(bus,pan))
  s.frequency.value=freq
  s.connect(amp);s.start()
  return {hz:s.frequency,vol:amp.gain}
 }
 const machinery=[tone(deck,46,0),tone(deck,92,-.27),tone(deck,138,.27)]
 const glints=[293.66,440.43,588.22,883.1].map((hz,i)=>tone(sky,hz,i%2?.52:-.52))
 let rpm=0,mill=0,aloft=0,helm=0,turn=0,oldTurn=0,angle=0
 let last=ctx.currentTime,events={},tickSide=1,folding=false
 function due(key,interval){
  if(events[key]>ctx.currentTime)return false
  events[key]=ctx.currentTime+interval
  return true
 }
 function pulse(){
  if(ctx.state!=='running')return
  const t=ctx.currentTime,dt=Math.min(.15,t-last)
  last=t
  if(aloft>.05 && due('hall',1)){
   tickSide*=-1
   play(tick,room,-.4,.075,1+tickSide*.085)
  }
  if(aloft>.05 && due('stairs',rand(5,13)))play(pick(planks),room,rand(-1,1),.16,.68)
  if(helm>.01){
   if(due('timber',rand(1.6,4.4)))play(pick(planks),deck,rand(-.8,.8),rand(.17,.33),rand(.8,1.17))
   if(due('stay',rand(4,9)))play(pick(ropes),deck,rand(-1,1),.105,rand(.85,1.2))
   if(due('bolt',rand(6,16)))play(brass,deck,.66,.026,rand(.63,1.05))
   if(due('motor',.88/(1+rpm*2.63))){
    play(piston,deck,.1,.12+.17*rpm,.82+rpm*.41)
    play(wood,deck,-.27,.035+.045*rpm,.55,.118)
   }
   if(Math.abs(turn-oldTurn)>.3){
    play(pick(ropes),deck,.38*turn,.29,rand(.71,1.08))
    oldTurn=turn
   }
   if(Math.abs(turn)>.1){
    angle+=dt*(2+Math.abs(turn)*6)
    if(angle>1){
     angle%=1
     play(latch,deck,.25*turn,.155,rand(.8,1.24))
     play(wood,deck,.12*turn,.076,rand(.84,1.04),.036)
    }
    if(due('strain',rand(.31,.63)))play(pick(planks),deck,.32*turn,.35,rand(1.02,1.36))
   }else if(angle>0){
    play(wood,deck,0,.24,.88)
    play(pick(ropes),deck,0,.16,.67,.043)
    angle=0
   }
  }
  if(mill>.01 && due('mill',.65+.13*Math.sin(t*.27))){
   play(wood,harbour,0,.36,rand(.55,.81))
   play(pick(planks),harbour,0,.22,.78,.07)
   if(due('chain',rand(3,6)))play(brass,harbour,.1,.084,rand(.58,.86))
  }
  if(folding&&due('paper',rand(.32,.6)))play(fibres,paper,rand(-.7,.7),.18,rand(.62,1.1))
 }
 setInterval(pulse,36)
 function update({near,bridge,speed,steer,inside,fold,port,pan,sun}){
  const t=ctx.currentTime
  rpm=clamp(Math.abs(speed)/12)
  helm=near*(.38+.62*bridge)
  turn=steer;mill=port*near;aloft=(1-near)*(1-inside)
  folding=fold>.05
  const quiet=1-.92*fold
  glide(room.gain,aloft);glide(wind,.12+.043*Math.sin(t*.43))
  glide(deck.gain,helm*quiet)
  glide(sea.gain,near*quiet)
  glide(muffler.frequency,15000-14600*fold,.19)
  glide(send.gain,.06+inside*.54,.44)
  glide(sky.gain,inside*(.3+.7*sun)*quiet,.28)
  glide(harbour.gain,mill*quiet);glide(harbourPan.pan,pan)
  glide(paper.gain,fold*(1-.79*Math.pow(fold,13)))
  glide(rustle,.22)
  glide(rush,.16+.07*Math.cos(t*4.1))
  for(let i=0;i<2;i++)glide(water[i],(.25+.22*rpm)*(.67+.23*Math.sin(.8*t+2*i)+.1*Math.sin(2.2*t+i)))
  glide(hiss,(.023+.083*rpm)*(1+.45*Math.sin(t*1.42)))
  glide(steam,.019+rpm*.04)
  machinery.forEach(({hz,vol},i)=>{
   glide(hz,(41+19*rpm)*(i+1)+.17*Math.sin(2.5*t),.29)
   glide(vol,(.018+.028*rpm)*(1+.21*Math.sin(t*(6+rpm*11)))/(i+1))
  })
  glints.forEach(({vol},i)=>glide(vol,.014*(1+.56*Math.sin(.39*t+i*2))/(1+.44*i)))
 }
 // Steam rises before the lips lock onto the resonant modes of the bells.
 // Shared pressure fluctuations, different attacks and a falling release.
 const whistles=new Map()
 function whistle(note,pan,level,short=false){
  const key=note+(short?'s':'l')
  if(!whistles.has(key)){
   const hold=short?.49:1.45
   const bells=[[1,.23,.074],[2.006,.74,.032],[2.997,.37,.065],[4.013,.19,.095]]
   const phases=bells.map(()=>0)
   let flutter=0,low=0,high=0
   const sample=buffer(hold+.72,t=>{
    const white=rand(-1,1)
    low+=.063*(white-low);high+=.42*(white-high)
    flutter+=.004*(white-flutter)
    const release=Math.max(0,t-hold)
    const pressure=(1-Math.exp(-22*t))*Math.exp(-5*release)
    const pitch=1-.17*Math.exp(-23*t)-.085*(1-Math.exp(-9*release))+.003*Math.sin(29*t)+.041*flutter
    let result=0
    for(let k=0;k<bells.length;k++){
     const [ratio,amp,start]=bells[k]
     phases[k]+=tau*note*ratio*(pitch+.0017*Math.sin(t*(18+k*3)))/ctx.sampleRate
     const phase=phases[k],rise=1-Math.exp(-Math.max(0,t-start)*26)
     result+=amp*rise*(Math.sin(phase)+.29*pressure*Math.sin(2*phase)+.19*Math.sin(3*phase)+.07*Math.sin(5*phase))
    }
    const jet=(high-low)*(.29+.82*Math.exp(-17*t)+.33*Math.exp(-90*(t-hold)**2))
    return pressure*(jet+.71*Math.tanh(result*(1.5+flutter))*(1+flutter))
   })
   whistles.set(key,sample)
  }
  const clip=whistles.get(key)
  play(clip,cabin,pan,.36*level)
  play(clip,cabin,-pan*.55,.057*level,.998,.29)
  play(clip,cabin,pan*.4,.024*level,.994,.61)
 }
 function collision(pan,level){
  play(piston,cabin,pan,level*.87,.76)
  play(wood,cabin,pan,level*.54,.88,.025)
  play(pick(planks),cabin,pan,level*.76,.73,.068)
  play(fibres,cabin,pan,level*.14,.78,.09)
 }
 function breathing(pan,level){
  const wash=ctx.createBiquadFilter()
  wash.type='lowpass';wash.frequency.value=940
  wash.connect(cabin)
  const b=ctx.createBufferSource(),g=gain(stereo(wash,pan))
  b.buffer=noise;b.playbackRate.value=.62
  const t=ctx.currentTime
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(.76*level,t+.19)
  g.gain.setTargetAtTime(0,t+.26,.42)
  b.start(t);b.stop(t+2.6)
 }
 let left=true
 function footstep(metal){
  left=!left
  play(wood,cabin,left?-.29:.29,.24,rand(.9,1.15))
  if(metal)play(brass,cabin,0,.046,rand(.6,.85))
  else play(pick(planks),cabin,0,.041,1.83)
 }
 return {update,whistle,breathing,collision,footstep}
}
