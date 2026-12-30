import { createHash, randomUUID } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { MessageId, freezeMessage, type GenerateOptions, type LlmCallConfig, type StreamChunk, type UserMessage } from '@deepseek-ai/dsh-llm'
import { deepSeekFixture, gptFixture } from './fixtures/media.ts'
import { encodeVoiceWav } from '../src/voice-audio.ts'
import { VoiceService } from '../src/voice-service.ts'
import { LiveVision } from '../src/vision.ts'
import type { VoiceEvent } from '../src/voice-protocol.ts'

// Two synthetic 16px JPEGs. No network, device, image classifier or speech recognizer.
const header = '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABLAAEBAAAAAAAAAAAAAAAAAAAA'
const middle = 'EBAAAAAAAAAAAAAAAAAAAABhABAAAAAAAAAAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIABAAEAMBIgACEQADEQD/2gAMAwEAAhEDEQA/A'
const front = header + 'Bw' + middle + 'JmAVGz/2Q=='
const back = header + 'Bg' + middle + 'IsAVCX/2Q=='
const digest = (data: string) => createHash('sha256').update(Buffer.from(data, 'base64')).digest('hex')
const audio = new Uint8Array(encodeVoiceWav([Float32Array.from({ length: 16000 }, (_, i) => Math.sin(i * 0.1) / 10)], 16_000))
const question = '现在画面里有什么，和刚才一样吗？'
const heard = { text: question, sound: '前景人声带疑问语气' }
const astra = 'gpt-6.3-astra'
const hearing = () => Response.json({ status: 'completed', model: astra, output: [
  { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(heard) }] },
] })
const finished: StreamChunk = { type: 'finish', reason: { kind: 'stop' } }
const images = (options: GenerateOptions) => options.messages.flatMap(message => message.content.flatMap(part =>
  part.type === 'image' ? [part.attachment.attachmentId] : []))
async function collect(stream: AsyncIterable<StreamChunk>) {
  const chunks: StreamChunk[] = []
  for await (const chunk of stream) chunks.push(chunk)
  return chunks
}
const cleanup: Array<() => void> = []
afterEach(() => {
  cleanup.splice(0).forEach(stop => stop())
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

async function fixture(useAstra = false, withBreeze = false) {
  vi.stubEnv('BREEZE_API_KEY', withBreeze ? 'fixture' : undefined)
  const deep = deepSeekFixture(), provider = useAstra ? gptFixture() : deep
  deep.speechToText.transcribe.mockResolvedValue({ text: question })
  const { ctx, selected } = provider
  const network = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    if (!useAstra) throw new Error('只允许测试注册表转写')
    return hearing()
  })
  const native = vi.fn(async function* (_options: GenerateOptions): AsyncGenerator<StreamChunk> {
    yield { type: 'text-delta', index: 0, text: '合成回复' }
    yield finished
  })
  const prepare = vi.fn(async (config: LlmCallConfig) => ({ config, stream: native, inputModalities: ['text', 'image'] }))
  const store = vi.fn(async ([part]: { data: string }[]) =>
    [{ type: 'image', attachment: { attachmentId: digest(part!.data), mediaType: 'image/jpeg' } }])
  Object.assign(ctx, { llm: { ...ctx.llm, prepareCall: prepare }, attachments: { admitPromptContent: store } })
  const login = new AbortController(), cut = vi.fn()
  const sent: UserMessage[] = []
  const voice = new VoiceService({ ctx, selected, mainId: 'main', checkActive() {}, cutGeneration: cut,
    async submit({ text, requestId }, _, accepted) {
      const id = MessageId('owner:' + requestId)
      sent.push(freezeMessage({ id, source: { kind: 'user' }, role: 'user', content: [{ type: 'text', text }] }))
      accepted(id)
    } })
  const connect = async () => {
    const info = await voice.availability()
    const { id } = await voice.open({ consent: info.consent, input: info.input!.kind, output: info.output?.provider }, { login: login.signal, current: () => true })
    const events: VoiceEvent[] = []
    voice.attach(id, value => events.push(value))
    const { grant } = voice.unmute(id)
    return { id, grant, events }
  }
  const { id, grant, events } = await connect()
  const vision = new LiveVision(() => true)
  const observe = vi.fn(async () => { throw new Error('不应派发独立视觉判断') })
  let token = vision.start('camera', { login: login.signal, current: () => true, route: selected(), remember: false, observe })
  vision.bindCall(token, voice.video(id, login.signal))
  let seq = 0
  const stage = (request: string, data: string, capturedAt = Date.now()) => {
    const speech = { call: id, grant, request }
    const source = voice.video(id, login.signal, speech)
    vision.bindCall(token, source)
    return vision.frame({ token, seq: ++seq, capturedAt, data, speech }, source.stage)
  }
  const heartbeat = () => vision.frame({ token, seq: ++seq, capturedAt: Date.now() })
  const ask = (request: string) => voice.input(id, request, audio, new AbortController().signal, grant)
  const admit = (turn = sent.length) => voice.admit(turn, [sent.at(-1)!])
  const flip = () => { token = vision.switchCamera(token).token }
  const original = vi.fn(async function* () { yield finished })
  const request = (overrides: Partial<GenerateOptions> = {}) => {
    const options: GenerateOptions = {
      ...selected() as LlmCallConfig, sessionId: 'main' as GenerateOptions['sessionId'], signal: new AbortController().signal,
      maxTokens: 4096, messages: sent.slice(), tools: [{ name: 'jingshen_work', description: '交接', parameters: {} }],
      ...overrides,
    }
    Object.freeze(options.messages)
    return Object.freeze(options)
  }
  const run = (options = request()) => collect(voice.stream(options, original))
  cleanup.push(() => { voice.close(); vision.stop() })
  return { voice, vision, events, login, id, grant, token, connect, cut, observe, heartbeat, flip, stage, ask, admit, sent, request, run,
    asr: deep.speechToText.transcribe, network, store, native, prepare, original }
}

