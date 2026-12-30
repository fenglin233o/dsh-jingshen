import type { DatabaseSync } from 'node:sqlite'
import { historyIndex, type AtlasSummary } from './history-atlas.ts'
import type { Intent, Observation } from './autonomy.ts'
import type { Continuity, TurnReference } from './continuity.ts'
import type { Activity } from './control.ts'
import type { Conversation } from './conversation.ts'

type Receipt = ReturnType<Conversation['recentDeliveries']>[number] & { startSeq?:number }
type Material = { id:string; at:string; turn?:TurnReference; tool?:string; layer:string; outcome?:string }
type Run = { id:string; at:string; memoryId:string; state:string; source:TurnReference; reason:string; materials:string[] }
type Exchange = { sessionId:string; startSeq:number; throughSeq:number; at:string; request:string; reply:string }
type RecordedObservation = Observation & { ticketId?:string; visual?:true }
export type MotionPage = {
  intents:Intent[]; outlooks:ReturnType<Continuity['history']>; observations:RecordedObservation[]
  materials:Material[]; runs:Run[]; activity:Activity[]; files:Receipt[]; exchanges:Exchange[]; next?:string; archive?:AtlasSummary
}
const tables = ['autonomy_intent_history','orientation','autonomy_event','chat_delivery','exchange','material','execution','activity'] as const
// The ledger watermarks keep their original positions. Only the order in
// which they are read changes when a large archive is still warming.
const earlyOrder=[1,3,4,5,6,7,0,2] as const
export const usesIndex=(cursor:string|undefined,early?:boolean)=>!early||Number(cursor?.split('.')[0]??0)>=6
export const largeLedgers=(version:string)=>{
  const rows=version.split('.')
  return Number(rows[0])>32000||Number(rows[2])>32000
}

// Keep the original 192-row pages, cursors and order. After the first
// page the client can opt in to one read snapshot and transfer for several
// pages. Never make an early reader advance into the cold reverse index.
// Cut at a page boundary: even a large single record remains readable.
export function motionBatch(db:DatabaseSync,mainId:string,cursor:string,since?:string,core=false,early=false) {
  const parts:string[]=[]
  let length=0
  do {
    const page=motionPage(db,mainId,cursor,since,core,early)
    const json=JSON.stringify(page)
    parts.push(json)
    length+=json.length
    if(!page.next || core&&early&&page.next==='6.0')break
    cursor=page.next
  }while(parts.length<6&&length<128*1024)
  return new TextEncoder().encode('['+parts.join(',')+']')
}

// A notification is distinct from the work or observation it reports.
// Resolve at most one page of addresses against primary keys, in the same
// snapshot. No channel payload, file, prompt or vision data leaves this read.
function resolveNotifications(db:DatabaseSync, mainId:string, events:RecordedObservation[]) {
  const reports = new Map<string,RecordedObservation>(), images = new Map<string,RecordedObservation>()
  for (const e of events) {
    delete e.ticketId
    delete e.visual
    if (e.sessionId!==mainId || !e.source?.reference) continue
    if (e.source.kind==='system' && (e.kind==='task-result' || e.kind==='task-status') && e.id==='task-result:'+e.source.reference)
      reports.set(e.source.reference,e)
    if (e.source.kind==='self' && e.kind==='native-vision') images.set(e.id,e)
  }
  if (reports.size) {
    const rows = db.prepare(`SELECT id, value->>'$.kind' AS kind, value->>'$.ticketId' AS ticket FROM outbox
      WHERE id IN (SELECT value FROM json_each(?)) AND value->>'$.id'=id AND value->>'$.status'='sent'
      AND value->>'$.channel.source'='personal' AND value->>'$.channel.address.sessionId'=?`)
    for (const row of rows.iterate(JSON.stringify([...reports.keys()]), mainId)) {
      const event = reports.get(String(row.id))!
      if (typeof row.ticket==='string' && row.ticket && row.kind===(event.kind==='task-status' ? 'acknowledgement' : 'reply'))
        event.ticketId = row.ticket
    }
  }
  if (images.size) {
    const rows = db.prepare(`SELECT id, value->>'$.observation.id' AS observation FROM spirit_material
      WHERE id IN (SELECT value FROM json_each(?)) AND value->>'$.id'=id AND value->>'$.layer'='vision'`)
    for (const row of rows.iterate(JSON.stringify([...images.keys()]))) {
      const event = images.get(String(row.id))!
      if (typeof row.observation==='string' && row.observation && event.source.reference==='vision:'+row.observation) event.visual = true
    }
  }
}

// A cheap invalidation hint for the mounted panel. No save, migration, or
// separate copy of a user's records. Tables are named here, never by HTTP.
export function motionVersion(db: DatabaseSync) {
  return tables.map(name => {
    if (name === 'exchange') return db.prepare('SELECT max(ended) AS n FROM spirit_exchange WHERE ended IS NOT NULL').get()?.n ?? 0
    if (name === 'execution') return db.prepare(`SELECT rowid*4+CASE value->>'$.state' WHEN 'finished' THEN 1
      WHEN 'halted' THEN 2 ELSE 0 END AS n FROM spirit_execution ORDER BY rowid DESC LIMIT 1`).get()?.n ?? 0
    return db.prepare('SELECT max(rowid) AS n FROM spirit_' + name).get()?.n ?? 0
  }).join('.')
}

