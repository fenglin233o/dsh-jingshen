import { expect, it } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { activityMap, turnOf } from '../src/activity-map.ts'
import { prepare, topology, unpack } from '../src/spatial-build.ts'
import { projector, pick } from '../src/spatial-camera.ts'
import { fitCurrents } from '../src/spatial-geometry.ts'
import type { State } from '../src/panel-state.ts'
import { motionPage, motionVersion, type MotionPage } from '../src/motion-history.ts'

const state=(extra:Record<string,unknown>={})=>({ mainId:'main', health:{}, busy:0, tasks:[], memories:[], activity:[],
  intentions:[], autonomy:{state:'running'}, ...extra } as unknown as State)
const data=(extra:Record<string,unknown>={})=>({ intents:[], outlooks:[], observations:[], runs:[], materials:[], activity:[],
  files:[], exchanges:[], ...extra } as unknown as MotionPage)
const memory=(id:string,basis:string[]=[],extra:Record<string,unknown>={})=>({id,statement:id,state:'active',
  meaning:{name:id,basis,materials:[],usable:true},createdAt:'2007-02-02T00:00:00Z', ...extra})
const turn={sessionId:'main',startSeq:1,throughSeq:2}
const why=(m:ReturnType<typeof activityMap>,key:string)=>m.inputs.get(key)?.map(e=>e.why)

