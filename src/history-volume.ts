import type { Mark,Passage } from './history-space.ts'
import { lens,projector,type View,type Vec } from './spatial-camera.ts'

const {min,max,sqrt,hypot,log2}=Math
const dateOrder=(a:Mark,b:Mark)=>a.time-b.time||b.i-a.i
export const observationFill={width:.945,height:.91}
const {sin,cos,tanh,abs}=Math
const toWorld=(x:number,y:number,z:number):Vec=>[x*(1-z/7.5),y*(1-z/7.5),z]
const projected=(p:Mark):Vec=>[p.x/(1-p.z/7.5),p.y/(1-p.z/7.5),p.z]

// The foreground approaches from below and to the left. The same oblique
// projection sets the larger gesture of the intermittent and revised marks.
export function form(x:number,y:number,offset:number):Vec{
  const a=x+.23*y
  const b=y+.145*x+.09-.035*x*y
  return toWorld(a,b,3.2*tanh((offset-.36*y-.22*x)/3.2))
}
export function place(p:Mark,x:number,y:number,z:number,r:number){
  const q=form(x,y,z)
  p.x=q[0];p.y=q[1];p.z=q[2];p.radius=r*(1-q[2]/7.5)
}
type Surface=(x:number,t:number)=>Vec
const half=(a:Vec,b:Vec):Vec=>[(a[0]-b[0])/2,(a[1]-b[1])/2,(a[2]-b[2])/2]
function cut(p:Mark,group:number,row:number,index:number,count:number,surface:Surface,
             x:number,w:number,start:number,end:number){
  const a=surface(x,start),b=surface(x,end),t=(start+end)*.5
  const u=half(surface(x+w,t),surface(x-w,t)),v=half(b,a)
  p.x=(a[0]+b[0])/2;p.y=(a[1]+b[1])/2;p.z=(a[2]+b[2])/2
  p.tile={u,v,group,row,index,count}
  const w3=hypot(...u),h3=hypot(...v)
  p.radius=max(.0025,min(.38,p.end?w3*.94:sqrt(w3*h3)))
}

type Work={marks:Mark[];links:Passage[]}
export type Area={left:number;right:number;bottom:number;top:number}
type Arrange=(part:Mark[],links:Passage[],area:Area)=>void

// A continuous stroke requires a single actual predecessor and successor at
// every interior address. A fork, cycle or intervening use stays open to view.
function revisions({marks,links}:Work) {
  if(links.length!==marks.length-1||links.some(e=>e.effect!=='revision'))return
  const next=new Map<number,number>(),byId=new Map(marks.map(p=>[p.i,p]))
  let first:Mark|undefined
  for(const p of marks){
    if(p.after>1||p.before>1)return
    if(!p.before)first=p
  }
  if(!first)return
  for(const e of links)next.set(e.a,e.b)
  const order=[first]
  for(const p of order){
    const id=next.get(p.i)
    if(id!=null)order.push(byId.get(id)!)
  }
  if(order.length===marks.length)return order
}

