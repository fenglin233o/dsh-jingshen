// The two append-only ledgers have durable primary keys. Keep a reverse
// index of SQLite row numbers on the reader. No original text is cached or
// copied to another database. A group is a range of receipts, never an edge.
import type { DatabaseSync } from 'node:sqlite'
import type { Intent, Observation } from './autonomy.ts'
import type { MotionPage } from './motion-history.ts'

export type RegionSummary = {
  key:string; first:string; last:string; events:number; intents:number
  direct:number; shared:number; joins:number; cross:number
}
export type AtlasSummary = { groups:RegionSummary[]; total:number; direct:number; independent:number; newest?:string }
export type AtlasView = AtlasSummary & { shown:number; rows:number; active?:string }
export type HistoryMap = import('./activity-map.ts').ActivityMap & {archive?:AtlasView}
export type AtlasRequest = { key?:string; q?:string; cursor?:string; pins?:string[] }
export type AtlasReply = { page:MotionPage; next?:string; independentKeys?:string[] } & Partial<AtlasSummary>
export type AtlasReader = (input:AtlasRequest,signal:AbortSignal,scope?:string)=>Promise<AtlasReply>

const tables=['autonomy_event','autonomy_intent_history'] as const
type Ledger=typeof tables[number]
const readers=new WeakMap<DatabaseSync,Index>()
const empty=():MotionPage=>({intents:[],observations:[],files:[],materials:[],activity:[],runs:[],exchanges:[],outlooks:[]})
function lowerBound(ids:number[],id:number){
  let a=0,b=ids.length
  while(a<b){const k=(a+b)>>>1;if(ids[k]!<id)a=k+1;else b=k}
  return a
}

// Ordered, append-only columns. Grow by a page without copying old
// receipts. SQLite rowids can be sparse or greater than 32 bits.
const block=1024
class Column {
  private pages:(Uint32Array|Float64Array)[]=[]
  length:number
  constructor(start=0){this.length=start}
  get(i:number){return this.pages[Math.floor(i/block)]?.[i%block]??0}
  set(i:number,n:number){
    const k=Math.floor(i/block)
    let p=this.pages[k]??=new Uint32Array(block)
    if(n>0xffffffff&&p instanceof Uint32Array)this.pages[k]=p=new Float64Array(p)
    p[i%block]=n
  }
  push(n:number){this.set(this.length,n);return this.length++}
}

// Project only the fields that govern an entry's place in the reverse
// index. Everything else stays in the original for point reads and search.
// Turns, triggers, notifications and native vision still take the full
// provenance path. The only exposed identifiers are the ledger keys.
const eventColumns=`CASE WHEN value->>'$.sessionId'=? AND value->>'$.disposition'='echo'
  AND coalesce(value->>'$.opportunityId','')='' AND value->>'$.source.kind'='self'
  AND value->>'$.source.turn' IS NULL AND value->>'$.kind' IS NOT 'native-vision'
  AND value->>'$.summary'<>'' AND value->>'$.id'=id THEN id END`
const intentColumns=`CASE WHEN revision=1 AND value->>'$.sessionId'=? AND value->>'$.state'='done'
  AND value->>'$.statement'<>'' AND value->>'$.source.turn' IS NULL
  AND value->>'$.updatedBy.turn' IS NULL AND value->>'$.id'=id AND value->>'$.revision'=1
  AND json_type(value,'$.eventIds')='array' THEN value->>'$.eventIds' END,id`
const widthOf=(n:number)=>2**Math.max(0,Math.ceil(Math.log2(n/80)))

class Index {
  readonly main:string
  constructor(main:string){this.main=main}
  events=new Map<string,number>()
  rows=new Column()
  first=new Column()
  // Zero terminates a list. Real links start at one.
  next=new Column(1)
  target=new Column(1)
  intent=new Column(1)
  core={autonomy_event:[] as number[],autonomy_intent_history:[] as number[]}
  through={autonomy_event:0,autonomy_intent_history:0}
  private described=0
  summary?:AtlasSummary
  newest?:string

  private addEvent(row:number,id:string){
    this.newest='event:'+id
    this.events.set(id,this.rows.length)
    this.rows.push(row);this.first.push(0)
    return true
  }
  private addIntent(row:number,id:string,eventIds:string[]){
    if(!eventIds.length)return false
    // Only fold an actual, fully resolved use. Partial or mixed premises
    // are carried in the ordinary graph with their original addresses.
    const refs:number[]=[]
    for(const id of eventIds){
      const o=this.events.get(id)
      if(o===undefined)return false
      if(!refs.includes(o))refs.push(o)
    }
    this.newest='intent:1/'+id
    for(const o of refs){
      this.next.push(this.first.get(o))
      this.target.push(o)
      this.first.set(o,this.intent.push(row))
    }
    return true
  }

