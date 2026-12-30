import type { MotionPage } from './motion-history.ts'

export class ReadingExpired extends Error {
  constructor() { super('本次登录已变更，请重新读取记录。') }
}
export type ReadMotion = (cursor:string|undefined, signal:AbortSignal, since?:string, scope?:string, core?:boolean)=>Promise<MotionPage|MotionPage[]>
export type Progress = { pages:MotionPage[]; archive?:MotionPage['archive']; phase:'loading'|'failed'|'ready' }
const keys = ['intents','outlooks','exchanges','activity','observations','materials','runs','files'] as const
const valid = (v:string) => /^\d{1,16}(?:\.\d{1,16}){7}$/.test(v) && v.split('.').every(k=>Number.isSafeInteger(Number(k)))

/** One instance belongs to one mounted owner and one live login. Each walk
 * keeps its original lower bound. A poll can queue a newer watermark, but
 * cannot starve an in-flight walk. Nothing survives unmount or revocation. */
export class MotionFeed {
  private life = new AbortController()
  private completed?:string
  private target?:string
  private wanted?:string
  private cursor?:string
  private seen = new Set<string>()
  private confirmed:MotionPage[] = []
  private pending:MotionPage[] = []
  private busy = false
  private failed = false
  private archive?:MotionPage['archive']
  private lastPaint = 0

  constructor(private scope:string|undefined, private read:ReadMotion, private publish:(value:Progress)=>void, private expired:()=>void) {}

  close() { this.life.abort() }
  update(version?:string) {
    if (this.life.signal.aborted || version === this.wanted) return
    const before = this.wanted?.split('.').map(Number)
    if (!version || !valid(version) || before && version.split('.').some((v,i)=>Number(v)<before[i]!)) {
      this.close()
      this.life = new AbortController()
      this.completed = this.target = this.cursor = this.archive = undefined
      this.confirmed = []; this.pending = []; this.seen.clear()
      this.failed = this.busy = false
      this.publish({pages:[],phase:!version?'ready':!valid(version)?'failed':'loading'})
    }
    this.wanted = version
    if (version && valid(version) && !this.failed) void this.run()
  }
  retry() {
    if (!this.failed || this.life.signal.aborted) return
    this.failed = false
    void this.run()
  }
  private emit(phase:Progress['phase']) {
    this.lastPaint = performance.now()
    this.publish({pages:[...this.pending,...this.confirmed],phase,...this.archive&&{archive:this.archive}})
  }
  private async run() {
    if (this.busy || !this.wanted || this.completed===this.wanted) return
    this.busy = true
    const {signal} = this.life
    this.emit('loading')
    try {
      while (this.completed !== this.wanted) {
        this.target ??= this.wanted
        const result = await this.read(this.cursor,signal,this.completed,this.scope)
        if (signal.aborted) return
        const pages=Array.isArray(result)?result:[result]
        if(!pages.length)throw new Error('缺少历史页')
        for(const [i,page] of pages.entries()){
          if (!page || !keys.every(k=>Array.isArray(page[k])) || (i<pages.length-1&&!page.next) || page.next !== undefined &&
            (typeof page.next !== 'string' || !/^[0-7]\.\d{1,16}$/.test(page.next) || this.seen.has(page.next))) {
            throw new Error('历史页不完整或位置重复')
          }
          if(page.archive){
            this.archive=page.archive
            // The index can take seconds to build. Do not rebuild the whole
            // scene mid-packet just because the preceding request waited.
            this.lastPaint=performance.now()
            this.pending.push({...page,archive:undefined})
          }else this.pending.push(page)
          this.cursor=page.next
          if(this.cursor)this.seen.add(this.cursor)
        }
        if (this.cursor) {
          // Render the first page immediately. Coalesce subsequent snapshots
          // during fast backfills without delaying requests or live state.
          if (this.pending.length===1 || this.cursor==='6.0' || performance.now()-this.lastPaint>650) this.emit('loading')
          continue
        }
        // The worker re-reads mutable executions on every delta. Replace
        // them only after the final page, leaving old receipts on failure.
        const prior = this.confirmed.flatMap(page=>{
          if (!page.runs.length) return [page]
          return keys.some(k=>k!=='runs' && page[k].length) ? [{...page,runs:[]}] : []
        })
        this.confirmed = [...this.pending.filter(p=>keys.some(k=>p[k].length)), ...prior]
        this.pending=[]; this.seen.clear()
        this.completed=this.target
        this.target=undefined
        this.emit(this.completed===this.wanted?'ready':'loading')
      }
    } catch (error) {
      if (signal.aborted) return
      if (error instanceof ReadingExpired) {
        this.close(); this.pending=[]; this.confirmed=[]; this.expired()
      } else {
        this.failed = true
        this.emit('failed')
      }
    } finally { if (!signal.aborted) this.busy = false }
  }
}