// Intervals can separate simultaneous writing from an interruption. They
// never supply edges. A period is sampled in short transverse sweeps. The
// width grows from already written addresses, never a future batch total.
function observations(list:Mark[],layer:number,offset:number){
  if(!list.length)return
  const gaps=list.slice(1).map((p,i)=>p.time-list[i]!.time).filter(t=>t>0).sort((a,b)=>a-b)
  const beat=max(1,gaps[(gaps.length-1)>>1]??0),pause=max(8,beat*7)
  const rows:{period:number;size:number;at:number;row:number;count:number;start:number;capacity:number}[]=[]
  let cursor=0,start=0,period=offset
  for(let i=1;i<=list.length;i++){
    const gap=i===list.length?Infinity:list[i]!.time-list[i-1]!.time
    if(gap<=pause)continue
    for(let j=start,row=0;j<i;row++){
      const capacity=Math.floor(2+.63*sqrt(j-start))
      const count=min(capacity,i-j)
      rows.push({period,size:i-start,at:cursor++,row,count,start:j,capacity})
      j+=count
    }
    start=i;period++
    if(i!==list.length)cursor+=min(5,.48+.72*log2(gap/pause))
  }
  const solo=layer===0
  const length=min(1,.23+sqrt(list.length/900)),size=min(1,.33+sqrt(list.length/320))
  for(const r of rows){
    // Rapid writing produces longer hatching. Some marks in a row can
    // coincide in time, so order within those ties only separates addresses.
    const duration=list[r.start+r.count-1]!.time-list[r.start]!.time
    const pressure=.80+.18/(1+duration/beat)
    const surface:Surface=(u,t)=>{
      const a=(1-2*t)*length
      const v=pressure*size*u*(1-(solo?.62:.49)*a*a)
      if(solo)return toWorld(2.04*a-1.41*v,2.59*a+1.28*v,1.12*v-2.07*a)
      // The far edge falls back into earlier rows. When viewed from the
      // side, the outer addresses still occupy an area of their own.
      const back=max(0,a)**2
      const x=.16+1.46*a+.32*v-.23*back
      const y=-2.93+.24*a+(.44-.08*a)*v-.25*back
      const z=-.38-.80*a-.5*v-.43*a*a+.34*v*v+.23*a*v
      return toWorld(layer*x,layer*y,layer*z)
    }
    for(let j=0;j<r.count;j++){
      const p=list[r.start+j]!
      p.period=r.period;p.burst=r.size
      const u=(2*j+1)/r.capacity-1
      cut(p,r.period,r.row,j,r.count,surface,u,observationFill.width/r.capacity,
        (r.at+.5*(1-observationFill.height))/cursor,(r.at+.5*(1+observationFill.height))/cursor)
    }
  }
}

// Each documented chain is a single interrupted stroke in depth. The
// number of versions controls reach, the actual pace shifts the ends.
// Only two documented neighbours get a common section.
function editions(series:Mark[][],layer:number,offset:number){
  const widths=series.map(chain=>chain.length**.36)
  const total=widths.reduce((a,b)=>a+b,0),largest=widths.reduce((a,b)=>max(a,b),0)
  const rates=series.map(c=>log2(1+max(0,c.at(-1)!.time-c[0]!.time)/c.length))
  const typical=rates.slice().sort((a,b)=>a-b)[rates.length>>1]??0
  // At one phone-width a run of adjacent revisions can be narrower
  // than a single printed character. Give it the average extent of
  // those immediate neighbours, preserving each chain's actual width,
  // internal pauses and order. No triangles cross the space between them.
  const averages=widths.map((_,i)=>{
    const window=widths.slice(max(0,i-3),i+4)
    return window.reduce((a,b)=>a+b,0)/window.length
  })
  let spent=0
  for(const [k,chain] of series.entries()){
    const w=widths[k]!/total,u=spent*2+w-1
    spent+=w
    const local=widths[k]!/largest,pace=tanh((rates[k]!-typical)*.5)
    const coarse=max(0,1-7*w),reach=local*(1-coarse)+averages[k]!/largest*coarse
    const steps=chain.map((p,i)=>i&&p.time&&chain[i-1]!.time?max(0,p.time-chain[i-1]!.time):0)
    const elapsed=steps.reduce((a,b)=>a+b,0)
    const surface:Surface=(x,t)=>{
      const a=(1-2*t)*(.24+.78*reach**1.37)*(1-.56*u*u*coarse)+(.17-.10*coarse)*pace
      if(!layer)return toWorld(1.49*x+1.45*a,2.35*a-1.01*x+.28*(1-a*a),-.87*x-1.91*a)
      // Duration shifts the ends *along* the edition. An independent
      // lift across rows would fold the viewing direction back through
      // the neighbouring edition when approaching its original.
      const across=-1.49+1.14*x+.41*a+.07*(1-a*a)
      const y=2.88+.32*x-.104*x*x+.58*a+.046*(1-a*a)
      const z=-2.38-.98*a-.19*x
      return toWorld(-layer*across,-layer*y,-layer*z)
    }
    let time=0,t=0
    for(const [i,p] of chain.entries()){
      time+=steps[i]!
      const rank=(i+1)/chain.length
      const end=elapsed?.76*rank+.24*time/elapsed:rank
      p.edition=(i+.5)/chain.length;p.end=i===chain.length-1
      cut(p,offset+k,i,0,1,surface,u,w*.87,t,end)
      t=end
    }
  }
}