it('pins the actual utterance frame, not the next scene or an asynchronous label; preserves raw turns, tools and retries', async () => {
  const f = await fixture()
  const first = randomUUID(), second = randomUUID()
  expect(f.heartbeat()).toBe(true)
  // VAD closed after an unrelated heartbeat. A later question has already submitted its own pixels.
  expect(f.stage(first, front, Date.now() - 900)).toBe(true)
  expect(f.stage(second, back)).toBe(true)
  await f.ask(first)
  f.admit()
  expect(f.asr).toHaveBeenCalledWith(expect.objectContaining({ audio }), expect.any(AbortSignal))
  expect(f.network).not.toHaveBeenCalled()
  expect(f.sent[0]!.content).toEqual([{ type: 'text', text: question }])
  const frozen = f.request()
  await f.run(frozen)
  expect(f.original).not.toHaveBeenCalled()
  const combined = f.native.mock.calls[0]![0]
  expect(combined).toMatchObject({ sessionId: 'main', purpose: 'jingshen-call', provider: 'deepseek-official', model: 'deepseek-flash',
    maxTokens: 4096, tools: frozen.tools })
  expect(images(combined)).toEqual([digest(front)])
  expect(images(frozen)).toEqual([])
  expect(combined.messages[0]!.content[0]).toEqual({ type: 'text', text: question })
  expect(combined.messages[0]).not.toHaveProperty('source')
  for (const secret of [f.token, f.grant, f.id, front]) expect(JSON.stringify(combined)).not.toContain(secret)
  expect(JSON.stringify(f.voice.context())).not.toContain(digest(front))
  await f.ask(second)
  f.voice.admit(1, [])
  await f.run(frozen)
  expect(images(f.native.mock.calls[1]![0])).toEqual([digest(front)])
  f.voice.finish(1)
  f.admit(2)
  await f.run()
  const secondRequest = f.native.mock.calls[2]![0]
  expect(images(secondRequest)).toEqual([digest(front), digest(back)])
  expect(secondRequest.messages[0]).toEqual(f.sent[0])
  expect(JSON.stringify(secondRequest.messages[1])).toMatch(/对照帧.*这句发言时的画面/s)
  f.voice.finish(2)
  await f.run()
  expect(f.original).toHaveBeenCalledOnce()
  expect(f.observe).not.toHaveBeenCalled()
})

