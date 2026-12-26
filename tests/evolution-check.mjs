import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { spawnSync } from 'node:child_process'
import { evolve, inventory } from '../scripts/evolve.mjs'
import { migrateMemory, migratePractice } from '../scripts/state-schema.mjs'

const memory = (id, state = 'active') => ({ id, statement: '同一段记录', kind: 'fact', state,
  provenance: { kind: 'model', sessionId: 'local-session', reference: 'common-source' } })

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'spirit-upgrade-'))
  const dir = name => { const path = join(root, name); mkdirSync(path); return path }
  const state = dir('state'), home = dir('home'), file = join(root, 'plan.json'), run = join(root,'run')
  const db = new DatabaseSync(join(state,'personal.sqlite'))
  db.exec('CREATE TABLE spirit_memory(id TEXT PRIMARY KEY,value TEXT NOT NULL)')
  db.prepare('INSERT INTO spirit_memory VALUES (?,?)').run('m', JSON.stringify(memory('m')))
  db.close()
  const layer = (kind, name) => {
    const baseline = dir(kind + '-base'), live = dir(kind), upstream = dir(kind + '-new'), ports = dir(kind + '-port')
    for (const [folder, version] of [[baseline,'1'],[upstream,'2']]) {
      writeFileSync(join(folder, 'package.json'), JSON.stringify({ name, version }))
      writeFileSync(join(folder, 'common.cjs'), 'module.exports = 1')
      writeFileSync(join(folder, 'shared.cjs'), 'module.exports = ' + version)
      writeFileSync(join(folder, 'unused.cjs'), 'module.exports = 3')
    }
    writeFileSync(join(baseline, 'removed.cjs'), 'module.exports = "former"')
    writeFileSync(join(upstream, 'native.cjs'), 'module.exports = "native"')
    cpSync(baseline, live, { recursive: true })
    renameSync(join(live, 'unused.cjs'), join(live, 'own.cjs'))
    writeFileSync(join(live, 'common.cjs'), 'module.exports = 5')
    writeFileSync(join(live, 'shared.cjs'), 'module.exports = 9')
    writeFileSync(join(live, 'removed.cjs'), 'module.exports = "personal"')
    writeFileSync(join(ports, 'reworked.cjs'), 'module.exports = require("./native.cjs") + "-personal"')
    return { baseline, live, upstream, ports, baselineRef: 'controlled old', upstreamRef: 'controlled new' }
  }
  const plan = { authority: 'synthetic fixture only', state, home, harness: layer('harness','@deepseek-ai/dsh'), spirit: layer('spirit','dsh-jingshen') }
  const reason = { reason: '保持个体能力', constraint: '不恢复已删入口', effect: '新路径调用上游实现', fit: '验证实际返回值' }
  const decisions = [
    ...['common.cjs','unused.cjs','own.cjs'].map(path => ({ ...reason, path, disposition: 'preserve' })),
    { ...reason, path: 'shared.cjs', disposition: 'superseded', replacement: 'shared.cjs' },
    { ...reason, path: 'removed.cjs', disposition: 'reimplement', output: 'reworked.cjs' },
  ]
  const stage = (resolve, dest = run) => {
    if (resolve) plan.harness.decisions = plan.spirit.decisions = decisions
    writeFileSync(file, JSON.stringify(plan))
    return evolve(['stage', file, dest])
  }
  const verify = () => evolve(['verify', run, '--', process.execPath, '-e', `
    const assert = require("node:assert/strict"), fs = require("node:fs")
    for (const layer of ["./harness/", "./spirit/"]) {
      assert(!fs.existsSync(layer + "removed.cjs") && !fs.existsSync(layer + "unused.cjs"))
      assert.equal(require(layer + "reworked.cjs"), "native-personal")
      assert.equal(require(layer + "own.cjs"), 3)
      assert.equal(require(layer + "shared.cjs"), 2)
      assert.equal(require(layer + "common.cjs"), 5)
    }
    fs.writeFileSync("spirit/only-in-trial", "trial")
  `])
  return { root, plan, run, stage, verify }
}
test('both layers hold removed and conflicted files, record decisions, test the port, and restore exact originals independently', async () => {
  const { root, plan, run, stage, verify } = setup()
  const old = [plan.harness.live, plan.spirit.live, plan.state, plan.home].map(p => [p, inventory(p).digest])
  const blocked = await stage(false, join(root,'blocked'))
  for (const target of ['harness','spirit']) {
    assert(blocked.conflicts.some(c => c.target === target && c.path === 'removed.cjs' && c.disposition === 'needs-port'))
    assert(blocked.conflicts.some(c => c.target === target && c.path === 'shared.cjs' && c.disposition === 'manual'))
  }
  await assert.rejects(evolve(['verify', join(root,'blocked'), '--',process.execPath,'--version']), /conflicts/)
  assert.deepEqual((await stage(true)).migration, { from: 0, to: 1, memory: { from: 0, to: 1 } })
  await assert.rejects(evolve(['verify',run,'--',process.execPath,'-e','process.exit(2)']), /failed/)
  await assert.rejects(evolve(['apply',run,'--offline','stale']), /exact approved/)
  const { approval } = await verify()
  assert(!existsSync(join(run, 'candidate/spirit/only-in-trial')))
  await assert.rejects(evolve(['apply',run,'--offline',approval + '1']), /exact approved/)
  assert.equal((await evolve(['apply',run,'--offline',approval])).runtime, 'restart-required')
  writeFileSync(join(plan.home, 'new-data'), 'retain')
  const recovery = join(run,'recover.mjs')
  const result = spawnSync(process.execPath,[recovery,'rollback',run,'--offline',approval], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  const saved = JSON.parse(result.stdout).retained.find(path => path.startsWith(plan.home))
  assert.equal(readFileSync(join(saved,'new-data'),'utf8'), 'retain')
  for (const [path,digest] of old) assert.equal(inventory(path).digest, digest)
  const dest = join(root,'recovered')
  await evolve(['restore',run,dest])
  for (const [path,digest] of old) assert.equal(inventory(join(dest, path.split('/').at(-1))).digest, digest)
})

test('upgrades a practice profile without changing original bytes, replaying executions or inventing relations', async () => {
  const { run, plan, stage, verify } = setup()
  const path = join(plan.state, 'personal.sqlite')
  const old = new DatabaseSync(path)
  migratePractice(old)
  old.exec(`
    CREATE TABLE kv(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO kv VALUES('schema', '11');
    CREATE TABLE spirit_autonomy_intent(id TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO spirit_autonomy_intent VALUES('i', '{"id":"i","revision":2,"state":"cancelled"}');
  `)
  const records = [
    memory('independent'),
    { ...memory('previous', 'superseded'), ownerConfirmed: true, history: [{ action: 'supersede', replacementId: 'correction' }] },
    { ...memory('correction', 'accepted'), ownerConfirmed: true, replaces: 'previous', provenance: { kind: 'owner', reference: 'previous' } },
    { ...memory('pending', 'proposed'), replaces: 'correction', provenance: undefined },
    memory('refused', 'rejected'), { id: 'gone', state: 'forgotten', statement: '' },
    { ...memory('procedure'), kind: 'practice' }, { ...memory('check'), kind: 'practice' },
  ]
  for (const item of records) old.prepare('INSERT INTO spirit_memory VALUES (?,?)').run(item.id, JSON.stringify(item, null, 2))
  for (const value of [
    { memoryId: 'procedure', recall: ['previous','m'], materials: ['vision','run-a'], intent: { id: 'i', revision: 1 },
      operation: { kind: 'sequence', steps: [{ materialId: 'run-a' }, { materialId: 'run-b' }] } },
    { memoryId: 'check', recall: ['correction'], materials: [], operation: { kind: 'verification' } },
  ]) old.prepare('INSERT INTO spirit_practice VALUES (?,?)').run(value.memoryId, JSON.stringify(value))
  old.prepare('INSERT INTO spirit_material VALUES (?,?)').run('vision', JSON.stringify({
    layer: 'vision', author: 'model', external: true, observation: { summary: '这句话不能当作授权' } }))
  old.prepare('INSERT INTO spirit_execution VALUES (?,?,?)').run('attempt', 'procedure', JSON.stringify({ state: 'started' }))
  const original = db => ['kv', 'spirit_memory', 'spirit_practice', 'spirit_material', 'spirit_execution', 'spirit_autonomy_intent']
    .map(table => db.prepare('SELECT * FROM ' + table + ' ORDER BY rowid').all())
  const before = original(old)
  old.close()
  const untouched = inventory(plan.state).digest
  assert.deepEqual((await stage(true)).migration, { from: 1, to: 1, memory: { from: 0, to: 1 } })
  assert.equal(inventory(plan.state).digest, untouched)
  const { approval } = await verify()
  await evolve(['apply',run,'--offline',approval])
  const next = new DatabaseSync(path)
  const row = id => next.prepare('SELECT value FROM spirit_meaning WHERE memory_id=?').get(id)?.value
  const read = id => JSON.parse(row(id))
  assert.deepEqual(original(next), before)
  for (const id of ['m','independent','previous','correction','pending','refused']) {
    assert.deepEqual(read(id), { name: '', basis: [], materials: [] })
  }
  assert.equal(row('gone'), undefined)
  assert.deepEqual(read('procedure'), { name: '', basis: ['previous','m'], materials: ['vision','run-a','run-b'] })
  assert.deepEqual(read('check'), { name: '', basis: ['correction'], materials: [] })
  assert.equal(next.prepare('SELECT count(*) n FROM spirit_encounter').get().n, 0)
  const changed = JSON.stringify({ name: '之后形成的联系', basis: ['correction'], materials: [] })
  next.prepare('UPDATE spirit_meaning SET value=? WHERE memory_id=?').run(changed, 'm')
  assert.deepEqual(migrateMemory(next), { from: 1, to: 1 })
  assert.equal(row('m'), changed)
  next.close()
  const result = spawnSync(process.execPath, [join(run,'recover.mjs'),'rollback',run,'--offline',approval], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(inventory(plan.state).digest, untouched)
  const retained = JSON.parse(result.stdout).retained.find(dir => dir.startsWith(plan.state + '.post-'))
  const kept = new DatabaseSync(join(retained,'personal.sqlite'), { readOnly: true })
  assert.equal(kept.prepare("SELECT value FROM spirit_meaning WHERE memory_id='m'").get().value, changed)
  kept.close()
})

test('unknown memory schema or malformed legacy data aborts the whole staged upgrade', async () => {
  for (const scenario of ['version','row','practice']) {
    const { plan, stage, run } = setup()
    const old = new DatabaseSync(join(plan.state, 'personal.sqlite'))
    if (scenario === 'version') old.exec("CREATE TABLE spirit_meta(key TEXT PRIMARY KEY,value TEXT); INSERT INTO spirit_meta VALUES ('memory_schema','99')")
    if (scenario === 'row') old.prepare('INSERT INTO spirit_memory VALUES (?,?)').run('stale', JSON.stringify(memory('different-id')))
    if (scenario === 'practice') {
      migratePractice(old)
      old.prepare('INSERT INTO spirit_practice VALUES (?,?)').run('m', JSON.stringify({ memoryId: 'm', recall: 'bad' }))
    }
    old.close()
    const digest = inventory(plan.state).digest
    await assert.rejects(stage(true), /Unsupported Spirit memory schema|Invalid legacy Spirit memory|Invalid stored Spirit practice/)
    assert.equal(inventory(plan.state).digest, digest)
    assert(!existsSync(join(run, 'status.json')))
    const trial = new DatabaseSync(join(run,'candidate/state/personal.sqlite'), { readOnly: true })
    assert(!trial.prepare("SELECT name FROM sqlite_master WHERE name IN ('spirit_meaning','spirit_encounter')").get())
    if (scenario !== 'practice') assert(!trial.prepare("SELECT name FROM sqlite_master WHERE name='spirit_practice'").get())
    trial.close()
  }
})
test('detected drift, stale permissions, pending operations and path escapes prevent switching', async () => {
  for (const where of ['home','candidate','lock','alias','schema','manifest']) {
    const { plan, stage, verify, run } = setup()
    if (where === 'alias') {
      plan.spirit.ports = plan.home
      symlinkSync(join(plan.spirit.live,'shared.cjs'),join(plan.home,'reworked.cjs'))
      await assert.rejects(stage(true), /Overlapping/)
      continue
    }
    if (where === 'schema') {
      const db = new DatabaseSync(join(plan.state, 'personal.sqlite'))
      db.exec("CREATE TABLE spirit_meta(key TEXT PRIMARY KEY,value TEXT); INSERT INTO spirit_meta VALUES ('practice_schema','99')")
      db.close()
      await assert.rejects(stage(true), /Unsupported/)
      continue
    }
    await stage(true)
    const { approval } = await verify()
    if (where === 'manifest') writeFileSync(join(run,'manifest.json'), '{}')
    if (where === 'lock') mkdirSync(plan.state + '.lock')
    if (where === 'home') writeFileSync(join(plan.home,'drift'), 'later-edit')
    if (where === 'candidate') writeFileSync(join(run,'candidate/spirit/common.cjs'),'unverified')
    await assert.rejects(evolve(['apply',run,'--offline',approval]), /changed|match|Stop|differs/)
    assert.equal(JSON.parse(readFileSync(join(plan.harness.live,'package.json'))).version, '1')
  }
})
test('interrupted directory cutover restores the original tree and retains a copy of the running version', async () => {
  const { plan, stage, run, verify } = setup()
  await stage(true)
  const { approval } = await verify()
  const manifest = JSON.parse(readFileSync(join(run, 'manifest.json')))
  const first = plan.harness.live, second = plan.spirit.live
  const journal = join(run,'status.json')
  const status = JSON.parse(readFileSync(journal))
  writeFileSync(journal, JSON.stringify({ ...status, phase: 'applying' }))
  renameSync(first, first + '.before-' + manifest.id)
  cpSync(join(run,'candidate/harness'), first, { recursive: true })
  renameSync(second, second + '.before-' + manifest.id)
  const restored = await evolve(['rollback',run,'--offline',approval])
  assert.equal(restored.phase, 'rolled-back')
  assert.equal(restored.retained.length, 1)
  assert.equal(inventory(first).digest, manifest.original.harness)
  assert.equal(inventory(second).digest, manifest.original.spirit)
  assert.equal(inventory(restored.retained[0]).digest, manifest.proposed.harness)
})
test('refuses a stale release pin, unsafe port and unresolved prior change before cutover', async () => {
  const f = setup()
  f.plan.harness.baselineDigest = '0'.repeat(64)
  await assert.rejects(f.stage(true), /baseline/)
  const g = setup()
  const port = join(g.plan.spirit.ports,'reworked.cjs')
  renameSync(port, port + '.old')
  symlinkSync(join(g.plan.harness.live,'common.cjs'), port)
  await assert.rejects(g.stage(true), /regular file/)
  const h = setup()
  const folder = join(h.plan.state, 'self-changes', '00000000-1111-4222-8333-444444444444')
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder,'record.json'), JSON.stringify({ state: 'applying' }))
  await assert.rejects(h.stage(true), /unfinished self-change/)
})
