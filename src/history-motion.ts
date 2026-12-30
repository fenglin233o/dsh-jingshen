// A reading is local to a resolved scene. No frame searches the archive.
// The sign describes the direction of inspection, never a new citation.
import type { HistoryMap as ActivityMap } from './history-atlas.ts'
import type { Scene, Passage, Mark } from './history-space.ts'

export type Beat={title:string;nodes:number[];edges:number[];direction:1|-1;target:number}
export type Change={key:string;archived?:boolean}

// Only a membership without a direct use gets this separate reading.
// Bring a turn forward together with its documents. Never feed them to
// the traversal of premises, conclusions, revisions or counterexamples.
export function belonging(s:Scene,focus?:string):Beat[]{
  const p=focus?s.byKey.get(focus):undefined
  if(!p||p.before||p.after||!p.context)return []
  const local=s.incident[p.i]!.filter(e=>e.context)
  const owner=local.find(e=>e.b===p.i&&s.nodes[e.a]!.kind==='exchange')
  const turn=owner?.a??(p.kind==='exchange'?p.i:undefined)
  const steps:Beat[]=[]
  function show(title:string,items:Passage[],target:number){
    if(!items.length)return
    const nodes=[...new Set(items.flatMap(e=>[e.a,e.b]))]
    steps.push({title,nodes,edges:items.map(e=>s.edges.indexOf(e)),target,direction:1})
  }
  if(turn!==undefined){
    const same=s.incident[turn]!.filter(e=>e.context&&e.a===turn&&e!==owner)
    const rows=owner?[owner,...same]:same
    show(rows.length>3?'同一回合中的部分记录':'这一回合留下的记录',rows.slice(0,3),owner?.a??rows[0]?.b??turn)
    const session=s.incident[turn]!.find(e=>e.context&&e.b===turn&&s.nodes[e.a]!.kind==='session')
    if(session)show('回看这一回合所在的会话',[session],session.a)
  }
  if(!steps.length&&local.length){
    const e=local[0]!
    show(local.length>3?'部分归属记录':'记录归属',local.slice(0,3),e.a===p.i?e.b:e.a)
  }
  return steps
}
export function fresh(before:ActivityMap,next:ActivityMap):Change|undefined{
  const a=before.archive,b=next.archive
  if(!!a!==!!b)return
  if(a&&b&&b.rows>a.rows&&b.newest&&a.newest!==b.newest)return {key:b.newest,archived:true}
  // Switching a remote neighbourhood can replace thousands of addresses
  // without a single change in the archive.
  if(a&&b&&(a.active!==b.active||a.rows===b.rows&&a.total===b.total&&a.shown!==b.shown))return
  let best=-Infinity,key=''
  for(const p of next.points){
    const q=before.byKey.get(p.key)
    if(q&&q.status===p.status&&q.title===p.title&&q.step===p.step&&q.detail===p.detail)continue
    if(!q&&a&&b&&a.total===b.total&&(p.kind==='intent'||p.kind==='event'))continue
    const score=(p.corrected?1e4:0)+(q?0:100)+(p===next.live?1000:0)+p.rank
    if(score>best){best=score;key=p.key}
  }
  if(key)return {key}
}
export function reading(s:Scene,focus?:string):Beat[] {
  const beats:Beat[]=[]
  const incoming=(i:number)=>s.incident[i]!.filter(e=>!e.context&&e.b===i)
  const outgoing=(i:number)=>s.incident[i]!.filter(e=>!e.context&&e.a===i)
  const by=(edges:Passage[],why:string)=>edges.find(e=>e.why===why)
  const add=(title:string,refs:(Passage|undefined)[],reverse=false)=>{
    const items=refs.filter((e):e is Passage=>!!e).slice(0,3)
    if(!items.length)return
    const nodes=[...new Set(items.flatMap(e=>reverse?[e.b,e.a]:[e.a,e.b]))]
    beats.push({title,nodes,edges:items.map(e=>s.edges.indexOf(e)),direction:reverse?-1:1,target:reverse?items[0]!.a:items[0]!.b})
  }
  const revised=(e:Passage)=>!e.context&&e.effect==='revision'&&s.nodes[e.b]!.state==='revised'
  const fork=(e:Passage)=>!e.context&&e.effect==='counter'&&s.nodes[e.a]!.kind==='material'
  const ref=focus?s.byKey.get(focus):undefined
  if(focus&&!ref)return []
  const touches=(e:Passage)=>!ref||e.a===ref.i||e.b===ref.i
  const change=s.edges.find(e=>revised(e)&&(touches(e)||outgoing(e.a).some(touches)))
  if(change){
    add('从更正回看旧依据',[change],true)
    const lost=outgoing(change.a).filter(e=>e.effect==='withdrawn')
    for(const e of lost.slice(0,2)){
      const other=incoming(e.b).find(q=>q.why==='依据'&&q.a!==change.a)
      add(other?'一项撤回，另一项仍可用':'原判断失去依据',[e,other])
      const later=outgoing(e.b).filter(q=>q.effect==='withdrawn')
      add(later.length>1?'后续判断共同失据':'后续判断失据',later)
    }
    return beats
  }
  const counter=s.edges.find(e=>fork(e)&&(touches(e)||outgoing(e.a).some(touches)||incoming(e.a).some(touches)))
  if(counter){
    const run=by(incoming(counter.a),'实践产出')
    const method=run&&by(incoming(run.a),'依此实践')
    if(method){
      const refs=incoming(method.a)
      add('做法的原有依据',[by(refs,'观察材料'),by(refs,'依据意图')])
      add('用这项做法实际执行',[method])
    }
    add('执行取得这份材料',[run])
    const kept=outgoing(counter.a).find(e=>e.why==='观察材料'&&e.b!==counter.b&&s.nodes[e.b]!.state==='normal')
    add(kept?'同一材料，反例与观察并存':'用这份材料检验原判断',[counter,kept])
    return beats
  }
  // An opportunity is not itself a decision. A decision need not revise
  // anything. Only combine a version with a decision that actually cites it.
  const decision=s.edges.find(e=>!e.context&&e.why==='作出决定'&&(touches(e)||incoming(e.b).some(touches)||
    outgoing(e.b).some(touches)||incoming(e.a).some(touches)))
  if(decision){
    const cause=incoming(decision.a),event=by(cause,'触发思考'),revisit=by(cause,'触发复查')
    if(event)add('收到事项的实际反馈',[by(incoming(event.a),'事项反馈')])
    if(revisit){
      const rows=incoming(revisit.a)
      add('对照复查约定与候选事件',[by(rows,'安排复查'),by(rows,'候选事件')])
    }
    add('引出思考机会',cause)
    const prior=by(incoming(decision.b),'审视意图')
    add(prior?'对照原意图作出决定':'记录作出的决定',[decision,prior])
    const update=by(outgoing(decision.b),'据决定更新')
    if(update)add('据决定更新意图',[update,incoming(update.b).find(e=>e.effect==='revision'&&e.a===prior?.a)])
    return beats
  }
  const item:Mark|undefined=ref??s.nodes.find(p=>p.before&&p.after)??s.nodes.find(p=>p.before||p.after)
  if(!item)return beats
  const sources=incoming(item.i),uses=outgoing(item.i)
  // At a join look back to the other uses of a shared premise. This is
  // often the only way a second autonomous intention enters the close view.
  if(!uses.length&&sources.length){
    const shared=sources.find(e=>s.nodes[e.a]!.after>1)
    if(shared){
      add('回查共同依据',[shared],true)
      add('这项依据也用于别处',[shared,...outgoing(shared.a).filter(e=>e.b!==item.i)])
    }
  }
  if(sources.length>1&&sources.every(e=>e.why==='依据观察'))add('合看各处观察',sources)
  else if(sources.length)add(reason(sources),sources)
  if(uses.length)add(reason(uses),uses)
  function reason(refs:Passage[]){return [...new Set(refs.slice(0,3).map(e=>e.effect==='withdrawn'?'原有依据失效':e.why))].join('、')}
  if(!beats.length&&ref)beats.push({title:'该条没有已知的直接引用',nodes:[item.i],edges:[],direction:1,target:item.i})
  return beats
}
