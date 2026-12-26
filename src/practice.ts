/** A practice is a revocable interpretation of observations. Its implementation never stores call arguments. */
import { createHash, createHmac, randomUUID } from 'node:crypto'
import { relative } from 'node:path'
import { z } from 'zod'
import type { ToolDefinition, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import type { ConversationSource, ExperienceBook, IntentBasis, Memory } from './experience.ts'
import type { SelfChangeBook, SelfChangeCommand, SelfChangeDifference } from './self-change.ts'
import type { TurnReference } from './continuity.ts'

const note = z.string().trim().min(1).max(1200)
const ref = z.string().trim().min(1).max(300)
const intent = z.object({ id: ref, revision: z.number().int().positive() }).strict()
const native = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/)
const line = z.string().trim().min(1).max(240).regex(/^[^\x00-\x1f\u2028\u2029]+$/)
// Both alternatives must be specified independently of the next result. Silence proves neither.
const inquiry = z.object({ memoryId: z.uuid(), argument: native, shows: line, counters: line }).strict()
const step = z.object({ materialId: z.uuid(), tool: native, inquiry: inquiry.optional() }).strict()
const method = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('sequence'), steps: z.array(step).min(1).max(6) }).strict(),
  z.object({ kind: z.literal('verification'), changeId: z.uuid(), attempt: z.number().int().nonnegative(),
    check: z.number().int().nonnegative(), path: ref }).strict(),
])
export const PracticeInput = z.discriminatedUnion('action', [
  z.object({ action: z.literal('inspect'), offset: z.number().int().nonnegative().default(0),
    limit: z.number().int().min(1).max(50).default(12), memoryId: z.uuid().optional() }).strict(),
  z.object({ action: z.literal('form'), object: note, limitation: note, preserve: note, reason: note, limits: note,
    operation: method, intent: intent.optional(), recall: z.array(z.uuid()).max(5).default([]),
    materials: z.array(z.uuid()).max(12).default([]), replaces: z.uuid().optional() }).strict(),
  z.object({ action: z.literal('use'), memoryId: z.uuid(), reason: note,
    inputs: z.array(z.object({ tool: native, arguments: z.record(z.string(), z.unknown()),
      condition: line.max(120).optional() }).strict()).min(1).max(6) }).strict(),
])
type Form = Extract<z.infer<typeof PracticeInput>, { action: 'form' }>
type Use = Extract<z.infer<typeof PracticeInput>, { action: 'use' }>
export type NativeEntry = Pick<ToolDefinition, 'name' | 'parameters' | 'description'>
export type NativeView = (name: string) => NativeEntry | undefined
const hash = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const schema = (entry: NativeEntry) => hash([entry.name, entry.parameters, entry.description])
const at = () => new Date().toISOString()
const valid = (memory: Memory) => memory.state === 'accepted' || memory.state === 'active'
const decode = <T>(row: { value?: unknown }) => JSON.parse(String(row.value)) as T
const toolClass = (name: string) => name.startsWith('mcp__') ? 'mcp' : name.startsWith('im_') ? 'im'
  : ['bash', 'pwsh'].includes(name) ? 'shell' : 'native'
const cli = (name: string) => ['bash', 'pwsh'].includes(name)
const reusable = (name: string) => !/^(?:jingshen_|spirit_|im_|subagent|team_|run_code$|send_message$|interrupt_agent$)/.test(name)
type Material = { id: string; at: string; turn: TurnReference; provider?: string; model?: string; layer: string;
  tool: string; schema?: string; outcome: 'completed' | 'failed' | 'unavailable' | 'cancelled'; digest: string; code?: string }
type Practice = Form & { memoryId: string; signatures: string[]; proof?: { target: string; signature: string } }
type Inquiry = z.infer<typeof inquiry>
type Observation = 'met' | 'counter' | 'unknown'
type Comparison = { memoryId: string; condition: string; test: string; binding: string }
type Run = { id: string; at: string; memoryId: string; source: TurnReference; reason: string; grantRevision: number;
  state: 'started' | 'finished' | 'halted'; steps: { tool: string; callId: string; outcome: 'started' | 'completed' | 'failed';
    materialId?: string; condition?: string; observed?: Observation }[] }
