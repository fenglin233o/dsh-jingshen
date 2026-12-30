// A single camera moves through the archive. Neither movement nor selection
// re-runs graph layout. All input paths use CSS pixels, including pinch.
export type Vec = [number,number,number]
export type View = { width:number; height:number; dpr:number; target:Vec; distance:number; yaw:number; pitch:number }
export type Pose = Pick<View,'target'|'distance'|'pitch'|'yaw'>
export type Site = { key:string; x:number; y:number; z:number; radius:number }
type Grip = { caption?:HTMLElement; x:number; y:number; startX:number; startY:number; pan:boolean }
const {sin,cos,min,max,hypot} = Math
const clamp = (n:number,lo:number,hi:number)=>min(hi,max(lo,n))
export const lens = (v:View)=>1.17*min(v.width,v.height)
export function projector(v:View) {
  const c=cos(v.yaw),s=sin(v.yaw),a=cos(v.pitch),b=sin(v.pitch),f=lens(v)
  const wide=v.width>v.height*1.24
  return (node:Site)=>{
    const u=node.x-v.target[0], w=node.y-v.target[1], z=node.z-v.target[2]
    const x=wide?w:u,y=wide?-u:w
    const t=z*c-x*s, depth=v.distance-y*b-t*a, scale=f/depth
    return { x:v.width/2+(x*c+z*s)*scale, y:v.height/2-(y*a-t*b)*scale, radius:node.radius*scale, depth }
  }
}
export function pick(nodes:Site[],v:View,x:number,y:number) {
  let nearest:Site|undefined, gap=21, front=Infinity
  const project=projector(v)
  for (const p of nodes) {
    const q=project(p)
    if (q.depth<=.01) continue
    const r=max(0,hypot(q.x-x,q.y-y)-q.radius)
    if (r<gap || r===0 && q.depth-p.radius<front) {
      nearest=p; gap=r; front=q.depth-p.radius
    }
  }
  return nearest
}

