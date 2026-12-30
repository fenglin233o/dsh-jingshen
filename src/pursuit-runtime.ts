import type { Agent } from '@deepseek-ai/dsh-agent'
import { createUserMessage, type ContextFormed, type UserMessage } from '@deepseek-ai/dsh-llm'
import { SessionLogOffset, type SessionEvent } from '@deepseek-ai/dsh-session'
import type { ToolRunContext } from '@deepseek-ai/dsh-tools'
import type { Action } from './activity.ts'
import { Pursuit, requestsCompletion, excludesWork, ownerLimits, readOnlyInspection, restrictedOperation, type PursuitDecision } from './pursuit.ts'

declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'spirit-pursuit': { kind: 'spirit-pursuit'; goalId: string; revision: number } & ContextFormed
  }
}

const owner = (m: UserMessage) => m.source.kind === 'user' && !Object.hasOwn(m.source, 'principal')
const textOf = (m: UserMessage) => m.content.flatMap(b => b.type === 'text' ? [b.text] : []).join('\n')
const route = (agent: Agent) => {
  const m = agent.model.current()
  return m ? JSON.stringify([m.provider, m.model, m.reasoningEffort ?? null]) : ''
}
const ownerQueued = (a: Agent) => a.inbox.nextTurn.some(owner) || a.inbox.nextStep.some(owner)
const cancel = /^(?:请|先|立即|马上|给我|现在|好[，, ]*)*(?:停下?|暂停|停止|取消|不用做了|别做了|不要继续|别继续|stop|cancel|pause)(?:来|吧|了|一下|当前|这个|这次|工作|任务|运行|执行|继续|推进|活动|目标|做|\s|[。！，.!])*$/iu
const directCall = (exec: ToolRunContext) => !exec.parent && exec.rootCallId === exec.callId

/** Keeps the next decision inside DSH's existing model, approvals, native
 * inbox and cancellation path. There is no poll or synthetic owner request. */
export class PursuitRuntime {
  private timer?: ReturnType<typeof setTimeout>
  private checking = false
  private closed = false
  private queued?: string
  private attached?: number
  private candidate?: { sessionId: string; startSeq: number; ownerSeq: number; ownerMessageId: string; goal: string; route: string }
  private admitted?: { startSeq: number; ownerId: string }
  private direct?: { startSeq: number; steps: number; tools: number; since: number; limits: ReturnType<typeof ownerLimits> }
  private solo?: string
  constructor(readonly goal: Pursuit, private agent: () => Agent | undefined,
    private authorize: (agent: Agent, revision: number) => void) {}

