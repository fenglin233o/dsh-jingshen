import type { Mark,Scene } from './history-space.ts'
import { projector,type View } from './spatial-camera.ts'
import { passagePoint, passageSite } from './history-reading.ts'

// Score the negative space around a record, including the space occupied by
// its actual references. Particularly important at a withdrawal or challenge.
export function legendSpace(v:View,scene:Scene,reserved:number[][]=[]) {
  const project=projector(v)
  const boxes:number[][]=[]
  const {width,height}=v
  const marks=scene.nodes.length<=240?scene.nodes.map(project):[]
  const obstacles=scene.nodes.flatMap(p=>{
    if(!marks.length&&!p.landmark&&!p.end)return []
    const q=marks[p.i]??project(p)
    return [{...q,important:!!(p.before||p.after||p.domain==='change'||p.end||p.state==='open')}]
  })
  // Keep the text out of the middle of each actual use, especially at
  // a partial interruption. A straight chord can miss it entirely.
  const links=scene.edges.flatMap(e=>{
    const a=scene.nodes[e.a]!,b=scene.nodes[e.b]!
    if(e.context||a.tile||b.tile||!marks.length&&!a.landmark&&!b.landmark)return []
    return (e.sites ? e.sites.map((_,i)=>project(passageSite(a,b,e,i)))
      : Array.from({length:7},(_,i)=>project(passagePoint(a,b,e,(i+1)/8))))
      .filter(q=>q.depth>.01&&q.x>=0&&q.x<=width&&q.y>=0&&q.y<=height)
  })
  const dist=(a:number,b:number,c:number)=>Math.max(0,b-a,a-c)
  return (part:Mark,w:number,h:number,identifyMaterial=false)=>{
    const q=marks[part.i]??project(part)
    if(q.depth<.01||q.x<0||q.y<0||q.x>width||q.y>height)return
    // A role such as a counterexample cannot be attached closer to a
    // different activity. Try other sides of the same mark before omitting it.
    const peers=identifyMaterial?scene.nodes.flatMap(p=>{
      if(p===part||p.domain!==part.domain)return []
      const v=marks[p.i]??project(p)
      return v.depth>.01&&v.x>0&&v.x<width&&v.y>0&&v.y<height?[v]:[]
    }):[]
    let cost=Infinity,left=0,top=0
    const r=Math.min(103,q.radius*(part.state==='open'?1.11:.88))+4
    // If there is no room beyond the outer strokes, try the inner gaps.
    // The real centre and the peer-distance test remain protected.
    for(let i=0;i<(identifyMaterial?96:48);i++){
      const u=Math.cos(i*Math.PI/12),t=Math.sin(i*Math.PI/12)
      const padding=i<24?0:i<48?Math.min(17,w*.21):i<72?-Math.min(14,r*.58):Math.min(0,7-r)
      const x=Math.round(Math.max(2,Math.min(width-w-2,q.x+(r+padding+w/2)*u-w/2)))
      const y=Math.round(Math.max(2,Math.min(height-h-2,q.y+(r+padding+h/2)*t-h/2)))
      const overlap=([a,b,c,d]:number[])=>x<c!+3&&y<d!+2&&x+w>a!-3&&y+h>b!-2
      if(boxes.some(overlap)||reserved.some(overlap)||x+w>width-43&&y+h>height-85||x<120&&y+h>height-38)continue
      const gap=(a:number,b:number)=>Math.hypot(dist(a,x,x+w),dist(b,y,y+h))
      const away=gap(q.x,q.y)
      if(away<Math.min(6,r*.65)||away>r+22)continue
      // Preserve the centres of other active uses. Faint membership
      // impressions cost space below, but cannot veto the only clear
      // position for the record which owns them.
      const face=(a:number,b:number)=>Math.hypot(dist(a,x+2,x+w-2),dist(b,y+Math.max(1,(h-18)/2),y+h-Math.max(1,(h-18)/2)))
      if(obstacles.some(p=>p.important&&p.depth>.01 && (p.x!==q.x||p.y!==q.y) && p.radius>3 &&
           face(p.x,p.y)<Math.min(72,p.radius*.8)+2))continue
      const distance=(a:number,b:number)=>Math.hypot(a-x-w/2,b-y-h/2)
      const own=distance(q.x,q.y)
      if(peers.some(p=>distance(p.x,p.y)<own+3||face(p.x,p.y)-p.radius<face(q.x,q.y)-q.radius+2))continue
      let score=Math.abs(away-r)*1.6+own*.4
      for(const p of obstacles)if(p.depth>.01){
        score+=Math.max(0,Math.min(86,p.radius*.86)+4-gap(p.x,p.y))*4
        if(p.important)score+=Math.max(0,own-distance(p.x,p.y))*2.2
      }
      for(const p of links)if(gap(p.x,p.y)<7)score+=8
      if(score<cost){cost=score;left=x;top=y}
    }
    if(!Number.isFinite(cost))return
    boxes.push([left,top,left+w,top+h])
    return {x:left,y:top}
  }
}
