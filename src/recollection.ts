/** Keep the account of what was said apart from what it can still mean now. */
import type { Store } from '../upstream/src/app/store.ts'
import type { Memory, Experience } from './experience.ts'
import { migrateMemory } from '../scripts/state-schema.mjs'

export interface Ground {
  name: string
  basis: string[]       // these particular judgments must hold together
  materials: string[]   // source records, not assertions and never credentials
  findings?: string[]  // a concrete, still distinguishable outcome, including a counterexample
}
interface Binding { condition: string; test: string; binding: string }
interface Encounter extends Binding {
  observed: 'met' | 'counter'; materialId: string; practiceId: string; runId: string; step: number
}
type Case = { condition: string; outcome: Encounter['observed'] | 'conflict'; materialIds: string[] }
export interface Meaning extends Ground {
  usable: boolean
  blockedBy: string[]
  cases: Case[]
  /** Conditions inherited along the same line of dependence. No joining by label. */
  restrictedBy?: string
  external: boolean
}
const active = (m: Memory) => m.state === 'active' || m.state === 'accepted'
const parse = <T>(row: { value?: unknown }) => JSON.parse(String(row.value)) as T
const clip = (s: string, length: number) => s.length <= length ? s : s.slice(0, length - 1) + '…'
export function readMemory(row: { value?: unknown }): Memory {
  const m = parse<Memory>(row)
  m.provenance ??= { kind: 'model', reference: m.claimId, reason: '从任务判断提出的历史记录', at: m.createdAt }
  m.ownerConfirmed ??= m.state === 'accepted'
  m.limits ??= ''
  m.history ??= []
  return m
}

// No count, date or insertion order decides which result wins. Positive and negative
// observations about the *same* condition leave that question undecided.
function distinguish(rows: Encounter[]): Case[] {
  const groups = new Map<string, Case>()
  for (const row of rows) {
    const group = groups.get(row.condition) ?? { condition: row.condition, outcome: row.observed, materialIds: [] as string[] }
    if (group.outcome !== row.observed) group.outcome = 'conflict'
    group.materialIds.push(row.materialId)
    groups.set(row.condition, group)
  }
  return [...groups.values()]
}

export interface Finding { memoryId: string; name: string; materialId: string; condition: string; observed: Encounter['observed'] }
interface Reading {
  findings: Finding[]
  memory: Memory
  meaning: Meaning
  // A lost premise cannot be restored by testing a downstream judgment.
  missing: Set<string>
  restrictions: Map<string, Case[]>
}

export class Recollection {
  constructor(readonly store: Store) {
    store.db.exec(`CREATE TABLE IF NOT EXISTS spirit_memory (id TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS spirit_memory_usable ON spirit_memory((value->>'$.state')) WHERE value->>'$.state' IN ('active','accepted');`)
    migrateMemory(store.db)
    store.db.exec(`CREATE INDEX IF NOT EXISTS spirit_meaning_name ON spirit_meaning(value->>'$.name');
      CREATE INDEX IF NOT EXISTS spirit_memory_claim ON spirit_memory(value->>'$.ticketId',value->>'$.claimId');`)
  }

  protected rawMemory(id: string) {
    const row = this.store.db.prepare('SELECT value FROM spirit_memory WHERE id=?').get(id)
    if (!row) throw new Error('记忆不存在')
    return readMemory(row)
  }
  protected ground(id: string) {
    const row = this.store.db.prepare('SELECT value FROM spirit_meaning WHERE memory_id=?').get(id)
    if (!row) throw new Error('没有这条记忆的形成根据')
    return parse<Ground>(row)
  }

  protected establish(id: string, ground: Ground) {
    for (const material of ground.materials) {
      if (!this.store.db.prepare('SELECT 1 FROM spirit_material WHERE id=?').get(material)) throw new Error('没有对应的实际观察')
    }
    this.store.db.prepare('INSERT INTO spirit_meaning VALUES (?,?)').run(id, JSON.stringify(ground))
    const reading = this.reader()(id)
    if (!reading || reading.missing.size || reading.restrictions.size) throw new Error('判断或前提已改变，须依据现行记忆或仍可区分的具体检验重新形成')
  }

