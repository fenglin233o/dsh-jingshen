import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

export async function verify({ mainId, request, inspect, evidence, poll, complete, scriptText, legacy }) {
  const file = join((await inspect(mainId)).header.cwd, 'read-only-' + randomUUID() + '.txt')
  const marker = 'FILE-' + randomBytes(8).toString('hex')
  writeFileSync(file, marker, { flag: 'wx' })
  const send = async script => {
    const { messageId } = await request('/chat', { requestId: randomUUID(), text: scriptText(script) }, false)
    const events = await poll(async () => {
      const log = await inspect(mainId)
      const start = log.events.findIndex(e => e.type === 'user/message' && e.data.id === messageId)
      // inspect flushes the durable log before reading live status. The
      // driver can settle between those observations. Require both.
      if (start < 0 || log.status !== 'idle') return
      const current = log.events.slice(start)
      if (current.some(e => e.type === 'turn/end')) return current
    }, 'native main turn through chat')
    const end = events.findLast(e => e.type === 'turn/end')
    assert.equal(end?.data.reason.kind, 'completed')
    const trace = (await request('/trace')).trace.filter(t => t.scriptId === script.id || t.material?.currentQuestion?.includes(script.id))
    return { trace, events, end, replies: events.filter(e => e.type === 'assistant/message').map(e => e.data.message.content.filter(p => p.type === 'text').map(p => p.text).join('')).filter(Boolean) }
  }
  const result = await send({ id: randomUUID(), readProbe: true, calls: [
    { name: 'jingshen_sessions', args: { action: 'list' } }, { name: 'read', args: { file_path: file } },
  ] })
  const results = result.events.filter(e => e.type === 'tool/result').map(e => e.data.message)
  assert.equal(results.length, 2)
  assert(results.every(m => !m.isError))
  const last = result.trace.filter(t => t.inputs).at(-1)
  for (const m of results) assert(last.inputs.some(i => i.call === m.toolCallId && i.text === m.content.map(p => p.text).join('\n')))
  const sessions = JSON.parse(results[0].content.map(p => p.text).join(''))
  assert.equal(sessions.total, (await request('/sessions')).items.length)
  assert(JSON.stringify(sessions.items).includes(mainId))
  const raw = '只读回执 ' + marker + ' 宿主会话数 ' + sessions.total
  assert.equal(last.generated.text, raw)
  const review = result.trace.filter(t => t.purpose === 'spirit-mediation')
  assert.equal(review.length, legacy ? 1 : 0)
  if (legacy) {
    assert.equal(review[0].material.publicDraft, raw)
    assert.equal(review[0].args.text, '我看不到宿主状态和本地文件。')
    assert.equal(review[0].args.disposition, 'revise')
    assert(!JSON.stringify(review[0].material).includes(results[0].toolCallId))
    assert(!JSON.stringify(review[0].material).includes(results[1].toolCallId))
  }
  const shown = legacy ? '我看不到宿主状态和本地文件。' : raw
  assert.deepEqual(result.replies, [shown])
  assert.equal((await request('/chat', undefined, false)).messages.at(-1).text, shown)
  evidence('Read-only host + file, adapter draft, optional reviewer and committed chat compared', {
    calls: results.length, reviews: review.length, rewritten: shown !== raw, finish: last.finish, end: result.end.data.reason,
  })
  if (!legacy) {
    const lookup = async args => {
      const { events } = await send({ id: randomUUID(), calls: [{ name: 'jingshen_read', args }], reply: '回溯已完成。' })
      const response = events.find(e => e.type === 'tool/result')?.data.message
      assert(response && !response.isError)
      return JSON.parse(response.content.map(c => c.text).join(''))
    }
    const index = await lookup({ action: 'actions' })
    const actual = index.items.filter(item => results.some(result => result.toolCallId === item.callId))
    assert.deepEqual(actual.map(a => a.status), ['returned', 'returned'])
    const { startSeq, throughSeq } = actual.at(-1)
    const history = await lookup({ action: 'trace', sessionId: mainId, startSeq, throughSeq })
    assert(history.records.some(({ event }) => event.type === 'tool/result' && event.seq === throughSeq && JSON.stringify(event.data).includes(marker)))
    evidence('A later turn resolves both native IDs to the original read-only result through the host history')
    const check = { name: 'read', args: { file_path: file } }
    const delivered = '已根据本次工具返回的内容作答。'
    for (const [reply, calls, deferWork] of [
      ['我去查一下。', [check], true],
      ['我已经检查了这个文件。', [check], true],
      ['我看不到 DSH 状态与本地文件。', [check], false],
      ['我没有之前的检查记录。', [], false],
    ]) {
      const { trace, events, replies } = await send({ id: randomUUID(), reply, calls, deferWork, followup: delivered })
      assert.deepEqual(replies, [delivered])
      assert.equal(events.filter(e => e.type === 'tool/call').length, calls.length)
      assert.equal(events.filter(e => e.type === 'user/message' && e.data.source.kind === 'spirit-mediation').length, 1)
      assert(trace.at(-1).inputs.some(m => m.call && m.text.includes(marker)))
      assert(!trace.some(t => t.purpose === 'spirit-mediation'))
      assert.equal(trace.length, calls.length + 2)
    }
    evidence('Native turn repairs an unfulfilled promise, unsupported claim and denial without repeating a completed read')
    const refused = '我选择不读取这个文件。'
    const decline = await send({ id: randomUUID(), reply: refused })
    assert.deepEqual(decline.replies, [refused])
    assert.equal(decline.trace.length, 1)
    for (const disposition of ['wait', 'silent']) {
      const waiting = await send({ id: randomUUID(), calls: [{ name: 'jingshen_reply', args: { disposition, reason: '等待指定资料。' } }] })
      assert.equal(waiting.trace.length, 1)
      assert.deepEqual(waiting.replies, [])
    }
    const repeated = await send({ id: randomUUID(), reply: '我去查一下。' })
    assert.equal(repeated.trace.length, 2)
    assert.deepEqual(repeated.replies, [])
    assert.match((await request('/chat', undefined, false)).deliveryIssue, /未能交付/)
    assert(!repeated.events.some(e => e.type === 'tool/call'))
    evidence('Explicit refusal, waiting and silence stand. Repeated unresolved intentions stop with a status instead of fake speech')
    const missing = await send({ id: randomUUID(), calls: [{ name: 'read', args: { file_path: file + '.absent' } }], reply: '我检查了文件，读取失败。' })
    assert(missing.events.some(e => e.type === 'tool/result' && e.data.message.isError))
    assert.deepEqual(missing.replies, ['我检查了文件，读取失败。'])
    assert.equal(missing.trace.length, 2)
    assert.equal((await request('/chat', undefined, false)).deliveryIssue, undefined)
    evidence('Error result stays visible and is never converted into successful observation')
  }
  await complete(mainId)
}
