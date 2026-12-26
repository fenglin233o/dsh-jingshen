import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it, vi } from 'vitest'
import { Store } from '../upstream/src/app/store.ts'
import { migratePractice } from '../scripts/state-schema.mjs'
import { ExperienceBook } from '../src/experience.ts'
import { HistoryReader } from '../src/history-reader.ts'
import { matchNames } from '../src/selection-kernel.ts'
import { orderedMemories } from '../src/selection.ts'
import { isClaude, requireSupportedModel } from '../src/model-policy.ts'

async function use(run: (book: ExperienceBook, reader: HistoryReader) => unknown) {
  const path = mkdtempSync(join(tmpdir(), 'spirit-reader-'))
  const store = new Store(join(path, 'personal.sqlite'))
  migratePractice(store.db)
  const book = new ExperienceBook(store), warning = vi.fn()
  const reader = new HistoryReader(book, warning)
  try {
    await run(book, reader)
    expect(warning).not.toHaveBeenCalled()
  } finally {
    await reader.close()
    store.close()
    rmSync(path, { recursive: true, force: true })
  }
}
const source = (id: string) => ({ id, sessionId: 'owner', text: '测试原文' })

describe('literal priority independent of judgment', () => {
  it('returns all overlapping UTF-8 patterns exactly once and clears results across calls', () => {
    const names = ['甲乙', '乙', '甲乙丙', '乙丙', '丙', '🐟', '鱼🐟', '🐟🐟', 'A', 'a', 'é', 'é', 'x\0y',
      ...Array.from({ length: 500 }, (_, i) => '项' + i)]
    const match = matchNames(names)
    expect(match).toBeTypeOf('function')
    for (const text of ['甲乙丙项15项190项200', '🐟鱼🐟🐟A🐟项20', '', 'éx\0y', '甲乙乙', '项1'.repeat(2500), '乙丙']) {
      expect(match!(text).sort()).toEqual(names.filter(n => text.includes(n)).sort())
    }
    expect(matchNames(names, () => { throw new Error('disabled') })).toBeUndefined()
    expect(matchNames(['x'.repeat(2_000_001)])).toBeUndefined()
  })
  it('matches the prior SQL order for pins, duplicates, additions, rollback, confirmation and forgetting', () => use(book => {
    const db = book.store.db
    const add = (index: number) => book.rememberGlobal({ name: index % 13 ? '名' + index : '🐟', statement: String(index) }, source(String(index)))
    const records = book.store.atomic(() => Array.from({ length: 320 }, (_, i) => add(i)))
    const pins = [records[77]!.id, records[13]!.id, 'missing']
    const subject = '名1名123名333🐟'
    const compare = () => {
      const ids = db.prepare(`SELECT m.id FROM spirit_memory m JOIN spirit_meaning g ON g.memory_id=m.id
        WHERE m.value->>'$.state' IN ('active','accepted') AND m.id NOT IN (SELECT memory_id FROM spirit_practice)
        ORDER BY m.id IN (SELECT value FROM json_each(?)) DESC,
          (g.value->>'$.name'<>'' AND instr(?,g.value->>'$.name')>0) DESC,
          coalesce(m.value->>'$.ownerConfirmed',m.value->>'$.state'='accepted') DESC,
          coalesce((SELECT e.value->>'$.at' FROM spirit_encounter e WHERE e.memory_id=m.id ORDER BY e.rowid DESC LIMIT 1),
          m.value->>'$.updatedAt') DESC,m.rowid DESC`).all(JSON.stringify(pins), subject).map(r => r.id)
      expect([...orderedMemories(db, pins, subject)]).toEqual(ids)
    }
    compare()
    add(333)
    compare()
    book.decideMemory(records[1]!.id, 'accept')
    compare()
    db.exec('BEGIN')
    db.prepare('DELETE FROM spirit_meaning WHERE memory_id=?').run(records[77]!.id)
    compare()
    db.exec('ROLLBACK')
    compare()
    book.decideMemory(records[123]!.id, 'forget')
    compare()
  }))
})

describe('installed read worker and WAL', () => {
  it('rechecks in-flight reads, shares simultaneous exports and invalidates conditional polling', () => use(async (book, reader) => {
    const parent = book.rememberGlobal({ name: '前提', statement: '原话' }, source('a'))
    const child = book.rememberGlobal({ name: '结论', basis: [parent.id], statement: '派生' }, source('b'))
    const first = await reader.records()
    const concurrent = Promise.all(Array.from({ length: 32 }, () => reader.read('memory', [child.id])))
    const corrected = book.decideMemory(parent.id, 'correct', { statement: '新说法' })
    for (const reply of await concurrent) {
      expect(reply.value.meaning?.usable).toBe(false)
      expect(reply.stamp).toEqual(reader.stamp())
    }
    const views = await Promise.all(Array.from({ length: 10 }, () => reader.records(first.stamp)))
    expect(views[0]!.bytes).toBeInstanceOf(Uint8Array)
    expect(views.every(v => v.bytes === views[0]!.bytes)).toBe(true)
    expect(await reader.records(views[0]!.stamp)).toEqual({ stamp: views[0]!.stamp })
    book.decideMemory(corrected.id, 'forget')
    const latest = await reader.records(views[0]!.stamp)
    const data = JSON.parse(new TextDecoder().decode(latest.bytes))
    expect(data.memories).toEqual(JSON.parse(JSON.stringify(book.memories().filter(m => m.state !== 'forgotten'))))
    expect(JSON.stringify(data)).not.toContain('新说法')
    expect((await reader.read('working', [6, [], '结论'])).value).toEqual(book.workingMemories(6, [], '结论'))
    expect((await reader.read('meaning', [child.id, undefined, 0, 6])).value.meaning).toEqual(book.reproduce(child.id))
  }))
  it('returns a requested record without transferring a complete task', () => use(async (book, reader) => {
    book.create('t', 'owner', 'id', '唯一原话', [])
    expect((await reader.read('evidence', ['t', 'request'])).value).toEqual({ evidence: book.get('t').evidence[0] })
    expect((await reader.read('results', ['t', 2, 0, 4])).value).toEqual({ total: 0, items: [] })
    await expect(reader.read('frame', ['t', 2])).rejects.toThrow('形态不存在')
  }))
  it('rejects an open write transaction, cancellation, query failure and termination', () => use(async (book, reader) => {
    const db = book.store.db
    db.exec('BEGIN IMMEDIATE')
    await expect(reader.read('page', [0, 1])).rejects.toThrow('事务')
    db.exec('ROLLBACK')
    const signal = new AbortController()
    const pending = reader.read('page', [0, 1], signal.signal)
    signal.abort(new Error('revoked'))
    await expect(pending).rejects.toThrow('revoked')
    await expect(reader.read('memory', ['missing'])).rejects.toThrow()
    const stopped = expect(reader.read('page', [0, 1])).rejects.toThrow('关闭')
    await reader.close()
    await stopped
    await expect(reader.records()).rejects.toThrow('关闭')
  }))
})

it('checks the selected model and leaves unrelated providers and host sessions alone', () => {
  for (const model of ['claude', 'Claude-3', 'anthropic/claude-sonnet-4', 'us.anthropic.claude-opus-4-v1:0',
    'global.anthropic.claude-3', 'publishers/anthropic/models/claude-4@latest']) {
    expect(() => requireSupportedModel({ provider: 'test', model })).toThrow('精神不支持 Claude')
  }
  for (const model of ['nonclaude', 'claudette', 'custom-claude', 'deepseek', 'qwen']) {
    expect(isClaude({ provider: 'anthropic', model })).toBe(false)
  }
})
