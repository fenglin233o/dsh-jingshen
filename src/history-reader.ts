import { Worker } from 'node:worker_threads'
import type { ExperienceBook } from './experience.ts'
import { usesIndex } from './motion-history.ts'
import { projectionStamp, readSnapshot } from './projection-log.ts'
import { execute, type Method, type Params, type Result, type Reply } from './history-queries.ts'

/** Each reader holds a WAL snapshot for one request only.
 * Never wait for it with a write transaction open. Revalidate against the
 * writer before publication, including after a queued correction or rollback. */
export class HistoryReader {
  private serial = 0
  private readonly pending = new Map<number, { resolve(reply: Reply): void; reject(error: Error): void }>()
  private worker?: Worker
  private closed = false
  private unavailable = false
  private archive?: Promise<{ stamp: string; value: Uint8Array }>
  constructor(readonly book: ExperienceBook, private warn: (message: string) => void = () => {}) {}

  stamp() { return projectionStamp(this.book.store.db) }

  private fail(worker: Worker, error: Error) {
    if (worker !== this.worker) return
    this.worker = undefined
    this.unavailable = true
    for (const task of this.pending.values()) task.reject(error)
    this.pending.clear()
    if (!this.closed) this.warn('后台读取中断，后续请求使用本机同步读取。')
  }

  private start(path: string) {
    if (this.worker) return this.worker
    const worker = this.worker = new Worker(new URL('../lib/history-worker.js', import.meta.url),
      { workerData: { path }, name: 'jingshen-history', execArgv: [], env: {} })
    worker.on('message', (reply: Reply) => {
      const task = this.pending.get(reply.id)
      if (!task) return
      this.pending.delete(reply.id)
      if (!this.pending.size) worker.unref()
      if (reply.error !== undefined) task.reject(new Error(reply.error))
      else task.resolve(reply)
    })
    worker.once('error', error => this.fail(worker, error instanceof Error ? error : new Error('后台读取失败')))
    worker.once('exit', () => this.fail(worker, new Error('后台读取已结束')))
    return worker
  }

  private async request<M extends Method>(method: M, args: Params<M>, signal?: AbortSignal) {
    const db = this.book.store.db
    if (this.closed) throw new Error('精神已关闭')
    signal?.throwIfAborted()
    if (db.isTransaction) throw new Error('事务中不能等待后台读取')
    const path = db.location()
    if (!this.unavailable && path) {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (this.pending.size >= 96) throw new Error('当前读取较多，请稍后重试')
        const id = ++this.serial
        let reply: Reply
        try {
          const worker = this.start(path)
          reply = await new Promise<Reply>((resolve, reject) => {
            this.pending.set(id, { resolve, reject })
            worker.ref()
            try { worker.postMessage({ id, method, args }) }
            catch (error) {
              this.pending.delete(id)
              if (!this.pending.size) worker.unref()
              reject(error)
            }
          })
        } catch (error) {
          // Only a missing reader (startup denied or thread exited) falls back.
          // A real database/query failure must surface, and closing never reopens.
          if (this.closed || this.worker) throw error
          if (!this.unavailable) this.warn('后台线程不可用，改用本机同步读取。')
          this.unavailable = true
          break
        }
        signal?.throwIfAborted()
        if (this.closed) throw new Error('精神已关闭')
        if (reply.stamp && reply.stamp === this.stamp()) return { stamp: reply.stamp, value: reply.value as Result<M> }
      }
      // Sustained writers must not force a bulk export onto the main thread.
      if (!this.unavailable && method === 'archive') throw new Error('导出期间记录持续变化，请重试')
    }
    signal?.throwIfAborted()
    if(path&&(method==='atlas'||(method==='motion'&&args[3]===true&&usesIndex(args[1] as string|undefined,args[4]===true))))throw new Error('历史索引暂未就绪，请稍后重试')
    return readSnapshot(db, () => ({ stamp: this.stamp(), value: execute(this.book, method, args) }))
  }

  read<M extends Exclude<Method, 'archive'>>(method: M, args: Params<M>, signal?: AbortSignal) {
    return this.request(method, args, signal)
  }

  async records(known?: string) {
    if (this.closed) throw new Error('精神已关闭')
    if (known && known === this.stamp()) return { stamp: known }
    // Concurrent owners may share computation. Each HTTP handler still checks
    // its own live peer before writing a byte. Keep no serialized history at rest.
    const result = await (this.archive ??= this.request('archive', []).finally(() => { this.archive = undefined }))
    if (!result.stamp || result.stamp !== this.stamp()) throw new Error('读取期间记录已变化，请重试')
    return { stamp: result.stamp, bytes: result.value }
  }

  async close() {
    this.closed = true
    const worker = this.worker
    if (!worker) return
    this.fail(worker, new Error('精神已关闭'))
    await worker.terminate()
  }
}
