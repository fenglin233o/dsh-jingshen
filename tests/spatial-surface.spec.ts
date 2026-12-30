import { expect, it } from 'vitest'
import { activityMap, type Edge } from '../src/activity-map.ts'
import { localReading } from '../src/activity-layout.ts'
import type { State } from '../src/panel-state.ts'
import { prepare, topology, unpack } from '../src/spatial-build.ts'
import { Face, focusSurface, hitSurface, limit, ports, stride, treatment } from '../src/spatial-surface.ts'
import { pointerRay, projector, type View } from '../src/spatial-camera.ts'

function history(corrected=false,extra=0){
  const memories=[
    {id:'north',state:corrected?'superseded':'active'},
    {id:'east',state:'active'},
    {id:'span',basis:['north','east']},
    {id:'time',basis:['span']},
    {id:'repeat',basis:['span']},
    ...corrected?[{id:'new',state:'accepted',replaces:'north',provenance:{kind:'owner'}}]:[],
  ].map((m,i)=>({...m,state:m.state??'active',statement:m.id,createdAt:new Date(i*1000+1000).toISOString(),
    meaning:{basis:'basis' in m?m.basis:[],usable:!corrected||m.id==='new'||m.id==='east'}}))
  const map=activityMap({mainId:'root',health:{},tasks:[],intentions:[],memories,
    activity:Array.from({length:extra},(_,i)=>({id:String(i),summary:'已记录',kind:'status'})),
  } as unknown as State)
  const data=topology(map)
  const {mesh,marks,...rest}=prepare(data)
  const scene=unpack({mesh,marks,...rest},data.keys,data.edges)
  return {scene,data,map,mesh,marks}
}
it('one real junction partitions its incoming and outgoing uses independently, with no pairwise shortcuts',()=>{
  const {scene,map,mesh}=history()
  const key='memory:span'
  const id=scene.byKey.get(key)!.index
  const {start,end}=ports(scene,scene.links)
  expect(scene.links).toHaveLength(4)
  for(const items of [map.inputs.get(key)!.map(e=>end.get(e)),map.outputs.get(key)!.map(e=>start.get(e))])
    expect(items.sort((a,b)=>a!.center-b!.center)).toEqual([{center:-.5,radius:.5},{center:.5,radius:.5}])
  expect(scene.nodes.filter(n=>n.span)).toEqual([scene.byKey.get(key)])
  expect(mesh.every(Number.isFinite)).toBe(true)
  const cuts=new Set<number>(),pairs=new Set<string>()
  for(let i=0;i<mesh.length;i+=stride) {
    const a=mesh[i+12]!,b=mesh[i+13]!
    if(!b) cuts.add(a)
    else pairs.add(a+'>'+b)
  }
  expect(cuts).toEqual(new Set(scene.nodes.map(n=>n.index)))
  expect(pairs).toEqual(new Set(scene.links.map(e=>scene.byKey.get(e.from)!.index+'>'+scene.byKey.get(e.to)!.index)))
  expect([...pairs].every(pair=>pair.split('>').includes(String(id)))).toBe(true)
  expect(localReading(map,map.byKey.get(key)!).note).toContain('2 项后续引用')
})
it('withdraws precisely three uses without reattaching the replacement or cutting an intact co-premise',()=>{
  const {scene,mesh,map}=history(true)
  const bands=new Map<string,{code:number;range:Set<number>}>()
  for(let i=0;i<mesh.length;i+=stride*3){
    const a=mesh[i+12]!,b=mesh[i+13]!
    if(!b) continue
    const key=[a,b].map(id=>scene.nodes[id-1]!.key.slice(7)).join('/')
    const band=bands.get(key)??{code:mesh[i+11]!,range:new Set<number>()}
    const steps=[mesh[i+7]!,mesh[i+stride+7]!,mesh[i+stride*2+7]!]
    if(band.code===Face.cut && !(Math.max(...steps)<.35 || Math.min(...steps)>.65))
      throw Error('Triangle bridges the empty interval '+key)
    steps.forEach(t=>band.range.add(t))
    bands.set(key,band)
  }
  expect(Object.fromEntries([...bands].map(([key,g])=>[key,g.code]))).toEqual({
    'north/new':Face.revision,'east/span':Face.band,'north/span':Face.cut,'span/time':Face.cut,'span/repeat':Face.cut,
  })
  for(const {code,range} of bands.values()){
    expect(range.has(0)&&range.has(1)).toBe(true)
    expect(range.has(.5)).toBe(code!==Face.cut)
  }
  expect(localReading(map,map.byKey.get('memory:span')!)).toEqual({note:'1 项依据失效，另有 1 项依据保留',detail:'2 项后续失去依据'})
})
it.each([[352,430],[900,384]])('follows a real triangle toward either end from a rotated %i × %i view',(width,height)=>{
  const {scene,mesh}=history()
  const a=scene.byKey.get('memory:north')!.index,b=scene.byKey.get('memory:span')!.index
  const view:View={width,height,dpr:2,target:[.11,-.09,.18],yaw:.19,pitch:-.23,distance:4}
  for(let i=0;i<mesh.length;i+=stride*3){
    if(mesh[i+12]!==a || mesh[i+13]!==b || Math.abs(mesh[i+3]!)>.02 || Math.abs(mesh[i+7]!-.45)>.02) continue
    const mean=(j:number)=>(mesh[i+j]!+mesh[i+j+stride]!+mesh[i+j+stride*2]!)/3
    const q=projector(view)({x:mean(0),y:mean(1),z:mean(2),radius:0,key:'sample'})
    const {origin,ray}=pointerRay(view,q.x,q.y)
    expect(hitSurface(mesh,origin,ray,a)).toBe(b)
    expect(hitSurface(mesh,origin,ray,b)).toBe(a)
    return
  }
  throw Error('No submitted triangle in the middle of the use')
})
it('distinguishes working and failed proposals, limited use, counterevidence and mere membership',()=>{
  const e={from:'a',to:'b',why:'修订'}
  expect(treatment({...e,context:true})).toBe(Face.context)
  expect(treatment({...e,effect:'pending'})).toBe(Face.proposal)
  expect(treatment({...e,effect:'rejected'})).toBe(Face.cut)
  expect(treatment({...e,effect:'limited'})).toBe(Face.limit)
  expect(treatment({...e,effect:'counter'})).toBe(Face.conflict)
})
it('keeps one distant mark per isolated row through transferred pages and never draws a path for it',()=>{
  const {data}=history(false,401)
  const cache={stamp:'',data:new Float32Array(0)}
  const a=prepare(data,cache)
  const copy=structuredClone(a,{transfer:[a.mesh.buffer,a.sites.buffer,a.marks.buffer]})
  const b=prepare(data,cache)
  expect(b.mesh).toEqual(copy.mesh)
  expect(b.marks.length).toBe(401*stride)
  expect(b.marks.every((v,i)=>i%stride!==13||v===0)).toBe(true)
  const empty=prepare({keys:[],groups:[],edges:[],status:[],times:[],ranks:[]})
  expect(empty.mesh.length+empty.sites.length+empty.marks.length).toBe(0)
})
it('bounds focused detail on a high-degree hub and preserves the complete relation index',()=>{
  const keys=Array.from({length:limit+3},(_,i)=>'intent:'+i)
  const edges:Edge[]=keys.slice(1).map(to=>({from:keys[0]!,to,why:'依据意图'}))
  const p=prepare({keys,groups:[keys],edges,status:[],times:[],ranks:keys.map(()=>1)})
  const scene=unpack(p,keys,edges)
  expect(scene.links.length).toBe(limit+2)
  expect(focusSurface(scene,scene.nodes[0]!)).toHaveLength(0)
  expect(focusSurface(scene,scene.nodes.at(-1)!)).not.toHaveLength(0)
  expect(p.marks.length/stride).toBe(2*(keys.length-14))
})
it('retains every shortcut in a branching history and falls back without dropping an observed loop',()=>{
  const keys=Array.from({length:10},(_,i)=>'memory:'+i)
  const use=(a:number,b:number):Edge=>({from:keys[a]!,to:keys[b]!,why:'依据'})
  const edges=Array.from({length:8},(_,i)=>use(i,i+1))
  edges.push(use(0,5),use(2,9),use(9,6))
  for(const links of [edges,[...edges,use(8,3)]]) {
    const p=prepare({keys,groups:[keys],edges:links,status:[],times:[],ranks:keys.map(()=>1)})
    const seen=new Set<string>()
    for(let i=0;i<p.mesh.length;i+=stride*3) if(p.mesh[i+13]) seen.add(p.mesh[i+12]+'-'+p.mesh[i+13])
    expect(seen.size).toBe(links.length)
    expect(p.mesh.every(Number.isFinite)).toBe(true)
  }
})
