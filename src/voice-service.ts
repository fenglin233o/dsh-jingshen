import { isClaude, modelNotice } from './model-policy.ts'
import { AudioUnavailable, changed } from './cloud-audio.ts'
import type { MediaRoute } from './media-route.ts'
import { createHash, randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { MAX_WAV_BYTES, RECORD_RATE, speechLanguage, type VoiceAvailability, type VoiceDelivery, type VoiceEvent, type VoiceMessage } from './voice-protocol.ts'
import { VoiceProviderDiscovery, type VoiceProviders } from './voice-providers.ts'
import type { VoiceCut, VoiceSource } from './voice-native.ts'

export interface VoiceOptions {
  ctx: Context
  checkActive(): void
  selected?(): MediaRoute | undefined
  submit(input: { requestId: string; text: string }, signal: AbortSignal, accepted: (id: string) => void): Promise<unknown>
  onPlaying?(message: VoiceMessage): () => void
  cutGeneration?(cut: VoiceCut): void
}
type PublishedMessage = VoiceMessage & { source?: VoiceSource }
type CallDelivery = VoiceDelivery & { source?: VoiceSource; breezeRequested?: boolean }
type Call = {
  id: string
  providers: VoiceProviders
  login?: AbortSignal
  abort: AbortController
  attachBy: ReturnType<typeof setTimeout>
  receive?: (event: VoiceEvent) => void
  messages: Map<string, CallDelivery>
  recent: Map<string, CallDelivery>
  pendingBytes: number
  inputs: Map<string, string>
  sequence: number
  discardedThrough: number
  playback?: { sequence: number; abort: AbortController }
  media?: { id: string; finish: () => void }
  transcription?: AbortSignal
  mic?: { id: string; stop: AbortController }
  heard?: { source: string; sound: string; at: number; owner?: string }
  seen: Set<string>
  check(): void
}
const MAX_MESSAGES = 32
const MAX_PENDING_BYTES = 8 * 1024 * 1024
const messageBytes = (message: VoiceDelivery) => 128 + 2 * (message.id.length + message.text.length)

export function validateVoiceWav(audio: Uint8Array<ArrayBuffer>): void {
  const wave = Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength)
  if (wave.length <= 44 || wave.length > MAX_WAV_BYTES || (wave.length - 44) % 2 !== 0
    || wave.toString('ascii', 0, 4) !== 'RIFF' || wave.toString('ascii', 8, 16) !== 'WAVEfmt '
    || wave.toString('ascii', 36, 40) !== 'data' || wave.readUInt32LE(4) !== wave.length - 8
    || wave.readUInt32LE(16) !== 16 || wave.readUInt16LE(20) !== 1 || wave.readUInt16LE(22) !== 1
    || wave.readUInt32LE(24) !== RECORD_RATE || wave.readUInt32LE(28) !== RECORD_RATE * 2
    || wave.readUInt16LE(32) !== 2 || wave.readUInt16LE(34) !== 16 || wave.readUInt32LE(40) !== wave.length - 44) {
    throw new Error('无法读取这段麦克风录音')
  }
}

function* breezeChunks(text: string): Iterable<string> {
  const characters = Array.from(text)
  const limit = 1000
  for (let start = 0; start < characters.length;) {
    let end = Math.min(characters.length, start + limit)
    if (end < characters.length) {
      // Prefer a whole sentence near the limit. The provider streams even a single request.
      let sentenceEnd: number | undefined
      let clauseEnd: number | undefined
      for (let position = end; position > start + limit / 2; position--) {
        const previous = characters[position - 1]!
        if (/[。！？!?；;\r\n]/u.test(previous) || (previous === '.' && /\s/u.test(characters[position]!))) {
          sentenceEnd = position
          break
        }
        if (clauseEnd === undefined && /[，,、\s]/u.test(previous)) clauseEnd = position
      }
      end = sentenceEnd ?? clauseEnd ?? end
    }
    const chunk = characters.slice(start, end).join('')
    if (chunk.trim()) yield chunk
    start = end
  }
}

