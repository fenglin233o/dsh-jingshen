import type { State } from './panel-state.ts'
import type { MotionPage } from './motion-history.ts'
import type { TurnReference } from './continuity.ts'

export type Kind = 'session' | 'live' | 'goal' | 'step' | 'tool' | 'intent' | 'task' | 'memory' | 'file' | 'change' | 'receipt' | 'orientation' | 'reflection' | 'log' | 'exchange' | 'frame' | 'evidence' | 'claim' | 'check' | 'result' | 'material' | 'run' | 'event' | 'opportunity' | 'revisit' | 'decision'
type Origin = Pick<TurnReference, 'sessionId' | 'startSeq'> & Partial<Pick<TurnReference, 'throughSeq'>>
// Only classify an effect that the cited record establishes. A new version
// by itself says nothing about whether an earlier judgment lost its basis.
export type Effect = 'revision' | 'preserve' | 'counter' | 'conflict' | 'withdrawn' | 'limited' | 'pending' | 'rejected' | 'support'
type Reference = { key: string; why: string; context?:boolean; effect?:Effect }
export type Point = {
  key: string; kind: Kind; id: string; title: string; short?: string; detail?: string; status?: string
  at?: string; session?: string; origin?: Origin; task?: string; change?: string; refs?: Reference[]
  rank: number; time?:number; meta?: string; step?: string; missing?: number; text?: string; search?: string; corrected?:boolean
}
export type Edge = Omit<Reference, 'key'> & { from: string; to: string }
const ref = (key: string, why: string, effect?:Effect):Reference => ({ key, why, ...(effect && {effect}) })
const belongs = (key:string, why:string) => ({ key, why, context:true })
const valid = (v?: number) => Number.isSafeInteger(v) && v! >= 0
const timestamp = (at?: string) => at ? Date.parse(at) || 0 : 0
const tools: Record<string, string> = {
  read: '读取文件', write: '写入文件', edit: '编辑文件', bash: '执行命令', present: '交付文件',
  jingshen_read: '查阅记录', jingshen_memory: '记录记忆', jingshen_pursue: '更新目标',
  jingshen_intent: '更新意图', jingshen_change: '自身改动', jingshen_report: '报告进展',
}
const toolName = (name: string) => Object.hasOwn(tools, name) ? tools[name]! : name
const toolStatus = (status?: string) => status === 'error' ? '失败' : status === 'returned' ? '已返回' : status === 'pending' ? '执行中' : '状态待确认'

