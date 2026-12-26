// Run from a checkout with v0.4.6, Node 26, Chromium and playwright-core.
// node --import tsx tests/expression-browser-smoke.mjs <empty-proof-directory>
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { rolldown } from 'rolldown'
import { Store } from '../upstream/src/app/store.ts'
import { Conversation } from '../src/conversation.ts'
import { handleExpressionHttp } from '../src/expression-http.ts'
import { registerHttp } from '../src/http.ts'
import { registerFishAssets } from '../src/fish-assets.ts'

const { chromium } = createRequire(import.meta.url)('playwright-core')
const project = dirname(dirname(fileURLToPath(import.meta.url)))
const scratch = await mkdtemp(join(tmpdir(), 'fish-check-'))
const proof = process.argv[2] ? resolve(process.argv[2]) : await mkdtemp(join(tmpdir(), 'fish-proof-'))
await mkdir(proof, { recursive: true })
const show = path => execFileSync('git', ['show', 'v0.4.6:' + path], { cwd: project, encoding: 'utf8' })
const diagnostics = { reference: 'v0.4.6', observations: [] }
const store = new Store(join(scratch, 'fixture.sqlite'))
const errors = []
let browser, server, chat, thinking = true, control = { state: 'running', revision: 1 }, pollCount = 0, call = 0
const source = () => ({ sessionId: 'main', callId: String(++call), startSeq: 1, throughSeq: 8 })
const express = kind => chat.express({ kind }, source(), control.revision)
const screenshot = async (page, name, selector = '.jingshen-launcher') => {
  const clip = await page.locator(selector).boundingBox()
  assert(clip && clip.width > 0 && clip.height > 0)
  return page.screenshot({ clip, path: join(proof, name + '.png'), timeout: 10_000 })
}
const launcher = '.jingshen-launcher .spirit-fish'
const label = (page, name) => page.getByRole('button', { name, exact: true })

