import type { HistoryMap as ActivityMap } from './history-atlas.ts'
import type { Edge } from './activity-map.ts'
import { buildModel, type JointDomain, type JointState } from './joint-model.ts'
import type { Site, Vec } from './spatial-camera.ts'

// Worker messages contain addresses and relation metadata only. No source
// strings, capabilities, file paths, tool payloads or synthetic records.
export function topology(map: ActivityMap) {
  const {nodes, edges} = buildModel(map)
  // A main conversation need not have a separate session record. Keep its
  // turns together without inventing an owner or forwarding the session ID.
  const threads=new Map<string,number>()
  const turns:[number,number][]=[]
  nodes.forEach(({point:p},i)=>{
    if(p.kind!=='exchange'||!p.session)return
    if(!threads.has(p.session))threads.set(p.session,threads.size)
    turns.push([i,threads.get(p.session)!])
  })
  return {
    ...(turns.length?{turns}:{}),
    keys:nodes.map(n=>n.point.key), times:nodes.map(n=>n.point.at), status:nodes.map(n=>n.point.status),
    ranks:nodes.map(n=>n.point.rank), domains:nodes.map(n=>n.domain), states:nodes.map(n=>n.state),
    groups:map.groups.filter(g=>!g.independent).map(g=>g.members.map(m=>m.key)), edges,
    current:map.live?.key, primary:map.primary?.key,
    ...(map.archive?.groups.length?{ranges:map.archive.groups,inspecting:map.archive.active}:{}),
  }
}
export type Topology=ReturnType<typeof topology>
type Connection={other:number; edge:Edge}
export type Part=Site & {
  i:number; domain:JointDomain; state:JointState; rank:number; kind:string
  order:number; origin:Vec; size:number; angle:number; span:number
  role:'body'|'top'|'bottom'|'single'; slot:number; count:number; copy:number
  top:Connection[]; bottom:Connection[]; mate?:Connection; bank:number
}
export type Scene={nodes:Part[];byKey:Map<string,Part>;links:Edge[];fit:number;banks:Part[][]}
export const broken=(e?:Edge)=>e?.effect==='withdrawn'||e?.effect==='rejected'||e?.effect==='counter'||e?.effect==='conflict'
export const pointOf=(part:Part,[x,y,z]:Vec):Vec=>{
  const {angle:a,size:k,origin:[ox,oy,oz]}=part
  const c=Math.cos(a),s=Math.sin(a)
  const pitch=-.36, yaw=.29
  const X=x*Math.cos(yaw)+z*Math.sin(yaw), Z=z*Math.cos(yaw)-x*Math.sin(yaw)
  const Y=y*Math.cos(pitch)-Z*Math.sin(pitch)
  return [ox+k*(c*X-s*Y),oy+k*(s*X+c*Y),oz+k*(y*Math.sin(pitch)+Z*Math.cos(pitch))]
}

