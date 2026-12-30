import { expect, it } from 'vitest'
import { prepare, unpack, type Topology } from '../src/history-space.ts'
import { passageSite, readingDistance, readingUses, regionDistance, regions } from '../src/history-reading.ts'
import { weave } from '../src/history-weave.ts'
import { projector, type View } from '../src/spatial-camera.ts'

const view:View={width:352,height:446,dpr:2,distance:7.5,pitch:0,yaw:0,target:[0,0,0]}
function sample():Topology {
  const keys=Array.from({length:400},(_,i)=>i>=200?'log:'+i:'intent:'+(i%100+1)+'/'+Math.floor(i/100))
  const edges=keys.flatMap((to,i)=>i<200&&i%100?
    [{from:keys[i-1]!,to,why:'意图修订',effect:'revision' as const}]:[])
  return {
    keys,edges,times:keys.map((_,i)=>new Date(1700000000000+i*78).toISOString()),ranks:keys.map(()=>1),
    status:keys.map((_,i)=>i>=200?undefined:'done'),states:keys.map((_,i)=>i>=200?'normal':'closed'),
    domains:keys.map((_,i)=>i>=200?'activity':'intent'),groups:[],primary:keys[0],current:undefined,
  }
}
it('opens each expanse on an actual record with a second, closer stop',()=>{
  const s=unpack(prepare(sample(),false))
  const groups=regions(s)
  expect(groups.map(g=>g.label)).toEqual(['独立记录 200','2 组修订 · 200 版'])
  expect(s.tree).toBeUndefined()
  expect(s.edges).toHaveLength(198)
  for(const {anchor} of groups) {
    expect(s.byKey.get(anchor.key)).toBe(anchor)
    const {x,y,z}=anchor
    const medium=regionDistance(s.fit,anchor)
    const near=readingDistance(view,s.fit,s,anchor)
    expect(medium).toBeLessThan(s.fit)
    expect(near).toBeLessThan(medium)
    const project=projector({...view,target:[x,y,z],distance:near})
    expect(project(anchor)).toMatchObject({x:176,y:223})
    expect(project(anchor).radius).toBeGreaterThan(5)
  }
})
it('keeps a fork and its actual use out of uninterrupted edition counts',()=>{
  const data=sample()
  data.edges.push({from:data.keys[47]!,to:data.keys[245]!,effect:'counter',why:'检验反例'})
  const s=unpack(prepare(data,false))
  expect(regions(s).map(g=>g.count)).toEqual([199,100])
  const e=s.edges.at(-1)!,p=s.nodes[e.a]!,q=s.nodes[e.b]!
  expect(p.tile).toBeUndefined()
  expect(q.tile).toBeUndefined()
  expect(s.incident[p.i]).toHaveLength(3)
  weave(s)
  expect(e.sites).toHaveLength(3)
  for(const [i,site] of e.sites!.entries()) {
    const {x,y,z}=passageSite(p,q,e,i)
    expect([x,y,z]).toEqual(site)
    expect([x,y,z].every(Number.isFinite)).toBe(true)
  }
  for(const part of [p,q])expect(readingDistance(view,s.fit,s,part)).toBeLessThan(s.fit)
})

it('frames both uses of a reading even when its producer and session come first',()=>{
  const t=sample()
  const key=t.keys[235]!
  t.edges.push({from:t.keys[225]!,to:key,why:'实践产出'},
    {from:t.keys[226]!,to:key,why:'关联会话',context:true},
    {from:key,to:t.keys[232]!,why:'观察材料'},
    {from:key,to:t.keys[236]!,why:'检验反例',effect:'counter'})
  const scene=unpack(prepare(t,false))
  const p=scene.byKey.get(key)!
  expect(scene.incident[p.i]).toHaveLength(4)
  expect(readingUses(scene,p).map(e=>e.why)).toEqual(['检验反例','观察材料','实践产出'])
})

it('opens both sides of an indexed joint use without moving existing work or inferring links from counts',()=>{
  const data=sample()
  data.edges.push({from:data.keys[224]!,to:data.keys[226]!,why:'依据'})
  const [a,b,c,use,also]=['event:a','event:b','event:c','intent:1/ab','intent:1/bc'] as const
  data.ranges=[{key:b,first:a,last:c,events:3,intents:2,direct:4,joins:2,shared:1,cross:0}]
  const initial=prepare(data,false)
  expect(initial.edges).toHaveLength(data.edges.length)
  const group=[a,b,c,use,also]
  data.groups.push(group)
  for(const key of group){
    const event=key.startsWith('event:')
    data.keys.push(key)
    data.times.push(data.times[0])
    data.domains.push(event?'activity':'intent')
    data.states.push(event?'normal':'closed')
    data.status.push(event?undefined:'done')
    data.ranks.push(1)
  }
  for(const [from,to] of [[a,use],[b,use],[b,also],[c,also]] as const)
    data.edges.push({from,to,why:'依据观察'})
  for(const selected of [use,b]){
    const scene=unpack(prepare({...data,inspecting:selected},false))
    const p=scene.byKey.get(selected)!
    const distance=readingDistance(view,scene.fit,scene,p)
    const project=projector({...view,target:[p.x,p.y,p.z],distance})
    const endpoints=scene.incident[p.i]!.map(e=>project(scene.nodes[p.i===e.b?e.a:e.b]!))
    expect(endpoints).toHaveLength(2)
    for(const q of endpoints)expect(Math.min(q.x,q.y,view.width-q.x,view.height-q.y)).toBeGreaterThan(q.radius)
    expect(Math.abs(endpoints[0]!.x-endpoints[1]!.x)).toBeGreaterThan(endpoints[0]!.radius+endpoints[1]!.radius)
    expect(scene.nodes.slice(0,initial.nodes.length)).toEqual(initial.nodes)
    expect(scene.layers).toEqual(initial.layers)
  }
})
