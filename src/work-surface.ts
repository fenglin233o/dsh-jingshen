import { toolPairingBalancedAfter, toolPairingBalancedBefore } from '@deepseek-ai/dsh-compaction'
import type { ToolCallBlock, UserMessage } from '@deepseek-ai/dsh-llm'
import { isReplacementSurfaceEvent, isSurfaceEvent, SessionLogOffset, SessionSeq,
  type Session, type SessionEvent } from '@deepseek-ai/dsh-session'
import type { TokenMeter } from '@deepseek-ai/dsh-token-meter'

interface Transfer {
  session: Session
  turnStart: number
  meter: Pick<TokenMeter, 'measure' | 'estimateMessage'>
  notice: UserMessage
  /** First direct owner message of the earliest turn to include, if specified. */
  fromNativeId?: string
  /** Recheck the active grant, dispatch, cancellation and open turn before commit. */
  check(): void
}

const declined = (reason: string) => ({ applied: false as const, reason })
const textOnly = (message: { content: readonly { type: string }[] }) =>
  message.content.length > 0 && message.content.every(part => part.type === 'text')

// rc.1 records a single, framed section from the time-context producer. Treat
// changed formats conservatively. A date in user text never qualifies.
function clockSnapshot(event: SessionEvent) {
  if (event.type !== 'user/message' || event.surfaceOp !== 'append' || event.sourceEventSeqs) return false
  const { source, content } = event.data
  if (String(source.kind) !== 'time-context' || !('form' in source) || source.form !== 'snapshot'
    || source.sections?.length !== 1 || content.length !== 1) return false
  const part = source.sections[0], block = content[0]
  return part?.name === 'time-context' && typeof part.text === 'string' && !!part.text.trim()
    && block?.type === 'text' && block.text === '<system-reminder>\n' + part.text + '\n</system-reminder>'
}

/** An inner practice, programmatic dispatch or parallel call cannot speak for
 * the assistant that saw this exact surface. Permissions alone do not prove it. */
function directCall(current: readonly SessionEvent[], notice: UserMessage) {
  const open = current[0], source = notice.source
  if (open?.type !== 'turn/start' || source.kind !== 'spirit-work' || source.form !== 'notice'
    || source.startSeq !== open.seq || !textOnly(notice)) return
  if (current.some((event, i) => (i && event.type === 'turn/start') || event.type === 'turn/end'
    || isReplacementSurfaceEvent(event) || event.type === 'compaction/start')) return
  const step = current.findLastIndex(event => event.type === 'step/start')
  const start = current[step]
  if (start?.type !== 'step/start' || start.data.turn !== open.data.turn) return
  const active = current.slice(step + 1)
  const answer = active.find(event => event.type === 'assistant/message')
  const call = active.find(event => event.type === 'tool/call')
  if (!answer || !call || answer.seq >= call.seq || answer.data.interrupted
    || answer.data.message.source.kind !== 'model' || answer.data.turn !== open.data.turn
    || answer.data.step !== start.data.step || call.data.turn !== open.data.turn || call.data.step !== start.data.step
    || active.some(event => event.type === 'step/end' || event.type === 'tool/result'
      || event.type === 'tool/call' && event !== call || event.seq > answer.seq && isSurfaceEvent(event))) return
  const blocks = answer.data.message.content.filter(block => block.type === 'tool-call')
  const block = blocks[0]
  if (blocks.length === 1 && block?.id === source.callId && call.data.callId === block.id
    && block.name === 'jingshen_work' && call.data.name === block.name && block.arguments === call.data.arguments) return call.seq
}

/** Walk back only while work is eligible. A long-lived session can have many
 * millions of older log events behind its most recent handoff. */
async function* priorTurns(session: Session, end: number) {
  const floor = session.inheritedEventCount
  let turn: SessionEvent[] = []
  while (end > floor) {
    const begin = Math.max(floor, end - 256)
    const events = await session.readEvents(SessionLogOffset(begin), SessionLogOffset(end))
    if (events.length !== end - begin) return
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i]!
      if (!turn.length) {
        if (event.type === 'agent/inbox/spliced' || event.type === 'session/end-seed' && !event.data.inherited) continue
        if (event.type !== 'turn/end' || event.data.reason.kind !== 'completed') return
      }
      turn.push(event)
      if (event.type === 'turn/start') {
        yield turn.reverse()
        turn = []
      }
    }
    end = begin
  }
}

