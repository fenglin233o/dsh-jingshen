import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Store } from '../upstream/src/app/store.ts'
import { migratePractice } from '../scripts/state-schema.mjs'
import { ExperienceBook } from '../src/experience.ts'
import { Recollection } from '../src/recollection.ts'
import { projectionChanges, projectionStamp, readSnapshot } from '../src/projection-log.ts'
import { withProjection } from '../src/projection.ts'

const cleanups: (() => void)[] = []
afterEach(() => {
  vi.restoreAllMocks()
  for (const close of cleanups.splice(0).reverse()) close()
})
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'spirit-projection-'))
  const file = join(dir, 'personal.sqlite')
  const store = new Store(file)
  cleanups.push(() => { store.close(); rmSync(dir, { recursive: true, force: true }) })
  const open = (readOnly = false) => {
    const db = new DatabaseSync(file, { readOnly })
    cleanups.push(() => db.close())
    return db
  }
  const reader = () => {
    const db = open(true)
    db.exec('PRAGMA query_only=ON')
    return new ExperienceBook({ db, atomic() { throw new Error('reader attempted a write') } }, Infinity, { readOnly: true })
  }
  migratePractice(store.db)
  return { store, db: store.db, reader, open }
}
const source = () => ({ sessionId: 'owner', id: randomUUID(), text: '受控记录' })
function family() {
  const f = fixture(), { store } = f
  const book = store.atomic(() => new ExperienceBook(store))
  const root = book.rememberGlobal({ name: '来源', statement: '原文可查' }, source())
  const child = book.rememberGlobal({ name: '校对', statement: '可以引用', basis: [root.id] }, source())
  const other = book.rememberGlobal({ name: '来源', statement: '另一份记录' }, source())
  return { ...f, book, root: root.id, child: child.id, other: other.id }
}
function setState(db: DatabaseSync, id: string, state: string) {
  db.prepare("UPDATE spirit_memory SET value=json_set(value,'$.state',?) WHERE id=?").run(state, id)
}
function encounter(db: DatabaseSync, memory: string, condition: string, observed: 'met' | 'counter') {
  const id = randomUUID()
  db.prepare("INSERT INTO spirit_material VALUES (?,'{}')").run(id)
  db.prepare('INSERT INTO spirit_encounter VALUES (?,?,?)').run(id, memory, JSON.stringify({ materialId: id, condition, observed }))
  return id
}

