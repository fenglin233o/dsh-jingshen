import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAssistantMessage, createToolResultMessage, createUserMessage, ToolCallId } from '@deepseek-ai/dsh-llm'
import { SessionSeq, ToolCallRecovery, type SessionEvent } from '@deepseek-ai/dsh-session'
import type { SessionEventsPage } from '@deepseek-ai/dsh-api-session-controller'
import { afterEach, expect, it, vi } from 'vitest'
import { Store } from '../upstream/src/app/store.ts'
import { Conversation } from '../src/conversation.ts'
import { SpiritControl } from '../src/control.ts'
import { publicSessionPage } from '../src/continuity.ts'
import { HarnessBridge, type HarnessBridgeContext } from '../src/harness-bridge.ts'
import { pendingWork, readMaterial, workRecord } from '../src/materials.ts'
import { PersonalService } from '../src/service.ts'

const cleanup: (() => void | Promise<void>)[] = []
afterEach(async () => { for (const done of cleanup.splice(0).reverse()) await done() })
function directory() {
  const dir = mkdtempSync(join(tmpdir(), 'spirit-materials-'))
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const main = 'isolated-main'
function prepare(dir = directory()) {
  const store = new Store(join(dir, 'chat.sqlite'))
  cleanup.push(() => store.close())
  const control = new SpiritControl(store), { revision } = control.current()
  const conversation = new Conversation(store, main)
  conversation.beginNative(-1)
  const events = vi.fn<HarnessBridgeContext['sessionController']['events']>(async () => { throw new Error('不应读取原生日志') })
  const bridge = new HarnessBridge({ sessionController: { events } } as unknown as HarnessBridgeContext)
  const access = { bridge, conversation, sessionId: main, signal: new AbortController().signal,
    check: vi.fn(() => control.assertActive(revision)), syncChat: vi.fn(async () => {}) }
  return { store, conversation, control, access, events }
}
function owner(seq: number, text: string): SessionEvent<'user/message'> {
  return { seq: SessionSeq(seq), type: 'user/message', time: 123 + seq, surfaceOp: 'append',
    data: createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text }] }) }
}
const reference = (callId: string, sessionId = main) => ({ callId, sessionId, startSeq: 12, throughSeq: 27 })

it('locates old literal text after reopening, without mixing identical messages, hidden drafts or another recipient', async () => {
  const dir = directory(), first = prepare(dir)
  const needle = "🌙%_'", text = '册'.repeat(3999) + '🐟' + '卷'.repeat(79) + needle + '页'.repeat(200)
  first.conversation.absorbNative([owner(0, text), owner(1, text)], () => undefined, true)
  const [a, b] = first.conversation.page().messages
  const other = new Conversation(first.store, 'other')
  const hidden = other.say({ text: needle }, reference('other'), 1)
  const say = first.conversation.say({ text: needle }, reference('say', 'project'), 1)
  const delegated = owner(2, needle)
  const blocked = { ...delegated, data: { ...delegated.data, source: { kind: 'user', principal: 'delegate' } } } as unknown as SessionEvent
  first.conversation.absorbNative([blocked, { type: 'assistant/message', seq: SessionSeq(3), surfaceOp: 'append', time: 444,
    data: { turn: 1, step: 1, message: createAssistantMessage({ source: { provider: 'test', model: 'script' },
      content: [{ type: 'text', text: needle }] }), stream: [] } },
    ...Array.from({ length: 265 }, (_, i) => owner(4 + i, '别的主题'))], () => undefined, false)
  await cleanup.pop()!()

  const { conversation, access, events } = prepare(dir)
  const page = await conversation.findMessages(needle, undefined, 2, access.check)
  expect(access.check.mock.calls.length).toBeGreaterThan(2)
  expect(page.items.map(x => x.id)).toEqual([say.id, b!.id])
  expect(page.items[0]?.source.sessionId).toBe('project')
  const earlier = await conversation.findMessages(needle, page.nextBeforeSeq!, 2)
  expect(earlier.items.map(x => x.id)).toEqual([a!.id])
  expect(earlier.nextBeforeSeq).toBeNull()
  const hit = earlier.items[0]!
  expect(hit.text).toBe(text.slice(hit.offset, hit.offset + hit.text.length))
  expect(hit.text.isWellFormed()).toBe(true)
  expect(hit.matchOffset).toBe(text.indexOf(needle))
  expect(await readMaterial({ messageId: hit.id, offset: hit.matchOffset, size: needle.length }, access))
    .toMatchObject({ kind: 'chat', author: 'owner', historical: true, messageId: a!.id, text: needle, total: text.length })
  expect(await conversation.findMessages("' OR 1=1 --")).toEqual({ items: [], nextBeforeSeq: null })
  await expect(readMaterial({ messageId: hidden.id }, access)).rejects.toThrow(/不可用/)
  expect(events).not.toHaveBeenCalled()
})

