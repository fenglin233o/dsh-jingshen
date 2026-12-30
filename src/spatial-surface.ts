import type { Edge } from './activity-map.ts'
import { add, ash, coral, cross, distance, mint, mix, position, scale, sub, unit,
  type Dot, type Scene, type Vec } from './spatial-geometry.ts'

const { abs, max, min, sin, PI } = Math
export const limit = 256
const foreground = 14
export const stride = 14
export type Cache = { stamp:string; data:Float32Array }
const dot = (a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const front = (p:Dot)=>cross(p.axis,p.along)

// Codes select surface treatment, not additional entities. Every submitted
// triangle carries either a single site index or an actual pair of endpoints.
export const Face = {
  band:0, record:1, context:2, cut:3, limit:4, proposal:5, conflict:6, revision:7,
  mark:8, direction:9,
} as const
export function treatment(e:Edge) {
  if(e.context) return Face.context
  switch(e.effect) {
    case 'withdrawn':case 'rejected':return Face.cut
    case 'limited':return Face.limit
    case 'pending':return Face.proposal
    case 'counter':case 'conflict':return Face.conflict
    case 'revision':return Face.revision
    default:return Face.band
  }
}
type Sample={p:Vec; n:Vec; u:number; t:number; color:Vec}
function triangles(vertices:number) {
  let data=new Float32Array(vertices*stride),at=0
  const emit=(v:Sample,mode:number,from:number,to:number)=>{
    if(at+stride>data.length) {
      const grown=new Float32Array(max(stride*96,data.length*2))
      grown.set(data);data=grown
    }
    data.set(v.p,at);data[at+3]=v.u
    data.set(v.n,at+4);data[at+7]=v.t
    data.set(v.color,at+8);data[at+11]=mode
    data[at+12]=from;data[at+13]=to
    at+=stride
  }
  function strip(from:number,to:number,mode:number,width:number,steps:number,sample:(u:number,t:number)=>Sample) {
    const row=(t:number)=>Array.from({length:width+1},(_,i)=>sample(i*2/width-1,t))
    let a=row(0)
    for(let s=1;s<=steps;s++) {
      const b=row(s/steps)
      for(let i=0;i<width;i++) {
        emit(a[i]!,mode,from,to);emit(a[i+1]!,mode,from,to);emit(b[i]!,mode,from,to)
        emit(b[i]!,mode,from,to);emit(a[i+1]!,mode,from,to);emit(b[i+1]!,mode,from,to)
      }
      a=b
    }
  }
  return {strip,finish:()=>data.subarray(0,at)}
}

// A record is the common cross-section at which its references meet.
// Incoming and outgoing uses each partition the entire section. They have
// independent boundaries: two inputs and two uses never imply pairwise links.
type Slot = {center:number; radius:number}
export function ports(scene:Scene,edges:Edge[]) {
  const heads=new Map<string,Edge[]>(),tails=new Map<string,Edge[]>()
  const append=(m:Map<string,Edge[]>,k:string,e:Edge)=>{
    const list=m.get(k)
    if(list) list.push(e)
    else m.set(k,[e])
  }
  for(const e of edges) if(!e.context) {
    append(heads,e.from,e);append(tails,e.to,e)
  }
  function allocate(lists:Map<string,Edge[]>,other:'from'|'to') {
    const offsets=new Map<Edge,Slot>()
    for(const [key,records] of lists) {
      const axis=scene.byKey.get(key)!.axis
      const rank=(e:Edge)=>dot(position(scene.byKey.get(e[other])!),axis)
      records.sort((a,b)=>rank(a)-rank(b))
      for(const [i,e] of records.entries()) offsets.set(e,{center:(i*2+1)/records.length-1,radius:1/records.length})
    }
    return offsets
  }
  return {start:allocate(heads,'to'),end:allocate(tails,'from')}
}

// Transverse curvature is shared by the record and all its incident surfaces.
// The bend turns into depth, so the section remains visible from the side.
function section(p:Dot,u:number,v:number) {
  const r=p.radius
  const sweep=add(scale(p.axis,u),scale(front(p),-.35*u*u))
  const across=scale(sweep,r*(p.span?.68+.32*v*v:1))
  return add(position(p),add(across,scale(p.along,p.span*v+r*(.16*u+.18*u*u))))
}
function record(mesh:ReturnType<typeof triangles>,p:Dot) {
  const normal=front(p),r=p.radius,half=r*(p.independent?.39:.18)
  mesh.strip(p.index,0,Face.record,8,p.span?8:2,(u,t)=>{
    const v=2*t-1
    const crease=scale(add(scale(p.along,p.span?0:half*v),scale(normal,r*(.08-.08*abs(v)))),1-.68*u*u)
    const n=unit(add(add(normal,scale(p.axis,.76*u)),scale(p.along,.63*v)))
    return {p:add(section(p,u,v),crease),u,t,n,color:p.color}
  })
}

function detail(scene:Scene,edges:Edge[],records:Dot[]) {
  const mesh=triangles(records.length*96+edges.length*90)
  const slots=ports(scene,edges)
  for(const p of records) record(mesh,p)
  for(const e of edges) {
    const a=scene.byKey.get(e.from)!,b=scene.byKey.get(e.to)!
    const start=position(a),end=position(b)
    const chord=sub(end,start), d=distance(chord),axis=unit(chord)
    const mode=treatment(e)
    if(e.context) {
      // Screen-width trace along the measured separation. No port, ribbon,
      // arrow or evidence colour for membership. Stipple in the shader.
      mesh.strip(a.index,b.index,mode,1,1,(u,t)=>({p:mix(start,end,t),u,t,n:axis,color:ash}))
      continue
    }
    const first=slots.start.get(e)!,last=slots.end.get(e)!
    const reverse=dot(a.axis,b.axis)<0?-1:1
    const ca=section(a,first.center,1),cb=section(b,last.center,-1)
    const toward=(p:Dot)=>unit(add(axis,scale(p.along,dot(p.along,axis)<-.25?.32:.84)))
    const lead=toward(a),trail=toward(b)
    const middle=unit(add(a.axis,scale(b.axis,reverse)))
    const tangent=unit(sub(middle,scale(axis,dot(middle,axis))))
    const rise=unit(cross(tangent,axis))
    const split=mode===Face.cut, limited=mode===Face.limit, conflict=mode===Face.conflict
    const revised=mode===Face.revision
    const bank=Math.sign(last.center||first.center||axis[0]||1)
    const arc=add(scale(rise,d*(revised?.26:conflict?-.16:split?.044:.087)),scale(tangent,d*bank*(revised?.12:.103)))
    const control1=add(add(ca,scale(lead,d*.36)),arc)
    const control2=add(sub(cb,scale(trail,d*.36)),arc)
    const fromColor=split?scale(ash,.68):a.color
    const toColor=split?scale(ash,.65):revised||conflict?coral:b.inactive&&!a.inactive?mix(a.color,ash,.48):b.color
    const steps=edges.length>96?8:edges.length>36?14:26
    const width=edges.length>96?2:edges.length>36?4:8
    const sample=(u:number,t:number):Sample=>{
      const q=1-t, sine=sin(PI*t)
      const left=section(a,first.center+u*first.radius,1)
      const right=section(b,last.center+u*last.radius*reverse,-1)
      const curve=add(mix(ca,cb,t),add(scale(sub(control1,mix(ca,cb,1/3)),3*q*q*t),
        scale(sub(control2,mix(ca,cb,2/3)),3*t*t*q)))
      const aWidth=a.radius*first.radius,bWidth=b.radius*last.radius
      const radius=aWidth*q+bWidth*t
      const breadth=limited?1-.78*sine:split?1-.39*sine:1-.34*sine
      const side=mix(sub(left,ca),sub(right,cb),t)
      const across=scale(mix(side,scale(tangent,radius*u),sine*.52),breadth)
      const tilt=split?bank*.56:bank
      const bend=(tilt*u*.31-.27*u*u)*sine
      const p=add(curve,add(across,scale(rise,radius*bend)))
      const normal=unit(add(mix(front(a),scale(front(b),reverse),t),scale(tangent,.71*u-tilt*.69*sine)))
      let color=mix(fromColor,toColor,t)
      if(revised || conflict) color=mix(color,coral,sine*.92)
      else if(!split && !b.inactive) color=mix(color,mint,sine*.47)
      if(e.effect==='preserve'||e.effect==='support') color=mix(color,mint,sine*.73)
      return {p,u,t,n:normal,color}
    }
    // A withdrawn dependency still has *two* inspectable ends. Leave real
    // space between them, not a dark line over a continuous surface.
    if(split) {
      mesh.strip(a.index,b.index,mode,width,steps/2,(u,t)=>sample(u,t*(.324+.020*u)))
      mesh.strip(a.index,b.index,mode,width,steps/2,(u,t)=>sample(u,1-(1-t)*(.324-.020*u)))
    } else mesh.strip(a.index,b.index,mode,width,steps,sample)
  }
  return mesh.finish()
}

// In a dense view the GPU projects one compact vertex per remote record
// or unresolved-in-detail edge. Never build tessellated geometry per page
// for all 10k revisions. The focus buffer below is bounded independently.
export function surface(scene:Scene,cache?:Cache) {
  const dense=scene.links.length>limit
  const first=scene.nodes.findIndex(p=>p.independent)
  const count=first<0?scene.nodes.length:first
  const near=dense?min(foreground,count):scene.nodes.length-count<=36?scene.nodes.length:count
  const links=dense?scene.links.filter(e=>scene.byKey.get(e.from)!.index<=near&&scene.byKey.get(e.to)!.index<=near):scene.links
  const local=scene.nodes.slice(0,near)
  let mesh:Float32Array
  if(cache && !dense && count && near<scene.nodes.length) {
    const stamp=JSON.stringify([local,links])
    if(cache.stamp!==stamp) {
      cache.stamp=stamp
      cache.data=detail(scene,links,local)
    }
    // The worker transfers ownership of the result. Keep a separate cache.
    mesh=cache.data.slice()
  } else {
    if(cache?.stamp) {cache.stamp='';cache.data=new Float32Array(0)}
    mesh=detail(scene,links,local)
  }
  const marks=new Float32Array((scene.nodes.length-near+scene.links.length-links.length)*stride)
  let at=0
  function mark(x:number,y:number,z:number,r:number,axis:Vec,color:Vec,id:number,to=0) {
    marks[at]=x;marks[at+1]=y;marks[at+2]=z;marks[at+3]=r
    marks.set(axis,at+4);marks.set(color,at+8)
    marks[at+11]=to?Face.direction:Face.mark
    marks[at+12]=id;marks[at+13]=to;at+=stride
  }
  for(let i=near;i<scene.nodes.length;i++) {
    const p=scene.nodes[i]!
    mark(p.x,p.y,p.z,p.radius,p.axis,p.color,p.index)
  }
  if(dense) for(const e of scene.links) {
    const a=scene.byKey.get(e.from)!,b=scene.byKey.get(e.to)!
    if(a.index<=near && b.index<=near) continue
    const delta=sub(position(a),position(b)),d=distance(delta)
    const t=unit(delta),size=min(d*.17,b.radius*.89), offset=min(.5*d,b.radius+size*1.25)
    const color=e.context||e.effect==='withdrawn'?scale(ash,.58):e.effect==='revision'?coral:b.color
    mark(b.x+t[0]*offset,b.y+t[1]*offset,b.z+t[2]*offset,size,t,color,a.index,b.index)
  }
  return {mesh,marks}
}
export function focusSurface(scene:Scene,node:Dot) {
  const edges=scene.links.filter(e=>e.from===node.key || e.to===node.key)
  if(edges.length>limit) return new Float32Array(0)
  const keys=new Set([node.key])
  for(const e of edges) {keys.add(e.from);keys.add(e.to)}
  const sites=[...keys].map(key=>scene.byKey.get(key)!)
  const remote=(p:Dot)=>p.independent || p.index>foreground
  const links=edges.filter(e=>remote(scene.byKey.get(e.from)!) || remote(scene.byKey.get(e.to)!))
  return detail(scene,links,sites.filter(remote))
}

// Intersect the same triangles that were submitted, once on pointer-up.
// No per-frame readback, pick buffer, or route across an actual break.
export function hitSurface(mesh:Float32Array,origin:Vec,ray:Vec,focus=0) {
  let depth=100,found=0
  const [x,y,z]=ray
  for(let i=0;i<mesh.length;i+=3*stride) {
    const k=mesh[i+11]!
    if(k===Face.context) continue
    const j=i+stride,l=j+stride
    const ax=mesh[i]!,ay=mesh[i+1]!,az=mesh[i+2]!
    const ux=mesh[j]!-ax,uy=mesh[j+1]!-ay,uz=mesh[j+2]!-az
    const vx=mesh[l]!-ax,vy=mesh[l+1]!-ay,vz=mesh[l+2]!-az
    const px=y*vz-z*vy,py=z*vx-x*vz,pz=x*vy-y*vx
    const det=ux*px+uy*py+uz*pz
    if(abs(det)<1e-12) continue
    const dx=origin[0]-ax,dy=origin[1]-ay,dz=origin[2]-az
    const s=(dx*px+dy*py+dz*pz)/det
    if(s<0 || s>1) continue
    const qx=dy*uz-dz*uy,qy=dz*ux-dx*uz,qz=dx*uy-dy*ux
    const t=(x*qx+y*qy+z*qz)/det
    if(t<0 || s+t>1) continue
    const d=(vx*qx+vy*qy+vz*qz)/det
    if(d<.009 || d>=depth) continue
    const fraction=mesh[i+7]!*(1-s-t)+mesh[j+7]!*s+mesh[l+7]!*t
    if(k===Face.proposal && (fraction*11)%1>.60) continue
    depth=d
    const a=mesh[i+12]!,b=mesh[i+13]!
    found=!b || b===focus? a : a===focus || fraction>.5 ? b : a
  }
  return found
}