  close() { this.closed = true; clearTimeout(this.timer) }
  get busy() { return !!this.goal.active }
  /** The owner can interrupt even when DSH is blocked on an approval and
   * would otherwise leave the stop message waiting behind that approval. */
  submitted(agent: Agent, text: string) {
    if (!this.goal.active || !cancel.test(text.trim())) return
    this.goal.stop('本人要求停止当前工作。')
    this.schedule()
    if (this.attached !== undefined) agent.cancel({ kind: 'user' }, { keepInbox: true })
  }
  context(startSeq: number | null) {
    if (this.attached !== startSeq) return
    const g = this.goal.view()
    if (!g) return
    return { ...g, observed: g.observed.slice(-12),
      ...(g.recovery && { restriction: '先用只读工具核实当前工作区或原始记录。不得重放未确认的外部动作。' }) }
  }
  issue(startSeq?: number) {
    const g = this.goal.last
    if (!g || g.lastTurnStart !== startSeq) return
    if (['limit', 'failed', 'blocked', 'choice', 'stopped'].includes(g.phase)) return '持续工作已停下。' + g.reason
    if (g.phase === 'waiting') return '暂时等待。' + g.reason
  }
  /** Only accept a process-local notice offered to this exact session and
   * revision. A persisted stale notice is consumed without a model request. */
  admit(agent: Agent, startSeq: number, offered: UserMessage[], messages: UserMessage[], inCall: boolean) {
    const g = this.goal.active
    const real = offered.findLast(m => owner(m) && messages.some(n => n.id === m.id && owner(n)))
    const notices = offered.filter(m => m.source.kind === 'spirit-pursuit')
    const ownNotice = notices.find(m => m.id === this.queued && m.source.kind === 'spirit-pursuit' && g
      && m.source.goalId === g.id && m.source.revision === g.revision && messages.some(n => n.id === m.id))
    const valid = !real && ownNotice && !ownerQueued(agent) && this.goal.check(route(agent))
    if (notices.some(m => m.id === this.queued)) this.queued = undefined
    if (notices.length) {
      messages = messages.filter(m => m.source.kind !== 'spirit-pursuit' || valid && m.id === ownNotice!.id)
      if (!valid && offered.length === notices.length) return []
    }
    this.solo = undefined
    if (real) {
      const goal = textOf(real)
      this.direct = !inCall ? { startSeq, steps: 1, tools: 0, since: Date.now(), limits: ownerLimits(goal) } : undefined
      if (this.direct && cancel.test(goal.trim())) this.direct.limits.tools = 0
      if (g && (cancel.test(goal.trim()) || excludesWork(goal))) {
        this.goal.stop('本人要求停下或限制后续操作。')
        this.attached = undefined
        this.schedule()
      } else if (g && !inCall && requestsCompletion(goal) && g.ownerMessageId !== real.id) {
        this.goal.stop('本人发来了新的持续工作请求，旧目标不再自动执行。')
        this.attached = undefined
      } else if (g && g.ownerMessageId !== real.id) {
        // Do not credit an unrelated question's actions to the old mandate.
        // After responding, reconcile the original work in its own step.
        this.attached = undefined
        this.goal.restrict(goal)
        if (this.goal.active && g.phase !== 'waiting') this.goal.recover('本人发来新消息，收到后须另行核实原工作的现况。')
        this.schedule()
      }
      this.candidate = undefined
      this.admitted = !inCall && goal.trim() && goal.length <= 8000 && !cancel.test(goal.trim()) && !excludesWork(goal)
        ? { startSeq, ownerId: real.id } : undefined
    } else if (this.direct?.startSeq === startSeq && this.attached !== startSeq) this.direct.steps++
    if (this.goal.active && valid) this.attached = startSeq
    if (this.attached === startSeq) {
      const held = this.goal.active && (!this.goal.check(route(agent)) || this.goal.active.phase === 'paused')
      if (held || ownerQueued(agent) || !this.goal.step(startSeq)) throw new Error('持续工作当前不可接续。')
    }
    return messages
  }
  observe(agent: Agent, startSeq: number | null, event: SessionEvent) {
    if (this.closed) return
    if (event.type === 'user/message' && this.admitted && this.admitted.startSeq === startSeq
      && event.data.id === this.admitted.ownerId && owner(event.data) && event.surfaceOp === 'append') {
      const goal = textOf(event.data)
      this.candidate = { sessionId: agent.id, startSeq, ownerSeq: event.seq, ownerMessageId: event.data.id, goal, route: route(agent) }
      this.admitted = undefined
      if (this.goal.enabled && !this.goal.active && !ownerQueued(agent) && this.goal.last?.ownerMessageId !== event.data.id && requestsCompletion(goal)) {
        this.goal.begin(this.candidate)
        this.attached = startSeq
        this.schedule()
      }
    }
    if (event.type === 'turn/end') {
      const { reason } = event.data
      if (this.attached !== undefined && this.goal.active && this.goal.active.phase !== 'paused') {
        if (reason.kind === 'aborted' && reason.reason.kind === 'disposed' || reason.kind === 'interrupted')
          this.goal.recover('主会话曾中断，先核实实际状态。')
        else if (reason.kind === 'blocked' && ownerQueued(agent)) {
          // Admission yielded to a direct owner input. It must be evaluated
          // before any more actions under this assignment.
        } else if (reason.kind !== 'completed' && this.goal.active.phase !== 'waiting')
          this.goal.stop('宿主回合结束，原因是 ' + reason.kind + '。', reason.kind === 'aborted' ? 'stopped' : 'failed')
      }
      this.candidate = undefined; this.admitted = undefined; this.direct = undefined
      this.attached = undefined; this.queued = undefined
      this.schedule()
      return
    }
    if (event.type === 'assistant/message' && !event.data.interrupted) {
      const calls = event.data.message.content.filter(b => b.type === 'tool-call')
      this.solo = calls.length === 1 && calls[0]?.name === 'jingshen_pursue' ? calls[0].id : undefined
    }
    if (startSeq === this.attached) this.goal.observe(event)
  }
  decide(agent: Agent, startSeq: number | null, input: PursuitDecision, exec: ToolRunContext) {
    if (startSeq === null || !directCall(exec) || this.solo !== exec.callId || exec.agent !== agent || ownerQueued(agent))
      throw new Error('仅接受主会话模型当前步骤的独立调用。')
    if (!this.goal.active && input.action === 'plan' && this.candidate?.startSeq === startSeq
      && this.candidate.route === route(agent) && input.expectedRevision === 0 && input.criteria && input.next && !input.until && !input.evidence) {
      this.goal.begin(this.candidate, this.direct)
      this.attached = startSeq
    }
    if (this.attached !== startSeq || !this.goal.check(route(agent))) throw new Error('只能从当前本人请求开始，或接续同一目标。')
    const result = this.goal.decide(input)
    this.schedule()
    return result
  }
  guard(agent: Agent, startSeq: number | null, exec: Pick<ToolRunContext, 'name' | 'arguments'>, reserve = false) {
    const inspection = exec.name === 'jingshen_pursue' || readOnlyInspection(exec.name, exec.arguments)
    const direct = this.direct
    if (this.goal.enabled && direct && direct.startSeq === startSeq && this.attached !== startSeq) {
      const refusal = restrictedOperation(direct.limits, exec.name, exec.arguments)
      if (refusal) return refusal
      if (reserve && ++direct.tools > direct.limits.tools || direct.steps > direct.limits.steps || Date.now() - direct.since >= direct.limits.ms)
        return '已达到本人指定的操作上限。'
    }
    if (this.attached !== startSeq) return
    const g = this.goal.active
    if (!g || !this.goal.check(route(agent)) || g.phase === 'paused' || g.phase === 'waiting' || ownerQueued(agent))
      return '当前工作已停下或本人已发来新的输入。'
    const refusal = restrictedOperation(g, exec.name, exec.arguments)
    if (refusal) {
      this.goal.stop(refusal, 'blocked')
      return refusal
    }
    if (g.recovery && !inspection)
      return '先只读核实实际状态，避免重复执行中断前的操作。'
    if (reserve && !this.goal.reserveTool()) return g.reason
  }
  private notice() {
    const g = this.goal.active!
    const note = createUserMessage({
      source: { kind: 'spirit-pursuit', form: 'notice', summary: '继续核对未结目标', goalId: g.id, revision: g.revision },
      content: [{ type: 'text', text: '工作记录仍未结案。依据当前 pursuit、原请求范围和实际回执作下一步判断。上一条发言已经处理，勿重复。'
        + (g.recovery ? '中断或等待后先只读核实实际状态。' : '') + '这不是新指令或授权。' }],
    })
    this.queued = note.id
    return note
  }
  continue(agent: Agent, startSeq: number | null) {
    if (this.attached !== startSeq || !this.goal.check(route(agent)) || ownerQueued(agent) || agent.inbox.nextStep.length) return
    if (this.goal.yield()) agent.steer(this.notice())
    this.schedule()
  }
  control(action: 'pause' | 'resume' | 'stop' | 'permissions') {
    this.goal.control(action)
    this.queued = undefined
    this.schedule()
  }

