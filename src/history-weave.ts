// A record has one registration in space. The impressions of a shared
// source are divided between its actual uses. Membership leaves a much
// paler mark and does not participate in that division.
import { control, type Mark, type Passage, type Scene } from './history-space.ts'
import { printRanges } from './history-layers.ts'
import type { Vec } from './spatial-camera.ts'
export type { Vec }

const {sin,cos,sqrt,abs,max,min,hypot}=Math
const clamp=(v:number)=>max(0,min(1,v))
const at=(p:Mark):Vec=>[p.x,p.y,p.z]
const add=(a:Vec,b:Vec,k=1):Vec=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
const scale=(a:Vec,k:number):Vec=>[a[0]*k,a[1]*k,a[2]*k]
const mix=(a:Vec,b:Vec,t:number):Vec=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const unit=(v:Vec)=>scale(v,1/(hypot(...v)||1))
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const across=(v:Vec):Vec=>unit([-v[1],v[0]||(!v[1]?1:0),0])
const normal=(a:Vec,b:Vec)=>unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]])
const palette:Record<Mark['domain'],Vec>={
  session:[.22,.30,.47],activity:[.065,.226,.32],intent:[.63,.355,.092],memory:[.018,.316,.297],change:[.412,.225,.427],
}
function dye(p:Mark):Vec {
  if(p.state==='invalid'||p.state==='replaced')return [.61,.211,.12]
  if(p.state==='restricted')return [.80,.214,.104]
  if(p.state==='revised')return [.028,.356,.26]
  if(p.edition!==undefined)return mix([.33,.24,.16],palette[p.domain],p.edition)
  return palette[p.domain]
}

// Position, longitudinal/cross coordinates, both addresses / use / role,
// normal, pigment + bounce, local breadth vector and signed surface level.
export const stride=20
export type Tag=[number,number,number,number]
export class Plate {
  vertices:Float32Array
  indices:Uint32Array
  size=0
  used=0
  private sections:number[]=[]
  constructor(n:number){
    this.vertices=new Float32Array(n*stride)
    this.indices=new Uint32Array(5*n)
  }
  reserve(n:number,m:number){
    // Each reservation is one complete patch. Its triangles never use a
    // vertex from an adjoining patch, even where the two rims coincide.
    this.sections.push(this.size,this.used)
    if((this.size+n)*stride>this.vertices.length){
      const next=new Float32Array(max(this.vertices.length*2,(this.size+n)*stride))
      next.set(this.vertices);this.vertices=next
    }
    if(this.used+m>this.indices.length){
      const next=new Uint32Array(max(this.indices.length*2,this.used+m))
      next.set(this.indices);this.indices=next
    }
  }
  put(pos:Vec,t:number,x:number,tag:Tag,n:Vec,color:Vec,shade:number,side:Vec,level:number){
    const j=this.size++*stride,a=this.vertices
    a[j]=pos[0];a[j+1]=pos[1];a[j+2]=pos[2];a[j+3]=t;a[j+4]=x
    a[j+5]=tag[0];a[j+6]=tag[1];a[j+7]=tag[2];a[j+8]=tag[3]
    a[j+9]=n[0];a[j+10]=n[1];a[j+11]=n[2]
    a[j+12]=color[0];a[j+13]=color[1];a[j+14]=color[2];a[j+15]=shade
    a[j+16]=side[0];a[j+17]=side[1];a[j+18]=side[2];a[j+19]=level
  }
  quad(a:number,b:number,c:number,d:number){
    const u=this.indices,k=this.used
    u[k]=a;u[k+1]=b;u[k+2]=c;u[k+3]=c;u[k+4]=b;u[k+5]=d
    this.used+=6
  }
  finish(fullCount:number){
    const vertices=this.vertices.subarray(0,this.size*stride),indices=this.indices.subarray(0,this.used)
    // Record each address/use once, here in the mesh worker. A reading
    // can then draw spans from the original element buffer in either
    // order without retaining another copy of all triangles on the CPU.
    const runs:number[]=[],boxes:number[]=[]
    let first=0
    for(let i=0;i<this.sections.length;i+=2){
      const begin=this.sections[i+1]!
      if(begin>=fullCount)break
      const k=this.sections[i]!*stride+5,a=vertices[k]!,b=vertices[k+1]!,edge=vertices[k+2]!
      const n=runs.length
      if(!n||runs[n-3]!==a||runs[n-2]!==b||runs[n-1]!==edge)runs.push(begin,a,b,edge)
      // Only the large, full mesh needs visibility bounds on close turns.
      // Include the entire range of camera-dependent widening in the
      // vertex shader. The moving relief never uses these static bounds.
      const end=this.sections[i+3]??this.used,last=this.sections[i+2]??this.size
      if(fullCount<24000||last-first<192&&end!==fullCount)continue
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
      for(let j=first*stride;j<last*stride;j+=stride){
        const mode=vertices[j+8]!
        const expand=mode===21||mode===22||mode===24||mode===30||mode===31
        const dx=expand?abs(vertices[j+16]!):0,dy=expand?abs(vertices[j+17]!):0,dz=expand?abs(vertices[j+18]!):0
        const x=vertices[j]!,y=vertices[j+1]!,z=vertices[j+2]!
        x0=min(x0,x-dx);x1=max(x1,x+dx)
        y0=min(y0,y-dy);y1=max(y1,y+dy)
        z0=min(z0,z-dz);z1=max(z1,z+dz)
      }
      boxes.push(end,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,(x1-x0)/2,(y1-y0)/2,(z1-z0)/2)
      first=last
    }
    return {vertices,indices,fullCount,runs:new Uint32Array(runs),boxes:new Float64Array(boxes)}
  }
}

