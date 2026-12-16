// Static server for the verified single-file race. Only the HTML is public.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { gzipSync } from 'node:zlib'

const load = name => readFileSync(new URL(name,import.meta.url))
const revision = load('REVISION').toString().trim()
const port = Number(process.env.PORT)
if (!/^[0-9a-f]{40}$/.test(revision) || !Number.isInteger(port) || port<1 || port>65535) throw Error('Invalid release')
const page = load('index.html')
const gzip = gzipSync(page,{level:7})
const route = '/demo/bmx/'
const addresses = new Set(['127.0.0.1'])
// No wildcard listener on the Pi. Loopback serves the reverse proxy.
if (process.env.BMX_TEST !== '1') {
  for (const [nic,entries] of Object.entries(networkInterfaces())) {
    if (!/^(eth|en|wlan|wl)/.test(nic)) continue
    for(const e of entries??[]) {
      if(!e.internal && e.family==='IPv4' && /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(e.address)) addresses.add(e.address)
    }
  }
}
function respond(req,res) {
  const url = req.url || ''
  const q = url.indexOf('?')
  const path = q===-1 ? url : url.slice(0,q)
  const end = (status,headers={}) => res.writeHead(status,headers).end()
  if (req.method!=='GET' && req.method!=='HEAD') return end(405,{Allow:'GET, HEAD'})
  if (path==='/demo/bmx') return end(301,{Location:route+(q===-1?'':url.slice(q))})
  if (path!=='/' && path!==route && path!==route+'index.html') return end(404)
  const compressed = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding']||'')
  const body = compressed ? gzip : page
  res.writeHead(200,{
    'Content-Type':'text/html; charset=utf-8',
    'Content-Length':body.length,
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'no-cache',
    'X-BMX-Revision':revision,
    'Vary':'Accept-Encoding',
    ...(compressed ? {'Content-Encoding':'gzip'} : {})
  })
  // Log only timestamps. No visitor addresses, request parameters or join links.
  if (req.method==='GET' && req.headers['user-agent']!=='bmx-release-check') console.log('BMX_OPEN',Math.floor(Date.now()/1000))
  res.end(req.method==='HEAD'?undefined:body)
}
for(const address of addresses) createServer(respond).listen(port,address)
