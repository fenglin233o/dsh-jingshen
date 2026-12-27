import { isDeepStrictEqual } from 'node:util'
import type { HistoryReader } from './history-reader.ts'
import type { Practices } from './practice.ts'
import { presentMemory } from './recollection.ts'

type Selection = ReturnType<HistoryReader['book']['workingMemories']>
type Prepared = { stamp: string; subject: string; pins: string; value: Selection }

/**
 * One agent, one open turn, one bounded selection. Only memoize the database
 * read. Neither tool availability nor permission to reuse a practice follows
 * from the WAL version. The host may compact and retry without pre-step.
 */
export class WorkingMemoryWindow {
  private prepared?: Prepared

  constructor(
    private readonly reader: HistoryReader,
    private readonly plan: () => ReturnType<Practices['plan']>,
    private readonly subject: () => string,
  ) {}

  clear() { this.prepared = undefined }

  private find(subject: string, pins: string) {
    const hit = this.prepared
    if (hit?.stamp && hit.subject === subject && hit.pins === pins && hit.stamp === this.reader.stamp()) return hit.value
  }

  async prepare(signal: AbortSignal) {
    signal.throwIfAborted()
    const { pinned } = this.plan(), subject = this.subject(), pins = JSON.stringify(pinned)
    if (this.find(subject, pins)) return
    const current = await this.reader.read('working', [6, pinned, subject], signal)
    signal.throwIfAborted()
    this.prepared = { ...current, subject, pins }
  }

  current() {
    // Re-read live procedures, pins, subject and version at *every* admission,
    // including a retry after an overflow and a tool read within a step.
    const { procedures, pinned } = this.plan(), subject = this.subject()
    const selected = this.find(subject, JSON.stringify(pinned)) ?? this.reader.book.workingMemories(6, pinned, subject)
    return { procedures, ...presentMemory(selected) }
  }
}

interface Snapshot {
  activeIntents: readonly { source: unknown; updatedBy: unknown }[]
  vision?: { reading?: unknown; recent?: readonly unknown[] }
}

/** Keep each superseding runtime-context self-contained. Never point a new
 * fact to an earlier snapshot: compaction may already have removed it. Fold
 * only exact duplicates *within this payload*. Raw events, tools, and the
 * public vision/intent APIs retain their original data and shapes.
 */
export function renderCurrent<T extends Snapshot>(value: T): string {
  const activeIntents = value.activeIntents.map(intent => isDeepStrictEqual(intent.updatedBy, intent.source)
    ? { ...intent, updatedBy: { sameAs: 'source' } } : intent)
  let vision = value.vision
  if (vision?.reading && vision.recent?.length && isDeepStrictEqual(vision.reading, vision.recent.at(-1))) {
    const { recent, ...live } = vision
    vision = { ...live, ...(recent.length > 1 && { previous: recent.slice(0, -1) }) }
  }
  return '精神当前活动（来自运行状态；引文与模型判断保留各自来源）：\n' + JSON.stringify({ ...value, activeIntents, vision })
}
