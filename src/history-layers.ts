// One spatial sample for every index range. The extent and alignment of
// the second impression reflect actual sharing, never a link to an adjacent
// index range. The deposited colours overlap without outlining partitions.
import type {ArchiveLayer,Mark,Passage,Scene,Topology} from './history-space.ts'
import type {Vec} from './spatial-camera.ts'
import type {Plate,Tag} from './history-weave.ts'

// Only an actual resolved observation/intent neighbourhood can be lifted
// towards the reader. A link out to a task or a later revision keeps the
// whole component in the ordinary layout. The summary is never a source.
export function openRange(selected:Mark,part:Mark[],nodes:Mark[],edges:Passage[],omitted:Set<number>){
  if(part.some(p=>p.context||p.kind!=='event'&&p.kind!=='intent'))return
  const ids=new Set(part.map(p=>p.i))
  const links=edges.filter(e=>ids.has(e.a)||ids.has(e.b))
  const sources=new Map<number,number[]>()
  for(const e of links){
    if(!ids.has(e.a)||!ids.has(e.b)||e.why!=='依据观察'||e.effect||e.context||
       nodes[e.a]!.kind!=='event'||nodes[e.b]!.kind!=='intent')return
    const list=sources.get(e.b)??[]
    list.push(e.a);sources.set(e.b,list)
  }
  const main=selected.kind==='event'?[selected.i]:sources.get(selected.i)
  if(!main||!links.length)return
  // Keep co-premises distinct. Other observations enter from the side
  // of the selected premise with which they are actually used.
  const at=new Map(main.map((id,i)=>[id,i-(main.length-1)/2]))
  const neighbours=new Map<number,{sum:number;uses:number}>()
  for(const list of sources.values()){
    const known=list.filter(id=>at.has(id))
    if(!known.length)return
    const centre=known.reduce((v,id)=>v+at.get(id)!,0)/known.length
    for(const id of list)if(!at.has(id)){
      const side=neighbours.get(id)??{sum:0,uses:0}
      side.sum+=centre;side.uses++
      neighbours.set(id,side)
    }
  }
  const ordered=[...neighbours].sort(([,a],[,b])=>a.sum/a.uses-b.sum/b.uses)
  const left=ordered.filter(([,x],i)=>x.sum<0||x.sum===0&&i<ordered.length/2).length
  const edge=(main.length-1)/2
  for(const [i,[id]] of ordered.entries())at.set(id,i-left+(i<left?-edge:edge+1))
  if(at.size+sources.size!==part.length)return
  const scale=.71*Math.min(1,4/Math.max(at.size,sources.size))
  function place(p:Mark,x:number,y:number,z:number,r:number){
    p.x=1.17+scale*(x+.22*y)
    p.y=2.21+scale*(y+.29*x)
    p.z=1.66+scale*(z-.18*x)
    p.radius=scale*r
    omitted.add(p.i)
  }
  for(const [id,x] of at){
    const p=nodes[id]!,other=neighbours.has(id)
    place(p,x,other?.01:.10,other?-.32:.04,other?.15:p===selected?.225:.177)
  }
  // Each use takes the middle of its own premises. A single-premise use
  // recedes on the far side, a joint use reaches forward on the near side.
  const uses=[...sources].map(([id,list])=>({
    p:nodes[id]!,joint:list.length>1,x:list.reduce((v,id)=>v+at.get(id)!,0)/list.length,
  })).sort((a,b)=>a.x-b.x)
  for(const joint of [false,true]){
    const row=uses.filter(p=>p.joint===joint)
    const xs=row.map(p=>p.x)
    for(let i=1;i<xs.length;i++)xs[i]=Math.max(xs[i]!,xs[i-1]!+.84)
    const shift=xs.reduce((n,x,i)=>n+x-row[i]!.x,0)/Math.max(1,xs.length)
    for(const [i,{p}] of row.entries()){
      const active=p===selected
      place(p,xs[i]!-shift,joint?-.67:.95,active?.30:joint?-.13:-.46,active?.231:joint?.175:.158)
    }
  }
  selected.inspecting=true
  for(const e of links)e.bend=nodes[e.b]!.before===1?-.035:.08
}

