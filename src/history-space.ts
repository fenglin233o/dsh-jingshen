// Project the entire resolved history, including records without references.
import { distribute,indexSpace,place,type Area,type Cell } from './history-volume.ts'
import { openRange, rangePositions } from './history-layers.ts'
import type { Edge } from './activity-map.ts'
import type { JointDomain, JointState } from './joint-model.ts'
import type { Site, View, Vec } from './spatial-camera.ts'
import { topology, type Topology } from './joint-layout.ts'
export { topology }
export type { Topology }
export type Mark = Site & {
  inspecting?:boolean
  tile?:{u:Vec;v:Vec;group:number;row:number;index:number;count:number}; period?:number
  i:number; kind:string; state:JointState; domain:JointDomain; time:number; status?:string; thread?:number
  before:number; after:number; context:number; angle:number; emphasis:number;edition?:number; end?:boolean; landmark?:boolean; burst?:number
}
export type Passage={a:number;b:number;effect:Edge['effect'];context:boolean;why?:string;bend?:number;sites?:Vec[]}
export type ArchiveLayer=Site & {rows:number;events:number;intents:number;direct:number;shared:number;joins:number;cross:number;start:number;end:number;alone:boolean}
export type History={nodes:Mark[];edges:Passage[]; fit:number;tree?:Cell;layers?:ArchiveLayer[]}
export type Scene=History & { byKey:Map<string,Mark>; incident:Passage[][] }
export const viewFit=(view:View,scene:History)=>scene.fit*Math.max(1,1.29*Math.min(view.width,view.height)/Math.max(view.width,view.height))
export function unpack(history:History):Scene{
  const byKey=new Map<string,Mark>(),incident:Passage[][]=[]
  for(const p of history.nodes){byKey.set(p.key,p);incident.push([])}
  for(const e of history.edges){incident[e.a]!.push(e);incident[e.b]!.push(e)}
  return {...history,byKey,incident}
}
const {sin,cos,min,max,atan2,sqrt,hypot,PI}=Math
const core=7.5
const current=(p:Mark)=>p.before+p.after
const value=(p:Mark)=>1+Math.log2(1+current(p))+.24*Math.log2(1+p.context)
const scale=(p:Mark)=>1-p.z/core
const px=(p:Mark)=>p.x/scale(p)
const py=(p:Mark)=>p.y/scale(p)
// Each passage has one real 3D quadratic section. Compute its bend in
// overview coordinates so a high return cannot hide a nearer short use.
export function control(p:Mark,q:Mark,e:Passage){
  const x=px(q)-px(p),y=py(q)-py(p),d=hypot(x,y)
  const side=(px(p)+px(q))*y>(py(p)+py(q))*x?1:-1
  const bend=e.bend??side*(e.context?.08:e.effect==='revision'?.31:.12)
  const z=(p.z+q.z)/2+(e.context?-.22:.21)*min(2.8,d)
  const f=1-z/core
  return [((px(p)+px(q))/2+y*bend)*f,((py(p)+py(q))/2-x*bend)*f,z] as const
}