// Read on the existing history worker, with a bounded backwards cursor. The
// normal panel already has all tasks, frames, memory versions and reflections.
// Only expose tool receipt metadata. Never return native arguments, internal
// model data, paths, credentials, or the contents of materials and files.
export function motionPage(db: DatabaseSync, mainId: string, cursor = '0.0', since?:string, core=false, early=false): MotionPage {
  if (since && !/^\d{1,16}(?:\.\d{1,16}){7}$/.test(since)) throw new Error('无效的历史版本')
  const known = since?.split('.').map(Number)
  if (known?.some(n=>!Number.isSafeInteger(n))) throw new Error('无效的历史版本')
  if (!/^[0-7]\.\d{1,16}$/.test(cursor)) throw new Error('无效的历史位置')
  const [index, start] = cursor.split('.').map(Number)
  if (!Number.isSafeInteger(start)) throw new Error('无效的历史位置')
  let before = start || Number.MAX_SAFE_INTEGER, remaining = 192
  const page: MotionPage = { intents:[], outlooks:[], observations:[], materials:[], runs:[], files:[], exchanges:[], activity:[] }
  const phased=early&&core
  const indexView=core&&usesIndex(cursor,phased)?historyIndex(db,mainId):undefined
  if(indexView&&cursor===(phased?'6.0':'0.0'))page.archive=indexView.describe(db)
  const finish = () => {
    if (page.observations.length) resolveNotifications(db,mainId,page.observations)
    return page
  }
  for (let i = index!; i < tables.length; i++) {
    if(phased&&i===6&&!indexView){page.next='6.0';return finish()}
    const slot=phased?earlyOrder[i]!:i
    const table = tables[slot]!
    // Append-only tables use rowid. Exchanges finish after insertion, and
    // runs update in place, so those two cannot use the same high-water mark.
    const after = table==='execution' ? 0 : known?.[slot] ?? (table==='exchange' ? -1 : 0)
    const query = table === 'chat_delivery' ? `SELECT d.rowid AS cursor,d.seq,d.turn,d.message_id,d.files,m.value->>'$.at' AS at,
      (SELECT start_seq FROM spirit_exchange e WHERE e.session_id=d.main_id AND e.turn=d.turn
        AND e.start_seq<=d.seq AND e.through_seq>=d.seq ORDER BY e.start_seq DESC LIMIT 1) AS origin
      FROM spirit_chat_delivery d JOIN spirit_chat_message m ON d.message_id=m.id AND m.main_id=d.main_id
      WHERE d.rowid<? AND d.rowid>? AND d.main_id=? ORDER BY d.rowid DESC LIMIT ?`
      : table === 'exchange' ? `SELECT rowid AS cursor,session_id,start_seq,through_seq,ended,owner_text,answer FROM spirit_exchange
      WHERE rowid<? AND ended IS NOT NULL AND ended>? ORDER BY rowid DESC LIMIT ?`
      : 'SELECT rowid AS cursor,value FROM spirit_' + table + ' WHERE rowid<? AND rowid>? ORDER BY rowid DESC LIMIT ?'
    const rows = indexView&&(table==='autonomy_event'||table==='autonomy_intent_history')
      ? db.prepare('SELECT rowid AS cursor,value FROM spirit_'+table+' WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY rowid DESC')
        .all(JSON.stringify(indexView.corePage(table,before,after,remaining+1)))
      : db.prepare(query).all(before, after, ...table === 'chat_delivery' ? [mainId] : [], remaining+1)
    for (const row of rows) {
      if (remaining-- === 0) { page.next = i + '.' + before; return finish() }
      before = Number(row.cursor)
      const read = <T>() => JSON.parse(String(row.value)) as T
      switch (table) {
        case 'autonomy_intent_history': page.intents.push(read()); break
        case 'orientation': page.outlooks.push(read()); break
        case 'autonomy_event': page.observations.push(read()); break
        case 'activity': page.activity.push(read()); break
        case 'material': {
          const { id, at, turn, tool, layer, outcome } = read<Material>()
          page.materials.push({ id, at, turn, tool, layer, outcome }); break
        }
        case 'execution': {
          const { id, at, memoryId, state, source, reason, steps } = read<Run & { steps:{ materialId?:string }[] }>()
          page.runs.push({ id, at, memoryId, state, source, reason, materials: steps.flatMap(s => s.materialId ? [s.materialId] : []) }); break
        }
        case 'exchange': {
          const ended = Number(row.ended)
          page.exchanges.push({ sessionId:String(row.session_id), startSeq:Number(row.start_seq), throughSeq:Number(row.through_seq),
            at:new Date(ended).toISOString(), request:String(row.owner_text), reply:String(row.answer) }); break
        }
        case 'chat_delivery': {
          const files = JSON.parse(String(row.files)) as { path:string }[]
          page.files.push({ id:String(row.seq), turn:Number(row.turn), sessionId:mainId, messageId:String(row.message_id),
            at:String(row.at), ...(row.origin!=null && {startSeq:Number(row.origin)}), names:files.map(f => f.path.split(/[\\/]/u).at(-1)?.slice(0,160) || '文件') }); break
        }
      }
    }
    before = Number.MAX_SAFE_INTEGER
  }
  return finish()
}
