import { expect,it } from 'vitest'
import { compareAt,prepare,unpack,type Topology } from '../src/history-space.ts'
import { refine } from '../src/history-volume.ts'
import { projector } from '../src/spatial-camera.ts'

function history(n:number):Topology{
  const keys=Array.from({length:n},(_,i)=>'log:'+i)
  return {
    keys,times:keys.map((_,i)=>new Date(1030612123000+Math.floor(i/6)).toISOString()),
    ranks:keys.map(()=>1),status:keys.map(()=>undefined),states:keys.map(()=>'normal'),domains:keys.map(()=>'activity'),
    edges:[],groups:[],primary:keys[0],current:undefined,
  }
}
it('keeps both directions at a junction, including every unaltered use',()=>{
  const data=history(25)
  for(let i=1;i<25;i++){
    const [from,to]=i%2?['log:0','log:'+i]:['log:'+i,'log:0']
    data.edges.push({from:from!,to:to!,why:'原件',effect:i===2?'counter':'preserve'})
  }
  const scene=unpack(prepare(data))
  expect(scene.incident[0]).toHaveLength(24)
  expect(scene.nodes[0]).toMatchObject({before:12,after:12})
  expect(scene.edges.filter(e=>e.effect==='counter')).toHaveLength(1)
  expect(scene.edges.filter(e=>e.effect==='preserve')).toHaveLength(23)
})

it('puts the owning exchange behind its actual read and keeps the two uses distinct',()=>{
  const data=history(6)
  data.keys=['exchange:a','log:read','memory:observation','memory:assumption','session:1','log:other']
  data.domains[2]=data.domains[3]='memory'
  data.edges=[
    {from:'session:1',to:'exchange:a',why:'所属会话',context:true},
    {from:'exchange:a',to:'log:read',why:'记录于此回合',context:true},
    {from:'log:read',to:'memory:observation',why:'观察材料'},
    {from:'log:read',to:'memory:assumption',why:'检验反例',effect:'counter'},
  ]
  const scene=unpack(prepare(data,false))
  const read=scene.nodes[1]!,turn=scene.nodes[0]!,session=scene.nodes[4]!
  const project=projector({width:352,height:446,dpr:2,yaw:0,pitch:0,distance:7.5,target:[0,0,0]})
  const a=project(read),b=project(turn)
  expect(turn.z).toBeLessThan(read.z)
  expect(session.z).toBeLessThan(turn.z)
  expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThan(76)
  expect(scene.incident[1]!.filter(e=>!e.context).map(e=>e.why)).toEqual(['观察材料','检验反例'])
  expect(scene.incident[5]).toEqual([])
})
it('compares at current positions without transferring later evidence or status to the earlier reading',()=>{
  const first=history(23),next=history(47)
  first.edges.push({from:'log:1',to:'log:0',why:'依据'})
  next.edges.push(...first.edges,{from:'log:41',to:'log:0',why:'反例',effect:'counter'})
  next.states[0]='restricted'
  const a=prepare(first),b=unpack(prepare(next))
  const reading=compareAt(a,b)!
  expect(reading.nodes.length).toBe(23)
  expect(reading.byKey.has('log:41')).toBe(false)
  expect(reading.incident[0]).toHaveLength(1)
  expect(reading.nodes[0]!.state).toBe('normal')
  expect(b.nodes[0]!.state).toBe('restricted')
  for(const p of reading.nodes){
    const {x,y,z,radius,angle}=b.byKey.get(p.key)!
    expect(p).toMatchObject({x,y,z,radius,angle})
  }
  b.byKey.delete('log:14')
  expect(compareAt(a,b)).toBeUndefined()
})
it('does not connect independent observations even when their complete timestamps coincide',()=>{
  const data=history(1010)
  data.times.fill(data.times[0])
  const scene=unpack(prepare(data))
  expect(scene.edges).toEqual([])
  expect(scene.byKey.size).toBe(data.keys.length)
  expect(new Set(scene.nodes.map(p=>[p.x,p.y,p.z].join())).size).toBe(data.keys.length)
})
it('keeps all 10000 originals and 9950 directed revisions, with one end per uninterrupted chain',()=>{
  const data=history(10000)
  for(let i=0;i<10000;i++){
    const group=Math.floor(i/200),version=i%200+1
    data.keys[i]='intent:'+version+'/'+group;data.domains[i]='intent';data.status[i]='done';data.states[i]='closed'
    if(version>1)data.edges.push({from:data.keys[i-1]!,to:data.keys[i]!,why:'修订',effect:'revision'})
  }
  const scene=unpack(prepare(data))
  expect(scene.nodes.every(p=>Number.isFinite(p.x+p.y+p.z+p.radius)&&p.radius>0)).toBe(true)
  expect(scene.edges).toHaveLength(9950)
  expect(scene.nodes.filter(p=>p.end).map(p=>p.key)).toEqual(data.keys.filter(k=>k.startsWith('intent:200/')))
  const sample=scene.byKey.get('intent:126/3')!
  expect(scene.incident[sample.i]!.map(e=>scene.nodes[e.a===sample.i?e.b:e.a]!.key)).toEqual(['intent:125/3','intent:127/3'])
  for(const distance of [.08,.4,2,7.5])for(const yaw of [0,1.05,3.1]){
    const view={width:390,height:630,dpr:2,yaw,pitch:-.13,distance,target:[sample.x,sample.y,sample.z] as [number,number,number]}
    const project=projector(view)
    const exact=scene.nodes.filter(p=>{
      const q=project(p)
      return q.depth>.002&&q.radius>=9&&q.x>-q.radius*1.6&&q.x<view.width+q.radius*1.6&&q.y>-q.radius*1.6&&q.y<view.height+q.radius*1.6
    })
    const seen=new Set(refine(scene.tree!,scene.nodes,view,9))
    expect(exact.filter(p=>!seen.has(p)).map(p=>p.key)).toEqual([])
  }
})

