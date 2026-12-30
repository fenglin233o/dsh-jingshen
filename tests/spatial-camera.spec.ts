// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { bindCamera, projector, type Pose, type Site } from '../src/spatial-camera.ts'
import { activityMap, type ActivityMap } from '../src/activity-map.ts'
import { SpatialView } from '../src/spatial-view.tsx'
import type { PanelLocation, State } from '../src/panel-state.ts'
import { type Scene } from '../src/history-space.ts'
import { createField } from '../src/history-light.ts'
import { prepare, type History as Prepared } from '../src/history-space.ts'
import type { topology } from '../src/history-space.ts'

// Exercise the real graph, worker's inline path, camera and React lifecycle.
// Only the GPU is absent in jsdom.
vi.mock('../src/history-light.ts',async original=>({
  ...await original<typeof import('../src/history-light.ts')>(),
  createField:vi.fn(()=>({set:vi.fn(),draw:vi.fn(),dispose:vi.fn()})),
}))

let root:Root|undefined
beforeEach(()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true)
  vi.stubGlobal('matchMedia',()=>({matches:false}))
  vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){}})
  vi.stubGlobal('WebGL2RenderingContext',class {})
  vi.stubGlobal('Worker',undefined)
  vi.spyOn(Element.prototype,'clientWidth','get').mockReturnValue(320)
  vi.spyOn(Element.prototype,'clientHeight','get').mockReturnValue(410)
  vi.useFakeTimers()
})
afterEach(()=>{
  act(()=>root?.unmount());root=undefined
  vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals()
  document.body.replaceChildren()
})
const pose=(canvas:HTMLCanvasElement)=>JSON.parse(canvas.dataset.pose!) as Pose
const key=(canvas:HTMLCanvasElement,key:string,shiftKey=false)=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key,shiftKey,bubbles:true}))
const advance=(ms=500)=>vi.advanceTimersByTime(ms)

it('shows small turns while a tap is still possible, picks in the original pose and commits once on drag',()=>{
  const canvas=document.body.appendChild(document.createElement('canvas'))
  canvas.setPointerCapture=vi.fn()
  const angles:number[]=[],pick=vi.fn()
  const camera=bindCamera(canvas,v=>angles.push(v.yaw),pick)
  const send=(type:string,x:number)=>canvas.dispatchEvent(new MouseEvent(type,{bubbles:true,clientX:x,clientY:80}))
  try {
    Object.assign(camera.view,{width:340,height:410})
    send('pointerdown',40);send('pointermove',42);advance(34)
    expect(angles.at(-1)).toBeCloseTo(.02)
    expect(camera.pose().yaw).toBe(0)
    send('pointerup',42);advance()
    expect(angles.at(-1)).toBe(0)
    expect(pick).toHaveBeenCalledWith(42,80)
    send('pointerdown',40);send('pointermove',43);advance(34)
    send('pointermove',46);advance(34)
    expect(angles.at(-1)).toBeCloseTo(.06)
    expect(camera.pose().yaw).toBeCloseTo(.06)
    send('pointerup',46)
    expect(pick).toHaveBeenCalledTimes(1)
  } finally {camera.dispose()}
})

it('freezes a moving camera immediately, ignores hidden input and never replays inertia',()=>{
  const canvas=document.body.appendChild(document.createElement('canvas'))
  canvas.setPointerCapture=vi.fn()
  const camera=bindCamera(canvas,vi.fn(),vi.fn())
  try {
    Object.assign(camera.view,{width:320,height:410})
    const drag=(type:string,x:number)=>canvas.dispatchEvent(new MouseEvent(type,{bubbles:true,clientX:x,clientY:x/2}))
    drag('pointerdown',25);advance(10);drag('pointermove',80);drag('pointerup',80)
    advance(48)
    const moving=camera.pose()
    expect(moving.yaw).toBeGreaterThan(0)
    camera.pause(true)
    expect(pose(canvas)).toEqual(moving)
    expect(Object.keys(pose(canvas)).sort()).toEqual(['distance','pitch','target','yaw'])
    key(canvas,'Home');key(canvas,'ArrowLeft',true)
    canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:270,bubbles:true}))
    drag('pointerdown',30);drag('pointermove',180);drag('pointerup',180)
    camera.zoom(.5);advance(800)
    expect(camera.pose()).toEqual(moving)
    camera.pause(false);advance(800)
    expect(pose(canvas)).toEqual(moving)
    key(canvas,'ArrowRight');advance()
    expect(camera.view.yaw).toBeCloseTo(moving.yaw+.17)
  } finally {camera.dispose()}
})

it('translates a flight and its destination together when a page arrives mid-flight',()=>{
  const camera=bindCamera(document.body.appendChild(document.createElement('canvas')),vi.fn(),vi.fn())
  try {
    camera.fly([1,2,3],1)
    advance(150)
    const {target}=camera.pose()
    camera.follow([1,2,3],[2,1,3])
    expect(camera.view.target).toEqual([target[0]+1,target[1]-1,target[2]])
    advance()
    expect(camera.view.target).toEqual([2,1,3])
    expect(camera.view.distance).toBeCloseTo(1)
  } finally {camera.dispose()}
})

