import { expect,it } from 'vitest'
import { control,unpack,type Mark,type Passage } from '../src/history-space.ts'
import { weave,stride } from '../src/history-weave.ts'
import { movement,type ReliefMotion } from '../src/history-light.ts'

function mark(i:number,x:number,y:number,z=0):Mark{
  return {key:'log:'+i,i,kind:'log',domain:'activity',state:'normal',time:40,x,y,z,
    radius:.3,before:0,after:0,context:0,angle:0,emphasis:1}
}
function inspect(nodes:Mark[],edges:Passage[]){
  const {vertices,indices,fullCount}=weave(unpack({nodes,edges,fit:7.5}))
  const used=new Set(indices.subarray(0,fullCount))
  expect(vertices.every(Number.isFinite)).toBe(true)
  expect(new Set(indices).size).toBe(vertices.length/stride)
  expect(indices.length%3).toBe(0)
  return Array.from([...used].sort((a,b)=>a-b),i=>{
    const row=vertices.subarray(i*stride,(i+1)*stride)
    return {point:Array.from(row.subarray(0,3)),t:row[3],v:row[4],record:row[5],other:row[6],edge:row[7],kind:row[8],face:row[19]}
  })
}
it('divides the actual reading between its two uses, and leaves membership below it',()=>{
  const source={...mark(0,0,0),after:2,context:1}
  const restriction={...mark(1,1.4,.83,-.4),before:1}
  const retained={...mark(2,1.6,-.64,.24),before:1}
  const owner={...mark(3,-.7,.35,-1.6),context:1}
  const edges:Passage[]=[
    {a:0,b:1,effect:'counter',context:false},{a:0,b:2,effect:'support',context:false},
    {a:3,b:0,effect:undefined,context:true},
  ]
  const strokes=inspect([source,restriction,retained,owner],edges)
  const foot=(id:number,x=0)=>strokes.find(p=>p.edge===id&&p.t===0&&p.v===x)!.point
  expect(foot(2)[1]).toBeLessThan(0)
  expect(foot(1)[1]).toBeGreaterThan(0)
  expect(foot(2,1)).toEqual(foot(1,-1))
  expect(new Set(strokes.filter(p=>p.edge===3).map(p=>p.kind))).toEqual(new Set([1]))
  const use=strokes.find(p=>p.edge===1&&p.t===.5&&p.v===0&&p.face===1)!
  expect(use).toMatchObject({record:1,other:2,kind:3})
  const bend=control(source,restriction,edges[0]!)
  expect(use.point.slice(0,2)).toEqual([restriction.x,restriction.y].map((v,i)=>expect.closeTo((v+2*bend[i]!)/4,5)))
  expect(edges[0]!.sites![1]).toEqual(use.point.map(n=>expect.closeTo(n,5)))
  const middle=strokes.filter(p=>p.edge===2&&p.t===.5)
  const front=middle.find(p=>p.v===0&&p.face===1)!
  const back=middle.find(p=>p.v===0&&p.face===-1)!
  expect(front.point[2]!-back.point[2]!).toBeGreaterThan(.10)
  expect(new Set(middle.map(p=>p.point[2])).size).toBeGreaterThan(4)
})

it('moves the shared source once and acts differently on the two receiving slopes',()=>{
  const nodes=[mark(0,0,0),mark(1,1,.6),mark(2,1,-.6),mark(3,2,1)]
  nodes[1]!.state='restricted'
  const scene=unpack({nodes,fit:7.5,edges:[
    {a:0,b:1,effect:'counter',context:false},{a:0,b:2,effect:'support',context:false},
  ]})
  const step:ReliefMotion={nodes:[0,1,2],edges:[0,1],direction:1,progress:.34,live:false}
  const shifts=movement(scene,step)
  expect(shifts[2]).toBeGreaterThan(.1)
  expect(shifts[6]).toBeLessThan(0)
  expect(shifts[10]).toBeGreaterThan(0)
  expect(shifts[14]).toBe(0)
  expect(movement(scene,{...step,direction:-1})[2]).toBeLessThan(shifts[2]!)
  expect(movement(scene,{...step,progress:1})[10]).toBeCloseTo(0)
  expect(movement(scene,{...step,progress:0})[2]).toBeCloseTo(0)
})

it('severs every withdrawn stroke in the mesh but retains one side of a limitation',()=>{
  const nodes=[mark(0,0,0),mark(1,2,0)]
  const spanning=(effect:Passage['effect'])=>{
    const edges=[{a:0,b:1,context:false,effect}]
    const {vertices:v,indices,fullCount}=weave(unpack({nodes,edges,fit:7.5}))
    let count=0
    for(let j=0;j<fullCount;j+=3){
      const a=indices[j]!*stride,b=indices[j+1]!*stride
      if(v[a+7]===1&&v[a+3]!<=.57&&v[b+3]!>.57)count++
    }
    return count
  }
  expect(spanning('withdrawn')).toBe(0)
  expect(spanning('counter')).toBeGreaterThan(0)
  expect(spanning('counter')).toBeLessThan(spanning('support'))
})

it('frames both surviving ends of a withdrawal and the supported side of a limitation',()=>{
  const nodes=[mark(0,0,0),mark(1,2,.7,-.4)]
  for(const effect of ['withdrawn','rejected','pending','counter','limited','conflict'] as const){
    const edge:Passage={a:0,b:1,context:false,effect}
    const surface=inspect(nodes,[edge]).filter(p=>p.edge===1&&p.face===1)
    const sites=edge.sites!.map(point=>surface.find(p=>Math.hypot(
      p.point[0]!-point[0],p.point[1]!-point[1],p.point[2]!-point[2])<1e-5)!)
    expect(sites).toHaveLength(3)
    expect(sites.every(Boolean)).toBe(true)
    expect(sites[0]!.t).toBeLessThan(.5)
    expect(sites[2]!.t).toBeGreaterThan(.5)
    if(effect==='withdrawn'||effect==='rejected'||effect==='pending')expect(sites[1]!.t).toBeLessThan(.5)
    else expect(sites[1]!.t).toBe(.5)
  }
})