// Each formed record owns a body. Immediate premises and actual uses share
// matching sections of that body. Membership never creates such a joint.
// A correction keeps the old section's address even when its use is revoked.
export function place(data:Topology) {
  const {keys,edges,states,domains,ranks}=data
  const id = new Map(keys.map((k,i)=>[k,i]))
  const nodes:Part[]=keys.map((key,i)=>({
    key,i,kind:key.slice(0,key.indexOf(':')),domain:domains[i]!,state:states[i]!,rank:ranks[i]!,
    top:[],bottom:[],x:0,y:0,z:0,radius:.48,order:-1,size:1,angle:0,span:1,origin:[0,0,0],
    role:'single',slot:0,count:1,copy:0,bank:-1,
  }))
  const relatives=new Map<number,number[]>()
  const revision=new Map<number,Connection[]>()
  for(const edge of edges) {
    const a=id.get(edge.from)!,b=id.get(edge.to)!
    if(a==null||b==null)continue
    if(edge.context) {
      for(const [i,j] of [[a,b],[b,a]] as const){
        let r=relatives.get(i)
        if(!r)relatives.set(i,r=[])
        r.push(j)
      }
    } else if(edge.effect==='revision'&&nodes[b]!.domain==='memory'){
      let r=revision.get(a)
      if(!r)revision.set(a,r=[])
      r.push({other:b,edge})
    } else {
      nodes[b]!.top.push({other:a,edge})
      nodes[a]!.bottom.push({other:b,edge})
    }
  }
  const merits=(p:Part)=>100*Math.min(6,p.top.length+p.bottom.length)+(p.top.length&&p.bottom.length?75:0)+
    (p.key===data.current?375:0)+(revision.has(p.i)?35:0)+Math.min(18,p.rank*.15)
  const owners=nodes.filter(p=>p.top.length||p.bottom.length||revision.has(p.i)||p.key===data.current)
  owners.sort((a,b)=>merits(b)-merits(a)||a.i-b.i)
  const groups:Part[][]=[]
  const attach=(p:Part,group:Part[])=>{
    p.order=groups.length
    group.push(p)
  }
  const earlier=(a:Connection,b:Connection)=>Date.parse(data.times[a.other]!) - Date.parse(data.times[b.other]!) || a.other-b.other
  for(const p of owners) {
    if(p.order>=0)continue
    const group:Part[]=[]
    attach(p,group)
    for(const side of ['top','bottom'] as const) {
      const from=p[side].filter(c=>nodes[c.other]!.order<0).sort(earlier).slice(0,3)
      p[side]=[]
      for(const c of from) {
        const child=nodes[c.other]!
        if(child.order>=0)continue
        attach(child,group)
        child.role=side
        child.slot=p[side].length
        child.mate={other:p.i,edge:c.edge}
        p[side].push(c)
      }
      for(const c of p[side])nodes[c.other]!.count=p[side].length
    }
    if(group.length>1)p.role='body'
    for(const part of group.slice()) {
      for(const c of revision.get(part.i)??[]) {
        const q=nodes[c.other]!
        if(q.order>=0||group.length>7)continue
        attach(q,group)
        q.role=part.role==='body'?'single':part.role;q.count=part.count;q.slot=part.slot;q.copy=1
        q.mate={other:part.i,edge:c.edge}
        break
      }
    }
    groups.push(group)
  }
  const activeGroups=groups.length
  // Preserve the grouping of context records, but give each of them an
  // independent surface and an open gap. They do not support each other.
  const rest:Part[][]=[]
  for(const p of nodes) {
    if(p.order>=0)continue
    const family:Part[]=[p];p.order=groups.length+rest.length
    for(const q of family)for(const j of relatives.get(q.i)??[]) {
      const member=nodes[j]!
      if(member.order<0 && family.length<5){member.order=p.order;family.push(member)}
    }
    rest.push(family)
  }
  const main=groups[0]
  const few=activeGroups<=2 && nodes.length<=10
  const twin=few&&activeGroups===2
  const unset=rest.flat()
  // An event can locate records on either side of a change in scope.
  // Keep the old and new evidence separate, with the unanswered request
  // below the current reading and a clear gap instead of a false joint.
  const boundary=twin && unset.find(p=>p.kind==='event'&&
    relatives.get(p.i)?.some(i=>nodes[i]!.state==='closed')&&relatives.get(p.i)?.some(i=>nodes[i]!.state==='open'))
  const scaling=twin?.75:1
  for(const [g,items] of groups.entries()){
    if(g>=1&&!(twin&&g===1))continue
    const head=items[0]!, side=head.top.length?head.bottom.length?0:1:head.bottom.length?-1:0
    const a=boundary?-.16:twin?(g?.23:-.20):-.268
    const x=boundary?(g?1.19:-1.38):twin?(g?.98:-.98):0
    const y=boundary?(g?.32:.25):(twin?(g?-.50:.46):0)-side*.62*scaling
    for(const p of items) {
      p.origin=[x,y,twin?(g?.35:-.64):.04]
      p.angle=a;p.size=scaling;p.bank=0
      p.span=Math.max(head.top.length,head.bottom.length)
    }
  }
  if(twin) {
    const pending=unset.find(p=>p.state==='open')
    if(pending){
      pending.origin=boundary?[1.04,-.98,.36]:[-.65,-1.56,.8];pending.angle=boundary?Math.PI-.16:-.23;pending.size=boundary?.74:.83;pending.bank=0
    }
    const context=boundary||unset.find(p=>p.bank<0)
    if(context){
      context.origin=boundary?[-.08,.05,-.73]:[.92,1.72,-1.3];context.angle=boundary?-.16:.28;context.size=boundary?1:.69;if(boundary)context.span=-1;context.bank=0
    }
  }
  // In the absence of a multi-record relation, frame the first few actual
  // records together. Proximity never generates a citation.
  if(!main) {
    const isolated=unset.slice(0,Math.min(nodes.length,7))
    for(const [i,p] of isolated.entries()) {
      p.bank=0;p.angle=-.35+i*.12;p.size=isolated.length===1?1.68:i===0?1.05:.76
      p.origin=isolated.length===1?[0,0,0]:[
        [0,-.94,1.12,-.98,.74,-1.35,1.64][i]!,
        [0,1.28,-1.32,-1.37,1.67,.06,.24][i]!,
        [.7,-.54,.18,-1.4,-1.29,-2.3,-2.72][i]!]
    }
  }
  const outer=groups.slice(twin?2:1).concat(rest.map(r=>r.filter(p=>p.bank<0)).filter(r=>r.length))
  // Successive banks of the same world recede behind the near pieces.
  // A bank is only a viewing scale. All keys have independent coordinates.
  // A context of this adoption sits beside the part it qualifies. Keep
  // each family in its own plane, with no shared edge or invented link.
  // Other families recede on either side in archive order.
  const sites=12,lanes=[0,0]
  const nearby=outer.slice(0,sites).map(family=>{
    const touched=family.flatMap(p=>relatives.get(p.i)??[]).map(i=>nodes[i]!).filter(p=>p.bank===0)
    const score=touched.length ? touched.reduce((a,p)=>a+(p.role==='top'?1:p.role==='bottom'?-1:0),0)/touched.length : 0
    const lane=lanes[0]!<=lanes[1]!?0:1
    const n=family.length*.63+.62
    lanes[lane]!+=n
    return {lane,n,score,near:touched.length>0}
  })
  const offsets=lanes.map(v=>v/2)
  const arranged=new Map<typeof nearby[number],Vec>()
  for(const site of nearby.slice().sort((a,b)=>b.score-a.score)) {
    const {lane,n,near}=site
    const side=lane===0?-1:1
    const y=(offsets[lane]!-n/2)*Math.min(.75,(lane===0?5.78:4.80)/lanes[lane]!)+(lane===0?.10:.65)
    offsets[lane]!-=n
    const z=near?-2.14:-4.32+.27*y*side
    const k=1-z/6.42
    arranged.set(site,[side*(2.29-.025*y)*k,y*k,z])
  }
  for(let j=0;j<outer.length;j++){
    const family=outer[j]!, head=family[0]!
    const linked=!!head.mate||head.role==='body'||family.some(p=>p.copy)
    const local=j<sites
    const k=j-sites, column=k%8, row=Math.floor(k/8)%6, layer=Math.floor(k/48)
    const position:Vec=local?arranged.get(nearby[j]!)!: [
      (column-3.5)*1.24+(row%2)*.34-.17, (row-2.5)*1.5+(column-3.5)*.13,
      -12-layer*4+(column-3.5)*.32+Math.sin(row*.97)*.35
    ]
    const angle=local?(nearby[j]!.lane===0?-.33:.29):-.34
    const scale=local?(linked?.268:.399):linked?.267:.43
    for(const [i,p] of family.entries()){
      p.bank=local?1:2+layer
      p.size=scale;p.angle=angle;p.span=Math.max(head.top.length,head.bottom.length)
      const gap=linked?0:i-(family.length-1)/2
      p.origin=[position[0]+gap*(local?.084:.24),position[1]+gap*(local?.563:.48),position[2]+gap*(local?.15:.37)]
    }
  }
  return nodes
}

export function unpack(nodes:Part[],links:Edge[]):Scene{
  const banks:Part[][]=[[],[]],byKey=new Map<string,Part>()
  for(const n of nodes){
    byKey.set(n.key,n)
    const bank=banks[n.bank]??(banks[n.bank]=[])
    bank.push(n)
  }
  return {nodes,byKey,links,fit:6.42,banks}
}

// Visibility and picking must use the same depth interval. DOM annotations
// from a different part of the archive must never float over the active mesh.
export function bankAt(scene:Scene,z:number,key?:string){
  const chosen=key?scene.byKey.get(key):undefined
  const index=chosen?.bank??(z< -9?Math.max(2,Math.round((-z-12)/4)+2):0)
  return Math.min(index,scene.banks.length-1)
}
