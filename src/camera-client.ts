export type Lens = 'user' | 'environment'

export function cameraLens(settings: MediaTrackSettings): Lens | undefined {
  const mode = settings.facingMode
  if (mode === 'user' || mode === 'environment') return mode
}

export function stopTracks(stream?: MediaStream) {
  for (const track of stream?.getTracks() ?? []) if (track.readyState !== 'ended') track.stop()
}

const resolution = { width: { ideal: 1280 }, height: { ideal: 720 } }

export function openCamera() {
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { ...resolution, facingMode: { ideal: 'user' } } })
}

/** Verify the device the browser actually returned. Some desktop cameras have no facingMode. */
export async function otherCamera(last: MediaTrackSettings, signal: AbortSignal): Promise<MediaStream> {
  const devices = navigator.mediaDevices
  const lens = cameraLens(last)
  const target = lens === 'environment' ? 'user' : 'environment'
  let nextId: string | undefined
  if (!lens && last.deviceId && devices.enumerateDevices) {
    const all = await devices.enumerateDevices().catch(() => [])
    const inputs = all.filter(item => item.kind === 'videoinput' && item.deviceId)
    const current = inputs.findIndex(item => item.deviceId === last.deviceId)
    if (inputs.length > 1 && current >= 0) nextId = inputs[(current + 1) % inputs.length]?.deviceId
  }
  signal.throwIfAborted()
  const exact = nextId ? { deviceId: { exact: nextId } } : { facingMode: { exact: target } }
  const stream = await devices.getUserMedia({ audio: false, video: { ...resolution, ...exact } })
  try {
    signal.throwIfAborted()
    const track = stream.getVideoTracks()[0]
    if (!track || track.readyState !== 'live') throw new Error('新镜头未能提供画面。')
    const current = track.getSettings()
    const sameDevice = !!last.deviceId && last.deviceId === current.deviceId
    const distinctDevice = !!last.deviceId && !!current.deviceId && !sameDevice
    const changedLens = !!lens && cameraLens(current) === target
    if (sameDevice || !(distinctDevice || changedLens) || (nextId ? current.deviceId !== nextId
      : current.facingMode && current.facingMode !== target)) {
      throw new Error('浏览器未能确认切换到另一镜头。')
    }
    return stream
  } catch (error) {
    stopTracks(stream)
    throw error
  }
}

export function captureError(error: unknown, screen: boolean) {
  const source = screen ? '屏幕共享' : '摄像头'
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError': case 'SecurityError':
        return screen ? '未获得屏幕共享权限，或已取消选择。' : '未获得摄像头权限，请检查浏览器和系统设置。'
      case 'NotSupportedError': return '此浏览器不支持' + source + '。'
      case 'InvalidStateError': return '请回到当前窗口，重新点按以授权。'
      case 'NotFoundError': case 'OverconstrainedError': return screen ? '没有可共享的画面。' : '没有找到可用的镜头。'
      case 'NotReadableError': case 'AbortError': return source + '暂时不可用，可能正被其他应用占用。'
      default: return source + '无法启动，请检查权限后重试。'
    }
  }
  return error instanceof Error ? error.message : source + '无法启动。'
}
