import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { State, Original, PanelLocation } from './panel-state.ts'
import { useAtlas, useAtlasSearch } from './use-atlas.ts'
import type { AtlasReader,HistoryMap as ActivityMap } from './history-atlas.ts'
import { MotionFeed, type ReadMotion, type Progress } from './motion-feed.ts'
import { SpatialView,type Snapshot } from './spatial-view.tsx'
import { activityMap, turnOf, type Kind, type Point } from './activity-map.ts'
import { localReading, relation } from './activity-layout.ts'

const kinds: Record<Kind, string> = {
  session:'会话',live:'请求', goal:'目标', step:'下一步', tool:'工具', task:'事项', intent:'意图', file:'交付', memory:'记忆',
  change:'自身改动', receipt:'加载', orientation:'理解', reflection:'反思', log:'运行记录', exchange:'对话',
  frame:'理解版本', evidence:'证据', claim:'判断', check:'检验', result:'结果', material:'实测材料', run:'实践',
  event:'观察', opportunity:'思考机会', decision:'决定', revisit:'复查',
}
const phaseName: Record<string, string> = {
  stored:'已保存', pending:"待处理", fired:"已触发", stale:"已失效", settled:"已处理", expired:"已过期", started:"已开始", halted:"已中止", finished:"已结束", unavailable:"不可用", act:"行动", defer:"推迟", inquire:"询问", learn:"学习", refrain:"不行动", retry:"待重试", dispatching:"正在转交", awaiting_decision:"待判断",
  planning: '正在规划', working: '正在执行', reviewing: '正在复核', recovering: '正在恢复', waiting: '等待条件',
  paused: '已暂停', choice: '等待决定', blocked: '遇到阻碍', done: '已完成', stopped: '已停止', limit: '达到上限', failed: '失败',
  open: '待推进', cancelled: '已取消', completed: '已完成',  progress: '推进中', ready: '已交付',
  running: '进行中', dropped: '已结束', active: '已保留', proposed: '待接纳', rejected: '未接纳', accepted: '已确认', superseded: '已修订',
  'runtime-loaded': '已加载', 'restart-required': '待重启', applied: '文件已应用', verified: '已验证', 'rolled-back': '已回退',
  requested: '等待加载', restarting: '正在重启', booting: '正在启动', candidate: '候选', 'checkpoint-failed': '备份失败',
  verifying: '验证中', 'verification-failed': '验证失败', applying: '应用中', 'apply-failed': '应用失败',
  'rolling-back': '回退中', 'rollback-conflict': '回退冲突', 'rollback-failed': '回退失败',
}
const label = (name?: string) => name && (Object.hasOwn(phaseName,name) ? phaseName[name] : name)
const dateFormat=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const time=(at:string)=>Number.isFinite(Date.parse(at))?dateFormat.format(new Date(at)):'时间未记录'
// An authenticated task-result event can carry a transport envelope in its
// summary. Show the actual result in public-facing captions and lists. The
// untouched payload remains available on request in the owner's evidence.
function wording(p:Point) {
  if(p.kind!=='event'||!p.task||!p.title.trimStart().startsWith('{'))return p.title
  try{
    const summary=JSON.parse(p.title)
    if(typeof summary.result==='string'&&summary.result.trim())return summary.result
  }catch{ /* Some summaries were truncated before being recorded. */ }
  return '事项反馈'
}
const title = (p:Point) => p.short || wording(p)
type Props = {
  location?:PanelLocation; state:State; open(id:string):void; busy:boolean; refresh?:ReactNode
  original(target:Original,follow:(target:Original)=>void):ReactNode; feedback?:string; clearFeedback():void
  read:ReadMotion; atlas?:AtlasReader; expired():void
}

