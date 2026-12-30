import type { Edge } from './activity-map.ts'

/** Coordinates are in world units, Y up. The camera looks toward -Z at zero yaw/pitch. */
export type Vec = [number,number,number]
type Row = {key:string; kind:string; rank:number; status?:string; at?:string}
type Source = {points:Row[]; groups:{head:Row;members:Row[];independent:boolean}[]; inputs:Map<string,Edge[]>; outputs:Map<string,Edge[]>}
export type View = {width:number; height:number; dpr:number; yaw:number; pitch:number; distance:number; target:Vec}
export type Dot = {key:string; x:number; y:number; z:number; radius:number; color:Vec; index:number; independent:boolean; axis:Vec; along:Vec; inactive:boolean; span:number}
export type Scene = {nodes:Dot[]; byKey:Map<string,Dot>; links:Edge[]; extent:number}
const {sin,cos,sqrt,PI,abs,min,max}=Math
const fract=(a:number)=>a-Math.floor(a)
const revision=(e:Edge)=>e.effect==='revision'
const direct=(e:Edge)=>!e.context
export function mix(a:Vec,b:Vec,t:number):Vec { return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,a[2]*(1-t)+b[2]*t] }
export const coral:Vec=[1,.47,.25], mint:Vec=[.33,.93,.79], blue:Vec=[.34,.68,1], pearl:Vec=[1,.83,.52], ash:Vec=[.55,.66,.82]
export function position(n:Dot):Vec { return [n.x,n.y,n.z] }
export const distance=(n:Vec)=>sqrt(n[0]**2+n[1]**2+n[2]**2)
export function scale(a:Vec,k:number):Vec {return [a[0]*k,a[1]*k,a[2]*k]}
export function sub(a:Vec,b:Vec):Vec {return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
export function add(a:Vec,b:Vec):Vec {return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
export function cross(a:Vec,b:Vec):Vec {return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
export function unit(a:Vec) {return scale(a,1/(distance(a)||1))}
// Fold contiguous runs of neighbors into layers. The breadth-first order
// already supplied by ActivityMap keeps adjacent records close in a long
// chain and keeps the children of a shared source together. Geometry alone
// never creates a new relationship.
function stack(i:number,n:number):Vec {
  const slices=max(1,Math.round(Math.cbrt(n*.48)))
  const width=Math.ceil(sqrt(n/slices*1.75))
  const height=Math.ceil(n/(slices*width))
  const yIndex=Math.floor(i/(height*width))
  const row=Math.floor(i/width)%height, col=i%width
  const y=((yIndex+.5)/slices)*2-1
  const z=(((yIndex%2?height-row-1:row)+.5)/height)*2-1
  const x=(((Math.floor(i/width)%2?width-col-1:col)+.5)/width)*2-1
  const breadth=.78+.24*cos(2.4*y)+.11*sin(1.6*yIndex)
  const u=x*breadth-.24*sin(y*2.8)
  return [u+.17*z,y*1.61+.31*x-.12*x*x+.15*z, z*.96+.22*sin(x*3.4+y*3.1)]
}
// In a branched history, intervals of documented dependencies set the
// longitudinal levels. Order concurrent records by their neighbours in both
// directions. Keep feedback edges even if a cycle precludes this layout.
function levels(sites:Row[],map:Source,out:Map<string,Vec>) {
  if(sites.length<8 || sites.length>80) return
  const parents=(key:string)=>(map.inputs.get(key)??[]).filter(direct)
  const children=(key:string)=>(map.outputs.get(key)??[]).filter(direct)
  const incoming=new Map(sites.map(p=>[p.key,parents(p.key).length]))
  const keys=sites.map(p=>p.key).filter(k=>!incoming.get(k))
  const depth=new Map<string,number>()
  for(const key of keys) {
    const order=max(0,...parents(key).map(e=>depth.get(e.from)!+1))
    depth.set(key,order)
    for(const e of children(key)) {
      incoming.set(e.to,incoming.get(e.to)!-1)
      if(!incoming.get(e.to))keys.push(e.to)
    }
  }
  if(depth.size!==sites.length) return
  const height=max(...depth.values())
  if(height<2 || height>9) return
  const rows=Array.from({length:height+1},()=>[] as string[])
  for(const key of keys) rows[depth.get(key)!]!.push(key)
  const lane=new Map(keys.map(key=>[key,out.get(key)![0]]))
  const spacing=min(.72,2.2/max(1,...rows.map(r=>r.length-1)))
  for(let pass=0;pass<6;pass++) for(const list of pass%2?rows.toReversed():rows) {
    const center=(k:string)=>{
      const adj=pass%2?children(k).map(e=>e.to):parents(k).map(e=>e.from)
      if(!adj.length) return lane.get(k)!
      return adj.reduce((v,p)=>v+lane.get(p)!,0)/adj.length
    }
    list.sort((a,b)=>center(a)-center(b))
    const sides=list.map(center)
    for(let i=1;i<sides.length;i++) sides[i]=max(sides[i]!,sides[i-1]!+spacing)
    const shift=list.reduce((s,k,i)=>s+sides[i]!-center(k),0)/list.length
    for(const [i,k] of list.entries()) lane.set(k,sides[i]!-shift)
  }
  const lo=min(...lane.values()),hi=max(...lane.values())
  for(const key of keys) {
    const y=depth.get(key)!/height-.5
    const x=(lane.get(key)!-(lo+hi)*.5)/max(1,hi-lo)
    const uses=parents(key).length+children(key).length
    out.set(key,[x*1.93+.37*y+.21*sin(y*2*PI),y*2.58-.32*x,
      .34*min(3,uses-1)-.51-.54*x+.39*sin(PI*y*2.3)])
  }
}

// In a small component keep the *same* junction when a correction arrives.
// Reference order, not the latest ranking, determines how its inputs fan out.
// Placement uses a spanning traversal only. All cross-links, loops, shared
// origins and non-tree relations are still rendered from the actual index.
function settle(rows:Row[],map:Source,compact=false):Vec[] {
  const n=rows.length
  if(n>80 || compact) return rows.map((_,i)=>stack(i,n))
  const refs=(p:Row)=>[...(map.inputs.get(p.key)??[]),...(map.outputs.get(p.key)??[])]
  const uses=(p:Row)=>refs(p).filter(direct)
  const order=new Map(rows.toSorted((a,b)=>(a.at??'').localeCompare(b.at??'')).map((p,i)=>[p.key,i]))
  const sites=rows.filter(p=>uses(p).length)
  if(!sites.length) {
    // Membership alone makes no front or back of a dependency.
    return rows.map(p=>{
      const t=order.get(p.key)!/max(1,n-1)-.5
      if(n<4) return [t*1.7,t*1.42,-t*1.68]
      return stack(order.get(p.key)!,n)
    })
  }
  const pivot=(p:Row)=>uses(p).reduce((v,e)=>v+(revision(e)?.15:1),0)
  sites.sort((a,b)=>pivot(b)-pivot(a)||order.get(a.key)!-order.get(b.key)!)
  type Place={key:string; level:number; lane:number; change:number}
  const out=new Map<string,Place>()
  const records=new Map(rows.map(p=>[p.key,p]))
  const place=(key:string,level:number,lane:number,change:number)=>{
    const item={key,level,lane,change}
    out.set(key,item);return item
  }
  let island=0
  for(const p of sites){
    if(out.has(p.key)) continue
    const queue=[place(p.key,0,island++*3,0)]
    for(const a of queue) for(const sign of [-1,1]){
      const edges=((sign<0?map.inputs:map.outputs).get(a.key)??[]).filter(direct)
      for(const rev of [false,true]) {
        const group=edges.filter(e=>revision(e)===rev)
        for(const [i,e] of group.entries()) {
          const key=sign<0?e.from:e.to
          if(out.has(key)||!records.has(key)) continue
          const branch=i-(group.length-1)*.5
          // An actual revision departs laterally from the record it replaces.
          // It never occupies the former target of a now-broken dependency.
          const delta=rev?(a.lane>0?-1:1)*sign*.49:0
          queue.push(place(key,a.level+(rev?.57:1)*sign,a.lane+branch+delta,rev?a.change+sign:0))
        }
      }
    }
  }
  const main=[...out.values()]
  const lo=min(...main.map(a=>a.level)),hi=max(...main.map(a=>a.level))
  const left=min(...main.map(a=>a.lane)),right=max(...main.map(a=>a.lane))
  const spread=max(1,hi-lo)
  const positions=new Map<string,Vec>()
  for(const a of main) {
    const level=(a.level-(lo+hi)*.5)/spread
    const lane=(a.lane-(left+right)*.5)/max(1,right-left)
    const depth=1-abs(a.level)/spread
    positions.set(a.key,[
      lane*1.48+.35*level+.09*sin(level*PI*2),
      level*2.00-.45*lane+.09*Math.tanh(a.change),
      depth*.79-.47-lane*.71+.69*Math.tanh(a.change)
    ])
  }
  levels(sites,map,positions)
  const behind=rows.filter(p=>!out.has(p.key)).sort((a,b)=>order.get(a.key)!-order.get(b.key)!)
  for(const [i,p] of behind.entries()) {
    const u=(i+.5)/behind.length
    const side=i%2?-1:1
    const y=(u-.5)*2.9
    const count=refs(p).length
    positions.set(p.key,[side*(1.17-.38*y*y),y,-1.7+min(.87,.18*count)])
  }
  // Separate collisions caused by converging paths, in the projection of
  // the initial camera. This bounded solve is never used for long histories.
  const placed=rows.map(p=>positions.get(p.key)!)
  const gap=min(.58,2.40/sqrt(n))
  for(let pass=0;pass<14;pass++) for(let i=0;i<n;i++) for(let j=0;j<i;j++) {
    const a=placed[i]!,b=placed[j]!
    const dx=a[0]-b[0],dy=a[1]-b[1],d=Math.hypot(dx,dy)
    if(d>=gap) continue
    const k=(gap-d)*.39
    const x=d?k*dx/d:k,y=d?k*dy/d:0
    a[0]+=x;b[0]-=x;a[1]+=y;b[1]-=y
  }
  return placed
}

function pockets(rows:Row[]) {
  const counts:number[]=[], n=rows.length
  const size=n>2000?480:n>500?192:n>50?64:18
  let start=0
  for(let i=1;i<=n;i++){
    const a=rows[i-1]?.at, b=rows[i]?.at
    const pause=a&&b&&i-start>=size/4&&a.slice(0,10)!==b.slice(0,10)&&abs(Date.parse(a)-Date.parse(b))>86400000
    if(i===n || i-start>=size || pause) {
      counts.push(i-start);start=i
    }
  }
  return counts
}

export function buildCurrents(map:Source):Scene {
  const nodes:Dot[]=[],byKey=new Map<string,Dot>(),links:Edge[]=[]
  let extent=0
  function put(p:Row,xyz:Vec,radius:number,color:Vec,independent:boolean,axis:Vec,along:Vec=[0,1,0],inactive=false,span=0) {
    const [x,y,z]=xyz
    const node={key:p.key,x,y,z,radius,color,index:nodes.length+1,independent,axis,along,inactive,span}
    nodes.push(node); byKey.set(p.key,node)
    extent=max(extent,distance(xyz)+radius)
  }
  const groups=map.groups.filter(g=>!g.independent)
  const solitary=map.points.filter(p=>!map.inputs.get(p.key)?.length && !map.outputs.get(p.key)?.length)
  const n=groups.length
  const leading=groups[0]?.members.some(p=>map.outputs.get(p.key)?.some(direct))
  for(let i=0;i<n;i++) {
    const rows=groups[i]!.members
    const layout=settle(rows,map,i>2&&n>22)
    const k=i?min(.37,.67/Math.cbrt(n)):n>22?.53:leading?1:n>1?.74:1
    const center:Vec=!i?[0,0,n>22?1.6:leading?.31:0]:n>8?stack(i-1,n-1):
      [cos(i*2.36+.38)*1.32,1.54*sin(i*2.36+.38),-.82-1.15*fract(i*.31)]
    const where=new Map(rows.map((p,j)=>[p.key,layout[j]!]))
    const busy=rows.filter(p=>map.inputs.get(p.key)?.some(direct)||map.outputs.get(p.key)?.some(direct)).length
    for(const [j,p] of rows.entries()) {
      const input=map.inputs.get(p.key)??[],output=map.outputs.get(p.key)??[]
      for(const e of output) links.push(e)
      const ins=input.filter(direct),outs=output.filter(direct)
      const joining=ins.length+outs.length
      const expired=['superseded','依据失效','rejected','适用范围受限','rolled-back','stale'].includes(p.status??'')
      const revised=ins.some(revision)
      const color=expired?ash:revised?coral:ins.length && outs.length?mint:ins.length?pearl:outs.length?blue:ash
      const here=layout[j]!
      // A common transverse section for all ports of one record. A mere
      // membership can orient its own section, never steer a documented use.
      let flow:Vec=[0,0,0]
      for(const e of joining?[...ins,...outs]:[...input,...output]) {
        const delta=sub(where.get(e.to)!,where.get(e.from)!)
        flow=add(flow,scale(unit(delta),revision(e)&&joining>1?.36:1))
      }
      const along=unit(distance(flow)>.04?flow:[.25,1,.12])
      const across=unit(cross(along,abs(along[2])>.92?[0,1,0]:[0,0,1]))
      const axis=unit(add(across,scale(cross(across,along),.39)))
      const size=joining?min(.146,(busy>7?.35:.48)/sqrt(busy))*(1+.28*Math.log2(max(1,ins.length,outs.length))):
        min(leading&&!i?.091:.195,.44/sqrt(rows.length))*(output.length?1.16:.8)
      const radius=k*(rows.length>80?.26/Math.cbrt(rows.length):size)
      const span=ins.length&&outs.length?radius*(joining>2?.98:.54):0
      put(p,add(center,scale(here,k)),radius,color,false,axis,along,expired,span)
    }
  }
  // One glyph per isolated record. Gaps mark contiguous batches in the archive's
  // own ordering. No path connects independent records, even with identical times.
  if(solitary.length<=36) {
    // Small independent archives form a loose time-ordered array of
    // separate cuts. With a foreground component keep them behind it.
    for(const [i,p] of solitary.entries()) {
      const u=solitary.length===1?.5:i/(solitary.length-1)
      const q=stack(i,solitary.length)
      const pos:Vec=solitary.length===1?(n?[-1.24,-1.41,-1.22]:[0,0,0]):n?
        [(i%2?-1:1)*(1.37-.43*u),2.86*(.5-u),-1.18-1.05*u]:
        [q[0],1.45*(1-2*u),q[2]+.36*(1-2*u)]
      const r=n?min(.108,.42/sqrt(solitary.length)):min(.36,.55/sqrt(solitary.length))
      put(p,pos,r,mix(ash,blue,.5*(1-u)),true,unit([1,.24,.24]),unit([-.29,1,.2]))
    }
    return {nodes,byKey,links,extent:max(.5,extent)}
  }
  const sections=pockets(solitary)
  const pcount=sections.length
  const layers=[
    [-.65,1.49,-.87,.18,.43,-.53],
    [.71,-1.42,-.87,.73,-.5,.2],
    [-.9,-.95,-1.57,-1.14,.46,-.77],
    [.93,.68,-1.53,1.24,-.46,.49],
    [-.16,-1.78,-2.19,.33,-.64,.69],
    [.13,1.81,-2.45,-.31,.74,.34],
  ] as const
  let start=0
  for(let i=0;i<pcount;i++) {
    const count=sections[i]!, cluster=min(layers.length,max(1,Math.ceil(sqrt(pcount*1.26))))
    const slot=Math.floor(i*cluster/pcount),[cx,cy,cz,theta,pitch,curve]=layers[slot]!
    const level=i-Math.ceil(slot*pcount/cluster)
    const depth=level-.5*(Math.ceil((slot+1)*pcount/cluster)-Math.ceil(slot*pcount/cluster)-1)
    const dist=pcount>2?.18:.29
    const m=min(count,Math.ceil(sqrt(count*2.9))),h=Math.ceil(count/m)
    const w=min(1.09,sqrt(count)*.054+.08)*(n?1:1.15)
    const len=w/m*1.39
    const center:Vec=n||pcount>2?[cx,cy,cz]:i?[.4,.76,-.5]:[-.4,-.76,.5]
    const hue=mix(ash,blue,.65*(1-start/solitary.length))
    for(let j=0;j<count;j++){
      const x=((j%m)+.5)/m*2-1, y=(Math.floor(j/m)+.5)/h*2-1
      const u=x*w, v=(y*.37+curve*(x*x-.46))*w
      const a=depth*dist
      const q=v*cos(pitch)-a*sin(pitch)
      const xyz=add(center,[u*cos(theta)-q*sin(theta), u*sin(theta)+q*cos(theta), a*cos(pitch)+v*sin(pitch)+.35*u])
      const dy=curve*2*x*cos(pitch)
      const tangent=unit([cos(theta)-dy*sin(theta),sin(theta)+dy*cos(theta),curve*2*x*sin(pitch)+.35])
      const color=scale(hue,n&&count>22?.82:1.08)
      put(solitary[start+j]!,xyz,len*.46,color,true,tangent)
    }
    start+=count
  }
  return {nodes,byKey,links,extent:max(.5,extent)}
}
const lens=(width:number,height:number)=>min(width,height)*1.17
export function fitCurrents(scene:Scene,width:number,height:number) {
  let d=.5
  if(width<=0 || height<=0) return scene.extent*3
  const f=lens(width,height)
  if(width>height*1.24) [width,height]=[height,width]
  for(const p of scene.nodes) d=max(d,p.z+p.radius+f*max((abs(p.x)+p.radius)/width,(abs(p.y)+p.radius)/height)*2.21)
  return d
}
