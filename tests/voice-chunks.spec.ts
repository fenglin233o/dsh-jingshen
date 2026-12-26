import type { Context } from '@deepseek-ai/cordis'
import { afterEach, expect, test, vi } from 'vitest'
import { VoiceService } from '../src/voice-service.ts'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs() })

async function drain(speech: AsyncIterator<Uint8Array>) {
  while (!(await speech.next()).done) { /* consume each phrase */ }
}

test('unplayed deliveries survive a burst across the old history limit and retire after playback', async () => {
  const f = await openBreeze()
  try {
    const replies = Array.from({ length: 40 }, (_, index) => ({ id: String(index), text: `消息 ${index}` }))
    for (const reply of replies) f.service.delivered(reply)
    for (const { id } of replies) {
      await drain(f.service.speech(f.call.id, id, new AbortController().signal)[Symbol.asyncIterator]())
      f.service.playing(f.call.id, id, false)
    }
    expect(f.requests.map(item => item.text)).toEqual(replies.map(reply => reply.text))
    await expect(f.service.speech(f.call.id, '0', new AbortController().signal)[Symbol.asyncIterator]().next()).rejects.toThrow()
  } finally { f.service.close() }
})

test('a client that never retires deliveries receives an explicit close at the backlog limit', async () => {
  const f = await openBreeze()
  try {
    const call = await f.service.open()
    const closed: string[] = []
    f.service.attach(call.id, event => { if (event.type === 'closed') closed.push(event.reason) })
    const text = '字'.repeat(100_000)
    for (let index = 0; index < 45; index++) f.service.delivered({ id: String(index), text })
    expect(closed).toEqual(['待朗读消息过多，通话已挂断'])
  } finally { f.service.close() }
})

async function openBreeze() {
  for (const key of ['SPIRIT_TTS_MODEL', 'SPIRIT_TTS_PROTOCOL', 'SPIRIT_TTS_BASE_URL', 'SPIRIT_ASR_BASE_URL']) vi.stubEnv(key, undefined)
  vi.stubEnv('BREEZE_API_KEY', 'synthetic-test-value')
  const requests: { text: string; model_id: string; language_code?: string; signal: AbortSignal }[] = []
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const { text, model_id, language_code } = JSON.parse(init!.body as string)
    requests.push({ text, model_id, language_code, signal: init!.signal! })
    return new Response(Uint8Array.of(3, 0), { headers: { 'content-type': 'audio/pcm' } })
  })
  const service = new VoiceService({ ctx: { get: () => undefined } as unknown as Context, checkActive() {}, submit: async () => {} })
  expect((await service.availability()).input).toBeNull()
  const call = await service.open({ consent: (await service.availability()).consent, output: 'breezeblue' })
  service.attach(call.id, () => {})
  expect(fetch).not.toHaveBeenCalled()
  return { service, requests, call,
    speech: (id: string, signal = new AbortController().signal) => service.speech(call.id, id, signal)[Symbol.asyncIterator]() }
}

test('one delivered Breeze reply makes one request even with concurrent and repeated reads', async () => {
  const f = await openBreeze()
  try {
    const text = '雨停了吗？我们一起出去走走吧。'
    await expect(f.speech('reply').next()).rejects.toThrow('播放队列')
    f.service.delivered({ id: 'reply', text })
    await expect(f.speech('reply', AbortSignal.abort()).next()).rejects.toThrow()
    const first = f.speech('reply')
    const opened = first.next()
    await expect(f.speech('reply').next()).rejects.toThrow('已经请求过')
    expect((await opened).value).toEqual(Uint8Array.of(3, 0))
    expect(f.requests[0]?.signal.aborted).toBe(false)
    await drain(first)
    await expect(f.speech('reply').next()).rejects.toThrow('已经请求过')
    expect(f.requests.map(r => r.text)).toEqual([text])
  } finally { f.service.close() }
})

test('long Breeze replies split at natural boundaries within the 1,000 Unicode character limit', async () => {
  const f = await openBreeze()
  try {
    const sentence = '𠮷'.repeat(683) + '。'
    const clause = '夏'.repeat(700) + '，'
    const text = sentence + clause + 'A'.repeat(1050) + '结束。'
    f.service.delivered({ id: 'long', text })
    await drain(f.speech('long'))
    const chunks = f.requests.map(r => r.text)
    expect(chunks.slice(0, 2)).toEqual([sentence, clause])
    expect(chunks.every(chunk => Array.from(chunk).length <= 1000)).toBe(true)
    expect(chunks.join('')).toBe(text)
    expect(f.requests.every(request => request.model_id === 'breeze-tts-2-multilingual' && request.language_code === undefined)).toBe(true)
  } finally { f.service.close() }
})

test('ending a Breeze read stops its upstream and skips subsequent chunks without suppressing new replies', async () => {
  const f = await openBreeze()
  try {
    f.service.delivered({ id: 'long', text: '天地'.repeat(1200) })
    const speech = f.speech('long')
    await speech.next()
    expect(f.requests).toHaveLength(1)
    await speech.return!()
    expect(f.requests[0]!.signal.aborted).toBe(true)
    await expect(f.speech('long').next()).rejects.toThrow('已经请求过')
    f.service.delivered({ id: 'new', text: '从这里接着聊。' })
    await drain(f.speech('new'))
    expect(f.requests.map(r => r.text)).toEqual(['天地'.repeat(500), '从这里接着聊。'])
  } finally { f.service.close() }
})