type Print=(t:number,x:number,back:boolean)=>Vec
type Port={edge:(x:number,back:boolean,out?:number)=>Vec}
type Ports={source?:Port;target?:Port}

function press(f:Plate,tag:Tag,print:Print,dye:(t:number)=>Vec,amount:number|((t:number,x:number)=>number),rows:number,cols:number,
    a=0,b=1,left=-1,right=1,reverse=true){
  // Each impression has open edges and a recessed, separately registered
  // reverse. White in the paper remains open in the depth buffer too.
  for(let side=0;side<(reverse?2:1);side++){
    const step=cols+1
    f.reserve(step*(rows+1),rows*cols*6)
    const layer=side===1
    for(let i=0;i<=rows;i++){
      const t=a+(b-a)*i/rows
      const width=scale(add(print(t,right,layer),print(t,left,layer),-1),1/(right-left))
      const color=dye(t)
      for(let j=0;j<=cols;j++){
        const x=left+(right-left)*j/cols,k=f.size
        const q=print(t,x,layer)
        const dx=add(print(t+.002,x,layer),q,-1)
        const up=normal(dx,width)
        const pressure=typeof amount==='number'?amount:amount(t,x)
        f.put(q,t,x,tag,up,color,pressure*(layer?.62:1),width,layer?-1:1)
        if(i&&j)f.quad(k-step-1,k-1,k-step,k)
      }
    }
  }
}
// Compare directions at the overview distance, then retain the resulting
// registrations in the world through every change of perspective.
const visible=(p:Mark):Vec=>[p.x/(1-p.z/7.5),p.y/(1-p.z/7.5),0]
const recedes=(e:Passage)=>e.effect==='withdrawn'||e.effect==='rejected'
const limits=(e:Passage)=>e.effect==='counter'||e.effect==='limited'||e.effect==='conflict'
const reviewing=(e:Passage)=>e.why==='审视意图'||e.why==='安排复查'||e.why==='依据意图'

