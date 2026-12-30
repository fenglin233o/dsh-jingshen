// Chromium + 0.4.0-rc.2 real Web, real pi-ai, DeepSeek STT service and cloud provider, simulated cloud responses.
// node tests/voice-harness-browser-smoke.mjs RUNTIME PLAYWRIGHT FRESH_SCRATCH [RELEASE.tgz]
import assert from 'node:assert/strict'
import { deployment } from './fixtures/deployment.mjs'
import { verifyDeployment } from './deployment-browser.mjs'
import { testLogin } from './host-login.mjs'
let cookie
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { fixtureEntry, installWebProfile } from './runtime-smoke.mjs'

const [runtimeArg, playwright, scratchArg, packageArg] = process.argv.slice(2)
assert(runtimeArg && playwright && scratchArg, 'Supply RUNTIME PLAYWRIGHT SCRATCH [BUILT_PACKAGE]')
const runtime = resolve(runtimeArg), scratch = resolve(scratchArg)
const project = fileURLToPath(new URL('../', import.meta.url))
const archive = packageArg && resolve(packageArg)
const source = project
const bilingual = true
const sampleRate = 24_000
const { chromium } = createRequire(import.meta.url)(resolve(playwright))
const binary = join(runtime, 'node_modules/@deepseek-ai/dsh/lib/bin.js')
const runtimeVersion = JSON.parse(readFileSync(join(dirname(binary), '../package.json'))).version
assert.equal(runtimeVersion, '0.4.0-rc.2')
assert(!existsSync(scratch), 'Use a fresh evidence directory')
assert(['lib/client.js', 'lib/index.js'].every(entry => existsSync(join(source, entry))), 'Build Spirit first')

const snapshot = join(scratch, 'package'), state = join(scratch, 'state')
const mode = process.env.SPIRIT_DEPLOYMENT
const home = join(scratch, 'home'), profileName = 'spirit-browser-media'
const address = join(scratch, 'address.json'), token = randomBytes(32).toString('hex')
mkdirSync(state, { recursive: true }); mkdirSync(join(snapshot, 'node_modules'), { recursive: true })
for (const entry of ['package.json', 'cordis.patch.yml', 'lib', 'src', 'kernel', 'upstream', 'scripts', 'media', 'marketplace/locale']) {
  cpSync(join(source, entry), join(snapshot, entry), { recursive: true })
}
cpSync(join(project, 'tests'), join(snapshot, 'tests'), { recursive: true })
const dependency = name => [join(source, 'node_modules', name), join(project, 'node_modules', name),
  join(runtime, 'node_modules', name)].find(existsSync)
for (const name of ['@deepseek-ai', 'zod', 'proper-lockfile']) {
  const link = name === '@deepseek-ai' ? join(runtime, 'node_modules/@deepseek-ai') : dependency(name)
  assert(link, `Missing dependency ${name}`)
  symlinkSync(link, join(snapshot, 'node_modules', name), 'dir')
}

