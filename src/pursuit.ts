/** A continuing goal belongs to one direct owner request, not to the lifetime
 * of an assistant message, tool batch, context window or open-activity clock. */
import { createHash, randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { SessionEvent } from '@deepseek-ai/dsh-session'
import type { SpiritControl } from './control.ts'

const short = z.string().trim().min(1).max(600)
const position = z.number().int().nonnegative()
export const PursuitInput = z.object({
  action: z.enum(['plan', 'advance', 'review', 'followup', 'wait', 'choice', 'done', 'blocked', 'failed', 'cancel']),
  expectedRevision: position.describe('pursuit.revision。尚未建立时用 0。'),
  reason: short.describe('可公开的进展、核对结果、还需要什么或停止原因。勿写隐私或内部推理。'),
  criteria: z.array(short).min(1).max(8).optional().describe('plan 列出原请求的成果和验收条件，后续不可改写。'),
  next: short.optional().describe('plan、advance、followup、wait 必填。原范围内还要做什么。'),
  evidence: z.array(position).min(1).max(12).optional().describe('review 引用 pursuit.observed 中真实返回的 throughSeq，包含最近一次。'),
  until: z.iso.datetime({ offset: true }).optional().describe('wait 必填。确有异步条件时只等待到这个时刻，再核实。'),
}).strict()
export const PURSUIT_METHOD = '本人委托要持续做到成果的工作，用 jingshen_pursue 独立调用。已出现 pursuit 就接着处理。plan 从原请求确定验收条件和下一步，实际动用原生工具，advance 记录进展。review 引用真实回执逐项核对成果，发现范围内缺口用 followup 继续工作，核实全部达成才 done。随后交付结果和限制。确需本人决定用 choice，实际受阻用 blocked，失败用 failed，撤销用 cancel；有具体外部条件可 wait 一次。临时等待、交接和普通发言均不结案。所有判断限于当前真实授权。'
export type PursuitDecision = z.infer<typeof PursuitInput>
type Phase = 'planning' | 'working' | 'reviewing' | 'recovering' | 'waiting' | 'paused' | 'done' | 'blocked' | 'choice' | 'failed' | 'stopped' | 'limit'
type Receipt = { name: string; callId: string; startSeq: number; throughSeq: number; status: 'returned' | 'error' }
type Source = { sessionId: string; ownerMessageId: string; goal: string; ownerSeq: number; startSeq: number; route: string }
interface Goal extends Source {
  id: string; revision: number; phase: Phase; reason: string; grant: number
  createdAt: string; updatedAt: string; expiresAt: string; until?: string
  criteria: string[]; next?: string; observed: Receipt[]; reviewed?: number[]
  steps: number; limit: number; followups: number; lastTurnStart: number
  toolCalls: number; toolLimit?: number; readOnly?: true; localOnly?: true
  // Internal progress guards. Neither arguments nor result bodies are copied.
  fingerprints: string[]; lastYield: number; stalls: number; lastProgressStep: number
  afterSeq: number; waitedThrough?: number; recovery?: true; finalStep?: true
}
const open = (g: Goal) => ['planning', 'working', 'reviewing', 'recovering', 'waiting', 'paused'].includes(g.phase)
const iso = (at: number) => new Date(at).toISOString()
const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const bookkeeping = new Set(['jingshen_pursue', 'jingshen_reply', 'jingshen_expression', 'jingshen_react', 'jingshen_rest',
  'jingshen_say', 'jingshen_intent', 'jingshen_work', 'jingshen_decide', 'jingshen_revisit', 'jingshen_orient',
  'jingshen_start', 'jingshen_continue', 'todo_write', 'jingshen_stop', 'jingshen_decline'])
const inspection = new Set(['read', 'read_image', 'glob', 'grep', 'job_list', 'job_output', 'list_agents'])
export const readOnlyInspection = (name: string, args: unknown) => inspection.has(name)
  || name === 'jingshen_read' && ['meaning', 'material', 'trace', 'events', 'exchanges', 'chat'].includes(String((args as { action?: unknown } | null)?.action))
const localChanges = new Set(['write', 'edit', 'present'])
export function restrictedOperation(limits: { readOnly?: boolean; localOnly?: boolean }, name: string, args: unknown) {
  if (name === 'jingshen_pursue' || readOnlyInspection(name, args)) return
  if (limits.readOnly) return '本人限定只读检查，已拦下非只读操作。'
  if (limits.localOnly && !localChanges.has(name)) return '本人限制联网、外发或执行命令，已拦下非本地文件操作。'
}

// A conservative bootstrap when the model immediately answers in prose. For
// other phrasing the model can opt in with plan during the actual owner turn.
// Quotes, history, references, autonomous messages and model prose are never
// tested for a grant. This classifier creates NO host capability.
const unquoted = (input: string) => input.replace(/```[\s\S]*?(?:```|$)|「[^」]*」|“[^”]*”|“.*$|【[^】]*】|"(?:\\[\s\S]|[^"\\])*"|`[^`]*`|^\s*>.*$/gmu, '')
// These common limits can only REDUCE what a real owner request permits.
// No match grants extra capabilities, resets counters or starts a goal.
export function ownerLimits(input: string) {
  const text = unquoted(input).normalize('NFKC')
  const readOnly = /只读|只(?:能|准|允许)?(?:查看|读取|读文件)|(?:不许|不准|不得|不能|不要|禁止|别)(?:再)?(?:修改|改动|写入|写文件)|\bread[- ]only\b|\b(?:don't|do not|never) (?:modify|write|edit)\b/iu.test(text)
  const localOnly = /(?:不许|不准|不得|不能|不要|禁止|别|不)(?:再)?(?:执行命令|运行命令|外发|上传|发布|发出|联网|上网)|(?:仅限|只能?在)本地|\b(?:offline|local only|no network|no shell)\b|\b(?:don't|do not|never) (?:send|upload|publish|execute|run commands)\b/iu.test(text)
  let steps = Infinity, ms = Infinity
  let tools = /(?:禁止|不要|不能|不得|不准|别)(?:再)?(?:调用|使用|用)工具|\bno tools\b/iu.test(text) ? 0 : Infinity
  const cap = /(?:最多|至多|不超过|上限(?:为)?|只允许|只能|限于|限定|仅限|只准|at most|no more than|up to|max(?:imum)?(?: of)?)\s*(?:调用工具|工具调用|调用|执行|使用|进行|用|走|做|再)?\s*([0-9]+|[零一二两三四五六七八九十])\s*(步|次(?:工具调用|工具|操作|调用)|秒钟?|分钟|steps?\b|tool calls?\b|seconds?\b|minutes?\b|次)/giu
  for (const m of text.matchAll(cap)) {
    const n = Number.isNaN(+m[1]!) ? '零一二三四五六七八九十'.indexOf(m[1]!.replace('两', '二')) : Number(m[1])
    const unit = m[2]!
    if (/^(步|step)/i.test(unit)) steps = Math.min(steps, n)
    else if (/^(秒|second|分|minute)/i.test(unit)) ms = Math.min(ms, n * (/^(分|minute)/i.test(unit) ? 60_000 : 1000))
    else if (unit !== '次' || /调用工具|工具调用|调用|执行/.test(m[0])) tools = Math.min(tools, n)
  }
  return { readOnly, localOnly, steps, tools, ms }
}
export function excludesWork(input: string) {
  const text = unquoted(input)
  return /(?:不要|别|无需|不必|禁止|不能|停止|取消|暂停|暂缓|不再)\s*(?:自动|自主|一直|再)?(?:继续|推进|执行(?!命令|外部命令)|做|工作|干|处理)|(?:仅|只)(?:需|要)?(?:回答|解释|讨论|说明|分析|给出?方案)|\b(?:do not|don't|stop|never)\s+(?:keep|continue|work|proceed)\b/iu.test(text)
}
export function requestsCompletion(input: string) {
  if (excludesWork(input)) return false
  const text = unquoted(input).trim()
  if (/[?？]$|^(?:举例|翻译|解释|假如|假设|怎么理解|如果|例如|what|why|how|should|explain|translate)\s*/iu.test(text)) return false
  return /(?:^|[\s，。；！,;.!])(?:请你?|你|就|接下来|直接|帮我|务必|自己|自主|自动|给我|要|并|再){0,6}(?:继续|接着|持续|一直|往下|不停)(?:做|推进|干|工作|执行|处理|完成)?[^。！？?\n]{0,48}?(?:直到|直至|做到|干到|做完为止|拿到|做出|完成为止)[^。！？?\n]{0,36}?(?:完成|成果|结果|交付|做好|做完|解决|通过|为止|修好|成功|达标|结束)|\b(?:keep (?:going|working)|continue|work|proceed)\b[^.?!\n]{0,100}\buntil\b[^.?!\n]{1,80}/iu.test(text)
}

export class Pursuit {
  private value?: Goal
  private pending = new Map<number, { turn: number; step: number; name: string; callId: string; key: string; readOnly: boolean }>()
  constructor(readonly owner: SpiritControl, readonly sessionId: string, readonly limit: number, readonly minutes: number,
    private now = Date.now) {
    const db = owner.store.db
    db.exec('CREATE TABLE IF NOT EXISTS spirit_pursuit (session_id TEXT PRIMARY KEY, value TEXT NOT NULL CHECK(json_valid(value)))')
    const row = db.prepare('SELECT value FROM spirit_pursuit WHERE session_id=?').get(sessionId)
    if (row) {
      const g = this.value = JSON.parse(String(row.value)) as Goal
      if (!open(g)) return
      g.limit = Math.min(g.limit, limit)
      g.expiresAt = iso(Math.min(Date.parse(g.expiresAt), Date.parse(g.createdAt) + minutes * 60_000))
      if (!this.enabled) this.stop('持续工作已在配置中关闭，旧任务不再自动恢复。')
      else if (this.check()) {
        if (g.phase !== 'paused' && g.phase !== 'waiting') this.recover('宿主重启，先查验现况，不重放旧调用。')
        else this.save() // A lowered budget must survive another restart.
      }
    }
  }

  get enabled() { return this.limit > 0 }
  get active() { return this.value && open(this.value) ? this.value : undefined }
  get last() { return this.value }
  view() {
    if (!this.value) return
    const { fingerprints, lastYield, stalls, lastProgressStep, afterSeq, waitedThrough, finalStep, ...view } = this.value
    return view
  }
  private save(message?: string) {
    const g = this.value!
    g.updatedAt = iso(this.now())
    this.owner.store.atomic(() => {
      this.owner.store.db.prepare('INSERT INTO spirit_pursuit VALUES(?,?) ON CONFLICT(session_id) DO UPDATE SET value=excluded.value')
        .run(this.sessionId, JSON.stringify(g))
      if (message) this.owner.record('pursuit-' + g.phase, message, g.reason, this.sessionId)
    })
  }
  private move(phase: Phase, reason: string, message: string) {
    const g = this.value!
    g.phase = phase; g.reason = reason; g.revision++
    if (phase !== 'waiting' && phase !== 'paused') delete g.until
    if (!open(g)) { delete g.next; delete g.recovery }
    this.save(message)
  }
  begin(source: Source, spent = { steps: 1, tools: 0, since: this.now() }) {
    this.owner.assertActive()
    if (!this.enabled || excludesWork(source.goal) || !source.goal.trim() || source.goal.length > 8000 || source.sessionId !== this.sessionId
      || !source.ownerMessageId || !source.route || source.ownerSeq <= source.startSeq) throw new Error('仅可承接当前主会话的本人请求。')
    if (this.value?.ownerMessageId === source.ownerMessageId) throw new Error('该请求已有工作记录，不可重置预算或恢复已停止的工作。')
    if (this.active) throw new Error('请先处理当前目标，不可覆盖未完成的工作。')
    const at = spent.since
    this.pending.clear()
    this.value = { ...source, id: randomUUID(), revision: 0, phase: 'planning', reason: '正在确认验收条件和第一步。', grant: this.owner.current().revision,
      createdAt: iso(at), updatedAt: iso(at), expiresAt: iso(at + this.minutes * 60_000), criteria: [], observed: [],
      steps: spent.steps, toolCalls: spent.tools, limit: this.limit, followups: 0, lastTurnStart: source.startSeq, fingerprints: [], lastYield: 0, stalls: 0, lastProgressStep: 1, afterSeq: source.ownerSeq }
    this.restrict(source.goal)
    if (!this.active) return
    this.save('承接本人目标 · ' + source.goal.slice(0, 100))
  }
  restrict(text: string) {
    const g = this.active
    if (!g) return
    const limits = ownerLimits(text)
    g.limit = Math.min(g.limit, limits.steps)
    if (Number.isFinite(limits.tools)) g.toolLimit = Math.min(g.toolLimit ?? Infinity, limits.tools)
    if (limits.readOnly) g.readOnly = true
    if (limits.localOnly) g.localOnly = true
    g.expiresAt = iso(Math.min(Date.parse(g.expiresAt), Date.parse(g.createdAt) + limits.ms))
    if (g.steps > g.limit || g.toolCalls > (g.toolLimit ?? Infinity) || this.now() >= Date.parse(g.expiresAt))
      this.stop('已用尽本人指定的工作预算。', 'limit')
    else this.save()
  }
  reserveTool() {
    const g = this.active
    if (!g) return false
    if (g.toolLimit !== undefined && g.toolCalls >= g.toolLimit) {
      this.stop('已达到本人指定的工具调用上限。', 'limit')
      return false
    }
    g.toolCalls++
    this.save()
    return true
  }
  stop(reason: string, phase: 'blocked' | 'stopped' | 'limit' | 'failed' = 'stopped') {
    if (this.active) this.move(phase, reason, '持续工作已停下')
  }
  check(route?: string) {
    const g = this.active
    if (!g) return false
    const control = this.owner.current()
    if (control.revision !== g.grant || control.state === 'stopped' || (control.state === 'paused') !== (g.phase === 'paused'))
      this.stop('本人控制或权限版本已经改变。')
    else if (route !== undefined && route !== g.route) this.stop('主会话模型或推理配置已改变，旧请求不自动转到新路由。')
    else if (this.now() >= Date.parse(g.expiresAt)) this.stop('达到本次持续工作的时间上限。', 'limit')
    else return true
    return false
  }
  control(action: 'pause' | 'resume' | 'stop' | 'permissions') {
    const g = this.active
    if (!g) return
    if (action === 'stop' || action === 'permissions') return this.stop(action === 'stop' ? '本人已停止活动。' : '本人重新选择了权限，旧工作不再自动继续。')
    const control = this.owner.current()
    if (control.revision !== g.grant + 1) return this.stop('原权限版本失效。')
    g.grant = control.revision
    if (action === 'pause') this.move('paused', '本人暂停活动，保留原目标和回执。', '暂停持续工作')
    else if (g.phase !== 'paused') this.save()
    else if (g.until && Date.parse(g.until) > this.now()) this.move('waiting', '恢复等待，仍需核实实际结果。', '恢复等待')
    else this.recover('本人恢复活动，先查验实际状态再继续。')
  }
  recover(reason: string) {
    const g = this.active
    if (!g || this.owner.current().state !== 'running' || this.owner.current().revision !== g.grant) return
    this.pending.clear()
    delete g.finalStep
    g.recovery = true
    delete g.reviewed
    g.afterSeq = g.observed.at(-1)?.throughSeq ?? g.ownerSeq
    this.move('recovering', reason, '核实中断或等待后的现况')
  }
  step(startSeq: number): boolean {
    const g = this.value!
    if (g.steps >= g.limit) { this.stop('达到本次持续工作的推理步骤上限。', 'limit'); return false }
    if (g.finalStep) return false
    if (!open(g) || g.phase === 'waiting') g.finalStep = true
    else if (g.steps - g.lastProgressStep >= 8) { this.stop('连续多步没有可区分的新回执，已停止空转。', 'blocked'); return false }
    g.steps++
    g.lastTurnStart = startSeq
    this.save()
    return true
  }
  /** Only a distinct receipt resets the no-progress guard. A public update,
   * an intent, a replacement surface and a plan are not observations. */
  yield() {
    const g = this.active
    if (!g || g.phase === 'paused' || g.phase === 'waiting') return false
    if (g.steps >= g.limit) { this.stop('达到本次持续工作的推理步骤上限。', 'limit'); return false }
    g.stalls = g.fingerprints.length === g.lastYield ? g.stalls + 1 : 0
    if (g.stalls > 2) { this.stop('两次接续仍没有新的行动依据，已停止空转。', 'blocked'); return false }
    g.lastYield = g.fingerprints.length
    this.save()
    return true
  }
  observe(event: SessionEvent) {
    const g = this.active
    if (!g || g.phase === 'paused') return
    if (event.type === 'approval/decided' && event.data.outcome !== 'allowed-once') {
      this.stop('宿主审批未通过，未重试该操作。', 'blocked')
      return
    }
    if (event.type === 'tool/call') {
      const { turn, step, name, callId, arguments: args } = event.data
      if (bookkeeping.has(name) || g.phase === 'waiting') return
      let parsed: unknown
      try { parsed = JSON.parse(args) } catch { return }
      this.pending.set(event.seq, { turn, step, name, callId, key: sha(name + '\n' + JSON.stringify(parsed)), readOnly: readOnlyInspection(name, parsed) })
    } else if (event.type === 'tool/result') {
      const { message, turn, step, error } = event.data
      const seq = event.sourceEventSeqs?.[0]
      if (seq === undefined || seq >= event.seq || event.surfaceOp !== 'append' || event.sourceEventSeqs!.length !== 1) return
      const call = this.pending.get(seq)
      if (!call || message.role !== 'tool' || call.turn !== turn || call.step !== step || message.source.kind !== 'tool'
        || message.source.callId !== call.callId || message.toolCallId !== call.callId) return
      this.pending.delete(seq)
      const status = error || message.isError ? 'error' : 'returned'
      g.observed = [...g.observed.slice(-23), { name: call.name, callId: call.callId, startSeq: g.lastTurnStart, throughSeq: event.seq, status }]
      delete g.reviewed
      if (g.phase === 'reviewing') g.phase = 'working'
      if (status === 'returned') {
        const fingerprint = sha(call.key + JSON.stringify(message.content))
        if (!g.fingerprints.includes(fingerprint)) {
          g.fingerprints.push(fingerprint)
          g.lastProgressStep = g.steps
        }
        if (call.readOnly && g.recovery) {
          delete g.recovery
          this.move(g.criteria.length ? 'working' : 'planning', '恢复后已收到新的只读回执，需核对内容。', '查验当前状况')
          return
        }
      }
      this.save()
    }
  }
  decide(input: PursuitDecision) {
    const g = this.active
    if (!g || !this.check() || g.phase === 'paused' || g.phase === 'waiting' || input.expectedRevision !== g.revision)
      throw new Error('持续工作已结束、正在等待或判断版本已改变。')
    const { action, next, reason, criteria, evidence, until } = input
    if (this.pending.size) throw new Error('还有工具未返回，请先检查回执。')
    if (['plan', 'advance', 'followup', 'wait'].includes(action) !== !!next
      || (action === 'plan') !== !!criteria || (action === 'review') !== !!evidence || (action === 'wait') !== !!until)
      throw new Error('请按操作提供对应的验收条件、下一步、证据或等待时刻。')
    if (action === 'choice' || action === 'cancel' || action === 'blocked' || action === 'failed') {
      this.move(action === 'cancel' ? 'stopped' : action, reason, action === 'choice' ? '等待本人作出选择' : '暂不能继续')
    } else if (action === 'plan') {
      if (g.criteria.length) throw new Error('不可改写原验收条件。发现缺口请用 followup。')
      g.criteria = criteria!; g.next = next
      this.move(g.recovery ? 'recovering' : 'working', reason, '确定验收条件 · ' + next)
    } else {
      if (g.recovery) throw new Error('中断后先用只读工具核实实际状态。')
      if (!g.criteria.length) throw new Error('需要先用 plan 确定原验收条件。')
      const last = g.observed.at(-1)
      if (action === 'review') {
        if (!last || last.status !== 'returned' || last.throughSeq <= g.afterSeq || !evidence!.includes(last.throughSeq)
          || !evidence!.every(seq => g.observed.some(r => r.throughSeq === seq && r.status === 'returned')))
          throw new Error('核对须引用本目标真实成功回执，含最近一次，且在新的待办之后。')
        g.reviewed = evidence; delete g.next
        this.move('reviewing', reason, '核对成果和原验收条件')
      } else if (action === 'done') {
        if (g.phase !== 'reviewing' || !last || !g.reviewed?.includes(last.throughSeq)) throw new Error('需要先 review 最新实测回执和未决条件。')
        this.move('done', reason, '已提交核对结论')
      } else if (action === 'wait') {
        if (!last || last.status !== 'returned' || last.throughSeq === g.waitedThrough || Date.parse(until!) < this.now() + 1000 || Date.parse(until!) >= Date.parse(g.expiresAt))
          throw new Error('临时等待需有新回执，时刻至少在一秒后且不能超过当前预算。')
        g.next = next; g.until = until; g.waitedThrough = last.throughSeq
        this.move('waiting', reason, '暂时等待 · ' + next)
      } else {
        if (action === 'followup') {
          if (!last || g.phase !== 'reviewing' || !g.reviewed?.includes(last.throughSeq)) throw new Error('先 review 导致追加工作的实际依据。')
          g.followups++
          g.afterSeq = last.throughSeq
        }
        g.next = next; delete g.reviewed
        this.move('working', reason, (action === 'followup' ? '发现仍须处理的问题 · ' : '推进 · ') + next)
      }
    }
    return { phase: g.phase, revision: g.revision, next: g.next, remaining: g.limit - g.steps }
  }
}