it('returns contiguous original text including whitespace and avoids cutting a surrogate pair', async () => {
  const { conversation, access } = prepare()
  const text = ' 前'.padEnd(3999, '甲') + '🐟\n尾页 '
  const { id } = conversation.say({ text }, reference('emoji'), 2)
  const first = await readMaterial({ messageId: id }, access)
  const last = await readMaterial({ messageId: id, offset: first.nextOffset! }, access)
  expect(first.nextOffset).toBe(3999)
  expect(first.text + last.text).toBe(text)
  expect(last.nextOffset).toBeNull()
  for (const invalid of [{ size: 4001 }, { size: 0 }, { offset: 3999, size: 1 }, { offset: 4000 },
    { offset: -1 }, { offset: text.length + 1 }, { throughSeq: 44 }, { callId: 'fake' }]) {
    await expect(readMaterial({ messageId: id, ...invalid }, access)).rejects.toThrow()
  }
})

const callId = ToolCallId('indexed-call')
const request: SessionEvent<'tool/call'> = { seq: SessionSeq(8), type: 'tool/call', time: 111,
  data: { turn: 2, step: 1, name: 'read', arguments: 'PRIVATE-ARGS', callId } }
const answer = (text: string, isError = false): SessionEvent<'tool/result'> => ({
  seq: SessionSeq(9), time: 112, type: 'tool/result', surfaceOp: 'append', sourceEventSeqs: [request.seq],
  data: { turn: 2, step: 1, meta: 'PRIVATE-PRESENTER', ...(isError && { error: { name: 'Error', code: 'DENIED', reason: 'PRIVATE-REASON' } }),
    message: createToolResultMessage({ callId, isError, content: [
      { type: 'text', text: text.slice(0, 2000) }, { type: 'reasoning', text: 'PRIVATE-THINKING' },
      { type: 'text', text: text.slice(2000) },
    ] }) },
})
function log(...events: SessionEvent[]): SessionEventsPage {
  return { records: events.map(event => ({ type: 'event', event: JSON.parse(JSON.stringify(event)) })),
    cursor: events.at(-1)!.seq, hasMore: true }
}

it('reads the finite native receipt beyond the trace excerpt, without exposing tool-private fields or rerunning tools', async () => {
  const { access, events } = prepare()
  const text = '页'.repeat(9000) + ' END-OF-FILE ', page = log(request, answer(text))
  expect(JSON.stringify(publicSessionPage({ ...page, nextBeforeSeq: 8 }))).not.toContain('END-OF-FILE')
  events.mockResolvedValue(page)
  let offset: number | null = 0, joined = ''
  while (offset !== null) {
    const part = await readMaterial({ throughSeq: 9, callId, offset }, access)
    expect(part).toMatchObject({ kind: 'tool/result', historical: true, name: 'read', callSeq: 8, throughSeq: 9,
      callId, turn: 2, step: 1, status: 'returned', total: text.length, offset })
    expect(JSON.stringify(part)).not.toContain('PRIVATE')
    joined += part.text
    offset = part.nextOffset
  }
  expect(joined).toBe(text)
  expect(events).toHaveBeenCalledTimes(3)
  expect(events.mock.calls[0]?.[0]).toEqual({ address: { kind: 'session', sessionId: main }, throughSeq: 9, maxMessages: 1 })
  events.mockResolvedValue(log(request, answer('读取失败', true)))
  const failed = await readMaterial({ throughSeq: 9 }, access)
  expect(failed).toMatchObject({ status: 'error', text: '读取失败' })
  expect(JSON.stringify(failed)).not.toContain('PRIVATE')
})

