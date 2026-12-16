import { cantera } from './track.ts'
import { courses, currentCourse, changeCourse, courseIllustration, swatch } from './courses.ts'
import { views, type View, type Director } from './camera.ts'
import { LAPS, type Race } from './race.ts'
import type { Monitor } from './monitor.ts'
import './ui.css'
const icons:Record<string,string>={
  maps:'<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  pause:'<path d="M7 5v14M17 5v14" stroke-width="4"/>',
  play:'<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1.6 7M3 4v6h6"/>',
  leaderboard:'<rect x="3" y="10" width="6" height="10" rx="1"/><path d="M9 20h6V4H9v6m6 3h6v7h-6"/>',
  settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  camera:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M8 6l1-3h6l1 3"/><circle cx="12" cy="13" r="4"/>',
  cinema:'<rect x="2" y="6" width="14" height="13" rx="3"/><path d="m16 10 6-3v11l-6-3z"/>',
  arrow:'<path d="m6 9 6 6 6-6"/>',
  expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  hide:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  focus:'<circle cx="12" cy="12" r="7"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/>',
  shuffle:'<path d="M3 6h3c4 0 7 12 11 12h4l-3-3m0 6 3-3M3 18h3c4 0 7-12 11-12h4l-3-3m0 6 3-3"/>'
}
const svg=(id:string)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+icons[id]+'</svg>'
const btn=(id:string,title:string,icon=id)=>'<button type="button" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+svg(icon)+'</button>'
const $=(id:string)=>document.getElementById(id)!
const speedList=[.25,.5,1,2,4]
const short=(n:number)=>String(n).padStart(2,'0')
export type Controls={race:()=>Race,paused:()=>boolean,toggle:()=>void,reset:(n:number,seed:number)=>void,speed:()=>number,changeSpeed:(s:number)=>void,quality:()=>number,changeQuality:(q:number)=>void}

