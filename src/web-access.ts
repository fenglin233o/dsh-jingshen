import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-connection'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type { PeerScope } from '@deepseek-ai/dsh-typert-protocol'
import type { IncomingMessage, ServerResponse } from 'node:http'

/** Only the principal on the Host's authenticated Peer identifies the owner.
 * An API grant, a trusted authority, or an event subscription cannot do that. */
export function isOwner(peer?: PeerScope): peer is PeerScope {
  return peer?.principal?.kind === 'owner' && peer.signal?.aborted === false
}

/** Additional browser checks, after Connection has admitted Host and Origin.
 * The advertised URL can identify the browser's HTTPS scheme behind a proxy.
 * It never adds an authority to Connection's trusted set. */
export function sameOrigin(headers: IncomingMessage['headers'], protocol: string, advertised?: string, verifiedMedia = false): boolean {
  const { host, origin } = headers
  const site = headers['sec-fetch-site']
  if (!host || /[\s\\/@?#,%]/u.test(host) || host.endsWith(':') ||
    (site !== undefined && site !== 'same-origin') || (!verifiedMedia && headers['x-personal-spirit'] !== '1')) return false
  try {
    if (protocol !== 'http:' && protocol !== 'https:') return false
    const listener = new URL(protocol + '//' + host)
    const entry = advertised ? new URL(advertised) : undefined
    const expected = entry?.protocol === 'https:' && new URL('https://' + host).origin === entry.origin ? entry : listener
    return origin === undefined || origin === expected.origin
  } catch { return false }
}

export interface OwnerRequest {
  /** Bound to the issuing Peer, surviving the end of a short setup request. */
  readonly login: AbortSignal
  /** Ends on disconnect, expiry or logout. */
  readonly signal: AbortSignal
  current(): boolean
}

type Handler = (req: IncomingMessage, res: ServerResponse, access: OwnerRequest) => Promise<void>

function refuse(res: ServerResponse, status: number) {
  if (res.destroyed || res.writableEnded) return
  if (res.headersSent) { res.destroy(); return }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify({ error: '请以本人身份重新连接 Harness。' }))
}

/** All API prefixes, including the more specific camera route, share one boundary.
 * Long requests must keep the same live login. Recheck through the official
 * registry, never decode a Cookie or rely on forwarded transport headers. */
export function ownerRoute(ctx: Context, path: string, handle: Handler,
  mediaTicket?: (req: IncomingMessage, login: AbortSignal) => boolean) {
  return ctx.webServer.register({ kind: 'prefix', path, auth: 'required', handler: async (req, res, peer) => {
    if (!isOwner(peer)) return refuse(res, 403)
    const web = ctx.get('webApp') as { getAdvertisedUrl(): string } | undefined
    if (!sameOrigin(req.headers, ctx.webServer.protocol, web?.getAdvertisedUrl(), mediaTicket?.(req, peer.signal))) return refuse(res, 403)
    const cancelled = new AbortController()
    const revoke = () => {
      cancelled.abort()
      refuse(res, 401)
    }
    const current = () => {
      if (cancelled.signal.aborted || res.destroyed || res.writableEnded) return false
      try {
        const result = ctx.connection.admit(req)
        if ('peer' in result && isOwner(result.peer) && result.peer.id === peer.id && result.peer.signal === peer.signal) return true
      } catch { /* Host authentication unavailable */ }
      revoke()
      return false
    }
    // In 0.4.0-rc.1 socket retention can outlive the expiry of its browser credential.
    const timer = setInterval(current, 1500)
    timer.unref()
    const finish = () => {
      clearInterval(timer)
      peer.signal.removeEventListener('abort', revoke)
      res.off('finish', finish)
      res.off('close', finish)
      if (!res.writableFinished) cancelled.abort()
    }
    peer.signal.addEventListener('abort', revoke, { once: true })
    res.once('finish', finish)
    res.once('close', finish)
    try {
      await handle(req, res, { login: peer.signal, signal: cancelled.signal, current })
    } catch (error) {
      if (!cancelled.signal.aborted && !res.destroyed) throw error
    }
  } })
}