it('has no activity in an empty profile and never promotes an owner control log into an action',()=>{
  expect(activityMap(state()).primary).toBeUndefined()
  const m=activityMap(state({activity:[{id:'1',summary:'owner-control',kind:'owner-control'}]}))
  expect(m.primary).toBeUndefined()
  expect(m.points).toHaveLength(1)
})
it('retains an old revision, its two-source consequence and the later split without a date or count cutoff',()=>{
  const m=activityMap(state({memories:[memory('old',[],{state:'superseded'}),memory('a',[],{replaces:'old'}),memory('b'),
    memory('new',['a','b'],{createdAt:'2026-09-01T09:00:00Z'}),memory('one',['new']),memory('two',['new']),
    ...Array.from({length:8192},(_,i)=>memory('x'+i,[],{createdAt:'2024-02-02T00:00:00Z'}))]}))
  expect(m.points).toHaveLength(8198)
  expect(m.groups.flatMap(g=>g.members)).toHaveLength(8198)
  expect(m.primary?.key).toBe('memory:new')
  expect(why(m,'memory:a')).toEqual(['修订'])
  expect(why(m,'memory:new')).toEqual(['依据','依据'])
  expect(m.outputs.get('memory:new')).toHaveLength(2)
  const info=topology(m), scene=unpack(prepare(info),info.keys)
  expect(scene.nodes).toHaveLength(8198)
  expect(scene.byKey.size).toBe(8198)
  for (const [width,height] of [[282,202],[320,275],[352,435],[822,276],[822,420]] as const) {
    const v={width,height,dpr:1,distance:fitCurrents(scene,width,height),target:[0,0,0] as [number,number,number],yaw:0,pitch:0}
    const project=projector(v)
    const initial=scene.nodes.map(project)
    expect(initial.every(p=>p.x>=0 && p.x<=width && p.y>=0 && p.y<=height && p.depth>0)).toBe(true)
    expect(new Set(initial.map(p=>p.depth)).size).toBeGreaterThan(100)
    const rotated=projector({...v,yaw:1.24,pitch:.7})
    expect(initial.filter((p,i)=>Math.abs(p.x-rotated(scene.nodes[i]!).x)>5).length).toBeGreaterThan(500)
    const over=[{key:'back',x:0,y:0,z:-1,radius:.1},{key:'front',x:0,y:0,z:1,radius:.1}]
    expect(pick(over,v,width/2,height/2)?.key).toBe('front')
    expect(pick(over,{...v,yaw:Math.PI},width/2,height/2)?.key).toBe('back')
  }
})
it('turn membership, identical text and simultaneous timestamps never imply a relationship',()=>{
  const m=activityMap(state({memories:[turn,turn,{...turn,startSeq:2},{...turn,sessionId:'other'},{...turn,throughSeq:0}].map(
    (t,i)=>memory(String(i),[],{statement:'same',provenance:{turn:t}}))}))
  expect(m.turns.get('main/1')).toHaveLength(2)
  expect(turnOf(m.byKey.get('memory:4')!)).toBeUndefined()
  expect(m.inputs.size+m.outputs.size).toBe(0)
})
it('does not resurrect forgotten, unresolved or missing dependencies, including a gap in revisions',()=>{
  const m=activityMap(state({memories:[memory('gone',[],{state:'forgotten'}),memory('still',['gone','absent'])],
    intentions:[{id:'it',revision:3,title:'v3'}]}),[data({intents:[{id:'it',revision:1,statement:'v1'}]})])
  expect(m.byKey.has('memory:gone')).toBe(false)
  expect(m.byKey.get('memory:still')?.missing).toBe(2)
  expect(m.byKey.get('intent:3/it')?.missing).toBe(1)
  expect(m.inputs.size).toBe(0)
})
it('separates the exact intent version from its subsequent revision and follows a recorded test, preservation and negation',()=>{
  const x={ latestSource:{kind:'self',intent:{id:'i',revision:1}},evidence:[{id:'k',content:'证据'}],
    frames:[{number:1,object:'原理解',claims:[{id:'a',statement:'甲',evidenceIds:['k']},{id:'b',statement:'乙',evidenceIds:['k']}]},
      {number:2,object:'新理解',claims:[{id:'b',statement:'乙',evidenceIds:['k']},{id:'c',statement:'丙',evidenceIds:['k'],insteadOf:'a'}],
        transition:{preserved:['b'],negated:['a'],examination:1,reason:'复查'}}],
    examinations:[{id:1,frame:1,checks:[],contradictions:[{claimId:'a',reason:'反例',evidenceIds:['k']}]}] }
  const m=activityMap(state({tasks:[{id:'t',title:'事项',sessionId:'task',experience:x,assignments:[]}],
    intentions:[{id:'i',title:'后来的意图',revision:2}]}),[data({intents:[{id:'i',statement:'当时的意图',revision:1}]})])
  expect(m.inputs.get('task:t')?.[0]?.from).toBe('intent:1/i')
  expect(why(m,'intent:2/i')).toEqual(['意图修订'])
  expect(why(m,'check:t/1')).toEqual(['检验对象','证据','检验反例'])
  expect(m.inputs.get('check:t/1')?.[2]).toMatchObject({from:'claim:t/a',effect:'counter'})
  expect(why(m,'frame:t/2')).toEqual(['保留判断','形成判断','经过检验','否定判断'])
  expect(why(m,'claim:t/c')).toEqual(['证据','改写判断'])
})
it('matches the explicit system activation source, never a similar looking message',()=>{
  const s=state({changes:[{id:'c',summary:'代码'}],activation:{receipts:[{id:'r',changeId:'c',status:'runtime-loaded'}]}})
  const e={kind:'activation-loaded',id:'activation-loaded:r',summary:'已加载',sessionId:'main',source:{kind:'system',reference:'r'}}
  const match=(obs:unknown)=>activityMap(s,[data({observations:[obs]})])
  expect(why(match(e),'event:'+e.id)).toEqual(['启动通知'])
  expect(why(match({...e,source:{kind:'user',reference:'r'}}),'event:'+e.id)).toBeUndefined()
  expect(why(match({...e,sessionId:'foreign'}),'event:'+e.id)).toBeUndefined()
})
it('pages all retained rows, including past the old log and receipt caps, without exposing tool payloads',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    for(const name of ['autonomy_intent_history','orientation','autonomy_event','material','execution','activity'])
      db.exec('CREATE TABLE spirit_'+name+'(value TEXT)')
    db.exec(`CREATE TABLE spirit_exchange(session_id,start_seq,through_seq,ended,owner_text,answer,turn);
      CREATE TABLE spirit_chat_delivery(seq,turn,message_id,main_id,files);
      CREATE TABLE spirit_chat_message(id,main_id,value);`)
    const before=motionVersion(db)
    db.prepare('INSERT INTO spirit_material VALUES(?)').run(JSON.stringify({id:'material',tool:'bash',arguments:'SECRET'}))
    for(let i=0;i<520;i++) db.prepare('INSERT INTO spirit_activity VALUES(?)').run(JSON.stringify({id:String(i),summary:'记录'}))
    for(let i=0;i<194;i++){
      db.prepare('INSERT INTO spirit_chat_delivery VALUES(?,?,?,?,?)').run(i,i,'a'+i,'main',JSON.stringify([{path:'/SECRET/a.txt'}]))
      db.prepare('INSERT INTO spirit_chat_message VALUES(?,?,?)').run('a'+i,'main',JSON.stringify({at:'2001-02-03T00:00:00Z'}))
    }
    const versions=motionVersion(db)
    expect(versions).not.toBe(before)
    db.exec('PRAGMA query_only=ON')
    const pages:MotionPage[]=[]
    do { pages.push(motionPage(db,'main',pages.at(-1)?.next)) } while(pages.at(-1)?.next)
    expect(pages).toHaveLength(4)
    expect(new Set(pages.flatMap(p=>p.activity.map(a=>a.id))).size).toBe(520)
    expect(new Set(pages.flatMap(p=>p.files.map(a=>a.id))).size).toBe(194)
    expect(motionPage(db,'other').files).toHaveLength(0)
    expect(JSON.stringify(pages)).not.toContain('SECRET')
    expect(motionVersion(db)).toBe(versions)
    const unchanged=motionPage(db,'main',undefined,versions)
    expect(unchanged.next).toBeUndefined()
    expect(unchanged.activity).toEqual([])
    db.exec('PRAGMA query_only=OFF')
    db.prepare('INSERT INTO spirit_activity VALUES(?)').run(JSON.stringify({id:'last',summary:'new'}))
    db.exec("INSERT INTO spirit_exchange VALUES('main',1,9,7,'提问','回应',4)")
    expect(motionPage(db,'main',undefined,versions).activity.map(a=>a.id)).toEqual(['last'])
    expect(motionPage(db,'main',undefined,versions).exchanges[0]?.request).toBe('提问')
    expect(motionPage(db,'main').files.find(d=>d.id==='4')?.startSeq).toBe(1)
    expect(motionPage(db,'main').files.find(d=>d.id==='5')?.startSeq).toBeUndefined()
    expect(()=>motionPage(db,'main',undefined,'1x.2')).toThrow()
    for(const pos of ['1.1x','8.1','1.-4','88','2.9999999999999999']) expect(()=>motionPage(db,'main',pos)).toThrow()
  } finally { db.close() }
})

