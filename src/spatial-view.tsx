import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PanelLocation } from './panel-state.ts'
import type { HistoryMap as ActivityMap } from './history-atlas.ts'
import type { Point } from './activity-map.ts'
import { relation } from './activity-layout.ts'
import { bindCamera, projector, type Pose, type Vec, type View } from './spatial-camera.ts'
import { topology, unpack, prepare, compareAt, viewFit,type History } from './history-space.ts'
import type { weave } from './history-weave.ts'
import { player } from './history-player.ts'
import { createField } from './history-light.ts'
import { legendSpace } from './history-caption.ts'
import { regions, readingDistance, readingUses, regionDistance, passageSite, type Region } from './history-reading.ts'
import workerCode from './spatial-worker.ts?raw'

type Scene=ReturnType<typeof unpack>
type Prepared=History & {mesh?: ReturnType<typeof weave>}
export type Snapshot={count:number;direct:number;context:number;changed:number}
type Props={
  unlabelled?:boolean; compared?:(reading?:Snapshot)=>void
  location?:PanelLocation; resume?:NonNullable<PanelLocation['activity']>['pose']
  scope?:string; ready?:boolean; map:ActivityMap; center:Point; focus?:string; reset:number; paused?:boolean
  onRegion?(key:string):void; choose(p:Point):void; source():void; name(p:Point):string
}
// Numeric anchor for the lifetime of one in-memory, login-scoped UI address.
// A remount can receive a different layout before the old focus is paged in.
// One opt-in in-memory reading per web document. Topology only (no bodies
// of messages or tools). Never serialize it to disk or to the DSH shell.
let retained:{scope:string;prior:Prepared}|undefined
const anchors=new WeakMap<Pose,Vec>()
const keyOf=(map:ActivityMap,key:string)=>[
  ...(map.inputs.get(key)??[]).map(e=>({key:e.from,context:e.context})),
  ...(map.outputs.get(key)??[]).map(e=>({key:e.to,context:e.context})),
].sort((a,b)=>Number(!!a.context)-Number(!!b.context))

const captionWidth=(text:string)=>Math.min(124,Math.max(54,12+[...text.slice(0,11)].reduce((v,c)=>v+(c.charCodeAt(0)<128?7:13),0)))
function brief(p:Point,props:Props){
  const {map,name,focus}=props
  if(p.corrected)return p.title.match(/^(.{2}).+?(\d{2}:\d{2})/)?.slice(1).join(' ')||name(p)
  if(p.kind==='intent'&&p.meta){
    const edition=p.meta.replace(/^意图第\s*/u,'').replace(/\s+版$/u,'版')
    const changed=map.inputs.get(p.key)?.some(e=>e.effect==='revision')
    const past=map.outputs.get(p.key)?.some(e=>e.effect==='revision')
    if(changed||past){
      const clause=p.status==='waiting'&&p.detail?.split(/[。，、！？；]/u).filter(Boolean).at(-1)
      const wait=clause&&clause.match(/(?:^|前)(等待.{1,6})$/u)?.[1]
      if(changed&&!focus&&wait&&[...wait].length<=6)return wait.replace(/^等待/u,'等')
      const title=wait||name(p)
      const text=title.replace(/\s*·?\s*第\s*\d+\s*版$/u,'').trim()||title
      const chars=[...text]
      return edition+' · '+(chars.length<=6?text:chars.slice(0,3).join('')+'…'+chars.slice(-2).join(''))
    }
  }
  if(focus&&p.kind==='memory'&&p.short)return p.short
  if(p.kind==='change'&&p.status==='verified')return '仅验证'
  if(p.kind==='material'){
    const uses=map.outputs.get(p.key)??[]
    if(uses.some(e=>e.effect==='counter'))return uses.some(e=>!e.context&&e.why==='观察材料')?'反例兼观察':'反例材料'
  }
  if(focus)return name(p)
  const t=name(p)
  // Preserve short measurements, including the minutes of an older reading.
  // Count their actual mixed-width glyphs rather than cutting at 7 characters.
  if(p.kind==='memory' && /(?:\d{1,2}:\d{2}|\d+\s*分钟)/u.test(t) &&
      [...t].reduce((w,c)=>w+(c.charCodeAt(0)<128?7:13),12)<=124)return t
  return [...t].length<=7?t:[...t].slice(0,6).join('')+'…'
}
function captions(props:Props) {
  const {map,center}=props
  const names=new Set([center.key])
  const neighbours=keyOf(map,center.key)
  if(!props.focus&&!center.corrected){
    // Start from the whole history, not just the neighbours of its highest
    // ranked item. Reserve separate landmarks for an exception, the changed
    // intention, the co-existing observation and an independent check.
    const limited=map.points.find(p=>p.status==='适用范围受限')
    const fork=limited&&(map.inputs.get(limited.key)??[]).find(e=>e.effect==='counter')?.from
    const active=map.points.find(p=>p.kind==='intent'&&
      (p.status==='waiting'||p.status==='open'||p.status==='等待决定')&&
      !map.outputs.get(p.key)?.some(e=>e.effect==='revision'))
    const retained=fork&&(map.outputs.get(fork)??[]).find(e=>!e.context&&e.why==='观察材料')?.to
    const change=map.points.find(p=>p.kind==='change')
    for(const key of [active?.key,limited?.key,fork,retained,change?.key])if(key)names.add(key)
    if(active)for(const e of map.inputs.get(active.key)??[])if(e.effect==='revision'||e.why==='据决定更新')names.add(e.from)
    if(!limited){
      for(const kind of ['task','memory','run'] as const){
        const p=map.points.find(p=>p.kind===kind)
        if(p)names.add(p.key)
      }
    }
  }
  for(const n of neighbours) if(!n.context && names.size<7) names.add(n.key)
  // An owner correction and the actual dependent judgments are more useful
  // landmarks than unrelated high-ranked records in another component.
  if(center.corrected || center.status==='superseded' || center.status==='依据失效') {
    for(let hop=0;hop<2;hop++) for(const n of [...names]) {
      for(const e of map.outputs.get(n)??[])
        if(names.size<7 && (e.effect==='withdrawn'||e.effect==='revision')) names.add(e.to)
      for(const e of map.inputs.get(n)??[])
        if(names.size<7 && e.why==='依据') names.add(e.from)
    }
  }
  if(names.size===1)for(const n of neighbours.slice(0,4))names.add(n.key)
  if(!props.focus && names.size<3) for(const g of map.groups) if(!g.independent && names.size<7) names.add(g.head.key)
  const records=map.groups.find(g=>g.independent)?.members
  if(!props.focus && records && records.length>40) {
    names.add(records[0]!.key)
    names.add(records.at(-1)!.key)
  }
  return [...names].map(k=>map.byKey.get(k)!)
}