it('sends raw PCM and one validated JPEG to Astra for hearing, then the exact words and an image to the main adapter', async () => {
  const f = await fixture(true)
  const request = randomUUID()
  expect(f.stage(request, front)).toBe(true)
  expect(await f.ask(request)).toEqual(heard)
  const [url, init] = f.network.mock.calls[0]!
  expect(url).toBe('https://api.openai.com/v1/responses')
  const body = JSON.parse(String(init!.body))
  expect(body).toMatchObject({ model: astra, store: false })
  expect(body.tools).toBeUndefined()
  expect(body.input[0].content).toEqual([
    { type: 'input_audio', format: { type: 'audio/pcm', sample_rate: 16000 },
      audio_url: 'data:audio/pcm;base64,' + Buffer.from(audio.subarray(44)).toString('base64') },
    { type: 'input_image', image_url: 'data:image/jpeg;base64,' + front },
    { type: 'input_text', text: expect.any(String) },
  ])
  f.admit()
  expect(f.voice.context()).toMatchObject([{ heard: { sound: heard.sound }, picture: { source: 'camera' } }])
  expect(f.sent[0]!.content).toEqual([{ type: 'text', text: question }])
  await f.run()
  expect(images(f.native.mock.calls[0]![0])).toEqual([digest(front)])
  expect(f.network).toHaveBeenCalledOnce()
})

it('re-samples a stationary view without duplicating it and starts a new timeline on camera switch', async () => {
  const f = await fixture()
  const deadline = f.vision.snapshot().deadline
  for (const [i, data] of [front, front, back].entries()) {
    if (i === 2) f.flip()
    const key = randomUUID()
    expect(f.stage(key, data, Date.now() - (2 - i) * 50)).toBe(true)
    await f.ask(key)
    f.admit()
    await f.run()
    expect(images(f.native.mock.calls[i]![0])).toEqual([digest(data)])
    f.voice.finish(i + 1)
  }
  expect(f.vision.snapshot().deadline).toBe(deadline)
  expect(f.store).toHaveBeenCalledTimes(3)
  expect(f.vision.owns(f.token, f.login.signal)).toBe(false)
  expect(f.vision.owns(f.token, f.login.signal, true)).toBe(true)
  expect(() => f.vision.poll(f.token)).toThrow()
  f.vision.stop(f.token)
  expect(f.vision.snapshot().active).toBe(false)
})

it('does not bind similar text, another main turn, project, compaction, user principal, wrong route or a replay', async () => {
  const f = await fixture()
  const key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  expect(f.stage(key, back)).toBe(false)
  await f.ask(key)
  expect(() => f.stage(key, back)).toThrow()
  f.admit()
  const original = f.sent[0]!
  const unrelated = [
    f.request({ messages: [{ ...original, id: MessageId('other') }] }),
    f.request({ messages: [{ ...original, source: { kind: 'user', principal: {} } } as UserMessage] }),
    f.request({ sessionId: 'worker' as GenerateOptions['sessionId'] }),
    f.request({ purpose: 'compaction' as GenerateOptions['purpose'] }), f.request({ model: 'other' }),
  ]
  for (const options of unrelated) await f.run(options)
  f.voice.finish(1)
  f.admit(2)
  await f.run()
  expect(f.native).not.toHaveBeenCalled()
  expect(f.original).toHaveBeenCalledTimes(unrelated.length + 1)
})

