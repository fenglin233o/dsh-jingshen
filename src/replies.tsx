import type { MessageFiles } from './delivery-protocol.ts'
import {
  useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type MouseEvent, type PointerEvent,
} from 'react'

type Author = 'owner' | 'spirit'
export type MessageRef = {
  id: string
  cursor: number
  author: Author
  text: string
  source: { kind: 'native' | 'say'; sessionId: string; title?: string; messageId?: string }
}
export type Reaction = { author: Author; emoji: string }
export type SpiritMessage = MessageRef & {
  at: string
  files?: MessageFiles
  replyTo?: MessageRef | { id: string; unavailable: true }
  reactions?: Reaction[]
}
const names = { owner: '我', spirit: '精神' }
const choices = ['👍', '❤️', '😄', '😮', '😢', '🙏']
export const validReactions = (value: Reaction[]) => Array.isArray(value)
  && value.every(item => item && Object.hasOwn(names, item.author) && choices.includes(item.emoji))
  && new Set(value.map(item => item.author)).size === value.length
export const validReference = (row: MessageRef) => row && typeof row.id === 'string' && row.id.length > 0
  && Number.isSafeInteger(row.cursor) && row.cursor > 0 && Object.hasOwn(names, row.author) && typeof row.text === 'string'
  && row.source && ['native', 'say'].includes(row.source.kind) && typeof row.source.sessionId === 'string'
  && (row.source.title === undefined || typeof row.source.title === 'string')

export function Quote({ target, mainId, locate, composing }: {
  target: NonNullable<SpiritMessage['replyTo']>
  mainId: string
  locate(target: MessageRef): void
  composing?: boolean
}) {
  if ('unavailable' in target) {
    return <span className="jingshen-quote" data-reply-to={target.id}>原消息已撤回或不可用</span>
  }
  const source = target.source.sessionId === mainId ? '主会话' : target.source.title || '其他会话'
  const preview = target.text.trim().replace(/\s+/gu, ' ')
  return <button type="button" className="jingshen-quote" data-reply-to={target.id} onClick={() => locate(target)}
    title="定位原消息">
    <strong>{composing ? '正在回复' : '回复'}{names[target.author]} · <bdi>{source}</bdi></strong>
    <span dir="auto">{preview}</span>
  </button>
}

export function Reactions({ row, enabled, react }: {
  row: SpiritMessage
  enabled: boolean
  react(id: string, emoji: string | null): void
}) {
  return row.reactions?.map(({ author, emoji }) => author === 'owner'
    ? <button key={author} className="jingshen-reaction" type="button" data-by={author} disabled={!enabled}
      aria-label={`撤回我的回应 ${emoji}`} title="撤回我的回应" onClick={() => react(row.id, null)}>我 {emoji}</button>
    : <span key={author} className="jingshen-reaction" data-by={author} aria-label={`精神回应 ${emoji}`}>精神 {emoji}</span>)
}

type Target = { anchor: HTMLElement; id: string; x: number; y: number }
const selectedText = (anchor: HTMLElement) => {
  const selection = window.getSelection()
  return selection && !selection.isCollapsed && selection.containsNode(anchor, true)
}
function selectBody(anchor: HTMLElement) {
  const text = anchor.querySelector('.jingshen-message-text'), selection = window.getSelection()
  if (!text || !selection) return
  // Only this message enters native text selection. Keep touch scrolling and pinch zoom available.
  anchor.dataset.selecting = 'true'
  const range = document.createRange()
  range.selectNodeContents(text)
  selection.removeAllRanges()
  selection.addRange(range)
  const release = () => {
    if (selectedText(anchor)) return
    delete anchor.dataset.selecting
    document.removeEventListener('selectionchange', release)
  }
  document.addEventListener('selectionchange', release)
}

/** Exactly one pending gesture and one menu for the transcript. A message is the
 * target even when another delivery arrives while a finger is down. */
