import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { spiritFetch, spiritPath } from './web-client.ts'
import { textPreviewBytes, type MessageFiles, type OpenFile } from './delivery-protocol.ts'
import type { SpiritMessage } from './replies.tsx'

function size(n: number) {
  return n < 1024 ? n + ' B' : n < 1024 ** 2 ? (n / 1024).toFixed(1) + ' KiB' : (n / 1024 ** 2).toFixed(1) + ' MiB'
}
const kinds = { image: '图片', video: '视频', audio: '音频', text: '文本', pdf: 'PDF', download: '文件' }

function Preview({ messageId, index, name, close }: { messageId: string; index: number; name: string; close(): void }) {
  const dialog = useRef<HTMLDialogElement>(null), heading = useId()
  const [info, setInfo] = useState<OpenFile>(), [text, setText] = useState<string>(), [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
    setInfo(undefined); setText(undefined); setError('')
    void (async () => {
      const reply = await spiritFetch('/personal-spirit/api/file', { signal, method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messageId, index }) })
      const data = await reply.json().catch(() => undefined)
      if (!reply.ok) throw new Error(reply.status === 401 ? '登录已过期，请重新连接。' : data?.error || '暂时无法打开文件。')
      if (!data || typeof data.ticket !== 'string' || !/^[a-f0-9]{48}$/u.test(data.ticket) || !Object.hasOwn(kinds, data.view)
        || !Number.isSafeInteger(data.bytes) || data.bytes < 0) throw new Error('文件信息不完整。')
      const file = data as OpenFile
      signal.throwIfAborted()
      setInfo(file)
      if (file.view === 'text') {
        if (!file.bytes) { setText(''); return }
        const reply = await spiritFetch('/personal-spirit/files/' + file.ticket + '/preview',
          { signal, headers: { Range: 'bytes=0-' + (textPreviewBytes - 1) } })
        if (!reply.ok || Number(reply.headers.get('content-length')) > textPreviewBytes) throw new Error('文件已变化或暂时无法预览。')
        const bytes = await reply.arrayBuffer()
        signal.throwIfAborted()
        try { setText(new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: bytes.byteLength < file.bytes })) }
        catch { throw new Error('无法用 UTF-8 显示，请下载原件。') }
      }
    })().catch(e => { if (!controller.signal.aborted) setError(signal.aborted ? '打开文件超时。' : e.message) })
    return () => controller.abort()
  }, [messageId, index, retry])
  const path = (action: string) => spiritPath('/personal-spirit/files/' + info!.ticket + '/' + action)
  const mediaError = () => setError('当前浏览器无法播放或显示此文件，访问也可能已过期。可重新打开或下载原件。')
  return <dialog ref={dialog} className="jingshen-preview" aria-labelledby={heading}
    onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.stopPropagation()}
    onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); close() }}>
    <header><div><h2 id={heading}>{name}</h2>
      {info && <small>{kinds[info.view]} · {size(info.bytes)}</small>}</div>
      <button type="button" aria-label="关闭文件预览" onClick={close}>×</button>
    </header>
    <section>
      {error ? <div role="alert">{error}<button type="button" onClick={() => setRetry(i => i + 1)}>重新打开</button></div>
        : !info || info.view === 'text' && text === undefined ? <p role="status">正在读取会话文件…</p>
        : info.view === 'text' ? <><pre dir="auto">{text || '空文件'}</pre>{info.bytes > textPreviewBytes && <p>仅预览前 128 KiB。下载可查看全文。</p>}</>
        : info.view === 'image' ? <img alt={name} src={path('preview')} onError={mediaError} />
        : info.view === 'video' ? <video playsInline controls preload="metadata" src={path('preview')} onError={mediaError} />
        : info.view === 'audio' ? <audio controls preload="metadata" src={path('preview')} onError={mediaError} />
        : info.view === 'pdf' ? <a href={path('preview')} target="_blank" rel="noopener noreferrer">在浏览器中打开 PDF ↗</a>
        : <p>此格式暂不支持预览，下载后可用设备上的应用打开。</p>}
    </section>
    {info && <footer><span>主会话 · 当前版本</span><a href={path('download')} download={info.name}>下载原件</a></footer>}
  </dialog>
}

export function FileCards({ row, files }: { row: SpiritMessage; files: MessageFiles }) {
  const [open, setOpen] = useState<number>()
  const segments: ReactNode[] = []
  let offset = 0
  for (const { from, through, label, index } of files.links) {
    if (!files.cards[index] || from < offset || through > row.text.length) continue
    segments.push(row.text.slice(offset, from), <button key={from} type="button" className="jingshen-file-link"
      onClick={() => setOpen(index)}>{label}</button>)
    offset = through
  }
  return <>
    <div className="jingshen-message-text" dir="auto">{segments}{row.text.slice(offset)}</div>
    <div className="jingshen-files">
      {files.cards.map((file, index) => <button type="button" className="jingshen-file" key={index}
        onClick={() => setOpen(index)} aria-label={'打开文件 ' + file.name}>
        <svg width="25" height="29" viewBox="0 0 24 28" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none" aria-hidden="true">
          <path d="M3 2h11l7 7v17H3zM14 2v7h7M7 14h10M7 19h7" /></svg>
        <span><strong dir="auto">{file.name}</strong><small>{file.description || (file.presented ? '会话交付' : '会话文件')} · 打开</small></span>
        <span aria-hidden="true">›</span>
      </button>)}
    </div>
    {open !== undefined && files.cards[open] && <Preview messageId={row.id} index={open} name={files.cards[open].name} close={() => setOpen(undefined)} />}
  </>
}
