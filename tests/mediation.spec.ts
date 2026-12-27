import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlockAssembler, createUserMessage, ToolCallId, type ContentBlock, type StreamChunk, type UserMessage } from '@deepseek-ai/dsh-llm'
import { SessionSeq, type SessionEvent } from '@deepseek-ai/dsh-session'
import { afterEach, expect, it, vi } from 'vitest'
import { Store } from '../upstream/src/app/store.ts'
import { Mediation, replyToolName, sayToolName } from '../src/mediation.ts'

const sessionId = 'actual-session', native = { provider: 'provider', model: 'resolved-model' }
const owner = createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: '本人在原生回合发言' }] })
const cleanup: (() => void)[] = []
afterEach(() => cleanup.splice(0).reverse().forEach(dispose => dispose()))

function fixture(authorize = vi.fn(), main = false) {
  const directory = mkdtempSync(join(tmpdir(), 'spirit-mediation-')), store = new Store(join(directory, 'state.sqlite'))
  const mediation = new Mediation(store, main ? sessionId : undefined)
  cleanup.push(() => { store.close(); rmSync(directory, { recursive: true, force: true }) })
  const admit = (step = 1, turn = 1, messages: readonly UserMessage[] = step === 1 ? [owner] : []) => mediation.admit({
    sessionId, startSeq: turn * 100, turn, step, messages, authorize,
  })
  admit()
  return { mediation, admit, authorize }
}

const tool = (name: string, args: object, id = name): ContentBlock => ({ type: 'tool-call', id: ToolCallId(id), name, arguments: JSON.stringify(args) })
const block = (index: number, content: ContentBlock): StreamChunk[] => [
  { type: 'block-start', index, blockType: content.type },
  ...(content.type === 'text' ? [{ type: 'text-delta' as const, index, text: content.text }] : []),
  { type: 'block-end', index, block: content },
]
const text = (value: string): ContentBlock => ({ type: 'text', text: value })
const finish = (kind: 'stop' | 'tool-calls' = 'stop'): StreamChunk => ({ type: 'finish', reason: { kind } })
async function collect(stream: AsyncIterable<StreamChunk>) {
  const result: StreamChunk[] = []
  for await (const chunk of stream) result.push(chunk)
  return result
}
const generate = (mediation: Mediation, inputs: StreamChunk[]) => collect(mediation.stream(sessionId, native, async function* () { yield* inputs }))

function settle(mediation: Mediation, stream: StreamChunk[], { turn = 1, step = 1, interrupted = false } = {}) {
  const assembler = new BlockAssembler()
  for (const chunk of stream) assembler.push(chunk)
  const message = assembler.message(native)
  const event: SessionEvent<'assistant/message'> = { type: 'assistant/message', seq: SessionSeq(turn * 100 + step * 10), time: 1000,
    surfaceOp: 'append', data: { turn, step, message, stream: [], ...(interrupted ? { interrupted: true } : {}) } }
  mediation.observe(sessionId, event)
  return message
}

it('withholds every chunk when the provider disconnects without a terminal event', async () => {
  const { mediation } = fixture()
  const published: StreamChunk[] = []
  const consume = async () => {
    const unfinished = async function* () { yield* block(0, text('未完成的草稿')) }
    for await (const chunk of mediation.stream(sessionId, native, unfinished)) published.push(chunk)
  }
  await expect(consume()).rejects.toThrow('结束标记')
  expect(published).toEqual([])
  expect(mediation.records(sessionId)).toEqual([])
})

it('commits the single native answer only after the terminal event, with the same provider and message ID', async () => {
  const { mediation, authorize } = fixture()
  const terminal = Promise.withResolvers<void>(), entered = Promise.withResolvers<void>()
  const published: StreamChunk[] = []
  const consumed = (async () => {
    for await (const chunk of mediation.stream(sessionId, native, async function* () {
      yield* block(0, text('我会原样收到的直接回答。'))
      entered.resolve()
      await terminal.promise
      yield finish()
    })) published.push(chunk)
  })()
  await entered.promise
  expect(published).toEqual([])
  expect(mediation.records(sessionId)).toEqual([])
  terminal.resolve(); await consumed
  const message = settle(mediation, published)
  expect(authorize).toHaveBeenCalled()
  expect(mediation.record(sessionId, message.id)).toMatchObject({ source: 'spirit', disposition: 'speak', method: 'native', nativeFinish: 'stop', text: '我会原样收到的直接回答。',
    input: { kind: 'owner', messageId: owner.id }, startSeq: 100, eventSeq: 110, turn: 1, step: 1 })
  expect(mediation.record('unrelated-session', message.id)).toBeUndefined()
})