// Locate the crossing of evidence and purpose from both ends of real uses.
// A reference can go backwards. It still participates in the transverse
// position and in the rendered surface, never in an invented future turn.
function arrange(nodes:Mark[],part:Mark[],links:Passage[],area:Area){
  const n=part.length
  const {left,right,bottom,top}=area
  const width=right-left,height=top-bottom
  const index=new Map(part.map((p,i)=>[p.i,i]))
  const near=part.map(()=>[] as number[]),out=part.map(()=>[] as number[])
  const pending=new Int32Array(n),stage=new Int32Array(n)
  for(const e of links){
    const a=index.get(e.a)!,b=index.get(e.b)!
    near[a]!.push(b);near[b]!.push(a)
    if(e.effect==='counter'||e.effect==='revision')continue
    out[a]!.push(b);pending[b]!++
  }
  const queue=part.flatMap((_,i)=>!pending[i]?[i]:[])
  let last=0
  for(const a of queue)for(const b of out[a]!){
    stage[b]=max(stage[b]!,stage[a]!+1)
    if(!--pending[b]!){last=max(last,stage[b]!);queue.push(b)}
  }
  const anchor=part.map(p=>p.domain==='memory'?-1:p.kind==='intent'||p.kind==='goal'?1:
    p.kind==='decision'||p.kind==='opportunity'?.62:p.kind==='material'||p.kind==='evidence'?-.54:0)
  // A shared source takes an intermediate place between its several uses.
  let side:number[]=anchor
  for(let pass=0;pass<5;pass++)side=near.map((refs,i)=>{
    const mean=refs.reduce((s,j)=>s+side[j]!,0)/max(1,refs.length)
    return anchor[i]?anchor[i]!*.7+mean*.3:mean
  })
  const range=max(1,n-1)
  const high=side.reduce((a,b)=>max(a,b),-1),low=side.reduce((a,b)=>min(a,b),1)
  const rows=max(2,Math.round(sqrt(n)*1.31))
  const channels=Array.from({length:rows},()=>[] as number[])
  const age=part.map((_,i)=>{
    const rank=i/range
    return !last||pending[i]||!stage[i]?rank:.39*rank+.61*stage[i]!/last
  })
  const longitudinal=part.map((_,i)=>i).sort((a,b)=>age[a]!-age[b]!||a-b)
  for(const [k,i] of longitudinal.entries())channels[Math.floor((k+.5)*rows/n)]!.push(i)
  for(const [r,list] of channels.entries()){
    list.sort((a,b)=>side[a]!-side[b]!||a-b)
    const length=list.length
    const stride=min(width/max(1,length-.35),height/(rows-.05))
    const gap=min(.64,1.75/max(1,length-1))
    let previous=-1-gap
    for(const [k,i] of list.entries()){
      const p=part[i]!
      const position=length===1?0:2*k/(length-1)-1
      const affinity=high-low>.1?(2*side[i]!-high-low)/(high-low):position
      const u=min(1-gap*(length-1-k),max(previous+gap,.18*position+.82*affinity))
      previous=u
      const t=.78*r/(rows-1)+.22*age[i]!
      // A shared source comes forward where its distinct uses meet.
      // A return to an earlier premise stays in that earlier depth.
      const pivot=(p.after-p.before)/(current(p)+1)
      const x=left+width*(.5+u*.413+.064*pivot)
      const y=top-height*(.113+.774*t-.034*u*pivot)
      const z=1.38*(age[i]!-.5)+.59*min(2,Math.log2(1+current(p))-.9)-.33*u
      const radius=min(.54,.31+.073*Math.log2(current(p)+1)+(p.state==='open'?.07:0),stride*.45)
      place(p,x,y,z,radius)
      p.landmark=n<=64||p.state==='open'||p.state==='revised'||p.state==='restricted'
    }
  }

  // At a contested use the shared original is the reference, with the
  // challenged reading receding on one side and the surviving use in front.
  // Find that relationship from the actual edges, not names or timestamps.
  if(n>72||width<2.4||height<2.8)return
  const lock=new Set<Mark>()
  const placeInside=(p:Mark,u:number,v:number,z:number,r:number)=>{
    p.z=z
    p.x=(left+width*u)*scale(p);p.y=(bottom+height*v)*scale(p)
    p.radius=r*scale(p);lock.add(p)
  }
  // An intermediate judgment can receive several sources and itself be
  // used more than once. Keep its two margins different. In particular,
  // the cessation of a use must not recompose the surviving premises.
  // Use the documented order even if a later correction changes a status.
  if(part.every(p=>p.kind==='memory')){
    const joint=part.filter(p=>p.before>=2&&p.after>0)
      .sort((a,b)=>b.before*b.after-a.before*a.after)[0]
    if(joint){
      const rim=(incoming:boolean)=>part.filter(p=>p!==joint&&links.some(e=>
        incoming?e.a===p.i&&e.b===joint.i:e.a===joint.i&&e.b===p.i))
      const from=rim(true),to=rim(false)
      if(from.length>=2&&to.length&&max(from.length,to.length)<=5&&
          from.length+to.length+1===n&&links.length===n-1){
        const spread=(i:number,l:number)=>l===1?0:2*i/(l-1)-1
        const d=(from.length-to.length)/(from.length+to.length)
        placeInside(joint,.465,.541-.06*d,.82,.488+.032*min(3,from.length))
        from.forEach((p,i)=>{
          const u=spread(i,from.length)
          placeInside(p,.586+u*.275,.789+.054*u-.019*u*u,-.89-.52*u,min(.439,1.42/from.length))
        })
        to.forEach((p,i)=>{
          const u=spread(i,to.length)
          placeInside(p,.381+.294*u,.285+.036*u-.027*u*u,1.04-.90*u,min(.423,1.30/to.length))
        })
        for(const e of links)e.bend=e.b===joint.i?-.22:.215
        return
      }
    }
  }
  for(const e of links){
    if(e.effect!=='counter')continue
    const other=links.find(t=>t.a===e.a&&t.b!==e.b&&t.why==='观察材料'&&nodes[t.b]!.state==='normal')
    if(!other)continue
    const p=nodes[e.a]!,c=nodes[e.b]!,q=nodes[other.b]!
    placeInside(p,.279,.494,1.12,.435)
    placeInside(c,.124,.713,-.08,.39)
    placeInside(q,.135,.282,2.04,.52)
    // Keep the documented origin of the action on its far side. Its
    // oblique return to the earlier claim must leave the nearer margin
    // of the counterexample free. Never infer a missing step.
    const origin=links.find(t=>t.b===p.i&&t.why==='实践产出')
    const method=origin&&links.find(t=>t.b===origin.a&&t.why==='依此实践')
    if(origin)placeInside(nodes[origin.a]!,.446,.599,.55,.285)
    if(method)placeInside(nodes[method.a]!,.428,.739,.03,.347)
    const source=links.find(t=>t.b===c.i&&t.why==='观察材料'&&t.a!==p.i)
    if(source)placeInside(nodes[source.a]!,.302,.837,-.97,.32)
    break
  }
  // Even before a test returns, a common receipt can already serve
  // both a statement alone and a method based on a specific intention.
  // Keep that distinction visible, without pre-assigning a future effect.
  if(!lock.size){
    for(const e of links){
      if(e.why!=='观察材料')continue
      const purpose=links.find(t=>t.b===e.b&&t.why==='依据意图')
      const peer=links.find(t=>t.a===e.a&&t.b!==e.b&&t.why==='观察材料')
      if(!purpose||!peer||nodes[peer.b]!.before!==1)continue
      placeInside(nodes[e.a]!,.302,.837,-.97,.32)
      placeInside(nodes[peer.b]!,.124,.713,.08,.39)
      placeInside(nodes[e.b]!,.46,.48,.92,.403)
      placeInside(nodes[purpose.a]!,.896,.803,-1.31,.356)
      const delegate=links.find(t=>t.a===purpose.a&&t.why==='委托意图')
      const review=links.find(t=>t.a===purpose.a&&t.why==='安排复查')
      if(delegate)placeInside(nodes[delegate.b]!,.579,.331,.77,.328)
      if(review)placeInside(nodes[review.b]!,.867,.515,-.37,.293)
      break
    }
  }
  const review=links.find(e=>e.why==='据决定更新'&&
    links.some(r=>r.b===e.b&&r.effect==='revision'))
  if(review&&n>6){
    placeInside(nodes[review.a]!,.841,.377,1.31,.38)
    placeInside(nodes[review.b]!,.679,.229,1.83,.436)
    const last=links.find(e=>e.b===review.b&&e.effect==='revision')
    if(last)placeInside(nodes[last.a]!,.896,.803,-1.31,.356)
    const think=links.find(e=>e.b===review.a&&e.why==='作出决定')
    if(think)placeInside(nodes[think.a]!,.768,.504,.53,.325)
    // Only juxtapose a review with feedback if BOTH feed this opportunity.
    // The reviewed intention can be a different version from the updated
    // one. Neither proximity nor an identical title establishes identity.
    const call=think&&links.find(e=>e.b===think.a&&e.why==='触发复查')
    const receipt=think&&links.find(e=>e.b===think.a&&e.why==='触发思考')
    if(call&&receipt&&call.a!==receipt.a){
      const keep=(i:number,u:number,v:number,z:number,r:number)=>{
        if(!lock.has(nodes[i]!))placeInside(nodes[i]!,u,v,z,r)
      }
      const review=links.find(e=>e.a===receipt.a&&e.b===call.a&&e.why==='候选事件')
      keep(call.a,.815,.677,-.64,.303)
      keep(receipt.a,review?.571:.60,.482,.04,.292)
      const task=links.find(e=>e.b===receipt.a&&e.why==='事项反馈')
      if(task)keep(task.a,.447,.352,.89,.31)
    }
  }
  // The order of receipts remains discernible in the other impressions.
  // The small offset settles close neighbours without moving the reference
  // when unrelated observations are added to the archive.
  if(lock.size){
    const fixed=[...lock]
    for (const p of part.filter(p=>!lock.has(p)).sort((a,b)=>current(b)-current(a))){
      p.radius*=.79
      const u=px(p),v=py(p)
      let best=Infinity,x=u,y=v
      const r=p.radius/scale(p)
      for(let k=0;k<80;k++){
        const d=Math.sqrt(k)*.214,t=k*2.39996
        const a=max(left-.10,min(right+.04,u*.83+cos(t)*d))
        const b=max(bottom+.77,min(top-.87,v*.76+sin(t)*d))
        let cost=d*.32
        for(const q of fixed){
          const gap=hypot(a-px(q),(b-py(q))*1.1)
          cost+=max(0,(lock.has(q)?.97:.78)*(r+q.radius/scale(q))+.085-gap)*5
        }
        if(cost<best){best=cost;x=a;y=b}
      }
      p.x=x*scale(p);p.y=y*scale(p)
      fixed.push(p)
    }
  }
  for(const e of links){
    e.bend=e.effect==='counter'?.045:e.effect==='revision'?-.219:e.why==='审视意图'?-.13:.062
  }
}

