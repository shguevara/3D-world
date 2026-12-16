import {cantera} from './track.ts'
import { kitStyle } from './bikes.ts'

// The terrain belongs to a document. A change of course intentionally releases
// every old WebGL resource, and keeps Back / Forward and shareable URLs useful.
export const courses=[
  {id:'arroyo',title:'Arroyo Open',description:'Clay berms, a creek crossing and four rollers.'},
  {id:'cantera',title:'Cantera del Cóndor',description:'Take the high line for aerial tricks at La Cornisa.'},
] as const
export const currentCourse=()=>courses[cantera?1:0]

export function changeCourse(id:string,n:number,seed:number,quality:number,fromGate=false){
  const url=new URL(location.href)
  url.search=''
  if(id==='cantera')url.searchParams.set('map','cantera')
  url.searchParams.set('n',String(n))
  url.searchParams.set('seed',String(seed))
  url.searchParams.set('quality',String(quality))
  if(fromGate){url.searchParams.set('start','0');url.searchParams.set('view','Overview')}
  location.assign(url.href)
}

export function swatch(id:number){
  const {main,trim,pattern}=kitStyle(id)
  if(pattern===0)return 'linear-gradient('+main+' 31%,'+trim+' 31% 59%,'+main+' 59%)'
  if(pattern===1)return 'linear-gradient(132deg,'+main+' 27%,'+trim+' 27% 36%,'+main+' 36% 46%,'+trim+' 46% 55%,'+main+' 55%)'
  if(pattern===2)return 'linear-gradient(90deg,'+main+' 34%,'+trim+' 34% 63%,'+main+' 63%)'
  return 'linear-gradient(142deg,'+main+' 37%,'+trim+' 37% 62%,'+main+' 62%)'
}

export function courseIllustration(quarry:boolean){
  const art=quarry?`
    <path fill="#72888c" d="M0 7h18v6h14v9h20v6h37v-8h18V9h14V0h12v62H0z"/>
    <path fill="#384f57" d="M0 15h11v11h14v9h13v7h79V32h16v28H0z"/>
    <path fill="#263740" d="M0 36Q44 62 67 22l19 1 31 22 17-2v22H0"/>
    <path d="M17 46 28 56 41 45 52 55 63 29 74 55 84 25 96 56 109 40M65 26v30m20-32v32" stroke="#f0a91c" fill="none" stroke-width="2.6"/>
    <path d="M-1 35Q42 59 66 22l20 1 31 22 17-2" fill="none" stroke-width="5" stroke="#ffc446"/>
    <path fill="#e97b35" d="M-1 50q26-4 39 0t26 0 26 0 34-2l10-1v16H0z"/>`:`
    <path fill="#cbab6a" d="M0 23l21-7 33 8 26-8 54 13v38H0z"/>
    <path fill="#746f39" d="M0 39l13-32 8 19h-4l7 15 8-16 7 18 54-4 10-16 6 11 10-23 8 19h-3l8 12z"/>
    <path fill="#f8f3dc" d="M43 29h21v10H43zm25 0h21v10H68z"/>
    <path fill="#db4824" d="M40 29l13-13 14 13z"/><path fill="#264761" d="M65 29l13-13 14 13z"/>
    <path fill="#a7542e" d="M-1 38Q27 55 44 38T71 40Q79 32 85 39T98 39T111 39T134 33V67H0z"/>
    <path fill="none" stroke-width="3" stroke="#ecaa63" d="M-1 38Q27 55 44 38T71 40Q79 32 85 39T98 39T111 39T134 33"/>`
  return '<svg viewBox="0 0 132 60" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="132" height="60" fill="'+(quarry?'#ccdcde':'#f5dbb2')+'"/><circle cx="94" cy="14" r="9" fill="#fff6d5"/>'+art+'</svg>'
}