it('uses dispatch and version for a decision, never the text of an intention or a neighboring turn',()=>{
  const stateOf=(reference:string)=>state({
    decisions:[{id:'D',decision:'defer',opportunityId:'op',dispatchId:'sent',intentId:'i',intentRevision:1,intentState:'waiting',reason:'稍后复核'}],
    intentions:[{id:'i',title:'改为等候',revision:2,updatedBy:{kind:'self',reference,turn}}],
    changes:[{id:'change',summary:'候选',origin:turn}],methods:[{memoryId:'method',intent:{id:'i',revision:2},changeId:'change'}],
    memories:[memory('method')],opportunities:[{id:'op',reason:'观察',revisitIds:[]}]})
  const pages=[data({intents:[{id:'i',statement:'立即复核',revision:1}],exchanges:[{...turn,request:'实际会话'}]})]
  const m=activityMap(stateOf('sent'),pages)
  expect(why(m,'decision:D')).toEqual(['作出决定','审视意图'])
  expect(why(m,'intent:2/i')).toEqual(['据决定更新','意图修订','记录于此回合'])
  expect(m.inputs.get('change:change')).toEqual([{from:'exchange:main/1',to:'change:change',why:'记录于此回合',context:true}])
  expect(why(m,'memory:method')).toEqual(['依据意图','沿用已验证改动'])
  expect(why(activityMap(stateOf('wrong'),pages),'intent:2/i')).not.toContain('据决定更新')
})
it('shows a practice narrowing its actual subject and a second judgment citing the finding without inventing tests',()=>{
  const condition={cases:[{condition:'缩微卷',outcome:'counter',materialIds:['m1']}],restrictedBy:'fact',usable:false}
  const map=activityMap(state({memories:[memory('fact',[],{meaning:{...condition,basis:[]}}),memory('plan'),
    memory('quote',[],{meaning:{...condition,basis:['fact']}}),memory('next',[],{meaning:{findings:['m1'],basis:[]}})]}),
    [data({materials:[{id:'m1',tool:'read'}],runs:[{id:'r',reason:'复查',source:turn,memoryId:'plan',materials:['m1']}]})])
  expect(why(map,'run:r')).toEqual(['依此实践'])
  expect(why(map,'material:m1')).toEqual(['实践产出'])
  expect(why(map,'memory:fact')).toEqual(['检验反例'])
  expect(why(map,'memory:quote')).toEqual(['原有依据'])
  expect(why(map,'memory:next')).toEqual(['检验发现'])
})
it('separates the registered executor and the observed turn from evidence for a task result',()=>{
  const m=activityMap(state({sessions:[{id:'worker',title:'实际执行'}],
    tasks:[{id:'case',title:'复核',sessionId:'worker',assignments:[]}],
    changes:[{id:'new',summary:'改进',origin:{...turn,sessionId:'worker'}}]}))
  expect(m.inputs.get('task:case')).toEqual([{from:'session:worker',to:'task:case',why:'执行会话',context:true}])
  expect(m.inputs.get('change:new')).toEqual([{from:'session:worker',to:'change:new',why:'来源会话',context:true}])
  expect(m.outputs.has('task:case')).toBe(false)
})

it('resolves a log against the exact registered session and discards this membership when the registration disappears',()=>{
  const item={id:'a',kind:'session-created',summary:'同名会话',sessionId:'one'}
  const sessions=[{id:'one',title:'同名会话',status:'running'},{id:'two',title:'同名会话'}]
  const current=activityMap(state({sessions,activity:[item]}))
  expect(current.inputs.get('log:a')).toEqual([{from:'session:one',to:'log:a',context:true,why:'关联会话'}])
  expect(current.outputs.has('session:two')).toBe(false)
  sessions[0]!.status='idle'
  const after=activityMap(state({sessions}),[data({activity:[item]})])
  expect(after.byKey.has('session:one')).toBe(true)
  expect(after.inputs.get('log:a')).toEqual(current.inputs.get('log:a'))
  const missing=activityMap(state({sessions:sessions.slice(1),activity:[item]}))
  expect(missing.inputs.has('log:a')).toBe(false)
  expect(missing.byKey.get('log:a')?.refs).toBeUndefined()
})
