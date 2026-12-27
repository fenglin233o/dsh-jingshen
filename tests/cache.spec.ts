import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { StreamChunk, TokenUsage } from '@deepseek-ai/dsh-llm'
import { expect, it, vi } from 'vitest'
import { CacheAccounting } from '../src/cache.ts'
import { WorkingMemoryWindow, renderCurrent } from '../src/cache-context.ts'
import { HistoryReader } from '../src/history-reader.ts'
import { ExperienceBook } from '../src/experience.ts'
import { Store } from '../upstream/src/app/store.ts'
import { migratePractice } from '../scripts/state-schema.mjs'

async function collect(stream: AsyncIterable<StreamChunk>) {
  const result = []
  for await (const chunk of stream) result.push(chunk)
  return result
}

const route = { provider: 'unit', model: 'test' }
const finish: StreamChunk = { type: 'finish', reason: { kind: 'stop' } }
const usage = (value: TokenUsage): StreamChunk => ({ type: 'usage', usage: value })
const stream = (input: StreamChunk[]) => async function* () { yield* input }

it('counts disjoint DSH usage once, weights by aggregate input, and keeps stream identity', async () => {
  const accounting = new CacheAccounting()
  const chunks: StreamChunk[] = [
    { type: 'text-delta', index: 0, text: 'private test sentence' },
    usage({ inputTokens: 1, outputTokens: 17 }),
    usage({ inputTokens: 12, cacheReadTokens: 970, cacheWriteTokens: 18, outputTokens: 5, totalTokens: 1005, reasoningTokens: 2 }),
    finish,
  ]
  const observed = await collect(accounting.stream(route, stream(chunks)))
  expect(observed).toHaveLength(chunks.length)
  observed.forEach((chunk, n) => expect(chunk).toBe(chunks[n]))
  const extra = usage({ inputTokens: 10, outputTokens: 9, cacheReadTokens: 0 })
  await collect(accounting.stream({ ...route, purpose: 'compaction' }, stream([extra, finish])))
  const result = accounting.snapshot()
  expect(result.total).toMatchObject({ requests: 2, inputTokens: 1010, uncachedInputTokens: 22,
    outputTokens: 14, cacheWriteTokens: 18, reportedReadShare: 970 / 1010, complete: true })
  expect(result.routes[0]).toMatchObject({ kind: 'conversation', reportedReadShare: 0.97 })
  expect(result.routes[1]).toMatchObject({ kind: 'compaction', reportedReadShare: 0 })
  expect(JSON.stringify(result)).not.toContain('private test sentence')
})

it('exposes missing, omitted, inconsistent and interrupted usage without reporting a fictitious hit', async () => {
  const accounting = new CacheAccounting()
  for (const chunks of [
    [finish], [usage({ inputTokens: 0, outputTokens: 0 }), finish],
    [usage({ inputTokens: -1, outputTokens: 0 }), finish],
    [usage({ inputTokens: 1, outputTokens: 2, totalTokens: 8, cacheReadTokens: 3 }), finish],
    [usage({ inputTokens: 300, outputTokens: 10 }), finish],
  ]) await collect(accounting.stream(route, stream(chunks)))
  expect(accounting.snapshot().total).toMatchObject({ requests: 5, missingUsage: 4, missingRead: 1,
    inputTokens: 300, reportedReadShare: null, complete: false })
  const paid = usage({ inputTokens: 12, outputTokens: 1, cacheReadTokens: 88 })
  const error = new Error('aborted transport')
  await expect(collect(accounting.stream(route, async function* () { yield paid; throw error }))).rejects.toBe(error)
  expect(accounting.snapshot().total).toMatchObject({ requests: 6, inputTokens: 400, reportedReadShare: 88 / 400,
    incomplete: 1, complete: false })
  const iterator = accounting.stream({ ...route, purpose: 'vision' }, stream([paid, finish]))[Symbol.asyncIterator]()
  await iterator.next()
  await iterator.return!()
  expect(accounting.snapshot().total).toMatchObject({ requests: 7, inputTokens: 500, incomplete: 2 })
  expect(accounting.snapshot().routes.at(-1)?.kind).toBe('auxiliary')
})