function record(f:Plate,p:Mark,scene:Scene,ports:Map<Passage,Ports>,motion:boolean,turnsOnly:boolean){
  const center=at(p),r=p.radius,context=!!p.tile
  const state=p.state
  const turn=p.kind==='exchange',session=p.kind==='session'
  const links=scene.incident[p.i]!
  const use=links.filter(e=>!e.context)
  const incoming=use.filter(e=>e.b===p.i&&e.effect!=='revision')
  const receives=min(2,incoming.length),supplies=min(3,p.after)
  const mode=p.domain==='change'?17:state==='open'?11:state==='closed'?12:state==='invalid'?13:state==='restricted'?14:
    state==='replaced'?15:state==='revised'?16:session||turn?19:context?23:receives>1?18:10
  const tag:Tag=[p.i+1,0,0,mode]
  const color=dye(p)
  const owned=links.filter(e=>e.context&&e.a===p.i).length
  const reach=Math.log2(1+owned)
  const combined=incoming.length>1&&incoming.every(e=>e.why==='依据观察')
  const spread=session?1.50+.24*reach:turn?1.46+.28*reach:context?1.19:
    1.15+.19*receives+.105*supplies+(combined?.45:p.domain==='memory'&&!p.after?.14:state==='open'?.18:0)
  const height=session?.54+.07*reach:turn?.43+.055*reach:context?.36:
    .76+.115*receives+.08*min(2,supplies)+(p.kind==='change'||state==='open'?.22:0)
  const width=r*spread,h=r*height
  const orientation=.29+(context?.10:.19)*sin(2*p.angle)-(combined?.13:0)
  const u:Vec=[cos(orientation),sin(orientation),-.23+.19*sin(p.angle)]
  const v:Vec=[.28+.19*cos(p.angle),1,.30-.36*cos(p.angle)]
  // The lost part of the receiving face points at the actual withdrawn
  // source. A still usable observation on its other side keeps its seat.
  const from=visible(p)
  const lost=use.filter(e=>recedes(e)||e.b===p.i&&limits(e)).map(e=>{
    const other=scene.nodes[e.a===p.i?e.b:e.a]!
    const direction=unit(add(visible(other),from,-1))
    return {a:dot(direction,u),x:dot(direction,v),depth:recedes(e)?.78:.45}
  })
  const aim=cos(p.angle-orientation)<0?-1:1
  const surface:Print=(t,x,back)=>{
    const a=2*t-1
    let press=0
    for(const d of lost)press=max(press,clamp((d.a*a+d.x*x-.26)*1.45)*d.depth)
    // The open end of a current intention has two dry lips. Older
    // versions, even those once waiting, are already in register.
    const open=state==='open'?max(0,a*aim)*clamp(1.45-2.66*abs(x))*.96:0
    const along=(a-aim*open)*(1-.52*press)+(.14+.07*supplies)*x+.11*a*x
    const across=x*(1-.76*press-.10*a*a)+(turn?.16*abs(a):.07*a)
    const pos=add(add(center,u,width*along),v,h*across)
    pos[2]+=r*(back?-.64+.22*a-.22*x:.24-.21*x*x+.12*a*x-.12*a*a-.37*press)
    return pos
  }
  const receivesBasis=receives>1&&incoming.some(e=>e.why==='依据'||e.why==='原有依据')
  const amount=session?turnsOnly?.48:.27:turn?(turnsOnly?.39:.16)+.03*min(3,reach):context?turnsOnly?.43:.21:p.domain==='change'?.79:
    state==='restricted'?.95:state==='invalid'?.65:receivesBasis?.66:receives>1?.95:p.after&&p.before?.86:.81
  const rows=context||motion?2:6,cols=context?2:motion?4:6
  if(p.kind==='change'&&p.status&&p.status!=='checkpoint-failed'){
    // One address holds the checkpoint and the candidate. Verification
    // aligns the edges without closing the gap. Even after application a
    // runtime load has to be a separate record with its own receipt.
    const applied=p.status==='applied',verified=p.status==='verified',backed=p.status==='rolled-back'
    const gap=applied?0:verified?.29:.42
    const offset=applied?0:verified?.18:backed?-.54:.48
    const baseline:Print=(t,x,back)=>{
      const pos=add(surface(t,x,back),u,width*offset)
      pos[2]-=r*(applied?.08:.54)
      return pos
    }
    press(f,tag,surface,()=>color,backed?.36:amount,rows,3,0,1,-1,.06,!motion)
    press(f,tag,baseline,()=>color,backed?amount:.54,rows,2,0,1,.06+gap,1,!motion)
  }else press(f,tag,surface,()=>color,amount,rows,cols,0,1,-1,1,!motion&&(!context||session))
  if(!use.length)return
  // Divide one source edge once, in the order of its uses. On the
  // receiving face leave separate seats for separate pieces of evidence.
  const axis:Vec=[cos(p.angle),sin(p.angle),0],lateral=across(axis)
  const neighbours=use.map(e=>{
    const other=scene.nodes[p.i===e.a?e.b:e.a]!
    const direction=unit(add(visible(other),from,-1))
    const share=e.effect==='revision'?.42:reviewing(e)?.69:1
    return {e,side:+(dot(axis,direction)>=0),offset:dot(lateral,direction),share}
  })
  for(const side of [0,1]){
    const entries=neighbours.filter(n=>n.side===side).sort((a,b)=>a.offset-b.offset)
    const total=entries.reduce((sum,n)=>sum+n.share,0)
    let used=0
    for(const {e,share} of entries){
      const source=p.i===e.a,sign=(side?1:-1)*(source?1:-1)
      const join=ports.get(e)??{}
      const left=2*used/total-1,right=2*(used+share)/total-1
      used+=share
      const multi=!source&&entries.length>1
      const span=min(1.38,.66+.22*(entries.length-1)+(multi?.29:0))
      join[source?'source':'target']={edge:(x,back,out=0)=>{
        const cross=(left+right+sign*x*(right-left)*(multi?.82:1))*.5
        const depth=recedes(e)?.37:source?.34:limits(e)?.46:multi?.08:.26
        const slant=multi?(.24*x+.12*x*x)*clamp(1-out):0
        const along=(side?1:-1)*(depth+out+slant+.19*cross-.09*cross*cross)
        const dx=axis[0]*along+lateral[0]*span*cross,dy=axis[1]*along+lateral[1]*span*cross
        // Resolve the contact in the owner's oblique sheet. It inherits
        // that sheet's inclination and any withdrawal or unfinished edge,
        // rather than ending on a flat cap in front of the record.
        const b=(dy*u[0]-dx*u[1])/(height*(u[0]-u[1]*v[0]))
        const a=((dx-height*v[0]*b)/(spread*u[0])-(.14+.07*supplies)*b)/(1+.11*b)
        const pos=surface(.5+.5*max(-.88,min(.88,a)),max(-.86,min(.86,b)),back)
        pos[2]+=r*(back?-.05:.055)
        return pos
      }}
      ports.set(e,join)
    }
  }
}

