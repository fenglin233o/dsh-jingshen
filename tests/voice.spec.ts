import type { Context } from '@deepseek-ai/cordis'
import type { Agent, AssistantStreamFrame } from '@deepseek-ai/dsh-agent'
import { MessageId, type UserMessage } from '@deepseek-ai/dsh-llm'
import { afterEach, expect, test, vi } from 'vitest'
import { encodeVoiceWav, SpeechGate } from '../src/voice-audio.ts'
import type { VoiceEvent } from '../src/voice-protocol.ts'
import { VoiceService, validateVoiceWav } from '../src/voice-service.ts'
import { NativeVoiceTurns } from '../src/voice-native.ts'
import { deepSeekFixture } from './fixtures/media.ts'

const silence = () => new Float32Array(320)
const speech = () => new Float32Array(320).fill(0.1)
const recording = () => new Uint8Array(encodeVoiceWav([speech(), speech()], 16_000))
const signal = () => new AbortController().signal

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs() })

test('microphone onset interrupts before a complete recording and keeps the leading speech', () => {
  const begin = vi.fn(), complete = vi.fn<(frames: Float32Array[]) => void>()
  const gate = new SpeechGate(begin, complete)
  for (let index = 0; index < 14; index++) gate.frame(silence(), true, false)
  for (let index = 0; index < 9; index++) gate.frame(speech().fill(index % 2 ? .05 : .1), true, true)
  expect(begin).toHaveBeenCalledTimes(1)
  expect(complete).not.toHaveBeenCalled()
  for (let index = 0; index < 38; index++) gate.frame(silence(), false, false)
  const frames = complete.mock.calls[0]![0]
  const wav = new Uint8Array(encodeVoiceWav(frames, 16_000))
  expect(frames[14]?.[0]).toBeCloseTo(0.1)
  expect(() => validateVoiceWav(wav)).not.toThrow()
  expect(() => validateVoiceWav(wav.subarray(0, 45))).toThrow()
})

test('rejects steady false positives, detects softer speech in quiet and joins a brief pause', () => {
  const begin = vi.fn(), complete = vi.fn()
  const gate = new SpeechGate(begin, complete)
  const quietSpeech = (i: number) => speech().fill(i % 2 ? .002 : .005)
  for (let i = 0; i < 40; i++) gate.frame(speech(), false, true)
  expect(begin).not.toHaveBeenCalled()
  for (let i = 0; i < 12; i++) gate.frame(silence(), false, false)
  for (let i = 0; i < 20; i++) gate.frame(quietSpeech(i), false, true)
  for (let i = 0; i < 32; i++) gate.frame(silence(), false, false)
  for (let i = 0; i < 20; i++) gate.frame(quietSpeech(i), false, true)
  expect(begin).toHaveBeenCalledOnce()
  expect(complete).not.toHaveBeenCalled()
  for (let i = 0; i < 38; i++) gate.frame(silence(), false, false)
  expect(complete).toHaveBeenCalledOnce()
})

test('only delivered text reaches synthesis and cutting the playback preserves the subsequent owner input', async () => {
  vi.stubEnv('BREEZE_API_KEY', 'server-only-key')
  const { ctx, selected } = deepSeekFixture()
  const synth = vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => Promise.resolve(new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(Uint8Array.of(1, 2))
      init?.signal?.addEventListener('abort', () => controller.error(init.signal!.reason), { once: true })
    },
  }), { headers: { 'content-type': 'audio/pcm' } })))
  const submit = vi.fn(async (input: { requestId: string; text: string }, _signal: AbortSignal, accepted: (id: string) => void) => {
    accepted(`host:${input.requestId}`)
    return { accepted: true }
  })
  const stopMedia = vi.fn()
  const cutGeneration = vi.fn()
  const voice = new VoiceService({ ctx, selected, checkActive() {}, submit, onPlaying: () => stopMedia, cutGeneration })
  expect(JSON.stringify(await voice.availability())).not.toContain('server-only-key')
  const opened = await voice.open({ consent: (await voice.availability()).consent, input: 'deepseek-asr', output: 'breezeblue' })
  const events: VoiceEvent[] = []
  voice.attach(opened.id, event => events.push(event))
  const { grant } = voice.unmute(opened.id)
  await expect(voice.speech(opened.id, 'unapproved', signal())[Symbol.asyncIterator]().next()).rejects.toThrow()
  expect(synth).not.toHaveBeenCalled()
  const delivered = { id: 'approved', text: '你好，我在听。', tone: 'gentle' } as const
  voice.delivered(delivered); voice.delivered(delivered)
  expect(events.filter(event => event.type === 'speech')).toHaveLength(1)
  const stream = voice.speech(opened.id, delivered.id, signal())[Symbol.asyncIterator]()
  await expect(stream.next()).resolves.toEqual({ done: false, value: Uint8Array.of(1, 2) })
  expect(JSON.parse(String(synth.mock.calls[0]![1]?.body))).toMatchObject({ text: delivered.text, model_id: 'breeze-tts-2' })
  voice.playing(opened.id, delivered.id, true)
  voice.interrupt(opened.id, 1)
  await expect(stream.next()).rejects.toThrow()
  expect(stopMedia).toHaveBeenCalledTimes(1)
  expect(cutGeneration).not.toHaveBeenCalled()
  await expect(voice.input(opened.id, 'later', recording(), signal(), grant)).resolves.toEqual({ text: '我想谈另一件事' })
  const receipt = submit.mock.calls[0]![0].requestId
  expect(receipt).toMatch(/^voice:[a-f0-9]{64}$/)
  expect(submit).toHaveBeenCalledWith({ requestId: receipt, text: '我想谈另一件事' }, expect.any(AbortSignal), expect.any(Function))
  voice.interrupt(opened.id, 1, 'not-accepted')
  expect(cutGeneration).not.toHaveBeenCalled()
  voice.interrupt(opened.id, 1, 'later')
  expect(cutGeneration).toHaveBeenCalledWith({ ownerMessageId: 'host:' + receipt, reading: undefined })
  voice.pause()
  expect(events.at(-1)?.type).toBe('closed')
  await expect(voice.input(opened.id, 'still-later', recording(), signal(), grant)).rejects.toThrow()
  voice.close()
})

