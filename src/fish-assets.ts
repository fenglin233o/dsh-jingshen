import { readFile, stat } from 'node:fs/promises'
import { isOwner } from './web-access.ts'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'

/** These fixed assets accompany the fish. The conversation and live media APIs have separate access checks. */
export function registerFishAssets(ctx: Context, packageRoot: string): () => void {
  const assets = [
    ...['activity.png', 'social.png', 'social-rest.png'].map(file => ({ file: 'fish/' + file, type: 'image/png' })),
    { file: 'voice/vad/fvad.js', type: 'text/javascript' },
    { file: 'voice/vad/fvad.wasm', type: 'application/wasm' },
  ]
  const routes = assets.map(({ file, type }) => {
    const path = join(packageRoot, 'media', file)
    return ctx.webServer.register({ kind: 'exact', auth: 'required', path: '/personal-spirit/assets/' + file,
      resource: async (request, peer) => {
        const site = request.headers.get('sec-fetch-site')
        if (!isOwner(peer) || site && site !== 'same-origin') return new Response(null, { status: 403 })
        try {
          const info = await stat(path)
          const etag = `W/"${info.size}-${info.mtimeMs}"`
          const headers = { 'content-type': type, 'cache-control': 'private, no-cache', etag,
            'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin' }
          if (peer.signal.aborted) return new Response(null, { status: 401 })
          if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers })
          return new Response(request.method === 'HEAD' ? null : new Uint8Array(await readFile(path)),
            { headers: { ...headers, 'content-length': String(info.size) } })
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Response(null, { status: 404 })
          throw error
        }
      },
    })
  })
  return () => { for (const remove of routes) remove() }
}
