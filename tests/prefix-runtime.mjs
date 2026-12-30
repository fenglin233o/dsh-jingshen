// Companion for tests/runtime-smoke.mjs --suite prefix. Only the adapter and
// the harmless tool installed by this test are substitutes. DSH owns the
// session, model switch, tool registry, admission, pressure and compaction.
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const tool = 'prefix_test_catalogue'
const label = '藏书修复'
const oldRule = '手稿先用软刷除尘'
const rule = '手稿先拍照并标注原页码'
const orientation = '以实物页码为准，修复台账只作比对'
const project = '核对缺页，待本人决定是否补配'
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const textOf = message => message?.content.filter(b => b.type === 'text').map(b => b.text).join('\n') ?? ''

// A local UTF-8 proxy, not a tokenizer and not a cache. Price entire equal
// records only. Never count a common substring inside a changed record. Include
// tools, system, all messages, and projected deferred tool definitions in the
// record where the addition appears (the rc.2 pi-ai projection). No source
// metadata, clocks from the log, or opaque transport fields enter this metric.
function records({ tools = [], system, messages }) {
  const result = []
  const add = (kind, value) => {
    const bytes = Buffer.from(JSON.stringify(value) + '\n')
    result.push({ kind, bytes: bytes.length, digest: hash(bytes) })
  }
  const declaration = ({ name, description, parameters }) => ({ name, description, parameters })
  const immediate = tools.filter(t => !t.deferLoading).map(declaration)
  if (immediate.length) add('tools', immediate)
  if (system) add('system', { role: 'system', content: system })
  for (const { role, content, toolCallId, source } of messages) {
    const blocks = content.map(b => b.type !== 'tool-addition' ? b : {
      ...b, tool: declaration(tools.find(t => t.name === b.toolName)),
    })
    add(source?.kind ?? role, { role, content: blocks, toolCallId })
  }
  return result
}

function compare(previous, current) {
  let bytes = 0, count = 0
  while (count < current.length && previous?.[count]?.digest === current[count].digest) bytes += current[count++].bytes
  return { bytes, count }
}

