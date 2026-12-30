import type { ActivityMap } from './activity-map.ts'
import { buildCurrents, type Scene } from './spatial-geometry.ts'
import { surface, type Cache } from './spatial-surface.ts'

// A short-lived worker receives topology and timing, never texts, tools,
// capabilities or host sessions. Coordinates and paint data are transferred
// back in typed buffers, rather than cloning ten thousand UI objects.
export function topology(map:ActivityMap) {
  const groups = map.groups.filter(g=>!g.independent).map(g=>g.members.map(p=>p.key))
  return {
    keys:map.points.map(p=>p.key),
    times:map.points.map(p=>p.at),
    status:map.points.map(p=>p.status),
    ranks:map.points.map(p=>p.rank),
    groups, edges:[...map.inputs.values()].flat(),
  }
}
export function prepare(data:ReturnType<typeof topology>, cache?:Cache) {
  const points = data.keys.map((key,i)=>({key,kind:key.slice(0,key.indexOf(':')),at:data.times[i],rank:data.ranks[i]!,status:data.status[i]}))
  const index=new Map(points.map((p,i)=>[p.key,i]))
  const groups = data.groups.map(keys=>{
    const members=keys.map(k=>points[index.get(k)!]!)
    return {head:members[0]!,members,independent:false}
  })
  const inputs=new Map<string,typeof data.edges>(), outputs=new Map<string,typeof data.edges>()
  const append = (m:typeof inputs,k:string,e:typeof data.edges[number])=>{
    const bucket=m.get(k)
    if(bucket) bucket.push(e)
    else m.set(k,[e])
  }
  for(const e of data.edges){ append(inputs,e.to,e);append(outputs,e.from,e) }
  const scene=buildCurrents({points,groups,inputs,outputs})
  const {mesh,marks}=surface(scene,cache)
  const sites=new Float32Array(scene.nodes.length*17)
  for(const [i,p] of scene.nodes.entries()) {
    const j=i*17
    sites[j]=index.get(p.key)!; sites[j+1]=p.x; sites[j+2]=p.y; sites[j+3]=p.z; sites[j+4]=p.radius
    sites[j+5]=+p.independent
    sites.set(p.color,j+6)
    sites.set(p.axis,j+9);sites.set(p.along,j+12);sites[j+15]=+p.inactive;sites[j+16]=p.span
  }
  return {sites,extent:scene.extent,mesh,marks}
}
export type Prepared = ReturnType<typeof prepare>
export function unpack(data:Prepared,keys:string[],links:Scene['links']=[]):Scene {
  const nodes:Scene['nodes']=[],byKey:Scene['byKey']=new Map()
  for(let i=0;i<data.sites.length;i+=17) {
    const s=data.sites
    const p:Scene['nodes'][number]={key:keys[s[i]!]!,x:s[i+1]!,y:s[i+2]!,z:s[i+3]!,radius:s[i+4]!,index:i/17+1,
      independent:!!s[i+5],inactive:!!s[i+15],span:s[i+16]!,along:[s[i+12]!,s[i+13]!,s[i+14]!],
      color:[s[i+6]!,s[i+7]!,s[i+8]!],axis:[s[i+9]!,s[i+10]!,s[i+11]!]}
    nodes.push(p);byKey.set(p.key,p)
  }
  return {nodes,byKey,extent:data.extent,links}
}
