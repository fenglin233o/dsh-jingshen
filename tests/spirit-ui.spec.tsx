// @vitest-environment jsdom
import { act, useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { SpiritWindow, type SpiritMessage, type SpiritWindowProps } from '../src/spirit-ui.tsx'

const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true
const roots: Root[] = []
afterEach(async () => {
  await act(async () => { roots.splice(0).forEach(root => root.unmount()) })
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
  document.body.replaceChildren()
})

const id = 'main-fixture'
const at = '2026-11-22T11:56:00.000Z'
const row = (cursor: number, author: SpiritMessage['author'], text: string): SpiritMessage =>
  ({ cursor, id: String(cursor), author, text, at, source: { kind: 'native', sessionId: id } })
const page = (messages: SpiritMessage[], cursor = messages.at(-1)?.cursor ?? 0) => ({
  mainId: id, messages, cursor, hasMore: false, nextBefore: null, presence: { activity: { kind: 'idle' } },
})
const response = (data: object, status = 200) => new Response(JSON.stringify(data), { status })
async function mount(props: Partial<SpiritWindowProps> = {}) {
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  roots.push(root)
  await act(async () => root.render(<SpiritWindow renderManagement={() => null} renderModels={() => null} openSource={async () => {}} {...props} />))
  const click = async (label: string) => {
    const button = [...element.querySelectorAll('button')].find(node => node.getAttribute('aria-label') === label)
    if (!button) throw new Error(`Missing action: ${label}`)
    await act(async () => button.click())
  }
  return { element, click }
}

it('显示每次实际发布的消息，保留段落，并把未读计数交给单一鱼入口', async () => {
  vi.useFakeTimers()
  let messages = [row(1, 'owner', '好了吗？')]
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    const after = Number(new URL(path, 'http://localhost').searchParams.get('after'))
    return response(page(messages.filter(message => message.cursor > after), messages.at(-1)?.cursor ?? 0))
  }))
  const view = await mount()
  await view.click('打开精神通讯')
  expect(view.element.querySelectorAll('.jingshen-message')).toHaveLength(1)
  expect(view.element.querySelector('.jingshen-launcher .spirit-fish')?.hasAttribute('data-speaking')).toBe(false)
  await view.click('缩小窗口')
  messages = [...messages, row(2, 'spirit', '需要先确认两项。\n\n这是实际发布的长段落。'), row(3, 'spirit', '第一项已经确认。')]
  await act(async () => { await vi.advanceTimersByTimeAsync(6000) })
  expect(view.element.querySelector('.jingshen-launcher .spirit-fish')?.hasAttribute('data-speaking')).toBe(true)
  await view.click('打开精神通讯，2 条未读')
  const replies = [...view.element.querySelectorAll('[data-author="spirit"] .jingshen-bubble')]
  expect(replies.map(node => node.textContent)).toEqual(['需要先确认两项。\n\n这是实际发布的长段落。', '第一项已经确认。'])
  expect(localStorage.getItem(`dsh-jingshen-read:${id}`)).toBe('3')
  await act(async () => { await vi.advanceTimersByTimeAsync(2500) })
  expect(view.element.querySelector('.jingshen-launcher .spirit-fish')?.hasAttribute('data-speaking')).toBe(false)
  await view.click('缩小窗口')
  const launch = view.element.querySelector('.jingshen-launcher')
  expect(launch?.getAttribute('aria-label')).toBe('打开精神通讯')
  expect(document.activeElement).toBe(launch)
})

it('会话失去授权会清除已显示的记录，并停用输入', async () => {
  vi.useFakeTimers()
  let allowed = true
  vi.stubGlobal('fetch', vi.fn(async () => allowed ? response(page([row(1, 'spirit', '授权会话中的内容')]))
    : response({ error: '需要授权' }, 403)))
  const view = await mount()
  await view.click('打开精神通讯')
  expect(view.element.textContent).toContain('授权会话中的内容')
  allowed = false
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(view.element.textContent).not.toContain('授权会话中的内容')
  expect(view.element.textContent).toContain('此窗口尚未获得授权')
  expect(view.element.querySelector('textarea')?.disabled).toBe(true)
})

