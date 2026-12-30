/** Use the same workload in separate processes. Pass a checkout of the published
 * version (with installed dependencies) to measure that code instead. */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { setTimeout as pause } from 'node:timers/promises'
import type { ExperienceBook as Book } from '../src/experience.ts'
import type { Store as DB } from '../upstream/src/app/store.ts'

const root = resolve(process.argv[2] || '.')
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
assert(['0.5.1','0.5.2','0.5.3','0.5.4','0.5.5'].includes(version))
const current = version !== '0.5.1'
const load = (path: string) => import(pathToFileURL(join(root, path)).href)
const { ExperienceBook }: { ExperienceBook: typeof Book } = await load('src/experience.ts')
const { Store }: { Store: typeof DB } = await load('upstream/src/app/store.ts')
const { migratePractice } = await load('scripts/state-schema.mjs')
const dir = mkdtempSync(join(tmpdir(), 'spirit-load-'))
const path = join(dir, 'personal.sqlite')
const N = 8192, depth = 160, fullDepth = 24000, concurrency = 32, evidence = 5000
const at = '2026-01-01T00:00:00.000Z'
const name = (i: number) => '条目〈' + i + '〉'
const subject = '本次议题'.repeat(1000) + name(depth - 1) + name(401)
const round = (value: number) => Math.round(value * 1000) / 1000
const ms: Record<string, unknown> = {}
const rss = () => round(process.memoryUsage.rss() / 2 ** 20)
const rssMiB: Record<string, number> = { initial: rss() }
const start = (label: string, fn: () => unknown, repetitions = 1) => {
  const times: number[] = []
  for (let i = 0; i < repetitions; i++) {
    const begin = performance.now()
    fn()
    times.push(performance.now() - begin)
  }
  times.sort((a,b) => a-b)
  ms[label] = repetitions === 1 ? round(times[0]!) :
    { count: repetitions, median: round(times[Math.floor(repetitions / 2)]!), p95: round(times[Math.ceil(.95 * repetitions) - 1]!) }
}
async function timed<T>(label: string, action: () => Promise<T>): Promise<T> {
  let last = performance.now(), max = 0
  const tick = () => {
    const now = performance.now()
    max = Math.max(max, now - last)
    last = now
  }
  const timer = setInterval(tick, 2)
  try {
    await pause(10)
    tick()
    const begin = performance.now()
    const result = await action()
    const elapsed = performance.now() - begin
    tick()
    await pause(10)
    ms[label] = { elapsed: round(elapsed), maxTickGap: round(max) }
    return result
  } finally { clearInterval(timer) }
}
let store!: DB, book!: Book
const open = () => {
  store = new Store(path)
  migratePractice(store.db)
  book = new ExperienceBook(store)
}
function seed(n: number, length: number, prefix: string) {
  store.atomic(() => {
    const memory = store.db.prepare('INSERT INTO spirit_memory VALUES (?,?)')
    const meaning = store.db.prepare('INSERT INTO spirit_meaning VALUES (?,?)')
    for (let i = 0; i < n; i++) {
      const id = prefix + i, basis = i && i < length ? [prefix + (i-1)] : []
      memory.run(id, JSON.stringify({ id, kind: 'fact', state: 'active', ticketId: '', claimId: '', evidenceIds: [],
        statement: '旧记录保留' + i, provenance: { kind: 'model', reference: id, reason: '合成', at },
        ownerConfirmed: false, limits: '', history: [{ action: 'record', at }], createdAt: at, updatedAt: at }))
      meaning.run(id, JSON.stringify({ name: name(i), basis, materials: [] }))
    }
  })
}
const read = () => book.workingMemories(6, [], subject)
const tail = 'm' + (depth - 1)
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const proofs: Record<string, string> = {}
try {
  start('emptyOpen', open)
  start('bulkInsert', () => seed(N, depth, 'm'))
  const task = book.create('t', 'owner', 'initial', 'synthetic', [])
  const values = Array.from({ length: evidence }, (_, i) => ({ id: String(i), at, kind: 'user', reference: 'r' + i, content: '观察'.repeat(100) + i }))
  store.db.prepare("UPDATE spirit_experience SET value=json_set(value,'$.evidence',json(?)) WHERE id=?").run(JSON.stringify(values), task.ticketId)
  store.close()
  const databaseBytes = statSync(path).size
  start('reopen', open)
  start('coldWorking', read)
  const first = read()
  proofs.first = digest(first)
  assert.equal(first[1]!.id, tail)
  start('warmWorking', read, 25)
  start('reproduce', () => book.reproduce(tail), 25)
  start('contextCold', () => book.context('t'))
  start('contextHot', () => book.context('t'), 25)
  assert.equal(book.context('t').totalEvidence, evidence)
  assert.equal(book.get('t').evidence.length, evidence)
  start('affectedCold', () => assert.equal(book.affected('m0', 0, 1).total, depth - 1))
  start('affectedHot', () => book.affected('m0', 0, 1), 5)
  rssMiB.afterLocal = rss()
  if (current) {
    const { matchNames } = await import('../src/selection-kernel.ts')
    const names = Array.from({ length: N }, (_, i) => name(i))
    let compiled: ReturnType<typeof matchNames>
    start('compileDictionary', () => { compiled = matchNames(names) })
    assert(compiled)
    const match = compiled as (subject: string) => string[]
    const js = () => names.filter(n => subject.includes(n))
    assert.deepEqual(match(subject).sort(), js().sort())
    start('literalJS', js, 25)
    start('literalWasm', () => match(subject), 25)
  }
  const reader = current ? new (await import('../src/history-reader.ts')).HistoryReader(book, msg => { throw new Error(msg) }) : undefined
  try {
    const once = async () => reader ? (await reader.read('working', [6, [], subject])).value : read()
    assert.deepEqual(await timed('firstServiceAfterLocal', once), first)
    const burst = await timed('parallelWorking', () => Promise.all(Array.from({ length: concurrency }, once)))
    for (const value of burst) assert.deepEqual(value, first)
    const bytes = await timed('fullArchive', async () => reader ? (await reader.records()).bytes! :
      new TextEncoder().encode(JSON.stringify({ tasks: [], memories: book.memories().filter(m => m.state !== 'forgotten'), reflections: book.reflections() })))
    const history = JSON.parse(new TextDecoder().decode(bytes))
    assert.equal(history.memories.length, N)
    proofs.history = digest(history)
    rssMiB.afterArchive = rss()
    start('acceptUnrelatedAndRead', () => { book.decideMemory('m7000', 'accept'); assert(book.canUse(tail)) })
    start('rejectRootAndRead', () => { book.decideMemory('m0', 'reject'); assert(!book.canUse(tail)) })
    assert(book.canUse('m401'))
    const changed = await timed('firstServiceAfterWrite', once)
    assert.deepEqual(changed, read())
    assert.equal(changed.find(item => item.id === tail)?.usable, false)
    proofs.changed = digest(changed)
    store.close()
    start('restartAfterWrite', open)
    assert.equal(book.canUse(tail), false)
  } finally { await reader?.close() }
  start('deepInsert', () => seed(fullDepth, fullDepth, 'd'))
  let deep: string
  const deepTail = 'd' + (fullDepth - 1)
  try {
    start('deepCold', () => assert(book.canUse(deepTail)))
    start('deepHot', () => assert(book.canUse(deepTail)), 20)
    start('deepRejectAndRecheck', () => { book.decideMemory('d0', 'reject'); assert(!book.canUse(deepTail)) })
    deep = 'ok'
  } catch (e) {
    if (current || !(e instanceof RangeError) || !/stack/i.test(e.message)) throw e
    deep = 'RangeError: stack'
  }
  rssMiB.processPeak = round(process.resourceUsage().maxRSS / 1024)
  console.log(JSON.stringify({ version, node: process.version, sqlite: process.versions.sqlite, N, depth, fullDepth, evidence, concurrency,
    subjectLength: subject.length, databaseBytes, ms, rssMiB, proofs, deep }, null, 2))
} finally {
  try { store?.close() } finally { rmSync(dir, { force: true, recursive: true }) }
}