  private encounters(memoryId: string) {
    return this.store.db.prepare('SELECT value FROM spirit_encounter WHERE memory_id=? ORDER BY rowid')
      .all(memoryId).map(row => parse<Encounter>(row))
  }

  /** Use a fresh cache for one projection only. A later decision, task revision or
   * encounter must be visible even in a different session in the same process. */
  private reader() {
    const cache = new Map<string, Reading | null>()
    const tasks = new Map<string, Experience>()
    const read = (id: string): Reading | undefined => {
      if (cache.has(id)) return cache.get(id) ?? undefined
      // Incomplete or cyclic imported bases fail closed. New records can only cite older ones.
      cache.set(id, null)
      const row = this.store.db.prepare('SELECT value FROM spirit_memory WHERE id=?').get(id)
      if (!row) return
      const memory = readMemory(row)
      if (memory.state === 'forgotten') return
      const record = this.store.db.prepare('SELECT value FROM spirit_meaning WHERE memory_id=?').get(id)
      const ground: Ground = record ? parse<Ground>(record) : { name: '', basis: [], materials: [] }
      const missing = new Set<string>(), restrictions = new Map<string, Case[]>()
      if (!record) missing.add(id)
      for (const ref of ground.materials) {
        if (!this.store.db.prepare('SELECT 1 FROM spirit_material WHERE id=?').get(ref)) missing.add(ref)
      }
      let external = !!ground.materials.length || !!ground.findings?.length
      if (memory.provenance.kind !== 'owner' && memory.ticketId && (memory.claimId || memory.evidenceIds.length)) {
        if (!tasks.has(memory.ticketId)) {
          const record = this.store.db.prepare('SELECT value FROM spirit_experience WHERE id=?').get(memory.ticketId)
          if (record) tasks.set(memory.ticketId, parse<Experience>(record))
        }
        const task = tasks.get(memory.ticketId)
        const claim = memory.claimId
        if (claim && (!task?.frames.at(-1)?.claims.some(c => c.id === claim)
          || task.examinations.some(exam => exam.contradictions.some(c => c.claimId === claim)))) missing.add(claim)
        for (const ref of memory.evidenceIds) {
          const evidence = task?.evidence.find(e => e.id === ref)
          if (!evidence) missing.add(ref)
          if (evidence && ['tool', 'observation', 'artifact'].includes(evidence.kind)) external = true
        }
      }
      for (const parent of ground.basis) {
        const prior = read(parent)
        if (!prior || !active(prior.memory)) { missing.add(parent); continue }
        external ||= prior.meaning.external
        for (const lost of prior.missing) missing.add(lost)
        for (const [root, cases] of prior.restrictions) restrictions.set(root, cases)
      }
      const findings: Finding[] = []
      for (const material of ground.findings ?? []) {
        const found = this.store.db.prepare('SELECT memory_id FROM spirit_encounter WHERE id=?').get(material)
        const prior = found && read(String(found.memory_id))
        // A counterexample can ground a new distinction even after the general rule
        // has failed. It cannot prove it after an owner withdrawal or a contrary observation.
        const result = prior?.meaning.cases.find(c => c.materialIds.includes(material))
        if (!prior || !active(prior.memory) || prior.missing.size
          || [...prior.restrictions.keys()].some(root => root !== prior.memory.id)
          || !result || result.outcome === 'conflict') missing.add(material)
        else findings.push({ memoryId: prior.memory.id, name: prior.meaning.name, materialId: material,
          condition: result.condition, observed: result.outcome })
      }
      const observations = this.encounters(id)
      for (const observation of observations) {
        if (!this.store.db.prepare('SELECT 1 FROM spirit_material WHERE id=?').get(observation.materialId)) missing.add(observation.materialId)
      }
      const direct = distinguish(observations)
      if (direct.some(c => c.outcome !== 'met')) restrictions.set(id, direct)
      const restrictedBy = restrictions.size === 1 && !missing.size ? [...restrictions.keys()][0] : undefined
      const meaning: Meaning = { ...ground, usable: active(memory) && !missing.size && !restrictions.size,
        blockedBy: [...new Set([...missing, ...restrictions.keys(), ...(active(memory) ? [] : [id])])],
        cases: restrictedBy ? restrictions.get(restrictedBy)! : direct,
        ...(restrictedBy ? { restrictedBy } : {}), external: external || direct.length > 0 }
      const reading = { memory, meaning, missing, restrictions, findings }
      cache.set(id, reading)
      return reading
    }
    return read
  }

