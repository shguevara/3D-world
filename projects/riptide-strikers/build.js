import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'

// A self-contained file edition for computers without Node or network access.
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  target: ['es2022'],
  minify: true
})
const read = (name) => readFile(name, 'utf8')
const css = await read('style.css')
const license = [
  await read('assets/OFL-Barlow.txt'),
  await read('assets/OFL-Barlow-Body.txt')
].join('\n')
let output = (await read('index.html'))
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace('<link rel="stylesheet" href="style.css" />', () => '<style>' + css + '</style>')
  .replace(
    '<script type="module" src="src/main.js"></script>',
    () => '<script>' + bundle.outputFiles[0].text + '</script>'
  )
if (!output.includes('<style>') || output.includes('src="src/main.js"'))
  throw Error('Missing embedded game code or stylesheet')
const types = { '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' }
// The trophy is referenced by the HTML returned from the menu module as well.
const urls = {}
for (const [name] of output.matchAll(/assets\/[a-z]+\.(png|svg|woff2)/g)) {
  if (!urls[name])
    urls[name] =
      'data:' + types[extname(name)] + ';base64,' + (await readFile(name)).toString('base64')
}
output = output.replace(/assets\/[a-z]+\.(png|svg|woff2)/g, (name) => urls[name])
await mkdir('dist', { recursive: true })
await writeFile('dist/Riptide-Strikers.html', output + '\n<!--\n' + license + '-->\n')
console.log('Built dist/Riptide-Strikers.html')
