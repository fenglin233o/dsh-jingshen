import { spiritFetch, requestId } from './web-client.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { VisionObservation } from './vision.ts'
import type { VisionRoute } from './vision-model.ts'
import { MediaIcon } from './media-icons.tsx'
import { bindCapturedVideo, type CapturedVideoControls } from './vision-tab.ts'
import { permittedVideoUrl, videoHost } from './vision-url.ts'

const apiPath = '/personal-spirit/api/vision'
const cadence = 850
const maxVideoBytes = 25 * 1024 * 1024
type Source = 'camera' | 'screen' | 'video-tab' | 'tab-video' | 'video' | 'video-library'
type Capability = { route: VisionRoute; registration: string; canRemember: boolean }
type Poll = { command?: WatchCommand; watching: boolean; wantImage: boolean; reading?: VisionObservation; pending: boolean; archiveError?: boolean }
type WatchCommand = { id: string; action: 'play' | 'stop'; expires: number; url?: string }
type Capture = {
  token: string; source: Source; stream?: MediaStream; media?: string; objectUrl?: string
  tab?: CapturedVideoControls
  allowedHost?: string; download?: AbortController; downloadedUrl?: string
  timer?: number; deadlineTimer?: number; controller: AbortController; seq: number
  command?: WatchCommand; lastMediaTime?: number; lastCapturedAt?: number
  polling?: boolean
}
type Props = {
  paused?: boolean
  inPhone: boolean
  callInProgress: boolean
  open: boolean
  panelId: string
  onToggle: () => void
  onWatchingChange?: (watching: boolean) => void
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

function jpeg(element: HTMLVideoElement, maxEdge: number): string {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, maxEdge / Math.max(element.videoWidth, element.videoHeight))
  canvas.width = Math.max(1, Math.round(element.videoWidth * scale))
  canvas.height = Math.max(1, Math.round(element.videoHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('浏览器无法读取这帧画面。')
  context.drawImage(element, 0, 0, canvas.width, canvas.height)
  const encoded = canvas.toDataURL('image/jpeg', 0.77)
  const prefix = 'data:image/jpeg;base64,'
  if (!encoded.startsWith(prefix) || encoded.length === prefix.length) throw new Error('浏览器无法编码当前画面。')
  return encoded.slice(prefix.length)
}

export function VisionControls({ paused = false, inPhone, callInProgress, open, panelId, onToggle, onWatchingChange }: Props) {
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
  const pausedRef = useRef(paused)
  const inPhoneRef = useRef(inPhone)
  const wasCalling = useRef(callInProgress)
  pausedRef.current = paused
  inPhoneRef.current = inPhone

  const end = useCallback((keepalive = false) => {
    generation.current++
    startingCapture.current?.controller.abort()
    startingCapture.current = undefined
    const value = capture.current
    capture.current = undefined
    if (value) {
      window.clearInterval(value.timer)
      window.clearTimeout(value.deadlineTimer)
      if (value.command?.action === 'play') void value.tab?.control('stop').catch(() => {})
      value.download?.abort()
      if (value.downloadedUrl) URL.revokeObjectURL(value.downloadedUrl)
      value.controller.abort()
      for (const track of value.stream?.getTracks() ?? []) track.stop()
      if (value.objectUrl) URL.revokeObjectURL(value.objectUrl)
      void post('/stop', { token: value.token }, { keepalive }).catch(() => {})
    }
    const element = video.current
    if (value && element) {
      element.pause()
      element.srcObject = null
      element.removeAttribute('src')
      element.load()
    }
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

  useEffect(() => {
    const leave = () => end(true)
    window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('pagehide', leave); leave() }
  }, [end])
  useEffect(() => {
    if (paused) { end(); setStatus('') }
  }, [end, paused])
  useEffect(() => {
    const hungUp = wasCalling.current && !callInProgress
    wasCalling.current = callInProgress
    if (inPhone && !hungUp) return
    const source = capture.current?.source ?? startingCapture.current?.source
    if (source && !isAuthorizedVideo(source)) { end(); setStatus('视觉共享已结束。') }
  }, [end, inPhone, callInProgress])
  useEffect(() => { onWatchingChange?.(watching) }, [watching, onWatchingChange])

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
    if (capture.current !== value || element.paused || element.readyState < 2 || !element.videoWidth || !element.videoHeight) return
    const mediaTime = element.currentTime
    if (value.lastMediaTime === mediaTime) return
    value.lastMediaTime = mediaTime
    const capturedAt = Date.now()
    const observedTime = isAuthorizedVideo(value.source) ? mediaTime : playerTime
    // A small heartbeat proves real progress even when the model is still busy.
    const frame = { token: value.token, seq: ++value.seq, capturedAt, commandId: value.command?.id,
      mediaTime: observedTime, data: wantImage ? jpeg(element, 640) : undefined }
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
      if (value.lastCapturedAt && Date.now() - value.lastCapturedAt > 3900) {
        value.lastCapturedAt = undefined
        setCanSend(false)
        setReading(undefined)
      }
      const controlsPlayer = isAuthorizedVideo(value.source) || value.tab
      let playerTime: number | undefined
      const state = await post<Poll>('/poll', { token: value.token }, { signal: value.controller.signal })
      if (capture.current !== value) return
      setWatching(state.watching)
      setReading(state.reading)
      setPending(state.pending)
      setArchiveError(!!state.archiveError)
      if (controlsPlayer) {
        const next = state.command
        if (next?.id !== value.command?.id) {
          value.command = next
          value.lastMediaTime = undefined
          value.lastCapturedAt = undefined
          setCanSend(false)
          setReading(undefined)
          if (value.tab) {
            if (next) await value.tab.control(next.action)
          } else {
            clearPlayer(value, element)
            if (next?.action === 'play' && next.expires > Date.now()) void playLocalOrRemote(value, element, next)
          }
        }
        if (value.command?.action === 'play' && value.command.expires <= Date.now()) {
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
    let stream: MediaStream | undefined, value: Capture | undefined, token: string | undefined
    const canceled = () => generation.current !== epoch || pausedRef.current || (!inPhoneRef.current && !isAuthorizedVideo(requested))
    const stopPendingTracks = () => { for (const track of stream?.getTracks() ?? []) track.stop() }
    controller.signal.addEventListener('abort', stopPendingTracks, { once: true })
    try {
      let selected = requested
      let tab: CapturedVideoControls | undefined
      if (!isAuthorizedVideo(requested) && !navigator.mediaDevices) throw new Error('请使用 HTTPS 或本机回环地址，并允许浏览器访问画面。')
      if (!isAuthorizedVideo(requested)) {
        // A panel may have been left open on a device that has since signed out.
        const fresh = await post<Capability>('/capability', {}, { signal: controller.signal })
        if (canceled()) return
        if (fresh.registration !== capability.registration || fresh.route.provider !== capability.route.provider ||
          fresh.route.model !== capability.route.model) throw new Error('视觉服务已变更，请重新打开视觉选项。')
      }
      if (requested === 'camera') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 } } })
      } else if (!isAuthorizedVideo(requested)) {
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: false, video: requested === 'video-tab' ? { displaySurface: 'browser' } : true })
        const track = stream.getVideoTracks()[0]
        if (requested === 'video-tab') {
          if (track?.getSettings().displaySurface !== 'browser') selected = 'screen'
          else if (track) {
            tab = await bindCapturedVideo(track, controller.signal)
            if (tab) selected = 'tab-video'
          }
        }
      }
      if (canceled() || !video.current) return
      const element = video.current
      const grant = await post<{ token: string; deadline: number }>('/start', {
        source: selected, allowedHost: media?.allowedHost, route: capability.route, registration: capability.registration,
        shareWithModel: true, remember,
      })
      token = grant.token
      if (canceled()) return
      if (stream && !stream.getVideoTracks().some(track => track.readyState === 'live')) throw new Error('视觉共享已结束。')
      value = { token, source: selected, stream, media: media?.url, objectUrl: media?.objectUrl, allowedHost: media?.allowedHost,
        tab, controller, seq: 0 }
      capture.current = value
      const owned = value
      owned.deadlineTimer = window.setTimeout(() => {
        if (capture.current === owned) { end(); setStatus('本次视觉授权到期，已停止。') }
      }, Math.max(0, grant.deadline - Date.now()))
      setStatus(isAuthorizedVideo(selected) || selected === 'tab-video'
        ? '视频已授权，由精神选择何时播放。' : '已授权共享。')
      for (const track of stream?.getVideoTracks() ?? []) {
        track.addEventListener('ended', () => { if (capture.current === owned) { end(); setStatus('视觉共享已结束。') } }, { once: true })
      }
      if (stream) {
        element.srcObject = stream
        await element.play()
      }
      if (capture.current !== owned) return
      setSource(selected)
      owned.timer = window.setInterval(() => { void update(owned, element) }, cadence)
      void update(owned, element)
    } catch (error) {
      if (value) fail(value, error)
      else if (generation.current === epoch) setStatus(error instanceof Error ? error.message : String(error))
    } finally {
      controller.signal.removeEventListener('abort', stopPendingTracks)
      if (!value) {
        if (token) void post('/stop', { token }).catch(() => {})
        stopPendingTracks()
        if (media?.objectUrl) URL.revokeObjectURL(media.objectUrl)
      }
      if (startingCapture.current?.controller === controller) startingCapture.current = undefined
      if (generation.current === epoch) setStarting(false)
    }
  }

  const send = async () => {
    const value = capture.current, element = video.current
    if (!value || !element || !inPhoneRef.current || pausedRef.current || element.paused || !value.lastCapturedAt
      || Date.now() - value.lastCapturedAt > 3900 || element.readyState < 2) return setStatus('暂时没有新画面可发送。')
    const capturedAt = Date.now()
    try {
      await post('/image', { token: value.token, requestId: requestId(), commandId: value.command?.id,
        capturedAt, data: jpeg(element, 800) },
        { signal: value.controller.signal })
      if (capture.current === value) setStatus('当前画面已发送到精神主会话。')
    } catch (error) {
      if (capture.current === value) setStatus(error instanceof Error ? error.message : String(error))
    }
  }

  return <div className="spirit-vision" hidden={!inPhone}>
    {inPhone && <button type="button" className="jingshen-icon" data-capturing={!!source || undefined}
      title={source ? '视觉已开启' : '视觉'} aria-label={source ? '视觉已开启' : '视觉'}
      aria-controls={panelId} aria-expanded={open} onClick={onToggle}><MediaIcon name="camera" /></button>}
    <div id={panelId} hidden={!open} className="spirit-vision-controls">
      {inPhone && !source && <fieldset disabled={paused || starting}>
        <legend>主会话原生视觉</legend>
        {!capability && <p role="status">{unavailable || '正在核对当前模型的图像能力。'}</p>}
        {capability && <>
          <p>当前模型 {capability.route.provider} / {capability.route.model} 声明支持图像输入。是否能返回判断，以实际请求为准。</p>
          <p>最长 5 分钟，每 6 秒最多发起一次自动请求，每次最多 2 帧，可能计费。宿主附件库会保存采样图片，服务商也可能留存。主会话可读取判断并留在会话历史中。</p>
          <label style={{ display: 'flex' }}><input type="checkbox" checked={share} onChange={event => setShare(event.target.checked)} />允许将所选画面连续发送给上述模型</label>
          {capability.canRemember && <label style={{ display: 'flex' }}><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />允许将模型判断留作经验</label>}
        </>}
        <fieldset disabled={!share || !capability}>
          <button type="button" onClick={() => void start('camera')}>开启摄像头</button>
          <button type="button" onClick={() => void start('screen')}>共享屏幕</button>
          <button type="button" onClick={() => void start('video-tab')}>共享正在用的浏览器标签页</button>
          <label>授权精神观看本地视频 <input aria-label="授权精神观看本地视频" type="file" accept="video/*" onChange={event => {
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
        </fieldset>
        <p>缩小或离开通话时释放摄像头和屏幕共享。单独授权的本地视频、网络视频和选片域名仍可使用，点“停止视觉”可撤回。</p>
        <p>网页视频需允许跨域读取，网络短片上限 25 MiB。已登录的网页可共享画面。若要让精神控制网页播放器，先在 Harness 和该网页分别点击已安装的配套扩展图标，再共享该标签页。</p>
      </fieldset>}
      {inPhone && starting && <button type="button" onClick={() => { end(); setStatus('已取消视觉共享。') }}>取消开启</button>}
      {inPhone && source && <div>
        <button type="button" onClick={() => { end(); setStatus('视觉共享已结束。') }}>停止视觉</button>
        <p>共享给 {capability?.route.provider} / {capability?.route.model}。单独发送会把图片写入主会话，可能随历史交给后续模型。</p>
        <button type="button" disabled={!canSend || paused} onClick={() => void send()}>发送当前画面</button>
      </div>}
      <video ref={video} hidden={!source || isAuthorizedVideo(source) && !watching} muted playsInline aria-label="视觉预览"
        onEnded={() => { if (capture.current) void playbackEnded(capture.current) }}
        onError={() => {
          const value = capture.current
          if (value && isAuthorizedVideo(value.source) && value.command?.action === 'play') {
            if (video.current) clearPlayer(value, video.current)
            setStatus('浏览器无法播放此视频。可选择其他来源，或分享原浏览器标签页。')
            void playbackEnded(value, true)
          }
        }} />
      {inPhone && pending && <p>正在请求模型判断。</p>}
      {inPhone && reading && <p>模型判断（采样于 {new Date(reading.capturedAt).toLocaleTimeString()}） {reading.summary}</p>}
      {inPhone && archiveError && <p role="alert">有视觉判断未能留作经验。</p>}
      {inPhone && status && <p role="status">{status}</p>}
    </div>
  </div>
}
