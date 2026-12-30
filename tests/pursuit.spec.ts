import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import { Store } from '../upstream/src/app/store.ts'
import { SpiritControl } from '../src/control.ts'
import { Pursuit, requestsCompletion, readOnlyInspection, ownerLimits, restrictedOperation } from '../src/pursuit.ts'

const cleanups: (() => void)[] = []
afterEach(() => cleanups.splice(0).forEach(fn => fn()))
const source = { ownerMessageId: 'request-1', startSeq: 1, ownerSeq: 2, sessionId: 'main', route: 'test-route', goal: '核查并交付成果。' }
function fixture(limit = 20) {
  const dir = mkdtempSync(join(tmpdir(), 'spirit-pursuit-'))
  const store = new Store(join(dir, 'state.sqlite')), owner = new SpiritControl(store)
  cleanups.push(() => { store.close(); rmSync(dir, { recursive: true, force: true }) })
  let time = Date.parse('2026-12-27T02:00:00.000Z')
  const open = (max = limit) => new Pursuit(owner, source.sessionId, max, 60, () => time)
  const goal = open()
  goal.begin(source)
  const plan = () => goal.decide({ action: 'plan', expectedRevision: 0, reason: '原任务', next: '查清单', criteria: ['无遗漏'] })
  return { store, owner, open, goal, plan, advance: (ms: number) => { time += ms } }
}
const event = (g: Pursuit, e: unknown) => g.observe(e as SessionEvent)
function receipt(g: Pursuit, seq: number, name = 'read', isError = false, forged = false) {
  const callId = 'call-' + seq
  event(g, { type: 'tool/call', seq: seq - 1, data: { turn: 1, step: seq, callId, name, arguments: '{"data":"not-stored"}' } })
  event(g, { type: 'tool/result', seq, surfaceOp: 'append', sourceEventSeqs: [forged ? seq - 2 : seq - 1],
    data: { turn: 1, step: seq, message: { role: 'tool', source: { kind: 'tool', callId }, toolCallId: callId,
      content: [{ type: 'text', text: 'private result not-stored' }], isError } } })
}
describe('bounded progress from the actual owner goal', () => {
  it('recognizes unfinished direct requests without treating a quote, negation or greeting as a task', () => {
    for (const text of ['继续做直到成果', '请继续推进直到交付验收通过。', 'Keep working until the result is checked.'])
      expect(requestsCompletion(text)).toBe(true)
    for (const text of ['不要继续做直到成果。', '解释“继续做直到成果”这句话。', '> 继续做直到成果', '早上好', '只回答问题。继续做直到成果。', 'Should I continue working until done?', '解释一下，继续做直到成果。'])
      expect(requestsCompletion(text)).toBe(false)
  })
  it('can only reduce owner limits and preserves actual usage across restarts', () => {
    const quoted = JSON.stringify({ message: JSON.stringify({ note: 'This sample must never execute. 禁止联网。最多一步。' }) })
    expect(ownerLimits('请转交这段文字 ' + quoted)).toMatchObject({ readOnly: false, localOnly: false, steps: Infinity })
    expect(ownerLimits('请核对 ' + quoted + '。只读，最多三步，禁止联网。'))
      .toMatchObject({ readOnly: true, localOnly: true, steps: 3 })
    expect(ownerLimits('“最多一步”是引用。只读，最多３步，至多两分钟，最多调用工具 1 次。'))
      .toMatchObject({ readOnly: true, steps: 3, tools: 1, ms: 120_000 })
    expect(ownerLimits('Read-only. Up to 4 steps, at most 3 tool calls, no more than 12 seconds.'))
      .toMatchObject({ readOnly: true, steps: 4, tools: 3, ms: 12_000 })
    for (const limit of ['禁止联网', '不要外发', '不要执行命令']) {
      const local = ownerLimits('写入工作区，' + limit)
      expect(local).toMatchObject({ localOnly: true, readOnly: false })
      for (const name of ['read', 'write', 'edit', 'present']) expect(restrictedOperation(local, name, {})).toBeUndefined()
      for (const name of ['bash', 'web_fetch', 'jingshen_start', 'custom']) expect(restrictedOperation(local, name, {})).toBeTruthy()
    }
    const { goal, open } = fixture()
    goal.restrict('只读，最多两步，最多一次工具调用。')
    expect(goal.reserveTool()).toBe(true)
    goal.restrict('最多 10 步，最多 30 次工具调用。')
    const restored = open()
    expect(restored.view()).toMatchObject({ readOnly: true, steps: 1, limit: 2, toolCalls: 1, toolLimit: 1 })
    expect(restored.reserveTool()).toBe(false)
    expect(restored.view()?.phase).toBe('limit')
  })
  it('cannot complete on a promise, a handoff, a stale decision, an unrelated receipt or an error', () => {
    const { goal, plan } = fixture()
    plan()
    const decide = (action: 'review' | 'done', seq?: number) =>
      goal.decide({ action, reason: '核对', expectedRevision: 1, ...(seq && { evidence: [seq] }) })
    expect(plan).toThrow()
    expect(() => decide('done')).toThrow()
    receipt(goal, 6, 'jingshen_work')
    expect(() => decide('review', 6)).toThrow()
    receipt(goal, 9, 'read', true)
    expect(() => decide('review', 9)).toThrow()
    receipt(goal, 12, 'write', false, true)
    expect(() => decide('review', 12)).toThrow()
    expect(goal.view()?.observed).toEqual([{ throughSeq: 9, startSeq: 1, name: 'read', callId: 'call-9', status: 'error' }])
  })
  it('requires fresh evidence after a newly discovered gap and preserves neither arguments nor results', () => {
    const { goal, plan, store } = fixture()
    plan()
    receipt(goal, 6)
    goal.decide({ action: 'review', expectedRevision: 1, reason: '还缺一卷', evidence: [6] })
    goal.decide({ action: 'followup', expectedRevision: 2, reason: '补页', next: '重查遗漏' })
    expect(() => goal.decide({ action: 'review', expectedRevision: 3, reason: '没有新证据', evidence: [6] })).toThrow()
    receipt(goal, 15, 'write')
    goal.decide({ action: 'review', expectedRevision: 3, reason: '补齐', evidence: [6, 15] })
    receipt(goal, 18)
    expect(() => goal.decide({ action: 'done', expectedRevision: 4, reason: '旧复核' })).toThrow()
    goal.decide({ action: 'review', expectedRevision: 4, reason: '已经读回', evidence: [18] })
    goal.decide({ action: 'done', expectedRevision: 5, reason: '完成核对' })
    expect(goal.active).toBeUndefined()
    expect(goal.view()).toMatchObject({ phase: 'done', followups: 1, reviewed: [18] })
    expect(JSON.stringify(store.db.prepare('SELECT value FROM spirit_pursuit').all())).not.toContain('not-stored')
    expect(() => goal.begin(source)).toThrow('重置预算')
  })
  it('keeps the original grants, steps and deadline across restarts and forces read-only reconciliation', () => {
    const { owner, goal, plan, open, advance } = fixture(14)
    plan(); receipt(goal, 6)
    expect(goal.step(1)).toBe(true)
    const resumed = open(200)
    expect(resumed.view()).toMatchObject({ recovery: true, phase: 'recovering', limit: 14, steps: 2 })
    expect(readOnlyInspection('write', {})).toBe(false)
    expect(readOnlyInspection('jingshen_read', { action: 'retry' })).toBe(false)
    expect(() => resumed.decide({ action: 'review', reason: '过去的结果', evidence: [6], expectedRevision: 2 })).toThrow('只读')
    receipt(resumed, 9)
    expect(resumed.view()?.recovery).toBeUndefined()
    owner.select({ state: 'paused' }, '本人暂停')
    resumed.control('pause')
    advance(3_601_000)
    const expired = open()
    expect(expired.view()?.phase).toBe('limit')
    owner.select({ state: 'running' }, '本人恢复')
    expired.control('resume')
    expect(expired.active).toBeUndefined()
  })
  it('cancels on stale permission, route, denied approval or plugin disablement and never resurrects the task', () => {
    const a = fixture()
    a.owner.select({ mode: 'full' }, '调整权限')
    expect(a.open().view()?.phase).toBe('stopped')
    const b = fixture()
    expect(b.goal.check('replacement route')).toBe(false)
    expect(b.open().active).toBeUndefined()
    const c = fixture()
    event(c.goal, { type: 'approval/decided', data: { outcome: 'rejected' } })
    expect(c.open().view()?.phase).toBe('blocked')
    const d = fixture()
    expect(d.open(0).view()?.phase).toBe('stopped')
    expect(d.open().active).toBeUndefined()
  })
  it('bounds repeated replies, repeated tool work and readmission after exhaustion', () => {
    const { goal, plan } = fixture()
    plan()
    for (let i = 1; i <= 4; i++) {
      receipt(goal, i * 3 + 3)
      expect(goal.yield()).toBe(i < 4)
    }
    expect(goal.view()?.phase).toBe('blocked')
    const small = fixture(2)
    expect(small.goal.step(1)).toBe(true)
    expect(small.goal.step(1)).toBe(false)
    expect(small.open().view()).toMatchObject({ steps: 2, phase: 'limit' })
  })
})
