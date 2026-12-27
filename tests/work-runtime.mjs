// Controlled protocol and workload test for a real rc.1 Web profile. The
// adapter reads ONLY the request it receives. A separate driver checks every
// answer against the input corpus and the public transcript, even on retries.
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import { catalogue, totals } from './prefix-runtime.mjs'
import { DatabaseSync } from 'node:sqlite'

const text = message => message?.content?.filter(b => b.type === 'text').map(b => b.text).join('') ?? ''
const hash = content => createHash('sha256').update(content).digest('hex')
const digest = array => hash(array.join('\n'))
const address = message => JSON.parse(text(message).split('\n').at(-1)).ownerInputs?.at(-1)
const close = /^这一组已经录完，核对(.+)。$/u
const row = /^([甲乙丙丁])册，第(\d+)张。/u
const total = /([甲乙丙丁])册至第(\d+)张，缺页合计(\d+)。/gu
const lastTally = (messages, group) => {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.role !== 'assistant' && m.source?.kind !== 'compact-checkpoint') continue
    const matches = [...text(m).matchAll(total)]
    const value = matches.findLast(match => !group || group === match[1])
    if (value) return value
  }
}
const weather = '另一个话题。山麓雨量站以毫米记录日降水量，待比较不同测点。'
const revisit = '回到馆藏，按交接查甲册首张编号，定向回复首张。'
const department = '松针装订样本'
const lookup = '回头找第一册首张，回复那条原件，告诉我原件末尾的封签。'
const tool = (name, args, id) => ({ call: { name, args, id: 'flow-' + id } })

export function observe({ messages }, working) {
  const last = messages.findLast(m => m.role === 'tool')
  const input = messages.findLast(m => m.source?.kind === 'user')
  const markers = messages.filter(m => m.source?.kind === 'spirit-work')
  const response = last && text(last)
  return {
    inputHash: input && hash(text(input)), markers: markers.length,
    latestWork: working?.workIndex?.revision, onSurface: markers.at(-1)?.source.revision,
    ...(messages.some(m => m.source?.kind === 'user' && text(m) === weather) && { weatherPresent: true }),
    nativePages: messages.filter(m => m.source?.kind === 'user' && row.test(text(m))).length,
    ...(last?.isError && { toolError: response.slice(0, 500) }),
    ...(response?.startsWith('{"applied":true,') && { applied: JSON.parse(response) }),
  }
}