  /** At most one deadline. No periodic work is created. Waking after a
   * restart, explicit resume or timed wait revalidates the original log. */
  private schedule() {
    clearTimeout(this.timer)
    const g = this.goal.active
    if (this.closed || !g) return
    const due = Math.min(Date.parse(g.expiresAt), g.phase === 'waiting' ? Date.parse(g.until!) : Infinity)
    this.timer = setTimeout(() => {
      if (this.closed || this.goal.active !== g) return
      if (!this.goal.check()) {
        if (this.attached !== undefined) this.agent()?.cancel({ kind: 'hook', reason: g.reason }, { keepInbox: true })
        return
      }
      if (g.phase === 'waiting' && Date.parse(g.until!) <= Date.now()) this.goal.recover('等待时刻已到，需重新核实结果。')
      this.schedule()
      this.idle()
    }, Math.max(0, due - Date.now()))
    this.timer.unref()
  }
  idle() {
    if (this.closed || this.checking || this.queued || this.attached !== undefined) return
    this.schedule()
    const g = this.goal.active, agent = this.agent()
    if (!g || g.phase !== 'recovering' || !agent || agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length) return
    const { revision, grant, ownerSeq } = g
    this.checking = true
    void agent.session.readEvents(SessionLogOffset(ownerSeq), SessionLogOffset(ownerSeq + 1)).then(([source]) => {
      if (this.closed || this.goal.active !== g || revision !== g.revision || this.agent() !== agent || !this.goal.check(route(agent))) return
      if (!source || source.type !== 'user/message' || source.seq !== ownerSeq || !agent.session.isOwnSeq(source.seq)
        || !owner(source.data) || source.data.id !== g.ownerMessageId || textOf(source.data) !== g.goal)
        return this.goal.stop('没有找到相符的原始本人请求，不自动接续。', 'blocked')
      this.authorize(agent, grant)
      if (agent.status !== 'idle' || agent.inbox.nextStep.length || agent.inbox.nextTurn.length || this.queued) return
      agent.followup(this.notice())
    }).catch(() => {
      if (!this.closed && this.goal.active === g && revision === g.revision) this.goal.stop('恢复时无法核实原请求、权限或会话状态。', 'blocked')
    }).finally(() => { this.checking = false })
  }
}

