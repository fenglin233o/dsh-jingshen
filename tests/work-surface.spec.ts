import { Context } from '@deepseek-ai/cordis'
import { createAssistantMessage, createDeveloperMessage, createSystemMessage, createToolResultMessage,
  createUserMessage, ToolCallId, type ContentBlock, type ToolCallBlock, type UserMessage } from '@deepseek-ai/dsh-llm'
import { checkSessionLog, SessionId, type SessionEvent, type SessionSeq } from '@deepseek-ai/dsh-session'
import { ArraySessionData, type SessionDataService } from '@deepseek-ai/dsh-session-data'
import { Session } from '@deepseek-ai/dsh-session-store'
import { TokenMeter } from '@deepseek-ai/dsh-token-meter'
import { expect, it, vi } from 'vitest'
import { replaceClosedWork } from '../src/work-surface.ts'

// Detached rc.1 Session, surface replay and meter. No provider or account.
function create(seed?: readonly SessionEvent[]) {
  const log = checkSessionLog(SessionId('test-work'), undefined, seed, undefined, 'snapshot')
  const data = new ArraySessionData(log, {} as SessionDataService)
  return Session.fromData(data, { mode: seed ? 'restore' : 'create' })
}
const meter = new TokenMeter(new Context())
const append = { surfaceOp: 'append' as const }
const text = (text: string) => ({ type: 'text' as const, text })
const owner = (value: string) => createUserMessage({ source: { kind: 'user' }, content: [text(value)] })
const block = (name: string, id: string): ToolCallBlock => ({ type: 'tool-call', name, id: ToolCallId(id), arguments: '{}' })
const step = (turn: number, step = 1) => ({ turn, step })
const answer = (session: Session, turn: number, content: ContentBlock[], step = 1, interrupted = false) =>
  session.append('assistant/message', { turn, step, stream: [], ...(interrupted && { interrupted: true }),
    message: createAssistantMessage({ source: { provider: 'fixture', model: 'sample' }, content }) }, append)
const call = (session: Session, turn: number, block: ToolCallBlock) =>
  session.append('tool/call', { ...step(turn), callId: block.id, name: block.name, arguments: block.arguments }).seq
const receipt = (session: Session, turn: number, callId: ToolCallId, seq: SessionSeq, isError = false) =>
  session.append('tool/result', { ...step(turn), message: createToolResultMessage({ callId, content: [text('公开回执')], isError }) },
    { ...append, sourceEventSeqs: [seq] })
function close(session: Session, turn: number, fromTool = false) {
  if (fromTool) {
    session.append('step/end', step(turn))
    session.append('step/start', step(turn, 2))
  }
  answer(session, turn, [text('本轮文字答复')], fromTool ? 2 : 1)
  session.append('step/end', step(turn, fromTool ? 2 : 1))
  session.append('turn/end', { turn, reason: { kind: 'completed' } })
}
function open(session: Session, turn: number, message: UserMessage = owner('馆藏材料'.repeat(80))) {
  const start = session.append('turn/start', { turn }).seq
  session.append('step/start', step(turn))
  session.append('user/message', message, append)
  return start
}
function proposal(session: Session, turn: number, mode: 'direct' | 'nested' | 'parallel' = 'direct', revision = 1, clock?: UserMessage) {
  const turnStart = open(session, turn)
  if (clock) session.append('user/message', clock, append)
  const work = block(mode === 'nested' ? 'jingshen_practice' : 'jingshen_work', 'handoff-' + turn)
  answer(session, turn, mode === 'parallel' ? [work, block('read', 'second')] : [work])
  const seq = call(session, turn, work)
  const notice = createUserMessage({ source: { kind: 'spirit-work', form: 'notice', summary: '交接', startSeq: turnStart,
    callId: work.id, revision, work: { subject: '馆藏', account: '旧段已核对，保留原页码', materials: [{ messageId: 'native:' + 'a'.repeat(64) }] } },
  content: [text('模型交接及所选原件的节选')] })
  return { session, turnStart, meter, notice, check: vi.fn(), call: seq, work }
}