// Reserve one continuous region for each body of interdependent work. Split
// along its longer dimension rather than scattering separately fitted balls.
function sections(parts:Work[],area:Area,arrange:Arrange){
  if(!parts.length)return
  if(parts.length===1){arrange(parts[0]!.marks,parts[0]!.links,area);return}
  const weights=parts.map(p=>sqrt(p.links.length+p.marks.length))
  const total=weights.reduce((s,v)=>s+v,0)
  let split=1,subtotal=weights[0]!
  while(split<parts.length-1&&subtotal+weights[split]!*.5<total*.5)subtotal+=weights[split++]!
  const along=area.right-area.left>area.top-area.bottom
  const lo=along?'left':'bottom',hi=along?'right':'top'
  const at=area[lo]+(area[hi]-area[lo])*subtotal/total
  sections(parts.slice(0,split),{...area,[hi]:at},arrange)
  sections(parts.slice(split),{...area,[lo]:at},arrange)
}

// An exchange lies just behind what it owns. Several owners of the same
// work share a direction, not a fabricated edge. Context-only components
// and unlinked contemporary records use occurrence order as a reference.
function surroundings(marks:Mark[],edges:Passage[],nodes:Mark[],front:Mark[],group:number){
  if(!marks.length)return
  marks.sort(dateOrder)
  const n=marks.length
  const adjacent=new Map(marks.map(p=>[p.i,[] as Mark[]]))
  for(const e of edges)if(e.context){
    adjacent.get(e.a)?.push(nodes[e.b]!)
    adjacent.get(e.b)?.push(nodes[e.a]!)
  }
  const base=new Map<number,Vec>()
  // A turn can also belong to a particular revision in a pure chain.
  for(const list of adjacent.values())for(const q of list)
    if(q.before||q.after)base.set(q.i,projected(q))
  const occupied=front.filter(p=>p.landmark).map(p=>{
    const [x,y]=projected(p)
    return {x,y,r:p.radius/(1-p.z/7.5)}
  })
  // When the only account of the work is its turns and their contents,
  // let that small collection occupy the foreground. The first direct
  // use restores the ordinary space behind the work it belongs to.
  const spacing=!front.length&&nodes.length===n?min(1.78,sqrt(34/n)):min(1,sqrt(50/n))
  const visible=(p:Mark)=>p.domain==='change'||p.state==='open'||p.kind==='task'||p.kind==='intent'
  const order=new Map(marks.map((p,i)=>[p.i,i]))
  const rank=(p:Mark)=>(order.get(p.i)!+.5)/n-.5
  const margin=(p:Mark):Vec=>{
    const t=rank(p)
    return [.59/max(1,spacing)-3.14*t,-4.69*t,-.74+1.49*t]
  }
  // Keep the middle of a use as well as its ends clear of independent
  // work. An unrelated candidate may happen to have the same timestamp.
  const gaps=front.length<=90?edges.flatMap(e=>{
    if(e.context||!nodes[e.a]!.landmark||!nodes[e.b]!.landmark)return []
    const a=projected(nodes[e.a]!),b=projected(nodes[e.b]!)
    return [.26,.5,.74].map(t=>({x:a[0]*(1-t)+t*b[0],y:a[1]*(1-t)+t*b[1],r:.23}))
  }):[]
  function seat(p:Mark,origin:Vec,radius:number,landmark:boolean,carry=0){
    const [x,y,z]=origin
    const t=rank(p),reach=log2(1+p.context)
    let best=Infinity,tx=x,ty=y
    const dense=occupied.length>160||n>220
    const angle=.52+.86*t
    const step=dense?1:landmark?60:16
    const clear=!dense&&landmark&&gaps.length?occupied.concat(gaps):occupied
    for(let j=0;j<step;j++){
      const turn=angle+j*2.39996
      const d=dense?.12+.39*abs(t):sqrt(j)*(landmark?.263:.156)*max(1,spacing)
      const a=x+d*cos(turn),b=y+d*sin(turn)
      const u=max(-2.48,min(2.49,a)),v=min(2.75,max(u>2.02?-2.06:-2.64,b))
      let cost=(landmark?.32:.67)*d+hypot(u-a,v-b)
      if(!dense)for(const q of clear){
        // The light impressions can overlap in their margins. Clear the
        // centre for a touch without pushing the whole turn off its work.
        const gap=hypot((u-q.x)*.91,v-q.y)
        const need=(landmark?1.13:.66)*(q.r+radius)+.05
        cost+=max(0,need-gap)*(landmark?4:2.7)
      }
      if(cost<best){tx=u;ty=v;best=cost}
    }
    const depth=max(-4.3,min(2.43,z))
    const [a,b]=toWorld(tx,ty,depth)
    p.x=a;p.y=b;p.z=depth;p.radius=radius*(1-depth/7.5)
    const i=order.get(p.i)!
    if(landmark)p.landmark=true
    else {
      const side=.48+.23*carry+.12*(tx-x)-.14*t
      const c=cos(side),s=sin(side),w=p.radius*(1.62+.19*reach),h=p.radius*.52
      p.tile={u:[c*w,s*w,-.56*w],v:[-s*h,c*h,.23*h],group:group+i,row:0,index:0,count:1}
    }
    if(!p.context){p.period=group+i;p.burst=1}
    occupied.push({x:tx,y:ty,r:radius})
    base.set(p.i,projected(p))
  }
  // Place the concrete object BEFORE its owner. In particular a verified
  // candidate has a real originating exchange even when it has no direct
  // use. Never seat it under the last, unrelated tool call.
  function related(p:Mark,onlyWork=false):Vec|undefined{
    let x=0,y=0,z=0,w=0
    for(const q of adjacent.get(p.i)!){
      const pt=base.get(q.i)
      if(!pt||onlyWork&&q.domain==='session')continue
      const weight=q.kind==='exchange'?2:q.domain==='session'?.45:1
      x+=pt[0]*weight;y+=pt[1]*weight;z+=pt[2]*weight;w+=weight
    }
    if(w)return [x/w,y/w,z/w]
  }
  for(const p of marks)if(visible(p)){
    const q=related(p)??margin(p)
    seat(p,[q[0],q[1],q[2]+.91],(p.domain==='change'?.365:.324)*spacing,true)
  }
  // Adjacent turns of one conversation share a receding slant. Clearances
  // come from their actual intervals. A pause is space, never a new edge.
  const streams=new Map<number,Mark[]>(),offset=new Map<number,number>()
  for(const p of marks)if(p.thread!=null){
    const stream=streams.get(p.thread)??[]
    stream.push(p);streams.set(p.thread,stream)
  }
  for(const stream of streams.values()){
    let distance=0
    const steps=stream.map((p,i)=>{
      const prev=stream[i-1]
      const gap=prev?.time&&p.time?max(0,p.time-prev.time):0
      if(i)distance+=1+min(2.4,log2(1+gap/1000)*.48)
      return distance
    })
    stream.forEach((p,i)=>offset.set(p.i,steps[i]!/max(1,distance)-.5))
  }
  for(const p of marks)if(!visible(p)&&p.kind==='exchange'){
    const work=related(p,true)
    const t=offset.get(p.i)??rank(p)
    const [x,y,z]=work??margin(p)
    const reach=log2(1+p.context)
    seat(p,[x+.39*t-.22,y+.25+.21*t,z-(work?.88:.56)+.26*t],(.178+.049*reach)*spacing,false,t)
  }
  for(const p of marks)if(!visible(p)&&p.kind==='session'){
    const [x,y,z]=related(p)??margin(p)
    seat(p,[x+.08,y+.41,z-1.29],(.224+.042*log2(1+p.context))*spacing,false)
  }
  for(const p of marks)if(!base.has(p.i)){
    const origin=related(p)
    const [x,y,z]=origin??margin(p),t=rank(p)
    seat(p,[x+.43*t,y-.14+.26*t,z+(origin?.35:0)],(.126+.038*log2(1+p.context))*spacing,false)
  }
}

