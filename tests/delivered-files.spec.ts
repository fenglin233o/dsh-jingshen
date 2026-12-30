import { describe, expect, it } from 'vitest'
import { byteRange, deliveryError, deliveryOf, formatOf, workspacePath } from '../src/delivered-files.ts'
import type { ConversationMessage } from '../src/conversation.ts'

const file = '/work/会议 记录.txt'
const row: ConversationMessage = { id: 'test', cursor: 0, author: 'spirit', at: '', text: '🐟[点这里下载] (<' + file + '>)',
  source: { kind: 'native', sessionId: 'main', seq: 0, messageId: 't' } }

describe('主会话交付', () => {
  it('保留 UTF-16 边界，合并宿主交付、重复链接，不处理示例或公网 URL', () => {
    const text = row.text + ' ![同一份](<' + file + '>) [网页](https://example.test/a) `[代码](/work/other)`\n```\n[不要](/work/hidden)\n```'
    const { files, paths } = deliveryOf({ ...row, text }, 'main', [{path:file,description:'原件'}])
    expect(paths).toEqual([file])
    expect(files.cards).toEqual([{name:'会议 记录.txt',presented:true,description:'原件'}])
    expect(files.links.map(l=>l.index)).toEqual([0,0])
    expect(text.slice(files.links[0]!.from,files.links[0]!.through)).toEqual(row.text.slice(2))
    expect(JSON.stringify(files)).not.toContain('/work/')
  })

  it('排除本人输入、引文、其他会话与未审核的历史文本', () => {
    const supplied = [{path:file}]
    expect(deliveryOf({ ...row, author: 'owner' }, 'main', supplied).paths).toEqual([])
    expect(deliveryOf(row, 'elsewhere', supplied).paths).toEqual([])
    expect(deliveryOf({ ...row, text:'见上', replyTo:{id:'m',cursor:1,text:row.text,author:'owner',source:row.source} },'main',[]).paths).toEqual([])
    expect(deliveryOf({ ...row, source:{kind:'native',sessionId:'main',seq:1,messageId:'a',historical:true} },'main',supplied).paths).toEqual([])
    expect(deliveryOf({ ...row, text:'见上', source:{kind:'say',sessionId:'other',callId:'z',startSeq:1,throughSeq:2,turn:1} },'main',supplied).paths).toEqual([])
  })

  it('拒绝越界、隐含目录、编码、相似目录、控制字符和歧义文件名', () => {
    expect(workspacePath('/work', file)).toBe(file)
    for (const path of ['/work','/work2/a','/work/../other','/work/./a','/work//a','/work/.env','/work/.git/a',
      '/work/a/%2e%2E/b','/work/a%2F..','/work/a%5c','/work/test:stream','relative','/work/a\u0000b','/work/\u202Eexe.txt',
      '/work/a\\..\\b','//server/share','/work/b\nX-test']) expect(()=>workspacePath('/work',path)).toThrow()
    expect(deliveryError({code:'workspace-file/outside-workspace'}).status).toBe(403)
    expect(deliveryError({code:'workspace-file/not-found'}).status).toBe(404)
    expect(deliveryError(new Error(file)).message).not.toContain(file)
  })

  it('不把主动内容作为同源页面返回，按扩展名返回已支持的文档与音视频', () => {
    const format = (ext:string, sample='abc') => formatOf('demo.'+ext,Buffer.from(sample))
    for (const ext of ['html','js','svg','__proto__','exe']) expect(format(ext)).toEqual({view:'download',mime:'application/octet-stream'})
    expect(format('md').view).toBe('text')
    expect(format('txt','\0bin').view).toBe('download')
    expect(format('pdf','html').view).toBe('download')
    expect(format('PDF','%PDF-1.7')).toEqual({view:'pdf',mime:'application/pdf'})
    expect(format('mp4').mime).toBe('video/mp4')
    expect(format('wav').mime).toBe('audio/wav')
    expect(format('xlsx').mime).toContain('spreadsheetml')
  })

  it('单范围与空文件', () => {
    expect(byteRange('bytes=0-1',100)).toEqual({start:0,end:1,status:206})
    expect(byteRange('bytes=8-',10)).toEqual({start:8,end:9,status:206})
    expect(byteRange('bytes=8-20',10)).toEqual({start:8,end:9,status:206})
    expect(byteRange('bytes=-30',10)).toEqual({start:0,end:9,status:206})
    expect(byteRange(undefined,0)).toEqual({start:0,end:-1,status:200})
    expect(byteRange('bytes=0-',0)).toBeUndefined()
    for (const value of ['bytes=5-4','bytes=-0','bytes=-','bytes=20-','bytes=0-3,7-10','items=2-4','bytes=1.5-4'])
      expect(byteRange(value,10)).toBeUndefined()
  })
})
