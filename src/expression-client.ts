import { spiritPath } from './web-client.ts'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { choreography, expressionLimit, type ExpressionEvent, type ExpressionFeed, type Playback } from './expression-protocol.ts'

type Request = <T>(path: string, payload?: unknown, signal?: AbortSignal) => Promise<T>
type Surface = Playback['surface']
const views: [Surface, string][] = [
  ['call', '.jingshen-call-orbit'], ['launcher', '.jingshen-launcher'], ['portrait', '.jingshen-header-avatar'],
]

function visibleSurface(root: HTMLElement): Surface | undefined {
  if (document.hidden) return
  for (const [name, selector] of views) {
    const view = root.querySelector<HTMLElement>(selector)
    const fish = view?.querySelector<HTMLElement>('.spirit-fish[data-social]')
    if (!view || !fish || fish.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) continue
    if (typeof fish.checkVisibility !== 'function') {
      const css = getComputedStyle(view)
      if (css.visibility !== 'visible' || css.opacity === '0') continue
    }
    const rect = fish.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    // The fish itself intentionally ignores pointer events. Hit-test its container, including covering panels.
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
    if (hit && view.contains(hit)) return name
  }
}

let decoded: Promise<void> | undefined
function loadArtwork() {
  return decoded ??= Promise.all(['social', 'social-rest'].map(sheet => {
    const image = new Image()
    image.src = spiritPath('/personal-spirit/assets/fish/' + sheet + '.png')
    return image.decode()
  })).then(() => {}).catch(error => { decoded = undefined; throw error })
}

/** Advance just the social animation tracks on one shared, visible-frame clock.
 * The call, launcher and portrait can mount or disappear mid-gesture. Idle and live work keep their own clocks. */
function animate(root: HTMLElement, event: ExpressionEvent, done: (playback: Playback) => void) {
  const duration = choreography[event.kind][1]
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0, elapsed = 0, previous = 0
  const step = (now: number) => {
    const surface = visibleSurface(root)
    if (surface) {
      const tracks = root.getAnimations({ subtree: true }).filter(animation =>
        animation instanceof CSSAnimation && animation.animationName.startsWith('spirit-social-'))
      if (still.matches || tracks.length) {
        if (previous) elapsed += Math.min(80, now - previous)
        previous = now
        for (const track of tracks) track.currentTime = Math.min(duration, elapsed)
        if (elapsed >= duration) {
          done({ surface, mode: still.matches ? 'still' : 'motion', visibleMs: Math.floor(elapsed) })
          return
        }
      }
    } else previous = 0
    frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
  return () => cancelAnimationFrame(frame)
}

function readPlayed(key: string): string[] {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    if (Array.isArray(value)) return value.filter(id => typeof id === 'string').slice(-expressionLimit)
  } catch { /* Private browsing may limit tab storage. */ }
  return []
}

/** A chat snapshot repairs a missed wake-up. Polling is only a transport, never the gesture clock.
 * Completing a gesture on one tab must not consume another tab's pending actions. */