export function controls(view:Director,app:Controls,monitor:Monitor){
  const root=$('ui')
  const choices:View[]=cantera?[...views,'Cornisa']:[...views]
  const viewLabel=(v:View)=>v==='Cornisa'?'Jump cam':v
  if(cantera)root.classList.add('quarry')
  root.innerHTML=`
    <header>
      <button id="home" title="Return to overview (Home)" aria-label="Return to overview">
        <svg viewBox="0 0 38 34" fill="currentColor"><path d="M0 31 16 3h7l15 28h-9L19 12 9 31z M13 31l6-11 6 11z"/></svg>
        <span>${cantera?'CANTERA <em>DEL CÓNDOR</em>':'ARROYO <em>OPEN</em>'}</span>
      </button>
      <div class="tools">
        <span id="live"></span><i></i><span id="lap"></span><i></i>
        <button id="maps" type="button" title="Choose a course (M)" aria-label="Choose a course (M)">${svg('maps')}<span>Maps</span></button>
        ${btn('leaderboard','Race standings (L)')}${btn('settings','Race settings (S)')}${btn('expand','Full screen (F)')}
      </div>
    </header>
    <div id="telemetry" hidden></div>
    <section id="result" hidden></section>
    <section id="identity" hidden></section>
    <div id="dock">
      ${btn('pause','Pause (Space)')}${btn('reset','Restart at the gate (R)')}
      <button type="button" id="rate" aria-label="Simulation speed"><span>1×</span>${svg('arrow')}</button>
      <i></i>
      <button type="button" id="angle" aria-label="Camera view">${svg('camera')}<span>Overview</span>${svg('arrow')}</button>
      ${btn('cinema','Cinematic mode (C)')}
      <i></i>
      ${btn('hide','Hide controls (H)')}
      <div class="menu" id="cameras" hidden>${choices.map((v,i)=>'<button data-view="'+i+'">'+viewLabel(v)+'<small>'+String(i+1)+'</small></button>').join('')}</div>
      <div class="menu" id="speeds" hidden>${speedList.map(s=>'<button data-speed="'+s+'">'+s+'×</button>').join('')}</div>
    </div>
    ${btn('unhide','Show controls (H)','hide')}
    <aside id="courses" hidden>
      <div class="section-title"><h2>Choose a course</h2>${btn('closeMaps','Close courses','close')}</div>
      ${courses.map(c=>'<button class="course-card" data-course="'+c.id+'" aria-pressed="'+(currentCourse().id===c.id)+'">'+courseIllustration(c.id==='cantera')+'<span><strong>'+c.title+'</strong><small>'+c.description+'</small></span></button>').join('')}
      <p>Switch maps with the same riders and seed. Use race settings to start at the gate.</p>
    </aside>
    <aside id="standings" hidden>
      <div class="section-title"><h2>Standings</h2>${btn('closeBoard','Close standings','close')}</div>
      <div class="description" id="field"></div>
      <div id="riders" role="list"></div>
    </aside>
    <aside id="options" hidden>
      <div class="section-title"><h2>Race settings</h2>${btn('closeOptions','Close settings','close')}</div>
      <form id="configuration">
        <label for="map">Course<select id="map">${courses.map(c=>'<option value="'+c.id+'">'+c.title+'</option>').join('')}</select></label>
        <label for="count">Riders <output id="total"></output></label>
        <input id="count" type="range" min="1" max="100" value="60" step="1">
        <label for="seed">Race seed</label>
        <div class="seed-row"><input id="seed" type="number" min="0" max="4294967295" required>${btn('shuffle','Random seed')}</div>
        <button class="start" type="submit">Start new race</button>
      </form>
      <div class="prefs">
        <label for="graphics">Graphics<select id="graphics"><option value="0">Economy</option><option value="1">Balanced</option><option value="2">High</option></select></label>
        <label for="diagnostics">Diagnostics<input type="checkbox" id="diagnostics"></label>
      </div>
      <p>Drag to orbit · Right-drag to pan<br>Scroll to zoom · Click a rider to follow<br>Space to pause · H to hide controls</p>
    </aside>`
  const button=(id:string,fn:()=>void)=>$(id).addEventListener('click',fn)
  const input=(id:string)=>$(id) as HTMLInputElement
  const popups=['courses','standings','options','speeds','cameras']
  const close=()=>popups.forEach(p=>$(p).hidden=true)
  function open(name:string){
    const toggle=$(name).hidden;close();$(name).hidden=!toggle
    if(name==='options'&&toggle){
      input('map').value=currentCourse().id
      input('count').value=String(app.race().count);$('total').textContent=input('count').value
      input('seed').value=String(app.race().seed);input('graphics').value=String(app.quality())
    }
    refresh(true)
  }
  function setView(v:View,id=view.focus>=0?view.focus:app.race().order[0].id){
    view.preset(v,id);close();refresh(true)
  }
  function pause(){app.toggle();refresh(true)}
  function restart(){app.reset(app.race().count,app.race().seed);close();refresh(true)}
  function cinema(){setView(view.mode==='Cinema'?'Overview':'Cinema')}
  function hide(){close();root.classList.toggle('clean')}
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    else document.documentElement.requestFullscreen().catch(()=>{})
  }
  button('pause',pause);button('reset',restart);button('home',()=>setView('Overview'))
  button('cinema',cinema);button('expand',fullscreen)
  button('angle',()=>open('cameras'));button('rate',()=>open('speeds'))
  button('maps',()=>open('courses'));button('closeMaps',close)
  root.querySelectorAll<HTMLButtonElement>('[data-course]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.course!
    if(id===currentCourse().id){close();return}
    changeCourse(id,app.race().count,app.race().seed,app.quality())
  })
  button('settings',()=>open('options'));button('leaderboard',()=>open('standings'))
  button('hide',hide);button('unhide',hide);button('closeOptions',close);button('closeBoard',close)
  button('shuffle',()=>{input('seed').value=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000)})
  input('count').oninput=()=>$('total').textContent=input('count').value
  input('graphics').onchange=()=>app.changeQuality(Number(input('graphics').value))
  input('diagnostics').onchange=()=>{$('telemetry').hidden=!input('diagnostics').checked}
  $('configuration').onsubmit=e=>{
    e.preventDefault()
    const n=input('count').valueAsNumber,seed=input('seed').valueAsNumber
    if(input('map').value!==currentCourse().id){
      changeCourse(input('map').value,n,seed,app.quality(),true)
      return
    }
    app.reset(n,seed)
    view.preset('Overview');close();refresh(true)
  }
  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach(b=>b.onclick=()=>{app.changeSpeed(Number(b.dataset.speed));close();refresh(true)})
  root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>setView(choices[Number(b.dataset.view)]))
  $('track').addEventListener('pointerdown',close)
  $('riders').onclick=e=>{
    const b=(e.target as Element).closest('button')
    if(b)setView('Follow',Number(b.dataset.id))
  }
  $('identity').onclick=()=>setView('Overview')
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&popups.some(p=>!$(p).hidden)){close();return}
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    if(e.key===' '&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
    const actions:Record<string,()=>void>={' ':pause,r:restart,c:cinema,m:()=>open('courses'),l:()=>open('standings'),s:()=>open('options'),
      f:fullscreen,h:hide,home:()=>setView('Overview'),escape:()=>{if(popups.some(p=>!$(p).hidden))close();else if(root.classList.contains('clean'))hide();else setView('Overview')}}
    const action=actions[e.key.toLowerCase()]
    if(action){e.preventDefault();action()}
    if(/^[1-8]$/.test(e.key)&&Number(e.key)<=choices.length)setView(choices[Number(e.key)-1])
  })
  let last=0,prevPaused:boolean|undefined
  function refresh(force=false){
    const now=performance.now()
    if(!force&&now-last<145)return
    last=now
    const race=app.race(),leader=race.order[0],paused=app.paused(),sp=app.speed(),id=view.focus
    if(prevPaused!==paused){
      const label=paused?'Resume (Space)':'Pause (Space)'
      $('pause').innerHTML=svg(paused?'play':'pause');$('pause').title=label;$('pause').setAttribute('aria-label',label)
      prevPaused=paused
    }
    $('live').textContent=paused?'Paused':race.results?'Finish':race.time<0?'Ready':'Live'
    $('live').classList.toggle('paused',paused)
    $('lap').textContent='Lap '+Math.max(1,leader.lap)+' / '+LAPS
    root.classList.toggle('close',view.extent<80)
    $('cinema').classList.toggle('chosen',view.mode==='Cinema')
    $('angle').querySelector('span')!.textContent=viewLabel(view.mode)
    $('rate').querySelector('span')!.textContent=sp+'×'
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-view]'))b.classList.toggle('chosen',choices[+b.dataset.view!]===view.mode)
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-speed]'))b.classList.toggle('chosen',Number(b.dataset.speed)===sp)
    $('result').hidden=!(race.time<0||race.results||race.time<.65)
    if(!$('result').hidden)$('result').textContent=race.results?leader.name+' wins  ·  '+leader.finished.toFixed(2)+' s':race.time<0?String(Math.ceil(-race.time)):'GO'
    const r=race.riders[id]
    $('identity').hidden=!r
    if(r){
      const trick=r.trick==='one-footer'?'One-footer':r.trick==='tabletop'?'Tabletop':''
      const detail=r.finished?'Finished':r.fall?'Recovering':trick||Math.round(r.v*3.6)+' km/h'
      $('identity').innerHTML='<span class="chip" style="background:'+swatch(id)+'"></span><b>#'+short(id+1)+' '+r.name+'</b><small>P'+r.rank+' &nbsp; · &nbsp; '+detail+'</small>'+svg('close')
      $('identity').classList.toggle('stunt',Boolean(trick))
    }
    if(!$('standings').hidden){
      $('field').textContent='Heat '+short(race.heat)+'  ·  '+race.count+' riders  ·  Select to follow'
      const list=$('riders')
      if(list.children.length!==race.count)list.innerHTML=race.order.map(()=>'<button><small></small><span class="chip"></span><b></b><span></span></button>').join('')
      race.order.forEach((r,i)=>{
        const row=list.children[i] as HTMLButtonElement
        row.dataset.id=String(r.id)
        row.children[0].textContent=String(i+1)
        ;(row.children[1] as HTMLElement).style.background=swatch(r.id)
        row.children[2].textContent='#'+short(r.id+1)+' '+r.name
        row.children[3].textContent=r.finished?r.finished.toFixed(1)+' s':r.fall?'Down':i?'+'+Math.round(leader.s-r.s)+' m':'Leader'
        row.classList.toggle('chosen',r.id===id)
      })
    }
    if(!$('telemetry').hidden){
      const m=monitor.reading
      $('telemetry').textContent=[monitor.fps.toFixed(1)+' FPS   /   '+race.count+' riders',
        Math.round(m.tri/1000)+'k triangles   '+m.draw+' draws',
        'Sim '+m.sim.toFixed(2)+' ms   '+m.ticks+' ticks',
        'Heat '+race.heat+'   '+Math.max(0,race.time).toFixed(1)+' s',
        race.stats.contacts+' contacts   '+race.stats.falls+' falls',
        ...(cantera?[race.tricks.tabletops+' tabletops   '+race.tricks.oneFooters+' one-footers']:[])].join('\n')
    }
  }
  refresh(true)
  return refresh
}
