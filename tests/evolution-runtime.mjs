/** Isolated double upgrade. node tests/evolution-runtime.mjs OLD_RUNTIME NEW_RUNTIME V046 NEW_SCRATCH [CANDIDATE] */
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { fixtureEntry, installWebProfile } from './runtime-smoke.mjs'
import { testLogin } from './host-login.mjs'
import { evolve } from '../scripts/evolve.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))
const [baseline, upstream, old, root, source = project] = process.argv.slice(2).map(p => resolve(p))
assert(root && !existsSync(root), 'Use a fresh, empty test location with at least 9 GB available')
const json = path => JSON.parse(readFileSync(path, 'utf8'))
const bin = 'node_modules/@deepseek-ai/dsh/lib/bin.js', pkg = 'node_modules/@deepseek-ai/dsh/package.json'
assert.equal(json(join(baseline, pkg)).version, '0.2.2-rc.5')
assert.equal(json(join(upstream, pkg)).version, '0.4.0-rc.1')
assert.equal(json(join(old, 'package.json')).version, '0.4.6')
assert.equal(json(join(source, 'package.json')).version, '0.5.2')
const live = join(root, 'live'), harness = join(live, 'harness'), home = join(live, 'home'), spirit = join(live, 'spirit')
const state = join(live, 'state'), trial = join(root, 'rehearsal'), candidate = join(root, 'build')
const profileName = 'evolution-test', binary = join(harness, bin), markers = join(root, 'loads.txt')
const options = { recursive: true, verbatimSymlinks: true, preserveTimestamps: true }
const dir = path => mkdirSync(path, { recursive: true, mode: 0o700 })
const save = (path, data) => { dir(dirname(path)); writeFileSync(path, data) }
const progress = stage => console.log(new Date().toISOString(), stage)
dir(state); dir(candidate)
const deps = join(live, 'node_modules')
dir(deps)
symlinkSync('../harness/node_modules/@deepseek-ai', join(deps, '@deepseek-ai'), 'dir')
for (const name of ['proper-lockfile','zod']) symlinkSync(join(project, 'node_modules', name), join(deps, name), 'dir')
cpSync(baseline, harness, options); cpSync(old, spirit, options)
for (const part of [...json(join(source,'package.json')).files.filter(n => !n.startsWith('!')), 'package.json']) {
  if (existsSync(join(source, part))) cpSync(join(source, part), join(candidate, part), options)
}
progress('copied complete host graph and plugin build')
// Modify the actual CLI and plugin entrypoints, and check their effects on each real startup.
function adapt(id, liveDir, input, path) {
  const ports = join(root, id + '-ports'), local = join(dirname(path), 'local-receipt.mjs')
  const next = join(dirname(path), 'local', 'receipt.mjs')
  const module = version => "import { appendFileSync } from 'node:fs'\nif (process.env.SPIRIT_LOCAL_MARKER) appendFileSync(process.env.SPIRIT_LOCAL_MARKER, " +
    JSON.stringify(id + '-' + version + '\n') + ')\n'
  save(join(liveDir, local), module('old'))
  appendFileSync(join(liveDir, path), "\nimport './local-receipt.mjs'\n")
  save(join(ports, next), module('ported'))
  const entry = join(input, path)
  save(join(ports, path), readFileSync(entry, 'utf8') + "\nimport './local/receipt.mjs'\n")
  chmodSync(join(ports, path), statSync(entry).mode)
  const context = { disposition: 'reimplement', reason: '启动时要实际取得本地加载回执', constraint: '沿用上游入口并保留可执行位',
    effect: '两层分别写测试标识，核对重启和回退', fit: '新入口和新目录共同引用独立检查模块' }
  return { live: liveDir, upstream: input, ports, decisions: [{ ...context, path, output: path }, { ...context, path: local, output: next }] }
}
const plan = { authority: 'Isolated fixture only. No real account, deployment or running instance.', state, home,
  harness: { ...adapt('harness', harness, upstream, bin), versionFile: pkg, baseline, baselineRef: 'npm @deepseek-ai/dsh@0.2.2-rc.5', upstreamRef: 'npm @deepseek-ai/dsh@0.4.0-rc.1' },
  spirit: { ...adapt('spirit', spirit, candidate, 'lib/index.js'), baseline: old, baselineRef: 'v0.4.6', upstreamRef: 'local candidate 0.5.2' } }
