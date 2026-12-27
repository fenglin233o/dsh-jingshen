import type { GenerateOptions, StreamChunk, TokenUsage } from '@deepseek-ai/dsh-llm'

const counters = () => ({
  requests: 0, incomplete: 0, missingUsage: 0, missingRead: 0,
  uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0,
})
type Counts = ReturnType<typeof counters>
type Route = { provider: string; model: string; reasoningEffort?: string; kind: 'conversation' | 'compaction' | 'auxiliary' }
type Sample = { usage?: TokenUsage; incomplete: boolean }

const count = (value: number) => Number.isSafeInteger(value) && value >= 0
function record(totals: Counts, { usage, incomplete }: Sample) {
  totals.requests++
  if (incomplete) totals.incomplete++
  const read = usage?.cacheReadTokens ?? 0, write = usage?.cacheWriteTokens ?? 0
  if (!usage || !count(usage.inputTokens) || !count(read) || !count(write) || !count(usage.outputTokens)
    || usage.inputTokens + read + write === 0
    || usage.totalTokens !== undefined && usage.totalTokens !== usage.inputTokens + read + write + usage.outputTokens) {
    totals.missingUsage++
    return
  }
  // pi-ai may omit zeroes. Keep those calls in the denominator. Absence is
  // distinguishable from an explicitly reported miss, even in a mixed route.
  if (usage.cacheReadTokens === undefined) totals.missingRead++
  totals.uncachedInputTokens += usage.inputTokens
  totals.cacheReadTokens += read
  totals.cacheWriteTokens += write
  totals.outputTokens += usage.outputTokens
}

function summary(totals: Counts) {
  const inputTokens = totals.uncachedInputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
  return {
    ...totals, inputTokens,
    reportedReadShare: inputTokens && totals.requests > totals.missingUsage + totals.missingRead
      ? totals.cacheReadTokens / inputTokens : null,
    complete: totals.requests > 0 && !totals.missingUsage && !totals.missingRead,
  }
}

/**
 * Main-session observation, scoped to one loaded plugin. No extra inference,
 * prompt hashing, copied history, clocks or metrics in model input. DSH rc.1
 * reports disjoint buckets, and the last usage sample supersedes earlier
 * samples. An aborted/failed call can still have billable input.
 */
export class CacheAccounting {
  private readonly since = new Date().toISOString()
  private readonly total = counters()
  private readonly routes = new Map<string, { route: Route; totals: Counts }>()
  private retiredRequests = 0

  async *stream(options: Pick<GenerateOptions<string>, 'provider' | 'model' | 'reasoningEffort' | 'purpose'>,
    next: () => AsyncIterable<StreamChunk>): AsyncIterable<StreamChunk> {
    const sample: Sample = { incomplete: true }
    try {
      for await (const chunk of next()) {
        if (chunk.type === 'usage') sample.usage = chunk.usage
        if (chunk.type === 'finish') sample.incomplete = chunk.reason.kind === 'aborted' || chunk.reason.kind === 'error'
        yield chunk
      }
    } finally {
      record(this.total, sample)
      const { provider, model, reasoningEffort, purpose } = options
      const route: Route = { provider, model, reasoningEffort,
        kind: purpose === 'compaction' ? 'compaction' : purpose ? 'auxiliary' : 'conversation' }
      const key = JSON.stringify(route)
      const group = this.routes.get(key) ?? { route, totals: counters() }
      record(group.totals, sample)
      this.routes.delete(key)
      this.routes.set(key, group)
      if (this.routes.size > 16) {
        const oldest = this.routes.keys().next().value!
        this.retiredRequests += this.routes.get(oldest)!.totals.requests
        this.routes.delete(oldest)
      }
    }
  }

  snapshot() {
    return { since: this.since, scope: 'main', total: summary(this.total), retiredRequests: this.retiredRequests,
      routes: Array.from(this.routes.values(), ({ route, totals }) => ({ ...route, ...summary(totals) })) }
  }
}