/** Voice belongs to the currently joined call and only observes committed delivery. */
export class VoiceService {
  private readonly calls = new Map<string, Call>()
  private readonly providers: VoiceProviderDiscovery
  private closed = false
  private generation: string = randomUUID()

  private async detect() {
    const generation = this.generation
    const route = this.options.selected?.()
    if (isClaude(route)) throw new AudioUnavailable(modelNotice)
    const key = (current?: MediaRoute) => JSON.stringify([current?.provider, current?.model, current?.reasoningEffort])
    const selected = key(route)
    const check = () => {
      if (generation !== this.generation || selected !== key(this.options.selected?.())) throw new AudioUnavailable(changed)
    }
    const providers = await this.providers.detect(route, check)
    check()
    const consent = createHash('sha256').update(JSON.stringify([generation, selected, providers.input?.info, providers.output?.info])).digest('hex')
    return { providers, consent, check }
  }

  invalidate() {
    this.pause(changed)
  }

  hearing() {
    return [...this.calls.values()].flatMap(call => call.heard && Date.now() - call.heard.at < 60_000 ? [call.heard] : [])
  }


  constructor(private readonly options: VoiceOptions) { this.providers = new VoiceProviderDiscovery(options.ctx) }

  async availability(): Promise<VoiceAvailability> {
    const { providers, consent } = await this.detect()
    let active = !this.closed
    try { this.options.checkActive() } catch { active = false }
    return { consent, inputError: providers.inputError, input: providers.input?.info ?? null, output: providers.output?.info ?? null, active,
      ...(providers.setup && { setup: providers.setup }) }
  }

  private requireActive(): void {
    if (this.closed) throw new Error('语音已关闭')
    this.options.checkActive()
  }

  async open(permission?: { consent?: string; input?: string; output?: string }, access?: { login: AbortSignal; current(): boolean }): Promise<{ id: string; input: boolean; neural: boolean; output: VoiceAvailability['output']; setup?: VoiceAvailability['setup'] }> {
    this.requireActive()
    const { providers, consent, check } = await this.detect()
    // A stale web client must never acquire cloud permissions from the old zero-argument call.
    if (permission?.input || permission?.output) {
      if (permission.consent !== consent || permission.input && permission.input !== providers.input?.info.kind
        || permission.output && permission.output !== providers.output?.info.provider) throw new AudioUnavailable(changed)
    }
    if (!permission?.input) providers.input = null
    if (!permission?.output) providers.output = null
    this.requireActive()
    if (access && !access.current()) throw new Error('登录已结束')
    const login = access?.login
    login?.throwIfAborted()
    if (this.calls.size >= 3) throw new Error('通话连接已满，请先挂断其他窗口')
    const id = randomUUID()
    const attachBy = setTimeout(() => this.hangup(id, '连接已过期'), 15_000)
    attachBy.unref()
    const abort = new AbortController()
    this.calls.set(id, { id, login, providers, attachBy, check, seen: new Set(), messages: new Map(), recent: new Map(), pendingBytes: 0,
      inputs: new Map(), sequence: 0, discardedThrough: 0, abort })
    login?.addEventListener('abort', () => this.hangup(id, '登录已结束'), { once: true, signal: abort.signal })
    if (providers.input?.watch) {
      const ended = () => { if (!abort.signal.aborted) this.hangup(id, changed) }
      void providers.input.watch(abort.signal).then(ended, ended)
    }
    return { id, input: !!providers.input, neural: !!providers.output, output: providers.output?.info ?? null,
      ...(providers.setup && { setup: providers.setup }) }
  }

  owns(id: string, login: AbortSignal): boolean {
    return !login.aborted && this.calls.get(id)?.login === login
  }

