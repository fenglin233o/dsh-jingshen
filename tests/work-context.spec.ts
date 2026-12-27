import { describe, expect, it, vi } from 'vitest'
import { type Session, type SessionEvent, SessionLogOffset } from '@deepseek-ai/dsh-session'
import { type WorkIndex, prepareWork, readWork, workIndex, WorkInput, workProjection } from '../src/work-context.ts'

const messageId = 'native:' + '8'.repeat(64)
const plan = { subject: '版本与依据', account: '还须核定发行人', materials: [{ messageId }], intent: { id: 'i', revision: 2 } }
const transition = { action: 'transition' as const, expectedRevision: 0, ...plan }
const turn = { startSeq: 10, callId: 'transfer' }
function fixture() {
  const events = new Map<number, SessionEvent>()
  const state: { current: boolean; active: boolean; index: WorkIndex } = {
    current: true, active: true, index: workProjection.init({} as never, SessionLogOffset(0)),
  }
  const read = vi.fn(async (_: { size: number }) => ({
    kind: 'chat' as const, author: 'owner' as const, sessionId: 'main', messageId, cursor: 1, at: '2026-01-10',
    source: { kind: 'native' as const, sessionId: 'main', messageId: 'native-19', seq: 1 },
    historical: true as const, text: '<历史材料>', total: 6, offset: 0, nextOffset: null,
  }))
  const access = {
    session: { id: 'main', seq: 100, readEvents: async (from: number) => [events.get(from)], isOwnSeq: (s: number) => s >= 20 } as unknown as Session,
    index: () => state.index, read,
    current: (id: string, rev: number) => state.current && id === 'i' && rev === 2,
    check() { if (!state.active) throw new Error('已撤回') },
  }
  const record = (seq: number, revision: number, previousSeq?: number) => {
    const event = { type: 'user/message', seq,
      data: { source: { kind: 'spirit-work', form: 'notice', ...turn, work: plan, revision, previousSeq } },
      surfaceOp: { op: 'replace', startSeq: 1, endSeq: 2 }, sourceEventSeqs: [seq - 2, seq - 1, 1, 2] } as unknown as SessionEvent
    events.set(seq, event)
    state.index = workProjection.apply(state.index, event)
    return event
  }
  return { events, state, access, read, record }
}

describe('work projected from native records', () => {
  it('bounds the live index and can still follow an older exact reference', async () => {
    const { state, access, read, record } = fixture()
    expect(await readWork({ action: 'index' }, access)).toEqual({ revision: 0, recent: [] })
    for (let i = 0; i < 6; i++) record(20 + i, 1 + i, i ? i + 19 : undefined)
    expect(state.index.recent.map(item => item.seq)).toEqual([25, 24, 23, 22])
    expect(workIndex(state.index, access.current).workIndex?.recent[0]).toMatchObject({ intentCurrent: true })
    expect(JSON.stringify(state.index)).not.toContain(plan.account)
    expect(await readWork({ action: 'index', seq: 22 }, access)).toMatchObject({ previousSeq: 21, historical: true })
    expect(read).not.toHaveBeenCalled()
    expect(await readWork({ action: 'resume', seq: 21 }, access)).toMatchObject({
      attributedTo: 'model', previousSeq: 20, intentCurrent: true, originals: [{ text: '<历史材料>' }],
    })
    expect(read).toHaveBeenCalledWith({ messageId, size: 480 })
  })
  it('does not advance on duplicate versions, broken chains or a non-replacement notice', () => {
    const { state, record } = fixture()
    const original = record(20, 1)
    const first = state.index
    record(21, 1)
    const event = record(22, 2, 19)
    expect(state.index).toBe(first)
    expect(workProjection.apply(first, { ...event, surfaceOp: 'append' } as SessionEvent)).toBe(first)
    expect(workProjection.apply(first, original)).toBe(first)
  })
  it('refuses an inherited, missing or future reference', async () => {
    const { access, record } = fixture()
    record(19, 1)
    for (const seq of [19, 60, 100]) await expect(readWork({ action: 'resume', seq }, access)).rejects.toThrow('不可用')
  })
  it('withholds stale selections while retaining a historical account, also if withdrawn during reading', async () => {
    const { read, record, state, access } = fixture()
    record(20, 1)
    const original = await read({ size: 500 })
    read.mockClear().mockImplementationOnce(async () => { state.current = false; return original })
    for (let i = 0; i < 2; i++) {
      const result = await readWork({ action: 'resume' }, access)
      expect(result).toMatchObject({ ...plan, historical: true, intentCurrent: false })
      expect(result).not.toHaveProperty('originals')
    }
    expect(read).toHaveBeenCalledTimes(1)
    expect(workIndex(state.index, access.current).workIndex?.recent[0]).toMatchObject({ intentCurrent: false })
  })
  it('records an attributed notice and a local address instead of a transcript in the index', async () => {
    const { access, record, state } = fixture()
    record(20, 1)
    const result = await prepareWork({ ...transition, expectedRevision: 1, fromMessageId: messageId }, { ...turn, startSeq: 24 }, access)
    expect(result.fromNativeId).toBe('native-19')
    expect(result.notice.source).toMatchObject({ kind: 'spirit-work', form: 'notice', previousSeq: 20, revision: 2 })
    expect(JSON.stringify(result.notice.content)).not.toContain('<历史材料>')
    expect(state.index.revision).toBe(1)
    state.current = false
    expect(result.check).toThrow('意向')
    state.active = false
    expect(result.check).toThrow('已撤回')
  })
  it('guards version before, during and after materialization', async () => {
    const { access, read, record } = fixture()
    await expect(prepareWork({ ...transition, expectedRevision: 1 }, turn, access)).rejects.toThrow('版本')
    expect(read).not.toHaveBeenCalled()
    const prepared = await prepareWork(transition, turn, access)
    const original = await read({ size: 500 })
    read.mockImplementationOnce(async () => { record(20, 1); return original })
    await expect(prepareWork(transition, turn, access)).rejects.toThrow('版本')
    expect(prepared.check).toThrow('版本')
  })
  it('fails closed on an empty excerpt, detached anchor, unknown material or cancelled read', async () => {
    const { access, read, state } = fixture()
    const original = await read({ size: 500 })
    read.mockResolvedValueOnce({ ...original, text: '' })
    await expect(prepareWork(transition, turn, access)).rejects.toThrow('没有可读正文')
    read.mockResolvedValueOnce({ ...original, source: { ...original.source, sessionId: 'other' } })
    await expect(prepareWork({ ...transition, fromMessageId: messageId }, turn, access)).rejects.toThrow('起点')
    read.mockRejectedValueOnce(new Error('无此消息'))
    await expect(prepareWork(transition, turn, access)).rejects.toThrow('无此消息')
    read.mockImplementationOnce(async () => { state.active = false; return original })
    await expect(prepareWork(transition, turn, access)).rejects.toThrow('已撤回')
  })
  it('requires a bounded, unambiguous plan with evidence', () => {
    expect(WorkInput.safeParse(transition).success).toBe(true)
    for (const change of [{ materials: [] }, { account: ' ' }, { expectedRevision: 0.7 }, { sessionId: 'other' },
      { materials: [{ throughSeq: 12 }] }, { materials: [{ messageId, callId: 'wrong-kind' }] },
      { materials: [{ messageId, size: 1001 }] }, { materials: Array(5).fill({ messageId }) }]) {
      expect(WorkInput.safeParse({ ...transition, ...change }).success).toBe(false)
    }
  })
})