it('accounts for the exact closed span, preserves the open call and replays a subsequent handoff in surface order', async () => {
  const s = create()
  const head = s.append('system/message', { ...step(1), message: createSystemMessage('固定指令') }, append)
  // More than a page of log records. Include a fully answered native call.
  for (let turn = 1; turn <= 50; turn++) {
    open(s, turn)
    if (turn === 5) {
      const read = block('read', 'observation')
      answer(s, turn, [read])
      receipt(s, turn, read.id, call(s, turn, read))
    }
    close(s, turn, turn === 5)
  }
  const input = proposal(s, 51)
  const before = await s.readEvents(), price = meter.measure(s)
  const active = s.surface.nodes.filter(seq => seq >= input.turnStart)
  const shadowed = s.surface.nodes.filter(seq => seq < input.turnStart && seq !== head.seq)
  const result = await replaceClosedWork(input)
  expect(result.applied).toBe(true)
  if (!result.applied) throw new Error(result.reason)
  expect(result.turns).toBe(50)
  expect(input.check).toHaveBeenCalledOnce()
  expect(s.surface.nodes).toEqual([head.seq, result.seq, ...active])
  expect(meter.measure(s).totalTokens).toEqual(price.totalTokens - result.beforeTokens + result.afterTokens)
  const after = await s.readEvents()
  expect(after.slice(0, before.length)).toEqual(before)
  expect(after.slice(before.length)).toMatchObject([
    { type: 'compaction/prune', data: { shadowedSeqs: shadowed, shadowedRange: result.shadowedRange,
      shadowedTokenCount: price.nodes.filter(n => shadowed.includes(n.seq)).reduce((sum, n) => sum + n.heuristicTokens, 0) } },
    { type: 'user/message', data: input.notice, sourceEventSeqs: [input.call, before.length, ...shadowed],
      surfaceOp: { op: 'replace', startSeq: shadowed[0], endSeq: shadowed.at(-1) } },
  ])
  expect(JSON.stringify(s.deriveMessages())).not.toContain('公开回执')
  receipt(s, 51, input.work.id, input.call)
  close(s, 51, true)
  const restored = create(await s.readEvents())
  expect(restored.deriveMessages()).toEqual(s.deriveMessages())
  const next = await replaceClosedWork(proposal(restored, 52, 'direct', 2))
  expect(next).toMatchObject({ applied: true, turns: 1, shadowedRange: { start: result.seq } })
  expect(restored.surface.nodes).not.toContain(result.seq)
  expect((await restored.readEvents())[result.seq]?.data).toEqual(input.notice)
  expect(create(await restored.readEvents()).deriveMessages()).toEqual(restored.deriveMessages())
})

it.each(['failed', 'missing', 'wrong-id', 'wrong-source', 'unread'])('retains an entire earlier turn with %s tool evidence', async kind => {
  const s = create(), start = open(s, 1)
  const read = block('read', 'old')
  answer(s, 1, [read])
  const seq = call(s, 1, read)
  if (kind !== 'missing') receipt(s, 1, kind === 'wrong-id' ? ToolCallId('other') : read.id, kind === 'wrong-source' ? start : seq, kind === 'failed')
  if (kind === 'unread') {
    s.append('step/end', step(1))
    s.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  } else close(s, 1, true)
  const input = proposal(s, 2)
  const before = s.seq
  expect(await replaceClosedWork(input)).toMatchObject({ applied: false })
  expect(s.seq).toBe(before)
})

