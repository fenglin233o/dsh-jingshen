import { spiritFetch, requestId } from './web-client.ts'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { MediaIcon } from './media-icons.tsx'
import type { CallPictures } from './vision-client.tsx'
import { encodeVoiceWav, PcmPlayer, SpeechGate } from './voice-audio.ts'
import { createSpeechDetector, type SpeechDetector } from './speech-detector.ts'
import { PLAY_RATE, VOICE_PATH, type PictureStage, type VoiceAvailability, type VoiceDelivery, type VoiceEvent } from './voice-protocol.ts'

type Phase = 'checking' | 'idle' | 'connecting' | 'calibrating' | 'ready' | 'listening' | 'muted' | 'speaking' | 'transcribing' | 'disconnected'
type OutputPreference = 'auto' | 'input'
type HostOutput = NonNullable<VoiceAvailability['output']>
type CallOutput = { kind: 'host'; info: HostOutput }
export interface VoiceCallState {
  connected: boolean
  callId?: string
  listening: boolean
  speaking: boolean
  phase: Phase
  label: string
  error?: string
  outputError?: string
  availability?: VoiceAvailability
  caption?: string
  heard?: string
  sound?: string
  outputLabel?: string
  picture?: { stage: PictureStage; seq?: number }
  playbackStatus?: string
  microphoneAvailable?: boolean
  microphoneOpening?: boolean
}
interface LiveCall {
  id?: string
  abort: AbortController
  context: AudioContext
  player: PcmPlayer
  input: boolean
  capture?: { stop: AbortController; grant?: string }
  output?: CallOutput
  recording: boolean
  framesPending: number
  lastSequence: number
  lastInput?: string
  lastReply?: string
  captionId?: string
  pending: VoiceDelivery[]
  utterances: Promise<unknown>
  playback?: { message: VoiceDelivery; abort: AbortController }
  microphone?: { stream: MediaStream; source: MediaStreamAudioSourceNode; node: AudioWorkletNode; sink: GainNode; detector: SpeechDetector; calibrated: boolean }
  micEpoch: number
}

const labels: Record<Phase, string> = {
  checking: '正在检查语音连接', idle: '语音未接通', connecting: '正在接通语音',
  calibrating: '正在适应环境声音', ready: '等你开口', listening: '正在聆听', muted: '已关闭麦克风', speaking: '精神正在说话', transcribing: '正在处理语音',
  disconnected: '语音连接已断开',
}
const initialState: VoiceCallState = { connected: false, listening: false, speaking: false, phase: 'checking', label: labels.checking }
const preferenceKey = 'personal-spirit:voice-output'
const breezeKeys = 'https://breezeblue.ai/zh/app/developer/api-keys'
const breezePreview = 'https://breezeblue.ai/zh/voice-library/dafeiyu-dreamy-girl-voice-v8yud7hz7c9q2'

function loadOutputPreference(): OutputPreference {
  try {
    const value = window.localStorage.getItem(preferenceKey)
    if (value === 'system' || value === 'input') return 'input'
  } catch { /* Browsers may block storage in embedded views. */ }
  return 'auto'
}

const pictureLabels: Record<PictureStage, string> = {
  off: '未共享画面', starting: '镜头还没就绪', stalled: '未采到正在更新的画面', changed: '画面已切换或关闭',
  stale: '采样已过期', encode: '浏览器未能读取画面', upload: '画面上传失败', timeout: '画面上传超时', rejected: '宿主未接收这帧画面',
  sent: '等待宿主配对', unpaired: '画面已过期或授权已结束', invalid: '宿主未能读取图片',
  paired: '宿主已配对，等待主会话', skipped: '主会话未附上这张图', dispatched: '主会话请求已附图', failed: '带图请求中断或失败',
}

function chooseOutput(preference: OutputPreference, info?: HostOutput | null): CallOutput | undefined {
  if (preference !== 'input' && info?.provider === 'breezeblue') return { kind: 'host', info }
}

function outputLabel(output?: CallOutput): string {
  return output ? `Breeze · ${output.info.name}` : '仅字幕'
}

class VoiceRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message) }
}

