/** Real 0.4.0-rc.1 Web entry, mobile touch events, native tool loop and restart.
 * Only generation is scripted. No external messages, accounts or deployments. */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const button = (view, name) => view.getByRole('button', { name, exact: true })
const menu = page => page.getByRole('menu', { name: '消息操作' })
const choice = (page, name) => menu(page).getByRole('menuitem', { name, exact: true })
const reaction = (page, name) => menu(page).getByRole('menuitemcheckbox', { name, exact: true })
const article = (page, id) => page.locator(`.jingshen-message[data-message-id="${id}"]`)
const body = (page, id) => article(page, id).locator('.jingshen-message-text')
const quote = (page, id) => article(page, id).locator('.jingshen-quote')
const editor = page => page.getByRole('textbox', { name: '给精神发消息' })
const preview = page => page.locator('.jingshen-reply-preview .jingshen-quote')
const say = (text, replyTo) => ({ name: 'jingshen_say', args: { text, replyTo } })
const speak = (text, replyTo) => ({ name: 'jingshen_reply', args: { disposition: 'speak', text, replyTo } })
const respond = (messageId, emoji) => ({ name: 'jingshen_react', args: { messageId, emoji } })
const read = messageId => ({ name: 'jingshen_read', args: { action: 'chat', messageId } })
const dialogue = row => row.inputs.filter(input => input.kind === 'spirit-dialog').map(input =>
  JSON.parse(input.text.slice(input.text.indexOf('{'))))

