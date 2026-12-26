import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-deepseek-auth'
import type {} from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-credentials'

export interface MediaRoute { provider: string; model: string; reasoningEffort?: string }
export const astra = 'gpt-6.3-astra'
export const api = 'https://api.openai.com/v1'
const asrPath = '/v1/tools/asr'

/** 0.4.0-rc.1 declares the effective route and its settings namespace separately.
 * Never infer a service from a model display name or a compatible wire format. */
export function profileFor(ctx: Context, provider: string) {
  const entry = ctx.llm.listConfigurableProviders().find(item => item.provider === provider)
  if (!entry || entry.error) return
  let value: unknown = ctx.get('settings')?.describe({ redactSecrets: true }).find(item => item.ns === entry.settingsNs)?.value
  for (const field of entry.settingsPath) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, field)) return
    value = Reflect.get(value, field)
  }
  if (!value || typeof value !== 'object') return
  const profile = value as Record<string, unknown>
  const base = profile.baseURL ?? entry.defaultBaseURL
  if (typeof base !== 'string' || !base.startsWith('https://')) return
  return { profile, base: base.replace(/\/+$/u, ''), entry }
}

export function deepSeekCloud(ctx: Context, provider: string, both = false): boolean {
  const auth = ctx.get('deepseekAuth')
  const kind = auth?.routeKind(provider)
  if (!auth || !kind) return false
  const kinds = both ? ['account', 'api-key'] as const : [kind]
  return kinds.every(billing => {
    const choices = auth.candidates({ consumer: 'dsh-jingshen', accepts: [billing], billing, destination: { path: asrPath } })
    return choices.length === 1 && choices.every(c => !('unresolved' in c) && c.endpoint === 'https://api.deepseek.com' + asrPath)
  })
}

export function officialOpenAI(ctx: Context, route: MediaRoute) {
  if (route.provider !== 'openai' || !route.model.startsWith('gpt-')) return
  const profile = profileFor(ctx, route.provider)
  if (!profile || profile.entry.declared || profile.base !== api) return
  const { apiKeyEnv, api: protocol } = profile.profile
  if (protocol && protocol !== 'openai-responses' && protocol !== 'openai-completions') return
  if (apiKeyEnv !== undefined && (typeof apiKeyEnv !== 'string' || !/^[A-Za-z_][A-Za-z_0-9]*$/u.test(apiKeyEnv))) return
  return { ref: apiKeyEnv, protocol }
}

/** Reject local servers and unverified endpoint replacements before granting a camera.
 * The adapter still checks this exact model's image modality and serializes the images. */
export function cloudImages(ctx: Context, route: MediaRoute): boolean {
  try {
    if (ctx.get('deepseekAuth')?.routeKind(route.provider)) return deepSeekCloud(ctx, route.provider)
    const p = profileFor(ctx, route.provider)
    if (!p || p.entry.declared || p.entry.baseURLEnv?.length) return false
    return p.base === p.entry.defaultBaseURL?.replace(/\/+$/u, '')
  } catch { return false }
}