it('cannot transfer a call to a new peer or use the same camera from a second call, even on the same login', async () => {
  const f = await fixture(), second = await f.connect()
  expect(() => f.voice.video(f.id, new AbortController().signal)).toThrow()
  expect(() => f.voice.video(f.id, f.login.signal, { grant: second.grant, request: randomUUID() })).toThrow()
  expect(() => f.vision.bindCall(f.token, f.voice.video(second.id, f.login.signal))).toThrow()
  await f.ask(randomUUID())
  f.admit()
  const source = { kind: 'native' as const, sessionId: 'main', seq: 90, turn: 1 }
  f.voice.finish(1)
  f.voice.delivered({ source, id: 'spoken', text: '当前通话的回复' })
  expect(f.events.at(-1)?.type).toBe('speech')
  expect(second.events.at(-1)?.type).toBe('ready')
  f.voice.hangup(f.id)
  expect(f.vision.snapshot().active).toBe(false)
  const replacement = await f.connect()
  f.voice.delivered({ source, id: 'late', text: '上一通话的晚到回复' })
  expect(replacement.events.at(-1)?.type).toBe('ready')
  f.voice.delivered({ source: { ...source, turn: 2 }, id: 'new', text: '正常主页消息' })
  expect(replacement.events.at(-1)?.type).toBe('speech')
})

it.each(['expired queue', 'expired dispatch', 'no picture', 'switch', 'stop', 'mic', 'login'] as const)(
  'forgets pixels on %s without borrowing other samples', async action => {
    let now = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    const f = await fixture()
    const key = randomUUID()
    expect(f.stage(action === 'no picture' ? randomUUID() : key, front)).toBe(true)
    const tick = () => { now += 8000; f.heartbeat() }
    if (action === 'expired queue') { tick(); tick() }
    await f.ask(key)
    f.admit()
    if (action === 'expired dispatch') { tick(); tick(); tick(); tick() }
    if (action === 'switch') f.flip()
    if (action === 'stop') f.vision.stop()
    if (action === 'mic') f.voice.mute(f.id, f.grant)
    if (action === 'login') f.login.abort()
    expect(f.voice.context()).toMatchObject([{ picture: null }])
    await f.run()
    expect(f.original).toHaveBeenCalledOnce()
    expect(f.native).not.toHaveBeenCalled()
  })

it('discards late joint hearing when a camera flips and keeps the independent microphone usable', async () => {
  const f = await fixture(true), key = randomUUID(), held = Promise.withResolvers<Response>()
  f.network.mockReturnValueOnce(held.promise)
  expect(f.stage(key, front)).toBe(true)
  const pending = f.ask(key)
  await vi.waitFor(() => expect(f.network).toHaveBeenCalledOnce())
  f.flip()
  expect(f.network.mock.calls[0]![1]!.signal?.aborted).toBe(true)
  held.resolve(hearing())
  expect(await pending).toEqual({ text: '', sceneEnded: true })
  expect(f.sent).toHaveLength(0)
  expect(await f.ask(randomUUID())).toEqual(heard)
  expect(String(f.network.mock.calls[1]![1]!.body)).not.toContain('input_image')
})

it.each(['switch', 'stop', 'hangup', 'logout', 'mute'] as const)(
  'cancels the exact main inference when a provider ignores %s and sends a late reply', async action => {
    const f = await fixture(), key = randomUUID()
    const held = Promise.withResolvers<void>()
    f.native.mockImplementationOnce(async function* () {
      await held.promise
      yield { type: 'text-delta', index: 0, text: '过期回复' }
      yield finished
    })
    expect(f.stage(key, front)).toBe(true)
    await f.ask(key)
    f.admit()
    const pending = f.run()
    await vi.waitFor(() => expect(f.native).toHaveBeenCalledOnce())
    if (action === 'switch') f.flip()
    if (action === 'stop') f.vision.stop()
    if (action === 'hangup') f.voice.hangup(f.id)
    if (action === 'logout') f.login.abort()
    if (action === 'mute') f.voice.mute(f.id, f.grant)
    expect(f.native.mock.calls[0]![0].signal?.aborted).toBe(true)
    expect(f.cut).toHaveBeenCalledExactlyOnceWith({ ownerMessageId: f.sent[0]!.id, revoked: true })
    held.resolve()
    await expect(pending).rejects.toThrow()
  })