/** Require complete native text turns, including tool results that a subsequent
 * assistant message actually followed. Check IDs and source refs as well as the
 * host's count-based balance. Unknown producers, attachments, permissions,
 * instructions, schema updates, native summaries and errors stop the span. */
function closedSpan(events: readonly SessionEvent[], hasCurrentClock: boolean) {
  const start = events[0]!, end = events.at(-1)!
  if (start.type !== 'turn/start' || end.type !== 'turn/end' || start.data.turn !== end.data.turn) return
  const turn = start.data.turn, nodes: SessionSeq[] = [], owners: string[] = [], clocks: SessionSeq[] = []
  let step = 0, active = false, answered = false, previous: SessionSeq | undefined
  const pending = new Map<string, { block: ToolCallBlock; seq?: SessionSeq }>()
  for (const [index, event] of events.slice(1, -1).entries()) {
    if (isSurfaceEvent(event)) {
      if (!active) return
      if (isReplacementSurfaceEvent(event)) {
        // A prior handoff was logged inside the turn, but occupies the position
        // BEFORE that turn. Only absorb it together with its completed turn.
        if (previous !== undefined || event.type !== 'user/message' || event.data.source.kind !== 'spirit-work'
          || event.data.source.form !== 'notice' || event.data.source.startSeq !== start.seq
          || pending.get(event.data.source.callId)?.block.name !== 'jingshen_work'
          || events[index]?.type !== 'compaction/prune' || !textOnly(event.data)) return
        previous = event.seq
        continue
      }
      nodes.push(event.seq)
    }
    switch (event.type) {
      case 'step/start':
        if (active || event.data.turn !== turn || event.data.step !== ++step) return
        active = true
        break
      case 'step/end':
        if (!active || event.data.turn !== turn || event.data.step !== step || pending.size) return
        active = false
        break
      case 'user/message': {
        const { source } = event.data
        if (!textOnly(event.data)) return
        if (source.kind === 'user' && !Object.hasOwn(source, 'principal')) owners.push(event.data.id)
        else if (hasCurrentClock && clockSnapshot(event)) clocks.push(event.seq)
        else if (!('form' in source && ((source.kind === 'spirit-dialog' || source.kind === 'spirit-mediation' || source.kind === 'spirit-pursuit') && source.form === 'notice'
          || String(source.kind) === 'runtime-context' && source.form === 'snapshot'))) return
        answered = false
        break
      }
      case 'assistant/message': {
        const { message, interrupted } = event.data
        if (!owners.length || pending.size || interrupted || event.data.turn !== turn || event.data.step !== step
          || message.source.kind !== 'model') return
        for (const block of message.content) {
          if (block.type === 'text' || block.type === 'reasoning') continue
          if (block.type !== 'tool-call' || pending.has(block.id)) return
          pending.set(block.id, { block })
        }
        answered = !pending.size && message.content.some(block => block.type === 'text' && block.text.trim())
        if (!answered && !pending.size) return
        break
      }
      case 'tool/call': {
        const call = pending.get(event.data.callId)
        if (!call || call.seq !== undefined || event.data.turn !== turn || event.data.step !== step
          || call.block.name !== event.data.name || call.block.arguments !== event.data.arguments) return
        call.seq = event.seq
        break
      }
      case 'tool/result': {
        const { message, error } = event.data
        const call = pending.get(message.toolCallId)
        if (call?.seq === undefined || error || message.isError || !textOnly(message)
          || event.data.turn !== turn || event.data.step !== step || message.source.kind !== 'tool'
          || message.source.callId !== message.toolCallId || event.sourceEventSeqs?.length !== 1
          || event.sourceEventSeqs[0] !== call.seq) return
        pending.delete(message.toolCallId)
        break
      }
      case 'compaction/prune':
        if (events[index + 2]?.type !== 'user/message' || !isReplacementSurfaceEvent(events[index + 2]!)) return
        break
      case 'agent/inbox/spliced': case 'request/header': case 'request/context': break
      default: return
    }
  }
  if (active || !answered || !nodes.length) return
  if (previous !== undefined) nodes.unshift(previous)
  return { nodes, previous, owners, clocks }
}

/** A closed interval in surface order, never a deletion or a synthetic model
 * summary. Only earlier completed work can move. The open turn remains native,
 * including the tool request whose actual result will be appended by DSH. */
