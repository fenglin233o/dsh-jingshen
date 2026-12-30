import { reading, belonging, fresh, type Beat, type Change } from './history-motion.ts'
import type { ActivityMap, Point } from './activity-map.ts'
import { lens, projector, type bindCamera, type Pose, type Vec } from './spatial-camera.ts'
import { passageSite } from './history-reading.ts'
import type { Scene } from './history-space.ts'
import { movement, type ReliefMotion } from './history-light.ts'

type Controls = {
  ready?:boolean; paused?:boolean; scope?:string; focus?:string; map:ActivityMap
  choose(p:Point):void; source():void; onRegion?(key:string):void; name(p:Point):string
}
type Study={scene:Scene;steps:Beat[];participants:NonNullable<ReliefMotion['participants']>;at:number;start:number;progress:number;held:boolean;live:boolean;returnTo?:Pose & {free:boolean}}
const duration=2040

// One frame clock, shared with the existing camera. Changes in the ledger
// get one finite response. Opening, switching pages and restoring do not.
export function player(container:HTMLElement,camera:ReturnType<typeof bindCamera>,props:()=>Controls){
  const button=(name:string)=>container.querySelector<HTMLButtonElement>('.sp-'+name)!
  const view=container.querySelector<HTMLElement>('.sp-study')!
  const heading=view.querySelector<HTMLElement>('output')!
  const start=button('read'),recent=button('fresh'),close=button('finish')
  const pause=button('hold'),step=button('advance'),go=button('locate')
  const pins=Array.from(container.querySelectorAll<HTMLButtonElement>('.sp-pin'))
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let study:Study|undefined,active:Scene|undefined,prior:ActivityMap|undefined,scope:string|undefined
  let change:Change|undefined,blocked=true
  let arrival:{step:Beat;at:number}|undefined
  function update(){
    const {ready,focus}=props()
    const mark=focus?active?.byKey.get(focus):undefined
    const context=mark&&!mark.before&&!mark.after&&mark.context
    start.textContent=context?'看归属':'看作用'
    start.hidden=!!study||blocked||!ready||!active||!(mark?mark.before||mark.after||context:active.edges.some(e=>!e.context))
    recent.hidden=!!study||blocked||!ready||!change
    recent.textContent=change?.archived?'定位新增':'看变化'
    view.hidden=!study
    if(!study){
      delete container.dataset.beat
      delete container.dataset.study
      for(const p of pins)p.hidden=true
      return
    }
    const {steps,at,live,held}=study,b=steps[at]!
    container.dataset.beat=String(at+1)
    container.dataset.study=live?'fresh':'reading'
    heading.textContent=(live?'新变化':'研读')+'  '+(at+1)+' / '+steps.length+'　'+b.title
    pause.textContent=held?'继续':'暂停'
    pause.hidden=reduce.matches
    step.textContent=at===steps.length-1?'重看':'下一步'
    const p=props().map.byKey.get(study.scene.nodes[b.target]!.key)
    go.textContent=p?'定位 '+name(p):'定位'
  }
  function end(restore=false){
    const prior=study?.returnTo
    study=undefined
    if(restore&&prior)camera.restore(prior,prior.free)
    update();camera.update()
  }
  function name(p:Point){
    const title=p.short||props().name(p)
    if(p.kind==='intent'&&p.meta){
      const {map}=props()
      // Two editions can have identical statements. Keep the assigned
      // version on each moving contact as well as in the original.
      if(map.inputs.get(p.key)?.some(e=>e.effect==='revision')||
         map.outputs.get(p.key)?.some(e=>e.effect==='revision'))return p.meta
    }
    if(p.corrected){
      const value=title.match(/^(.{2}).+?(\d{2}:\d{2})/)?.slice(1)
      if(value)return value.join(' ')
    }
    const fits=(text:string)=>[...text].reduce((n,c)=>n+(c.charCodeAt(0)<128?1:2),0)<=15
    if(p.kind==='memory'&&p.short){
      const times=p.title.match(/\b\d{1,2}:\d{2}\b/gu)
      const imprint=p.short+' '+times?.[0]
      if(times?.length===1&&fits(imprint))return imprint
    }
    if(fits(title))return title
    const full=title.replace(/[。！]$/u,'')
    if([...full].length<=9)return full
    // Retain serials and times on neighbouring records. A five-character
    // prefix alone can make two different observations look identical.
    const compact=title.replace(/(\p{Script=Han})\s+(?=\d)|(\d)\s+(?=\p{Script=Han})/gu,'$1$2')
    if(fits(compact))return compact
    const serial=compact.match(/\d{1,2}:\d{2}|\d{4,}/u)
    if(serial&&serial[0].length<=10){
      const prefix=[...compact.slice(0,serial.index)].slice(0,2).join('')
      return prefix+'…'+serial[0]
    }
    const chars=[...full]
    return chars.length<=8?title:chars.slice(0,5).join('')+'…'+chars.slice(-2).join('')
  }
  function locate(key:string){
    const {focus,map,choose,source,onRegion}=props(),p=map.byKey.get(key)
    end()
    if(!p)onRegion?.(key)
    else if(focus===key)source()
    else choose(p)
  }
  function begin(live:boolean,automatic=false){
    const {focus,paused}=props()
    if(!active||blocked||paused||camera.paused)return
    arrival=undefined
    const key=live?change?.key:focus
    if(key&&!active.byKey.has(key)){
      if(!automatic)locate(key)
      return
    }
    const related=belonging(active,key)
    const steps=related.length?related:reading(active,key)
    if(!steps.length)return
    const held=reduce.matches
    // The original pose is kept intact for a live change. An explicit
    // reading can step back from a close-up enough to see both uses.
    let returnTo:Study['returnTo']
    if(!automatic&&!held){
      const ids=new Set(steps.flatMap(b=>b.nodes))
      const group=Array.from(ids,i=>active!.nodes[i]!)
      const mid=(values:number[])=>(Math.min(...values)+Math.max(...values))*.5
      const target:Vec=[mid(group.map(p=>p.x)),mid(group.map(p=>p.y)),mid(group.map(p=>p.z))]
      const {view:v}=camera
      const f=lens(v),project=projector({...v,target,distance:active.fit})
      const middle=steps.flatMap(b=>b.edges.flatMap(i=>{
        const e=active!.edges[i]!
        if(e.context)return []
        return [0,1,2].map(k=>passageSite(active!.nodes[e.a]!,active!.nodes[e.b]!,e,k))
      }))
      const reach=[...group,...middle].map(p=>{
        const q=project(p)
        const margin=related.length?2.07:1.15
        const measure=(delta:number,width:number)=>(Math.abs(delta*q.depth)+f*p.radius*margin)/width
        return active!.fit-q.depth+Math.max(measure(q.x-v.width/2,v.width*.43),measure(q.y-v.height/2,v.height*.37))
      })
      const distance=Math.max(.16,...reach)
      returnTo={...camera.pose(),free:camera.free}
      camera.fly(target,distance,false,false,true)
    }
    // Background and depth stay valid for the whole reading at a fixed
    // pose. Only the participants of the current beat actually move.
    const participants={nodes:[...new Set(steps.flatMap(b=>b.nodes))],edges:[...new Set(steps.flatMap(b=>b.edges))]}
    study={scene:active,steps,participants,at:0,start:performance.now()+(returnTo?310:0),progress:held?.65:0,live,held,returnTo}
    update();camera.update()
  }
  function position(which:Study,b:Beat,moving:boolean,shifts:Float32Array){
    const {view}=camera,project=projector(view)
    const boxes:{x:number;y:number}[]=[]
    for(const [i,pin] of pins.entries()){
      const id=b.nodes[i]
      if(id==null||moving){pin.hidden=true;continue}
      const item=which.scene.nodes[id]!,p=props().map.byKey.get(item.key)
      const q=project({...item,x:item.x+shifts[4*i]!,y:item.y+shifts[4*i+1]!,z:item.z+shifts[4*i+2]!})
      if(!p||q.depth<=0||q.x<0||q.x>view.width||q.y<0||q.y>view.height){pin.hidden=true;continue}
      // Keep the shared receipt visible between its two uses. A pin
      // immediately above it would cover the interrupted half.
      const fork=item.kind==='material'&&b.edges.some(i=>which.scene.edges[i]!.effect==='counter')
      const x=Math.round(Math.max(3,Math.min(view.width-113,q.x-(fork?q.x<view.width*.5?134:-24:55))))
      const y=(fork?[-16,14,-44,32,-63,51,-82]:[-44,14,-63,32,-82,51]).map(offset=>Math.round(q.y+offset))
        .find(y=>y>33&&y<view.height-80&&!boxes.some(r=>Math.abs(x-r.x)<109&&Math.abs(y-r.y)<31))
      if(y==null){pin.hidden=true;continue}
      boxes.push({x,y})
      if(pin.dataset.key!==item.key){
        pin.dataset.key=item.key;pin.textContent=name(p)
        pin.style.fontSize=[...pin.textContent].length===9?'11px':''
        pin.setAttribute('aria-label','定位，'+(p.meta&&p.kind==='intent'?p.meta+'，':'')+props().name(p))
        pin.dataset.tone=item.state==='restricted'||item.state==='invalid'||item.state==='replaced'?'past':item.domain
      }
      pin.style.transform='translate3d('+x+'px,'+y+'px,0)'
      pin.hidden=false
    }
  }
  function freeze(){
    if(study&&!study.held){study.held=true;update()}
  }
  for(const pin of pins)pin.onclick=()=>locate(pin.dataset.key!)
  start.onclick=()=>begin(false)
  recent.onclick=()=>begin(true)
  close.onclick=()=>end(true)
  go.onclick=()=>{if(study)locate(study.scene.nodes[study.steps[study.at]!.target]!.key)}
  pause.onclick=()=>{
    if(!study)return
    study.held=!study.held;study.start=performance.now()-study.progress*duration
    update();camera.update()
  }
  step.onclick=()=>{
    if(!study)return
    study.at=(study.at+1)%study.steps.length
    study.progress=study.held?.65:0;study.start=performance.now()
    update();camera.update()
  }
  const visibility=()=>{if(document.hidden)freeze()}
  document.addEventListener('visibilitychange',visibility)
  reduce.addEventListener?.('change',freeze)
  return {
    // Only a fully resolved, login-scoped map may be a baseline. Compare
    // addresses, not indices, since paging can change all the indices.
    received(scene:Scene,map:ActivityMap){
      if(active!==scene){arrival=undefined;if(study)end()}
      active=scene
      const next=props()
      if(next.scope!==scope){scope=next.scope;change=prior=undefined}
      if(!next.ready||map!==next.map||!scope||map===prior)return
      const delta=prior&&fresh(prior,map)
      prior=map
      if(delta){
        change=delta
        if(!reduce.matches&&!document.hidden)begin(true,true)
      }else if(change&&!change.archived&&!map.byKey.has(change.key))change=undefined
    },
    enable(value:boolean){
      blocked=!value
      if(blocked&&study)end()
      if(props().paused)freeze()
      update()
    },
    approach(scene:Scene,key:string){
      // A deliberate selection gets one short local response during the
      // camera approach. Restoring the same address does not replay it.
      if(reduce.matches||blocked||study||!props().ready)return
      const item=scene.byKey.get(key)
      if(!item||item.tile||!item.before&&!item.after)return
      const step=reading(scene,key).findLast(b=>b.nodes.includes(item.i))
      if(step)arrival={step,at:performance.now()}
    },
    stop(){arrival=undefined;if(study)end()},
    frame(moving:boolean):ReliefMotion|undefined{
      const now=performance.now()
      if(!study){
        if(!arrival)return
        const progress=(now-arrival.at)/760
        if(progress>=1||reduce.matches){arrival=undefined;return}
        camera.update()
        return {...arrival.step,progress,live:false}
      }
      if(!study.held){
        if(now-study.start>=duration){
          if(++study.at>=study.steps.length){end(true);return}
          study.start=now
          update()
        }
        study.progress=Math.max(0,(now-study.start)/duration)
        camera.update()
      }
      const b=study.steps[study.at]!
      const previous=study.progress<.23&&study.at>0?study.steps[study.at-1]:undefined
      const motion={participants:study.participants,nodes:b.nodes,edges:b.edges,direction:b.direction,progress:study.progress,live:study.live,previous}
      position(study,b,moving,movement(study.scene,motion))
      return motion
    },
    dispose(){
      document.removeEventListener('visibilitychange',visibility)
      reduce.removeEventListener?.('change',freeze)
      for(const el of [start,recent,close,go,pause,step,...pins])el.onclick=null
    }
  }
}