try {
  await symlink(join(project, 'node_modules'), join(scratch, 'node_modules'), 'dir')
  const previous = join(scratch, 'previous.ts')
  await writeFile(previous, show('src/conversation.ts'))
  const LegacyConversation = (await import(pathToFileURL(previous).href)).Conversation
  const legacy = show('lib/client.js').replace('return module.exports;', 'window.PreviousWindow = SpiritWindow; return module.exports;')
  assert(legacy.includes('window.PreviousWindow = SpiritWindow'))
  const entry = join(scratch, 'entry.tsx')
  await writeFile(entry, `
    import * as React from 'react'
    import * as jsx from 'react/jsx-runtime'
    import { createRoot } from 'react-dom/client'
    import { SpiritWindow } from ${JSON.stringify(join(project, 'src/spirit-ui.tsx'))}
    window.__ModuleLoader__ = { load({factory}) { factory(name => name === 'react' ? React : jsx) } }
    window.mount = () => {
      const View = location.pathname === '/old' ? window.PreviousWindow : SpiritWindow
      const root = createRoot(document.getElementById('app'))
      window.launcherHidden = hidden => root.render(<View hideLauncher={hidden}
        renderManagement={() => null} renderModels={() => null} openSource={async () => {}} />)
      window.launcherHidden(false)
    }`)
  const bundle = await rolldown({ input: entry, platform: 'browser', transform: { jsx: 'react-jsx' }, plugins: [{
    name: 'raw',
    resolveId(source, importer) { if (source.endsWith('?raw') && importer) return resolve(dirname(importer), source) },
    async load(id) {
      if (id.endsWith('?raw')) return { code: 'export default ' + JSON.stringify(await readFile(id.slice(0, -4), 'utf8')), moduleType: 'js' }
    },
  }] })
  const { output } = await bundle.generate({ format: 'iife' })
  await bundle.close()
  const routes = new Map()
  const webServer = { host: '127.0.0.1', protocol: 'http:', register(route) { routes.set(route.path, route); return () => routes.delete(route.path) } }
  const ownerPeer = { id: 'controlled-owner', principal: { kind: 'owner' }, signal: new AbortController().signal }
  registerFishAssets({ webServer }, project)
  registerHttp({ webServer, connection: { admit: () => ({ peer: ownerPeer }) }, get: () => undefined }, {}, 'main', {
    chat: input => {
      pollCount++
      return { ...chat.page(input), presence: chat.presence(control.state, control.revision, thinking) }
    },
    expressionHttp: (req, res, path, access) => handleExpressionHttp(chat, () => control, req, res, path, access),
  })
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = url.pathname
      if (path === '/' || path === '/old') {
        res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#ebeffa}</style><div id="app"></div><script src="/entry.js"></script>' +
          (path === '/old' ? '<script src="/legacy.js"></script>' : '') + '<script>window.mount()</script>')
      } else if (path === '/entry.js' || path === '/legacy.js') {
        res.writeHead(200, { 'content-type': 'text/javascript' }).end(path === '/entry.js' ? output[0].code : legacy)
      } else if (routes.has(path)) {
        const asset = await routes.get(path).resource(new Request(url, { headers: req.headers }), ownerPeer)
        res.writeHead(asset.status, Object.fromEntries(asset.headers)).end(Buffer.from(await asset.arrayBuffer()))
      } else if (path.startsWith('/personal-spirit/api/')) {
        await routes.get('/personal-spirit/api').handler(req, res, ownerPeer)
      } else res.writeHead(404).end()
    } catch (e) { errors.push(String(e)); res.destroy() }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  webServer.port = server.address().port
  const origin = 'http://127.0.0.1:' + webServer.port
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', headless: true })
  diagnostics.browser = browser.version()
  const open = async (path = '/') => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    page.on('pageerror', error => errors.push(String(error)))
    page.setDefaultTimeout(10_000)
    await page.goto(origin + path)
    await page.locator('.jingshen-launcher-marker[data-status]').waitFor()
    return page
  }

  chat = new LegacyConversation(store, 'old')
  const old = await open('/old')
  await label(old, '打开精神通讯').click()
  await old.locator('.jingshen-status[data-state="thinking"]').waitFor()
  express('sad')
  express('wave')
  await old.locator(launcher + '[data-mood="warm"]').waitFor()
  const original = await old.locator(launcher).evaluate(fish => ({
    scene: fish.dataset.scene, mood: fish.dataset.mood,
    sheet: fish.querySelector('.spirit-fish-art').style.backgroundImage,
  }))
  assert.equal(original.scene, 'working')
  assert.match(original.sheet, /activity.png/)
  await screenshot(old, '046-wave-while-thinking')
  await old.evaluate(() => {
    window.originalTrack = document.querySelector('.jingshen-launcher .spirit-fish-attitude')
  })
  const count = pollCount
  express('wave')
  await old.waitForTimeout(1950)
  assert(pollCount > count)
  assert(await old.evaluate(() => window.originalTrack === document.querySelector('.jingshen-launcher .spirit-fish-attitude')))
  diagnostics.observations.push({ old: original, sameWaveReusedTrack: true })
  await old.close()
  chat = new Conversation(store, 'main')
  const endpoint = origin + '/personal-spirit/api/expressions'
  const headers = { 'x-personal-spirit': '1' }
  assert.equal((await fetch(endpoint + '?revision=1')).status, 403)
  assert.equal((await fetch(endpoint + '?revision=0', { headers })).status, 409)
  assert.equal((await fetch(endpoint, { method: 'POST', headers, body: '{"kind":"wave"}' })).status, 400)
  assert.equal((await fetch(endpoint, { method: 'POST', headers, body: 'x'.repeat(3000) })).status, 413)
  assert.equal(chat.expressions(1).events.length, 0)
  diagnostics.observations.push({ wrongOriginOrMissingHeader: 403, staleRevision: 409, malformedReceipt: 400, overSize: 413 })
  const page = await open()
  await label(page, '打开精神通讯').click()
  await page.locator('.jingshen-status[data-state="thinking"]').waitFor()
  await page.locator(launcher + '[data-scene="thinking"]').waitFor()
  await screenshot(page, '050-thinking')
  await page.evaluate(() => {
    window.actions = []
    window.samples = []
    const target = document.querySelector('.jingshen-launcher .spirit-fish')
    new MutationObserver(() => {
      if (target.dataset.actionId) window.actions.push([target.dataset.social, target.dataset.actionId])
    }).observe(target, { attributeFilter: ['data-action-id'] })
    const sample = () => {
      const hand = target.querySelector('.spirit-fish-palm')
      if (hand) {
        const matrix = new DOMMatrix(getComputedStyle(hand).transform)
        window.samples.push([target.dataset.actionId, Math.round(180 * Math.atan2(matrix.b, matrix.a) / Math.PI)])
      }
      window.sampleAnimation = requestAnimationFrame(sample)
    }
    sample()
  })
  const playing = async (event, view = page, location = launcher) => {
    await view.locator(location + '[data-action-id="' + event.id + '"]').waitFor({ state: 'attached', timeout: 8000 })
  }
  const completed = async event => {
    for (let tick = 0; tick < 120; tick++) {
      const reply = chat.expressions(control.revision).events.find(row => row.id === event.id)?.playback
      if (reply) return reply
      await page.waitForTimeout(50)
    }
    throw new Error('No playback report: ' + event.kind + ' ' + JSON.stringify(await page.evaluate(() => window.actions)))
  }
  const sad = express('sad'), wave = express('wave'), again = express('wave')
  await playing(sad)
  await page.waitForTimeout(600)
  await screenshot(page, '050-sad-while-thinking')
  await playing(wave)
  await page.waitForTimeout(420)
  await screenshot(page, '050-wave-while-thinking')
  await screenshot(page, '050-wave-portrait', '.jingshen-header-avatar')
  await page.waitForTimeout(300)
  await screenshot(page, '050-wave-mid')
  const endWork = chat.beginWork('other', '受控测试')
  chat.say({ text: '通讯测试' }, source(), 1)
  await label(page, '缩小窗口').click()
  await page.locator(launcher + '[data-scene="working"]').waitFor()
  await playing(again)
  await page.waitForTimeout(660)
  await screenshot(page, '050-wave-minimized-at-work')
  const receipts = await Promise.all([sad, wave, again].map(completed))
  const [actions, samples] = await page.evaluate(() => {
    cancelAnimationFrame(window.sampleAnimation)
    return [window.actions, window.samples]
  })
  assert.deepEqual(actions, [sad, wave, again].map(event => [event.kind, event.id]))
  assert(receipts.every(entry => entry.mode === 'motion' && entry.surface === 'launcher'))
  const wrist = [wave, again].map(event => {
    const angles = samples.filter(([id]) => id === event.id).map(([, angle]) => angle)
    assert(new Set(angles).size >= 12 && Math.min(...angles) < -9 && Math.max(...angles) > 14)
    return { frames: angles.length, min: Math.min(...angles), max: Math.max(...angles) }
  })
  diagnostics.observations.push({ ordered: actions.map(action => action[0]), receipts, wrist })
  await screenshot(page, '050-working')
  endWork()
  thinking = false

  // Hidden plugin launcher and hidden dialog must not advance either local cursor or service receipt.
  await page.evaluate(() => window.launcherHidden(true))
  await page.locator('.jingshen-launcher').waitFor({ state: 'hidden' })
  const bow = express('bow')
  await playing(bow)
  await page.waitForTimeout(2300)
  assert(!chat.expressions(control.revision).events.at(-1).playback)
  await page.setViewportSize({ width: 390, height: 820 })
  await page.evaluate(() => window.launcherHidden(false))
  const stopVideo = chat.beginMedia({ kind: 'video', state: 'playing', id: 'fixture-video' })
  await page.locator('.jingshen-launcher').click()
  await page.locator('.jingshen-header-avatar [data-scene="video"]').waitFor()
  await page.waitForTimeout(650)
  await screenshot(page, '050-mobile-bow-video', '.jingshen-header')
  const mobile = await completed(bow)
  assert.equal(mobile.surface, 'portrait')
  await screenshot(page, '050-mobile-video', '.jingshen-header')
  diagnostics.observations.push({ hiddenUntilVisible: true, mobile })
  stopVideo()

  // No account, model or voice endpoints are connected. Entering the call view alone cannot claim a call.
  await page.setViewportSize({ width: 1060, height: 735 })
  await label(page, '语音通话').click()
  const orbit = '.jingshen-call-orbit .spirit-fish'
  await page.locator(orbit).waitFor()
  assert.equal(await page.locator(orbit).getAttribute('data-on-call'), null)
  const include = ['wave', 'nod', 'wink', 'heart']
  for (const kind of include) {
    const event = express(kind)
    await playing(event, page, orbit)
    await page.waitForTimeout(kind === 'nod' ? 340 : 575)
    await screenshot(page, '050-call-view-' + kind, orbit)
    const record = await completed(event)
    assert.equal(record.surface, 'call')
    diagnostics.observations.push({ callView: kind, connected: false, record })
  }
  await label(page, '返回通讯').click()
  const cancel = express('excited')
  express('smile')
  await playing(cancel)
  express('neutral')
  await page.locator(launcher + '[data-social]').waitFor({ state: 'detached' })
  assert.deepEqual(chat.expressions(control.revision).events.map(event => event.kind), ['neutral'])

  // Restore from the same SQLite database after a network outage beyond the legacy 8 s expiry.
  await page.context().setOffline(true)
  chat.clearTransient()
  chat = new Conversation(store, 'main')
  const delayed = express('shake')
  await page.waitForTimeout(8300)
  assert(!chat.presence('running', control.revision, false).expression)
  assert(!chat.expressions(control.revision).events.at(-1).playback)
  await page.context().setOffline(false)
  await playing(delayed)
  await page.waitForTimeout(530)
  await screenshot(page, '050-reconnect-shake')
  const reconnected = await completed(delayed)
  await page.reload()
  await page.locator('.jingshen-launcher-marker[data-status]').waitFor()
  await page.waitForTimeout(550)
  assert.equal(await page.locator('[data-social]').count(), 0)
  diagnostics.observations.push({ neutralCancelled: true, offlineMs: 8300, reconnected, noDuplicateOnReload: true })

  express('neutral')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const still = express('shy')
  await playing(still)
  await screenshot(page, '050-reduced-motion-shy')
  assert.equal(await page.locator(launcher + ' .spirit-fish-social').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
  const reduced = await completed(still)
  assert.equal(reduced.mode, 'still')
  const peer = await open()
  await playing(still, peer)
  await peer.waitForFunction(() => !document.querySelector('[data-social]'))
  assert.equal(await page.locator('[data-social]').count(), 0)
  diagnostics.observations.push({ reduced, otherClientAlsoPlayed: true })
  await peer.close()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('.jingshen-launcher').click()
  const interrupted = express('laugh')
  await playing(interrupted)
  control = { state: 'paused', revision: 2 }
  chat.clearTransient()
  await page.locator('.jingshen-status[data-state="paused"]').waitFor()
  assert.equal(await page.locator('[data-social]').count(), 0)
  assert(!chat.expressions(1).events.at(-1).playback)
  control = { state: 'running', revision: 3 }
  await page.locator('.jingshen-status[data-state="idle"]').waitFor()
  await page.waitForTimeout(400)
  assert.equal(await page.locator('[data-social]').count(), 0)
  diagnostics.observations.push({ pauseInterrupted: true, noReplayOnResume: true })
  assert.deepEqual(errors, [])
  await writeFile(join(proof, 'observations.json'), JSON.stringify(diagnostics, null, 2))
  console.log(proof, JSON.stringify(diagnostics))
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  store.close()
  await rm(scratch, { recursive: true, force: true })
}