// Intervals are proportional to actual rows. Fragment coordinates run
// through each whole impression so an index boundary has no ink of its own.
function position(alone:boolean,u:number,v:number,lift:number):Vec {
  const x=alone?1.78*u:1.42+u,y=alone?2.6*v:2.78+v
  const z=(alone?0:-2.44)-.76*u+lift
  return [x*(1-z/7.5),y*(1-z/7.5),z]
}

export function rangePositions(groups:NonNullable<Topology['ranges']>,alone:boolean):ArchiveLayer[]{
  const total=groups.reduce((n,g)=>n+g.events+g.intents,0)
  let cursor=0
  return groups.map(g=>{
    const rows=g.events+g.intents,start=cursor/total,end=(cursor+=rows)/total
    const a=start+end-1
    const [x,y,z]=position(alone,a*1.29,.34*a,0)
    const radius=(alone?1.73:.77)*Math.sqrt(end-start)
    return {...g,rows,x,y,z,radius,start,end,alone}
  })
}

export function printRanges(f:Plate,s:Scene,moving:boolean){
  if(!s.layers?.length)return
  const blue:Vec=[.048,.304,.365],ochre:Vec=[.63,.35,.114]
  for(const [i,g] of s.layers.entries()){
    const tag:Tag=[s.nodes.length+i+1,0,0,40]
    const join=g.joins/Math.max(1,g.intents),reuse=g.shared/Math.max(1,g.events)
    const more=g.direct-g.intents,cross=g.cross/Math.max(1,more)
    const across=moving?2:6,along=Math.max(1,Math.ceil((g.end-g.start)*(moving?8:20)))
    function impression(colour:Vec,pressure:number,surface:(a:number,x:number)=>Vec){
      f.reserve((along+1)*(across+1),6*along*across)
      for(let k=0;k<=along;k++){
        const t=g.start+(g.end-g.start)*(k/along)
        for(let j=0;j<=across;j++){
          const x=2*j/across-1,q=f.size
          const p=surface(2*t-1,x)
          f.put(p,t,x,tag,[.37,.15,.9],colour,pressure,[.15,.1,.12],1)
          if(k&&j)f.quad(q-across-2,q-1,q-across-1,q)
        }
      }
    }
    // The number of *observations* put to several uses sets their depth.
    // It does not say which of those uses is single or joint.
    impression(blue,.60,(a,x)=>position(g.alone,1.29*a+.19*x,
      .34*a+(.30-.12*a*a)*x,.22*x-.11*x*x))
    if(reuse)impression(blue,.48+.24*reuse,(a,x)=>position(g.alone,
      1.03*a+.19*x-.10*reuse,.43*a+(.24-.11*a*a)*x-.12*reuse,
      .54*reuse-.12*x+.10*a*x))
    // Every intent is counted once at its first basis. Only the extras
    // can come from outside this range. Do not guess their other region.
    if(g.intents>g.joins)impression(ochre,.47+.21*(1-join),(a,x)=>position(g.alone,
      .46+.81*a+.17*x,.43+.22*a-.12*a*a+(.25-.08*a*a)*x*Math.sqrt(1-join),
      -.23-.1*x+.28*a))
    if(g.joins){
      const extra=Math.log2(1+more/g.joins),width=Math.sqrt(join)
      impression(blue,.65,(a,x)=>position(g.alone,
        .94*a+.16*x-.10,.08*a-.39+.17*a*a+(.27-.04*a*a)*x*width,
        .46-.38*cross+.16*x+.5*a))
      impression(ochre,.51+.18*join,(a,x)=>position(g.alone,
        .88*a+.37*x-.24,.13*a-.32+.06*a*a+(.36-.14*a*a)*x*width,
        .39+.29*extra-.17*x-.36*a))
    }
  }
}
