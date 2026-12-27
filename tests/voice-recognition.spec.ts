import { afterEach, expect, test, vi } from 'vitest'
import { deepSeekFixture, gptFixture } from './fixtures/media.ts'
import { VoiceService } from '../src/voice-service.ts'
import { encodeVoiceWav } from '../src/voice-audio.ts'
import { cloudImages } from '../src/media-route.ts'
import type { VoiceEvent } from '../src/voice-protocol.ts'

const wav = new Uint8Array(encodeVoiceWav([new Float32Array(16000).fill(.12)], 16_000))
const signal = () => new AbortController().signal
const astra = 'gpt-6.3-astra'
const sound = '语速轻快，伴有短促的提示音。'
const complete = { status: 'completed', model: astra, output: [{ type: 'message', role: 'assistant', status: 'completed',
  content: [{ type: 'output_text', text: JSON.stringify({ text: '你好 hello', sound }) }] }] }

function create(f: ReturnType<typeof gptFixture> | ReturnType<typeof deepSeekFixture>) {
  vi.stubEnv('BREEZE_API_KEY', undefined)
  const submit = vi.fn(async (_input: unknown, _signal: AbortSignal, accepted: (id: string) => void) => accepted('one'))
  const svc = new VoiceService({ ...f, checkActive() {}, submit })
  const events: VoiceEvent[] = []
  const open = async () => {
    const { input, consent } = await svc.availability()
    const call = await svc.open({ input: input!.kind, consent })
    svc.attach(call.id, event => events.push(event))
    const { grant } = svc.unmute(call.id)
    return { call, grant, send: (id = 'request') => svc.input(call.id, id, wav, signal(), grant) }
  }
  return { svc, submit, events, open }
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs() })

test('0.4.0-rc.1 resolves the explicit ready DeepSeek cloud provider only and passes the final WAV to that registration', async () => {
  const f = deepSeekFixture()
  const { svc, open, submit } = create(f)
  const fetch = vi.spyOn(globalThis,'fetch').mockRejectedValue(new Error('no direct http'))
  const { send } = await open()
  expect(f.speechToText.transcribe).not.toHaveBeenCalled()
  await send()
  expect(f.speechToText.transcribe).toHaveBeenCalledWith(expect.objectContaining({ providerId: 'deepseek-asr', audio: wav, language: 'auto' }), expect.any(AbortSignal))
  expect(submit).toHaveBeenCalledOnce()
  await expect(send()).rejects.toThrow('重复')
  f.selection.providerId = 'sensevoice-local'
  await expect(send('two')).rejects.toThrow('未就绪')
  expect(fetch).not.toHaveBeenCalled()
  expect(f.speechToText.transcribe).toHaveBeenCalledOnce()
  svc.close()
})

test.each(['loading','local','unselected','custom','missing'])('unavailable DeepSeek %s cannot silently dispatch or inherit old ASR settings', async mode => {
  const f = deepSeekFixture()
  const { svc } = create(f)
  vi.stubEnv('JINGSHEN_ASR_BASE_URL','https://custom.invalid')
  vi.stubEnv('SPIRIT_TTS_PROTOCOL','openai')
  if (mode === 'unselected') f.selection.providerId = 'another'
  if (mode === 'local') f.info.location = 'host-local'
  if (mode === 'loading') f.info.preparation.phase = 'loading'
  if (mode === 'custom') f.deepseekAuth.candidates.mockReturnValue([{ endpoint: 'https://custom.invalid/v1/tools/asr' }])
  if (mode === 'missing') f.ctx.get = (() => undefined) as typeof f.ctx.get
  expect(await svc.availability()).toMatchObject({ input: null, output: null, inputError: expect.any(String) })
  expect(f.speechToText.transcribe).not.toHaveBeenCalled()
  svc.close()
})

test('exact OpenAI route uses raw audio on Responses and separates sound observation from owner speech', async () => {
  const f = gptFixture()
  const { svc, open, submit } = create(f)
  const fetch = vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(complete))
  const { send, call, grant } = await open()
  expect(JSON.stringify(await svc.availability())).not.toContain('synthetic')
  expect(fetch).not.toHaveBeenCalled()
  expect(await send()).toEqual({ text: '你好 hello', sound })
  const [url, init] = fetch.mock.calls[0]!
  expect(url).toBe('https://api.openai.com/v1/responses')
  expect(init?.redirect).toBe('error')
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer synthetic')
  const body = JSON.parse(String(init!.body))
  expect(body).toMatchObject({ store: false, model: astra, reasoning: { effort: 'max' } })
  expect(body.tools).toBeUndefined()
  expect(body.input).toHaveLength(1)
  expect(body.input[0].content[0]).toEqual({ type: 'input_audio', format: { type: 'audio/pcm', sample_rate: 16000 },
    audio_url: 'data:audio/pcm;base64,' + Buffer.from(wav.subarray(44)).toString('base64') })
  expect(submit.mock.calls[0]?.[0]).toEqual({ requestId: expect.stringMatching(/^voice:[a-f0-9]{64}$/), text: '你好 hello' })
  expect(svc.hearing()).toMatchObject([{ owner: 'one', source: astra, sound }])
  svc.mute(call.id, grant)
  expect(svc.hearing()).toEqual([])
  await expect(send('old')).rejects.toThrow()
  const fresh = svc.unmute(call.id)
  expect(fresh.grant).not.toEqual(grant)
  await expect(send('old-again')).rejects.toThrow()
  expect(fetch).toHaveBeenCalledOnce()
  svc.close()
})