it('rechecks native image capability on the exact adapter at dispatch', async () => {
  const f = await fixture(), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  await f.ask(key)
  f.admit()
  f.prepare.mockImplementationOnce(async config => ({ config, stream: f.native, inputModalities: ['text'] }))
  await expect(f.run()).rejects.toThrow('不支持图像')
  expect(f.native).not.toHaveBeenCalled()
  expect(f.original).not.toHaveBeenCalled()
})

it('rejects a replayed capture time under a later sequence, even if the request id is changed', async () => {
  const f = await fixture()
  const now = Date.now()
  expect(f.stage(randomUUID(), front, now)).toBe(true)
  expect(f.stage(randomUUID(), back, now)).toBe(false)
  expect(f.stage(randomUUID(), back, now - 1)).toBe(false)
  expect(f.stage(randomUUID(), back, now + 1)).toBe(true)
})

it('keeps duplicate browser ids on different calls distinct and fails closed on a mixed turn', async () => {
  const f = await fixture(), other = await f.connect(), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  await f.ask(key)
  await f.voice.input(other.id, key, audio, new AbortController().signal, other.grant)
  expect(f.sent[0]!.id).not.toBe(f.sent[1]!.id)
  f.voice.admit(1, f.sent)
  expect(f.voice.context()).toEqual([])
  expect(f.vision.snapshot(scope => f.voice.canObserve(scope)).active).toBe(false)
  await f.run()
  expect(f.native).not.toHaveBeenCalled()
  f.voice.delivered({ id: 'mixed', source: { kind: 'native', sessionId: 'main', seq: 7, turn: 1 }, text: '正文' })
  expect(f.events.at(-1)?.type).toBe('ready')
  expect(other.events.at(-1)?.type).toBe('ready')
})

it('drops an invalid photo before any cloud request and continues with speech alone', async () => {
  const f = await fixture(true), key = randomUUID()
  f.store.mockRejectedValueOnce(new Error('malformed'))
  expect(f.stage(key, front)).toBe(true)
  expect(await f.ask(key)).toEqual(heard)
  expect(String(f.network.mock.calls[0]![1]!.body)).not.toContain('input_image')
  f.admit()
  await f.run()
  expect(f.native).not.toHaveBeenCalled()
  expect(await f.ask(randomUUID())).toEqual(heard)
})

it('withdraws only the old scene from the delivery queue and rejects a late commit without recalling unrelated text', async () => {
  const f = await fixture(), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  await f.ask(key)
  f.admit()
  await f.run()
  const source = { kind: 'native' as const, sessionId: 'main', seq: 7, turn: 1 }
  f.voice.delivered({ id: 'scene', source, text: '刚才画面' })
  f.voice.delivered({ id: 'text', source: { ...source, turn: 2 }, text: '与画面无关' })
  expect(f.events.map(event => event.type)).toEqual(['ready','speech','speech'])
  f.flip()
  expect(f.events.at(-1)).toEqual({ type: 'withdrawn', id: 'scene' })
  expect(() => f.voice.assertDelivery(1)).toThrow('已撤回')
  f.voice.finish(1)
  f.voice.delivered({ id: 'late', source, text: '旧场景晚回包' })
  expect(f.events).toHaveLength(4)
  f.voice.playing(f.id, 'text', true)
  f.voice.playing(f.id, 'text', false)
  expect(() => f.voice.assertDelivery(2)).not.toThrow()
})