it('只在通话标题栏显示视觉入口，并可在视觉和语音选项间切换', async () => {
  const requests = vi.fn(async (path: string) => path.endsWith('/voice/status')
    ? response({ active: true, consent: 'test', input: { name: 'DeepSeek 云端转写', location: 'cloud', kind: 'deepseek-asr', model: 'deepseek-flash' }, output: null })
    : response(page([])))
  vi.stubGlobal('fetch', requests)
  const view = await mount()
  await view.click('打开精神通讯')
  const footer = view.element.querySelector('.jingshen-footer')
  expect(footer?.querySelector('textarea')).toBeTruthy()
  expect(footer?.querySelector('.spirit-voice')).toBeNull()
  expect(view.element.querySelector('button[aria-label="视觉"]')).toBeNull()
  expect(view.element.querySelector('.spirit-vision-controls fieldset')).toBeNull()
  expect(requests.mock.calls.some(([path]) => path.endsWith('/voice/status'))).toBe(false)
  await view.click('语音通话')
  expect(view.element.querySelector('.jingshen-window[data-phone] .jingshen-call-orbit .spirit-fish')).toBeTruthy()
  expect(view.element.querySelector('.jingshen-footer')).toBeNull()
  expect(view.element.querySelector('.spirit-voice-options')?.hasAttribute('hidden')).toBe(true)
  await view.click('视觉')
  expect(view.element.querySelector('.spirit-vision-controls')?.hasAttribute('hidden')).toBe(false)
  expect(view.element.querySelector('.spirit-vision-controls input[type="file"]')).toBeNull()
  expect(view.element.querySelector('.spirit-vision-controls button[aria-label="共享屏幕"]')).toBeTruthy()
  expect(view.element.querySelector('.spirit-vision-controls button[aria-label="摄像头"]')).toBeTruthy()
  expect(view.element.querySelector('.spirit-source-list button:last-child')?.textContent).toBe('授权精神观看视频')
  await view.click('语音选项')
  expect(view.element.querySelector('.spirit-vision-controls')?.hasAttribute('hidden')).toBe(true)
  expect(view.element.querySelector('.spirit-voice-options')?.hasAttribute('hidden')).toBe(false)
  expect(view.element.querySelector('.spirit-voice-options select')).toBeTruthy()
  await view.click('返回通讯')
  expect(view.element.querySelector('.jingshen-footer textarea')).toBeTruthy()
  expect(view.element.querySelector('button[aria-label="视觉"]')).toBeNull()
  expect(view.element.querySelector('.spirit-vision-controls fieldset')).toBeNull()
  expect(document.activeElement?.getAttribute('aria-label')).toBe('语音通话')
})

it('实际看画面使用观察姿态，实际播放视频不会显示成通话', async () => {
  vi.useFakeTimers()
  let activity: { kind: string; media?: { kind: string; state: string } } = {
    kind: 'observing', media: { kind: 'camera', state: 'observing' },
  }
  vi.stubGlobal('fetch', vi.fn(async () => response({ ...page([]), presence: { activity } })))
  const view = await mount()
  await view.click('打开精神通讯')
  const fish = view.element.querySelector('.jingshen-launcher .spirit-fish')
  expect(fish?.getAttribute('data-scene')).toBe('observing')
  expect(view.element.querySelector('.jingshen-status')?.textContent).toBe('在看画面')
  activity = { kind: 'phone', media: { kind: 'video', state: 'playing' } }
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(fish?.getAttribute('data-scene')).toBe('video')
  expect(view.element.querySelector('.jingshen-status')?.textContent).toBe('在看视频')
})

it('缩小窗口仍订阅原生待办，并且可从鱼入口进入同一待办', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => response(page([]))))
  function Pending({ publish }: { publish: (count: number) => void }) {
    const [active, setActive] = useState(true)
    useEffect(() => { publish(active ? 1 : 0) }, [active, publish])
    return active ? <button type="button" aria-label="处理中止" onClick={() => setActive(false)}>中止</button> : null
  }
  const view = await mount({ renderNativeInteractions: (_sessionId, onPendingChange) => <Pending publish={onPendingChange} /> })
  expect(view.element.querySelector('[role=dialog]')?.hasAttribute('hidden')).toBe(true)
  await view.click('打开精神通讯，1 项需要处理')
  expect(view.element.querySelector('[role=dialog]')?.hasAttribute('hidden')).toBe(false)
  await view.click('处理中止')
  await view.click('缩小窗口')
  expect(view.element.querySelector('.jingshen-launcher')?.getAttribute('aria-label')).toBe('打开精神通讯')
})