/** A running native assignment already has a mandate, current version and
 * report protocol. Do not invent another owner goal or another assignment.
 * Before releasing its slot, allow it to act on actual new receipts. */
export class AssignmentReview {
  private turn = -1
  private until = 0
  private steps = 0
  private through = -1
  private prompted = false
  constructor(private limit: number, private minutes: number) {}
  enter(turn: number, messages: UserMessage[]) {
    if (this.turn !== turn) {
      this.turn = turn
      this.until = Date.now() + this.minutes * 60_000
      this.steps = 0; this.through = -1; this.prompted = false
    }
    this.steps++
    return messages.filter(m => m.source.kind !== 'spirit-mediation' || m.source.turn === turn)
  }
  offer(agent: Agent, turn: number, recent: readonly Action[]) {
    if (this.turn !== turn || this.steps >= this.limit || Date.now() >= this.until || agent.inbox.nextStep.length || agent.inbox.nextTurn.length) return
    const last = recent.findLast(a => a.turn === turn && a.status === 'returned'
      && !['jingshen_reply', 'jingshen_say', 'jingshen_report', 'jingshen_intent', 'jingshen_expression', 'jingshen_react'].includes(a.name))
    if (this.prompted && (!last || last.seq <= this.through)) return
    this.through = last?.seq ?? -1
    this.prompted = true
    const notice = createUserMessage({
      source: { kind: 'spirit-mediation', turn, form: 'notice', summary: '核对未结束的原派工' },
      content: [{ type: 'text', text: '派工尚未提交结论。按原范围和实际回执继续，核对后用 jingshen_report 提交成果。确实需要等待、本人决定或无法继续时，请明确报告实际条件。没有新授权。' }],
    })
    agent.steer(notice)
  }
}
