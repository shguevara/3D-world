import { defineConfig } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  build:{target:'es2022',chunkSizeWarningLimit:820},
  server:{watch:{ignored:['**/evidence/**','**/docs/**','**/.local/**']}},
  plugins:[{
    name:'local-race-inspection',
    configureServer(server) {
      // Local dev builds can save their own canvas frames and test reports.
      server.middlewares.use('/__capture', (req, res) => {
        const name = req.url?.slice(1) || ''
        const ok = req.method==='POST' && req.headers.origin==='http://'+req.headers.host
          && req.headers['x-race-inspection']==='local' && /^[a-z0-9-]{1,42}\.(jpg|json|webm)$/.test(name)
        if(!ok){res.writeHead(403).end();return}
        const parts=[]
        let size=0
        req.on('data', part=>{ size+=part.length; if(size<48000000) parts.push(part) })
        req.on('end',()=>{
          if(size>=48000000) return res.writeHead(413).end()
          try {
            mkdirSync('evidence',{recursive:true})
            writeFileSync(resolve('evidence',name),Buffer.concat(parts))
            res.writeHead(204).end()
          } catch {res.writeHead(500).end()}
        })
      })
    }
  }]
})
