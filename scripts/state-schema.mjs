// Spirit's extension has its own version. Never commandeer the Engine's kv schema number.
// Use the identical additive migration in a staged copy and when opening an existing profile.
export const practiceVersion = 1
export const memoryVersion = 1

function upgrade(db, name, to, create, check) {
  db.exec('SAVEPOINT spirit_upgrade')
  try {
    db.exec('CREATE TABLE IF NOT EXISTS spirit_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    const key = name + '_schema'
    const row = db.prepare('SELECT value FROM spirit_meta WHERE key=?').get(key)
    if (row && row.value !== '0' && row.value !== String(to)) throw new Error('Unsupported Spirit ' + name + ' schema')
    const from = row ? Number(row.value) : 0
    if (!from) {
      create()
      db.prepare('INSERT INTO spirit_meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(to))
    }
    check()
    db.exec('RELEASE spirit_upgrade')
    return { from, to }
  } catch (error) {
    db.exec('ROLLBACK TO spirit_upgrade; RELEASE spirit_upgrade')
    throw error
  }
}

export function migratePractice(db) {
  return upgrade(db, 'practice', practiceVersion, () => db.exec(`
    CREATE TABLE spirit_material(id TEXT PRIMARY KEY, value TEXT NOT NULL CHECK(json_valid(value)));
    CREATE TABLE spirit_practice(memory_id TEXT PRIMARY KEY, value TEXT NOT NULL CHECK(json_valid(value)));
    CREATE TABLE spirit_execution(id TEXT PRIMARY KEY, memory_id TEXT NOT NULL, value TEXT NOT NULL CHECK(json_valid(value)));
    CREATE INDEX spirit_execution_memory ON spirit_execution(memory_id);
  `), () => {
    db.prepare('SELECT id, value FROM spirit_material LIMIT 0').all()
    db.prepare('SELECT memory_id, value FROM spirit_practice LIMIT 0').all()
    db.prepare('SELECT id, memory_id, value FROM spirit_execution LIMIT 0').all()
  })
}

// The old practice stored concrete references. Keep those, even when a basis has
// since expired. Resolving validity belongs to the live memory and host.
function formerMeaning(id, raw) {
  if (raw == null) return { name: '', basis: [], materials: [] }
  let practice
  try { practice = JSON.parse(raw) } catch { throw new Error('Invalid stored Spirit practice') }
  const op = practice?.operation
  const refs = ids => Array.isArray(ids) && ids.every(value => typeof value === 'string' && value.length)
  if (practice?.memoryId !== id || !refs(practice.recall) || !refs(practice.materials)
    || !(op?.kind === 'verification' || op?.kind === 'sequence' && Array.isArray(op.steps) && op.steps.length)) {
    throw new Error('Invalid stored Spirit practice references')
  }
  const steps = op.kind === 'sequence' ? op.steps.map(step => step?.materialId) : []
  if (!refs(steps)) throw new Error('Invalid stored Spirit practice steps')
  return { name: '', basis: [...new Set(practice.recall)], materials: [...new Set([...practice.materials, ...steps])] }
}

export function migrateMemory(db) {
  return upgrade(db, 'memory', memoryVersion, () => {
    db.exec(`
      CREATE TABLE spirit_meaning(memory_id TEXT PRIMARY KEY, value TEXT NOT NULL CHECK(json_valid(value)));
      CREATE TABLE spirit_encounter(id TEXT PRIMARY KEY, memory_id TEXT NOT NULL, value TEXT NOT NULL CHECK(json_valid(value)));
      CREATE INDEX spirit_encounter_memory ON spirit_encounter(memory_id);
    `)
    // Retain the original bytes, including previous judgments and decisions.
    // A matching sentence or shared source does not establish identity.
    const practice = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='spirit_practice'").get()
    const former = db.prepare(`SELECT m.id, m.value->>'$.id' AS recordedId, m.value->>'$.state' AS state,
      ${practice ? 'p.value' : 'NULL'} AS practice FROM spirit_memory m
      ${practice ? 'LEFT JOIN spirit_practice p ON p.memory_id=m.id' : ''}
      WHERE m.value->>'$.state' IS NOT 'forgotten'`)
    const insert = db.prepare('INSERT INTO spirit_meaning(memory_id,value) VALUES(?,?)')
    for (const row of former.iterate()) {
      if (!row.id || row.id !== row.recordedId || !['active','accepted','proposed','superseded','rejected'].includes(row.state)) {
        throw new Error('Invalid legacy Spirit memory')
      }
      insert.run(row.id, JSON.stringify(formerMeaning(row.id, row.practice)))
    }
  }, () => {
    db.prepare('SELECT memory_id, value FROM spirit_meaning LIMIT 0').all()
    db.prepare('SELECT id, memory_id, value FROM spirit_encounter LIMIT 0').all()
  })
}