const selected='memory:old'
function dataset(phase:'initial'|'revision'|'partial') {
  const old={id:'old',statement:'原判断',state:phase==='revision'?'superseded':'active'}
  const revision={id:'new',statement:'本人纠正后的判断',state:'active',replaces:'old'}
  const other={id:'other',statement:'另一记录',state:'active'}
  const memories=phase==='partial'?[other]:phase==='initial'?[old,other]:[revision,old,other]
  return activityMap({mainId:'main',health:{},tasks:[],intentions:[],memories,
    activity:Array.from({length:phase==='revision'?71:1},(_,i)=>({id:String(i),summary:'独立日志',kind:'status'})),
  } as unknown as State)
}
function render(map:ActivityMap,location:PanelLocation,paused=false,reset=0) {
  if(!root) root=createRoot(document.body.appendChild(document.createElement('div')))
  const focus=location.activity?.selected, picked=focus && map.byKey.get(focus)
  const source=vi.fn()
  act(()=>root!.render(createElement(SpatialView,{
    map,location,paused,reset,resume:location.activity?.pose,center:picked||map.points[0]!,
    focus:picked?picked.key:undefined,choose:vi.fn(),source,name:p=>p.title,
  })))
  advance()
  return {canvas:document.querySelector('canvas')!,source}
}
function site():Site {
  const gpu=vi.mocked(createField).mock.results.at(-1)!.value!
  const scene=vi.mocked(gpu.set).mock.calls.at(-1)![0] as Scene
  return scene.byKey.get(selected)!
}
const screen=(p:Pose,dot:Site)=>projector({...p,width:320,height:410,dpr:1})(dot)
function move(canvas:HTMLCanvasElement) {
  key(canvas,'ArrowRight');key(canvas,'ArrowDown')
  key(canvas,'ArrowLeft',true);key(canvas,'ArrowUp',true);key(canvas,'+')
  advance()
  return pose(canvas)
}

it('keeps the selected site at the same screen position after correction under a sheet, including pan and zoom',()=>{
  const location:PanelLocation={activity:{selected,whole:false}}
  const first=dataset('initial'), revised=dataset('revision')
  const {canvas}=render(first,location)
  const start=move(canvas), original=site(), before=screen(start,original)
  expect(before.x).not.toBeCloseTo(160)
  render(first,location,true)
  render(revised,location,true)
  expect(pose(canvas)).toEqual(start)
  render(revised,location)
  const finish=pose(canvas), updated=site(), after=screen(finish,updated)
  expect(updated).not.toMatchObject({x:original.x,y:original.y,z:original.z})
  expect(finish).toMatchObject({yaw:start.yaw,pitch:start.pitch,distance:start.distance})
  expect(after.x).toBeCloseTo(before.x,8)
  expect(after.y).toBeCloseTo(before.y,8)
  expect(after.depth).toBeCloseTo(before.depth,8)
  render(revised,location,true);render(revised,location)
  expect(pose(canvas)).toEqual(finish)
  // An explicit reset is still honored.
  location.activity={whole:true}
  render(revised,location,false,1)
  expect(pose(canvas)).toMatchObject({target:[0,0,0],pitch:0,yaw:0})
})

it('restores the same selected anchor through a short remount before the selected page is available',()=>{
  const location:PanelLocation={activity:{selected,whole:false}}
  const first=dataset('initial')
  const {canvas}=render(first,location)
  const prior=move(canvas), before=screen(prior,site())
  render(first,location,true)
  act(()=>root!.unmount());root=undefined
  expect(location.activity?.pose).toEqual(prior)
  const resumed=render(dataset('partial'),location,true).canvas
  expect(pose(resumed)).toEqual(prior)
  render(dataset('partial'),location)
  render(dataset('revision'),location)
  const restored=pose(resumed), after=screen(restored,site())
  expect(restored).toMatchObject({yaw:prior.yaw,pitch:prior.pitch,distance:prior.distance})
  expect(after.x).toBeCloseTo(before.x,8)
  expect(after.y).toBeCloseTo(before.y,8)
})

it('preserves a freely explored overview without attaching it to the changing primary record',()=>{
  const location:PanelLocation={activity:{whole:true}}
  const first=dataset('initial')
  const {canvas}=render(first,location)
  const start=move(canvas)
  render(first,location,true)
  render(dataset('revision'),location)
  expect(pose(canvas)).toEqual(start)
})

it('keeps evidence accessible without WebGL',()=>{
  vi.stubGlobal('WebGL2RenderingContext',undefined)
  const {source}=render(dataset('initial'),{activity:{selected,whole:false}})
  const original=[...document.querySelectorAll<HTMLButtonElement>('.sp-alternate button')].find(b=>b.textContent==='原判断')
  original!.click()
  expect(source).toHaveBeenCalledOnce()
})

