import { DatabaseSync } from 'node:sqlite'
import { expect,it } from 'vitest'
import { atlasPage,historyIndex } from '../src/history-atlas.ts'
import { activityMap } from '../src/activity-map.ts'
import { motionBatch,motionPage,motionVersion,type MotionPage } from '../src/motion-history.ts'
import { withWindow } from '../src/use-atlas.ts'
import { Autonomy } from '../src/autonomy.ts'
import type { State } from '../src/panel-state.ts'
import type { Store } from '../upstream/src/app/store.ts'

const main='main',source={kind:'self',reference:'已核对'}
function fixture(){
  const db=new DatabaseSync(':memory:')
  const store={db,atomic:(fn:()=>unknown)=>fn()} as Store
  const work=new Autonomy(store,{deliberate:async()=>{throw new Error('读取不能唤起自主活动')}})
  db.exec(`CREATE TABLE spirit_orientation(value);
    CREATE TABLE spirit_exchange(session_id,start_seq,through_seq,ended,owner_text,answer,turn);
    CREATE TABLE spirit_chat_delivery(seq,turn,message_id,main_id,files);
    CREATE TABLE spirit_chat_message(id,main_id,value);
    CREATE TABLE spirit_material(id,value);
    CREATE TABLE spirit_execution(value);
    CREATE TABLE spirit_activity(value)`)
  const observe=(i:number,turn=false)=>work.observe({id:'读回/'+i,sessionId:main,summary:'第 '+i+' 次记录',kind:'result',
    source:turn?{...source,turn:{sessionId:main,startSeq:1,throughSeq:2,callId:'origin'}}:source})
  const use=(id:string,refs:number[],state='done')=>work.recordIntent({id,sessionId:main,source,
    state,eventIds:refs.map(i=>'读回/'+i),statement:'采用 '+id,reason:'重新确认'})
  const read=(core:boolean,since?:string)=>{
    const pages:MotionPage[]=[]
    do{pages.push(motionPage(db,main,pages.at(-1)?.next,since,core))}while(pages.at(-1)?.next)
    return pages
  }
  const state={mainId:main,health:{},busy:0,tasks:[],memories:[]} as unknown as State
  return {db,work,observe,use,read,state}
}

it('counts real adjacent and cross-range uses once and restores all ordinary history and boundary references',()=>{
  const {db,observe,use,read,state}=fixture()
  try{
    const n=250
    for(let i=0;i<n;i++)observe(i)
    for(let i=0;i<n;i++){
      use('单据/'+i,[i])
      use('合用/'+i,[i,(i+1)%n])
    }
    for(let i=0;i<210;i++)observe(n+i,true)
    use('跨回合',[0,n])
    db.exec('PRAGMA query_only=ON')
    const ordinary=activityMap(state,read(false)),pages=read(true)
    expect(pages).toHaveLength(2)
    const base=activityMap(state,pages),summary=pages[0]!.archive!
    expect(summary).toMatchObject({total:3*n,direct:3*n,independent:0})
    expect(summary.groups[0]).toMatchObject({first:'event:读回/0',last:'event:读回/3',events:4,intents:8,direct:12,shared:4,joins:4})
    expect(summary.groups.reduce((a,b)=>a+b.cross,0)).toBe(summary.groups.length)
    expect(base.byKey.get('intent:1/跨回合')!.missing).toBe(1)
    const around=atlasPage(db,main,{key:'event:读回/249',pins:['event:读回/0']})
    expect(around.page.observations).toHaveLength(3)
    expect(around.page.intents).toHaveLength(3)
    const whole=withWindow(state,base,{phase:'ready',pages},summary,[around])
    expect(whole.archive!.total).toBe(ordinary.points.length)
    expect(whole.archive!.direct).toBe([...ordinary.inputs.values()].flat().length)
    expect(whole.archive!.shown).toBe(base.points.length+6)
    expect(whole.byKey.get('intent:1/跨回合')!.missing).toBeUndefined()
    expect(whole.inputs.get('intent:1/合用/249')).toEqual(ordinary.inputs.get('intent:1/合用/249'))
    expect(whole.outputs.get('event:读回/249')).toEqual(ordinary.outputs.get('event:读回/249'))
    const search=atlasPage(db,main,{q:'采用 合用/249'})
    expect(search.page.intents.map(i=>i.id)).toEqual(['合用/249'])
    const focus=atlasPage(db,main,{key:'intent:1/合用/249'})
    expect(focus.page.intents.map(i=>i.id).sort()).toEqual(['单据/0','单据/249','合用/0','合用/248','合用/249'].sort())
  }finally{db.close()}
})