export function distribute(nodes:Mark[],edges:Passage[],arrange:Arrange,omitted:Set<number>){
  const parent=Int32Array.from(nodes,p=>p.i)
  function root(i:number) {
    while(parent[i]!==i){parent[i]=parent[parent[i]!]!;i=parent[i]!}
    return i
  }
  const links=edges.filter(e=>!e.context&&!omitted.has(e.a)&&!omitted.has(e.b))
  for(const e of links)parent[root(e.b)]=root(e.a)
  const groups=new Map<number,Work>()
  const solitary:Mark[]=[],support:Mark[]=[]
  for(const p of nodes){
    if(omitted.has(p.i))continue
    if(!p.before&&!p.after){
      if(p.context)support.push(p)
      else solitary.push(p)
      continue
    }
    const id=root(p.i)
    let group=groups.get(id)
    if(!group)groups.set(id,group={marks:[],links:[]})
    group.marks.push(p)
  }
  for(const e of links)groups.get(root(e.a))!.links.push(e)
  const series:Mark[][]=[],parts:Work[]=[]
  for(const group of groups.values()){
    const chain=revisions(group)
    if(chain)series.push(chain)
    else {group.marks.sort(dateOrder);parts.push(group)}
  }
  series.sort((a,b)=>dateOrder(a[0]!,b[0]!))
  parts.sort((a,b)=>dateOrder(a.marks[0]!,b.marks[0]!))
  support.sort(dateOrder);solitary.sort(dateOrder)
  const primary=parts.flatMap(p=>p.marks).sort(dateOrder)
  // Unrelated writing never resizes the junction it approaches. Preserve
  // real contemporary interleaving rather than moving every free mark to
  // a batch just because it appeared in the same account.
  const work=primary.length||support.length
  const first=min(primary[0]?.time??Infinity,support[0]?.time??Infinity)
  const last=max(primary.at(-1)?.time??-Infinity,support.at(-1)?.time??-Infinity)
  const margin=work?(last-first)*.06:0
  // A rapid import may start within the same small interval as the last
  // turn. Do not flatten its entire burst onto that turn's ownership.
  const burst=solitary.find((p,i)=>p.time>=last&&(solitary[i+2]?.time??Infinity)-p.time<10)
  const early:Mark[]=[],late:Mark[]=[]
  for(const p of solitary){
    if(!work||p.time>last+margin||burst&&p.time>=burst.time)late.push(p)
    else if(p.time<first-margin)early.push(p)
    else support.push(p)
  }
  sections(parts,{left:-2.23,right:2.23,bottom:-3.03,top:3.03},arrange)
  const earlier=series.filter(c=>work&&c[0]!.time<(first+last)/2)
  const later=series.filter(c=>!work||c[0]!.time>=(first+last)/2)
  editions(earlier,-1,0)
  editions(later,work?1:solitary.length?-1:0,earlier.length)
  observations(early,-1,series.length)
  observations(late,work||series.length?1:0,series.length+early.length)
  surroundings(support,edges,nodes,primary,series.length+solitary.length)
}

