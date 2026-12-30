// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { useVisionControls, type CallPictures } from '../src/vision-client.tsx'
import { otherCamera } from '../src/camera-client.ts'

const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true
let root: Root | undefined
afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  document.body.replaceChildren()
})

function device(deviceId: string, facingMode?: string) {
  const track = Object.assign(new EventTarget(), {
    enabled: true, muted: false, readyState: 'live',
    getSettings: () => track.readyState === 'live' ? { facingMode, deviceId } : {},
    stop: vi.fn(() => { track.readyState = 'ended' }),
  })
  return { track, stream: { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream }
}

async function setup(options: { screen?: boolean; switching?: Promise<Response>; hostOffset?: number; legacy?: boolean } = {}) {
  vi.useFakeTimers()
  const camera = vi.fn<MediaDevices['getUserMedia']>()
  const screen = vi.fn<MediaDevices['getDisplayMedia']>()
  vi.stubGlobal('navigator', Object.create(navigator, { mediaDevices: { value: {
    getUserMedia: camera, getDisplayMedia: options.screen ? screen : undefined,
  } } }))
  const requests: { path: string; payload: Record<string, unknown> }[] = []
  let scene = 0
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    const payload = JSON.parse(String(init.body))
    const action = path.split('/').at(-1)!
    requests.push({ path: action, payload })
    if (action === 'capability') return Response.json({ registration: 'model-1', route: { provider: 'test', model: 'native' } })
    if (action === 'switch' && options.switching) return options.switching
    if (action === 'start' || action === 'switch') {
      const serverNow = Date.now() + (options.hostOffset ?? 0)
      return Response.json({ token: 'token-' + ++scene, serverNow: options.legacy ? undefined : serverNow, deadline: serverNow + 300_000 })
    }
    if (action === 'poll') return Response.json({ watching: false, pending: false, wantImage: true })
    return Response.json({ accepted: true })
  })
  const holder = document.body.appendChild(document.createElement('div'))
  root = createRoot(holder)
  let pictures!: CallPictures
  function Panel({ callId = 'call-1', paused = false }: { callId?: string; paused?: boolean }) {
    const [open, setOpen] = useState(false)
    const view = useVisionControls({ inPhone: true, callInProgress: true, callId, mainId: 'main', panelId: 'options',
      open, paused, onToggle: () => setOpen(!open), onClose: () => setOpen(false) })
    pictures = view.pictures
    return <>{view.entry}{view.stage}{view.buttons}</>
  }
  const render = (paused = false) => act(async () => root!.render(<Panel paused={paused} />))
  await render()
  const video = holder.querySelector('video')!
  let pixels = 'AAAA', paused = true
  Object.defineProperties(video, {
    readyState: { value: 4 }, videoWidth: { value: 320 }, videoHeight: { value: 240 },
    paused: { get: () => paused }, play: { value: async () => { paused = false } }, pause: { value: () => { paused = true } },
    load: { value() {} }, requestVideoFrameCallback: { value: undefined },
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function(this: HTMLCanvasElement) {
    return { drawImage: () => { this.dataset.pixels = pixels } } as unknown as CanvasRenderingContext2D
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function(this: HTMLCanvasElement) {
    return 'data:image/jpeg;base64,' + this.dataset.pixels
  })
  const button = (name: string) => {
    const node = [...holder.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent) === name)
    if (!node) throw new Error('Missing button ' + name)
    return node
  }
  const click = (name: string) => act(async () => button(name).click())
  const share = () => holder.querySelector<HTMLInputElement>('input[type=checkbox]')!
  const grant = async (name = '摄像头') => {
    await click('视觉')
    await click(name)
    expect(share().checked).toBe(false)
    const action = name === '摄像头' ? '开启摄像头' : '开始共享屏幕'
    expect(button(action).matches(':disabled')).toBe(true)
    await act(async () => share().click())
    await click(action)
  }
  const actions = (path: string) => requests.filter(item => item.path === path).map(item => item.payload)
  const speech = { call: 'call-1', grant: 'mic-1', request: 'request-1' }
  return { camera, screen, grant, click, button, share, video, holder, actions, render, speech,
    show: (next: string) => { pixels = next },
    hear: (lagMs?: number) => pictures.hear(lagMs), mute: () => pictures.mute(), hangup: () => act(async () => pictures.hangup()),
    submit: () => act(async () => pictures.submit(speech, new AbortController().signal)),
    spoken: () => actions('frame').filter(frame => !!frame.speech) }
}

