import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection'
import { z } from 'zod'

// Session owns the log and restores the fold across restarts. Never retain a
// second copy of arguments, result bodies, model reasoning or permission grants.
const Call = z.object({
  turn: z.number(), startSeq: z.number(), step: z.number(), callId: z.string(), name: z.string(), seq: z.number(),
  status: z.enum(['pending', 'returned', 'error']), hostState: z.literal(true).optional(),
})
const Activity = z.object({
  ownerId: z.string().optional(), links: z.number(), reactions: z.number(), checkpointSeq: z.number(), startSeq: z.number(), recent: z.array(Call), checkpoint: z.array(Call),
})
export type Action = z.infer<typeof Call>
export type ActivityState = z.infer<typeof Activity>
export const activityProjection: ProjectionDefinition<'jingshenActivity', ActivityState> = {
  key: 'jingshenActivity', stateVersion: 1, stateSchema: Activity,
  init: () => ({ links: 0, reactions: 0, checkpointSeq: -1, startSeq: -1, recent: [], checkpoint: [] }),
  apply(state, event) {
    if (event.type === 'user/message' && event.data.source.kind === 'spirit-dialog') {
      const { links, reactions } = event.data.source
      return { ...state, links, reactions }
    }
    if (event.type === 'turn/start') return { ...state, startSeq: event.seq, ownerId: undefined }
    if (event.type === 'user/message' && event.data.source.kind === 'user' && !Object.hasOwn(event.data.source, 'principal'))
      return { ...state, ownerId: event.data.id }
    if (event.type === 'tool/call') {
      const { turn, step, callId, name } = event.data
      const call: Action = { turn, step, callId, name, startSeq: state.startSeq, seq: event.seq, status: 'pending' }
      if (name === 'jingshen_read' || name === 'jingshen_sessions') {
        try {
          const args = JSON.parse(event.data.arguments)
          if (args && (name === 'jingshen_read' ? (args.action ?? 'state') === 'state' : ['list', 'models'].includes(args.action))) call.hostState = true
        } catch { /* Malformed arguments are not a host observation. */ }
      }
      return { ...state, recent: [...state.recent.slice(-31), call] }
    }
    if (event.type === 'tool/result') {
      const { turn, step, message } = event.data
      const at = state.recent.findLastIndex(item => item.turn === turn && item.step === step
        && item.callId === message.toolCallId && item.status === 'pending')
      if (at < 0) return state
      return { ...state, recent: state.recent.with(at, {
        ...state.recent[at]!, seq: event.seq, status: message.isError ? 'error' : 'returned',
      }) }
    }
    // Only the checkpoint changes the recovery index in runtime context.
    // While history is live the route has the actual calls and tool messages.
    if (String(event.type) === 'compaction/summary') return { ...state, checkpointSeq: event.seq, checkpoint: state.recent.slice(-6) }
    return state
  },
}

export function checkpointContext(state: ActivityState) {
  if (!state.checkpoint.length) return {}
  return { beforeCompaction: state.checkpoint.map(({ startSeq, seq, name, status }) => ({ startSeq, throughSeq: seq, name, status })) }
}

const observation = (a: Action) => !['jingshen_say', 'jingshen_expression', 'jingshen_rest', 'jingshen_react', 'jingshen_reply'].includes(a.name)

/** Only a narrow compatibility path for a plain, first-person terminal
 * statement. It cannot grant a tool, pick parameters, declare success or edit
 * an answer. Explicit references are checked independently of language. */
export function discrepancy(answer: string, recent: readonly Action[], start: number, cites?: readonly string[], continuing = false): string | undefined {
  const here = recent.filter(a => a.startSeq === start && observation(a))
  const returned = here.filter(a => a.status === 'returned')
  if (cites?.some(id => !returned.some(a => a.callId === id))) return '所引调用没有匹配本轮已返回的工具记录。'
  const sentence = answer.trim()
  if (here.some(a => a.status === 'error') && /失败|拒绝|错误|出错|无权|被阻止|未能|未成功|failed|denied/iu.test(sentence)) return
  if (!continuing && /^(?:我(?:(?:现在|这就|马上|先|来|会|去|将)(?:去|来|先)?(?:查一下|查一查|查|核实|核对|检查|查看|读取|读一下|看看)(?![过了到])|(?:查一下|读一下|看看))|I(?:’ll|'ll| will) (?:check|look up|inspect|read)\b)[^。！？\n]{0,100}[。！.…]*$/iu.test(sentence)) {
    return '目前只有行动意向，尚未落实这一步。'
  }
  if (!returned.length && /^(?:我(?:本轮|刚刚|刚|已经|已)?(?:查询|核实|检查|查看|读取|查|核对)(?:了|过|到|完毕)|(?:已|已经)(?:查询|检查|读取|核实)(?:了|过|完毕)|I (?:just )?(?:checked|inspected|queried)\b)/iu.test(sentence)
    && !/上(?:次|轮)|此前|之前|历史|根据|从你|你(?:提供|给|发|贴|上传)|这段|上文|记录里|earlier|previous|you (?:provided|sent)/iu.test(sentence)) return '本轮没有与已完成检查对应的成功工具回执。'
  if (recent.some(a => a.startSeq < start && a.status === 'returned' && observation(a))
    && /^我(?:没有|看不到|找不到)(?:任何)?(?:之前|上轮|刚才|此前)的?(?:检查|查询|工具调用)记录[。！.]?$/u.test(sentence)) return '本会话保留了先前的工具回执，请核对原始记录与本轮范围。'
  if (returned.length && /^(?:我(?:本轮|刚才|这次)?(?:没有|没|从未|并未)(?:调用过?任何工具|做过?任何检查|查过|检查过|进行过?任何查询)(?=[。！.，,]|$)|I (?:did not|didn't) (?:use any tools|check anything))/iu.test(sentence)) return '本轮已有工具回执。'
  if (recent.some(a => a.status === 'returned' && (a.hostState && /DSH|宿主状态/u.test(sentence)
    || a.name === 'read' && /本地文件/u.test(sentence)))
    && /^我(?:现在|完全|根本)?(?:看不到|无法访问|不能读取|无法读取)(?:你的|本机的?)?(?:DSH(?:状态)?|宿主状态|本地文件)(?:[和与、及或](?:宿主状态|本地文件))?[。！.]?$/iu.test(sentence.replace(/\s+/gu, ''))) return '已有实际读取结果，请区分可见范围与仍不可见的部分。'
}
