import { basename, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { lstat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session'
import type { WorkspaceFiles, WorkspaceFileStat } from '@deepseek-ai/dsh-api-workspace-files'
import type { PresentedFile } from '@deepseek-ai/dsh-tool-present/types'
import { fileLimit, type MessageFiles, type OpenFile } from './delivery-protocol.ts'
import type { Conversation, ConversationMessage } from './conversation.ts'
import { ownerRoute, type OwnerRequest } from './web-access.ts'

const prefix = '/personal-spirit/files/'
const maxBytes = 512 * 1024 * 1024
const windowBytes = 256 * 1024
const badCharacters = /[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/u
const cleanName = (s: string) => basename(s).replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069]/gu, '').toWellFormed().slice(0, 255).toWellFormed() || '文件'

/** Only messages actually delivered to the owner in this main session confer
 * references. A quote, a project announcement, a user prompt and an unmediated
 * historical draft never confer one. The HTTP caller controls no paths. */
export function deliveryOf(message: ConversationMessage, mainId: string, presented: PresentedFile[]) {
  const files: MessageFiles = { cards: [], links: [] }
  const paths: string[] = []
  if (message.author !== 'spirit' || message.source.sessionId !== mainId ||
    (message.source.kind === 'native' && message.source.historical)) return { files, paths }
  const offer = (path: string, native: boolean, description?: string) => {
    const previous = paths.indexOf(path)
    if (previous >= 0) return previous
    if (paths.length >= fileLimit) return -1
    files.cards.push({ name: cleanName(path), presented: native, ...(description ? { description: description.slice(0, 160) } : {}) })
    return paths.push(path) - 1
  }
  for (const { path, description } of presented) offer(path, true, description)
  // DSH's own file-reference grammar uses [label](</absolute/path>) and
  // ![label](...). Suppress examples in code, never evaluate their contents.
  const pattern = /```[\s\S]*?(?:```|$)|`[^`\n]*`|!?\[([^\]\r\n]{0,240})\][ \t]?\((?:<([^<>\r\n]{1,2048})>|([^\s()<>]{1,2048}))\)/gu
  for (const match of message.text.matchAll(pattern)) {
    if (match[1] === undefined || files.links.length >= 64) continue
    const path = (match[2] ?? match[3]!).replace(/#L\d+(?:-L?\d+)?$/u, '')
    if (!isAbsolute(path) || path.startsWith('//')) continue
    const index = offer(path, false)
    if (index >= 0) files.links.push({ from: match.index, through: match.index + match[0].length,
      label: match[1] && !isAbsolute(match[1]) ? match[1] : cleanName(path), index })
  }
  return { files, paths }
}

class Unavailable extends Error {
  constructor(readonly status: number, reason: string) { super(reason) }
}
const denied = () => new Unavailable(403, '文件不在当前主会话可交付的工作区，或访问权限已变更。')
const changed = () => new Unavailable(409, '文件已变化，请重新打开以查看当前版本。')
const missing = () => new Unavailable(404, '文件已移走、已删除或不可读取。')
function failure(error: unknown) {
  if (error instanceof Unavailable) return error
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  if (/permission|denied|not-authorized|outside-workspace|symlink/iu.test(code)) return denied()
  if (/too.large/iu.test(code)) return new Unavailable(413, '文件超过宿主的读取上限。')
  if (/not.found|not.regular/iu.test(code)) return missing()
  return new Unavailable(503, '宿主暂时无法读取此文件，请检查文件和会话权限后再试。')
}

export function workspacePath(root: string, path: string) {
  if (!isAbsolute(root) || !isAbsolute(path) || badCharacters.test(path) || path.length > 4096 ||
    path.includes('\\') && sep !== '\\' || path.startsWith('//') || /%(?:2e|2f|5c|00)/iu.test(path) ||
    path.split(/[\\/]/u).some(p => p === '..' || p === '.')) throw denied()
  const local = relative(root, path)
  if (!local || isAbsolute(local) || local.split(sep).some(p => p.startsWith('.') || p.includes(':')) ||
    resolve(path) !== path) throw denied()
  return path
}

const types: Record<string, string> = {
  txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', tsv: 'text/tab-separated-values', log: 'text/plain',
  json: 'application/json', yaml: 'application/yaml', yml: 'application/yaml', srt: 'text/plain', vtt: 'text/vtt',
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  avif: 'image/avif', heic: 'image/heic', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac',
  ogg: 'audio/ogg', oga: 'audio/ogg', flac: 'audio/flac', webm: 'video/webm', mp4: 'video/mp4', mov: 'video/quicktime',
  m4v: 'video/mp4', ogv: 'video/ogg', zip: 'application/zip', gz: 'application/gzip', tar: 'application/x-tar',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel', doc: 'application/msword', ppt: 'application/vnd.ms-powerpoint',
}

export function formatOf(name: string, bytes: Uint8Array): Pick<OpenFile, 'mime' | 'view'> {
  const extension = extname(name).slice(1).toLowerCase()
  const mime = Object.hasOwn(types, extension) ? types[extension]! : 'application/octet-stream'
  const ascii = Buffer.from(bytes).toString('latin1')
  const view = mime.startsWith('text/') || mime === 'application/json' || mime === 'application/yaml' ? 'text'
    : mime === 'application/pdf' && ascii.startsWith('%PDF-') ? 'pdf'
    : mime.startsWith('image/') ? 'image'
    : mime.startsWith('audio/') ? 'audio'
    : mime.startsWith('video/') ? 'video' : 'download'
  if (view === 'text' && ascii.includes('\0') || mime === 'application/pdf' && view !== 'pdf') {
    return { mime: 'application/octet-stream', view: 'download' }
  }
  return { mime, view }
}

export function byteRange(header: string | undefined, size: number) {
  if (header === undefined) return { start: 0, end: size - 1, status: 200 }
  const match = /^bytes=(\d*)-(\d*)$/iu.exec(header.trim())
  if (!match || !size || !match[1] && !match[2]) return
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return
  return { start, end, status: 206 }
}

type Entry = OpenFile & { login: AbortSignal; expires: number; path: string; version: string; etag: string }
type Host = Pick<WorkspaceFiles, 'scopeOf' | 'stat' | 'readBytes'>
type Inbox = Pick<Conversation, 'mainId' | 'requireMessage' | 'presented'>

/** The only authority is the current owner plus the main Session's native
 * workspaceFiles scope. A short-lived handle lets HTML media elements use
 * Range without setting a custom header. It is useless to a different login. */
export class DeliveredFiles {
  private readonly tickets = new Map<string, Entry>()
  constructor(private readonly inbox: Inbox, private readonly root: string, private readonly host: () => Host | undefined) {}

  private delivery(row: ConversationMessage) {
    return deliveryOf(row, this.inbox.mainId, this.inbox.presented(row.id))
  }

  describe(row: ConversationMessage) {
    const { files } = this.delivery(row)
    return files.cards.length ? { ...row, files } : row
  }

  private async locate(path: string, signal: AbortSignal, previous?: Pick<Entry, 'version' | 'bytes'>) {
    const host = this.host()
    if (!host) throw new Unavailable(503, '当前宿主没有启用会话文件服务。')
    const id = this.inbox.mainId as SessionId
    const scope = await host.scopeOf(id, signal)
    if (!scope || scope.sessionId !== id || !scope.roots.some(r => r.host.kind === 'local' && resolve(r.rootDir) === resolve(this.root))) throw denied()
    const location = { path: workspacePath(this.root, path) }
    const stat = await host.stat(scope, location, signal)
    const verify = (reading: WorkspaceFileStat) => {
      if (reading.absolutePath !== location.path) throw denied()
      if (reading.version !== stat.version || reading.bytes !== stat.bytes ||
        previous && (previous.version !== reading.version || previous.bytes !== reading.bytes)) throw changed()
    }
    verify(stat)
    // rc.1's authorized local stat does not surface the link count. Deny
    // cross-root hard-link aliases after scope and canonical-path checks.
    // Only the Host above/below locates and reads the contents.
    const local = await lstat(stat.absolutePath).catch(() => { throw missing() })
    if (!local.isFile() || local.nlink !== 1) throw denied()
    if (stat.bytes === undefined || !Number.isSafeInteger(stat.bytes) || stat.bytes < 0) throw missing()
    if (stat.bytes > maxBytes) throw new Unavailable(413, '文件超过 512 MiB，请在主会话里要求分卷或压缩。')
    const read = async (offset: number, length: number) => {
      if (!length) return new Uint8Array()
      const result = await host.readBytes(scope, location, { range: { offset, length } }, signal)
      verify(result)
      if (result.offset !== offset || result.data.length !== length) throw changed()
      return result.data
    }
    return { bytes: stat.bytes, version: stat.version, read }
  }

  async open(messageId: string, index: number, access: OwnerRequest): Promise<OpenFile> {
    let row: ConversationMessage
    try { row = this.inbox.requireMessage(messageId) } catch { throw missing() }
    const path = this.delivery(row).paths[index]
    if (!path) throw missing()
    const { bytes, version, read } = await this.locate(path, access.signal)
    const name = cleanName(path)
    const format = formatOf(name, await read(0, Math.min(bytes, 64)))
    if (!access.current()) throw denied()
    const now = Date.now()
    for (const [key, entry] of this.tickets) if (entry.expires <= now || entry.login.aborted) this.tickets.delete(key)
    while (this.tickets.size >= 256) this.tickets.delete(this.tickets.keys().next().value!)
    const ticket = randomBytes(24).toString('hex')
    const info = { ticket, name, bytes, ...format }
    const etag = '"' + createHash('sha256').update(JSON.stringify([path, version])).digest('hex') + '"'
    this.tickets.set(ticket, { ...info, path, version, login: access.login, expires: now + 30 * 60_000, etag })
    return info
  }

  private lookup(req: IncomingMessage, login: AbortSignal) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return
    const url = req.url ?? ''
    if (!url.startsWith(prefix)) return
    const match = /^([a-f0-9]{48})\/(preview|download)$/u.exec(url.slice(prefix.length))
    const entry = match && this.tickets.get(match[1]!)
    if (entry && entry.login === login && !login.aborted && entry.expires > Date.now()) return { entry, download: match![2] === 'download' }
  }

  register(ctx: Context) {
    const remove = ownerRoute(ctx, prefix.slice(0, -1), (req, res, access) => this.serve(req, res, access),
      (req, login) => !!this.lookup(req, login))
    return () => { this.tickets.clear(); remove() }
  }

  async serve(req: IncomingMessage, res: ServerResponse, access: OwnerRequest) {
    const fail = (problem: Unavailable) => {
      if (!access.current()) return
      if (res.headersSent) { res.destroy(); return }
      res.writeHead(problem.status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff' })
      res.end(req.method === 'HEAD' ? undefined : problem.message)
    }
    const handle = this.lookup(req, access.login)
    if (!handle) return fail(new Unavailable(410, '文件访问已过期，请在原消息中重新打开。'))
    const { entry, download } = handle
    try {
      const { name, mime, bytes, view, etag } = entry
      const range = byteRange(req.headers['if-range'] && req.headers['if-range'] !== etag ? undefined : req.headers.range, bytes)
      if (!range) {
        res.setHeader('content-range', 'bytes */' + bytes)
        return fail(new Unavailable(416, '请求的字节范围无效。'))
      }
      const { start, end, status } = range
      const attachment = download || view === 'download'
      const suffix = extname(name).toLowerCase()
      const asciiName = 'file' + (/^\.[a-z0-9]{1,12}$/u.test(suffix) ? suffix : '')
      const disposition = (attachment ? 'attachment' : 'inline') + "; filename=\"" + asciiName + "\"; filename*=UTF-8''" +
        encodeURIComponent(name).replace(/['()*]/gu, ch => '%' + ch.charCodeAt(0).toString(16).toUpperCase())
      const total = end - start + 1
      let offset = start
      do {
        if (!access.current() || !this.lookup(req, access.login)) throw denied()
        const { read } = await this.locate(entry.path, access.signal, entry)
        const chunk = await read(offset, req.method === 'HEAD' ? 0 : Math.min(windowBytes, end - offset + 1))
        if (!access.current()) return
        if (!res.headersSent) res.writeHead(status, {
          'content-type': mime + (view === 'text' ? '; charset=utf-8' : ''), 'content-length': total, etag,
          'accept-ranges': 'bytes', 'content-disposition': disposition, 'cache-control': 'private, no-store',
          'content-security-policy': "sandbox; default-src 'none'; frame-ancestors 'self'",
          'cross-origin-resource-policy': 'same-origin', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
          ...(status === 206 ? { 'content-range': 'bytes ' + start + '-' + end + '/' + bytes } : {}),
        })
        if (!chunk.length) break
        if (!res.write(chunk)) await once(res, 'drain', { signal: access.signal })
        offset += chunk.length
      } while (offset <= end)
      res.end()
    } catch (error) { fail(failure(error)) }
  }
}

export function deliveryError(error: unknown) {
  const { status, message } = failure(error)
  return { status, message }
}