it('只在解码更新且语音未积压时取帧，手机时钟漂移不改变采样时间', async () => {
  const view = await setup({ hostOffset: -12_000 })
  view.camera.mockResolvedValue(device('front', 'user').stream)
  let totalVideoFrames = 1
  Object.defineProperty(view.video, 'getVideoPlaybackQuality', { value: () => ({ totalVideoFrames, droppedVideoFrames: 0 }) })
  await view.grant()
  const anchored = Date.now() - 12_000
  vi.setSystemTime(Date.now() + 9_000)
  await act(async () => vi.advanceTimersByTime(520))
  view.video.currentTime = 1
  view.hear()
  expect(await view.submit()).toBe('stalled')
  totalVideoFrames++
  view.hear(600)
  expect(await view.submit()).toBe('stale')
  view.hear(26)
  await view.submit()
  expect(view.spoken()).toHaveLength(1)
  expect(view.spoken()[0]).toMatchObject({ capturedAt: anchored + 520, speech: { ...view.speech, spokenAt: anchored + 494 } })
})

it('回退旧宿主时保持原严格语音图片格式', async () => {
  const view = await setup({ legacy: true })
  view.camera.mockResolvedValue(device('front', 'user').stream)
  await view.grant()
  view.hear(40)
  expect(await view.submit()).toBe('sent')
  expect(view.spoken()[0]!.speech).toEqual(view.speech)
})

it('未授权不调用媒体 API，无法共享屏幕时明确禁用，拒绝摄像头后不沿用同意', async () => {
  const view = await setup()
  view.camera.mockRejectedValue(new DOMException('deny', 'NotAllowedError'))
  await view.click('视觉')
  expect(view.button('共享屏幕').disabled).toBe(true)
  expect(view.holder.textContent).toContain('不支持屏幕共享')
  expect(view.camera).not.toHaveBeenCalled()
  await view.click('摄像头')
  expect(view.share().checked).toBe(false)
  await act(async () => view.share().click())
  expect(view.camera).not.toHaveBeenCalled()
  await view.click('开启摄像头')
  expect(view.holder.textContent).toContain('未获得摄像头权限')
  expect(view.share().checked).toBe(false)
  expect(view.actions('start')).toHaveLength(0)
})

it('选取说话时的最后一帧，保留真实采样时间，静音后不能提交缓存', async () => {
  const view = await setup()
  view.camera.mockResolvedValue(device('front', 'user').stream)
  await view.grant()
  expect(view.camera).toHaveBeenCalledWith({ audio: false, video: expect.objectContaining({ facingMode: { ideal: 'user' } }) })
  expect(view.actions('start')[0]).toMatchObject({ call: view.speech.call, remember: false, shareWithModel: true })
  expect(view.actions('poll')[0]).toEqual({ token: 'token-1', call: view.speech.call })
  view.hear()
  await act(async () => vi.advanceTimersByTime(300))
  view.show('BBBB')
  const voicedAt = Date.now()
  view.hear()
  view.show('CCCC')
  await act(async () => vi.advanceTimersByTime(760))
  await view.submit()
  expect(view.spoken()).toEqual([{ token: 'token-1', seq: 2, capturedAt: voicedAt, data: 'BBBB', speech: view.speech }])
  view.hear()
  view.mute()
  await view.submit()
  expect(view.spoken()).toHaveLength(1)
  view.hear()
  await act(async () => vi.advanceTimersByTime(2000))
  await view.submit()
  expect(view.spoken()).toHaveLength(1)
})

