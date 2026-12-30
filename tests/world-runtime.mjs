import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifyPracticeMemory } from './practice-runtime.mjs'

// Only loaded by the token-protected local test companion, with the official IM test adapter.
export async function worldFixture(ctx) {
  const { h } = await import('@deepseek-ai/cordis-plugin-im-core')
  const { FakeAdapter, createTextMode } = await import('@deepseek-ai/cordis-plugin-im-core/testing')
  const { default: s } = await import('@deepseek-ai/schemastery')
  const local = ctx.imConnector.registerPlatform({
    id: 'fake', options: s.object({}), adapter: FakeAdapter, satoriId: id => 'fake:' + id,
    adapterConfig: bot => ({ id: bot.satoriId, selfId: 'test-bot', modes: { text: createTextMode() } }),
  })
  let close
  const mount = () => {
    close = ctx.mcpManager.register('news', { transport: 'stdio', command: process.execPath, cwd: process.cwd(),
      args: [fileURLToPath(new URL('./local-mcp.mjs', import.meta.url)), join(process.cwd(), 'news.jsonl')] })
  }
  mount()
  ctx.effect(() => async () => { close?.(); await local() })
  return async ({ action }) => {
    const im = ctx.imConnector
    if (action === 'drop') { close(); close = undefined }
    if (action === 'mount') mount()
    if (action === 'bot') {
      await im.create({ platform: 'fake', label: 'isolated', appId: 'local', secret: randomUUID(),
        access: { writable: false, chats: ['room'], users: ['member'], dispatch: {
          agentPreset: 'dsh-jingshen', provider: 'spirit-fixture', model: 'fixture-one', cwd: process.cwd(),
          restrict: { allow: ['im_history', 'im_read', 'im_send'] },
        } } })
    }
    const bot = im.list()[0]
    const adapter = ctx.bots.find(b => b.id === bot?.satoriId)
    if (action === 'message' || action === 'outside') {
      const id = randomUUID(), time = Date.now()
      await adapter.receive(adapter.session({ type: 'message', id, timestamp: time, message: {
        id, time, chat: { id: 'room', type: 'group' }, sender: { id: action === 'message' ? 'member' : 'outsider' },
        content: h('message', h.text('LOCAL_IM_SOURCE')), mentions: { self: true, all: false, users: [] }, raw: null,
      } }))
    }
    if (action === 'disable') await im.update(bot.id, { enabled: false })
    const session = ctx.im.sessions.list().find(r => r.owner === 'dispatcher')
    if (action === 'reset') await ctx.im.sessions.reset(session.key, 'local reset')
    return { state: bot && im.state(bot.id).kind, admitted: ctx.im.sources.list().length,
      session: session?.sessionId, active: !!ctx.bots.find(b => b.id === bot?.satoriId),
      sent: adapter?.operations?.filter(op => op.kind === 'send').length,
      servers: ctx.mcpManager.list().map(v => [v.name, v.status.state]) }
  }
}