function RecordList({items, choose, tag}:{items:Point[]; choose(p:Point):void; tag?:(p:Point)=>string}) {
  const [n, setN] = useState(30)
  return <>{items.slice(0,n).map(p=><button key={p.key} className="sp-jump" data-kind={p.kind} onClick={()=>choose(p)}>
    <small>{tag?.(p) ?? kinds[p.kind]}</small><span>{p.short && p.short+' · '}{wording(p)}
      {p.at && <time>{time(p.at)}</time>}</span><span aria-hidden="true">›</span>
  </button>)}
    {n<items.length && <button onClick={()=>setN(n+30)}>继续查看 · 余 {items.length-n} 条</button>}
  </>
}
function Archive({items, choose, index,state,atlas,expired}:{items:Point[]; choose(p:Point):void; index:{matches?:string[]}} &
    Pick<Props,'state'|'atlas'|'expired'>) {
  // The DSH shell can remount while a result is being tapped. Hand off at
  // most one screen of addresses, never the query or a copy of a record.
  const [resume,setResume]=useState(index.matches)
  const [search, setSearch] = useState('')
  const remote=useAtlasSearch(state,atlas,expired,search.trim(),resume)
  const filtered = useMemo(()=>{
    const word = search.trim().toLowerCase()
    const local=!word ? resume?items.filter(p=>resume.includes(p.key)):items : items.filter(p=>[p.title,p.detail,p.short,p.at,p.meta,p.text,p.id,p.key,p.step,p.search,p.status && label(p.status),kinds[p.kind],
      p.kind==='task'?'事情':p.kind==='log'?'活动':p.kind==='exchange'?'会话':undefined,
      ...(p.refs ?? []).map(r=>r.why)].some(x=>x?.toLowerCase().includes(word)))
    if(!remote.items.length)return local
    const seen=new Set(local.map(p=>p.key))
    const remoteHits=remote.items.filter(p=>!seen.has(p.key))
    // Keep the page of remote matches reachable even if thousands of
    // records already in view match a common word.
    return word?[...remoteHits,...local]:[...local.slice(0,12),...remoteHits,...local.slice(12)]
  },[items,search,resume,remote.items])
  useLayoutEffect(()=>{
    if(resume) return
    const keys=search.trim()?filtered.slice(0,30).map(p=>p.key):undefined
    index.matches=keys?.length?keys:undefined
  },[index,search,filtered,resume])
  return <>
    <input type="search" placeholder="搜内容、类别或日期" aria-label="搜索历史" value={search} onChange={e=>{setResume(undefined);remote.reset();setSearch(e.target.value)}}/>
    {resume && <p>刚才定位的记录　<button onClick={()=>setResume(undefined)}>显示全部</button></p>}
    <p className="spirit-muted" role="status">{state.largeHistory?'当前结果 · ':''}{filtered.length} 条 · 仅含宿主留存的记录。不会还原已遗忘的内容和未记录的过程。持续委托只保留当前状态及已写入的日志。</p>
    {remote.waiting&&<p role="status">正在核对完整档案…</p>}
    {remote.failed&&<button onClick={remote.retry}>归并记录未读到，点此重试</button>}
    {!remote.waiting&&!remote.failed&&!filtered.length && <p>在已读历史中没有找到记录。</p>}
    <RecordList key={search} items={filtered} choose={choose}/>
    {remote.more&&<button onClick={remote.more}>下一页归并记录</button>}
  </>
}
function Evidence({ state, map, point: p, choose, open, follow, busy }: Props & { map: ActivityMap; point: Point; choose(p: Point): void; follow(target:Original):void }) {
  const g = p.kind === 'goal' ? state.pursuit : undefined
  const turn = turnOf(p)
  const context = [...map.inputs.get(p.key)??[],...map.outputs.get(p.key)??[]].filter(e=>e.context)
  const related = new Map(context.map(e=>[e.from===p.key?e.to:e.from,relation(e,e.to===p.key)]))
  return <div className="sp-evidence">
    <small>{kinds[p.kind]}　{label(p.status)}　{p.at && <time dateTime={p.at}>{time(p.at)}</time>}</small>
    <h3 className="spirit-prose">{wording(p)}</h3>
    {wording(p)!==p.title&&<details className="sp-archive"><summary>查看原始回执</summary><p>{p.title}</p></details>}
    {p.step && <p className="spirit-prose">{p.kind==='intent' && <strong>等待你的决定 · </strong>}{g && '下一步 · '}{p.step}</p>}
    {p.detail && <p className="spirit-prose">{p.detail}</p>}
    {p.meta && <p>{p.meta}</p>}
    {g && <>
      <p>已用 {g.steps} / {g.limit} 步　工具 {g.toolCalls}{g.toolLimit !== undefined && ' / ' + g.toolLimit} 次
        {g.readOnly ? '　仅限只读' : g.localOnly ? '　仅限本地工具' : ''}{g.followups > 0 && '　追加核查 ' + g.followups + ' 次'}</p>
      <p>期限 {time(g.expiresAt)}{g.until && '　复查 ' + time(g.until)}</p>
      {g.criteria.map((c,i) => <p key={i}>验收 {i+1}　{c}</p>)}
      {g.observed.map(o => <p key={o.throughSeq}>#{o.throughSeq}　{o.name} · {o.status === 'error' ? '失败' : '已返回'}</p>)}
    </>}
    {p.origin && Number.isSafeInteger(p.origin.startSeq) && p.origin.startSeq >= 0 && <p className="spirit-muted">
      {p.origin.sessionId === state.mainId ? '主会话' : state.sessions?.find(s => s.id === p.origin?.sessionId)?.title ?? '来源会话'} · 回合起点 #{p.origin.startSeq}{p.origin.throughSeq !== undefined && '　记录位置 #' + p.origin.throughSeq}</p>}
    <div className="spirit-actions">
      {p.session && state.sessions?.some(s=>s.id===p.session) && <button onClick={()=>follow({kind:'session',id:p.session!})}>查看会话资料</button>}
      {p.kind === 'memory' && <button onClick={() => follow({kind:'memory',id:p.id})}>查看记忆依据</button>}
      {p.task && state.tasks.some(t => t.id === p.task) && <button onClick={() => follow({kind:'task',id:p.task!})}>查看事情</button>}
      {p.change && state.changes?.some(c => c.id === p.change) && <button onClick={() => follow({kind:'change',id:p.change!})}>查看加载回执</button>}
      {p.origin && p.session!==p.origin.sessionId && <button disabled={busy} onClick={()=>open(p.origin!.sessionId)}>查看来源会话 ↗</button>}
      {p.kind==='intent' && p.step ? <button disabled={busy} onClick={()=>open(p.session ?? state.mainId)}>进入相关会话 ↗</button> :
        p.session && <button disabled={busy} onClick={() => open(p.session!)}>{p.session === state.mainId ? '回到主会话' : '查看会话'} ↗</button>}
    </div>
    {p.kind==='goal' && <p className="spirit-muted">委托只保留当前状态。过去的进度可在历史中查看留存的运行记录。</p>}
    {p.text && <p className="spirit-prose">{p.text}</p>}
    {!!p.missing && <p>有 {p.missing} 处引用未能核对，未画出对应关系。</p>}
    {(['inputs','outputs'] as const).map(dir=>{
      const input = dir==='inputs'
      const other = new Map((map[dir].get(p.key) ?? []).filter(e=>!e.context).map(e=>[input ? e.from : e.to,relation(e,input)]))
      return !!other.size && <div key={dir}><h4>{input ? '来自哪里' : '后来用于哪里'} · {other.size}</h4>
        <RecordList items={[...other.keys()].map(k=>map.byKey.get(k)!)} tag={item=>other.get(item.key)!} choose={choose}/></div>
    })}
    {map.degrees(p.key)===context.length && <p>{p.missing?'承接关系待核实。':'没有已记录的承接关系。'}</p>}
    {!!related.size && <div><h4>记录归属 · {related.size}</h4>
      <RecordList items={[...related.keys()].map(k=>map.byKey.get(k)!)} tag={item=>related.get(item.key)!} choose={choose}/></div>}
    {p.kind!=='exchange' && turn && (map.turns.get(turn)?.length ?? 0)>1 && <details className="sp-archive">
      <summary>同一回合另有 {map.turns.get(turn)!.length-1} 条 · 不代表因果</summary>
      <RecordList items={map.turns.get(turn)!.filter(q=>q!==p)} choose={choose}/>
    </details>}
  </div>
}

function useHistory({state,read,atlas,expired}:Props,selected?:string) {
  const [history,publish]=useState<Progress>({pages:[],phase:state.motionVersion?'loading':'ready'})
  const feed=useRef<MotionFeed>(undefined)
  useLayoutEffect(()=>{
    const reader=feed.current=new MotionFeed(state.reading,state.largeHistory?
      (cursor,signal,since,scope)=>read(cursor,signal,since,scope,true):read,publish,expired)
    return ()=>reader.close()
  },[state.mainId,state.reading,read,expired,state.largeHistory])
  useLayoutEffect(()=>{feed.current?.update(state.motionVersion)},[state.motionVersion,state.mainId,state.reading,read,expired,state.largeHistory])
  // Poll timestamps, token counters and playback status are not graph edits.
  const fingerprint=JSON.stringify([state.working,state.pursuit,state.sessions,state.activity,state.autonomy?.state,
    state.changes,state.intentions,state.orientation,state.decisions,state.revisits,state.opportunities,state.activation?.receipts,state.deliveries])
  const map=useMemo(()=>activityMap(state,history.pages),[state.tasks,state.memories,state.reflections,state.methods,fingerprint,history.pages])
  const view=useAtlas(state,map,history,atlas,expired,selected)
  return {...view,retry:history.phase==='failed'?()=>feed.current?.retry():view.retry}
}

function describe(map:ActivityMap,p:Point) {
  const inputs=map.inputs.get(p.key)??[], outputs=map.outputs.get(p.key)??[]
  const up=inputs.filter(e=>!e.context),down=outputs.filter(e=>!e.context)
  if(p.step && p.rank>=80) return p.step
  if (up.length || down.length) {
    const before=up.length>1?up.length+' 项依据':up[0] && relation(up[0],true)+' · '+title(map.byKey.get(up[0].from)!)
    const after=down.length>1?down.length+' 项后续':down[0] && relation(down[0],false)+' · '+title(map.byKey.get(down[0].to)!)
    return [before,after].filter(Boolean).join('　/　')
  }
  return p.missing?'有引用尚未核实':inputs.length || outputs.length?'仅有归属记录，承接关系未知':p.at?time(p.at)+' · 独立记录':'独立记录'
}

export function ActivityBoard(props:Props) {
  const {state,location}=props
  const previous=state.reading && state.reading===location?.activity?.scope ? location?.activity : undefined
  const index=useRef(previous?.index??{})
  const [snapshot,compared]=useState<Snapshot>()
  const [unlabelled,hideLabels]=useState(false)
  const [selected,setSelected]=useState<string|undefined>(previous?.selected)
  const {map,phase,retry,more,reset:resetPage}=useHistory(props,selected)
  const [sheet,setSheet]=useState<'all'|'source'|'key'|undefined>(previous?.sheet)
  // Inspecting a record must not retarget the camera. Keep a separate, short-lived
  // address trail for original records opened inside the same dialog.
  const [origin,setOrigin]=useState(previous?.origin)
  const [trail,setTrail]=useState<Original[]>(previous?.trail??[])
  const current=trail.at(-1)
  const [reset,setReset]=useState(0)
  const [expanded,expand]=useState(previous?.expanded??false)
  const dialog=useRef<HTMLDialogElement>(null), board=useRef<HTMLElement>(null)
  const heading=useId()
  const head=useRef<HTMLHeadingElement>(null)
  const picked=selected && map.byKey.get(selected)
  const center=picked || map.primary || map.points[0]
  const inspecting=origin ? map.byKey.get(origin) : undefined
  const focusKey=current && current.kind+':'+current.id
  const destination=focusKey && map.byKey.get(focusKey)
  const close=()=>{setSheet(undefined);setOrigin(undefined);setTrail([])}
  const follow=(item:Original)=>setTrail(list=>{
    const prior=list.findIndex(t=>t.kind===item.kind && t.id===item.id)
    return prior<0?[...list,item]:list.slice(0,prior+1)
  })
  const back=()=>setTrail(list=>list.slice(0,-1))
  useLayoutEffect(()=>{
    if(sheet!=='all') index.current={}
    if (location) location.activity={index:sheet==='all'?index.current:undefined,selected,origin,trail:current?trail:undefined,
      scope:state.reading,expanded,whole:!selected,sheet:sheet==='key'?undefined:sheet}
    if (phase==='ready' && selected && !picked) setSelected(undefined)
  },[location,phase,selected,picked,sheet,expanded,state.reading,origin,trail,current])
  useLayoutEffect(()=>{
    const el=dialog.current!
    if (sheet) {
      if (!el.open) el.showModal()
      el.scrollTop=0
      head.current?.focus({preventScroll:true})
    } else if(el.open) el.close()
  },[sheet,focusKey,origin])
  const choose=(p?:Pick<Point,'key'>)=>{
    close();resetPage();setSelected(p?.key);setReset(n=>n+1)
    requestAnimationFrame(()=>{
      if (!dialog.current?.open) board.current?.querySelector<HTMLElement>('.sp-alternate button,canvas:not([hidden])')?.focus({preventScroll:true})
    })
  }
  const source=()=>{if(center){props.clearFeedback();setOrigin(center.key);setSheet('source')}}
  const available=!!state.activity && !!state.intentions
  const active=map.live
  const count=map.archive?.total??map.points.length
  const range=picked&&map.archive?.groups.find(g=>g.key===picked.key)
  const reading=center && localReading(map,center)
  const totals=useMemo(()=>{
    let direct=0,context=0
    const revised=new Set<string>()
    for(const group of map.inputs.values())for(const e of group){
      if(e.context){context++;continue}
      direct++
      if(e.effect==='revision'&&e.to.startsWith('intent:'))revised.add(e.to.slice(e.to.indexOf('/')+1))
    }
    direct=map.archive?.direct??direct
    const independent=map.archive?.independent??map.groups.find(g=>g.independent)?.members.length??0
    const overview=map.archive?.rows?direct+' 项关联 · 展开 '+map.archive.shown+' 件':revised.size>1?
      revised.size+' 项意向有修订 · '+independent+' 条独立':
      (independent>direct+context?independent+' 条独立 · '+direct+' 项关联':direct+' 项关联　'+context+' 项归属')
    return {direct,context,independent,overview}
  },[map])
  return <section className="sp-board" ref={board} data-expanded={expanded||undefined} data-loading={phase}
    data-total={count} data-direct={totals.direct} data-shown={map.points.length} data-regions={map.archive?.groups.length}
    aria-label="精神活动与历史" onKeyDown={e=>{
      if(e.key!=='Escape')return
      if(sheet)e.stopPropagation()
      else if(picked){e.stopPropagation();choose()}
      else if(expanded){e.stopPropagation();expand(false)}
    }}>
    <header className="sp-map-top">
      <button onClick={()=>choose()} disabled={!count} aria-label="全景">全景</button>
      <button className="sp-orient" disabled={!center} onClick={()=>choose(picked?active??map.primary:active??center)}>
        {picked?'回到当前':active?'当前活动':'聚焦'}</button>
      {props.refresh}
      <button onClick={()=>setSheet('all')} aria-haspopup="dialog" className="sp-count" title="搜索全部历史">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5.5 5.5"/></svg>{snapshot?'全部':'历史'} {count}</button>
      <button className="sp-enlarge" onClick={()=>expand(!expanded)} aria-label={expanded?'退出大图':'展开大图'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={expanded?'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'}/></svg></button>
    </header>
    {phase==='failed' && <button className="sp-history-error" onClick={retry}>部分历史未读到，点此重试</button>}
    {center && <div className="sp-map-key">
      <button className="sp-legend" onClick={()=>setSheet('key')} aria-label="如何读图">
      {picked&&!snapshot?<><small>{kinds[center.kind]}</small><span>{reading?.note}</span></>:
        <span className="sp-palette"><i>会话</i><i>活动</i><i>事情与意向</i><i>记忆</i><i>自改</i></span>}<b>?</b>
      </button>
      {!snapshot && <button className="sp-names" onClick={()=>hideLabels(!unlabelled)}>
        {unlabelled?'显示短注':'隐去短注'}</button>}
    </div>}
    <div className="sp-plot">
      {center ? <SpatialView unlabelled={unlabelled} compared={compared} ready={phase==='ready'} scope={state.reading} paused={!!sheet} location={location} resume={previous?.pose} map={map} center={center} focus={picked?picked.key:undefined} reset={reset}
        choose={choose} source={source} name={title} onRegion={(key:string)=>choose({key})}/> :
        <div className="sp-quiet"><strong>{!available?'活动尚未同步':phase==='loading'?'正在读取历史':state.busy?'正在处理，等待记录':'还没有活动记录'}</strong>
          <p>有了记录后，就能在这里查看它的来由和后续。</p></div>}
    </div>
    {center && <>
      <div className="sp-summary">
        <span>{snapshot?snapshot.direct+' 项关联　'+snapshot.context+' 项归属':phase==='loading'?'正在补充历史…':range?'本区 '+range.events+' 观察 · '+range.intents+' 意图':picked?kinds[center.kind]+(center.status?' · '+label(center.status):''):totals.overview}</span>
        {!snapshot && active && active!==center?<button onClick={()=>choose(active)}>{active.step || title(active)}</button>:<span className="sp-gesture">拖转 · 双指平移缩放</span>}
      </div>
      <footer className="sp-map-footer">
        {snapshot?<><button className="sp-what" disabled>
          <strong>留存时 · {snapshot.count} 件</strong>
          <small>此后新增 {count-snapshot.count} 件，{snapshot.changed} 件状态变化</small>
        </button>
        <button onClick={()=>board.current?.querySelector<HTMLButtonElement>('.sp-recall')?.click()}>看现在 {count}</button></>:<>
        <button className="sp-what sp-center" data-key={center.key} data-kind={center.kind} onClick={()=>picked?source():choose(center)} aria-label={'聚焦，'+wording(center)}>
          <strong>{title(center)}</strong><small>{phase==='loading'&&!picked?map.archive?'正在核对展开的记录…':'已读取 '+count+' 条，正在核对关联':reading?.detail??describe(map,center)}</small>
        </button>
        <button onClick={source} aria-haspopup="dialog">查看依据</button></>}
      </footer>
    </>}
    <dialog className="sp-sheet" ref={dialog} aria-labelledby={heading}
      onCancel={event=>{event.preventDefault();current?back():close()}} onClose={e=>{if(!e.currentTarget.open && sheet)close()}}>
      <div className="sp-sheet-head">
        {current && <button onClick={back}>返回</button>}
        <h2 id={heading} tabIndex={-1} ref={head}>{current ? {memory:'记忆原件',session:'会话资料',task:'事情详情',change:'自身改动'}[current.kind]
          :sheet==='source'?'原始依据':sheet==='key'?'如何读图':'历史记录'}</h2>
        <button onClick={close}>关闭</button>
      </div>
      {sheet==='source' && props.feedback && <p className="sp-notice" role="status">{props.feedback}</p>}
      {sheet==='source' ? !inspecting ? <p>{phase==='loading'?'正在读取原记录…':'这条记录已不可用。'}</p> :
        current ? <div className="sp-original" key={focusKey} data-sp-focus data-kind={current.kind}>
          {props.original(current,follow)}
          {destination && focusKey!==origin && <button onClick={()=>choose(destination)}>在空间中定位此记录</button>}
        </div> :
        <><Evidence {...props} map={map} point={inspecting} choose={choose} follow={follow}/>
          {more&&<button onClick={more}>下一页关联原件</button>}</> :
        sheet==='all' ? <Archive index={index.current} items={map.points} choose={choose}
          state={state} atlas={props.atlas} expired={props.expired}/> :
        sheet==='key' ? <div className="sp-guide">
          <h3>{count} 条记录 · {totals.direct} 项承接</h3>
          <p>沿着起伏的交接处，可以查一份材料从哪里来、用在了哪里。点一下靠近，再点中间的用途名称就能沿它走到另一件。点「隐去短注」可以单看全貌。</p>
          <p>「看作用」从这处的实际依据读起。点暂停后可逐步看用途，点名字定位。研读快慢与实际用时无关。「看变化」指这次打开后读到的新增或更改。</p>
          {map.archive?.rows?<p>后侧有 {map.archive.groups.length} 段观察与意图，共 {map.archive.rows} 件。每一段里，蓝色是观察，金色是引用它们的意图。分层处有多份依据。点该段查原件，也可以从历史搜索。</p>:null}
          <p>同一份材料可以在一处支持观察，另一处成为反例。橙红色的局部缺口表示限制，失去依据时会整段断开。颜色与上方五域相应，具体状态请查原件。</p>
          <p>后层的浅痕标出 {totals.context} 项归属。选中只有归属的记录，点「看归属」可一起看回合与原件。紫色候选和存照错开时，核验通过仍要等到应用才会合拢。加载另查回执。</p>
          <p>{totals.independent} 条独立记录按写入时间相邻排列，间隔处留空。相邻、同属一个回合或印迹交叠，都不足以认定引用。</p>
          <p>没有分支的连续修订逐版相接。有其他用途的修订在分岔处展开。按成片记录上的数量靠近，点其中一处定位原件。远近会改变投影大小，版次可在原文核对。</p>
          <p>点“留作对照”记下此刻的形态。更新后点“看留存”，旧记录落在现在的相同位置，下方显示留存时的统计。点旧记录可回到现在核对原件。切换登录或重载后对照清空。</p>
          <p>拖动旋转，双指移动或捏合。鼠标滚轮缩放，按住 Shift 拖动平移。点记录靠近，再点一次查看原文。点全景复位。</p>
        </div>:null}
    </dialog>
  </section>
}