// Deterministic arithmetic reader, with no transcript lookup or side memory.
// The same concise, material-dependent summaries are used for BOTH builds.
export function plan(options, latest, after, working) {
  const { messages, tools, purpose } = options
  if (purpose === 'compaction') {
    const values = Array.from('甲乙丙丁', g => lastTally(messages, g)?.[0]).filter(Boolean)
    const last = messages.findLast(m => m.role === 'assistant' && text(m).startsWith('雨量记录'))
    return { text: '合成馆藏统计，以下仅为已录入各组的累计值，补配未定。' + values.join('')
      + (last ? '另有山麓站日降水观测，比较待定。' + text(last) : '') }
  }
  if (!latest) return
  const request = text(latest)
  const active = tools.some(t => t.name === 'jingshen_work')
  const record = row.exec(request)
  if (record) {
    const [, group, page] = record
    const previous = Number(page) > 1 && lastTally(messages, group)
    if (Number(page) > 1 && Number(previous?.[2]) !== Number(page) - 1) return { text: '上一张累计不可用。' }
    const missing = [...request.matchAll(/missing=(\d+)/g)].reduce((sum, m) => sum + Number(m[1]), Number(previous?.[3] ?? 0))
    return { text: group + '册至第' + page + '张，缺页合计' + missing + '。' }
  }
  const end = close.exec(request)
  const results = after.filter(m => m.role === 'tool')
  const last = results.at(-1)
  if (last?.isError) return { text: '未完成。' + text(last).slice(0, 200) }
  if (request === weather) return { text: '雨量用毫米，测点待比较。' }
  if (request.startsWith('观测单')) {
    const receipts = [...request.matchAll(/日降水=(\d+)/gu)].map(m => Number(m[1]))
    return { text: '雨量记录' + receipts.length + '条，本单峰值' + Math.max(...receipts) + '毫米。' }
  }
  if (request === revisit) {
    const work = working?.workIndex?.recent.find(r => r.subject === '甲册核数')
    if (!work) return { text: '找不到原交接。' }
    if (!last) return tool('jingshen_work', { action: 'resume', seq: work.seq }, latest.id)
    const original = JSON.parse(text(last)).originals?.[0]
    const code = /首张编号=(\w+)/.exec(original?.text)?.[1]
    if (!code || !original?.historical) return { text: '找不到原编号。' }
    return tool('jingshen_reply', { disposition: 'speak', text: '原首张编号为' + code + '。', replyTo: original.messageId }, 'speak-' + latest.id)
  }
  if (end) {
    const group = end[1], tally = lastTally(messages, group)
    if (active && !last) {
      const at = messages.findIndex(m => m.source?.kind === 'user' && text(m).startsWith(group + '册，第1张。'))
      const notice = messages.slice(0, at).findLast(m => m.source?.kind === 'spirit-dialog')
      if (at < 0 || !notice || !tally) return { text: '缺少本次交接所需的原件。' }
      const first = address(notice)
      return tool('jingshen_work', { action: 'transition', expectedRevision: working?.workIndex?.revision ?? 0,
        ...(text(messages[at]).includes('首张编号=') && { fromMessageId: first.id }),
        subject: group + '册核数', account: tally[0] + '仅核对馆藏条目，补配仍待决定。以下为首张样例，细项可回读各张。',
        materials: [{ messageId: first.id, size: 96 }] }, group)
    }
    const result = last && JSON.parse(text(last))
    const transfer = messages.findLast(m => m.source?.kind === 'spirit-work')
    const actual = transfer && JSON.parse(text(transfer).split('\n').at(-1))
    const fromNote = actual && [...actual.account.matchAll(total)].at(-1)
    if (active && (!result?.applied || !actual?.originals?.[0].text.startsWith(group + '册，第1张。')
      || actual.revision !== result.revision || result.revision !== working?.workIndex?.revision)) return { text: '交接未进入实际请求。' }
    return { text: (active ? fromNote : tally)?.[0] + '补配未定。' }
  }
  if (request === lookup) {
    const target = address(messages.findLast(m => m.source?.kind === 'spirit-dialog'))?.replyTo
    if (!last) return tool('jingshen_read', active ? { action: 'chat', query: department }
      : { action: 'chat', beforeSeq: target.cursor, limit: 1 }, 'search')
    const found = JSON.parse(text(results[0])).items.find(item => item.author === 'owner' && item.text.includes(department))
    if (!found) return { text: '找不到原件。' }
    if (results.length === 1) return tool('jingshen_read', active
      ? { action: 'material', messageId: found.id, offset: Math.max(0, found.total - 80) }
      : { action: 'chat', messageId: found.id }, 'original')
    const tag = /封签=(\w+)/.exec(JSON.parse(text(last)).text)?.[1]
    if (!tag) return { text: '未读到原件末尾。' }
    return tool('jingshen_reply', { disposition: 'speak', text: '原封签为' + tag + '。', replyTo: found.id }, 'quote')
  }
  return { text: '按册核数，补配未定。' }
}