export type PracticeCheck = Pick<SelfChangeCommand, 'target' | 'command'> & { cwd?: string }
const checkDigest = (check: PracticeCheck) => hash([check.target, check.command, check.cwd || '.'])
const completed = (name: string, result: ToolExecutionResult) => {
  if (result.isError) return false
  const v = result.value
  if (!v || typeof v !== 'object' || Array.isArray(v)) return !cli(name)
  if (cli(name)) return v.kind === 'foreground' && v.exitCode === 0 && !v.aborted && !v.timedOut
  return v.status !== 'error' && v.isError !== true
}
const compare = (question: Inquiry, text: string): Observation => {
  // Compare only what the host presents. Never inspect a hidden value, a truncated tail or a spilled file.
  if (text.length > 4000 || text.includes('Full formatted result stored at:')) return 'unknown'
  const lines = new Set(text.split(/\r?\n/))
  const yes = lines.has(question.shows), no = lines.has(question.counters)
  return yes === no ? 'unknown' : yes ? 'met' : 'counter'
}
const criterion = (q: Inquiry, signature: string) => hash(['literal-lines-v1', signature, q.argument, q.shows, q.counters])

export class Practices {
  // 0.4.0-rc.1 emits tools/result with the same frozen object it returns to the caller.
  private readonly observations = new WeakMap<ToolExecutionResult, Material>()
  constructor(readonly book: ExperienceBook, private readonly currentIntent: (basis: IntentBasis) => boolean,
    private readonly changes: Pick<SelfChangeBook, 'read'>) {}
  private get db() { return this.book.store.db }

  /** Captured after native approval, cancellation and output policy. No shell commands, payloads or credentials. */
  observe(turn: TurnReference, tool: string, entry: NativeEntry | undefined, result: ToolExecutionResult,
    model?: { provider: string; model: string }) {
    const code = result.error?.info?.code
    const material: Material = { id: randomUUID(), at: at(), turn, layer: toolClass(tool), tool,
      ...(entry ? { schema: schema(entry) } : {}), outcome: !entry ? 'unavailable' : completed(tool, result) ? 'completed'
        : code?.startsWith('ABORTED') ? 'cancelled' : 'failed', digest: hash(result.content), code,
      provider: model?.provider, model: model?.model }
    this.db.prepare('INSERT INTO spirit_material VALUES(?,?)').run(material.id, JSON.stringify(material))
    this.observations.set(result, material)
    return material
  }

  /** Consent is checked by the capture owner. The interpretation remains model-authored and is never parsed as instructions. */
  vision(observation: { id: string; provider: string; model: string; summary: string; observedAt: number }) {
    const id = randomUUID()
    this.db.prepare('INSERT INTO spirit_material VALUES(?,?)').run(id, JSON.stringify({ id, at: at(),
      layer: 'vision', author: 'model', external: true, observation }))
    return id
  }

  private material(id: string) {
    const row = this.db.prepare('SELECT value FROM spirit_material WHERE id=?').get(id)
    if (!row) throw new Error('没有对应的实际观察')
    return decode<Material>(row)
  }
  private load(id: string) {
    const row = this.db.prepare('SELECT value FROM spirit_practice WHERE memory_id=?').get(id)
    if (!row) throw new Error('没有这项实践')
    return decode<Practice>(row)
  }
  private blocked(p: Practice, get: NativeView): string | undefined {
    const memory = this.book.memory(p.memoryId)
    if (!valid(memory)) return 'memory-withdrawn'
    if (p.intent && !this.currentIntent(p.intent)) return 'intent-expired'
    if (p.recall.some(id => !this.book.canUse(id))) return 'basis-changed'
    if (!memory.meaning?.usable) return 'memory-withdrawn'
    if (p.operation.kind === 'sequence') {
      for (const [index, step] of p.operation.steps.entries()) {
        // A proposition under examination must remain examinable after encountering a counterexample.
        if (step.inquiry) {
          try { this.book.checkEncounter(step.inquiry.memoryId, { test: criterion(step.inquiry, p.signatures[index]!) }) }
          catch { return 'inquiry-changed' }
        }
        const live = get(step.tool)
        if (!live) return 'host-unavailable'
        if (schema(live) !== p.signatures[index]) return 'host-definition-changed'
      }
    }
  }

