import { atlasPage,type AtlasRequest } from './history-atlas.ts'
import { motionBatch,motionPage } from './motion-history.ts'
import type { ExperienceBook } from './experience.ts'
import { latestAssignment, type Ticket } from '../upstream/src/core/index.ts'

export const workerId = (ticket: Ticket) => `spirit-${ticket.id}-${latestAssignment(ticket)!.id}`

// A closed read protocol. No dynamic SQL, capabilities, file names or model
// objects arrive from a session. The caller chooses the one database at boot.
export const queries = {
  motion: (book: ExperienceBook, mainId: string, cursor?: string, since?: string, core?:boolean, early?:boolean, batch?:boolean) =>
    batch&&cursor ? motionBatch(book.store.db,mainId,cursor,since,core,early) : motionPage(book.store.db,mainId,cursor,since,core,early),
  atlas: (book: ExperienceBook, mainId:string,input:AtlasRequest)=>atlasPage(book.store.db,mainId,input),
  working: (book: ExperienceBook, limit: number, pins: string[], subject: string) => book.workingMemories(limit, pins, subject),
  meaning: (book: ExperienceBook, id: string, condition: string | undefined, offset: number, limit: number) =>
    ({ meaning: book.reproduce(id, condition), affected: book.affected(id, offset, limit) }),
  named: (book: ExperienceBook, name: string, condition: string | undefined, offset: number, limit: number) =>
    book.named(name, condition, offset, limit),
  memory: (book: ExperienceBook, id: string) => book.memory(id),
  page: (book: ExperienceBook, offset: number, limit: number) => book.memoryPage(offset, limit),
  context: (book: ExperienceBook, id: string) => book.context(id),
  evidence: (book: ExperienceBook, id: string, key: string) => {
    const evidence = book.get(id).evidence.find(item => item.id === key)
    if (!evidence) throw new Error('证据不存在')
    return { evidence }
  },
  frame: (book: ExperienceBook, id: string, number: number) => {
    const value = book.get(id), frame = value.frames.find(item => item.number === number)
    if (!frame) throw new Error('形态不存在')
    return { frame, examinations: value.examinations.filter(item => item.frame === number) }
  },
  results: (book: ExperienceBook, id: string, round: number, offset: number, limit: number) => {
    const results = book.get(id).results.filter(item => item.round === round)
    return { items: results.slice(offset, offset + limit), total: results.length }
  },
  archive: (book: ExperienceBook) => {
    const tickets = book.store.db.prepare('SELECT value FROM ticket ORDER BY rowid DESC').all().map(row => JSON.parse(String(row.value)) as Ticket)
    const reflections = book.reflections()
    const experiences = book.archivedExperiences(tickets.map(t => t.id), reflections)
    const tasks = tickets.map((ticket, i) => ({ ...ticket, sessionId: workerId(ticket), experience: experiences[i] }))
    const memories = book.memories().filter(m => m.state !== 'forgotten')
    // Resolve method provenance in the archive's own WAL snapshot. No
    // verification paths, commands, tool arguments or withdrawn methods.
    const methods = book.store.db.prepare(`SELECT p.memory_id,
      p.value->>'$.intent.id' AS intent, p.value->>'$.intent.revision' AS revision,
      CASE WHEN p.value->>'$.operation.kind'='verification' THEN p.value->>'$.operation.changeId' END AS change_id
      FROM spirit_practice p JOIN spirit_memory m ON p.memory_id=m.id
      WHERE m.value->>'$.state' IS NOT 'forgotten'`).all().map(row=>({
        memoryId:row.memory_id, ...(row.intent && {intent:{id:row.intent,revision:row.revision}}),
        ...(row.change_id && {changeId:row.change_id}),
      }))
    // Transfer ownership of a complete JSON object, not a clone of every record.
    return new TextEncoder().encode(JSON.stringify({ tasks, memories, reflections, methods }))
  },
}
export type Method = keyof typeof queries
type Args<T> = T extends (book: ExperienceBook, ...args: infer A) => unknown ? A : never
export type Params<M extends Method> = Args<(typeof queries)[M]>
export type Result<M extends Method> = ReturnType<(typeof queries)[M]>
export interface Job { id: number; method: Method; args: Params<Method> }
export interface Reply { id: number; stamp: string; value?: Result<Method>; error?: string }
export function execute<M extends Method>(book: ExperienceBook, method: M, args: Params<M>) {
  if (!Object.hasOwn(queries, method)) throw new Error('未知的读取操作')
  return Reflect.apply(queries[method], undefined, [book, ...args]) as Result<M>
}