const intentKey = (id: string, rev = 1) => 'intent:' + rev + '/' + id
// These records store a session address even when no exact turn was saved.
// A task's executor is not necessarily the source of its individual claims.
const addressed = new Set<Kind>(['intent','memory','reflection','change','file','event','revisit','opportunity'])
// Append-only activity rows can be shared between successive views. A weak
// cache cannot retain a row after the reader discards its page.
const logs = new WeakMap<MotionPage['activity'][number],Point>()
// References always name an earlier condition, source or document; an edge
// must also resolve to an actual row. Turn membership is a separate index.
function records(state: State, pages: MotionPage[]) {
  const rows = new Map<string, Point>()
  const add = (p: Omit<Point, 'key'>) => {
    if (typeof p.title !== 'string' || !p.title || !p.id) return
    const key = p.kind + ':' + p.id
    if (!rows.has(key)) rows.set(key, { ...p, key })
  }
  const log = (a:MotionPage['activity'][number]) => {
    if (!a.id || !a.summary) return
    let p = logs.get(a)
    if (!p) {
      p={key:'log:'+a.id,kind:'log',id:a.id,at:a.at,title:a.summary,detail:a.reason,session:a.sessionId,
        meta:a.kind,rank:0,time:timestamp(a.at)}
      logs.set(a,p)
    }
    // Cached log objects can outlive a session registration. Attach membership
    // on this snapshot only, never infer a task or exchange from a shared title.
    if (!rows.has(p.key)) {
      const session=a.sessionId && rows.get('session:'+a.sessionId)
      rows.set(p.key,session ? {...p,refs:[belongs(session.key,'关联会话')]} : p)
    }
  }
  const main = state.mainId
  const p = state.pursuit, w = state.working
  const registered = new Set(state.sessions?.map(s=>s.id).filter(id=>id!==main))
  const sessions = new Set(state.sessions?.filter(s => s.status === 'running').map(s => s.id))
  const active = !!p && ['planning','working','reviewing','recovering','waiting','paused','choice'].includes(p.phase)
  const sameGoal = !!p && !!w && p.sessionId === main && valid(w.startSeq) && w.startSeq === p.lastTurnStart
    && (!w.ownerMessageId || w.ownerMessageId === p.ownerMessageId)
  const executing = state.autonomy?.state === 'running'
  const current = w && valid(w.startSeq) ? { sessionId: main, startSeq: w.startSeq! } : undefined
  const liveId = main + '/' + (current?.startSeq ?? 'live')
  const running = state.sessions?.find(s => s.id === main && s.status === 'running')
  if ((w || running) && !sameGoal) {
    add({ kind: 'live', id: liveId, session: main, origin: current, title: w?.question || '主会话',
      status: executing ? '正在处理' : undefined, rank: 100,
      step: w?.tool ? '#' + w.seq + '  ' + w.tool + ' · ' + toolStatus(w.status) : undefined })
  }
  if (p) {
    const goal = 'goal:' + p.id
    const origin = { sessionId: p.sessionId, startSeq: p.startSeq }
    add({ kind: 'goal', id: p.id, session: p.sessionId, origin, at: p.updatedAt, status: p.phase, title: p.goal,
      detail: p.reason, step: p.next, rank: active ? (w && !sameGoal ? 87 : 99) : 55 })
    if (p.next && active) add({ kind: 'step', id: p.id, session: p.sessionId, at: p.updatedAt, status: '计划',
      title: p.next, rank: 83, refs: [ref(goal, '计划')] })
    for (const o of p.observed) {
      add({ kind: 'tool', id: p.sessionId + '/' + o.throughSeq, title: toolName(o.name) + ' #' + o.throughSeq, session: p.sessionId,
        origin: { sessionId: p.sessionId, startSeq: o.startSeq, throughSeq: o.throughSeq },
        status: toolStatus(o.status), meta: '#' + o.throughSeq + '  ' + o.name,
        refs: [ref(goal, p.reviewed?.includes(o.throughSeq) ? '复核引用' : '执行回执')],
        rank: o === p.observed.at(-1) && active ? 84 : 24 })
    }
  }
  if (w?.tool && valid(w.seq) && !p?.observed.some(r => p.sessionId === main && r.throughSeq === w.seq)) {
    add({ kind: 'tool', id: main + '/' + w.seq, session: main, origin: current, title: toolName(w.tool),
      status: toolStatus(w.status), meta: '#' + w.seq + '  ' + w.tool, rank: 89,
      refs: sameGoal ? [ref('goal:' + p!.id, '当前工具')] : [ref('live:' + liveId, '正在调用')] })
  }
  const revisions = new Map<string,NonNullable<State['decisions']>[number]>()
  for (const d of state.decisions ?? []) if (d.intentId && d.intentRevision && (d.intentState || d.revisit) && d.dispatchId) {
    revisions.set(intentKey(d.intentId,d.intentRevision+1),d)
  }
  const intent = (i: NonNullable<State['intentions']>[number], historical = false) => {
    const origin = (i.updatedBy ?? i.source)?.turn
    const revision = i.revision ?? 1
    const refs = (i.eventIds ?? []).map(id => ref('event:' + id, '依据观察'))
    const decision = revisions.get(intentKey(i.id,revision))
    if (decision && i.updatedBy?.kind==='self' && i.updatedBy.reference===decision.dispatchId)
      refs.push(ref('decision:'+decision.id,'据决定更新'))
    if (revision > 1) refs.push(ref(intentKey(i.id, revision - 1), '意图修订','revision'))
    add({ kind: 'intent', id: revision + '/' + i.id, title: i.title, refs, meta:'意图第 ' + revision + ' 版', at: i.updatedAt, origin, session: i.sessionId, detail: i.reason,
      status: i.question ? '等待决定' : i.state, step: i.question, rank: historical ? 15 : i.question ? 94 : i.state === 'open' ? 73 : i.state === 'waiting' ? 42 : 21 })
  }
  for (const i of state.intentions ?? []) intent(i)
  for (const t of state.tasks) {
    const live = !t.ended && sessions.has(t.sessionId)
    if (live) sessions.delete(t.sessionId)
    const needs = !!t.attention && !t.ended
    const source = t.experience?.latestSource
    const refs: Reference[] = []
    if (source?.kind === 'self' && source.intent && valid(source.intent.revision))
      refs.push(ref(intentKey(source.intent.id, source.intent.revision), '依据意图'))
    if (source?.sessionId && registered.has(source.sessionId) && source.sessionId!==t.sessionId)
      refs.push(belongs('session:'+source.sessionId,'来源会话'))
    if (t.experience?.parentTicketId) refs.push(ref('task:' + t.experience.parentTicketId, '上级事项'))
    const x = t.experience, prefix = t.id + '/'
    const evidence = (ids: string[]) => ids.map(id => ref('evidence:' + prefix + id, '证据'))
    const claimKey = (id: string) => 'claim:' + prefix + id
    for (const e of x?.evidence ?? []) {
      const basis = e.source?.kind==='self' && e.source.intent
      add({ kind:'evidence', task:t.id, id:prefix + e.id, at:e.at, title:e.content, meta:e.reference,
        origin:e.source?.turn, session:t.sessionId, rank:20, refs:[
          belongs('task:'+t.id,'事项材料'),
          ...(!e.source?.turn && e.source?.sessionId && registered.has(e.source.sessionId) ? [belongs('session:'+e.source.sessionId,'来源会话')] : []),
          ...(basis ? [ref(intentKey(basis.id,basis.revision),'委托意图')] : [])] })
    }
    for (const f of x?.frames ?? []) {
      const transition = f.transition
      const inputs = f.claims.map(c => transition?.preserved.includes(c.id)
        ? ref(claimKey(c.id),'保留判断','preserve') : ref(claimKey(c.id),'形成判断'))
      if (transition) {
        inputs.push(ref('check:' + prefix + transition.examination, '经过检验'))
        for (const id of transition.negated) inputs.push(ref(claimKey(id), '否定判断','counter'))
      }
      for (const c of f.claims) add({ kind:'claim', id:prefix + c.id, task:t.id, title:c.statement, at:f.at, session:t.sessionId,
        rank:c.insteadOf ? 53 : 28, refs:[...evidence(c.evidenceIds), ...c.insteadOf ? [ref(claimKey(c.insteadOf),'改写判断','revision')] : []] })
      add({ kind:'frame', id:prefix + f.number, task:t.id, title:f.object, at:f.at, session:t.sessionId, refs:inputs,
        detail:transition?.reason, meta:'第 ' + f.number + ' 版 · ' + f.limits, rank:transition ? 71 : 35 })
    }
    for (const e of x?.examinations ?? []) {
      const checks = [...e.checks,...e.contradictions,...e.criterionContradictions ?? []]
      add({ kind:'check', id:prefix + e.id, at:e.at, task:t.id, title:'检验第 ' + e.frame + ' 版', session:t.sessionId, rank:32,
        detail:checks.map(c=>c.reason).join('；'), refs:[ref('frame:' + prefix + e.frame, '检验对象'), ...evidence(checks.flatMap(c=>c.evidenceIds)),
          ...e.contradictions.map(c=>ref(claimKey(c.claimId),'检验反例','counter'))] })
    }
    for (const [i,r] of (x?.results ?? []).entries()) add({ kind:'result', id:prefix + i, title:r.text, detail:r.check,
      task:t.id, at:r.at, session:t.sessionId, origin:r.turn, rank:52,
      refs:[belongs('task:'+t.id,'事项成果'),...evidence(r.evidenceIds),...r.frame ? [ref('frame:' + prefix + r.frame, '据此完成')] : []] })
    const last = t.assignments.at(-1)
    add({ kind: 'task', id: t.id, task: t.id, at: t.updatedAt, session: t.sessionId, title: t.title, refs, origin: source?.turn,
      step: t.attention?.question, detail: t.ended?.reason ?? last?.report?.summary,
      status: needs ? '等待决定' : live ? 'running' : t.ended?.outcome ?? last?.report?.state ?? last?.state,
      rank: needs ? 95 : live ? 92 : t.ended ? 28 : 56 })
  }
  // Keep a stable address while a registered session starts and stops.
  for (const s of state.sessions ?? []) if (s.id !== main) {
    add({kind:'session',id:s.id,session:s.id,at:s.createdAt,title:s.title || '未命名会话',detail:s.reason,status:s.status,
      meta:[s.model,s.effort].filter(Boolean).join(' · '),rank:sessions.has(s.id)?91:13})
  }
  const methods = new Map(state.methods?.map(m=>[m.memoryId,m]))
  // The projection reports validity for the *whole* judgment. Test each
  // premise at its own address so a second, intact basis stays intact.
  const memories = new Map<string,State['memories'][number]>()
  const successors = new Map<string,string>()
  for (const m of state.memories) {
    if (m.state==='forgotten') continue
    memories.set(m.id,m)
    for (const h of m.history ?? []) if (h.action==='supersede' && h.replacementId) successors.set(m.id,h.replacementId)
  }
  for (const m of memories.values()) {
    const ground = m.meaning
    const refs = ground?.basis.map(id => {
      const prior = memories.get(id)
      const inactive = prior?.state==='superseded' || prior?.state==='rejected' || prior?.state==='proposed'
      if (inactive || prior?.meaning?.usable===false)
        return ref('memory:'+id,'原有依据',!inactive && prior?.meaning?.restrictedBy ? 'limited' : 'withdrawn')
      return ref('memory:'+id,'依据')
    }) ?? []
    if (m.ticketId) {
      refs.push(ref('task:' + m.ticketId, '来源事项'))
      if (m.claimId) refs.push(ref('claim:' + m.ticketId + '/' + m.claimId, '记下判断',
        ground?.blockedBy?.includes(m.claimId) ? 'withdrawn' : undefined))
      for (const id of m.evidenceIds ?? []) refs.push(ref('evidence:' + m.ticketId + '/' + id, '引用证据'))
    }
    const method = methods.get(m.id)
    if (method?.intent) refs.push(ref(intentKey(method.intent.id,method.intent.revision),'依据意图'))
    if (method?.changeId) refs.push(ref('change:'+method.changeId,'沿用已验证改动'))
    // An inherited restriction is not a second experiment on the dependent
    // judgment. Only the actual subject receives the observation edges.
    const cases = ground?.cases ?? []
    if (!ground?.restrictedBy || ground.restrictedBy===m.id) {
      for (const c of cases) for (const id of c.materialIds) refs.push(c.outcome==='met'
        ? ref('material:'+id,'检验支持','support') : c.outcome==='counter'
          ? ref('material:'+id,'检验反例','counter') : ref('material:'+id,'检验有分歧','conflict'))
    }
    // Resolve the more specific role first if a finding was also saved as
    // an observation. One material still has just one endpoint here.
    for (const id of ground?.findings ?? []) refs.push(ref('material:' + id, '检验发现',
      ground?.blockedBy?.includes(id) ? 'withdrawn' : undefined))
    for (const id of ground?.materials ?? []) refs.push(ref('material:' + id, '观察材料'))
    if (m.replaces) {
      const prior = 'memory:' + m.replaces
      const supersededBy = successors.get(m.replaces)
      if (m.state==='proposed') refs.push(ref(prior,'拟修订','pending'))
      else if (m.state==='rejected') refs.push(ref(prior,'修订未接纳','rejected'))
      else if (supersededBy && supersededBy!==m.id) {
        const correction = memories.get(supersededBy)
        const proposal = correction?.provenance?.kind==='owner' && correction.replaces===m.id && successors.get(m.id)===supersededBy
        refs.push(ref(prior,proposal ? '曾拟修订' : '修订待核实','pending'))
      } else refs.push(ref(prior,'修订','revision'))
    }
    add({ kind: 'memory', id: m.id, title: m.statement, short: m.provenance?.kind==='owner' ? undefined : m.meaning?.name, detail: m.history?.at(-1)?.reason || m.provenance?.reason,
      search:[m.meaning?.name,m.limits,m.provenance?.reason].filter(Boolean).join(' '),
      text:cases.length ? (ground?.restrictedBy && ground.restrictedBy!==m.id ? '所依据的判断受到限制\n':'') +
        cases.map(c=>c.condition+' · '+(c.outcome==='met'?'得到支持':c.outcome==='counter'?'出现反例':'检验有分歧')).join('\n') : undefined,
      status: ground?.usable === false && ['active','accepted'].includes(m.state) ? ground.restrictedBy ? '适用范围受限' : '依据失效' : m.state,
      meta:m.history?.map(h => ({ record:'记录', correct:'本人纠正', accept:'本人接纳', reject:'未接纳', forget:'遗忘', supersede:'被修订' }[h.action])).join(' → '),
      at: m.createdAt ?? m.updatedAt, session: m.provenance?.sessionId, origin: m.provenance?.turn, task: m.ticketId,
      refs, corrected:m.provenance?.kind==='owner' && !!m.replaces, rank: m.provenance?.kind==='owner' ? 74 : m.replaces ? 57 : 36 })
  }
  // Correcting a proposal supersedes both the proposal and the original.
  // Only the proposal is in replacement.replaces. The journal names both.
  for (const [id,next] of successors) {
    const replacement = rows.get('memory:'+next)
    if (replacement && memories.get(next)?.replaces!==id) replacement.refs!.push(ref('memory:'+id,'修订','revision'))
  }
  for (const r of state.reflections ?? []) add({ kind: 'reflection', id: r.id, title: r.new, at: r.at, task: r.ticketId,
    session: r.provenance?.sessionId, origin: r.provenance?.turn, detail: r.reason,
    meta: r.previous && '此前 · ' + r.previous, refs: r.ticketId ? [ref('task:' + r.ticketId, '来源事项'),...(r.evidenceIds ?? []).map(id=>ref('evidence:' + r.ticketId + '/' + id, '引用证据'))] : [], rank: 46 })
  const outlook = (o: State['orientation']) => {
    if (o?.revision) add({ kind: 'orientation', id: String(o.revision), title: o.outlook, at: o.at,
    detail: o.reason, session: o.source?.sessionId, origin: o.source, rank: 62,
    meta:'共同理解第 ' + o.revision + ' 版', refs:o.revision > 1 ? [ref('orientation:'+(o.revision-1), '理解修订','revision')] : [] })
  }
  outlook(state.orientation)
  const file = (d: NonNullable<State['deliveries']>[number]) => add({ kind: 'file', id: d.id, at: d.at, title: d.names[0]!,
    short: d.names.length > 1 ? d.names.length + ' 个文件' : undefined, session: d.sessionId, status: 'ready',
    origin: valid(d.startSeq) ? { sessionId: d.sessionId, startSeq: d.startSeq!, throughSeq: Number(d.id) } : undefined,
    detail: d.names.join('  ·  '), meta: '交付回执 #' + d.id, rank: 61 })
  for (const d of state.deliveries ?? []) file(d)
  for (const c of state.changes ?? []) add({ kind: 'change', id: c.id, change: c.id, origin:c.origin, title: c.summary, at: c.updatedAt ?? c.at,
    detail: c.reason, text:c.history?.map(h=>h.at+' · '+h.event).join('\n'), session: c.sessionId, status: c.status, rank: 64,
    refs: c.parentId ? [ref('change:' + c.parentId, '承接候选')] : [] })
  for (const r of state.activation?.receipts ?? []) add({ kind: 'receipt', id: r.id, title: '加载回执', short:r.status==='runtime-loaded'?'已加载':'加载回执', change: r.changeId,
    at: r.updatedAt, status: r.status, detail: r.error || r.loadedAt, refs: [ref('change:' + r.changeId, '加载回执')], rank: 47 })
  for (const a of state.activity ?? []) log(a)
  for (const o of state.opportunities ?? []) add({ kind:'opportunity', id:o.id, session:o.sessionId, title:o.reason, at:o.createdAt,
    detail:o.resolution, status:o.state, rank:22, refs:o.revisitIds.map(id=>ref('revisit:'+id,'触发复查')) })
  for (const r of state.revisits ?? []) {
    add({ kind:'revisit', id:r.id, session:r.sessionId, title:r.condition?.description || r.reason, origin:r.source?.turn,
      at:r.createdAt, detail:r.resolution, rank:32, status:r.state, refs:[ref(intentKey(r.intentId,r.intentRevision),'安排复查'),
        ...r.matchedEventId ? [ref('event:'+r.matchedEventId,'候选事件')] : []] })
    // The opportunity keeps only the latest context window. Earlier fired
    // revisits still identify it individually in their own records.
    const opportunity = r.opportunityId && rows.get('opportunity:'+r.opportunityId)
    if (opportunity && opportunity.session===r.sessionId) opportunity.refs!.push(ref('revisit:'+r.id,'触发复查'))
  }
  for (const d of state.decisions ?? []) add({ kind:'decision', id:d.id, title:d.reason, session:d.turn?.sessionId, origin:d.turn, at:d.at, rank:42,
    status:d.decision, short:({act:'行动',defer:'推迟',inquire:'询问',learn:'学习',refrain:'不行动'})[d.decision], refs:[ref('opportunity:'+d.opportunityId,'作出决定'),
      ...(d.intentId && d.intentRevision ? [ref(intentKey(d.intentId,d.intentRevision),'审视意图')] : [])] })
  const produced = new Map<string,string>()
  for (const batch of pages) {
    for (const i of batch.intents) intent({ ...i, title:i.statement }, true)
    for (const o of batch.outlooks) outlook(o)
    for (const d of batch.files) file(d)
    for (const e of batch.exchanges) add({ kind:'exchange', id:e.sessionId+'/'+e.startSeq, title:e.request || e.reply || '会话回合', session:e.sessionId,
      at:e.at, origin:e, detail:e.reply, meta:'对话摘录', rank:17 })
    for (const a of batch.activity) log(a)
    for (const m of batch.materials) add({ kind:'material', id:m.id, title:m.tool ? toolName(m.tool) : m.layer === 'vision' ? '视觉观察' : '材料',
      origin:m.turn, at:m.at, session:m.turn?.sessionId, meta:m.tool, status:m.outcome, rank:15 })
    for (const r of batch.runs) {
      const refs = [ref('memory:'+r.memoryId,'依此实践')]
      add({ kind:'run', id:r.id, at:r.at, title:r.reason, origin:r.source, session:r.source?.sessionId, status:r.state, rank:39, refs })
      for (const id of r.materials) produced.set(id,r.id)
    }
    for (const e of batch.observations) {
      const activation = e.kind==='activation-loaded' && e.source?.kind==='system' && e.id==='activation-loaded:'+e.source.reference
      const receipt = activation ? rows.get('receipt:'+e.source.reference) : undefined
      const confirmed = receipt?.status==='runtime-loaded' && e.sessionId===main
      const refs = confirmed ? [ref(receipt!.key,'启动通知')] : []
      const feedback = e.sessionId===main && e.source?.kind==='system' && e.id==='task-result:'+e.source.reference &&
        (e.kind==='task-result' || e.kind==='task-status') && e.ticketId
      if (feedback) refs.push(ref('task:'+feedback,e.kind==='task-result'?'事项反馈':'事项通知'))
      if (e.visual && e.kind==='native-vision' && e.sessionId===main && e.source?.kind==='self')
        refs.push(ref('material:'+e.id,'视觉观察'))
      add({ kind:'event', id:e.id, at:e.at, title:e.summary, detail:e.reason, session:e.sessionId, rank:confirmed ? 74 : 19,
        origin:e.source?.turn, task:feedback || undefined, short:confirmed ? '观察到加载' : undefined, refs })
      const opportunity = e.opportunityId && rows.get('opportunity:'+e.opportunityId)
      if (opportunity && opportunity.session===e.sessionId && e.disposition==='queued') {
        opportunity.refs!.push(ref('event:'+e.id,'触发思考'))
        opportunity.short='思考机会'
      }
    }
  }
  for (const [id,run] of produced) {
    const m = rows.get('material:'+id)
    if (m) (m.refs ??= []).push(ref('run:'+run,'实践产出'))
  }
  // A source turn can be inspected as a document. Membership is never
  // promoted to evidence or to a dependency between two of its records.
  for (const p of rows.values()) {
    const session=p.kind==='task' ? p.session : p.origin?.sessionId ?? (addressed.has(p.kind) ? p.session : undefined)
    if (session && session!==main) {
      const owner=rows.get('session:'+session)
      if(owner && owner!==p) (p.refs ??= []).push(belongs(owner.key,p.kind==='task' ? '执行会话' : p.origin ? '来源会话' : '所属会话'))
    }
    if (!p.origin) continue
    const turn = turnOf(p)
    const exchange = turn && rows.get('exchange:'+turn)
    if (exchange && exchange!==p && turnOf(exchange)===turn && p.origin!.throughSeq!==undefined &&
        p.origin!.throughSeq <= exchange.origin!.throughSeq!) {
      (p.refs ??= []).push(belongs(exchange.key,'记录于此回合'))
    }
  }
  return rows
}
export const turnOf = ({ origin:o }: Point) => o?.sessionId && valid(o.startSeq) &&
  (o.throughSeq === undefined || valid(o.throughSeq) && o.throughSeq >= o.startSeq) ? o.sessionId+'/'+o.startSeq : undefined

