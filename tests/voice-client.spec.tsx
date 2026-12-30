// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { VoiceCall } from '../src/voice-client.tsx'
import { PLAY_RATE, type VoiceAvailability, type VoiceEvent } from '../src/voice-protocol.ts'

vi.mock('../src/speech-detector.ts', () => ({
  createSpeechDetector: async () => ({ voiced: () => true, close() {} }),
}))

const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true
const roots: Root[] = []
afterEach(async () => {
  await act(async () => { roots.splice(0).forEach(root => root.unmount()) })
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.replaceChildren()
})

const voice = (name: string, lang: string, localService: boolean, preferred = false): SpeechSynthesisVoice =>
  ({ name, voiceURI: name, lang, localService, default: preferred })
const mainland = voice('普通话设备声线', 'zh_CN', true)
const breeze = { provider: 'breezeblue', name: '大肥鱼（迷糊版）', model: 'breeze-tts-2',
  voice: 'v8yud7hz7c9q2', location: 'cloud' } as const
const setup = { kind: 'breeze-key' } as const
const input = { name: 'DeepSeek 云端转写', kind: 'deepseek-asr', provider: 'deepseek-official', model: 'deepseek-flash', location: 'cloud' } as const

class Utterance {
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  voice?: SpeechSynthesisVoice
  constructor(readonly text: string) {}
}

async function mount(output: VoiceAvailability['output'] = null, detectedVoices: SpeechSynthesisVoice[] = [], options: {
  setup?: VoiceAvailability['setup']
  input?: VoiceAvailability['input']
  openedOutput?: VoiceAvailability['output']
  openedSetup?: VoiceAvailability['setup']
  status?: () => Pick<VoiceAvailability, 'output' | 'setup'>
  saveBreezeKey?: (key: string) => Promise<void>
  speech?: (signal?: AbortSignal | null) => Response | Promise<Response>
  transcription?: string
  microphone?: () => Promise<MediaStream>
  addWorklet?: () => Promise<void>
  permission?: Promise<Response>
} = {}) {
  const spoken: Utterance[] = [], calls: string[] = []
  let list = detectedVoices
  const synth = Object.assign(new EventTarget(), {
    getVoices: () => list,
    speak: (utterance: Utterance) => spoken.push(utterance),
    cancel: vi.fn(() => spoken.at(-1)?.onerror?.()),
  })
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  const micPort = { onmessage: null as ((event: MessageEvent<Float32Array>) => void) | null, close: vi.fn() }
  if (options.microphone) {
    const navigatorWithMic = Object.create(navigator, { mediaDevices: { value: { getUserMedia: options.microphone } } })
    vi.stubGlobal('navigator', navigatorWithMic)
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL() { return 'blob:mic-worklet' }
      static revokeObjectURL() {}
    })
    vi.stubGlobal('AudioWorkletNode', class {
      port = micPort
      connect() {}
      disconnect() {}
    })
  }
  const stopAudio = vi.fn()
  vi.stubGlobal('AudioContext', class {
    sampleRate = PLAY_RATE
    currentTime = 0
    destination = {}
    audioWorklet = options.microphone ? { addModule: options.addWorklet ?? (async () => {}) } : undefined
    async resume() {}
    async close() {}
    createMediaStreamSource() { return { connect() {}, disconnect() {} } }
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} } }
    createBuffer(_channels: number, samples: number) { return { getChannelData: () => new Float32Array(samples) } }
    createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop: stopAudio } }
  })
  let stream: ReadableStreamDefaultController<Uint8Array> | undefined
  let sequence = 0
  const emit = (event: VoiceEvent) => stream?.enqueue(new TextEncoder().encode(JSON.stringify(event) + '\n'))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const action = new URL(path, 'http://localhost').pathname.split('/').at(-1)!
    calls.push(action)
    if (action === 'status') return Response.json({
      active: true, consent: "fixture", input: options.input ?? null, output, setup: options.setup, ...options.status?.(),
    })
    if (action === 'call') {
      const opened = options.openedOutput === undefined ? output : options.openedOutput
      return Response.json({ id: 'call-1', input: !!options.input, neural: !!opened, output: opened, setup: options.openedSetup })
    }
    if (action === 'events') return new Response(new ReadableStream({ start(controller) {
      stream = controller
      emit({ type: 'ready' })
      init?.signal?.addEventListener('abort', () => {
        if (stream === controller) { stream = undefined; controller.close() }
      }, { once: true })
    } }))
    if (action === 'unmute') return options.permission ?? Response.json({ grant: 'recording' })
    if (action === 'audio') return Response.json({ text: options.transcription ?? '' })
    if (action === 'speech') return options.speech?.(init?.signal) ?? Response.json({ error: '宿主语音不可用' }, { status: 503 })
    return Response.json({ ok: true })
  })
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  roots.push(root)
  await act(async () => root.render(<VoiceCall optionsOpen saveBreezeKey={options.saveBreezeKey} />))
  function find(label: string) {
    const button = [...element.querySelectorAll('button')].find(item => item.textContent === label)
    if (!button) throw new Error(`Missing button: ${label}`)
    return button
  }
  return {
    element, calls, spoken, synth, find, stopAudio, micPort,
    click: (label: string) => act(async () => find(label).click()),
    voices: (next: SpeechSynthesisVoice[]) => act(async () => {
      list = next
      synth.dispatchEvent(new Event('voiceschanged'))
    }),
    select: (value: string) => act(async () => {
      const select = element.querySelector<HTMLSelectElement>('[aria-label="通话输出"]')!
      select.value = value
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }),
    withdraw: (id: string) => act(async () => emit({ type: 'withdrawn', id })),
    speak: (text: string) => act(async () => emit({ type: 'speech', message: { id: text, text, sequence: ++sequence } })),
    disconnect: () => act(async () => { const controller = stream; stream = undefined; controller?.close() }),
  }
}