describe('事务内的记忆投影', () => {
  it('removes a displaced encounter from its previous owner after UPDATE OR REPLACE', () => {
    const { db, book, reader, root, other, child } = family()
    db.exec('PRAGMA recursive_triggers=OFF')
    const a = encounter(db, root, '纸本', 'counter')
    const b = encounter(db, other, '胶片', 'counter')
    const finding = book.rememberGlobal({ statement: '该卷缺页', findings: [b] }, source())
    const ro = reader()
    expect(ro.canUse(other)).toBe(false)
    expect(ro.affected(other, 0, 10).total).toBe(1)
    db.prepare("UPDATE OR REPLACE spirit_encounter SET id=?,value=json_set(value,'$.materialId',?) WHERE id=?").run(b, b, a)
    expect(ro.canUse(other)).toBe(true)
    expect(book.canUse(other)).toBe(true)
    expect(ro.canUse(child)).toBe(false)
    expect(ro.affected(other, 0, 10).total).toBe(0)
    expect(ro.affected(root, 0, 10).total).toBe(2)
    expect(ro.reproduce(finding.id).observations).toMatchObject([{ memoryId: root, condition: '纸本' }])
  })

  it('tracks every displaced key even when a bulk import explicitly reuses a rowid', () => {
    const { store, db } = fixture()
    new ExperienceBook(store)
    db.exec('PRAGMA recursive_triggers=OFF')
    for (const kind of ['memory', 'meaning', 'encounter', 'material', 'experience', 'practice', 'reflection', 'ticket'] as const) {
      const table = kind === 'ticket' ? kind : 'spirit_' + kind
      const key = kind === 'meaning' || kind === 'practice' ? 'memory_id' : 'id'
      const row = (pos: number, id: string) => kind === 'encounter' ? `(${pos},'${id}','${id}','{}')` : `(${pos},'${id}','{}')`
      const columns = kind === 'encounter' ? 'rowid,id,memory_id,value' : 'rowid,' + key + ',value'
      const insert = `INSERT OR REPLACE INTO ${table}(${columns}) VALUES`
      db.exec(insert + [row(1, 'a'), row(2, 'b'), row(3, 'c')].join(','))
      const check = (sql: string, ids: string[]) => {
        const before = projectionStamp(db)
        db.exec(sql)
        expect(projectionChanges(db, before).changes?.get(kind)).toEqual(new Set(ids))
      }
      check(insert + row(2, 'd'), ['d', 'b'])
      check(`UPDATE OR REPLACE ${table} SET rowid=1 WHERE rowid=3`, ['a', 'c'])
      check(`UPDATE OR REPLACE ${table} SET ${key}='d' WHERE rowid=1`, ['c', 'd'])
    }
  })

  it('bulk reads the same complete task histories as the individual archive entry points', () => {
    const { book, reader, db } = family()
    for (const id of ['a', 'b', 'c']) {
      book.create(id, 'owner', 'request-' + id, '保存原文', [])
      book.reflect(id, { new: '档案' + id })
      book.complete(id, '完成' + id)
    }
    book.reflect('a', { new: '补注' })
    book.reflect(undefined, { new: '全局记录' }, source())
    db.exec("UPDATE spirit_experience SET value=json_remove(value,'$.source','$.requests','$.results') WHERE id='b'")
    const ro = reader()
    readSnapshot(ro.store.db, () => {
      const ids = ['b', 'a'], reflections = ro.reflections()
      const expected = ids.map(id => ro.get(id))
      const prepare = vi.spyOn(ro.store.db, 'prepare')
      expect(ro.archivedExperiences(ids, reflections)).toEqual(expected)
      expect(prepare).toHaveBeenCalledTimes(1)
      expect(() => ro.archivedExperiences(['missing'], reflections)).toThrow(/经验记录/)
    })
  })

  it('tracks archive ids independently of the dependency graph, including old Engine ticket writes', () => {
    const { book, reader, db, child } = family()
    const ro = reader(), before = projectionStamp(ro.store.db)
    const prior = withProjection(ro.store.db, view => view.read(child))
    const reflection = book.reflect(undefined, { new: '归档文字' }, source())
    db.exec(`INSERT INTO ticket VALUES('dispatch', '{"title":"工作项"}')`)
    const { stamp, changes } = projectionChanges(ro.store.db, before)
    expect(changes).toEqual(new Map([['reflection', new Set([reflection.id])], ['ticket', new Set(['dispatch'])]]))
    expect(withProjection(ro.store.db, view => view.read(child))).toBe(prior)
    db.exec("UPDATE ticket SET id='archived' WHERE id='dispatch'; DELETE FROM spirit_reflection")
    const modified = projectionChanges(ro.store.db, stamp)
    expect(modified.changes?.get('ticket')).toEqual(new Set(['dispatch', 'archived']))
    expect(modified.changes?.get('reflection')).toEqual(new Set([reflection.id]))
    expect(withProjection(ro.store.db, view => view.read(child))).toBe(prior)
    const rows = db.prepare('SELECT * FROM spirit_projection_v1').all()
    expect(JSON.stringify(rows)).not.toMatch(/归档文字|工作项|原文可查/)
  })

  it('uses one WAL snapshot across connections, then sees direct SQL and a replacement of the actual basis', () => {
    const { reader, open, root, child, other, book } = family()
    const ro = reader(), db = ro.store.db, writer = open()
    const start = projectionStamp(db)
    expect(start).toBeTruthy()
    writer.exec("INSERT INTO kv VALUES('unrelated','1')")
    expect(projectionStamp(db)).toBe(start)
    readSnapshot(db, () => {
      expect(ro.reproduce(child).usable).toBe(true)
      setState(writer, root, 'rejected')
      expect(ro.canUse(child)).toBe(true)
      expect(projectionStamp(db)).toBe(start)
    })
    expect(ro.reproduce(child).blockedBy).toEqual([root])
    expect(ro.affected(root, 0, 1).items[0]).toMatchObject({ id: child, usable: false })
    expect(book.canUse(child)).toBe(false)
    writer.prepare("UPDATE spirit_meaning SET value=json_set(value,'$.basis',json_array(?)) WHERE memory_id=?").run(other, child)
    expect(ro.dependsOn(child, root)).toBe(false)
    expect(ro.dependsOn(child, other)).toBe(true)
    expect(ro.affected(root, 0, 1).total).toBe(0)
    expect(ro.affected(other, 0, 1).items).toMatchObject([{ id: child, usable: true }])
    expect(book.reproduce(child).statement).toBe('可以引用')
    expect(() => db.exec('DELETE FROM spirit_memory')).toThrow()
  })

  it('detects both rollback and rollback followed by reuse of a sequence number inside nested Engine savepoints', () => {
    const { store, db, root, child, other, book, reader } = family()
    const ro = reader()
    let rolledBack = ''
    expect(() => store.atomic(() => {
      expect(() => store.atomic(() => {
        setState(db, root, 'rejected')
        rolledBack = projectionStamp(db)
        expect(book.canUse(child)).toBe(false)
        expect(ro.canUse(child)).toBe(true)
        expect(book.workingMemories(5).find(m => m.id === child)).not.toHaveProperty('statement')
        throw new Error('inner')
      })).toThrow('inner')
      setState(db, other, 'rejected')
      expect(projectionChanges(db, rolledBack).changes).toBeNull()
      expect(book.canUse(other)).toBe(false)
      expect(book.reproduce(child).statement).toBe('可以引用')
      expect(book.workingMemories(5).find(m => m.id === child)).toMatchObject({ statement: '可以引用' })
      throw new Error('outer')
    })).toThrow('outer')
    expect(book.canUse(other)).toBe(true)
    expect(book.canUse(child)).toBe(true)
    expect(db.isTransaction).toBe(false)
  })

  it('fails closed on cycles and missing links, then adopts repaired links without changing original memories', () => {
    const { db, root, child, other, book } = family()
    const raw = () => db.prepare('SELECT value FROM spirit_memory ORDER BY rowid').all()
    const original = raw()
    const setBases = db.prepare("UPDATE spirit_meaning SET value=json_set(value,'$.basis',json_array(?)) WHERE memory_id=?")
    setBases.run(child, root)
    expect(book.canUse(child)).toBe(false)
    expect(book.canUse(root)).toBe(false)
    expect(book.dependsOn(root, other)).toBe(false)
    expect(book.affected(root, 0, 10).total).toBe(1)
    setBases.run('missing', root)
    expect(book.reproduce(child).blockedBy).toEqual(['missing'])
    setBases.run(other, root)
    expect(book.canUse(child)).toBe(true)
    expect(book.affected(other, 0, 10).total).toBe(2)
    expect(raw()).toEqual(original)
  })

  it('traces a finding to its actual encounter across conflicts, missing materials, REPLACE and owner withdrawal', () => {
    const { db, book, root, child, other } = family()
    encounter(db, root, '纸本', 'met')
    const counter = encounter(db, root, '胶片', 'counter')
    const next = book.rememberGlobal({ name: '例外', statement: '该卷缺页', findings: [counter] }, source())
    const finding = book.reproduce(next.id).observations![0]!
    finding.name = 'polluted'
    book.workingMemories(1, [next.id])[0]!.observations![0]!.condition = 'polluted'
    expect(book.reproduce(next.id).observations).toMatchObject([{ name: '来源', condition: '胶片', observed: 'counter' }])
    expect(book.canUse(child)).toBe(false)
    expect(book.canUse(child, '纸本')).toBe(true)
    expect(book.affected(root, 0, 10).total).toBe(2)
    const conflict = encounter(db, root, '胶片', 'met')
    expect(book.canUse(next.id)).toBe(false)
    db.prepare('DELETE FROM spirit_encounter WHERE id=?').run(conflict)
    expect(book.canUse(next.id)).toBe(true)
    db.prepare('DELETE FROM spirit_material WHERE id=?').run(counter)
    expect(book.canUse(next.id)).toBe(false)
    expect(book.canUse(child, '纸本')).toBe(false)
    db.prepare("INSERT INTO spirit_material VALUES (?,'{}')").run(counter)
    const value = db.prepare('SELECT value FROM spirit_encounter WHERE id=?').get(counter)!.value!
    db.prepare('INSERT OR REPLACE INTO spirit_encounter VALUES (?,?,?)').run(counter, other, value)
    expect(book.dependsOn(next.id, root)).toBe(false)
    expect(book.dependsOn(next.id, other)).toBe(true)
    expect(book.affected(other, 0, 10).items).toMatchObject([{ id: next.id, usable: true }])
    expect(book.canUse(child)).toBe(true)
    book.decideMemory(other, 'forget')
    expect(book.dependsOn(next.id, other)).toBe(false)
    expect(book.canUse(next.id)).toBe(false)
    expect(book.workingMemories(0)).toEqual([])
  })

  it('keeps cached histories, grounds and inherited conditions private to the connection', () => {
    const { book, db, root, child } = family()
    encounter(db, root, '原卷', 'met')
    encounter(db, root, '缩印', 'counter')
    const exported = book.memory(child)
    exported.provenance.kind = 'owner'
    exported.history.length = 0
    exported.meaning!.basis.length = 0
    exported.meaning!.cases[1]!.outcome = 'met'
    book.reproduce(child).cases[0]!.materialIds.length = 0
    book.memoryPage(0, 3).items.find(item => item.id === root)!.meaning!.cases.length = 0
    book.named('校对', undefined, 0, 1).items[0]!.basis.length = 0
    book.affected(root, 0, 2).items[0]!.blockedBy.length = 0
    expect(book.canUse(child, '缩印')).toBe(false)
    expect(book.memory(child)).toMatchObject({ history: [{ action: 'record' }], provenance: { kind: 'model' },
      meaning: { basis: [root], blockedBy: [root], cases: [{ outcome: 'met' }, { outcome: 'counter' }] } })
    expect(book.reproduce(child).cases[0]!.materialIds).toHaveLength(1)
    const revised = book.decideMemory(root, 'correct', { statement: '本人纠正' })
    const final = book.decideMemory(revised.id, 'correct', { statement: '再次纠正' })
    expect(book.affected(final.id, 0, 2).items).toMatchObject([{ id: child, blockedBy: [root] }])
    expect(book.dependsOn(child, final.id)).toBe(false)
  })

  it('isolates task changes by current claim and evidence, separately observing journal entries and rollback', () => {
    const { book, db, store, reader } = family()
    book.create('task', 'owner', 'r', '查阅', [])
    const frame = book.frame('task', { object: '目录', limits: '限纸本',
      claims: ['均有全文', '可查标题'].map(statement => ({ statement, evidenceIds: ['request'] })) })
    const a = book.remember('task', { claimId: frame.claims[0]!.id })
    const b = book.remember('task', { claimId: frame.claims[1]!.id })
    const reference = (id: string) => withProjection(db, view => view.read(id))
    const initialA = reference(a.id), initialB = reference(b.id)
    const ro = reader()
    const before = ro.context('task')
    before.current!.claims[0]!.statement = '污染'
    expect(ro.context('task').current!.claims[0]!.statement).toBe('均有全文')
    book.reflect('task', { new: '查到题录' })
    expect(ro.context('task').reflections[0]!.new).toBe('查到题录')
    const evidence = book.evidence('task', { kind: 'tool', content: '一卷仅有标题', reference: '目录页' })
    expect(reference(a.id)).toBe(initialA)
    expect(reference(b.id)).toBe(initialB)
    expect(ro.context('task').totalEvidence).toBe(2)
    book.examine('task', { frame: 1, checks: [], contradictions: [
      { claimId: a.claimId, evidenceIds: [evidence.id], reason: '并非所有卷均有全文' },
    ] })
    expect(book.canUse(a.id)).toBe(false)
    expect(reference(a.id)).not.toBe(initialA)
    expect(reference(b.id)).toBe(initialB)
    expect(() => store.atomic(() => {
      book.userEvidence('task', 'new', '改查线上')
      expect(book.context('task').round).toBe(2)
      expect(ro.context('task').round).toBe(1)
      throw new Error('undo')
    })).toThrow('undo')
    expect(book.context('task').round).toBe(1)
    expect(book.get('task').reflections).toHaveLength(1)
    db.exec("UPDATE spirit_experience SET value=json_set(value,'$.evidence[0].kind','observation') WHERE id='task'")
    expect(book.reproduce(b.id).external).toBe(true)
    db.exec("UPDATE spirit_experience SET value=json_remove(value,'$.evidence[0]') WHERE id='task'")
    expect(book.reproduce(b.id).blockedBy).toEqual(['request'])
  })

  it('reads the old schema without installing anything, then recovers from eviction and a missing trigger', () => {
    const { store, reader, db } = fixture()
    new Recollection(store)
    const state = { id: 'old', state: 'active', ticketId: '', claimId: '', evidenceIds: [], statement: '旧记录' }
    db.prepare('INSERT INTO spirit_memory VALUES (?,?)').run('old', JSON.stringify(state))
    db.prepare('INSERT INTO spirit_meaning VALUES (?,?)').run('old', JSON.stringify({ name: '', basis: [], materials: [] }))
    const ro = reader()
    expect(ro.canUse('old')).toBe(true)
    expect(projectionStamp(ro.store.db)).toBe('')
    setState(db, 'old', 'rejected')
    expect(ro.canUse('old')).toBe(false)
    const book = new ExperienceBook(store)
    const start = projectionStamp(db)
    expect(start).toBeTruthy()
    expect(ro.canUse('old')).toBe(false)
    setState(db, 'old', 'active')
    db.exec(`WITH RECURSIVE a(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM a WHERE i<4097)
      INSERT INTO spirit_material SELECT 'm'||i,'{}' FROM a`)
    expect(projectionChanges(db, start).changes).toBeNull()
    expect(ro.canUse('old')).toBe(true)
    expect(db.prepare('SELECT count(*) AS n FROM spirit_projection_v1').get()?.n).toBe(4096)
    db.exec('DROP TRIGGER spirit_projection_v1_memory_UPDATE')
    setState(db, 'old', 'rejected')
    expect(projectionStamp(ro.store.db)).toBe('')
    expect(ro.canUse('old')).toBe(false)
    expect(book.canUse('old')).toBe(false)
    expect(projectionStamp(ro.store.db)).toBeTruthy()
    expect(book.memory('old')).toMatchObject({ provenance: { kind: 'model' }, ownerConfirmed: false })
  })

  it('loads a deep dependency chain in batches, invalidates only descendants and avoids a recursive host stack', () => {
    const { db, store, reader } = fixture()
    new ExperienceBook(store)
    const size = 12_000
    store.atomic(() => {
      const memory = db.prepare('INSERT INTO spirit_memory VALUES (?,?)')
      const ground = db.prepare('INSERT INTO spirit_meaning VALUES (?,?)')
      for (let i = 0; i < size; i++) {
        const id = 'm' + i
        memory.run(id, JSON.stringify({ id, state: 'active', ticketId: '', claimId: '', evidenceIds: [], statement: '链' + i }))
        ground.run(id, JSON.stringify({ name: '链', basis: i ? ['m' + (i - 1)] : [], materials: [] }))
      }
    })
    const ro = reader(), tail = 'm' + (size - 1)
    const prepare = vi.spyOn(ro.store.db, 'prepare')
    expect(ro.canUse(tail)).toBe(true)
    expect(prepare.mock.calls.length).toBeLessThan(20)
    const rootBefore = withProjection(ro.store.db, view => view.read('m0'))
    expect(ro.dependsOn(tail, 'm0')).toBe(true)
    expect(ro.affected('m0', 0, 1)).toMatchObject({ total: size - 1, items: [{ id: tail }] })
    prepare.mockClear()
    setState(db, 'm11990', 'rejected')
    expect(ro.reproduce(tail).blockedBy).toEqual(['m11990'])
    expect(withProjection(ro.store.db, view => view.read('m0'))).toBe(rootBefore)
    expect(prepare.mock.calls.length).toBeLessThan(10)
    setState(db, 'm11990', 'active')
    setState(db, 'm0', 'rejected')
    expect(ro.reproduce(tail).blockedBy).toEqual(['m0'])
    expect(ro.workingMemories(1, [tail])[0]).not.toHaveProperty('statement')
  }, 20_000)
})