const planFile = join(root, 'plan.json')
save(planFile, JSON.stringify(plan, null, 2))
await installWebProfile({ binary, home, profileName, scratch: live, snapshot: spirit })
save(join(home, 'profiles', profileName, 'cordis.patch.yml'), [
  '- id: dsh-spirit', '  config:', '    stateDir: ' + JSON.stringify(state), '    openIntervalMinutes: 0',
  '- id: agent-default-model', '  config:', '    provider: spirit-fixture', '    model: fixture-one', '    reasoningEffort: low',
  ...['llm-deepseek','llm-deepseek-account','llm-pi-ai','session-title-llm'].flatMap(id => ['- id: ' + id, '  disabled: true']),
  '- insert:', '    - id: spirit-runtime-fixture', '      name: ' + JSON.stringify(fixtureEntry(live, join(spirit, 'tests/runtime-smoke.mjs'))), '',
].join('\n'))
const report = { boot: [] }
let main, memory, kept, cancelled, corrected, pending, forgotten, originalRecords
async function boot(phase) {
  progress('starting ' + phase)
  const token = randomBytes(32).toString('hex'), address = join(root, phase + '.json')
  const child = spawn(process.execPath, [binary, '--profile', profileName, '--host', '127.0.0.1', '--port', '0', '--no-open'],
    { cwd: live, env: { ...process.env, DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1', SPIRIT_TEST_RUNTIME: harness, SPIRIT_TEST_TOKEN: token,
      SPIRIT_TEST_ADDRESS_FILE: address, SPIRIT_LOCAL_MARKER: markers }, stdio: ['ignore', 'pipe', 'pipe'] })
  let output = ''
  const log = chunk => { output += chunk; save(join(root, phase + '.log'), output.replace(/token=[A-Za-z0-9_-]+/g, 'token=[redacted]')) }
  child.stdout.on('data', log); child.stderr.on('data', log)
  const exited = once(child, 'exit')
  try {
    for (let i = 0; i < 600 && !existsSync(address) && child.exitCode === null; i++) await delay(100)
    assert(existsSync(address), 'Check ' + phase + '.log for the host startup failure')
    const { origin } = json(address)
    const isNew = phase === 'upgraded'
    for (let attempt = 0; isNew && !/^dsh web: /m.test(output) && attempt < 100; attempt++) await delay(100)
    const uri = isNew && /^dsh web: (https?:\/\/\S+)$/m.exec(output)[1]
    const cookie = isNew ? await testLogin(uri, origin) : ''
    const req = async (path, body) => {
      const result = await fetch(origin + path, { signal: AbortSignal.timeout(30000), method: body ? 'POST' : 'GET',
        headers: { authorization: 'Bearer ' + token, cookie, 'x-personal-spirit': '1', 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}) })
      assert.equal(result.status, 200, path)
      return result.json()
    }
    let initial
    for (let i = 0; !initial?.mainId && i < 300; i++) {
      try { initial = await req('/personal-spirit/api/state') }
      catch (error) {
        if (i === 299 || child.exitCode !== null) throw error
        await delay(100)
      }
    }
    assert(initial?.mainId)
    main ??= initial.mainId
    assert.equal(initial.mainId, main)
    const run = async (name, args) => {
      const id = randomUUID()
      const { events } = await req('/__spirit-fixture/turn', { sessionId: main, script: { id, calls: [{ name, args }] } })
      const event = events.findLast(e => e.type === 'tool/result' && e.data.message.toolCallId === 'spirit-fixture:' + id + ':0')
      assert(event, 'No native result for ' + name)
      const message = event.data.message, text = message.content.map(p => p.text).join('')
      assert(!message.isError, text)
      return JSON.parse(text)
    }
    const decide = (id, action, correction) => req('/personal-spirit/api/memory', { id, action, correction })
    const getRecords = async () => (await req('/personal-spirit/api/state')).memories
    if (!memory) {
      memory = (await run('jingshen_memory', { kind: 'fact', statement: '隔离演练保留来源' })).memory
      const former = (await run('jingshen_memory', { kind: 'fact', statement: '目录每分钟更新' })).memory
      corrected = await decide(former.id, 'correct', { statement: '隔离目录每天更新', reason: '核对过同步时间' })
      pending = (await run('jingshen_memory', { kind: 'fact', statement: '尚待核实的改动', state: 'proposed', replaces: corrected.id })).memory
      const rejected = (await run('jingshen_memory', { kind: 'fact', statement: '曾被拒绝的判断' })).memory
      await decide(rejected.id, 'reject')
      forgotten = (await run('jingshen_memory', { kind: 'fact', statement: '旧版已遗忘的判断' })).memory
      await decide(forgotten.id, 'forget')
      originalRecords = await getRecords()
      assert.equal(originalRecords.find(m => m.id === former.id).state, 'superseded')
      assert.equal(originalRecords.find(m => m.id === rejected.id).state, 'rejected')
      assert(!originalRecords.some(m => m.id === forgotten.id))
      kept = (await run('jingshen_intent', { statement: '保留意向', reason: '本地演练' })).intent
      const first = (await run('jingshen_intent', { statement: '取消意向', reason: '本地演练' })).intent
      cancelled = (await run('jingshen_intent', { id: first.id, expectedRevision: 1, statement: first.statement, state: 'cancelled', reason: '本人已取消' })).intent
    }
    const records = await getRecords()
    const original = ({ meaning, ...record }) => record
    assert.deepEqual(records.map(original), originalRecords)
    assert.deepEqual(original((await run('jingshen_read', { action: 'memories', memoryId: memory.id })).memory), memory)
    if (isNew) {
      for (const record of records) {
        assert.equal(record.meaning.name, '')
        assert.deepEqual(record.meaning.basis, [])
        assert.equal(record.meaning.usable, ['active','accepted'].includes(record.state))
      }
      assert.equal(records.find(m => m.id === pending.id).ownerConfirmed, false)
    }
    assert.equal((await run('jingshen_read', { action: 'intent', intentId: kept.id })).intent.revision, kept.revision)
    const withdrawn = await run('jingshen_read', { action: 'intent', intentId: cancelled.id })
    assert.equal(withdrawn.intent.state, 'cancelled')
    assert.deepEqual(withdrawn.history.items.map(item => item.revision), [1, 2])
    const { trace } = await req('/__spirit-fixture/trace')
    const working = trace.findLast(r => r.working).working
    assert(working.activeIntents.some(i => i.id === kept.id) && !working.activeIntents.some(i => i.id === cancelled.id))
    if (isNew) {
      const live = await run('jingshen_practice', { action: 'inspect' })
      assert(live.resources)
      const claim = { name: '目录核对', statement: '一天核对一次原文' }
      const derived = (await run('jingshen_memory', { ...claim, basis: [corrected.id] })).memory
      const other = (await run('jingshen_memory', claim)).memory
      assert(derived.meaning.usable && other.meaning.usable && !derived.ownerConfirmed)
      const correction = { statement: '仅发布日更新目录', reason: '修正适用条件' }
      if (process.env.SPIRIT_EVOLUTION_BROWSER === '1') {
        const { reviewMemory } = await import('./evolution-browser.mjs')
        report.browser = await reviewMemory({ uri, corrected, derived, correction, pending })
      } else {
        const revision = await decide(corrected.id, 'correct', correction)
        await decide(revision.id, 'reject')
        await decide(revision.id, 'forget')
      }
      const after = await getRecords()
      assert(!after.some(m => m.statement === correction.statement))
      assert.equal(after.find(m => m.id === corrected.id).state, 'superseded')
      assert.equal(after.find(m => m.id === derived.id).meaning.usable, false)
      assert.deepEqual(after.find(m => m.id === derived.id).meaning.blockedBy, [corrected.id])
      assert.equal(after.find(m => m.id === other.id).meaning.usable, true)
      assert.equal(after.find(m => m.id === pending.id).state, 'proposed')
      report.memory = { retainedOriginalRows: records.length, staleBasisBlocked: true,
        sameStatementWithoutThatBasisStillUsable: true, proposalUnconfirmed: true }
      await run('jingshen_memory', { kind: 'fact', statement: '回退后仍单独封存' })
    }
    const startup = readFileSync(markers, 'utf8').trim().split('\n').slice(-2).sort()
    assert.deepEqual(startup, ['harness','spirit'].map(name => name + (isNew ? '-ported' : '-old')))
    const bundledSpeech = ['media/voice/local/asr/encoder.int8.onnx', 'scripts/local-speech/worker.cjs']
      .map(path => existsSync(join(spirit, path)))
    assert.deepEqual(bundledSpeech, [!isNew, !isNew], 'Only the old installation and its independent backup should contain the old recognizer')
    assert(existsSync(join(spirit, 'media/voice/vad')))
    report.boot.push({ phase, bundledSpeech: bundledSpeech.every(Boolean), host: json(join(harness, pkg)).version, plugin: json(join(spirit, 'package.json')).version,
      startup, sameMain: true, sameMemoryAndProvenance: true, keptIntent: true, cancelledAbsent: true })
    progress('passed ' + phase)
  } finally {
    if (child.exitCode === null) child.kill('SIGTERM')
    const timer = setTimeout(() => child.kill('SIGKILL'), 20000)
    await exited; clearTimeout(timer)
  }
}
await boot('original')
progress('stage')
const staged = await evolve(['stage', planFile, trial])
assert.deepEqual(staged, { phase: 'staged', migration: { from: 0, to: 1, memory: { from: 0, to: 1 } }, conflicts: [] })
report.migration = staged.migration
report.releases = json(join(trial, 'manifest.json')).releases.map(r => ({ target: r.target,
  baseline: r.baseline, upstream: r.upstream, paths: r.observations.map(o => [o.path, o.disposition]) }))
