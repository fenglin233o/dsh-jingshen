import type { SessionEvent } from '@deepseek-ai/dsh-session'
import { expect, it } from 'vitest'
import { activityProjection, checkpointContext, discrepancy, type Action } from '../src/activity.ts'

const base = { turn: 2, step: 1, callId: 'call-b', name: 'read' }
const action: Action = { ...base, status: 'returned', startSeq: 10, seq: 20 }
const event = (seq: number, type: SessionEvent['type'] | 'compaction/summary', data: object) => ({ seq, type, data }) as SessionEvent
const result = (seq: number, callId: string, isError = false, step = 1) => event(seq, 'tool/result', {
  turn: 2, step, message: { toolCallId: callId, isError, content: [{ type: 'text', text: 'PRIVATE-RESULT' }] },
})

it('folds out-of-order receipts only into the matching native turn, step and invocation, even across compaction', () => {
  const { apply } = activityProjection
  let state = activityProjection.init({} as never, 0 as never)
  state = apply(state, event(10, 'turn/start', { turn: 2 }))
  state = apply(state, event(11, 'tool/call', { ...base, callId: 'call-a', name: 'jingshen_read', arguments: '{"action":"state"}' }))
  state = apply(state, event(12, 'tool/call', { ...base, arguments: 'PRIVATE-INPUT' }))
  expect(apply(state, result(13, 'call-a', false, 3))).toBe(state)
  expect(apply(state, result(14, 'other'))).toBe(state)
  state = apply(state, result(15, 'call-b', true))
  state = apply(state, result(16, 'call-a'))
  expect(apply(state, result(17, 'call-b'))).toBe(state)
  expect(state.recent).toMatchObject([
    { startSeq: 10, status: 'returned', hostState: true, callId: 'call-a', seq: 16 },
    { startSeq: 10, status: 'error', callId: 'call-b', seq: 15 },
  ])
  expect(checkpointContext(state)).toEqual({})
  state = apply(state, event(18, 'compaction/summary', {}))
  const checkpoint = checkpointContext(state)
  expect(checkpoint.beforeCompaction).toMatchObject([{ throughSeq: 16 }, { throughSeq: 15 }])
  for (let i = 19; i <= 70; i++) state = apply(state, event(i, 'tool/call', { ...base, callId: String(i) }))
  expect(state.recent).toHaveLength(32)
  expect(checkpointContext(state)).toEqual(checkpoint)
  expect(JSON.stringify(state)).not.toContain('PRIVATE')
  expect(activityProjection.stateSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state)
})

it('distinguishes actual references from guesses, decisions, limitations and quoted or historical accounts', () => {
  const cited = ['call-b']
  expect(discrepancy('读取后得到这些值。', [action], 10, cited)).toBeUndefined()
  for (const prior of [{ ...action, startSeq: 0 }, { ...action, name: 'jingshen_say' }, { ...action, status: 'pending' as const },
    { ...action, status: 'error' as const }]) expect(discrepancy('根据回执', [prior], 10, cited)).toBeTruthy()
  expect(discrepancy('我没有调用任何工具。', [action], 10, cited)).toBeTruthy()
  expect(discrepancy('我看不到本地文件。', [action], 10)).toBeTruthy()
  for (const answer of ['我不能读取宿主状态。', '这个文件我不想读。', '我检查了你提供的数字。', '我检查了上轮的记录。', '“我马上去查”是引文。']) {
    expect(discrepancy(answer, [action], 30)).toBeUndefined()
  }
  expect(discrepancy('我去查一下。', [], 10, undefined, true)).toBeUndefined()
  expect(discrepancy('我已经查看了文件。', [], 10, undefined, true)).toBeTruthy()
})