function corrected(target:Mark,source:Mark,placed:Mark[]){
  const x=px(source),y=py(source)
  let best=-Infinity
  for(let i=0;i<40;i++){
    const t=i*PI/20,r=source.radius/scale(source)+.67
    const u=x+r*cos(t),v=y+r*sin(t)
    let d=min(2.81-Math.abs(u),3.39-v,v+(u>2.02?2.08:2.92))
    for(const q of placed)d=min(d,hypot(px(q)-u,py(q)-v)-q.radius/scale(q))
    const score=d+.04*(cos(t)*x+sin(t)*y)
    if(score>best){best=score;target.x=u;target.y=v}
  }
  target.z=min(2.7,source.z+1.53)
  target.x*=scale(target);target.y*=scale(target)
  target.radius=.39*scale(target);target.landmark=true
}
export function prepare(data:Topology,withIndex=true):History {
  const nodes:Mark[]=data.keys.map((key,i)=>({
    key,i,domain:data.domains[i]!,state:data.states[i]!,kind:key.split(':',1)[0]!,time:Date.parse(data.times[i]??'')||0,status:data.status[i],
    before:0,after:0,context:0,x:0,y:0,z:0,radius:.22,angle:0,emphasis:0
  }))
  for(const [i,thread] of data.turns??[])nodes[i]!.thread=thread
  const index=new Map(nodes.map(p=>[p.key,p]))
  const edges:Passage[]=[],added=new Map<Mark,Mark>()
  for(const e of data.edges){
    const a=index.get(e.from),b=index.get(e.to)
    if(!a||!b||a===b)continue
    if(e.context){a.context++;b.context++}
    else {
      a.after++;b.before++
      if(e.effect==='revision'&&b.domain==='memory'&&b.state==='revised')added.set(b,a)
    }
    edges.push({a:a.i,b:b.i,context:!!e.context,effect:e.effect,why:e.why})
  }
  // A replacement with no further use is a local correction. Preserve the
  // former premises and uses exactly where they were, at every scale.
  const omitted=new Set<number>()
  for(const [p,q] of added){
    if(p.after||p.before!==1){added.delete(p);continue}
    p.before--;q.after--;omitted.add(p.i)
  }
  const selected=data.inspecting&&index.get(data.inspecting)
  const group=selected&&data.groups.find(g=>g.includes(selected.key))
  if(selected&&group)openRange(selected,group.map(k=>index.get(k)!),nodes,edges,omitted)
  distribute(nodes,edges,(subset,links,area)=>arrange(nodes,subset,links,area),omitted)
  if(added.size){
    const base=nodes.filter(p=>!omitted.has(p.i))
    for(const [p,q] of added){corrected(p,q,base);base.push(p);p.before++;q.after++}
  }
  // Each fold faces the actual axis along which this record was used.
  const axis=nodes.map(()=>[0,0,0,0] as [number,number,number,number])
  for(const e of edges){
    const a=nodes[e.a]!,b=nodes[e.b]!,w=e.context?.14:1
    const angle=atan2(b.y-a.y,b.x-a.x)
    for(const i of [e.a,e.b]){axis[i]![0]+=cos(2*angle)*w;axis[i]![1]+=sin(2*angle)*w;axis[i]![2]+=cos(angle)*w;axis[i]![3]+=sin(angle)*w}
  }
  for(const p of nodes){
    const [x,y,u,v]=axis[p.i]!
    p.angle=x||y?atan2(y,x)*.5:.38+(p.z/core)
    if(cos(p.angle)*u+sin(p.angle)*v<0)p.angle+=PI
    if(p.state==='open'&&hypot(u,v)>.05)p.angle=atan2(v,u)
    if(p.tile)p.angle=atan2(p.tile.u[1],p.tile.u[0])
    p.emphasis=value(p)+(p.state==='open'||p.state==='revised'||p.state==='restricted'?2:0)
  }
  const layers=data.ranges?.length?rangePositions(data.ranges,nodes.length===omitted.size):undefined
  return {nodes,edges,fit:core,layers,tree:withIndex&&nodes.length?indexSpace(nodes.slice()):undefined}
}

// An earlier scene is a reading, never a second active history or a new
// assertion about the past. Only carry pose coordinates back. Re-resolve
// every address in the current login before offering the saved view.
export function compareAt(prior:History,present:Scene):Scene|undefined{
  const marks:Mark[]=[]
  for(const p of prior.nodes){
    const q=present.byKey.get(p.key)
    if(!q)return
    const same=p.tile&&q.tile&&(p.edition!=null)===(q.edition!=null)&&(p.period!=null)===(q.period!=null)
    const tile=same?{...p.tile!,u:q.tile!.u,v:q.tile!.v}:p.tile
    marks.push({...p,x:q.x,y:q.y,z:q.z,radius:q.radius,angle:q.angle,tile})
  }
  return unpack({nodes:marks,layers:prior.layers,edges:prior.edges.map(e=>({...e})),fit:present.fit,tree:present.tree&&marks.length?indexSpace(marks.slice()):undefined})
}
