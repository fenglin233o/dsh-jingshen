/** Apply only at Spirit's own boundaries. Never inspect prompts, credentials or
 * provider URLs. A compatible protocol or provider name alone is not a model. */
export const modelNotice = '精神不支持 Claude 模型。请在模型设置中选择其他模型。'
type Route = { model: string; provider: string }
export function isClaude(route?: Route | null) {
  if (!route) return false
  // Canonical direct, gateway, Vertex and regional Bedrock identifiers.
  const name = route.model.trim().toLowerCase().split('/').at(-1)!
  return /^(?:(?:[a-z]{2}|global)\.)?(?:anthropic\.)?claude(?:$|[-_.:@\s]|[0-9])/.test(name)
}
export function requireSupportedModel(route?: Route | null) {
  if (isClaude(route)) throw new Error(modelNotice)
}