it('shares the 3D cut between successive versions and never joins independent slices by time',()=>{
  const nodes=Array.from({length:4},(_,i):Mark=>({
    ...mark(i,i*.12,i*.4,i*.21),
    tile:{u:[.5,.13+i*.02,-.22],v:[.05,.19,.095],group:i<2?2:3,row:i%2,index:0,count:1},
    edition:i<2?.2+i*.5:undefined,burst:i<2?undefined:2,
  }))
  const surface=inspect(nodes,[{a:0,b:1,effect:'revision',context:false}])
  expect(new Set(surface.map(p=>p.record))).toEqual(new Set([1,2,3,4]))
  const rim=(id:number,t:number)=>surface.filter(p=>p.record===id&&p.t===t).sort((a,b)=>a.v!-b.v!).map(p=>p.point)
  const seam=rim(1,1).filter(p=>rim(2,0).some(q=>q.every((v,i)=>p[i]===v)))
  expect(seam).toHaveLength(4)
  expect(rim(3,1)).not.toEqual(rim(4,0))
  expect(new Set(surface.filter(p=>p.edge).map(p=>[p.record,p.other,p.edge].join('/')))).toEqual(new Set(['2/1/1']))
})

it('retains every static address and never bridges a missing revision or a row during distant motion',()=>{
  const nodes=Array.from({length:512},(_,i):Mark=>({
    ...mark(i,(i%16)*.12,Math.floor(i/16)*.09,.2),radius:.02,
    tile:{u:[.055,0,.01],v:[0,.04,.015],group:i<256?2:3,
      row:i<256?i:Math.floor(i/16),index:i<256?0:i%16,count:i<256?1:16},
    edition:i<256?(i+.5)/256:undefined,burst:i<256?undefined:256,
  }))
  const edges:Passage[]=[]
  for(let i=1;i<256;i++)if(i!==77)edges.push({a:i-1,b:i,effect:'revision',context:false})
  const {vertices,indices,fullCount}=weave(unpack({nodes,edges,fit:7.5}))
  expect(fullCount).toBeGreaterThan(indices.length-fullCount)
  const seen=new Set<number>(),used=new Set<number>(),overview=new Set<number>()
  for(const [j,index] of indices.entries()){
    const k=index*stride
    const a=vertices[k+5]!-1,b=vertices[k+6]!-1,edge=vertices[k+7]!,material=vertices[k+8]!
    if(j<fullCount){
      seen.add(a)
      if(edge)used.add(edge)
      continue
    }
    if(overview.has(a))continue
    expect(edge).toBe(0)
    if(material===30){
      expect(nodes[a]!.tile!.row).toBe(nodes[b]!.tile!.row)
      expect(a).toBeGreaterThanOrEqual(256)
    }else{
      expect(material).toBe(31)
      expect(b).toBeLessThan(256)
      expect(a<77&&b>=77).toBe(false)
    }
    for(let i=a;i<=b;i++)overview.add(i)
  }
  expect(seen.size).toBe(nodes.length)
  expect(used.size).toBe(edges.length)
  expect(overview).toEqual(seen)
})

it('reduces sampling during distant drags without losing uses in a short history',()=>{
  const nodes=Array.from({length:18},(_,i)=>mark(i,i*.14,i%3,.021*i))
  const edges=nodes.slice(1).map((p,i):Passage=>({a:i,b:p.i,effect:i===3?'counter':'support',context:false}))
  const {vertices,indices,fullCount}=weave(unpack({nodes,edges,fit:7.5}))
  const moving=indices.subarray(fullCount)
  expect(moving.length).toBeGreaterThan(0)
  expect(moving.length).toBeLessThan(fullCount)
  const used=new Set(Array.from(moving,i=>vertices[i*stride+7]!).filter(Boolean))
  expect(used).toEqual(new Set(edges.map((_,i)=>i+1)))
})

it('keeps the original draw order and bounds even the widened corners on a close turn',()=>{
  const nodes=Array.from({length:704},(_,i):Mark=>({
    ...mark(i,i%16,Math.floor(i/16),.2),burst:704,
    tile:{u:[.055,.01,.01],v:[.02,.04,.015],group:1,row:i>>4,index:i%16,count:16},
  }))
  const {vertices:v,indices,fullCount,runs,boxes}=weave(unpack({nodes,edges:[],fit:7.5}))
  expect(boxes.length).toBeGreaterThan(7)
  expect(boxes.at(-7)).toBe(fullCount)
  const expected:number[]=[]
  let box=0,overflow=0
  for(let j=0;j<fullCount;j++){
    const k=indices[j]!*stride
    if(v[k+5]!==expected.at(-3))expected.push(j,v[k+5]!,v[k+6]!,v[k+7]!)
    if(j===boxes[box])box+=7
    for(let axis=0;axis<3;axis++){
      const x=v[k+axis]!+.34*v[k+4]!*v[k+16+axis]!
      overflow=Math.max(overflow,Math.abs(x-boxes[box+1+axis]!)-boxes[box+4+axis]!)
    }
  }
  expect(overflow).toBe(0)
  expect(Array.from(runs)).toEqual(expected)
})
