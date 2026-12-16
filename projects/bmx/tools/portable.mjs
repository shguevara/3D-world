// Converts the production bundle into a file://-friendly, fully offline document.
import { readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
const load=file=>readFileSync(join('dist',file),'utf8')
const icon=readFileSync('dist/mark.svg').toString('base64')
const copyright=readFileSync('node_modules/three/LICENSE','utf8')
const page=load('index.html')
  .replace(/<link rel="stylesheet" crossorigin href="(.+?)">/,(_,file)=>'<style>'+load(file)+'</style>')
  .replace('href="./mark.svg"','href="data:image/svg+xml;base64,'+icon+'"')
  .replace(/<script type="module" crossorigin src="(.+?)"><\/script>/,(_,file)=>'<script type="module">\n/* '+copyright+' */\n'+load(file).replaceAll('</script','<\\/script')+'\n</script>')
if(page.includes('src="./')||page.includes('href="./')||!page.includes('WebGLRenderer'))throw Error('Unexpected bundle layout')
writeFileSync('dist/Arroyo-Open.html',page)
console.log('Wrote dist/Arroyo-Open.html ('+Math.round(Buffer.byteLength(page)/1024)+' KiB)')
