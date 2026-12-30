// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Panel } from '../src/client.tsx'
import type { PanelLocation } from '../src/panel-state.ts'

const globals = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true
const roots: Root[] = []
// jsdom does not implement modal activation. Browser tests cover native focus trapping.
beforeEach(({onTestFinished})=>{
  for(const [method,opened] of [['showModal',true],['close',false]] as const){
    if(typeof HTMLDialogElement.prototype[method]==='function')continue
    Object.defineProperty(HTMLDialogElement.prototype,method,{configurable:true,value(this:HTMLDialogElement){this.open=opened}})
    onTestFinished(()=>{Reflect.deleteProperty(HTMLDialogElement.prototype,method)})
  }
})
afterEach(async () => {
  await act(async () => { roots.splice(0).forEach(root => root.unmount()) })
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.replaceChildren()
})
const base = () => ({ tasks: [], memories: [], health: {}, busy: 0, mainId: 'owner-session',
  permissions: { mode: 'ask', status: 'applied', scope: '作用于精神管理的 Harness 会话。' },
  autonomy: { state: 'running', reason: '等待具体事情。', recoverable: false },
  sessions: [], intentions: [], activity: [], changes: [],
})
const response = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => structuredClone(body) })
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
async function mount(open = vi.fn(async (_id: string) => {})) {
  const node = document.createElement('div'); document.body.append(node)
  const root = createRoot(node); roots.push(root)
  await act(async () => { root.render(<Panel openSession={open} />) })
  const button = (label: string) => {
    const found = [...node.querySelectorAll('button')].find(item => item.textContent?.trim() === label)
    if (!found) throw new Error(`没有找到按钮：${label}`)
    return found
  }
  const click = async (label:string) => { await act(async () => { button(label).click() }) }
  const history = async () => {await act(async()=>{node.querySelector<HTMLButtonElement>('.sp-count')!.click()})}
  const inspect=async (kind:string, text='', original?:string) => {
    await history()
    if(text) await replaceText(node.querySelector<HTMLInputElement>('input[type=search]')!,text)
    const entry=node.querySelector<HTMLButtonElement>('.sp-jump[data-kind="'+kind+'"]')
    expect(entry,'expected a matching '+kind+' record').not.toBeNull()
    await act(async()=>{entry!.click()})
    await click('查看依据')
    if(original) await click(original)
  }
  const memory=(text='')=>inspect('memory',text,'查看记忆依据')
  return { node, root, open, button, click, history, inspect, memory }
}

it('权限是明确提交的宿主动作，只在服务器确认后显示生效', async () => {
  const state = base(), applied = deferred<ReturnType<typeof response>>()
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/permissions')) {
      expect(init?.method).toBe('POST')
      expect(new Headers(init?.headers).get('x-personal-spirit')).toBe('1')
      expect(new Headers(init?.headers).get('content-type')).toBe('application/json')
      expect(JSON.parse(String(init?.body))).toEqual({ mode: 'full' })
      return applied.promise
    }
    return response(state)
  })
  vi.stubGlobal('fetch', fetcher)
  const view = await mount()
  expect(view.node.querySelector<HTMLInputElement>('input[value="ask"]')?.checked).toBe(true)
  expect(view.button('应用权限').disabled).toBe(true)
  await act(async () => { view.node.querySelector<HTMLInputElement>('input[value="full"]')!.click() })
  expect(fetcher.mock.calls.filter(call => call[0].endsWith('/permissions'))).toHaveLength(0)
  expect(view.node.textContent).toContain('尚未应用所选权限')
  await view.click('应用权限')
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('敏感操作询问 · 已生效')
  expect(view.button('正在应用…').disabled).toBe(true)
  state.permissions.mode = 'full'
  await act(async () => { applied.resolve(response({ ok: true })); await applied.promise })
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('完全访问 · 已生效')
  expect(view.button('应用权限').disabled).toBe(true)
  expect(fetcher.mock.calls.filter(call => call[0].endsWith('/permissions'))).toHaveLength(1)
})