it('先准备本地处理器，期间关麦不再请求设备，随后重新开麦只安装一次处理器', async () => {
  const worklet = Promise.withResolvers<void>()
  const addWorklet = vi.fn(() => worklet.promise)
  const track = () => Object.assign(new EventTarget(), { stop: vi.fn() })
  const second = track()
  const microphone = vi.fn().mockResolvedValueOnce({ getTracks: () => [second], getAudioTracks: () => [second] })
  const view = await mount(breeze, [], { input, microphone, addWorklet })
  await view.click('接通并开麦')
  await view.click('关麦')
  expect(microphone).not.toHaveBeenCalled()
  expect(view.micPort.onmessage).toBeNull()
  await view.click('开麦')
  await act(async () => worklet.resolve())
  expect(addWorklet).toHaveBeenCalledTimes(1)
  expect(view.micPort.onmessage).toBeTypeOf('function')
  await view.click('关麦')
  expect(second.stop).toHaveBeenCalledTimes(1)
  expect(view.micPort.onmessage).toBeNull()
  expect(view.calls).not.toContain('audio')
})

it('缺少 Breeze 凭据时可以接通仅字幕，收到回复不发声', async () => {
  const view = await mount(null, [mainland], { input, setup })
  expect(view.find('开麦并显示字幕').disabled).toBe(false)
  await view.click('开麦并显示字幕')
  expect(view.element.querySelector('.spirit-voice-provider')?.textContent).toBe('仅字幕')
  expect(view.element.textContent).not.toContain('仍可听语音')
  await view.speak('只阅读这条回复。')
  expect(view.calls).not.toContain('speech')
  expect(view.spoken).toHaveLength(0)
  await view.click('挂断')
  expect(view.calls).toContain('hangup')
})