export function prefixMeter(ctx, observe) {
  const histories = new Map(), log = []
  const registrations = new Map()
  function meter(options, failed) {
    const { provider, model, reasoningEffort, sessionId, messages, purpose = 'conversation' } = options
    const route = JSON.stringify([sessionId, provider, model, reasoningEffort])
    const history = histories.get(route) ?? new Map()
    const current = records(options)
    let matched = { bytes: 0, count: 0 }
    for (const previous of history.values()) {
      const candidate = compare(previous, current)
      if (candidate.bytes > matched.bytes) matched = candidate
    }
    const previous = history.get('conversation')
    const head = current.find(t => t.kind === 'system-prompt' || t.kind === 'system')
    const latestContext = messages.findLast(m => m.source?.kind === 'runtime-context' && textOf(m).includes('精神当前活动'))
    const raw = textOf(latestContext).split('\n').find(line => line.startsWith('{"mainId":'))
    const working = raw && JSON.parse(raw)
    const known = working?.byName?.[label]?.[0]
    const lastResult = messages.findLast(m => m.role === 'tool')
    const notice = messages.findLast(m => m.source?.kind === 'spirit-dialog')
    const quote = notice && JSON.parse(textOf(notice).split('\n').at(-1)).ownerInputs?.at(-1)?.replyTo
    const added = current.slice(matched.count)
    const hostReloadBytes = added.filter(e => ['agent-instructions', 'skill-catalog'].includes(e.kind))
      .reduce((n, e) => n + e.bytes, 0)
    const row = { sessionId, model, purpose, failed,
      inputBytes: current.reduce((n, e) => n + e.bytes, 0), prefixBytes: matched.bytes,
      extendsConversation: !!previous && compare(previous, current).count === previous.length,
      hostReloadBytes, changedRecords: added.map(e => e.kind),
      firstChange: current[matched.count]?.kind, system: head?.digest, tools: current[0]?.digest,
      toolListed: options.tools?.some(t => t.name === tool),
      addedInHistory: messages.some(m => m.role === 'developer' && m.content.some(b => b.type === 'tool-addition' && b.toolName === tool)),
      contextBytes: Buffer.byteLength(textOf(latestContext)), runtimeSnapshots: current.filter(c => c.kind === 'runtime-context').length,
      timeSnapshots: current.filter(c => c.kind === 'time-context').length,
      orientation: working?.orientation?.outlook, active: working?.activeIntents?.some(i => i.statement === project),
      rule: working?.recollection?.[known]?.statement, receipts: working?.beforeCompaction,
      anchors: working?.recentChat?.map(m => ({ id: m.id, replyTo: m.replyTo?.id })),
      quote: quote && { id: quote.id, session: quote.source?.sessionId, textHash: hash(quote.text) },
      lastInput: messages.findLast(m => m.source?.kind === 'user')?.id,
      lastToolVisible: textOf(lastResult).includes('catalogue-online'), recoveredTool: textOf(lastResult).includes('catalogue-online') && textOf(lastResult).includes('tool/result') }
    if (observe) Object.assign(row, observe(options, working))
    log.push(row)
    if (!failed) {
      history.set(purpose, current)
      histories.set(route, history)
    }
    return { inputBytes: row.inputBytes, prefixBytes: row.prefixBytes }
  }
  meter.control = async ({ sessionId, action, from = 0, messageId }) => {
    const agent = ctx.agents.get(sessionId)
    assert(agent, 'missing resident test session')
    if (action === 'install') {
      assert(!registrations.has(agent))
      registrations.set(agent, agent.ctx.tools.register({
        name: tool, description: 'Return the fixed test catalogue status.', parameters: { type: 'object', additionalProperties: false },
        output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
        async execute(_args, exec) { exec.signal.throwIfAborted(); return 'catalogue-online' },
      }))
    } else if (action === 'remove') {
      assert(registrations.has(agent))
      registrations.get(agent)()
      registrations.delete(agent)
    } else if (action === 'compact') {
      const command = await ctx.commands.execute(agent, '/compact', [], AbortSignal.timeout(30_000))
      assert.equal(command?.result.kind, 'success', command?.result.text)
      assert(Number.isInteger(command.result.sourceEventSeq), 'idle compaction needs a useful eligible span')
    } else if (action === 'expire') {
      // A local empty-history control. No TTL or provider hit is inferred.
      histories.clear()
    } else assert.equal(action, 'read')
    await agent.whenIdle()
    const events = agent.session.snapshotEvents()
    if (messageId) {
      const start = events.findLastIndex(e => e.type === 'user/message' && e.data.id === messageId)
      assert(start >= 0, 'the submitted message must actually enter the native turn')
      const end = events.slice(start).find(e => e.type === 'turn/end')
      assert.equal(end?.data.reason.kind, 'completed', JSON.stringify(end?.data.reason))
    }
    return { rows: log.slice(from), next: log.length, pressure: ctx.tokenMeter.measure(agent.session).totalTokens,
      summaries: events.filter(e => e.type === 'compaction/summary').length }
  }
  return meter
}

export function totals(rows) {
  let inputBytes = 0, prefixBytes = 0
  for (const row of rows) {
    inputBytes += row.inputBytes
    prefixBytes += row.prefixBytes
  }
  return { requests: rows.length, inputBytes, prefixBytes, newBytes: inputBytes - prefixBytes,
    prefixFraction: inputBytes === 0 ? null : prefixBytes / inputBytes }
}

// A distinct incoming batch of catalogue records per page. These are test
// workload, all charged as new input, including the page crossing pressure.
export function catalogue(page) {
  return Array.from({ length: 68 }, (_, index) => {
    const n = page * 68 + index
    return `entry=${n} store=${n % 13} shelf=${n % 233} volume=${n % 17} pages=${n % 383 + 1} missing=${n % 7} condition=${['foxing', 'staining', 'intact'][n % 3]} request=compare page numbering`
  }).join('\n')
}