it('does not turn tool-step drafts into claims and keeps provider IDs, usage and tool continuation', async () => {
  const { mediation } = fixture()
  const call = tool('read', { file_path: 'input.txt' })
  const usage: StreamChunk = { type: 'usage', usage: { inputTokens: 40, outputTokens: 20, cacheReadTokens: 50 } }
  const response = await generate(mediation, [...block(0, text('已经读完')), ...block(1, call), usage, finish('tool-calls')])
  expect(settle(mediation, response).content).toEqual([call])
  expect(response).toContainEqual(usage)
  expect(response.at(-1)).toMatchObject(finish('tool-calls'))
  expect(mediation.records(sessionId)).toEqual([])
})

it('publishes only explicitly selected prose and keeps ordinary calls and native provider replay alignment', async () => {
  const { mediation } = fixture(), call = tool('bash', { command: 'read-public-thing' })
  const reasoning = { type: 'reasoning' as const, text: 'PRIVATE-nonpublic-provider-block' }
  const reply = tool('jingshen_reply', { disposition: 'speak', text: '可见正文', tone: 'gentle', reason: '公开理由' })
  const terminal: StreamChunk = { type: 'finish', reason: { kind: 'tool-calls' }, replayState: {
    response: { kind: 'deepseek-messages', version: 1, model: native.model },
    blocks: [{ type: 'reasoning', signature: 'PRIVATE-signature' }, { type: 'text' }, { type: 'tool-call' }, { type: 'tool-call' }],
  } }
  const stream = await generate(mediation, [...block(2, reasoning), ...block(4, text('不应出现的草稿')),
    ...block(3, reply), ...block(19, call), terminal])
  const message = settle(mediation, stream)
  expect(message.content).toEqual([reasoning, call, text('可见正文')])
  expect(stream.at(-1)).toMatchObject({ reason: { kind: 'tool-calls' }, replayState: {
    blocks: [{ type: 'reasoning', signature: 'PRIVATE-signature' }, { type: 'tool-call' }, { type: 'text' }],
  } })
  expect(JSON.stringify(stream)).not.toContain('不应出现的草稿')
  expect(JSON.stringify(stream)).not.toContain('jingshen_reply')
  expect(mediation.approvedReply(sessionId, message.id)).toEqual({ tone: 'gentle' })
  expect(mediation.record(sessionId, message.id)).toMatchObject({ text: '可见正文', reason: '公开理由' })
  expect(JSON.stringify(mediation.records(sessionId))).not.toContain('PRIVATE')
})

it.each(['wait', 'silent'] as const)('withholds %s and the follow-up prose after a real tool, with no fabricated message', async disposition => {
  const { mediation, admit } = fixture(), call = tool('jingshen_read', { action: 'state' })
  const suppressed = await generate(mediation, [...block(0, text('被推迟的草稿')), ...block(1, call),
    ...block(2, tool('jingshen_reply', { disposition, reason: '本轮等独立材料' })), finish('tool-calls')])
  const decisionMessage = settle(mediation, suppressed)
  expect(decisionMessage.content).toEqual([call])
  expect(mediation.approvedReply(sessionId, decisionMessage.id)).toBeUndefined()
  expect(mediation.records(sessionId)).toMatchObject([{ disposition, reason: '本轮等独立材料' }])
  expect(mediation.records(sessionId)[0]).not.toHaveProperty('messageId')
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()

  admit(2)
  const later = await generate(mediation, [...block(0, text('工具完成后的默认正文也不应出现')), finish()])
  expect(settle(mediation, later, { step: 2 }).content).toEqual([])
  expect(mediation.records(sessionId)).toHaveLength(1)
  admit(1, 2)
  const nextTurn = await generate(mediation, [...block(0, text('新一轮正常回答')), finish()])
  expect(settle(mediation, nextTurn, { turn: 2 }).content).toEqual([text('新一轮正常回答')])
})

it('continues via a separately sourced native follow-up step only after the prior part commits', async () => {
  const { mediation, admit } = fixture()
  const first = await generate(mediation, [...block(0, tool('jingshen_reply', { disposition: 'continue', text: '先交付这一段' })), finish('tool-calls')])
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()
  const firstMessage = settle(mediation, first)
  const continuation = mediation.takeContinuation(sessionId, 1)
  expect(continuation?.source).toMatchObject({ kind: 'spirit-mediation', turn: 1 })
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()
  admit(2, 1, [continuation!])
  const second = await generate(mediation, [...block(0, text('后来独立交付的下一段')), finish()])
  const secondMessage = settle(mediation, second, { step: 2 })
  expect(firstMessage.id).not.toEqual(secondMessage.id)
  expect(mediation.records(sessionId).map(({ disposition, input }) => [disposition, input.kind])).toEqual([['speak', 'owner'], ['continue', 'owner']])
})

