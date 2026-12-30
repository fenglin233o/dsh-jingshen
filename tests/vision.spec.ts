import { describe, expect, it, vi } from 'vitest'
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment'
import type { VisionRequest } from '../src/vision-model.ts'
import { LiveVision } from '../src/vision.ts'

const route = { provider: 'test', model: 'native' }
const sample = ({ time, previous }: VisionRequest) => ({ sample: { time, image: { attachmentId: 'sample' } as ImageAttachmentRef },
  frames: previous ? [previous.time, time] : [time], summary: 'protocol result' })
function fixture(remember = false) {
  let now = 20_000, active = true
  const vision = new LiveVision(() => active, () => now)
  const observe = vi.fn(async (request: VisionRequest) => sample(request)), onObservation = vi.fn()
  let selected = true
  return {
    vision, observe, onObservation,
    changeModel() { selected = false },
    start(source: Parameters<LiveVision['start']>[0], allowedHost?: string) {
      return vision.start(source, { route, observe, onObservation, remember, current: () => selected }, allowedHost)
    },
    advance(ms: number) { now += ms },
    pause() { active = false },
    frame(token: string, seq: number, rest: { data?: string; capturedAt?: number; mediaTime?: number; commandId?: string } = {}) {
      return vision.frame({ token, seq, capturedAt: now, ...rest })
    },
  }
}

