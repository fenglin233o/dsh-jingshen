import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { ToolCallId, type ConfigureCall, type GenerateOptions, type StreamChunk } from '@deepseek-ai/dsh-llm'
import { describe, expect, it, vi } from 'vitest'
import { observeScene, requireVision, type VisionRequest } from '../src/vision-model.ts'

const selected = { provider: 'local', model: 'vision' }
const finish: StreamChunk = { type: 'finish', reason: { kind: 'stop' } }
const answer = (text: string): StreamChunk => ({ type: 'text-delta', index: 1, text })

function setup(chunks: StreamChunk[], inputModalities = ['text', 'image'], defaultMaxTokens?: number) {
  const selection = { ...selected }
  const stream = vi.fn(async function* (_options: GenerateOptions) { yield* chunks })
  const prepareCall = vi.fn(async (_route: unknown, _signal: AbortSignal, configure: ConfigureCall) => ({
    config: { ...selected, ...configure({}, { provider: selected.provider, id: selected.model, name: selected.model, defaultMaxTokens }) },
    inputModalities, stream,
  }))
  const admitPromptContent = vi.fn(async () => [{ type: 'image', attachment: { attachmentId: 'stored', mediaType: 'image/jpeg' } }])
  const ctx = { llm: { prepareCall }, attachments: { admitPromptContent } } as unknown as Context
  const agent = { id: 'main', model: { current: () => selection } } as unknown as Agent
  const controller = new AbortController()
  const request: VisionRequest = { time: { seq: 1, capturedAt: 500 }, data: 'sample', signal: controller.signal,
    route: selected, check: () => controller.signal.throwIfAborted() }
  return { agent, selection, ctx, stream, admitPromptContent, request, controller,
    run: () => observeScene(ctx, agent, request) }
}

describe('native image call', () => {
  it('requires a positive declaration from the exact prepared registration, before storing any pixels', async () => {
    expect(() => requireVision(undefined)).toThrow(/无法确认/)
    const f = setup([answer('unused'), finish], ['text'])
    await expect(f.run()).rejects.toThrow(/不支持图像/)
    expect(f.stream).not.toHaveBeenCalled()
    expect(f.admitPromptContent).not.toHaveBeenCalled()
  })

  it('uses only request-local user content, ordered native images and the public response channel', async () => {
    const f = setup([{ type: 'reasoning-delta', index: 0, text: 'private' }, answer('public'), finish])
    const first = await f.run()
    f.request.time = { seq: 8, capturedAt: 6700, mediaTime: 6.8 }
    f.request.previous = first.sample
    const second = await f.run()
    expect(second.summary).toBe('public')
    expect(second.frames.map(item => item.seq)).toEqual([1, 8])
    const options = f.stream.mock.calls[1]![0]
    expect(options).toMatchObject({ purpose: 'jingshen-vision', provider: 'local', model: 'vision', sessionId: 'main' })
    expect(options.tools).toBeUndefined()
    expect(options.messages).toHaveLength(1)
    expect(options.messages[0]).not.toHaveProperty('source')
    const parts = options.messages[0]!.content
    expect(parts.map(item => item.type)).toEqual(['text', 'image', 'text', 'image', 'text'])
    expect(parts[0]).toEqual({ type: 'text', text: '第1张（前一帧，+0ms）' })
    expect(parts[2]).toEqual({ type: 'text', text: '第2张（最新帧，+6200ms，播放位置 6.800s）' })
    expect(parts[3]).toEqual({ type: 'image', attachment: { attachmentId: 'stored', mediaType: 'image/jpeg' } })
    expect(JSON.stringify(options.messages)).not.toContain('private')
  })

  it.each([[96, 96], [2048, 768], [undefined, 768]])('respects a provider default of %s tokens', async (limit, expected) => {
    const f = setup([answer('a scene'), finish], undefined, limit)
    await f.run()
    expect(f.stream.mock.calls[0]![0].maxTokens).toBe(expected)
  })

  it('aborts a pending storage operation before dispatch and rejects selection changes', async () => {
    const f = setup([answer('unused'), finish])
    f.admitPromptContent.mockImplementationOnce(async () => {
      f.controller.abort()
      return [{ type: 'image', attachment: { attachmentId: 'late', mediaType: 'image/jpeg' } }]
    })
    await expect(f.run()).rejects.toThrow()
    expect(f.stream).not.toHaveBeenCalled()
    const g = setup([finish])
    g.selection.model = 'replacement'
    await expect(g.run()).rejects.toThrow(/更换/)
    expect(g.admitPromptContent).not.toHaveBeenCalled()
  })

  it.each([
    { kind: 'truncated', chunks: [answer('partial')] },
    { kind: 'empty', chunks: [finish] },
    { kind: 'no image', chunks: [answer('NO_IMAGE'), finish] },
    { kind: 'out of tokens', chunks: [answer('partial'), { type: 'finish', reason: { kind: 'max-tokens' } }] },
    { kind: 'aborted', chunks: [answer('partial'), { type: 'finish', reason: { kind: 'aborted', failure: { message: 'stopped', code: 'ABORTED' } } }] },
    { kind: 'unauthorized tool', chunks: [{ type: 'tool-call-delta', id: ToolCallId('tool'), index: 0, argumentsDelta: '{}' }, finish] },
    { kind: 'duplicate terminal', chunks: [answer('partial'), finish, finish] },
  ] satisfies { kind: string; chunks: StreamChunk[] }[])('rejects a $kind result', async ({ chunks }) => {
    await expect(setup(chunks).run()).rejects.toThrow()
  })
})
