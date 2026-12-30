import { randomUUID } from 'node:crypto'
import { type DeliveredFiles, deliveryError } from './delivered-files.ts'
import { fileLimit } from './delivery-protocol.ts'
import { ownerRoute, type OwnerRequest } from './web-access.ts'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import type { AtlasRequest } from './history-atlas.ts'
import type { PersonalService } from './service.ts'
import type { AccessMode } from './control.ts'
import { ChatId, ReactionInput, type ReactionRequest, ChatInput, type ChatSubmission } from './conversation.ts'
import { handleVoiceHttp } from './voice-http.ts'
import type { VoiceService } from './voice-service.ts'

export interface SpiritHttpRuntime {
  snapshot(): Promise<unknown> | unknown
  motion?(cursor: string | undefined, signal: AbortSignal, since?: string, core?:boolean, early?:boolean, batch?:boolean): Promise<unknown>
  atlas?(input:AtlasRequest,signal:AbortSignal):Promise<unknown>
  records?(known?: string, download?:boolean): Promise<{ stamp: string; status: unknown; bytes?: Uint8Array }>
  permissions(mode: AccessMode): Promise<unknown>
  control(action: 'pause' | 'resume' | 'stop' | 'recover'): Promise<unknown>
  react(input: ReactionRequest, signal: AbortSignal): Promise<unknown>
  chat(input: { after?: number; before?: number; reactionsAfter?: number; limit: number }): Promise<unknown> | unknown
  postChat(input: ChatSubmission, signal: AbortSignal): Promise<unknown>
  currentModel(): Promise<unknown> | unknown
  selectModel(input: z.infer<typeof modelSelectionInput>, signal: AbortSignal): Promise<unknown>
  mediation(sessionId: string, messageId: string): unknown
  expressionHttp?(req: IncomingMessage, res: ServerResponse, path: string, access: OwnerRequest): Promise<boolean>
  voice?: VoiceService
  deliveries?: DeliveredFiles
}

const cursor = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().nonnegative())
const identifier = z.string().trim().min(1).max(300)
export const modelSelectionInput = z.object({ provider: identifier, model: identifier, reasoningEffort: identifier.optional() }).strict()