export function activityMap(state: State, pages: MotionPage[] = []) {
  const byKey = records(state, pages)
  const points = [...byKey.values()]
  const inputs = new Map<string, Edge[]>(), outputs = new Map<string, Edge[]>(), turns = new Map<string, Point[]>()
  const collect = <T>(index:Map<string,T[]>, key:string, value:T) => {
    const bucket = index.get(key)
    if (bucket) bucket.push(value)
    else index.set(key, [value])
  }
  for (const p of points) {
    if (p.kind==='log' && !p.refs) continue
    p.time=timestamp(p.at)
    const turn = turnOf(p)
    if (turn) collect(turns, turn, p)
    if (!p.refs?.length) continue
    const seen = new Set<string>()
    for (const r of p.refs ?? []) {
      if (seen.has(r.key)) continue
      seen.add(r.key)
      if (p.key === r.key || !byKey.has(r.key)) { p.missing = (p.missing ?? 0)+1; continue }
      const edge = { from:r.key, to:p.key, why:r.why, ...(r.context && {context:true}), ...(r.effect && {effect:r.effect}) }
      collect(inputs,p.key,edge); collect(outputs,r.key,edge)
    }
  }
  const live = points.filter(p => p.rank >= 90).sort((a,b)=>b.rank-a.rank)[0]
  const activeTurn = live && turnOf(live)
  const degrees = (key:string) => (inputs.get(key)?.length ?? 0)+(outputs.get(key)?.length ?? 0)
  points.sort((a,b)=>b.time!-a.time! || a.key.localeCompare(b.key))
  const ranked=points.filter(p=>p.kind!=='log')
  // A prior version and a later version do not by themselves establish
  // that the intermediate version brought separate observations together.
  const substantial = (e:Edge) => !e.context && e.effect!=='revision' && e.effect!=='withdrawn' && e.effect!=='pending' && e.effect!=='rejected'
  const score = new Map(ranked.map((p,i) => {
    const before = inputs.get(p.key)?.filter(substantial).length ?? 0
    const after = outputs.get(p.key)?.filter(substantial).length ?? 0
    const task = (p.kind==='goal' || p.kind==='task' || p.kind==='intent') && p.rank>=90
    const context = p===live || activeTurn && turnOf(p) === activeTurn
    // A confluence or a split matters even without an opposite endpoint.
    // Give an owner's actual correction a recency boost, never a permanent
    // priority over an ongoing task or a decision requiring attention.
    const joining = before && after ? 78 : before>1 || after>1 ? 60 : 0
    const historic = p.status==='superseded' || p.status==='rejected' || p.status==='依据失效'
    const recent = (p.corrected && p.status==='accepted' ? 172 : 50)/(1+i/8)
    return [p.key,(historic ? -104 : 0) + (task ? 500 : context ? 310 : 0) + joining + Math.min(5,before+after)*16 + p.rank + recent]
  }))
  ranked.sort((a,b)=>score.get(b.key)!-score.get(a.key)!)
  // Partition the whole archive once. Each connected component has a real
  // pivot. Isolated records are grouped for browsing only, never linked.
  const visited = new Set<string>()
  const groups: { head:Point; members:Point[]; independent:boolean }[] = []
  const isolated:Point[] = points.filter(p=>!degrees(p.key))
  for (const head of ranked) {
    if (visited.has(head.key)) continue
    if (!degrees(head.key)) continue
    const members = [head]
    visited.add(head.key)
    for (const p of members) {
      const include = (key:string) => {
        if (visited.has(key)) return
        visited.add(key); members.push(byKey.get(key)!)
      }
      for (const e of inputs.get(p.key) ?? []) include(e.from)
      for (const e of outputs.get(p.key) ?? []) include(e.to)
    }
    groups.push({ head, members, independent:false })
  }
  if (isolated.length) groups.push({head:isolated[0]!,members:isolated,independent:true})
  const primary = ranked.find(p=>p.rank>0)
  return { points, byKey, inputs, outputs, turns, groups, live, primary, degrees }
}
export type ActivityMap = ReturnType<typeof activityMap>
