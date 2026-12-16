// Only run after Seba explicitly authorizes this release in chat.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const project = resolve(import.meta.dirname, '..')
const host = process.argv[2]
if (process.platform !== 'win32' || host !== 'pi-cloud' || process.argv.length !== 3) {
  throw Error('Use Windows and npm run pi -- pi-cloud')
}
const system = 'C:\\Windows\\System32'
const ssh = join(system, 'OpenSSH', 'ssh.exe')
const scp = join(system, 'OpenSSH', 'scp.exe')
const options = ['BatchMode=yes', 'StrictHostKeyChecking=yes', 'ConnectTimeout=12',
                 'UpdateHostKeys=no', 'ClearAllForwardings=yes'].flatMap(v => ['-o',v]).concat('-T')
function run(file, args, input) {
  const r = spawnSync(file, args, {
    cwd: project, input, maxBuffer: 16*1024*1024, windowsHide: true,
    env: {...process.env, GIT_TERMINAL_PROMPT:'0'}
  })
  if (r.error) throw r.error
  if (r.status !== 0) throw Error(file+' failed\n'+String(r.stdout)+String(r.stderr))
  return r.stdout
}
run(ssh, [...options,host,'true'])
const git = (...args) => run('git',['-c','credential.interactive=never',...args])
const value = (...args) => git(...args).toString().trim()
if (value('status','--porcelain','--untracked-files=all')) throw Error('Commit all changes first')
const revision = value('rev-parse','HEAD')
if (!/^[a-f0-9]{40}$/.test(revision) || value('rev-parse','--show-prefix') !== 'projects/bmx/') {
  throw Error('Run from projects/bmx in the 3D-world repository')
}
if (!/^https:\/\/github\.com\/shguevara\/3D-world(?:\.git)?$/i.test(value('remote','get-url','origin'))) {
  throw Error('Unexpected origin')
}
if (value('ls-remote','--exit-code','origin','refs/heads/main').split(/\s+/)[0] !== revision) {
  throw Error('HEAD must be the published tip of origin/main')
}
// Use Git objects for every file, including the remote script. Skip checkout filters.
const read = name => git('cat-file','blob',revision+':projects/bmx/'+name)
const page = read('Arroyo-Open.html')
const digest = data => createHash('sha256').update(data).digest('hex')
if (!page.includes('Arroyo Open') || !page.includes('WebGLRenderer')) throw Error('Missing production build')
const script = read('pi/release.sh')
const remote = (...args) => run(ssh,[...options,host,'bash -s -- '+args.join(' ')],script).toString().trim()
const work = mkdtempSync(join(tmpdir(),'bmx-release-'))
try {
  const dir = join(work,'release')
  mkdirSync(dir)
  const files = {'index.html':page,'REVISION':revision+'\n','server.mjs':read('pi/server.mjs'),'start.sh':read('pi/start.sh')}
  for (const [name,bytes] of Object.entries(files)) writeFileSync(join(dir,name),bytes)
  const archive = join(work,'release.tgz')
  run(join(system,'tar.exe'),['-czf',archive,'-C',dir,...Object.keys(files)])
  const version = remote('prepare')
  if (!/^\d{8}-\d{6}$/.test(version)) throw Error('Unexpected release directory')
  console.log('Staging '+revision+' in '+version)
  run(scp,[...options,'-q',archive,host+':/srv/apps/bmx/releases/'+version+'/release.tgz'])
  console.log(remote('activate', version, revision, ...Object.values(files).map(digest)))
} finally {
  rmSync(work,{recursive:true,force:true})
}
