/** Keep the account of what was said apart from what it can still mean now. */
import type { Store } from '../upstream/src/app/store.ts'
import type { Memory } from './experience.ts'
import { migrateMemory } from '../scripts/state-schema.mjs'
import { orderedMemories } from './selection.ts'
import { active, readMemory, withProjection, type Projection, type Reading, type Ground, type Encounter, type Binding } from './projection.ts'
export { readMemory, type Finding, type Ground, type Meaning } from './projection.ts'

const parse = <T>(row: { value?: unknown }) => JSON.parse(String(row.value)) as T
const clip = (s: string, length: number) => s.length <= length ? s : s.slice(0, length - 1) + '…'

function* batches(rows: Iterable<string>, limit: number) {
  let batch: string[] = []
  for (const id of rows) {
    batch.push(id)
    if (batch.length >= limit) { yield batch; batch = [] }
  }
  if (batch.length) yield batch
}

export class Recollection {
  constructor(readonly store: Pick<Store, 'db' | 'atomic'>, options: { readOnly?: boolean } = {}) {
    if (options.readOnly) return
    store.db.exec(`CREATE TABLE IF NOT EXISTS spirit_memory (id TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS spirit_memory_usable ON spirit_memory((value->>'$.state')) WHERE value->>'$.state' IN ('active','accepted');`)
    migrateMemory(store.db)
    store.db.exec(`CREATE INDEX IF NOT EXISTS spirit_meaning_name ON spirit_meaning(value->>'$.name');
      CREATE INDEX IF NOT EXISTS spirit_memory_page ON spirit_memory(id) WHERE value->>'$.state' IS NOT 'forgotten';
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
    if (ground.materials.length) {
      const found = this.store.db.prepare('SELECT count(*) AS n FROM spirit_material WHERE id IN (SELECT value FROM json_each(?))')
        .get(JSON.stringify(ground.materials))
      if (found?.n !== ground.materials.length) throw new Error('没有对应的实际观察')
    }
    this.store.db.prepare('INSERT INTO spirit_meaning VALUES (?,?)').run(id, JSON.stringify(ground))
    const reading = withProjection(this.store.db, view => view.read(id))
    if (!reading || reading.missing.size || reading.restrictions.size) throw new Error('判断或前提已改变，须依据现行记忆或仍可区分的具体检验重新形成')
  }

  private encounters(memoryId: string) {
    return this.store.db.prepare('SELECT value FROM spirit_encounter WHERE memory_id=? ORDER BY rowid')
      .all(memoryId).map(row => parse<Encounter>(row))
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
    return withProjection(this.store.db, view => {
      const reading = view.read(id)
      return !!reading && this.applicable(reading, condition)
    })
  }
  // A test cannot take the very conclusion it tests as a condition of execution.
  dependsOn(id: string, basisId: string) {
    return withProjection(this.store.db, view => view.dependsOn(id, basisId))
  }
  checkEncounter(id: string, input: Binding | Pick<Binding, 'test'>) {
    withProjection(this.store.db, view => {
      const reading = view.read(id)
      if (!reading || !active(reading.memory) || reading.missing.size ||
        [...reading.restrictions.keys()].some(root => root !== id)
        || this.store.db.prepare('SELECT 1 FROM spirit_practice WHERE memory_id=?').get(id)) throw new Error('原判断或前提已改变，不能沿用这项检验')
      for (const previous of this.encounters(id)) {
        if (input.test !== previous.test) throw new Error('同一记忆不能换用另一项判据')
        if ('binding' in input && (previous.condition === input.condition) !== (previous.binding === input.binding)) throw new Error('检验条件与实际取值的对应已改变')
      }
    })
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

  /** No mutable link, observation or history escapes the connection's working view. */
  reproduce(id: string, condition?: string) {
    return withProjection(this.store.db, view => structuredClone(this.answer(view, id, condition)))
  }
  private answer(view: Projection, id: string, condition?: string) {
    const r = view.read(id)
    if (!r) throw new Error('记忆不存在或已遗忘')
    const { memory: m, meaning } = r
    const usable = this.applicable(r, condition)
    const basis = meaning.basis.map(parent => {
      const p = view.read(parent)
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

  /** A correction changes what a new question brings to mind without
   * conferring the old judgment's authority on its successor. */
  affected(id: string, offset: number, limit: number) {
    return withProjection(this.store.db, view => {
      if (!view.read(id)) throw new Error('记忆不存在或已遗忘')
      const { ids, total } = view.affected(id, offset, limit)
      const items = ids.map(key => {
        const { memory, meaning } = view.read(key)!
        return { id: memory.id, name: meaning.name, usable: meaning.usable, blockedBy: [...meaning.blockedBy],
          source: memory.provenance.kind, external: meaning.external, ...(meaning.restrictedBy ? { restrictedBy: meaning.restrictedBy } : {}) }
      })
      return { items, total }
    })
  }

  named(name: string, condition: string | undefined, offset: number, limit: number) {
    return withProjection(this.store.db, view => {
      const clause = `FROM spirit_meaning g JOIN spirit_memory m ON g.memory_id=m.id
        WHERE g.value->>'$.name'=? AND m.value->>'$.state' IN ('active','accepted')`
      const ids = this.store.db.prepare('SELECT m.id ' + clause + ' ORDER BY m.rowid DESC LIMIT ? OFFSET ?')
        .all(name, limit, offset).map(row => String(row.id))
      view.warm(ids)
      const items = ids.map(id => structuredClone(this.answer(view, id, condition)))
      return { items, total: Number(this.store.db.prepare('SELECT count(*) AS n ' + clause).get(name)?.n) }
    })
  }

  memory(id: string): Memory {
    return withProjection(this.store.db, view => {
      const r = view.read(id)
      return r ? structuredClone({ ...r.memory, meaning: r.meaning }) : this.rawMemory(id)
    })
  }
  private projectRows(view: Projection, rows: { id?: unknown }[]): Memory[] {
    const ids = rows.map(row => String(row.id))
    view.warm(ids)
    return ids.map(id => {
      const m = view.archived(id)!
      const meaning = m.state === 'forgotten' ? undefined : view.read(id)?.meaning
      return structuredClone(meaning ? { ...m, meaning } : m)
    })
  }
  memories(state?: Memory['state']): Memory[] {
    return withProjection(this.store.db, view => this.projectRows(view, this.store.db.prepare(
      "SELECT id FROM spirit_memory WHERE (? IS NULL OR value->>'$.state'=?) ORDER BY rowid DESC").all(state ?? null, state ?? null)))
  }
  memoryPage(offset: number, limit: number) {
    return withProjection(this.store.db, view => {
      const where = "WHERE value->>'$.state' IS NOT 'forgotten'"
      const total = Number(this.store.db.prepare(`SELECT count(*) AS total FROM spirit_memory ${where}`).get()?.total)
      const items = this.projectRows(view, this.store.db.prepare(`SELECT id FROM spirit_memory ${where} ORDER BY rowid DESC LIMIT ? OFFSET ?`).all(limit, offset))
      return { items, total }
    })
  }
  usableMemories() { return this.memories().filter(m => m.meaning?.usable) }

  /** Bounded hints in the host. A blocked conclusion contributes the question
   * and the distinctions that remain, never the unqualified historical answer. */
  workingMemories(limit: number, pinned?: string[], subject = '') {
    return withProjection(this.store.db, view => {
      const result = []
      const ordered = orderedMemories(this.store.db, pinned, subject)
      for (const ids of batches(ordered, Math.min(limit, 32))) {
        if (result.length >= limit) break
        view.warm(ids)
        for (const id of ids) {
          const r = view.read(id)
          if (!r) continue
          const { memory: m, meaning } = r
          if (!meaning.usable && !meaning.name && !meaning.cases.length) continue
          const premises = meaning.basis.slice(0, 3).map(id => {
            const p = view.read(id)
            return p?.meaning.usable ? { id, name: p.meaning.name, statement: clip(p.memory.statement, 120),
              limits: clip(p.memory.limits, 120), source: p.memory.provenance.kind, external: p.meaning.external } : { id, usable: false }
          })
          result.push({ id: m.id, name: meaning.name, usable: meaning.usable, source: m.provenance.kind, ownerConfirmed: m.ownerConfirmed,
            state: m.state, external: meaning.external,
            ...(meaning.usable ? { statement: clip(m.statement, 260), limits: clip(m.limits, 240) } : { blockedBy: meaning.blockedBy.slice(0, 5) }),
            ...(premises.length ? { premises, totalPremises: meaning.basis.length } : {}),
            ...(meaning.findings?.length ? { observations: structuredClone(r.findings.slice(0, 4)) } : {}),
            ...(meaning.materials.length ? { materials: meaning.materials.slice(0, 4) } : {}),
            ...(m.claimId ? { claim: { ticketId: m.ticketId, claimId: m.claimId } } : {}),
            ...(meaning.cases.length ? { restrictedBy: meaning.restrictedBy, caseCount: meaning.cases.length,
              cases: meaning.cases.slice(0, 5).map(({ condition, outcome, materialIds }) => ({ condition, outcome, materialId: materialIds.at(-1) })) } : {}) })
          if (result.length >= limit) break
        }
        if (result.length >= limit) break
      }
      return result
    })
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
