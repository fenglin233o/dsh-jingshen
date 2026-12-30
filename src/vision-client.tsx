import { spiritFetch, requestId } from './web-client.ts'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { VisionObservation } from './vision.ts'
import type { VisionRoute } from './vision-model.ts'
import type { PictureReport } from './voice-protocol.ts'
import { cameraLens, captureError, openCamera, otherCamera, stopTracks, type Lens } from './camera-client.ts'
import { MediaIcon } from './media-icons.tsx'
import { bindCapturedVideo, type CapturedVideoControls } from './vision-tab.ts'
import { permittedVideoUrl, videoHost } from './vision-url.ts'

const apiPath = '/personal-spirit/api/vision'
const cadence = 850
const maxVideoBytes = 25 * 1024 * 1024
type Choice = 'camera' | 'screen' | 'media'
type Source = 'camera' | 'screen' | 'video-tab' | 'tab-video' | 'video' | 'video-library'
type Capability = { route: VisionRoute; registration: string; canRemember: boolean }
type Poll = { command?: WatchCommand; watching: boolean; wantImage: boolean; reading?: VisionObservation; pending: boolean; archiveError?: boolean }
type WatchCommand = { id: string; action: 'play' | 'stop'; expires: number; url?: string }
type Grant = { token: string; deadline: number; serverNow?: number }
type Speech = { call: string; request: string; grant: string }
export interface CallPictures {
  scene: number
  hear(lagMs?: number): void
  submit(speech: Speech, signal: AbortSignal): Promise<PictureReport>
  mute(): void
  hangup(): void
}
type Capture = {
  token: string; source: Source; stream?: MediaStream; media?: string; objectUrl?: string
  tab?: CapturedVideoControls
  allowedHost?: string; download?: AbortController; downloadedUrl?: string
  timer?: number; deadlineTimer?: number; controller: AbortController; seq: number
  command?: WatchCommand; lastMediaTime?: number; lastCapturedAt?: number
  polling?: boolean; switching?: boolean; deadline: number
  now(): number; serverNow?: number; lastPresented?: number; frameCallback?: number; lastDecoded?: number; lastSample?: number
  failure?: PictureReport
  picture?: { capturedAt: number; spokenAt?: number; canvas: HTMLCanvasElement; mediaTime?: number; commandId?: string }
}
type Props = {
  paused?: boolean
  inPhone: boolean
  callInProgress: boolean
  open: boolean
  panelId: string
  onToggle: () => void
  onClose: () => void
  callId?: string
  mainId?: string
}

const isAuthorizedVideo = (source: Source) => source === 'video' || source === 'video-library'

async function post<T>(route: string, data: unknown, options: { signal?: AbortSignal; keepalive?: boolean } = {}): Promise<T> {
  const response = await spiritFetch(apiPath + route, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data), keepalive: options.keepalive,
    signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(7000)]) : AbortSignal.timeout(7000),
  })
  const decoded = await response.json() as T & { error?: string }
  if (!response.ok) throw new Error(decoded.error ?? '视觉连接失败。')
  return decoded
}

function remoteVideo(value: string): string {
  const url = new URL(value.trim())
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname) {
    throw new Error('请输入不包含登录信息的 HTTPS 直链视频。')
  }
  return url.href
}

async function downloadVideo(url: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(url, { credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]) })
  const type = response.headers.get('content-type')?.split(';', 1)[0]
  if (!response.ok || !response.body || !type?.startsWith('video/')) {
    await response.body?.cancel()
    throw new Error('无法取得可直接播放的 HTTPS 视频。')
  }
  if (Number(response.headers.get('content-length')) > maxVideoBytes) {
    await response.body.cancel()
    throw new Error('所选视频超过 25 MiB。')
  }
  const reader = response.body.getReader(), chunks: BlobPart[] = []
  let bytes = 0
  try {
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      bytes += part.value.byteLength
      if (bytes > maxVideoBytes) throw new Error('所选视频超过 25 MiB。')
      chunks.push(part.value as Uint8Array<ArrayBuffer>)
    }
    return new Blob(chunks, { type })
  } catch (error) { await reader.cancel().catch(() => {}); throw error }
  finally { reader.releaseLock() }
}

function clearPlayer(value: Capture, element: HTMLVideoElement): void {
  value.download?.abort()
  value.download = undefined
  element.pause()
  element.removeAttribute('src')
  element.load()
  if (value.downloadedUrl) URL.revokeObjectURL(value.downloadedUrl)
  value.downloadedUrl = undefined
}

