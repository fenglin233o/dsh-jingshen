/** Real 0.4.0-rc.2, native session, fish chat and review API. The controlled adapter
 * can read a named judgment from the incoming packet, and nothing about its history. */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

export async function verifyRecollection({ mainId, request, run, inspect, stop, boot, evidence, poll, scratch, complete, web }) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch({ executablePath: process.env.SPIRIT_CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true })
  const label = '善本阅览', dependent = '馆藏办理'
  const remember = async args => (await run(mainId, 'jingshen_memory', args)).result.memory
  const decide = args => request('/memory', args, false)
  let page
  const open = async () => {
    page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN' })
    await page.goto(web())
    const fish = page.locator('.jingshen-launcher')
    await fish.waitFor({ timeout: 40_000 })
    const notice = page.getByRole('dialog').filter({ hasText: /Preview Notice|预览版/ })
    await notice.waitFor({ timeout: 4000 }).catch(() => {})
    if (await notice.isVisible()) await notice.getByRole('button', { name: /Continue|继续/ }).click()
    await fish.click()
    await page.getByRole('textbox', { name: '给精神发消息' }).waitFor()
  }
  const ask = async (name, expected, file) => {
    const input = page.getByRole('textbox', { name: '给精神发消息' })
    const before = (await request('/chat', undefined, false)).messages.at(-1)?.cursor ?? 0
    await input.fill('复现〔' + name + '〕')
    await page.locator('.jingshen-send').click()
    const reply = await poll(async () => (await request('/chat?after=' + before, undefined, false)).messages.find(m => m.author === 'spirit'), 'visible reply from native turn')
    assert.equal(reply.text, expected)
    const last = page.locator('.jingshen-message[data-author="spirit"] .jingshen-bubble').last()
    await poll(async () => (await last.textContent()) === expected, 'fish window received the exact reply')
    await poll(async () => (await inspect(mainId)).status === 'idle', 'chat turn ended')
    await page.screenshot({ path: join(scratch, file + '.png') })
  }
  try {
    const premise = await remember({ name: label, statement: '善本可外借', reason: '本地测试中的暂定判断' })
    const conclusion = await remember({ name: dependent, statement: '可以办理外借手续', basis: [premise.id] })
    for (let i = 0; i < 8; ++i) await remember({ statement: '与本题无关的另一件事' + i })
    assert.equal((await request('/state', undefined, false)).permissions.mode, 'ask')
    await open()
    await ask(dependent, '可以办理外借手续', 'prior')
    const before = (await request('/trace')).trace.findLast(t => t.working?.byName?.[dependent]).working
    assert.equal(before.recollection[conclusion.id].premises[0].statement, premise.statement)
    assert(!JSON.stringify(before).includes(premise.provenance.reason))
    evidence('In ask mode the fish chat invokes the earlier name and its actual premise without replaying the original conversation')
    const fixed = await decide({ id: premise.id, action: 'correct', correction: { statement: '善本限馆内阅览' } })
    await ask(dependent, '依据已改变，不能沿用', 'after')
    const after = (await request('/trace')).trace.findLast(t => t.working?.byName?.[dependent]).working
    assert(!JSON.stringify(after).includes(conclusion.statement))
    assert(!JSON.stringify(after).includes(premise.statement))
    assert.deepEqual(after.recollection[conclusion.id].blockedBy, [premise.id])
    const changed = (await run(mainId, 'jingshen_read', { action: 'meaning', memoryId: fixed.id })).result.affected
    assert.equal(changed.total, 1)
    assert.equal(changed.items[0].id, conclusion.id)
    assert.equal(changed.items[0].usable, false)
    assert.equal((await run(mainId, 'jingshen_read', { action: 'memories', memoryId: conclusion.id })).result.memory.statement, conclusion.statement)
    evidence('An owner correction suspends the old consequence while the unchanged archived statement remains inspectable')
    await page.close()
    await stop()
    assert.equal((await boot()).mainId, mainId)
    await open()
    await ask(label, fixed.statement, 'restart')
    await decide({ id: fixed.id, action: 'forget' })
    await ask(label, '没有现行记录', 'forgotten')
    assert.equal((await request('/state', undefined, false)).permissions.mode, 'ask')
    evidence('The owner correction survives restart. Forgetting it restores neither version to the same chat question')
    await complete(mainId)
  } finally { await browser.close() }
}