it('aborts live Breeze playback on camera revocation, without retrying or re-synthesizing the old reply', async () => {
  const f = await fixture(false, true), key = randomUUID()
  f.network.mockImplementationOnce(async (_url, init) => new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(Uint8Array.of(22, 3))
      init?.signal?.addEventListener('abort', () => controller.error(init.signal!.reason), { once: true })
    },
  }), { headers: { 'content-type': 'audio/pcm' } }))
  expect(f.stage(key, front)).toBe(true)
  await f.ask(key)
  f.admit()
  await f.run()
  f.voice.finish(1)
  const source = { kind: 'native' as const, sessionId: 'main', seq: 7, turn: 1 }
  f.voice.delivered({ id: 'reply', source, text: '合成回复' })
  const speech = () => f.voice.speech(f.id, 'reply', new AbortController().signal)[Symbol.asyncIterator]()
  const stream = speech()
  expect((await stream.next()).value).toEqual(Uint8Array.of(22, 3))
  expect(JSON.parse(String(f.network.mock.calls[0]![1]?.body))).toMatchObject({ text: '合成回复' })
  f.voice.playing(f.id, 'reply', true)
  f.vision.stop()
  expect(f.network.mock.calls[0]![1]?.signal?.aborted).toBe(true)
  await expect(stream.next()).rejects.toThrow()
  await expect(speech().next()).rejects.toThrow('播放队列')
  expect(f.network).toHaveBeenCalledOnce()
  expect(f.events.at(-1)).toEqual({ type: 'withdrawn', id: 'reply' })
})

it('cannot substitute a new lens for a delayed recording of the same question', async () => {
  const f = await fixture(true), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  f.flip()
  expect(f.stage(key, back)).toBe(false)
  await f.ask(key)
  expect(String(f.network.mock.calls[0]![1]!.body)).not.toContain('input_image')
  f.admit()
  await f.run()
  expect(f.native).not.toHaveBeenCalled()
})

it('a lost upload acknowledgement suppresses a staged image at both provider boundaries', async () => {
  const f = await fixture(true), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  await f.voice.input(f.id, key, audio, new AbortController().signal, f.grant, 'timeout')
  expect(f.store).not.toHaveBeenCalled()
  expect(String(f.network.mock.calls[0]![1]!.body)).not.toContain('input_image')
  f.admit()
  expect(f.voice.context()).toMatchObject([{ pictureStage: 'timeout', picture: null }])
  await f.run()
  expect(f.native).not.toHaveBeenCalled()
  expect(f.original).toHaveBeenCalledOnce()
  expect(f.events.at(-1)).toMatchObject({ type: 'picture', stage: 'timeout' })
  expect(() => f.stage(key, back)).toThrow()
})

it('reports the same utterance through host admission, actual model stream and routed delivery', async () => {
  const f = await fixture(), key = randomUUID()
  expect(f.stage(key, front)).toBe(true)
  await f.voice.input(f.id, key, audio, new AbortController().signal, f.grant, 'sent')
  expect(f.events.at(-1)).toEqual({ type: 'picture', request: key, stage: 'paired', seq: 1 })
  f.admit()
  await f.run()
  expect(f.events.at(-1)).toEqual({ type: 'picture', request: key, stage: 'dispatched', seq: 1 })
  f.voice.finish(1)
  f.voice.delivered({ id: 'reply', text: '收到', source: { kind: 'native', sessionId: 'main', seq: 7, turn: 1 } })
  expect(f.events.at(-1)).toMatchObject({ type: 'speech', request: key })
  for (const privateValue of [front, f.token, f.grant, f.id]) expect(JSON.stringify(f.events)).not.toContain(privateValue)
})

it.each(['missing', 'invalid', 'main rejected'] as const)('reports %s without inventing a dispatched picture', async failure => {
  const f = await fixture(), key = randomUUID()
  if (failure !== 'missing') expect(f.stage(key, front)).toBe(true)
  if (failure === 'invalid') f.store.mockRejectedValueOnce(new Error('private rejection'))
  if (failure === 'main rejected') f.prepare.mockImplementationOnce(async config => ({ config, stream: f.native, inputModalities: ['text'] }))
  await f.voice.input(f.id, key, audio, new AbortController().signal, f.grant, 'sent')
  f.admit()
  if (failure === 'main rejected') await expect(f.run()).rejects.toThrow('不支持图像')
  else await f.run()
  const stage = failure === 'missing' ? 'unpaired' : failure === 'invalid' ? 'invalid' : 'failed'
  expect(f.events.at(-1)).toMatchObject({ type: 'picture', request: key, stage })
  expect(f.native).not.toHaveBeenCalled()
  expect(JSON.stringify(f.events)).not.toContain('private rejection')
})
