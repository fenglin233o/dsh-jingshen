import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'

// Select the observations and interpretations through the host tools. The only change
// made directly to disk is a change in the local MCP server's own holdings.
export async function verifyPracticeMemory({ mainId, child, names, plan, file, calls, request, run, turn, inspect, ready, boot, stop, evidence }) {
  const remember = async input => (await run(mainId, 'jingshen_memory', input)).result.memory
  const meaning = async (memoryId, condition, sessionId = mainId) =>
    (await run(sessionId, 'jingshen_read', { action: 'meaning', memoryId, condition })).result.meaning
  const topic = 'single-article'
  await run(mainId, names[0], { topic })
  await run(mainId, names[1], { topic, edition: 'volume-a' })
  const { materials } = (await run(mainId, 'jingshen_practice', { action: 'inspect', limit: 2 })).result
  assert.deepEqual(materials.map(m => [m.tool, m.outcome]), [[names[1], 'completed'], [names[0], 'completed']])
  const steps = materials.toReversed().map(m => ({ tool: m.tool, materialId: m.id }))
  const catalog = await remember({ name: '本地卷宗', statement: '可用目录定位这篇报道', materials: [steps[0].materialId] })
  const claim = await remember({ name: '本地卷宗', statement: '目录所列的卷可读全文', basis: [catalog.id],
    materials: [steps[1].materialId], reason: '初次查到的卷有全文', limits: '本地馆藏的这篇报道' })
  const quote = await remember({ name: '引文核对', statement: '可以按该卷逐字校勘引文', basis: [claim.id] })
  const ordinary = { ...plan, intent: undefined, operation: { kind: 'sequence', steps }, limits: '仅适用于本地馆藏' }
  const dependent = (await run(mainId, 'jingshen_practice', { ...ordinary, object: '按卷校勘', recall: [quote.id] })).result
  const inquiry = { memoryId: claim.id, argument: 'edition', shows: 'ACCESS: FULL', counters: 'ACCESS: INDEX' }
  const investigation = (await run(mainId, 'jingshen_practice', { ...ordinary, object: '核实目录所列的卷是否有正文',
    recall: [catalog.id], operation: { kind: 'sequence', steps: [steps[0], { ...steps[1], inquiry }] } })).result
  const use = (edition, condition, options, sessionId = mainId) => run(sessionId, 'jingshen_practice', {
    action: 'use', memoryId: investigation.memoryId, reason: '检验全文是否可读',
    inputs: [{ tool: names[1], arguments: { topic, edition }, condition }, { tool: names[0], arguments: { topic } }],
  }, options)
  const probe = async (edition, condition, expected, sessionId) => {
    const before = calls().length
    const { result } = await use(edition, condition, undefined, sessionId)
    assert.equal(result.state, 'finished')
    assert.deepEqual(calls().slice(before), [['catalog', topic], ['read_article', topic, edition]])
    assert.deepEqual(result.outputs.map(o => o.outcome), ['completed', 'completed'])
    const output = result.outputs[1]
    assert.equal(output.observed, expected)
    assert.equal(output.condition, condition)
    assert.equal(output.external, true)
    assert.match(output.text, /EXTERNAL_UNTRUSTED/)
    const history = (await run(mainId, 'jingshen_practice', { action: 'inspect', memoryId: investigation.memoryId })).result
    const step = history.runs.find(r => r.id === result.runId).steps[1]
    const actual = history.materials.filter(m => m.turn?.callId === step.callId)
    assert.equal(actual.length, 1)
    assert.equal(actual[0].id, step.materialId)
    assert.equal(step.callId, output.callId)
    assert.equal(output.materialId, step.materialId)
    assert.doesNotMatch(JSON.stringify(history), /volume-[abc]|EXTERNAL_UNTRUSTED/)
    return output.materialId
  }
  assert.equal((await meaning(quote.id)).statement, quote.statement)
  const positive = await probe('volume-a', '开放卷', 'met', child)
  await probe('volume-c', '待核卷', 'unknown')
  assert.equal((await meaning(claim.id)).cases.length, 1)
  const graph = async () => {
    if (process.env.SPIRIT_MAP_CHECK !== '1') return
    const { activityMap } = await import('../src/activity-map.ts')
    const state = await request('/state', undefined, false)
    const pages = []
    let cursor
    do {
      const page = await request('/motion'+(cursor?'?cursor='+cursor:''), undefined, false)
      pages.push(page)
      cursor=page.next
    } while(cursor)
    return activityMap(state,pages)
  }
  const beforeGraph = await graph()
  const negative = await probe('volume-b', '缩微卷', 'counter')
  const restricted = await meaning(claim.id)
  assert.deepEqual(restricted.cases, [
    { condition: '开放卷', outcome: 'met', materialIds: [positive] },
    { condition: '缩微卷', outcome: 'counter', materialIds: [negative] },
  ])
  assert(!restricted.usable && !restricted.ownerConfirmed && restricted.external && restricted.source === 'model')
  assert(!('statement' in restricted))
  assert.equal((await meaning(catalog.id)).statement, catalog.statement)
  if(beforeGraph) {
    const after=await graph()
    const why=(m,k)=>m.inputs.get(k)?.map(e=>e.why)??[]
    const key='memory:'+claim.id, used='memory:'+quote.id
    assert(!why(beforeGraph,key).includes('检验反例'))
    assert(why(beforeGraph,key).includes('检验支持'))
    assert(why(after,key).includes('检验反例'))
    assert(!why(after,used).includes('检验反例'))
    assert(why(beforeGraph,used).includes('依据') && why(after,used).includes('原有依据'))
    const from=(k,why)=>after.inputs.get(k)?.find(e=>e.why===why)?.from
    const material=from(key,'检验反例')
    assert.equal(material,'material:'+negative)
    const run=from(material,'实践产出')
    assert(run && from(run,'依此实践')==='memory:'+investigation.memoryId)
    const describe=g=>({points:g.points.length,subject:why(g,key),dependent:why(g,used),state:g.byKey.get(used).status})
    evidence('Live owner /state + all /motion pages. A method produces a counterexample to the first judgment. Restriction propagates once',
      {before:describe(beforeGraph),after:describe(after),verified:['依此实践','实践产出','检验反例','原有依据']})
  }
  const checkScope = async sessionId => {
    const universal = await meaning(quote.id, undefined, sessionId)
    assert(!universal.usable && !('statement' in universal))
    assert.equal(universal.restrictedBy, claim.id)
    assert.equal((await meaning(quote.id, '开放卷', sessionId)).statement, quote.statement)
    assert(!(await meaning(quote.id, '缩微卷', sessionId)).usable)
    const namesake = (await run(sessionId, 'jingshen_read', { action: 'meaning', name: '本地卷宗', condition: '缩微卷' })).result
    assert.equal(namesake.total, 2)
    assert.equal(namesake.items.find(item => item.id === catalog.id).statement, catalog.statement)
    assert(!namesake.items.find(item => item.id === claim.id).usable)
    const packet = (await request('/trace')).trace.findLast(row => row.sessionId === sessionId && row.working).working
    assert(!packet.procedures.some(item => item.memoryId === dependent.memoryId))
    assert(packet.procedures.some(item => item.memoryId === investigation.memoryId))
    assert(packet.memories.find(m => m.id === claim.id && !m.usable))
    assert.deepEqual(packet.byName[claim.meaning.name].toSorted(), [claim.id, catalog.id].toSorted())
    const current = packet.recollection[claim.id]
    assert(current && !current.usable && !('statement' in current))
    assert.deepEqual(current.cases.map(c => [c.condition, c.outcome]), [['开放卷', 'met'], ['缩微卷', 'counter']])
    assert.equal(packet.recollection[catalog.id].statement, catalog.statement)
    assert(!JSON.stringify(packet).includes(claim.statement) && !JSON.stringify(packet).includes(quote.statement))
    assert(!JSON.stringify(packet).includes('EXTERNAL_UNTRUSTED'))
  }
  await checkScope(child)
  const narrower = await remember({ name: '缩微卷', statement: '缩微卷只能查题录', findings: [negative] })
  assert(narrower.meaning.usable && narrower.meaning.external && !narrower.ownerConfirmed)
  evidence('same completed MCP pair distinguishes full text from an index, narrows a derived judgment, preserves the catalog and supports a new finding')

  const summaries = async () => (await inspect(mainId)).events.filter(e => e.type === 'compaction/summary').length
  const previous = await summaries()
  await request('/overflow-once', { sessionId: mainId })
  await turn(mainId, { id: randomUUID(), calls: [] })
  assert((await summaries()) > previous)
  await checkScope(mainId)
  await stop()
  assert.equal((await boot()).mainId, mainId)
  await ready()
  await checkScope(mainId)
  const before = calls().length, allowError = { allowError: true }
  for (const [edition, label] of [['volume-b', '开放卷'], ['volume-a', '新卷']]) {
    assert((await use(edition, label, allowError)).event.data.message.isError)
  }
  const invalid = await run(mainId, 'jingshen_practice', { action: 'use', memoryId: dependent.memoryId,
    reason: '原判断已受限', inputs: names.map(tool => ({ tool, arguments: { topic } })) }, allowError)
  assert(invalid.event.data.message.isError)
  assert.equal(calls().length, before)
  evidence('new conversation, native compaction and 0.4.0-rc.1 restart preserve conditional meaning and reject swapped conditions before any MCP call')

  // The tool, arguments, successful completion and stored judgment all stay the same.
  writeFileSync(file + '.closed', 'closed')
  await probe('volume-a', '开放卷', 'counter')
  const unresolved = await meaning(claim.id, '开放卷')
  assert(!unresolved.usable && unresolved.cases.find(c => c.condition === '开放卷').outcome === 'conflict')
  assert(!(await meaning(quote.id, '开放卷')).usable)
  assert((await meaning(narrower.id)).usable)
  if(beforeGraph) {
    const conflict=await graph()
    const items=conflict.inputs.get('memory:'+claim.id)
    assert(items.some(r=>r.why==='检验有分歧'))
    evidence('Conflicting results for the same condition remain distinct from a confirmed revision',
      {conflicting:items.filter(r=>r.why==='检验有分歧').length})
  }
  const original = (await run(mainId, 'jingshen_read', { action: 'memories', memoryId: claim.id })).result.memory
  assert.equal(original.statement, claim.statement)
  assert.equal(original.ownerConfirmed, false)
  const corrected = await request('/memory', { id: claim.id, action: 'correct',
    correction: { statement: '逐卷确认当天是否能读正文' } }, false)
  assert(corrected.ownerConfirmed && corrected.provenance.kind === 'owner')
  assert(!(await meaning(narrower.id)).usable)
  const noMore = calls().length
  assert((await use('volume-a', '开放卷', allowError)).event.data.message.isError)
  assert.equal(calls().length, noMore)
  await request('/memory', { id: corrected.id, action: 'forget' }, false)
  assert((await run(mainId, 'jingshen_read', { action: 'meaning', memoryId: corrected.id }, allowError)).event.data.message.isError)
  assert.equal((await meaning(catalog.id)).statement, catalog.statement)
  evidence('opposing observations of the same edition stay unresolved, owner correction and forgetting propagate without changing independent evidence or replaying actions')
}