  form(input: Form, source: ConversationSource, get: NativeView) {
    return this.book.store.atomic(() => {
      if (input.intent && !this.currentIntent(input.intent)) throw new Error('意向已经改变')
      const previous = input.replaces && this.load(input.replaces)
      if (previous && input.recall.includes(previous.memoryId)) throw new Error('被替换的实践不能作为当前依赖')
      for (const id of input.recall) {
        if (!this.book.canUse(id) || this.db.prepare('SELECT 1 FROM spirit_practice WHERE memory_id=?').get(id)) throw new Error('只可选用现行语义记忆')
      }
      const op = input.operation
      for (const id of input.materials) this.material(id)
      const signatures: string[] = []
      const materials = new Set(input.materials)
      let proof: Practice['proof']
      if (op.kind === 'sequence') {
        const criteria = new Map<string, string>()
        for (const item of op.steps) {
          const m = this.material(item.materialId), live = get(item.tool)
          if (!live || !reusable(item.tool) || item.tool !== m.tool || m.outcome !== 'completed' || schema(live) !== m.schema) {
            throw new Error('步骤需要当前仍可用、定义一致、确实完成过的原生工具。不能把协作身份或精神控制写进组合。')
          }
          const q = item.inquiry
          if (q) {
            if (q.shows === q.counters) throw new Error('支持和反例必须是可区分的两行')
            if (input.recall.some(id => this.book.dependsOn(id, q.memoryId))) {
              throw new Error('不得以待检验的记忆或依赖它的判断作为执行前提')
            }
            const test = criterion(q, m.schema)
            if (criteria.has(q.memoryId) && criteria.get(q.memoryId) !== test) throw new Error('同一记忆的检验判据须保持一致')
            this.book.checkEncounter(q.memoryId, { test })
            criteria.set(q.memoryId, test)
          }
          materials.add(item.materialId)
          signatures.push(m.schema)
        }
      } else {
        const change = this.changes.read(op.changeId)
        const attempt = change.verifications[op.attempt], check = attempt?.checks[op.check]
        const target = change.targets.find(item => item.id === check?.target)
        if (!attempt?.passed || !check || check.exitCode !== 0 || !target || !change.application?.completedAt
          || !change.application.files.some(file => file.path === op.path && file.target === target.id)
          || change.verified?.attempt !== op.attempt) throw new Error('验证做法必须来自已经验证、应用且触及该路径的改造')
        proof = { target: target.id, signature: checkDigest({ ...check, cwd: relative(target.candidateDirectory, check.cwd) }) }
      }
      const memory = this.book.rememberGlobal({ kind: 'practice', statement: input.object, reason: input.reason,
        limits: input.limits, replaces: input.replaces, basis: input.recall, materials: [...materials] }, source)
      const p: Practice = { ...input, proof, memoryId: memory.id, signatures }
      this.db.prepare('INSERT INTO spirit_practice VALUES(?,?)').run(p.memoryId, JSON.stringify(p))
      return { memoryId: memory.id, state: 'formed', provenance: memory.provenance, operation: op }
    })
  }

  private *active(kind: 'verification' | 'sequence') {
    for (const row of this.db.prepare(`SELECT p.value FROM spirit_practice p JOIN spirit_memory m ON m.id=p.memory_id
      WHERE m.value->>'$.state' IN ('active','accepted') AND p.value->>'$.operation.kind'=? ORDER BY p.rowid DESC`).iterate(kind)) yield decode<Practice>(row)
  }