function breezeError(error: unknown): { message: string; pause: boolean } {
  if (error instanceof VoiceRequestError) {
    if (error.status === 402 || error.code === 'breeze-credits' || /积分|余额|额度|credits?/i.test(error.message)) {
      return { message: 'BreezeBlue 积分不足。请到 BreezeBlue 检查余额后重新接通。', pause: true }
    }
    if (error.status === 401 || error.status === 403 || error.code === 'breeze-auth'
      || /认证|密钥|凭据|unauthorized|api key/i.test(error.message)) {
      return { message: 'BreezeBlue 认证失败。请检查 Harness 凭据 BREEZE_API_KEY 后重新接通。', pause: true }
    }
    if (error.status === 429 || /请求过多|HTTP 429/i.test(error.message)) {
      return { message: 'BreezeBlue 请求过多，未能朗读这条回复。', pause: false }
    }
  }
  return { message: 'BreezeBlue 未能朗读这条回复。', pause: false }
}

export async function voiceFetch(action: string, params: Record<string, string> = {}, init: RequestInit = {}): Promise<Response> {
  const query = new URLSearchParams(params).toString()
  const response = await spiritFetch(`${VOICE_PATH}/${action}${query ? '?' + query : ''}`, init)
  if (response.ok) return response
  const error = await response.json().catch(() => ({})) as { error?: string; code?: string }
  throw new VoiceRequestError(error.error ?? '语音连接失败', response.status, error.code)
}

export class VoiceTransport {
  private state = initialState
  private call?: LiveCall
  private checkEpoch = 0

  constructor(private readonly changed: (state: VoiceCallState) => void,
    private readonly pictures?: RefObject<CallPictures | undefined>) {}

  private update(update: Partial<VoiceCallState>, phase?: Phase): void {
    const transcriptionOnly = this.call?.input && !this.call.output
      && (phase === 'ready' || phase === 'listening' || phase === 'muted' || phase === 'transcribing')
    this.state = { ...this.state, ...update, ...(phase
      ? { phase, label: transcriptionOnly ? `仅字幕 · ${labels[phase]}` : labels[phase] } : {}) }
    this.changed(this.state)
  }

  async check(signal?: AbortSignal): Promise<void> {
    const epoch = ++this.checkEpoch
    try {
      const availability = await (await voiceFetch('status', {}, { signal })).json() as VoiceAvailability
      if (epoch === this.checkEpoch && !signal?.aborted && !this.call) this.update({ availability, error: undefined }, 'idle')
    } catch (error) {
      if (epoch === this.checkEpoch && !signal?.aborted && !this.call) this.update({ availability: undefined,
        error: error instanceof Error ? error.message : '无法检查语音服务' }, 'disconnected')
    }
  }

  async connect(preference: OutputPreference): Promise<void> {
    if (this.call) return
    const availability = this.state.availability
    if (!availability?.active || !availability.consent) return
    const output = chooseOutput(preference, availability.output)
    let context: AudioContext
    try { context = new AudioContext() }
    catch { this.update({ error: '浏览器不支持通话所需的 Web Audio' }, 'disconnected'); return }
    const call: LiveCall = {
      abort: new AbortController(), context, player: new PcmPlayer(context), input: false, recording: false,
      framesPending: 0, lastSequence: 0, pending: [], utterances: Promise.resolve(), micEpoch: 0,
    }
    this.call = call
    this.update({ error: undefined, outputError: undefined }, 'connecting')
    try {
      await context.resume()
      const response = await voiceFetch('call', { consent: availability.consent,
        ...(availability.input && { input: availability.input.kind }), ...(output && { output: 'breezeblue' }) },
      { method: 'POST', signal: call.abort.signal })
      const opened = await response.json() as { id: string; input: boolean; neural: boolean;
        output?: VoiceAvailability['output']; setup?: VoiceAvailability['setup'] }
      call.id = opened.id
      call.input = opened.input
      if (this.call !== call) { this.sendHangup(call); return }
      call.output = chooseOutput(preference, opened.output)
      if (opened.input !== !!availability.input || !!call.output !== !!output || !call.output && !opened.input
        || output && (!opened.neural || opened.setup)) {
        throw new Error('语音服务已变化，请检查后重新接通。')
      }
      await this.events(call)
      if (this.call === call) this.hangup('语音连接已断开')
    } catch (error) {
      if (this.call === call) this.hangup(error instanceof Error ? error.message : '语音连接失败')
    }
  }

