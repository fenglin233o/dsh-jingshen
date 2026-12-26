import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { Store } from '../upstream/src/app/store.ts'
import { migratePractice } from '../scripts/state-schema.mjs'
import { ExperienceBook } from '../src/experience.ts'
import { Practices, PracticeInput, type NativeEntry } from '../src/practice.ts'

const cleanup: (() => void)[] = []
afterEach(() => cleanup.splice(0).reverse().forEach(fn => fn()))
const result = { isError: false as const, value: { status: 'ok' }, content: [{ type: 'text' as const, text: 'EXTERNAL INPUT' }] }
const view = (name: string): NativeEntry => ({ name, parameters: { type: 'object' }, description: 'test version 1' })
const turn = () => ({ sessionId: 'owner', startSeq: 1, throughSeq: 3, callId: randomUUID() })
const source = () => ({ sessionId: 'owner', id: randomUUID(), text: 'controlled fixture', turn: turn() })
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'practice-')), db = join(dir, 'personal.sqlite')
  const store = new Store(db)
  cleanup.push(() => { store.close(); rmSync(dir, { recursive: true, force: true }) })
  const book = new ExperienceBook(store)
  migratePractice(store.db)
  const state = { current: true }
  const practices = new Practices(book, () => state.current, { read() { throw new Error('unexpected') } })
  const fact = book.rememberGlobal({ kind: 'fact', statement: 'old' }, source())
  const steps = ['mcp__local__search','mcp__local__open'].map(tool => ({
    tool, materialId: practices.observe(turn(), tool, view(tool), result).id }))
  const form = { action: 'form' as const, object: 'look up issue', preserve: 'open the original', limitation: 'headlines omit details',
    reason: 'the original is available', limits: 'local', recall: [fact.id], materials: [] as string[],
    intent: { id: randomUUID(), revision: 1 }, operation: { kind: 'sequence' as const, steps } }
  const { memoryId } = practices.form(form, source(), view)
  const use = { action: 'use' as const, reason: 'lookup', memoryId, inputs: steps.toReversed().map(({ tool }) => ({ tool, arguments: { term: 'fresh' } })) }
  return { book, practices, state, fact, form, use, memoryId, store }
}

function inquiryFixture() {
  const f = fixture()
  const inquiry = { memoryId: f.fact.id, argument: 'edition', shows: 'FULL', counters: 'INDEX' }
  const original = f.form.operation.steps[1]!
  const plan = { ...f.form, object: 'test access', recall: [] as string[],
    operation: { kind: 'sequence' as const, steps: [{ ...original, inquiry }] } }
  const { memoryId } = f.practices.form(plan, source(), view)
  const query = (edition: unknown = 'private-1', condition = 'print') => ({ ...f.use, memoryId,
    inputs: [{ tool: original.tool, arguments: { edition, other: 'never-store' }, condition }] })
  const run = (text: string, request = query(), options: { failed?: boolean; revoked?: boolean; otherTurn?: boolean } = {}) => {
    const current = turn()
    return f.practices.run(request, current, 1, view, () => {}, async (name, _args, callId) => {
      const output = { ...result, value: { status: options.failed ? 'error' : 'ok' }, content: [{ type: 'text' as const, text }] }
      f.practices.observe({ ...current, callId, startSeq: options.otherTurn ? 999 : current.startSeq }, name, view(name), output)
      if (options.revoked) f.state.current = false
      return output
    })
  }
  return { ...f, original, plan, inquiry, query, run }
}

