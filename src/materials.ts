import { z } from 'zod'
import { latestAssignment, ticketStage } from '../upstream/src/core/index.ts'
import type { Conversation } from './conversation.ts'
import type { HarnessBridge } from './harness-bridge.ts'
import type { PersonalService } from './service.ts'

export interface MaterialAddress {
  sessionId?: string
  messageId?: string
  throughSeq?: number
  callId?: string
  offset?: number
  size?: number
}

interface Access {
  sessionId: string | undefined
  conversation: Pick<Conversation, 'mainId' | 'requireMessage'>
  syncChat(): Promise<void>
  bridge: Pick<HarnessBridge, 'read'>
  signal: AbortSignal
  check(): void
}

// JSON and the chat editor both address JS strings. Keep durable offsets in
// UTF-16 code units and never add an ellipsis to an original text fragment.
function fragment(value: string, { offset = 0, size = 4000 }: MaterialAddress) {
  if (!Number.isSafeInteger(size) || size < 1 || size > 4000) throw new Error('每次读取的 size 须在 1 至 4000 之间')
  const splitsPair = (i: number) => /[\uD800-\uDBFF]/u.test(value.charAt(i - 1)) && /[\uDC00-\uDFFF]/u.test(value.charAt(i))
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > value.length || splitsPair(offset)) {
    throw new Error('offset 超出原文或落在一个字符内部，请使用 nextOffset')
  }
  let end = Math.min(value.length, offset + size)
  if (splitsPair(end)) end--
  if (end === offset && offset < value.length) throw new Error('size 太小，无法完整读取首个字符')
  return { historical: true as const, text: value.slice(offset, end), offset, total: value.length,
    nextOffset: end < value.length ? end : null }
}

const seq = z.number().int().nonnegative()
const identity = z.string().min(1)
const call = z.object({ type: z.literal('tool/call'), seq,
  data: z.object({ turn: seq, step: seq, callId: identity, name: identity }) })
const receipt = z.object({ type: z.literal('tool/result'), surfaceOp: z.literal('append'), seq, time: z.number(),
  sourceEventSeqs: z.tuple([seq]),
  data: z.object({ turn: seq, step: seq, message: z.object({
    role: z.literal('tool'), source: z.object({ kind: z.literal('tool'), callId: identity }),
    toolCallId: identity, isError: z.boolean().optional(),
    content: z.array(z.object({ type: z.string(), text: z.unknown().optional() })),
  }) }),
})

/** Resolve an address in the receiving main chat. No second transcript,
 * private presentation data, arguments, spill files or live-world inference.
 * A successful read of an earlier error must still report that error. */
export async function readMaterial(input: MaterialAddress, access: Access) {
  const verify = () => { access.signal.throwIfAborted(); access.check() }
  verify()
  const { conversation, sessionId } = access
  if (!sessionId || sessionId !== conversation.mainId || input.sessionId !== undefined && input.sessionId !== sessionId) {
    throw new Error('只能回读本主会话的材料')
  }
  const { messageId, throughSeq, callId } = input
  if (messageId !== undefined) {
    if (throughSeq !== undefined || callId !== undefined) throw new Error('消息和工具回执需分开读取')
    await access.syncChat()
    verify()
    const { id, cursor, source, author, text, at, replyTo } = conversation.requireMessage(messageId)
    return { kind: 'chat' as const, sessionId, messageId: id, cursor, source, author, at,
      ...(replyTo && { replyTo: replyTo.id }), ...fragment(text, input) }
  }
  if (throughSeq === undefined || !Number.isSafeInteger(throughSeq) || throughSeq < 0) {
    throw new Error('需要消息 messageId 或工具回执的准确 throughSeq')
  }
  // rc.1 cuts inclusively at throughSeq. A message-aligned page includes
  // the entire batch back to the originating assistant message.
  const page = await access.bridge.read(sessionId, { throughSeq, maxMessages: 1, signal: access.signal })
  verify()
  const result = receipt.safeParse(page.records.at(-1)?.event).data
  if (page.sessionId !== sessionId || page.cursor !== throughSeq || !result || result.seq !== throughSeq) {
    throw new Error('该位置没有可核对的原生工具回执')
  }
  const [callSeq] = result.sourceEventSeqs
  const origin = call.safeParse(page.records.find(row => row.event.seq === callSeq)?.event).data
  const { turn, step, message } = result.data
  if (!origin || callSeq >= throughSeq || origin.data.turn !== turn || origin.data.step !== step
    || origin.data.callId !== message.toolCallId || message.source.callId !== message.toolCallId
    || callId !== undefined && callId !== message.toolCallId) throw new Error('原生工具调用和回执无法配对')
  // Same text-only projection as DSH extractTextContent with no separator.
  const text = message.content.flatMap(part => part.type === 'text' && typeof part.text === 'string' ? [part.text] : []).join('')
  return { kind: 'tool/result' as const, sessionId, throughSeq, callSeq, turn, step, time: result.time,
    name: origin.data.name, callId: message.toolCallId, status: message.isError ? 'error' as const : 'returned' as const,
    textOnly: true, ...fragment(text, input) }
}

const excerpt = (value: string) => value.length <= 160 ? value : value.slice(0, 160).toWellFormed() + '…'

/** Consult the same live ticket as execution. A worker's last report
 * alone cannot tell whether a newer input has put it back to work. */
export function workRecord(service: PersonalService, ticketId: string) {
  const ticket = service.require(ticketId)
  const report = latestAssignment(ticket)?.report
  return { id: ticket.id, title: ticket.title, ...ticketStage(ticket),
    ...(ticket.ended && { ended: { by: ticket.ended.by, outcome: ticket.ended.outcome } }),
    ...(report && { lastReport: { state: report.state, at: report.at, summary: excerpt(report.summary) } }),
    ...(ticket.attention && { question: excerpt(ticket.attention.question) }) }
}

export function pendingWork(service: PersonalService) {
  const { total, items } = service.ticketPage(0, 4, true)
  return total ? { pendingWork: { total, items: items.map(({ id }) => workRecord(service, id)) } } : {}
}