describe('live vision', () => {
  it('orders call shots separately from overtaking heartbeats and rejects mismatched audio timing and replays', () => {
    const test = fixture()
    const token = test.start('camera')
    const stage = vi.fn(() => true)
    const camera = (seq: number, capturedAt: number, spokenAt: number) =>
      test.vision.frame({ token, seq, capturedAt, speech: { call: 'c', grant: 'g', request: 'r', spokenAt }, data: 'synthetic' }, stage)
    expect(test.frame(token, 3)).toBe(true)
    expect(camera(2, 19_300, 18_000)).toBe(false)
    expect(camera(2, 19_300, 19_301)).toBe(false)
    expect(camera(2, 19_300, 19_260)).toBe(true)
    expect(camera(2, 19_450, 19_450)).toBe(false)
    expect(camera(4, 19_300, 19_300)).toBe(false)
    expect(camera(4, 15_000, 15_000)).toBe(false)
    expect(test.frame(token, 1)).toBe(false)
    expect(stage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ spokenAt: 19_260, time: { seq: 2, capturedAt: 19_300 } }), 'synthetic')
  })

  it('keeps only increasing fresh observations in a bounded window without extending a stale camera lease', async () => {
    const test = fixture()
    const token = test.start('camera')
    expect(() => test.start('screen')).toThrow()
    for (let seq = 1; seq <= 6; seq++) {
      test.advance(6100)
      expect(test.frame(token, seq, { data: 'pixels' })).toBe(true)
      await Promise.resolve()
    }
    expect(test.frame(token, 3)).toBe(false)
    expect(test.frame(token, 7, { capturedAt: 11_000 })).toBe(false)
    expect(test.frame(token, 7, { capturedAt: 57_500 })).toBe(false)
    expect(test.frame(token, 7, { capturedAt: 56_500 })).toBe(false)
    expect(test.vision.snapshot().recent?.map(item => item.seq)).toEqual([4, 5, 6])
    expect(test.vision.snapshot().reading?.frames.map(item => item.seq)).toEqual([5, 6])
    expect(test.onObservation).not.toHaveBeenCalled()
    expect(JSON.stringify(test.vision.snapshot())).not.toContain('pixels')
    test.advance(4200)
    expect(test.vision.snapshot()).toMatchObject({ active: true, watching: false })
    expect(test.vision.snapshot().reading?.seq).toBe(6)
    test.vision.poll(token)
    test.advance(6000)
    expect(() => test.vision.poll(token)).toThrow()
    expect(test.vision.snapshot().active).toBe(false)
  })

  it('reports watching only for real advancing playback under a selected command', () => {
    const test = fixture()
    expect(() => test.vision.watch('play')).toThrow()
    const token = test.start('video')
    expect(test.frame(token, 1, { mediaTime: 2 })).toBe(false)
    expect(test.vision.watch('play')).toEqual({ requested: 'play', watching: false })
    const commandId = test.vision.poll(token).command!.id
    expect(test.frame(token, 1, { commandId, mediaTime: 0.2 })).toBe(true)
    expect(test.vision.snapshot().watching).toBe(false)
    test.advance(850)
    expect(test.frame(token, 2, { commandId, mediaTime: 0.2 })).toBe(true)
    expect(test.vision.snapshot().watching).toBe(false)
    test.advance(850)
    expect(test.frame(token, 3, { commandId, mediaTime: 1.1 })).toBe(true)
    expect(test.vision.snapshot().watching).toBe(true)
    test.vision.watch('stop')
    expect(test.vision.snapshot()).toMatchObject({ authorizedVideo: true, watching: false })
    expect(test.frame(token, 4, { commandId, mediaTime: 2.2 })).toBe(false)
    test.vision.watch('play')
    const secondCommandId = test.vision.poll(token).command!.id
    expect(secondCommandId).not.toBe(commandId)
    expect(test.frame(token, 5, { commandId, mediaTime: 2.8 })).toBe(false)
    test.vision.playbackEnded(token, commandId)
    expect(test.vision.poll(token).command?.id).toBe(secondCommandId)
    test.vision.playbackEnded(token, secondCommandId)
    expect(test.vision.poll(token).command).toBeUndefined()
  })

  it('drops visual data and video authorization as soon as the owner pauses', () => {
    const test = fixture()
    const token = test.start('video')
    test.vision.watch('play')
    expect(test.vision.snapshot().authorizedVideo).toBe(true)
    test.pause()
    expect(test.vision.snapshot()).toEqual({ active: false, watching: false, authorizedVideo: false })
    expect(() => test.vision.poll(token)).toThrow()
    expect(() => test.start('camera')).toThrow()
  })

  it('does not mistake a shared browser tab for an authorized player', () => {
    const test = fixture()
    const token = test.start('video-tab')
    expect(test.frame(token, 1, { mediaTime: 2 })).toBe(true)
    expect(test.frame(token, 2, { mediaTime: 3 })).toBe(true)
    expect(test.vision.snapshot()).toMatchObject({ source: 'video-tab', authorizedVideo: false, watching: false })
    expect(() => test.vision.watch('play')).toThrow()
  })

  it('keeps tab observations separate from explicitly bound media playback', () => {
    const test = fixture()
    const token = test.start('tab-video')
    expect(test.frame(token, 1)).toBe(true)
    expect(test.vision.snapshot()).toMatchObject({ authorizedVideo: true, watching: false })
    test.vision.watch('play')
    const commandId = test.vision.poll(token).command!.id
    expect(test.frame(token, 2)).toBe(false)
    expect(test.frame(token, 2, { commandId })).toBe(true)
    expect(test.frame(token, 3, { mediaTime: 0.4, commandId })).toBe(true)
    expect(test.vision.snapshot().watching).toBe(false)
    test.advance(850)
    expect(test.frame(token, 4, { mediaTime: 1.3, commandId })).toBe(true)
    expect(test.vision.snapshot().watching).toBe(true)
    test.advance(4100)
    expect(test.vision.snapshot().watching).toBe(false)
  })

  it('lets a model choose and change titles only inside the explicitly granted HTTPS video domain', () => {
    const test = fixture()
    const token = test.start('video-library', 'Media.Example')
    expect(() => test.vision.watch('play')).toThrow()
    for (const url of ['https://other.example/a', 'https://sub.media.example/a', 'http://media.example/a',
      'https://media.example:443/a', 'https://user@media.example/a', 'https://media.example/a#',
      'https://media.example\\@other.example/a']) {
      expect(() => test.vision.watch('play', url)).toThrow()
    }
    expect(test.vision.watch('select', 'https://media.example/first.webm')).toEqual({ requested: 'select', watching: false })
    expect(test.vision.poll(token).command?.url).toBeUndefined()
    test.vision.watch('play')
    expect(test.vision.poll(token).command?.url).toBe('https://media.example/first.webm')
    test.vision.watch('play', 'https://media.example/second.webm')
    const command = test.vision.poll(token).command!
    expect(command.url).toBe('https://media.example/second.webm')
    test.vision.playbackEnded(token, command.id, true)
    expect(test.vision.snapshot()).toMatchObject({ authorizedVideo: true, watching: false, playbackError: 'media-unavailable' })
  })
})