it('权限请求失败不会伪装成已切换，未提交选择仍可重试', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/permissions')
    ? response({ error: '原生权限预设应用失败' }, false) : response(base())))
  const view = await mount()
  await act(async () => { view.node.querySelector<HTMLInputElement>('input[value="full"]')!.click() })
  await view.click('应用权限')
  expect(view.node.querySelector('[role="alert"]')?.textContent).toContain('原生权限预设应用失败')
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('敏感操作询问 · 已生效')
  expect(view.node.querySelector<HTMLInputElement>('input[value="full"]')?.checked).toBe(true)
  expect(view.button('应用权限').disabled).toBe(false)
})

it('应用失败后重新读取宿主状态，显示部分应用的问题而非沿用旧的成功状态', async () => {
  const state = base()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/permissions')) {
      state.permissions.mode = 'full'
      state.permissions.status = 'error'
      return response({ error: '一个会话未能同步权限' }, false)
    }
    return response(state)
  }))
  const view = await mount()
  await act(async () => { view.node.querySelector<HTMLInputElement>('input[value="full"]')!.click() })
  await view.click('应用权限')
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('完全访问 · 应用未完成')
  expect(view.node.textContent).not.toContain('完全访问 · 已生效')
  expect(view.button('应用权限').disabled).toBe(false)
  expect(view.node.textContent).toContain('一个会话未能同步权限')
})

it('导出保持服务返回的 v2 格式和状态包装，不丢弃加载回执', async () => {
  vi.useFakeTimers()
  const exported = { format: 'spirit-export-v2', at: '2026-11-15T08:00:00Z', mainId: 'owner-session',
    state: { ...base(), activation: { receipts: [] } } }
  let blob: Blob | undefined
  class DownloadURL extends URL {
    static createObjectURL(value: Blob) { blob = value; return 'blob:spirit-export' }
    static revokeObjectURL = vi.fn()
  }
  vi.stubGlobal('URL', DownloadURL)
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe('精神记录.json')
    expect(this.href).toBe('blob:spirit-export')
  })
  vi.stubGlobal('fetch', vi.fn(async (url: string) => response(url.endsWith('/export') ? exported : base())))
  const view = await mount()
  await view.click('导出记录')
  expect(click).toHaveBeenCalledOnce()
  const reading = new Promise<string>((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsText(blob!)
  })
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  expect(JSON.parse(await reading)).toEqual(exported)
  expect(DownloadURL.revokeObjectURL).toHaveBeenCalledWith('blob:spirit-export')
})

it('暂停、恢复、停止与未决思考重试都调用服务，暂停时必须先恢复活动', async () => {
  const state = base(); state.autonomy.recoverable = true
  const actions: string[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/control')) {
      const { action } = JSON.parse(String(init?.body)) as { action: string }; actions.push(action)
      if (action === 'pause') state.autonomy.state = 'paused'
      if (action === 'resume') state.autonomy.state = 'running'
      if (action === 'stop') state.autonomy.state = 'stopped'
      if (action === 'recover') state.autonomy.recoverable = false
    }
    return response(state)
  }))
  const view = await mount()
  await view.click('暂停活动')
  expect(view.node.querySelector('.spirit-runtime-title')?.textContent).toBe('已暂停')
  expect(view.button('重试未决思考').disabled).toBe(true)
  expect(view.node.textContent).toContain('先恢复活动，再重试未决思考')
  await view.click('恢复活动')
  expect(view.node.querySelector('.spirit-runtime-title')?.textContent).toBe('已就绪')
  expect(view.button('重试未决思考').disabled).toBe(false)
  await view.click('重试未决思考')
  expect(view.node.querySelector('.spirit-recovery')).toBeNull()
  expect(view.node.textContent).not.toContain('恢复改动记录')
  state.autonomy.recoverable = true
  await view.click('停止所有活动')
  expect(view.node.querySelector('.spirit-runtime-title')?.textContent).toBe('已停止')
  expect(view.button('停止所有活动').disabled).toBe(true)
  expect(view.button('重试未决思考').disabled).toBe(true)
  expect(actions).toEqual(['pause', 'resume', 'recover', 'stop'])
})

