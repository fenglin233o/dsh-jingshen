import type { Edge } from './activity-map.ts'
import { broken, pointOf, type Part, type Topology, place } from './joint-layout.ts'
import type { Vec } from './spatial-camera.ts'

const {PI,sin,cos,abs,min,max,pow,sqrt}=Math
const clamp=(v:number,a=0,b=1)=>min(b,max(a,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const curve=(t:number)=>t*t*(3-2*t)
const colour=(hex:number):Vec=>[(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255]
const blend=(a:Vec,b:Vec,t:number):Vec=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]

function base(p:Part):Vec {
  if(p.state==='replaced')return colour(0x457572)
  if(p.state==='invalid')return colour(p.role==='body'?0x8294a3:0x526580)
  if(p.state==='restricted')return colour(0xc69f92)
  if(p.state==='open')return colour(0xf2b258)
  if(p.state==='closed')return colour(0x73969b)
  if(p.copy||p.state==='revised')return colour(0x3bdfba)
  if(p.domain==='activity')return colour(0x6cbbd1)
  if(p.domain==='session')return colour(0x98afda)
  if(p.domain==='change')return colour(0xd2a4e3)
  if(p.domain==='intent')return colour(0xe5c087)
  if(p.role==='top')return colour(p.slot%2?0x3898ce:0x18bca2)
  if(p.role==='bottom')return colour(p.slot%2?0xbc7848:0xe8b96d)
  return colour(0xe4d8be)
}

// The section of each adoption is evaluated by both adjoining pieces.
// The keyed relief and the twist match, even when the two parts separate.
const width=(count:number)=>count>2?1.18:count===2?.94:.74
function seam(p:Part,dir:number,x:number,n:number,h:number,edge?:Edge):Vec {
  const t=(x+1)*n*.5, q=t-Math.floor(t)
  const tooth=clamp((sin(PI*q)-.48)/.26)
  const shift=(broken(edge)?(p.role==='body'?.034:.518):edge?.effect==='pending'?.102:.007)
  const offset=(p.role==='body'?-1:1)*shift
  return [x*width(p.span),dir*(.566+.113*tooth+offset)+.045*sin(x*PI),
    -.106*x+.04*cos(x*2.25)-.039*dir+h*.259]
}

function shape(p:Part,u:number,v:number,w:number):Vec {
  const how=p.role
  const fork=p.state==='open'
  const notch=fork?.63*clamp((.46-abs(u))/.08):0
  const bulk=(1-u*u)*4*v*(1-v)
  if(how==='body') {
    function side(dir:number) {
      const contacts=dir>0?p.top:p.bottom
      const n=max(1,contacts.length)
      const edge=contacts[min(n-1,Math.floor((u+1)*n*.5))]?.edge
      const [x,y,z]=seam(p,dir,u,n,w,edge)
      const loose=contacts.length?0:1
      return [x*(1-loose*.21*u*u),y+dir*loose*(.13-.23*u*u-(dir<0||p.bottom.length?notch:0)),z] as Vec
    }
    const a=side(-1),b=side(1),bend=sin(PI*v)
    return [mix(a[0],b[0],v)+bend*(.02*u-.01),mix(a[1],b[1],v),
      mix(a[2],b[2],v)+bend*(.036+.018*w-.025*u*u)]
  }
  if(how==='single'){
    if(p.copy)return [u*.72-1.05,(v-.5)*1.08+.62,.29*w+.49]
    if(p.span===-1)return [u*.103,(v-.5)*3.67-.12*u,.17*w-.32*v]
    const t=2*v-1, x=u*(.74-.03*t*t)
    const session=p.domain==='session',activity=p.domain==='activity',change=p.domain==='change'
    const y=(.57*t+.12*u)*(activity?.75:1)+notch*(1-v)
    const fold=session?.40*abs(u-.15*t):activity?.17*t:change?.245*u+.16*abs(t):.15*(1-u*u)
    return [x+.10*t,y,w*(.19+.06*bulk)+fold-.04*u-.12*t]
  }
  const up=how==='top'?1:-1, n=p.count, side=(2*p.slot+1-n)/n
  const edge=p.copy?undefined:p.mate?.edge
  const a=seam(p,up,side+u*.86/n,n,w,edge)
  if(broken(edge)) a[0]+=side*.24
  const f=sin(v*PI),e=curve(v)
  const direction=n===1?(up===1?-.28:.25):side*1.64
  const endX=direction+(n===1?.63:n===2?.445:.35)*u+(n>1?.155:up*.12)
  const endY=up*(1.94+.22*direction*up+.13*u*direction-.043*u*u)
  const endZ=-.22*up+direction*.13+u*(.1*up+.09*direction)+w*.253
  let x=mix(a[0],endX,v)+f*(direction*.08+u*.004)
  let y=mix(a[1],endY,v)+f*(u*direction*.084)
  let z=mix(a[2],endZ,e)+f*(direction*.26+.09+w*.018+(1-u*u)*.032)
  if(fork)y-=up*notch*v
  if(p.state==='closed')y=mix(a[1],up*(1.61-.06*u*u),v)
  if(p.domain==='activity')z+=.13*f*u
  if(p.domain==='session')z+=.28*f*abs(u)
  if(p.domain==='change')z+=.16*f*abs(2*v-1)
  if(p.copy){x+=direction*1.34;y+=up*.21;z+=.09}
  return [x,y,z]
}

export function prepare(data:Topology){
  const nodes=place(data)
  for(const p of nodes){
    const mid=shape(p,p.state==='open'?-.58:0,p.role==='body'?.5:p.state==='open'?.58:.49,.22)
    const [x,y,z]=pointOf(p,mid)
    Object.assign(p,{x,y,z,radius:p.size*(p.role==='body'?.8:p.role==='single'?.52:.55)})
  }
  const near=nodes.filter(p=>p.bank<=2)
  return {nodes,geometry:assemble(near),motion:assemble(near,undefined,true)}
}
export type Prepared=ReturnType<typeof prepare>
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
function normal(a:Vec,b:Vec):Vec{
  const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0]
  const d=sqrt(x*x+y*y+z*z)||1
  return [x/d,y/d,z/d]
}
export const STRIDE=17
// Sample a single rounded, closed solid. All faces share the same map, so
// their chamfers remain watertight as their contact profile bends.
export function mesh(p:Part,quality:number){
  const positions:number[]=[],indices:number[]=[]
  const high=quality===2
  const steps=high?[24,12,3]:quality===1?[8,5,2]:quality===-1?[10,3,1]:[2,2,1]
  const tint=base(p)
  const ends=(n:number)=>quality>0?[-1,-.974,...Array.from({length:n+1},(_,i)=>(2*i/n-1)*.914),.974,1]:n===1?[-1,1]:Array.from({length:n+1},(_,i)=>2*i/n-1)
  const grid=steps.map(ends)
  const radius=quality?.057:0
  const adjust=(a:number)=>clamp(a,-1+radius,1-radius)
  const sample=(a:number,b:number,c:number)=>{
    const i=adjust(a),j=adjust(b),k=adjust(c)
    let u=a-i,v=b-j,w=c-k
    const d=radius/(sqrt(u*u+v*v+w*w)||1)
    u=i+u*d;v=(j+v*d+1)*.5;w=k+w*d
    const loc=pointOf(p,shape(p,u,v,w))
    let cut=0,dock=0,count=0,alloy:Vec=tint
    if(p.role==='top'||p.role==='bottom'){
      if(!p.copy) {
        cut=broken(p.mate?.edge)?1:p.mate?.edge.effect==='limited'?.6:0
        dock=1-v;count=1
        if(cut===0)alloy=p.role==='top'?tint:colour(0x85dbbe)
      }
    }else if(p.role==='body'){
      const row=v<.5?p.bottom:p.top
      const e=row[min(row.length-1,Math.floor((u+1)*.5*row.length))]?.edge
      if(e) { cut=broken(e)?1:e.effect==='limited'?.6:0;dock=abs(2*v-1);count=row.length
        const position=min(row.length-1,Math.floor((u+1)*.5*row.length))
        if(!cut)alloy=v<.5?colour(0x85dbbe):colour(position%2?0x3898ce:0x18bca2)
      }
    }
    const ink=blend(tint,alloy,(p.role==='body'?.60:.31)*curve(clamp((dock-.02)/.95)))
    return {loc,ink,u,v,w,cut,dock,count}
  }
  // Surface normals are evaluated from the actual displaced grid, not a
  // camera-facing tint. The same vertices are used for colour and picking.
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]) {
    const start=positions.length/STRIDE
    const h=grid[(axis+1)%3]!,t=grid[(axis+2)%3]!
    const points=t.map(b=>h.map(a=>axis===0?sample(sign,a,b):axis===1?sample(b,sign,a):sample(a,b,sign)))
    for(let j=0;j<t.length;j++)for(let i=0;i<h.length;i++){
      const row=points[j]!, {loc,ink,u,v,w,cut,dock,count}=row[i]!
      const dx=sub(row[min(i+1,h.length-1)]!.loc,row[max(0,i-1)]!.loc)
      const dy=sub(points[min(j+1,t.length-1)]![i]!.loc,points[max(j-1,0)]![i]!.loc)
      const n=normal(dx,dy)
      const state=p.state==='open'?1:p.state==='closed'?2:p.copy?3:p.domain==='change'?4:p.domain==='session'?5:p.domain==='activity'?6:0
      positions.push(...loc,...n,...ink,u,v,w,cut,dock,state,count,p.i+1)
      if(!i||!j)continue
      const ix=start+j*h.length+i
      if((sign<0)!==(p.role==='bottom'))indices.push(ix-h.length-1,ix-1,ix,ix-h.length-1,ix,ix-h.length)
      else indices.push(ix-h.length-1,ix,ix-1,ix-h.length-1,ix-h.length,ix)
    }
  }
  return {vertices:new Float32Array(positions),triangles:new Uint32Array(indices)}
}