  private requireCall(id: string): Call {
    this.requireActive()
    const call = this.calls.get(id)
    if (!call) throw new Error('通话已结束，请重新接通')
    call.check()
    return call
  }

  attach(id: string, receive: (event: VoiceEvent) => void): () => void {
    const call = this.requireCall(id)
    if (call.receive) throw new Error('通话已经在另一窗口接通')
    clearTimeout(call.attachBy)
    call.receive = receive
    receive({ type: 'ready' })
    return () => this.hangup(id, '连接已断开')
  }

  delivered(message: PublishedMessage): void {
    if (!message.id || !message.text.trim()) return
    try { this.requireActive() } catch { return }
    for (const call of this.calls.values()) {
      if (!call.receive || call.messages.has(message.id) || call.recent.has(message.id)) continue
      const delivery = { id: message.id, text: message.text, tone: message.tone, sequence: ++call.sequence }
      call.pendingBytes += messageBytes(delivery)
      if (call.pendingBytes > MAX_PENDING_BYTES) {
        this.hangup(call.id, '待朗读消息过多，通话已挂断')
        continue
      }
      call.messages.set(message.id, { ...delivery, source: message.source })
      try { call.receive({ type: 'speech', message: delivery }) }
      catch { this.hangup(call.id, '连接已断开') }
    }
  }

  unmute(id: string) {
    const call = this.requireCall(id)
    if (!call.receive || !call.providers.input) throw new Error('当前通话没有授权语音输入')
    call.mic?.stop.abort()
    call.mic = { id: randomUUID(), stop: new AbortController() }
    return { grant: call.mic.id }
  }

  mute(id: string, grant: string) {
    const call = this.requireCall(id)
    if (!call.mic || grant !== call.mic.id) return
    call.mic.stop.abort()
    call.mic = undefined
    call.heard = undefined
  }

  async input(id: string, requestId: string, audio: Uint8Array<ArrayBuffer>, caller: AbortSignal, grant: string) {
    const call = this.requireCall(id)
    if (!call.receive || !call.providers.input || !call.mic || call.mic.id !== grant) throw new Error('麦克风授权已结束')
    if (call.transcription) throw new Error('上一段语音仍在处理中')
    validateVoiceWav(audio)
    if (call.seen.has(requestId)) throw new Error('录音已提交，不重复发送')
    if (call.seen.size >= 4096) throw new Error('请重新接通后再发言')
    call.seen.add(requestId)
    const signal = AbortSignal.any([call.abort.signal, call.mic.stop.signal, caller, AbortSignal.timeout(60_000)])
    call.transcription = signal
    const input = call.providers.input
    try {
      signal.throwIfAborted()
      const result = await input.hear(audio, signal)
      signal.throwIfAborted()
      this.requireCall(id)
      const text = result.text.trim()
      const sound = result.sound?.trim()
      call.heard = sound ? { source: input.info.model, sound, at: Date.now() } : undefined
      if (/<unk>/iu.test(text) || !/[\p{L}\p{N}]/u.test(text)) return { text: '', sound }
      await this.options.submit({ requestId: `voice:${requestId}`, text }, signal, messageId => {
        if (signal.aborted) return
        if (call.heard) call.heard.owner = messageId
        call.inputs.set(requestId, messageId)
        const oldest = call.inputs.keys().next()
        if (call.inputs.size > MAX_MESSAGES && !oldest.done) call.inputs.delete(oldest.value)
      })
      return { text, sound }
    } catch (error) {
      if (call.mic?.id === grant) this.mute(id, grant)
      if (error instanceof AudioUnavailable) throw error
      throw new Error('语音请求已中止或未确认提交。请先检查主会话。')
    } finally { if (call.transcription === signal) call.transcription = undefined }
  }

  private message(call: Call, id: string): CallDelivery {
    const message = call.messages.get(id)
    if (!message || message.sequence <= call.discardedThrough) throw new Error('这条回复已离开通话播放队列')
    return message
  }