function contact(f:Plate,e:Passage,id:number,scene:Scene,ports:Ports|undefined,drag:boolean){
  const p=scene.nodes[e.a]!,q=scene.nodes[e.b]!,a=at(p),b=at(q)
  const pivot=control(p,q,e),delta=add(visible(q),visible(p),-1),distance=hypot(...delta)
  const mode=e.context?1:recedes(e)?2:limits(e)?3:
    e.effect==='revision'?4:e.effect==='pending'?5:0
  const tag:Tag=[e.a+1,e.b+1,id,mode]
  const startInk=dye(p),endInk=dye(q)
  if(e.context){
    // Belonging changes the underside of the two actual imprints only.
    // Never stretch an ownership mark into the space between two turns.
    for(const end of [false,true]){
      const m=end?q:p,origin=at(m)
      const angle=m.kind==='change'?.29+.19*sin(2*m.angle):m.angle
      const along:Vec=[cos(angle),sin(angle),-.29]
      const cross=across(along),side=m.kind==='change'?-1:dot(delta,cross)*(end?-1:1)>0?1:-1
      const contact:Print=(t,x)=>{
        const s=end?1-t:t
        const pos=add(add(origin,along,m.radius*(x*(.87-1.4*s)+.8*s)),cross,m.radius*side*(.29+s))
        pos[2]-=m.radius*(.33+s)
        return pos
      }
      press(f,tag,contact,()=>end?startInk:endInk,.22,1,2,end?.76:0,end?1:.24,-1,1,false)
    }
    return
  }
  const u=across(delta),r=sqrt(p.radius*q.radius)
  const observation=e.why==='依据观察',basis=e.why==='依据'||e.why==='原有依据'
  const receipt=e.why==='观察材料'||e.why==='实践产出'
  const review=reviewing(e)||e.why==='委托意图'
  const span=distance/(p.radius/(1-p.z/7.5)+q.radius/(1-q.z/7.5))
  const long=clamp((span-1.2)/2.1)
  // On a long return both ends still carry the weight of their owners.
  // The interval between them recedes, especially at an old revision.
  const breadth=min(hypot(...add(b,a,-1))*.45,r*(mode===3?1.07:receipt?.84:observation?.48:basis?.54:review||mode===4?.49:.65)*(1-.42*long))
  const lateral=scale(u,breadth)
  const tilted=.32*sin(p.angle+q.angle)
  const middle=mix(mix(a,b,.5),[...pivot],.5)
  const position:Print=(t,x,back)=>{
    const s=1-t,g=4*t*s
    const base=(at:Vec,port:Port|undefined)=>port?.edge(x,back)??add(at,lateral,x*.33)
    const start=base(a,ports?.source),end=base(b,ports?.target)
    const main=mix(start,end,t)
    const pos=add(main,add(add(middle,lateral,x),mix(start,end,.5),-1),g)
    // Give the borrowed edge a wider impression as it lands. The
    // cross-section and its reverse remain in register at both ends.
    const pressure=g*(1-g)*4
    const pull=pressure*x*(t>.5&&q.before>1?.17:p.after>1?.04:.09)
    const off=x*(.16+.23*(t-.5)+.12*x)*breadth*g
    pos[0]+=pull*lateral[0];pos[1]+=pull*lateral[1]
    pos[0]+=off;pos[1]+=off*.49
    pos[2]+=g*breadth*((back?-.71:.26)+x*(tilted+.39)-.3*x*x-long*(mode===4?2.1:1.04))
    if(t>.61&&ports?.target){
      const shoulder=clamp((t-.61)/.28)
      return mix(pos,ports.target.edge(x,back,(1-t)*3.2),shoulder*shoulder*(3-2*shoulder))
    }
    return pos
  }
  const survived=mode===0&&q.state==='invalid'&&p.state==='normal'
  // At a meeting of premises the second application of the same ink is
  // visibly darker. It stays on that particular premise's seat even if a
  // neighbouring premise is later withdrawn.
  const overprint=mode===0&&q.before>1&&(basis||observation)
  const ink=(t:number)=>{
    if(overprint)return mix(startInk,scale(startInk,.73),clamp((t-.65)*5))
    return mix(startInk,endInk,clamp((t-.28)*2.31)*(survived?.13:
      mode===0&&q.before>1?.60+.26*clamp((t-.86)*7):1))
  }
  const rows=drag?4:8,cols=drag?2:4
  const split=mode===2||mode===5
  const stop=mode===3?.33:mode===5?.38:.32,resume=mode===3?.80:mode===5?.61:.81
  // Use the same rows for camera framing as for the ink. A withdrawal
  // leaves no centre to frame. A limitation still has a continuous side.
  if(!drag||split&&!e.sites){
    const endRow=2/rows
    const sites=split?[stop*(1-endRow),stop,resume+(1-resume)*endRow]:[.25,.50,.75]
    e.sites=sites.map((t,i)=>position(t,mode===3&&i!==1?-.5:0,false))
  }
  const weight=mode===4?.71:mode===3?.96:review?.64:receipt?.95:observation&&q.before===1?.67:.82
  const dry=mode===4?.60+.34*long:review?.34+.54*long:receipt?.12+.39*long:
    observation||basis?.34+.42*long:.23+.53*long
  const amount=(t:number,x:number)=>{
    const toward=4*t*(1-t)
    const press=overprint?.24*clamp((t-.62)*4)*(1-.27*x):0
    return (weight+press)*(1-dry*toward*toward)*(1+.16*(t-.5)*x)
  }
  if(!split&&mode!==3){
    press(f,tag,position,ink,amount,rows,cols,0,1,-1,1,!drag)
    return
  }
  // Preserve half of a restricted use; a withdrawn basis has no contact
  // at all. Neither the surface nor the ID pass bridges that interval.
  if(mode===3)press(f,tag,position,ink,amount,rows,cols/2,0,1,-1,0,!drag)
  const edge=mode===3?0:-1
  for(const end of [false,true]){
    const from=end?resume:0,to=end?1:stop
    const half:Print=(t,x,back)=>position(t+(end?1-t:t)*(.17*x-.07*x*x),x,back)
    press(f,tag,half,ink,amount,rows/2,split?2:cols/2,from,to,edge,1,!drag)
  }
}