  advance(db:DatabaseSync,through:Record<Ledger,number>){
    for(const name of tables){
      const last=this.through[name]
      if(through[name]===last)continue
      const event=name==='autonomy_event'
      const columns=event?eventColumns:intentColumns
      // A bounded keyset scan keeps each batch on the rowid index even
      // with gaps, without offset scans or a cross-product of premises.
      const sql=db.prepare('SELECT rowid,'+columns+' FROM spirit_'+name+
        ' WHERE rowid>? AND rowid<=? ORDER BY rowid LIMIT 256')
      sql.setReturnArrays(true)
      for(let cursor=last;cursor<through[name];){
        const batch=sql.all(this.main,cursor,through[name]) as unknown as [number,string|null,string?][]
        if(!batch.length)break
        for(const [row,value,id] of batch){
          const folded=value&&(event?this.addEvent(row,value):id&&this.addIntent(row,id,JSON.parse(value)))
          if(!folded)this.core[name].push(row)
          cursor=row
        }
      }
      this.through[name]=through[name]
    }
    return this
  }

  describe(db:DatabaseSync){
    const n=this.rows.length,direct=this.intent.length-1
    if(this.summary&&this.described===n&&this.summary.direct===direct)return this.summary
    // Powers of two keep group boundaries stable across appends. Only a
    // change of width moves old references into different groups.
    const width=widthOf(n)
    const prior=width===widthOf(this.described)?this.summary:undefined
    const old=prior?this.described:0
    const groups=prior?.groups.map(g=>({...g}))??[]
    if(old<n){
      const name=db.prepare('SELECT id FROM spirit_autonomy_event WHERE rowid=?')
      const key=(i:number)=>'event:'+name.get(this.rows.get(i))!.id
      for(let start=old-old%width;start<n;start+=width){
        const i=start/width,end=Math.min(start+width,n)
        const {intents=0,direct=0,shared=0,joins=0,cross=0}=groups[i]??{}
        groups[i]={key:key(Math.floor((start+end-1)/2)),first:key(start),last:key(end-1),
          events:end-start,intents,direct,shared,joins,cross}
      }
    }
    let independent=(prior?.independent??0)+n-old
    // The first unique premise owns an intention. Subsequent premises
    // are contiguous, so the owner needs no column of its own. A first
    // use retires an independent event, a second makes it shared.
    for(let k=(prior?.direct??0)+1;k<=direct;){
      const row=this.intent.get(k)
      const which=Math.floor(this.target.get(k)/width),g=groups[which]!
      g.intents++
      if(this.intent.get(k+1)===row)g.joins++
      do{
        const here=Math.floor(this.target.get(k)/width),previous=this.next.get(k)
        if(!previous)independent--
        else if(!this.next.get(previous))groups[here]!.shared++
        if(here!==which)g.cross++
        g.direct++;k++
      }while(this.intent.get(k)===row)
    }
    this.described=n
    return this.summary={groups,independent,newest:this.newest,total:n+groups.reduce((s,g)=>s+g.intents,0),direct}
  }

  // Core rows remain pageable even when millions of folded rows were
  // inserted later. Binary search jumps directly to the next real row.
  corePage(name:Ledger,before:number,after:number,limit:number){
    const a=this.core[name],end=lowerBound(a,before)
    return a.slice(Math.max(0,end-limit),end).filter(i=>i>after)
  }

  private folded(name:Ledger,row:number){
    const ids=this.core[name]
    return ids[lowerBound(ids,row)]!==row
  }
  private address(db:DatabaseSync,key:string){
    if(key.startsWith('event:')){
      const pos=this.events.get(key.slice(6))
      return pos===undefined?undefined:{event:pos}
    }
    if(key.startsWith('intent:1/')){
      const r=db.prepare('SELECT rowid FROM spirit_autonomy_intent_history WHERE id=? AND revision=1').get(key.slice(9))
      if(r&&this.folded('autonomy_intent_history',Number(r.rowid)))return {intent:Number(r.rowid)}
    }
  }