test('a voice cut aborts matching main inference, drops its continuation, and wakes queued owner input intact', async () => {
  let currentGeneration = new AbortController()
  let boundary = { openTurnStartSeq: 10, lastTurn: 1 }
  const owner = (id: string): UserMessage => ({ role: 'user', source: { kind: 'user' }, id: MessageId(id), content: [] })
  const later = owner('later owner input')
  const inbox = {
    nextTurn: [later], nextStep: [{ ...owner('old continuation'), source: { kind: 'spirit-mediation', turn: 1, form: 'notice', summary: 'old' } }],
    remove(id: MessageId) { this.nextStep = this.nextStep.filter(message => message.id !== id); return true },
    splice(_target: string, offset: number, count: number) { return this.nextTurn.splice(offset, count) },
  }
  const idle = Promise.withResolvers<void>()
  const followup = vi.fn(message => inbox.nextTurn.push(message))
  const cancel = vi.fn((reason, options) => {
    if (!options.keepInbox) inbox.nextTurn.splice(0)
    currentGeneration.abort(reason)
  })
  const native = { id: 'main', status: 'running', session: { seq: 40 }, cancel, inbox, followup, whenIdle: () => idle.promise }
  const agent = native as unknown as Agent
  const project = { ...agent, id: 'project', cancel: vi.fn() } as unknown as Agent
  const voiceTurns = new NativeVoiceTurns(() => agent, () => boundary)
  const start = (turn: number, id: string) => ({ type: 'start', turn, step: 1, revision: 1, attemptId: id } as AssistantStreamFrame)
  const end = (id: string) => ({ type: 'end', index: 0, revision: 1, attemptId: id, outcome: { kind: 'abandoned' } } as AssistantStreamFrame)

  voiceTurns.claimed(project, owner('project-input'), 1)
  voiceTurns.stream(project, start(1, 'project-stream'))
  voiceTurns.claimed(agent, owner('first-voice'), 1)
  voiceTurns.stream(agent, start(1, 'voice-stream'))
  voiceTurns.cut({ ownerMessageId: 'project-input' })
  expect(currentGeneration.signal.aborted).toBe(false)
  voiceTurns.cut({ ownerMessageId: 'first-voice' })
  expect(currentGeneration.signal.aborted).toBe(true)
  expect(inbox.nextTurn).toEqual([later])
  expect(inbox.nextStep).toEqual([])
  expect(cancel).toHaveBeenCalledWith(expect.objectContaining({ kind: 'hook' }), { keepInbox: true })
  expect(project.cancel).not.toHaveBeenCalled()
  native.status = 'idle'
  idle.resolve()
  await idle.promise
  expect(followup).toHaveBeenCalledExactlyOnceWith(later)

  native.status = 'running'
  currentGeneration = new AbortController()
  boundary = { openTurnStartSeq: 20, lastTurn: 2 }
  voiceTurns.claimed(agent, owner('new-voice'), 2)
  voiceTurns.stream(agent, start(2, 'new-stream'))
  voiceTurns.cut({ ownerMessageId: 'first-voice', reading: { kind: 'say', sessionId: 'main', startSeq: 10, turn: 1 } })
  expect(currentGeneration.signal.aborted).toBe(false)
  voiceTurns.stream(agent, end('new-stream'))
  voiceTurns.cut({ reading: { kind: 'say', sessionId: 'main', startSeq: 20, turn: 2 } })
  expect(currentGeneration.signal.aborted).toBe(false)
  voiceTurns.stream(agent, start(2, 'continuation'))
  expect(currentGeneration.signal.aborted).toBe(true)
})