it('bounds automatic main continuation, preserves the final body and does not limit tool work', async () => {
  const { mediation, admit } = fixture(vi.fn(), true)
  for (let step = 1; step <= 9; step++) {
    const emitted = await generate(mediation, [...block(0, tool(replyToolName, { disposition: 'continue', text: '第' + step + '条' })), finish('tool-calls')])
    const receipt = settle(mediation, emitted, { step })
    expect(mediation.record(sessionId, receipt.id)).toMatchObject({ disposition: step === 9 ? 'speak' : 'continue', step })
    const next = mediation.takeContinuation(sessionId, 1)
    if (step < 9) {
      expect(next?.content[0]).toMatchObject({ text: expect.stringContaining('自主决定行动') })
      admit(step + 1, 1, [next!])
    } else expect(next).toBeUndefined()
  }
})

it('a structured action commitment gives the same admitted native turn one opportunity to act', async () => {
  const { mediation, admit } = fixture(vi.fn(), true)
  const act = tool(replyToolName, { disposition: 'act', reason: '核对资料' })
  const first = settle(mediation, await generate(mediation, [...block(0, act), finish('tool-calls')]))
  expect(first.content).toEqual([])
  const notice = mediation.takeContinuation(sessionId, 1)!
  expect(notice.source.kind).toBe('spirit-mediation')
  admit(2, 1, [notice])
  settle(mediation, await generate(mediation, [...block(0, act), finish('tool-calls')]), { step: 2 })
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()
  expect(mediation.records(sessionId).map(r => r.recovery)).toEqual(['exhausted', 'requested'])
  expect(mediation.deliveryIssue(sessionId, 100)).toMatch(/未能交付/)
  expect(mediation.deliveryIssue(sessionId, 200)).toBeUndefined()
})

it('keeps simultaneous speech candidates and co-generated drafts out of main delivery while allowing real work', async () => {
  const { mediation, admit } = fixture(vi.fn(), true)
  const say = tool(sayToolName, { text: '一条即时消息' }), work = tool('spirit_read', { action: 'state' })
  const mixed = await generate(mediation, [...block(0, text('拟交付的两段')), ...block(1, say),
    ...block(2, tool(sayToolName, { text: '另一条同时生成的即时消息' }, 'say2')), ...block(3, work), finish('tool-calls')])
  expect(settle(mediation, mixed).content).toEqual([work])
  admit(2)
  const chosen = await generate(mediation, [...block(0, text('同时写出但未选择交付的正文')), ...block(1, say), finish('tool-calls')])
  expect(settle(mediation, chosen, { step: 2 }).content).toEqual([say])
  mediation.noteSay(sessionId, 1, '一条即时消息')
  admit(3)
  const later = await generate(mediation, [...block(0, text('一条即时消息')), finish()])
  const repeated = settle(mediation, later, { step: 3 })
  expect(repeated.content).toEqual([])
  expect(mediation.record(sessionId, repeated.id)).toBeUndefined()
})

it('lets a real new main step reconsider an earlier decision to wait', async () => {
  const { mediation, admit } = fixture(vi.fn(), true)
  const work = tool('jingshen_read', { action: 'state' })
  const waiting = await generate(mediation, [...block(0, tool(replyToolName, { disposition: 'wait', reason: '先看资料' })),
    ...block(1, work), finish('tool-calls')])
  expect(settle(mediation, waiting).content).toEqual([work])
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()
  admit(2)
  const delivered = settle(mediation, await generate(mediation, [...block(0, text('材料到了，可以完整答复。')), finish()]), { step: 2 })
  expect(mediation.record(sessionId, delivered.id)).toMatchObject({ disposition: 'speak', text: '材料到了，可以完整答复。' })
})

it('does not release drafts if the adapter fails or the current authorization changes', async () => {
  let allowed = true
  const { mediation } = fixture(vi.fn(() => { if (!allowed) throw new Error('permission changed') }))
  const failure: StreamChunk = { type: 'finish', reason: { kind: 'error', failure: { message: 'provider failed', code: 'TEST' } } }
  expect(await generate(mediation, [...block(0, text('adapter partial output')), failure])).toEqual([failure])
  const published: StreamChunk[] = []
  await expect((async () => {
    for await (const chunk of mediation.stream(sessionId, native, async function* () {
      yield* block(0, text('稿件完成前失去授权'))
      allowed = false
      yield finish()
    })) published.push(chunk)
  })()).rejects.toThrow('permission changed')
  expect(published).toEqual([])
  expect(mediation.records(sessionId)).toEqual([])
})