function linked(messages: SpiritMessage[], cursor = messages.at(-1)?.cursor ?? 0) {
  return { ...page(messages, cursor), reactionCursor: 0 }
}
async function choose(element: HTMLElement, target: string, label: string) {
  const trigger = element.querySelector<HTMLButtonElement>(`[data-message-id="${target}"] .jingshen-more`)!
  await act(async () => trigger.click())
  const item = [...element.querySelectorAll<HTMLButtonElement>('[role=menuitem]')].find(node => node.textContent === label)
  expect(item?.disabled).toBe(false)
  await act(async () => item?.click())
}
async function typeText(element: HTMLElement, text: string) {
  const box = element.querySelector('textarea')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, text)
    box.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

it('相同正文重试沿用发送编号，换引用重发会换编号，慢回执不会清空下一条草稿', async () => {
  const first = row(1, 'spirit', '相同原文'), second = row(2, 'spirit', '相同原文')
  const sent: Array<{ text: string; requestId: string; replyTo: string }> = []
  let finish!: (result: Response) => void
  vi.stubGlobal('fetch', vi.fn(async (_path: string, init: RequestInit) => {
    if (init.method !== 'POST') return response(linked([first, second]))
    sent.push(JSON.parse(String(init.body)))
    if (sent.length < 3) return response({ error: '稍后重试' }, 503)
    return new Promise<Response>(resolve => { finish = resolve })
  }))
  const { element, click } = await mount()
  await click('打开精神通讯')
  await choose(element, first.id, '回复')
  expect(document.activeElement).toBe(element.querySelector('textarea'))
  await typeText(element, '就这条。')
  await click('发送消息')
  expect(element.querySelector('[role=alert]')?.textContent).toBe('稍后重试')
  await click('发送消息')
  expect(sent[0]).toEqual(sent[1])
  await choose(element, second.id, '回复')
  await click('发送消息')
  expect(sent[2]?.requestId).not.toBe(sent[0]?.requestId)
  expect(sent.map(post => post.replyTo)).toEqual(['1', '1', '2'])
  expect(sent.map(post => post.text)).toEqual(['就这条。', '就这条。', '就这条。'])
  expect(element.querySelector('.jingshen-sending')).toBeTruthy()
  await choose(element, first.id, '回复')
  await typeText(element, '下一句')
  await act(async () => finish(response({ accepted: true })))
  expect(element.querySelector('textarea')?.value).toBe('下一句')
  expect(element.querySelector('.jingshen-reply-preview .jingshen-quote')?.getAttribute('data-reply-to')).toBe('1')
  await click('取消回复')
  expect(element.querySelector('textarea')?.value).toBe('下一句')
})

it.each(['wrong identifier', 'wrong session'])('定位旧消息核对会话和编号，不展示相邻或异会话正文 (%s)', async mismatch => {
  const target = row(3, 'spirit', '被引用的旧内容')
  const message = { ...row(48, 'owner', '引用回复'), replyTo: target }
  const withdrawn = { ...row(49, 'spirit', '另一条'), replyTo: { id: 'gone', unavailable: true as const } }
  const fetched = vi.fn(async (path: string) => {
    if (path.includes('?before=')) return response({
      ...linked([{ ...target, text: '不应显示的原文', id: mismatch === 'wrong identifier' ? '2' : target.id }]),
      mainId: mismatch === 'wrong session' ? 'unrelated' : id,
    })
    return response(linked([message, withdrawn]))
  })
  vi.stubGlobal('fetch', fetched)
  const { element, click } = await mount()
  await click('打开精神通讯')
  expect(element.querySelector('[data-reply-to="gone"]')?.tagName).toBe('SPAN')
  const quote = element.querySelector<HTMLButtonElement>('[data-reply-to="3"]')!
  await act(async () => quote.click())
  expect(fetched.mock.calls.some(([path]) => path.endsWith('?before=4&limit=1'))).toBe(true)
  expect(element.querySelectorAll('article')).toHaveLength(2)
  expect(element.textContent).not.toContain('不应显示的原文')
  expect(element.textContent).not.toContain('被引用的旧内容')
  expect(element.querySelector('[data-reply-to="3"]')?.textContent).toContain('不可用')
})