export async function replaceClosedWork({ session, turnStart, meter, notice, fromNativeId, check }: Transfer) {
  const revision = session.seq, surface = session.surface.nodes
  if (!Number.isSafeInteger(turnStart) || turnStart < session.inheritedEventCount || turnStart >= revision) return declined('当前回合不存在')
  const current = await session.readEvents(SessionLogOffset(turnStart), revision)
  const callSeq = directCall(current, notice)
  if (callSeq === undefined) return declined('需要当前回合的单独原生交接调用，且请求形成后历史未被替换')
  // The host's clock projection follows the original log. Do not assume a
  // replacement will trigger another reading, even after a long idle period.
  const clock = current.findLast(event => event.type === 'user/message' && String(event.data.source.kind) === 'time-context')
  const retained = clock && clockSnapshot(clock) && surface.includes(clock.seq) ? clock.seq : undefined
  const last = surface.findLastIndex(seq => seq < turnStart)
  let first = last + 1, turns = 0, anchored = fromNativeId === undefined
  let clockTrace: { sessionId: string; startSeq: number; throughSeq: number; samples: number; retainedSeq: number } | undefined
  for await (const events of priorTurns(session, turnStart)) {
    const span = closedSpan(events, retained !== undefined)
    if (!span || span.nodes.some((seq, i) => surface[first - span.nodes.length + i] !== seq)) break
    first -= span.nodes.length
    turns++
    if (retained !== undefined && span.clocks.length) {
      clockTrace = { sessionId: session.id, startSeq: span.clocks[0]!, throughSeq: clockTrace?.throughSeq ?? span.clocks.at(-1)!,
        samples: (clockTrace?.samples ?? 0) + span.clocks.length, retainedSeq: retained }
    }
    if (fromNativeId !== undefined && span.owners.includes(fromNativeId)) {
      if (span.owners[0] !== fromNativeId) return declined('须选取完整回合的第一条本人消息')
      // A notice written during this turn sits before it on the surface.
      // A specifically addressed interval cannot also absorb that earlier work.
      if (span.previous !== undefined) first++
      anchored = true
      break
    }
    if (span.previous !== undefined) break
  }
  if (session.seq !== revision) return declined('读取期间原生记录已改变')
  if (!anchored) return declined('指定的本人消息不在可连续交接的完整回合内')
  if (!turns) return declined('没有相邻、已答复且可安全交接的完整文字回合')
  const shadowedSeqs = surface.slice(first, last + 1)
  const start = shadowedSeqs[0]!, end = shadowedSeqs.at(-1)!
  if (!toolPairingBalancedBefore(session, start) || !toolPairingBalancedAfter(session, end)) return declined('区间边缘仍有未配对工具')
  const measured = meter.measure(session)
  if (measured.logRevision !== revision || surface.length !== measured.nodes.length
    || surface.some((seq, i) => measured.nodes[i]?.seq !== seq)) return declined('计量与原生消息顺序不一致')
  const priced = measured.nodes.slice(first, last + 1)
  const shadowedTokenCount = priced.reduce((sum, node) => sum + node.heuristicTokens, 0)
  const beforeTokens = priced.reduce((sum, node) => sum + node.tokens, 0)
  const afterTokens = meter.estimateMessage(notice)
  if (![beforeTokens, afterTokens, shadowedTokenCount].every(n => Number.isSafeInteger(n) && n > 0)
    || afterTokens >= beforeTokens) return declined('交接说明未能降低本段的估计输入量')
  check()
  if (session.seq !== revision) return declined('提交前原生记录已改变')
  const shadowedRange = { start, end }
  // rc.1 requires the heuristic shadow price immediately before replacement.
  // Batch validation rejects both events together. The cited call is additional
  // provenance and stays on the surface with the rest of the open turn.
  const [, committed] = session.append([
    ['compaction/prune', { shadowedRange, shadowedSeqs, shadowedTokenCount }],
    ['user/message', notice, { surfaceOp: { op: 'replace', startSeq: start, endSeq: end },
      sourceEventSeqs: [callSeq, SessionSeq(revision), ...shadowedSeqs] }],
  ])
  return { applied: true as const, seq: committed!.seq, shadowedRange, turns, nodes: shadowedSeqs.length,
    beforeTokens, afterTokens, ...(clockTrace && { clockTrace }) }
}