it('bounds route memory without dropping requests from the process total', async () => {
  const accounting = new CacheAccounting()
  for (let i = 0; i < 25; i++) {
    await collect(accounting.stream({ ...route, model: String(i) },
      stream([usage({ inputTokens: 4, cacheReadTokens: 96, outputTokens: 0 }), finish])))
  }
  const result = accounting.snapshot()
  expect(result.total).toMatchObject({ requests: 25, inputTokens: 2500, reportedReadShare: 0.96 })
  expect(result.routes).toHaveLength(16)
  expect(result.retiredRequests).toBe(9)
})

it('only factors exact duplicates inside one self-contained snapshot and preserves all independent sources', () => {
  const source = { kind: 'self', reference: 'call', turn: { startSeq: 7 } }
  const reading = { id: 'new', summary: 'latest model interpretation', frames: [2], observedAt: 20 }
  const earlier = { ...reading, id: 'old', observedAt: 10, frames: [1] }
  const snapshot = {
    mainId: 'main', ownerControl: { mode: 'ask', revision: 4 }, orientation: { revision: 4 },
    activeIntents: [{ source, updatedBy: structuredClone(source) }, { source, updatedBy: { ...source, reference: 'revision' } }],
    vision: { active: true, reading, recent: [earlier, structuredClone(reading)] },
    recentChat: [{ id: 'quote', replyTo: { id: 'message', text: 'quoted' } }],
  }
  const original = structuredClone(snapshot)
  const packed = renderCurrent(snapshot)
  expect(snapshot).toEqual(original)
  expect(packed.length).toBeLessThan(JSON.stringify(snapshot).length)
  const restored = JSON.parse(packed.split('\n')[1]!)
  expect(restored.activeIntents[0].updatedBy).toEqual({ sameAs: 'source' })
  restored.activeIntents[0].updatedBy = restored.activeIntents[0].source
  restored.vision.recent = [...restored.vision.previous, restored.vision.reading]
  delete restored.vision.previous
  expect(restored).toEqual(snapshot)
  const different = { ...snapshot, vision: { reading, recent: [earlier] } }
  expect(JSON.parse(renderCurrent(different).split('\n')[1]!).vision).toEqual(different.vision)
})

it('reuses an unchanged turn read but revalidates edits, current pins and callable procedures even on a native retry', async () => {
  const path = mkdtempSync(join(tmpdir(), 'jingshen-window-'))
  const store = new Store(join(path, 'personal.sqlite'))
  migratePractice(store.db)
  const book = new ExperienceBook(store)
  const reader = new HistoryReader(book)
  try {
    const old = book.rememberGlobal({ name: '馆藏', statement: '旧规则' }, { id: 'owner', sessionId: 'main', text: '测试' })
    const read = vi.spyOn(reader, 'read')
    const signal = new AbortController().signal
    let subject = '馆藏', pinned: string[] = [], callable = true
    const plan = vi.fn(() => ({ pinned, procedures: callable ? [
      { memoryId: 'memory', object: 'inspect', tools: ['read'], intent: undefined },
    ] : [] }))
    const window = new WorkingMemoryWindow(reader, plan, () => subject)
    await window.prepare(signal)
    await window.prepare(signal)
    expect(read).toHaveBeenCalledTimes(1)
    expect(window.current().recollection[old.id]).toMatchObject({ statement: '旧规则' })
    callable = false
    expect(window.current().procedures).toEqual([])
    expect(plan).toHaveBeenCalledTimes(4)
    // No second pre-step is guaranteed between overflow and resend.
    const revised = book.decideMemory(old.id, 'correct', { statement: '新规则' })
    expect(window.current().recollection[old.id]).toBeUndefined()
    expect(window.current().recollection[revised.id]).toMatchObject({ statement: '新规则' })
    await window.prepare(signal)
    subject = '另一项'
    await window.prepare(signal)
    pinned = [revised.id]
    await window.prepare(signal)
    expect(read).toHaveBeenCalledTimes(4)
    await expect(window.prepare(AbortSignal.abort())).rejects.toMatchObject({ name: 'AbortError' })
    window.clear()
    await window.prepare(signal)
    expect(read).toHaveBeenCalledTimes(5)
    const stamp = vi.spyOn(reader, 'stamp').mockReturnValue('')
    const fallback = vi.spyOn(book, 'workingMemories')
    window.current()
    expect(fallback).toHaveBeenCalledOnce()
    stamp.mockRestore()
  } finally {
    await reader.close()
    store.close()
    rmSync(path, { recursive: true, force: true })
  }
})
