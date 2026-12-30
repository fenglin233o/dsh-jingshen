import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, expect, it, vi } from 'vitest'
import { activityMap, type ActivityMap } from '../src/activity-map.ts'
import { Autonomy } from '../src/autonomy.ts'
import { Continuity } from '../src/continuity.ts'
import { Conversation } from '../src/conversation.ts'
import { SpiritControl } from '../src/control.ts'
import { motionPage, type MotionPage } from '../src/motion-history.ts'
import type { State } from '../src/panel-state.ts'
import { Practices } from '../src/practice.ts'
import { PersonalService } from '../src/service.ts'

const mainId = 'main'
const source = () => ({ sessionId:mainId, id:randomUUID(), text:'核读原件' })
const link = (map:ActivityMap, from:string, to:string) => map.inputs.get(to)?.find(e=>e.from===from)
const memory = (map:ActivityMap, from:string, to:string) => link(map,'memory:'+from,'memory:'+to)
const cleanup:(()=>Promise<void>)[] = []
afterEach(async () => {
  vi.restoreAllMocks()
  for (const close of cleanup.splice(0).reverse()) await close()
})

// Exercise the same writers as host tasks, with a controlled transport.
function fixture() {
  const dir = mkdtempSync(join(tmpdir(),'spirit-relations-'))
  const app = new PersonalService(dir, {
    ensure:async()=>{}, stop:async()=>{},
    send:async(sessionId,id,_text,notice)=>{
      if (sessionId===mainId) thinking.observe({ sessionId, id:'task-result:'+id,
        kind:notice?'task-status':'task-result', summary:'事项进展', source:{kind:'system',reference:id} })
    },
  }, 1, undefined, { initiativeAllowed:()=>true, intentCurrent:b=>thinking.isCurrentIntent(b.id,b.revision) })
  const thinking:Autonomy = new Autonomy(app.store,{ deliberate:async()=>{} },{ contextLimit:1 })
  cleanup.push(async()=>{ await thinking.close(); await app.stop(); rmSync(dir,{recursive:true,force:true}) })
  new Continuity(app.store)
  new Conversation(app.store,mainId)
  new SpiritControl(app.store)
  const db = app.store.db
  const map = (extra:Partial<State>={})=>activityMap({ ...app.snapshot(), mainId, ...thinking.snapshot(),
    intentions:thinking.intents().map(i=>({...i,title:i.statement})), ...extra }, [motionPage(db,mainId)])
  return {app,db,book:app.book,thinking,map}
}

it('keeps the unaffected co-premise intact through a correction and follows each lost basis separately',()=>{
  const {book,map} = fixture()
  const save = (statement:string,basis:string[]=[])=>book.rememberGlobal({statement,basis},source()).id
  const north = save('北堤 08:30'), east = save('东湾 09:15'), interval = save('相隔 45 分钟',[north,east])
  const latest = { changes:[{id:'c',summary:'候选',status:'verified',at:'2099-01-01',sessionId:'worker'}],
    sessions:[{id:'worker',title:'执行'}] }
  const before = map(latest)
  expect(before.primary?.key).toBe('memory:'+interval)
  expect(before.inputs.get('change:c')).toMatchObject([{context:true}])
  expect(memory(before,north,interval)?.why).toBe('依据')
  const a = save('补测',[interval]), b = save('分时标注',[interval])
  expect(map(latest).primary?.key).toBe('memory:'+interval)
  const corrected = book.decideMemory(north,'correct',{statement:'北堤 08:40'})
  const after = map(latest)
  expect(after.primary?.key).toBe('memory:'+corrected.id)
  expect(memory(after,north,corrected.id)?.effect).toBe('revision')
  expect(memory(after,corrected.id,interval)).toBeUndefined()
  expect(memory(after,east,interval)).toEqual(memory(before,east,interval))
  for (const [from,to] of [[north,interval],[interval,a],[interval,b]] as const) {
    expect(memory(after,from,to)).toMatchObject({why:'原有依据',effect:'withdrawn'})
    expect(after.byKey.get('memory:'+to)?.status).toBe('依据失效')
  }
  expect(map({...latest,working:{question:'正在核对',startSeq:9}}).primary?.kind).toBe('live')
  expect(map({...latest,intentions:[{id:'i',state:'waiting',title:'核对',question:'是否复核',reason:'仍有分歧'}]}).primary?.kind).toBe('intent')
  book.decideMemory(north,'forget')
  const forgotten = map()
  expect(forgotten.byKey.has('memory:'+north)).toBe(false)
  expect(forgotten.byKey.get('memory:'+interval)?.missing).toBe(1)
  expect(memory(forgotten,east,interval)?.why).toBe('依据')
})

