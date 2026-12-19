// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { spawnSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { inspect, oneNightRepairs } from './solver.mjs'
import { cases } from './cases.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const work = join(root, 'work')
mkdirSync(work, {recursive:true})
const cwd = mkdtempSync(join(work, 'run-'))
const dir = name => join(cwd, name)
const env = {
  HOME:cwd, USERPROFILE:cwd, GROK_HOME:dir('grok'), TMP:cwd, TEMP:cwd, NO_COLOR:'1',
  ...(process.platform === 'win32' ? {SystemRoot:process.env.SystemRoot} : {})
}
const args = (tool, ...rest) => [
  '--permission', '--allow-fs-read=' + root, '--allow-fs-write=' + cwd,
  join(root, 'node_modules', '@knolo', tool, 'bin', tool === 'cli' ? 'knolo.mjs' : 'knolo-' + tool + '.mjs'),
  ...rest
]
function run(...argv) {
  const cmd = spawnSync(process.execPath, args(...argv), {env, cwd, timeout:30000, encoding:'utf8'})
  if (cmd.status !== 0) throw new Error(cmd.error?.message ?? (cmd.stderr + cmd.stdout))
  return cmd.stdout.trim()
}
const write = (name, data) => writeFileSync(dir(name), JSON.stringify(data,null,2) + '\n')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const sha = b => createHash('sha256').update(b).digest('hex')
const config = dir('reader.json')

async function search(query) {
  const server = spawn(process.execPath, args('mcp','--config', config), {
    cwd, env, stdio:['pipe','pipe','inherit'], timeout:30000
  })
  const done = once(server,'exit')
  const replies = createInterface({input:server.stdout})[Symbol.asyncIterator]()
  const send = msg => server.stdin.write(JSON.stringify({jsonrpc:'2.0', ...msg})+'\n')
  async function request(id, method, params) {
    send({id,method,params})
    for (;;) {
      const next = await replies.next()
      assert(!next.done, 'MCP stopped before replying')
      const reply = JSON.parse(next.value)
      if (reply.id !== id) continue
      assert(!reply.error && !reply.result?.isError, next.value)
      return reply.result
    }
  }
  try {
    await request(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},
      clientInfo:{name:'stay-reader',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    const res = await request(2,'tools/call',{name:'knolo_search',
      arguments:{query, imageIds:['hotel'], limit:1}})
    return res.content[0].text
  } finally {
    server.stdin.end()
    await done
  }
}

const image = dir('box/files.v5')
const scope = dir('handbook')
mkdirSync(scope)
for (const {title,input,answer} of cases) {
  const result = inspect(input)
  const note = ['# ' + title, answer,
    'Synthetic inventory. Nights are zero-based, end exclusive. Dot means open, X means closed. Each allow list is binding.',
    'Request ' + JSON.stringify(input), 'Witness ' + JSON.stringify(result),
    'Counterfactual one-night releases ' + JSON.stringify(oneNightRepairs(input))]
  writeFileSync(join(scope, title.toLowerCase().replaceAll(' ', '-') + '.md'), note.join('\n\n')+'\n')
}
write('source.json', {output:dir('box'),grokHome:dir('grok'),scopes:{
  files:{roots:[scope]}, skills:{roots:[]}, memory:{roots:[]}, transcripts:{roots:[]}
}})
run('box','build','--config',dir('source.json'))
const scopes = read(dir('box/pins.json')).scopes
assert.deepEqual(Object.keys(scopes), ['files'])
const {sha256,stateRoot} = scopes.files
const pin = {sha256,stateRoot}
assert.equal(sha(readFileSync(image)),sha256)
write('pin.json',pin)
const auditDir = dir('audit')
write('reader.json',{agentId:'reader',auditDir,mounts:[
  {id:'hotel',path:image,...pin,policyPath:dir('box/policy.json'),agents:['reader'],principal:'box:reader'}
]})
const query = 'stayover bottleneck'
const result = await search(query)
const {hits} = JSON.parse(result)
assert.equal(hits.length,1)
assert.equal(hits[0].stateRoot,stateRoot)
assert.match(hits[0].excerpt,/handbook\/stayover-bottleneck\.md/)
assert.ok(hits[0].excerpt.includes(cases[0].answer))
writeFileSync(dir('result.txt'),result)
const qr = readdirSync(auditDir).filter(name => /^qr_[a-z0-9]+\.json$/i.test(name))
assert.equal(qr.length,1)
const receipt = dir('query.json')
run('cli','receipt','export',qr[0].slice(0,-5),'--config',config,'--out',receipt)

function verify(bundle, file) {
  return ['verify','cite'].map(op => run('cli','receipt',op,bundle,'--pack',file)).join('\n')
}
const output = verify(receipt,image)
console.log(JSON.stringify(pin),output, 'Built in work/' + cwd.slice(work.length+1))
writeFileSync(dir('verification.txt'),output+'\n')
const published = join(root,'evidence.json')
if (existsSync(published)) {
  const original = read(published)
  assert.deepEqual(pin,original.pin,'rebuild differs from published image')
  const file = dir('published.v5')
  const bytes = Buffer.from(original.imageBase64,'base64')
  assert.equal(sha(bytes),original.pin.sha256)
  writeFileSync(file,bytes)
  write('published.json',original.receipt)
  assert.equal(verify(dir('published.json'),file),original.output)
  console.log('Published receipt and citation replayed.')
}
