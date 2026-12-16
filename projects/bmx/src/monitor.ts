import type * as T from 'three'
import type { Race } from './race.ts'
import { save } from './inspect.ts'
export type Reading={dt:number,cpu:number,sim:number,ticks:number,draw:number,tri:number,memory:number}
function mem(){return Math.round(((performance as any).memory?.usedJSHeapSize||0)/1048576)}
function summary(points:Reading[]){
  const avg=(k:keyof Reading)=>points.reduce((a,p)=>a+p[k],0)/points.length
  const sorted=points.map(a=>a.dt).sort((a,b)=>a-b)
  const q=(k:number)=>sorted[Math.floor(k*(sorted.length-1))]
  const f=(a:number)=>+a.toFixed(3)
  return {frames:points.length,elapsed:f(avg('dt')*points.length/1000),fps:f(1000/avg('dt')),p50:f(q(.5)),p95:f(q(.95)),p99:f(q(.99)),
    max:f(q(1)),submissionMs:f(avg('cpu')),simFrameMs:f(avg('sim')),simTickMs:avg('ticks')?f(avg('sim')/avg('ticks')):null,
    calls:Math.round(avg('draw')),triangles:Math.round(avg('tri')),heapMiB:points.at(-1)?.memory||null,simRate:f(avg('ticks')/60*1000/avg('dt'))}
}
export class Monitor{
  last=0;frames=0;dt=0;fps=0;reading:Reading={dt:0,cpu:0,sim:0,ticks:0,draw:0,tri:0,memory:0}
  data:Reading[]=[];start=0;hidden=0;done=false
  report(r:T.WebGLRenderer,race:Race,quality:number){
    const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {browser:navigator.userAgent,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
      population:race.count,seed:race.seed,quality,resolution:[r.domElement.width,r.domElement.height],hiddenFrames:this.hidden,heat:race.heat,counts:race.stats,
      ...summary(this.data),framesMs:this.data.map(a=>+a.dt.toFixed(2))}
  }
  track(r:T.WebGLRenderer,now:number,begin:number,sim:number,ticks:number,capture:boolean){
    const dt=this.last?now-this.last:0;this.last=now
    const a={dt,cpu:performance.now()-begin,sim,ticks,draw:r.info.render.calls,tri:r.info.render.triangles,memory:mem()}
    this.frames++;this.dt+=dt
    if(this.dt>500){this.fps=this.frames*1000/this.dt;this.frames=this.dt=0;this.reading=a}
    if(!this.start)this.start=now
    if(capture&&!this.done&&now-this.start>3000){
      if(document.hidden)this.hidden++
      this.data.push(a)
    }
    return (now-this.start-3000)/1000
  }
  finish(r:T.WebGLRenderer,race:Race,quality:number,name:string){
    this.done=true;const info=this.report(r,race,quality)
    console.log('Benchmark',JSON.stringify({...info,framesMs:undefined}))
    return save(name+'.json',JSON.stringify(info))
  }
}