  private async events(call: LiveCall): Promise<void> {
    const response = await voiceFetch('events', { call: call.id! }, { signal: call.abort.signal })
    if (!response.body) throw new Error('无法读取语音连接')
    const reader = response.body.getReader(), decoder = new TextDecoder()
    let queue = ''
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      for (;;) {
        clearTimeout(timer)
        timer = setTimeout(() => { if (this.call === call) this.hangup('语音连接超时') }, 24_000)
        const read = await reader.read()
        if (read.done || this.call !== call) return
        queue += decoder.decode(read.value, { stream: true })
        const data = queue.split('\n')
        queue = data.pop() ?? ''
        if (queue.length > 1_000_000) throw new Error('语音连接数据无效')
        for (const line of data) if (line) this.receive(call, JSON.parse(line) as VoiceEvent)
      }
    } finally { clearTimeout(timer); void reader.cancel().catch(() => {}) }
  }

  private receive(call: LiveCall, event: VoiceEvent): void {
    if (this.call !== call) return
    if (event.type === 'ready') {
      if (this.state.connected) return
      this.update({ connected: true, callId: call.id, microphoneAvailable: call.input, outputLabel: outputLabel(call.output) }, 'muted')
      if (call.input) void this.unmute()
    } else if (event.type === 'closed') {
      this.hangup(event.reason)
    } else if (event.type === 'picture') {
      if (event.request === call.lastInput) this.update({ picture: { stage: event.stage, seq: event.seq } })
    } else if (event.type === 'withdrawn') {
      // A revoked scene can race prefetch, playback, or an earlier answer
      // still being read. Only the delivery belonging to that scene is void.
      call.pending = call.pending.filter(message => message.id !== event.id)
      if (call.captionId === event.id) this.caption(call)
      if (call.playback?.message.id === event.id) {
        this.stopPlayback(call)
        this.update({ speaking: false }, this.restingPhase(call))
        void this.speakNext(call)
      }
    } else if (event.type === 'speech') {
      if (event.request && event.request === call.lastInput) {
        call.lastReply = event.message.id
        this.update({ playbackStatus: call.output ? '已收到回复，等待朗读' : '已收到字幕' })
      }
      call.lastSequence = Math.max(event.message.sequence, call.lastSequence)
      if (!call.output) {
        this.caption(call, event.message)
        this.media(call, event.message, 'end')
        return
      }
      call.pending.push(event.message)
      void this.speakNext(call)
    }
  }

  private caption(call: LiveCall, message?: VoiceDelivery): void {
    call.captionId = message?.id
    this.update({ caption: message?.text })
  }

  changeScene(): void {
    const call = this.call
    if (!call) return
    // Completed subtitles still belong to the previous shot. In-flight
    // speech is retired by its own server delivery ID, never by proximity.
    if (!call.playback) this.caption(call)
    call.lastInput = call.lastReply = undefined
    this.update({ heard: undefined, sound: undefined, picture: undefined, playbackStatus: undefined })
  }

  private media(call: LiveCall, message: VoiceDelivery, state: 'start' | 'end'): void {
    void voiceFetch('playing', { call: call.id!, message: message.id, state }, { method: 'POST', signal: call.abort.signal }).catch(() => {})
  }

  private async speakNext(call: LiveCall): Promise<void> {
    if (this.call !== call || call.playback || call.recording) return
    const message = call.pending.shift()
    if (!message) return
    this.caption(call, message)
    const playback = { message, abort: new AbortController() }
    call.playback = playback
    const signal = AbortSignal.any([call.abort.signal, playback.abort.signal])
    const output = call.output
    let started = false
    const start = () => {
      if (signal.aborted || this.call !== call || started) return
      started = true
      if (call.lastReply === message.id) this.update({ playbackStatus: '正在朗读' })
      this.update({ speaking: true, outputError: undefined }, 'speaking')
      this.media(call, message, 'start')
    }
    try {
      if (output) {
        const response = await voiceFetch('speech', { call: call.id!, message: message.id }, { signal })
        signal.throwIfAborted()
        if (!response.body || response.headers.get('x-spirit-pcm-rate') !== String(PLAY_RATE)) throw new Error('无效的语音播放数据')
        await call.player.stream(response.body, signal, start)
        if (!signal.aborted && call.lastReply === message.id) this.update({ playbackStatus: started ? '朗读完成' : '未收到声音' })
      }
    } catch (error) {
      if (call.playback === playback) call.player.stop()
      if (!signal.aborted && this.call === call) {
        if (call.lastReply === message.id) this.update({ playbackStatus: '朗读失败' })
        const failure = breezeError(error)
        if (failure.pause) {
          call.output = undefined
          const latest = call.pending.at(-1)
          if (latest) this.caption(call, latest)
          for (const waiting of call.pending) this.media(call, waiting, 'end')
          call.pending = []
          if (call.input) this.update({ outputLabel: outputLabel(), outputError: failure.message })
          else this.hangup(failure.message)
        } else this.update({ outputError: failure.message })
      }
    } finally {
      if (this.call === call) this.media(call, message, 'end')
      if (call.playback === playback) {
        call.playback = undefined
        if (this.call === call) {
          this.update({ speaking: false }, this.restingPhase(call))
          void this.speakNext(call)
        }
      }
    }
  }

  private restingPhase(call: LiveCall): Phase {
    if (this.state.speaking && call.playback) return 'speaking'
    if (call.recording) return 'listening'
    if (call.framesPending) return 'transcribing'
    if (!call.microphone) return 'muted'
    return call.microphone.calibrated ? 'ready' : 'calibrating'
  }

  private bargeIn(call: LiveCall): void {
    if (this.call !== call) return
    call.recording = true
    if (this.state.speaking && call.playback) this.interruptPlayback(call)
    else this.update({ error: undefined }, 'listening')
  }

  interrupt(): void {
    const call = this.call
    if (call && this.state.speaking) this.interruptPlayback(call)
  }

  private interruptPlayback(call: LiveCall): void {
    const reading = call.playback?.message.id
    call.pending = []
    this.stopPlayback(call)
    this.update({ speaking: false }, this.restingPhase(call))
    void voiceFetch('interrupt', { call: call.id!, through: String(call.lastSequence),
      ...(reading ? { reading } : {}),
    }, { method: 'POST', signal: call.abort.signal }).catch(() => {})
  }

  private stopPlayback(call: LiveCall): void {
    const current = call.playback
    if (current && current.message.id === call.lastReply) this.update({ playbackStatus: '朗读已停止' })
    call.playback = undefined
    current?.abort.abort()
    call.player.stop()
  }

  private sendFrames(call: LiveCall, frames: Float32Array[]): void {
    if (this.call !== call) return
    call.recording = false
    const capture = call.capture
    if (!capture?.grant) return
    const grant = capture.grant
    const id = requestId()
    call.lastInput = id
    call.lastReply = undefined
    // Start pairing now, while this utterance owns its snapshot. A previous
    // ASR request can keep the WAV in the serial queue for several seconds.
    const image = this.pictures?.current?.submit({ call: call.id!, request: id, grant }, capture.stop.signal)
    const audio = encodeVoiceWav(frames, call.context.sampleRate)
    call.framesPending++
    this.update({ error: undefined, picture: undefined, playbackStatus: undefined }, 'transcribing')
    call.utterances = call.utterances.then(async () => {
      const stage = await image ?? 'off'
      if (capture.stop.signal.aborted || this.call !== call || call.capture !== capture) return
      if (id === call.lastInput) this.update({ picture: { stage } })
      const response = await voiceFetch('audio', { call: call.id!, request: id, grant }, {
        method: 'POST', signal: capture.stop.signal, headers: { 'content-type': 'audio/wav', 'x-spirit-picture': stage }, body: audio,
      })
      const result = await response.json() as { text: string; sound?: string; sceneEnded?: boolean }
      if (this.call === call && call.capture === capture && id === call.lastInput) this.update({ heard: result.text || undefined,
        sound: result.sound, error: result.sceneEnded ? '画面已切换或停止，请再说一次。'
          : result.text || result.sound ? undefined : '没听清这句话，请再说一次。' })
    }).catch(error => {
      if (this.call === call && call.capture === capture) {
        this.mute()
        this.update({ error: error instanceof VoiceRequestError ? error.message : '语音输入已中止，请检查后重新开麦。' })
      }
    }).finally(() => {
      call.framesPending--
      if (this.call === call) {
        this.update({}, this.restingPhase(call))
        void this.speakNext(call)
      }
    })
  }

  async unmute(): Promise<void> {
    const call = this.call
    if (!call?.input || call.microphone || this.state.microphoneOpening) return
    const epoch = ++call.micEpoch
    const capture: NonNullable<LiveCall['capture']> = { stop: new AbortController() }
    call.capture = capture
    this.update({ microphoneOpening: true, error: undefined })
    let detector: SpeechDetector | undefined
    let stream: MediaStream | undefined
    const unavailable = '请使用支持录音的浏览器，通过 HTTPS 或本机回环地址打开。'
    try {
      if (!navigator.mediaDevices?.getUserMedia || !call.context.audioWorklet) throw new Error(unavailable)
      // The events stream can lag logout. Check the bound call before prompting.
      const status = await voiceFetch('status', { call: call.id! }, { signal: capture.stop.signal })
      const input = await status.json() as VoiceAvailability
      if (this.call !== call || call.micEpoch !== epoch) return
      if (!input.active || !input.input) throw new Error('语音服务已变化')
      // Resolve local processing first. Once the OS indicates that the mic is
      // on, start listening immediately, even during the host grant round trip.
      await loadMicWorklet(call)
      if (this.call !== call || call.micEpoch !== epoch) return
      detector = await createSpeechDetector().catch(() => {
        throw new Error('人声检测未能加载，请重新开麦')
      })
      if (this.call !== call || call.micEpoch !== epoch) { detector.close(); return }
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: false } })
      if (this.call !== call || call.micEpoch !== epoch) { detector.close(); stream.getTracks().forEach(track => track.stop()); return }
      if (stream.getAudioTracks().some(track => track.readyState === 'ended')) throw new Error('麦克风已断开')
      const vad = detector
      const source = call.context.createMediaStreamSource(stream)
      // Opt in so a page opened before a host upgrade can still consume plain PCM.
      const node = new AudioWorkletNode(call.context, 'spirit-mic', { processorOptions: { timed: true } })
      const sink = call.context.createGain()
      sink.gain.value = 0
      const mic = { stream, source, node, sink, detector, calibrated: false }
      let pending: Float32Array[] | undefined
      let lagMs = 0
      const gate = new SpeechGate(() => this.bargeIn(call), frames => {
        if (capture.grant) this.sendFrames(call, frames)
        else pending = frames
      }, () => {
        mic.calibrated = true
        this.update({}, this.restingPhase(call))
      }, () => this.pictures?.current?.hear(lagMs))
      node.port.onmessage = (event: MessageEvent<{ pcm: Float32Array; end: number } | Float32Array>) => {
        if (this.call !== call || call.micEpoch !== epoch || pending) return
        // Older worklets post PCM alone. For timestamped blocks a busy UI
        // must not substitute a later scene for buffered microphone samples.
        const now = call.context.currentTime
        const { pcm, end } = event.data instanceof Float32Array ? { pcm: event.data, end: now } : event.data
        lagMs = Math.max(0, Math.round((now - end) * 1000))
        const voiced = vad.voiced(pcm)
        gate.frame(pcm, this.state.speaking, voiced, voiced && call.player.echo(pcm, end))
      }
      source.connect(node); node.connect(sink); sink.connect(call.context.destination)
      call.microphone = mic
      detector = undefined
      const lost = () => {
        if (this.call === call && call.micEpoch === epoch) { this.mute(); this.update({ error: '麦克风已中断，请重新开麦。' }) }
      }
      for (const track of stream.getAudioTracks()) {
        track.addEventListener('ended', lost, { once: true, signal: capture.stop.signal })
        track.addEventListener('mute', lost, { once: true, signal: capture.stop.signal })
      }
      node.onprocessorerror = lost
      const permission = await voiceFetch('unmute', { call: call.id! }, { method: 'POST',
        signal: AbortSignal.any([capture.stop.signal, AbortSignal.timeout(7000)]) })
      const { grant } = await permission.json() as { grant?: string }
      if (!grant) throw new Error('语音授权无效')
      if (this.call !== call || call.micEpoch !== epoch) { this.revoke(call, grant); return }
      capture.grant = grant
      if (pending) { const frames = pending; pending = undefined; this.sendFrames(call, frames) }
      this.update({ listening: true, microphoneOpening: false, error: undefined }, this.restingPhase(call))
    } catch (error) {
      detector?.close()
      if (this.call === call && call.micEpoch === epoch) {
        if (!call.microphone) stream?.getTracks().forEach(track => track.stop())
        this.releaseMic(call)
        const reason = error instanceof DOMException && error.name === 'NotAllowedError' ? '未获得麦克风权限'
          : error instanceof Error && [unavailable, '人声检测未能加载，请重新开麦'].includes(error.message) ? error.message : '无法打开麦克风'
        this.update({ listening: false, microphoneOpening: false, error: reason }, this.restingPhase(call))
      }
    }
  }

  private revoke(call: LiveCall, grant: string) {
    if (call.id && !call.abort.signal.aborted) {
      void voiceFetch('mute', { call: call.id, grant }, { method: 'POST', keepalive: true }).catch(() => {
        if (this.call === call) this.hangup('无法确认关麦，已挂断')
      })
    }
  }

  private releaseMic(call: LiveCall): void {
    this.pictures?.current?.mute()
    call.lastInput = call.lastReply = undefined
    call.micEpoch++
    const capture = call.capture
    call.capture = undefined
    capture?.stop.abort()
    if (capture?.grant) this.revoke(call, capture.grant)
    call.recording = false
    const mic = call.microphone
    call.microphone = undefined
    if (!mic) return
    mic.node.port.onmessage = null
    mic.node.onprocessorerror = null
    mic.node.port.close()
    mic.detector.close()
    mic.source.disconnect(); mic.node.disconnect(); mic.sink.disconnect()
    mic.stream.getTracks().forEach(track => track.stop())
  }

  mute(): void {
    const call = this.call
    if (!call) return
    this.releaseMic(call)
    this.update({ listening: false, microphoneOpening: false, error: undefined, picture: undefined, playbackStatus: undefined }, this.restingPhase(call))
    void this.speakNext(call)
  }

  private sendHangup(call: LiveCall): void {
    if (call.id) void voiceFetch('hangup', { call: call.id }, { method: 'POST', keepalive: true }).catch(() => {})
  }

  hangup(reason?: string): void {
    const call = this.call
    if (!call) return
    this.call = undefined
    this.pictures?.current?.hangup()
    call.abort.abort()
    call.pending = []
    this.stopPlayback(call)
    this.releaseMic(call)
    this.sendHangup(call)
    void call.context.close().catch(() => {})
    this.update({ connected: false, callId: undefined, listening: false, speaking: false, error: reason, outputError: undefined, outputLabel: undefined,
      heard: undefined, sound: undefined, caption: undefined, microphoneAvailable: undefined, microphoneOpening: undefined,
      picture: undefined, playbackStatus: undefined }, reason ? 'disconnected' : 'idle')
  }
}