it('keeps both referenced work and earlier independent addresses across the old 108-record boundary',()=>{
  const sample=(n:number)=>{
    const data=history(n)
    data.times=data.keys.map((_,i)=>new Date(1700000000000+i*1000).toISOString())
    data.edges=[
      {from:'log:3',to:'log:5',why:'材料'},
      {from:'log:5',to:'log:9',why:'检验反例',effect:'counter'},
      {from:'log:5',to:'log:10',why:'观察材料'},
      {from:'log:1',to:'log:5',why:'记录于此回合',context:true},
    ]
    data.domains[9]=data.domains[10]='memory'
    data.states[9]='restricted'
    return unpack(prepare(data,false))
  }
  const a=sample(108),b=sample(109)
  expect(a.tree).toBeUndefined()
  expect(b.edges).toEqual(a.edges)
  expect(b.incident[108]).toEqual([])
  const project=projector({width:390,height:604,dpr:2,yaw:0,pitch:0,distance:7.5,target:[0,0,0]})
  const delta=a.nodes.map(p=>{
    const u=project(p),v=project(b.byKey.get(p.key)!)
    return Math.hypot(u.x-v.x,u.y-v.y)
  })
  expect(Math.max(...delta)).toBeLessThan(3)
})

it('preserves a correction at its source without attributing the old conclusions to its replacement',()=>{
  const base=history(23),changed=history(24)
  for(const data of [base,changed]){
    for(const i of [0,1,2,3,4,23])if(i<data.keys.length){
      data.keys[i]='memory:'+i
      data.domains[i]='memory'
    }
    for(const [a,b] of [[0,2],[1,2],[2,3],[2,4]] as const){
      const lost=data===changed&&a!==1
      data.edges.push({from:data.keys[a]!,to:data.keys[b]!,why:lost?'原有依据':'依据',effect:lost?'withdrawn':undefined})
    }
  }
  changed.states[0]='replaced'
  changed.states[23]='revised'
  for(const i of [2,3,4])changed.states[i]='invalid'
  changed.edges.push({from:'memory:0',to:'memory:23',why:'修订',effect:'revision'})
  const a=unpack(prepare(base)),b=unpack(prepare(changed))
  for(const {key,x,y,z} of a.nodes)expect(b.byKey.get(key)).toMatchObject({x,y,z})
  expect(b.incident[23]).toHaveLength(1)
  expect(b.incident[23]![0]).toMatchObject({a:0,b:23,effect:'revision'})
  expect(b.edges.filter(e=>e.effect==='withdrawn')).toHaveLength(3)
  expect(b.incident[1]).toEqual(a.incident[1])
})

it('uses the actual revision order for the shared cross-sections and rejects a fork or a cycle',()=>{
  const data=history(8)
  data.times.fill(data.times[0])
  for(const [a,b] of [[2,0],[0,3],[1,4],[1,5],[6,7],[7,6]] as const){
    data.edges.push({from:data.keys[a]!,to:data.keys[b]!,why:'修订',effect:'revision'})
  }
  const {nodes}=prepare(data)
  expect(nodes.filter(p=>p.end).map(p=>p.i)).toEqual([3])
  expect(nodes.filter(p=>p.edition!=null).map(p=>p.i)).toEqual([0,2,3])
  for(const [a,b] of [[2,0],[0,3]] as const){
    const p=nodes[a]!,q=nodes[b]!
    expect(p.tile!.group).toBe(q.tile!.group)
    expect(q.tile!.row).toBe(p.tile!.row+1)
    for(const [i,k] of (['x','y','z'] as const).entries())
      expect(p[k]+p.tile!.v[i]!).toBeCloseTo(q[k]-q.tile!.v[i]!,11)
  }
})

it('carries current section geometry into a saved view without transferring later records or batch sizes',()=>{
  const first=history(20),second=history(60)
  for(const data of [first,second]){
    data.times.fill('2021-01-02T00:00:00Z')
    data.times[0]='2001-02-03T04:05:06Z'
    data.times[1]='2021-01-01T00:00:00Z'
  }
  const now=unpack(prepare(second,false))
  const prior=compareAt(prepare(first,false),now)!
  expect(prior.nodes).toHaveLength(20)
  expect(prior.edges).toEqual([])
  expect(prior.nodes.every(p=>p.tile&&Number.isFinite(p.x+p.y+p.z+p.radius))).toBe(true)
  expect(prior.nodes[0]!.period).not.toEqual(prior.nodes[2]!.period)
  expect(prior.nodes[2]!.burst).toBe(19)
  expect(now.nodes[2]!.burst).toBe(59)
  for(const p of prior.nodes){
    const q=now.byKey.get(p.key)!
    expect(p.tile!.u).toEqual(q.tile!.u)
    expect(p.tile!.v).toEqual(q.tile!.v)
  }
})
