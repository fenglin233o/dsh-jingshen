// Verify an actual local npm tarball against the target-specific npm dependency
// graph. No target emulation. Run the Wasm and SQLite worker only on this host.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parseArgs } from 'node:util'
import { Worker } from 'node:worker_threads'

const { values } = parseArgs({ options: {
  archive: { type: 'string' }, report: { type: 'string' }, offline: { type: 'boolean' },
  lock: { type: 'string' }, 'save-lock': { type: 'string' },
} })
assert(values.archive, 'Pass --archive PATH to a trusted, locally built .tgz')
const archive = resolve(values.archive)
const host = '0.4.0-rc.2'
const targets = [['win32', 'x64'], ['darwin', 'arm64'], ['linux', 'arm64'], ['linux', 'x64']]
const json = path => JSON.parse(readFileSync(path))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = sha(readFileSync(archive))
const root = mkdtempSync(join(tmpdir(), 'jingshen-target-'))
const plugin = join(root, 'node_modules/dsh-jingshen')
const lockFile = join(root, 'package-lock.json')
const settings = ['--ignore-scripts', '--include=peer', '--include=optional', '--strict-peer-deps',
  '--no-audit', '--no-fund', '--maxsockets=1', values.offline ? '--offline' : '--prefer-offline']

// All npm arguments are fixed by this test. Never execute a target's native binary.
function npm(...args) {
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
    cwd: root, shell: process.platform === 'win32', timeout: 480_000, maxBuffer: 16 * 1024 * 1024,
    encoding: 'utf8', env: { ...process.env, npm_config_update_notifier: 'false' },
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, 'npm ' + args.join(' ') + ' failed. ' + result.stderr.slice(-1400))
  return result.stdout
}

function checkExecutable(os, cpu) {
  // Inspect the bytes of a real optional dependency supplied by the host.
  const exe = join(root, 'node_modules/@vscode/ripgrep-' + os + '-' + cpu, 'bin', os === 'win32' ? 'rg.exe' : 'rg')
  const data = readFileSync(exe)
  if (os === 'win32') {
    assert.equal(data.readUInt16LE(0), 0x5a4d)
    const pe = data.readUInt32LE(60)
    assert.equal(data.readUInt32LE(pe), 0x4550)
    assert.equal(data.readUInt16LE(pe + 4), 0x8664)
    return 'PE x86-64'
  }
  if (os === 'darwin') {
    assert.equal(data.readUInt32LE(0), 0xfeedfacf)
    assert.equal(data.readUInt32LE(4), 0x0100000c)
    return 'Mach-O arm64'
  }
  assert.equal(data.readUInt32BE(0), 0x7f454c46)
  assert.equal(data.readUInt16LE(18), cpu === 'arm64' ? 183 : 62)
  return cpu === 'arm64' ? 'ELF AArch64' : 'ELF x86-64'
}

function inspect(packages, os, cpu) {
  const supports = (list, value) => !list || (!list.includes('!' + value) &&
    (list.includes(value) || list.every(item => item.startsWith('!'))))
  const platformPackages = [], licenses = {}, skippedHooks = []
  let installed = 0
  for (const [path, entry] of Object.entries(packages)) {
    if (!path) continue
    const file = join(root, path, 'package.json'), present = existsSync(file)
    if (!entry.optional) assert(present, 'Missing dependency ' + path)
    if (entry.os || entry.cpu || entry.libc) {
      const selected = supports(entry.os, os) && supports(entry.cpu, cpu) &&
        supports(entry.libc, os === 'linux' ? 'glibc' : undefined)
      assert.equal(present, selected, 'Target package mismatch for ' + path)
      if (present) platformPackages.push(path.slice('node_modules/'.length))
    }
    if (!present) continue
    const actual = json(file)
    assert.equal(actual.version, entry.version, path)
    assert(actual.license && actual.license === entry.license, 'Review license in ' + path)
    licenses[actual.license] = (licenses[actual.license] ?? 0) + 1
    if (entry.hasInstallScript) skippedHooks.push(actual.name)
    installed++
  }
  const pkg = json(join(plugin, 'package.json'))
  assert.equal(pkg.license, 'SEE LICENSE IN LICENSE')
  assert.equal(pkg.engines.dsh, host)
  assert.equal(json(join(root, 'node_modules/@deepseek-ai/dsh/package.json')).version, host)
  for (const name of Object.keys(pkg.peerDependencies)) {
    const manifest = join(root, 'node_modules', name, 'package.json')
    assert(existsSync(manifest), 'Missing host peer ' + name)
    if (name.startsWith('@deepseek-ai/dsh-')) assert.equal(json(manifest).version, host, name)
  }
  for (const hook of ['preinstall', 'install', 'postinstall']) assert(!pkg.scripts?.[hook])
  const info = json(join(plugin, 'kernel/build.json'))
  assert.equal(sha(readFileSync(join(plugin, 'kernel/names.rs'))), info.source)
  const wasm = readFileSync(join(plugin, 'kernel/names.wasm'))
  assert.equal(sha(wasm), info.wasm)
  assert(WebAssembly.validate(wasm))
  return { installed, peers: Object.keys(pkg.peerDependencies).length, platformPackages, licenses, skippedHooks,
    binary: checkExecutable(os, cpu), wasm: info.wasm, worker: sha(readFileSync(join(plugin, 'lib/history-worker.js'))) }
}

