#!/usr/bin/env node
/** Exercise the actual Web profile with two installed tarballs. The two CLIs
 * are immutable inputs. No old Host is ever pointed at a newer data directory.
 * node tests/profile-upgrade.mjs OLD_RUNTIME NEW_RUNTIME OLD_TGZ NEW_TGZ FRESH_SCRATCH
 */
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { fixtureEntry, installWebProfile } from './runtime-smoke.mjs'
import { testLogin } from './host-login.mjs'

const json = path => JSON.parse(readFileSync(path, 'utf8'))
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const binary = runtime => join(runtime, 'node_modules/@deepseek-ai/dsh/lib/bin.js')
const version = runtime => json(join(runtime, 'node_modules/@deepseek-ai/dsh/package.json')).version
const copy = { recursive: true, verbatimSymlinks: true, preserveTimestamps: true }
const run = promisify(execFile)
// Content and link destinations of all files in the stopped installation. Do
// not follow profile links or print local credentials, tokens or message bodies.
function fingerprint(dir) {
  const digest = createHash('sha256')
  const walk = rel => {
    for (const item of readdirSync(join(dir, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const name = join(rel, item.name), path = join(dir, name)
      const value = item.isDirectory() ? 'directory' : item.isSymbolicLink() ? 'link:' + readlinkSync(path) : hash(path)
      digest.update(JSON.stringify([name, value]))
      if (item.isDirectory()) walk(name)
    }
  }
  walk('')
  return digest.digest('hex')
}

/** Fresh account, Web profile, native model adapter and real CLI process shared
 * by the upgrade rehearsal and the HTTP load test. Leave the CLI roots alone. */
export function isolatedProfile(root) {
  assert(root && !existsSync(root), 'The disposable profile directory must not exist')
  const live = join(root, 'live')
  const home = join(live, 'home'), state = join(live, 'state'), profileName = 'spirit-upgrade'
  const profile = join(home, 'profiles', profileName), plugin = join(profile, 'node_modules/dsh-jingshen')
  const account = join(live, 'isolated-account'), app = '/personal-spirit/api'
  process.umask(0o077)
  for (const path of [state, account]) mkdirSync(path, { recursive: true })
  Object.assign(process.env, { DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1', HOME: account, USERPROFILE: account,
    XDG_CACHE_HOME: join(account, 'cache'), XDG_DATA_HOME: join(account, 'data'), XDG_CONFIG_HOME: join(account, 'config') })
  const hostOptions = { cwd: live, timeout: 90_000, maxBuffer: 2_000_000 }
  async function add(runtime, archive) {
    await run(process.execPath, [binary(runtime), 'plugin', '--profile', profileName, 'add', archive], hostOptions)
  }
  async function install(runtime, archive) {
    await installWebProfile({ binary: binary(runtime), home, profileName, scratch: live, archive })
    writeFileSync(join(profile, 'cordis.patch.yml'), [
      '- id: dsh-spirit', '  config:', '    stateDir: ' + JSON.stringify(state), '    openIntervalMinutes: 0',
      '- id: agent-default-model', '  config:', '    provider: spirit-fixture', '    model: fixture-one', '    reasoningEffort: low',
      ...['llm-deepseek', 'llm-deepseek-account', 'llm-pi-ai', 'session-title-llm'].flatMap(id => ['- id: ' + id, '  disabled: true']),
      '- insert:', '    - id: spirit-runtime-fixture', '      name: ' + JSON.stringify(fixtureEntry(live, join(plugin, 'tests/runtime-smoke.mjs'))), '',
    ].join('\n'))
  }

  let main
  async function boot(phase, runtime, check, expectedVersion = '0.5.5') {
    const upgraded = ['0.4.0-rc.1', '0.4.0-rc.2'].includes(version(runtime))
    const manifest = json(join(plugin, 'package.json'))
    assert.equal(manifest.version, expectedVersion)
    assert.equal(manifest.engines.dsh, version(runtime))
    if (upgraded) for (const part of ['lib/history-worker.js', 'kernel/names.wasm']) assert(existsSync(join(plugin, part)))
    const address = join(root, phase + '.json'), token = randomBytes(32).toString('hex')
    const launch = performance.now()
    const child = spawn(process.execPath, [binary(runtime), '--profile', profileName, '--host', '127.0.0.1', '--port', '0', '--no-open'],
      { cwd: live, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: account, USERPROFILE: account,
        DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1', SPIRIT_TEST_RUNTIME: runtime, SPIRIT_TEST_MEMORY: '1',
        SPIRIT_TEST_TOKEN: token, SPIRIT_TEST_ADDRESS_FILE: address } })
    const exited = once(child, 'exit')
    let output = ''
    for (const pipe of [child.stdout, child.stderr]) pipe.on('data', chunk => { output += chunk })
    const poll = async (read, label) => {
      const end = Date.now() + 60_000
      while (Date.now() < end) {
        assert(child.exitCode === null && child.signalCode === null, 'Host stopped during ' + label)
        const result = await read()
        if (result) return result
        await delay(100)
      }
      throw new Error('Timed out at ' + label)
    }
    try {
      const url = await poll(() => existsSync(address) && /^dsh web: (https?:\/\/\S+)$/m.exec(output)?.[1], phase)
      const { origin } = json(address)
      const cookie = await testLogin(url, origin)
      const request = async (path, body, isFixture = false) => {
        const response = await fetch(origin + (isFixture ? '/__spirit-fixture' : app) + path, {
          method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(40_000), redirect: 'manual',
          headers: { cookie, 'x-personal-spirit': '1', ...(isFixture ? { authorization: 'Bearer ' + token } : {}),
            ...(body ? { 'content-type': 'application/json' } : {}) },
          ...(body ? { body: JSON.stringify(body) } : {}) })
        if (response.status === 404 && path === '/state') return
        assert(response.ok, phase + ' ' + path + ' returned ' + response.status)
        return response.json()
      }
      const fixture = (path, body) => request(path, body, true)
      const started = performance.now()
      const initial = await poll(async () => { const panel = await request('/state'); return panel?.mainId && panel }, 'authenticated panel')
      const initialMs = performance.now() - started, launchToPanelMs = performance.now() - launch
      const noLogin = await fetch(origin + app + '/state', { headers: { 'x-personal-spirit': '1' }, redirect: 'manual', signal: AbortSignal.timeout(10_000) })
      assert([401, 403].includes(noLogin.status), 'A fresh, unauthenticated client must not read the panel')
      await noLogin.body?.cancel()
      assert.deepEqual((await fixture('/ready')).providers.map(p => p.id), ['spirit-fixture'])
      if (['0.5.4', '0.5.5'].includes(manifest.version)) {
        assert.equal(initial.runtime.version, manifest.version)
        if (version(runtime) === '0.4.0-rc.2') assert.equal(initial.runtime.targetDsh, version(runtime))
        assert.equal(initial.runtime.runtimeHash, hash(join(plugin, 'lib/index.js')))
        assert.equal(initial.experimentalWorkContext?.enabled ?? false, phase !== 'off')
      }
      main ??= initial.mainId
      assert.equal(initial.mainId, main)
      assert.equal(initial.permissions.mode, 'ask')
      const invoke = async (name, args, sessionId = main) => {
        const id = randomUUID()
        const { events } = await fixture('/turn', { sessionId, script: { id, calls: [{ name, args }] } })
        const event = events.findLast(e => e.type === 'tool/result' && e.data.message.toolCallId === 'spirit-fixture:' + id + ':0')
        const message = event?.data.message
        assert(message && !message.isError, phase + ' native tool failed ' + name)
        return JSON.parse(message.content.map(part => part.text).join(''))
      }
      const chat = () => request('/chat?after=0&limit=100')
      const ask = async (expected, name = '校对', replyTo) => {
        const previous = (await chat()).messages.at(-1)?.cursor ?? 0
        await request('/chat', { requestId: randomUUID(), text: '复现〔' + name + '〕', replyTo })
        const reply = await poll(async () => (await chat()).messages.find(m => m.cursor > previous && m.author === 'spirit'), 'fish chat')
        assert.equal(reply.text, expected)
        await poll(async () => (await fixture('/inspect?sessionId=' + encodeURIComponent(main))).status === 'idle', 'conversation settlement')
        return reply
      }
      await check({ initial, main, invoke, fixture, request, ask, origin, cookie, app })
      assert(!/后台读取中断|后台线程不可用/.test(output), 'History worker failed during the test')
      const evidence = { phase, host: version(runtime), plugin: manifest.version, login: true, unauthenticated: noLogin.status,
        sameMain: true, launchToPanelMs: Number(launchToPanelMs.toFixed(1)), initialMs: Number(initialMs.toFixed(1)),
        serverSha256: hash(join(plugin, 'lib/index.js')), clientSha256: hash(join(plugin, 'lib/client.js')) }
      console.log('PASS', phase, version(runtime), manifest.version)
      return evidence
    } catch (error) {
      writeFileSync(join(root, phase + '.log'), output.replace(/https?:\/\/\S+/g, '[URL]').replaceAll(token, '[token]'))
      throw error
    } finally {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM')
      const timeout = setTimeout(() => child.kill('SIGKILL'), 15_000)
      try {
        const [, signal] = await exited
        assert.notEqual(signal, 'SIGKILL', 'Host must stop before copying its profile')
      } finally { clearTimeout(timeout) }
    }
  }

  return { live, state, install, add, boot }
}

async function upgrade() {
  const [base, target, oldTgz, newTgz, root] = process.argv.slice(2).map(p => resolve(p))
  assert(root && !existsSync(root), 'Supply old and new CLI roots, each tarball and a fresh, disposable test directory')
  const rc1Base = version(base) === '0.4.0-rc.1'
  const sourceVersion = rc1Base ? '0.5.2' : '0.5.1'
  const targetVersion = rc1Base ? '0.5.5' : '0.5.2'
  if (!rc1Base) assert.equal(version(base), '0.3.0-rc.5')
  assert.equal(version(target), rc1Base ? '0.4.0-rc.2' : '0.4.0-rc.1')
  assert.equal(hash(oldTgz), rc1Base ? '4f356cb5f980ec887a7ff178a81e1e17a980e6086bd0c132d0d30b206793708d' : 'ac4e3e51fce7dc40e4f9cd0368681d9c5c78302e1c0a824a1fc96e735e72bd9d')
  const { live, install, add, boot: start } = isolatedProfile(root)
  const before = join(root, 'before'), after = join(root, 'after')
  const candidate = join(root, 'dsh-jingshen-' + targetVersion + '.tgz')
  cpSync(newTgz, candidate)
  const report = { node: process.version, system: process.platform, fixture: 'local scripted provider, no live inference',
    archives: { [sourceVersion]: hash(oldTgz), [targetVersion]: hash(candidate) }, boots: [] }
  let premise, childMemory, corrected, workspace, project, schedule, originalRecords, priorChat
  const scheduleTitle = '核对本地测试记录', migratedTitle = '核对升级测试记录'
  const inspectDb = (dir, upgraded) => {
    const storage = name => json(join(dir, 'home/storages', name + '.json'))
    const workspaces = storage('workspace'), schedules = storage('schedule')
    assert.equal(workspaces.unit.version, rc1Base || upgraded ? 3 : 2)
    assert.equal(schedules.unit.version, rc1Base || upgraded ? 3 : 2)
    const entry = schedules.tables.tasks[schedule.id]
    assert.equal(entry.status, 'paused')
    assert.equal(entry.record.title, upgraded ? migratedTitle : scheduleTitle)
    if (rc1Base || upgraded) assert.deepEqual(entry.target.create.destination, { kind: 'workspace', workspaceId: workspace.id })
    else assert.equal(entry.target.create.cwd, workspace.path)
    const db = new DatabaseSync(join(dir, 'state/personal.sqlite'), { readOnly: true })
    try {
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
      assert.equal(!!db.prepare("SELECT 1 FROM sqlite_schema WHERE name='spirit_projection_v1'").get(), rc1Base || upgraded)
      assert.equal(!!db.prepare("SELECT 1 FROM pragma_table_info('spirit_chat_message') WHERE name='reply_id'").get(), rc1Base && upgraded)
      assert.equal(!!db.prepare('SELECT 1 FROM spirit_memory WHERE id=?').get(corrected?.id ?? ''), upgraded)
    } finally { db.close() }
    return { workspace: workspaces.unit.version, schedule: schedules.unit.version,
      target: entry.target.create.destination?.kind === 'workspace' ? 'workspaceId' : 'cwd' }
  }

  async function boot(phase, runtime) {
    const upgraded = phase === 'upgrade' || phase === 'restart'
    const checks = await start(phase, runtime, async ({ main, invoke, fixture, request, ask }) => {
      const chat = () => request('/chat?after=0&limit=100')
      if (phase === 'original') {
        premise = (await invoke('jingshen_memory', { name: '资料', statement: '原件可以外借' })).memory
        childMemory = (await invoke('jingshen_memory', { name: '校对', statement: '能借到原件', basis: [premise.id] })).memory
        workspace = await fixture('/project-workspace', {})
        project = await fixture('/native-create', { workspaceId: workspace.id, agentPreset: 'dsh-jingshen' })
        assert(project.sessionId)
        const future = new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z'
        const created = await invoke('schedule_create', { title: scheduleTitle, prompt: '仅用于离线迁移验证',
          target: 'new_once', rrule: 'DTSTART:' + future + '\nRRULE:FREQ=DAILY;COUNT=1' }, project.sessionId)
        assert(created.id)
        schedule = await invoke('schedule_edit', { id: created.id, action: 'update', active: false }, project.sessionId)
        priorChat = await ask(childMemory.statement)
        originalRecords = (await request('/state')).memories
      }
      const projects = await fixture('/workspaces')
      const current = projects.find(row => row.id === workspace.id)
      assert(current?.sessionIds.includes(project.sessionId))
      assert.equal(current.path, workspace.path)
      assert(!projects.some(row => row.sessionIds.includes(main)))
      const prior = (await chat()).messages.filter(m => m.cursor === priorChat.cursor)
      assert.equal(prior.length, 1)
      assert.equal(prior[0].text, priorChat.text)
      const lookup = () => invoke('schedule_view', { id: schedule.id }, project.sessionId)
      const task = await lookup()
      assert.equal(task.status, 'paused')
      assert.equal(task.title, phase === 'restart' ? migratedTitle : scheduleTitle)
      assert.equal(task.target.kind, 'new_once')
      assert.equal(task.target.sessionId, schedule.target.sessionId)
      const stateBefore = await request('/state')
      if (phase !== 'restart') {
        assert.deepEqual(stateBefore.memories, originalRecords)
        if (phase !== 'original') await ask(childMemory.statement, '校对', rc1Base && upgraded ? priorChat.id : undefined)
      }
      if (phase === 'upgrade') {
        corrected = await request('/memory', { id: premise.id, action: 'correct', correction: { statement: '原件只能在馆内查看' } })
        await invoke('schedule_edit', { id: task.id, action: 'update', title: migratedTitle }, project.sessionId)
        assert.equal((await lookup()).title, migratedTitle)
      }
      if (rc1Base && upgraded) {
        if (phase === 'upgrade') await request('/chat/reaction', { messageId: priorChat.id, emoji: '😄' })
        const entries = (await chat()).messages
        assert.equal(entries.find(item => item.id === priorChat.id).reactions[0].emoji, '😄')
        const linked = entries.filter(item => item.replyTo?.id === priorChat.id)
        assert.equal(linked.length, 1)
        assert.equal(linked[0].replyTo.text, priorChat.text)
        assert.equal(linked[0].author, 'owner')
      }
      if (upgraded) {
        await ask('依据已改变，不能沿用')
        const changed = await invoke('jingshen_read', { action: 'meaning', memoryId: corrected.id })
        assert.equal(changed.affected.total, 1)
        assert.equal(changed.affected.items[0].id, childMemory.id)
        assert.equal(changed.affected.items[0].usable, false)
        const current = (await request('/export')).state
        assert.deepEqual(current.memories.find(item => item.id === childMemory.id)?.meaning.blockedBy, [premise.id])
        assert.equal(current.memories.find(item => item.id === corrected.id)?.provenance.kind, 'owner')
      }
    }, upgraded ? targetVersion : sourceVersion)
    report.boots.push({ ...checks, ...(rc1Base && upgraded ? { oldMessageReplyAndReaction: true } : {}), storage: inspectDb(live, upgraded), oldChat: true,
      sameWorkspace: true, pausedSchedule: true, oldGroundUsable: !upgraded })
  }
  await install(base, oldTgz)
  await boot('original', base)
  const baseline = fingerprint(live)
  renameSync(live, before)
  cpSync(before, live, copy)
  assert.equal(fingerprint(live), baseline)
  try {
    await add(target, candidate)
    await boot('upgrade', target)
    await boot('restart', target)
  } finally {
    // Preserve every post-upgrade write, including files the old CLI cannot read.
    renameSync(live, after)
    renameSync(before, live)
    assert.equal(fingerprint(live), baseline)
  }
  await boot('rollback', base)
  inspectDb(after, true)
  report.rollback = { restoredAllFilesAndLinks: true, candidateStateHeldSeparately: true, oldScheduleRestored: true, integrity: 'ok' }
  writeFileSync(join(root, 'report.json'), JSON.stringify(report, null, 2) + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await upgrade()