export async function verify({ mainId, request, inspect, stop, boot, evidence, poll, scratch, complete, web, legacy }) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({ executablePath: process.env.SPIRIT_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true })
  const errors = [], views = []
  const chat = (query = '') => request('/chat' + query, undefined, false)
  const messages = async () => (await chat('?limit=100')).messages
  const find = async text => poll(async () => (await messages()).find(m => m.text === text), 'public message ' + text, 12_000)
  const idle = () => poll(async () => (await inspect(mainId)).status === 'idle', 'native idle after public delivery')
  const plan = async (text, options) => {
    const script = { id: randomUUID(), ...options }
    await request('/reply-plan', { text, script })
    return script.id
  }
  const capture = (page, name) => page.locator('.jingshen-window').screenshot({ path: join(scratch, name + '.png') })
  const open = async (touch = false) => {
    const page = await browser.newPage({ locale: 'zh-CN', ...(touch
      ? { viewport: { width: 340, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 900 } }) })
    views.push(page)
    page.setDefaultTimeout(12_000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', item => { if (item.type() === 'error' && item.text().includes('slot entry crashed')) errors.push(item.text()) })
    await page.goto(web())
    const launcher = page.locator('.jingshen-launcher')
    await launcher.waitFor({ timeout: 40_000 })
    const notice = page.getByRole('dialog').filter({ hasText: /Preview Notice|预览版/ })
    if (views.length === 1) await notice.getByRole('button', { name: /Continue|继续/ }).click({ timeout: 30_000 })
    await launcher.click()
    await editor(page).waitFor()
    await poll(() => editor(page).isEnabled(), 'main chat connected')
    return page
  }
  const send = async (page, text, replyTo) => {
    await editor(page).fill(text)
    const [result] = await Promise.all([
      page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/api/chat')),
      button(page.locator('.jingshen-window'), '发送消息').click(),
    ])
    const input = result.request().postDataJSON()
    assert.equal(input.text, text)
    assert.equal(input.replyTo, replyTo, 'user reply must address the chosen message')
    assert.equal(result.status(), 202)
    const receipt = await result.json()
    assert.equal(receipt.accepted, true)
    const item = await find(text)
    assert.equal(item.source.messageId, receipt.messageId)
    assert.equal(item.replyTo?.id, replyTo)
    await article(page, item.id).waitFor()
    assert.equal(await editor(page).inputValue(), '')
    return item
  }
  const rightClick = (page, id) => body(page, id).click({ button: 'right' })
  const jump = async (page, item, target) => {
    const card = quote(page, item.id)
    assert.equal(await card.getAttribute('data-reply-to'), target.id)
    assert((await card.textContent()).includes(target.text))
    await card.click()
    const anchor = article(page, target.id)
    await poll(() => anchor.evaluate(node => {
      const bounds = node.getBoundingClientRect(), viewport = node.closest('.jingshen-transcript').getBoundingClientRect()
      return document.activeElement === node && !!node.dataset.located
        && bounds.bottom > viewport.top && bounds.top < viewport.bottom
    }), 'exact original message focused and visible')
    assert.equal(await body(page, target.id).textContent(), target.text)
  }
  try {
    const desktop = await open()
    const firstText = '第一晚，想住在灯塔旁边。', secondText = '第二天一早，能去海边看日出吗？'
    if (legacy) {
      const old = await send(desktop, firstText)
      await idle()
      await article(desktop, old.id).locator('.jingshen-bubble').click({ button: 'right' })
      assert.equal(await menu(desktop).count(), 0)
      assert.equal((await chat()).reactionCursor, undefined)
      await capture(desktop, 'legacy-chat')
      evidence('0.5.2 receives ordinary messages at the same Web entry without reply menu or reaction feed')
      return await complete(mainId)
    }

    const held = await plan(firstText, { hold: true, reply: '我也喜欢灯塔。' })
    const first = await send(desktop, firstText)
    await poll(async () => (await request('/trace')).held.includes(held), 'uncompleted provider stream')
    assert.equal((await messages()).filter(m => m.author === 'spirit').length, 0)
    const second = await send(desktop, secondText)
    assert.equal(second.replyTo, undefined)
    assert.equal((await request('/release-stream', { scriptId: held })).released, true)
    await idle()
    const prompt = '还有时间的话，一起散步吧。'
    const dawn = '可以，日出前沿着木栈道走过去。', night = '第一晚就住在灯塔边，听海浪。', direct = '散步也好。'
    // The adapter must resolve these addresses from ownerInputs in its actual
    // native request. The plan knows the order, never the database IDs.
    const multi = await plan(prompt, { calls: [
      respond('$owner:0', '❤️'), say(dawn, '$owner:1'), say(night, '$owner:0'), speak(direct),
    ] })
    const latest = await send(desktop, prompt)
    const sunrise = await find(dawn), lighthouse = await find(night), ordinary = await find(direct)
    await idle()
    assert.deepEqual([sunrise, lighthouse, ordinary].map(row => [row.source.kind, row.replyTo?.id]),
      [['say', second.id], ['say', first.id], ['native', undefined]])
    assert.equal(new Set([sunrise.id, lighthouse.id, ordinary.id]).size, 3)
    assert(sunrise.cursor < lighthouse.cursor && lighthouse.cursor < ordinary.cursor)
    const native = (await request('/trace')).trace.find(row => row.scriptId === multi)
    assert(native.tools.includes('jingshen_react') && native.tools.includes('jingshen_reply') && native.tools.includes('jingshen_say'))
    const available = dialogue(native).flatMap(packet => packet.ownerInputs ?? [])
    for (const row of [first, second, latest]) assert(available.some(input => input.id === row.id && !input.replyTo))
    await article(desktop, ordinary.id).waitFor()
    await jump(desktop, sunrise, second)
    await jump(desktop, lighthouse, first)
    await capture(desktop, 'desktop-target')
    evidence('Two owner posts across an active stream can receive two differently targeted say messages and a separate ordinary delivery',
      { browser: browser.version(), orderedTargets: [second.id, first.id], ordinaryId: ordinary.id })

    await body(desktop, lighthouse.id).dblclick()
    assert(await desktop.evaluate(() => !!window.getSelection().toString()))
    await rightClick(desktop, lighthouse.id)
    assert.equal(await menu(desktop).count(), 0, 'native selected text retains its context menu')
    await desktop.evaluate(() => window.getSelection().removeAllRanges())
    const more = button(article(desktop, lighthouse.id), '消息操作')
    await more.focus()
    await desktop.keyboard.press('Shift+F10')
    assert(await choice(desktop, '回复').evaluate(node => document.activeElement === node))
    await desktop.keyboard.press('ArrowRight')
    assert(await choice(desktop, '复制').evaluate(node => document.activeElement === node))
    await desktop.keyboard.press('Escape')
    assert(await more.evaluate(node => document.activeElement === node))
    await desktop.keyboard.press('Enter')
    await desktop.keyboard.press('Enter')
    assert.equal(await preview(desktop).getAttribute('data-reply-to'), lighthouse.id)
    assert(await editor(desktop).evaluate(node => document.activeElement === node))
    await editor(desktop).fill('已经有的草稿')
    await button(desktop, '取消回复').click()
    assert.equal(await preview(desktop).count(), 0)
    assert.equal(await editor(desktop).inputValue(), '已经有的草稿')

    await rightClick(desktop, sunrise.id)
    await capture(desktop, 'desktop-menu')
    await choice(desktop, '回复').click()
    assert.equal(await preview(desktop).getAttribute('data-reply-to'), sunrise.id)
    await capture(desktop, 'desktop-preview')
    const timing = '我想提前十分钟到。', directed = '住处和海边相隔不远。'
    const alias = await plan(timing, { calls: [speak(directed, first.id)] })
    const early = await send(desktop, timing, sunrise.id)
    const distance = await find(directed)
    assert.equal(distance.replyTo?.id, first.id)
    await idle()
    await jump(desktop, early, sunrise)
    await jump(desktop, distance, first)
    const trace = (await request('/trace')).trace.find(row => row.scriptId === alias)
    const selected = dialogue(trace).flatMap(packet => packet.ownerInputs ?? []).find(input => input.id === early.id)
    assert.equal(selected.replyTo.id, sunrise.id)
    assert.equal(selected.replyTo.text, dawn)
    assert.equal(selected.replyTo.author, 'spirit')
    assert.equal(selected.replyTo.source.sessionId, mainId)
    assert.equal(trace.inputs.filter(i => i.kind === 'user' && i.text === timing).length, 1)
    assert.equal(trace.inputs.filter(i => i.kind === 'user' && i.text.includes(dawn)).length, 0)
    evidence('Desktop right click, keyboard navigation, selection, cancellation, native directed reply and real owner input with a separate typed reference')

    const mobile = await open(true)
    const cdp = await mobile.context().newCDPSession(mobile)
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type,
      touchPoints: x === undefined ? [] : [{ x: Math.round(x), y: Math.round(y), id: 1 }] })
    const center = async node => {
      await node.evaluate(element => {
        element.scrollIntoView({ block: 'center' })
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))
      })
      const rect = await node.boundingBox()
      assert(rect)
      return [rect.x + rect.width / 2, rect.y + rect.height / 2]
    }
    const hold = async node => {
      const [x, y] = await center(node)
      await touch('touchStart', x, y)
      try {
        await menu(mobile).waitFor({ timeout: 2000 })
        assert(await menu(mobile).evaluate(node => {
          const b = node.getBoundingClientRect()
          return b.x >= 0 && b.y >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && node.scrollWidth <= node.clientWidth
        }))
        await mobile.waitForTimeout(260)
      } finally { await touch('touchEnd') }
      await choice(mobile, '回复').waitFor()
    }
    const scroll = mobile.locator('.jingshen-transcript')
    const [x, y] = await center(body(mobile, lighthouse.id))
    const before = await scroll.evaluate(node => node.scrollTop)
    await touch('touchStart', x, y)
    await touch('touchMove', x, y - 28)
    await touch('touchMove', x, y - 92)
    await mobile.waitForTimeout(560)
    assert.equal(await menu(mobile).count(), 0)
    await touch('touchEnd')
    assert.notEqual(await scroll.evaluate(node => node.scrollTop), before)
    await hold(body(mobile, distance.id))
    await choice(mobile, '选择文字').tap()
    assert.equal(await mobile.evaluate(() => window.getSelection().toString()), directed)
    await mobile.locator('.jingshen-header h1').tap()
    await hold(quote(mobile, distance.id))
    assert.equal(await article(mobile, first.id).getAttribute('data-located'), null, 'lifting over a nested quote must not navigate')
    await capture(mobile, 'mobile-menu')
    await choice(mobile, '回复').tap()
    assert.equal(await preview(mobile).getAttribute('data-reply-to'), distance.id)
    const meet = '那就在路口碰面。', answer = '好，提前十分钟到路口。'
    await plan(meet, { calls: [speak(answer, early.id)] })
    await editor(mobile).fill(meet)
    await capture(mobile, 'mobile-preview')
    const meeting = await send(mobile, meet, distance.id)
    const agreed = await find(answer)
    await idle()
    assert.equal(agreed.replyTo.id, early.id)
    await jump(mobile, meeting, distance)
    await jump(mobile, agreed, early)
    await jump(mobile, early, sunrise)
    await jump(mobile, sunrise, second)
    assert(await mobile.locator('.jingshen-window').evaluate(node => node.scrollWidth <= node.clientWidth))
    assert(await scroll.evaluate(node => node.scrollWidth <= node.clientWidth))
    evidence('Chromium mobile 340px touch hold opens the individual message menu before release, scrolling cancels, selection and chained replies work')

    await mobile.setViewportSize({ width: 320, height: 640 })
    const details = '路书编号 ' + 'level-'.repeat(50) + 'A'
    const route = await send(mobile, details)
    await idle()
    await hold(body(mobile, route.id))
    await choice(mobile, '回复').tap()
    assert.equal(await preview(mobile).getAttribute('data-reply-to'), route.id)
    assert(await preview(mobile).locator('span').evaluate(node => node.scrollWidth > node.clientWidth))
    assert(await mobile.locator('.jingshen-window').evaluate(node => node.scrollWidth <= node.clientWidth))
    assert(await scroll.evaluate(node => node.scrollWidth <= node.clientWidth))
    await button(mobile, '取消回复').tap()
    assert.equal(await preview(mobile).count(), 0)
    await mobile.setViewportSize({ width: 340, height: 740 })
    evidence('320px layout keeps a long reference inside the composer and a tap cancels the selection')

    const beforeReact = (await chat()).cursor
    const ownerChip = page => article(page, first.id).locator('[data-by=owner]')
    const spiritChip = page => article(page, first.id).locator('[data-by=spirit]')
    await hold(body(mobile, first.id))
    await reaction(mobile, '回应 👍').tap()
    await ownerChip(desktop).waitFor()
    assert.equal(await ownerChip(desktop).textContent(), '我 👍')
    assert.equal(await spiritChip(desktop).textContent(), '精神 ❤️')
    await capture(mobile, 'mobile-reactions')
    await ownerChip(desktop).click()
    await ownerChip(mobile).waitFor({ state: 'detached' })
    assert.equal(await spiritChip(mobile).textContent(), '精神 ❤️')
    await rightClick(desktop, first.id)
    await reaction(desktop, '回应 😄').click()
    await ownerChip(mobile).waitFor()
    assert.equal(await ownerChip(mobile).textContent(), '我 😄')
    assert.equal((await chat()).cursor, beforeReact)
    const change = '谢谢，明天见。'
    const withdraw = await plan(change, { calls: [respond(first.id, null)], reply: '明天见。' })
    await send(mobile, change)
    await find('明天见。')
    await idle()
    await spiritChip(desktop).waitFor({ state: 'detached' })
    assert.equal(await ownerChip(desktop).textContent(), '我 😄')
    const seen = dialogue((await request('/trace')).trace.find(row => row.scriptId === withdraw))
    assert(seen.some(packet => packet.reactions?.some(row => row.id === first.id && row.reactions.some(r => r.author === 'owner' && r.emoji === '😄'))))
    evidence('Both authors set and withdraw their own reaction. Two clients refresh without new message IDs and native input receives the update')
    await rightClick(desktop, lighthouse.id)
    await choice(desktop, '回复').click()
    const staged = '我会带一盏小灯。', whileAway = '路上可能有雾。', update = '那就沿原路回来。'
    await editor(desktop).fill(staged)
    await desktop.context().setOffline(true)
    await poll(() => editor(desktop).isDisabled(), 'desktop detects its connection loss')
    await plan(whileAway, { calls: [speak(update, meeting.id)] })
    await send(mobile, whileAway)
    const delayed = await find(update)
    await idle()
    assert.equal(await article(desktop, delayed.id).count(), 0)
    await desktop.context().setOffline(false)
    await article(desktop, delayed.id).waitFor()
    assert.equal(await quote(desktop, delayed.id).getAttribute('data-reply-to'), meeting.id)
    assert.equal(await editor(desktop).inputValue(), staged)
    assert.equal(await preview(desktop).getAttribute('data-reply-to'), lighthouse.id)
    await send(desktop, staged, lighthouse.id)
    await idle()
    assert.equal(await article(desktop, delayed.id).count(), 1)
    evidence('An offline desktop reconnects to later messages without duplicating them or rebinding the pending reply to the newest post')
    await mobile.close()

    // Make the first message older than a fresh Web page, then compact with a
    // deliberately content-free summary. The script cannot restore the quote.
    for (let i = 1; i <= 18; i++) {
      const text = '沿途的第' + i + '站。'
      const receipt = await request('/chat', { requestId: randomUUID(), text }, false)
      assert(receipt.accepted)
      await idle()
    }
    assert((await chat()).hasMore)
    const nextText = '这条安排继续保留。', nextAnswer = '好，还是灯塔边。'
    await plan(nextText, { calls: [read(first.id), speak(nextAnswer, first.id)] })
    await rightClick(desktop, first.id)
    await choice(desktop, '回复').click()
    const remember = await send(desktop, nextText, first.id)
    const kept = await find(nextAnswer)
    await idle()
    const compactText = '另开一天的行程。'
    await request('/overflow-once', { sessionId: mainId })
    await plan(compactText, { reply: '继续下一天。' })
    await send(desktop, compactText)
    await find('继续下一天。')
    await idle()
    const afterText = '之前想住哪里？', afterAnswer = '之前说的是这里。'
    const post = await plan(afterText, { calls: [read(remember.id), speak(afterAnswer, first.id)] })
    await send(desktop, afterText)
    const repeated = await find(afterAnswer)
    await idle()
    const history = await inspect(mainId)
    assert(history.events.some(event => event.type === 'compaction/summary'))
    const after = (await request('/trace')).trace.filter(row => row.scriptId === post)
    const retrieved = after.find(row => row.call?.name === 'jingshen_reply').inputs.find(row => row.call === 'spirit-fixture:' + post + ':0')
    assert.equal(JSON.parse(retrieved.text).replyTo.id, first.id)
    assert.equal(JSON.parse(retrieved.text).replyTo.text, first.text)
    const checkpoint = after[0].inputs.find(row => row.kind === 'runtime-context' && row.text.includes('"recentChat"'))
    const recent = JSON.parse(checkpoint.text.split('\n').find(line => line.startsWith('{"mainId":'))).recentChat
    for (const source of [remember, kept]) {
      const item = recent.find(row => row.id === source.id)
      assert.equal(item.author, source.author)
      assert.equal(item.replyTo.id, first.id)
      assert.equal(item.replyTo.text, first.text)
    }
    assert.equal(repeated.replyTo.id, first.id)
    assert.equal(kept.replyTo.id, first.id)
    writeFileSync(join(scratch, 'replies-before-restart.json'), JSON.stringify({ checks: [native, trace, ...after] }, null, 2))
    evidence('After real host compaction the provider still receives the relation, can retrieve the earlier exact message and reply by ID')
    await desktop.close()

    await stop()
    assert.equal((await boot()).mainId, mainId)
    const restored = await open(true)
    await restored.reload()
    await restored.locator('.jingshen-launcher').waitFor({ timeout: 40_000 })
    await restored.locator('.jingshen-launcher').click()
    await article(restored, repeated.id).waitFor()
    assert.equal(await article(restored, first.id).count(), 0)
    // One explicitly injected missing target. Leave the real fixture database
    // intact, then reload and follow the very same reference without interception.
    const missing = url => url.pathname.endsWith('/api/chat') && url.searchParams.get('before') === String(first.cursor + 1)
      && url.searchParams.get('limit') === '1'
    await restored.route(missing, async route => {
      const response = await route.fetch()
      await route.fulfill({ response, json: { ...await response.json(), messages: [] } })
    }, { times: 1 })
    await quote(restored, repeated.id).click()
    await article(restored, repeated.id).getByText('原消息已撤回或不可用', { exact: true }).waitFor()
    assert.equal(await article(restored, first.id).count(), 0)
    assert.equal(await quote(restored, repeated.id).evaluate(node => node.tagName), 'SPAN')
    await capture(restored, 'mobile-unavailable')
    await assert.rejects(request('/chat', { requestId: randomUUID(), text: '错误引用不得变成普通发言。',
      replyTo: 'native:' + '0'.repeat(64) }, false), /不可用|不属于/)
    assert(!(await messages()).some(message => message.text === '错误引用不得变成普通发言。'))
    evidence('Fault injection of an absent historical target disables navigation. The real host also rejects posts to an unknown ID')
    await restored.reload()
    await restored.locator('.jingshen-launcher').click({ timeout: 40_000 })
    await article(restored, repeated.id).waitFor()
    await jump(restored, repeated, first)
    assert.equal(await ownerChip(restored).textContent(), '我 😄')
    await capture(restored, 'mobile-restored-original')
    await restored.getByRole('button', { name: '查看更早消息' }).click()
    await restored.locator('.jingshen-located').waitFor({ state: 'detached' })
    assert.equal(await article(restored, first.id).count(), 1)
    await jump(restored, repeated, first)
    await request('/control', { action: 'pause' }, false)
    await poll(() => editor(restored).isDisabled(), 'paused messaging')
    await button(article(restored, first.id), '消息操作').click()
    assert(await choice(restored, '回复').isDisabled())
    assert(await reaction(restored, '回应 👍').isDisabled())
    await assert.rejects(request('/chat/reaction', { messageId: first.id, emoji: '👍' }, false), /暂停/)
    await request('/control', { action: 'resume' }, false)
    await poll(() => editor(restored).isEnabled(), 'resumed messaging')
    assert.deepEqual(errors, [])
    evidence('Restart and reload preserve old references, older paging has no duplicate and pause prevents reactions and replies')
    await complete(mainId)
  } catch (error) {
    for (const [index, page] of views.entries()) if (!page.isClosed()) {
      await page.screenshot({ path: join(scratch, 'reply-failure-' + index + '.png') }).catch(() => {})
    }
    writeFileSync(join(scratch, 'reply-failure.json'), JSON.stringify({ errors, page: await chat('?limit=100'), trace: await request('/trace') }, null, 2))
    throw error
  } finally { await browser.close() }
}