// One pressure may leave two different readings. The number belongs to
// its own statement, never to the receipt. Do not silently pick one of
// several measurements, or take a date from the filing metadata.
function readings(props:Props){
  const {map}=props
  const signs=new Map<string,{role:string;value:string}>()
  if(props.focus||props.center.corrected)return signs
  const limited=map.points.find(p=>p.status==='适用范围受限')
  const fork=limited&&map.inputs.get(limited.key)?.find(e=>!e.context&&e.effect==='counter')?.from
  const use=fork&&map.outputs.get(fork)?.find(e=>!e.context&&e.why==='观察材料'&&e.to!==limited!.key)
  const observation=use&&map.byKey.get(use.to)
  if(!limited||!fork||!observation)return signs
  for(const [p,role] of [[limited,'limit'],[observation,'kept']] as const){
    const time=p.title.match(/\b\d{1,2}:\d{2}\b/gu)
    if(time?.length===1&&p.short&&[...p.short].length<=7)signs.set(p.key,{role,value:time[0]!})
  }
  signs.set(fork,{role:'receipt',value:''})
  const active=map.points.find(p=>p.kind==='intent'&&(p.status==='waiting'||p.status==='open')&&
    map.inputs.get(p.key)?.some(e=>e.effect==='revision')&&!map.outputs.get(p.key)?.some(e=>e.effect==='revision'))
  const decision=active&&map.inputs.get(active.key)?.find(e=>!e.context&&e.why==='据决定更新')
  const d=decision&&map.byKey.get(decision.from)
  if(active&&d?.short&&[...d.short].length<=4){
    signs.set(d.key,{role:'decision',value:d.short})
    signs.set(active.key,{role:'waiting',value:''})
  }
  return signs
}