const micWorklets = new WeakMap<AudioContext, Promise<void>>()

async function registerMicWorklet(call: LiveCall): Promise<void> {
  const script = await (await voiceFetch('worklet.js', {}, { signal: call.abort.signal })).blob()
  const url = URL.createObjectURL(script)
  try { await call.context.audioWorklet.addModule(url) }
  finally { URL.revokeObjectURL(url) }
}

function loadMicWorklet(call: LiveCall): Promise<void> {
  let worklet = micWorklets.get(call.context)
  if (!worklet) {
    worklet = registerMicWorklet(call).catch(error => {
      micWorklets.delete(call.context)
      throw error
    })
    micWorklets.set(call.context, worklet)
  }
  return worklet
}

function BreezeKeySetup({ missing, save, refresh }: {
  missing: boolean
  save(key: string): Promise<void>
  refresh(): Promise<void>
}) {
  const field = useRef<HTMLInputElement>(null)
  const saving = useRef(false)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  useEffect(() => { if (editing) field.current?.focus() }, [editing])

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (saving.current || !field.current) return
    const key = field.current.value.trim()
    field.current.value = ''
    if (!key) { setFailure('请输入 Breeze API 密钥。'); return }
    saving.current = true
    setBusy(true)
    setFailure('')
    try {
      await save(key)
      await refresh()
      setEditing(false)
    } catch {
      setFailure('无法保存 Breeze 密钥，请重试。')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  if (!editing) return <button type="button" onClick={() => setEditing(true)}>{missing ? '配置 Breeze 密钥' : '更新 Breeze 密钥'}</button>
  return <form onSubmit={event => void submit(event)} aria-busy={busy}>
    <label>Breeze API 密钥 <input ref={field} type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} required disabled={busy} /></label>
    <button type="submit" disabled={busy}>{busy ? '正在保存' : '保存至 Harness'}</button>
    <button type="button" disabled={busy} onClick={() => { setFailure(''); setEditing(false) }}>取消</button>
    {failure && <span role="alert">{failure}</span>}
  </form>
}