// Bounding-volume hierarchy over the actual addresses, reconstructed once per
// snapshot. The GPU retains all distant samples. A projected radius test on
// whole subtrees determines which ones also need detailed geometry.
export type Cell={x:number;y:number;z:number;radius:number;maxRadius:number;left?:Cell;right?:Cell;ids?:number[]}
export function indexSpace(items:Mark[]):Cell {
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,r=0
  for(const p of items){
    x0=min(x0,p.x);x1=max(x1,p.x);y0=min(y0,p.y);y1=max(y1,p.y);z0=min(z0,p.z);z1=max(z1,p.z);r=max(r,p.radius)
  }
  const cell:Cell={x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,radius:.5*hypot(x1-x0,y1-y0,z1-z0)+1.6*r,maxRadius:r}
  if(items.length<=22)cell.ids=items.map(p=>p.i)
  else{
    const axis=x1-x0>max(z1-z0,y1-y0)?'x':y1-y0>z1-z0?'y':'z'
    items.sort((p,q)=>p[axis]-q[axis])
    const n=items.length>>1
    cell.left=indexSpace(items.slice(0,n));cell.right=indexSpace(items.slice(n))
  }
  return cell
}
export function refine(cell:Cell,nodes:Mark[],view:View,limit:number){
  const project=projector(view),f=lens(view)
  const reach=hypot(view.width,view.height)/2
  const result:Mark[]=[]
  function visit(c:Cell){
    const q=project({...c,key:''})
    if(q.depth+c.radius<=.002 || (q.depth-c.radius)*limit>f*c.maxRadius)return
    if(q.depth>c.radius&&hypot(q.x-view.width/2,q.y-view.height/2)>reach+(1+reach/f)*q.radius)return
    if(!c.ids){visit(c.left!);visit(c.right!);return}
    for(const i of c.ids){
      const p=nodes[i]!,q=project(p)
      if(q.depth>.002&&q.radius>=limit&&q.x>-q.radius*1.6&&q.x<view.width+q.radius*1.6&&q.y>-q.radius*1.6&&q.y<view.height+q.radius*1.6)result.push(p)
    }
  }
  visit(cell)
  return result
}