async function body(req: IncomingMessage, limit = 32_768): Promise<unknown> {
  let size = 0; const chunks: Buffer[] = []
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk); size += bytes.length
    if (size > limit) throw new Error('请求过大')
    chunks.push(bytes)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
}
const json = (res: ServerResponse, status: number, data: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(JSON.stringify(data))
}
export function registerHttp(ctx: Context, service: PersonalService, mainId: string, runtime: SpiritHttpRuntime): () => void {
  // An opaque, non-authorizing cache discriminator. Only ownerRoute can
  // authorize reads. Never expose a credential or the Host peer identifier.
  const readings = new WeakMap<AbortSignal, string>()
  return ownerRoute(ctx, '/personal-spirit/api', async (req, res, access) => {
    const reply = (status: number, data: unknown) => {
      if (access.current()) json(res, status, data)
    }
    const url = new URL(req.url ?? '/', 'http://localhost'), path = url.pathname
    if (req.method === 'GET' && (path === '/personal-spirit/api/motion' || path === '/personal-spirit/api/state')
      || req.method==='POST'&&path==='/personal-spirit/api/history') {
      let scope = readings.get(access.login)
      if (!scope) { scope = randomUUID(); readings.set(access.login, scope) }
      res.setHeader('x-spirit-reading', scope)
      if (req.headers['x-spirit-reading'] && req.headers['x-spirit-reading'] !== scope) {
        reply(409, { error: '登录已变化，请重新读取记录。' }); return
      }
    }
    const state = async (download = false, conditional = false) => {
      const envelope = { format: 'spirit-export-v2', at: new Date().toISOString(), mainId }
      if (!runtime.records) {
        const value = await runtime.snapshot()
        return reply(200, download ? { ...envelope, state: value } : value)
      }
      const known = conditional && req.headers['x-spirit-view']
      const { stamp, status, bytes } = await runtime.records(typeof known === 'string' ? known : undefined,download)
      if (!access.current()) return
      if (!bytes) {
        if (!known || known !== stamp) throw new Error('记录版本已变化，请刷新')
        return reply(200, { ...status as object, viewVersion: stamp, unchanged: true })
      }
      // Both parts are JSON objects encoded by us. Only remove their outer
      // braces, never interpolate a record as a header, a path or raw code.
      if (bytes[0] !== 123 || bytes.at(-1) !== 125) throw new Error('记录编码失败')
      const live = JSON.stringify({ ...status as object, viewVersion: stamp })
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      if (download) res.write(JSON.stringify(envelope).slice(0, -1) + ',"state":')
      res.write(live.slice(0, -1) + ',')
      res.write(bytes.subarray(1))
      res.end(download ? '}' : '')
    }
    const read = async (limit?: number) => {
      const input = await body(req, limit)
      if (!access.current()) throw new Error('登录已失效')
      return input
    }
    try {
      if (runtime.expressionHttp && await runtime.expressionHttp(req, res, path, access)) return
      if (runtime.voice && await handleVoiceHttp(runtime.voice, req, res, path, access)) return
      if (runtime.deliveries && path === '/personal-spirit/api/file' && req.method === 'POST') {
        const { messageId, index } = z.object({ messageId: ChatId, index: z.number().int().min(0).max(fileLimit - 1) }).strict().parse(await read(2048))
        try { reply(200, await runtime.deliveries.open(messageId, index, access)) }
        catch (error) { const { status, message } = deliveryError(error); reply(status, { error: message }) }
        return
      }
      if (path === '/personal-spirit/api/chat' && req.method === 'GET') {
        const reactions = url.searchParams.get('reactionsAfter')
        const after = url.searchParams.get('after'), before = url.searchParams.get('before')
        if (after !== null && before !== null) throw new Error('同一次读取只能指定一个聊天游标')
        const limit = cursor.pipe(z.number().min(1).max(100)).parse(url.searchParams.get('limit') ?? '40')
        reply(200, await runtime.chat({ limit, ...(reactions !== null ? { reactionsAfter: cursor.parse(reactions) } : {}), ...(after !== null ? { after: cursor.parse(after) } : {}), ...(before !== null ? { before: cursor.parse(before) } : {}) })); return
      }
      if (path === '/personal-spirit/api/chat/reaction' && req.method === 'POST') {
        reply(200, await runtime.react(ReactionInput.parse(await read(2048)), access.signal)); return
      }
      if (path === '/personal-spirit/api/chat' && req.method === 'POST') {
        reply(202, await runtime.postChat(ChatInput.parse(await read(65_536)), access.signal)); return
      }
      if (path === '/personal-spirit/api/model' && req.method === 'POST') {
        reply(200, { selected: await runtime.selectModel(modelSelectionInput.parse(await read()), access.signal) }); return
      }
      if (path === '/personal-spirit/api/model' && req.method === 'GET') {
        reply(200, { selected: await runtime.currentModel() }); return
      }
      if (path === '/personal-spirit/api/mediation' && req.method === 'GET') {
        const id = identifier.parse(url.searchParams.get('sessionId')), messageId = identifier.parse(url.searchParams.get('messageId'))
        reply(200, runtime.mediation(id, messageId)); return
      }
      if (runtime.motion && req.method === 'GET' && path === '/personal-spirit/api/motion') {
        const position = url.searchParams.get('cursor') ?? undefined
        const page=await runtime.motion(position,access.signal,url.searchParams.get('since')??undefined,
          url.searchParams.get('core')==='1',url.searchParams.get('early')==='1',url.searchParams.get('batch')==='1')
        if(!(page instanceof Uint8Array))return reply(200,page)
        if(!access.current())return
        res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'})
        res.end(page);return
      }
      if (runtime.atlas && req.method==='POST' && path==='/personal-spirit/api/history') {
        const key=z.string().min(1).max(330)
        const input=z.object({key:key.optional(),q:z.string().max(512).optional(),
          pins:z.array(key).max(32).optional(),cursor:z.string().regex(/^\d{1,16}\.\d{1,16}$/).optional()}).strict().parse(await read(65536))
        reply(200,await runtime.atlas(input,access.signal));return
      }
      if (req.method === 'GET' && path === '/personal-spirit/api/state') {
        await state(false, true); return
      }
      if (req.method === 'POST' && path === '/personal-spirit/api/permissions') {
        const input = z.object({ mode: z.enum(['ask', 'full']) }).strict().parse(await read())
        const result = await runtime.permissions(input.mode)
        if (result === undefined) await state()
        else reply(200, result)
        return
      }
      if (req.method === 'POST' && path === '/personal-spirit/api/control') {
        const input = z.object({ action: z.enum(['pause', 'resume', 'stop', 'recover']) }).strict().parse(await read())
        const result = await runtime.control(input.action)
        if (result === undefined) await state()
        else reply(200, result)
        return
      }
      if (req.method === 'POST' && path === '/personal-spirit/api/memory') {
        const input = z.object({ id: z.string(), action: z.enum(['accept', 'reject', 'forget', 'correct']),
          correction: z.object({ statement: z.string().trim().min(1).max(8000), reason: z.string().max(8000).optional() }).strict().optional(),
        }).strict().parse(await read())
        reply(200, service.book.decideMemory(input.id, input.action, input.correction)); return
      }
      if (req.method === 'POST' && path === '/personal-spirit/api/stop') {
        const input = z.object({ id: z.string() }).strict().parse(await read())
        reply(200, service.engine.stopTicket(input.id, '本人在面板停止')); return
      }
      if (req.method === 'GET' && path === '/personal-spirit/api/export') {
        res.setHeader('content-disposition', 'attachment; filename="spirit.json"')
        await state(true); return
      }
      reply(404, { error: '接口不存在' })
    } catch (error) { reply(400, { error: error instanceof Error ? error.message : String(error) }) }
  })
}