it('自身改动显示匹配的最新真实加载回执，不被文件记录中的 pending 覆盖', async () => {
  const at = '2026-11-15T08:00:00Z', later = '2026-11-15T09:00:00Z'
  const change = (id: string, status = 'applied') => ({ id, at, summary: `改动 ${id}`, status,
    activation: [{ target: 'spirit', required: 'plugin-reload', status: 'pending' }] })
  const receipt = (id: string, changeId: string, status: string, requestedAt = at) => ({ id, changeId, status, requestedAt, updatedAt: requestedAt })
  vi.stubGlobal('fetch', vi.fn(async () => response({ ...base(), changes: [change('a'), change('b'), change('c'), change('d', 'rolled-back'), change('e')],
    activation: { receipts: [receipt('r1', 'a', 'runtime-loaded'), receipt('r2', 'b', 'restart-required'),
      { ...receipt('r4', 'c', 'failed', later), error: '启动检查未通过' }, receipt('r3', 'c', 'runtime-loaded'), receipt('r5', 'unrelated', 'runtime-loaded')] },
  })))
  const view = await mount()
  const cards=[]
  for(const id of ['a','b','c','d','e']){
    await view.inspect('change','改动 '+id,'查看加载回执')
    const card=view.node.querySelector('.sp-original article')!
    expect(card.textContent).toContain('改动 '+id)
    expect(card.textContent).not.toContain('pending')
    cards.push(card)
    await view.click('关闭')
  }
  expect(cards[0]?.textContent).toContain('文件已应用')
  expect(cards[0]?.textContent).toContain('运行版本已加载')
  expect(cards[1]?.textContent).toContain('需要重新启动')
  expect(cards[2]?.textContent).toContain('加载失败')
  expect(cards[2]?.textContent).not.toContain('运行版本已加载')
  expect(cards[2]?.querySelector('[role="alert"]')?.textContent).toBe('启动检查未通过')
  expect(cards[3]?.textContent).toContain('文件已回退')
  expect(cards[4]?.textContent).toContain('尚无加载回执')
  expect(cards[4]?.textContent).not.toContain('运行版本已加载')
})

it('同一空间从历史到原始依据和会话资料，无 WebGL 时仍可查阅和返回', async () => {
  const state = { ...base(),
    intentions: [{ id: 'intent-1', title: '整理散落的研究资料', reason: '三个会话反复提到同一个问题', state: 'blocked', question: '是否纳入旧笔记？', sessionId: 'research' }],
    activity: [{ id: 'activity-1', at: '2026-11-15T08:00:00Z', kind: 'notice', summary: '正在核对来源', reason: '资料有相互冲突的说法', sessionId: 'research' }],
    sessions: [{ id: 'research', title: '资料核对', status: 'running', model: 'configured-model', effort: 'high', reason: '继续核对来源' }],
  }
  vi.stubGlobal('fetch', vi.fn(async () => response(state)))
  const view = await mount()
  const board=view.node.querySelector('.sp-board')!
  expect(view.node.querySelector('[role=tablist],[role=tab],[role=tabpanel]')).toBeNull()
  expect(board.querySelector('.sp-alternate')).not.toBeNull()
  await view.inspect('intent','是否纳入旧笔记')
  expect(board.textContent).toContain('三个会话反复提到同一个问题')
  expect(board.textContent).toContain('等待你的决定')
  expect(board.textContent).toContain('是否纳入旧笔记？')
  await view.click('进入相关会话 ↗')
  expect(view.open).toHaveBeenCalledWith('research')
  await view.click('关闭')
  await view.inspect('log','资料有相互冲突')
  expect(board.textContent).toContain('资料有相互冲突的说法')
  await view.click('关闭')
  await view.inspect('session','configured-model','查看会话资料')
  expect(board.querySelector('.sp-original')?.textContent).toContain('configured-model')
  expect(board.querySelector('.sp-original')?.textContent).toContain('high')
  expect(document.activeElement).toBe(board.querySelector('h2'))
  await view.click('打开会话')
  expect(view.open).toHaveBeenLastCalledWith('research')
  await view.click('返回')
  expect(board.querySelector('.sp-evidence h3')?.textContent).toBe('资料核对')
  await view.click('关闭')
  expect(view.node.querySelector('.sp-board')).toBe(board)
  expect(board.querySelector('.sp-center')?.getAttribute('data-key')).toBe('session:research')
})

