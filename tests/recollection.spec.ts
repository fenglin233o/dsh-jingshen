import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { Store } from '../upstream/src/app/store.ts'
import { ExperienceBook } from '../src/experience.ts'
import { presentMemory } from '../src/recollection.ts'
import { migratePractice } from '../scripts/state-schema.mjs'

const cleanups: (() => void)[] = []
afterEach(() => { for (const cleanup of cleanups.splice(0).reverse()) cleanup() })
const source = () => ({ id: randomUUID(), sessionId: 'owner', text: '模型记录' })
function setup() {
  const root = mkdtempSync(join(tmpdir(), 'recollection-'))
  const store = new Store(join(root, 'personal.sqlite'))
  cleanups.push(() => { store.close(); rmSync(root, { recursive: true, force: true }) })
  migratePractice(store.db)
  const book = new ExperienceBook(store)
  book.create('file', 'owner', 'request-id', '查档', ['核对原文'])
  const object = '馆藏', limits = '本地档案'
  const current = book.frame('file', { object, limits, claims: [
    { statement: '都有原文', evidenceIds: ['request'] }, { statement: '目录可定位', evidenceIds: ['request'] },
  ] })
  const [old, kept] = current.claims.map(c => c.id) as [string, string]
  const all = book.remember('file', { name: object, claimId: old })
  const catalog = book.remember('file', { name: object, claimId: kept })
  const item = book.evidence('file', { kind: 'observation', reference: '目录', content: '一卷只有题录' })
  const contradict = () => book.examine('file', { frame: 1, checks: [{ criterionId: 'criterion-1', outcome: 'unmet',
    evidenceIds: [item.id], reason: '未见原文' }], contradictions: [{ claimId: old, evidenceIds: [item.id], reason: '一卷只有题录' }] })
  const revision = { frame: 1, object, limits, negated: [old], preserved: [kept], reason: '逐卷核实',
    replacements: [{ statement: '只收录部分正文', evidenceIds: [item.id], insteadOf: old }] }
  return { store, book, all, catalog, old, kept, contradict, revision }
}
describe('记忆所凭的根据改变时', () => {
  it('withdraws a task claim before revision, carries a specified revision and never silently rebinds deductions', () => {
    const { store, book, all, catalog, old, contradict, revision } = setup()
    const cite = book.rememberGlobal({ name: '校勘', statement: '逐卷引用正文', basis: [catalog.id, all.id] }, source())
    const further = book.rememberGlobal({ name: '引用', statement: '各卷均可照录', basis: [cite.id] }, source())
    const narrower = book.remember('file', { claimId: old, statement: '另一种解读' })
    expect(book.canUse(further.id)).toBe(true)
    expect(book.dependsOn(further.id, all.id)).toBe(true)
    const raw = () => store.db.prepare('SELECT value FROM spirit_memory WHERE id=?').get(cite.id)?.value
    const saved = raw()
    contradict()
    expect(book.canUse(all.id)).toBe(false)
    expect(book.reproduce(further.id).blockedBy).toEqual([old])
    expect(book.canUse(catalog.id)).toBe(true)
    expect(() => book.remember('file', { claimId: old }, source())).toThrow(/前提/)
    const trial = () => book.revise('file', revision, source())
    expect(() => store.atomic(() => { trial(); throw new Error('rollback') })).toThrow('rollback')
    expect(book.memory(all.id).state).toBe('active')
    expect(book.get('file').frames).toHaveLength(1)
    const revised = trial()
    const present = book.named('馆藏', undefined, 0, 10)
    expect(present.total).toBe(2)
    expect(present.items.find(row => row.replaces === all.id)).toMatchObject({
      usable: true, statement: '只收录部分正文', external: true, ownerConfirmed: false,
      claim: { ticketId: 'file', claimId: revised.claims.at(-1)!.id },
    })
    expect(book.memory(all.id)).toMatchObject({ state: 'superseded', statement: '都有原文' })
    expect(book.memory(narrower.id)).toMatchObject({ state: 'active', meaning: { usable: false } })
    const renewed = present.items.find(row => row.replaces === all.id)!
    expect(book.affected(renewed.id, 0, 1)).toMatchObject({ total: 2, items: [{ id: further.id, usable: false }] })
    expect(book.affected(renewed.id, 1, 1).items[0]?.id).toBe(cite.id)
    expect(raw()).toEqual(saved)
    expect(book.reproduce(further.id).blockedBy).toEqual([all.id])
    expect(JSON.stringify(presentMemory(book.workingMemories(20)))).not.toMatch(/都有原文|逐卷引用正文|各卷均可照录|另一种解读/)
  })

  it('does not infer identity from a single replacement or a matching label', () => {
    const { book, all, catalog, kept, contradict, revision } = setup()
    contradict()
    const replacement = revision.replacements[0]!
    expect(() => book.revise('file', { ...revision, replacements: [{ ...replacement, insteadOf: kept }] })).toThrow(/承接/)
    book.revise('file', { ...revision, replacements: [{ ...replacement, insteadOf: undefined }] })
    expect(book.memory(all.id)).toMatchObject({ state: 'active', meaning: { usable: false } })
    expect(book.named('馆藏', undefined, 0, 5).items.filter(m => m.usable).map(m => m.id)).toEqual([catalog.id])
    expect(book.usableMemories().map(m => m.id)).toEqual([catalog.id])
    expect(book.reproduce(all.id)).not.toHaveProperty('statement')
  })

  it('keeps distinct grounds apart even with identical words, and does not disclose a withdrawn premise in the packet', () => {
    const { store, book, all, catalog } = setup()
    const same = { name: '__proto__', statement: '相同文本' }
    const first = book.rememberGlobal({ ...same, basis: [all.id] }, source())
    const second = book.rememberGlobal({ ...same, basis: [catalog.id] }, source())
    book.decideMemory(all.id, 'forget')
    expect(book.canUse(first.id)).toBe(false)
    expect(book.canUse(second.id)).toBe(true)
    const view = presentMemory(book.workingMemories(6))
    expect(Object.hasOwn(view.byName, '__proto__')).toBe(true)
    expect(view.byName['__proto__']).toEqual([second.id, first.id])
    expect(JSON.stringify(view)).not.toContain(all.statement)
    expect(store.db.prepare('SELECT * FROM spirit_meaning WHERE memory_id=?').get(all.id)).toBeUndefined()
    expect(book.get('file').frames[0]!.claims[0]!.statement).toBe(all.statement)
    expect(() => book.rememberGlobal({ ...same, basis: [all.id], replaces: second.id }, source())).toThrow(/前提/)
    expect(book.canUse(second.id)).toBe(true)
  })

  it('keeps explicit correction independent of model grounds and atomically rejects stale proposals', () => {
    const { book, all, contradict } = setup()
    const fix = book.decideMemory(all.id, 'correct', { statement: '按到馆当天为准' })
    contradict()
    expect(book.canUse(fix.id)).toBe(true)
    const idea = { name: '馆藏', replaces: fix.id, statement: '均能在线阅读' }
    expect(() => book.rememberGlobal(idea, source())).toThrow(/本人/)
    const propose = () => book.rememberGlobal({ ...idea, state: 'proposed' }, source())
    const one = propose(), stale = propose()
    const independent = book.decideMemory(one.id, 'correct', { statement: '到馆或在线均需单独确认' })
    for (const id of [one.id, fix.id]) expect(book.memory(id).history.at(-1)?.replacementId).toBe(independent.id)
    expect(() => book.decideMemory(stale.id, 'correct', { statement: '不适用' })).toThrow(/已改变/)
    expect(book.named('馆藏', undefined, 0, 10).items.filter(m => m.source === 'owner').map(m => m.id)).toEqual([independent.id])
    expect(book.memory(independent.id)).toMatchObject({ claimId: '', limits: '', evidenceIds: [], ticketId: '' })
  })

  it('does not accept invented or missing sources and can recover an independent judgment', () => {
    const { store, book } = setup()
    expect(() => book.rememberGlobal({ statement: '伪造', findings: [randomUUID()] }, source())).toThrow(/判断/)
    expect(() => book.rememberGlobal({ statement: '伪造', materials: [randomUUID()] }, source())).toThrow(/观察/)
    const id = randomUUID()
    store.db.prepare('INSERT INTO spirit_material VALUES(?,?)').run(id, JSON.stringify({ id, layer: 'vision', external: true, author: 'model' }))
    const seen = book.rememberGlobal({ statement: '材料所见', materials: [id] }, source())
    expect(book.reproduce(seen.id)).toMatchObject({ usable: true, source: 'model', external: true, ownerConfirmed: false })
    store.db.prepare('DELETE FROM spirit_material WHERE id=?').run(id)
    expect(book.canUse(seen.id)).toBe(false)
    expect(book.decideMemory(seen.id, 'correct', { statement: '本人改正' }).meaning).toMatchObject({ usable: true, external: false })
  })
})
