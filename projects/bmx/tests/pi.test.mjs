import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'

test('Pi serves only the standalone page at the dedicated route',async t => {
  const dir = mkdtempSync(join(tmpdir(),'bmx-http-test-'))
  let proc
  t.after(async()=>{
    if (proc && proc.exitCode===null && proc.signalCode===null) {
      const done=once(proc,'exit')
      proc.kill()
      await done
    }
    rmSync(dir,{force:true,recursive:true,maxRetries:3})
  })
  const revision = 'a'.repeat(40)
  const page = readFileSync('Arroyo-Open.html')
  writeFileSync(join(dir,'REVISION'),revision+'\n')
  writeFileSync(join(dir,'index.html'),page)
  copyFileSync('pi/server.mjs',join(dir,'server.mjs'))
  const portProbe = createServer().listen(0,'127.0.0.1')
  await once(portProbe,'listening')
  const port = portProbe.address().port
  await new Promise(done=>portProbe.close(done))
  proc = spawn(process.execPath,[join(dir,'server.mjs')],{
    env:{...process.env,PORT:String(port),BMX_TEST:'1'},stdio:['ignore','pipe','inherit']
  })
  let log = ''
  proc.stdout.on('data',chunk=>log+=chunk)
  const get = (path,opts={})=>fetch('http://127.0.0.1:'+port+path,{
    redirect:'manual',headers:{'user-agent':'bmx-release-check'},...opts
  })
  for(let i=0;i<60;i++) {
    try {await get('/',{method:'HEAD'}); break}
    catch(err) { if(i===59 || proc.exitCode!==null) throw err; await delay(50) }
  }
  for(const path of ['/','/demo/bmx/','/demo/bmx/?map=cantera&n=10&seed=431','/demo/bmx/index.html?view=Cinema']) {
    const res = await get(path)
    assert.equal(res.status,200)
    assert.equal(res.headers.get('x-bmx-revision'),revision)
    assert.equal(res.headers.get('content-encoding'),'gzip')
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),page)
  }
  assert.equal(log,'')
  const redirect = await get('/demo/bmx?view=Inspect&r=39')
  assert.equal(redirect.status,301)
  assert.equal(redirect.headers.get('location'),'/demo/bmx/?view=Inspect&r=39')
  const quarry = await get('/demo/bmx?map=cantera&view=Cornisa')
  assert.equal(quarry.status,301)
  assert.equal(quarry.headers.get('location'),'/demo/bmx/?map=cantera&view=Cornisa')
  for(const path of ['/.env','/demo/bmx/.env','/demo/bmx/REVISION','/server.mjs','/start.sh','/demo/other/']) {
    assert.equal((await get(path)).status,404)
  }
  assert.equal((await get('/',{method:'POST'})).status,405)
  const actual = await get('/demo/bmx/?n=30',{headers:{'accept-encoding':'identity'}})
  assert.equal(actual.headers.get('content-encoding'),null)
  assert.deepEqual(Buffer.from(await actual.arrayBuffer()),page)
  for(let i=0;i<20 && !log;i++) await delay(10)
  assert.match(log,/^BMX_OPEN \d+\r?\n$/)
})