  /** Only the exact observed positive case survives a counterexample. A common
   * spelling in two unrelated tests does not imply a common condition. */
  private applicable(reading: Reading, condition?: string) {
    const { memory, meaning } = reading
    if (!active(memory)) return false
    if (condition === undefined) return meaning.usable
    return !!meaning.restrictedBy && meaning.cases.some(c => c.condition === condition && c.outcome === 'met')
      || meaning.usable && (!meaning.cases.length || meaning.cases.some(c => c.condition === condition && c.outcome === 'met'))
  }
  canUse(id: string, condition?: string) {
    const reading = this.reader()(id)
    return !!reading && this.applicable(reading, condition)
  }
  // A test cannot take the very conclusion it tests as a condition of execution.
  dependsOn(id: string, basisId: string) {
    const queue = [id], seen = new Set<string>()
    while (queue.length) {
      const next = queue.pop()!
      if (next === basisId) return true
      if (seen.has(next)) continue
      seen.add(next)
      const row = this.store.db.prepare('SELECT value FROM spirit_meaning WHERE memory_id=?').get(next)
      if (!row) continue
      const ground = parse<Ground>(row)
      queue.push(...ground.basis)
      for (const finding of ground.findings ?? []) {
        const parent = this.store.db.prepare('SELECT memory_id FROM spirit_encounter WHERE id=?').get(finding)
        if (parent) queue.push(String(parent.memory_id))
      }
    }
    return false
  }
  checkEncounter(id: string, input: Binding | Pick<Binding, 'test'>) {
    const reading = this.reader()(id)
    if (!reading || !active(reading.memory) || reading.missing.size ||
      [...reading.restrictions.keys()].some(root => root !== id)
      || this.store.db.prepare('SELECT 1 FROM spirit_practice WHERE memory_id=?').get(id)) throw new Error('原判断或前提已改变，不能沿用这项检验')
    for (const previous of this.encounters(id)) {
      if (input.test !== previous.test) throw new Error('同一记忆不能换用另一项判据')
      if ('binding' in input && (previous.condition === input.condition) !== (previous.binding === input.binding)) throw new Error('检验条件与实际取值的对应已改变')
    }
  }
  recordEncounter(id: string, input: Encounter) {
    this.store.atomic(() => {
      this.checkEncounter(id, input)
      const run = this.store.db.prepare('SELECT value FROM spirit_execution WHERE id=? AND memory_id=?').get(input.runId, input.practiceId)
      const observation = this.store.db.prepare('SELECT value FROM spirit_material WHERE id=?').get(input.materialId)
      const step = run && parse<{ steps: { outcome: string; tool: string; callId: string }[] }>(run).steps[input.step]
      const material = observation && parse<{ at: string; outcome: string; tool: string; turn?: { callId: string } }>(observation)
      if (step?.outcome !== 'completed' || material?.outcome !== 'completed' ||
          step.tool !== material.tool || step.callId !== material.turn?.callId) throw new Error('检验须对应已完成的实际步骤和观察')
      this.store.db.prepare('INSERT INTO spirit_encounter VALUES (?,?,?)').run(input.materialId, id, JSON.stringify({ ...input, at: material.at }))
    })
  }