it.each(['system', 'developer', 'instructions', 'checkpoint', 'principal', 'image', 'interrupted', 'aborted', 'permission'])(
  'keeps the %s boundary and everything before it', async kind => {
    const s = create()
    open(s, 1)
    close(s, 1)
    open(s, 2)
    if (kind === 'system') s.append('system/message', { ...step(2), message: createSystemMessage('新指令') }, append)
    if (kind === 'developer') s.append('developer/message', { ...step(2), message: createDeveloperMessage({
      source: { kind: 'tool-registry' }, content: [{ type: 'tool-removal', toolName: 'old' }] }) }, append)
    if (kind === 'permission') s.append('approval/policy', { policy: 'test' } as never)
    if (kind === 'image') s.append('user/message', createUserMessage({ source: { kind: 'user' },
      content: [{ type: 'image', attachment: {} as never }] }), append)
    if (['instructions', 'checkpoint', 'principal'].includes(kind)) {
      const source = kind === 'instructions' ? { kind: 'agent-instructions', form: 'instructions' }
        : kind === 'checkpoint' ? { kind: 'compact-checkpoint', compactionId: 'native' }
          : { kind: 'user', principal: 'delegated' }
      s.append('user/message', createUserMessage({ source: source as UserMessage['source'], content: [text('不可覆盖')] }), append)
    }
    answer(s, 2, [text('不越过这次交换')], 1, kind === 'interrupted')
    s.append('step/end', step(2))
    s.append('turn/end', { turn: 2, reason: kind === 'aborted' ? { kind: 'aborted', reason: 'user' } as never : { kind: 'completed' } })
    const protectedNodes = s.surface.nodes
    open(s, 3)
    close(s, 3)
    const changed = await replaceClosedWork(proposal(s, 4))
    expect(changed).toMatchObject({ applied: true, turns: 1 })
    expect(s.surface.nodes.slice(0, protectedNodes.length)).toEqual(protectedNodes)
  })

it.each(['nested', 'parallel', 'wrong-turn', 'stale', 'larger', 'unpriced'] as const)('leaves the surface unchanged on %s calls', async kind => {
  const s = create()
  open(s, 1)
  close(s, 1)
  const input = proposal(s, 2, kind === 'nested' || kind === 'parallel' ? kind : 'direct')
  const before = s.surface.nodes
  const action = replaceClosedWork({ ...input,
    ...(kind === 'wrong-turn' && { turnStart: 0 }),
    ...(kind === 'larger' && { notice: { ...input.notice, content: [text('超长'.repeat(5000))] } }),
    ...(kind === 'unpriced' && { meter: { measure: () => ({ ...meter.measure(s), nodes: [] }), estimateMessage: meter.estimateMessage } }),
  })
  if (kind === 'stale') s.append('step/end', step(2))
  expect(await action).toMatchObject({ applied: false })
  expect(s.surface.nodes).toEqual(before)
  expect((await s.readEvents()).some(event => event.type === 'compaction/prune')).toBe(false)
})

it('rechecks authorization at commit and atomically rejects a malformed second event', async () => {
  const s = create()
  open(s, 1)
  close(s, 1)
  const input = proposal(s, 2), before = await s.readEvents()
  await expect(replaceClosedWork({ ...input, check: () => { throw new Error('revoked') } })).rejects.toThrow('revoked')
  expect(await s.readEvents()).toEqual(before)
  const invalid = { ...input.notice, invalid: BigInt(1) }
  await expect(replaceClosedWork({ ...input, notice: invalid })).rejects.toThrow(/JSON-serializable/)
  expect(await s.readEvents()).toEqual(before)
})

it('starts at the named native owner turn, without mistaking identical text, the second post or a reply for its start', async () => {
  const s = create(), first = owner('相同正文'), second = owner('相同正文')
  open(s, 1, owner('相同正文'))
  close(s, 1)
  const kept = s.surface.nodes
  open(s, 2, first)
  s.append('user/message', second, append)
  close(s, 2)
  open(s, 3)
  close(s, 3)
  const reply = s.deriveMessages().at(-1)!
  const input = proposal(s, 4)
  const before = await s.readEvents()
  for (const fromNativeId of ['missing', second.id, reply.id, s.deriveMessages().at(-2)!.id]) {
    expect(await replaceClosedWork({ ...input, fromNativeId })).toMatchObject({ applied: false })
    expect(await s.readEvents()).toEqual(before)
  }
  expect(await replaceClosedWork({ ...input, fromNativeId: first.id })).toMatchObject({ applied: true, turns: 2 })
  expect(s.surface.nodes.slice(0, kept.length)).toEqual(kept)
  expect(s.deriveMessages().some(m => m.id === first.id || m.id === second.id)).toBe(false)
})

