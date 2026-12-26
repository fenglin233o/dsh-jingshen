import type { Context } from '@deepseek-ai/cordis'
import { vi } from 'vitest'

export function deepSeekFixture() {
  const selected = () => ({ provider: 'deepseek-official', model: 'deepseek-flash' })
  const info = { id: 'deepseek-asr', location: 'cloud', name: 'DeepSeek', preparation: { phase: 'ready' } }
  const selection = { providerId: info.id }
  const provider = { info }
  const change = Promise.withResolvers<void>()
  const speechToText = {
    async *follow(signal: AbortSignal) {
      yield { selection, providers: [info] }
      if (signal.aborted) return
      await Promise.race([change.promise, new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }))])
      if (!signal.aborted) yield { selection, providers: [info] }
    },
    snapshot: () => ({ selection, providers: [info] }),
    resolve: vi.fn((value: { providerId: string }) => ({ ...value, provider })),
    transcribe: vi.fn(async () => ({ text: '我想谈另一件事' })),
  }
  const deepseekAuth = { routeKind: (name: string) => name === 'deepseek-official' ? 'api-key' : undefined,
    candidates: vi.fn(() => [{ endpoint: 'https://api.deepseek.com/v1/tools/asr' }]) }
  const ctx = { get: (key: string) => ({ speechToText, deepseekAuth })[key] } as unknown as Context
  return { ctx, selected, change, selection, info, speechToText, deepseekAuth }
}

export function gptFixture() {
  const route = { provider: 'openai', model: 'gpt-6.3-astra', reasoningEffort: 'max' }
  const profile = { apiKeyEnv: 'SANDBOX_GPT_KEY', baseURL: 'https://api.openai.com/v1', api: 'openai-responses' }
  const credentials = { resolve: vi.fn(async (key: string) => key === profile.apiKeyEnv ? { value: 'synthetic' } : undefined) }
  const services = { credentials, settings: { describe: () => [{ ns: 'profile', value: { providers: { openai: profile } } }] } }
  const ctx = {
    get: (key: string) => services[key as keyof typeof services],
    llm: { listConfigurableProviders: () => [{ provider: 'openai', settingsNs: 'profile',
      settingsPath: ['providers','openai'], defaultBaseURL: 'https://api.openai.com/v1' }] },
  } as unknown as Context
  return { ctx, selected: () => ({ ...route }), route, profile, credentials }
}