it('drops an in-flight worker result while paused and requests the current layout on return',()=>{
  const jobs:(()=>void)[]=[]
  vi.stubGlobal('URL',{createObjectURL:()=> 'blob:local-worker',revokeObjectURL:vi.fn()})
  vi.stubGlobal('Worker',class {
    onmessage!:(event:{data:Prepared})=>void
    terminate(){}
    postMessage(data:ReturnType<typeof topology>) {
      jobs.push(()=>this.onmessage({data:prepare(data)}))
    }
  })
  const location:PanelLocation={activity:{selected,whole:false}}
  const first=dataset('initial'),revised=dataset('revision')
  const {canvas}=render(first,location)
  expect(jobs).toHaveLength(1)
  jobs.shift()!();advance()
  const start=move(canvas), before=screen(start,site())
  render(dataset('partial'),location)
  render(revised,location,true)
  jobs.shift()!();advance()
  expect(pose(canvas)).toEqual(start)
  expect(canvas.dataset.records).toBe(String(first.points.length))
  render(revised,location)
  expect(jobs).toHaveLength(1)
  jobs.shift()!();advance()
  expect(canvas.dataset.records).toBe(String(revised.points.length))
  const finish=pose(canvas), after=screen(finish,site())
  expect(finish).toMatchObject({yaw:start.yaw,pitch:start.pitch,distance:start.distance})
  expect(after.x).toBeCloseTo(before.x,8)
  expect(after.y).toBeCloseTo(before.y,8)
})

it('does not replay the mount pose after WebGL context restoration',()=>{
  const location:PanelLocation={activity:{selected,whole:false}}
  const {canvas}=render(dataset('initial'),location)
  const moved=move(canvas)
  act(()=>{canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))})
  expect(canvas.hidden).toBe(true)
  expect(document.querySelector('.sp-alternate button')).toBeTruthy()
  act(()=>{canvas.dispatchEvent(new Event('webglcontextrestored'))})
  advance()
  expect(canvas.hidden).toBe(false)
  expect(pose(canvas)).toEqual(moved)
})

it('holds a comparison only for its reading scope and switches without moving the current view',()=>{
  const initial=dataset('initial'), next=dataset('revision')
  root=createRoot(document.body.appendChild(document.createElement('div')))
  const renderAt=(map:ActivityMap,scope:string)=>{
    act(()=>root!.render(createElement(SpatialView,{
      map,scope,ready:true,reset:0,center:map.byKey.get(selected)!,
      choose:vi.fn(),source:vi.fn(),name:p=>p.title,
    })))
    advance()
  }
  renderAt(initial,'account-A')
  const recall=document.querySelector<HTMLButtonElement>('.sp-recall')!
  const canvas=document.querySelector('canvas')!
  expect(recall.textContent).toBe('留作对照')
  recall.click()
  renderAt(next,'account-A')
  const saved=move(canvas)
  expect(recall.textContent).toBe('看留存 '+initial.points.length)
  recall.click(); advance()
  expect(canvas.dataset.earlier).toBe(String(initial.points.length))
  expect(pose(canvas)).toEqual(saved)
  recall.click();advance()
  expect(canvas.dataset.earlier).toBeUndefined()
  expect(pose(canvas)).toEqual(saved)
  renderAt(next,'account-B')
  expect(recall.textContent).toBe('留作对照')
})

it('does not replay on mount or loop under reduced motion, but lets the owner step and locate',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}))
  root=createRoot(document.body.appendChild(document.createElement('div')))
  const map=dataset('initial')
  const a=map.points[0]!,b=map.points[1]!
  const e={from:a.key,to:b.key,why:'依据'}
  map.inputs.set(b.key,[e]);map.outputs.set(a.key,[e])
  const choose=vi.fn()
  act(()=>root!.render(createElement(SpatialView,{
    map,scope:'reduced',ready:true,reset:0,center:a,
    choose,source:vi.fn(),name:p=>p.title,
  })))
  advance()
  const button=(k:string)=>document.querySelector<HTMLButtonElement>('.sp-'+k)!
  const host=document.querySelector<HTMLElement>('.sp-space')!
  expect(host.dataset.study).toBeUndefined()
  expect(button('fresh').hidden).toBe(true)
  button('read').click();advance(400)
  expect(host.dataset.study).toBe('reading')
  const calls=vi.mocked(createField).mock.results.at(-1)!.value!.draw.mock.calls
  const before=calls.length
  expect(calls.at(-1)![3].progress).toBe(.65)
  advance(9100)
  expect(calls.length).toBe(before)
  expect(button('hold').hidden).toBe(true)
  button('advance').click();advance()
  button('locate').click()
  expect(choose).toHaveBeenCalledWith(b)
  expect(host.dataset.study).toBeUndefined()
})
