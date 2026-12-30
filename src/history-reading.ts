import { control, type Mark, type Passage, type Scene } from './history-space.ts'
import { lens, projector, type View } from './spatial-camera.ts'

/** Overview headings point to an actual incision within each expanse.
 * They are views into the index, never additional records or citations. */
export type Region={label:string;anchor:Mark;count:number;kind:'editions'|'independent'}
export function regions(scene:Scene) {
  const versions:Mark[]=[],independent:Mark[]=[]
  for(const p of scene.nodes) {
    if(p.edition!=null) versions.push(p)
    else if(p.burst && !scene.incident[p.i]!.length) independent.push(p)
  }
  const result:Region[]=[]
  function add(items:Mark[],kind:Region['kind']){
    if(items.length<32)return
    const count=items.length
    // Find an existing address near the spatial middle. Incoming page
    // order can otherwise land at the very end of a long revision.
    let x=0,y=0,z=0
    for(const p of items){x+=p.x;y+=p.y;z+=p.z}
    x/=count;y/=count;z/=count
    let anchor=items[0]!,best=Infinity
    for(const p of items){
      const d=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
      if(d<best){best=d;anchor=p}
    }
    const families=items.reduce((n,p)=>n+Number(!!p.end),0)
    const label=kind==='independent'?'独立记录 '+count:families+' 组修订 · '+count+' 版'
    result.push({label,anchor,count,kind})
  }
  add(independent,'independent')
  add(versions,'editions')
  return result
}

// The renderer supplies positions on the actual marks between each pair.
// The quadratic construction also serves as a fallback for compact meshes.
export function passageSite(a:Mark,b:Mark,e:Passage,index:number) {
  const v=e.sites?.[index]
  if(v)return {key:'',x:v[0],y:v[1],z:v[2],radius:0}
  return passagePoint(a,b,e,.32+.18*index)
}

export function passagePoint(a:Mark,b:Mark,e:Passage,t:number) {
  const [x,y,z]=control(a,b,e)
  const at=(u:number,m:number,v:number)=>u*(1-t)*(1-t)+m*2*t*(1-t)+v*t*t
  return {key:'',x:at(a.x,x,b.x),y:at(a.y,y,b.y),z:at(a.z,z,b.z),radius:0}
}

// When one piece of evidence has two different uses, the order returned
// by the history API should not cause its own provenance to hide either use.
export function readingUses(scene:Scene,p:Mark){
  const challenges:Passage[]=[],observations:Passage[]=[],others:Passage[]=[]
  for(const e of scene.incident[p.i]!){
    if(e.context)continue
    if(e.effect==='counter'||e.effect==='withdrawn'||e.effect==='conflict')challenges.push(e)
    else if(e.a===p.i && e.why==='观察材料')observations.push(e)
    else others.push(e)
  }
  return [...challenges,...observations,...others]
}

/** Keep space for the actual uses of the selected record. A long arc
 * shouldn't turn a tap back into an overview, or leave only a bare end. */
export function readingDistance(v:View,fit:number,scene:Scene,p:Mark) {
  const incident=scene.incident[p.i]!
  let d=Math.max(.039,p.radius*(incident.length?9.6:7.8))
  if(p.inspecting){
    // The first stop on a resolved index result must show both complete
    // original impressions, not just the middle of two similar passages.
    const project=projector({...v,target:[p.x,p.y,p.z],distance:fit})
    for(const e of incident){
      const q=project(scene.nodes[p.i===e.a?e.b:e.a]!)
      const need=(x:number,w:number)=>q.depth*(Math.abs(x-w/2)+q.radius*1.55)/(w*.43)
      d=Math.max(d,fit-q.depth+Math.max(need(q.x,v.width),need(q.y,v.height)))
    }
  } else if(p.tile) {
    // A very long run can have shallow horizontal rows. At the second stop
    // leave both sides of this row in frame, including a final edition.
    const u=Math.hypot(...p.tile.u),h=Math.hypot(...p.tile.v)
    d=Math.max(.039,3.15*u,Math.sqrt(u*h)*(incident.length?9.6:7.8))
  } else if(incident.length){
    const f=lens(v)
    const project=projector({...v,target:[p.x,p.y,p.z],distance:fit})
    // Frame the middle of the two uses visible on the first close view.
    // Leave a touch target on either side of the selected impression.
    let far=fit*.66
    for(const e of readingUses(scene,p).slice(0,2)) {
      const a=scene.nodes[e.a]!,b=scene.nodes[e.b]!
      const q=project(passageSite(a,b,e,1))
      const dx=Math.abs(q.x-v.width/2)*q.depth/f,dy=Math.abs(q.y-v.height/2)*q.depth/f
      const reach=fit-q.depth+f*Math.max(dx/(v.width*.38),dy/(v.height*.38))
      d=Math.max(d,Math.min(reach,Math.max(p.radius*16,fit*.29)))
      const tail=project(passageSite(a,b,e,p===a?2:0))
      const gap=Math.hypot(tail.x-v.width/2,tail.y-v.height/2)*tail.depth
      far=Math.min(far,fit-tail.depth+gap/63)
    }
    d=Math.max(.06,p.radius*6,Math.min(d,far))
  }
  return Math.min(fit*.86,d)
}

// Give a row enough room for its neighbours to be legible at the
// intermediate stop. The next tap still has a distinct closer position.
export function regionDistance(fit:number,p:Mark) {
  return Math.min(fit*.59,Math.max(fit*.134,p.radius*26))
}