export function useMessageMenu({ mainId, messages, enabled, canSend, canReact, onReply, onReact, onNotice }: {
  mainId?: string
  messages: SpiritMessage[]
  enabled: boolean
  canSend: boolean
  canReact: boolean
  onReply(row: MessageRef): void
  onReact(id: string, emoji: string | null): void
  onNotice(message: string): void
}) {
  const [target, setTarget] = useState<Target>()
  const menuId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const hold = useRef<{ pointerId: number; x: number; y: number; timer: number }>(undefined)
  const held = useRef<HTMLElement>(undefined)
  const active = target && messages.find(row => row.id === target.id)
  const cancel = () => {
    if (hold.current) window.clearTimeout(hold.current.timer)
    hold.current = undefined
  }
  useLayoutEffect(() => {
    setTarget(undefined)
    held.current = undefined
    return cancel
  }, [mainId, enabled])
  useLayoutEffect(() => {
    if (!target || !panel.current) return
    const node = panel.current
    const position = () => {
      const frame = node.offsetParent?.getBoundingClientRect()
      if (!frame) return
      const x = target.x - frame.left, y = target.y - frame.top
      node.style.left = Math.max(6, Math.min(x - 32, frame.width - node.offsetWidth - 8)) + 'px'
      const bubble = target.anchor.getBoundingClientRect()
      const above = bubble.top - frame.top - node.offsetHeight - 6, below = bubble.bottom - frame.top + 4
      const top = below + node.offsetHeight + 8 <= frame.height ? below : above >= 6 ? above
        : y + node.offsetHeight + 12 < frame.height ? y + 6 : y - node.offsetHeight - 6
      node.style.top = Math.max(6, Math.min(top, frame.height - node.offsetHeight - 8)) + 'px'
    }
    const outside = (event: Event) => {
      if (!node.contains(event.target as Node)) setTarget(undefined)
    }
    // A context click can follow a scroll before its queued event runs. Only
    // a subsequent change of position takes the menu away from its anchor.
    const list = target.anchor.closest('.jingshen-transcript')
    const scrollTop = list?.scrollTop
    const moved = () => { if (list?.scrollTop !== scrollTop) setTarget(undefined) }
    position()
    node.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    list?.addEventListener('scroll', moved)
    window.addEventListener('resize', position)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
      list?.removeEventListener('scroll', moved)
      window.removeEventListener('resize', position)
    }
  }, [target])
  const dismiss = () => {
    setTarget(undefined)
    target?.anchor.querySelector<HTMLButtonElement>('.jingshen-more')?.focus({ preventScroll: true })
  }
  const open = (anchor: HTMLElement, row: SpiritMessage, x?: number, y?: number) => {
    cancel()
    const rect = anchor.getBoundingClientRect()
    setTarget({ anchor, id: row.id, x: x ?? rect.left + rect.width / 2, y: y ?? rect.bottom })
  }
  const bind = (row: SpiritMessage) => ({
    onContextMenu(event: MouseEvent<HTMLElement>) {
      if (selectedText(event.currentTarget)) return
      event.preventDefault()
      event.stopPropagation()
      open(event.currentTarget, row, event.clientX, event.clientY)
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return
      event.preventDefault()
      event.stopPropagation()
      open(event.currentTarget, row)
    },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      cancel()
      held.current = undefined
      const anchor = event.currentTarget
      if (!event.isPrimary || event.pointerType === 'mouse' || event.button !== 0 || selectedText(anchor)) return
      const { pointerId, clientX: x, clientY: y } = event
      const list = anchor.closest('.jingshen-transcript')
      const scrollTop = list?.scrollTop
      hold.current = { pointerId, x, y, timer: window.setTimeout(() => {
        if (!anchor.isConnected || selectedText(anchor) || scrollTop !== list?.scrollTop) return
        held.current = anchor
        open(anchor, row, x, y)
      }, 440) }
    },
    onPointerMove(event: PointerEvent) {
      const pending = hold.current
      if (pending && (event.pointerId !== pending.pointerId
        || Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 9)) cancel()
    },
    onPointerUp: cancel, onPointerCancel: cancel, onPointerLeave: cancel,
    onMouseDownCapture(event: MouseEvent<HTMLElement>) {
      // Chromium synthesizes mousedown after touchend, before click. Its default
      // focus change would close the newly opened menu as soon as the finger lifts.
      if (held.current === event.currentTarget) event.preventDefault()
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      // Lifting a long press over a quote or reaction must never trigger the underlying action.
      if (event.detail && held.current === event.currentTarget) {
        event.preventDefault()
        event.stopPropagation()
        held.current = undefined
      }
    },
  })
  const trigger = (row: SpiritMessage) => <button type="button" className="jingshen-more"
    title="消息操作" aria-label="消息操作" aria-haspopup="menu" aria-expanded={active?.id === row.id}
    aria-controls={active?.id === row.id ? menuId : undefined}
    onClick={event => open(event.currentTarget.closest('article')!, row)}>
    <svg width="17" height="14" viewBox="0 0 20 12" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="6" r="1.6" /><circle cx="10" cy="6" r="1.6" /><circle cx="16" cy="6" r="1.6" />
    </svg>
  </button>
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      dismiss()
      if (event.key === 'Escape') event.preventDefault()
      event.stopPropagation()
      return
    }
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight'
    const backward = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : forward || backward ? (index + (forward ? 1 : -1) + items.length) % items.length : undefined
    if (next === undefined) return
    event.stopPropagation()
    event.preventDefault()
    items[next]?.focus()
  }
  const copy = async () => {
    if (!active || !target) return
    dismiss()
    try { await navigator.clipboard.writeText(active.text) }
    catch {
      if (target.anchor.isConnected) {
        selectBody(target.anchor)
        onNotice('正文已选中，请用系统菜单复制。')
      }
    }
  }
  const menu = enabled && target && active && <div ref={panel} id={menuId} role="menu" aria-label="消息操作"
    className="jingshen-message-menu" onKeyDown={keys} onContextMenu={event => event.preventDefault()}>
    <button type="button" role="menuitem" disabled={!canSend} onClick={() => { setTarget(undefined); onReply(active) }}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4 2 9l6 5V10c5 0 8 2 10 6 0-6-3-9-10-9Z" /></svg>回复
    </button>
    <button type="button" role="menuitem" onClick={() => void copy()}>复制</button>
    <button type="button" role="menuitem" onClick={() => { dismiss(); selectBody(target.anchor) }}>选择文字</button>
    <div className="jingshen-reaction-options" role="group" aria-label="表情回应">
      {choices.map(emoji => {
        const selected = active.reactions?.some(item => item.author === 'owner' && item.emoji === emoji) ?? false
        return <button type="button" key={emoji} role="menuitemcheckbox" aria-checked={selected}
          aria-label={`${selected ? '撤回我的回应' : '回应'} ${emoji}`} disabled={!canReact}
          onClick={() => { dismiss(); onReact(active.id, selected ? null : emoji) }}>{emoji}</button>
      })}
    </div>
  </div>
  return { menu, bind, trigger }
}