it('does not mark interrupted native output as sent or let an unrelated attempt claim a pending approval', async () => {
  const { mediation, admit } = fixture()
  const fragments = await generate(mediation, [...block(0, text('原本可交付的正文')), finish()])
  const interrupted = settle(mediation, fragments, { interrupted: true })
  expect(mediation.approvedReply(sessionId, interrupted.id)).toBeUndefined()
  expect(mediation.records(sessionId)).toMatchObject([{ interrupted: true }])
  admit(2)
  await generate(mediation, [...block(0, text('已准许的准确正文')), finish()])
  const forged = settle(mediation, [...block(0, text('不同的正文')), finish()], { step: 2 })
  expect(mediation.approvedReply(sessionId, forged.id)).toBeUndefined()
  expect(mediation.records(sessionId)).toHaveLength(1)
})

it('rejects a forged receipt, retains the native usage and refuses to claim an unrelated message', async () => {
  const { mediation, admit } = fixture(vi.fn(), true)
  const unsupported = tool(replyToolName, { disposition: 'speak', observations: ['nonexistent'], text: '已经取得结果' })
  const message = settle(mediation, await generate(mediation, [...block(0, unsupported), finish('tool-calls')]))
  expect(message.content).toEqual([])
  expect(mediation.records(sessionId)[0]?.recovery).toBe('requested')
  admit(2, 1, [mediation.takeContinuation(sessionId, 1)!])
  const invalid = tool(replyToolName, { disposition: 'speak', replyTo: 'native:' + '0'.repeat(64), text: '不属于本主会话' })
  expect(settle(mediation, await generate(mediation, [...block(0, invalid), finish('tool-calls')]), { step: 2 }).content).toEqual([])
  expect(mediation.records(sessionId)[0]?.recovery).toBe('exhausted')
})

it('keeps max-tokens sticky and never publishes a truncated control or a partial tool', async () => {
  const { mediation } = fixture()
  const response = await generate(mediation, [...block(0, text('不能发布')),
    ...block(1, tool(replyToolName, { disposition: 'continue', text: '草稿' })), { type: 'finish', reason: { kind: 'max-tokens' } }])
  expect(response.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'max-tokens' } })
  expect(settle(mediation, response).content).toEqual([])
  expect(mediation.takeContinuation(sessionId, 1)).toBeUndefined()
})

it('requires an actual delivery target and matching observations, including explicit speech and work in one step', async () => {
  const { mediation } = fixture(vi.fn(), true)
  const id = 'native:' + 'b'.repeat(64)
  const target = vi.fn(async (value: string) => { if (value !== id) throw new Error('unavailable') })
  const observed = { startSeq: 100, turn: 1, step: 1, seq: 104, callId: 'seen', status: 'returned' as const, name: 'read' }
  const run = async (step: number, replyTo: string, observations: string[]) => {
    mediation.admit({ sessionId, startSeq: 100, turn: 1, step, messages: [owner], authorize() {}, target, actions: () => [observed] })
    const choice = tool(replyToolName, { disposition: 'speak', text: '原件在馆。', replyTo, observations })
    const work = tool('read', { file_path: 'other' }, 'upcoming')
    return settle(mediation, await generate(mediation, [...block(0, choice), ...block(1, work), finish('tool-calls')]), { step })
  }
  for (const message of [await run(2, id, ['upcoming']), await run(3, 'native:' + 'd'.repeat(64), ['seen'])]) {
    expect(message.content.map(x => x.type)).toEqual(['tool-call'])
    expect(mediation.approvedReply(sessionId, message.id)).toBeUndefined()
  }
  const verified = await run(4, id, ['seen'])
  expect(mediation.record(sessionId, verified.id)).toMatchObject({ replyTo: id, observations: ['seen'], actionRange: { startSeq: 100, throughSeq: 104 } })
  expect(target).toHaveBeenCalledTimes(3)
})

it('a direct immediate message cannot announce that a concurrent tool already completed', async () => {
  const { mediation } = fixture(vi.fn(), true)
  const work = tool('read', { file_path: 'unread' })
  const say = tool(sayToolName, { text: '我已经检查了这个文件。' })
  const stream = await generate(mediation, [...block(0, say), ...block(1, work), finish('tool-calls')])
  expect(settle(mediation, stream).content).toEqual([work])
  expect(mediation.hasContinuation(sessionId, 1)).toBe(false)
})
