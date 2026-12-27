/** Isolated rc.1 Web host. Only the model is scripted. Keep plans out of
 * owner text; assertions inspect the real wire inputs, log and public chat. */
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const textOf = m => m.content.filter(p => p.type === 'text').map(p => p.text).join('')
const work = args => ({ name: 'jingshen_work', args })
const read = args => ({ name: 'jingshen_read', args })
const remember = args => ({ name: 'jingshen_memory', args })
const intention = args => ({ name: 'jingshen_intent', args })
const fixtureCall = (id, index) => 'spirit-fixture:' + id + ':' + index
const handoffs = log => log.events.filter(e => e.type === 'user/message' && e.data.source.kind === 'spirit-work')
const catalog = (collection, count) => Array.from({ length: count }, (_, i) =>
  collection + ' 书目 ' + (i + 1) + ' 实物 ' + (8 + i % 11) + ' 页，目录 ' + (8 + (i % 13)) + ' 页，架号 ' + (31 * i % 177) + '。').join('\n')

export async function verify({ mainId, state, request, inspect, stop, boot, evidence, poll, scratch, complete, web, workTrial }) {
  assert(workTrial)
  const api = (route, data) => request(route, data, false)
  const panel = () => api('/state')
  const trace = () => request('/trace')
  const chat = async () => (await api('/chat?limit=100')).messages
  const idle = () => poll(async () => (await inspect(mainId)).status === 'idle', 'main settled')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({ executablePath: process.env.SPIRIT_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true })
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN' })
    await page.goto(web())
    const launcher = page.locator('.jingshen-launcher')
    await launcher.waitFor({ timeout: 40_000 })
    const preview = page.getByRole('dialog').filter({ hasText: /Preview Notice|预览版/ })
    await preview.waitFor({ timeout: 3000 }).catch(() => {})
    if (await preview.isVisible()) await preview.getByRole('button', { name: /Continue|继续/ }).click()
    await launcher.click()
    await page.getByRole('textbox', { name: '给精神发消息' }).waitFor()
    return page
  }
  const submit = async (text, plan, page) => {
    const script = { id: randomUUID(), ...plan }
    await request('/reply-plan', { text, script })
    let accepted
    if (page) {
      await page.getByRole('textbox', { name: '给精神发消息' }).fill(text)
      const [response] = await Promise.all([
        page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/api/chat')),
        page.locator('.jingshen-send').click(),
      ])
      assert.equal(response.status(), 202)
      assert.equal(response.request().postDataJSON().text, text)
      accepted = await response.json()
    } else accepted = await api('/chat', { text, requestId: randomUUID() })
    assert.equal(accepted.accepted, true)
    return { messageId: accepted.messageId, id: script.id }
  }
  const send = async (text, calls = [], reply = '收到。', page) => {
    const { id, messageId } = await submit(text, { calls, reply }, page)
    const events = await poll(async () => {
      const log = await inspect(mainId)
      const start = log.events.findIndex(e => e.type === 'user/message' && e.data.id === messageId)
      if (log.status !== 'idle' || start < 0) return
      const end = log.events.findIndex((e, i) => i > start && e.type === 'turn/end')
      if (end >= 0) return log.events.slice(start, end + 1)
    }, 'accepted Web chat turn ' + id)
    assert.equal(events.at(-1).data.reason.kind, 'completed')
    const rows = (await trace()).trace.filter(row => row.scriptId === id && row.sessionId === mainId)
    assert(rows.length)
    assert(rows[0].inputs.some(m => m.kind === 'user' && m.id === messageId && m.text === text))
    const result = (index = 0, failure = false) => {
      const callId = fixtureCall(id, index)
      const event = events.find(e => e.type === 'tool/result' && e.data.message.toolCallId === callId)
      assert(event, 'missing native receipt for ' + calls[index].name)
      const raw = textOf(event.data.message)
      assert.equal(!!event.data.message.isError, failure, calls[index].name + ': ' + raw.slice(0, 400))
      assert(rows.some(row => row.inputs.some(m => m.role === 'tool' && m.call === callId && m.text === raw)),
        'the same native result must reach a later model step')
      return { event, raw, callId, throughSeq: event.seq }
    }
    const value = index => JSON.parse(result(index).raw)
    return { rows, value, result, events, messageId, working: rows[0].working }
  }
  try {
    const initial = await panel()
    assert.equal(initial.permissions.mode, 'ask')
    assert(initial.experimentalWorkContext.enabled)
    const firstPage = await open()
    const firstText = '借阅资格先按馆目录作暂定判断，请保留待核对处。'
    const initialReply = '先登记来源，等实物记录。'
    const initialTurn = await send(firstText, [remember({ name: '借阅资格', statement: '甲卷允许外借' }),
      intention({ statement: '待原件复核甲卷', reason: '目录不完整', state: 'waiting' })], initialReply, firstPage)
    const premise = initialTurn.value(0).memory, intent = initialTurn.value(1).intent
    assert.equal(intent.state, 'waiting')
    await firstPage.getByText(initialReply, { exact: true }).waitFor()
    await firstPage.close()
    const dependent = (await send('登记基于资格的判断。', [remember({
      name: '办理手续', statement: '可直接登记外借', basis: [premise.id],
    })])).value().memory
    const before = await send('办理手续的暂定条件呢？')
    assert.equal(before.working.recollection[dependent.id].premises[0].statement, premise.statement)
    evidence('Chromium fish input, native intent, provisional memory and dependent proposition reach the same main session',
      { browser: browser.version(), intentRevision: intent.revision })

    const file = join((await inspect(mainId)).header.cwd, 'catalog-' + randomUUID() + '.txt')
    const tail = 'TAIL-' + randomBytes(8).toString('hex')
    writeFileSync(file, Array.from({ length: 120 }, (_, i) =>
      'item=' + i + ' inventory=' + (i * 41) + ' shelf=' + (i % 10) + ' expected=' + (i % 13) + ' actual=' + (i % 11)).join('\n') + '\n' + tail, { flag: 'wx' })
    const record = '存档编号-' + randomBytes(5).toString('hex')
    const sourceText = catalog('甲', 170) + '\n' + record
    const fileTurn = await send(sourceText, [{ name: 'read', args: { file_path: file } }], '末条编号已在本地读到。')
    const fileResult = fileTurn.result(), offset = fileResult.raw.indexOf(tail)
    assert(offset > 4000, 'the receipt tail must exceed trace preexisting per-event limit')
    const source = (await chat()).find(m => m.source.messageId === fileTurn.messageId)
    assert.equal(source.text, sourceText)
    const selection = [
      { messageId: source.id, offset: sourceText.indexOf(record), size: record.length },
      { throughSeq: fileResult.throughSeq, callId: fileResult.callId, offset, size: tail.length },
    ]
    const transition = { action: 'transition', expectedRevision: 0, subject: '核对甲卷',
      account: '甲卷以本地清单尾号对照存档编号，借阅资格仍待核实。', materials: selection, intent: { id: intent.id, revision: 1 } }
    const ownerRequest = '先交接甲卷，再委派乙卷等待缺页记录，不要代填。'
    const first = await send(ownerRequest, [work(transition), { name: 'jingshen_start', args: { title: '核对乙卷缺页' } }])
    const transfer = first.value(), task = first.value(1).task
    assert(transfer.applied && transfer.revision === 1 && transfer.beforeTokens > transfer.afterTokens)
    const projected = first.rows.at(-1).inputs
    assert(!projected.some(m => m.id === fileTurn.messageId))
    assert(!projected.some(m => m.call === fileResult.callId))
    const notice = projected.find(m => m.kind === 'spirit-work')
    assert(notice?.text.includes(record) && notice.text.includes(tail))
    const waiting = await poll(async () => {
      const current = (await panel()).tasks.find(t => t.id === task.id)
      if (current?.assignments.at(-1)?.report?.state === 'waiting') return current
    }, 'real delegated ticket remains open after its idle turn')
    assert.equal(waiting.ended, undefined)
    assert.equal(waiting.experience.source.text, ownerRequest)
    assert.equal(waiting.experience.source.id, first.messageId)
    assert(!waiting.experience.source.text.includes(record))
    assert.equal((await inspect(waiting.sessionId)).status, 'idle')
    assert(!(await request('/roster?sessionId=' + encodeURIComponent(waiting.sessionId))).tools.includes('jingshen_work'))
    evidence('A real file tail and original message cross the first transfer. A later tool step in that turn takes only the actual owner request',
      { revision: transfer.revision, seq: transfer.seq, toolOffset: offset, receiptLength: fileResult.raw.length, pending: task.id })

    const fixed = await api('/memory', { id: premise.id, action: 'correct', correction: { statement: '甲卷只可在馆内查阅' } })
    const revised = await send('办理手续现在还成立吗？')
    const checkCurrent = view => {
      assert.equal(view.recollection[fixed.id]?.statement, fixed.statement)
      assert.equal(view.recollection[dependent.id].usable, false)
      assert.deepEqual(view.recollection[dependent.id].blockedBy, [premise.id])
      assert(!JSON.stringify(view.recollection).includes(premise.statement))
      assert(!JSON.stringify(view.recollection).includes(dependent.statement))
      const openTask = view.pendingWork.items.find(t => t.id === task.id)
      assert.equal(openTask?.lastReport?.state, 'waiting')
      assert.equal(openTask.stage, 'idle')
    }
    checkCurrent(revised.working)
    const secondText = catalog('丙', 120) + '\n丙卷只有目录。'
    const third = await send(secondText)
    const thirdSource = (await chat()).find(m => m.source.messageId === third.messageId)
    const secondPlan = { action: 'transition', expectedRevision: 1, subject: '对照丙卷',
      account: '丙卷仅列目录。甲卷的借阅前提已经纠正，乙卷核对尚在等待。', materials: [
        { messageId: thirdSource.id, offset: secondText.indexOf('丙卷只有目录') },
      ] }
    const second = (await send('把丙卷和待核对处留给后面。', [work(secondPlan)])).value()
    assert(second.applied && second.revision === 2)
    const indexed = (await send('看看较近的一次交接。', [work({ action: 'index' })])).value()
    assert.equal(indexed.previousSeq, transfer.seq)
    assert.equal(indexed.seq, second.seq)
    assert.equal(indexed.originals, undefined)
    evidence('The live correction blocks the prior dependent claim. Another handoff points back to the first without nesting its contents',
      { revision: second.revision, seq: second.seq, previousSeq: indexed.previousSeq })

    const denied = (await send('试读没有提供的补页。', [{ name: 'read', args: { file_path: file + '.missing' } }], '补页不存在。')).result(0, true)
    const refusal = (await send('上一段能直接交接吗？', [work({ ...secondPlan, expectedRevision: 2 })])).result(0, true)
    assert.match(refusal.raw, /未转换工作段/)
    assert.equal(handoffs(await inspect(mainId)).length, 2)
    const errorRead = read({ action: 'material', throughSeq: denied.throughSeq, callId: denied.callId })
    const errorPage = (await send('回看补页检查时的错误。', [errorRead])).value()
    assert.equal(errorPage.status, 'error')
    assert.equal(errorPage.text, denied.raw)
    const mismatch = (await send('检查不匹配的旧回执。', [read({ action: 'material', throughSeq: denied.throughSeq, callId: fileResult.callId })])).result(0, true)
    assert.match(mismatch.raw, /配对/)
    evidence('A native missing-file result blocks an unsafe transfer. Reading it preserves the actual error and mismatched calls are rejected')

    const due = Date.now() + 5000, expires = due + 850
    const timed = await send('保留两个有时效的复查机会。', [expires, due + 120000].map((until, i) => intention({
      statement: '复查时限 ' + i, state: 'waiting', reason: '等候馆藏变更',
      revisit: { at: new Date(due).toISOString(), expiresAt: new Date(until).toISOString() },
    })))
    const expired = timed.value(0).intent, stillDue = timed.value(1).intent
    const queued = (await panel()).revisits.filter(r => [expired.id, stillDue.id].includes(r.intentId))
    assert.deepEqual(queued.map(r => r.state), ['waiting', 'waiting'])
    writeFileSync(join(scratch, 'recovery-before.json'), JSON.stringify({ main: await inspect(mainId), state: await panel(), trace: await trace() }))
    await stop()
    assert(Date.now() < due, 'the isolated host must be offline before both deadlines')
    await delay(expires + 180 - Date.now())
    assert.equal((await boot()).mainId, mainId)
    const recovery = await poll(async () => {
      const s = await panel()
      if (s.revisits.some(r => r.intentId === stillDue.id && r.state === 'fired')
        && s.revisits.some(r => r.intentId === expired.id && r.state === 'expired')) return s
    }, 'new process settles only eligible revisits')
    const invalid = recovery.revisits.find(r => r.intentId === expired.id)
    assert(!invalid.opportunityId)
    const live = recovery.revisits.find(r => r.intentId === stillDue.id)
    const wake = await poll(async () => (await trace()).trace.find(row => row.opportunityId === live.opportunityId), 'autonomous native step after restart')
    assert.equal(wake.working.workIndex.revision, 2)
    assert.deepEqual(wake.working.workIndex.recent.map(entry => entry.seq), [second.seq, transfer.seq])
    checkCurrent(wake.working)
    assert.equal(wake.inputs.findLast(m => ['user', 'spirit'].includes(m.kind)).kind, 'spirit')
    await idle()
    assert(!(await inspect(mainId)).events.slice(timed.events.at(-1).seq + 1).some(e => e.type === 'user/message' && e.data.source.kind === 'user'))
    evidence('Across a process outage only the live revisit wakes the model. It receives both handoffs without any new owner message',
      { expired: invalid.state, dispatched: live.state, revision: wake.working.workIndex.revision })

    const resumedPage = await open()
    const resumed = await send('按交接恢复甲卷的依据，再看办理手续。', [work({ action: 'resume', seq: indexed.previousSeq })],
      '甲卷旧依据已取回，乙卷仍待核对。', resumedPage)
    await resumedPage.getByText('甲卷旧依据已取回，乙卷仍待核对。', { exact: true }).waitFor()
    await resumedPage.locator('.jingshen-window').screenshot({ path: join(scratch, 'recovery-web.png') })
    await resumedPage.close()
    checkCurrent(resumed.working)
    const old = resumed.value()
    assert(old.historical && old.intentCurrent && old.seq === transfer.seq)
    assert.deepEqual(old.originals.map(item => item.text), [record, tail])
    const search = (await send('找出旧清单的原始话语。', [read({ action: 'chat', query: record })])).value()
    const hit = search.items.find(item => item.id === source.id)
    assert.equal(hit.matchOffset, sourceText.indexOf(record))
    const original = (await send('按返回位置读取原件。', [read({ action: 'material', messageId: hit.id,
      offset: hit.matchOffset, size: record.length })])).value()
    assert.equal(original.text, record)
    assert.equal(original.author, 'owner')
    assert.equal(original.historical, true)
    assert.equal((await send('重启后再读同一错误。', [errorRead])).value().status, 'error')
    evidence('The reopened Web chat loads the earlier handoff by its link, verifies both originals and finds the prior owner text by literal match')

    const changed = (await send('放下甲卷复查意向。', [intention({ id: intent.id, expectedRevision: intent.revision,
      statement: intent.statement, state: 'cancelled', reason: '不再需要核对甲卷' })])).value().intent
    assert.equal(changed.state, 'cancelled')
    const stale = await send('这次旧交接是否还有效？', [work({ action: 'resume', seq: transfer.seq })])
    assert.equal(stale.working.workIndex.recent.find(r => r.seq === transfer.seq).intentCurrent, false)
    assert.equal(stale.value().intentCurrent, false)
    assert.equal(stale.value().originals, undefined)
    assert(!stale.working.activeIntents.some(item => item.id === intent.id))
    const invalidPlan = (await send('尝试再次使用原来的意向版本。', [work({ ...transition, expectedRevision: 2 })])).result(0, true)
    assert.match(invalidPlan.raw, /意向已改变或结束/)
    assert.equal(handoffs(await inspect(mainId)).length, 2)
    checkCurrent(stale.working)
    evidence('Intent cancellation leaves its record auditable, suppresses automatic material reuse, and preserves the independent unfinished task')

    const sessions = (await request('/sessions')).items.length
    const approval = await submit('为整理补页另开隔离会话。', { calls: [{ name: 'jingshen_sessions', args: {
      action: 'create', title: '不能在旧授权下建立', cwd: join(state, 'revoked'), reason: '核对补页',
    } }] })
    const pending = await poll(async () => (await trace()).pending.find(row => row.callId === fixtureCall(approval.id, 0)), 'real native approval pending')
    await api('/permissions', { mode: 'full' })
    await api('/permissions', { mode: 'ask' })
    await idle()
    assert(!(await trace()).pending.some(row => row.callId === fixtureCall(approval.id, 0)))
    assert.equal((await request('/sessions')).items.length, sessions)
    const revoked = await inspect(mainId)
    assert.equal(revoked.permissionPreset, 'workspace-write')
    const asked = revoked.events.find(e => e.type === 'approval/asked' && e.data.callId === pending.callId)
    assert(asked)
    assert.equal(revoked.events.find(e => e.type === 'approval/decided' && e.data.id === asked.data.id)?.data.outcome, 'cancelled')
    assert(revoked.events.find(e => e.type === 'tool/result' && e.data.message.toolCallId === pending.callId)?.data.message.isError)
    evidence('Changing owner permission cancels an outstanding native approval without creating its proposed session')

    const never = 'CANCELLED-' + randomUUID()
    const active = await submit('回看丙卷后再回答。', { calls: [work({ action: 'resume', seq: second.seq })], hold: true, reply: never })
    await poll(async () => (await trace()).held.includes(active.id), 'held provider step after reading the second handoff')
    await api('/control', { action: 'stop' })
    await idle()
    assert.equal((await request('/release-stream', { scriptId: active.id })).released, false)
    assert.equal((await panel()).tasks.find(t => t.id === task.id).ended.outcome, 'stopped')
    assert(!(await chat()).some(m => m.text.includes(never)))
    await api('/control', { action: 'resume' })
    const after = await send('继续交谈，核对还有没有未完成的委派。')
    assert(!after.working.pendingWork?.items.some(t => t.id === task.id))
    assert.equal(after.working.workIndex.revision, 2)
    assert.equal((await panel()).tasks.find(t => t.id === task.id).ended.by, 'human')
    assert(!(await chat()).some(m => m.text.includes(never)))
    assert.equal((await inspect(mainId)).events.filter(e => e.type === 'tool/call' && e.data.name === 'read').length, 2)
    evidence('Real owner stop interrupts a post-resume stream, stops the pending worker, suppresses the draft, and does not rerun either file read')
    await complete(mainId, waiting.sessionId)
  } finally { await browser.close() }
}