it('updates an existing index by append and distinguishes an independent event from its first real use',()=>{
  const {db,work,observe,use,read}=fixture()
  try{
    observe(2);use('起点',[2])
    const before=motionVersion(db),index=historyIndex(db,main)
    expect(index.describe(db)).toMatchObject({total:2,direct:1})
    observe(4)
    const added=read(true,before)
    expect(added).toHaveLength(1)
    expect(added[0]!.archive).toMatchObject({total:3,direct:1,independent:1,newest:'event:读回/4'})
    expect(added[0]!.observations).toHaveLength(0)
    use('再查',[2,4,4])
    use('未决',[2],'open')
    expect(historyIndex(db,main)).toBe(index)
    expect(index.describe(db)).toMatchObject({total:4,direct:3,independent:0,newest:'intent:1/再查'})
    expect(work.snapshot(true).intents.map(i=>i.id)).toEqual(['未决'])
    expect(work.snapshot().intents).toHaveLength(3)
    expect(atlasPage(db,main,{q:'intent:1/再查'}).page.intents[0]!.id).toBe('再查')
    expect(atlasPage(db,main,{key:'event:不存在'}).page.observations).toHaveLength(0)
    expect(atlasPage(db,'other',{}).total).toBe(0)
  }finally{db.close()}
})

it('regroups at a width change, then advances only the new references without narrowing sparse rowids',()=>{
  const {db,observe,use}=fixture()
  try{
    for(let i=0;i<80;i++)observe(i)
    use('先看',[0,1])
    const first=historyIndex(db,main).describe(db)
    expect(first.groups).toHaveLength(80)
    expect(first.groups[0]).toMatchObject({events:1,joins:1,cross:1,shared:0})
    observe(80)
    db.exec("UPDATE spirit_autonomy_event SET rowid=4294967300 WHERE id='读回/80'")
    use('跨组',[0,80])
    db.exec("UPDATE spirit_autonomy_intent_history SET rowid=4294967300 WHERE id='跨组'")
    const widened=historyIndex(db,main).describe(db)
    expect(widened.groups).toHaveLength(41)
    expect(widened.groups[0]).toMatchObject({events:2,joins:2,cross:1,shared:1})
    expect(widened.groups[40]).toMatchObject({events:1,shared:0,last:'event:读回/80'})
    observe(81)
    use('邻近',[80,81])
    const updated=historyIndex(db,main).describe(db)
    expect(updated).toMatchObject({total:85,direct:6,independent:78})
    expect(updated.groups[40]).toMatchObject({events:2,shared:1,joins:1,cross:0,last:'event:读回/81'})
    expect(widened.groups[40]).toMatchObject({events:1,shared:0,last:'event:读回/80'})
    const {page}=atlasPage(db,main,{key:'event:读回/80'})
    expect(page.intents.map(p=>p.id)).toEqual(['邻近','跨组'])
    expect(page.observations.map(p=>p.id)).toEqual(['读回/80','读回/81','读回/0'])
  }finally{db.close()}
})