export async function verify({ mainId, state, request, inspect, stop, boot, evidence, scratch, complete, workTrial, flow = 'documents' }) {
  if (flow === 'crossings' || flow === 'clock') {
    assert(workTrial)
    return crossings({ mainId, request, inspect, stop, boot, evidence, scratch, complete, flow })
  }
  const counts = { quick: [6, 6], long: [258, 258, 258, 258], documents: [16, 17, 17, 17] }[flow]
  assert(counts, 'expected quick, long or documents')
  const expected = [], requests = [], details = []
  let offset = 0, summaries = 0, firstReply, firstOwner, serial = 0
  const seal = hash('首张-核查-编号-' + flow).slice(0, 12)
  const send = async (phase, content, reply, replyTo) => {
    assert(content.length <= 8000)
    const posted = await request('/chat', { requestId: randomUUID(), text: content, ...(replyTo && { replyTo }) }, false)
    assert(posted.accepted)
    const status = await request('/prefix', { sessionId: mainId, action: 'read', from: offset, messageId: posted.messageId })
    offset = status.next
    const rows = status.rows.filter(r => r.sessionId === mainId)
    assert(rows.length)
    for (const r of rows) {
      if (r.purpose !== 'conversation') continue
      assert.equal(r.lastInput, posted.messageId)
      assert.equal(r.inputHash, hash(content))
      assert(!r.toolError, r.toolError)
    }
    const recent = (await request('/chat?limit=2', undefined, false)).messages
    assert.equal(recent[0].source.messageId, posted.messageId)
    assert.equal(recent[1].author, 'spirit')
    assert.equal(recent[1].text, reply, 'wrong result for ' + phase + ' at ' + expected.length + ' (' + recent[1].text.slice(0, 160) + ')')
    expected.push([content, reply])
    summaries = status.summaries
    details.push({ phase, turn: expected.length, summaries, pressure: status.pressure, count: rows.length })
    requests.push(...rows.map(r => ({ ...r, phase, turn: expected.length })))
    if (phase === 'close' && workTrial) {
      const row = rows.at(-1)
      assert(row.applied?.turns > 0 && row.applied.afterTokens < row.applied.beforeTokens)
      assert.equal(row.latestWork, row.applied.revision)
      assert.equal(row.onSurface, row.latestWork)
      assert(row.nativePages < row.applied.turns, 'old pages stayed in active input')
    }
    return recent
  }
  const select = model => request('/model', { provider: 'spirit-fixture', model, reasoningEffort: 'low' }, false)
  await select('fixture-two')
  await send('start', '逐张核算每册缺页总数。补配方案等我决定。', '按册核数，补配未定。')
  for (const [i, length] of counts.entries()) {
    const group = '甲乙丙丁'[i]
    let sum = 0
    for (let n = 1; n <= length; n++) {
      serial++
      const start = group + '册，第' + n + '张。' + (serial === 1 ? department : '')
      const page = flow === 'long' ? '卷号' + (10000 + serial) + ' missing=' + (serial * 5 % 11)
        : catalogue(serial)
      const content = start + '\n' + page + (serial === 1 ? '\n封签=' + seal : '')
      sum += page.split('\n').reduce((s, line) => s + Number(line.split('missing=')[1].split(' ')[0]), 0)
      const recent = await send('page', content, group + '册至第' + n + '张，缺页合计' + sum + '。')
      if (serial === 1) [firstOwner, firstReply] = recent
    }
    await send('close', '这一组已经录完，核对' + group + '。', group + '册至第' + length + '张，缺页合计' + sum + '。补配未定。')
  }
  evidence('Real Web sends, exact adapter inputs and every running balance agree across independent batches', { pages: serial, summaries })
  const compare = totals(requests)
  const beforeReturn = requests.length
  const [, response] = await send('return', lookup, '原封签为' + seal + '。', firstReply.id)
  assert.equal(response.replyTo.id, firstOwner.id)
  const actual = (await inspect(mainId)).events
  const changes = actual.filter(e => e.data?.source?.kind === 'spirit-work')
  assert.equal(changes.length, workTrial ? counts.length : 0)
  const inputs = actual.filter(e => e.type === 'user/message' && e.data.source.kind === 'user').map(e => text(e.data))
  assert.deepEqual(inputs, expected.map(x => x[0]))
  const answers = actual.filter(e => e.type === 'assistant/message').map(e => text(e.data.message)).filter(Boolean)
  assert.deepEqual(answers, expected.map(x => x[1]))
  const markers = changes.map(e => {
    const price = actual[e.seq - 1]
    assert.equal(price.type, 'compaction/prune')
    assert(price.data.shadowedSeqs.every(s => e.sourceEventSeqs.includes(s)))
    assert(price.data.shadowedSeqs.every(s => s < e.data.source.startSeq))
    assert(actual.some(t => t.type === 'tool/result' && t.data.message.toolCallId === e.data.source.callId && !t.data.message.isError))
    return { seq: e.seq, revision: e.data.source.revision, nodes: price.data.shadowedSeqs.length, replacedEstimate: price.data.shadowedTokenCount }
  })
  assert.equal((await request('/state', undefined, false)).cache.total.reportedReadShare, null)
  const db = new DatabaseSync(join(state, 'personal.sqlite'), { readOnly: true })
  try {
    const chat = db.prepare('SELECT author,text FROM spirit_chat_message WHERE main_id=? ORDER BY cursor').all(mainId)
    assert.equal(chat.length, expected.length * 2)
    for (const [i, item] of chat.entries()) {
      assert.equal(item.author, i % 2 ? 'spirit' : 'owner')
      assert.equal(item.text, expected[Math.floor(i / 2)][i % 2])
    }
  } finally { db.close() }
  const all = totals(requests)
  const report = { flow, active: workTrial, corpus: digest(inputs), answers: digest(answers), userBytes: inputs.reduce((s,t)=> s+Buffer.byteLength(t),0),
    turns: expected.length, summaries, markers, compare, returnCost: totals(requests.slice(beforeReturn)), all,
    peak: Math.max(...requests.map(r => r.inputBytes)), last: requests.at(-1).inputBytes,
    cold: totals(requests.slice(0, 1)),
    changed: totals(requests.filter(r => ['compact-checkpoint', 'spirit-work'].includes(r.firstChange))),
    summaryTextBytes: actual.filter(e => e.type === 'compaction/summary').reduce((s,e) =>
      s + Buffer.byteLength(text({ content: e.data.summary })), 0),
    publicReplyBytes: answers.reduce((s,t) => s + Buffer.byteLength(t), 0),
    summaryInputs: totals(requests.filter(r => r.purpose === 'compaction')),
    toolCalls: actual.filter(e => e.type === 'tool/call').length,
    submittedToolArgumentBytes: actual.filter(e => e.type === 'tool/call').reduce((s, e) => s + Buffer.byteLength(e.data.arguments), 0) }
  evidence('Late cross-reference from original material and complete native transcript, without an external answer key in the adapter', report)
  writeFileSync(join(scratch, 'work.json'), JSON.stringify({ report, details, requests }, null, 2))
  await complete(mainId)
}