  // Every chosen intention contributes its original event list. The
  // screen therefore shows the other premises of a shared use as well.
  read(db:DatabaseSync,{key,pins,cursor}:AtlasRequest):AtlasReply{
    const events=new Set<number>(),intents=new Set<number>()
    const page=empty(),reply:AtlasReply={page}
    const read=db.prepare('SELECT value FROM spirit_autonomy_intent_history WHERE rowid=?')
    const add=(row:number)=>{
      if(intents.has(row))return
      const i=JSON.parse(String(read.get(row)!.value)) as Intent
      intents.add(row);page.intents.push(i)
      for(const id of i.eventIds)events.add(this.events.get(id)!)
    }
    const resolve=(key:string)=>{
      const p=this.address(db,key)
      if(p?.event!==undefined)events.add(p.event)
      if(p?.intent!==undefined)add(p.intent)
    }
    if(key){
      resolve(key)
      const sources=[...events]
      const [start=0,link=0]=cursor?.split('.').map(Number)??[]
      const earlier=new Set(sources.slice(0,start))
      for(let i=start;i<sources.length;i++){
        const e=sources[i]!
        let k=i===start&&link?link:this.first.get(e)
        if(i===start&&link&&(k>=this.intent.length||this.target.get(k)!==e))throw new Error('无效的关联位置')
        for(;k;k=this.next.get(k)){
          // An intention may cite several premises of the selected
          // intention. Assign it to the first such source, even across
          // page boundaries. All of its own premises stay in the result.
          const row=this.intent.get(k)
          if(intents.has(row))continue
          if(earlier.size){
            let other=k
            while(this.intent.get(other-1)===row)other--
            while(this.intent.get(other)===row&&!earlier.has(this.target.get(other)))other++
            if(this.intent.get(other)===row)continue
          }
          if(intents.size>=32){reply.next=i+'.'+k;break}
          add(row)
        }
        if(reply.next)break
        earlier.add(e)
      }
    }
    for(const pin of pins??[])resolve(pin)
    const event=db.prepare('SELECT value FROM spirit_autonomy_event WHERE rowid=?')
    for(const i of events){
      const o=JSON.parse(String(event.get(this.rows.get(i))!.value)) as Observation
      page.observations.push(o)
      if(!this.first.get(i))(reply.independentKeys??=[]).push('event:'+o.id)
    }
    return reply
  }

  find(db:DatabaseSync,query:string,cursor?:string):AtlasReply{
    const term=query.trim().toLowerCase()
    if(!cursor&&(query.startsWith('event:')||query.startsWith('intent:1/'))&&this.address(db,query)){
      const page=this.read(db,{pins:[query]}).page
      if(page.intents.length)page.observations=[]
      return {page}
    }
    const page=empty(),[start=0,first=0]=cursor?.split('.').map(Number)??[]
    let rooms=30
    for(let table=start;table<tables.length;table++){
      const name=tables[table]!,event=table===0
      const all=!term||(event?['观察','活动']:['意图','意向','已完成','依据观察','意图第 1 版']).some(s=>s.includes(term))
      const bound=table===start&&first?first:Number.MAX_SAFE_INTEGER
      // Restrict the expensive JS parsing to candidates. Final checks
      // match the same user-visible fields as the ordinary history.
      const match=/[a-z]/u.test(term)?'lower(value)':'value'
      const encoded=JSON.stringify(term).slice(1,-1)
      const sql='SELECT rowid,value FROM spirit_'+name+' WHERE rowid<?'+(all?'':' AND instr('+match+',?)>0')+' ORDER BY rowid DESC'
      let before=bound
      for(const r of db.prepare(sql).iterate(bound,...all?[]:[encoded])){
        if(!this.folded(name,Number(r.rowid)))continue
        const p=JSON.parse(String(r.value))
        if(!all&&![p.id,p.reason,event?p.at:p.updatedAt,event?p.summary:p.statement].some(v=>v?.toLowerCase().includes(term)))continue
        if(!rooms--)return {page,next:table+'.'+before}
        before=Number(r.rowid)
        if(event)page.observations.push(p);else page.intents.push(p)
      }
    }
    return {page}
  }
}

export function historyIndex(db:DatabaseSync,main:string){
  const through={autonomy_event:0,autonomy_intent_history:0}
  for(const table of tables)through[table]=Number(db.prepare('SELECT max(rowid) AS last FROM spirit_'+table).get()!.last)
  let index=readers.get(db)
  if(!index||index.main!==main||tables.some(t=>through[t]<index!.through[t]))index=new Index(main)
  try{
    index.advance(db,through)
    readers.set(db,index)
    return index
  }catch(error){readers.delete(db);throw error}
}

export function atlasPage(db:DatabaseSync,main:string,input:AtlasRequest):AtlasReply{
  if(input.cursor&&!/^\d{1,16}\.\d{1,16}$/.test(input.cursor))throw new Error('无效的记录位置')
  const index=historyIndex(db,main)
  if(input.q!==undefined)return index.find(db,input.q,input.cursor)
  if(input.key||input.pins)return index.read(db,input)
  return {page:empty(),...index.describe(db)}
}
