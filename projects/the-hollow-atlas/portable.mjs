import {readFileSync,writeFileSync} from 'node:fs'
function uri(path){
 const extension=path.split('.').pop()
 const mime={jpg:'image/jpeg',png:'image/png',woff:'font/woff',woff2:'font/woff2'}[extension]
 return 'data:'+mime+';base64,'+readFileSync('dist/'+path).toString('base64')
}
let page=readFileSync('dist/index.html','utf8')
const inline=ext=>readFileSync('dist/'+page.match(new RegExp('assets/index-[\\w-]+\\.'+ext))[0],'utf8')
const css=inline('css').replace(/url\((["']?)\/(.*?)\1\)/g,(_,quote,path)=>'url('+uri(path)+')')
const js=inline('js').replaceAll('</script','<\\/script')
const images=Object.fromEntries(['h0.png','h1.png','map0.jpg','map1.jpg'].map(key=>[key,uri(key)]))
const notices=['three/LICENSE','@fontsource/cinzel/LICENSE','@fontsource/eb-garamond/LICENSE'].map(path=>readFileSync('node_modules/'+path,'utf8')).join('\n')
page=page.replace(/<script type="module".*?<\/script>/,()=>'<script type="module">window.atlasImages='+JSON.stringify(images)+';\n'+js+'</script>').replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>').replace('</body>',()=>'<script type="text/plain">'+notices+'</script></body>')
writeFileSync('The Hollow Atlas.html',page)
