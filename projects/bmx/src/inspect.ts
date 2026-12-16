// QA hooks are active only on the local Vite development server.
import {cantera} from './track.ts'
export async function save(name:string,body:Blob|string){
  if(!import.meta.env.DEV)return
  const res=await fetch('/__capture/'+name,{method:'POST',headers:{'X-Race-Inspection':'local'},body})
  if(!res.ok)throw new Error('Could not save '+name)
}
export function capture(canvas:HTMLCanvasElement,name:string){
  return new Promise<void>((resolve,reject)=>canvas.toBlob(b=>b?save(name+'.jpg',b).then(resolve,reject):reject(Error('Missing frame')),'image/jpeg',.965))
}
export function startRecording(canvas:HTMLCanvasElement,seconds:number){
  if(!window.MediaRecorder||!canvas.captureStream)return false
  const mimeType=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
  if(!mimeType)return false
  const source=canvas.captureStream(30)
  const rec=new MediaRecorder(source,{mimeType,videoBitsPerSecond:6200000}),pieces:Blob[]=[]
  rec.ondataavailable=e=>{if(e.data.size)pieces.push(e.data)}
  rec.onstop=()=>{
    source.getTracks().forEach(t=>t.stop())
    save(cantera?'cornisa.webm':'arroyo-riders.webm',new Blob(pieces,{type:mimeType})).then(()=>console.log('Saved recording'))
  }
  rec.start(1000)
  setTimeout(()=>rec.stop(),seconds*1000)
  return true
}