describe('可撤回的实践', () => {
  it('binds all arguments before effects, uses the stored order and halts when the intent changes mid-call', async () => {
    const f = fixture(), source = turn()
    const call = vi.fn(async () => { f.state.current = false; return result })
    await expect(f.practices.run({ ...f.use, inputs: [f.use.inputs[0]!, f.use.inputs[0]!] }, source, 1, view, () => {}, call)).rejects.toThrow(/缺少/)
    expect(call).not.toHaveBeenCalled()
    await expect(f.practices.run(f.use, source, 1, view, () => {}, call)).rejects.toThrow(/intent-expired/)
    expect(call).toHaveBeenCalledExactlyOnceWith('mcp__local__search', { term: 'fresh' }, expect.any(String), expect.any(Function))
    expect(f.practices.projection(view).procedures).toEqual([])
    const inspection = f.practices.inspect(view, 0, 10)
    expect(inspection.runs[0]).toMatchObject({ state: 'halted', steps: [{ outcome: 'completed' }] })
    expect(JSON.stringify(inspection)).not.toMatch(/EXTERNAL INPUT|fresh/)
  })
  it('suppresses duplicate execution even if the first outcome is uncertain', async () => {
    const { use, practices } = fixture(), source = turn()
    const call = vi.fn(async () => { throw new Error('transport interrupted') })
    await expect(practices.run(use, source, 2, view, () => {}, call)).rejects.toThrow(/interrupted/)
    await expect(practices.run(use, source, 2, view, () => {}, call)).rejects.toThrow(/重放/)
    expect(call).toHaveBeenCalledTimes(1)
    expect(practices.inspect(view,0,5).runs[0]).toMatchObject({ state: 'halted', steps: [{ outcome: 'started' }] })
  })
  it('stops on definition drift or owner correction, and keeps the old proof separate from its replacement', async () => {
    const { use, form, book, practices, memoryId, fact } = fixture()
    const changed = (name: string) => ({ ...view(name), description: 'new interface' })
    expect(practices.inspect(changed,0,5).practices[0]?.blocked).toBe('host-definition-changed')
    const revised = book.decideMemory(fact.id, 'correct', { statement: 'new' })
    expect(practices.inspect(view,0,5).practices[0]?.blocked).toBe('basis-changed')
    expect(revised.provenance.kind).toBe('owner')
    const replacement = practices.form({ ...form, recall: [revised.id], replaces: memoryId }, source(), view)
    const invoked = vi.fn(async () => result)
    await expect(practices.run(use, turn(), 3, view, () => {}, invoked)).rejects.toThrow(/memory-withdrawn/)
    expect(practices.projection(view).procedures.map(p => p.memoryId)).toEqual([replacement.memoryId])
    book.decideMemory(replacement.memoryId, 'forget')
    expect(practices.projection(view).procedures).toEqual([])
    expect(book.memory(replacement.memoryId).statement).toBe('')
    expect(invoked).not.toHaveBeenCalled()
  })
  it('retains failed and vision observations as material without turning them into executable authority', () => {
    const { practices, form, store } = fixture()
    const image = practices.vision({ id: 'a', provider: 'test', model: 'vision', observedAt: 30, summary: 'external text' })
    const errored = practices.observe(turn(), 'bash', view('bash'), { ...result, value: { kind: 'foreground', exitCode: 3 } })
    const im = practices.observe(turn(), 'im_send', view('im_send'), result)
    for (const [id, tool] of [[image, 'bash'], [errored.id, 'bash'], [im.id, 'im_send']] as const) {
      expect(() => practices.form({ ...form, operation: { kind: 'sequence', steps: [{ materialId: id, tool }] } }, source(), view)).toThrow(/步骤/)
    }
    const formed = practices.form({ ...form, materials: [image, errored.id] }, source(), view)
    expect(practices.inspect(view,0,5,formed.memoryId).practices[0]).toMatchObject({ materials: [image, errored.id] })
    expect(migratePractice(store.db)).toEqual({ from: 1, to: 1 })
  })
})

