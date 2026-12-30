import { useLayoutEffect,useMemo,useState } from 'react'
import { activityMap } from './activity-map.ts'
import type { AtlasReader,AtlasReply,AtlasSummary,HistoryMap } from './history-atlas.ts'
import { ReadingExpired,type Progress } from './motion-feed.ts'
import type { State } from './panel-state.ts'

type Request={lookup:string;data?:AtlasReply[];failed?:true}
const address=(key:string)=>key.startsWith('event:')||key.startsWith('intent:1/')

// Keep the ordinary five-domain graph intact while including any real
// boundary references. The expanded records already belong to the
// aggregate. Their number and uses must not be counted for a second time.
export function withWindow(state:State,base:HistoryMap,history:Progress,summary:AtlasSummary,
    replies:AtlasReply[],active?:string):HistoryMap{
  const overlay=new Set<string>(),free=new Set<string>()
  for(const {page,independentKeys} of replies){
    for(const e of page.observations)overlay.add('event:'+e.id)
    for(const i of page.intents)overlay.add('intent:'+i.revision+'/'+i.id)
    for(const key of independentKeys??[])free.add(key)
  }
  const map=overlay.size?activityMap(state,[...history.pages,...replies.map(r=>r.page)]):base
  let direct=summary.direct,independent=summary.independent
  for(const [key,edges] of map.inputs)if(!overlay.has(key))for(const e of edges)if(!e.context)direct++
  for(const key of free)if(map.degrees(key))independent--
  for(const p of map.groups.find(g=>g.independent)?.members??[])if(!overlay.has(p.key))independent++
  const archive={...summary,shown:map.points.length,total:base.points.length+summary.total,
    rows:summary.total,direct,independent,active}
  return {...map,primary:base.primary&&map.byKey.get(base.primary.key)||map.primary,archive}
}

export function useAtlas(state:State,base:HistoryMap,history:Progress,read:AtlasReader|undefined,
                         expired:()=>void,selected?:string){
  const [reading,set]=useState<Request>()
  const [after,move]=useState<{key:string;cursor:string}>()
  const [retry,again]=useState(0)
  const summary=state.largeHistory?history.archive:undefined
  const ready=history.phase==='ready'
  const key=summary&&selected&&!base.byKey.has(selected)&&address(selected)?selected:
    !base.points.length&&ready?summary?.groups[0]?.key:undefined
  const cursor=key&&after?.key===key?after.cursor:undefined
  const pins=useMemo(()=>{
    const pins=new Set<string>()
    if(summary&&ready)for(const p of base.points)if(p.missing)for(const r of p.refs??[])
      if(address(r.key)&&!base.byKey.has(r.key))pins.add(r.key)
    return [...pins]
  },[summary,base,ready])
  const lookup=summary&&read&&(key||pins.length)?JSON.stringify([state.reading,key,cursor,pins,summary.total]):''
  useLayoutEffect(()=>{
    if(!lookup||!read||!ready)return
    const abort=new AbortController()
    const run=async()=>{
      const data:AtlasReply[]=[]
      // Only the supplied keys cross the boundary. Large fan-in can
      // require another bounded lookup, without broadening its scope.
      for(let i=0;i<Math.max(1,pins.length);i+=32){
        data.push(await read({...(i?{}:{key,cursor}),pins:pins.slice(i,i+32)},abort.signal,state.reading))
        if(abort.signal.aborted)return
      }
      set({lookup,data})
    }
    void run().catch(error=>{
      if(abort.signal.aborted)return
      if(error instanceof ReadingExpired)expired()
      else set({lookup,failed:true})
    })
    return ()=>abort.abort()
  },[lookup,ready,retry,read,expired])
  const current=lookup&&reading?.lookup===lookup?reading:undefined
  // Selecting an already expanded ordinary record changes the camera,
  // not the historical window or its mesh.
  const active=key&&selected
  const map=useMemo(()=>summary?withWindow(state,base,history,summary,current?.data??[],active):base,
    [base,summary,current?.data,active])
  const next=current?.data?.[0]?.next
  const phase=history.phase!=='ready'?history.phase:current?.failed?'failed':lookup&&!current?'loading':'ready'
  return {map,phase,retry:()=>{set(undefined);again(n=>n+1)},more:key&&next?()=>move({key,cursor:next}):undefined,
    reset:()=>move(undefined)}
}

// Search is a read-only view. Typing or turning a page cannot change the
// active neighbourhood or present a local expansion as a new event.
export function useAtlasSearch(state:State,read:AtlasReader|undefined,expired:()=>void,q:string,resume?:string[]){
  const [cursor,page]=useState<{q:string;value:string}>()
  const [response,set]=useState<{id:string;value?:AtlasReply}>()
  const [retry,again]=useState(0)
  const value=cursor?.q===q?cursor.value:undefined
  const id=read&&state.largeHistory?JSON.stringify([q,value,resume,state.reading]):''
  useLayoutEffect(()=>{
    if(!id||!read)return
    const abort=new AbortController()
    const timer=setTimeout(()=>{
      void read(resume?{pins:resume.filter(address)}:{q,cursor:value},abort.signal,state.reading)
        .then(value=>{if(!abort.signal.aborted)set({id,value})})
        .catch(error=>{
          if(abort.signal.aborted)return
          if(error instanceof ReadingExpired)expired()
          else set({id})
        })
    },q?210:0)
    return ()=>{abort.abort();clearTimeout(timer)}
  },[id,read,expired,retry])
  const result=id&&response?.id===id?response:undefined
  const items=useMemo(()=>{
    if(!result?.value)return []
    const {page}=result.value
    const m=activityMap({...state,tasks:[],memories:[],reflections:[],activity:[],intentions:[],sessions:[],
      changes:[],opportunities:[],decisions:[],revisits:[],deliveries:[],orientation:undefined,working:undefined,
      pursuit:undefined,activation:undefined},[page])
    return resume?m.points.filter(p=>resume.includes(p.key)):m.points
  },[result])
  const next=result?.value?.next
  return {items,waiting:!!id&&!result,failed:!!result&&!result.value,retry:()=>{set(undefined);again(n=>n+1)},
    more:next?()=>page({q,value:next}):undefined,reset:()=>page(undefined)}
}
