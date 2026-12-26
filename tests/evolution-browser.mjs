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
    await page.getByRole('tab', { name: /^记忆/ }).click()
    const panel = page.locator('.jingshen-management')
    const record = text => panel.locator('article').filter({ has: page.locator('.spirit-memory-text').filter({ hasText: text }) })
    await record(pending.statement).getByText('待接纳').waitFor()
    const before = record(corrected.statement)
    await before.getByText('本人已确认').waitFor()
    await button(before, '纠正').click()
    await before.getByLabel('纠正后的内容').fill(correction.statement)
    await before.getByLabel('纠正理由（可选）').fill(correction.reason)
    await button(before, '确认纠正').click()
    const next = record(correction.statement)
    await next.getByText('本人纠正', { exact: true }).waitFor()
    assert.equal(await record(derived.statement).count(), 2)
    await record(derived.statement).getByText('不能直接沿用').waitFor()
    await record(derived.statement).getByText('可作为依据').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    await panel.getByRole('searchbox', { name: '搜索记忆' }).fill(correction.statement)
    await button(next, '撤回此条').click()
    await next.getByText('未接纳', { exact: true }).waitFor()
    await button(next, '遗忘此条').click()
    assert(await next.evaluate(article => article.scrollWidth <= article.clientWidth + 1), 'Memory review should fit the phone window')
    await button(next, '取消').click()
    assert.equal(submitted.length, 2)
    await button(next, '遗忘此条').click()
    await button(next, '确认遗忘').click()
    await panel.getByText('没有匹配的记忆。').waitFor()
    assert.deepEqual(submitted[0], { action: 'correct', id: corrected.id, correction })
    assert.equal(submitted[1].action, 'reject')
    assert.deepEqual(submitted[2], { action: 'forget', id: submitted[1].id })
    assert.equal(submitted.length, 3)
    assert.deepEqual(errors, [])
    return { version: browser.version(), management: true, desktopCorrection: true, mobileWithdrawal: true, cancelAndForget: true }
  } finally { await browser.close() }
}
