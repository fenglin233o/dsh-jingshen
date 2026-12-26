#!/usr/bin/env node
/**
 * Offline, operator-invoked evolution of a complete installation. No network, dependency installation,
 * implicit check commands, or running-service updates. Copy this file with the backup for independent recovery.
 */
import { createHash, randomUUID } from 'node:crypto'
import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync,
  readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync, openSync, closeSync, fsyncSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'

const check = (ok, reason) => { if (!ok) throw new Error(reason) }
const sha = data => createHash('sha256').update(data).digest('hex')
const stamp = () => new Date().toISOString()
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const names = ['harness', 'spirit', 'state', 'home']
const text = value => typeof value === 'string' && value.trim().length > 0
const canonical = path => {
  check(isAbsolute(path) && path !== dirname(path) && realpathSync(path) === path && lstatSync(path).isDirectory(), 'Use a real absolute directory: ' + path)
  return path
}
function distinct(paths) {
  for (const [i, path] of paths.entries()) for (const other of paths.slice(i + 1)) {
    check(path !== other && !path.startsWith(other + sep) && !other.startsWith(path + sep), 'Overlapping roots: ' + path + ' and ' + other)
  }
}
function safe(root, name, create = false) {
  check(text(name) && !isAbsolute(name) && !name.includes('\\') && !name.includes('\0'), 'Invalid relative path')
  const parts = name.split('/')
  let path = canonical(root)
  for (const [i, part] of parts.entries()) {
    check(part && part !== '.' && part !== '..', 'Invalid path element')
    path = join(path, part)
    const info = lstatSync(path, { throwIfNoEntry: false })
    if (i !== parts.length - 1) {
      if (!info && create) mkdirSync(path, { mode: 0o700 })
      canonical(path)
    } else if (info) check(info.isFile(), 'Expected a regular file: ' + path)
  }
  return path
}
function save(file, data) {
  const tmp = join(dirname(file), '.journal-' + randomUUID())
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx', mode: 0o600, flush: true })
  renameSync(tmp, file)
  const fd = openSync(dirname(file), 'r')
  try { fsyncSync(fd) } finally { closeSync(fd) }
}
// Hash file modes and link targets too. Never resolve a symlink to read or overlay the target.
export function inventory(root) {
  const files = Object.create(null), nodes = []
  function walk(path) {
    const info = lstatSync(path), key = relative(root, path).split(sep).join('/'), mode = info.mode & 0o777
    if (info.isDirectory()) {
      nodes.push([key, mode, 'directory'])
      for (const name of readdirSync(path).sort()) walk(join(path, name))
      return
    }
    check(info.isFile() || info.isSymbolicLink(), 'Unsupported special file: ' + path)
    const tag = info.isFile() ? 'file:' + sha(readFileSync(path)) : 'symlink:' + sha(readlinkSync(path))
    files[key] = tag + ':' + mode
    nodes.push([key, files[key]])
  }
  walk(canonical(root))
  return { digest: sha(JSON.stringify(nodes)), files }
}
const digest = path => inventory(path).digest
function copy(source, dest, expected = digest(source)) {
  check(!lstatSync(dest, { throwIfNoEntry: false }), 'Destination already exists: ' + dest)
  cpSync(canonical(source), dest, { recursive: true, verbatimSymlinks: true, errorOnExist: true, force: false, preserveTimestamps: true })
  // cp creates directories subject to the invoking user's umask.
  function modes(path, output) {
    const stat = lstatSync(path)
    if (!stat.isDirectory()) return
    for (const f of readdirSync(path, { withFileTypes: true })) if (f.isDirectory()) modes(join(path, f.name), join(output, f.name))
    chmodSync(output, stat.mode & 0o777)
  }
  modes(source, dest)
  check(digest(dest) === expected, 'Snapshot does not match: ' + dest)
}
function release(dir, versionFile, reference, pin) {
  const { name, version } = read(safe(dir, versionFile ?? 'package.json'))
  check(text(version) && text(name) && text(reference), 'Each release needs version, package and origin')
  const tree = inventory(dir)
  if (pin) check(pin === tree.digest, 'Release baseline does not match its recorded digest')
  return { name, version, reference, digest: tree.digest, tree: tree.files }
}
const empty = dir => mkdirSync(dir, { mode: 0o700 })
const fingerprint = (tree, path) => tree[path] ?? null
const shown = ({ tree, ...summary }) => summary
const hasReason = decision => ['reason','constraint','effect','fit'].every(k => text(decision?.[k]))
function candidacy(entry, target, candidate, changes) {
  const base = release(entry.baseline, entry.versionFile, entry.baselineRef, entry.baselineDigest)
  const next = release(entry.upstream, entry.versionFile, entry.upstreamRef, entry.upstreamDigest)
  const local = inventory(entry.live)
  const current = read(safe(entry.live, entry.versionFile ?? 'package.json'))
  check(current.name === base.name && text(current.version), 'Wrong instance identity for ' + target)
  check(base.name === next.name && next.name === (target === 'spirit' ? 'dsh-jingshen' : '@deepseek-ai/dsh'), 'Wrong target identity')
  copy(entry.upstream, candidate, next.digest)
  const observations = [], decisions = entry.decisions ?? []
  const localPaths = new Set([...Object.keys(base.tree), ...Object.keys(local.files)])
  const destinations = new Set()
  const suggestions = new Map()
  for (const change of changes) {
    if (change.state !== 'applied' || !change.application?.completedAt) continue
    const matching = change.targets?.find(t => t.id === target && t.root === entry.live)
    if (!matching) continue
    for (const file of change.application.files.filter(f => f.target === target)) {
      if (file.after?.sha256 !== local.files[file.path]?.split(':')[1]) continue
      suggestions.set(file.path, { changeId: change.id, reason: change.input.reason, priorLimitations: change.input.priorLimitations,
        retained: change.input.retainedContent, checks: change.verifications.length })
    }
  }
  for (const path of localPaths) {
    const old = fingerprint(base.tree, path), now = fingerprint(local.files, path), upstream = fingerprint(next.tree, path)
    if (old === now) continue
    const facts = { path, old, now, upstream, history: suggestions.get(path) }
    const matches = decisions.filter(d => d.path === path)
    check(matches.length <= 1, 'Duplicate decision ' + path)
    const d = matches[0]
    if (now === upstream) {
      observations.push({ ...facts, disposition: 'superseded', basis: 'identical-result' })
      continue
    }
    const deleted = old !== null && upstream === null
    const disposition = !d || !hasReason(d) ? deleted ? 'needs-port' : 'manual' : d.disposition
    check(['manual','needs-port','preserve','superseded','reimplement'].includes(disposition), 'Invalid decision for ' + path)
    if (disposition === 'preserve') {
      check(old === upstream, 'Cannot reapply over a changed or removed upstream path: ' + path)
      check(!destinations.has(path), 'Duplicate target: ' + path)
      destinations.add(path)
      const dst = safe(candidate, path, true)
      if (now === null) unlinkSync(dst)
      else {
        const src = safe(entry.live, path)
        copyFileSync(src, dst)
        chmodSync(dst, lstatSync(src).mode & 0o777)
      }
    } else if (disposition === 'reimplement') {
      check(entry.ports && !destinations.has(d.output), 'Supply exactly one reviewed implementation for ' + path)
      destinations.add(d.output)
      const src = safe(entry.ports, d.output), dst = safe(candidate, d.output, true)
      copyFileSync(src, dst)
      chmodSync(dst, lstatSync(src).mode & 0o777)
    } else if (disposition === 'superseded') {
      check(text(d.replacement) && next.tree[d.replacement]?.startsWith('file:'), 'Name the upstream implementation replacing ' + path)
    }
    observations.push({ ...facts, disposition, decision: d })
  }
  check(decisions.every(d => observations.some(o => o.path === d.path)), 'Decision does not refer to an actual instance change')
  const result = read(safe(candidate, entry.versionFile ?? 'package.json'))
  check(result.name === next.name && result.version === next.version, 'A port changed the release identity')
  return { target, baseline: shown(base), upstream: shown(next), instance: { version: current.version, digest: local.digest }, observations }
}
function offline(paths) {
  for (const path of [paths.state + '.lock', join(paths.state, 'activation/supervisor.lock'), join(paths.state, 'self-changes/operation.lock')]) {
    check(!existsSync(path), 'Stop the host, supervisor and pending changes first: ' + path)
  }
}
function sql(dir, migrate) {
  const path = safe(dir, 'personal.sqlite')
  check(existsSync(path), 'Missing personal.sqlite')
  for (const suffix of ['-wal','-shm','-journal']) safe(dir, 'personal.sqlite' + suffix)
  const db = new DatabaseSync(path)
  try {
    check(db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok', 'Invalid state')
    check(db.prepare("SELECT name FROM sqlite_master WHERE name='spirit_memory'").get(), 'Not a Spirit profile')
    db.exec('BEGIN IMMEDIATE')
    const result = migrate(db)
    check(db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok', 'Invalid migrated state')
    db.exec('COMMIT')
    return result
  } finally {
    // Closing a failed trial rolls back both extensions, including all their DDL.
    db.close()
  }
}
async function stage(plan, dir) {
  check(text(plan.authority), 'Record the scope of the offline rehearsal')
  const paths = { harness: plan.harness.live, spirit: plan.spirit.live, state: plan.state, home: plan.home }
  canonical(dirname(dir))
  distinct([...Object.values(paths), ...[plan.harness,plan.spirit].flatMap(e => [e.baseline,e.upstream,...(e.ports ? [e.ports] : [])])].map(canonical).concat(dir))
  offline(paths)
  const before = join(dir, 'backup'), next = join(dir, 'candidate')
  empty(dir); empty(before); empty(next)
  copyFileSync(fileURLToPath(import.meta.url), join(dir, 'recover.mjs'))
  const manifest = { schema: 1, id: randomUUID(), authority: plan.authority, at: stamp(), paths, original: {}, proposed: {}, releases: [] }
  for (const id of names) {
    manifest.original[id] = digest(paths[id])
    copy(paths[id], join(before, id), manifest.original[id])
  }
  const history = join(before, 'state/self-changes')
  const changes = existsSync(history) ? readdirSync(canonical(history)).filter(id => /^[0-9a-f-]{36}$/.test(id))
    .map(id => read(safe(history, id + '/record.json'))) : []
  for (const change of changes) {
    check(!['applying','apply-failed','rolling-back','rollback-conflict','rollback-failed','verifying'].includes(change.state),
      'Resolve unfinished self-change first: ' + change.id)
  }
  for (const id of ['harness','spirit']) manifest.releases.push(candidacy(plan[id], id, join(next, id), changes))
  for (const id of ['home','state']) copy(join(before, id), join(next, id))
  const { migratePractice, migrateMemory } = await import('./state-schema.mjs')
  manifest.migration = sql(join(next, 'state'), db => ({ ...migratePractice(db), memory: migrateMemory(db) }))
  manifest.conflicts = manifest.releases.flatMap(r => r.observations.filter(o => ['needs-port','manual'].includes(o.disposition))
    .map(o => ({ target: r.target, path: o.path, disposition: o.disposition })))
  for (const id of names) {
    check(digest(paths[id]) === manifest.original[id], 'Live instance changed during rehearsal')
    manifest.proposed[id] = digest(join(next, id))
  }
  save(join(dir, 'manifest.json'), manifest)
  save(join(dir, 'status.json'), { phase: manifest.conflicts.length ? 'blocked' : 'staged', manifest: sha(JSON.stringify(manifest)), at: stamp() })
  return { phase: manifest.conflicts.length ? 'blocked' : 'staged', conflicts: manifest.conflicts, migration: manifest.migration }
}

const exists = path => !!lstatSync(path, { throwIfNoEntry: false })
const receipt = (m, verified) => sha(JSON.stringify([m, verified]))
function snapshot(dir, group, digests, dest) {
  if (dest) empty(dest)
  for (const key of names) {
    const path = join(dir, group, key)
    if (dest) copy(path, join(dest, key), digests[key])
    else check(digest(path) === digests[key], group + ' changed: ' + key)
  }
}
const inherited = ['PATH', 'LANG', 'LC_ALL', 'SYSTEMROOT', 'WINDIR']
function verify(dir, m, state, args, set) {
  check(!m.conflicts.length && ['staged','check-failed','verified'].includes(state.phase), 'Resolve conflicts in a new rehearsal before checking')
  check(args[0] === '--' && text(args[1]), 'Supply -- PROGRAM [ARG ...] for an explicit, trusted offline test')
  const trial = join(dir, 'trial-' + randomUUID())
  snapshot(dir, 'candidate', m.proposed, trial)
  const tmp = join(trial, 'tmp')
  empty(tmp)
  // This is a separate copy, not a security sandbox. Absolute paths in the profile still need review.
  const env = Object.fromEntries(inherited.filter(k => process.env[k]).map(k => [k, process.env[k]]))
  const run = spawnSync(args[1], args.slice(2), { cwd: trial, timeout: 15 * 60_000, maxBuffer: 4 * 1024 ** 2,
    env: { ...env, DSH_HOME: join(trial, 'home'), JINGSHEN_STATE_DIR: join(trial, 'state'), SPIRIT_STATE_DIR: join(trial, 'state'), DSH_TELEMETRY_DISABLED: '1',
      HOME: tmp, TMPDIR: tmp, npm_config_offline: 'true' }, stdio: ['ignore', 'pipe', 'pipe'] })
  const verification = { at: stamp(), trial, commandDigest: sha(JSON.stringify(args.slice(1))),
    stdoutDigest: sha(run.stdout ?? ''), stderrDigest: sha(run.stderr ?? ''), exit: run.status, error: run.error?.code }
  const passed = !run.error && run.status === 0
  snapshot(dir, 'candidate', m.proposed)
  const result = set({ phase: passed ? 'verified' : 'check-failed', verification,
    ...(passed ? { approval: receipt(m, verification) } : {}) })
  check(passed, 'Candidate check failed. Inspect the trial and provide a new test: ' + trial)
  return result
}
function locations(m) {
  check(/^[a-f0-9-]{36}$/.test(m.id), 'Invalid attempt identifier')
  return names.map(key => {
    const live = m.paths[key]
    check(isAbsolute(live) && live === resolve(live) && live !== dirname(live), 'Invalid installation path')
    canonical(dirname(live))
    return { key, live, before: live + '.before-' + m.id, post: live + '.post-' + m.id, next: live + '.new-' + m.id }
  })
}
function recover(dir, m, entries, set) {
  // A crash between the two renames may leave only the retained tree. Validate *all* original
  // roots before moving anything back. Never erase changes made while running the new instance.
  for (const { key, live, before, post } of entries) {
    check(digest(exists(before) ? before : live) === m.original[key], 'Retained installation changed: ' + key)
    check(!exists(before) || !exists(live) || !exists(post), 'Post-upgrade copy already exists for ' + key)
  }
  set({ phase: 'rolling-back' })
  for (const { live, before, post } of entries.toReversed()) {
    if (!exists(before)) continue
    if (exists(live)) renameSync(live, post)
    renameSync(before, live)
  }
  return set({ phase: 'rolled-back', retained: entries.map(e => e.post).filter(exists), runtime: 'restart-required' })
}
function activate(dir, m, entries, set) {
  snapshot(dir, 'backup', m.original)
  for (const e of entries) {
    check(![e.before, e.next, e.post].some(exists), 'Occupied upgrade path')
    copy(join(dir, 'candidate', e.key), e.next, m.proposed[e.key])
  }
  for (const e of entries) check(digest(e.live) === m.original[e.key], 'Instance changed since rehearsal: ' + e.key)
  offline(m.paths)
  set({ phase: 'applying' })
  try {
    for (const e of entries) {
      renameSync(e.live, e.before)
      renameSync(e.next, e.live)
    }
    for (const e of entries) check(digest(e.live) === m.proposed[e.key], 'Installed content mismatch: ' + e.key)
    return set({ phase: 'applied', runtime: 'restart-required' })
  } catch (error) {
    recover(dir, m, entries, set)
    throw error
  }
}
export async function evolve([action, arg, ...rest]) {
  check(text(arg), 'stage PLAN NEW_DIRECTORY | verify DIRECTORY -- PROGRAM [ARG ...] | apply/rollback DIRECTORY --offline APPROVAL | restore DIRECTORY DESTINATION | status DIRECTORY')
  if (action === 'stage') {
    check(rest.length === 1, 'Supply an unused run directory')
    return stage(read(arg), resolve(rest[0]))
  }
  const dir = canonical(resolve(arg)), journal = safe(dir, 'status.json')
  if (action === 'status') return read(journal)
  const lock = join(dir, '.operation')
  const fd = openSync(lock, 'wx', 0o600)
  try {
    writeFileSync(fd, String(process.pid))
    const manifest = read(safe(dir, 'manifest.json')), state = read(journal)
    check(manifest.schema === 1 && sha(JSON.stringify(manifest)) === state.manifest, 'Manifest differs from rehearsal')
    const set = patch => {
      const result = { ...state, ...patch, at: stamp() }
      save(journal, result)
      return result
    }
    if (action === 'restore') {
      check(rest.length === 1, 'Supply an unused destination')
      const dest = resolve(rest[0])
      canonical(dirname(dest))
      distinct([dir, dest, ...Object.values(manifest.paths)])
      snapshot(dir, 'backup', manifest.original, dest)
      return { phase: 'restored-copy', dest }
    }
    const entries = locations(manifest)
    distinct([dir, ...entries.flatMap(e => [e.live,e.next,e.before,e.post])])
    if (action === 'verify') return verify(dir, manifest, state, rest, set)
    check(['apply','rollback'].includes(action), 'Unknown operation')
    check(rest.length === 2 && rest[0] === '--offline' && state.verification?.exit === 0 && !manifest.conflicts.length &&
      rest[1] === state.approval && rest[1] === receipt(manifest, state.verification), 'Require --offline and the exact approved rehearsal digest')
    offline(manifest.paths)
    if (action === 'apply') {
      check(state.phase === 'verified', 'Use a verified, unapplied rehearsal')
      return activate(dir, manifest, entries, set)
    }
    check(['applied','applying','rolling-back'].includes(state.phase), 'Nothing to roll back')
    return recover(dir, manifest, entries, set)
  } finally { closeSync(fd); unlinkSync(lock) }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await evolve(process.argv.slice(2))
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    if (result.phase === 'blocked') process.exitCode = 2
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