  async *speech(callId: string, messageId: string, caller: AbortSignal): AsyncIterable<Uint8Array> {
    const call = this.requireCall(callId)
    if (!call.receive || !call.providers.output) throw new Error('当前通话没有可用的神经语音')
    caller.throwIfAborted()
    const message = this.message(call, messageId)
    const language = speechLanguage(message.text)
    // Claim before touching any existing playback. Concurrent reads must issue only one billable request.
    if (message.breezeRequested) throw new Error('本次通话已经请求过这条回复的语音')
    message.breezeRequested = true
    call.playback?.abort.abort()
    const playback = { sequence: message.sequence, abort: new AbortController() }
    call.playback = playback
    const signal = AbortSignal.any([call.abort.signal, playback.abort.signal, caller])
    try {
      for (const text of breezeChunks(message.text)) {
        signal.throwIfAborted()
        this.requireActive()
        const stream = await call.providers.output.stream({ id: message.id, text, tone: message.tone }, signal, language)
        const reader = stream.getReader()
        try {
          for (;;) {
            const chunk = await reader.read()
            signal.throwIfAborted()
            if (chunk.done) break
            yield chunk.value
          }
        } finally { void reader.cancel().catch(() => {}) }
      }
    } finally {
      playback.abort.abort()
      if (call.playback === playback) call.playback = undefined
    }
  }

  playing(callId: string, messageId: string, playing: boolean): void {
    const call = this.requireCall(callId)
    if (!playing) {
      if (call.media?.id === messageId) this.finishMedia(call)
      const message = call.messages.get(messageId)
      if (message) this.retire(call, message)
      return
    }
    if (call.recent.has(messageId)) return
    const message = this.message(call, messageId)
    if (call.media?.id === messageId) return
    this.finishMedia(call)
    if (this.options.onPlaying) call.media = { id: messageId, finish: this.options.onPlaying(message) }
  }

  private retire(call: Call, message: CallDelivery): void {
    call.messages.delete(message.id)
    call.pendingBytes -= messageBytes(message)
    call.recent.set(message.id, { ...message, text: '' })
    const oldest = call.recent.keys().next()
    if (call.recent.size > MAX_MESSAGES && !oldest.done) call.recent.delete(oldest.value)
  }

  private finishMedia(call: Call): void {
    const media = call.media
    call.media = undefined
    media?.finish()
  }

  interrupt(id: string, through: number, lastInput?: string, reading?: string): void {
    const call = this.requireCall(id)
    call.discardedThrough = Math.max(call.discardedThrough, Math.min(through, call.sequence))
    if (call.playback && call.playback.sequence <= call.discardedThrough) call.playback.abort.abort()
    if (call.media && (call.messages.get(call.media.id)?.sequence ?? 0) <= call.discardedThrough) this.finishMedia(call)
    const ownerMessageId = lastInput === undefined ? undefined : call.inputs.get(lastInput)
    const spoken = reading === undefined ? undefined : call.messages.get(reading) ?? call.recent.get(reading)
    const source = spoken && spoken.sequence <= through ? spoken.source : undefined
    for (const message of call.messages.values()) {
      if (message.sequence > call.discardedThrough) break
      this.retire(call, message)
    }
    if (ownerMessageId || source) this.options.cutGeneration?.({ ownerMessageId, reading: source })
  }

  hangup(id: string, reason = '通话已结束'): void {
    const call = this.calls.get(id)
    if (!call) return
    this.calls.delete(id)
    clearTimeout(call.attachBy)
    call.abort.abort()
    try { this.finishMedia(call) } finally { call.receive?.({ type: 'closed', reason }) }
  }

  pause(reason = '精神已暂停，通话已挂断'): void {
    this.generation = randomUUID()
    for (const id of this.calls.keys()) this.hangup(id, reason)
  }

  close(): void {
    this.closed = true
    this.providers.close()
    this.pause('精神语音服务已关闭')
  }
}