progress('verify')
const verified = await evolve(['verify', trial, '--', process.execPath, '--input-type=module', '-e', `
  import assert from 'node:assert/strict'
  import { DatabaseSync } from 'node:sqlite'
  import { execFileSync } from 'node:child_process'
  import { symlinkSync } from 'node:fs'
  symlinkSync('harness/node_modules', 'node_modules', 'dir')
  for (const path of ['${bin}','lib/index.js']) execFileSync(process.execPath, ['--check', (path === 'lib/index.js' ? 'spirit/' : 'harness/') + path])
  const db = new DatabaseSync(process.env.SPIRIT_STATE_DIR + '/personal.sqlite', { readOnly: true })
  assert(db.prepare("SELECT 1 FROM spirit_memory WHERE id=?").get('${memory.id}'))
  assert.equal(db.prepare("SELECT value FROM spirit_meta WHERE key='practice_schema'").get().value, '1')
  assert.equal(db.prepare("SELECT value FROM spirit_meta WHERE key='memory_schema'").get().value, '1')
  assert.equal(db.prepare("SELECT count(*) AS n FROM spirit_meaning").get().n, ${originalRecords.length})
  assert(!db.prepare("SELECT 1 FROM spirit_meaning WHERE memory_id=?").get('${forgotten.id}'))
  assert.equal(db.prepare("SELECT count(*) AS n FROM spirit_encounter").get().n, 0)
  db.close()
`])
const offline = [trial, '--offline', verified.approval]
progress('apply')
assert.equal((await evolve(['apply', ...offline])).runtime, 'restart-required')
try { await boot('upgraded') }
finally {
  progress('independent rollback')
  const recovery = spawnSync(process.execPath, [join(trial, 'recover.mjs'), 'rollback', ...offline], { encoding: 'utf8' })
  assert.equal(recovery.status, 0, recovery.stderr)
  const restored = JSON.parse(recovery.stdout)
  assert.equal(restored.phase, 'rolled-back')
  const after = restored.retained.find(path => path.includes('state.post-'))
  const db = new DatabaseSync(join(after, 'personal.sqlite'), { readOnly: true })
  report.retainedAfter = db.prepare('SELECT COUNT(*) AS n FROM spirit_memory WHERE value LIKE ?').get('%回退后仍单独封存%').n
  db.close()
}
await boot('restored')
assert.equal(report.retainedAfter, 1)
save(join(root,'report.json'), JSON.stringify({ ...report, passed: true }, null, 2))
progress('PASS offline evolution with two real host installations')