describe('由实际结果检验记忆', () => {
  it('changes what the same premise and its consequences can still mean, without changing the tool outcome', async () => {
    const { run, query, fact, book, practices, memoryId, store, original } = inquiryFixture()
    const assertion = book.rememberGlobal({ kind: 'fact', name: 'citation', statement: 'can quote it', basis: [fact.id] }, source())
    const full = await run('FULL\r\nEXTERNAL INPUT')
    const index = await run('INDEX\nEXTERNAL INPUT', query('private-2', 'film'))
    for (const answer of [full, index]) expect(answer).toMatchObject({ state: 'finished', outputs: [{ outcome: 'completed', external: true }] })
    expect(full.outputs[0]).toMatchObject({ observed: 'met', condition: 'print' })
    expect(index.outputs[0]).toMatchObject({ observed: 'counter', condition: 'film' })
    expect(book.memory(fact.id)).toMatchObject({ statement: 'old', ownerConfirmed: false, state: 'active',
      meaning: { external: true, usable: false, cases: [
        { condition: 'print', outcome: 'met', materialIds: [full.outputs[0]!.materialId] },
        { condition: 'film', outcome: 'counter', materialIds: [index.outputs[0]!.materialId] },
      ] } })
    expect(book.reproduce(assertion.id, 'print')).toMatchObject({ usable: true, statement: 'can quote it' })
    expect(book.reproduce(assertion.id, 'film')).not.toHaveProperty('statement')
    expect(book.canUse(assertion.id, 'unknown')).toBe(false)
    expect(practices.inspect(view, 0, 10, memoryId).practices[0]?.blocked).toBe('basis-changed')
    expect(practices.inspect(view, 0, 10, query().memoryId).practices[0]?.blocked).toBeUndefined()
    expect(book.memory(query().memoryId).meaning?.materials).toEqual([original.materialId])
    expect(JSON.stringify(practices.inspect(view, 0, 10))).not.toMatch(/EXTERNAL INPUT|private-1|private-2|never-store/)
    const raw = store.db.prepare('SELECT value FROM spirit_encounter').all()
    expect(raw).toHaveLength(2)
    expect(JSON.stringify(raw)).not.toMatch(/EXTERNAL INPUT|private-1|private-2|never-store/)
    await run('INDEX')
    expect(book.reproduce(fact.id, 'print')).toMatchObject({ usable: false, cases: [{ outcome: 'conflict' }, { outcome: 'counter' }] })
    expect(book.canUse(assertion.id, 'print')).toBe(false)
  })

  it('does not promote silence, partial matches, contradictory evidence within a result, denial or missing provenance', async () => {
    const { run, query, book, fact, practices } = inquiryFixture()
    for (const text of ['', 'not FULL', 'FULL\nINDEX', 'INDEX\n' + 'x'.repeat(4000), 'FULL\nFull formatted result stored at: test']) {
      expect((await run(text)).outputs[0]).toMatchObject({ observed: 'unknown' })
    }
    expect((await run('INDEX', query(), { failed: true })).state).toBe('halted')
    await expect(run('INDEX', query(), { otherTurn: true })).rejects.toThrow(/实际观察/)
    await expect(practices.run(query(), turn(), 1, view, () => {}, async () => result)).rejects.toThrow(/实际观察/)
    await expect(run('INDEX', query(), { revoked: true })).rejects.toThrow(/intent-expired/)
    expect(book.reproduce(fact.id)).toMatchObject({ usable: true, cases: [] })
  })

  it('binds a public condition to one actual argument value and one fixed observation before native effects', async () => {
    const { run, query, practices, plan, original, inquiry, fact, book } = inquiryFixture()
    expect(() => practices.form({ ...plan, recall: [fact.id] }, source(), view)).toThrow(/前提/)
    const downstream = book.rememberGlobal({ statement: 'presumes the claim', basis: [fact.id] }, source())
    expect(() => practices.form({ ...plan, recall: [downstream.id] }, source(), view)).toThrow(/前提/)
    const swapped = (shows: string) => ({ ...plan, operation: { ...plan.operation, steps: [{ ...original, inquiry: { ...inquiry, shows } }] } })
    expect(() => practices.form(swapped('INDEX'), source(), view)).toThrow(/区分/)
    expect(PracticeInput.safeParse(swapped('foo\nbar')).success).toBe(false)
    const second = practices.form(swapped('OTHER'), source(), view)
    const finding = (await run('FULL')).outputs[0]!.materialId
    const dependsOnFinding = book.rememberGlobal({ statement: 'requires an undisputed result', findings: [finding] }, source())
    expect(() => practices.form({ ...plan, recall: [dependsOnFinding.id] }, source(), view)).toThrow(/前提/)
    expect(() => practices.form(swapped('OTHER'), source(), view)).toThrow(/判据/)
    expect(practices.projection(view).procedures.some(p => p.memoryId === second.memoryId)).toBe(false)
    const invoked = vi.fn(async () => result)
    for (const args of [query('private-2'), query('private-1', 'renamed'), query({ edition: 'private-1' }), { ...query(), memoryId: second.memoryId }]) {
      await expect(practices.run(args, turn(), 1, view, () => {}, invoked)).rejects.toThrow(/条件|inquiry-changed/)
    }
    expect(invoked).not.toHaveBeenCalled()
    await run('FULL', query('other-value', 'film'))
  })
})