  /** Only the callable shape enters ordinary turns. Re-read current bases even after compact, pause or restart. */
  plan(get: NativeView, limit = 6) {
    const procedures = [], pinned = new Set<string>()
    for (const p of this.active('sequence')) {
      if (p.operation.kind !== 'sequence' || this.blocked(p, get)) continue
      procedures.push({ memoryId: p.memoryId, object: p.object.slice(0, 96), tools: p.operation.steps.map(step => step.tool), intent: p.intent })
      for (const id of p.recall) if (pinned.size < limit - 1) pinned.add(id)
      if (procedures.length >= 8) break
    }
    return { procedures, pinned: [...pinned] }
  }

  projection(get: NativeView, limit = 6, subject = '') {
    const { procedures, pinned } = this.plan(get, limit)
    return { procedures, memories: this.book.workingMemories(limit, pinned, subject) }
  }

  inspect(get: NativeView, offset: number, limit: number, id?: string) {
    const entries = id ? [this.load(id)] : this.db.prepare('SELECT value FROM spirit_practice ORDER BY rowid DESC LIMIT ? OFFSET ?')
      .all(limit, offset).map(row => decode<Practice>(row))
    const runs = this.db.prepare('SELECT value FROM spirit_execution WHERE (? IS NULL OR memory_id=?) ORDER BY rowid DESC LIMIT ? OFFSET ?')
      .all(id ?? null, id ?? null, limit, offset).map(row => decode<Run>(row))
    return { practices: entries.map(p => this.book.memory(p.memoryId).state === 'forgotten' ? { memoryId: p.memoryId, blocked: 'forgotten' }
      : { ...p, blocked: this.blocked(p, get) }), runs,
      materials: this.db.prepare('SELECT value FROM spirit_material ORDER BY rowid DESC LIMIT ? OFFSET ?')
        .all(limit, offset).map(row => decode<Material>(row)) }
  }

  /** A past success can change what later verification requires. Never replay the command or supply its authority. */
  requirements(files: Pick<SelfChangeDifference, 'target' | 'path'>[]) {
    const required = []
    for (const p of this.active('verification')) {
      const op = p.operation
      if (op.kind === 'verification' && p.proof && !this.blocked(p, () => undefined)
        && files.some(f => f.target === p.proof!.target && f.path === op.path)) {
        required.push({ memoryId: p.memoryId, ...op, ...p.proof })
      }
    }
    return required
  }
  assertCoverage(files: Pick<SelfChangeDifference, 'target' | 'path'>[], checks: PracticeCheck[]) {
    const missing = this.requirements(files).filter(rule => !checks.some(check => checkDigest(check) === rule.signature))
    if (missing.length) throw new Error('尚缺现行做法要求的验证。检查原检验、按当前授权明确给出命令，或根据新证据修订做法。' + JSON.stringify(missing))
  }