it('distinguishes a proposed, rejected and owner-corrected replacement from an adopted version',()=>{
  const {book,map} = fixture()
  const old = book.rememberGlobal({statement:'初记'},source()).id
  const propose = ()=>book.rememberGlobal({statement:'核读',state:'proposed',replaces:old},source()).id
  const first = propose()
  expect(memory(map(),old,first)?.effect).toBe('pending')
  book.decideMemory(first,'reject')
  expect(memory(map(),old,first)?.effect).toBe('rejected')
  expect(book.canUse(old)).toBe(true)
  const second = propose(), final = book.decideMemory(second,'correct',{statement:'本人复核'}).id
  const after = map()
  expect(memory(after,old,second)).toMatchObject({why:'曾拟修订',effect:'pending'})
  expect(memory(after,old,first)?.effect).toBe('rejected')
  expect(memory(after,old,final)?.effect).toBe('revision')
  expect(memory(after,second,final)?.effect).toBe('revision')
  expect(after.inputs.get('memory:'+final)).toHaveLength(2)
})

it('resolves an actual task report back to its decision and exact intent revision, including truncated revisits',async()=>{
  const {app,thinking,map} = fixture()
  const plan = { sessionId:mainId, statement:'复核', reason:'原件待查', source:{kind:'self',reference:'intent'},
    revisit:{condition:{eventKind:'task-result',description:'有回执再核实'}} }
  const initial = thinking.recordIntent(plan)
  thinking.recordIntent(plan)
  const task = app.open({...source(), kind:'self', reason:'检验读数',grantRevision:1,
    intent:{id:initial.id,revision:1}}, {title:'时间复核'})
  await app.effects.idle()
  app.report(task.id,{state:'ready',summary:'原件已核对'})
  await app.effects.idle()
  await thinking.idle()
  const event = thinking.events().find(e=>e.kind==='task-result')!
  const offer = thinking.getOpportunity(event.opportunityId!)
  expect(offer.revisitCount).toBe(2)
  expect(offer.revisitIds).toHaveLength(1)
  const decision = thinking.decide({opportunityId:offer.id,dispatchId:offer.dispatchId,decision:'defer',
    intentId:initial.id,intentRevision:1,intentState:'waiting',reason:'等待第二份原件'})
  const current = map()
  const first = 'intent:1/'+initial.id, next = 'intent:2/'+initial.id, request = 'task:'+task.id
  expect(link(current,first,request)?.why).toBe('依据意图')
  expect(link(current,next,request)).toBeUndefined()
  expect(link(current,request,'event:'+event.id)?.why).toBe('事项反馈')
  expect(link(current,'event:'+event.id,'opportunity:'+offer.id)?.why).toBe('触发思考')
  for (const r of thinking.revisits()) {
    expect(link(current,'event:'+event.id,'revisit:'+r.id)?.why).toBe('候选事件')
    expect(link(current,'revisit:'+r.id,'opportunity:'+offer.id)?.why).toBe('触发复查')
  }
  expect(link(current,'opportunity:'+offer.id,'decision:'+decision.id)?.why).toBe('作出决定')
  expect(link(current,'decision:'+decision.id,next)?.why).toBe('据决定更新')
  expect(link(current,first,next)?.effect).toBe('revision')
})

it('checks sent receipts and vision identifiers in bounded batches under the requesting main session',()=>{
  const {app,db,book,thinking} = fixture()
  const send = (id:string,sessionId=mainId,kind:'reply'|'acknowledgement'='reply',sent=true)=>{
    const message = {id,kind,channel:{source:'personal',thread:'topic',address:{sessionId}},text:'SECRET',ticketId:'ticket'}
    app.store.receipts.add(message)
    if (sent) app.store.receipts.settle(message,'sent')
    thinking.observe({sessionId:mainId,id:'task-result:'+id,kind:'task-result',summary:'同一摘要',source:{kind:'system',reference:id}})
  }
  app.store.atomic(()=>{
    for (let i=0;i<193;i++) send(String(i))
    send('foreign','other')
    send('wrong-kind',mainId,'acknowledgement')
    send('pending',mainId,'reply',false)
  })
  const practice = new Practices(book,()=>true,{read(){throw new Error('not used')}})
  const image = (match:boolean)=>{
    const id = practice.vision({id:'sample',summary:'SECRET',provider:'test',model:'test',observedAt:1})
    return thinking.observe({sessionId:mainId,id,kind:'native-vision',summary:'视觉观察',source:{kind:'self',reference:match?'vision:sample':'vision:other'}})
  }
  const original = image(true), mismatch = image(false)
  const reader = new DatabaseSync(db.location()!,{ readOnly:true })
  try {
    reader.exec('PRAGMA query_only=ON')
    const prepare = vi.spyOn(reader,'prepare')
    const first = motionPage(reader,mainId)
    expect(first.next).toBeDefined()
    const second = motionPage(reader,mainId,first.next)
    expect(second.next).toBeUndefined()
    const statements = prepare.mock.calls.map(([sql])=>sql).filter(sql=>/FROM (outbox|spirit_material)\s+WHERE id IN/.test(sql))
    expect(statements).toHaveLength(3)
    for (const sql of statements) {
      const table = sql.includes('outbox') ? 'outbox' : 'spirit_material'
      const plan = reader.prepare('EXPLAIN QUERY PLAN '+sql).all('[]',...table==='outbox'?[mainId]:[]).map(r=>r.detail).join(' ')
      expect(plan).toContain('SEARCH '+table+' USING INDEX')
      expect(plan).not.toContain('SCAN '+table)
    }
    const events = [...first.observations,...second.observations]
    expect(events.filter(e=>e.ticketId==='ticket')).toHaveLength(193)
    expect(events.filter(e=>e.visual).map(e=>e.id)).toEqual([original.id])
    expect(JSON.stringify([first,second])).not.toContain('SECRET')
    expect(motionPage(reader,'other').observations.every(e=>!e.ticketId && !e.visual)).toBe(true)
    const map = activityMap({...app.snapshot(),mainId},[first,second])
    expect(link(map,'material:'+original.id,'event:'+original.id)?.why).toBe('视觉观察')
    expect(link(map,'material:'+mismatch.id,'event:'+mismatch.id)).toBeUndefined()
    expect(map.byKey.has('task:ticket')).toBe(false)
    expect(map.byKey.get('event:task-result:1')?.missing).toBe(1)
  } finally { reader.close() }
})