it('paginates a high-degree origin and exact searches without losing or duplicating a use',()=>{
  const {db,observe,use}=fixture()
  try{
    observe(0);observe(1)
    for(let i=0;i<73;i++)use('用途'+i,i%2?[0,1]:[1,0])
    for(const args of [{key:'event:读回/0'},{q:'用途'}]){
      const ids:string[]=[]
      let cursor:string|undefined
      do{
        const part=atlasPage(db,main,{...args,cursor})
        expect(part.page.intents.length).toBeLessThanOrEqual(32)
        ids.push(...part.page.intents.map(i=>i.id))
        cursor=part.next
      }while(cursor)
      expect(ids.length).toBe(73)
      expect(new Set(ids).size).toBe(73)
    }
    const byIntent:string[]=[]
    let cursor:string|undefined
    do{
      const part=atlasPage(db,main,{key:'intent:1/用途36',cursor})
      byIntent.push(...part.page.intents.map(i=>i.id).filter(id=>id!=='用途36'))
      cursor=part.next
    }while(cursor)
    expect(byIntent.length).toBe(72)
    expect(new Set(byIntent).size).toBe(72)
    expect(()=>atlasPage(db,main,{key:'event:读回/1',cursor:'0.2'})).toThrow()
    expect(()=>atlasPage(db,main,{q:'x',cursor:'bad'})).toThrow()
  }finally{db.close()}
})

it('shows receipts before the large ledger, preserving cursor boundaries and old version offsets',()=>{
  const {db,work,observe,use,read,state}=fixture()
  try{
    const log=db.prepare('INSERT INTO spirit_activity VALUES (?)')
    const write=(n:number)=>log.run(JSON.stringify({id:'backlog/'+n,summary:'事项 '+n}))
    for(let i=0;i<384;i++){write(i);observe(i,true)}
    observe(500)
    for(let i=0;i<193;i++)use('普通完成/'+i,[])
    use('归并',[500])
    use('当前',[500],'waiting')
    const earlier=motionVersion(db)
    const walk=(since?:string)=>{
      const pages:MotionPage[]=[]
      do{
        pages.push(motionPage(db,main,pages.at(-1)?.next,since,true,true))
        expect(pages.length).toBeLessThan(10)
      }while(pages.at(-1)?.next)
      return pages
    }
    const first=walk()
    const decode=(from:string):MotionPage[]=>JSON.parse(new TextDecoder().decode(motionBatch(db,main,from,undefined,true,true)))
    expect(decode('0.0')).toEqual(first.slice(0,2))
    const continuation=decode('6.0')
    expect(continuation.length).toBeGreaterThan(1)
    while(continuation.at(-1)?.next&&continuation.length<first.length)
      continuation.push(...decode(continuation.at(-1)!.next!))
    expect(continuation).toEqual(first.slice(2))
    expect(first[0]!.activity).toHaveLength(192)
    expect(first[0]!.archive).toBeUndefined()
    expect(first[1]!.next).toBe('6.0')
    expect(first[2]!.archive).toMatchObject({total:2,direct:1})
    const b=activityMap(state,first),a=activityMap(state,read(true))
    expect([...b.byKey.keys()].sort()).toEqual([...a.byKey.keys()].sort())
    expect(b.byKey.get('intent:1/普通完成/191')?.title).toBe('采用 普通完成/191')
    expect(work.snapshot(true).intents.map(i=>i.id)).toEqual(['当前'])
    write(700);observe(700,true);observe(701);use('后续',[]);use('合看',[500,701])
    const next=walk(earlier)
    expect(next.flatMap(p=>p.activity).map(p=>p.id)).toEqual(['backlog/700'])
    expect(next.flatMap(p=>p.observations).map(p=>p.id)).toEqual(['读回/700'])
    expect(next.flatMap(p=>p.intents).map(p=>p.id)).toEqual(['后续'])
    expect(next.find(p=>p.archive)?.archive).toMatchObject({total:4,direct:3})
  }finally{db.close()}
})