export function bindCamera(canvas:HTMLCanvasElement,paint:(view:View,moving:boolean)=>void, tap:(x:number,y:number)=>void) {
  const view:View={width:1,height:1,dpr:1,target:[0,0,0],distance:4,yaw:0,pitch:0}
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointers=new Map<number,Grip>()
  const controller=new AbortController()
  const signal=controller.signal
  let frame=0,click=false,free=false,paused=false,fit=4,rest=0,settle=0,vx=0,vy=0,prev=0
  let flight: {from:View; to:View; start:number; duration:number}|undefined
  // Small touch displacements are still eligible for a tap. Preview the
  // actual rotation during that interval without moving the committed
  // view, picking address, saved pose or inertia. A slow drag then crosses
  // the tap radius continuously instead of jumping by five CSS pixels.
  let preview:{yaw:number;pitch:number}|undefined
  const radians=()=>3.4/max(view.width,view.height*.76,240)
  const update=()=>{ if (!paused && !frame) frame=requestAnimationFrame(draw) }
  const pose=():Pose=>({yaw:view.yaw,pitch:view.pitch,distance:view.distance,target:[...view.target]})
  const report=()=>{
    const next=JSON.stringify(pose())
    if(canvas.dataset.pose!==next) canvas.dataset.pose=next
  }
  function draw(now:number) {
    frame=0
    if(paused) return
    const dt=clamp(now-prev,1,40)
    prev=now
    if (flight) {
      const {from,to,start,duration}=flight, t=clamp((now-start)/duration,0,1)
      const k=t*t*(3-2*t)
      view.distance=from.distance*Math.pow(to.distance/from.distance,k)
      // Travel toward a record before closing in. This avoids flying past
      // small, off-centre targets when the two scales differ by 100x.
      const u=to.distance<from.distance?1-(1-k)**2:k*k
      view.target=from.target.map((v,i)=>v+(to.target[i]!-v)*u) as Vec
      view.yaw=from.yaw+(to.yaw-from.yaw)*k
      view.pitch=from.pitch+(to.pitch-from.pitch)*k
      if(t>=1){
        // The last frame is the exact requested pose. The scale ratio
        // and interpolation can each lose one bit on a return journey.
        view.distance=to.distance;view.target=[...to.target]
        view.yaw=to.yaw;view.pitch=to.pitch
        flight=undefined
      }
    } else if (!pointers.size && (vx || vy)) {
      const drag=Math.pow(.80,dt/16.7)
      view.yaw+=vx*dt; view.pitch=clamp(view.pitch+vy*dt,-1.53,1.53)
      vx*=drag; vy*=drag
      if (Math.abs(vx)+Math.abs(vy)<.00004) vx=vy=0
    }
    const moving=!!flight || !!vx || !!vy || pointers.size>0 || now<settle
    paint(preview?{...view,...preview}:view,moving)
    if(!moving) report()
    if (flight || (!pointers.size && (vx || vy))) update()
  }
  function stop() { flight=preview=undefined; vx=vy=0 }
  function interrupt() { stop(); free=true; update() }
  const pan=(dx:number,dy:number,scale=view.distance/lens(view))=>{
    const c=cos(view.yaw),s=sin(view.yaw),a=cos(view.pitch),b=sin(view.pitch)
    const wide=view.width>view.height*1.24, x=(-dx*c+dy*s*b)*scale,y=dy*a*scale
    view.target=[view.target[0]+(wide?-y:x),view.target[1]+(wide?x:y),view.target[2]+(-dx*s-dy*c*b)*scale]
  }
  function zoom(ratio:number,x=view.width/2,y=view.height/2) {
    if(paused) return
    interrupt()
    const old=view.distance
    view.distance=clamp(old*ratio,.034,fit*3)
    pan(view.width/2-x,view.height/2-y,(old-view.distance)/lens(view))
    settle=performance.now()+105
    clearTimeout(rest); rest=window.setTimeout(update,130)
  }
  const area=canvas.parentElement!
  area.addEventListener('wheel',e=>{
    if(paused) return
    e.preventDefault()
    const r=canvas.getBoundingClientRect()
    zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.035:.00165),-.9,.9)),e.clientX-r.x,e.clientY-r.y)
  },{signal,passive:false})
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  // Chromium may deliver the compatibility click to a link inside the
  // dialog just opened by pointerup. Match only that touch, without a
  // blocking touchstart listener on the compositor's scrolling path.
  let handled:{id:number;x:number;y:number;at:number}|undefined
  document.addEventListener('click',e=>{
    if(!handled || !e.isTrusted || e.detail===0)return
    const h=handled
    handled=undefined
    if(performance.now()-h.at<650 && hypot(e.clientX-h.x,e.clientY-h.y)<4 &&
       (!('pointerType' in e)||e.pointerType==='touch'&&(e.pointerId===h.id||e.pointerId===0))){
      e.stopImmediatePropagation();e.preventDefault()
    }
  },{capture:true,signal})
  area.addEventListener('pointerdown',e=>{
    if(paused) return
    const caption=(e.target as Element).closest<HTMLElement>('.sp-caption')??undefined
    if (e.button>2 || e.target!==canvas && !caption) return
    stop(); canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{caption,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.button!==0||e.shiftKey})
    click=pointers.size===1 && e.button===0; prev=performance.now()
  },{signal})
  let lastMove=0
  let touchBounds:DOMRect|undefined
  canvas.addEventListener('pointermove',e=>{
    const grip=pointers.get(e.pointerId)
    if (!grip) return
    const x=e.clientX,y=e.clientY,dx=x-grip.x,dy=y-grip.y
    if(click && hypot(x-grip.startX,y-grip.startY)<5){
      if(!grip.caption&&!grip.pan&&!motion.matches){
        const angle=radians()
        preview={yaw:view.yaw+dx*angle,pitch:clamp(view.pitch+dy*angle,-1.53,1.53)}
        update()
      }
      return
    }
    preview=undefined
    click=false; free=true
    const now=performance.now()
    if (pointers.size>1) {
      const other=[...pointers.values()].find(p=>p!==grip)!
      // Both fingers can report at display rate. Avoid forcing layout on
      // every move after a canvas resize or a change in annotations.
      const r=touchBounds??=canvas.getBoundingClientRect()
      const ratio=max(8,hypot(grip.x-other.x,grip.y-other.y))/max(8,hypot(x-other.x,y-other.y))
      pan(dx/2,dy/2)
      zoom(ratio,(x+other.x)/2-r.x,(y+other.y)/2-r.y)
    } else if(grip.pan) pan(dx,dy)
    else {
      const angle=radians()
      view.yaw+=dx*angle
      view.pitch=clamp(view.pitch+dy*angle,-1.53,1.53)
      const dt=clamp(now-lastMove,9,100)
      vx=clamp(dx*angle/dt,-.006,.006); vy=clamp(dy*angle/dt,-.006,.006)
    }
    grip.x=x; grip.y=y; lastMove=now
    update()
  },{signal})
  const release=(e:PointerEvent)=>{
    const grip=pointers.get(e.pointerId)
    if (!grip || !pointers.delete(e.pointerId)) return
    touchBounds=preview=undefined
    if (e.type!=='pointerup'||motion.matches||performance.now()-lastMove>65) vx=vy=0
    if(click && e.type==='pointerup') {
      const r=canvas.getBoundingClientRect()
      if(e.pointerType==='touch')handled={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()}
      if (grip.caption) grip.caption.click()
      else tap(e.clientX-r.x,e.clientY-r.y)
    }
    click=false; update()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'] as const) canvas.addEventListener(name,release,{signal})
  function fly(target:Vec,distance:number,reset=false,instant=false,roaming=false) {
    if(paused) return
    stop()
    free=roaming
    const to={...view,target,distance:clamp(distance,.034,fit*3)}
    if (reset) { to.yaw=Math.round(view.yaw/(2*Math.PI))*2*Math.PI; to.pitch=0 }
    if (motion.matches || instant) Object.assign(view,to)
    else flight={from:{...view},to,start:performance.now(),duration:430}
    update()
  }
  canvas.addEventListener('keydown',e=>{
    if(paused) return
    if(e.key==='+'||e.key==='=') zoom(.72)
    else if(e.key==='-') zoom(1/.72)
    else if(e.key==='Home') fly([0,0,0],fit,true)
    else {
      const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
      if (!x && !y) return
      interrupt()
      if(e.shiftKey) pan(x*34,y*34)
      else { view.yaw+=x*.17; view.pitch=clamp(view.pitch+y*.14,-1.53,1.53) }
    }
    e.preventDefault()
  },{signal})
  function pause(value:boolean) {
    if(value===paused) return
    paused=value
    if(!paused) { update();return }
    // Keep the exact view at the moment a sheet opens. Pointer captures,
    // coasting and unfinished camera flights must not resume behind it.
    if(flight) free=true
    stop(); click=false; touchBounds=undefined; settle=prev=lastMove=0
    clearTimeout(rest); cancelAnimationFrame(frame); frame=0
    const ids=[...pointers.keys()]
    pointers.clear()
    for(const id of ids) if(canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id)
    report()
  }
  function follow(from:Vec,to:Vec) {
    if(paused || from.every((n,i)=>n===to[i])) return
    // Translate by the same delta as the site in the same render. This
    // preserves its projection, including a user's deliberate pan offset.
    const move=(v:View)=>{ v.target=v.target.map((n,i)=>n+(to[i]!-from[i]!)) as Vec }
    move(view)
    if(flight) { move(flight.from);move(flight.to) }
    update()
  }
  return {view,update,fly,zoom,pause,pose,follow,
    restore(saved:Pose,roaming=true){
      if(paused) return
      interrupt()
      free=roaming
      view.yaw=saved.yaw;view.pitch=saved.pitch;view.distance=saved.distance;view.target=[...saved.target]
    },
    get paused(){return paused},get free(){return free},setFit(n:number){fit=n},dispose(){
    controller.abort(); cancelAnimationFrame(frame);clearTimeout(rest)
  }}
}

// Inverse of projector, including the landscape axis swap. The per-unit
// change in camera depth is one, so near/far clipping uses world units.
export function pointerRay(view:View,x:number,y:number) {
  const c=cos(view.yaw),s=sin(view.yaw),a=cos(view.pitch),b=sin(view.pitch)
  const unrotate=(x:number,y:number,z:number):Vec=>{
    const u=x*c+s*(b*y-a*z),v=y*a+b*z,w=x*s+c*(a*z-b*y)
    return view.width>view.height*1.24?[-v,u,w]:[u,v,w]
  }
  const origin=unrotate(0,0,view.distance).map((v,i)=>v+view.target[i]!) as Vec
  const ray=unrotate((x-view.width/2)/lens(view),(view.height/2-y)/lens(view),-1)
  return {origin,ray}
}