test('other GPT routes require distinct explicit transcription consent and use multipart WAV', async () => {
  const f = gptFixture()
  f.route.model = 'gpt-6.2-astra'
  const { svc, open } = create(f)
  const fetch = vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({ text: '测试' }))
  const { consent, input } = await svc.availability()
  expect(input?.kind).toBe('gpt-transcribe')
  await expect(svc.open({ consent, input: 'native-audio' })).rejects.toThrow()
  const { send } = await open()
  await send()
  const [url, init] = fetch.mock.calls[0]!
  expect(url).toBe('https://api.openai.com/v1/audio/transcriptions')
  expect((init?.body as FormData).get('model')).toBe('gpt-transcribe')
  expect(await ((init?.body as FormData).get('file') as File).arrayBuffer()).toEqual(wav.buffer)
  expect(svc.hearing()).toEqual([])
  svc.close()
})

test.each(['openai-codex','custom','no-key','local','other-wire'])('no credential transplant or audio on %s', async mode => {
  const f = gptFixture()
  const { svc } = create(f)
  if (mode === 'local') f.profile.baseURL = 'http://127.0.0.1:8888'
  else if (mode === 'other-wire') f.profile.api = 'openai-completions'
  else if (mode === 'no-key') {
    vi.stubEnv('OPENAI_API_KEY', 'wrong')
    f.credentials.resolve.mockResolvedValue(undefined)
  } else f.route.provider = mode
  expect((await svc.availability()).input).toBeNull()
  if (mode === 'local' || mode === 'custom') expect(cloudImages(f.ctx, f.route)).toBe(false)
  svc.close()
})

test.each(['rejected','malformed','refused','different-model','incomplete','oversize'])('OpenAI %s fails closed without retrying or forwarding sensitive errors', async mode => {
  const { svc, submit, open } = create(gptFixture())
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mode === 'rejected'
    ? new Response('private credential',{ status: 401 })
    : Response.json(mode === 'different-model' ? { ...complete, model: 'other' } : mode === 'incomplete' ? { ...complete, status: 'incomplete' }
      : mode === 'refused' ? { ...complete, output: [{ type: 'refusal' }] } : mode === 'oversize' ? 'X'.repeat(300000) : { error: 'private credential' }))
  const { send } = await open()
  await expect(send()).rejects.toThrow(/OpenAI|云端/u)
  await expect(send('again')).rejects.toThrow('授权已结束')
  expect(submit).not.toHaveBeenCalled()
  expect(fetch).toHaveBeenCalledOnce()
  svc.close()
})

test.each(['model','revoke','pause','disconnect'])('%s cancels inflight requests and drops late results', async mode => {
  const f = gptFixture()
  const { svc, submit, open } = create(f)
  const { promise, resolve } = Promise.withResolvers<Response>()
  const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValue(promise)
  const { send, call, grant } = await open()
  const pending = send()
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
  if (mode === 'model') { f.route.model = 'changed'; svc.invalidate() }
  if (mode === 'revoke') svc.mute(call.id, grant)
  if (mode === 'pause') svc.pause()
  if (mode === 'disconnect') svc.hangup(call.id)
  expect(fetch.mock.calls[0]![1]?.signal?.aborted).toBe(true)
  resolve(Response.json(complete))
  await expect(pending).rejects.toThrow()
  expect(submit).not.toHaveBeenCalled()
  svc.close()
})

test('changing model before call and during recording cannot reuse the preview or dispatch media', async () => {
  const f = gptFixture()
  const { svc, open } = create(f)
  const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'))
  const view = await svc.availability()
  f.route.model = 'gpt-6.2-astra'
  await expect(svc.open({ consent: view.consent, input: view.input?.kind })).rejects.toThrow()
  const { send } = await open()
  f.route.model = astra
  await expect(send()).rejects.toThrow()
  expect(fetch).not.toHaveBeenCalled()
  svc.close()
})

test('changing the host speech preference revokes an existing silent microphone without waiting for another upload', async () => {
  const f = deepSeekFixture()
  const { svc, open, events } = create(f)
  const { send } = await open()
  f.selection.providerId = 'sensevoice-local'
  f.change.resolve()
  await vi.waitFor(() => expect(events.at(-1)?.type).toBe('closed'))
  await expect(send()).rejects.toThrow('通话已结束')
  expect(f.speechToText.transcribe).not.toHaveBeenCalled()
  svc.close()
})

test('a legacy call without an explicit selection grants neither input nor Breeze', async () => {
  const { svc } = create(gptFixture())
  vi.stubEnv('BREEZE_API_KEY', 'synthetic')
  const call = await svc.open()
  expect(call).toMatchObject({ input: false, output: null, neural: false })
  svc.close()
})