// A fixed set of captions is reprojected alongside the GPU draw. Suppress
// overlap, off-screen captions and landmarks hidden by a nearer record.
function annotate(labels:HTMLElement[],scene:Scene,view:View,moving:boolean,props:Props,roaming:boolean,areas:Region[]) {
  const {focus}=props
  if(moving||props.unlabelled){for(const el of labels)if(!el.hidden)el.hidden=true;return}
  const project=projector(view)
  const boxes:number[][]=[[0,view.height-40,217,view.height]]
  const {width,height}=view
  // When roaming away from the starting component, label the closest
  // visible records. Only scan projected sites once movement has stopped.
  const extra=labels.filter(el=>el.hasAttribute('data-local'))
  const insets=labels.filter(el=>el.hasAttribute('data-inset'))
  const landmarks=labels.slice(0,labels.length-extra.length-insets.length)
  for(const el of insets)el.hidden=true
  if(roaming && !moving && extra.length && (!focus || landmarks.length<3)) {
    const known=new Set(landmarks.map(el=>el.dataset.key))
    const nearby:{score:number;point:Point}[]=[]
    for(const dot of scene.nodes) {
      const q=project(dot)
      if(q.depth<.009 || q.x<4 || q.y<4 || q.x>width-4 || q.y>height-4 || known.has(dot.key)) continue
      const score=(q.x-width/2)**2+(q.y-height/2)**2+q.depth*width*6
      const point=props.map.byKey.get(dot.key)
      if(!point || nearby.length===extra.length && score>=nearby.at(-1)!.score) continue
      nearby.push({score,point}); nearby.sort((a,b)=>a.score-b.score)
      if(nearby.length>extra.length) nearby.pop()
    }
    for(const [i,el] of extra.entries()){
      const item=nearby[i]?.point
      if(!item){el.hidden=true;continue}
      const text=item.kind==='intent'?brief(item,props):props.name(item),w=captionWidth(text)
      el.dataset.width=String(w);el.style.width=w+'px'
      el.dataset.key=item.key;el.dataset.kind=item.kind
      el.firstElementChild!.textContent=text
      el.setAttribute('aria-label','聚焦，'+(item.kind==='event'&&item.task?props.name(item):item.title))
      landmarks.push(el)
    }
  } else for(const el of extra) if(!el.hidden) el.hidden=true
  const centers=landmarks.map(el=>{
    const dot=scene.byKey.get(el.dataset.key!)
    if (dot) return project(dot)
  })
  // The middle of a use has an address on either side. In close view
  // identify its role there and let a tap cross to the other document.
  const insert=(el:HTMLElement,x:number,y:number,text:string,action:string)=>{
    // Aggregate counts can include two quantities and both role names.
    // Never fit those words to the single-record abbreviation budget.
    const group=el.dataset.state==='group'
    const w=group?Math.min(width-12,16+[...text].reduce((n,c)=>n+(c.charCodeAt(0)<128?7:12),0)):captionWidth(text)+6,h=32
    x=Math.round(Math.max(3,Math.min(width-w-3,x-w/2)))
    y=Math.round(y-h/2)
    if(y<1||y+h>height-2||x<135&&y+h>height-39||x+w>width-49&&y+h>height-92||
      boxes.some(([a,b,c,d])=>x<c!+2&&y<d!+1&&x+w>a!-2&&y+h>b!-1))return false
    el.style.width=w+'px'
    el.style.transform='translate3d('+x+'px,'+y+'px,0)'
    el.firstElementChild!.textContent=text
    el.setAttribute('aria-label',action)
    el.hidden=false
    boxes.push([x,y,x+w,y+h])
    return true
  }
  const current=focus&&scene.byKey.get(focus)
  if(current&&current.tile){
    // A second touch on this impression opens its source. Keep other
    // captions, even those on adjacent revisions, outside that target.
    const q=project(current)
    if(q.depth>0)boxes.push([q.x-18,q.y-18,q.x+18,q.y+18])
  }
  if(current && !current.tile) {
    const center=project(current)
    if(center.depth<=0)return
    let i=0
    for(const e of readingUses(scene,current)) {
      if(i>=insets.length)break
      const a=scene.nodes[e.a]!,b=scene.nodes[e.b]!,other=a===current?b:a
      const edge=props.map.outputs.get(a.key)?.find(r=>!r.context&&r.to===b.key&&r.why===e.why&&r.effect===e.effect)
      const item=props.map.byKey.get(other.key)
      if(!edge||!item)continue
      const lost=other===a?'原依据失效':item.short&&[...item.short].length<=5?item.short+'失据':'后续失据'
      const role=e.effect==='withdrawn'?lost:e.effect==='counter'?'检验反例':relation(edge,other===a)
      // Repeating "based on observation" at every joint gives no way of
      // choosing which observation to open. Keep a short original name
      // intact where it fits, leaving the role available to screen readers.
      const identify=current.inspecting&&e.why==='依据观察'&&item.title&&
        [...item.title].reduce((w,c)=>w+(c.charCodeAt(0)<128?7:13),0)<=108
      const el=insets[i]!
      el.dataset.state=e.effect==='withdrawn'||e.effect==='counter'?'past':''
      search:for(const tag of identify?[item.title,role]:[role])for(const site of [1,2,0]) {
        const q=project(passageSite(a,b,e,current===a?site:2-site))
        const dx=q.x-center.x,dy=q.y-center.y,span=Math.hypot(dx,dy)
        if(q.depth<=.01||q.x<15||q.x>width-15||span<43)continue
        const placed=[0,16,-16].some(offset=>{
          const x=q.x-offset*dy/span,y=q.y+offset*dx/span
          const gap=captionWidth(tag)/2+9
          if(centers.some(v=>v&&v.depth>0&&Math.abs(x-v.x)<gap&&Math.abs(y-v.y)<23))return false
          return insert(el,x,y,tag,role+'，聚焦'+props.name(item))
        })
        if(!placed)continue
        el.dataset.key=other.key
        el.dataset.domain=other.domain
        i++
        break search
      }
    }
  }
  // Leave room for each way into a dense archive before short titles
  // compete for the same space. Each target is a real record in that group.
  if(!focus && view.distance>=scene.fit*.88){
    const layers=scene.layers
    const entry=insets[2]
    if(layers?.length&&entry){
      const anchor=layers[layers.length>>1]!
      // The label describes the entire body, including every row in
      // its two roles. The touch still opens the middle address range.
      const parts=layers.map(project).filter(p=>p.depth>.01)
      const q=parts.length?{
        x:parts.reduce((sum,p)=>sum+p.x,0)/parts.length,
        y:parts.reduce((sum,p)=>sum+p.y,0)/parts.length,
        depth:project(anchor).depth,
      }:project(anchor)
      if(q.depth>.01&&q.x>=0&&q.x<=width&&q.y>0&&q.y<height){
        entry.dataset.key=''
        entry.dataset.domain='intent';entry.dataset.state='group'
        const total=(key:'events'|'intents')=>{
          const count=layers.reduce((n,l)=>n+l[key],0)
          return count>=10000&&count%1000===0?count/10000+'万':String(count)
        }
        const label=total('events')+'观察 · '+total('intents')+'意图'
        for(const offset of [0,-23,23])if(insert(entry,q.x,q.y+offset,label,'展开，'+label))break
      }
    }
    for(const [i,{anchor,label}] of areas.entries()){
      const q=project(anchor),el=insets[i]!
      if(q.depth<.01||q.x<0||q.x>width||q.y<0||q.y>height)continue
      el.dataset.key=''
      el.dataset.domain=anchor.domain
      el.dataset.state='group'
      for(const offset of [0,-23,23,-38,38])if(insert(el,q.x,q.y+offset,label,'靠近，'+label))break
    }
  }
  // Let the type move with its own impression. Smaller views, very
  // oblique poses and near views fall back to regular short captions.
  const printed=new Set<string>()
  for(const el of landmarks){
    if(el.dataset.edition){
      delete el.dataset.edition
      el.style.width=el.dataset.width+'px'
    }
    if(el.dataset.imprint){
      delete el.dataset.imprint
      el.style.width=el.dataset.width+'px'
      el.style.removeProperty('--type')
    }
  }
  if(!focus&&width>=290&&height>=305&&view.distance>=scene.fit*.81){
    const publication=readings(props)
    for(const [key,{role,value}] of publication){
      const i=landmarks.findIndex(el=>el.dataset.key===key)
      const el=landmarks[i],q=centers[i]
      if(!el||!q||q.depth<=.01||q.x<=1||q.x>=width-2||q.y<=1||q.y>=height-2)continue
      const scale=Math.max(.82,Math.min(1.55,q.radius/25))
      const type=role==='kept'?39:role==='limit'?30:role==='decision'?22:13
      // Keep the prominent retained value in the margin below its own
      // face, even when an independent archive occupies the lower edge.
      const size=Math.round(role==='kept'?Math.min(type*scale,Math.max(26,(q.x+1)/2.6)):type*scale)
      const w=role==='limit'||role==='kept'?Math.ceil(2.47*size+12):
        role==='decision'?size*value.length+12:Number(el.dataset.width)+12
      const h=role==='limit'||role==='kept'?size+22:Math.max(size+6,28)
      const at=role==='limit'?[[-.72,-1,-12],[-1,-1,0],[.25,-1,-6]]:
        role==='kept'?[[-1,0,(q.radius+12)/scale],[-1,0,(q.radius+4)/scale],[-.72,-1,0]]:
        role==='receipt'?[[-.4,-.5,2],[-.73,-.5,-8]]:
        role==='decision'?[[-.01,0,14],[-.8,0,10],[.2,-1,-4]]:
        [[.15,0,9],[-.6,0,6],[-1,-1,-10]]
      for(const [dx,dy,offset] of at){
        const x=Math.round(Math.max(7,Math.min(width-w-7,q.x+dx!*w)))
        const y=Math.round(q.y+dy!*h+offset!*scale)
        if(y<4||y+h>height-4||x+w>width-50&&y+h>height-90||
          boxes.some(([a,b,c,d])=>x<c!+2&&y<d!+1&&x+w>a!-2&&y+h>b!-1))continue
        if(role==='receipt'){
          const own=scene.byKey.get(key)!
          const gap=(a:number,b:number)=>Math.hypot(a-x-w/2,b-y-h/2)
          const min=gap(q.x,q.y)+3
          if(scene.nodes.some(n=>{
            if(n===own||n.domain!==own.domain)return false
            const a=project(n)
            return a.depth>.01&&gap(a.x,a.y)<min
          }))continue
        }
        el.dataset.imprint=role
        el.dataset.domain=scene.byKey.get(key)!.domain
        el.style.width=w+'px'
        el.style.setProperty('--type',size+'px')
        el.style.transform='translate3d('+x+'px,'+y+'px,0)'
        el.style.setProperty('--spot-x',q.x-x+'px');el.style.setProperty('--spot-y',q.y-y+'px')
        el.hidden=false
        boxes.push([x,y,x+w,y+h])
        printed.add(key)
        break
      }
    }
  }
  const place=legendSpace(view,scene,boxes.slice())
  const budget=height>328 || width>510 ? focus?4:props.center.corrected?6:5 : 3
  for(const [i,el] of landmarks.entries()) {
    if(printed.has(el.dataset.key!))continue
    const q=centers[i], priority=i===0, pinned=el.dataset.key===focus
    const local=roaming && !focus && el.hasAttribute('data-local')
    const hide=()=>{if(!el.hidden)el.hidden=true}
    const part=scene.byKey.get(el.dataset.key!)
    const revision=current&&current.edition!=null&&part?.edition!=null&&part.tile?.group===current.tile?.group
    // At middle distance a single title identifies the revision chain.
    // Near it, allow individual row numbers even at a broad end face.
    if(local&&part?.edition!=null&&extra[0]!==el&&
       scene.byKey.get(extra[0]!.dataset.key!)?.tile?.group===part.tile?.group){hide();continue}
    if(!q || !part || !pinned && !priority && q.radius<(local?2.4:5) || q.depth<=.009 || q.x<1 || q.x>=width || q.y<=3 || q.y>=height ||
       (!priority && (moving || boxes.length>=budget)) ||
       (!pinned && !revision && centers.some(p=>p && p.depth>0 && p.depth<q.depth && Math.hypot(p.x-q.x,p.y-q.y)<p.radius*.83))) {
      hide();continue
    }
    const w=Number(el.dataset.width), h=34
    el.dataset.domain=part.domain
    if(revision){
      // Write consecutive edition numbers beside their actual projected
      // rows. A generic radial placement can invert them in perspective.
      const number=props.map.byKey.get(part.key)?.meta
      if(number){
        const label=number.replace(/^意图第\s*/u,'').replace(/\s+版$/u,'版')
        const span=captionWidth(label)
        const y=Math.round(q.y-h/2)
        const room=Math.max(36,Math.min(64,q.radius+7))
        const x=[q.x+room,q.x-room-span].map(Math.round).find(x=>x>=3&&x+span<=width-3&&
          y>=2&&y+h<=height-2&&!(x+span>width-48&&y+h>height-90)&&
          !boxes.some(([a,b,c,d])=>x<c!+2&&y<d!+1&&x+span>a!-2&&y+h>b!-1))
        if(x!=null){
          el.style.width=span+'px'
          el.dataset.edition=label
          el.style.transform='translate3d('+x+'px,'+y+'px,0)'
          el.style.setProperty('--spot-x',q.x-x+'px');el.style.setProperty('--spot-y',q.y-y+'px')
          el.hidden=false;boxes.push([x,y,x+span,y+h]);continue
        }
        if(!pinned){hide();continue}
      }
    }
    const identifiesUse=!focus&&part.kind==='material'&&scene.incident[part.i]!.some(e=>e.a===part.i&&e.effect==='counter')
    const at=place(part,w,h,identifiesUse)
    let visible=false
    if(at){
      const {x,y}=at
      if(x<134&&y+h>height-38&&!priority){hide();continue}
      el.style.transform='translate3d('+x+'px,'+y+'px,0)'
      if(!moving) {
        el.style.setProperty('--spot-x',q.x-x+'px'); el.style.setProperty('--spot-y',q.y-y+'px')
      }
      if(el.hidden)el.hidden=false
      boxes.push([x,y,x+w,y+h]);visible=true
    }
    if(!visible && !identifiesUse && priority && (pinned || !areas.length)) {
      const x=Math.round(Math.max(5,Math.min(width-w-5,q.x-w/2)))
      const y=[q.y-h-18,q.y+18,q.y-h-62,q.y+62].map(n=>Math.round(Math.max(0,Math.min(height-h,n))))
        .find(n=>!boxes.some(([a,b,c,d])=>x<c!&&n<d!&&x+w>a!&&n+h>b!))
      if(y==null){hide();continue}
      el.style.transform='translate3d('+x+'px,'+y+'px,0)'
      el.style.setProperty('--spot-x',q.x-x+'px');el.style.setProperty('--spot-y',q.y-y+'px')
      el.hidden=false;boxes.push([x,y,x+w,y+h])
    } else if(!visible)hide()
  }
}

