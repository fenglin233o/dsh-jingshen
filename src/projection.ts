/** The journal remains authoritative. This connection's projections are disposable. */
import type { DatabaseSync } from 'node:sqlite'
import type { Memory, Experience } from './experience.ts'
import { projectionChanges, readSnapshot, type ProjectionKind, type ProjectionStamp } from './projection-log.ts'

export interface Ground {
  name: string
  basis: string[]       // these particular judgments must hold together
  materials: string[]   // source records, not assertions and never credentials
  findings?: string[]  // a concrete, still distinguishable outcome, including a counterexample
}
export interface Binding { condition: string; test: string; binding: string }
export interface Encounter extends Binding {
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
export const active = (m: Memory) => m.state === 'active' || m.state === 'accepted'
const parse = <T>(row: { value?: unknown }) => JSON.parse(String(row.value)) as T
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
type Observation = Pick<Encounter, 'condition' | 'observed' | 'materialId'> & { id: string }
function distinguish(rows: Observation[]): Case[] {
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
export interface Reading {
  findings: Finding[]
  memory: Memory
  meaning: Meaning
  // A lost premise cannot be restored by testing a downstream judgment.
  missing: Set<string>
  restrictions: Map<string, Case[]>
}


type Users = Map<string, Set<string>>
function link(users: Users, ref: string, id: string) {
  let set = users.get(ref)
  if (!set) users.set(ref, set = new Set())
  set.add(id)
}
function unlink(users: Users, ref: string, id: string) {
  const set = users.get(ref)
  if (set?.delete(id) && !set.size) users.delete(ref)
}
function include(target: Set<string>, users?: Set<string>) {
  if (users) for (const user of users) target.add(user)
}

// Only these facts about a task can affect the validity of an existing memory.
// Additional requests, completions and independent claims do not invalidate it.
function taskFacts(task: Experience) {
  const claims = new Set(task.frames.at(-1)?.claims.map(c => c.id))
  for (const exam of task.examinations) for (const c of exam.contradictions) claims.delete(c.claimId)
  const evidence = new Map<string, boolean>()
  for (const e of task.evidence) if (!evidence.has(e.id)) evidence.set(e.id, ['tool', 'observation', 'artifact'].includes(e.kind))
  return { claims, evidence }
}
type Facts = ReturnType<typeof taskFacts>
const taskRef = (m: Memory) => m.provenance.kind !== 'owner' && m.ticketId && (m.claimId || m.evidenceIds.length) ? m.ticketId : undefined
const inList = ' IN (SELECT value FROM json_each(?))'

// Follow actual premises and observed cases, including cases imported out of
// order. UNION terminates cycles. The host stack never grows with chain depth.
const ancestry = `WITH RECURSIVE ancestors(id) AS (
    SELECT value FROM json_each(?)
    UNION SELECT b.value FROM ancestors a JOIN spirit_meaning g ON g.memory_id=a.id
      JOIN json_each(g.value,'$.basis') b
    UNION SELECT e.memory_id FROM ancestors a JOIN spirit_meaning g ON g.memory_id=a.id
      JOIN json_each(g.value,'$.findings') f JOIN spirit_encounter e ON e.id=f.value
  ) SELECT a.id,g.value FROM ancestors a LEFT JOIN spirit_meaning g ON g.memory_id=a.id`

/** Each cached reading has the complete set of links on which it depends.
 * Load only the requested closure until the first inverse query. A change to a
 * link invalidates its old users as well as users reached via the new link. */
class Projection {
  private grounds = new Map<string, Ground>()
  private observations = new Map<string, Observation[]>()
  private owners = new Map<string, string>()
  private basedOn: Users = new Map()
  private citing: Users = new Map()
  private materialUsers: Users = new Map()
  private taskUsers: Users = new Map()
  private memory = new Map<string, Memory>()
  private materials = new Map<string, boolean>()
  private tasks = new Map<string, Facts | null>()
  private readings = new Map<string, Reading>()
  // Revision history is a separate relation. It affects inverse lookup only.
  private versions?: { previous: Users; rows: Map<string, { pos: number; live: boolean; successors: string[] }> }

  constructor(private db: DatabaseSync, public stamp: ProjectionStamp) {}

  private detach(id: string, dirty: Set<string>) {
    const ground = this.grounds.get(id)
    if (ground) {
      for (const parent of ground.basis) unlink(this.basedOn, parent, id)
      for (const ref of ground.findings ?? []) unlink(this.citing, ref, id)
      for (const ref of ground.materials) unlink(this.materialUsers, ref, id)
      this.grounds.delete(id)
    }
    for (const observation of this.observations.get(id) ?? []) {
      include(dirty, this.citing.get(observation.id))
      this.owners.delete(observation.id)
      unlink(this.materialUsers, observation.materialId, id)
    }
    this.observations.delete(id)
  }

  private loadLinks(ids?: string[], recursive = false) {
    const parameters = ids ? [JSON.stringify(ids)] : []
    const query = recursive ? ancestry : 'SELECT memory_id AS id,value FROM spirit_meaning' + (ids ? ' WHERE memory_id' + inList : '')
    const expanded: string[] = []
    for (const row of this.db.prepare(query).iterate(...parameters)) {
      const id = String(row.id)
      if (recursive) {
        if (this.grounds.has(id) || this.observations.has(id)) continue
        expanded.push(id)
      }
      if (!row.value) continue
      const ground = parse<Ground>(row)
      this.grounds.set(id, ground)
      for (const ref of ground.basis) link(this.basedOn, ref, id)
      for (const ref of ground.findings ?? []) link(this.citing, ref, id)
      for (const ref of ground.materials) link(this.materialUsers, ref, id)
    }
    if (recursive && !expanded.length) return
    const encounters = this.db.prepare('SELECT memory_id,id,value FROM spirit_encounter' + (ids ? ' WHERE memory_id' + inList : '') + ' ORDER BY rowid')
    for (const row of encounters.iterate(...(recursive ? [JSON.stringify(expanded)] : parameters))) {
      const id = String(row.memory_id), key = String(row.id)
      const { condition, observed, materialId } = parse<Encounter>(row)
      const list = this.observations.get(id) ?? []
      list.push({ id: key, condition, observed, materialId })
      this.observations.set(id, list)
      this.owners.set(key, id)
      link(this.materialUsers, materialId, id)
    }
  }

  private expand(ids: string[]) {
    if (this.versions) return // inverse index already covers the full database
    const missing = ids.filter(id => !this.grounds.has(id) && !this.observations.has(id))
    if (missing.length) this.loadLinks(missing, true)
  }
  private parents(id: string) {
    const ground = this.grounds.get(id)
    if (!ground) return []
    if (!ground.findings?.length) return ground.basis
    const refs = [...ground.basis]
    for (const ref of ground.findings) {
      const owner = this.owners.get(ref)
      if (owner) refs.push(owner)
    }
    return refs
  }
  private addChildren(target: Set<string>, id: string) {
    include(target, this.basedOn.get(id))
    for (const e of this.observations.get(id) ?? []) include(target, this.citing.get(e.id))
  }

  private loadTasks(ids: Set<string>, dirty?: Set<string>) {
    if (!ids.size) return
    const updated = new Map<string, Facts>()
    for (const row of this.db.prepare('SELECT id,value FROM spirit_experience WHERE id' + inList).iterate(JSON.stringify([...ids]))) {
      updated.set(String(row.id), taskFacts(parse<Experience>(row)))
    }
    for (const id of ids) {
      const before = this.tasks.get(id), now = updated.get(id)
      this.tasks.set(id, now ?? null)
      if (!dirty) continue
      for (const key of this.taskUsers.get(id) ?? []) {
        const m = this.memory.get(key)!
        if (m.claimId && before?.claims.has(m.claimId) !== now?.claims.has(m.claimId)
          || m.evidenceIds.some(ref => before?.evidence.get(ref) !== now?.evidence.get(ref))) dirty.add(key)
      }
    }
  }

  refresh(changes: Map<ProjectionKind, Set<string>>) {
    const memories = changes.get('memory')
    const links = new Set([...changes.get('meaning') ?? [], ...changes.get('encounter') ?? []])
    const dirty = new Set(links)
    for (const id of memories ?? []) {
      const m = this.memory.get(id), ticket = m && taskRef(m)
      if (ticket) {
        unlink(this.taskUsers, ticket, id)
        if (!this.taskUsers.has(ticket)) this.tasks.delete(ticket)
      }
      this.memory.delete(id)
      dirty.add(id)
    }
    if (memories && this.versions) this.loadVersions([...memories])
    if (links.size) {
      for (const id of links) this.detach(id, dirty)
      this.loadLinks([...links])
      if (!this.versions) {
        // Most new judgments extend a warm basis: avoid walking that basis again.
        const parents = new Set<string>(), unknown = new Set<string>()
        for (const id of links) {
          for (const parent of this.parents(id)) parents.add(parent)
          for (const ref of this.grounds.get(id)?.findings ?? []) if (!this.owners.has(ref)) unknown.add(ref)
        }
        if (unknown.size) {
          for (const row of this.db.prepare('SELECT memory_id FROM spirit_encounter WHERE id' + inList).iterate(JSON.stringify([...unknown]))) {
            parents.add(String(row.memory_id))
          }
        }
        this.expand([...parents])
      }
    }
    for (const ref of changes.get('material') ?? []) {
      this.materials.delete(ref)
      include(dirty, this.materialUsers.get(ref))
    }
    const tasks = new Set<string>()
    for (const id of changes.get('experience') ?? []) if (this.taskUsers.has(id)) tasks.add(id)
    this.loadTasks(tasks, dirty)
    // Set iteration includes newly added descendants and terminates on cycles.
    for (const id of dirty) {
      this.readings.delete(id)
      this.addChildren(dirty, id)
    }
  }

  private prefetch(order: string[]) {
    const absent = order.filter(id => !this.memory.has(id))
    if (absent.length) {
      for (const row of this.db.prepare('SELECT id,value FROM spirit_memory WHERE id' + inList).iterate(JSON.stringify(absent))) {
        const m = readMemory(row), id = String(row.id)
        this.memory.set(id, m)
        const ticket = taskRef(m)
        if (ticket) link(this.taskUsers, ticket, id)
      }
    }
    const tasks = new Set<string>(), refs = new Set<string>()
    for (const id of order) {
      const m = this.memory.get(id), ticket = m && taskRef(m)
      if (ticket && !this.tasks.has(ticket)) tasks.add(ticket)
      for (const ref of this.grounds.get(id)?.materials ?? []) if (!this.materials.has(ref)) refs.add(ref)
      for (const e of this.observations.get(id) ?? []) if (!this.materials.has(e.materialId)) refs.add(e.materialId)
    }
    this.loadTasks(tasks)
    if (refs.size) {
      for (const ref of refs) this.materials.set(ref, false)
      for (const row of this.db.prepare('SELECT id FROM spirit_material WHERE id' + inList).iterate(JSON.stringify([...refs]))) {
        this.materials.set(String(row.id), true)
      }
    }
  }

  /** Postorder, visiting a shared prerequisite once. An unresolved back-edge is
   * treated just like a missing prerequisite and cannot establish a judgment. */
  warm(ids: string[]) {
    this.expand(ids)
    const seen = new Set<string>(), order: string[] = []
    const stack = ids.map(id => ({ id, finish: false })).reverse()
    while (stack.length) {
      const frame = stack.pop()!, { id } = frame
      if (frame.finish) { order.push(id); continue }
      if (this.readings.has(id) || seen.has(id)) continue
      seen.add(id)
      frame.finish = true
      stack.push(frame)
      const parents = this.parents(id)
      for (let i = parents.length - 1; i >= 0; i--) stack.push({ id: parents[i]!, finish: false })
    }
    this.prefetch(order)
    for (const id of order) {
      const memory = this.memory.get(id)
      if (memory && memory.state !== 'forgotten') this.readings.set(id, this.evaluate(id, memory))
    }
  }
  read(id: string) {
    if (!this.readings.has(id)) this.warm([id])
    return this.readings.get(id)
  }
  archived(id: string) { return this.memory.get(id) }

  private evaluate(id: string, memory: Memory): Reading {
    const record = this.grounds.get(id)
    const ground: Ground = record ?? { name: '', basis: [], materials: [] }
    const missing = new Set<string>(), restrictions = new Map<string, Case[]>()
    if (!record) missing.add(id)
    for (const ref of ground.materials) if (!this.materials.get(ref)) missing.add(ref)
    let external = !!ground.materials.length || !!ground.findings?.length
    const ticket = taskRef(memory)
    if (ticket) {
      const task = this.tasks.get(ticket)
      if (memory.claimId && !task?.claims.has(memory.claimId)) missing.add(memory.claimId)
      for (const ref of memory.evidenceIds) {
        const evidence = task?.evidence.get(ref)
        if (evidence === undefined) missing.add(ref)
        if (evidence) external = true
      }
    }
    for (const parent of ground.basis) {
      const prior = this.readings.get(parent)
      if (!prior || !active(prior.memory)) { missing.add(parent); continue }
      external ||= prior.meaning.external
      for (const lost of prior.missing) missing.add(lost)
      for (const [root, cases] of prior.restrictions) restrictions.set(root, cases)
    }
    const findings: Finding[] = []
    for (const material of ground.findings ?? []) {
      const owner = this.owners.get(material)
      const prior = owner === undefined ? undefined : this.readings.get(owner)
      // A counterexample can ground a new distinction even after the general rule
      // has failed. It cannot prove it after a withdrawal or contrary observation.
      const result = prior?.meaning.cases.find(c => c.materialIds.includes(material))
      if (!prior || !active(prior.memory) || prior.missing.size
        || [...prior.restrictions.keys()].some(root => root !== prior.memory.id)
        || !result || result.outcome === 'conflict') missing.add(material)
      else findings.push({ memoryId: prior.memory.id, name: prior.meaning.name, materialId: material,
        condition: result.condition, observed: result.outcome })
    }
    const observations = this.observations.get(id) ?? []
    for (const observation of observations) if (!this.materials.get(observation.materialId)) missing.add(observation.materialId)
    const direct = distinguish(observations)
    if (direct.some(c => c.outcome !== 'met')) restrictions.set(id, direct)
    const restrictedBy = restrictions.size === 1 && !missing.size ? [...restrictions.keys()][0] : undefined
    const meaning: Meaning = { ...ground, usable: active(memory) && !missing.size && !restrictions.size,
      blockedBy: [...new Set([...missing, ...restrictions.keys(), ...(active(memory) ? [] : [id])])],
      cases: restrictedBy ? restrictions.get(restrictedBy)! : direct,
      ...(restrictedBy ? { restrictedBy } : {}), external: external || direct.length > 0 }
    return { memory, meaning, missing, restrictions, findings }
  }

  dependsOn(id: string, basisId: string) {
    this.expand([id])
    const queue = new Set([id])
    for (const next of queue) {
      if (next === basisId) return true
      for (const parent of this.parents(next)) queue.add(parent)
    }
    return false
  }

  private loadVersions(ids?: string[]) {
    const { rows, previous } = this.versions!
    for (const id of ids ?? []) {
      for (const successor of rows.get(id)?.successors ?? []) unlink(previous, successor, id)
      rows.delete(id)
    }
    const query = `SELECT id,rowid,value->>'$.state' AS state,
      CASE WHEN value->>'$.state'='superseded' THEN value->'$.history' END AS history FROM spirit_memory`
    for (const row of this.db.prepare(query + (ids ? ' WHERE id' + inList : '')).iterate(...(ids ? [JSON.stringify(ids)] : []))) {
      const id = String(row.id), successors: string[] = []
      if (row.history) for (const entry of JSON.parse(String(row.history)) as Memory['history']) {
        if (entry.replacementId) {
          successors.push(entry.replacementId)
          link(previous, entry.replacementId, id)
        }
      }
      rows.set(id, { pos: Number(row.rowid), live: row.state === 'active' || row.state === 'accepted', successors })
    }
  }

  affected(id: string, offset: number, limit: number) {
    if (!this.versions) {
      this.grounds.clear(); this.observations.clear(); this.owners.clear()
      this.basedOn.clear(); this.citing.clear(); this.materialUsers.clear()
      this.loadLinks()
      this.versions = { previous: new Map(), rows: new Map() }
      this.loadVersions()
    }
    const { previous, rows } = this.versions
    const versions = new Set([id])
    for (const key of versions) include(versions, previous.get(key))
    const changed = new Set(versions), active: string[] = []
    for (const key of changed) {
      this.addChildren(changed, key)
      if (!versions.has(key) && rows.get(key)?.live) active.push(key)
    }
    active.sort((a, b) => rows.get(b)!.pos - rows.get(a)!.pos)
    const ids = active.slice(offset, offset + limit)
    this.warm(ids)
    return { ids, total: active.length }
  }
}

const projections = new WeakMap<DatabaseSync, Projection>()
export function withProjection<T>(db: DatabaseSync, use: (projection: Projection) => T) {
  return readSnapshot(db, () => {
    let current = projections.get(db)
    const { stamp, changes } = projectionChanges(db, current?.stamp)
    try {
      if (!current || !changes) {
        current = new Projection(db, stamp)
        projections.set(db, current)
      } else if (changes.size) {
        current.refresh(changes)
        current.stamp = stamp
      }
      return use(current)
    } catch (error) {
      // Never retain a partially read or partly refreshed graph after a bad import.
      projections.delete(db)
      throw error
    }
  })
}
export type { Projection }