function snapshot(element: HTMLVideoElement, maxEdge: number, canvas = document.createElement('canvas')) {
  const scale = Math.min(1, maxEdge / Math.max(element.videoWidth, element.videoHeight))
  canvas.width = Math.max(1, Math.round(element.videoWidth * scale))
  canvas.height = Math.max(1, Math.round(element.videoHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('浏览器无法读取这帧画面。')
  context.drawImage(element, 0, 0, canvas.width, canvas.height)
  return canvas
}

function jpeg(canvas: HTMLCanvasElement): string {
  const encoded = canvas.toDataURL('image/jpeg', 0.77)
  const prefix = 'data:image/jpeg;base64,'
  if (!encoded.startsWith(prefix) || encoded.length === prefix.length) throw new Error('浏览器无法编码当前画面。')
  return encoded.slice(prefix.length)
}

function currentFrame(value: Capture, element: HTMLVideoElement, maxAge = 3000) {
  if (value.switching || value.controller.signal.aborted || element.paused || element.ended ||
    element.readyState < 2 || !element.videoWidth || !element.videoHeight || value.deadline <= value.now()) return false
  if (value.stream) {
    const track = value.stream.getVideoTracks()[0]
    if (element.srcObject !== value.stream || !track || track.readyState !== 'live' || track.muted || !track.enabled) return false
    // Some inline players expose requestVideoFrameCallback but stop invoking it.
    // A live decoder can still prove progress. Once a frame counter is available
    // a running playback clock alone must never prolong a frozen image.
    let frames = 0
    try {
      const quality = element.getVideoPlaybackQuality?.()
      if (quality) frames = Math.max(0, quality.totalVideoFrames - quality.droppedVideoFrames)
    } catch { /* A live track may lack video file statistics. */ }
    const progress = frames || (value.lastDecoded === undefined ? element.currentTime : undefined)
    if (frames) value.lastDecoded = frames
    if (progress !== undefined && progress !== value.lastSample) {
      value.lastSample = progress
      value.lastPresented = performance.now()
    }
    if (value.lastPresented === undefined || performance.now() - value.lastPresented > maxAge) return false
  }
  return !isAuthorizedVideo(value.source) || value.command?.action === 'play' && value.command.expires > value.now()
}

function stopCapture(value: Capture, element: HTMLVideoElement | null) {
  window.clearInterval(value.timer)
  window.clearTimeout(value.deadlineTimer)
  if (value.frameCallback !== undefined) element?.cancelVideoFrameCallback?.(value.frameCallback)
  value.picture = undefined
  value.controller.abort()
  stopTracks(value.stream)
  if (element) {
    element.pause()
    element.srcObject = null
    element.removeAttribute('src')
    element.load()
  }
}

export function useVisionControls({ paused = false, inPhone, callInProgress, open, panelId, onToggle, onClose, callId, mainId }: Props) {
  const [choice, setChoice] = useState<Choice>()
  const [lens, setLens] = useState<Lens>()
  const [switching, setSwitching] = useState(false)
  const [screenUnavailable, setScreenUnavailable] = useState(false)
  const [status, setStatus] = useState('')
  const [source, setSource] = useState<Source>()
  const [watching, setWatching] = useState(false)
  const [starting, setStarting] = useState(false)
  const [canSend, setCanSend] = useState(false)
  const [capability, setCapability] = useState<Capability>()
  const [unavailable, setUnavailable] = useState('')
  const [share, setShare] = useState(false)
  const [remember, setRemember] = useState(false)
  const [reading, setReading] = useState<VisionObservation>()
  const [pending, setPending] = useState(false)
  const [archiveError, setArchiveError] = useState(false)
  const [remote, setRemote] = useState('')
  const [libraryHost, setLibraryHost] = useState('upload.wikimedia.org')
  const video = useRef<HTMLVideoElement>(null)
  const capture = useRef<Capture>(undefined)
  const generation = useRef(0)
  const startingCapture = useRef<{ source: Source; controller: AbortController }>(undefined)
  const stopping = useRef<Promise<unknown>>(undefined)
  const call = useRef(callId)
  const pausedRef = useRef(paused)
  const inPhoneRef = useRef(inPhone)
  const wasCalling = useRef(callInProgress)
  call.current = callId
  pausedRef.current = paused
  inPhoneRef.current = inPhone

  const end = useCallback((keepalive = false) => {
    generation.current++
    startingCapture.current?.controller.abort()
    startingCapture.current = undefined
    const value = capture.current
    capture.current = undefined
    if (value) {
      if (value.command?.action === 'play') void value.tab?.control('stop').catch(() => {})
      value.download?.abort()
      if (value.downloadedUrl) URL.revokeObjectURL(value.downloadedUrl)
      stopCapture(value, video.current)
      if (value.objectUrl) URL.revokeObjectURL(value.objectUrl)
      stopping.current = post('/stop', { token: value.token }, { keepalive }).catch(() => {})
    }
    setLens(undefined)
    setChoice(undefined)
    setSwitching(false)
    setSource(undefined)
    setCanSend(false)
    setReading(undefined)
    setPending(false)
    setArchiveError(false)
    setShare(false)
    setRemember(false)
    setStarting(false)
    setWatching(false)
  }, [])

  useLayoutEffect(() => {
    const leave = () => end(true)
    window.addEventListener('pagehide', leave)
    window.addEventListener('offline', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('offline', leave)
      leave()
    }
  }, [end, mainId])
  useLayoutEffect(() => {
    if (paused) { end(); setStatus('') }
  }, [end, paused])
  const hangup = useCallback(() => {
    const selected = capture.current?.source ?? startingCapture.current?.source
    if (selected && !isAuthorizedVideo(selected)) { end(); setStatus('画面共享已结束。') }
  }, [end])
  useLayoutEffect(() => {
    const hungUp = wasCalling.current && !callInProgress
    wasCalling.current = callInProgress
    if (inPhone && !hungUp) return
    hangup()
  }, [hangup, inPhone, callInProgress])
  useEffect(() => {
    if (!open && !capture.current) {
      if (startingCapture.current) end()
      setChoice(undefined)
      setShare(false)
      setRemember(false)
    }
  }, [open, end])
  useEffect(() => {
    if (!status || open) return
    const timer = window.setTimeout(() => setStatus(''), 5200)
    return () => window.clearTimeout(timer)
  }, [status, open])

  useEffect(() => {
    if (source || starting || !open || !inPhone || paused) return
    const controller = new AbortController()
    setCapability(undefined)
    setUnavailable('')
    setShare(false)
    setRemember(false)
    void post<Capability>('/capability', {}, { signal: controller.signal }).then(value => {
      if (!value?.route?.provider || !value.route.model || !value.registration) throw new Error('无法确认模型图像能力。')
      if (!controller.signal.aborted) setCapability(value)
    }).catch(error => {
      if (!controller.signal.aborted) setUnavailable(error instanceof Error ? error.message : '无法确认模型能力。')
    })
    return () => controller.abort()
  }, [source, starting, paused, open, inPhone])

  const fail = (value: Capture, error: unknown) => {
    if (capture.current !== value || value.controller.signal.aborted) return
    end()
    setStatus(error instanceof Error ? error.message : String(error))
  }

  const playbackEnded = async (value: Capture, failed = false) => {
    const command = value.command
    if (!command || command.action !== 'play' || capture.current !== value) return
    value.command = undefined
    value.picture = undefined
    value.lastCapturedAt = undefined
    value.lastMediaTime = undefined
    setWatching(false)
    setCanSend(false)
    setReading(undefined)
    try {
      await post('/ended', { token: value.token, commandId: command.id, ...(failed ? { failed: true } : {}) },
        { signal: value.controller.signal })
    } catch (error) { fail(value, error) }
  }

  const playLocalOrRemote = async (value: Capture, element: HTMLVideoElement, command: WatchCommand) => {
    const download = new AbortController()
    value.download = download
    try {
      let url = value.objectUrl
      if (!url) {
        const source = value.allowedHost && command.url ? permittedVideoUrl(command.url, value.allowedHost) : value.media
        if (!source) throw new Error('没有已选择的视频。')
        const blob = await downloadVideo(source, AbortSignal.any([download.signal, value.controller.signal]))
        if (download.signal.aborted || value.command?.id !== command.id) return
        url = URL.createObjectURL(blob)
        value.downloadedUrl = url
      }
      element.removeAttribute('crossorigin')
      element.src = url
      await element.play()
    } catch (error) {
      if (download.signal.aborted || capture.current !== value) return
      clearPlayer(value, element)
      setStatus(error instanceof Error ? error.message : String(error))
      await playbackEnded(value, true)
    }
  }

  const sample = async (value: Capture, element: HTMLVideoElement, wantImage: boolean, playerTime?: number) => {
    if (capture.current !== value || !currentFrame(value, element)) return
    const mediaTime = element.currentTime
    const progress = value.stream ? value.lastPresented : mediaTime
    if (value.lastMediaTime === progress) return
    value.lastMediaTime = progress
    const capturedAt = value.now()
    const observedTime = isAuthorizedVideo(value.source) ? mediaTime : playerTime
    // A small heartbeat proves real progress even when the model is still busy.
    const frame = { token: value.token, seq: ++value.seq, capturedAt, commandId: value.command?.id,
      mediaTime: observedTime, data: wantImage ? jpeg(snapshot(element, 640)) : undefined }
    const { accepted } = await post<{ accepted: boolean }>('/frame', frame, { signal: value.controller.signal })
    if (capture.current === value && accepted && frame.commandId === value.command?.id) {
      value.lastCapturedAt = capturedAt
      setCanSend(true)
    }
  }

  const update = async (value: Capture, element: HTMLVideoElement) => {
    if (capture.current !== value || value.polling) return
    value.polling = true
    try {
      if (value.lastCapturedAt && value.now() - value.lastCapturedAt > 3900) {
        value.lastCapturedAt = undefined
        setCanSend(false)
        setReading(undefined)
      }
      const controlsPlayer = isAuthorizedVideo(value.source) || value.tab
      let playerTime: number | undefined
      const state = await post<Poll>('/poll', { token: value.token,
        call: isAuthorizedVideo(value.source) ? undefined : call.current }, { signal: value.controller.signal })
      if (capture.current !== value) return
      setWatching(state.watching)
      setReading(state.reading)
      setPending(state.pending)
      setArchiveError(!!state.archiveError)
      if (controlsPlayer) {
        const next = state.command
        if (next?.id !== value.command?.id) {
          value.command = next
          value.picture = undefined
          value.lastMediaTime = undefined
          value.lastCapturedAt = undefined
          setCanSend(false)
          setReading(undefined)
          if (value.tab) {
            if (next) await value.tab.control(next.action)
          } else {
            clearPlayer(value, element)
            if (next?.action === 'play' && next.expires > value.now()) void playLocalOrRemote(value, element, next)
          }
        }
        if (value.command?.action === 'play' && value.command.expires <= value.now()) {
          if (value.tab) await value.tab.control('stop')
          else clearPlayer(value, element)
          await playbackEnded(value)
        }
        if (value.tab) {
          const target = await value.tab.control('status')
          if (target.playing && value.command?.action === 'play') playerTime = target.time
        } else if (value.command?.action !== 'play') return
      }
      await sample(value, element, state.wantImage, playerTime)
    } catch (error) { fail(value, error) }
    finally { value.polling = false }
  }

  const pictures: CallPictures = {
    scene: source ? generation.current : 0,
    hangup,
    mute() {
      if (capture.current) capture.current.picture = undefined
    },
    hear(lagMs) {
      const value = capture.current, element = video.current
      if (!value || !element || !inPhoneRef.current || pausedRef.current || !call.current) return
      const capturedAt = value.now()
      if (lagMs !== undefined && lagMs > 250) { value.failure = 'stale'; value.picture = undefined; return }
      if (value.picture && capturedAt - value.picture.capturedAt < 250) return
      if (!currentFrame(value, element, 450)) { value.failure = 'stalled'; value.picture = undefined; return }
      try {
        // Retain just one canvas, never an encoded queue of microphone-time frames.
        const canvas = snapshot(element, 640, value.picture?.canvas)
        value.failure = undefined
        value.picture = { canvas, capturedAt, spokenAt: lagMs === undefined ? undefined : capturedAt - lagMs, commandId: value.command?.id,
          mediaTime: isAuthorizedVideo(value.source) ? element.currentTime : undefined }
      } catch { value.failure = 'encode'; value.picture = undefined }
    },
    async submit(speech, signal) {
      const value = capture.current, element = video.current
      if (!value) return startingCapture.current ? 'starting' : 'off'
      if (!value.picture) return value.failure ?? (value.switching ? 'changed' : 'stalled')
      const { canvas, spokenAt, ...time } = value.picture
      value.picture = undefined
      if (signal.aborted || !inPhoneRef.current || pausedRef.current || speech.call !== call.current ||
        !element || time.commandId !== value.command?.id) return 'changed'
      if (!currentFrame(value, element)) return 'stalled'
      if (value.now() - time.capturedAt > 1800) return 'stale'
      let data: string
      try { data = jpeg(canvas) } catch { return 'encode' }
      const timeout = AbortSignal.timeout(2800)
      try {
        const response = await post<{ accepted: boolean }>('/frame', {
          ...time, token: value.token, seq: ++value.seq, data, speech: value.serverNow === undefined ? speech : { ...speech, spokenAt },
        }, { signal: AbortSignal.any([signal, value.controller.signal, timeout]) })
        return response.accepted ? 'sent' : 'rejected'
      } catch {
        // A camera fault must not drop the spoken question or close the mic.
        return capture.current !== value ? 'changed' : timeout.aborted ? 'timeout' : 'upload'
      }
    },
  }

  const deadline = (value: Capture) => {
    value.deadlineTimer = window.setTimeout(() => {
      if (capture.current === value) { end(); setStatus('本次画面授权到期，已停止共享。') }
    }, Math.max(0, value.deadline - value.now()))
  }

  const attach = async (value: Capture, element: HTMLVideoElement) => {
    const stream = value.stream
    const fit = () => {
      if (!element.videoHeight) return
      element.style.setProperty('--frame-ratio', String(element.videoWidth / element.videoHeight))
      element.toggleAttribute('data-portrait', element.videoWidth < element.videoHeight)
    }
    element.addEventListener('resize', fit, { signal: value.controller.signal })
    if (stream) {
      const track = stream.getVideoTracks()[0]
      if (!track || track.readyState !== 'live') throw new Error('画面共享已结束。')
      const lost = () => { if (capture.current === value) { end(); setStatus('画面已中断，共享已停止。') } }
      track.addEventListener('ended', lost, { once: true, signal: value.controller.signal })
      track.addEventListener('mute', lost, { once: true, signal: value.controller.signal })
      element.muted = true
      element.playsInline = true
      element.srcObject = stream
      if (typeof element.requestVideoFrameCallback === 'function') {
        const presented: VideoFrameRequestCallback = () => {
          if (capture.current !== value) return
          value.lastPresented = performance.now()
          try { value.frameCallback = element.requestVideoFrameCallback(presented) }
          catch { value.frameCallback = undefined }
        }
        try { value.frameCallback = element.requestVideoFrameCallback(presented) }
        catch { value.frameCallback = undefined }
      }
      await element.play()
      if (capture.current !== value) return
      fit()
      setLens(value.source === 'camera' ? cameraLens(track.getSettings()) : undefined)
    }
    value.switching = false
    setSwitching(false)
    value.timer = window.setInterval(() => { void update(value, element) }, cadence)
    void update(value, element)
  }

  const start = async (requested: Source, media?: { url?: string; objectUrl?: string; allowedHost?: string }) => {
    if (!capability || !share || pausedRef.current || !inPhoneRef.current || capture.current || startingCapture.current) {
      if (media?.objectUrl) URL.revokeObjectURL(media.objectUrl)
      return
    }
    const epoch = ++generation.current
    const controller = new AbortController()
    startingCapture.current = { source: requested, controller }
    setStarting(true)
    setStatus('')
    let stream: MediaStream | undefined, value: Capture | undefined, grant: Grant | undefined
    const canceled = () => generation.current !== epoch || pausedRef.current || !inPhoneRef.current
    const stopPendingTracks = () => stopTracks(stream)
    controller.signal.addEventListener('abort', stopPendingTracks, { once: true })
    try {
      let selected = requested
      let tab: CapturedVideoControls | undefined
      if (requested === 'camera') {
        // Recheck a possibly stale panel before opening a device.
        const fresh = await post<Capability>('/capability', {}, { signal: controller.signal })
        if (canceled()) return
        if (fresh.registration !== capability.registration || fresh.route.provider !== capability.route.provider ||
            fresh.route.model !== capability.route.model) throw new Error('视觉服务已变更，请重新打开视觉选项。')
        stream = await openCamera()
        if (canceled()) return
      } else if (!isAuthorizedVideo(requested)) {
        // Screen selection needs the original click's transient user activation.
        // /start revalidates the connection and model *before* any preview or sample.
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: false,
          video: requested === 'video-tab' ? { displaySurface: 'browser' } : true })
        if (canceled()) return
        const track = stream.getVideoTracks()[0]
        if (requested === 'video-tab') {
          if (track?.getSettings().displaySurface !== 'browser') selected = 'screen'
          else if (track) {
            tab = await bindCapturedVideo(track, controller.signal)
            if (tab) selected = 'tab-video'
          }
        }
      }
      await stopping.current
      if (canceled() || !video.current) return
      const element = video.current
      grant = await post<Grant>('/start', { source: selected, allowedHost: media?.allowedHost,
        route: capability.route, registration: capability.registration, shareWithModel: true, remember,
        call: isAuthorizedVideo(selected) ? undefined : call.current })
      if (canceled()) return
      // Anchor the entire grant to host time. Do not stamp a queued picture
      // with its arrival time, even if the phone clock jumps mid-call.
      const origin = (grant.serverNow ?? Date.now()) - performance.now()
      value = { ...grant, now: () => Math.round(origin + performance.now()), source: selected, stream, media: media?.url, objectUrl: media?.objectUrl,
        allowedHost: media?.allowedHost, tab, controller, seq: 0 }
      controller.signal.removeEventListener('abort', stopPendingTracks)
      capture.current = value
      deadline(value)
      setSource(selected)
      if (isAuthorizedVideo(selected)) setStatus('视频已授权，由精神选择何时播放。')
      else onClose()
      await attach(value, element)
    } catch (error) {
      if (value) fail(value, error)
      else if (generation.current === epoch) {
        setShare(false)
        setRemember(false)
        const screen = requested === 'screen' || requested === 'video-tab'
        if (screen && error instanceof DOMException && error.name === 'NotSupportedError') setScreenUnavailable(true)
        setStatus(captureError(error, screen))
      }
    } finally {
      controller.signal.removeEventListener('abort', stopPendingTracks)
      if (!value) {
        if (grant) void post('/stop', { token: grant.token }, { keepalive: true }).catch(() => {})
        stopPendingTracks()
        if (media?.objectUrl) URL.revokeObjectURL(media.objectUrl)
      }
      if (startingCapture.current?.controller === controller) startingCapture.current = undefined
      if (generation.current === epoch) setStarting(false)
    }
  }

  const flip = async () => {
    const previous = capture.current, element = video.current
    const track = previous?.stream?.getVideoTracks()[0]
    if (!previous || !element || !track || previous.source !== 'camera' || previous.switching || starting ||
      !inPhoneRef.current || pausedRef.current) return
    const settings = track.getSettings()
    generation.current++
    const next: Capture = { token: previous.token, source: 'camera', controller: new AbortController(),
      seq: previous.seq, now: previous.now, serverNow: previous.serverNow, deadline: previous.deadline, switching: true }
    capture.current = next
    setSwitching(true)
    setLens(undefined)
    setCanSend(false)
    setReading(undefined)
    setPending(false)
    setStatus('')
    // Release before opening on platforms that only permit one camera. Neither
    // this abort controller nor the outgoing stream owns the microphone.
    stopCapture(previous, element)
    deadline(next)
    const timer = window.setTimeout(() => {
      if (capture.current === next) { end(); setStatus('切换超时，摄像头已关闭。') }
    }, 8400)
    try {
      const grant = await post<Grant>('/switch', { token: previous.token })
      if (capture.current !== next) {
        void post('/stop', { token: grant.token }, { keepalive: true }).catch(() => {})
        return
      }
      next.token = grant.token
      const stream = await otherCamera(settings, next.controller.signal)
      if (capture.current !== next) { stopTracks(stream); return }
      next.stream = stream
      await attach(next, element)
    } catch (error) {
      if (capture.current === next) {
        end()
        setStatus('切换失败，摄像头已关闭。' + captureError(error, false))
      }
    } finally { window.clearTimeout(timer) }
  }

  const send = async () => {
    const value = capture.current, element = video.current
    if (!value || !element || !inPhoneRef.current || pausedRef.current || !value.lastCapturedAt
      || value.now() - value.lastCapturedAt > 3900 || !currentFrame(value, element)) return setStatus('暂时没有新画面可发送。')
    const capturedAt = value.now()
    try {
      await post('/image', { token: value.token, requestId: requestId(), commandId: value.command?.id,
        capturedAt, data: jpeg(snapshot(element, 800)) }, { signal: value.controller.signal })
      if (capture.current === value) setStatus('当前画面已发送到精神主会话。')
    } catch (error) {
      if (capture.current === value) setStatus(error instanceof Error ? error.message : String(error))
    }
  }

  const cameraSupported = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
  const screenSupported = !screenUnavailable && typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
  const camera = source === 'camera'
  const player = source && isAuthorizedVideo(source)
  const visible = inPhone && source && (!player || watching) ? camera ? 'camera' : player ? 'video' : 'screen' : undefined
  const label = switching ? '正在切换镜头' : camera ? lens === 'user' ? '前置镜头' : lens === 'environment' ? '后置镜头' : '摄像头'
    : player ? '授权视频' : '屏幕共享'
  const choose = (next?: Choice) => {
    if (source) end()
    setStatus('')
    setShare(false)
    setRemember(false)
    setChoice(next)
  }
  const close = () => { end(); setStatus(camera ? '摄像头已关闭。' : '画面共享已结束。'); onClose() }

  const entry = <div className="spirit-vision" hidden={!inPhone}>
    {inPhone && <button type="button" className="jingshen-icon" data-capturing={!!source || undefined}
      title={source ? '管理画面共享' : '视频通话与屏幕共享'} aria-label={source ? '视觉已开启' : '视觉'}
      aria-controls={panelId} aria-expanded={open} onClick={onToggle}><MediaIcon name={source && !camera && !player ? 'screen' : 'camera'} /></button>}
    <div id={panelId} hidden={!open} className="spirit-vision-controls" role="region" aria-label="画面共享">
      {inPhone && open && <>
        <div className="spirit-vision-heading">
          {choice && !source && !starting && <button type="button" className="spirit-panel-icon" aria-label="重新选择画面"
            onClick={() => choose()}><MediaIcon name="back" /></button>}
          <h2>{source ? label : choice === 'camera' ? '摄像头' : choice === 'screen' ? '共享屏幕' : choice ? '授权观看视频' : '分享画面'}</h2>
          <button type="button" className="spirit-panel-icon" aria-label="关闭画面选项" onClick={onClose}><MediaIcon name="close" /></button>
        </div>
        {!source && !starting && <>
          {!choice && <div className="spirit-source-list">
            <button type="button" aria-label="共享屏幕" disabled={!screenSupported || paused} onClick={() => choose('screen')}>
              <span><MediaIcon name="screen" /></span>
              <strong>共享屏幕</strong><small>{screenSupported ? '在浏览器中选择要分享的画面' : '此浏览器或连接不支持屏幕共享'}</small>
              <MediaIcon name="next" />
            </button>
            <button type="button" aria-label="摄像头" disabled={!cameraSupported || paused} onClick={() => choose('camera')}>
              <span><MediaIcon name="camera" /></span>
              <strong>摄像头</strong><small>{cameraSupported ? '让精神看到你面前的事物' : '此浏览器或连接不支持摄像头'}</small>
              <MediaIcon name="next" />
            </button>
            <button type="button" className="spirit-video-files" disabled={paused} onClick={() => choose('media')}>
              <MediaIcon name="film" />授权精神观看视频<MediaIcon name="next" />
            </button>
          </div>}
          {paused ? <p role="status">当前连接不可用，暂时不能共享画面。</p>
            : !capability && <p role="status">{unavailable || '正在核对当前模型的图像能力。'}</p>}
          {choice && <fieldset disabled={paused || !capability}>
            {capability && <>
              <p className="spirit-vision-model">主会话模型 · {capability.route.provider} / {capability.route.model}</p>
              <p>最长 5 分钟。每 6 秒最多自动请求一次，每次最多 2 帧。通话时每句话可另附 1 帧。模型处理可能计费，图片会保存在宿主附件库，服务商也可能留存。判断和对话可进入主会话历史。</p>
              <label className="spirit-vision-check"><input type="checkbox" checked={share} onChange={event => setShare(event.target.checked)} />允许将所选画面连续发送给上述模型</label>
              {capability.canRemember && <label className="spirit-vision-check"><input type="checkbox" checked={remember}
                onChange={event => setRemember(event.target.checked)} />允许将模型判断留作经验</label>}
            </>}
            {choice !== 'media' && <p>关闭画面、挂断或离开通话窗口都会结束共享。</p>}
            <fieldset disabled={!share || !capability}>
              {choice === 'camera' && <button type="button" className="spirit-vision-primary" disabled={!cameraSupported}
                onClick={() => void start('camera')}><MediaIcon name="camera" />开启摄像头</button>}
              {choice === 'screen' && <>
                <button type="button" className="spirit-vision-primary" disabled={!screenSupported}
                  onClick={() => void start('screen')}><MediaIcon name="screen" />开始共享屏幕</button>
                <details><summary>共享浏览器标签页</summary>
                  <p>若要让精神控制网页播放器，先在 Harness 和该网页分别点击已安装的配套扩展图标，再共享该标签页。</p>
                  <button type="button" disabled={!screenSupported} onClick={() => void start('video-tab')}>共享正在用的浏览器标签页</button>
                </details>
              </>}
              {choice === 'media' && <>
                <p>缩小或离开通话时仍可观看已授权的视频。选择“停止视觉”可撤回。网络短片须允许跨域读取，大小上限 25 MiB。</p>
                <label>授权精神观看本地视频<input aria-label="授权精神观看本地视频" type="file" accept="video/*" onChange={event => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (file) { const url = URL.createObjectURL(file); void start('video', { url, objectUrl: url }) }
                }} /></label>
                <label>HTTPS 视频直链<input type="url" value={remote} onChange={event => setRemote(event.target.value)} /></label>
                <button type="button" disabled={!remote.trim()} onClick={() => {
                  try { void start('video', { url: remoteVideo(remote) }) }
                  catch (error) { setStatus(error instanceof Error ? error.message : String(error)) }
                }}>授权精神观看网络视频</button>
                <label>允许自行选片的 HTTPS 域名<input value={libraryHost} onChange={event => setLibraryHost(event.target.value)} /></label>
                <button type="button" onClick={() => {
                  try { void start('video-library', { allowedHost: videoHost(libraryHost) }) }
                  catch (error) { setStatus(error instanceof Error ? error.message : String(error)) }
                }}>授权精神从此域名选片</button>
              </>}
            </fieldset>
          </fieldset>}
        </>}
        {starting && !source && <>
          <p role="status">正在等待浏览器授权和连接确认…</p>
          <button type="button" onClick={() => { end(); setStatus('已取消开启。') }}>取消开启</button>
        </>}
        {source && <div>
          <p>共享给 {capability?.route.provider} / {capability?.route.model}。单独发送会把图片写入主会话，可能随历史交给后续模型。</p>
          <button type="button" disabled={!canSend || paused} onClick={() => void send()}>发送当前画面</button>
          {!player && <button type="button" disabled={switching || (camera ? !screenSupported : !cameraSupported)}
            onClick={() => choose(camera ? 'screen' : 'camera')}>{camera ? screenSupported ? '切换到屏幕共享' : '此浏览器不支持屏幕共享' : '切换到摄像头'}</button>}
          <button type="button" className="spirit-vision-stop" onClick={() => { end(); setStatus('画面共享已结束。') }}>停止视觉</button>
          {pending && <p>正在请求模型判断。</p>}
          {reading && <p>模型判断（采样于 {new Date(reading.capturedAt).toLocaleTimeString()}） {reading.summary}</p>}
          {archiveError && <p role="alert">有视觉判断未能留作经验。</p>}
        </div>}
        {status && <p role="status" className="spirit-vision-message">{status}</p>}
      </>}
    </div>
    {inPhone && !open && status && <p role="status" className="spirit-vision-toast">{status}</p>}
  </div>

  // Keep the player mounted for an explicitly granted clip while its window is minimized.
  const stage = <div className="spirit-video-stage" hidden={!visible} data-lens={lens}>
    <video ref={video} muted playsInline disablePictureInPicture aria-label="视觉预览"
      onEnded={() => { if (capture.current) void playbackEnded(capture.current) }}
      onError={() => {
        const value = capture.current
        if (value && isAuthorizedVideo(value.source) && value.command?.action === 'play') {
          if (video.current) clearPlayer(value, video.current)
          setStatus('浏览器无法播放此视频。可选择其他来源，或分享原浏览器标签页。')
          void playbackEnded(value, true)
        }
      }} />
    {switching && <span role="status">正在切换镜头…</span>}
  </div>
  const buttons = visible && <>
    {camera && <button type="button" data-action="flip" aria-label="翻转镜头" disabled={switching || starting}
      onClick={() => void flip()}><MediaIcon name="flip" />翻转</button>}
    <button type="button" data-action="video-off" aria-label={camera ? '关闭摄像头' : '停止共享'} onClick={close}>
      <MediaIcon name={camera ? 'cameraOff' : 'screenOff'} />{camera ? '关镜头' : '停止共享'}</button>
  </>
  return { entry, stage, visible, label, pictures, buttons, watching }
}