describe('capture-scoped native requests', () => {
  it('bounds requests, permits progress heartbeats, and carries one real prior sample only within a scene', async () => {
    const test = fixture(true)
    const token = test.start('video-library', 'media.example')
    test.vision.watch('play', 'https://media.example/one.webm?private=query')
    const commandId = test.vision.poll(token).command!.id
    expect(test.vision.poll(token).wantImage).toBe(true)
    const held = Promise.withResolvers<ReturnType<typeof sample>>()
    test.observe.mockReturnValueOnce(held.promise)
    test.frame(token, 1, { commandId, mediaTime: 0.3, data: 'one' })
    const request = test.observe.mock.calls[0]![0]
    expect(test.vision.snapshot()).toMatchObject({ pending: true, watching: false })
    test.advance(6300)
    test.frame(token, 2, { commandId, mediaTime: 6.6, data: 'ignored' })
    expect(test.vision.poll(token)).toMatchObject({ wantImage: false, watching: true })
    expect(test.observe).toHaveBeenCalledOnce()
    held.resolve(sample(request))
    await Promise.resolve()
    expect(test.onObservation).toHaveBeenCalledWith(expect.objectContaining({ kind: 'model-interpretation',
      source: 'video-library', model: 'native', provider: 'test', host: 'media.example', capturedAt: 20_000, observedAt: 26_300 }))
    expect(JSON.stringify(test.onObservation.mock.calls)).not.toMatch(/private|attachment|token|\.webm|one/)
    test.frame(token, 3, { commandId, mediaTime: 6.7, data: 'three' })
    await Promise.resolve()
    expect(test.observe.mock.calls[1]![0].previous?.time.seq).toBe(1)
    expect(test.vision.poll(token).wantImage).toBe(false)
    test.vision.watch('play', 'https://media.example/two.webm')
    test.frame(token, 4, { commandId: test.vision.poll(token).command!.id, mediaTime: 0.2, data: 'four' })
    expect(test.observe).toHaveBeenCalledTimes(2)
    test.advance(6100)
    test.frame(token, 5, { commandId: test.vision.poll(token).command!.id, mediaTime: 6.3, data: 'five' })
    await Promise.resolve()
    expect(test.observe.mock.calls[2]![0].previous).toBeUndefined()
    expect(test.vision.snapshot().reading?.frames).toHaveLength(1)
  })

  it.each(['stop', 'pause', 'expiry', 'model', 'replace', 'end'] as const)('discards late completions after %s', async action => {
    const test = fixture(true), token = test.start('video')
    test.vision.watch('play')
    const commandId = test.vision.poll(token).command!.id
    const held = Promise.withResolvers<ReturnType<typeof sample>>()
    test.observe.mockReturnValueOnce(held.promise)
    test.frame(token, 1, { commandId, mediaTime: 0.3, data: 'one' })
    const request = test.observe.mock.calls[0]![0]
    if (action === 'model') test.changeModel()
    else if (action === 'stop') test.vision.stop(token)
    else if (action === 'pause') test.pause()
    else if (action === 'expiry') test.advance(10_001)
    else if (action === 'end') test.vision.playbackEnded(token, commandId)
    else test.vision.watch('play')
    expect(test.vision.snapshot().active).toBe(action === 'replace' || action === 'end')
    expect(request.signal.aborted).toBe(true)
    held.resolve(sample(request))
    await Promise.resolve()
    expect(test.onObservation).not.toHaveBeenCalled()
    expect(test.vision.snapshot().reading).toBeUndefined()
  })

  it('expires even an uninterrupted player lease and ignores an old stop after a fresh grant', () => {
    const test = fixture(), old = test.start('video')
    for (let i = 0; i < 59; i++) {
      test.advance(5000)
      test.vision.poll(old)
    }
    test.advance(5000)
    expect(() => test.vision.poll(old)).toThrow()
    const token = test.start('camera')
    test.vision.stop(old)
    expect(test.vision.poll(token).watching).toBe(false)
  })

  it('fails closed on provider errors without exposing the raw exception or retaining an observation', async () => {
    const test = fixture(true)
    test.observe.mockRejectedValueOnce(new Error('url with private content'))
    test.frame(test.start('camera'), 1, { data: 'one' })
    await Promise.resolve()
    expect(test.vision.snapshot()).toMatchObject({ active: false, error: expect.stringContaining('停止') })
    expect(JSON.stringify(test.vision.snapshot())).not.toContain('private')
    expect(test.onObservation).not.toHaveBeenCalled()
  })
})