  /** The public reading is an answer under the requested conditions, never a replay
   * of a stored prompt. Keep the old words in the archive until explicitly erased. */
  reproduce(id: string, condition?: string) {
    const read = this.reader(), r = read(id)
    if (!r) throw new Error('记忆不存在或已遗忘')
    const { memory: m, meaning } = r
    const usable = this.applicable(r, condition)
    const basis = meaning.basis.map(parent => {
      const p = read(parent)
      const applies = p && (p.meaning.usable || this.applicable(p, condition))
      return { id: parent, usable: !!applies, ...(applies ? { name: p.meaning.name, statement: clip(p.memory.statement, 260),
        limits: clip(p.memory.limits, 240), source: p.memory.provenance.kind, external: p.meaning.external } : {}) }
    })
    return { id, ...meaning, usable, ...(usable ? { blockedBy: [] } : {}), ...(condition !== undefined ? { condition } : {}),
      ...(r.findings.length ? { observations: r.findings } : {}),
      ...(usable ? { statement: m.statement, limits: m.limits } : {}),
      source: m.provenance.kind, ownerConfirmed: m.ownerConfirmed, state: m.state, premises: basis,
      ...(m.claimId ? { claim: { ticketId: m.ticketId, claimId: m.claimId } } : {}),
      ...(m.replaces ? { replaces: m.replaces } : {}) }
  }

  /** Inverse reading. A correction can change what a new question brings to
   * mind without conferring the old judgment's authority on its successor.
   * Follow actual dependencies, including findings. Never infer by shared text. */
  affected(id: string, offset: number, limit: number) {
    const read = this.reader()
    if (!read(id)) throw new Error('记忆不存在或已遗忘')
    const walk = `WITH RECURSIVE
      versions(id) AS (
        VALUES (?)
        UNION SELECT m.id FROM spirit_memory m, json_each(m.value,'$.history') h
          JOIN versions v ON h.value->>'$.replacementId'=v.id
          WHERE m.value->>'$.state'='superseded'
      ),
      uses(child, parent) AS (
        SELECT g.memory_id, b.value FROM spirit_meaning g, json_each(g.value,'$.basis') b
        UNION ALL
        SELECT g.memory_id, e.memory_id FROM spirit_meaning g, json_each(g.value,'$.findings') f
          JOIN spirit_encounter e ON e.id=f.value
      ),
      changed(id) AS (
        SELECT id FROM versions
        UNION SELECT u.child FROM uses u JOIN changed c ON u.parent=c.id
      )
      SELECT m.id FROM spirit_memory m JOIN changed c ON c.id=m.id
      WHERE m.id NOT IN (SELECT id FROM versions) AND m.value->>'$.state' IN ('active','accepted')`
    const total = Number(this.store.db.prepare('SELECT count(*) AS n FROM (' + walk + ')').get(id)?.n)
    const items = this.store.db.prepare(walk + ' ORDER BY m.rowid DESC LIMIT ? OFFSET ?').all(id, limit, offset).map(row => {
      const { memory, meaning } = read(String(row.id))!
      return { id: memory.id, name: meaning.name, usable: meaning.usable, blockedBy: meaning.blockedBy,
        source: memory.provenance.kind, external: meaning.external, ...(meaning.restrictedBy ? { restrictedBy: meaning.restrictedBy } : {}) }
    })
    return { items, total }
  }

  named(name: string, condition: string | undefined, offset: number, limit: number) {
    const clause = `FROM spirit_meaning g JOIN spirit_memory m ON g.memory_id=m.id
      WHERE g.value->>'$.name'=? AND m.value->>'$.state' IN ('active','accepted')`
    const items = this.store.db.prepare('SELECT m.id ' + clause + ' ORDER BY m.rowid DESC LIMIT ? OFFSET ?')
      .all(name, limit, offset).map(row => this.reproduce(String(row.id), condition))
    return { items, total: Number(this.store.db.prepare('SELECT count(*) AS n ' + clause).get(name)?.n) }
  }

