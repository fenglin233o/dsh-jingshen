import {expect,it} from 'vitest'
import {belonging,fresh,reading} from '../src/history-motion.ts'
import {prepare,topology,unpack} from '../src/history-space.ts'
import type {ActivityMap,Point,Edge} from '../src/activity-map.ts'

const point=(key:string,status?:string,corrected=false):Point=>({key,id:key,kind:key.split(':')[0] as Point['kind'],title:key,rank:12,status,corrected})
function graph(points:Point[],edges:Edge[]=[]){
  const inputs=new Map<string,Edge[]>(),outputs=new Map<string,Edge[]>()
  for(const e of edges){
    inputs.set(e.to,[...inputs.get(e.to)??[],e]);outputs.set(e.from,[...outputs.get(e.from)??[],e])
  }
  return {points,byKey:new Map(points.map(p=>[p.key,p])),inputs,outputs,groups:[]} as unknown as ActivityMap
}
const scene=(m:ActivityMap)=>unpack(prepare(topology(m)))
it('shows the recorded turn of a verified candidate without attaching an adjacent check',()=>{
  const ids=['session:owner','exchange:begin','change:one','exchange:verify','tool:check']
  const s=scene(graph(ids.map((key,i)=>point(key,i===2?'verified':undefined)),[
    {from:ids[0]!,to:ids[1]!,why:'所属会话',context:true},
    {from:ids[1]!,to:ids[2]!,why:'记录于此回合',context:true},
    {from:ids[0]!,to:ids[3]!,why:'所属会话',context:true},
    {from:ids[3]!,to:ids[4]!,why:'记录于此回合',context:true},
  ]))
  expect(reading(s,ids[2])).toMatchObject([{nodes:[2],edges:[]}])
  expect(belonging(s,ids[2]).map(b=>b.nodes)).toEqual([[1,2],[0,1]])
  expect(belonging(s)).toEqual([])
})
it('keeps the counterexample and retained use together, excluding coincident membership',()=>{
  const ids=['memory:method','run:1','material:1','memory:prediction','memory:observation','exchange:other']
  const s=scene(graph(ids.map(k=>point(k)),[
    {from:ids[5]!,to:ids[2]!,why:'回合',context:true},
    {from:ids[0]!,to:ids[1]!,why:'依此实践'},
    {from:ids[1]!,to:ids[2]!,why:'实践产出'},
    {from:ids[2]!,to:ids[3]!,why:'检验反例',effect:'counter'},
    {from:ids[2]!,to:ids[4]!,why:'观察材料'},
  ]))
  for(const key of [undefined,ids[4],ids[3],ids[2]]){
    const beats=reading(s,key)
    expect(beats.map(b=>b.nodes)).toEqual([[0,1],[1,2],[2,3,4]])
    expect(beats.map(b=>b.edges.map(i=>s.edges[i]!.why))).toEqual([['依此实践'],['实践产出'],['检验反例','观察材料']])
  }
  expect(reading(s,ids[5]).flatMap(b=>b.edges)).toEqual([])
  expect(belonging(s,ids[2])).toEqual([])
})
it('traces an owner correction back to the old use, without transferring it to the replacement',()=>{
  const p=['old','east','gap','other','new'].map(v=>point('memory:'+v,v==='old'?'superseded':v==='gap'||v==='other'?'依据失效':'accepted',v==='new'))
  const old=graph([point('memory:old','accepted'),p[1]!,point('memory:gap'),point('memory:other')])
  const next=graph(p,[{from:'memory:old',to:'memory:new',why:'修订',effect:'revision'},
    {from:'memory:old',to:'memory:gap',why:'原有依据',effect:'withdrawn'},
    {from:'memory:east',to:'memory:gap',why:'依据'},
    {from:'memory:gap',to:'memory:other',why:'原有依据',effect:'withdrawn'}])
  const change=fresh(old,next)
  expect(change?.key).toBe('memory:new')
  const beats=reading(scene(next),change!.key)
  expect(beats.map(b=>b.direction)).toEqual([-1,1,1])
  expect(beats.map(b=>b.nodes)).toEqual([[4,0],[0,2,1],[2,3]])
  expect(fresh(next,next)).toBeUndefined()
})
it('does not infer a decision from an opportunity or a revision from a decision',()=>{
  const m=graph([point('event:e'),point('opportunity:o'),point('decision:d')],[
    {from:'event:e',to:'opportunity:o',why:'触发思考'},
    {from:'opportunity:o',to:'decision:d',why:'作出决定'}])
  expect(reading(scene(m)).map(b=>b.nodes)).toEqual([[0,1],[1,2]])
  expect(reading(scene(graph(m.points.slice(0,2),m.inputs.get('opportunity:o')))).map(b=>b.nodes)).toEqual([[0,1]])
})
it('distinguishes an archive window from a change and preserves address-bearing ranges',()=>{
  const key='event:abc'
  const groups=[{key,events:33,intents:12,shared:4,joins:5,direct:17,cross:0,first:key,last:'event:xyz'}]
  const archive={groups,total:45,rows:45,direct:17,independent:20,shown:0}
  const m={...graph([]),archive},n={...graph([point(key)]),archive:{...archive,shown:1,active:key}}
  expect(fresh(m,n)).toBeUndefined()
  expect(fresh(n,m)).toBeUndefined()
  expect(fresh(m,{...m,archive:{...archive,total:46,rows:46,newest:'event:new'}})).toEqual({key:'event:new',archived:true})
  const s=scene(m)
  expect(s.layers?.[0]).toMatchObject({key,rows:45,joins:5})
  expect(s.nodes).toHaveLength(0)
  expect(s.edges).toHaveLength(0)
})