async function probeLocalRuntime() {
  const mod = new WebAssembly.Module(readFileSync(join(plugin, 'kernel/names.wasm')))
  assert.deepEqual(WebAssembly.Module.imports(mod), [])
  const api = new WebAssembly.Instance(mod).exports
  const input = bytes => {
    const ptr = api.reserve(bytes.length)
    new Uint8Array(api.memory.buffer, ptr, bytes.length).set(bytes)
  }
  const dictionary = ['书', '善本', '本'].map(name => {
    const word = Buffer.from(name), length = Buffer.alloc(4)
    length.writeUInt32LE(word.length)
    return Buffer.concat([length, word])
  })
  input(Buffer.concat(dictionary))
  api.compile()
  input(Buffer.from('善本与善本'))
  const count = api.scan()
  assert.deepEqual([...new Uint32Array(api.memory.buffer, api.results(), count)].sort(), [1, 2])

  // A small legacy database with no projection log exercises the read-only worker.
  const path = join(root, 'fixture.sqlite'), db = new DatabaseSync(path)
  try {
    db.exec('CREATE TABLE spirit_memory(id TEXT PRIMARY KEY, value TEXT);' +
      'CREATE TABLE spirit_meaning(memory_id TEXT PRIMARY KEY, value TEXT);' +
      'CREATE TABLE spirit_encounter(id TEXT PRIMARY KEY, memory_id TEXT, value TEXT)')
    db.prepare('INSERT INTO spirit_memory VALUES (?,?)').run('m', JSON.stringify({
      id: 'm', statement: '馆内阅览', state: 'accepted', provenance: { kind: 'owner' }, evidenceIds: [],
    }))
    db.prepare('INSERT INTO spirit_meaning VALUES (?,?)').run('m', JSON.stringify({
      name: '善本', basis: [], materials: [],
    }))
  } finally { db.close() }
  const before = sha(readFileSync(path))
  const worker = new Worker(join(plugin, 'lib/history-worker.js'), { workerData: { path }, env: {}, execArgv: [] })
  try {
    const answer = once(worker, 'message', { signal: AbortSignal.timeout(15_000) })
    worker.postMessage({ id: 1, method: 'memory', args: ['m'] })
    const [reply] = await answer
    assert.equal(reply.error, undefined)
    assert.equal(reply.id, 1)
    assert.equal(reply.value?.statement, '馆内阅览')
    assert.equal(reply.value?.meaning?.usable, true)
  } finally { await worker.terminate() }
  assert.equal(sha(readFileSync(path)), before)
  return { wasm: 'matched overlapping names', worker: 'read legacy SQLite without modifying it' }
}

try {
  copyFileSync(archive, join(root, 'artifact.tgz'))
  writeFileSync(join(root, 'package.json'), JSON.stringify({
    name: 'jingshen-target-test', version: '0.0.0', private: true,
    dependencies: { '@deepseek-ai/dsh': host, '@deepseek-ai/dsh-im': host, '@deepseek-ai/dsh-im-connector': host,
      'dsh-jingshen': 'file:artifact.tgz' },
  }))
  // One complete, platform-neutral graph, then a fresh install for each target.
  if (values.lock) copyFileSync(resolve(values.lock), lockFile)
  else npm('install', '--package-lock-only', ...settings)
  const { packages } = json(lockFile)
  const entry = packages['node_modules/dsh-jingshen']
  assert.equal(entry.resolved, 'file:artifact.tgz')
  assert.equal(entry.integrity, 'sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64'),
    'The lock is for a different artifact')
  const report = {
    package: 'dsh-jingshen@' + entry.version, archiveSha256: digest, lockSha256: sha(readFileSync(lockFile)),
    host, npm: npm('--version').trim(), runner: [process.platform, process.arch, process.version],
    locked: Object.keys(packages).length - 1, installScripts: false, targets: [],
  }
  for (const [os, cpu] of targets) {
    const target = ['--os=' + os, '--cpu=' + cpu, ...(os === 'linux' ? ['--libc=glibc'] : [])]
    npm('ci', ...target, ...settings)
    // npm validates peer ranges and the complete installed dependency graph.
    npm('ls', '--all', '--json', '--ignore-scripts', ...target)
    const facts = inspect(packages, os, cpu)
    const previous = report.targets[0]
    if (previous) {
      assert.equal(facts.worker, previous.worker)
      assert.equal(facts.wasm, previous.wasm)
    }
    const native = os === process.platform && cpu === process.arch &&
      (os !== 'linux' || !!process.report.getReport().header.glibcVersionRuntime)
    const runtime = native ? await probeLocalRuntime() : null
    report.targets.push({ os, cpu, ...(os === 'linux' && { libc: 'glibc' }), ...facts, runtime })
    console.error([os, cpu, facts.installed + ' packages', facts.binary, native ? 'local probes passed' : 'resolution only'].join(' / '))
  }
  assert.equal(sha(readFileSync(lockFile)), report.lockSha256)
  if (values['save-lock']) copyFileSync(lockFile, resolve(values['save-lock']))
  const output = JSON.stringify(report, null, 2) + '\n'
  if (values.report) writeFileSync(resolve(values.report), output)
  else process.stdout.write(output)
} finally {
  // Remove only the temporary installation this process created.
  rmSync(root, { recursive: true, force: true, maxRetries: 3 })
}
