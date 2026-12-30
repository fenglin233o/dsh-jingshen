// Only imported by a synthetic, isolated CLI child. No requests leave this process.
import assert from 'node:assert/strict'
import { appendFileSync, existsSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'

assert(process.env.SPIRIT_TEST_WIRE && process.env.DSH_HOME && process.env.SPIRIT_TEST_TOKEN)
const file = process.env.SPIRIT_TEST_WIRE
const record = (kind, fields = {}) => appendFileSync(file, JSON.stringify({ kind, ...fields }) + '\n')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const heldAudio = new Set()
const original = globalThis.fetch
const words = ['你好，你听得见我吗？','Wait a moment. I have another question.', '帮我 check the calendar 然后告诉我几点']
const replies = ['我们先把手上的资料放在一起。','先写下今天最重要的一件事。','听得见，我在这里。','Tell me your other question.', '我会 check the calendar，然后告诉你时间。']
const issued = new Set()
let pendingReply
let reads = 0, answers = 0, tts = 0
function output(text) {
  return { type: 'message', role: 'assistant', id: 'msg_' + randomUUID(), status: 'completed',
    content: [{ type: 'output_text', text, annotations: [] }] }
}
function stream(item, model) {
  const response = { id: 'resp_' + randomUUID(), object: 'response', model, status: 'completed',
    output: [item], usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } }
  const events = [{ type: 'response.created', response: { ...response, status: 'in_progress', output: [] } },
    { type: 'response.output_item.added', output_index: 0,
      item: { ...item, status: 'in_progress', ...(item.type === 'message' ? { content: [] } : { arguments: '' }) } },
    { type: 'response.output_item.done', output_index: 0, item }, { type: 'response.completed', response }]
  return new Response(events.map((e,i) => 'event: ' + e.type + '\ndata: ' + JSON.stringify({ ...e, sequence_number: i }) + '\n\n').join(''),
    { headers: { 'content-type': 'text/event-stream' } })
}
globalThis.fetch = async (input, init) => {
  const req = new Request(input, init)
  const url = new URL(req.url)
  if (['127.0.0.1','localhost','[::1]'].includes(url.hostname)) return original(req)
  if (url.href === 'https://api.deepseek.com/models' && req.method === 'GET') {
    record('catalog', { bundled: true })
    return new Response('', { status: 403 })
  }
  if (url.href === 'https://api.deepseek.com/v1/tools/asr') {
    assert.equal(req.headers.get('authorization'), 'Bearer fixture-deepseek')
    assert.equal(req.redirect, 'error')
    const form = await req.formData()
    const audio = Buffer.from(await form.get('file').arrayBuffer())
    assert.equal(audio.toString('ascii',0,4),'RIFF')
    assert.equal(audio.readUInt32LE(24),16000)
    record('deepseek-asr', { bytes: audio.length, sha256: sha(audio) })
    return Response.json({ text: '', duration_ms: 500 })
  }
  if (url.href === 'https://api.openai.com/v1/responses') {
    assert.equal(req.headers.get('authorization'), 'Bearer fixture-openai')
    const body = await req.json()
    assert.equal(body.model, 'gpt-6.3-astra')
    const parts = body.input.flatMap(e => Array.isArray(e.content) ? e.content : [])
    const sound = parts.find(p => p.type === 'input_audio')
    if (sound) {
      assert.equal(req.redirect, 'error')
      assert.equal(body.store, false)
      assert(!body.tools && body.input.length === 1)
      assert(parts.length === 2 || parts.length === 3 && parts[1].type === 'input_image')
      assert.equal(sound.format.sample_rate, 16000)
      assert.equal(sound.format.type, 'audio/pcm')
      const pcm = Buffer.from(sound.audio_url.match(/^data:audio\/pcm;base64,(.+)$/)[1], 'base64')
      assert(pcm.byteLength > 1000 && pcm.byteLength % 2 === 0)
      record('astra-pcm',{ bytes: pcm.length, sha256: sha(pcm) })
      if (existsSync(file + '.hold')) return new Promise((_, reject) => {
        heldAudio.add(req)
        const cancel = () => {
          heldAudio.delete(req)
          record('aborted')
          reject(req.signal.reason)
        }
        if (req.signal.aborted) cancel()
        else req.signal.addEventListener('abort', cancel, { once: true })
      })
      return Response.json({ model: body.model, status: 'completed',
        output: [output(JSON.stringify({ text: words[reads++] ?? '', sound: '合成测试提示音' }))] })
    }
    const images = parts.filter(p => p.type === 'input_image')
    if (images.length) {
      record('image', { frames: images.map(p => sha(Buffer.from(p.image_url.split(',')[1],'base64'))) })
      return stream(output('画面传输测试 ' + images.length),body.model)
    }
    if (JSON.stringify(body.input).includes('publicDraft')) {
      record('review')
      return stream(output(JSON.stringify({ disposition:'publish', reason: '本地协议测试。' })), body.model)
    }
    if (process.env.SPIRIT_TEST_DEPLOYMENT === '1') {
      if (pendingReply) { const text=pendingReply; pendingReply=undefined; return stream(output(text),body.model) }
      const message = JSON.stringify(body.input)
      const actions = [
        ['验收记忆','jingshen_memory',{name:'合成阅览室',statement:'合成测试仅在南馆办理',reason:'由本地模拟请求产生'}],
        ['验收表情','jingshen_expression',{kind:'wave'}],
        ...['拒绝','允许'].map(label=>['验收'+label,'jingshen_sessions',{action:'create',title:'临时'+label,
          cwd:process.env.DSH_HOME+'/isolated-'+label,reason:'隔离测试的原生审批'}]),
      ]
      for (const [trigger,name,args] of actions) if(message.includes(trigger) && !issued.has(trigger)) {
        issued.add(trigger)
        pendingReply = trigger+'已响应'
        record('call',{name})
        return stream({type:'function_call',name,arguments:JSON.stringify(args),call_id:'call_'+randomUUID(),
          id:'fc_'+randomUUID(),status:'completed'},body.model)
      }
    }
    record('text', { sawObservation: JSON.stringify(body).includes('合成测试提示音') })
    return stream(output(replies[answers++] ?? '测试完成。'),body.model)
  }
  if (url.origin === 'https://api.breeze.blue') {
    assert.equal(req.headers.get('xi-api-key'), 'fixture-breeze')
    assert.equal(req.redirect, 'error')
    const data = await req.json()
    assert.equal(data.text, replies[tts + 2])
    record('breeze', { model: data.model_id, language: data.language_code })
    // A bounded non-silent PCM test signal for the real Chromium Web Audio clock.
    const b = Buffer.alloc(48000 * (++tts === 3 ? 1 : 5))
    for (let i=0;i<b.length;i+=2) b.writeInt16LE(Math.round(1000*Math.sin(i/20)),i)
    return new Response(b,{ headers: { 'content-type':'audio/pcm' } })
  }
  record('blocked', { host: url.hostname })
  return new Response('',{ status: 403 })
}