export function useExpressions(root: RefObject<HTMLElement | null>, mainId: string | undefined, feed: ExpressionFeed | undefined,
  request: Request, refresh: () => void) {
  const revision = feed?.revision
  const scope = mainId && revision !== undefined ? JSON.stringify([mainId, revision]) : undefined
  const [active, setActive] = useState<{ scope: string; event: ExpressionEvent }>()
  const accept = useRef<(feed: ExpressionFeed) => void>(undefined)
  const finish = useRef<(event: ExpressionEvent, playback: Playback) => void>(undefined)

  useEffect(() => {
    if (!scope) return
    const key = 'dsh-jingshen-played:' + mainId
    const played = readPlayed(key)
    const lifetime = new AbortController()
    let reader: AbortController | undefined
    let timer = 0, retry = 0, cursor = -1, queue: ExpressionEvent[] = []
    let awaitingSnapshot = false
    const unsent = new Map<string, Playback>()
    const report = (id: string, playback: Playback) => {
      unsent.delete(id)
      void request('expressions', { revision, id, ...playback }, lifetime.signal).catch(() => {
        if (!lifetime.signal.aborted) unsent.set(id, playback)
      })
    }
    const next = () => {
      const event = queue[0]
      if (!event || document.hidden || awaitingSnapshot) { setActive(undefined); return }
      // Never count a blank CSS background as playback, even on a cold or interrupted asset fetch.
      void loadArtwork().then(() => {
        if (!lifetime.signal.aborted && event === queue[0] && !document.hidden && !awaitingSnapshot) {
          setActive(old => old?.event.id === event.id && old.scope === scope ? old : { scope, event })
        }
      }).catch(() => {
        if (!lifetime.signal.aborted && event === queue[0]) {
          window.clearTimeout(retry)
          retry = window.setTimeout(next, 1500)
        }
      })
    }
    const receive = (value: ExpressionFeed) => {
      if (value.mainId !== mainId || value.revision !== revision || value.cursor < cursor || awaitingSnapshot) return
      cursor = value.cursor
      const cancelled = value.events.findLastIndex(event => event.kind === 'neutral')
      queue = value.events.slice(cancelled + 1).filter(event => Object.hasOwn(choreography, event.kind) && !played.includes(event.id))
      for (const [id, playback] of unsent) {
        if (value.events.some(event => event.id === id && !event.playback)) report(id, playback)
        else unsent.delete(id)
      }
      next()
    }
    accept.current = receive
    finish.current = (event, playback) => {
      if (event.id !== queue[0]?.id) return
      played.push(event.id)
      if (played.length > expressionLimit) played.shift()
      try { sessionStorage.setItem(key, JSON.stringify(played)) } catch { /* In-memory deduplication still applies. */ }
      queue.shift()
      next()
      // The receipt is evidence, never permission to replay on a failed response.
      report(event.id, playback)
    }
    const pull = async (signal: AbortSignal) => {
      const after = cursor < 0 || awaitingSnapshot ? '' : '&after=' + cursor
      try {
        const value = await request<ExpressionFeed>(`expressions?revision=${revision}${after}`, undefined, signal)
        if (signal.aborted) return
        if (value.mainId !== mainId || value.revision !== revision) {
          throw Object.assign(new Error('主会话或控制状态已改变'), { status: 409 })
        }
        if (!Number.isSafeInteger(value.cursor) || !Array.isArray(value.events)) {
          throw new Error('表情事件格式无法读取')
        }
        awaitingSnapshot = false
        if (cursor >= 0 && value.cursor > cursor) refresh()
        receive(value)
        timer = window.setTimeout(() => void pull(signal), 0)
      } catch (error) {
        if (signal.aborted) return
        if ([401, 403, 409].includes((error as { status: number }).status)) {
          awaitingSnapshot = true
          setActive(undefined)
          refresh()
        }
        timer = window.setTimeout(() => void pull(signal), 1500)
      }
    }
    const reconnect = () => {
      reader?.abort()
      window.clearTimeout(timer)
      if (document.hidden) {
        awaitingSnapshot = true
        setActive(undefined)
      } else {
        reader = new AbortController()
        void pull(reader.signal)
      }
    }
    reconnect()
    document.addEventListener('visibilitychange', reconnect)
    window.addEventListener('online', reconnect)
    return () => {
      accept.current = finish.current = undefined
      reader?.abort()
      lifetime.abort()
      window.clearTimeout(timer)
      window.clearTimeout(retry)
      document.removeEventListener('visibilitychange', reconnect)
      window.removeEventListener('online', reconnect)
      setActive(undefined)
    }
  }, [mainId, scope, revision, request, refresh])

  useEffect(() => { if (feed) accept.current?.(feed) }, [feed])
  const event = scope && scope === active?.scope ? active.event : undefined
  useEffect(() => {
    if (event && root.current) return animate(root.current, event, result => finish.current?.(event, result))
  }, [root, event])
  return event
}