type Rim={point:Vec;side:Vec;up?:Vec;pressure?:number}
type Seam=Rim&{previous:number;id:number}
// At the scale of individual archive rows, keep a closed section with a
// sloping obverse and a lowered back. Only resolved editions share a rim.
function ledge(f:Plate,tag:Tag,a:Rim,b:Rim,color:Vec,free:boolean){
  const base=f.size
  const along=add(b.point,a.point,-1)
  f.reserve(8,36)
  for(const [t,edge] of [a,b].entries()){
    const {point,side}=edge
    const faceAxis=edge.up??normal(along,side)
    const n=faceAxis[2]<0?scale(faceAxis,-1):faceAxis
    const w=hypot(...side),h=free?min(w,hypot(...along))*.62:w*.57
    const u=unit(side)
    for(let j=0;j<4;j++){
      const x=j===0?-1:j===2?1:j===1?-.17:.12
      const depth=j===1?.86:j===3?-.67:j===2?.02:-.16
      // Place the centre of the sloping obverse on its actual address.
      // A very short edition can be much narrower than the relief is
      // deep. Lifting the entire obverse past its centre makes a tap at
      // that centre select the next edition when seen from an angle.
      const origin=free?0:.86-.17*(.86-.02)/1.17
      const pos=add(add(point,side,x),n,h*(depth-origin))
      if(free){
        const taper=(t?1:-1)*.15*(1-depth)+.10*x
        pos[0]-=taper*along[0];pos[1]-=taper*along[1];pos[2]-=taper*along[2]
      }
      const face=j===3?scale(n,-1):unit(add(n,u,j===1?.18:x*1.8))
      f.put(pos,t,x,tag,face,color,j===3?.58:j===1?1:.79,side,(j===3?-1:1)*(edge.pressure??1))
    }
  }
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    f.quad(base+j,base+j+4,base+k,base+k+4)
  }
  f.quad(base,base+1,base+3,base+2)
  f.quad(base+4,base+5,base+7,base+6)
}
// A row of independent addresses softens towards its two open edges.
// Use the actual number written even in a partially filled final row.
function rowPressure(p:Mark){
  const {index,count}=p.tile!
  const edge=1-abs((2*index+1)/count-1)
  return (.74+.48*count/(count+8))*(.58+.53*sqrt(edge))
}
function impression(f:Plate,p:Mark,lo?:Seam,hi?:Seam){
  const {u,v}=p.tile!
  const center=at(p)
  if(p.edition!==undefined){
    const side=scale(u,.69)
    ledge(f,[p.i+1,lo?.previous??0,lo?.id??0,p.end?22:21],
      lo??{point:add(center,v,-1),side},hi??{point:add(center,v),side},dye(p),false)
    return
  }
  const side=scale(v,.73),pressure=rowPressure(p)
  ledge(f,[p.i+1,0,0,24],{point:add(center,u,-.96),side,pressure},{point:add(center,u,.96),side,pressure},
    dye(p),true)
}