it('keeps DSH interrupted-call recovery as an error and rejects unstarted or mismatched results', async () => {
  const { access, events } = prepare()
  const recovery = new ToolCallRecovery()
  const message = createAssistantMessage({ source: { provider: 'test', model: 'sample' }, content: [
    { type: 'tool-call', id: callId, name: 'read', arguments: '{}' },
    { type: 'tool-call', id: ToolCallId('not-started'), name: 'read', arguments: '{}' },
  ] })
  recovery.observe({ type: 'assistant/message', seq: SessionSeq(7), time: 110, surfaceOp: 'append',
    data: { turn: 2, step: 1, message, stream: [] } })
  recovery.observe(request)
  const [unknown, unstarted] = recovery.results()
  events.mockResolvedValue(log(request, unknown!))
  expect(await readMaterial({ throughSeq: 9, callId }, access)).toMatchObject({ status: 'error', historical: true })
  events.mockResolvedValue(log(request, unknown!, unstarted!))
  await expect(readMaterial({ throughSeq: 10 }, access)).rejects.toThrow()
  const record = answer('未核实')
  for (const page of [log(request), log(record), log(request, { ...record, data: { ...record.data, step: 9 } }),
    log(request, { ...record, data: { ...record.data, turn: 9 } }), log(request, { ...record, sourceEventSeqs: [SessionSeq(7)] }),
    log(request, { ...record, surfaceOp: { op: 'replace', startSeq: request.seq, endSeq: request.seq } })]) {
    events.mockResolvedValue(page)
    await expect(readMaterial({ throughSeq: 9 }, access)).rejects.toThrow()
  }
  events.mockResolvedValue(log(request, record))
  await expect(readMaterial({ throughSeq: 9, callId: 'other' }, access)).rejects.toThrow(/配对/)
})

it('checks live ownership, cancellation and the current grant before and after reads and between search batches', async () => {
  const { access, events, control, conversation } = prepare()
  await expect(readMaterial({ throughSeq: 9, sessionId: 'other' }, access)).rejects.toThrow(/主会话/)
  await expect(readMaterial({ throughSeq: 9 }, { ...access, sessionId: 'delegate' })).rejects.toThrow(/主会话/)
  await expect(readMaterial({ throughSeq: 9 }, { ...access, signal: AbortSignal.abort() })).rejects.toMatchObject({ name: 'AbortError' })
  expect(events).not.toHaveBeenCalled()
  conversation.absorbNative(Array.from({ length: 130 }, (_, i) => owner(i, i ? '其他' : '原话')), () => undefined, true)
  const search = conversation.findMessages('原话', undefined, 2, access.check)
  const reading = readMaterial({ messageId: conversation.page().messages[0]!.id }, access)
  const tool = readMaterial({ throughSeq: 9 }, { ...access, bridge: { read: async () => ({
    ...log(request, answer('未提交')), sessionId: main, nextBeforeSeq: 8,
  }) } })
  control.select({ state: 'stopped' }, '停止')
  await Promise.all([search, reading, tool].map(result => expect(result).rejects.toThrow(/停止/)))
  control.select({ state: 'running' }, '新授权')
  await expect(readMaterial({ throughSeq: 9 }, access)).rejects.toThrow(/改变/)
})

it('projects current pending work with a bounded index, distinguishing reports, withdrawal and an owner stop', async () => {
  let revision = 1
  const app = new PersonalService(directory(), { ensure: async () => {}, send: async () => {}, stop: async () => {} }, 8, undefined,
    { initiativeAllowed: () => true, intentCurrent: basis => basis.revision === revision })
  cleanup.push(() => app.stop())
  const tasks = Array.from({ length: 5 }, (_, i) => app.open({ id: 'q' + i, sessionId: main, text: '段落 ' + i }, { title: '校对 ' + i }))
  const pending = app.open({ kind: 'self', id: 'check', sessionId: main, text: '核对', reason: '记录不一致',
    grantRevision: 1, intent: { id: 'inspect', revision: 1 } }, { title: '核对' })
  await app.effects.idle()
  app.report(pending.id, { state: 'waiting', summary: '尚缺资料' })
  const view = pendingWork(app)
  expect(view.pendingWork?.total).toBe(6)
  expect(view.pendingWork?.items).toHaveLength(4)
  expect(view.pendingWork?.items[0]).toMatchObject({ id: pending.id, stage: 'idle', lastReport: { state: 'waiting', summary: '尚缺资料' } })
  const task = tasks[0]!
  app.report(task.id, { state: 'blocked', summary: '两版不同', question: '用哪版？' })
  expect(workRecord(app, task.id)).toMatchObject({ stage: 'person', question: '用哪版？', lastReport: { state: 'blocked' } })
  revision++
  app.reconcileIntents()
  expect(workRecord(app, pending.id)).toMatchObject({ stage: 'ended', ended: { outcome: 'dropped' } })
  expect(JSON.stringify(pendingWork(app))).not.toContain(pending.id)
  for (const item of tasks) app.engine.stopTicket(item.id, '本人停止')
  expect(workRecord(app, task.id)).toMatchObject({ stage: 'ended', ended: { by: 'human', outcome: 'stopped' } })
  expect(pendingWork(app)).toEqual({})
})
