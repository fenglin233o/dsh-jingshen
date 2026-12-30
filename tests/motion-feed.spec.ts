import { it, expect, vi } from 'vitest'
import { MotionFeed, ReadingExpired, type Progress } from '../src/motion-feed.ts'
import type { MotionPage } from '../src/motion-history.ts'

const page = (id:string,next?:string):MotionPage=>({activity:[{id,summary:'日志 '+id,kind:'log',at:'2001-01-01'}],
  runs:[],materials:[],exchanges:[],outlooks:[],files:[],intents:[],observations:[],next})
const version=(n:number)=>'0.0.0.0.0.0.0.'+n
const tick=()=>new Promise(r=>setImmediate(r))
it('preserves page boundaries and retries at the last valid cursor even inside a batch',async()=>{
  const results:Progress[]=[]
  const get=vi.fn().mockResolvedValueOnce(page('first','7.300'))
    .mockResolvedValueOnce([page('second','7.120'),page('again','7.120')])
    .mockResolvedValueOnce([page('third','7.30'),page('last')])
  const feed=new MotionFeed('owner',get,r=>results.push(r),()=>expect.unreachable())
  feed.update(version(500));await tick()
  expect(results.at(-1)?.phase).toBe('failed')
  feed.retry();await tick()
  expect(get.mock.calls.map(a=>a[0])).toEqual([undefined,'7.300','7.120'])
  expect(results.at(-1)?.pages.map(p=>p.activity[0]!.id)).toEqual(['first','second','third','last'])
  expect(results.at(-1)?.phase).toBe('ready')
  feed.close()
})
it('shows the first page immediately, keeps past pages after a middle failure, resumes at that cursor then catches up', async()=>{
  let second!:(page:MotionPage)=>void
  const results:Progress[]=[]
  const get=vi.fn(async (cursor?:string,_?:AbortSignal,since?:string)=>{
    if(since) return page('new')
    if(!cursor)return page('top','7.10')
    if(cursor==='7.10')return new Promise<MotionPage>(r=>{second=r})
    if(get.mock.calls.length===3)throw new Error('network')
    return page('last')
  })
  const feed=new MotionFeed('owner',get,v=>results.push(v),()=>expect.unreachable())
  feed.update(version(12)); await tick()
  expect(results.at(-1)?.pages[0]?.activity[0]?.id).toBe('top')
  feed.update(version(13)); feed.update(version(14))
  second(page('middle','7.5')); await tick()
  expect(results.at(-1)?.phase).toBe('failed')
  expect(results.at(-1)?.pages).toHaveLength(2)
  feed.update(version(15))
  feed.retry(); await tick()
  expect(get.mock.calls.map(a=>[a[0],a[2]])).toEqual([[undefined,undefined],['7.10',undefined],['7.5',undefined],['7.5',undefined],[undefined,version(12)]])
  expect(results.at(-1)?.pages.map(p=>p.activity[0]!.id)).toEqual(['new','top','middle','last'])
  expect(results.at(-1)?.phase).toBe('ready')
  feed.close()
})
it('invalidates on rollback, login change, late delivery and repeated cursors',async()=>{
  let finish!:(page:MotionPage)=>void
  const results:Progress[]=[], expired=vi.fn()
  const load=vi.fn().mockResolvedValueOnce(page('A','7.4')).mockResolvedValueOnce(page('B','7.4'))
    .mockImplementationOnce(()=>new Promise(r=>{finish=r})).mockResolvedValueOnce(page('C'))
    .mockRejectedValueOnce(new ReadingExpired())
  const feed=new MotionFeed('owner',load,v=>results.push(v),expired)
  feed.update(version(9)); await tick()
  expect(results.at(-1)?.phase).toBe('failed')
  expect(results.at(-1)?.pages).toHaveLength(1)
  feed.retry(); feed.update(version(2))
  expect(results.at(-1)?.pages).toHaveLength(0)
  finish(page('late'));await tick()
  expect(results.at(-1)?.pages).toEqual([page('C')])
  feed.update(version(4));await tick()
  expect(expired).toHaveBeenCalledOnce()
  feed.retry();feed.update(version(10))
  expect(load).toHaveBeenCalledTimes(5)
})
it('keeps confirmed run receipts through a partial delta and only replaces them on completion',async()=>{
  const results:Progress[]=[]
  const first=page('start')
  first.runs=[{id:'r',memoryId:'m',at:'',state:'started',source:{sessionId:'main',callId:'tool',startSeq:1,throughSeq:1},reason:'开始',materials:[]}]
  const ready=page('append')
  ready.runs=[{...first.runs[0]!,state:'finished',materials:['found']}]
  const get=vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(page('newest','6.2'))
    .mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(ready)
  const feed=new MotionFeed('credential-free-scope',get,r=>results.push(r),()=>expect.unreachable())
  feed.update(version(2)); await tick()
  feed.update(version(3)); await tick()
  expect(results.at(-1)?.phase).toBe('failed')
  expect(results.at(-1)?.pages.flatMap(p=>p.runs)).toEqual(first.runs)
  feed.retry();await tick()
  expect(results.at(-1)?.pages.flatMap(p=>p.runs)).toEqual(ready.runs)
  expect(results.at(-1)?.pages.flatMap(p=>p.activity.map(a=>a.id))).toEqual(['newest','append','start'])
  feed.close()
})