it('自主记忆保留来源和限度，待接纳记忆只在本人操作后确认；内容以文本呈现', async () => {
  const memory = { id: 'memory-1', kind: 'practice', statement: '<script>不会作为代码执行</script>', ticketId: '', state: 'active',
    limits: '还没有跨项目验证', provenance: { reason: '本次测试支持这一方法', reference: 'test-run', sessionId: 'source-session' } }
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/memory')) {
      expect(JSON.parse(String(init?.body))).toEqual({ id: 'memory-1', action: 'accept' })
      memory.state = 'accepted'
    }
    return response({ ...base(), memories: [memory] })
  }))
  const view = await mount()
  await view.memory('还没有跨项目验证')
  expect(view.node.textContent).toContain('自主保留'); expect(view.node.querySelector('script')).toBeNull()
  expect(view.node.textContent).toContain('本次测试支持这一方法'); expect(view.node.textContent).toContain('还没有跨项目验证')
  await view.click('接纳')
  expect(view.node.textContent).toContain('本人已确认')
  await view.click('查看来源会话')
  expect(view.open).toHaveBeenCalledWith('source-session')
})

const replaceText = async (field: HTMLTextAreaElement | HTMLInputElement, value: string) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
})
const meaning = (name: string, basis: string[] = []) => ({
  name, basis, materials: ['observation'], cases: [], usable: true, blockedBy: [] as string[],
})
it('接纳、可用性和相抵的结果分别呈现，可以沿依据往返，遗忘材料不从旧记录渲染', async () => {
  const memories = [
    { id: 'dependent', state: 'active', statement: '只查看目录', meaning: {
      ...meaning('检查方法', ['source']), usable: false, blockedBy: ['source'] } },
    { id: 'source', state: 'accepted', statement: '目录总是最新', provenance: { kind: 'model' }, meaning: {
      ...meaning('目录时效'), usable: false, blockedBy: ['source'], cases: [
        { outcome: 'met', condition: '内网', materialIds: ['first'] },
        { outcome: 'counter', condition: '离线', materialIds: ['second'] },
        { outcome: 'conflict', condition: '<img src=x>', materialIds: ['first', 'third'] },
      ] } },
    { id: 'other', state: 'active', statement: '正式版以签名为准', meaning: meaning('无关依据') },
    { id: 'gone', state: 'forgotten', statement: '不应重显的材料' },
  ]
  vi.stubGlobal('fetch', vi.fn(async () => response({ ...base(), memories })))
  const view = await mount()
  await view.memory('只查看目录')
  expect(view.node.querySelector('.sp-original')).toBeTruthy()
  expect(view.node.textContent).not.toContain('不应重显的材料')
  await view.click('目录时效 · 本人已确认')
  expect(view.node.querySelectorAll('article')).toHaveLength(1)
  expect(view.node.textContent).toContain('不能直接沿用')
  expect(view.node.textContent).toContain('模型记录')
  expect(view.node.textContent).toContain('以此为依据的记忆')
  expect(view.node.querySelector('.spirit-memory-cases img')).toBeNull()
  expect([...view.node.querySelectorAll('.spirit-memory-cases strong')].map(el => el.textContent)).toEqual(['符合判据','出现反例','结果相抵'])
  await view.click('检查方法 · 自主保留')
  expect(view.node.textContent).toContain('已失效的依据')
  await view.click('关闭')
  await view.history()
  await replaceText(view.node.querySelector<HTMLInputElement>('input[type=search]')!, '离线')
  expect(view.node.querySelectorAll('.sp-jump')).toHaveLength(1)
  expect(view.node.querySelector('.sp-jump')?.textContent).toContain('目录时效')
})