export async function verify({ mainId, request, inspect, turn, stop, boot, scratch, complete, evidence, scriptText, legacy }) {
  let offset = 0, serial = 0, summaries = 0, page = 0
  const rows = []
  const control = async (action = 'read', messageId) => {
    const result = await request('/prefix', { sessionId: mainId, action, messageId, from: offset })
    offset = result.next
    summaries = result.summaries
    return result
  }
  const collect = async (phase, action = 'read', messageId) => {
    const result = await control(action, messageId)
    rows.push(...result.rows.map(row => ({ ...row, phase, summaries, pressureAfter: result.pressure })))
    return result.rows.filter(r => r.purpose === 'conversation' && !r.failed)
  }
  const send = async (phase, input = {}, replyTo) => {
    const id = 'prefix-' + ++serial
    const text = scriptText({ id, reply: '登记第' + serial + '组。', ...input })
    assert(text.length <= 8000)
    const { messageId } = await request('/chat', { requestId: randomUUID(), text, ...(!legacy && { replyTo }) }, false)
    const current = await collect(phase, 'read', messageId)
    assert(current.length, 'no conversation attempt reached the adapter')
    assert(current.every(r => r.lastInput === messageId), 'agent must handle the precise submitted input')
    return current.at(-1)
  }
  const hot = async (phase, times = 4) => {
    for (let i = 0; i < times; i++) {
      const row = await send(phase, { question: '这组手稿的处理条件仍然成立吗？' })
      assert(row.extendsConversation, 'ordinary follow-up changed a retained record in ' + phase + ': ' + row.firstChange)
    }
  }
  const fill = async (phase, times) => {
    for (let i = 0; i < times; i++) await send(phase, { catalogue: catalogue(++page) })
  }
  const checked = row => {
    assert.equal(row.orientation, orientation)
    assert.equal(row.rule, rule)
    assert(row.active)
    if (!legacy) assert(row.receipts?.some(i => i.name === tool && i.status === 'returned'), 'actual old tool receipt was lost')
  }
  const first = await send('cold', { question: '我们核对一批手稿。' })
  assert.equal(first.prefixBytes, 0)
  assert(first.system && first.tools)
  assert(first.timeSnapshots > 0)
  const [owner, spirit] = (await request('/chat', undefined, false)).messages
  assert.equal(owner.source.messageId, first.lastInput)
  assert.equal(spirit.author, 'spirit')
  await hot('short')
  assert.equal(rows.at(-1).purpose, legacy ? 'spirit-mediation' : 'conversation')
  evidence('Owner chat enters a cold route, then appends short turns without rewriting the first time snapshot', totals(rows))

  const initial = await send('state', { calls: [
    { name: 'jingshen_orient', args: { expectedRevision: 0, outlook: orientation, reason: '修订核对口径' } },
    { name: 'jingshen_intent', args: { statement: project, reason: '保留未定事项', state: 'waiting' } },
    { name: 'jingshen_memory', args: { name: label, statement: oldRule, reason: '测试旧条件' } },
  ] })
  assert.equal(initial.rule, oldRule)
  assert(initial.active)
  const old = (await request('/trace')).trace.findLast(t => t.working?.byName?.[label]).working.byName[label][0]
  await request('/memory', { id: old, action: 'correct', correction: { statement: rule } }, false)
  const corrected = await send('correction', { question: label })
  assert.equal(corrected.rule, rule)
  assert(corrected.extendsConversation)
  assert(corrected.runtimeSnapshots > initial.runtimeSnapshots)
  evidence('A live correction adds a fresh snapshot and leaves the accepted prefix untouched')

  const toolChange = async (phase, supportsAddition) => {
    await collect(phase, 'install')
    const receipt = await send(phase, { calls: [{ name: tool, args: {} }] })
    const update = rows.find(r => r.phase === phase)
    assert(receipt.toolListed && receipt.lastToolVisible)
    assert.equal(!!receipt.addedInHistory, supportsAddition)
    assert.equal(update.extendsConversation, supportsAddition)
    await collect(phase, 'remove')
    const removed = await send(phase)
    assert(!removed.toolListed)
    assert(!removed.extendsConversation, 'removal requires declarations to be rebuilt')
    assert(!removed.addedInHistory)
    await hot('tool-rewarm', 2)
  }
  await toolChange('tool-rebuild', false)
  await fill('forced-load', 15)
  const address = await send('address', { question: '最初那一组也请继续核对。' }, spirit.id)
  if (!legacy) assert.deepEqual(address.quote, { id: spirit.id, session: mainId, textHash: hash(spirit.text) })
  await collect('manual', 'compact')
  assert.equal(summaries, 1)
  const rebuilt = await send('first-rebuild')
  assert(!rebuilt.extendsConversation)
  assert.equal(first.system, rebuilt.system)
  if (!legacy) assert(rebuilt.anchors.some(item => item.replyTo === spirit.id))
  checked(rebuilt)
  await hot('after-manual')
  await fill('forced-load', 12)
  await request('/overflow-once', { sessionId: mainId })
  const overflow = await send('overflow')
  assert.equal(summaries, 2)
  checked(overflow)
  assert(rows.some(r => r.failed === 'overflow'))
  await hot('after-overflow')
  evidence('Human /compact command and one adapter overflow each commit a checkpoint and restore active work', { summaries })

  const select = model => request('/model', { provider: 'spirit-fixture', model, reasoningEffort: 'low' }, false)
  await select('fixture-two')
  const other = await send('model-switch')
  assert.equal(other.model, 'fixture-two')
  assert.equal(other.prefixBytes, 0)
  await hot('other-model')
  await toolChange('tool-addition', true)
  evidence('Current tools execute and disappear on both full-schema and addition-only routes')

  for (let cycle = 0; cycle < 2; cycle++) {
    const before = summaries
    // Deliver exactly the same workload to both releases. Their automatic
    // compactions need not occur on the same turn within the batch.
    await fill('pressure-' + cycle, 20)
    assert.equal(summaries, before + 1, 'no natural pressure compaction')
    const after = await send('pressure-recovery')
    checked(after)
    await hot('after-pressure-' + cycle)
  }
  assert.equal(summaries, 4)
  const actual = await inspect(mainId)
  const calls = actual.events.filter(e => e.type === 'tool/call' && e.data.name === tool)
  assert.equal(calls.length, 2)
  const firstCall = calls[0]
  const startSeq = actual.events.findLast(e => e.type === 'turn/start' && e.seq < firstCall.seq).seq
  const replay = await send('read-old', { calls: [{ name: 'jingshen_read', args: { action: 'trace', sessionId: mainId, startSeq } }] })
  assert(replay.recoveredTool, 'the old tool result must be recoverable through a real native tool, even after removal')
  evidence('Two natural pressure cycles preserve intent, latest memory and access to an earlier result', { summaries, page, startSeq })

  await select('fixture-one')
  await send('model-return')
  await collect('expiry', 'expire')
  assert.equal((await send('empty-history')).prefixBytes, 0)
  await hot('after-expiry')
  const workspace = await request('/project-workspace', {})
  const projectId = (await request('/native-create', { workspaceId: workspace.id })).sessionId
  assert(projectId && projectId !== mainId)
  await turn(projectId, { id: randomUUID(), reply: '核对工作仍在继续。' })
  const [side] = await collect('other-session')
  assert.equal(side.sessionId, projectId)
  assert.equal(side.prefixBytes, 0)
  assert.equal(side.orientation, orientation)
  const again = await send('main-return')
  assert(again.extendsConversation)
  evidence('A separate native session shares current orientation while local reuse remains session- and model-scoped')
  const current = rows.filter(row => row.sessionId === mainId)
  if (!legacy) {
    const { cache } = await request('/state', undefined, false)
    assert.equal(cache.total.requests, current.length)
    assert.equal(cache.total.missingUsage, current.length)
    assert.equal(cache.total.reportedReadShare, null)
    assert.equal(cache.routes.filter(r => r.kind === 'compaction').reduce((sum, r) => sum + r.requests, 0), summaries)
  }
  await stop()
  assert.equal((await boot()).mainId, mainId)
  offset = 0
  const restored = await send('restart')
  checked(restored)
  assert.equal(restored.prefixBytes, 0)
  await hot('after-restart')
  assert.equal(summaries, 4)
  const finalText = '最初那组按手稿原页码核对。'
  const nested = await send('resolve-address', { calls: [{ name: 'jingshen_reply', args: {
    disposition: 'speak', text: finalText, ...(!legacy && { replyTo: owner.id }),
  } }] }, spirit.id)
  const last = (await request('/chat', undefined, false)).messages.at(-1)
  assert.equal(last.text, finalText)
  if (!legacy) {
    assert.deepEqual(nested.quote, { id: spirit.id, session: mainId, textHash: hash(spirit.text) })
    assert.equal(last.replyTo.id, owner.id)
    assert.equal(last.replyTo.text, owner.text)
    assert.equal(last.replyTo.source.sessionId, mainId)
    evidence('After four checkpoints and restart the user and model independently target the very first pair')
  }

  const all = rows.filter(row => row.sessionId === mainId)
  const group = filter => totals(all.filter(filter))
  const phases = Object.fromEntries([...new Set(all.map(r => r.phase))].map(p => [p, group(r => r.phase === p)]))
  // Keep the full four-turn recovery windows in the denominator, including
  // native instruction/skill re-admission after an overflow retry. Separately
  // show windows that fall short and require >98% on settled follow-ups.
  const recovery = r => r.phase.startsWith('after-')
  const heat = group(recovery)
  const belowTarget = Object.entries(phases).filter(([phase, result]) =>
    phase.startsWith('after-') && result.prefixFraction < 0.98).map(([phase]) => phase)
  const stable = group(r => recovery(r) && !r.hostReloadBytes)
  // Each checkpoint replaces the conversation once on the active route. A
  // later return to an older model sees that checkpoint as new again.
  const rebuilds = group(r => r.purpose === 'conversation' && !r.failed
    && r.firstChange === 'compact-checkpoint' && r.phase !== 'model-return')
  const afterCompaction = group(r => /^after-(manual|overflow|pressure-\d+)$/.test(r.phase))
  const costs = { all: totals(all), conversation: group(r => r.purpose === 'conversation'),
    summary: group(r => r.purpose === 'compaction'), review: group(r => r.purpose === 'spirit-mediation'),
    otherSessions: totals(rows.filter(r => r.sessionId !== mainId)),
    recoveryReloadBytes: all.filter(recovery).reduce((n, r) => n + r.hostReloadBytes, 0),
    rebuilds, afterCompaction, heat, belowTarget, stable, phases }
  writeFileSync(join(scratch, 'prefix.json'), JSON.stringify({ localOnly: true, costs, rows }, null, 2))
  assert.equal(costs.review.requests > 0, legacy)
  assert.equal(costs.summary.requests, summaries)
  assert.equal(rebuilds.requests, summaries)
  if (!legacy) {
    assert(afterCompaction.prefixFraction >= 0.98, 'post-compaction follow-ups missed the local target')
    assert(heat.prefixFraction >= 0.98, 'aggregate post-rebuild follow-ups missed the local target')
    assert(stable.prefixFraction >= 0.98, 'settled follow-ups missed the local target')
    for (const phase of Object.keys(phases).filter(p => p.startsWith('after-'))) {
      const settled = group(r => r.phase === phase && !r.hostReloadBytes)
      assert(settled.prefixFraction >= 0.98, phase)
    }
  }
  evidence('Weighted whole-record UTF-8 prefix reuse including cold starts, new pages and auxiliary costs; no provider hit claim', costs)
  await complete(mainId, projectId)
}