it.each([true, false])('授权往返时本地保留第一句，撤权或断线时丢弃，授权结果 %s', async accepted => {
  const permission = Promise.withResolvers<Response>()
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const microphone = vi.fn(async () => ({ getTracks: () => [track], getAudioTracks: () => [track] } as unknown as MediaStream))
  localStorage.setItem('personal-spirit:mic-threshold-db', '-24')
  const view = await mount(breeze, [], { input, microphone, permission: permission.promise, transcription: '第一句' })
  expect(view.element.textContent).not.toContain('开口阈值')
  expect(view.element.querySelector('input[type=range]')).toBeNull()
  await view.click('接通并开麦')
  await act(async () => {
    for (let i = 0; i < 55; i++) view.micPort.onmessage?.(new MessageEvent('message', {
      data: new Float32Array(480).fill(i < 10 ? i % 2 ? .005 : .009 : 0),
    }))
  })
  expect(view.calls).not.toContain('audio')
  if (!accepted) await view.disconnect()
  await act(async () => permission.resolve(Response.json({ grant: 'first' })))
  expect(view.calls.filter(action => action === 'audio')).toHaveLength(accepted ? 1 : 0)
  if (accepted) {
    expect(view.element.textContent).toContain('刚听到：第一句')
    await act(async () => { track.dispatchEvent(new Event('mute')) })
    expect(view.element.textContent).toContain('麦克风已中断')
    expect(view.calls).toContain('mute')
  }
  expect(view.micPort.onmessage).toBeNull()
  expect(track.stop).toHaveBeenCalledOnce()
})

it('已配置 Breeze 凭据时可以明确选择仅转写', async () => {
  const view = await mount(breeze, [mainland], { input })
  await view.select('input')
  await view.click('开麦并显示字幕')
  await view.speak('不朗读。')
  expect(view.element.querySelector('.spirit-voice-provider')?.textContent).toBe('仅字幕')
  expect(view.calls).not.toContain('speech')
  expect(view.spoken).toHaveLength(0)
})

function pcm(signal?: AbortSignal | null): Response {
  return new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(PLAY_RATE / 5))
      signal?.addEventListener('abort', () => controller.error(signal.reason), { once: true })
    },
  }), { headers: { 'x-spirit-pcm-rate': String(PLAY_RATE) } })
}

it('自动模式播放实际 Breeze 音频，挂断中止播放', async () => {
  const view = await mount(breeze, [mainland], { speech: pcm })
  expect(view.element.querySelector('audio')).toBeNull()
  expect(view.element.textContent).toContain('大肥鱼（迷糊版）')
  await view.click('接通朗读')
  await view.speak('Breeze 朗读这一句。')
  expect(view.calls).toContain('speech')
  expect(view.calls).toContain('playing')
  expect(view.spoken).toHaveLength(0)
  expect(view.element.textContent).toContain('精神正在说话')
  await view.click('挂断')
  expect(view.stopAudio).toHaveBeenCalledOnce()
  expect(view.calls).toContain('hangup')
})

it.each([
  [401, undefined, '请检查 Harness 凭据 BREEZE_API_KEY'],
  [402, undefined, 'BreezeBlue 积分不足'],
  [400, 'breeze-auth', '请检查 Harness 凭据 BREEZE_API_KEY'],
])('Breeze 朗读错误 %s 不回退到设备，也不显示上游原始消息', async (status, code, message) => {
  const view = await mount(breeze, [mainland], {
    speech: () => Response.json({ error: '上游刻意插入的敏感内容', code }, { status }),
  })
  await view.click('接通朗读')
  await view.speak('这句合成失败。')
  expect(view.spoken).toHaveLength(0)
  expect(view.element.textContent).toContain(message)
  expect(view.element.textContent).not.toContain('上游刻意插入的敏感内容')
  expect(view.calls).toContain('hangup')
})

it.each([429, 503])('Breeze 临时错误 %s 跳过失败的回复，下一条仍可用云声线', async status => {
  let requests = 0
  const view = await mount(breeze, [mainland], {
    speech: signal => ++requests === 1 ? Response.json({ error: '上游原始错误' }, { status }) : pcm(signal),
  })
  await view.click('接通朗读')
  await view.speak('第一条失败。')
  expect(view.element.textContent).toContain('未能朗读这条回复')
  expect(view.calls).not.toContain('hangup')
  await view.speak('第二条继续用 Breeze。')
  expect(view.element.textContent).toContain('精神正在说话')
  expect(view.element.textContent).not.toContain('未能朗读这条回复')
  expect(view.spoken).toHaveLength(0)
  expect(requests).toBe(2)
  await view.click('挂断')
})