it('翻转前释放旧视频轨并丢弃那一面的未提交帧，保留递增序号和当前通话', async () => {
  const view = await setup(), front = device('front', 'user'), rear = device('rear', 'environment')
  view.camera.mockResolvedValueOnce(front.stream).mockImplementationOnce(async () => {
    expect(front.track.readyState).toBe('ended')
    return rear.stream
  })
  await view.grant()
  view.hear()
  await view.click('翻转镜头')
  expect(view.actions('switch')).toEqual([{ token: 'token-1' }])
  expect(view.camera).toHaveBeenLastCalledWith({ audio: false, video: expect.objectContaining({ facingMode: { exact: 'environment' } }) })
  expect(view.video.srcObject).toBe(rear.stream)
  expect(view.video.parentElement!.dataset.lens).toBe('environment')
  await view.submit()
  expect(view.spoken()).toHaveLength(0)
  view.show('DDDD')
  view.hear(31)
  await view.submit()
  const rearFrame = view.spoken()[0]!
  expect(rearFrame).toMatchObject({ token: 'token-2', seq: 3, data: 'DDDD',
    speech: { ...view.speech, spokenAt: Number(rearFrame.capturedAt) - 31 } })
  await view.hangup()
  expect(rear.track.readyState).toBe('ended')
  expect(view.video.srcObject).toBeNull()
  expect(view.actions('stop')).toEqual([{ token: 'token-2' }])
})

it('切镜不能用同一设备冒充后置，后到的授权也不能复活已挂断通话', async () => {
  const view = await setup(), first = device('one', 'user'), same = device('one', 'user')
  const late = Promise.withResolvers<MediaStream>(), after = device('two', 'environment')
  view.camera.mockResolvedValueOnce(first.stream).mockResolvedValueOnce(same.stream).mockReturnValueOnce(late.promise)
  await view.grant()
  await view.click('翻转镜头')
  expect(view.holder.textContent).toContain('切换失败')
  expect(same.track.readyState).toBe('ended')
  expect(view.video.srcObject).toBeNull()
  await view.grant()
  await view.hangup()
  await act(async () => late.resolve(after.stream))
  expect(after.track.readyState).toBe('ended')
  expect(view.actions('start')).toHaveLength(1)
})

it('切换期间禁止二次翻转，晚到的切换租约立即撤回', async () => {
  const switching = Promise.withResolvers<Response>()
  const view = await setup({ switching: switching.promise }), first = device('one', 'user')
  view.camera.mockResolvedValueOnce(first.stream)
  await view.grant()
  await view.click('翻转镜头')
  expect(view.button('翻转镜头').disabled).toBe(true)
  expect(first.track.readyState).toBe('ended')
  await view.hangup()
  await act(async () => switching.resolve(Response.json({ token: 'late', deadline: Date.now() + 9000 })))
  expect(view.camera).toHaveBeenCalledTimes(1)
  expect(view.actions('stop')).toEqual([{ token: 'token-1' }, { token: 'late' }])
})

it('分享屏幕后浏览器结束共享或主会话暂停，立即释放视频并抹去未送出的画面', async () => {
  const view = await setup({ screen: true }), screen = device('screen'), camera = device('two', 'user')
  view.screen.mockResolvedValueOnce(screen.stream)
  view.camera.mockResolvedValueOnce(camera.stream)
  await view.grant('共享屏幕')
  expect(view.screen).toHaveBeenCalledExactlyOnceWith({ video: true, audio: false })
  expect(view.actions('start')[0]).toMatchObject({ source: 'screen', call: 'call-1' })
  view.hear()
  await act(async () => { screen.track.dispatchEvent(new Event('ended')) })
  expect(view.video.srcObject).toBeNull()
  await view.grant()
  await view.submit()
  expect(view.spoken()).toHaveLength(0)
  await view.render(true)
  expect(camera.track.readyState).toBe('ended')
  expect(view.actions('stop')).toHaveLength(2)
})

it('无镜头方向信息时按视频设备切换，不会申请麦克风', async () => {
  const next = device('B')
  const mediaDevices = {
    getUserMedia: vi.fn().mockResolvedValue(next.stream),
    enumerateDevices: async () => [{ deviceId: 'A', kind: 'videoinput' }, { deviceId: 'mic', kind: 'audioinput' },
      { deviceId: 'B', kind: 'videoinput' }],
  }
  vi.stubGlobal('navigator', { mediaDevices })
  expect(await otherCamera({ deviceId: 'A' }, new AbortController().signal)).toBe(next.stream)
  expect(mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: false, video: expect.objectContaining({ deviceId: { exact: 'B' } }) })
})