it('纠正须提交本人写下的内容，已接纳条目可以撤回，遗忘前能取消', async () => {
  const source = { id: 'source', state: 'active', statement: '原判断', provenance: { kind: 'model' }, meaning: meaning('草案') }
  const owner = { id: 'revision', state: 'accepted', statement: '只有内网目录保持同步', replaces: source.id,
    provenance: { kind: 'owner', reason: '外网更新滞后' }, meaning: meaning('目录') }
  const memories = [source]
  const submitted: unknown[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/memory')) {
      const data = JSON.parse(String(init?.body))
      submitted.push(data)
      if (data.action === 'correct') { source.state = 'superseded'; memories.unshift(owner) }
      if (data.action === 'reject') owner.state = 'rejected'
      if (data.action === 'forget') memories.shift()
      return response(owner)
    }
    return response({ ...base(), memories })
  }))
  const view = await mount()
  await view.memory('原判断')
  await view.click('纠正')
  const fields = view.node.querySelectorAll('textarea')
  await replaceText(fields[0]!, '  ')
  expect(view.button('确认纠正').disabled).toBe(true)
  await replaceText(fields[0]!, owner.statement)
  await replaceText(fields[1]!, owner.provenance.reason)
  expect(submitted).toEqual([])
  await view.click('确认纠正')
  expect(submitted).toEqual([{ action: 'correct', id: source.id,
    correction: { statement: owner.statement, reason: owner.provenance.reason } }])
  expect(view.node.querySelector('.sp-original')?.textContent).toContain('已修订')
  await view.click('查看后续版本 · 目录')
  expect(view.node.textContent).toContain('本人纠正')
  expect(view.node.textContent).toContain('修订前的记录')
  await view.click('遗忘此条')
  expect(view.node.textContent).toContain('独立备份仍会保留')
  await view.click('取消')
  expect(submitted).toHaveLength(1)
  await view.click('撤回此条')
  expect(submitted.at(-1)).toEqual({ action: 'reject', id: owner.id })
  expect(view.node.querySelector('.sp-original')?.textContent).toContain('未接纳')
  await view.click('遗忘此条')
  await view.click('确认遗忘')
  expect(submitted.at(-1)).toEqual({ action: 'forget', id: owner.id })
  expect(view.node.textContent).not.toContain(owner.statement)
  expect(view.node.querySelector('.sp-original')?.textContent).toContain('这条记忆已不可用')
  await view.click('返回')
  expect(view.node.querySelector('.sp-original')?.textContent).toContain(source.statement)
})

it('轮询保留未交的纠正草稿，实际前提改变时阻止用旧画面提交', async () => {
  vi.useFakeTimers()
  const memory = { id: 'source', state: 'active', statement: '原判断', meaning: meaning('目录') }
  const fetcher = vi.fn(async (_url: string) => response({ ...base(), memories: [memory] }))
  vi.stubGlobal('fetch', fetcher)
  const view = await mount()
  await view.memory('原判断')
  await view.click('纠正')
  const draft = view.node.querySelector('textarea')!
  await replaceText(draft, '更新后的判断')
  await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  expect(view.button('确认纠正').disabled).toBe(false)
  expect(draft.value).toBe('更新后的判断')
  memory.meaning.usable = false
  memory.meaning.blockedBy = ['former']
  await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  expect(view.button('确认纠正').disabled).toBe(true)
  expect(view.node.querySelector('[role=alert]')?.textContent).toContain('依据已发生变化')
  await view.click('确认纠正')
  expect(fetcher.mock.calls.every(([url]) => url.endsWith('/state'))).toBe(true)
})

