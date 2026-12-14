import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.md': 'text/plain'
}
export function serve(port = 3000, host = '0.0.0.0') {
  return createServer(async (req, res) => {
    let path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
    try {
      if (!/^(index\.html|style\.css|(?:src|assets)\/[a-zA-Z0-9-_.]+)$/.test(path)) throw Error()
      const file = await readFile(new URL(path, import.meta.url))
      res.writeHead(200, {
        'Content-Type': types[extname(path)] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      })
      res.end(file)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  }).listen(port, host)
}
if (import.meta.main) {
  const port = Number(process.env.PORT || 3000)
  serve(port).on('listening', () => console.log('Riptide Strikers · http://localhost:' + port))
}
