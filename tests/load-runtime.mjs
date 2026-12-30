#!/usr/bin/env node
/** node tests/load-runtime.mjs RC1_RUNTIME CANDIDATE_TGZ FRESH_SCRATCH
 * End-to-end localhost protocol checks from one authenticated Web session.
 * Only data seeding runs offline. No timings are used to decide correctness. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { isolatedProfile } from './profile-upgrade.mjs'

const [runtime, archive, root] = process.argv.slice(2).map(arg => resolve(arg))
assert(root, 'Supply the installed CLI directory, candidate tarball and a new test directory')
assert.equal(JSON.parse(readFileSync(join(runtime, 'node_modules/@deepseek-ai/dsh/package.json'))).version, '0.4.0-rc.2')
const { state, install, boot } = isolatedProfile(root)
const candidate = join(root, 'dsh-jingshen-0.5.5.tgz')
cpSync(archive, candidate)
const size = 8192, depth = size / 2
const id = n => '00000000-0000-4000-8000-' + n.toString(16).padStart(12, '0')
const name = n => n === depth - 1 ? '校对' : '档案' + String(n).padStart(5, '0')
const statement = n => '该项可查阅，记录号为' + n
const basis = n => n === 0 || n === depth ? [] : [id(n < depth ? n - 1 : depth + Math.floor((n - depth - 1) / 2))]
const report = { system: process.platform, node: process.version, sqlite: process.versions.sqlite,
  archiveSha256: createHash('sha256').update(readFileSync(candidate)).digest('hex'),
  scope: 'One disposable login on loopback. Scripted inference. Response timings include client scheduling and reading all bytes.',
  records: size, dependentChain: depth, independentTree: size - depth, timings: {}, boots: [] }
const directory = join(state, 'personal.sqlite')
const round = n => Number(n.toFixed(2))
const samples = new Map()
function observe(group, ms, bytes) {
  const observations = samples.get(group) ?? []
  observations.push({ ms, bytes })
  samples.set(group, observations)
}

await install(runtime, candidate)
report.boots.push(await boot('initialize', runtime, async ({ initial }) => {
  assert.deepEqual(initial.memories, [])
  assert(initial.viewVersion)
}))

// The previous process has exited. Use its schema, indexes and triggers to
// import synthetic history in a single transaction. No production files.
const db = new DatabaseSync(directory)
try {
  const m = db.prepare('INSERT INTO spirit_memory VALUES (?,?)')
  const g = db.prepare('INSERT INTO spirit_meaning VALUES (?,?)')
  db.exec('BEGIN IMMEDIATE')
  for (let n = 0; n < size; n++) {
    const at = new Date(Date.UTC(2026, 0, 1) + n * 1000).toISOString()
    m.run(id(n), JSON.stringify({ id: id(n), kind: 'fact', statement: statement(n), ticketId: '', claimId: '', evidenceIds: [],
      state: 'active', limits: '合成资料', ownerConfirmed: false, history: [{ action: 'record', at }],
      provenance: { kind: 'model', reference: 'fixture-' + n, reason: '隔离负载测试', at }, createdAt: at, updatedAt: at }))
    g.run(id(n), JSON.stringify({ name: name(n), basis: basis(n), materials: [] }))
  }
  db.exec('COMMIT')
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
} finally { db.close() }

const parallel = (count, run) => Promise.all(Array.from({ length: count }, (_, i) => run(i)))
let replacement
function validate(records, changed) {
  assert.equal(records.length, size + Number(changed))
  const byId = new Map(records.map(m => [m.id, m]))
  assert.equal(byId.size, records.length)
  for (let n = 0; n < size; n++) {
    const item = byId.get(id(n))
    const invalid = changed && n < depth
    assert.equal(item.statement, statement(n))
    assert.equal(item.meaning.name, name(n))
    assert.deepEqual(item.meaning.basis, basis(n))
    assert.equal(item.meaning.usable, !invalid)
    assert.deepEqual(item.meaning.blockedBy, invalid ? [id(0)] : [])
    assert.equal(item.state, changed && n === 0 ? 'superseded' : 'active')
  }
  if (changed) {
    const fixed = byId.get(byId.get(id(0)).history.at(-1).replacementId)
    assert(fixed.meaning.usable && fixed.ownerConfirmed && fixed.replaces === id(0))
    assert.equal(fixed.provenance.kind, 'owner')
    if (replacement) assert.equal(fixed.id, replacement.id)
  }
}

report.boots.push(await boot('load', runtime, async ({ initial, main, origin, cookie, app, invoke, ask, request }) => {
  validate(initial.memories, false)
  const original = initial.viewVersion
  assert(original)
  const read = async (group, route, known) => {
    const started = performance.now()
    const response = await fetch(origin + app + route, {
      headers: { cookie, 'x-personal-spirit': '1', ...(known ? { 'X-Spirit-View': known } : {}) },
      redirect: 'manual', signal: AbortSignal.timeout(45_000) })
    const data = await response.arrayBuffer()
    observe(group, performance.now() - started, data.byteLength)
    assert.equal(response.status, 200, group + ' failed')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const body = JSON.parse(Buffer.from(data).toString('utf8'))
    if (route === '/export') {
      assert.equal(body.format, 'spirit-export-v2')
      assert.equal(body.mainId, main)
      assert.match(response.headers.get('content-disposition'), /attachment/)
      return body.state
    }
    return body
  }
  const verify = (body, stamp) => {
    assert.equal(body.mainId, main)
    assert.equal(body.permissions.mode, 'ask')
    assert.equal(body.viewVersion, stamp)
  }
  const conditional = async (stamp, title) => {
    const body = await read('conditional', '/state', stamp)
    verify(body, stamp)
    assert.equal(body.unchanged, true)
    for (const field of ['memories', 'tasks', 'reflections']) assert(!Object.hasOwn(body, field))
    assert(body.intentions.some(entry => entry.title === title))
  }
  const whole = async (group, route, stamp, known) => {
    const body = await read(group, route, known)
    assert(!body.unchanged)
    if (stamp) verify(body, stamp)
    const changed = body.viewVersion !== original
    validate(body.memories, changed)
    return changed
  }
  const unauthorized = async (route, headers) => {
    const response = await fetch(origin + app + route, { headers: { 'X-Spirit-View': original, ...headers },
      signal: AbortSignal.timeout(10_000), redirect: 'manual' })
    const text = await response.text()
    assert([401, 403].includes(response.status))
    assert(!text.includes(statement(0)) && !text.includes(original))
    return response.status
  }

  const tail = await invoke('jingshen_read', { action: 'meaning', memoryId: id(depth - 1), limit: 2 })
  assert.equal(tail.meaning.statement, statement(depth - 1))
  await ask(statement(depth - 1))
  const title = '复核本次迁移的原始记录'
  await invoke('jingshen_intent', { statement: title, reason: '验证面板在未改变档案时仍可显示新意向', state: 'waiting' })
  await conditional(original, title)
  const count = 48
  const [denied] = await Promise.all([
    Promise.all([
      unauthorized('/state', { 'x-personal-spirit': '1' }), unauthorized('/export', { 'x-personal-spirit': '1' }),
      unauthorized('/state', { cookie }), unauthorized('/export', { cookie, 'x-personal-spirit': '1', origin: 'https://other.invalid' }),
    ]),
    parallel(count, () => conditional(original, title)),
    parallel(4, i => i < 2 ? whole('state', '/state', original) : whole('export', '/export', original, original)),
  ])
  report.concurrent = { conditional: count, full: 2, exports: 2, accessDenied: denied, liveTitleUpdated: true }

  // An in-flight read may see either committed snapshot. Never accept a mixed
  // graph, or a pre-correction result for a request started after acknowledgement.
  const readers = parallel(4, i => whole('overlap', i % 2 ? '/export' : '/state'))
  await delay(5)
  const start = performance.now()
  replacement = await request('/memory', { id: id(0), action: 'correct', correction: { statement: '仅可在馆内核对' } })
  report.correctionMs = round(performance.now() - start)
  assert.equal(replacement.replaces, id(0))
  const outcomes = await readers
  report.overlap = { before: outcomes.filter(v => !v).length, after: outcomes.filter(Boolean).length }
  const fresh = await read('invalidated', '/state', original)
  const current = fresh.viewVersion
  assert(current && current !== original && !fresh.unchanged)
  validate(fresh.memories, true)
  await Promise.all([
    parallel(4, i => i < 2 ? whole('invalidated', '/state', current, original) : whole('export', '/export', current, original)),
    parallel(count, () => conditional(current, title)),
  ])
  const changed = await invoke('jingshen_read', { action: 'meaning', memoryId: replacement.id, limit: 2 })
  assert.equal(changed.affected.total, depth - 1)
  assert.equal(changed.affected.items[0].id, id(depth - 1))
  assert.equal(changed.affected.items[0].usable, false)
  const blocked = await invoke('jingshen_read', { action: 'meaning', memoryId: id(depth - 1), limit: 1 })
  assert.equal(blocked.meaning.usable, false)
  assert(!Object.hasOwn(blocked.meaning, 'statement'))
  await ask('依据已改变，不能沿用')
  await ask(statement(size - 1), name(size - 1))
  const entry = (await invoke('jingshen_reflect', { new: '本次已校验' })).reflection
  const archive = await read('invalidated', '/state', current)
  assert(archive.viewVersion !== current && archive.reflections.some(item => item.id === entry.id))
  validate(archive.memories, true)
  report.afterCommit = { affected: changed.affected.total, unaffected: size - depth, currentViews: count,
    oldStampReplaced: true, chatAndNativeAgree: true, reflectionInvalidated: true }
}))

for (const [group, observations] of samples) {
  const latency = observations.map(item => item.ms).sort((a, b) => a - b)
  const bytes = observations.map(item => item.bytes)
  const p = percentile => round(latency[Math.ceil(latency.length * percentile) - 1])
  report.timings[group] = { count: observations.length, p50Ms: p(.5), p95Ms: p(.95), maxMs: p(1),
    minBytes: Math.min(...bytes), maxBytes: Math.max(...bytes) }
}
const check = new DatabaseSync(directory, { readOnly: true })
try {
  assert.equal(check.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.equal(check.prepare('SELECT count(*) AS n FROM spirit_memory').get().n, size + 1)
} finally { check.close() }
writeFileSync(join(root, 'report.json'), JSON.stringify(report, null, 2) + '\n')
console.log('PASS', size, 'records,', report.afterCommit.affected, 'dependent judgments, complete and conditional HTTP views')