it('keeps contrary observations at the tested source, including a finding with two recorded roles',()=>{
  const ground = {basis:[],materials:['yes'],usable:false,restrictedBy:'test',cases:[
    {outcome:'met',condition:'东湾',materialIds:['yes']},{outcome:'counter',condition:'北堤',materialIds:['no']},
    {outcome:'conflict',condition:'测点待查',materialIds:['a','b']}]}
  const memories = [{id:'test',meaning:ground},{id:'use',meaning:{...ground,basis:['test'],materials:[]}},
    {id:'fact',meaning:{basis:[],materials:['a'],findings:['a'],usable:false,blockedBy:['a']}}]
    .map(m=>({...m,statement:m.id,state:'active'}))
  const state = {mainId,memories,tasks:[]} as unknown as State
  const page = {intents:[],outlooks:[],observations:[],files:[],exchanges:[],activity:[],runs:[],
    materials:['yes','no','a','b'].map(id=>({id,at:'2001-01-01',layer:'native'}))}
  const m = activityMap(state,[page])
  expect(m.inputs.get('memory:test')?.map(e=>e.effect)).toEqual(['support','counter','conflict','conflict'])
  expect(m.inputs.get('memory:use')).toMatchObject([{from:'memory:test',effect:'limited'}])
  expect(m.inputs.get('memory:fact')).toMatchObject([{from:'material:a',why:'检验发现',effect:'withdrawn'}])
})

it('keeps 10,000 intent versions and never treats ordinary revision history as withdrawal or delegation',()=>{
  const intents = Array.from({length:10000},(_,i)=>({id:'i',revision:i+1,statement:'同文',sessionId:'private',
    updatedAt:new Date(900000000000+1000*i).toISOString()}))
  const batch = {intents,outlooks:[],observations:[],files:[],exchanges:[],activity:[],runs:[],materials:[]} as unknown as MotionPage
  const state = {mainId,memories:[],tasks:[]} as unknown as State
  const m = activityMap(state,[batch])
  expect(m.points).toHaveLength(10000)
  expect(m.groups).toHaveLength(1)
  expect(m.inputs.size).toBe(9999)
  expect([...m.inputs.values()].every(edges=>edges.length===1 && edges[0]?.effect==='revision')).toBe(true)
  expect(link(m,'intent:4999/i','intent:5000/i')?.why).toBe('意图修订')
  expect(link(m,'intent:5000/i','intent:5001/i')?.why).toBe('意图修订')
  const point = (id:string,basis:string[]=[])=>({id,statement:id,state:'active',meaning:{basis,usable:true}})
  const memories = [point('north'),point('east'),point('interval',['north','east'])] as unknown as State['memories']
  const mixed = activityMap({...state,memories},[batch])
  expect(mixed.primary?.key).toBe('memory:interval')
  expect(mixed.byKey.size).toBe(10003)
  expect(mixed.degrees('intent:5000/i')).toBe(2)
  const registered = activityMap({...state,sessions:[{id:'private',title:'同文'}]},[{...batch,intents:batch.intents.slice(0,1)}])
  expect(registered.inputs.get('intent:1/i')).toMatchObject([{from:'session:private',context:true}])
  expect(activityMap(state).points).toHaveLength(0)
})