it('读取失败可重试，不会一直假装正在加载；恢复后进入已知主会话', async () => {
  const fetcher = vi.fn().mockRejectedValueOnce(new Error('离线')).mockResolvedValue(response(base()))
  vi.stubGlobal('fetch', fetcher)
  const view = await mount()
  expect(view.node.querySelector('[role="alert"]')?.textContent).toContain('离线')
  expect(view.node.textContent).not.toContain('正在读取精神的状态与记录')
  await view.click('重试')
  expect(view.node.querySelector('[role="alert"]')).toBeNull()
  expect(view.node.textContent).toContain('还没有活动记录')
  await view.click('与精神对话')
  expect(view.open).toHaveBeenCalledWith('owner-session')
})

it('拒绝不完整的状态响应，也不把未同步权限当成已授权', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(response({ mainId: 'main', tasks: null }))
    .mockResolvedValue(response({ ...base(), permissions: undefined, autonomy: undefined }))
  vi.stubGlobal('fetch', fetcher)
  const view = await mount()
  expect(view.node.querySelector('[role="alert"]')?.textContent).toContain('面板状态不完整')
  await view.click('重试')
  expect(view.node.textContent).toContain('当前权限尚未同步')
  expect(view.node.querySelector('fieldset')?.disabled).toBe(true)
  expect(view.button('停止所有活动').disabled).toBe(true)
})

it('操作后迟到的旧轮询结果不会覆盖刚确认的权限状态', async () => {
  vi.useFakeTimers()
  const state = base(), stale = deferred<ReturnType<typeof response>>()
  let reads = 0
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/permissions')) { state.permissions.mode = 'full'; return response({ ok: true }) }
    reads++
    if (reads === 2) return stale.promise
    return response(state)
  }))
  const view = await mount()
  await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  await act(async () => { view.node.querySelector<HTMLInputElement>('input[value="full"]')!.click() })
  await view.click('应用权限')
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('完全访问 · 已生效')
  await act(async () => { stale.resolve(response(base())); await stale.promise })
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('完全访问 · 已生效')
})

it('事情保留原有经验历史并能停止具体任务，没有预定阶段界面', async () => {
  const task = { id: 'task-1', title: '核对资料', sessionId: 'worker-session', mandate: { scope: '核对两份资料的出处' },
    assignments: [{ state: 'running', report: { state: 'progress', summary: '已经核对一份' } }],
    experience: { round: 1, source: { kind: 'self', reason: '两份引用不一致' },
      frames: [{ number: 1, at: '2026-11-15T08:00:00Z', object: '曾认为两份材料相同', claims: [], criteria: [], limits: '当时未看原件' }],
      evidence: [{ id: 'e1', reference: '原件记录', content: '原件内容', at: '2026-11-15T08:00:00Z' }], examinations: [], reflections: [], results: [] } }
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/stop')) expect(JSON.parse(String(init?.body))).toEqual({ id: 'task-1' })
    return response({ ...base(), tasks: [task] })
  })
  vi.stubGlobal('fetch', fetcher)
  const view = await mount()
  await view.inspect('task','事情','查看事情')
  expect(view.node.textContent).toContain('精神主动发起')
  expect(view.node.textContent).toContain('两份引用不一致')
  const history = view.node.querySelector<HTMLDetailsElement>('.spirit-history')!
  expect(history.open).toBe(false)
  await act(async () => { history.querySelector('summary')!.click() })
  expect(history.open).toBe(true)
  expect(history.textContent).toContain('曾认为两份材料相同')
  expect(view.node.textContent).not.toContain('个理解形态')
  await view.click('停止这件事')
  expect(fetcher.mock.calls.some(call => call[0].endsWith('/stop'))).toBe(true)
})