async function crossings({ mainId, request, inspect, stop, boot, evidence, scratch, complete, flow }) {
  let offset = 0, summaries = 0
  const log = []
  const api = (path, body) => request(path, body, false)
  const select = model => api('/model', { provider: 'spirit-fixture', model, reasoningEffort: 'low' })
  const collect = async (action, messageId) => {
    const response = await request('/prefix', { sessionId: mainId, action, messageId, from: offset })
    offset = response.next
    summaries = response.summaries
    log.push(...response.rows)
    return response.rows
  }
  const send = async (content, expected) => {
    assert(content.length <= 8000)
    const { messageId } = await api('/chat', { text: content, requestId: randomUUID() })
    const rows = await collect('read', messageId)
    assert(rows.length)
    const [owner, answer] = (await api('/chat?limit=2')).messages
    for (const r of rows) {
      if (r.purpose !== 'conversation') continue
      assert(!r.toolError, r.toolError)
      assert.equal(r.lastInput, messageId)
      assert.equal(r.inputHash, hash(content))
    }
    assert.equal(owner.source.messageId, messageId)
    assert.equal(answer.author, 'spirit')
    assert.equal(answer.text, expected)
    return { owner, answer, rows, last: rows.at(-1) }
  }
  await send('两件事分别核算。', '按册核数，补配未定。')
  const earlier = await send(weather, '雨量用毫米，测点待比较。')
  const nonce = randomUUID().replaceAll('-', '').slice(0, 16)
  const first = await send('甲册，第1张。首张编号=' + nonce + '\n' + catalogue(3), '甲册至第1张，缺页合计' +
    catalogue(3).split('\n').reduce((s, line) => s + Number(line.split('missing=')[1].split(' ')[0]), 0) + '。')
  const closed = await send('这一组已经录完，核对甲。', first.answer.text + '补配未定。')
  assert.equal(closed.last.applied.turns, 1)
  assert.equal(closed.last.nativePages, 0)
  assert.equal(closed.last.weatherPresent, true)
  assert.equal(closed.last.onSurface, 1)
  assert.equal(closed.last.latestWork, 1)
  assert.equal(summaries, 0)
  const native = (await inspect(mainId)).events
  const price = native[closed.last.applied.seq - 1].data
  const seqOf = m => native.find(e => e.type === 'user/message' && e.data.id === m.owner.source.messageId).seq
  assert(!price.shadowedSeqs.includes(seqOf(earlier)))
  assert(price.shadowedSeqs.includes(seqOf(first)))
  evidence('Model chooses an exact first message. Earlier unrelated rainfall work stays verbatim in the native request',
    { revision: 1, archivedTurns: closed.last.applied.turns, earlierTopic: closed.last.weatherPresent })
  if (flow === 'clock') {
    const clocks = native.filter(e => e.data?.source?.kind === 'time-context')
    assert(clocks.some(e => price.shadowedSeqs.includes(e.seq)))
    assert(clocks.some(e => e.seq > price.shadowedRange.end && e.seq < closed.last.applied.seq))
    assert(closed.last.timeSnapshots >= 2)
    evidence('Test-only zero interval: earlier time snapshots move only behind an actual newer clock in the open turn',
      { clocks: clocks.length, shadowedClocks: clocks.filter(e => price.shadowedSeqs.includes(e.seq)).length })
    return complete(mainId)
  }
  const rain = async base => {
    for (let batch = base; batch < base + 12; batch++) {
      const items = Array.from({ length: 112 }, (_, i) => {
        const k = batch * 112 + i
        return '测点=' + (k % 31) + ' 日期序号=' + k + ' 日降水=' + ((k * 7) % 61) + ' 高程=' + (1400 + k % 152)
      })
      await send('观测单' + batch + '\n' + items.join('\n'), '雨量记录112条，本单峰值60毫米。')
    }
  }
  const recall = async () => {
    const result = await send(revisit, '原首张编号为' + nonce + '。')
    assert.equal(result.answer.replyTo.id, first.owner.id)
    assert.equal(result.last.latestWork, 1)
    assert.equal(result.last.markers, 0)
    return result.rows
  }
  await rain(1)
  await collect('compact')
  assert.equal(summaries, 1)
  await recall()
  await select('fixture-two')
  const changed = await recall()
  assert.equal(changed[0].model, 'fixture-two')
  assert.equal(changed[0].prefixBytes, 0)
  await collect('expire')
  assert.equal((await recall())[0].prefixBytes, 0)
  evidence('The direct handoff is absent after manual compaction. Model switch and a local cold comparison recover the exact random source via the work index')
  await rain(13)
  await request('/overflow-once', { sessionId: mainId })
  const retry = await recall()
  assert.equal(summaries, 2)
  assert(retry.some(r => r.failed === 'overflow') && retry.some(r => r.purpose === 'compaction'))
  assert(retry.filter(r => r.purpose === 'conversation' && !r.failed).every(r => r.latestWork === 1))
  await stop()
  assert.equal((await boot()).mainId, mainId)
  offset = 0
  const restored = await recall()
  assert.equal(restored[0].prefixBytes, 0)
  assert.equal(summaries, 2)
  const events = (await inspect(mainId)).events
  assert.equal(events.filter(e => e.type === 'tool/call' && e.data.name === 'jingshen_work'
    && JSON.parse(e.data.arguments).action === 'resume').length, 5)
  evidence('Overflow, failed-attempt accounting and a real process restart preserve the exact citation without re-executing the work',
    { summaries, attempts: totals(log), simulatedOverflows: log.filter(r => r.failed).length, originalReads: 5 })
  writeFileSync(join(scratch, 'crossings.json'), JSON.stringify(log, null, 2))
  await complete(mainId)
}