it('来源会话的消息仍可打开，正文和标题按文本呈现，送达问题独立于正文和已读计数', async () => {
  vi.useFakeTimers()
  const openSource = vi.fn(async () => {})
  const project: SpiritMessage = { ...row(1, 'spirit', '<b>真正的正文</b>'),
    source: { sessionId: 'project-a', kind: 'say', title: '<img src=x>' } }
  let warning: string | undefined = '模型尚未提供行动回执'
  vi.stubGlobal('fetch', vi.fn(async (path: string) => response({
    ...linked(path.includes('after=') ? [] : [project, { ...row(2, 'owner', '收到'), replyTo: project }], 2),
    deliveryIssue: warning,
  })))
  const { element, click } = await mount({ openSource })
  await click('打开精神通讯')
  const quote = element.querySelector('.jingshen-quote')!
  expect(quote.textContent).toContain('精神 · <img src=x>')
  expect(quote.textContent).toContain('<b>真正的正文</b>')
  expect(quote.querySelector('b,img')).toBeNull()
  expect(element.querySelector('.jingshen-notice[role=status]')?.textContent).toBe(warning)
  expect(element.querySelectorAll('article')).toHaveLength(2)
  warning = undefined
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(element.querySelector('.jingshen-notice')).toBeNull()
  await act(async () => element.querySelector<HTMLButtonElement>('.jingshen-source')!.click())
  expect(openSource).toHaveBeenCalledWith('project-a')
})

it('聊天权限撤回时立即清除引用、编辑内容与菜单，重连不沿用旧会话的发送目标', async () => {
  vi.useFakeTimers()
  const first = row(1, 'spirit', '仅授权可见')
  let allowed = true
  vi.stubGlobal('fetch', vi.fn(async () => allowed ? response(linked([first])) : response({ error: '需要登录' }, 401)))
  const { element, click } = await mount()
  await click('打开精神通讯')
  await choose(element, '1', '回复')
  await typeText(element, '草稿')
  await click('消息操作')
  expect(element.querySelector('[role=menu]')).toBeTruthy()
  allowed = false
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(element.textContent).not.toContain('仅授权可见')
  expect(element.querySelector('textarea')?.value).toBe('')
  expect(element.querySelector('[role=menu]')).toBeNull()
  allowed = true
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(element.querySelector('textarea')?.disabled).toBe(false)
  expect(element.querySelector('.jingshen-reply-preview')).toBeNull()
})

it('只收到表情变动时同步两个作者的最新状态，不增加消息或触发发言动作', async () => {
  vi.useFakeTimers()
  const item = row(1, 'owner', '谁看到了？')
  let changed = false
  const requests = vi.fn(async (path: string) => {
    if (!path.includes('after=')) return response(linked([item]))
    if (!changed) return response(linked([], 1))
    const remove = path.includes('reactionsAfter=4')
    return response({ ...linked([], 1), reactionCursor: remove ? 5 : 4,
      reactionUpdates: [{ id: item.id, reactions: remove ? [] : [{ author: 'owner', emoji: '😄' }, { author: 'spirit', emoji: '❤️' }] }] })
  })
  vi.stubGlobal('fetch', requests)
  const { element, click } = await mount()
  await click('打开精神通讯')
  changed = true
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(element.querySelector('[data-by="owner"]')?.textContent).toBe('我 😄')
  expect(element.querySelector('[data-by="spirit"]')?.textContent).toBe('精神 ❤️')
  expect(element.querySelectorAll('article')).toHaveLength(1)
  expect(element.querySelector('[data-speaking]')).toBeNull()
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(requests.mock.calls.some(([path]) => path.includes('after=1') && path.includes('reactionsAfter=4'))).toBe(true)
  expect(element.querySelectorAll('[data-by]')).toHaveLength(0)
})

it('同源入口切换主会话后用新游标重读，草稿和失效来源不会带去新会话', async () => {
  vi.useFakeTimers()
  let switched = false
  const requests = vi.fn(async (path: string) => {
    if (!switched) return response(linked([row(99, 'owner', '甲会话最后一条')]))
    return response({ ...linked(path.includes('after=') ? [] : [{ ...row(1, 'spirit', '乙会话第一条'),
      source: { sessionId: 'other', kind: 'native' } }]), mainId: 'other' })
  })
  vi.stubGlobal('fetch', requests)
  const { element, click } = await mount()
  await click('打开精神通讯')
  await choose(element, '99', '回复')
  await typeText(element, '旧稿')
  switched = true
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(requests.mock.calls.at(-1)?.[0]).toMatch(/chat\?limit=40$/)
  expect(element.textContent).toContain('乙会话第一条')
  expect(element.textContent).not.toContain('甲会话最后一条')
  expect(element.querySelector('textarea')?.value).toBe('')
  expect(element.querySelector('.jingshen-reply-preview')).toBeNull()
})