export async function verifyWorld({ mainId, request, run, inspect, stop, boot, evidence, poll, scratch, complete, turn, logs }) {
  const world = action => request('/world', { action })
  const names = ['mcp__news__catalog', 'mcp__news__read_article']
  const roster = async id => (await request('/roster?sessionId=' + id)).tools
  const ready = async () => poll(async () => (await roster(mainId)).includes(names[1]), 'native MCP registration')
  const file = join(scratch, 'news.jsonl')
  const calls = () => existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line)) : []
  await request('/permissions', { mode: 'full' }, false)
  await ready()
  assert(!calls().length)
  const sample = async (sessionId = mainId) => (await run(sessionId, 'jingshen_practice', { action: 'inspect', limit: 8 })).result
  const initial = await sample()
  assert.equal(initial.resources.mcp.manager, true)
  assert(names.every(n => initial.resources.mcp.tools.includes(n)))
  assert(!initial.resources.im.hosted && !initial.resources.im.tools.length)
  assert(!(await roster(mainId)).includes('im_send'))
  const basis = (await run(mainId, 'jingshen_intent', { statement: '核对新闻原文', reason: '本地资料测试' })).result.intent
  for (const name of names) await run(mainId, name, { topic: 'initial' })
  assert.deepEqual(calls(), [['catalog','initial'],['read_article','initial']])
  const { materials } = await sample()
  const steps = names.map(tool => ({ tool, materialId: materials.find(m => m.tool === tool && m.outcome === 'completed')?.id }))
  assert(steps.every(s => s.materialId))
  const memory = (await run(mainId, 'jingshen_memory', { kind: 'fact', statement: '原文资料使用本地档案' })).result.memory
  for (let i = 0; i < 7; i++) await run(mainId, 'jingshen_memory', { kind: 'fact', statement: '无关材料' + i })
  const plan = { action: 'form', object: '核对来源', reason: '目录先确定来源，再查原文', preserve: '保留原文核对',
    limitation: '单看标题容易误引', limits: '仅适用于此连接器和当前意向', intent: { id: basis.id, revision: basis.revision },
    recall: [memory.id], operation: { kind: 'sequence', steps } }
  const { memoryId } = (await run(mainId, 'jingshen_practice', plan)).result
  const use = (id, topic, options) => run(id, 'jingshen_practice', { action: 'use', memoryId, reason: '复核', inputs: names.toReversed().map(tool => ({ tool, arguments: { topic } })) }, options)
  const confirm = async (id, topic) => {
    const before = calls().length
    const performed = await use(id, topic)
    assert.equal(performed.result.state, 'finished')
    assert.deepEqual(calls().slice(before), [['catalog', topic], ['read_article', topic]])
    const packet = (await request('/trace')).trace.findLast(row => row.sessionId === id && row.working).working
    assert(packet.procedures.some(item => item.memoryId === memoryId))
    assert(!JSON.stringify(packet).includes(plan.limitation) && !packet.recentExchanges)
    assert.equal(packet.memories[0].id, memory.id)
  }
  const child = (await run(mainId, 'jingshen_sessions', { action: 'create', title: '资料测试', cwd: scratch, reason: '验证新会话的操作方式' })).result.sessionId
  await confirm(child, 'fresh')
  await request('/overflow-once', { sessionId: mainId })
  await turn(mainId, { id: randomUUID(), calls: [] })
  assert((await inspect(mainId)).events.some(event => event.type === 'compaction/summary'))
  await confirm(mainId, 'compact')
  await stop()
  assert.equal((await boot()).mainId, mainId)
  await ready()
  await confirm(mainId, 'restart')
  evidence('0.4.0-rc.2 MCP manager + stdio source: fresh conversation, native compression and restart all perform the learned pair, prioritizing the older linked memory', { calls: calls() })
  const heldAt = calls().length
  await use(mainId, 'hold', { wait: false })
  await poll(() => calls().at(-1)?.[1] === 'hold', 'first MCP step waiting for a response')
  await request('/control', { action: 'pause' }, false)
  await poll(async () => (await inspect(mainId)).status === 'idle', 'interrupted MCP execution')
  await request('/control', { action: 'resume' }, false)
  const halted = (await sample()).runs.find(row => row.memoryId === memoryId)
  assert.equal(halted?.state, 'halted')
  assert.equal(halted.steps.length, 1)
  assert.deepEqual(calls().slice(heldAt), [['catalog','hold']])
  evidence('owner pause aborts an in-flight MCP request and resume does not dispatch the remaining step')
  const before = calls().length
  assert.equal((await use(mainId, 'fail')).result.state, 'halted')
  assert.equal(calls().length, before + 1)
  await world('drop')
  await poll(async () => !(await roster(mainId)).includes(names[1]), 'MCP removal')
  assert((await use(mainId, 'removed', { allowError: true })).event.data.message.isError)
  assert.equal((await sample()).practices[0].blocked, 'host-unavailable')
  await world('mount'); await ready()
  await confirm(mainId, 'reconnected')
  await run(mainId, 'jingshen_intent', { id: basis.id, expectedRevision: 1, statement: basis.statement, reason: '已核对', state: 'cancelled' })
  const count = calls().length
  assert((await use(mainId, 'cancelled', { allowError: true })).event.data.message.isError)
  assert.equal(calls().length, count)
  assert.equal((await sample()).practices[0].blocked, 'intent-expired')
  evidence('failed first step, connector withdrawal, reconnection, and cancellation produce distinct native outcomes')
  await verifyPracticeMemory({ mainId, child, names, plan, file, calls, request, run, turn, inspect, ready, boot, stop, evidence })
  assert(initial.resources.shell.includes('bash'))
  const cli = value => ({ description: '本地命令行检查', command: 'printf ' + value, workdir: scratch, run_in_background: false })
  await run(mainId, 'bash', cli('original_cli_arg'))
  const observed = (await sample()).materials.find(row => row.tool === 'bash' && row.outcome === 'completed')
  assert(observed && !JSON.stringify(observed).includes('original_cli_arg'))
  const shellPlan = (await run(mainId, 'jingshen_practice', { ...plan, intent: undefined, recall: [],
    object: '本地命令行复核', limitation: '声明有 shell 无法证明执行结果', reason: '只核实本次显式输入',
    limits: '当前环境', preserve: '经原生命令行执行器', operation: { kind: 'sequence', steps: [{ tool: 'bash', materialId: observed.id }] } })).result
  const check = (await run(mainId, 'jingshen_practice', { action: 'use', memoryId: shellPlan.memoryId, reason: '核对新参数',
    inputs: [{ tool: 'bash', arguments: cli('current_cli_arg') }] })).result
  assert.equal(check.state, 'finished')
  assert.match(check.outputs[0].text, /current_cli_arg/)
  assert.doesNotMatch(check.outputs[0].text, /original_cli_arg/)
  evidence('native local shell executes only the newly supplied arguments, with no implicit CLI login or replay')
  const session = (await world('bot'))
  assert.equal(session.state, 'running')
  await world('outside')
  assert(!(await world('status')).session)
  await world('message')
  const hosted = await poll(async () => (await world('status')).session, 'admitted dispatcher')
  const events = await poll(async () => {
    const items = await logs(hosted)
    if (items.some(e => e.type === 'turn/end')) return items
  }, 'IM turn')
  const imRequest = (await request('/trace')).trace.find(row => row.sessionId === hosted)
  assert(imRequest.tools.includes('im_history') && !imRequest.tools.some(n => n.startsWith('jingshen_')) && !imRequest.working)
  assert(events.some(e => e.type === 'user/message' && e.data.source.kind === 'im'))
  const matches = events.filter(e => e.type === 'tool/result').map(e => e.data.message.content.map(p => p.text).join(''))
  assert(matches.some(t => t.includes('LOCAL_IM_SOURCE')), JSON.stringify(matches))
  assert(matches.some(t => /writable|read.only|grant|permission|forbidden|not allowed|write/i.test(t)), JSON.stringify(matches))
  assert.equal((await world('status')).sent, 0)
  assert(!(await request('/state', undefined, false)).sessions.some(item => item.id === hosted))
  await world('reset')
  const disabled = await world('disable')
  assert(!disabled.active && disabled.state === 'stopped' && !disabled.admitted)
  evidence('official IM connector and hosted dispatcher: fake adapter, sender admission, real history read, read-only denial, no owner profile or outbound delivery, reset + stop')
  await complete(mainId)
}