function mountSpace(canvas:HTMLCanvasElement, latest:()=>Props, fallback:(value:boolean)=>void) {
  const container=canvas.parentElement!
  const resume=latest().resume
  const compare=container.querySelector<HTMLButtonElement>('.sp-recall')!
  const forget=container.querySelector<HTMLButtonElement>('.sp-forget')!
  let old:Scene|undefined,areas:Region[]=[]
  let gpu:ReturnType<typeof createField>, scene:Scene|undefined, worker:Worker|undefined
  let lastMap:ActivityMap|undefined,waiting:ActivityMap|undefined,fit=4
  let lastFocus=resume && (latest().focus ?? latest().location?.activity?.selected)
  let anchor=resume && anchors.get(resume), reset=resume?latest().reset:-1
  let labels:HTMLElement[]=[], pending:ActivityMap|undefined, invalid=false
  const camera:ReturnType<typeof bindCamera>=bindCamera(canvas,(view,moving)=>{
    if(!gpu || !scene || invalid) return
    const {focus}=latest()
    const motion=study.frame(moving)
    gpu.draw(view,old?undefined:focus,moving,motion)
    if(old||motion){for(const el of labels)el.hidden=true;return}
    annotate(labels,scene,view,moving,latest(),camera.free,areas)
  },(x,y)=>{
    if(!scene || invalid) return
    const props=latest()
    const node=gpu?.hit(camera.view,x,y)
    if(node&&'rows' in node){
      if(old)restore()
      study.stop()
      props.onRegion?.(node.key)
      return
    }
    const item=node && props.map.byKey.get(node.key)
    if (item) {
      study.stop()
      if(old)restore()
      if(item.key===props.focus) props.source()
      else props.choose(item)
    }
  })
  const study=player(container,camera,latest)
  if(resume) camera.restore(resume)
  camera.pause(!!latest().paused)
  const frame=(instant=false)=>{
    if(!scene) return
    const {focus}=latest()
    const dot=focus && scene.byKey.get(focus)
    if(!dot){camera.fly([0,0,0],fit,true,instant);return}
    const distance=readingDistance(camera.view,fit,scene,dot)
    camera.fly([dot.x,dot.y,dot.z],distance,false,instant)
  }
  const measure=()=>{
    if(camera.paused) return
    const w=container.clientWidth,h=container.clientHeight
    if (!w || !h) return
    const v=camera.view
    v.width=w; v.height=h
    v.dpr=Math.max(1,Math.min(devicePixelRatio||1,2,Math.sqrt(820000/(w*h))))
    if (scene) {
      fit=viewFit(v,scene)
      camera.setFit(fit)
      if(!camera.free && !lastFocus) v.distance=fit
    }
    camera.update()
  }
  const reconcile=()=>{
    if(!scene || camera.paused) return
    const {focus,reset:epoch,location,map}=latest()
    const dot=focus && scene.byKey.get(focus)
    if(focus && !dot) return
    // During a brief remount the first history page need not contain the
    // saved selection. Wait for its actual coordinates before rebasing.
    if(!focus && lastFocus && epoch===reset && !map.byKey.has(lastFocus) &&
        location?.activity?.selected===lastFocus) return
    const next:Vec|undefined=dot?[dot.x,dot.y,dot.z]:undefined
    if(lastFocus!==focus || epoch!==reset){
      study.stop()
      if(focus&&reset>=0&&epoch!==reset)study.approach(scene,focus)
      frame(reset<0)
    }
    else if(anchor && next) camera.follow(anchor,next)
    anchor=next;lastFocus=focus;reset=epoch
  }
  let saved:Scene|undefined
  const buttons=()=>{
    if(saved!==old){
      saved=old
      const reading=latest().compared
      if(!old||!scene)reading?.()
      else{
        const present=scene
        const direct=old.edges.filter(e=>!e.context).length
        const ranges=old.layers??[]
        const changed=old.nodes.filter(p=>present.byKey.get(p.key)?.status!==p.status).length
        reading?.({count:old.nodes.length+ranges.reduce((n,g)=>n+g.rows,0),direct:direct+ranges.reduce((n,g)=>n+g.direct,0),context:old.edges.length-direct,changed})
      }
    }
    const {scope,ready}=latest()
    if(retained&&retained.scope!==scope)retained=undefined
    compare.hidden=!scope||!ready||!scene||!gpu||pending!=null||!!latest().map.archive?.active
    forget.hidden=compare.hidden||!retained
    compare.textContent=old?'回到现在':retained?'看留存 '+(retained.prior.nodes.length+(retained.prior.layers??[]).reduce((n,g)=>n+g.rows,0)):'留作对照'
    study.enable(!old&&!!scene&&!!gpu)
    container.dataset.comparing=old?'true':'false'
    if(old)canvas.dataset.earlier=String(old.nodes.length)
    else delete canvas.dataset.earlier
  }
  const restore=()=>{
    old=undefined
    if(scene)gpu?.set(scene)
    buttons();camera.update()
  }
  compare.onclick=()=>{
    if(!scene||camera.paused||!latest().scope||pending)return
    study.stop()
    if(old){restore();return}
    if(!retained){
      const {nodes,edges,fit,layers}=scene
      retained={scope:latest().scope!,prior:{nodes,edges,fit,layers}}
    }else{
      old=compareAt(retained.prior,scene)
      if(old)gpu?.set(old)
      else retained=undefined
    }
    buttons();camera.update()
  }
  forget.onclick=()=>{retained=undefined;restore()}
  const display=(map:ActivityMap,{mesh,...history}:Prepared)=>{
    if(invalid || !gpu || camera.paused) return
    scene=unpack(history)
    areas=regions(scene)
    old=old&&retained?compareAt(retained.prior,scene):undefined
    gpu.set(old??scene,old?undefined:mesh)
    buttons()
    canvas.dataset.shape="parallax"
    canvas.dataset.records=String(scene.nodes.length)
    canvas.dataset.total=String(map.archive?.total??scene.nodes.length)
    canvas.dataset.ranges=String(scene.layers?.length??0)
    canvas.dataset.relationships=String([...map.inputs.values()].reduce((n,b)=>n+b.length,0))
    canvas.dataset.layout=worker?'worker':'inline'
    lastMap=map
    measure()
    reconcile()
    study.received(scene,map)
    study.enable(!old)
  }
  const schedule=(map:ActivityMap)=>{
    if(!(gpu||worker) || invalid || camera.paused) return
    if(pending) {waiting=map;return}
    if(map===lastMap) return
    const data=topology(map)
    if (!worker) {display(map,prepare(data,false));return}
    pending=map
    const finish=(result:Prepared)=>{
      if(invalid || pending!==map) return
      pending=undefined
      if(camera.paused) {waiting=undefined;return}
      if (!waiting || !scene) display(map,result)
      if (waiting) { const next=waiting; waiting=undefined; schedule(next) }
    }
    worker.onmessage=(e:MessageEvent<Prepared>)=>finish(e.data)
    worker.onerror=e=>{
      e.preventDefault()
      worker?.terminate();worker=undefined
      if(!invalid) finish(prepare(data,false))
    }
    worker.postMessage(data)
  }
  const start=()=>{
    invalid=false
    let url:string|undefined
    try {
      url=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}))
      worker=new Worker(url,{name:'jingshen-spatial'})
    } catch { worker=undefined }
    finally { if(url) URL.revokeObjectURL(url) }
    // Layout has no dependency on WebGL. Let the worker prepare the
    // first visible scene while the driver compiles and links.
    if(worker&&!camera.paused)schedule(latest().map)
    try { gpu=createField(canvas) } catch { gpu=undefined }
    fallback(!gpu)
    camera.pause(!gpu || !!latest().paused)
    if(!gpu){
      worker?.terminate();worker=undefined
      pending=waiting=undefined
      return
    }
    measure()
    if(!pending)schedule(latest().map)
  }
  const stop=()=>{
    study.stop()
    invalid=true;old=undefined
    if(saved){saved=undefined;latest().compared?.()}
    worker?.terminate();worker=undefined
    gpu?.dispose();gpu=undefined
    pending=undefined;lastMap=waiting=scene=undefined
  }
  const lost=(e:Event)=>{e.preventDefault();camera.pause(true);stop();fallback(true)}
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',start)
  const observer=new ResizeObserver(measure)
  observer.observe(container)
  start()
  return {
    camera,
    visit(i:number){
      if(i===2&&scene?.layers?.length&&!old){
        latest().onRegion?.(scene.layers[scene.layers.length>>1]!.key)
        return
      }
      const p=areas[i]?.anchor
      if(p&&!old)camera.fly([p.x,p.y,p.z],regionDistance(fit,p),false,false,true)
    },
    refresh(){
      const {map,focus,reset:epoch,paused}=latest()
      if(old&&(epoch!==reset||focus!==lastFocus))restore()
      buttons()
      const wasPaused=camera.paused
      camera.pause(!gpu || !!paused)
      if(camera.paused) return
      if(wasPaused) measure()
      labels=Array.from(container.querySelectorAll<HTMLElement>('.sp-caption'))
      if(map!==lastMap && map!==pending) schedule(map)
      else if(scene&&map===lastMap)study.received(scene,map)
      if(lastFocus!==focus || epoch!==reset) reconcile()
      camera.update()
    },
    destroy(){
      const address=latest().location?.activity
      if(address && address.selected===lastFocus && (camera.free || lastFocus)) {
        address.pose=camera.pose()
        if(anchor) anchors.set(address.pose,anchor)
      }
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',start)
      compare.onclick=null;forget.onclick=null
      observer.disconnect();camera.dispose();stop();study.dispose()
    },
  }
}