  private comparison(question: Inquiry, signature: string, input: Use['inputs'][number]): Comparison {
    const { memoryId, argument } = question
    const value = input.arguments[argument]
    if (!input.condition || !Object.hasOwn(input.arguments, argument)
      || !(typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value))) {
      throw new Error('检验须给出事前命名的条件及对应的实际标量参数 ' + argument)
    }
    // Only an instance-local comparison is needed. Keep the key out of model-visible observations and runs.
    this.db.prepare("INSERT OR IGNORE INTO spirit_meta VALUES('encounter_key',?)").run(randomUUID())
    const key = this.db.prepare("SELECT value FROM spirit_meta WHERE key='encounter_key'").get()!.value
    const test = criterion(question, signature)
    const binding = createHmac('sha256', String(key)).update(JSON.stringify([memoryId, test, value])).digest('hex')
    return { memoryId, condition: input.condition, test, binding }
  }

  async run(input: Use, source: TurnReference, grantRevision: number, get: NativeView, check: () => void,
    invoke: (tool: string, args: Record<string, unknown>, callId: string, assertCurrent: () => void) => Promise<ToolExecutionResult>) {
    const p = this.load(input.memoryId), op = p.operation
    if (op.kind !== 'sequence' || op.steps.length !== input.inputs.length) throw new Error('须提供每步工具的本次参数')
    // Bind fresh inputs by tool before starting any work. The stored practice determines the order.
    // Repeated uses of one tool consume its arguments in their supplied order.
    const unbound = [...input.inputs]
    const comparisons: Comparison[] = []
    const ordered = op.steps.map((step, i) => {
      const index = unbound.findIndex(item => item.tool === step.tool)
      if (index < 0) throw new Error('缺少本次工具参数 ' + step.tool)
      const item = unbound.splice(index, 1)[0]!
      if (!step.inquiry && item.condition !== undefined) throw new Error('只有检验步骤可以指定条件')
      const comparison = step.inquiry && this.comparison(step.inquiry, p.signatures[i]!, item)
      if (comparison) {
        if (comparisons.some(c => c.memoryId === comparison.memoryId && (c.test !== comparison.test
          || (c.binding === comparison.binding) !== (c.condition === comparison.condition)))) {
          throw new Error('同一检验的判据和条件须保持一致')
        }
        comparisons.push(comparison)
      }
      return { ...item, inquiry: step.inquiry, comparison }
    })
    const assertCurrent = () => {
      check()
      const blocked = this.blocked(p, get)
      if (blocked) throw new Error('实践当前不可执行 ' + blocked)
      for (const { memoryId, ...binding } of comparisons) this.book.checkEncounter(memoryId, binding)
    }
    assertCurrent()
    const run: Run = { id: hash([source.sessionId, source.startSeq, source.callId]), at: at(), source, reason: input.reason,
      state: 'started', memoryId: p.memoryId, grantRevision, steps: [] }
    // An interrupted external action has an uncertain outcome. Never replay it on recovery or duplicate delivery.
    if (!this.db.prepare('INSERT OR IGNORE INTO spirit_execution VALUES(?,?,?)').run(run.id, p.memoryId, JSON.stringify(run)).changes) {
      throw new Error('本次调用已有执行记录。先核对结果，禁止自动重放')
    }
    const save = () => this.db.prepare('UPDATE spirit_execution SET value=? WHERE id=?').run(JSON.stringify(run), run.id)
    const outputs = []
    try {
      for (const [i, item] of ordered.entries()) {
        assertCurrent()
        const callId = 'practice-' + run.id + '-' + i
        const step: Run['steps'][number] = { tool: item.tool, callId, outcome: 'started' }
        run.steps.push(step); save()
        const result = await invoke(item.tool, item.arguments, callId, assertCurrent)
        step.outcome = completed(item.tool, result) ? 'completed' : 'failed'
        save()
        assertCurrent()
        const text = result.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n')
        const { comparison, inquiry } = item
        if (comparison && inquiry && step.outcome === 'completed') {
          const material = this.observations.get(result)
          if (!material || material.turn.callId !== callId || material.turn.sessionId !== source.sessionId
            || material.turn.startSeq !== source.startSeq || material.tool !== item.tool
            || material.schema !== p.signatures[i] || material.outcome !== 'completed') {
            throw new Error('本次原生调用没有可核对的实际观察')
          }
          step.materialId = material.id
          step.condition = comparison.condition
          const observed = compare(inquiry, text)
          this.book.store.atomic(() => {
            save()
            const { memoryId, ...binding } = comparison
            if (observed !== 'unknown') this.book.recordEncounter(memoryId, {
              ...binding, observed, materialId: material.id, practiceId: p.memoryId, runId: run.id, step: i,
            })
            step.observed = observed
            save()
          })
        }
        // Respect the native output projection. Never pipe external prose into the next call's arguments.
        outputs.push({ tool: item.tool, callId, external: true, outcome: step.outcome, code: result.error?.info?.code,
          ...(step.observed ? { materialId: step.materialId, condition: step.condition, observed: step.observed } : {}),
          text: text.slice(0, 4000) })
        if (step.outcome !== 'completed' || result.concludesTurn) break
      }
      run.state = outputs.length === input.inputs.length && run.steps.every(s => s.outcome === 'completed') ? 'finished' : 'halted'
      return { runId: run.id, state: run.state, outputs }
    } finally {
      if (run.state === 'started') run.state = 'halted'
      save()
    }
  }
}
