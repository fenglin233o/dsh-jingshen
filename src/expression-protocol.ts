/** Ordered social actions have their own clock. They never grant work, media or microphone state. */
export const expressionKinds = [
  'smile', 'wave', 'thoughtful', 'excited', 'sad', 'neutral',
  'nod', 'shake', 'bow', 'wink', 'laugh', 'shy', 'heart', 'surprised',
] as const
export type ExpressionKind = typeof expressionKinds[number]
export const choreography = {
  smile: ['微笑', 1700], wave: ['挥手', 2060], thoughtful: ['若有所思', 2040], excited: ['欢呼', 1740],
  sad: ['难过', 2080], neutral: ['收起表情', 0], nod: ['点头', 1580], shake: ['摇头', 1620],
  bow: ['鞠躬', 2080], wink: ['眨眼', 1480], laugh: ['开怀大笑', 1760], shy: ['害羞', 2100],
  heart: ['送出爱心', 2060], surprised: ['惊讶', 1650],
} as const satisfies Record<ExpressionKind, [string, number]>

export const expressionLimit = 24
export const expressionReplayMs = 60_000
export interface Playback {
  surface: 'launcher' | 'portrait' | 'call'
  mode: 'motion' | 'still'
  visibleMs: number
}
export interface ExpressionEvent {
  id: string
  sequence: number
  kind: ExpressionKind
  sessionId: string
  issuedAt: string
  /** Legacy single-pose compatibility only. Never used as an animation clock. */
  until: string
  playback?: Playback & { receivedAt: string }
}
export interface ExpressionFeed {
  mainId: string
  revision: number
  cursor: number
  events: ExpressionEvent[]
}