export function VoiceCall({ active = true, optionsOpen = false, optionsId, onCallChange, saveBreezeKey, pictures, videoButtons }: {
  active?: boolean
  optionsOpen?: boolean
  optionsId?: string
  pictures?: CallPictures
  videoButtons?: ReactNode
  onCallChange?: (state: VoiceCallState) => void
  saveBreezeKey?: (key: string) => Promise<void>
}): React.JSX.Element {
  const [state, setState] = useState(initialState)
  const camera = useRef(pictures)
  useLayoutEffect(() => { camera.current = pictures }, [pictures])
  const [transport] = useState(() => new VoiceTransport(setState, camera))
  useLayoutEffect(() => { transport.changeScene() }, [transport, pictures?.scene])
  const [preference, setPreference] = useState(loadOutputPreference)
  useEffect(() => {
    if (!active) { transport.hangup(); return }
    const controller = new AbortController()
    void transport.check(controller.signal)
    return () => { controller.abort(); transport.hangup() }
  }, [active, transport])
  useEffect(() => {
    const hangup = () => transport.hangup()
    const offline = () => transport.hangup('网络连接已断开')
    window.addEventListener('pagehide', hangup)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('pagehide', hangup)
      window.removeEventListener('offline', offline)
    }
  }, [transport])
  useEffect(() => { onCallChange?.(state) }, [onCallChange, state])
  const { availability, connected } = state
  const hostOutput = availability?.output ?? undefined
  const missingKey = availability?.setup?.kind === 'breeze-key'
  const selected = chooseOutput(preference, hostOutput)
  const transcriptionOnly = !selected && !!availability?.input
  const canConnect = active && !!availability?.active && !!availability.consent && (!!selected || transcriptionOnly)
  const error = [state.outputError, state.error].filter(Boolean).join(' ')
  const idle = !connected && state.phase !== 'connecting' && active
  const showBreezeSetup = idle || connected && !!state.outputError
  const micOn = state.listening || state.microphoneOpening
  const picture = state.picture
  const warning = picture && !['off', 'sent', 'paired', 'dispatched'].includes(picture.stage)
  const pictureText = picture && (picture.seq ? `第 ${picture.seq} 帧 · ` : '') + pictureLabels[picture.stage]
    + (warning && picture.stage !== 'failed' ? '，本句无图' : '')
  return <div className="spirit-voice">
    <p className="spirit-voice-status" data-phase={state.phase} data-error={!!error || undefined} role="status">
      {error || (!active ? '当前无法通话' : state.microphoneOpening && !state.speaking ? '正在打开麦克风' : state.label)}
      {idle && availability?.active && <span className="spirit-voice-consent">
        {availability.input ? `开麦发送至 ${availability.input.name}，原话提交主会话，可能计费。` : availability.inputError}
        {selected && ' Breeze 接收回复文字并计费。'}
      </span>}
    </p>
    {connected && picture && (videoButtons || warning) && <p role="status" className="spirit-voice-picture"
      data-stage={picture.stage} data-warning={warning || undefined}>{pictureText}</p>}
    {connected && state.heard && <p className="spirit-voice-heard" title={state.heard}>刚听到：{state.heard}</p>}
    {connected && state.sound && (!videoButtons || !state.heard) && <p className="spirit-voice-heard" title={state.sound}>声音观察 · {state.sound}</p>}
    {connected && state.caption && <p className="spirit-voice-caption" aria-live="polite">精神：{state.caption}</p>}
    <div className="spirit-voice-controls">
      {videoButtons}
      {connected || state.phase === 'connecting'
        ? <>
          {connected && <>
            <button type="button" onClick={() => micOn ? transport.mute() : void transport.unmute()} disabled={!state.microphoneAvailable}
              data-mic-on={micOn || undefined} data-action="mic"><MediaIcon name={micOn ? 'mic' : 'muted'} />{micOn ? '关麦' : '开麦'}</button>
            <button type="button" data-action="interrupt" disabled={!state.speaking} onClick={() => transport.interrupt()}>
              <MediaIcon name="stop" />打断朗读</button>
          </>}
          <button type="button" data-action="hangup" onClick={() => transport.hangup()}><MediaIcon name="hangup" />挂断</button>
        </>
        : <button type="button" data-action="connect" disabled={!canConnect} onClick={() => void transport.connect(preference)}>
          <MediaIcon name="phone" />
          {availability?.input?.kind === 'gpt-transcribe' ? '同意独立转写并开麦' : transcriptionOnly ? '开麦并显示字幕' : availability?.input ? '接通并开麦' : '接通朗读'}
        </button>}
    </div>
    <section id={optionsId} className="spirit-voice-options" aria-label="语音选项" hidden={!optionsOpen}>
      <h2>语音选项</h2>
      {optionsOpen && <>
        {idle && <div className="spirit-voice-option-actions">
          <button type="button" onClick={() => void transport.check()}>检查语音</button>
        </div>}
        {(idle || connected) && availability && <div className="spirit-voice-providers">
          <label>通话输出 <select aria-label="通话输出" value={preference} disabled={connected} onChange={event => {
            const value = event.target.value as OutputPreference
            setPreference(value)
            try { window.localStorage.setItem(preferenceKey, value) } catch { /* Preferences still apply to the current view. */ }
          }}>
            <option value="auto">Breeze 朗读（未配置时仅字幕）</option>
            <option value="input">仅字幕</option>
          </select></label>
          {idle && <span>通话输出 · {outputLabel(selected)}</span>}
          {availability.input ? <span>输入 · {availability.input.name} · 主会话 {availability.input.model}</span>
            : <span>{availability.inputError ?? '未配置云端语音输入'}</span>}
          {availability.input && <span>浏览器在本机自动适应环境声音。</span>}
          {connected && picture && <span>上句 · {pictureText}{state.playbackStatus && ' · ' + state.playbackStatus}</span>}
        </div>}
        {showBreezeSetup && <div className="spirit-voice-setup">
          {missingKey ? <p>在 Harness 凭据中保存 <code>BREEZE_API_KEY</code>，再点「检查语音」。请勿把密钥发到聊天中。</p>
            : idle && selected?.kind === 'host' ? <p>BreezeBlue 接收要朗读的回复文字，并按用量计费。</p> : null}
          <a href={breezeKeys} target="_blank" rel="noopener noreferrer">BreezeBlue API 密钥</a>
          <a href={breezePreview} target="_blank" rel="noopener noreferrer">官方试听 · 大肥鱼（迷糊版）</a>
          {idle && saveBreezeKey && <BreezeKeySetup missing={missingKey} save={saveBreezeKey} refresh={() => transport.check()} />}
        </div>}
        {connected && <p className="spirit-voice-provider" role="status">{state.outputLabel}</p>}
        {connected && videoButtons && state.heard && state.sound && <p>声音观察 · {state.sound}</p>}
      </>}
    </section>
  </div>
}