it('旧端未提供回应游标时仍能正常收发，不向不支持引用的端点发送相关字段', async () => {
  const posts: object[] = []
  vi.stubGlobal('fetch', vi.fn(async (_path: string, init: RequestInit) => {
    if (init.method !== 'POST') return response(page([row(1, 'spirit', '旧记录')]))
    posts.push(JSON.parse(String(init.body)))
    return response({ accepted: true })
  }))
  const { element, click } = await mount()
  await click('打开精神通讯')
  await click('消息操作')
  expect(element.querySelector<HTMLButtonElement>('[role=menuitem]')?.disabled).toBe(true)
  await typeText(element, '继续。')
  await click('发送消息')
  expect(posts).toEqual([{ requestId: expect.any(String), text: '继续。' }])
})

it('先收到回应后才完成原文读取时补齐回应，保持新消息游标', async () => {
  vi.useFakeTimers()
  const target = row(2, 'owner', '旧消息')
  const latest = { ...row(46, 'spirit', '回复旧消息'), replyTo: target }
  const slow = Promise.withResolvers<Response>()
  let changed = false
  const fetch = vi.fn(async (path: string) => {
    if (path.includes('before=3')) return slow.promise
    if (!path.includes('after=')) return response({ ...linked([latest]), hasMore: true, nextBefore: 46 })
    if (!changed) return response(linked([], 46))
    const reactions = [{ author: 'spirit', emoji: '❤️' }]
    return response({ ...linked([], 46), reactionCursor: 4,
      reactionUpdates: path.includes('reactionsAfter=0') ? [{ id: '2', reactions }] : [] })
  })
  vi.stubGlobal('fetch', fetch)
  const { element, click } = await mount()
  await click('打开精神通讯')
  await act(async () => element.querySelector<HTMLButtonElement>('[data-reply-to="2"]')!.click())
  changed = true
  await act(async () => { await vi.advanceTimersByTimeAsync(1600) })
  expect(element.querySelector('[data-message-id="2"]')).toBeNull()
  await act(async () => slow.resolve(response(linked([target]))))
  expect(element.querySelector('[data-message-id="2"] [data-by=spirit]')?.textContent).toBe('精神 ❤️')
  expect(fetch.mock.calls.at(-1)?.[0]).toContain('after=46&limit=50&reactionsAfter=0')
})

it('retains only the reading location across a brief overlay replacement for the same owner', async()=>{
  vi.useFakeTimers()
  let owner=id
  vi.stubGlobal('fetch',vi.fn(async()=>response({...page([]),mainId:owner})))
  const renderManagement:SpiritWindowProps['renderManagement']=(_open,where)=>
    <button aria-label="切换" onClick={()=>{where.activity={selected:'m1',whole:false}}}>{where.activity?.selected || 'first'}</button>
  const open=()=>mount({retainReading:true,renderManagement})
  const drop=async()=>{await act(async()=>roots.pop()!.unmount())}
  const first=await open()
  await first.click('打开精神通讯')
  await first.click('管理精神'); await first.click('切换')
  await drop()
  await act(async()=>{await vi.advanceTimersByTimeAsync(64)})
  const restored=await open()
  expect(restored.element.querySelector('.jingshen-management')?.textContent).toContain('m1')
  await restored.click('缩小窗口')
  await drop()
  const closed=await open()
  expect(closed.element.querySelector('.jingshen-window')?.hasAttribute('hidden')).toBe(true)
  await closed.click('打开精神通讯'); await closed.click('管理精神')
  expect(closed.element.querySelector('.jingshen-management')?.textContent).toBe('first')
  await drop()
  owner='different'
  const changed=await open()
  expect(changed.element.querySelector('.jingshen-window')?.hasAttribute('hidden')).toBe(true)
  await changed.click('打开精神通讯'); await drop()
  await act(async()=>{await vi.advanceTimersByTimeAsync(1900)})
  const expired=await open()
  expect(expired.element.querySelector('.jingshen-window')?.hasAttribute('hidden')).toBe(true)
})