it('declines the entire addressed interval when an intervening host instruction protects an earlier turn', async () => {
  const s = create(), old = owner('较早话题')
  open(s, 1, old)
  close(s, 1)
  open(s, 2)
  s.append('system/message', { ...step(2), message: createSystemMessage('更新工作区约束') }, append)
  close(s, 2)
  open(s, 3)
  close(s, 3)
  const input = proposal(s, 4), before = s.seq
  expect(await replaceClosedWork({ ...input, fromNativeId: old.id })).toMatchObject({ applied: false })
  expect(s.seq).toBe(before)
})

it('retains a prior work notice positioned just before an explicitly chosen turn', async () => {
  const s = create()
  open(s, 1)
  close(s, 1)
  const input = proposal(s, 2), fromNativeId = s.deriveMessages().at(-2)!.id
  const first = await replaceClosedWork(input)
  if (!first.applied) throw new Error(first.reason)
  receipt(s, 2, input.work.id, input.call)
  close(s, 2, true)
  const next = await replaceClosedWork({ ...proposal(s, 3, 'direct', 2), fromNativeId })
  if (!next.applied) throw new Error(next.reason)
  expect(s.surface.nodes.slice(0, 2)).toEqual([first.seq, next.seq])
  expect(s.deriveMessages()[0]).toEqual(input.notice)
})

function reading(sample: string, sectionName = 'time-context', frame = sample) {
  // The optional host clock augments the runtime's MessageSourceMap.
  return createUserMessage({ source: { kind: 'time-context', form: 'snapshot',
    sections: [{ name: sectionName, text: sample }] } as unknown as UserMessage['source'],
    content: [text('<system-reminder>\n' + frame + '\n</system-reminder>')] })
}

it('keeps the current host clock and exposes the original range when earlier snapshots are superseded', async () => {
  const s = create(), clocks = []
  for (const turn of [1, 2]) {
    open(s, turn)
    clocks.push(s.append('user/message', reading('旧采样 ' + turn), append))
    close(s, turn)
  }
  const current = reading('本次采样')
  const input = proposal(s, 3, 'direct', 1, current)
  const retainedSeq = s.surface.nodes.at(-2)!
  const change = await replaceClosedWork(input)
  expect(change).toMatchObject({ applied: true, turns: 2, clockTrace: { sessionId: s.id, samples: 2,
    startSeq: clocks[0]!.seq, throughSeq: clocks[1]!.seq, retainedSeq } })
  expect(s.deriveMessages().filter(message => String(message.source.kind) === 'time-context')).toEqual([current])
  const events = await s.readEvents()
  for (const clock of clocks) {
    expect(events[clock.seq]).toEqual(clock)
    expect(events.at(-1)?.sourceEventSeqs).toContain(clock.seq)
  }
  expect(create(events).deriveMessages()).toEqual(s.deriveMessages())
})

it.each(['missing', 'other-section', 'different-frame', 'owner-lookalike', 'old-format'])(
  'protects the previous clock for a %s snapshot', async kind => {
    const s = create()
    open(s, 1)
    s.append('user/message', reading('旧采样', kind === 'old-format' ? 'other-clock' : 'time-context'), append)
    close(s, 1)
    const current = kind === 'missing' ? undefined : kind === 'other-section' ? reading('当前采样', 'other-clock')
      : kind === 'different-frame' ? reading('当前采样', 'time-context', '不可替代')
        : kind === 'owner-lookalike' ? owner('<system-reminder>\n当前采样\n</system-reminder>') : reading('当前采样')
    const input = proposal(s, 2, 'direct', 1, current), before = await s.readEvents()
    expect(await replaceClosedWork(input)).toMatchObject({ applied: false })
    expect(await s.readEvents()).toEqual(before)
  })