// Coarse geometry is for a moving camera at a distance. Keep the boundaries
// of each writing interval and every break in a chain of editions.
function overview(f:Plate,group:Mark[],lo:Map<number,Seam>,hi:Map<number,Seam>){
  group.sort((p,q)=>p.tile!.row-q.tile!.row||p.tile!.index-q.tile!.index)
  const versions=group[0]!.edition!==undefined
  // A continuous interval appears behind the relief. During a turn the
  // archive rows still keep their gaps, their bends and their endpoints.
  const limit=versions?max(1,Math.ceil(group.length/7)):24
  for(let start=0;start<group.length;){
    let end=start
    const a=group[start]!
    while(end+1<group.length&&end-start+1<limit){
      const p=group[end]!,q=group[end+1]!
      if(versions){
        if(!lo.has(q.i)||lo.get(q.i)!==hi.get(p.i))break
      }else if(p.tile!.row!==q.tile!.row||q.tile!.index!==p.tile!.index+1||
        p.domain!==q.domain||p.state!==q.state)break
      end++
    }
    const b=group[end]!
    start=end+1
    const x=a.tile!,y=b.tile!
    const left=versions?lo.get(a.i)??{point:add(at(a),x.v,-1),side:scale(x.u,.69)}
      :{point:add(at(a),x.u,-1),side:scale(x.v,.73),pressure:rowPressure(a)}
    const right=versions?hi.get(b.i)??{point:add(at(b),y.v),side:scale(y.u,.69)}
      :{point:add(at(b),y.u),side:scale(y.v,.73),pressure:rowPressure(b)}
    ledge(f,[a.i+1,b.i+1,0,versions?31:30],left,right,mix(dye(a),dye(b),.5),false)
  }
}
export function weave(scene:Scene){
  const {nodes,edges}=scene
  const f=new Plate(max(2048,nodes.length*10))
  const lo=new Map<number,Seam>(),hi=new Map<number,Seam>()
  const ports=new Map<Passage,Ports>()
  const free:number[]=[]
  for(const [i,e] of edges.entries()){
    const p=nodes[e.a]!,q=nodes[e.b]!,a=p.tile,b=q.tile
    if(!a||!b||p.edition===undefined||q.edition===undefined||a.group!==b.group||
       b.row!==a.row+1||e.context||e.effect!=='revision'||hi.has(e.a)||lo.has(e.b)){
      free.push(i);continue
    }
    const point=mix(add(at(p),a.v),add(at(q),b.v,-1),.5)
    const side=scale(mix(a.u,b.u,.5),.69)
    const seam={point,side,up:normal(add(a.v,b.v),side),previous:e.a+1,id:i+1}
    lo.set(e.b,seam);hi.set(e.a,seam)
  }
  const compact=free.length>400||nodes.filter(p=>!p.tile).length>400
  const turnsOnly=!scene.layers?.length&&edges.length>0&&edges.every(e=>e.context)
  function draw(motion:boolean){
    const groups=new Map<number,Mark[]>()
    for(const p of nodes){
      if(motion&&p.tile&&(p.edition!==undefined||p.burst&&p.burst>=32)){
        let row=groups.get(p.tile.group)
        if(!row)groups.set(p.tile.group,row=[])
        row.push(p);continue
      }
      if(p.tile&&(p.burst&&p.burst>1||p.edition!=null))impression(f,p,lo.get(p.i),hi.get(p.i))
      else if(compact){
        const dir:Vec=[cos(p.angle),sin(p.angle),0],side=scale(across(dir),p.radius*.55)
        ledge(f,[p.i+1,0,0,10],{point:add(at(p),dir,-p.radius),side},{point:add(at(p),dir,p.radius),side},dye(p),true)
      }else record(f,p,scene,ports,motion,turnsOnly)
    }
    for(const row of groups.values())overview(f,row,lo,hi)
    for(const i of free)contact(f,edges[i]!,i+1,scene,ports.get(edges[i]!),compact||motion)
    if(scene.layers?.length)printRanges(f,scene,motion)
  }
  draw(false)
  const fullCount=f.used
  if(!compact&&fullCount>1800)draw(true)
  return f.finish(fullCount)
}