  memory(id: string): Memory {
    const r = this.reader()(id)
    return r ? { ...r.memory, meaning: r.meaning } : this.rawMemory(id)
  }
  private projectRows(rows: { value?: unknown }[]) {
    const read = this.reader()
    return rows.map(row => {
      const m = readMemory(row)
      const meaning = read(m.id)?.meaning
      return meaning ? { ...m, meaning } : m
    })
  }
  memories(state?: Memory['state']): Memory[] {
    return this.projectRows(this.store.db.prepare("SELECT value FROM spirit_memory WHERE (? IS NULL OR value->>'$.state'=?) ORDER BY rowid DESC")
      .all(state ?? null, state ?? null))
  }
  memoryPage(offset: number, limit: number) {
    const where = "WHERE value->>'$.state' IS NOT 'forgotten'"
    const total = Number(this.store.db.prepare(`SELECT count(*) AS total FROM spirit_memory ${where}`).get()?.total)
    const items = this.projectRows(this.store.db.prepare(`SELECT value FROM spirit_memory ${where} ORDER BY rowid DESC LIMIT ? OFFSET ?`).all(limit, offset))
    return { items, total }
  }
  usableMemories() { return this.memories().filter(m => m.meaning?.usable) }

  /** Bounded hints in the host. A blocked conclusion contributes the question
   * and the distinctions that remain, never the unqualified historical answer. */
  workingMemories(limit: number, pinned?: string[], subject = '') {
    const read = this.reader(), result = []
    const selection = pinned === undefined ? '' : ' AND m.id NOT IN (SELECT memory_id FROM spirit_practice)'
    const rows = this.store.db.prepare(`SELECT m.id FROM spirit_memory m JOIN spirit_meaning g ON g.memory_id=m.id
      WHERE m.value->>'$.state' IN ('active','accepted')${selection}
      ORDER BY m.id IN (SELECT value FROM json_each(?)) DESC,
        (g.value->>'$.name'<>'' AND instr(?,g.value->>'$.name')>0) DESC,
        coalesce(m.value->>'$.ownerConfirmed',m.value->>'$.state'='accepted') DESC,
        coalesce((SELECT e.value->>'$.at' FROM spirit_encounter e
          WHERE e.memory_id=m.id ORDER BY e.rowid DESC LIMIT 1),m.value->>'$.updatedAt') DESC,m.rowid DESC`)
    for (const row of rows.iterate(JSON.stringify(pinned ?? []), subject)) {
      if (result.length >= limit) break
      const r = read(String(row.id))
      if (!r) continue
      const { memory: m, meaning } = r
      if (!meaning.usable && !meaning.name && !meaning.cases.length) continue
      const premises = meaning.basis.slice(0, 3).map(id => {
        const p = read(id)
        return p?.meaning.usable ? { id, name: p.meaning.name, statement: clip(p.memory.statement, 120),
          limits: clip(p.memory.limits, 120), source: p.memory.provenance.kind, external: p.meaning.external } : { id, usable: false }
      })
      result.push({ id: m.id, name: meaning.name, usable: meaning.usable, source: m.provenance.kind, ownerConfirmed: m.ownerConfirmed,
        state: m.state, external: meaning.external,
        ...(meaning.usable ? { statement: clip(m.statement, 260), limits: clip(m.limits, 240) } : { blockedBy: meaning.blockedBy.slice(0, 5) }),
        ...(premises.length ? { premises, totalPremises: meaning.basis.length } : {}),
        ...(meaning.findings?.length ? { observations: r.findings.slice(0, 4) } : {}),
        ...(meaning.materials.length ? { materials: meaning.materials.slice(0, 4) } : {}),
        ...(m.claimId ? { claim: { ticketId: m.ticketId, claimId: m.claimId } } : {}),
        ...(meaning.cases.length ? { restrictedBy: meaning.restrictedBy, caseCount: meaning.cases.length,
          cases: meaning.cases.slice(0, 5).map(({ condition, outcome, materialIds }) => ({ condition, outcome, materialId: materialIds.at(-1) })) } : {}) })
    }
    return result
  }
}

/** The short ordered index preserves procedure priority. Read a name in either
 * direction without replaying the encounters or treating a sentence as a command. */
export function presentMemory(items: ReturnType<Recollection['workingMemories']>) {
  const byName = new Map<string, string[]>()
  for (const { id, name } of items) {
    if (name) byName.set(name, [...byName.get(name) ?? [], id])
  }
  return {
    memories: items.map(({ id, name, usable }) => ({ id, name, usable })),
    byName: Object.fromEntries(byName),
    recollection: Object.fromEntries(items.map(({ id, ...content }) => [id, content])),
  }
}
