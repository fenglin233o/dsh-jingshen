import { isClaude, modelNotice } from './model-policy.ts'
import { AudioUnavailable, changed } from './cloud-audio.ts'
import type { MediaRoute } from './media-route.ts'
import { createHash, randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import type { GenerateOptions, StreamChunk, UserMessage } from '@deepseek-ai/dsh-llm'
import { sameRoute } from './vision-model.ts'
import { callStream, holdImage, questionImage, SpeechFrames, type SpeechFrame, type SpokenQuestion } from './voice-vision.ts'
import { MAX_WAV_BYTES, RECORD_RATE, speechLanguage, type PictureReport, type PictureStage,
  type VoiceAvailability, type VoiceDelivery, type VoiceEvent, type VoiceMessage } from './voice-protocol.ts'
import { VoiceProviderDiscovery, type VoiceProviders } from './voice-providers.ts'
import type { VoiceCut, VoiceSource } from './voice-native.ts'

export interface VoiceOptions {
  ctx: Context
  mainId?: string
  checkActive(): void
  selected?(): MediaRoute | undefined
  submit(input: { requestId: string; text: string }, signal: AbortSignal, accepted: (id: string) => void): Promise<unknown>
  onPlaying?(message: VoiceMessage): () => void
  cutGeneration?(cut: VoiceCut): void
}
type PublishedMessage = VoiceMessage & { source?: VoiceSource }
type CallDelivery = VoiceDelivery & { source?: VoiceSource; breezeRequested?: boolean; detach?: () => void }
type Recipient = { call?: string; request?: string; scene?: AbortSignal }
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
  mic?: { id: string; stop: AbortController; signal: AbortSignal; frames: SpeechFrames }
  heard?: { source: string; sound: string; at: number; owner?: string }
  seen: Set<string>
  check(): void
}
type Question = SpokenQuestion & { heard?: Call['heard']; input: NonNullable<VoiceAvailability['input']>['kind']; request?: string }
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
  private readonly queued = new Map<string, Question>()
  private current?: { turn: number; questions: Question[]; target: Recipient; dispatched?: AbortSignal }
  // Chat synchronization can complete after turn/end or even after another window has connected.
  // Keep only delivery addresses here, never the pictures themselves.
  private readonly recipients = new Map<number, Recipient>()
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

  /** Called only for the main agent's admitted user messages, never from a transcript or summary. */
  admit(turn: number, messages: readonly UserMessage[]) {
    if (this.current && this.current.turn !== turn) this.finish(this.current.turn)
    if (this.current) this.current.dispatched = undefined
    const questions: Question[] = []
    for (const message of messages) {
      if (message.source.kind !== 'user' || Object.hasOwn(message.source, 'principal')) continue
      const question = this.queued.get(message.id)
      if (question) {
        questions.push(question)
        this.queued.delete(message.id)
      }
    }
    if (!questions.length) return
    // rc.1 normally claims one next-turn prompt. If steering or another extension batches prompts
    // across different calls/grants, the transcript stays in chat but no call inherits another's media.
    const first = questions[0]!
    const mixed = questions.some(q => q.signal !== first.signal)
      || this.current && this.current.questions[0]?.signal !== first.signal
    if (this.current) this.finish(turn)
    const target: Recipient = mixed ? {} : { call: first.call, request: questions.at(-1)?.request }
    if (mixed) for (const question of questions) question.release?.()
    this.current = { turn, questions: mixed ? [] : questions, target }
    this.recipients.set(turn, target)
    if (this.recipients.size > 256) this.recipients.delete(this.recipients.keys().next().value!)
  }

  finish(turn: number) {
    if (this.current?.turn !== turn) return
    for (const question of this.current.questions) question.release?.()
    this.current = undefined
  }

  assertDelivery(turn: number) {
    if (this.current?.turn === turn && this.current.dispatched?.aborted) throw new Error('本次回复所依据的通话画面已撤回。')
  }

  canObserve(scene: AbortSignal) {
    return !this.current || this.current.questions.some(q => questionImage(q)?.signal === scene)
  }

  /** Expose only the state belonging to this open turn. Later recordings may already be queued. */
  context() {
    return this.current?.questions.map(question => {
      const active = !question.signal.aborted, frame = questionImage(question)
      const heard = active && question.heard && Date.now() - question.heard.at < 60_000 ? question.heard : undefined
      return { input: question.input, active, ...(heard && { heard }),
        ...(question.pictureStage && { pictureStage: !frame && question.pictureStage === 'paired' ? 'unpaired' : question.pictureStage }),
        picture: frame ? { source: frame.source, seq: frame.time.seq, capturedAt: frame.time.capturedAt,
          ...(frame.spokenAt && { audioLagMs: frame.time.capturedAt - frame.spokenAt }) } : null }
    })
  }

  stream(options: GenerateOptions, next: () => AsyncIterable<StreamChunk>): AsyncIterable<StreamChunk> {
    const current = this.current
    if (!current || options.purpose || !this.options.mainId || options.sessionId !== this.options.mainId) return next()
    if (!current.questions.some(q => q.frame)) return next()
    return callStream(this.options.ctx, options, current.questions, next,
      ownerMessageId => this.options.cutGeneration?.({ ownerMessageId, revoked: true }),
      scene => { current.dispatched = current.target.scene = scene })
  }

  video(id: string, login: AbortSignal, speech?: { grant: string; request: string }) {
    const call = this.requireCall(id), mic = call.mic
    if (!this.owns(id, login) || !call.receive || speech && (!mic || mic.id !== speech.grant || call.seen.has(speech.request))) {
      throw new Error('此连接未获本次通话授权。')
    }
    return { id, signal: call.abort.signal,
      stage: (frame: SpeechFrame, data: string) => !!speech && !!mic && !call.seen.has(speech.request)
        && sameRoute(this.options.selected?.(), frame.route) && mic.frames.stage(speech.request, frame, data) }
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
    const target = message.source?.turn !== undefined && message.source.sessionId === this.options.mainId
      ? this.recipients.get(message.source.turn) : undefined
    if (target?.scene?.aborted) return
    for (const call of this.calls.values()) {
      if (target && target.call !== call.id) continue
      if (!call.receive || call.messages.has(message.id) || call.recent.has(message.id)) continue
      const delivery = { id: message.id, text: message.text, tone: message.tone, sequence: ++call.sequence }
      call.pendingBytes += messageBytes(delivery)
      if (call.pendingBytes > MAX_PENDING_BYTES) {
        this.hangup(call.id, '待朗读消息过多，通话已挂断')
        continue
      }
      const queued: CallDelivery = { ...delivery, source: message.source }
      call.messages.set(message.id, queued)
      if (target?.scene) {
        const scene = target.scene
        const withdraw = () => {
          if (call.messages.get(queued.id) !== queued || call.abort.signal.aborted) return
          if (call.playback?.sequence === queued.sequence) call.playback.abort.abort()
          if (call.media?.id === queued.id) this.finishMedia(call)
          this.retire(call, queued)
          try { call.receive?.({ type: 'withdrawn', id: queued.id }) }
          catch { this.hangup(call.id, '连接已断开') }
        }
        scene.addEventListener('abort', withdraw, { once: true, signal: call.abort.signal })
        queued.detach = () => scene.removeEventListener('abort', withdraw)
      }
      try { call.receive({ type: 'speech', message: delivery, ...(target?.request && { request: target.request }) }) }
      catch { this.hangup(call.id, '连接已断开') }
    }
  }

  unmute(id: string) {
    const call = this.requireCall(id)
    if (!call.receive || !call.providers.input) throw new Error('当前通话没有授权语音输入')
    call.mic?.stop.abort()
    const stop = new AbortController(), signal = AbortSignal.any([call.abort.signal, stop.signal])
    call.mic = { id: randomUUID(), stop, signal, frames: new SpeechFrames(signal) }
    return { grant: call.mic.id }
  }

  mute(id: string, grant: string) {
    const call = this.requireCall(id)
    if (!call.mic || grant !== call.mic.id) return
    call.mic.stop.abort()
    call.mic = undefined
    call.heard = undefined
  }

  // Build outside the input handler so queued receipts cannot retain the
  // upload, normalized pixels, microphone or recording after a frame expires.
  private pictureReporter(id: string, request: string, signal: AbortSignal, seq?: number) {
    return (stage: PictureStage) => {
      if (signal.aborted) return
      try { this.calls.get(id)?.receive?.({ type: 'picture', request, stage, seq }) }
      catch { this.hangup(id, '连接已断开') }
    }
  }

  async input(id: string, requestId: string, audio: Uint8Array<ArrayBuffer>, caller: AbortSignal, grant: string, report?: PictureReport) {
    const call = this.requireCall(id)
    if (!call.receive || !call.providers.input || !call.mic || call.mic.id !== grant) throw new Error('麦克风授权已结束')
    if (call.transcription) throw new Error('上一段语音仍在处理中')
    validateVoiceWav(audio)
    if (call.seen.has(requestId)) throw new Error('录音已提交，不重复发送')
    if (call.seen.size >= 4096) throw new Error('请重新接通后再发言')
    call.seen.add(requestId)
    const mic = call.mic
    const signal = AbortSignal.any([mic.signal, caller, AbortSignal.timeout(60_000)])
    call.transcription = signal
    const input = call.providers.input
    try {
      signal.throwIfAborted()
      let invalid = false
      // A timed-out upload may have crossed the wire before its acknowledgement
      // was lost. Do not use that photograph, even if the server staged it.
      if (report && report !== 'sent') mic.frames.discard(requestId)
      const photo = await mic.frames.take(requestId, this.options.ctx, signal, () => { invalid = true })
      signal.throwIfAborted()
      this.requireCall(id)
      const stage: PictureStage | undefined = photo ? 'paired' : invalid ? 'invalid' : report === 'sent' ? 'unpaired' : report
      // A receipt is scoped to the mic grant and carries no media or credentials.
      const notify = report && this.pictureReporter(id, requestId, mic.signal, photo?.frame.time.seq)
      if (stage) notify?.(stage)
      signal.throwIfAborted()
      const joint = input.info.kind === 'native-audio' && photo && photo.frame.current() ? photo : undefined
      const hearing = joint ? AbortSignal.any([signal, joint.frame.signal]) : signal
      // Revoking a camera cancels the joint request, not the independent microphone grant.
      let result
      try {
        result = await input.hear(audio, hearing, joint?.data)
        hearing.throwIfAborted()
      } catch (error) {
        if (joint?.frame.signal.aborted && !signal.aborted) return { text: '', sceneEnded: true }
        throw error
      }
      signal.throwIfAborted()
      this.requireCall(id)
      const text = result.text.trim()
      const sound = result.sound?.trim()
      call.heard = sound ? { source: input.info.model, sound, at: Date.now() } : undefined
      if (/<unk>/iu.test(text) || !/[\p{L}\p{N}]/u.test(text)) {
        if (photo) notify?.('skipped')
        return { text: '', sound }
      }
      // Identical browser request ids on a later connection must not claim an older chat receipt.
      const receipt = createHash('sha256').update(JSON.stringify([id, requestId])).digest('hex')
      await this.options.submit({ requestId: `voice:${receipt}`, text }, signal, messageId => {
        if (signal.aborted) return
        if (call.heard) call.heard.owner = messageId
        const question: Question = { owner: messageId, input: input.info.kind, call: id, signal: mic.signal, heard: call.heard,
          request: report && requestId, pictureStage: stage, notify }
        if (photo) {
          mic.frames.remember(photo.frame)
          holdImage(question, photo.frame)
        }
        this.queued.set(messageId, question)
        if (this.queued.size > 128) {
          const oldest = this.queued.values().next().value!
          oldest.release?.()
          this.queued.delete(oldest.owner)
        }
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
    message.detach?.()
    message.detach = undefined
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
