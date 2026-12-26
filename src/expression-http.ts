import type { OwnerRequest } from './web-access.ts'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import type { OwnerControl } from './control.ts'
import type { Conversation } from './conversation.ts'

const integer = z.number().int().nonnegative()
const queryNumber = z.string().regex(/^\d+$/).transform(Number).pipe(integer)
const receipt = z.object({
  revision: integer, id: z.string().regex(/^[a-f0-9]{64}$/),
  surface: z.enum(['launcher', 'portrait', 'call']), mode: z.enum(['motion', 'still']),
  visibleMs: integer.max(60_000),
}).strict()

/** Mounted behind the same owner-only, same-origin checks as chat. One outstanding wait per visible tab. */
export async function handleExpressionHttp(conversation: Conversation, current: () => Pick<OwnerControl, 'revision' | 'state'>,
  req: IncomingMessage, res: ServerResponse, path: string, access: OwnerRequest): Promise<boolean> {
  if (path !== '/personal-spirit/api/expressions') return false
  const send = (status: number, data: unknown) => {
    if (!res.destroyed && !res.writableEnded) {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      res.end(JSON.stringify(data))
    }
    return true
  }
  const allowed = (revision: number) => {
    const control = current()
    return control.state === 'running' && control.revision === revision
  }
  const changed = () => send(409, { error: '精神的控制状态已改变，请重新读取通讯状态' })
  if (req.method === 'POST') {
    const chunks: Buffer[] = []
    let length = 0
    for await (const chunk of req) {
      length += chunk.length
      if (length > 2048) return send(413, { error: '表情回执过大' })
      chunks.push(Buffer.from(chunk))
    }
    const { revision, id, ...playback } = receipt.parse(JSON.parse(Buffer.concat(chunks).toString('utf8')))
    if (!access.current() || !allowed(revision)) return changed()
    return send(200, { accepted: conversation.confirmExpression(revision, id, playback) })
  }
  if (req.method !== 'GET') return send(405, { error: '请求方式不支持' })
  const query = new URL(req.url!, 'http://localhost').searchParams
  const revision = queryNumber.parse(query.get('revision'))
  const after = query.has('after') ? queryNumber.parse(query.get('after')) : undefined
  if (!allowed(revision)) return changed()
  const feed = conversation.expressions(revision)
  if (after !== feed.cursor) return send(200, feed)
  // Subscribe synchronously after reading the cursor, before the first await. A rollback cannot wake us.
  const reset = await new Promise<boolean>(resolve => {
    const close = () => finish(true)
    const finish = (reset: boolean) => {
      unsubscribe()
      res.off('close', close)
      clearTimeout(timer)
      resolve(reset)
    }
    const unsubscribe = conversation.onExpressions(finish)
    const timer = setTimeout(() => finish(false), 10_000)
    timer.unref()
    res.once('close', close)
    if (res.destroyed) close()
  })
  if (reset || !access.current() || !allowed(revision)) return changed()
  return send(200, conversation.expressions(revision))
}
