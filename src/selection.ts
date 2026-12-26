import type { DatabaseSync } from 'node:sqlite'
import { projectionChanges, type ProjectionStamp } from './projection-log.ts'
import { matchNames } from './selection-kernel.ts'

// This index retains only priority fields. Statements and grounds are resolved by
// Recollection *after* ordering, so a counterexample cannot be overruled by rank.
type Entry = { id: string; row: number; name: string; at: string; confirmed: number; practice: number }
const indexes = new WeakMap<DatabaseSync, Order>()
const priority = (a: Entry, b: Entry) => b.confirmed - a.confirmed ||
  (a.at === b.at ? b.row - a.row : a.at > b.at ? -1 : 1)

function locate(list: Entry[], row: Entry) {
  let lo = 0, hi = list.length
  while (lo < hi) {
    const mid = lo + ((hi - lo) >>> 1)
    if (priority(list[mid]!, row) < 0) lo = mid + 1
    else hi = mid
  }
  return lo
}

class Order {
  stamp?: ProjectionStamp
  readonly byId = new Map<string, Entry>()
  readonly byName = new Map<string, Set<Entry>>()
  private readonly ordered: Entry[] = []
  private readonly additions = new Set<string>()
  private match?: (subject: string) => string[]
  private attempted = false

  constructor(private readonly db: DatabaseSync) {}
  private *entries(ids?: Set<string>) {
    const practice = this.db.prepare("SELECT 1 FROM sqlite_schema WHERE name='spirit_practice'").get()
    const sql = `SELECT m.id,m.rowid AS row,coalesce(g.value->>'$.name','') AS name,
      coalesce(m.value->>'$.ownerConfirmed',m.value->>'$.state'='accepted') AS confirmed,
      coalesce((SELECT e.value->>'$.at' FROM spirit_encounter e WHERE e.memory_id=m.id ORDER BY e.rowid DESC LIMIT 1),
        m.value->>'$.updatedAt','') AS at,
      ${practice ? 'EXISTS(SELECT 1 FROM spirit_practice p WHERE p.memory_id=m.id)' : '0'} AS practice
      FROM spirit_memory m JOIN spirit_meaning g ON g.memory_id=m.id
      WHERE m.value->>'$.state' IN ('active','accepted')${ids ? ' AND m.id IN (SELECT value FROM json_each(?))' : ''}`
    yield* this.db.prepare(sql).iterate(...(ids ? [JSON.stringify([...ids])] : [])) as Iterable<Entry>
  }

  refresh() {
    const { stamp, changes } = projectionChanges(this.db, this.stamp)
    const ids = new Set<string>()
    if (changes) {
      for (const kind of ['memory', 'meaning', 'practice', 'encounter'] as const) {
        for (const id of changes.get(kind) ?? []) ids.add(id)
      }
      if (!ids.size) { this.stamp = stamp; return }
    }
    // Invalidate the cursor before mutating. A partial load can never certify a later read.
    this.stamp = undefined
    const rebuild = !changes || ids.size > 512
    const removed = new Set<string>()
    if (rebuild) {
      this.ordered.length = 0
      this.byName.clear()
      this.byId.clear()
      this.additions.clear()
      this.match = undefined
      this.attempted = false
    } else {
      for (const id of ids) {
        const old = this.byId.get(id)
        if (!old) continue
        this.byId.delete(id)
        this.ordered.splice(locate(this.ordered, old), 1)
        this.byName.get(old.name)?.delete(old)
        removed.add(old.name)
      }
    }
    for (const item of this.entries(rebuild ? undefined : ids)) {
      this.byId.set(item.id, item)
      if (rebuild) this.ordered.push(item)
      else this.ordered.splice(locate(this.ordered, item), 0, item)
      if (!item.name) continue
      if (!this.byName.has(item.name)) {
        this.byName.set(item.name, new Set())
        if (this.match) this.additions.add(item.name)
      }
      this.byName.get(item.name)!.add(item)
    }
    for (const name of removed) {
      if (this.byName.get(name)?.size !== 0) continue
      this.byName.delete(name)
      // Drop a forgotten spelling with its last entry, including the Wasm copy.
      if (!this.additions.delete(name)) {
        this.match = undefined
        this.attempted = false
      }
    }
    if (rebuild) this.ordered.sort(priority)
    this.stamp = stamp
  }

  private names(subject: string) {
    if (!subject) return []
    if (this.additions.size > Math.max(128, this.byName.size / 10)) {
      this.match = undefined
      this.attempted = false
    }
    if (!this.attempted && this.byName.size >= 256) {
      this.match = matchNames([...this.byName.keys()])
      this.attempted = true
      this.additions.clear()
    }
    let found: string[] = []
    if (this.match) {
      try { found = this.match(subject) }
      catch { this.match = undefined }
    }
    for (const name of this.match ? this.additions : this.byName.keys()) {
      if (subject.includes(name)) found.push(name)
    }
    return found
  }

  *read(pinned: string[] | undefined, subject: string) {
    const pins = new Set(pinned), matches = new Set(this.names(subject))
    const visible = (e: Entry) => pinned === undefined || !e.practice
    const first: Entry[] = [], mentioned: Entry[] = []
    for (const id of pins) {
      const e = this.byId.get(id)
      if (e && visible(e)) first.push(e)
    }
    for (const e of first.sort((a, b) => Number(matches.has(b.name)) - Number(matches.has(a.name)) || priority(a, b))) yield e.id
    for (const name of matches) for (const e of this.byName.get(name) ?? []) {
      if (!pins.has(e.id) && visible(e)) mentioned.push(e)
    }
    for (const e of mentioned.sort(priority)) yield e.id
    for (const e of this.ordered) if (visible(e) && !pins.has(e.id) && !matches.has(e.name)) yield e.id
  }
}

/** Consume within the same SQLite snapshot as the dependency reader. */
export function orderedMemories(db: DatabaseSync, pinned: string[] | undefined, subject: string) {
  let order = indexes.get(db)
  if (!order) indexes.set(db, order = new Order(db))
  order.refresh()
  return order.read(pinned, subject)
}
