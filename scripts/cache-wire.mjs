// Offline rc.1 protocol check. Stop in pi-ai's payload hook, before dispatch.
// Only the synthetic profile below is registered. No user settings or prompts.
import assert from 'node:assert/strict'
import { createRequire, findPackageJSON } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

assert(process.argv[2], 'node scripts/cache-wire.mjs /path/to/rc1-install')
const runtime = createRequire(resolve(process.argv[2], 'package.json'))
const entry = runtime.resolve('@deepseek-ai/dsh-llm-pi-ai')
const { PiAiAdapter } = await import(pathToFileURL(entry))
// pi-ai 1.12.0 offers the protocol as an import-only export. Resolve it
// relative to the adapter actually installed in this host.
const root = findPackageJSON('@earendil-works/pi-ai', entry)
const api = await import(pathToFileURL(resolve(root, '../dist/api/openai-responses.js')))
const provider = 'local-inspection'
const text = (role, text) => ({ role, content: [{ type: 'text', text }] })
const tool = { name: 'check', description: 'Read a record', parameters: { type: 'object', properties: {} } }
const initial = [text('system', 'Fixed methods'), text('user', 'First question'), text('system', 'Current work')]
const stop = 'Inspected before dispatch'

async function route(additions, cacheRetention = 'short') {
  let payload, attemptedFetch = false
  const model = { id: 'fixture', name: 'fixture', provider, api: 'openai-responses', baseUrl: 'http://127.0.0.1:1/v1',
    reasoning: true, contextWindow: 131072, maxTokens: 4096, input: ['text'],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    compat: { supportsAdditionalTools: additions, supportsMidConvoSystemMessages: true } }
  const piProvider = {
    id: provider, name: provider, getModels: () => [model],
    auth: { apiKey: { name: 'local fixture', resolve: () => ({ auth: {} }) } },
    streamSimple: (m, c, options) => api.streamSimple(m, c, { ...options,
      fetch: async () => { attemptedFetch = true; throw new Error('Dispatch disabled') },
      onPayload(body) { payload = JSON.parse(JSON.stringify(body)); throw new Error(stop) },
    }),
  }
  const profiles = new Map([[provider, { piProvider, modelErrors: new Map(), configuredMaxTokens: new Map(),
    streamIdleTimeoutMs: 5_000, cacheRetention, transport: 'sse', headers: {} }]])
  const adapter = new PiAiAdapter({ profiles: () => profiles, resolveApiKey: async () => 'fixture-only', auth: {} })
  const prepared = await adapter.prepareCall(provider, model.id)
  assert.equal(prepared.model.toolUpdate, additions ? 'addition-only' : undefined)
  return async (sessionId, messages, tools = [tool]) => {
    payload = undefined
    let end
    for await (const chunk of prepared.stream({ provider, model: model.id, reasoningEffort: 'low', sessionId,
      messages, tools, signal: AbortSignal.timeout(3_000) })) {
      if (chunk.type === 'finish') end = chunk.reason
    }
    assert.equal(attemptedFetch, false)
    assert.equal(end?.failure?.message, stop)
    assert(payload)
    return payload
  }
}

for (const additions of [false, true]) {
  const inspect = await route(additions)
  const first = await inspect('session-a', initial)
  assert.equal(first.prompt_cache_key, 'session-a')
  assert.equal(first.instructions, undefined)
  assert.equal(first.input.find(item => item.role === 'developer' && item.content)?.content, 'Fixed methods')
  const second = await inspect('session-a', [...initial, text('user', 'Next'), text('system', 'Work changed')])
  assert.equal(second.prompt_cache_key, first.prompt_cache_key)
  assert.deepEqual(second.input.slice(0, first.input.length), first.input)
  assert.deepEqual(second.tools, first.tools)
  assert.equal(second.input.at(-1).content, 'Work changed')
  assert.notEqual((await inspect('session-b', initial)).prompt_cache_key, first.prompt_cache_key)
  const extra = { ...tool, name: 'more', deferLoading: additions }
  const update = { role: 'developer', content: [{ type: 'tool-addition', toolName: extra.name }] }
  const changed = await inspect('session-a', additions ? [...initial, update] : initial, [tool, extra])
  if (additions) {
    assert.deepEqual(changed.input.slice(0, first.input.length), first.input)
    assert.equal(changed.input[0].tools[0].name, tool.name)
    assert.equal(changed.input.at(-1).type, 'additional_tools')
    assert.equal(changed.input.at(-1).tools[0].name, extra.name)
  } else {
    assert.equal(first.tools.length, 1)
    assert.equal(changed.tools.length, 2)
  }
}
const noRetention = await route(false, 'none')
assert.equal((await noRetention('session-a', initial)).prompt_cache_key, undefined)
console.log('PASS DSH pi-ai Responses request layout, session keys, disabled retention and tool updates (offline)')