it('Breeze 失败后保留通话输入，并停止请求后续朗读', async () => {
  const view = await mount(breeze, [mainland], {
    input, speech: () => Response.json({ error: '积分不足' }, { status: 400 }),
  })
  await view.click('接通并开麦')
  await view.speak('第一次云朗读失败。')
  expect(view.element.textContent).toContain('BreezeBlue 积分不足')
  expect(view.element.querySelector('.spirit-voice-provider')?.textContent).toBe('仅字幕')
  expect(view.find('开麦').disabled).toBe(false)
  await view.click('开麦')
  expect(view.element.textContent).toContain('BreezeBlue 积分不足')
  await view.speak('后续只保留文字。')
  expect(view.calls.filter(action => action === 'speech')).toHaveLength(1)
  expect(view.spoken).toHaveLength(0)
  expect(view.calls).not.toContain('hangup')
})

it('服务在接通前被撤销，旧提示不能取得发送权限', async () => {
  const view = await mount(breeze, [mainland], { openedOutput: null, openedSetup: setup })
  await view.click('接通朗读')
  expect(view.element.textContent).toContain('语音服务已变化')
  expect(view.calls).toContain('hangup')
  expect(view.calls).not.toContain('events')
})

it('无云端服务时即使设备有朗读能力，也不会自动启用', async () => {
  const view = await mount(null, [mainland], { setup })
  expect(view.find('接通朗读').disabled).toBe(true)
  expect(view.element.querySelector('audio')).toBeNull()
  expect(view.calls).toEqual(['status'])
})

it('拒绝开麦不请求服务端录音授权，重连时需要新的动作', async () => {
  const microphone = vi.fn().mockRejectedValue(new DOMException('blocked', 'NotAllowedError'))
  const view = await mount(null, [], { input, microphone })
  expect(view.element.textContent).toContain('DeepSeek 云端转写')
  expect(microphone).not.toHaveBeenCalled()
  await view.click('开麦并显示字幕')
  expect(view.element.textContent).toContain('未获得麦克风权限')
  await view.disconnect()
  expect(microphone).toHaveBeenCalledTimes(1)
  await view.click('开麦并显示字幕')
  expect(microphone).toHaveBeenCalledTimes(2)
  expect(view.calls).not.toContain('unmute')
  expect(view.calls).not.toContain('audio')
})

it('麦克风关闭时仍可打断朗读且保持关闭', async () => {
  const view = await mount(breeze, [], { speech: pcm })
  await view.click('接通朗读')
  await view.speak('需要打断的文字')
  await view.click('打断朗读')
  expect(view.stopAudio).toHaveBeenCalledOnce()
  expect(view.calls).toContain('interrupt')
  expect(view.find('打断朗读').disabled).toBe(true)
  expect(view.element.querySelector('.spirit-voice-status')?.textContent).toBe('已关闭麦克风')
})

it('显式打开密码输入，通过原生凭据回调保存后重新检查状态', async () => {
  let configured = false
  let finish!: () => void
  const pending = new Promise<void>(resolve => { finish = resolve })
  const saveBreezeKey = vi.fn(async () => { await pending; configured = true })
  const view = await mount(null, [mainland], {
    setup, saveBreezeKey, status: () => configured ? { output: breeze, setup: undefined } : { output: null, setup },
  })
  expect(view.element.querySelector('input')).toBeNull()
  await view.click('配置 Breeze 密钥')
  const field = view.element.querySelector('input')!
  expect(field.type).toBe('password')
  expect(field.autocomplete).toBe('off')
  expect(field.name).toBe('')
  expect(document.activeElement).toBe(field)
  field.value = 'fixture-breeze-key'
  await view.click('保存至 Harness')
  expect(saveBreezeKey).toHaveBeenCalledExactlyOnceWith('fixture-breeze-key')
  expect(field.value).toBe('')
  expect(view.calls).toEqual(['status'])
  expect(localStorage.length).toBe(0)
  await act(async () => finish())
  expect(view.element.querySelector('input')).toBeNull()
  expect(view.calls).toEqual(['status', 'status'])
  expect(view.find('更新 Breeze 密钥').disabled).toBe(false)
  expect(view.find('接通朗读').disabled).toBe(false)
})