it('reuses only an exact history version, paginates, and still refreshes live permissions', async () => {
  vi.useFakeTimers()
  const memories = Array.from({ length: 41 }, (_, i) => ({ id: 'm'+i, statement: '说明〈'+i+'〉', state: 'active' }))
  const first = { ...base(), memories, viewVersion: 'one' }
  const { memories: _m, tasks: _t, ...live } = first
  const received: (string | null)[] = []
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
    received.push(new Headers(init.headers).get('x-spirit-view'))
    switch (received.length) {
      case 1: return response(first)
      case 2: return response({ ...live, unchanged: true, permissions: { ...live.permissions, mode: 'full' } })
      case 3: return response({ ...live, unchanged: true, viewVersion: 'other' })
      default: return response({ ...base(), viewVersion: 'two' })
    }
  }))
  const view = await mount()
  await view.history()
  expect(view.node.querySelectorAll('.sp-jump')).toHaveLength(30)
  await view.click('继续查看 · 余 11 条')
  expect(view.node.querySelectorAll('.sp-jump')).toHaveLength(41)
  expect(view.node.textContent).toContain('说明〈40〉')
  const poll = () => act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  await poll()
  expect(view.node.textContent).toContain('说明〈40〉')
  await view.click('关闭')
  expect(view.node.querySelector('.spirit-permission-status')?.textContent).toBe('完全访问 · 已生效')
  await poll()
  expect(view.node.textContent).toContain('面板状态不完整')
  await poll()
  expect(received).toEqual([null, 'one', 'one', 'one'])
  await view.history()
  expect(view.node.textContent).not.toContain('说明〈40〉')
})

it('supplements history over multiple owner pages, handles read failures and retries without a fabricated past', async()=>{
  const empty={intents:[],outlooks:[],observations:[],materials:[],runs:[],exchanges:[],files:[],activity:[]}
  let first=true
  vi.stubGlobal('fetch',vi.fn(async(url:string,init:RequestInit)=>{
    if(url.endsWith('/state'))return response({...base(),motionVersion:'0.2.0.0.0.0.0.0'})
    expect(new Headers(init.headers).get('x-personal-spirit')).toBe('1')
    if(first){first=false;return response({error:'unavailable'},false)}
    if(url.endsWith('/motion'))return response({...empty,outlooks:[{revision:2,outlook:'后来',reason:'依据'}],next:'1.2'})
    return response({...empty,outlooks:[{revision:1,outlook:'起初',reason:'观察'}]})
  }))
  const view=await mount()
  expect(view.node.querySelectorAll('.sp-vertex')).toHaveLength(0)
  await view.click('部分历史未读到，点此重试')
  expect(view.node.querySelectorAll('.sp-vertex')).toHaveLength(2)
  expect(view.node.querySelector('.sp-space')?.getAttribute('data-links')).toBe('1')
})
it('resolves recent search matches again on a brief remount without saving search text or carrying results across login',async()=>{
  const location:PanelLocation={}
  let scope='first'
  const activity=Array.from({length:80},(_,i)=>({id:String(i),summary:i===78?'唯一旧日志':'其他日志',at:'2000-02-01'}))
  vi.stubGlobal('fetch',vi.fn(async()=>({...response({...base(),activity}),headers:new Headers({'x-spirit-reading':scope})})))
  const node=document.createElement('div')
  document.body.append(node)
  const root=createRoot(node)
  roots.push(root)
  const render=async(key:number)=>act(async()=>{root.render(<Panel key={key} location={location} openSession={async()=>{}}/>)})
  await render(1)
  await act(async()=>node.querySelector<HTMLButtonElement>('.sp-count')!.click())
  await replaceText(node.querySelector<HTMLInputElement>('input[type=search]')!,'唯一旧')
  expect(location.activity?.index?.matches).toEqual(['log:78'])
  expect(JSON.stringify(location)).not.toContain('唯一旧')
  await render(2)
  expect(node.querySelectorAll('.sp-jump')).toHaveLength(1)
  expect(node.querySelector('.sp-jump')?.textContent).toContain('唯一旧日志')
  expect(node.querySelector<HTMLInputElement>('input[type=search]')!.value).toBe('')
  scope='second'
  await render(3)
  expect(node.querySelector('.sp-sheet[open]')).toBeNull()
  expect(location.activity?.index).toBeUndefined()
})
