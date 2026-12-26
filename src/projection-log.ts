/** A bounded invalidation log, not an archive. Old writers and direct SQL need
 * only ordinary SQLite. No connection-local functions, hooks or schema changes
 * to the source tables. All entries roll back with the writes that caused them. */
import type { DatabaseSync, StatementSync } from 'node:sqlite'

const keys = {
  memory: 'id', meaning: 'memory_id', encounter: 'memory_id', material: 'id',
  experience: 'id', practice: 'memory_id', reflection: 'id', ticket: 'id',
} as const
export type ProjectionKind = keyof typeof keys
export type ProjectionStamp = string
type Changes = Map<ProjectionKind, Set<string>>
const kinds = Object.keys(keys) as ProjectionKind[]
const source = (kind: ProjectionKind) => kind === 'ticket' ? 'ticket' : 'spirit_' + kind
const table = 'spirit_projection_v1'
const capacity = 4096
const operations = ['INSERT', 'UPDATE', 'DELETE'] as const

function triggers(kind: ProjectionKind) {
  const key = keys[kind]
  const writes = operations.map(op => {
    const name = `${table}_${kind}_${op}`
    const current = op === 'DELETE' ? 'OLD' : 'NEW'
    // REPLACE can delete an encounter without firing DELETE triggers. Capture
    // its old owner before the insertion so both owners lose their projections.
    const replace = kind === 'encounter' && op === 'INSERT'
    const prior = replace ? '(SELECT memory_id FROM spirit_encounter WHERE id=NEW.id)'
      : op === 'UPDATE' ? `OLD.${key}` : 'NULL'
    return { name, sql: `CREATE TRIGGER IF NOT EXISTS ${name} ${replace ? 'BEFORE' : 'AFTER'} ${op} ON ${source(kind)}
      BEGIN
        INSERT INTO ${table}(kind,ref,prior) VALUES ('${kind}',${current}.${key},${prior});
        DELETE FROM ${table} WHERE seq=last_insert_rowid()-${capacity};
      END` }
  })
  // With recursive_triggers off, OR REPLACE may silently displace another
  // row. The regular triggers already cover old/new logical keys. Also catch
  // explicitly reused rowids, and a second encounter's *owner* on an id move.
  // These tables have no other unique constraints. Keep this local to the
  // tables, without changing recursive trigger policy for the entire Host.
  const conflicts = ['INSERT', 'UPDATE'].map(op => {
    const name = `${table}_${kind}_displaced_${op}`
    const move = kind === 'encounter' && op === 'UPDATE'
    const when = op === 'INSERT'
      ? `EXISTS(SELECT 1 FROM ${source(kind)} WHERE rowid=NEW.rowid AND ${key} IS NOT NEW.${key})`
      : 'OLD.rowid IS NOT NEW.rowid' + (move ? ' OR OLD.id IS NOT NEW.id' : '')
    return { name, sql: `CREATE TRIGGER IF NOT EXISTS ${name} BEFORE ${op} ON ${source(kind)} WHEN ${when}
      BEGIN
        INSERT INTO ${table}(kind,ref) SELECT '${kind}',${key} FROM ${source(kind)}
          WHERE rowid=NEW.rowid${move ? ' OR id=NEW.id' : ''};
        DELETE FROM ${table} WHERE seq<=(SELECT max(seq)-${capacity} FROM ${table});
      END` }
  })
  return [...writes, ...conflicts]
}

interface Watch {
  schema: StatementSync
  version?: number
  installed?: boolean
  writer?: boolean
  latest?: StatementSync
  since?: StatementSync
}
const watches = new WeakMap<DatabaseSync, Watch>()
function watch(db: DatabaseSync) {
  let state = watches.get(db)
  if (!state) {
    state = { schema: db.prepare('PRAGMA schema_version') }
    watches.set(db, state)
  }
  return state
}

/** The practice tables may be created after the experience book. Re-check
 * coverage after DDL. A read-only opener of a legacy DB must never migrate it. */
function inspect(db: DatabaseSync, state: Watch) {
  const schema = Number(state.schema.get()?.schema_version)
  if (schema === state.version) return
  const names = new Set(db.prepare("SELECT name FROM sqlite_schema WHERE name LIKE 'spirit_%' OR name='ticket'").all().map(r => r.name))
  const expected = kinds.filter(kind => names.has(source(kind))).flatMap(triggers)
  let installed = names.has(table) && expected.every(t => names.has(t.name))
  if (!installed && state.writer) {
    db.exec('SAVEPOINT spirit_projection_install')
    try {
      db.exec(`CREATE TABLE IF NOT EXISTS ${table} (
        seq INTEGER PRIMARY KEY, tag TEXT NOT NULL DEFAULT (hex(randomblob(16))), kind TEXT, ref TEXT, prior TEXT
      )`)
      for (const trigger of expected) db.exec(trigger.sql)
      // No reader may cross a gap in trigger coverage.
      db.exec(`DELETE FROM ${table}; INSERT INTO ${table} DEFAULT VALUES; RELEASE spirit_projection_install`)
      installed = true
    } catch (err) {
      db.exec('ROLLBACK TO spirit_projection_install; RELEASE spirit_projection_install')
      throw err
    }
  }
  state.installed = installed
  state.version = Number(state.schema.get()?.schema_version)
  if (installed) {
    state.latest = db.prepare(`SELECT seq,tag FROM ${table} ORDER BY seq DESC LIMIT 1`)
    state.since = db.prepare(`SELECT seq,tag,kind,ref,prior FROM ${table} WHERE seq>=? ORDER BY seq`)
  }
}

export function installProjectionLog(db: DatabaseSync) {
  const state = watch(db)
  state.writer = true
  state.version = undefined
  inspect(db, state)
}

/** An empty stamp never certifies freshness. Call in the same read transaction
 * as the result being stamped. Even an unrelated commit can change data_version. */
export function projectionStamp(db: DatabaseSync): ProjectionStamp {
  const state = watch(db)
  inspect(db, state)
  const last = state.installed && state.latest?.get()
  return last ? `${state.version}:${last.seq}:${last.tag}` : ''
}

/** An overwritten anchor, a rollback (including reused sequence numbers) or
 * a schema change requires a fresh view. Only the affected keys are returned. */
export function projectionChanges(db: DatabaseSync, after?: ProjectionStamp): { stamp: ProjectionStamp; changes: Changes | null } {
  const stamp = projectionStamp(db)
  const reset = { stamp, changes: null }
  if (!stamp || !after) return reset
  const changes: Changes = new Map()
  if (stamp === after) return { stamp, changes }
  const [schema, sequence, tag] = after.split(':')
  const state = watch(db)
  if (schema !== String(state.version)) return reset
  const rows = state.since!.all(Number(sequence))
  if (rows[0]?.seq !== Number(sequence) || rows[0]?.tag !== tag) return reset
  for (let i = 1; i < rows.length; i++) {
    const { kind, ref, prior } = rows[i]!
    if (typeof kind !== 'string' || !Object.hasOwn(keys, kind) || typeof ref !== 'string') return reset
    const ids = changes.get(kind as ProjectionKind) ?? new Set<string>()
    ids.add(ref)
    if (typeof prior === 'string') ids.add(prior)
    changes.set(kind as ProjectionKind, ids)
  }
  return { stamp, changes }
}

export function readSnapshot<T>(db: DatabaseSync, read: () => T): T {
  if (db.isTransaction) return read()
  db.exec('BEGIN')
  try {
    const result = read()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