it('更新密钥失败时清空输入并隐藏回调错误内容', async () => {
  const saveBreezeKey = vi.fn(async (key: string) => { throw new Error(key) })
  const view = await mount(breeze, [mainland], { saveBreezeKey })
  await view.click('更新 Breeze 密钥')
  const field = view.element.querySelector('input')!
  field.value = 'fixture-rejected-key'
  await view.click('保存至 Harness')
  expect(field.value).toBe('')
  expect(view.element.querySelector('[role=alert]')?.textContent).toBe('无法保存 Breeze 密钥，请重试。')
  expect(view.element.textContent).not.toContain('fixture-rejected-key')
  expect(view.calls).toEqual(['status'])
  expect(localStorage.length).toBe(0)
})

it('麦克风待机和噪声不取消生成，正常输入后一次新的收音也不取消尚未播出的回复', async () => {
  const stream = { getTracks: () => [], getAudioTracks: () => [] } as unknown as MediaStream
  const view = await mount(breeze, [], { input, transcription: '请继续', microphone: async () => stream })
  await view.click('接通并开麦')
  const status = () => view.element.querySelector('.spirit-voice-status')?.textContent
  const frames = async (energy: number, count: number) => act(async () => {
    for (let i = 0; i < count; i++) view.micPort.onmessage?.(new MessageEvent('message', {
      data: new Float32Array(480).fill(energy >= .05 && i % 2 ? energy * .5 : energy),
    }))
  })
  expect(status()).toBe('正在适应环境声音')
  await frames(0.004, 100)
  expect(status()).toBe('等你开口')
  await frames(0.2, 3)
  await frames(0, 40)
  expect(status()).toBe('等你开口')
  expect(view.calls).not.toContain('audio')
  await frames(0.06, 12)
  expect(status()).toBe('正在聆听')
  await frames(0, 40)
  expect(view.element.textContent).toContain('刚听到：请继续')
  await frames(0.1, 12)
  expect(view.calls.filter(action => action === 'audio')).toHaveLength(1)
  expect(view.calls).not.toContain('interrupt')
})

it('仅转写的通话显示实际交付的回复，挂断后清除字幕', async () => {
  const view = await mount(null, [], { input })
  await view.click('开麦并显示字幕')
  await view.speak('我听见了')
  expect(view.element.querySelector('.spirit-voice-caption')?.textContent).toBe('精神：我听见了')
  expect(view.calls).not.toContain('speech')
  await view.click('挂断')
  expect(view.element.querySelector('.spirit-voice-caption')).toBeNull()
})

it('撤回画面只移除对应字幕和待播或正在播放的语句，保留其余通话', async () => {
  const view = await mount(breeze, [], { speech: pcm })
  await view.click('接通朗读')
  await view.speak('镜头一')
  await view.speak('镜头二')
  await view.speak('另一项工作')
  await view.withdraw('镜头二')
  expect(view.stopAudio).not.toHaveBeenCalled()
  expect(view.element.querySelector('.spirit-voice-caption')?.textContent).toBe('精神：镜头一')
  await view.withdraw('镜头一')
  expect(view.stopAudio).toHaveBeenCalledOnce()
  expect(view.calls.filter(action => action === 'speech')).toHaveLength(2)
  expect(view.element.querySelector('.spirit-voice-caption')?.textContent).toBe('精神：另一项工作')
  expect(view.calls).not.toContain('interrupt')
  expect(view.calls).not.toContain('hangup')
  await view.withdraw('另一项工作')
  expect(view.element.querySelector('.spirit-voice-caption')).toBeNull()
  expect(view.find('打断朗读').disabled).toBe(true)
})

it('撤回正在获取的声音不因迟到的响应再次播放', async () => {
  const pending = Promise.withResolvers<Response>()
  const view = await mount(breeze, [], { speech: () => pending.promise })
  await view.click('接通朗读')
  await view.speak('旧的画面')
  await view.withdraw('旧的画面')
  await act(async () => pending.resolve(pcm()))
  expect(view.element.querySelector('.spirit-voice-caption')).toBeNull()
  expect(view.find('打断朗读').disabled).toBe(true)
  expect(view.stopAudio).not.toHaveBeenCalled()
})