export function assemble(items:Part[],detail?:number,moving=false){
  const all=items.map(p=>mesh(p,p.bank===0||p.order===detail?(moving?-1:2):p.bank===1&&!moving?1:0))
  const vertices=new Float32Array(all.reduce((n,m)=>n+m.vertices.length,0))
  const triangles=new Uint32Array(all.reduce((n,m)=>n+m.triangles.length,0))
  let j=0,idx=0
  for(const m of all){
    vertices.set(m.vertices,j)
    for(const i of m.triangles)triangles[idx++]=i+j/STRIDE
    j+=m.vertices.length
  }
  return {vertices,triangles}
}

// Closest positive ray intersection against the same closed triangles that
// were submitted. No hidden colour pass, pixel readback or nearest-label
// estimate. In particular a tap through the open notch must stay a miss.
export function triangleAt(geometry:ReturnType<typeof assemble>,ray:Vec,origin:Vec){
  const v=geometry.vertices,t=geometry.triangles
  const [x,y,z]=ray
  let closest=500, id=-1
  for(let i=0;i<t.length;i+=3){
    const a=t[i]!*STRIDE,b=t[i+1]!*STRIDE,c=t[i+2]!*STRIDE
    const ax=v[a]!,ay=v[a+1]!,az=v[a+2]!
    const bx=v[b]!-ax,by=v[b+1]!-ay,bz=v[b+2]!-az
    const cx=v[c]!-ax,cy=v[c+1]!-ay,cz=v[c+2]!-az
    const hx=y*cz-z*cy,hy=z*cx-x*cz,hz=x*cy-y*cx
    const det=bx*hx+by*hy+bz*hz
    if(Math.abs(det)<1e-10)continue
    const dx=origin[0]-ax,dy=origin[1]-ay,dz=origin[2]-az
    const u=(dx*hx+dy*hy+dz*hz)/det
    if(u<0||u>1)continue
    const qx=dy*bz-dz*by,qy=dz*bx-dx*bz,qz=dx*by-dy*bx
    const w=(x*qx+y*qy+z*qz)/det
    if(w<0||w+u>1)continue
    const depth=(cx*qx+cy*qy+cz*qz)/det
    if(depth>.009&&depth<closest){id=v[a+STRIDE-1]!-1;closest=depth}
  }
  return id
}