async function makeRecording() {
  const words = ['你好，你听得见我吗？','Wait a moment. I have another question.', '帮我 check the calendar 然后告诉我几点']
  // Harmonic test pulses, not recordings. No ASR accuracy claim.
  const clips = words.map((_,index) => {
    const b = Buffer.alloc(sampleRate * 2)
    let phase = 0
    for (let i=0;i<sampleRate;i++) {
      phase += 2*Math.PI*(145+index*18+25*Math.sin(i/1300))/sampleRate
      const envelope = Math.min(1,i/220,(sampleRate-i)/220)*(.7+.3*Math.sin(i/700))
      b.writeInt16LE(Math.round(envelope*(9000*Math.sin(phase)+3200*Math.sin(phase*3)+1200*Math.sin(phase*8))),2*i)
    }
    return b
  })
  const transients = [sampleRate * 0.7, sampleRate * 1.5]
  const pcm = Buffer.alloc(2 * sampleRate * 60)
  let seed = 42
  for (let i = 0; i < pcm.length / 2; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = (seed / 2 ** 31 - 1) * 0.006
    const hum = 0.004 * Math.sin(2 * Math.PI * 120 * i / sampleRate)
    const transient = transients.find(start => i >= start && i < start + sampleRate * 0.02)
    const tap = transient === undefined ? 0 : (seed / 2 ** 31 - 1) * 0.3 * (1 - (i - transient) / (sampleRate * 0.02))
    pcm.writeInt16LE(Math.round(32768 * (noise + hum + tap)), i * 2)
  }
  const tap = Buffer.alloc(2 * sampleRate * 0.02)
  for (let i = 0; i < tap.length / 2; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    tap.writeInt16LE(Math.round(32768 * (seed / 2 ** 31 - 1) * 0.3 * (1 - 2 * i / tap.length)), 2 * i)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0); header.writeUInt32LE(pcm.length + 36, 4)
  header.write('WAVEfmt ', 8); header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22)
  header.writeUInt32LE(sampleRate, 24); header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34)
  header.write('data', 36); header.writeUInt32LE(pcm.length, 40)
  const recording = join(scratch, 'mic.wav')
  writeFileSync(recording, Buffer.concat([header, pcm]))
  return { recording, words, clips, tap, transientOffsetsMs: transients.map(sample => sample * 1000 / sampleRate) }
}
const { clips, tap, ...microphone } = await makeRecording()
await installWebProfile({ binary, home, profileName, scratch, snapshot, archive })
const profile = join(home, 'profiles', profileName)
const wire = join(scratch,'controlled.ndjson')
const readWire = () => existsSync(wire) ? readFileSync(wire,'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : []
const recorded = kind => readWire().filter(row=>row.kind === kind)
writeFileSync(join(profile, 'cordis.patch.yml'), [
  '- id: dsh-spirit', '  config:', `    stateDir: ${JSON.stringify(state)}`, '    openIntervalMinutes: 0',
  ...(process.env.SPIRIT_TEST_WORK_CONTEXT === '1' ? ['    experimentalWorkContext: true'] : []),
  '- id: agent-default-model', '  config:', '    provider: openai', '    model: gpt-6.3-astra',
  '- id: llm-pi-ai', '  config:', '    providers:', '      openai:', '        apiKeyEnv: FIXTURE_OPENAI',
  '- id: session-title-llm', '  disabled: true',
  '- insert:',
  ...[['speech-to-text','dsh-experimental-speech-to-text'],['speech-to-text-deepseek','dsh-speech-to-text-deepseek']].flatMap(([id,name])=>[
    '    - id: ' + id, '      name: ' + JSON.stringify(join(runtime, 'node_modules/@deepseek-ai',name,'lib/index.js')),
    ...(id === 'speech-to-text' ? ['      config:', '        defaultProvider: deepseek-asr'] : [])]),
  '    - id: spirit-runtime-fixture', `      name: ${JSON.stringify(fixtureEntry(scratch, join(snapshot, mode ? 'tests/fixtures/guest.mjs' : 'tests/runtime-smoke.mjs')))}`, '',
].join('\n'))
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => ['PATH','USER','LANG','SHELL','TMPDIR','XDG_DATA_HOME','XDG_CACHE_HOME'].includes(key)))
const remote = mode ? await deployment(mode,scratch) : undefined
const network = remote ? remote.fetchLocal : fetch
const child = spawn(process.execPath, ['--import', join(snapshot,'tests/fixtures/cloud-wire.mjs'), binary,
  '--profile', profileName, ...(remote?.flags ?? ['--host', '127.0.0.1', '--port', '0', '--no-open'])], {
  cwd: scratch, env: { ...env, HOME: home, DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1', SPIRIT_TEST_RUNTIME: runtime,
    SPIRIT_TEST_DEPLOYMENT:process.env.SPIRIT_TEST_PAIRING, SPIRIT_TEST_TOKEN: token, SPIRIT_TEST_ADDRESS_FILE: address, SPIRIT_TEST_WIRE: wire,
    FIXTURE_OPENAI: 'fixture-openai', DEEPSEEK_API_KEY: 'fixture-deepseek', BREEZE_API_KEY: 'fixture-breeze' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
let hostOutput = ''
for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
  hostOutput += chunk
  writeFileSync(join(scratch, 'host.log'), hostOutput.replace(/token=[A-Za-z0-9_-]+/g, 'token=[redacted]'))
})
async function poll(check, label, timeout = 25_000) {
  const until = Date.now() + timeout
  while (Date.now() < until) {
    const result = await check()
    if (result) return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}
const api = async (origin, path) => {
  const response = await network(origin + path, { headers: { cookie, 'x-personal-spirit': '1', authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000) })
  return response.ok ? response.json() : undefined
}
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const readPlayback = target => target.evaluate(() => ({
  ...window.mediaSmoke, nowPlaying: undefined, feed: undefined,
  tracks: window.mediaSmoke.tracks.map(track => track.readyState), fileTracks: window.mediaSmoke.fileTracks.map(track => track.readyState),
}))
const errors = [], requests = [], postedWavs = [], audio = []
let browser, page, desktop
try {
  const uri = await poll(() => {
    if (child.exitCode !== null) throw new Error('Harness exited before mounting')
    return existsSync(address) && hostOutput.match(/dsh web: (https?:\/\/[^\s]+)/)?.[1]
  }, 'Harness Web entry', 65_000)
  if (remote) {
    assert(new URL(uri).origin + new URL(uri).pathname === remote.rootUrl, 'Host must announce the public address')
    browser = await chromium.launch({ executablePath: process.env.SPIRIT_VOICE_SMOKE_CHROMIUM ?? '/usr/bin/chromium',
      env:remote.browserEnv, headless:true, args:[...remote.chromiumFlags,'--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+microphone.recording+'%noloop'] })
  }
  if (process.env.SPIRIT_TEST_PAIRING === '1') {
    assert(remote)
    await verifyDeployment({mode,remote,uri,browser,scratch,token,state,address,poll,recorded,archive:archive && digest(archive)})
  } else await runMedia(uri)
} catch (error) {
  await page?.screenshot({ path: join(scratch,'browser-failure.png') }).catch(()=>{})
  console.error('Browser evidence',scratch, errors, readWire().slice(-5))
  throw new Error(String(error.stack ?? error).replace(/token=[A-Za-z0-9_-]+/g, 'token=[redacted]'))
} finally {
  await browser?.close()
  child.kill('SIGTERM')
  remote?.close()
}

async function runMedia(uri) {
  const origin = remote ? remote.rootUrl.slice(0,-1) : new URL(uri).origin
  if (remote) {
    const login = await network(uri)
    assert.equal(login.status,303)
    cookie = login.headers.getSetCookie()[0].split(';')[0]
  } else cookie = await testLogin(uri, origin)
  const chat = () => api(origin, '/personal-spirit/api/chat')
  const { mainId } = await poll(chat, 'Spirit mounted', 40_000)
  const availability = await api(origin, '/personal-spirit/api/voice/status')
  assert.equal(availability?.input?.kind, 'native-audio', JSON.stringify(availability))
  assert.equal(availability.output.provider, 'breezeblue')
  assert(!readWire().some(item => ['astra-pcm','deepseek-asr','breeze'].includes(item.kind)))
  if (archive) for (const path of ['lib/index.js','lib/client.js','lib/history-worker.js','kernel/names.wasm','package.json']) {
    assert.equal(digest(join(profile,'node_modules','dsh-jingshen',path)),digest(join(snapshot,path)))
  }
  browser ??= await chromium.launch({ executablePath: process.env.SPIRIT_VOICE_SMOKE_CHROMIUM ?? '/usr/bin/chromium',
    headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${microphone.recording}%noloop`] })
  const setup = async options => {
    const context = await browser.newContext({ locale: 'zh-CN', colorScheme: 'light', permissions: ['microphone','camera'], ...options })
    const target = await context.newPage()
    page = target
    await page.addInitScript(captureRate => {
      const sources = new Map()
      const injected = new WeakSet()
      const playing = ({ source, begins, ends }) => source.context.state === 'running'
        && source.context.currentTime >= begins && source.context.currentTime < ends
      window.mediaSmoke = { tracks: [], fileTracks: [], scheduled: [], stopped: [], phases: [], inputs: [],
        nowPlaying: (lead = 0) => {
          const active = [...sources.values()].find(entry => entry.peak > 0.002 && playing(entry))
          return !!active && [...sources.values()].some(entry => entry.source.context === active.source.context
            && entry.ends - active.source.context.currentTime >= lead)
        } }
      const media = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async options => {
        const stream = await media(options)
        if (!options.audio) return stream
        // Keep Chromium's file microphone live and mix in the prerecorded
        // utterances at the same moments a caller would choose to speak.
        const mixer = new AudioContext()
        const destination = mixer.createMediaStreamDestination()
        const microphone = mixer.createMediaStreamSource(stream)
        microphone.connect(destination)
        await mixer.resume()
        window.mediaSmoke.captureReady = Date.now()
        const track = destination.stream.getAudioTracks()[0]
        const fileTracks = stream.getAudioTracks()
        const stop = track.stop.bind(track)
        track.stop = () => {
          stop()
          for (const fileTrack of fileTracks) fileTrack.stop()
          void mixer.close()
        }
        window.mediaSmoke.feed = (base64, label) => {
          const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
          const pcm = new Int16Array(bytes.buffer)
          const audio = mixer.createBuffer(1, pcm.length, captureRate)
          audio.copyToChannel(Float32Array.from(pcm, sample => sample / 32768), 0)
          const source = mixer.createBufferSource()
          source.buffer = audio
          source.connect(destination)
          injected.add(source)
          window.mediaSmoke.inputs.push({ label, at: Date.now() })
          source.start()
        }
        window.mediaSmoke.fileTracks.push(...fileTracks)
        window.mediaSmoke.tracks.push(track)
        return destination.stream
      }
      new MutationObserver(() => {
        const phase = document.querySelector('.spirit-voice-status')?.textContent
        if (phase && window.mediaSmoke.phases.at(-1)?.phase !== phase) {
          window.mediaSmoke.phases.push({ phase, at: Date.now() })
        }
      }).observe(document, { childList: true, characterData: true, subtree: true })
      const start = AudioBufferSourceNode.prototype.start
      const stop = AudioBufferSourceNode.prototype.stop
      AudioBufferSourceNode.prototype.start = function (...args) {
        const result = start.apply(this, args)
        if (this.buffer?.sampleRate === captureRate && !injected.has(this)) {
          const samples = this.buffer.getChannelData(0)
          const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
          const id = window.mediaSmoke.scheduled.length
          const begins = Math.max(args[0] ?? 0, this.context.currentTime)
          const duration = args[2] ?? this.buffer.duration - (args[1] ?? 0)
          const entry = { id, peak, samples: samples.length, at: Date.now(), begins, ends: begins + duration }
          sources.set(this, { ...entry, source: this })
          this.addEventListener('ended', () => sources.delete(this), { once: true })
          window.mediaSmoke.scheduled.push(entry)
        }
        return result
      }
      AudioBufferSourceNode.prototype.stop = function (...args) {
        const observed = sources.get(this)
        const wasPlaying = observed && playing(observed)
        const result = stop.apply(this, args)
        if (observed) {
          sources.delete(this)
          window.mediaSmoke.stopped.push({ id: observed.id, at: Date.now(), wasPlaying })
        }
        return result
      }
    }, sampleRate)
    page.on('pageerror', error => errors.push(String(error)))
    page.on('request', request => {
      const url = new URL(request.url())
      if (remote) url.pathname = url.pathname.slice(remote.prefix.length-1)
      if (!url.pathname.startsWith('/personal-spirit/api/voice/')) return
      const endpoint = url.pathname.split('/').pop()
      if (endpoint === 'audio') postedWavs.push(request.postDataBuffer())
      requests.push({ at: Date.now(), endpoint, stage: 'request',
        reading: url.searchParams.get('reading'), messageId: url.searchParams.get('message'),
        state: url.searchParams.get('state'), callId: url.searchParams.get('call'), language: url.searchParams.get('language') })
    })
    page.on('response', response => {
      const url = new URL(response.url())
      if (remote) url.pathname = url.pathname.slice(remote.prefix.length-1)
      if (url.pathname === '/personal-spirit/assets/voice/vad/fvad.wasm') {
        requests.push({ at: Date.now(), endpoint: 'fvad.wasm', stage: 'response',
          status: response.status(), contentType: response.headers()['content-type'] })
      }
      if (url.pathname.startsWith('/personal-spirit/api/voice/')) {
        const endpoint = url.pathname.split('/').pop()
        requests.push({ at: Date.now(), endpoint, stage: 'response', status: response.status(), reading: url.searchParams.get('reading'),
          messageId: url.searchParams.get('message'), state: url.searchParams.get('state'),
          pcmRate: response.headers()['x-spirit-pcm-rate'] })
      }
    })
    await page.goto(uri)
    const launcher = page.locator('button.jingshen-launcher')
    const notice = page.getByRole('dialog').filter({ hasText: /Preview Notice|预览|预览版/ })
    await launcher.or(notice).first().waitFor()
    await notice.waitFor({ timeout: 4000 }).catch(() => {})
    if (await notice.isVisible()) await notice.getByRole('button', { name: /Continue|继续/ }).click()
    await launcher.click()
    return page
  }
  desktop = await setup({ viewport: { width: 1440, height: 970 } })
  const shot = (page, name) => page.screenshot({ path: join(scratch, name + '.png'), animations: 'disabled' })
  const button = (page, name) => page.locator('.jingshen-window').getByRole('button', { name, exact: true })
  async function exchange(text, reply) {
    await page.getByRole('textbox', { name: '给精神发消息' }).fill(text)
    await button(page, '发送消息').click()
    await page.getByText(reply, { exact: false }).waitFor()
  }
  await exchange('小肥鱼，今天我们先做什么？', '我们先把手上的资料放在一起')
  await exchange('那我们先整理今天的笔记吧。', '先写下今天最重要的一件事')
  assert.equal(await button(page, '视觉').count(), 0, 'Chat has no visual entry')
  await shot(page, 'main')
  await button(page, '管理精神').click()
  await shot(page, 'panel')
  await button(page, '返回通讯').click()
  await button(page, '语音通话').click()
  await button(page, '视觉').waitFor()
  await button(page, '视觉').click()
  await button(page, '摄像头').waitFor()
  await button(page, '共享屏幕').waitFor()
  await button(page, '视觉').click()
  await button(page, '语音选项').click()
  await page.getByRole('combobox', { name: '通话输出' }).waitFor()
  assert.equal(await page.getByRole('combobox', { name: '转写语言' }).count(), 0)
  await button(page, '语音选项').click()
  const voiceStatus = target => target.locator('.spirit-voice-status')
  const onlyRequests = endpoint => requests.filter(entry => entry.endpoint === endpoint && entry.stage === 'request')
  const feed = (pcm, label) => page.evaluate(({ data, label }) => window.mediaSmoke.feed(data, label), { data: pcm.toString('base64'), label })
  const voicePhase = (target, phase) => voiceStatus(target).filter({ hasText: new RegExp(`^${phase}$`, 'u') }).waitFor()
  const published = (author, pattern) => poll(async () => (await chat()).messages.find(
    message => message.author === author && pattern.test(message.text)), `${author} publication matching ${pattern}`)
  const writtenMessages = (await chat()).messages.filter(message => message.author === 'owner').length
  const recognized = (index, expected) => poll(async () => {
    const message = (await chat()).messages.filter(entry => entry.author === 'owner')[writtenMessages + index]
    if (!message) return
    const variants = { 幫: '帮', 聽: '听', 見: '见', 嗎: '吗', 說: '说', 後: '后', 訴: '诉', 幾: '几', 點: '点' }
    const speechText = text => text.toLowerCase().replace(/[幫聽見嗎說後訴幾點]/gu, char => variants[char])
      .replace(/\p{P}/gu, ' ').replace(/(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu, '')
      .trim().replace(/\s+/gu, ' ')
    assert.equal(speechText(message.text), speechText(expected))
    return message
  }, `utterance ${index + 1} publication`)
  assert.match(await voiceStatus(page).innerText(),/Astra 原生音频/)
  assert.equal(recorded('astra-pcm').length,0)
  await shot(page,'before-call')
  await button(page, '接通并开麦').click()
  await voicePhase(page, '等你开口')
  assert(requests.every(entry => entry.language == null), 'The browser did not send a language hint')
  assert(requests.some(entry => entry.endpoint === 'fvad.wasm' && entry.status === 200
    && entry.contentType === 'application/wasm'), 'The packaged WebRTC voice detector loaded in Chromium')
  await shot(page, 'phone')
  await page.waitForFunction(() => Date.now() - window.mediaSmoke.captureReady >= 2400)
  assert.equal(await voiceStatus(page).textContent(), '等你开口')
  assert.equal(onlyRequests('audio').length, 0, 'Initial room noise and taps did not start a transcription')
  await feed(clips[0], 'first utterance')
  await voicePhase(page, '正在聆听')
  audio.push(await recognized(0, microphone.words[0]))
  const first = await published('spirit', /听得见，我在这里/u)
  const expectPlayback = async reply => {
    await poll(() => requests.find(entry => entry.endpoint === 'speech' && entry.messageId === reply.id
      && entry.status === 200 && entry.pcmRate === String(sampleRate)), 'real 24 kHz PCM response')
    await poll(() => requests.find(entry => entry.endpoint === 'playing' && entry.messageId === reply.id
      && entry.state === 'start' && entry.status === 200), 'host playback start')
    await page.waitForFunction(() => window.mediaSmoke.nowPlaying())
  }
  await expectPlayback(first)
  assert.equal(onlyRequests('interrupt').length, 0, 'There was no interrupt before the first reply actually played')
  assert.equal(onlyRequests('audio').length, 1, 'Idle noise and the first utterance produce only one ASR request')
  await page.waitForFunction(() => window.mediaSmoke.nowPlaying(0.8))
  await feed(tap, 'tap during playback')
  await delay(400)
  assert.equal(onlyRequests('interrupt').length, 0, 'A transient during actual playback did not interrupt')
  await page.waitForFunction(() => window.mediaSmoke.nowPlaying(0.8))
  await feed(clips[1], 'second utterance')
  const barge = await poll(() => requests.find(entry => entry.endpoint === 'interrupt' && entry.reading === first.id && entry.status === 200),
    'second utterance barges into first playback')
  assert.equal(onlyRequests('audio').length, 1, 'The interrupt precedes the second utterance submission')
  const bargePlayback = await readPlayback(page)
  assert(bargePlayback.stopped.some(item => item.wasPlaying), 'Barge-in stopped an actively playing PCM source')
  const firstListening = bargePlayback.phases.find(item => item.phase === '正在聆听')
  assert(firstListening && firstListening.at >= bargePlayback.inputs[0].at, 'The idle noise and taps did not change the call to listening')
  assert(barge.at >= bargePlayback.inputs[2].at, 'The second utterance, after the tap, triggered barge-in')
  audio.push(await recognized(1, microphone.words[1]))
  const second = await published('spirit', bilingual ? /tell me your other question/iu : /我先听听这件新的事/u)
  assert.equal(onlyRequests('interrupt').length, 1, 'Only the second utterance interrupted before manual stop')
  await expectPlayback(second)
  const manualAt = Date.now()
  await button(page, '打断朗读').click()
  await poll(() => requests.find(entry => entry.endpoint === 'interrupt' && entry.reading === second.id && entry.status === 200),
    'explicit interrupt stops the second reply')
  await page.waitForFunction(at => window.mediaSmoke.stopped.some(item => item.wasPlaying && item.at >= at), manualAt)
  const replies = [first, second]
  if (bilingual) {
    await feed(clips[2], 'third utterance')
    audio.push(await recognized(2, microphone.words[2]))
    const third = await published('spirit', /我会 check the calendar，然后告诉你时间/u)
    replies.push(third)
    await expectPlayback(third)
    await poll(() => requests.find(entry => entry.endpoint === 'playing' && entry.messageId === third.id
      && entry.state === 'end' && entry.status === 200), 'the mixed-language reply finished playing')
    assert.equal(onlyRequests('call').length, 1, 'All three utterances used the same call')
    assert.equal(new Set(onlyRequests('audio').map(entry => entry.callId)).size, 1)
  }
  await button(page, '关麦').click()
  await page.waitForFunction(() => window.mediaSmoke.tracks.length === 1 &&
    window.mediaSmoke.tracks[0].readyState === 'ended' && window.mediaSmoke.fileTracks[0].readyState === 'ended')
  await voicePhase(page, '已关闭麦克风')
  assert.equal(onlyRequests('interrupt').length, 2)
  assert.equal(onlyRequests('audio').length, microphone.words.length, 'Only the expected utterances reached the controlled cloud boundary')
  await button(page, '挂断').click()
  await poll(() => requests.find(entry => entry.endpoint === 'hangup' && entry.status === 200), 'host hangup')
  await button(page, '返回通讯').click()
  assert.equal(await button(page, '视觉').count(), 0, 'Returning to chat hides the visual entry')

  const mobile = await setup({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  await button(mobile, '语音通话').click()
  await button(mobile, '视觉').waitFor()
  await button(mobile, '接通并开麦').click()
  await voicePhase(mobile, '等你开口')
  const mobileWindow = await mobile.locator('.jingshen-window').boundingBox()
  const mobileFish = await mobile.locator('.jingshen-call-orbit .spirit-fish').boundingBox()
  assert(mobileWindow && mobileFish && mobileFish.x >= mobileWindow.x - 1
    && mobileFish.x + mobileFish.width <= mobileWindow.x + mobileWindow.width + 1, 'The call mascot fits the mobile viewport')
  await shot(mobile, 'mobile-call')
  await button(mobile, '挂断').click()
  await mobile.waitForFunction(() => window.mediaSmoke.tracks.some(track => track.readyState === 'ended'))

  const playback = await readPlayback(desktop)
  assert(playback.stopped.filter(item => item.wasPlaying).length >= 2)
  const synthesis = recorded('breeze')
  assert.deepEqual(synthesis.map(r=>r.language),['zh','en',undefined])
  assert.equal(synthesis[2].model,'breeze-tts-2-multilingual')
  assert.equal(recorded('astra-pcm').length,3)
  assert.equal(postedWavs.length,3)
  for (const [i,wav] of postedWavs.entries()) {
    assert.equal(recorded('astra-pcm')[i].sha256,createHash('sha256').update(wav.subarray(44)).digest('hex'))
  }
  assert(recorded('text').some(r=>r.sawObservation))
  assert.equal(recorded('review').length, 0, 'no detached review may revise a voice reply')
  const post = async (path, data) => {
    const response = await network(origin + '/personal-spirit/api/' + path, {
      method: 'POST', headers: { cookie, 'x-personal-spirit':'1',
        'content-type': data instanceof Uint8Array ? 'audio/wav' : 'application/json' },
      body: data instanceof Uint8Array ? data : JSON.stringify(data) })
    const value = await response.json()
    assert(response.ok, JSON.stringify(value))
    return value
  }
  // Verify the real pi-ai serialization of camera frames using a synthetic camera.
  await button(mobile,'视觉').click()
  await button(mobile,'摄像头').click()
  const controls = mobile.locator('.spirit-vision-controls')
  const check = controls.locator('input[type=checkbox]').first()
  await check.check({timeout:8000})
  await button(mobile,'开启摄像头').click()
  await poll(()=>recorded('image').length >= 2,'camera passes through official image input')
  assert.deepEqual(recorded('image').slice(0,2).map(i=>i.frames.length),[1,2])
  await button(mobile,'接通并开麦').click()
  await voicePhase(mobile,'等你开口')
  writeFileSync(wire+'.hold','hold')
  page = mobile
  await feed(clips[0], 'hold until switch')
  await poll(()=>recorded('astra-pcm').length===4,'in-flight audio')
  await post('model',{ provider:'deepseek-official',model:'deepseek-flash' })
  await poll(()=>recorded('aborted').length===1,'model switch canceled HTTP')
  await mobile.waitForFunction(()=>window.mediaSmoke.tracks.every(t=>t.readyState==='ended'))
  await poll(async()=>!(await api(origin,'/personal-spirit/api/vision')).active,'camera stopped')
  const current = await api(origin,'/personal-spirit/api/voice/status')
  assert.equal(current.input?.kind,'deepseek-asr',JSON.stringify(current))
  const { id } = await post('voice/call?' + new URLSearchParams({ consent:current.consent, input:current.input.kind }),{})
  const events = await network(origin + '/personal-spirit/api/voice/events?call='+id,{ headers:{ cookie,'x-personal-spirit':'1' } })
  const reader = events.body.getReader()
  await reader.read()
  const { grant } = await post('voice/unmute?call='+id,{})
  const reply = await post('voice/audio?' + new URLSearchParams({call:id,grant,request:'official-asr'}),postedWavs[0])
  assert.equal(reply.text,'')
  await post('voice/hangup?call='+id,{})
  await reader.cancel()
  assert.equal(recorded('deepseek-asr').length,1)
  assert.equal(recorded('deepseek-asr')[0].sha256,createHash('sha256').update(postedWavs[0]).digest('hex'))
  assert.deepEqual(errors, [])
  const report = join(scratch,'report.json')
  writeFileSync(report, JSON.stringify({
    passed:true, deployment:mode ?? "loopback", runtimeVersion, chromium:browser.version(), package:JSON.parse(readFileSync(join(snapshot,'package.json'))).version,
    server:digest(join(snapshot,'lib/index.js')), client:digest(join(snapshot,'lib/client.js')), archive:archive && digest(archive),
    requests:readWire(), played:replies.length, interruptions:onlyRequests('interrupt').length,
    checks:['consent before recording','native audio PCM matches capture','observation separated from owner text',
      'mute, hangup and reconnect','one and two image inputs','model change aborts camera and pending audio',
      'official DeepSeek ASR multipart WAV matches capture','mobile layout','Breeze playback and barge-in'],
    scope:'Real Web, official pi-ai and speech plugins. Synthetic signals, simulated HTTP responses. No network inference or accuracy test.',
  }, null, 2))
  console.log(report)
}