export function SpatialView(props:Props) {
  const latest=useRef(props), canvas=useRef<HTMLCanvasElement>(null)
  const space=useRef<ReturnType<typeof mountSpace>>(undefined)
  const [unavailable,setUnavailable]=useState(typeof WebGL2RenderingContext==='undefined' || typeof ResizeObserver==='undefined')
  const {map,focus,center,choose,source,name}=props
  useLayoutEffect(()=>{
    if(typeof WebGL2RenderingContext==='undefined' || typeof ResizeObserver==='undefined') return
    const view=space.current=mountSpace(canvas.current!,()=>latest.current,setUnavailable)
    return ()=>{view.destroy();space.current=undefined}
  },[])
  // Keep handlers current on every commit. Polls and updates to the
  // surrounding panel need no projection, label scan or camera frame.
  useLayoutEffect(()=>{latest.current=props})
  useLayoutEffect(()=>{space.current?.refresh()},
    [map,focus,center,name,props.reset,props.ready,props.paused,props.scope,props.unlabelled,unavailable])
  const links=useMemo(()=>[...map.inputs.values()].reduce((n,b)=>n+b.length,0),[map])
  const signs=useMemo(()=>readings(props),[map,focus,center])
  const labels=useMemo(()=>captions(props),[map,focus,center])
  return <div className="sp-space" data-links={links}>
    <canvas ref={canvas} hidden={unavailable} tabIndex={0} role="application" aria-label="三维记录。拖动旋转，双指或按住 Shift 平移，捏合或滚轮缩放。可用方向键和加减键，按 Home 回全景。"/>
    {unavailable ? <div className="sp-alternate">
      <p>三维视图不可用，可从历史和依据继续查阅。</p>
      {labels.map(p=><button key={p.key} className="sp-vertex" onClick={()=>p===center?source():choose(p)}>{name(p)}</button>)}
    </div> : <>
      {labels.map(p=>{
        const state=p.status==='依据失效'?'失效':p.status==='superseded'?'已修订':p.status==='适用范围受限'?'受限':undefined
        const text=brief(p,props)
        const w=captionWidth(text)
        const stamp=signs.get(p.key)
        return <button key={p.key} data-state={state?'past':p.corrected?'revised':undefined} data-key={p.key} data-kind={p.kind} data-width={w}
          style={{width:w}} className="sp-caption" data-priority={p===center || undefined}
          aria-label={(p.key===focus?'查看依据':'聚焦')+'，'+(p.kind==='event'&&p.task?name(p):p.title)}
          onClick={()=>p.key===focus?source():choose(p)}><span>{text}</span>{stamp?.value&&<em>{stamp.role==='decision'?stamp.value:<><small>{p.short}</small>{stamp.value}</>}</em>}</button>
      })}
      {[0,1].map(i=><button key={i} className="sp-caption" data-local="" hidden
        onClick={e=>{const item=map.byKey.get(e.currentTarget.dataset.key!);if(item)choose(item)}}><span/></button>)}
      {[0,1,2].map(i=><button key={'use'+i} className="sp-caption" data-inset={i} hidden
        onClick={e=>{
          const key=e.currentTarget.dataset.key
          if(!key){space.current?.visit(i);return}
          const item=map.byKey.get(key)
          if(item)choose(item)
        }}><span/></button>)}
      <div className="sp-zoom">
        <button aria-label="放大" onClick={()=>space.current?.camera.zoom(.69)}>＋</button>
        <button aria-label="缩小" onClick={()=>space.current?.camera.zoom(1/.69)}>−</button>
      </div>
    </>}
    <div className="sp-study" hidden>
      <output aria-live="polite"/>
      <div>
        <button className="sp-hold">暂停</button>
        <button className="sp-advance">下一步</button>
        <button className="sp-locate">定位</button>
        <button className="sp-finish" aria-label="结束研读">×</button>
      </div>
    </div>
    {[0,1,2,3].map(i=><button key={'pin'+i} className="sp-pin" hidden/>)}
    <div className="sp-compare" hidden={unavailable}>
      <button className="sp-read" hidden>看作用</button>
      <button className="sp-fresh" hidden>看变化</button>
      <button className="sp-recall" hidden/>
      <button className="sp-forget" hidden aria-label="清除留存的对照">×</button>
      <span>对照中 · 点原件回到现在</span>
    </div>
  </div>
}
