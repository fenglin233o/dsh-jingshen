// Optional local Chromium pass in tests/evolution-runtime.mjs on the upgraded installation.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

export async function reviewMemory({ uri, corrected, derived, correction, pending }) {
  const { chromium } = createRequire(import.meta.url)(process.env.SPIRIT_PLAYWRIGHT || 'playwright-core')
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', headless: true })
  const origin = new URL(uri).origin
  const errors = [], submitted = []
  try {
    const page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1360, height: 900 } })
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(15_000)
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    page.on('request', request => {
      if (request.url() === origin + '/personal-spirit/api/memory') submitted.push(request.postDataJSON())
    })
    await page.goto(uri)
    const launcher = page.locator('button.jingshen-launcher')
    const notice = page.getByRole('dialog').filter({ hasText: /Preview Notice|预览/ })
    await launcher.or(notice).first().waitFor()
    await notice.waitFor({ timeout: 3500 }).catch(() => {})
    if (await notice.isVisible()) await notice.getByRole('button', { name: /Continue|继续/ }).click()
    await launcher.click()
    const button = (within, name) => within.getByRole('button', { name, exact: true })
    await button(page, '管理精神').click()
    const panel = page.locator('.jingshen-management')
    const dialog = panel.locator('dialog.sp-sheet[open]')
    const jump = dialog.locator('.sp-jump[data-kind="memory"]')
    const select = async (text, index=0)=>{
      if (await dialog.count()) await button(dialog,'关闭').click()
      await panel.locator('.sp-count').click()
      await dialog.getByLabel('搜索历史').fill(text)
      const matches=jump.filter({hasText:text})
      const count=await matches.count()
      await matches.nth(index).click()
      await panel.locator('.sp-center[data-kind="memory"]').waitFor()
      await button(panel,'查看依据').click()
      await button(dialog,'查看记忆依据').click()
      const card=dialog.locator('.spirit-memory')
      await card.locator('.spirit-memory-text').filter({hasText:text}).waitFor()
      return {card,count}
    }
    await (await select(pending.statement)).card.getByText('待接纳').waitFor()
    const before = (await select(corrected.statement)).card
    await before.getByText('本人已确认').waitFor()
    await button(before, '纠正').click()
    await before.getByLabel('纠正后的内容').fill(correction.statement)
    await before.getByLabel('纠正理由（可选）').fill(correction.reason)
    await button(before, '确认纠正').click()
    await before.getByText('已修订',{exact:true}).waitFor()
    const statuses=[]
    for (const index of [0,1]){
      const {card,count}=await select(derived.statement,index)
      assert.equal(count,2)
      statuses.push(await card.innerText())
    }
    assert(statuses.some(text=>text.includes('不能直接沿用')))
    assert(statuses.some(text=>text.includes('可作为依据')))
    await page.setViewportSize({ width: 390, height: 844 })
    const next=(await select(correction.statement)).card
    await next.getByText('本人纠正', { exact: true }).waitFor()
    await button(next, '撤回此条').click()
    await next.getByText('未接纳', { exact: true }).waitFor()
    await button(next, '遗忘此条').click()
    assert(await next.evaluate(article => article.scrollWidth <= article.clientWidth + 1), 'Memory review should fit the phone window')
    await button(next, '取消').click()
    assert.equal(submitted.length, 2)
    await button(next, '遗忘此条').click()
    await button(next, '确认遗忘').click()
    await dialog.getByText('这条记录已不可用。').waitFor()
    await button(dialog,'关闭').click()
    await panel.locator('.sp-count').click()
    await dialog.getByLabel('搜索历史').fill(correction.statement)
    assert.equal(await jump.count(),0)
    assert.deepEqual(submitted[0], { action: 'correct', id: corrected.id, correction })
    assert.equal(submitted[1].action, 'reject')
    assert.deepEqual(submitted[2], { action: 'forget', id: submitted[1].id })
    assert.equal(submitted.length, 3)
    assert.deepEqual(errors, [])
    return { version: browser.version(), management: true, desktopCorrection: true, mobileWithdrawal: true, cancelAndForget: true }
  } finally { await browser.close() }
}
