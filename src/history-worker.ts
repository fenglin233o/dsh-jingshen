import { parentPort, workerData } from 'node:worker_threads'
import { DatabaseSync } from 'node:sqlite'
import { ExperienceBook } from './experience.ts'
import { projectionStamp, readSnapshot } from './projection-log.ts'
import { execute, type Job, type Reply } from './history-queries.ts'

const port = parentPort!
const db = new DatabaseSync(workerData.path, { readOnly: true, allowExtension: false, timeout: 2000 })
db.exec('PRAGMA query_only=ON')
const book = new ExperienceBook({ db, atomic: () => { throw new Error('只读连接') } }, Infinity, { readOnly: true })
port.on('message', ({ id, method, args }: Job) => {
  try {
    const result = readSnapshot(db, () => ({ id, stamp: projectionStamp(db), value: execute(book, method, args) }))
    port.postMessage(result satisfies Reply, result.value instanceof Uint8Array ? [result.value.buffer] : [])
  } catch (error) {
    port.postMessage({ id, stamp: '', error: error instanceof Error ? error.message : '读取失败' } satisfies Reply)
  }
})
port.once('close', () => db.close())
